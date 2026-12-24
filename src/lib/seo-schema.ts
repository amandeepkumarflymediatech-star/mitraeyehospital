import type { PageData } from '@/types/site';

const SITE_URL = 'https://www.mitraeyehospital.com';
const HOSPITAL_LOGO = `${SITE_URL}/assets/images/logo/logo.png`;

function toAbsoluteUrl(urlOrPath: string | undefined | null): string {
  if (!urlOrPath) return HOSPITAL_LOGO;
  const trimmed = urlOrPath.trim();
  if (!trimmed) return HOSPITAL_LOGO;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return `${SITE_URL}${trimmed.startsWith('/') ? trimmed : '/' + trimmed}`;
}

function buildMedicalClinicSchema(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'MedicalClinic',
    '@id': `${SITE_URL}/#hospital`,
    name: 'Mitra Eye Hospital & Lasik Laser Centre',
    url: `${SITE_URL}/`,
    logo: HOSPITAL_LOGO,
    image: HOSPITAL_LOGO,
    description:
      'Super-Specialty Eye Hospital & LASIK Laser Centre in Phagwara, Punjab providing blade-free cataract surgery, Wavelight Plus InnovEyes LASIK, Contoura Vision, vitreo-retina, glaucoma, and paediatric eye care.',
    telephone: '+919501116997',
    email: 'mitraeyehospital@gmail.com',
    priceRange: '₹1,000 - ₹1,00,000',
    medicalSpecialty: 'Ophthalmology',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Patel Nagar, Hargobind Nagar',
      addressLocality: 'Phagwara',
      addressRegion: 'Punjab',
      postalCode: '144401',
      addressCountry: 'IN',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: 31.216032,
      longitude: 75.775227,
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        opens: '10:00',
        closes: '18:00',
      },
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Sunday'],
        opens: '10:00',
        closes: '14:00',
      },
    ],
    sameAs: [
      'https://www.facebook.com/mitraeyecare/',
      'https://www.instagram.com/mitraeyehospitals/',
      'https://www.youtube.com/channel/UCiFbE7cWZ9fco17CIYcDU-Q/videos',
    ],
  };
}

function extractArticleAuthor(page: PageData): { name: string; url: string } {
  const html = page.content.mainHtml || '';
  const match =
    html.match(/Authored by\s*<a[^>]*>([^<]+)<\/a>/i) ||
    html.match(/By\s*<strong>([^<]+)<\/strong>/i);
  const rawName = (match?.[1] || page.seo.author || 'Mitra Eye Hospital').replace(/\s+/g, ' ').trim();
  const lower = rawName.toLowerCase();
  if (lower.includes('akshay')) {
    return { name: 'Dr. Akshay Mitra', url: `${SITE_URL}/dr-akshay-mitra/` };
  }
  if (lower.includes('harinder')) {
    return { name: 'Dr. Harinder Mitra', url: `${SITE_URL}/dr-harinder-mitra/` };
  }
  return { name: rawName || 'Mitra Eye Hospital', url: `${SITE_URL}/about-us/` };
}

