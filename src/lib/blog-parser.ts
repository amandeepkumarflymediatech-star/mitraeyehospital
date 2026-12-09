import type { PageData } from '@/types/site';

export interface ExtractedBlogFields {
  isStructuredBlog: boolean;
  categoryLabel: string;
  author: string;
  publishedDate: string;
  featuredImage: string;
  bodyHtml: string;
}

function decodeBasicEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function stripTags(html: string): string {
  return decodeBasicEntities(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
}

/**
 * Extracts structured blog fields (badge, author, date, featured image, rich body HTML)
 * from any crawled or admin-created blog page so editing loads cleanly into CKEditor 5.
 */
export function extractEditableBlogFields(page: PageData): ExtractedBlogFields {
  const html = page.content.mainHtml || '';

  // Match .blog-rich-body or .blog-article-body div content via browser DOMParser on client
  let bodyHtml = '';
  let categoryLabel = 'Eye Care';
  let author = 'Dr. Harinder Mitra';
  let publishedDate = '';
  let featuredImage = '';

  if (typeof window !== 'undefined' && typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const richBody = doc.querySelector('.blog-rich-body, .blog-article-body');
    if (richBody) {
      bodyHtml = richBody.innerHTML.trim();
    }

    const metaContainer = doc.querySelector('.content-style-one');
    if (metaContainer) {
      const badge = metaContainer.querySelector('.badge');
      if (badge?.textContent?.trim()) {
        categoryLabel = badge.textContent.trim();
      }

      const calIcon = metaContainer.querySelector('.fa-calendar-alt');
      if (calIcon?.parentElement?.textContent?.trim()) {
        publishedDate = calIcon.parentElement.textContent.trim();
      }

      const userIcon = metaContainer.querySelector('.fa-user');
      if (userIcon?.parentElement) {
        const strong = userIcon.parentElement.querySelector('strong');
        if (strong?.textContent?.trim()) {
          author = strong.textContent.trim();
        } else {
          const raw = userIcon.parentElement.textContent?.replace(/^By\s*/i, '').trim();
          if (raw) author = raw;
        }
      }

      const figImg = metaContainer.querySelector('figure img');
      if (figImg?.getAttribute('src')) {
        featuredImage = figImg.getAttribute('src')!.trim();
      }
    }
  } else {
    const bodyMatch = html.match(/<div[^>]*class=["'][^"']*\bblog-(?:rich|article)-body\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
    if (bodyMatch) {
      bodyHtml = bodyMatch[1].trim();
    }
    const badgeMatch = html.match(/<span[^>]*class=["'][^"']*\bbadge\b[^"']*["'][^>]*>([\s\S]*?)<\/span>/i);
    if (badgeMatch) {
      categoryLabel = stripTags(badgeMatch[1]) || categoryLabel;
    }
    const authorMatch = html.match(/By\s*<strong[^>]*>([\s\S]*?)<\/strong>/i);
    if (authorMatch) {
      author = stripTags(authorMatch[1]) || author;
    }
    const figMatch = html.match(/<figure[^>]*>[\s\S]*?<img[^>]*\bsrc=["']([^"']+)["']/i);
    if (figMatch) {
      featuredImage = figMatch[1].trim();
    }
  }

  if (!featuredImage) {
    const candidate =
      page.media?.images?.find((img) => img.sourceType === 'img' || img.sourceType === 'featured')?.localPath ||
      page.seo.openGraph?.['og:image'] ||
      '';
    if (candidate) {
      featuredImage = candidate.startsWith('http') || candidate.startsWith('/') ? candidate : `/${candidate}`;
    }
  }

  if (!publishedDate) {
    publishedDate =
      page.sitemap?.lastmod ||
      new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  return {
    isStructuredBlog: Boolean(bodyHtml),
    categoryLabel,
    author,
    publishedDate,
    featuredImage,
    bodyHtml,
  };
}
