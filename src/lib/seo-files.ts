import type { MetadataRoute } from 'next';
import { getAllLivePages, getPageDataByRoute, getSiteConfig } from '@/lib/content';
import { getDeletedRoutes, getEditableSiteSettings, getSeoFilesConfig, listDbPagesMeta } from '@/lib/db';

export async function buildDynamicRobotsTxt(): Promise<string> {
  const [siteConfig, seoConfig] = await Promise.all([getSiteConfig(), getSeoFilesConfig()]);
  if (seoConfig.robotsTxtOverride.trim()) {
    return seoConfig.robotsTxtOverride.trim() + '\n';
  }

  const base = siteConfig.baseUrl.replace(/\/$/, '');
  return [
    `# Robots.txt for ${siteConfig.siteName}`,
    `# Website: ${base}`,
    '',
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin/',
    'Disallow: /config/',
    'Disallow: /api/',
    'Disallow: /scratch/',
    'Disallow: /includes/',
    '',
    '# AI Search Engines & LLM Web Crawlers',
    'User-agent: GPTBot',
    'Allow: /',
    'Disallow: /admin/',
    '',
    'User-agent: ChatGPT-User',
    'Allow: /',
    'Disallow: /admin/',
    '',
    'User-agent: ClaudeBot',
    'Allow: /',
    'Disallow: /admin/',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    'Disallow: /admin/',
    '',
    'User-agent: CCBot',
    'Allow: /',
    'Disallow: /admin/',
    '',
    `Sitemap: ${base}/sitemap.xml`,
    '',
  ].join('\n');
}

export async function buildDynamicSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  const [siteConfig, dbPages, seoConfig, deletedRoutes] = await Promise.all([
    getSiteConfig(),
    listDbPagesMeta(),
    getSeoFilesConfig(),
    getDeletedRoutes(),
  ]);

  const base = siteConfig.baseUrl.replace(/\/$/, '');
  const excluded = new Set([
    ...deletedRoutes,
    ...seoConfig.sitemapExcludedRoutes.map((r) => {
      const clean = r.trim();
      if (!clean) return '';
      const withLead = clean.startsWith('/') ? clean : `/${clean}`;
      return withLead.endsWith('/') ? withLead : `${withLead}/`;
    }),
  ]);

  const dbMap = new Map(dbPages.map((r) => [r.routePath, r]));
  const staticPages = getAllLivePages();
  const seen = new Set<string>();
  const entries: MetadataRoute.Sitemap = [];

  for (const entry of staticPages) {
    if (excluded.has(entry.routePath)) continue;
    seen.add(entry.routePath);
    const full = getPageDataByRoute(entry.routePath);
    const dbMatch = dbMap.get(entry.routePath);
    const priorityNum = full?.sitemap?.priority ? parseFloat(full.sitemap.priority) : undefined;
    const changefreq = full?.sitemap?.changefreq as MetadataRoute.Sitemap[number]['changeFrequency'] | undefined;
    const lastModified =
      dbMatch?.wasEditedAfterSeed && dbMatch.updatedAt
        ? dbMatch.updatedAt.slice(0, 10)
        : full?.sitemap?.lastmod || (dbMatch?.updatedAt ? dbMatch.updatedAt.slice(0, 10) : undefined);

    entries.push({
      url: `${base}${entry.routePath}`,
      lastModified,
      changeFrequency: changefreq,
      priority: Number.isFinite(priorityNum) ? priorityNum : 0.7,
    });
  }

  for (const row of dbPages) {
    if (seen.has(row.routePath) || excluded.has(row.routePath)) continue;
    seen.add(row.routePath);
    entries.push({
      url: `${base}${row.routePath}`,
      lastModified: row.updatedAt ? row.updatedAt.slice(0, 10) : undefined,
      changeFrequency: 'weekly',
      priority: row.category === 'blog' ? 0.7 : 0.8,
    });
  }

  return entries;
}

export async function buildDynamicLlmsTxt(): Promise<string> {
  const [siteConfig, settings, dbPages, seoConfig, deletedRoutes] = await Promise.all([
    getSiteConfig(),
    getEditableSiteSettings(),
    listDbPagesMeta(),
    getSeoFilesConfig(),
    getDeletedRoutes(),
  ]);

  const base = siteConfig.baseUrl.replace(/\/$/, '');
  const deletedSet = new Set(deletedRoutes);
  const dbMap = new Map(dbPages.map((r) => [r.routePath, r]));
  const staticPages = getAllLivePages();

  const merged = new Map<
    string,
    { routePath: string; category: string; title: string; metaDescription: string }
  >();

  for (const p of staticPages) {
    if (deletedSet.has(p.routePath)) continue;
    const dbMatch = dbMap.get(p.routePath);
    merged.set(p.routePath, {
      routePath: p.routePath,
      category: dbMatch?.category || p.category,
      title: dbMatch?.title || p.title,
      metaDescription: dbMatch?.metaDescription ?? p.metaDescription,
    });
  }

  for (const row of dbPages) {
    if (deletedSet.has(row.routePath)) continue;
    if (!merged.has(row.routePath)) {
      merged.set(row.routePath, {
        routePath: row.routePath,
        category: row.category,
        title: row.title,
        metaDescription: row.metaDescription,
      });
    }
  }

  const allItems = [...merged.values()];
  const services = allItems.filter((p) => p.category === 'service');
  const primary = allItems.filter((p) => p.category === 'primary' || p.category === 'home');
  const blogs = allItems.filter((p) => p.category === 'blog');

  const lines: string[] = [
    `# ${settings.siteName}`,
    '',
    '> Premier Super-Specialty Eye Hospital & LASIK Laser Centre in Phagwara, Punjab, India.',
    '> Founded in 1995 by Dr. Harinder Mitra & Dr. Akshay Mitra. NABH Accredited Ophthalmic Care.',
    '',
    '## Hospital Overview',
    `- Website: ${base}`,
    `- Address: ${settings.address}`,
    `- Appointment Helpline: ${settings.phone} / Reception: ${settings.receptionPhone}`,
    `- Email: ${settings.email}`,
    `- OPD Timings: ${settings.schedule}`,
    `- Sitemap: ${base}/sitemap.xml`,
    '',
    '## Key Hospital & Treatment Pages',
    ...primary.slice(0, 30).map((p) => {
      const desc = p.metaDescription ? `: ${p.metaDescription.slice(0, 140)}` : '';
      return `- [${p.title || p.routePath}](${base}${p.routePath})${desc}`;
    }),
    '',
    '## Specialized Eye Services',
    ...services.map((p) => {
      const desc = p.metaDescription ? `: ${p.metaDescription.slice(0, 140)}` : '';
      return `- [${p.title || p.routePath}](${base}${p.routePath})${desc}`;
    }),
    '',
    `## Patient Education & Medical Articles (${blogs.length} Published Guides)`,
    ...blogs.map((p) => {
      const desc = p.metaDescription ? `: ${p.metaDescription.slice(0, 140)}` : '';
      return `- [${p.title || p.routePath}](${base}${p.routePath})${desc}`;
    }),
  ];

  if (seoConfig.llmsExtraSection.trim()) {
    lines.push('', '## Additional Information', seoConfig.llmsExtraSection.trim());
  }

  return lines.join('\n') + '\n';
}
