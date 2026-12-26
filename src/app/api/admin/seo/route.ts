import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdminRequestAuthenticated } from '@/lib/admin-auth';
import { getAllLivePages, resolvePageData } from '@/lib/content';
import {
  deletePageInDb,
  getDeletedRoutes,
  isMysqlConfigured,
  listDbPagesMeta,
  removeDeletedRoute,
  upsertPageInDb,
} from '@/lib/db';
import { buildSeoPageMainHtml } from '@/lib/blog-template';

function normalizeRoutePath(raw: string): string {
  let clean = raw.trim();
  if (!clean) return '/';
  if (clean.startsWith('http://') || clean.startsWith('https://')) {
    try {
      clean = new URL(clean).pathname;
    } catch {
      // keep raw
    }
  }
  if (!clean.startsWith('/')) clean = '/' + clean;
  if (!clean.endsWith('/')) clean = clean + '/';
  return clean;
}

function revalidateSeoRoute(routePath: string) {
  revalidatePath(routePath);
  const noSlash = routePath.length > 1 ? routePath.replace(/\/$/, '') : '/';
  if (noSlash !== routePath) revalidatePath(noSlash);
  revalidatePath('/sitemap.xml');
}

export async function GET(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const routeParam = req.nextUrl.searchParams.get('routePath') || req.nextUrl.searchParams.get('slug');
  if (routeParam) {
    const normalized = normalizeRoutePath(routeParam);
    const page = await resolvePageData(normalized);
    if (!page) {
      return NextResponse.json({ success: false, message: 'SEO entry not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, page });
  }

  const q = (req.nextUrl.searchParams.get('q') || '').trim().toLowerCase();
  const [dbRows, deletedRoutes] = await Promise.all([listDbPagesMeta(), getDeletedRoutes()]);
  const deletedSet = new Set(deletedRoutes);
  const dbMap = new Map(dbRows.map((r) => [r.routePath, r]));
  const staticPages = getAllLivePages();

  const merged = new Map<
    string,
    {
      routePath: string;
      decodedPath: string;
      category: string;
      title: string;
      metaDescription: string;
      ogImage: string | null;
      source: 'mysql' | 'json';
      updatedAt?: string;
    }
  >();

  for (const p of staticPages) {
    if (deletedSet.has(p.routePath)) continue;
    const dbMatch = dbMap.get(p.routePath);
    merged.set(p.routePath, {
      routePath: p.routePath,
      decodedPath: dbMatch?.decodedPath || p.decodedPath,
      category: dbMatch?.category || p.category,
      title: dbMatch?.title || p.title,
      metaDescription: dbMatch?.metaDescription ?? p.metaDescription,
      ogImage: dbMatch?.ogImage ?? p.ogImage,
      source: dbMatch ? 'mysql' : 'json',
      updatedAt: dbMatch?.updatedAt,
    });
  }

  for (const row of dbRows) {
    if (deletedSet.has(row.routePath)) continue;
    if (!merged.has(row.routePath)) {
      merged.set(row.routePath, {
        routePath: row.routePath,
        decodedPath: row.decodedPath,
        category: row.category,
        title: row.title,
        metaDescription: row.metaDescription,
        ogImage: row.ogImage,
        source: 'mysql',
        updatedAt: row.updatedAt,
      });
    }
  }

  let items = [...merged.values()];
  if (q) {
    items = items.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.metaDescription.toLowerCase().includes(q) ||
        i.routePath.toLowerCase().includes(q) ||
        i.decodedPath.toLowerCase().includes(q)
    );
  }

  items.sort((a, b) => {
    const aDb = a.source === 'mysql' ? 1 : 0;
    const bDb = b.source === 'mysql' ? 1 : 0;
    if (aDb !== bDb) return bDb - aDb;
    return a.routePath.localeCompare(b.routePath);
  });

  const pageSize = Math.min(50, Math.max(5, Number(req.nextUrl.searchParams.get('pageSize') || 10)));
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(totalPages, Math.max(1, Number(req.nextUrl.searchParams.get('page') || 1)));
  const start = (page - 1) * pageSize;

  return NextResponse.json({
    success: true,
    mysqlConfigured: isMysqlConfigured(),
    total: items.length,
    page,
    pageSize,
    totalPages,
    items: items.slice(start, start + pageSize),
  });
}

async function upsertSeoRecord(req: NextRequest, isCreate: boolean) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      routePath?: string;
      category?: string;
      title?: string;
      h1?: string;
      metaDescription?: string;
      metaKeywords?: string;
      canonicalUrl?: string;
      ogTitle?: string;
      ogDescription?: string;
      ogImage?: string;
      twitterTitle?: string;
      twitterDescription?: string;
      jsonLdRaw?: string;
    };

    const rawPath = (body.routePath || '').trim();
    const title = (body.title || '').trim();
    if (!rawPath || !title) {
      return NextResponse.json(
        { success: false, message: 'Route path and SEO title are required.' },
        { status: 400 }
      );
    }

    const routePath = normalizeRoutePath(rawPath);
    if (routePath === '/admin/' || routePath.startsWith('/api/')) {
      return NextResponse.json({ success: false, message: 'Reserved route path.' }, { status: 400 });
    }

    const existing = await resolvePageData(routePath);
    if (isCreate && existing) {
      return NextResponse.json(
        { success: false, message: `Route ${routePath} already exists. Use Edit SEO instead.` },
        { status: 409 }
      );
    }

    let jsonLd = existing?.seo.jsonLd || [];
    if (body.jsonLdRaw !== undefined) {
      const trimmedJson = body.jsonLdRaw.trim();
      if (!trimmedJson) {
        jsonLd = [];
      } else {
        try {
          const parsed = JSON.parse(trimmedJson) as unknown;
          jsonLd = Array.isArray(parsed) ? parsed : [parsed as Record<string, unknown>];
        } catch {
          return NextResponse.json({ success: false, message: 'Invalid JSON-LD syntax.' }, { status: 400 });
        }
      }
    }

    const canonicalUrl = (body.canonicalUrl || `https://www.mitraeyehospital.com${routePath}`).trim();
    const ogImage = (body.ogImage ?? existing?.seo.openGraph?.['og:image'] ?? '').trim();
    const category = (body.category || existing?.category || 'primary').trim();

    const mainHtml =
      existing?.content.mainHtml ||
      buildSeoPageMainHtml({
        title: body.h1?.trim() || title,
        routePath,
        subtitle: 'Mitra Eye Hospital & LASIK Laser Centre',
        bodyHtml: `<p>${(body.metaDescription || title).trim()}</p>`,
      });

    await removeDeletedRoute(routePath);
    const result = await upsertPageInDb({
      routePath,
      decodedPath: existing?.decodedPath || routePath,
      category,
      title,
      metaDescription: (body.metaDescription ?? existing?.seo.metaDescription ?? '').trim(),
      metaKeywords: (body.metaKeywords ?? existing?.seo.metaKeywords ?? '').trim(),
      canonicalUrl,
      openGraph: {
        'og:type': category === 'blog' ? 'article' : 'website',
        'og:url': canonicalUrl,
        'og:title': (body.ogTitle || title).trim(),
        'og:description': (body.ogDescription || body.metaDescription || '').trim(),
        ...(ogImage ? { 'og:image': ogImage } : {}),
        'og:site_name': 'Mitra Eye Hospital & Lasik Laser Centre',
      },
      twitter: {
        'twitter:card': 'summary_large_image',
        'twitter:title': (body.twitterTitle || body.ogTitle || title).trim(),
        'twitter:description': (body.twitterDescription || body.metaDescription || '').trim(),
        ...(ogImage ? { 'twitter:image': ogImage } : {}),
      },
      jsonLd,
      headings: {
        ...(existing?.seo.headings || { h1: [], h2: [], h3: [], h4: [], h5: [], h6: [] }),
        h1: body.h1?.trim() ? [body.h1.trim()] : existing?.seo.headings?.h1?.length ? existing.seo.headings.h1 : [title],
      },
      faqs: existing?.content.faqs || [],
      mainHtml,
      markdown: existing?.content.markdown,
      plainText: existing?.content.plainText,
      featuredImage: ogImage,
    });

    revalidateSeoRoute(routePath);

    return NextResponse.json({
      success: true,
      storage: result.storage,
      routePath,
      message: `${isCreate ? 'Created' : 'Updated'} SEO record for ${routePath} in ${result.storage}.`,
    });
  } catch (err) {
    console.error('[admin/seo] Error:', err);
    return NextResponse.json({ success: false, message: 'Failed to save SEO record.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  return upsertSeoRecord(req, true);
}

export async function PUT(req: NextRequest) {
  return upsertSeoRecord(req, false);
}

export async function DELETE(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const routeParam = req.nextUrl.searchParams.get('routePath') || req.nextUrl.searchParams.get('slug');
  if (!routeParam) {
    return NextResponse.json({ success: false, message: 'routePath is required' }, { status: 400 });
  }

  const routePath = normalizeRoutePath(routeParam);
  if (routePath === '/' || routePath === '/blog/' || routePath === '/admin/') {
    return NextResponse.json({ success: false, message: 'Core route cannot be deleted.' }, { status: 400 });
  }

  const isStatic = getAllLivePages().some((p) => p.routePath === routePath);
  await deletePageInDb(routePath, isStatic);
  revalidateSeoRoute(routePath);

  return NextResponse.json({
    success: true,
    message: `Deleted SEO / page record for ${routePath}.`,
  });
}
