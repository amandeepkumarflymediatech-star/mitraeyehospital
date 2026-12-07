export interface SitemapMeta {
  lastmod: string | null;
  changefreq: string | null;
  priority: string | null;
}

export interface PageIndexEntry {
  url: string;
  finalUrl: string;
  status: number;
  routePath: string;
  decodedPath: string;
  fileKey: string;
  category: string;
  inSitemap: boolean;
  title: string;
  metaDescription: string;
  canonical: string;
  h1: string[];
  ogImage: string | null;
  wordCount: number;
  imagesCount: number;
  videosCount: number;
  files: {
    rawHtml: string;
    json: string;
    markdown: string;
  };
}

export interface PagesIndexFile {
  generatedAt: string;
  totalPages: number;
  sitemapCount: number;
  errorsCount: number;
  pages: PageIndexEntry[];
}

export interface PageData {
  url: string;
  finalUrl: string;
  status: number;
  routePath: string;
  decodedPath: string;
  category: string;
  sitemap: SitemapMeta | null;
  seo: {
    title: string;
    metaDescription: string;
    metaKeywords: string;
    robots: string;
    author: string;
    canonical: string;
    alternates: Array<{ hreflang: string | null; type: string | null; href: string | null }>;
    openGraph: Record<string, string>;
    twitter: Record<string, string>;
    otherMeta: Record<string, string>;
    jsonLd: Array<Record<string, unknown>>;
    headings: Record<'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6', string[]>;
  };
  content: {
    pageTitleBanner: string | null;
    breadcrumbs: Array<{ text: string; href: string | null }>;
    wordCount: number;
    faqs: Array<{ question: string; answer: string }>;
    markdown: string;
    plainText: string;
    mainHtml: string;
  };
  media: {
    images: Array<{
      originalUrl: string;
      resolvedUrl: string;
      localPath: string;
      alt: string;
      width: string | null;
      height: string | null;
      sourceType: string;
    }>;
    videos: Array<{
      type: string;
      embedUrl?: string;
      src?: string;
      title?: string;
      thumbnail?: string | null;
    }>;
    documents: string[];
  };
  links: {
    internal: string[];
    external: string[];
    tel: string[];
    mailto: string[];
  };
}

export interface NavItem {
  label: string;
  href: string;
  children: Array<{ label: string; href: string }>;
}

export interface SiteConfig {
  siteName: string;
  baseUrl: string;
  header: {
    topInfo: string[];
    schedule: string;
    logo: string | null;
    navigation: NavItem[];
  };
  footer: {
    logo: string | null;
    widgets: Array<{
      heading: string;
      links: Array<{ label: string; href: string }>;
      text: string;
    }>;
    copyright: string;
  };
  socialLinks: Array<{ label: string; href: string }>;
  floatingActions: Array<{ label: string; href: string }>;
  integrations: {
    googleSiteVerification: string | null;
    ga4MeasurementId: string;
    gtmId: string;
    metaPixelId: string;
    turnstileSiteKey: string | null;
  };
}
