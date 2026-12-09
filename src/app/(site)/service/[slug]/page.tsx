import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageContent } from '@/components/PageContent';
import { getServiceSlugs, resolvePageData } from '@/lib/content';
import { buildPageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

interface ServicePageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getServiceSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: ServicePageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await resolvePageData(`/service/${slug}/`);
  if (!page) return {};
  return buildPageMetadata(page);
}

export default async function ServicePage({ params }: ServicePageProps) {
  const { slug } = await params;
  const page = await resolvePageData(`/service/${slug}/`);
  if (!page) notFound();
  return <PageContent html={page.content.mainHtml} jsonLd={page.seo.jsonLd} />;
}
