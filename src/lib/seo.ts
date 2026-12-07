import type { Metadata } from 'next';
import type { PageData } from '@/types/site';

const SITE_URL = 'https://www.mitraeyehospital.com';

export function normalizeMediaUrl(url: string | undefined | null): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  // Fix relative paths from the original PHP site (e.g. "assets/images/...")
  const withSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${SITE_URL}${withSlash}`;
}

export function buildPageMetadata(page: PageData): Metadata {
  const { seo } = page;
  const canonical = seo.canonical || `${SITE_URL}${page.routePath}`;
  const ogTitle = seo.openGraph['og:title'] || seo.title;
  const ogDescription = seo.openGraph['og:description'] || seo.metaDescription;
  const ogImage = normalizeMediaUrl(seo.openGraph['og:image']);
  const twitterTitle = seo.twitter['twitter:title'] || ogTitle;
  const twitterDescription = seo.twitter['twitter:description'] || ogDescription;
  const twitterImage = normalizeMediaUrl(seo.twitter['twitter:image']) || ogImage;

  const keywords = seo.metaKeywords
    ? seo.metaKeywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean)
    : undefined;

  return {
    title: seo.title || 'Mitra Eye Hospital & LASIK Laser Centre',
    description: seo.metaDescription || undefined,
    keywords,
    alternates: {
      canonical,
    },
    robots: seo.robots || undefined,
    openGraph: {
      type: (seo.openGraph['og:type'] as 'website' | 'article') || 'website',
      url: seo.openGraph['og:url'] || canonical,
      title: ogTitle,
      description: ogDescription || undefined,
      siteName: seo.openGraph['og:site_name'] || 'Mitra Eye Hospital & Lasik Laser Centre',
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
    twitter: {
      card: (seo.twitter['twitter:card'] as 'summary_large_image' | 'summary') || 'summary_large_image',
      title: twitterTitle,
      description: twitterDescription || undefined,
      images: twitterImage ? [twitterImage] : undefined,
    },
  };
}
