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
import { buildBlogMainHtml, buildSeoPageMainHtml } from '@/lib/blog-template';

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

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

function revalidateRouteAndSite(routePath: string) {
  revalidatePath(routePath);
  const noSlash = routePath.length > 1 ? routePath.replace(/\/$/, '') : '/';
  if (noSlash !== routePath) revalidatePath(noSlash);
  revalidatePath('/blog/');
  revalidatePath('/sitemap.xml');
}

export async function GET(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const routeParam = req.nextUrl.searchParams.get('routePath');
  if (routeParam) {
    const normalized = normalizeRoutePath(routeParam);
    const page = await resolvePageData(normalized);
    if (!page) {
      return NextResponse.json({ success: false, message: 'Page not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, page });
  }

  const q = (req.nextUrl.searchParams.get('q') || '').trim().toLowerCase();
  const category = (req.nextUrl.searchParams.get('category') || 'all').trim();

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
      wordCount: number;
      ogImage: string | null;
      source: 'mysql' | 'static' | 'mysql-override';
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
      wordCount: dbMatch?.wordCount ?? p.wordCount,
      ogImage: dbMatch?.ogImage ?? p.ogImage,
      source: dbMatch ? 'mysql-override' : 'static',
      updatedAt: dbMatch?.updatedAt,
    });
  }

  for (const row of dbRows) {
    if (deletedSet.has(row.routePath)) continue;
    if (!merged.has(row.routePath)) {
      merged.set(row.routePath, {
        ...row,
        source: 'mysql',
      });
    }
  }

  const allItems = [...merged.values()];
  const counts = {
    all: allItems.length,
    blog: allItems.filter((x) => x.category === 'blog').length,
    service: allItems.filter((x) => x.category === 'service').length,
    primary: allItems.filter((x) => x.category === 'primary' || x.category === 'home').length,
    mysql: allItems.filter((x) => x.source !== 'static').length,
  };

  let items = allItems;
  if (category === 'primary') {
    items = items.filter((item) => item.category === 'primary' || item.category === 'home');
  } else if (category !== 'all') {
    items = items.filter((item) => item.category === category);
  }
  if (q) {
    items = items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.routePath.toLowerCase().includes(q) ||
        item.decodedPath.toLowerCase().includes(q)
    );
  }

  items.sort((a, b) => {
    const aNew = a.source === 'mysql' ? 2 : a.source === 'mysql-override' ? 1 : 0;
    const bNew = b.source === 'mysql' ? 2 : b.source === 'mysql-override' ? 1 : 0;
    if (aNew !== bNew) return bNew - aNew;
    if (aNew > 0 && bNew > 0) {
      const aTime = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
      const bTime = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
      if (aTime !== bTime) return bTime - aTime;
    }
    return a.routePath.localeCompare(b.routePath);
  });

  const pageSize = Math.min(50, Math.max(5, Number(req.nextUrl.searchParams.get('pageSize') || 10)));
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const pageNum = Math.min(totalPages, Math.max(1, Number(req.nextUrl.searchParams.get('page') || 1)));
  const start = (pageNum - 1) * pageSize;

  return NextResponse.json({
    success: true,
    mysqlConfigured: isMysqlConfigured(),
    counts,
    total: items.length,
    page: pageNum,
    pageSize,
    totalPages,
    items: items.slice(start, start + pageSize),
  });
}

