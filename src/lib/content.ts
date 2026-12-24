import fs from 'node:fs';
import path from 'node:path';
import { cache } from 'react';
import type { PageData, PageIndexEntry, PagesIndexFile, SiteConfig } from '@/types/site';
import { getDeletedRoutes, getPageFromMysql, listDbPagesMeta } from '@/lib/db';
import { injectBlogCardsIntoArchiveHtml, paginateBlogArchiveHtml } from '@/lib/blog-template';
import { applyDynamicFaqsToPage } from '@/lib/faqs-db';
import { normalizeStructuredDataForPage, normalizeTechnicalHtml } from '@/lib/seo-schema';
import { getOrSetTtl } from '@/lib/ttl-cache';

const ROOT_DIR = process.cwd();

let cachedIndex: PagesIndexFile | null = null;
let cachedLiveByRoute: Map<string, PageIndexEntry> | null = null;
let cachedSiteConfig: SiteConfig | null = null;
const cachedStaticJsonByFile = new Map<string, PageData>();

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function normalizeRouteKey(route: string): string {
  const clean = route.trim();
  if (!clean || clean === '/') return '/';
  const withLeading = clean.startsWith('/') ? clean : `/${clean}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

export function getSiteConfig(): SiteConfig {
  if (!cachedSiteConfig) {
    const raw = fs.readFileSync(path.join(ROOT_DIR, 'site-config.json'), 'utf8');
    cachedSiteConfig = JSON.parse(raw) as SiteConfig;
  }
  return cachedSiteConfig;
}

export function getPagesIndex(): PagesIndexFile {
  if (!cachedIndex) {
    const raw = fs.readFileSync(path.join(ROOT_DIR, 'pages-index.json'), 'utf8');
    cachedIndex = JSON.parse(raw) as PagesIndexFile;
  }
  return cachedIndex;
}

function getLiveRouteMap(): Map<string, PageIndexEntry> {
  if (!cachedLiveByRoute) {
    const index = getPagesIndex();
    const map = new Map<string, PageIndexEntry>();
    for (const entry of index.pages) {
      if (entry.status !== 200) continue;
      const rawRoute = normalizeRouteKey(entry.routePath).toLowerCase();
      const decodedRoute = normalizeRouteKey(entry.decodedPath).toLowerCase();
      if (!map.has(rawRoute)) map.set(rawRoute, entry);
      if (!map.has(decodedRoute)) map.set(decodedRoute, entry);
    }
    cachedLiveByRoute = map;
  }
  return cachedLiveByRoute;
}

export function getAllLivePages(): PageIndexEntry[] {
  const index = getPagesIndex();
  const dedup = new Map<string, PageIndexEntry>();
  for (const entry of index.pages) {
    if (entry.status !== 200) continue;
    const key = normalizeRouteKey(entry.routePath);
    if (!dedup.has(key)) {
      dedup.set(key, entry);
    }
  }
  return [...dedup.values()];
}

export function getPageDataByRoute(routePath: string): PageData | null {
  const map = getLiveRouteMap();
  const normalized = normalizeRouteKey(routePath);
  const decoded = normalizeRouteKey(safeDecode(normalized));
  const entry = map.get(normalized.toLowerCase()) || map.get(decoded.toLowerCase());
  if (!entry) return null;

  const fullPath = path.join(ROOT_DIR, entry.files.json);
  const cached = cachedStaticJsonByFile.get(fullPath);
  if (cached) return cached;

  const raw = fs.readFileSync(fullPath, 'utf8');
  const parsed = JSON.parse(raw) as PageData;
  cachedStaticJsonByFile.set(fullPath, parsed);
  return parsed;
}

export function getHomePageData(): PageData {
  const data = getPageDataByRoute('/');
  if (!data) {
    throw new Error('Home page data (pages-data/index.json) not found');
  }
  return data;
}

export function getServiceSlugs(): string[] {
  return getAllLivePages()
    .filter((p) => p.routePath.startsWith('/service/'))
    .map((p) => p.routePath.replace(/^\/service\//, '').replace(/\/$/, ''))
    .filter(Boolean);
}

export function getServicePageData(slug: string): PageData | null {
  return getPageDataByRoute(`/service/${slug}/`);
}

export function getRootSlugs(): string[] {
  const seen = new Set<string>();
  const slugs: string[] = [];

  for (const p of getAllLivePages()) {
    if (p.routePath === '/' || p.routePath.startsWith('/service/')) continue;
    const rawSlug = p.routePath.replace(/^\/+|\/+$/g, '');
    const decodedSlug = safeDecode(rawSlug);
    if (!decodedSlug || decodedSlug === 'thank-you' || decodedSlug.includes('/')) continue;
    if (!seen.has(decodedSlug)) {
      seen.add(decodedSlug);
      slugs.push(decodedSlug);
    }
  }

  return slugs;
}

export function getRootPageData(slug: string): PageData | null {
  const decoded = safeDecode(slug);
  return getPageDataByRoute(`/${decoded}/`) || getPageDataByRoute(`/${slug}/`);
}

const resolvePageDataInner = cache(async (routePath: string, blogPageNum: number): Promise<PageData | null> => {
  const normalized = normalizeRouteKey(routePath);
  const decoded = normalizeRouteKey(safeDecode(normalized));
  const cacheKey = `resolved:${normalized}:p${normalized === '/blog/' ? blogPageNum : 1}`;

  return getOrSetTtl(cacheKey, 60_000, async () => {
    const deleted = new Set(await getDeletedRoutes());
    if (deleted.has(normalized) || deleted.has(decoded)) {
      return null;
    }

    const fromDb = (await getPageFromMysql(normalized)) || (await getPageFromMysql(decoded));
    const basePage = fromDb || getPageDataByRoute(normalized) || getPageDataByRoute(decoded);
    if (!basePage) return null;

    let resolvedPage = basePage;

    // If rendering /blog/, dynamically prepend new MySQL blogs and paginate (12 per page)
    if (normalized === '/blog/') {
      const dbPages = await listDbPagesMeta();
      const indexRoutes = new Set(getAllLivePages().map((p) => normalizeRouteKey(p.routePath)));
      const newBlogs = dbPages
        .filter(
          (p) =>
            p.category === 'blog' &&
            !indexRoutes.has(normalizeRouteKey(p.routePath)) &&
            !deleted.has(normalizeRouteKey(p.routePath))
        )
        .map((b) => ({
          routePath: b.routePath,
          title: b.title,
          excerpt: b.metaDescription,
          image: b.ogImage || '/assets/images/background/banner-patient-care.jpg',
          categoryLabel: 'New Article',
        }));
      const withNewBlogs =
        newBlogs.length > 0
          ? injectBlogCardsIntoArchiveHtml(basePage.content.mainHtml, newBlogs)
          : basePage.content.mainHtml;
      const paginatedHtml = paginateBlogArchiveHtml(withNewBlogs, blogPageNum, 12);
      resolvedPage = {
        ...basePage,
        content: {
          ...basePage.content,
          mainHtml: paginatedHtml,
        },
      };
    }

    const withFaqs = await applyDynamicFaqsToPage(resolvedPage);
    const withSchemas = normalizeStructuredDataForPage(withFaqs);
    return {
      ...withSchemas,
      content: {
        ...withSchemas.content,
        mainHtml: normalizeTechnicalHtml(withSchemas.content.mainHtml, withSchemas),
      },
    };
  });
});

export async function resolvePageData(
  routePath: string,
  options?: { page?: number }
): Promise<PageData | null> {
  return resolvePageDataInner(routePath, options?.page || 1);
}
