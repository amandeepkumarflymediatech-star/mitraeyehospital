import type { Metadata } from 'next';
import { PageContent } from '@/components/PageContent';
import { getHomePageData, resolvePageData } from '@/lib/content';
import { buildPageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const page = (await resolvePageData('/')) || getHomePageData();
  return buildPageMetadata(page);
}

export default async function HomePage() {
  const page = (await resolvePageData('/')) || getHomePageData();
  return <PageContent html={page.content.mainHtml} jsonLd={page.seo.jsonLd} />;
}
