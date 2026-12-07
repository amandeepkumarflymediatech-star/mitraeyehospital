import type { MetadataRoute } from 'next';
import { buildDynamicSitemapEntries } from '@/lib/seo-files';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return buildDynamicSitemapEntries();
}