function buildArticleSchema(page: PageData): Record<string, unknown> {
  const headline = (page.seo.headings?.h1?.[0] || page.seo.title || '').trim();
  const canonicalUrl = page.seo.canonical || `${SITE_URL}${page.routePath}`;
  const author = extractArticleAuthor(page);
  const ogImg = page.seo.openGraph?.['og:image'];
  const image = toAbsoluteUrl(ogImg && !ogImg.includes('myrta') ? ogImg : undefined);
  const published = page.sitemap?.lastmod || undefined;

  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline,
    description: page.seo.metaDescription || undefined,
    image,
    ...(published ? { datePublished: published, dateModified: published } : {}),
    author: {
      '@type': 'Person',
      name: author.name,
      url: author.url,
    },
    publisher: {
      '@type': 'MedicalOrganization',
      '@id': `${SITE_URL}/#hospital`,
      name: 'Mitra Eye Hospital & Lasik Laser Centre',
      logo: {
        '@type': 'ImageObject',
        url: HOSPITAL_LOGO,
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
  };
}

function buildPhysicianSchema(page: PageData): Record<string, unknown> | null {
  if (page.routePath === '/dr-akshay-mitra/') {
    return {
      '@context': 'https://schema.org',
      '@type': 'Physician',
      '@id': `${SITE_URL}/dr-akshay-mitra/#physician`,
      name: 'Dr. Akshay Mitra',
      url: `${SITE_URL}/dr-akshay-mitra/`,
      image: `${SITE_URL}/assets/images/uploads/2021/08/Dr.-Akshay.jpg`,
      description:
        page.seo.metaDescription ||
        'Cornea, Blade-Free LASIK & Vitreo-Retina Specialist at Mitra Eye Hospital & Lasik Laser Centre, Phagwara.',
      medicalSpecialty: 'Ophthalmology',
      worksFor: {
        '@id': `${SITE_URL}/#hospital`,
      },
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Patel Nagar, Hargobind Nagar',
        addressLocality: 'Phagwara',
        addressRegion: 'Punjab',
        postalCode: '144401',
        addressCountry: 'IN',
      },
    };
  }

  if (page.routePath === '/dr-harinder-mitra/') {
    return {
      '@context': 'https://schema.org',
      '@type': 'Physician',
      '@id': `${SITE_URL}/dr-harinder-mitra/#physician`,
      name: 'Dr. Harinder Mitra',
      url: `${SITE_URL}/dr-harinder-mitra/`,
      image: `${SITE_URL}/assets/images/uploads/2025/04/abt.jpg`,
      description:
        page.seo.metaDescription ||
        'Senior Ophthalmologist & Founder of Mitra Eye Hospital & Lasik Laser Centre, Phagwara, Punjab.',
      medicalSpecialty: 'Ophthalmology',
      worksFor: {
        '@id': `${SITE_URL}/#hospital`,
      },
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Patel Nagar, Hargobind Nagar',
        addressLocality: 'Phagwara',
        addressRegion: 'Punjab',
        postalCode: '144401',
        addressCountry: 'IN',
      },
    };
  }

  return null;
}

export function normalizeStructuredDataForPage(page: PageData): PageData {
  const isFaqPage =
    page.routePath === '/' ||
    page.routePath === '/faqs/' ||
    (Array.isArray(page.content.faqs) && page.content.faqs.length > 0);

  // Strip fake Product reviews, legacy LocalBusiness (broken wp-content logo), and off-page FAQPage schemas
  const filteredExisting = (page.seo.jsonLd || []).filter((schema) => {
    const t = schema?.['@type'];
    if (t === 'Product' || t === 'LocalBusiness') return false;
    if (t === 'FAQPage' && !isFaqPage) return false;
    return true;
  });

  const hasClinic = filteredExisting.some(
    (s) => s['@type'] === 'MedicalClinic' || s['@type'] === 'Hospital'
  );
  const schemas: Array<Record<string, unknown>> = [];
  if (!hasClinic) {
    schemas.push(buildMedicalClinicSchema());
  }

  const isArticleRoute = page.category === 'blog' && page.routePath !== '/blog/';
  const hasArticle = filteredExisting.some(
    (s) => s['@type'] === 'Article' || s['@type'] === 'BlogPosting'
  );
  if (isArticleRoute && !hasArticle) {
    schemas.push(buildArticleSchema(page));
  }

  const hasPhysician = filteredExisting.some((s) => s['@type'] === 'Physician');
  if (!hasPhysician) {
    const physician = buildPhysicianSchema(page);
    if (physician) schemas.push(physician);
  }

  schemas.push(...filteredExisting);

  return {
    ...page,
    seo: {
      ...page.seo,
      jsonLd: schemas,
    },
  };
}

