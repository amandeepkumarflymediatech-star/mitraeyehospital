import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageContent } from '@/components/PageContent';
import { getRootSlugs, resolvePageData } from '@/lib/content';
import { buildPageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

interface RootSlugPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}

export function generateStaticParams() {
  return getRootSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
  searchParams,
}: RootSlugPageProps): Promise<Metadata> {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const page = await resolvePageData(`/${slug}/`);
  if (!page) return {};
  const meta = buildPageMetadata(page);

  if (slug === 'blog') {
    const pageNum = Math.max(1, Number.parseInt(sp?.page || '1', 10) || 1);
    if (pageNum > 1) {
      const paginatedCanonical = `https://www.mitraeyehospital.com/blog/?page=${pageNum}`;
      const baseTitle = typeof meta.title === 'string' ? meta.title : 'Eye Health Blog | Mitra Eye Hospital';
      return {
        ...meta,
        title: `${baseTitle} - Page ${pageNum}`,
        alternates: {
          ...meta.alternates,
          canonical: paginatedCanonical,
        },
        openGraph: {
          ...meta.openGraph,
          url: paginatedCanonical,
          title: `${baseTitle} - Page ${pageNum}`,
        },
      };
    }
  }

  return meta;
}

export default async function RootSlugPage({ params, searchParams }: RootSlugPageProps) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const pageNum = Math.max(1, Number.parseInt(sp?.page || '1', 10) || 1);
  const page = await resolvePageData(`/${slug}/`, slug === 'blog' ? { page: pageNum } : undefined);
  if (!page) notFound();
  return <PageContent html={page.content.mainHtml} jsonLd={page.seo.jsonLd} />;
}