async function handleSaveOrUpdate(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      mode?: 'new-blog' | 'new-seo-page' | 'edit-page';
      useBlogTemplate?: boolean;
      originalRoutePath?: string;
      routePath?: string;
      category?: string;
      title?: string;
      metaDescription?: string;
      metaKeywords?: string;
      canonicalUrl?: string;
      ogTitle?: string;
      ogDescription?: string;
      ogImage?: string;
      twitterTitle?: string;
      twitterDescription?: string;
      jsonLdRaw?: string;
      h1?: string;
      mainHtml?: string;
      categoryLabel?: string;
      author?: string;
      publishedDate?: string;
      featuredImage?: string;
      bodyHtml?: string;
    };

    const title = (body.title || '').trim();
    if (!title) {
      return NextResponse.json({ success: false, message: 'Page / SEO Title is required.' }, { status: 400 });
    }

    const rawPath = (body.routePath || '').trim();
    if (!rawPath) {
      return NextResponse.json({ success: false, message: 'URL Slug / Route Path is required.' }, { status: 400 });
    }

    const inputRoutePath = normalizeRoutePath(rawPath);
    const inputDecodedPath = normalizeRoutePath(safeDecode(inputRoutePath));

    let routePath = inputRoutePath;
    let decodedPath = inputDecodedPath;
    let renamedFromRoute: string | null = null;

    if (body.mode === 'edit-page' && body.originalRoutePath?.trim()) {
      const origRoutePath = normalizeRoutePath(body.originalRoutePath);
      const origDecodedPath = normalizeRoutePath(safeDecode(origRoutePath));
      if (origDecodedPath === inputDecodedPath) {
        // Keep the original canonical key (e.g., percent-encoded pages-index key) so static override matches 1:1
        routePath = origRoutePath;
        decodedPath = origDecodedPath;
      } else {
        if (origRoutePath === '/' || origRoutePath === '/blog/') {
          return NextResponse.json(
            { success: false, message: 'Core route slug (/ or /blog/) cannot be renamed.' },
            { status: 400 }
          );
        }
        renamedFromRoute = origRoutePath;
      }
    }

    if (routePath === '/admin/' || routePath.startsWith('/api/')) {
      return NextResponse.json({ success: false, message: 'Reserved route path.' }, { status: 400 });
    }
    if ((body.mode === 'new-blog' || body.mode === 'new-seo-page') && routePath === '/') {
      return NextResponse.json(
        { success: false, message: 'Please enter a specific URL slug for the new post (cannot overwrite homepage "/").' },
        { status: 400 }
      );
    }

    const category = (body.category || (body.mode === 'new-seo-page' ? 'primary' : 'blog')).trim();
    const featuredImage = (body.featuredImage || body.ogImage || '').trim();
    const ogImage = (body.ogImage || body.featuredImage || '').trim();
    const canonicalUrl =
      renamedFromRoute || !body.canonicalUrl?.trim()
        ? `https://www.mitraeyehospital.com${decodedPath}`
        : body.canonicalUrl.trim();

    let mainHtml = (body.mainHtml || '').trim();
    if (body.mode === 'new-blog' || (body.useBlogTemplate && body.bodyHtml?.trim())) {
      mainHtml = buildBlogMainHtml({
        title: body.h1?.trim() || title,
        routePath,
        categoryLabel: body.categoryLabel || 'Eye Care',
        author: body.author || 'Dr. Harinder Mitra',
        publishedDate: body.publishedDate,
        featuredImage,
        bodyHtml: body.bodyHtml?.trim() || `<p>${body.metaDescription?.trim() || title}</p>`,
      });
    } else if (body.mode === 'new-seo-page') {
      mainHtml =
        mainHtml ||
        buildSeoPageMainHtml({
          title: body.h1?.trim() || title,
          routePath,
          subtitle: body.categoryLabel || 'Specialized Ophthalmic Care',
          bodyHtml: body.bodyHtml?.trim() || `<p>${body.metaDescription?.trim() || title}</p>`,
        });
    } else if (!mainHtml && body.bodyHtml?.trim()) {
      mainHtml = buildSeoPageMainHtml({
        title: body.h1?.trim() || title,
        routePath,
        subtitle: body.categoryLabel || 'Mitra Eye Hospital',
        bodyHtml: body.bodyHtml.trim(),
      });
    }

    if (!mainHtml) {
      return NextResponse.json({ success: false, message: 'Page HTML / Content is required.' }, { status: 400 });
    }

    let jsonLd: Array<Record<string, unknown>> = [];
    if (body.jsonLdRaw?.trim()) {
      try {
        const parsed = JSON.parse(body.jsonLdRaw.trim()) as unknown;
        jsonLd = Array.isArray(parsed) ? parsed : [parsed as Record<string, unknown>];
      } catch {
        return NextResponse.json(
          { success: false, message: 'Invalid JSON-LD syntax. Please enter valid JSON or leave blank.' },
          { status: 400 }
        );
      }
    } else if (category === 'blog') {
      jsonLd = [
        {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: body.h1?.trim() || title,
          description: body.metaDescription?.trim() || '',
          image: ogImage
            ? ogImage.startsWith('http')
              ? ogImage
              : `https://www.mitraeyehospital.com${ogImage.startsWith('/') ? ogImage : '/' + ogImage}`
            : undefined,
          author: {
            '@type': 'Person',
            name: body.author?.trim() || 'Dr. Harinder Mitra',
          },
          publisher: {
            '@type': 'Organization',
            name: 'Mitra Eye Hospital & LASIK Laser Centre',
          },
          mainEntityOfPage: canonicalUrl,
        },
      ];
    }

    await removeDeletedRoute(routePath);

    const result = await upsertPageInDb({
      routePath,
      decodedPath,
      category,
      title,
      metaDescription: (body.metaDescription || '').trim(),
      metaKeywords: (body.metaKeywords || '').trim(),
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
        h1: body.h1?.trim() ? [body.h1.trim()] : [title],
        h2: [],
        h3: [],
        h4: [],
        h5: [],
        h6: [],
      },
      faqs: [],
      mainHtml,
      featuredImage,
    });

    if (renamedFromRoute && renamedFromRoute !== routePath) {
      const isOldStatic = getAllLivePages().some(
        (p) => p.routePath === renamedFromRoute || p.decodedPath === safeDecode(renamedFromRoute!)
      );
      await deletePageInDb(renamedFromRoute, isOldStatic);
      revalidateRouteAndSite(renamedFromRoute);
    }

    revalidateRouteAndSite(routePath);

    return NextResponse.json({
      success: true,
      storage: result.storage,
      routePath,
      decodedPath,
      message: renamedFromRoute
        ? `Renamed slug to ${decodedPath} and saved to ${result.storage}.`
        : `Saved ${decodedPath} to ${result.storage}.`,
    });
  } catch (err) {
    console.error('[admin/pages] Save error:', err);
    return NextResponse.json(
      { success: false, message: err instanceof Error ? err.message : 'Failed to save page.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  return handleSaveOrUpdate(req);
}

export async function PUT(req: NextRequest) {
  return handleSaveOrUpdate(req);
}

export async function PATCH(req: NextRequest) {
  return handleSaveOrUpdate(req);
}

export async function DELETE(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const routeParam = req.nextUrl.searchParams.get('routePath');
  if (!routeParam) {
    return NextResponse.json({ success: false, message: 'routePath is required' }, { status: 400 });
  }

  const routePath = normalizeRoutePath(routeParam);
  if (routePath === '/' || routePath === '/blog/' || routePath === '/admin/') {
    return NextResponse.json(
      { success: false, message: 'Core route cannot be deleted.' },
      { status: 400 }
    );
  }

  const isStatic = getAllLivePages().some((p) => p.routePath === routePath);
  await deletePageInDb(routePath, isStatic);
  revalidateRouteAndSite(routePath);

  return NextResponse.json({ success: true, message: `Deleted ${routePath} successfully.` });
}