export function normalizeTechnicalHtml(html: string, page: PageData): string {
  if (!html) return html;

  let out = html;

  // 1. Replace missing migrated assets & use optimized WebP blog/card graphics
  const assetReplacements: Array<[string, string]> = [
    [
      '/assets/images/uploads/2024/09/e8b373_e6ece96058f7419381e082ef78193511mv2.webp',
      '/assets/images/uploads/2025/04/Macular-degeneration-and-glaucoma-1.jpg',
    ],
    [
      '/assets/images/uploads/blogs/1795867526_CataractSurgeryAfterLASIK.png',
      '/assets/images/uploads/blogs/1795867526_CataractSurgeryAfterLASIK.webp',
    ],
    [
      '/assets/images/uploads/blogs/1795158545_MacularDegenerationvsCataractsInfographic.png',
      '/assets/images/uploads/blogs/1795158545_MacularDegenerationvsCataractsInfographic.webp',
    ],
    [
      '/assets/images/uploads/2026/02/WhatsApp-Image-2026-02-23-at-11_0000_WhatsApp-Image-2026-02-23-at-11.42.33-AM.jpg',
      '/assets/images/uploads/2026/02/WhatsApp-Image-2026-02-23-at-11_0000_WhatsApp-Image-2026-02-23-at-11.42.33-AM.webp',
    ],
    [
      '/assets/images/uploads/2026/02/WhatsApp-Image-2026-02-23-at-11_0001_WhatsApp-Image-2026-02-23-at-11.42.33-AM-1.jpg',
      '/assets/images/uploads/2026/02/WhatsApp-Image-2026-02-23-at-11_0001_WhatsApp-Image-2026-02-23-at-11.42.33-AM-1.webp',
    ],
    [
      '/assets/images/uploads/2026/02/WhatsApp-Image-2026-02-23-at-11_0002_Background.jpg',
      '/assets/images/uploads/2026/02/WhatsApp-Image-2026-02-23-at-11_0002_Background.webp',
    ],
    ['/assets/images/uploads/2025/12/first-n1.jpg', '/assets/images/uploads/2025/12/first-n1.webp'],
    ['/assets/images/uploads/2021/06/Blade-Free-Cataract-Surgery-1.jpg', '/assets/images/uploads/2021/06/Blade-Free-Cataract-Surgery-1.webp'],
    ['/assets/images/uploads/2021/06/lasik-surgery-2.jpg', '/assets/images/uploads/2021/06/lasik-surgery-2.webp'],
    ['/assets/images/uploads/2024/06/newImg1.jpg', '/assets/images/uploads/2024/06/newImg1.webp'],
    ['/assets/images/uploads/2025/11/DSC00357-scaled.webp', '/assets/images/uploads/2025/11/DSC00357-scaled-card.webp'],
    ['/assets/images/uploads/2025/11/DSC3304-scaled.webp', '/assets/images/uploads/2025/11/DSC3304-scaled-card.webp'],
    ['/assets/images/uploads/2026/10/Contact-Lens-Overwear_-Eye-Health-Guide.webp', '/assets/images/uploads/2026/10/Contact-Lens-Overwear_-Eye-Health-Guide-card.webp'],
    ['/assets/images/uploads/2026/10/Retina-Detachment-Medical-Infographic.webp', '/assets/images/uploads/2026/10/Retina-Detachment-Medical-Infographic-card.webp'],
    ['/assets/images/shape/shape-1.png', '/assets/images/shape/shape-1.webp'],
    ['/assets/images/shape/shape-4.png', '/assets/images/shape/shape-4.webp'],
    ['/assets/images/shape/shape-5.png', '/assets/images/shape/shape-5.webp'],
  ];
  for (const [from, to] of assetReplacements) {
    if (out.includes(from)) {
      out = out.split(from).join(to);
    }
  }

  if (page.routePath === '/') {
    const homeCardReplacements: Array<[string, string]> = [
      ['/assets/images/uploads/2025/11/DSC00357-scaled.jpg', '/assets/images/uploads/2025/11/DSC00357-scaled-card.webp'],
      ['/assets/images/uploads/2025/11/DSC3304-scaled.jpg', '/assets/images/uploads/2025/11/DSC3304-scaled-card.webp'],
      [
        '/assets/images/uploads/2026/10/Contact-Lens-Overwear_-Eye-Health-Guide.png',
        '/assets/images/uploads/2026/10/Contact-Lens-Overwear_-Eye-Health-Guide-card.webp',
      ],
      [
        '/assets/images/uploads/2026/10/Retina-Detachment-Medical-Infographic.png',
        '/assets/images/uploads/2026/10/Retina-Detachment-Medical-Infographic-card.webp',
      ],
      ['/assets/images/resource/about-1.jpg', '/assets/images/resource/about-1.webp'],
      ['/assets/images/banner/hero-video-thumb.jpg', '/assets/images/banner/hero-video-thumb.webp'],
    ];
    for (const [from, to] of homeCardReplacements) {
      if (out.includes(from)) {
        out = out.split(from).join(to);
      }
    }
  }

  // 2. Fix known dead internal link targets in article HTML
  out = out.replace(
    /https?:\/\/(?:www\.)?mitraeyehospital\.com\/how-to-diagnose-myopia\/?|(["'])\/how-to-diagnose-myopia\/?\1/gi,
    (match, quote: string) =>
      quote
        ? `${quote}/how-to-diagnose-myopia-its-common-symptoms-and-its-treatment/${quote}`
        : `${SITE_URL}/how-to-diagnose-myopia-its-common-symptoms-and-its-treatment/`
  );

  // 3. Ensure /3153-2/ (or any page with empty <h1></h1>) renders a non-empty H1
  if (/<h1>\s*<\/h1>/i.test(out)) {
    const fallbackH1 = (page.seo.headings?.h1?.[0] || page.seo.title || 'Mitra Eye Hospital')
      .replace(/\s*\|\s*Mitra Eye Hospital.*$/i, '')
      .trim();
    const safeH1 = fallbackH1
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    out = out.replace(/<h1>\s*<\/h1>/i, `<h1>${safeH1}</h1>`);
  }

  // 4. Fix broken social share URLs that pass relative paths instead of full https://www.mitraeyehospital.com/... URLs
  const canonicalUrl = `${SITE_URL}${page.routePath}`;
  const encodedCanonical = encodeURIComponent(canonicalUrl);
  const articleTitle = (page.seo.headings?.h1?.[0] || page.seo.title || 'Mitra Eye Hospital Article').trim();
  const encodedTitle = encodeURIComponent(articleTitle);

  out = out.replace(
    /https:\/\/www\.facebook\.com\/sharer\/sharer\.php\?u=([^"'\s&]+)/gi,
    (_m, rawU: string) => {
      const target = rawU.startsWith('http') ? rawU : encodedCanonical;
      return `https://www.facebook.com/sharer/sharer.php?u=${target}`;
    }
  );

  out = out.replace(
    /https:\/\/twitter\.com\/intent\/tweet\?text=([^"'&]*)&(?:amp;)?url=([^"'\s&]+)/gi,
    (_m, rawText: string, rawUrl: string) => {
      const cleanText = rawText.trim() ? rawText : encodedTitle;
      const cleanUrl = rawUrl.startsWith('http') ? rawUrl : encodedCanonical;
      return `https://twitter.com/intent/tweet?text=${cleanText}&amp;url=${cleanUrl}`;
    }
  );

  out = out.replace(
    /https:\/\/api\.whatsapp\.com\/send\?text=\+-\+([^"'\s]+)/gi,
    `https://api.whatsapp.com/send?text=${encodedTitle}+-+${encodedCanonical}`
  );

  return out;
}

export function detectPageHtmlLang(page: PageData | null): 'en' | 'hi' | 'pa' {
  const sample = `${page?.seo?.title || ''} ${page?.content?.plainText || ''}`;
  if (!sample) return 'en';
  const gurmukhiCount = (sample.match(/[\u0A00-\u0A7F]/g) || []).length;
  const devanagariCount = (sample.match(/[\u0900-\u097F]/g) || []).length;
  if (gurmukhiCount >= 15 && gurmukhiCount >= devanagariCount) return 'pa';
  if (devanagariCount >= 15) return 'hi';
  return 'en';
}
