'use client';

import { useMemo, useState } from 'react';

type ItemStatus = 'done' | 'partial' | 'pending';
type AuditSection =
  | 'Priority Fixes'
  | 'Technical SEO'
  | 'Structured Data'
  | 'Crawling & Speed'
  | 'Content & Trust'
  | 'Local SEO & Pages';

interface AuditPointer {
  id: string;
  section: AuditSection;
  priorityNo?: number;
  title: string;
  auditDetail: string;
  status: ItemStatus;
  impact: 'High' | 'Medium' | 'Low';
  effort: 'Low' | 'Medium' | 'High';
  owner: 'Engineering / SEO Code' | 'Editorial / Medical Team' | 'Domain / Ops';
  implementationNote: string;
}

const AUDIT_POINTERS: AuditPointer[] = [
  // PRIORITY FIXES (#1 - #8)
  {
    id: 'p1',
    section: 'Priority Fixes',
    priorityNo: 1,
    title: 'Restore 21 Hindi & Punjabi articles that returned 302 to /404/',
    auditDetail: '18 Hindi, 2 Punjabi, and 1 mixed URL written in Devanagari/Gurmukhi returned dead 302 redirects on crawl.',
    status: 'done',
    impact: 'High',
    effort: 'Low',
    owner: 'Engineering / SEO Code',
    implementationNote:
      'All 21 percent-encoded routes resolve to HTTP 200 via safeDecode() in content resolution, with proper Hindi/Punjabi HTML language tags and decoded editing in /admin/.',
  },
  {
    id: 'p2',
    section: 'Priority Fixes',
    priorityNo: 2,
    title: 'Remove Product, rating, and self-serving review markup from 338+ pages',
    auditDetail: 'Every page carried "Eye Surgery" Product schema rated 5/5 from 150 reviews (plus a 1-star rating mismatch) risking Google manual action.',
    status: 'done',
    impact: 'High',
    effort: 'Low',
    owner: 'Engineering / SEO Code',
    implementationNote:
      'Stripped Product schema across all 412 seeded JSON files and enforced runtime removal in normalizeStructuredDataForPage() so MySQL overrides also omit it.',
  },
  {
    id: 'p3',
    section: 'Priority Fixes',
    priorityNo: 3,
    title: 'Consolidate competing LASIK domains (punjablasik.com & lasikinpunjab.com)',
    auditDetail: 'punjablasik.com competes for Contoura Vision from the same Phagwara address; lasikinpunjab.com shows a recovery notice.',
    status: 'pending',
    impact: 'High',
    effort: 'Medium',
    owner: 'Domain / Ops',
    implementationNote:
      'Requires registrar/DNS & server-level 301 redirects from each competing domain page to its matching route on mitraeyehospital.com (or domain retirement).',
  },
  {
    id: 'p4',
    section: 'Priority Fixes',
    priorityNo: 4,
    title: 'Fix conflicting LASIK/Cataract pricing and medical copy typos',
    auditDetail: 'Inconsistent prices across Homepage, About, Service & Ludhiana pages (including "Rs. 30,0000"), plus medical/spelling errors ("Lasdik", "Phagawara", "ILO", "for childs", PCO/retina wording).',
    status: 'pending',
    impact: 'High',
    effort: 'Low',
    owner: 'Editorial / Medical Team',
    implementationNote:
      'Pending clinical approval on a standardized per-eye / both-eyes price table and medical copy corrections in /admin/ or page JSONs.',
  },
  {
    id: 'p5',
    section: 'Priority Fixes',
    priorityNo: 5,
    title: 'Complete Dr. Akshay Mitra & Dr. Harinder Mitra profiles + E-E-A-T trust signals',
    auditDetail: 'Dr. Akshay profile lists no degree or registration number; Dr. Harinder lacks registration number; service pages lack "Reviewed by" credits.',
    status: 'partial',
    impact: 'High',
    effort: 'Low',
    owner: 'Editorial / Medical Team',
    implementationNote:
      'Done: Physician JSON-LD schema added to /dr-akshay-mitra/ and /dr-harinder-mitra/. Pending: Doctor registration numbers (PMC), expanded bio copy, and "Reviewed by" attribution on service pages.',
  },
  {
    id: 'p6',
    section: 'Priority Fixes',
    priorityNo: 6,
    title: 'Give /blog/ pages 2 to 26 self-referencing canonical URLs & link articles to services',
    auditDetail: 'Paginated blog archive pages all named /blog/ as canonical; 269 posts only linked from listing.',
    status: 'partial',
    impact: 'Medium',
    effort: 'Low',
    owner: 'Engineering / SEO Code',
    implementationNote:
      'Done: Added 12-per-page pagination on /blog/ and self-referencing canonicals (/blog/?page=2..26). Pending: Adding contextual internal links inside blog articles back to service pages.',
  },
  {
    id: 'p7',
    section: 'Priority Fixes',
    priorityNo: 7,
    title: 'Merge thin town doorway pages (7 towns without local branches)',
    auditDetail: 'Jalandhar, Nakodar, Noormehal, Malsian, Shankot, Nawanshahr, and Srinagar lack internal links and local branches.',
    status: 'pending',
    impact: 'Medium',
    effort: 'Medium',
    owner: 'Editorial / Medical Team',
    implementationNote:
      'Keep & enrich Jalandhar and Ludhiana (directions, city stories, pickup/follow-up details); merge smaller towns into one nearby-towns page with 301 redirects.',
  },
  {
    id: 'p8',
    section: 'Priority Fixes',
    priorityNo: 8,
    title: 'Install Google Analytics (GA4) & Google Tag Manager',
    auditDetail: 'No analytics or conversion tag detected on the crawled homepage.',
    status: 'done',
    impact: 'Medium',
    effort: 'Low',
    owner: 'Engineering / SEO Code',
    implementationNote:
      'GTM (GTM-5J5FCNQQ) and GA4 (G-PQSLVSWZHH) from site-config.json now auto-render inside <head> across public pages unless overridden in /admin/ Global Scripts.',
  },

  // TECHNICAL SEO
  {
    id: 't1',
    section: 'Technical SEO',
    title: 'Fix 10 broken internal links (service index.html, myopia diagnosis, gallery photos)',
    auditDetail: '/service/glaucoma-management/index.html, /service/vitreo-retina-surgery/index.html, /how-to-diagnose-myopia/, and migrated asset paths.',
    status: 'partial',
    impact: 'High',
    effort: 'Low',
    owner: 'Engineering / SEO Code',
    implementationNote:
      'Done: Added permanent 301/308 redirects in next.config.mjs for service index.html paths, /how-to-diagnose-myopia/, and legacy blog 404s, plus replaced missing macular asset in JSON & runtime. Pending: Verify any remaining external/gallery URLs on Search Console.',
  },
  {
    id: 't2',
    section: 'Technical SEO',
    title: 'Return direct HTTP 404 (not 302 redirect to /404/) on missing URLs',
    auditDetail: 'Old URLs redirected with 302 status to /404/ instead of serving a real 404 header.',
    status: 'done',
    impact: 'High',
    effort: 'Low',
    owner: 'Engineering / SEO Code',
    implementationNote:
      'Next.js notFound() returns HTTP 404 directly on missing slugs, while known retired paths use permanent 301/308 redirects.',
  },
  {
    id: 't3',
    section: 'Technical SEO',
    title: 'Fix broken social share buttons missing site domain',
    auditDetail: 'Facebook & Twitter share links passed relative paths (/slug/) instead of full URLs.',
    status: 'done',
    impact: 'Medium',
    effort: 'Low',
    owner: 'Engineering / SEO Code',
    implementationNote:
      'normalizeTechnicalHtml() rewrites relative Facebook sharer, Twitter intent, and WhatsApp links to full https://www.mitraeyehospital.com/... URLs with encoded titles.',
  },
  {
    id: 't4',
    section: 'Technical SEO',
    title: 'Fix empty H1 tag on /3153-2/ and duplicate/cryptic blog slugs (/3153-2/, /1010/)',
    auditDetail: '/3153-2/ had an empty <h1></h1> tag, and /3153-2/ + /1010/ use numeric post IDs as URLs.',
    status: 'partial',
    impact: 'Medium',
    effort: 'Low',
    owner: 'Engineering / SEO Code',
    implementationNote:
      'Done: Populated <h1>Diabetic Eye Check Before Cataract Surgery</h1> on /3153-2/ and added Change Slug + Auto English Slug controls in /admin/. Pending: Rename /3153-2/ & /1010/ with 301 redirects.',
  },

  // STRUCTURED DATA
  {
    id: 's1',
    section: 'Structured Data',
    title: 'Upgrade LocalBusiness to MedicalClinic with postcode, geo, hours, social links & valid logo',
    auditDetail: 'Audit flagged generic LocalBusiness, missing postcode/hours/coordinates/sameAs, and broken wp-content logo URL (404).',
    status: 'done',
    impact: 'High',
    effort: 'Low',
    owner: 'Engineering / SEO Code',
    implementationNote:
      'buildMedicalClinicSchema() outputs valid MedicalClinic JSON-LD with logo.png, postcode 144401, geo (31.216032, 75.775227), Mon-Sun hours, and social profiles.',
  },
  {
    id: 's2',
    section: 'Structured Data',
    title: 'Keep FAQPage schema only on pages where FAQ questions visually appear',
    auditDetail: 'Homepage FAQs appeared across all 339 live pages even where no FAQs existed.',
    status: 'done',
    impact: 'Medium',
    effort: 'Low',
    owner: 'Engineering / SEO Code',
    implementationNote:
      'FAQPage JSON-LD is restricted strictly to / and /faqs/ (dynamically synced from MySQL FAQs Manager) and removed from all service/blog pages.',
  },
  {
    id: 's3',
    section: 'Structured Data',
    title: 'Add Article schema to all blog posts and Physician schema to doctor profiles',
    auditDetail: 'Only 1 post had Article markup; neither doctor page had Physician markup.',
    status: 'done',
    impact: 'Medium',
    effort: 'Low',
    owner: 'Engineering / SEO Code',
    implementationNote:
      'All blog routes emit Article JSON-LD (headline, author Person link, publisher MedicalOrganization, image, dates); both doctor profiles emit Physician schema.',
  },

  // CRAWLING & SPEED
  {
    id: 'c1',
    section: 'Crawling & Speed',
    title: 'Set accurate <html lang="hi"> and <html lang="pa"> on Hindi & Punjabi pages',
    auditDetail: '81+ non-English pages declared lang="en" in HTML root.',
    status: 'done',
    impact: 'Medium',
    effort: 'Low',
    owner: 'Engineering / SEO Code',
    implementationNote:
      'detectPageHtmlLang() detects Devanagari/Gurmukhi text in (site)/layout.tsx and sets lang="hi" (112 pages), lang="pa" (6 pages), or lang="en".',
  },
  {
    id: 'c2',
    section: 'Crawling & Speed',
    title: 'Preserve real lastmod dates in sitemap.xml (avoid single bulk-migration date)',
    auditDetail: 'All sitemap <lastmod> entries showed 9 December 2026 after seeding.',
    status: 'done',
    impact: 'Low',
    effort: 'Low',
    owner: 'Engineering / SEO Code',
    implementationNote:
      'listDbPagesMeta() + buildDynamicSitemapEntries() check updated_at > created_at + 5s so unedited seeded pages retain their original historical dates.',
  },
  {
    id: 'c3',
    section: 'Crawling & Speed',
    title: 'Convert oversized 1.6-1.9 MB blog PNGs to WebP < 150 KB & optimize LCP assets',
    auditDetail: 'Large PNG infographics slowed mobile LCP (3.8s on homepage); Font Awesome CSS/fonts total ~480 KB.',
    status: 'partial',
    impact: 'Medium',
    effort: 'Medium',
    owner: 'Engineering / SEO Code',
    implementationNote:
      'Done: Converted 1.90 MB Cataract & 1.60 MB Macular PNGs to WebP (75.7 KB & 60.8 KB), preloaded local fonts & hero WebP, deferred non-critical CSS. Pending: Replace full Font Awesome font kit with SVG/subset icons if further LCP reduction is needed.',
  },
  {
    id: 'c4',
    section: 'Crawling & Speed',
    title: 'Shorten 185+ page titles exceeding 60 characters & add missing alt text on 22 images',
    auditDetail: 'Long SEO titles get truncated in SERPs; 22 images across the site lacked alt attributes.',
    status: 'pending',
    impact: 'Medium',
    effort: 'Medium',
    owner: 'Editorial / Medical Team',
    implementationNote:
      'Editable directly in /admin/ -> SEO Manager (with suggested <60-char titles from audit for Homepage, LASIK, Cataract, Contoura, and Dr. Akshay Mitra).',
  },

  // CONTENT & TRUST
  {
    id: 'e1',
    section: 'Content & Trust',
    title: 'Replace unverified superlative claims ("No. 1 in Punjab", "1M+ patients") with NABH facts',
    auditDetail: 'Health content trust guidelines require verifiable accreditation and realistic patient metrics.',
    status: 'pending',
    impact: 'High',
    effort: 'Low',
    owner: 'Editorial / Medical Team',
    implementationNote:
      'Pending copy update across Homepage, About, and Service pages via /admin/.',
  },
  {
    id: 'e2',
    section: 'Content & Trust',
    title: 'Consolidate duplicate/overlapping blog articles & audit outbound clinic links',
    auditDetail: 'Duplicate pairs for contact lens overwear, retinal detachment signs, and autoimmune disease (90% overlap); multiple Contoura guides; outbound links to manashospitals.com, neurocitihospital.com, anantaayurveda.co.uk.',
    status: 'pending',
    impact: 'Medium',
    effort: 'Medium',
    owner: 'Editorial / Medical Team',
    implementationNote:
      'Choose canonical winner per duplicate topic, remove/noindex weaker post via /admin/, add 301 redirect in next.config.mjs, and remove off-topic clinic links.',
  },

  // LOCAL SEO & NEW PAGES
  {
    id: 'l1',
    section: 'Local SEO & Pages',
    title: 'Create dedicated high-intent pages (LASIK Cost Punjab, Cataract Cost Phagwara, ICL Surgery, Hindi/Punjabi LASIK with hreflang)',
    auditDetail: 'Competitors (Brar Eye, EyeMantra) win local cost queries with procedure tables and EMI terms; FAQs mention ICL surgery without a dedicated service page.',
    status: 'pending',
    impact: 'High',
    effort: 'Medium',
    owner: 'Editorial / Medical Team',
    implementationNote:
      'Can be created directly from /admin/ -> "+ Add SEO Landing Page" once approved pricing tables and medical copy are finalized.',
  },
  {
    id: 'l2',
    section: 'Local SEO & Pages',
    title: 'Review Google Search Console, Google Business Profile & real-user Core Web Vitals',
    auditDetail: 'Listed under "Not checked" in the audit (requires Search Console & GBP access and field CrUX data).',
    status: 'pending',
    impact: 'Medium',
    effort: 'Low',
    owner: 'Domain / Ops',
    implementationNote:
      'Verify live deployment in Google Search Console after pushing latest Next.js build, resubmit sitemap.xml, and request re-indexing on updated routes.',
  },
];

