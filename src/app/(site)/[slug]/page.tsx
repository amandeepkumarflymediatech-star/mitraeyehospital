import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageContent } from '@/components/PageContent';
import { getRootSlugs, resolvePageData } from '@/lib/content';
import { buildPageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

interface RootSlugPageProps {
  params: Promise<{ slug: string }>;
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

export default async function RootSlugPage({ params }: RootSlugPageProps) {
  const { slug } = await params;
  const page = await resolvePageData(`/${slug}/`);
  if (!page) notFound();
  return <PageContent html={page.content.mainHtml} jsonLd={page.seo.jsonLd} />;
}
