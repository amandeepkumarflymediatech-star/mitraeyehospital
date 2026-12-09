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

export async function generateMetadata({ params }: RootSlugPageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await resolvePageData(`/${slug}/`);
  if (!page) return {};
  return buildPageMetadata(page);
}

export default async function RootSlugPage({ params, searchParams }: RootSlugPageProps) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const pageNum = Math.max(1, Number.parseInt(sp?.page || '1', 10) || 1);
  const page = await resolvePageData(`/${slug}/`, slug === 'blog' ? { page: pageNum } : undefined);
  if (!page) notFound();
  return <PageContent html={page.content.mainHtml} jsonLd={page.seo.jsonLd} />;
}