const STATUS_META: Record<ItemStatus, { label: string; bg: string; fg: string; border: string }> = {
  done: { label: 'Done', bg: '#DCFCE7', fg: '#166534', border: '#86EFAC' },
  partial: { label: 'In Progress / Partial', bg: '#E0F2FE', fg: '#075985', border: '#7DD3FC' },
  pending: { label: 'Pending', bg: '#FEF3C7', fg: '#92400E', border: '#FCD34D' },
};

const IMPACT_META: Record<'High' | 'Medium' | 'Low', { bg: string; fg: string }> = {
  High: { bg: '#FEE2E2', fg: '#991B1B' },
  Medium: { bg: '#EDE9FE', fg: '#5B21B6' },
  Low: { bg: '#F1F5F9', fg: '#334155' },
};

const SECTIONS: Array<'All' | AuditSection> = [
  'All',
  'Priority Fixes',
  'Technical SEO',
  'Structured Data',
  'Crawling & Speed',
  'Content & Trust',
  'Local SEO & Pages',
];

export function UpdateAuditTracker() {
  const [statusFilter, setStatusFilter] = useState<'all' | ItemStatus>('all');
  const [sectionFilter, setSectionFilter] = useState<'All' | AuditSection>('All');
  const [viewMode, setViewMode] = useState<'table' | 'columns'>('table');
  const [query, setQuery] = useState('');

  const counts = useMemo(() => {
    const done = AUDIT_POINTERS.filter((i) => i.status === 'done').length;
    const partial = AUDIT_POINTERS.filter((i) => i.status === 'partial').length;
    const pending = AUDIT_POINTERS.filter((i) => i.status === 'pending').length;
    return { total: AUDIT_POINTERS.length, done, partial, pending };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return AUDIT_POINTERS.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (sectionFilter !== 'All' && item.section !== sectionFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.auditDetail.toLowerCase().includes(q) ||
        item.implementationNote.toLowerCase().includes(q) ||
        item.section.toLowerCase().includes(q)
      );
    });
  }, [statusFilter, sectionFilter, query]);

  return (
    <main id="main-content" style={{ background: '#F8FAFD', padding: '56px 0 72px' }}>
      <div className="auto-container">
        {/* Top Hero Banner */}
        <style>{`
          #update-hero-title { color: #ffffff !important; }
          #update-hero-subtitle { color: #e2e8f0 !important; }
        `}</style>
        <div
          className="p-4 p-md-5 mb-4 text-white"
          style={{
            background: 'linear-gradient(135deg, #002244 0%, #003B73 100%)',
            borderRadius: 20,
            boxShadow: '0 14px 36px rgba(0, 59, 115, 0.16)',
          }}
        >
          <span
            className="badge mb-3"
            style={{
              background: 'rgba(0, 163, 196, 0.25)',
              color: '#00E5FF',
              padding: '6px 14px',
              borderRadius: 20,
              fontSize: '0.82rem',
              fontWeight: 700,
            }}
          >
            SEO Audit &amp; Technical Implementation Tracker
          </span>
          <h1
            id="update-hero-title"
            className="text-white"
            style={{ fontSize: 'clamp(1.65rem, 3vw, 2.3rem)', fontWeight: 800, color: '#ffffff', marginBottom: 10 }}
          >
            Mitra Eye Hospital &mdash; Website &amp; SEO Audit Status (/update)
          </h1>
          <p
            id="update-hero-subtitle"
            style={{ color: '#E2E8F0', fontSize: '0.98rem', maxWidth: 820, marginBottom: 0, lineHeight: 1.65 }}
          >
            Consolidated tracking board for the December 23, 2026 SEO audit covering 360+ sitemap URLs, structured data,
            crawling fixes, performance optimization, medical E-E-A-T trust copy, and local SEO pages.
          </p>
        </div>

        {/* Summary KPI Strip */}
        <div className="row g-3 mb-4">
          <div className="col-6 col-md-3">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className="w-100 text-start bg-white p-3"
              style={{
                borderRadius: 14,
                border: statusFilter === 'all' ? '2px solid #003B73' : '1px solid #E2E8F0',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                Total Pointers
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#003B73', lineHeight: 1.2 }}>
                {counts.total}
              </div>
            </button>
          </div>
          <div className="col-6 col-md-3">
            <button
              type="button"
              onClick={() => setStatusFilter('done')}
              className="w-100 text-start bg-white p-3"
              style={{
                borderRadius: 14,
                border: statusFilter === 'done' ? '2px solid #166534' : '1px solid #E2E8F0',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#166534', textTransform: 'uppercase' }}>
                Done
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#15803D', lineHeight: 1.2 }}>
                {counts.done}
              </div>
            </button>
          </div>
          <div className="col-6 col-md-3">
            <button
              type="button"
              onClick={() => setStatusFilter('partial')}
              className="w-100 text-start bg-white p-3"
              style={{
                borderRadius: 14,
                border: statusFilter === 'partial' ? '2px solid #075985' : '1px solid #E2E8F0',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#075985', textTransform: 'uppercase' }}>
                Code Done / Copy Left
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0284C7', lineHeight: 1.2 }}>
                {counts.partial}
              </div>
            </button>
          </div>
          <div className="col-6 col-md-3">
            <button
              type="button"
              onClick={() => setStatusFilter('pending')}
              className="w-100 text-start bg-white p-3"
              style={{
                borderRadius: 14,
                border: statusFilter === 'pending' ? '2px solid #92400E' : '1px solid #E2E8F0',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#92400E', textTransform: 'uppercase' }}>
                Pending (Content/Ops)
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#B45309', lineHeight: 1.2 }}>
                {counts.pending}
              </div>
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div
          className="bg-white p-3 p-md-4 mb-4"
          style={{ borderRadius: 16, border: '1px solid #E2E8F0', boxShadow: '0 4px 16px rgba(0, 59, 115, 0.04)' }}
        >
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
            <div className="d-flex flex-wrap gap-2">
              {SECTIONS.map((sec) => {
                const active = sectionFilter === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setSectionFilter(sec)}
                    style={{
                      padding: '6px 13px',
                      borderRadius: 20,
                      fontSize: '0.84rem',
                      fontWeight: 700,
                      border: active ? '1px solid #003B73' : '1px solid #CBD5E1',
                      background: active ? '#003B73' : '#FFFFFF',
                      color: active ? '#FFFFFF' : '#334155',
                      cursor: 'pointer',
                    }}
                  >
                    {sec}
                  </button>
                );
              })}
            </div>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <div
                className="d-inline-flex p-1"
                style={{ background: '#F1F5F9', borderRadius: 10, border: '1px solid #E2E8F0' }}
              >
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  style={{
                    padding: '5px 12px',
                    borderRadius: 8,
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    border: 'none',
                    background: viewMode === 'table' ? '#003B73' : 'transparent',
                    color: viewMode === 'table' ? '#FFFFFF' : '#475569',
                    cursor: 'pointer',
                  }}
                >
                  Table View
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('columns')}
                  style={{
                    padding: '5px 12px',
                    borderRadius: 8,
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    border: 'none',
                    background: viewMode === 'columns' ? '#003B73' : 'transparent',
                    color: viewMode === 'columns' ? '#FFFFFF' : '#475569',
                    cursor: 'pointer',
                  }}
                >
                  Done vs Pending Columns
                </button>
              </div>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search pointers (schema, prices, doctors, /blog/)..."
                className="form-control"
                style={{ width: 280, maxWidth: '100%', borderRadius: 10, height: 38, fontSize: '0.88rem' }}
              />
            </div>
          </div>
          <div style={{ fontSize: '0.85rem', color: '#64748B' }}>
            Showing <strong>{filtered.length}</strong> of <strong>{counts.total}</strong> audit pointers
            {statusFilter !== 'all' && ` • Status: ${STATUS_META[statusFilter].label}`}
            {sectionFilter !== 'All' && ` • Section: ${sectionFilter}`}
          </div>
        </div>

        {/* TABLE VIEW (Structured Multi-Column Table on Desktop + Compact Cards on Mobile) */}
        {viewMode === 'table' ? (
          <div
            className="bg-white"
            style={{
              borderRadius: 16,
              border: '1px solid #E2E8F0',
              boxShadow: '0 6px 20px rgba(0, 59, 115, 0.05)',
              overflow: 'hidden',
            }}
          >
            <div className="d-none d-md-block table-responsive">
              <table className="table align-middle mb-0" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#003B73', color: '#FFFFFF', fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                    <th style={{ padding: '14px 16px', width: '11%', borderBottom: 'none' }}>Ref / Group</th>
                    <th style={{ padding: '14px 16px', width: '32%', borderBottom: 'none' }}>Audit Pointer &amp; Finding</th>
                    <th style={{ padding: '14px 16px', width: '33%', borderBottom: 'none' }}>Implementation / Pending Action</th>
                    <th style={{ padding: '14px 16px', width: '13%', borderBottom: 'none' }}>Priority &amp; Owner</th>
                    <th style={{ padding: '14px 16px', width: '11%', textAlign: 'center', borderBottom: 'none' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center p-5" style={{ color: '#64748B' }}>
                        No audit pointers match your current filters.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((item, idx) => {
                      const st = STATUS_META[item.status];
                      const imp = IMPACT_META[item.impact];
                      return (
                        <tr
                          key={item.id}
                          style={{
                            background: idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC',
                            borderBottom: '1px solid #E2E8F0',
                            verticalAlign: 'top',
                          }}
                        >
                          <td style={{ padding: '14px 16px' }}>
                            <div style={{ fontWeight: 800, color: '#003B73', fontSize: '0.85rem', marginBottom: 4 }}>
                              {item.priorityNo ? `#${item.priorityNo}` : item.id.toUpperCase()}
                            </div>
                            <span
                              style={{
                                display: 'inline-block',
                                background: '#EFF6FF',
                                color: '#1E40AF',
                                fontSize: '0.73rem',
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: 12,
                              }}
                            >
                              {item.section}
                            </span>
                          </td>
                          <td style={{ padding: '14px 16px' }}>
                            <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.94rem', marginBottom: 4, lineHeight: 1.4 }}>
                              {item.title}
                            </div>
                            <div style={{ fontSize: '0.84rem', color: '#475569', lineHeight: 1.5 }}>
                              {item.auditDetail}
                            </div>
                          </td>
                          <td style={{ padding: '14px 16px', fontSize: '0.85rem', color: '#1E293B', lineHeight: 1.55 }}>
                            {item.implementationNote}
                          </td>
                          <td style={{ padding: '14px 16px' }}>
                            <div className="d-flex flex-wrap gap-1 mb-2">
                              <span
                                style={{
                                  background: imp.bg,
                                  color: imp.fg,
                                  padding: '2px 8px',
                                  borderRadius: 12,
                                  fontSize: '0.73rem',
                                  fontWeight: 700,
                                }}
                              >
                                {item.impact}
                              </span>
                              <span
                                style={{
                                  background: '#F1F5F9',
                                  color: '#475569',
                                  padding: '2px 8px',
                                  borderRadius: 12,
                                  fontSize: '0.73rem',
                                  fontWeight: 600,
                                }}
                              >
                                {item.effort} Effort
                              </span>
                            </div>
                            <div style={{ fontSize: '0.76rem', color: '#64748B', fontWeight: 600 }}>
                              {item.owner}
                            </div>
                          </td>
                          <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                background: st.bg,
                                color: st.fg,
                                border: `1px solid ${st.border}`,
                                padding: '4px 10px',
                                borderRadius: 20,
                                fontSize: '0.76rem',
                                fontWeight: 800,
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {st.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile Table Cards */}
            <div className="d-md-none p-3 d-flex flex-column gap-3">
              {filtered.map((item) => {
                const st = STATUS_META[item.status];
                const imp = IMPACT_META[item.impact];
                return (
                  <div
                    key={item.id}
                    style={{
                      border: '1px solid #E2E8F0',
                      borderLeft: `4px solid ${st.fg}`,
                      borderRadius: 12,
                      padding: 14,
                      background: '#FFFFFF',
                    }}
                  >
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                      <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#003B73' }}>
                        {item.priorityNo ? `Priority #${item.priorityNo}` : item.section}
                      </span>
                      <span
                        style={{
                          background: st.bg,
                          color: st.fg,
                          border: `1px solid ${st.border}`,
                          padding: '2px 9px',
                          borderRadius: 16,
                          fontSize: '0.73rem',
                          fontWeight: 800,
                        }}
                      >
                        {st.label}
                      </span>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0F172A', marginBottom: 4 }}>
                      {item.title}
                    </div>
                    <div style={{ fontSize: '0.83rem', color: '#475569', marginBottom: 8 }}>{item.auditDetail}</div>
                    <div style={{ fontSize: '0.82rem', background: '#F8FAFC', padding: 8, borderRadius: 8, color: '#1E293B', marginBottom: 8 }}>
                      {item.implementationNote}
                    </div>
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <span style={{ background: imp.bg, color: imp.fg, padding: '2px 8px', borderRadius: 12, fontSize: '0.72rem', fontWeight: 700 }}>
                        Impact: {item.impact}
                      </span>
                      <span style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 600 }}>{item.owner}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* 2-COLUMN COMPARISON VIEW: DONE VS PENDING / IN PROGRESS */
          <div className="row g-4">
            <div className="col-lg-6">
              <div
                className="bg-white h-100"
                style={{
                  borderRadius: 16,
                  border: '1px solid #BBF7D0',
                  boxShadow: '0 6px 20px rgba(22, 101, 52, 0.06)',
                  overflow: 'hidden',
                }}
              >
                <div className="px-4 py-3 d-flex align-items-center justify-content-between" style={{ background: '#DCFCE7', borderBottom: '1px solid #BBF7D0' }}>
                  <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#166534', margin: 0 }}>
                    Completed (Done)
                  </h2>
                  <span style={{ background: '#166534', color: '#FFFFFF', fontSize: '0.78rem', fontWeight: 800, padding: '2px 10px', borderRadius: 16 }}>
                    {filtered.filter((i) => i.status === 'done').length}
                  </span>
                </div>
                <div className="p-3 d-flex flex-column gap-3">
                  {filtered
                    .filter((i) => i.status === 'done')
                    .map((item) => (
                      <div key={item.id} className="p-3" style={{ background: '#F8FAFC', borderRadius: 12, border: '1px solid #E2E8F0' }}>
                        <div className="d-flex justify-content-between gap-2 mb-1">
                          <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#003B73' }}>
                            {item.priorityNo ? `Priority #${item.priorityNo}` : item.section}
                          </span>
                          <span style={{ fontSize: '0.73rem', fontWeight: 700, color: '#166534' }}>Done</span>
                        </div>
                        <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.94rem', marginBottom: 4 }}>{item.title}</div>
                        <div style={{ fontSize: '0.84rem', color: '#334155', lineHeight: 1.5 }}>{item.implementationNote}</div>
                      </div>
                    ))}
                </div>
              </div>
            </div>

            <div className="col-lg-6">
              <div
                className="bg-white h-100"
                style={{
                  borderRadius: 16,
                  border: '1px solid #FDE68A',
                  boxShadow: '0 6px 20px rgba(146, 64, 14, 0.06)',
                  overflow: 'hidden',
                }}
              >
                <div className="px-4 py-3 d-flex align-items-center justify-content-between" style={{ background: '#FEF3C7', borderBottom: '1px solid #FDE68A' }}>
                  <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#92400E', margin: 0 }}>
                    Pending &amp; Partial Action Items
                  </h2>
                  <span style={{ background: '#92400E', color: '#FFFFFF', fontSize: '0.78rem', fontWeight: 800, padding: '2px 10px', borderRadius: 16 }}>
                    {filtered.filter((i) => i.status !== 'done').length}
                  </span>
                </div>
                <div className="p-3 d-flex flex-column gap-3">
                  {filtered
                    .filter((i) => i.status !== 'done')
                    .map((item) => {
                      const st = STATUS_META[item.status];
                      return (
                        <div key={item.id} className="p-3" style={{ background: '#F8FAFC', borderRadius: 12, border: '1px solid #E2E8F0' }}>
                          <div className="d-flex justify-content-between gap-2 mb-1">
                            <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#003B73' }}>
                              {item.priorityNo ? `Priority #${item.priorityNo}` : item.section}
                            </span>
                            <span
                              style={{
                                background: st.bg,
                                color: st.fg,
                                border: `1px solid ${st.border}`,
                                padding: '1px 8px',
                                borderRadius: 12,
                                fontSize: '0.72rem',
                                fontWeight: 800,
                              }}
                            >
                              {st.label}
                            </span>
                          </div>
                          <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.94rem', marginBottom: 4 }}>{item.title}</div>
                          <div style={{ fontSize: '0.84rem', color: '#334155', lineHeight: 1.5 }}>{item.implementationNote}</div>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
