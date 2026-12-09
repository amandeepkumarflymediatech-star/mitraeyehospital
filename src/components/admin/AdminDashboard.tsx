'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import type { PageData } from '@/types/site';
import type { EditableSiteSettings } from '@/lib/db';
import { extractEditableBlogFields } from '@/lib/blog-parser';

const BlogCkEditor = dynamic(() => import('@/components/admin/BlogCkEditor'), {
  ssr: false,
  loading: () => (
    <div style={{ padding: 16, border: '1px solid #CBD5E1', borderRadius: 10, color: '#64748B', fontSize: 13 }}>
      Loading CKEditor 5...
    </div>
  ),
});

interface AdminDashboardProps {
  initialAuthenticated: boolean;
  mysqlConfigured: boolean;
  adminConfigured: boolean;
}

type NavSection =
  | 'overview'
  | 'pages-all'
  | 'pages-blog'
  | 'pages-service'
  | 'pages-primary'
  | 'seo-manager'
  | 'faqs'
  | 'scripts'
  | 'settings'
  | 'seo-files'
  | 'inquiries';

interface SeoListItem {
  routePath: string;
  decodedPath: string;
  category: string;
  title: string;
  metaDescription: string;
  ogImage: string | null;
  source: 'mysql' | 'json';
  updatedAt?: string;
}

interface FaqAdminItem {
  id: number;
  question: string;
  answerHtml: string;
  category: string;
  showOnHome: boolean;
  showOnFaqsPage: boolean;
  isActive: boolean;
  sortOrder: number;
}

interface PageListItem {
  routePath: string;
  decodedPath: string;
  category: string;
  title: string;
  metaDescription: string;
  wordCount: number;
  ogImage: string | null;
  source: 'mysql' | 'static' | 'mysql-override';
  updatedAt?: string;
}

interface PageCounts {
  all: number;
  blog: number;
  service: number;
  primary: number;
  mysql: number;
}

interface InquiryItem {
  id: number;
  request_type: 'booking' | 'contact';
  name: string;
  phone: string;
  email: string | null;
  doctor: string | null;
  service: string | null;
  preferred_date: string | null;
  preferred_time: string | null;
  message: string | null;
  source_page: string | null;
  mail_sent: number;
  status: 'new' | 'contacted' | 'confirmed' | 'closed';
  created_at: string;
}

function safeDecodeUrl(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function slugifyTitle(title: string): string {
  const slug = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug ? `/${slug}/` : '/';
}

const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'Dashboard Overview',
  'pages-all': 'All Website Pages',
  'pages-blog': 'Blogs & Medical Articles',
  'pages-service': 'Specialty Service Pages',
  'pages-primary': 'Primary Hospital Pages',
  'seo-manager': 'SEO Manager (Create, Read, Update, Delete)',
  faqs: 'Dynamic FAQs Manager (Home & /faqs/)',
  scripts: 'Global Header & Footer Scripts',
  settings: 'Dynamic Site Info & Social Links',
  'seo-files': 'Dynamic Sitemap, Robots & LLMs.txt',
  inquiries: 'Appointment Bookings & Contact Leads',
};

function PaginationBar({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  sizeOptions = [6, 8, 12, 20],
  unitLabel = 'items',
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange?: (nextSize: number) => void;
  sizeOptions?: number[];
  unitLabel?: string;
}) {
  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);

  const pageNumbers: number[] = [];
  const winStart = Math.max(1, page - 2);
  const winEnd = Math.min(totalPages, page + 2);
  for (let p = winStart; p <= winEnd; p++) {
    pageNumbers.push(p);
  }

  return (
    <div className="adm-pagination">
      <div className="adm-pagination-info">
        Showing {start}–{end} of {totalItems} {unitLabel} (Page {page} / {totalPages})
      </div>

      <div className="adm-pagination-controls">
        {onPageSizeChange && (
          <select
            className="adm-select"
            style={{ width: 92, padding: '5px 8px', fontSize: 12.5 }}
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            aria-label="Items per page"
          >
            {sizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt} / pg
              </option>
            ))}
          </select>
        )}

        <button
          type="button"
          className="adm-page-btn"
          disabled={page <= 1}
          onClick={() => onPageChange(1)}
          title="First page"
        >
          «
        </button>
        <button
          type="button"
          className="adm-page-btn"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Prev
        </button>

        {pageNumbers.map((num) => (
          <button
            key={num}
            type="button"
            className={`adm-page-btn ${num === page ? 'active' : ''}`}
            onClick={() => onPageChange(num)}
          >
            {num}
          </button>
        ))}

        <button
          type="button"
          className="adm-page-btn"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
        <button
          type="button"
          className="adm-page-btn"
          disabled={page >= totalPages}
          onClick={() => onPageChange(totalPages)}
          title="Last page"
        >
          »
        </button>
      </div>
    </div>
  );
}

export function AdminDashboard({
  initialAuthenticated,
  mysqlConfigured,
  adminConfigured,
}: AdminDashboardProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const [section, setSection] = useState<NavSection>('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Overview recent leads pagination
  const [overviewPage, setOverviewPage] = useState(1);

  // Pages & Blogs state (paginated)
  const [query, setQuery] = useState('');
  const [pagesPage, setPagesPage] = useState(1);
  const [pagesPageSize, setPagesPageSize] = useState(7);
  const [pagesTotalPages, setPagesTotalPages] = useState(1);
  const [pages, setPages] = useState<PageListItem[]>([]);
  const [pagesTotal, setPagesTotal] = useState(0);
  const [counts, setCounts] = useState<PageCounts>({ all: 0, blog: 0, service: 0, primary: 0, mysql: 0 });
  const [pagesLoading, setPagesLoading] = useState(false);

  // Editor & Reader state (tabbed so no vertical scrolling)
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<'new-blog' | 'new-seo-page' | 'edit-page'>('new-blog');
  const [useBlogTemplate, setUseBlogTemplate] = useState(true);
  const [editorTab, setEditorTab] = useState<'content' | 'seo' | 'schema'>('content');
  const [editorPreview, setEditorPreview] = useState(false);
  const [editorError, setEditorError] = useState('');
  const [editorNotice, setEditorNotice] = useState('');
  const [slugLocked, setSlugLocked] = useState(false);
  const [originalRoutePath, setOriginalRoutePath] = useState('');
  const [editSlugUnlocked, setEditSlugUnlocked] = useState(false);
  const [savingPage, setSavingPage] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  // Read / View modal state
  const [viewPage, setViewPage] = useState<PageData | null>(null);
  const [viewLoading, setViewLoading] = useState(false);

  const [formState, setFormState] = useState({
    routePath: '/',
    category: 'blog',
    title: '',
    h1: '',
    metaDescription: '',
    metaKeywords: '',
    canonicalUrl: '',
    ogTitle: '',
    ogDescription: '',
    ogImage: '',
    twitterTitle: '',
    twitterDescription: '',
    jsonLdRaw: '',
    categoryLabel: 'Eye Care',
    author: 'Dr. Harinder Mitra',
    publishedDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    featuredImage: '',
    bodyHtml: '<h2>Overview</h2>\n<p>Write your medical article content here...</p>',
    mainHtml: '',
  });

  // Global Scripts state (sub-tabbed: Header | Footer)
  const [scriptsTab, setScriptsTab] = useState<'header' | 'footer'>('header');
  const [headerScripts, setHeaderScripts] = useState('');
  const [footerScripts, setFooterScripts] = useState('');
  const [scriptsUpdatedAt, setScriptsUpdatedAt] = useState<string | undefined>();
  const [savingScripts, setSavingScripts] = useState(false);

  // Site Settings state (sub-tabbed: Contact & Hours | Social Links)
  const [settingsTab, setSettingsTab] = useState<'contact' | 'social'>('contact');
  const [siteSettings, setSiteSettings] = useState<EditableSiteSettings>({
    siteName: 'Mitra Eye Hospital & Lasik Laser Centre',
    email: 'mitraeyehospital@gmail.com',
    phone: '95011-16997',
    receptionPhone: '98888-18840',
    whatsappNumber: '919501116997',
    address: 'Patel Nagar, Hargobind Nagar, Phagwara, Punjab 144401',
    schedule: 'Mon – Sat: 10:00 AM – 6:00 PM | Sunday: 10:00 AM – 2:00 PM',
    facebookUrl: 'https://www.facebook.com/mitraeyecare/',
    instagramUrl: 'https://www.instagram.com/mitraeyehospitals/',
    youtubeUrl: 'https://www.youtube.com/channel/UCiFbE7cWZ9fco17CIYcDU-Q/videos',
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // SEO Files state (sub-tabbed + paginated llms.txt preview)
  const [seoFilesTab, setSeoFilesTab] = useState<'config' | 'robots' | 'llms'>('config');
  const [robotsOverride, setRobotsOverride] = useState('');
  const [llmsExtraSection, setLlmsExtraSection] = useState('');
  const [sitemapExcludedText, setSitemapExcludedText] = useState('');
  const [previewRobots, setPreviewRobots] = useState('');
  const [previewLlmsPage, setPreviewLlmsPage] = useState('');
  const [llmsPage, setLlmsPage] = useState(1);
  const [llmsPageSize, setLlmsPageSize] = useState(14);
  const [llmsTotalLines, setLlmsTotalLines] = useState(0);
  const [llmsTotalPages, setLlmsTotalPages] = useState(1);
  const [savingSeoFiles, setSavingSeoFiles] = useState(false);

  // Inquiries state (server-side paginated)
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [inquiriesTotal, setInquiriesTotal] = useState(0);
  const [inquiriesPage, setInquiriesPage] = useState(1);
  const [inquiriesPageSize, setInquiriesPageSize] = useState(6);
  const [inquiriesTotalPages, setInquiriesTotalPages] = useState(1);
  const [inquiriesLoading, setInquiriesLoading] = useState(false);
  const [inquiryTypeFilter, setInquiryTypeFilter] = useState<'all' | 'booking' | 'contact'>('all');
  const [inquirySearch, setInquirySearch] = useState('');

  // SEO Manager state (/api/admin/seo)
  const [seoQuery, setSeoQuery] = useState('');
  const [seoPage, setSeoPage] = useState(1);
  const [seoPageSize, setSeoPageSize] = useState(7);
  const [seoTotal, setSeoTotal] = useState(0);
  const [seoTotalPages, setSeoTotalPages] = useState(1);
  const [seoItems, setSeoItems] = useState<SeoListItem[]>([]);
  const [seoLoading, setSeoLoading] = useState(false);

  // Dynamic FAQs state (/api/admin/faqs)
  const [faqQuery, setFaqQuery] = useState('');
  const [faqPage, setFaqPage] = useState(1);
  const [faqPageSize, setFaqPageSize] = useState(6);
  const [faqTotal, setFaqTotal] = useState(0);
  const [faqTotalPages, setFaqTotalPages] = useState(1);
  const [faqItems, setFaqItems] = useState<FaqAdminItem[]>([]);
  const [faqLoading, setFaqLoading] = useState(false);
  const [faqModalOpen, setFaqModalOpen] = useState(false);
  const [faqSaving, setFaqSaving] = useState(false);
  const [faqError, setFaqError] = useState('');
  const [faqForm, setFaqForm] = useState({
    id: 0,
    question: '',
    answerHtml: '<p></p>',
    category: 'General',
    sortOrder: 0,
    showOnHome: true,
    showOnFaqsPage: true,
    isActive: true,
  });

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  const activeCategoryParam = useMemo(() => {
    if (section === 'pages-blog') return 'blog';
    if (section === 'pages-service') return 'service';
    if (section === 'pages-primary') return 'primary';
    return 'all';
  }, [section]);

  const fetchPages = useCallback(async () => {
    setPagesLoading(true);
    try {
      const res = await fetch(
        `/api/admin/pages?q=${encodeURIComponent(query)}&category=${encodeURIComponent(
          activeCategoryParam
        )}&page=${pagesPage}&pageSize=${pagesPageSize}`
      );
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (data.success) {
        setPages(data.items || []);
        setPagesTotal(data.total || 0);
        setPagesTotalPages(data.totalPages || 1);
        if (data.counts) setCounts(data.counts);
      }
    } finally {
      setPagesLoading(false);
    }
  }, [query, activeCategoryParam, pagesPage, pagesPageSize]);

  const fetchScripts = useCallback(async () => {
    const res = await fetch('/api/admin/scripts');
    if (res.status === 401) {
      setAuthenticated(false);
      return;
    }
    const data = await res.json();
    if (data.success) {
      setHeaderScripts(data.headerScripts || '');
      setFooterScripts(data.footerScripts || '');
      setScriptsUpdatedAt(data.updatedAt);
    }
  }, []);

  const fetchSettings = useCallback(async () => {
    const res = await fetch('/api/admin/settings');
    if (res.status === 401) {
      setAuthenticated(false);
      return;
    }
    const data = await res.json();
    if (data.success && data.settings) {
      setSiteSettings(data.settings);
    }
  }, []);

  const fetchSeoFiles = useCallback(async () => {
    const res = await fetch(`/api/admin/seo-files?llmsPage=${llmsPage}&llmsPageSize=${llmsPageSize}`);
    if (res.status === 401) {
      setAuthenticated(false);
      return;
    }
    const data = await res.json();
    if (data.success && data.config) {
      setRobotsOverride(data.config.robotsTxtOverride || '');
      setLlmsExtraSection(data.config.llmsExtraSection || '');
      setSitemapExcludedText((data.config.sitemapExcludedRoutes || []).join('\n'));
      setPreviewRobots(data.previewRobots || '');
      setPreviewLlmsPage(data.previewLlmsPage || '');
      setLlmsTotalLines(data.llmsTotalLines || 0);
      setLlmsTotalPages(data.llmsTotalPages || 1);
    }
  }, [llmsPage, llmsPageSize]);

  const fetchInquiries = useCallback(async () => {
    setInquiriesLoading(true);
    try {
      const res = await fetch(
        `/api/admin/inquiries?page=${inquiriesPage}&pageSize=${inquiriesPageSize}&type=${encodeURIComponent(
          inquiryTypeFilter
        )}&q=${encodeURIComponent(inquirySearch)}`
      );
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (data.success) {
        setInquiries(data.items || []);
        setInquiriesTotal(data.total || 0);
        setInquiriesTotalPages(data.totalPages || 1);
      }
    } finally {
      setInquiriesLoading(false);
    }
  }, [inquiriesPage, inquiriesPageSize, inquiryTypeFilter, inquirySearch]);

  useEffect(() => {
    if (!authenticated) return;
    fetchPages();
  }, [authenticated, fetchPages]);

  useEffect(() => {
    if (!authenticated) return;
    fetchInquiries();
  }, [authenticated, fetchInquiries]);

  useEffect(() => {
    if (!authenticated) return;
    fetchSeoFiles();
  }, [authenticated, fetchSeoFiles]);

  useEffect(() => {
    if (!authenticated) return;
    fetchScripts();
    fetchSettings();
  }, [authenticated, fetchScripts, fetchSettings]);

  const fetchSeoList = useCallback(async () => {
    setSeoLoading(true);
    try {
      const res = await fetch(
        `/api/admin/seo?q=${encodeURIComponent(seoQuery)}&page=${seoPage}&pageSize=${seoPageSize}`
      );
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (data.success) {
        setSeoItems(data.items || []);
        setSeoTotal(data.total || 0);
        setSeoTotalPages(data.totalPages || 1);
      }
    } finally {
      setSeoLoading(false);
    }
  }, [seoQuery, seoPage, seoPageSize]);

  const fetchFaqsList = useCallback(async () => {
    setFaqLoading(true);
    try {
      const res = await fetch(
        `/api/admin/faqs?q=${encodeURIComponent(faqQuery)}&page=${faqPage}&pageSize=${faqPageSize}`
      );
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (data.success) {
        setFaqItems(data.items || []);
        setFaqTotal(data.total || 0);
        setFaqTotalPages(data.totalPages || 1);
      }
    } finally {
      setFaqLoading(false);
    }
  }, [faqQuery, faqPage, faqPageSize]);

  useEffect(() => {
    if (!authenticated) return;
    fetchSeoList();
  }, [authenticated, fetchSeoList]);

  useEffect(() => {
    if (!authenticated) return;
    fetchFaqsList();
  }, [authenticated, fetchFaqsList]);

  const selectSection = (next: NavSection) => {
    setSection(next);
    setPagesPage(1);
    setDrawerOpen(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setLoginError(data.message || 'Invalid credentials');
        return;
      }
      setAuthenticated(true);
      setPassword('');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    setAuthenticated(false);
  };

  const openNewBlogEditor = () => {
    setEditorMode('new-blog');
    setUseBlogTemplate(true);
    setEditorTab('content');
    setEditorPreview(false);
    setEditorError('');
    setEditorNotice('');
    setSlugLocked(false);
    setOriginalRoutePath('');
    setEditSlugUnlocked(false);
    setFormState({
      routePath: '',
      category: 'blog',
      title: '',
      h1: '',
      metaDescription: '',
      metaKeywords: '',
      canonicalUrl: '',
      ogTitle: '',
      ogDescription: '',
      ogImage: '',
      twitterTitle: '',
      twitterDescription: '',
      jsonLdRaw: '',
      categoryLabel: 'Eye Care',
      author: 'Dr. Harinder Mitra',
      publishedDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      featuredImage: '',
      bodyHtml: '<h2>Overview</h2>\n<p>Write your medical article content here...</p>',
      mainHtml: '',
    });
    setEditorOpen(true);
    setDrawerOpen(false);
  };

  const openNewSeoPageEditor = () => {
    setEditorMode('new-seo-page');
    setUseBlogTemplate(false);
    setEditorTab('content');
    setEditorPreview(false);
    setEditorError('');
    setEditorNotice('');
    setSlugLocked(false);
    setOriginalRoutePath('');
    setEditSlugUnlocked(false);
    setFormState({
      routePath: '',
      category: 'primary',
      title: '',
      h1: '',
      metaDescription: '',
      metaKeywords: '',
      canonicalUrl: '',
      ogTitle: '',
      ogDescription: '',
      ogImage: '',
      twitterTitle: '',
      twitterDescription: '',
      jsonLdRaw: '',
      categoryLabel: 'Specialized Eye Care',
      author: 'Mitra Eye Hospital',
      publishedDate: '',
      featuredImage: '',
      bodyHtml: '<h2>Overview</h2>\n<p>Write your SEO landing page content here...</p>',
      mainHtml: '',
    });
    setEditorOpen(true);
    setDrawerOpen(false);
  };

  const openReadPage = async (routePath: string) => {
    setViewLoading(true);
    try {
      const res = await fetch(`/api/admin/pages?routePath=${encodeURIComponent(routePath)}`);
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast('err', data.message || 'Failed to load page details.');
        return;
      }
      setViewPage(data.page as PageData);
    } finally {
      setViewLoading(false);
    }
  };

  const openEditPage = async (
    routePath: string,
    initialTab: 'content' | 'seo' | 'schema' = 'content'
  ) => {
    const res = await fetch(`/api/admin/pages?routePath=${encodeURIComponent(routePath)}`);
    const data = await res.json();
    if (!res.ok || !data.success) {
      showToast('err', data.message || 'Failed to load page data.');
      return;
    }
    const p: PageData = data.page;
    const extracted = extractEditableBlogFields(p);
    const isBlogStructured = p.category === 'blog' && extracted.isStructuredBlog;
    const readableRoute = safeDecodeUrl(p.decodedPath || p.routePath);

    setEditorMode('edit-page');
    setUseBlogTemplate(isBlogStructured);
    setEditorTab(initialTab);
    setEditorPreview(false);
    setEditorError('');
    setEditorNotice('');
    setSlugLocked(true);
    setOriginalRoutePath(p.routePath);
    setEditSlugUnlocked(false);
    setFormState({
      routePath: readableRoute,
      category: p.category,
      title: p.seo.title || '',
      h1: p.seo.headings?.h1?.[0] || '',
      metaDescription: p.seo.metaDescription || '',
      metaKeywords: p.seo.metaKeywords || '',
      canonicalUrl: safeDecodeUrl(p.seo.canonical || `https://www.mitraeyehospital.com${readableRoute}`),
      ogTitle: p.seo.openGraph?.['og:title'] || '',
      ogDescription: p.seo.openGraph?.['og:description'] || '',
      ogImage: p.seo.openGraph?.['og:image'] || extracted.featuredImage || '',
      twitterTitle: p.seo.twitter?.['twitter:title'] || '',
      twitterDescription: p.seo.twitter?.['twitter:description'] || '',
      jsonLdRaw: p.seo.jsonLd?.length ? JSON.stringify(p.seo.jsonLd, null, 2) : '',
      categoryLabel: extracted.categoryLabel,
      author: extracted.author,
      publishedDate: extracted.publishedDate,
      featuredImage: extracted.featuredImage,
      bodyHtml: extracted.bodyHtml || '',
      mainHtml: p.content.mainHtml || '',
    });
    setEditorOpen(true);
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>, targetField: 'featured' | 'og' = 'featured') => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingImg(true);
    setEditorError('');
    setEditorNotice('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload/', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setEditorError(data.message || 'Image upload failed');
        return;
      }
      setFormState((prev) => ({
        ...prev,
        featuredImage: targetField === 'featured' ? data.url : prev.featuredImage,
        ogImage: targetField === 'og' ? data.url : prev.ogImage || data.url,
      }));
      setEditorNotice(`Uploaded local image: ${data.url}`);
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSavePage = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditorError('');
    setEditorNotice('');

    if (!formState.title.trim()) {
      setEditorTab('content');
      setEditorError('Page / SEO Title is required.');
      return;
    }
    if (!formState.routePath.trim()) {
      setEditorTab('content');
      setEditorError('URL Slug / Route Path is required (e.g. /my-new-page/).');
      return;
    }
    if (editorMode === 'edit-page' && !useBlogTemplate && !formState.mainHtml.trim()) {
      setEditorTab('content');
      setEditorError('Page Main HTML cannot be empty.');
      return;
    }
    if ((editorMode !== 'edit-page' || useBlogTemplate) && !formState.bodyHtml.trim()) {
      setEditorTab('content');
      setEditorError('Article / Page body content is required.');
      return;
    }

    setSavingPage(true);
    try {
      const res = await fetch('/api/admin/pages', {
        method: editorMode === 'edit-page' ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: editorMode,
          originalRoutePath: editorMode === 'edit-page' ? originalRoutePath : undefined,
          useBlogTemplate: editorMode === 'edit-page' ? useBlogTemplate : editorMode === 'new-blog',
          ...formState,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setEditorError(data.message || 'Failed to save page.');
        return;
      }
      showToast('ok', data.message || 'Saved successfully!');
      setEditorOpen(false);
      fetchPages();
      fetchSeoList();
    } finally {
      setSavingPage(false);
    }
  };

  const handleDeleteOverride = async (routePath: string) => {
    if (!confirm(`Delete MySQL entry / override for ${routePath}?`)) return;
    const res = await fetch(`/api/admin/pages?routePath=${encodeURIComponent(routePath)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast('ok', data.message);
      fetchPages();
      fetchSeoList();
    } else {
      showToast('err', data.message || 'Delete failed.');
    }
  };

  const openNewFaqModal = () => {
    setFaqError('');
    setFaqForm({
      id: 0,
      question: '',
      answerHtml: '<p></p>',
      category: 'General',
      sortOrder: faqTotal + 1,
      showOnHome: true,
      showOnFaqsPage: true,
      isActive: true,
    });
    setFaqModalOpen(true);
  };

  const openEditFaqModal = (f: FaqAdminItem) => {
    setFaqError('');
    setFaqForm({
      id: f.id,
      question: f.question,
      answerHtml: f.answerHtml,
      category: f.category || 'General',
      sortOrder: f.sortOrder,
      showOnHome: f.showOnHome,
      showOnFaqsPage: f.showOnFaqsPage,
      isActive: f.isActive,
    });
    setFaqModalOpen(true);
  };

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    setFaqError('');
    if (!faqForm.question.trim() || !faqForm.answerHtml.trim()) {
      setFaqError('Both FAQ question and answer are required.');
      return;
    }
    setFaqSaving(true);
    try {
      const isEdit = faqForm.id > 0;
      const res = await fetch('/api/admin/faqs', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(faqForm),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFaqError(data.message || 'Failed to save FAQ.');
        return;
      }
      showToast('ok', data.message || 'FAQ saved!');
      setFaqModalOpen(false);
      fetchFaqsList();
    } finally {
      setFaqSaving(false);
    }
  };

  const handleDeleteFaq = async (id: number) => {
    if (!confirm(`Delete FAQ #${id}?`)) return;
    const res = await fetch(`/api/admin/faqs?id=${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast('ok', data.message);
      fetchFaqsList();
    } else {
      showToast('err', data.message || 'Delete failed.');
    }
  };

  const handleSaveScripts = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingScripts(true);
    try {
      const res = await fetch('/api/admin/scripts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ headerScripts, footerScripts }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast('err', data.message || 'Failed to save global scripts.');
        return;
      }
      setScriptsUpdatedAt(data.updatedAt);
      showToast('ok', data.message || 'Global scripts saved!');
    } finally {
      setSavingScripts(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(siteSettings),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast('err', data.message || 'Failed to save site settings.');
        return;
      }
      if (data.settings) setSiteSettings(data.settings);
      showToast('ok', data.message || 'Site settings saved and applied to header & footer!');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveSeoFiles = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSeoFiles(true);
    try {
      const sitemapExcludedRoutes = sitemapExcludedText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);

      const res = await fetch('/api/admin/seo-files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          robotsTxtOverride: robotsOverride,
          llmsExtraSection,
          sitemapExcludedRoutes,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast('err', data.message || 'Failed to save SEO files settings.');
        return;
      }
      await fetchSeoFiles();
      showToast('ok', data.message || 'Sitemap, Robots & LLMs.txt settings saved!');
    } finally {
      setSavingSeoFiles(false);
    }
  };

  const handleInquiryStatusChange = async (id: number, status: InquiryItem['status']) => {
    const res = await fetch('/api/admin/inquiries', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setInquiries((prev) => prev.map((it) => (it.id === id ? { ...it, status } : it)));
      showToast('ok', `Lead #${id} updated to "${status}".`);
    }
  };

  // Overview recent leads pagination (3 items per page)
  const overviewPageSize = 3;
  const overviewTotalPages = Math.max(1, Math.ceil(inquiries.length / overviewPageSize));
  const overviewItems = useMemo(() => {
    const start = (overviewPage - 1) * overviewPageSize;
    return inquiries.slice(start, start + overviewPageSize);
  }, [inquiries, overviewPage]);

  if (!authenticated) {
    return (
      <div className="adm-login-wrap">
        <div className="adm-login-card">
          <div style={{ textAlign: 'center', marginBottom: 22 }}>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#003B73' }}>Mitra Eye Hospital</div>
            <div style={{ fontSize: 13, color: '#64748B', marginTop: 4 }}>
              Dynamic CMS, SEO, Scripts &amp; Leads Admin
            </div>
          </div>

          {!adminConfigured && (
            <div
              className="adm-toast err"
              style={{ background: '#FEF3C7', color: '#92400E', borderColor: '#F59E0B', fontSize: 12 }}
            >
              Admin credentials are not configured. Set <code>ADMIN_USERNAME</code>, <code>ADMIN_PASSWORD</code>, and{' '}
              <code>ADMIN_AUTH_SECRET</code> in <code>.env.local</code>.
            </div>
          )}

          {loginError && <div className="adm-toast err">{loginError}</div>}

          <form onSubmit={handleLogin}>
            <div style={{ marginBottom: 14 }}>
              <label className="adm-label">Username</label>
              <input
                type="text"
                className="adm-input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
            <div style={{ marginBottom: 20 }}>
              <label className="adm-label">Password</label>
              <input
                type="password"
                className="adm-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button
              type="submit"
              disabled={loginLoading}
              className="adm-btn adm-btn-primary"
              style={{ width: '100%', padding: 12 }}
            >
              {loginLoading ? 'Signing in...' : 'Sign In to Admin'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const isPagesSection = section.startsWith('pages-');

  return (
    <div className="adm-shell">
      <div className={`adm-backdrop ${drawerOpen ? 'open' : ''}`} onClick={() => setDrawerOpen(false)} />

      {/* Responsive Sidebar */}
      <aside className={`adm-sidebar ${drawerOpen ? 'open' : ''}`} aria-label="Admin Navigation">
        <div className="adm-brand">
          <div>
            <div className="adm-brand-title">Mitra Eye Hospital</div>
            <div className="adm-brand-sub">Dynamic Admin CMS</div>
          </div>
          <button
            type="button"
            className="adm-close-drawer"
            aria-label="Close sidebar"
            onClick={() => setDrawerOpen(false)}
          >
            ✕
          </button>
        </div>

        <nav className="adm-nav">
          <div className="adm-nav-group">
            <div className="adm-nav-label">Dashboard</div>
            <button
              type="button"
              className={`adm-nav-item ${section === 'overview' ? 'active' : ''}`}
              onClick={() => selectSection('overview')}
            >
              <span className="adm-nav-left">📊 Overview</span>
            </button>
          </div>

          <div className="adm-nav-group">
            <div className="adm-nav-label">All Pages &amp; SEO</div>
            <button
              type="button"
              className={`adm-nav-item ${section === 'pages-all' ? 'active' : ''}`}
              onClick={() => selectSection('pages-all')}
            >
              <span className="adm-nav-left">📄 All Pages</span>
              <span className="adm-nav-count">{counts.all}</span>
            </button>
            <button
              type="button"
              className={`adm-nav-item ${section === 'pages-blog' ? 'active' : ''}`}
              onClick={() => selectSection('pages-blog')}
            >
              <span className="adm-nav-left">✍️ Blogs &amp; Articles</span>
              <span className="adm-nav-count">{counts.blog}</span>
            </button>
            <button
              type="button"
              className={`adm-nav-item ${section === 'pages-service' ? 'active' : ''}`}
              onClick={() => selectSection('pages-service')}
            >
              <span className="adm-nav-left">🩺 Services</span>
              <span className="adm-nav-count">{counts.service}</span>
            </button>
            <button
              type="button"
              className={`adm-nav-item ${section === 'pages-primary' ? 'active' : ''}`}
              onClick={() => selectSection('pages-primary')}
            >
              <span className="adm-nav-left">🏥 Primary Pages</span>
              <span className="adm-nav-count">{counts.primary}</span>
            </button>
            <button
              type="button"
              className={`adm-nav-item ${section === 'seo-manager' ? 'active' : ''}`}
              onClick={() => selectSection('seo-manager')}
            >
              <span className="adm-nav-left">🔍 SEO Manager</span>
              <span className="adm-nav-count">{seoTotal}</span>
            </button>
            <button
              type="button"
              className={`adm-nav-item ${section === 'faqs' ? 'active' : ''}`}
              onClick={() => selectSection('faqs')}
            >
              <span className="adm-nav-left">❓ Dynamic FAQs</span>
              <span className="adm-nav-count">{faqTotal}</span>
            </button>
          </div>

          <div className="adm-nav-group">
            <div className="adm-nav-label">Global Configuration</div>
            <button
              type="button"
              className={`adm-nav-item ${section === 'scripts' ? 'active' : ''}`}
              onClick={() => selectSection('scripts')}
            >
              <span className="adm-nav-left">🧩 Header &amp; Footer Scripts</span>
            </button>
            <button
              type="button"
              className={`adm-nav-item ${section === 'settings' ? 'active' : ''}`}
              onClick={() => selectSection('settings')}
            >
              <span className="adm-nav-left">⚙️ Site Contact &amp; Hours</span>
            </button>
            <button
              type="button"
              className={`adm-nav-item ${section === 'seo-files' ? 'active' : ''}`}
              onClick={() => selectSection('seo-files')}
            >
              <span className="adm-nav-left">🗺️ Sitemap, Robots &amp; LLMs</span>
            </button>
          </div>

          <div className="adm-nav-group">
            <div className="adm-nav-label">Patient Leads</div>
            <button
              type="button"
              className={`adm-nav-item ${section === 'inquiries' ? 'active' : ''}`}
              onClick={() => selectSection('inquiries')}
            >
              <span className="adm-nav-left">📅 Bookings &amp; Inquiries</span>
              <span className="adm-nav-count">{inquiriesTotal}</span>
            </button>
          </div>
        </nav>

        <div className="adm-sidebar-footer">
          <div className={`adm-db-pill ${mysqlConfigured ? 'ok' : 'warn'}`}>
            <span>●</span>
            <span>{mysqlConfigured ? 'MySQL Connected' : 'Local Fallback'}</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="adm-main">
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <button
              type="button"
              className="adm-hamburger"
              aria-label="Open menu"
              onClick={() => setDrawerOpen(true)}
            >
              ☰
            </button>
            <h1 className="adm-page-heading">{SECTION_TITLES[section]}</h1>
          </div>

          <div className="adm-topbar-actions">
            <button type="button" onClick={openNewBlogEditor} className="adm-btn adm-btn-primary adm-btn-sm">
              + Add Blog
            </button>
            <button type="button" onClick={openNewSeoPageEditor} className="adm-btn adm-btn-secondary adm-btn-sm">
              + Add SEO Page
            </button>
            <a href="/" target="_blank" rel="noopener noreferrer" className="adm-btn adm-btn-secondary adm-btn-sm">
              Live Site ↗
            </a>
            <button type="button" onClick={handleLogout} className="adm-btn adm-btn-secondary adm-btn-sm">
              Logout
            </button>
          </div>
        </header>

        <main className="adm-content">
          {toast && <div className={`adm-toast ${toast.type}`}>{toast.text}</div>}

          {/* OVERVIEW DASHBOARD */}
          {section === 'overview' && (
            <>
              <div className="adm-kpi-grid">
                <div className="adm-kpi-card">
                  <span className="adm-kpi-label">Total Website Pages</span>
                  <span className="adm-kpi-value">{counts.all}</span>
                  <span className="adm-kpi-sub">{counts.mysql} stored in MySQL</span>
                </div>
                <div className="adm-kpi-card">
                  <span className="adm-kpi-label">Medical Blogs</span>
                  <span className="adm-kpi-value">{counts.blog}</span>
                  <span className="adm-kpi-sub">SEO + JSON-LD Ready</span>
                </div>
                <div className="adm-kpi-card">
                  <span className="adm-kpi-label">Patient Leads</span>
                  <span className="adm-kpi-value">{inquiriesTotal}</span>
                  <span className="adm-kpi-sub">
                    {inquiries.filter((i) => i.status === 'new').length} new on current page
                  </span>
                </div>
                <div className="adm-kpi-card">
                  <span className="adm-kpi-label">Dynamic SEO Files</span>
                  <span className="adm-kpi-value">Active</span>
                  <span className="adm-kpi-sub">sitemap.xml • robots.txt • llms.txt</span>
                </div>
              </div>

              <div className="adm-two-col">
                <div className="adm-card">
                  <div className="adm-toolbar">
                    <h2 style={{ margin: 0, fontSize: 16, color: '#0A2540' }}>Quick Actions</h2>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                    <button type="button" onClick={openNewBlogEditor} className="adm-btn adm-btn-primary">
                      + Publish New Blog
                    </button>
                    <button type="button" onClick={openNewSeoPageEditor} className="adm-btn adm-btn-secondary">
                      + Create New SEO Page
                    </button>
                    <button type="button" onClick={() => selectSection('pages-all')} className="adm-btn adm-btn-secondary">
                      Browse All {counts.all} Pages
                    </button>
                    <button type="button" onClick={() => selectSection('scripts')} className="adm-btn adm-btn-secondary">
                      Global Header &amp; Footer Scripts
                    </button>
                    <button type="button" onClick={() => selectSection('seo-files')} className="adm-btn adm-btn-secondary">
                      Sitemap, Robots &amp; LLMs
                    </button>
                  </div>
                </div>

                <div className="adm-card">
                  <div className="adm-toolbar">
                    <h2 style={{ margin: 0, fontSize: 16, color: '#0A2540' }}>Recent Bookings &amp; Inquiries</h2>
                    <button type="button" onClick={() => selectSection('inquiries')} className="adm-btn adm-btn-secondary adm-btn-sm">
                      Full List
                    </button>
                  </div>
                  {inquiries.length === 0 ? (
                    <p style={{ margin: 0, fontSize: 13.5, color: '#64748B' }}>
                      No inquiries recorded yet. Submissions from Book Appointment &amp; Contact forms appear here.
                    </p>
                  ) : (
                    <>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {overviewItems.map((inq) => (
                          <div
                            key={inq.id}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 8,
                              padding: '9px 12px',
                              borderRadius: 10,
                              background: '#F8FAFC',
                              border: '1px solid #E2E8F0',
                            }}
                          >
                            <div>
                              <div style={{ fontWeight: 700, fontSize: 13.5 }}>{inq.name}</div>
                              <div style={{ fontSize: 12, color: '#64748B' }}>
                                {inq.phone} • {inq.service || inq.request_type}
                              </div>
                            </div>
                            <span className={`adm-badge ${inq.status === 'new' ? 'adm-badge-amber' : 'adm-badge-green'}`}>
                              {inq.status}
                            </span>
                          </div>
                        ))}
                      </div>
                      <PaginationBar
                        page={overviewPage}
                        totalPages={overviewTotalPages}
                        totalItems={inquiries.length}
                        pageSize={overviewPageSize}
                        onPageChange={setOverviewPage}
                        unitLabel="recent leads"
                      />
                    </>
                  )}
                </div>
              </div>
            </>
          )}

          {/* ALL PAGES / BLOGS / SERVICES / PRIMARY (PAGINATED) */}
          {isPagesSection && (
            <div className="adm-card">
              <div className="adm-toolbar">
                <div className="adm-filters">
                  <input
                    type="text"
                    className="adm-input"
                    style={{ maxWidth: 380 }}
                    placeholder="Search by title, slug, or URL..."
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setPagesPage(1);
                    }}
                  />
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" onClick={openNewBlogEditor} className="adm-btn adm-btn-primary">
                    + Add Blog
                  </button>
                  <button type="button" onClick={openNewSeoPageEditor} className="adm-btn adm-btn-secondary">
                    + Add SEO Page
                  </button>
                </div>
              </div>

              {pagesLoading ? (
                <p style={{ color: '#64748B' }}>Loading pages...</p>
              ) : (
                <>
                  <div className="adm-table-desktop">
                    <table className="adm-table">
                      <thead>
                        <tr>
                          <th style={{ width: '36%' }}>Title &amp; Meta Description</th>
                          <th style={{ width: '26%' }}>Route</th>
                          <th style={{ width: '11%' }}>Category</th>
                          <th style={{ width: '10%' }}>Source</th>
                          <th style={{ width: '17%', textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pages.map((item) => (
                          <tr key={item.routePath}>
                            <td>
                              <div style={{ fontWeight: 700, marginBottom: 2 }}>{item.title}</div>
                              <div style={{ fontSize: 12, color: '#64748B' }}>
                                {item.metaDescription ? item.metaDescription.slice(0, 95) : <em>No meta description</em>}
                              </div>
                            </td>
                            <td>
                              <a
                                href={item.routePath}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="adm-mono"
                                style={{ color: '#0077B6', textDecoration: 'none' }}
                              >
                                {item.decodedPath}
                              </a>
                            </td>
                            <td>
                              <span className="adm-badge adm-badge-blue">{item.category}</span>
                            </td>
                            <td>
                              <span className={`adm-badge ${item.source === 'static' ? 'adm-badge-gray' : 'adm-badge-green'}`}>
                                {item.source}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                              <button
                                type="button"
                                onClick={() => openReadPage(item.routePath)}
                                className="adm-btn adm-btn-secondary adm-btn-sm"
                              >
                                View
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditPage(item.routePath)}
                                className="adm-btn adm-btn-secondary adm-btn-sm"
                                style={{ marginLeft: 5 }}
                              >
                                Edit
                              </button>
                              {item.routePath !== '/' && item.routePath !== '/blog/' && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteOverride(item.routePath)}
                                  className="adm-btn adm-btn-danger adm-btn-sm"
                                  style={{ marginLeft: 5 }}
                                >
                                  Delete
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="adm-mobile-cards">
                    {pages.map((item) => (
                      <div key={item.routePath} className="adm-mobile-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                          <span className="adm-badge adm-badge-blue">{item.category}</span>
                          <span className={`adm-badge ${item.source === 'static' ? 'adm-badge-gray' : 'adm-badge-green'}`}>
                            {item.source}
                          </span>
                        </div>
                        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{item.title}</div>
                        <a
                          href={item.routePath}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="adm-mono"
                          style={{ display: 'block', color: '#0077B6', overflowWrap: 'anywhere', marginBottom: 8 }}
                        >
                          {item.decodedPath}
                        </a>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => openReadPage(item.routePath)}
                            className="adm-btn adm-btn-secondary adm-btn-sm"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditPage(item.routePath)}
                            className="adm-btn adm-btn-secondary adm-btn-sm"
                          >
                            Edit SEO &amp; HTML
                          </button>
                          {item.routePath !== '/' && item.routePath !== '/blog/' && (
                            <button
                              type="button"
                              onClick={() => handleDeleteOverride(item.routePath)}
                              className="adm-btn adm-btn-danger adm-btn-sm"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <PaginationBar
                    page={pagesPage}
                    totalPages={pagesTotalPages}
                    totalItems={pagesTotal}
                    pageSize={pagesPageSize}
                    onPageChange={setPagesPage}
                    onPageSizeChange={(sz) => {
                      setPagesPageSize(sz);
                      setPagesPage(1);
                    }}
                    sizeOptions={[5, 7, 10, 15]}
                    unitLabel="pages"
                  />
                </>
              )}
            </div>
          )}

          {/* DEDICATED SEO MANAGER (CREATE, READ, UPDATE, DELETE) */}
          {section === 'seo-manager' && (
            <div className="adm-card">
              <div className="adm-toolbar">
                <div className="adm-filters">
                  <input
                    type="text"
                    className="adm-input"
                    style={{ maxWidth: 380 }}
                    placeholder="Search SEO title, meta description, or route..."
                    value={seoQuery}
                    onChange={(e) => {
                      setSeoQuery(e.target.value);
                      setSeoPage(1);
                    }}
                  />
                </div>
                <button type="button" onClick={openNewSeoPageEditor} className="adm-btn adm-btn-primary">
                  + Add SEO Entry
                </button>
              </div>

              {seoLoading ? (
                <p style={{ color: '#64748B' }}>Loading SEO entries...</p>
              ) : (
                <>
                  <div className="adm-table-desktop">
                    <table className="adm-table">
                      <thead>
                        <tr>
                          <th style={{ width: '32%' }}>SEO Title</th>
                          <th style={{ width: '32%' }}>Meta Description</th>
                          <th style={{ width: '16%' }}>Route</th>
                          <th style={{ width: '7%' }}>Source</th>
                          <th style={{ width: '13%', textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {seoItems.map((item) => (
                          <tr key={item.routePath}>
                            <td style={{ fontWeight: 700 }}>{item.title}</td>
                            <td style={{ fontSize: 12, color: '#64748B' }}>
                              {item.metaDescription ? item.metaDescription.slice(0, 110) : <em>Missing description</em>}
                            </td>
                            <td>
                              <a
                                href={item.routePath}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="adm-mono"
                                style={{ color: '#0077B6', textDecoration: 'none' }}
                              >
                                {item.decodedPath}
                              </a>
                            </td>
                            <td>
                              <span className={`adm-badge ${item.source === 'mysql' ? 'adm-badge-green' : 'adm-badge-gray'}`}>
                                {item.source}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                              <button
                                type="button"
                                onClick={() => openReadPage(item.routePath)}
                                className="adm-btn adm-btn-secondary adm-btn-sm"
                              >
                                View
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditPage(item.routePath, 'seo')}
                                className="adm-btn adm-btn-secondary adm-btn-sm"
                                style={{ marginLeft: 5 }}
                              >
                                Edit
                              </button>
                              {item.routePath !== '/' && item.routePath !== '/blog/' && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteOverride(item.routePath)}
                                  className="adm-btn adm-btn-danger adm-btn-sm"
                                  style={{ marginLeft: 5 }}
                                >
                                  Delete
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="adm-mobile-cards">
                    {seoItems.map((item) => (
                      <div key={item.routePath} className="adm-mobile-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                          <span className="adm-badge adm-badge-blue">{item.category}</span>
                          <span className={`adm-badge ${item.source === 'mysql' ? 'adm-badge-green' : 'adm-badge-gray'}`}>
                            {item.source}
                          </span>
                        </div>
                        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{item.title}</div>
                        <div style={{ fontSize: 12.5, color: '#64748B', marginBottom: 6 }}>
                          {item.metaDescription || <em>Missing description</em>}
                        </div>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <button type="button" onClick={() => openReadPage(item.routePath)} className="adm-btn adm-btn-secondary adm-btn-sm">
                            View
                          </button>
                          <button type="button" onClick={() => openEditPage(item.routePath, 'seo')} className="adm-btn adm-btn-secondary adm-btn-sm">
                            Edit SEO
                          </button>
                          {item.routePath !== '/' && item.routePath !== '/blog/' && (
                            <button type="button" onClick={() => handleDeleteOverride(item.routePath)} className="adm-btn adm-btn-danger adm-btn-sm">
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <PaginationBar
                    page={seoPage}
                    totalPages={seoTotalPages}
                    totalItems={seoTotal}
                    pageSize={seoPageSize}
                    onPageChange={setSeoPage}
                    onPageSizeChange={(sz) => {
                      setSeoPageSize(sz);
                      setSeoPage(1);
                    }}
                    sizeOptions={[5, 7, 10, 15]}
                    unitLabel="SEO entries"
                  />
                </>
              )}
            </div>
          )}

          {/* DYNAMIC FAQS MANAGER */}
          {section === 'faqs' && (
            <div className="adm-card">
              <div className="adm-toolbar">
                <div className="adm-filters">
                  <input
                    type="text"
                    className="adm-input"
                    style={{ maxWidth: 360 }}
                    placeholder="Search FAQ question or answer..."
                    value={faqQuery}
                    onChange={(e) => {
                      setFaqQuery(e.target.value);
                      setFaqPage(1);
                    }}
                  />
                </div>
                <button type="button" onClick={openNewFaqModal} className="adm-btn adm-btn-primary">
                  + Add FAQ
                </button>
              </div>

              {faqLoading ? (
                <p style={{ color: '#64748B' }}>Loading FAQs...</p>
              ) : (
                <>
                  <div className="adm-table-desktop">
                    <table className="adm-table">
                      <thead>
                        <tr>
                          <th style={{ width: '8%' }}>Order</th>
                          <th style={{ width: '48%' }}>Question &amp; Answer</th>
                          <th style={{ width: '24%' }}>Visibility</th>
                          <th style={{ width: '20%', textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {faqItems.map((f) => (
                          <tr key={f.id}>
                            <td style={{ fontWeight: 700 }}>#{f.sortOrder}</td>
                            <td>
                              <div style={{ fontWeight: 700, marginBottom: 4 }}>{f.question}</div>
                              <div style={{ fontSize: 12, color: '#64748B' }}>
                                {f.answerHtml.replace(/<[^>]+>/g, ' ').trim().slice(0, 120)}
                              </div>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                                <span className={`adm-badge ${f.isActive ? 'adm-badge-green' : 'adm-badge-gray'}`}>
                                  {f.isActive ? 'Active' : 'Hidden'}
                                </span>
                                {f.showOnHome && <span className="adm-badge adm-badge-blue">Home</span>}
                                {f.showOnFaqsPage && <span className="adm-badge adm-badge-blue">/faqs/</span>}
                              </div>
                            </td>
                            <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                              <button
                                type="button"
                                onClick={() => openEditFaqModal(f)}
                                className="adm-btn adm-btn-secondary adm-btn-sm"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteFaq(f.id)}
                                className="adm-btn adm-btn-danger adm-btn-sm"
                                style={{ marginLeft: 6 }}
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="adm-mobile-cards">
                    {faqItems.map((f) => (
                      <div key={f.id} className="adm-mobile-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                          <span style={{ fontWeight: 700 }}>Order #{f.sortOrder}</span>
                          <div style={{ display: 'flex', gap: 4 }}>
                            <span className={`adm-badge ${f.isActive ? 'adm-badge-green' : 'adm-badge-gray'}`}>
                              {f.isActive ? 'Active' : 'Hidden'}
                            </span>
                            {f.showOnHome && <span className="adm-badge adm-badge-blue">Home</span>}
                            {f.showOnFaqsPage && <span className="adm-badge adm-badge-blue">/faqs/</span>}
                          </div>
                        </div>
                        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 6 }}>{f.question}</div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button type="button" onClick={() => openEditFaqModal(f)} className="adm-btn adm-btn-secondary adm-btn-sm">
                            Edit
                          </button>
                          <button type="button" onClick={() => handleDeleteFaq(f.id)} className="adm-btn adm-btn-danger adm-btn-sm">
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <PaginationBar
                    page={faqPage}
                    totalPages={faqTotalPages}
                    totalItems={faqTotal}
                    pageSize={faqPageSize}
                    onPageChange={setFaqPage}
                    onPageSizeChange={(sz) => {
                      setFaqPageSize(sz);
                      setFaqPage(1);
                    }}
                    sizeOptions={[4, 6, 10, 15]}
                    unitLabel="FAQs"
                  />
                </>
              )}
            </div>
          )}

          {/* GLOBAL HEADER & FOOTER SCRIPTS (TABBED, NO SCROLL) */}
          {section === 'scripts' && (
            <div className="adm-card">
              <div className="adm-toolbar" style={{ marginBottom: 10 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: 17, color: '#0A2540' }}>Global Header &amp; Footer Scripts</h2>
                  <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>
                    Applies site-wide immediately upon saving.
                    {scriptsUpdatedAt && ` Last saved: ${new Date(scriptsUpdatedAt).toLocaleString()}`}
                  </p>
                </div>
              </div>

              <div className="adm-subtabs">
                <button
                  type="button"
                  className={`adm-subtab ${scriptsTab === 'header' ? 'active' : ''}`}
                  onClick={() => setScriptsTab('header')}
                >
                  Page 1: Header (&lt;head&gt;)
                </button>
                <button
                  type="button"
                  className={`adm-subtab ${scriptsTab === 'footer' ? 'active' : ''}`}
                  onClick={() => setScriptsTab('footer')}
                >
                  Page 2: Footer (before &lt;/body&gt;)
                </button>
              </div>

              <form onSubmit={handleSaveScripts}>
                {scriptsTab === 'header' ? (
                  <div style={{ marginBottom: 14 }}>
                    <label className="adm-label">Global Header Scripts (&lt;head&gt;)</label>
                    <textarea
                      rows={11}
                      className="adm-textarea adm-mono"
                      value={headerScripts}
                      onChange={(e) => setHeaderScripts(e.target.value)}
                      placeholder={`<meta name="google-site-verification" content="..." />\n<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>`}
                    />
                  </div>
                ) : (
                  <div style={{ marginBottom: 14 }}>
                    <label className="adm-label">Global Footer Scripts (before &lt;/body&gt;)</label>
                    <textarea
                      rows={11}
                      className="adm-textarea adm-mono"
                      value={footerScripts}
                      onChange={(e) => setFooterScripts(e.target.value)}
                      placeholder={`<!-- Paste Chat Widget, Tracking Pixel, or Custom JS -->\n<script src="https://example.com/widget.js" defer></script>`}
                    />
                  </div>
                )}

                <div className="adm-pagination" style={{ marginTop: 10 }}>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="adm-page-btn"
                      disabled={scriptsTab === 'header'}
                      onClick={() => setScriptsTab('header')}
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      className="adm-page-btn"
                      disabled={scriptsTab === 'footer'}
                      onClick={() => setScriptsTab('footer')}
                    >
                      Next
                    </button>
                  </div>
                  <button type="submit" disabled={savingScripts} className="adm-btn adm-btn-primary">
                    {savingScripts ? 'Saving...' : 'Save Global Scripts'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* DYNAMIC SITE SETTINGS (TABBED, NO SCROLL) */}
          {section === 'settings' && (
            <div className="adm-card">
              <div className="adm-subtabs">
                <button
                  type="button"
                  className={`adm-subtab ${settingsTab === 'contact' ? 'active' : ''}`}
                  onClick={() => setSettingsTab('contact')}
                >
                  Page 1: Clinic Contact &amp; OPD Hours
                </button>
                <button
                  type="button"
                  className={`adm-subtab ${settingsTab === 'social' ? 'active' : ''}`}
                  onClick={() => setSettingsTab('social')}
                >
                  Page 2: Address &amp; Social Profiles
                </button>
              </div>

              <form onSubmit={handleSaveSettings}>
                {settingsTab === 'contact' ? (
                  <div className="adm-form-grid" style={{ marginBottom: 14 }}>
                    <div>
                      <label className="adm-label">Hospital / Site Name</label>
                      <input
                        type="text"
                        className="adm-input"
                        value={siteSettings.siteName}
                        onChange={(e) => setSiteSettings((p) => ({ ...p, siteName: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="adm-label">Contact Email</label>
                      <input
                        type="email"
                        className="adm-input"
                        value={siteSettings.email}
                        onChange={(e) => setSiteSettings((p) => ({ ...p, email: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="adm-label">Appointment Phone</label>
                      <input
                        type="text"
                        className="adm-input"
                        value={siteSettings.phone}
                        onChange={(e) => setSiteSettings((p) => ({ ...p, phone: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="adm-label">Reception Phone</label>
                      <input
                        type="text"
                        className="adm-input"
                        value={siteSettings.receptionPhone}
                        onChange={(e) => setSiteSettings((p) => ({ ...p, receptionPhone: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="adm-label">WhatsApp Number (country code, no +)</label>
                      <input
                        type="text"
                        className="adm-input"
                        value={siteSettings.whatsappNumber}
                        onChange={(e) => setSiteSettings((p) => ({ ...p, whatsappNumber: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="adm-label">OPD Timings / Schedule</label>
                      <input
                        type="text"
                        className="adm-input"
                        value={siteSettings.schedule}
                        onChange={(e) => setSiteSettings((p) => ({ ...p, schedule: e.target.value }))}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="adm-form-grid" style={{ marginBottom: 14 }}>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <label className="adm-label">Hospital Address</label>
                      <input
                        type="text"
                        className="adm-input"
                        value={siteSettings.address}
                        onChange={(e) => setSiteSettings((p) => ({ ...p, address: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="adm-label">Facebook URL</label>
                      <input
                        type="url"
                        className="adm-input"
                        value={siteSettings.facebookUrl}
                        onChange={(e) => setSiteSettings((p) => ({ ...p, facebookUrl: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="adm-label">Instagram URL</label>
                      <input
                        type="url"
                        className="adm-input"
                        value={siteSettings.instagramUrl}
                        onChange={(e) => setSiteSettings((p) => ({ ...p, instagramUrl: e.target.value }))}
                      />
                    </div>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <label className="adm-label">YouTube URL</label>
                      <input
                        type="url"
                        className="adm-input"
                        value={siteSettings.youtubeUrl}
                        onChange={(e) => setSiteSettings((p) => ({ ...p, youtubeUrl: e.target.value }))}
                      />
                    </div>
                  </div>
                )}

                <div className="adm-pagination" style={{ marginTop: 10 }}>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="adm-page-btn"
                      disabled={settingsTab === 'contact'}
                      onClick={() => setSettingsTab('contact')}
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      className="adm-page-btn"
                      disabled={settingsTab === 'social'}
                      onClick={() => setSettingsTab('social')}
                    >
                      Next
                    </button>
                  </div>
                  <button type="submit" disabled={savingSettings} className="adm-btn adm-btn-primary">
                    {savingSettings ? 'Saving...' : 'Save Site Settings'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* DYNAMIC SITEMAP, ROBOTS & LLMS.TXT (TABBED + PAGINATED) */}
          {section === 'seo-files' && (
            <div className="adm-card">
              <div className="adm-toolbar" style={{ marginBottom: 10 }}>
                <div className="adm-subtabs" style={{ margin: 0, padding: 0, border: 'none' }}>
                  <button
                    type="button"
                    className={`adm-subtab ${seoFilesTab === 'config' ? 'active' : ''}`}
                    onClick={() => setSeoFilesTab('config')}
                  >
                    1. Configuration
                  </button>
                  <button
                    type="button"
                    className={`adm-subtab ${seoFilesTab === 'robots' ? 'active' : ''}`}
                    onClick={() => setSeoFilesTab('robots')}
                  >
                    2. robots.txt Preview
                  </button>
                  <button
                    type="button"
                    className={`adm-subtab ${seoFilesTab === 'llms' ? 'active' : ''}`}
                    onClick={() => setSeoFilesTab('llms')}
                  >
                    3. llms.txt Preview
                  </button>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="adm-btn adm-btn-secondary adm-btn-sm">
                    /sitemap.xml ↗
                  </a>
                  <a href="/robots.txt" target="_blank" rel="noopener noreferrer" className="adm-btn adm-btn-secondary adm-btn-sm">
                    /robots.txt ↗
                  </a>
                  <a href="/llms.txt" target="_blank" rel="noopener noreferrer" className="adm-btn adm-btn-secondary adm-btn-sm">
                    /llms.txt ↗
                  </a>
                </div>
              </div>

              {seoFilesTab === 'config' && (
                <form onSubmit={handleSaveSeoFiles}>
                  <div className="adm-two-col" style={{ marginBottom: 12 }}>
                    <div>
                      <label className="adm-label">Custom robots.txt Override (blank = dynamic default)</label>
                      <textarea
                        rows={7}
                        className="adm-textarea adm-mono"
                        value={robotsOverride}
                        onChange={(e) => setRobotsOverride(e.target.value)}
                        placeholder="Leave empty to use auto-generated dynamic robots.txt"
                      />
                    </div>
                    <div>
                      <label className="adm-label">Sitemap Excluded Routes (one route per line)</label>
                      <textarea
                        rows={7}
                        className="adm-textarea adm-mono"
                        value={sitemapExcludedText}
                        onChange={(e) => setSitemapExcludedText(e.target.value)}
                        placeholder="/1010/&#10;/3153-2/"
                      />
                    </div>
                  </div>
                  <div style={{ marginBottom: 14 }}>
                    <label className="adm-label">Extra LLMs.txt Notes (appended dynamically to /llms.txt)</label>
                    <textarea
                      rows={3}
                      className="adm-textarea adm-mono"
                      value={llmsExtraSection}
                      onChange={(e) => setLlmsExtraSection(e.target.value)}
                      placeholder="- Emergency Eye Trauma Helpline: 95011-16997"
                    />
                  </div>
                  <button type="submit" disabled={savingSeoFiles} className="adm-btn adm-btn-primary">
                    {savingSeoFiles ? 'Saving...' : 'Save SEO Files Config'}
                  </button>
                </form>
              )}

              {seoFilesTab === 'robots' && (
                <pre
                  className="adm-mono"
                  style={{
                    background: '#F8FAFC',
                    border: '1px solid #E2E8F0',
                    borderRadius: 10,
                    padding: 14,
                    margin: 0,
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {previewRobots}
                </pre>
              )}

              {seoFilesTab === 'llms' && (
                <>
                  <pre
                    className="adm-mono"
                    style={{
                      background: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      borderRadius: 10,
                      padding: 14,
                      margin: 0,
                      whiteSpace: 'pre-wrap',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {previewLlmsPage}
                  </pre>
                  <PaginationBar
                    page={llmsPage}
                    totalPages={llmsTotalPages}
                    totalItems={llmsTotalLines}
                    pageSize={llmsPageSize}
                    onPageChange={setLlmsPage}
                    onPageSizeChange={(sz) => {
                      setLlmsPageSize(sz);
                      setLlmsPage(1);
                    }}
                    sizeOptions={[10, 14, 20, 30]}
                    unitLabel="lines"
                  />
                </>
              )}
            </div>
          )}

          {/* BOOKINGS & INQUIRIES (PAGINATED) */}
          {section === 'inquiries' && (
            <div className="adm-card">
              <div className="adm-toolbar">
                <div className="adm-filters">
                  <input
                    type="text"
                    className="adm-input"
                    style={{ maxWidth: 280 }}
                    placeholder="Search patient name, phone, service..."
                    value={inquirySearch}
                    onChange={(e) => {
                      setInquirySearch(e.target.value);
                      setInquiriesPage(1);
                    }}
                  />
                  <select
                    className="adm-select"
                    style={{ width: 150 }}
                    value={inquiryTypeFilter}
                    onChange={(e) => {
                      setInquiryTypeFilter(e.target.value as typeof inquiryTypeFilter);
                      setInquiriesPage(1);
                    }}
                  >
                    <option value="all">All Types</option>
                    <option value="booking">Bookings</option>
                    <option value="contact">Contacts</option>
                  </select>
                </div>
                <button type="button" onClick={fetchInquiries} className="adm-btn adm-btn-secondary">
                  Refresh
                </button>
              </div>

              {!mysqlConfigured ? (
                <div className="adm-toast err" style={{ background: '#FEF3C7', color: '#92400E', borderColor: '#F59E0B' }}>
                  Configure MySQL credentials in <code>.env.local</code> to store and view bookings &amp; inquiries.
                </div>
              ) : inquiriesLoading ? (
                <p style={{ color: '#64748B' }}>Loading inquiries...</p>
              ) : inquiries.length === 0 ? (
                <p style={{ color: '#64748B' }}>No matching inquiries found.</p>
              ) : (
                <>
                  <div className="adm-table-desktop">
                    <table className="adm-table">
                      <thead>
                        <tr>
                          <th style={{ width: '10%' }}>Type</th>
                          <th style={{ width: '22%' }}>Patient</th>
                          <th style={{ width: '18%' }}>Service / Doctor</th>
                          <th style={{ width: '14%' }}>Preferred Slot</th>
                          <th style={{ width: '18%' }}>Message</th>
                          <th style={{ width: '8%' }}>Mail</th>
                          <th style={{ width: '10%' }}>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {inquiries.map((inq) => (
                          <tr key={inq.id}>
                            <td>
                              <span className={`adm-badge ${inq.request_type === 'booking' ? 'adm-badge-blue' : 'adm-badge-gray'}`}>
                                {inq.request_type}
                              </span>
                            </td>
                            <td>
                              <div style={{ fontWeight: 700 }}>{inq.name}</div>
                              <div>{inq.phone}</div>
                              {inq.email && <div style={{ fontSize: 12, color: '#64748B' }}>{inq.email}</div>}
                            </td>
                            <td>
                              <div>{inq.service || '-'}</div>
                              {inq.doctor && <div style={{ fontSize: 12, color: '#64748B' }}>{inq.doctor}</div>}
                            </td>
                            <td>
                              {inq.preferred_date || '-'} {inq.preferred_time ? `(${inq.preferred_time})` : ''}
                            </td>
                            <td>{inq.message || '-'}</td>
                            <td>
                              <span className={`adm-badge ${inq.mail_sent ? 'adm-badge-green' : 'adm-badge-amber'}`}>
                                {inq.mail_sent ? 'Sent' : 'No'}
                              </span>
                            </td>
                            <td>
                              <select
                                className="adm-select"
                                style={{ padding: '5px 6px', fontSize: 12 }}
                                value={inq.status}
                                onChange={(e) =>
                                  handleInquiryStatusChange(inq.id, e.target.value as InquiryItem['status'])
                                }
                              >
                                <option value="new">new</option>
                                <option value="contacted">contacted</option>
                                <option value="confirmed">confirmed</option>
                                <option value="closed">closed</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="adm-mobile-cards">
                    {inquiries.map((inq) => (
                      <div key={inq.id} className="adm-mobile-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                          <span className={`adm-badge ${inq.request_type === 'booking' ? 'adm-badge-blue' : 'adm-badge-gray'}`}>
                            {inq.request_type}
                          </span>
                          <span className={`adm-badge ${inq.mail_sent ? 'adm-badge-green' : 'adm-badge-amber'}`}>
                            Mail: {inq.mail_sent ? 'Sent' : 'No'}
                          </span>
                        </div>
                        <div style={{ fontWeight: 700, fontSize: 15 }}>{inq.name}</div>
                        <div style={{ fontSize: 13.5, marginBottom: 6 }}>
                          {inq.phone} {inq.email ? `• ${inq.email}` : ''}
                        </div>
                        <div style={{ fontSize: 12.5, color: '#64748B', marginBottom: 8 }}>
                          {inq.service || 'General'} {inq.doctor ? `• ${inq.doctor}` : ''}{' '}
                          {inq.preferred_date ? `• ${inq.preferred_date}` : ''}
                        </div>
                        {inq.message && <p style={{ fontSize: 13, margin: '0 0 10px' }}>{inq.message}</p>}
                        <select
                          className="adm-select"
                          value={inq.status}
                          onChange={(e) =>
                            handleInquiryStatusChange(inq.id, e.target.value as InquiryItem['status'])
                          }
                        >
                          <option value="new">Status: new</option>
                          <option value="contacted">Status: contacted</option>
                          <option value="confirmed">Status: confirmed</option>
                          <option value="closed">Status: closed</option>
                        </select>
                      </div>
                    ))}
                  </div>

                  <PaginationBar
                    page={inquiriesPage}
                    totalPages={inquiriesTotalPages}
                    totalItems={inquiriesTotal}
                    pageSize={inquiriesPageSize}
                    onPageChange={setInquiriesPage}
                    onPageSizeChange={(sz) => {
                      setInquiriesPageSize(sz);
                      setInquiriesPage(1);
                    }}
                    sizeOptions={[6, 10, 20]}
                    unitLabel="leads"
                  />
                </>
              )}
            </div>
          )}
        </main>
      </div>

      {/* READ / VIEW PAGE DETAILS MODAL */}
      {(viewPage || viewLoading) && (
        <div className="adm-modal-overlay">
          <div className="adm-modal">
            <div className="adm-modal-header">
              <h2 style={{ margin: 0, fontSize: 17, color: '#0A2540' }}>
                {viewLoading ? 'Loading Page Details...' : `Read Page & SEO: ${viewPage?.routePath}`}
              </h2>
              <button type="button" onClick={() => setViewPage(null)} className="adm-btn adm-btn-secondary adm-btn-sm">
                Close ✕
              </button>
            </div>
            {viewPage && (
              <>
                <div className="adm-modal-body">
                  <div className="adm-form-grid" style={{ marginBottom: 14 }}>
                    <div className="adm-card" style={{ padding: 12 }}>
                      <div className="adm-kpi-label">SEO Title</div>
                      <div style={{ fontWeight: 700, fontSize: 14, marginTop: 4 }}>{viewPage.seo.title}</div>
                    </div>
                    <div className="adm-card" style={{ padding: 12 }}>
                      <div className="adm-kpi-label">Route &amp; Category</div>
                      <div className="adm-mono" style={{ marginTop: 4 }}>
                        {viewPage.decodedPath} ({viewPage.category})
                      </div>
                    </div>
                    <div className="adm-card" style={{ padding: 12, gridColumn: '1 / -1' }}>
                      <div className="adm-kpi-label">Meta Description</div>
                      <div style={{ fontSize: 13.5, marginTop: 4 }}>
                        {viewPage.seo.metaDescription || <em>None</em>}
                      </div>
                    </div>
                    <div className="adm-card" style={{ padding: 12 }}>
                      <div className="adm-kpi-label">Canonical URL</div>
                      <div className="adm-mono" style={{ fontSize: 12, marginTop: 4, overflowWrap: 'anywhere' }}>
                        {viewPage.seo.canonical}
                      </div>
                    </div>
                    <div className="adm-card" style={{ padding: 12 }}>
                      <div className="adm-kpi-label">Open Graph &amp; Stats</div>
                      <div style={{ fontSize: 12.5, marginTop: 4 }}>
                        Words: {viewPage.content.wordCount} • Schemas: {viewPage.seo.jsonLd?.length || 0}
                      </div>
                    </div>
                  </div>

                  <div className="adm-label">Content Excerpt</div>
                  <div
                    style={{
                      background: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      borderRadius: 10,
                      padding: 12,
                      fontSize: 13.5,
                      color: '#334155',
                    }}
                  >
                    {viewPage.content.plainText.slice(0, 650)}
                    {viewPage.content.plainText.length > 650 ? '...' : ''}
                  </div>
                </div>
                <div className="adm-modal-footer">
                  <a
                    href={viewPage.routePath}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="adm-btn adm-btn-secondary"
                  >
                    Open Live ↗
                  </a>
                  <button
                    type="button"
                    className="adm-btn adm-btn-primary"
                    onClick={() => {
                      const rp = viewPage.routePath;
                      setViewPage(null);
                      openEditPage(rp);
                    }}
                  >
                    Edit SEO &amp; Content
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* TABBED BLOG / SEO EDITOR MODAL (NO LONG SCROLL) */}
      {editorOpen && (
        <div className="adm-modal-overlay">
          <div className="adm-modal">
            <div className="adm-modal-header">
              <h2 style={{ margin: 0, fontSize: 17, color: '#0A2540' }}>
                {editorMode === 'new-blog'
                  ? 'Create New Blog Post & SEO'
                  : editorMode === 'new-seo-page'
                  ? 'Create New SEO Page'
                  : `Edit SEO & Content: ${safeDecodeUrl(formState.routePath)}`}
              </h2>
              <button type="button" onClick={() => setEditorOpen(false)} className="adm-btn adm-btn-secondary adm-btn-sm">
                Close ✕
              </button>
            </div>

            <form onSubmit={handleSavePage} noValidate>
              <div className="adm-modal-body">
                {editorError && <div className="adm-toast err">{editorError}</div>}
                {editorNotice && <div className="adm-toast ok">{editorNotice}</div>}
                <div className="adm-subtabs">
                  <button
                    type="button"
                    className={`adm-subtab ${editorTab === 'content' ? 'active' : ''}`}
                    onClick={() => setEditorTab('content')}
                  >
                    1. Page &amp; Content
                  </button>
                  <button
                    type="button"
                    className={`adm-subtab ${editorTab === 'seo' ? 'active' : ''}`}
                    onClick={() => setEditorTab('seo')}
                  >
                    2. SEO &amp; Social Tags
                  </button>
                  <button
                    type="button"
                    className={`adm-subtab ${editorTab === 'schema' ? 'active' : ''}`}
                    onClick={() => setEditorTab('schema')}
                  >
                    3. JSON-LD Schema
                  </button>
                </div>

                {editorTab === 'content' && (
                  <>
                    <div className="adm-form-grid" style={{ marginBottom: 12 }}>
                      <div>
                        <label className="adm-label">Page / SEO Title *</label>
                        <input
                          type="text"
                          required
                          className="adm-input"
                          value={formState.title}
                          onChange={(e) => {
                            const nextTitle = e.target.value;
                            setFormState((prev) => ({
                              ...prev,
                              title: nextTitle,
                              routePath:
                                editorMode !== 'edit-page' && !slugLocked
                                  ? prev.category === 'service'
                                    ? `/service${slugifyTitle(nextTitle)}`
                                    : slugifyTitle(nextTitle)
                                  : prev.routePath,
                              h1: editorMode !== 'edit-page' && !prev.h1 ? nextTitle : prev.h1,
                            }));
                          }}
                        />
                      </div>

                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                          <label className="adm-label" style={{ margin: 0 }}>URL Slug / Route Path *</label>
                          {editorMode === 'edit-page' &&
                            originalRoutePath !== '/' &&
                            originalRoutePath !== '/blog/' && (
                              <div style={{ display: 'flex', gap: 6 }}>
                                {editSlugUnlocked && formState.title && (
                                  <button
                                    type="button"
                                    className="adm-btn adm-btn-secondary adm-btn-sm"
                                    style={{ padding: '2px 8px', fontSize: 11.5 }}
                                    onClick={() => {
                                      const suggested = slugifyTitle(formState.title);
                                      if (suggested && suggested !== '/') {
                                        setFormState((prev) => ({
                                          ...prev,
                                          routePath:
                                            prev.category === 'service' ? `/service${suggested}` : suggested,
                                        }));
                                      }
                                    }}
                                  >
                                    Auto English Slug
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="adm-btn adm-btn-secondary adm-btn-sm"
                                  style={{ padding: '2px 8px', fontSize: 11.5 }}
                                  onClick={() => {
                                    if (editSlugUnlocked) {
                                      setFormState((prev) => ({
                                        ...prev,
                                        routePath: safeDecodeUrl(originalRoutePath),
                                      }));
                                    }
                                    setEditSlugUnlocked((prev) => !prev);
                                  }}
                                >
                                  {editSlugUnlocked ? 'Reset Slug' : 'Change Slug'}
                                </button>
                              </div>
                            )}
                        </div>
                        <input
                          type="text"
                          required
                          disabled={editorMode === 'edit-page' && !editSlugUnlocked}
                          className="adm-input adm-mono"
                          value={formState.routePath}
                          onChange={(e) => {
                            setSlugLocked(true);
                            setFormState((prev) => ({ ...prev, routePath: e.target.value }));
                          }}
                          placeholder="/my-eye-care-article/"
                          style={{
                            backgroundColor:
                              editorMode === 'edit-page' && !editSlugUnlocked ? '#F1F5F9' : '#FFFFFF',
                          }}
                        />
                      </div>

                      <div>
                        <label className="adm-label">Category</label>
                        <select
                          className="adm-select"
                          value={formState.category}
                          onChange={(e) => setFormState((prev) => ({ ...prev, category: e.target.value }))}
                        >
                          <option value="blog">blog</option>
                          <option value="primary">primary</option>
                          <option value="service">service</option>
                        </select>
                      </div>

                      <div>
                        <label className="adm-label">H1 Heading</label>
                        <input
                          type="text"
                          className="adm-input"
                          value={formState.h1}
                          onChange={(e) => setFormState((prev) => ({ ...prev, h1: e.target.value }))}
                        />
                      </div>
                    </div>

                    {editorMode !== 'edit-page' || useBlogTemplate ? (
                      <>
                        <div className="adm-form-grid" style={{ marginBottom: 12 }}>
                          <div>
                            <label className="adm-label">Topic Badge</label>
                            <input
                              type="text"
                              className="adm-input"
                              value={formState.categoryLabel}
                              onChange={(e) => setFormState((prev) => ({ ...prev, categoryLabel: e.target.value }))}
                              placeholder="Eye Care"
                            />
                          </div>
                          <div>
                            <label className="adm-label">Author &amp; Published Date</label>
                            <div style={{ display: 'flex', gap: 8 }}>
                              <input
                                type="text"
                                className="adm-input"
                                value={formState.author}
                                onChange={(e) => setFormState((prev) => ({ ...prev, author: e.target.value }))}
                                placeholder="Dr. Harinder Mitra"
                              />
                              <input
                                type="text"
                                className="adm-input"
                                value={formState.publishedDate}
                                onChange={(e) => setFormState((prev) => ({ ...prev, publishedDate: e.target.value }))}
                                placeholder="09 Dec 2026"
                              />
                            </div>
                          </div>
                        </div>

                        <div style={{ marginBottom: 14 }}>
                          <label className="adm-label">Featured Image (Local Computer Upload or URL)</label>
                          <div className="adm-upload-box">
                            {formState.featuredImage && (
                              <img
                                src={
                                  formState.featuredImage.startsWith('http') || formState.featuredImage.startsWith('/')
                                    ? formState.featuredImage
                                    : `/${formState.featuredImage}`
                                }
                                alt="Featured preview"
                                className="adm-img-thumb"
                              />
                            )}
                            <input
                              type="text"
                              className="adm-input"
                              style={{ flex: 1, minWidth: 200 }}
                              value={formState.featuredImage}
                              onChange={(e) =>
                                setFormState((prev) => ({
                                  ...prev,
                                  featuredImage: e.target.value,
                                  ogImage: prev.ogImage || e.target.value,
                                }))
                              }
                              placeholder="/assets/images/uploads/blogs/... or upload local image"
                            />
                            <label className="adm-btn adm-btn-primary adm-btn-sm">
                              {uploadingImg ? 'Uploading...' : '📁 Upload Local Image'}
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleUploadImage(e, 'featured')}
                                style={{ display: 'none' }}
                              />
                            </label>
                            {formState.featuredImage && (
                              <button
                                type="button"
                                className="adm-btn adm-btn-secondary adm-btn-sm"
                                onClick={() => setFormState((prev) => ({ ...prev, featuredImage: '' }))}
                              >
                                Clear
                              </button>
                            )}
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, flexWrap: 'wrap', gap: 8 }}>
                          <label className="adm-label" style={{ margin: 0 }}>Blog Article Content (CKEditor 5)</label>
                          <div style={{ display: 'flex', gap: 6 }}>
                            {editorMode === 'edit-page' && formState.mainHtml && (
                              <button
                                type="button"
                                className="adm-btn adm-btn-secondary adm-btn-sm"
                                onClick={() => setUseBlogTemplate(false)}
                              >
                                Full Raw HTML
                              </button>
                            )}
                            <button
                              type="button"
                              className="adm-btn adm-btn-secondary adm-btn-sm"
                              onClick={() => setEditorPreview((v) => !v)}
                            >
                              {editorPreview ? 'Back to Editor' : 'Live Preview'}
                            </button>
                          </div>
                        </div>
                        {editorPreview ? (
                          <div
                            style={{
                              border: '1px solid #CBD5E1',
                              borderRadius: 10,
                              padding: 14,
                              minHeight: 170,
                              background: '#FFFFFF',
                            }}
                            dangerouslySetInnerHTML={{ __html: formState.bodyHtml }}
                          />
                        ) : (
                          <BlogCkEditor
                            value={formState.bodyHtml}
                            onChange={(nextHtml) =>
                              setFormState((prev) => ({ ...prev, bodyHtml: nextHtml }))
                            }
                            placeholder="Write your medical article content here..."
                            minHeight={230}
                          />
                        )}
                      </>
                    ) : (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, flexWrap: 'wrap', gap: 8 }}>
                          <label className="adm-label" style={{ margin: 0 }}>Page Main HTML</label>
                          <div style={{ display: 'flex', gap: 6 }}>
                            {formState.bodyHtml && (
                              <button
                                type="button"
                                className="adm-btn adm-btn-secondary adm-btn-sm"
                                onClick={() => setUseBlogTemplate(true)}
                              >
                                Blog Builder + CKEditor
                              </button>
                            )}
                            <button
                              type="button"
                              className="adm-btn adm-btn-secondary adm-btn-sm"
                              onClick={() => setEditorPreview((v) => !v)}
                            >
                              {editorPreview ? 'Edit HTML' : 'Preview HTML'}
                            </button>
                          </div>
                        </div>
                        {editorPreview ? (
                          <div
                            style={{
                              border: '1px solid #CBD5E1',
                              borderRadius: 10,
                              padding: 14,
                              background: '#FFFFFF',
                            }}
                            dangerouslySetInnerHTML={{ __html: formState.mainHtml }}
                          />
                        ) : (
                          <textarea
                            rows={10}
                            required
                            className="adm-textarea adm-mono"
                            value={formState.mainHtml}
                            onChange={(e) => setFormState((prev) => ({ ...prev, mainHtml: e.target.value }))}
                          />
                        )}
                      </>
                    )}
                  </>
                )}

                {editorTab === 'seo' && (
                  <>
                    <div style={{ marginBottom: 12 }}>
                      <label className="adm-label">Meta Description ({formState.metaDescription.length} chars)</label>
                      <textarea
                        rows={3}
                        className="adm-textarea"
                        value={formState.metaDescription}
                        onChange={(e) => setFormState((prev) => ({ ...prev, metaDescription: e.target.value }))}
                      />
                    </div>
                    <div className="adm-form-grid" style={{ marginBottom: 12 }}>
                      <div>
                        <label className="adm-label">Meta Keywords</label>
                        <input
                          type="text"
                          className="adm-input"
                          value={formState.metaKeywords}
                          onChange={(e) => setFormState((prev) => ({ ...prev, metaKeywords: e.target.value }))}
                        />
                      </div>
                      <div>
                        <label className="adm-label">Canonical URL</label>
                        <input
                          type="text"
                          className="adm-input"
                          value={formState.canonicalUrl}
                          onChange={(e) => setFormState((prev) => ({ ...prev, canonicalUrl: e.target.value }))}
                        />
                      </div>
                      <div>
                        <label className="adm-label">OG Title</label>
                        <input
                          type="text"
                          className="adm-input"
                          value={formState.ogTitle}
                          onChange={(e) => setFormState((prev) => ({ ...prev, ogTitle: e.target.value }))}
                        />
                      </div>
                      <div>
                        <label className="adm-label">OG Description</label>
                        <input
                          type="text"
                          className="adm-input"
                          value={formState.ogDescription}
                          onChange={(e) => setFormState((prev) => ({ ...prev, ogDescription: e.target.value }))}
                        />
                      </div>
                    </div>
                    <div style={{ marginBottom: 14 }}>
                      <label className="adm-label">OG Image (Local Computer Upload or URL)</label>
                      <div className="adm-upload-box">
                        {formState.ogImage && (
                          <img
                            src={
                              formState.ogImage.startsWith('http') || formState.ogImage.startsWith('/')
                                ? formState.ogImage
                                : `/${formState.ogImage}`
                            }
                            alt="OG preview"
                            className="adm-img-thumb"
                          />
                        )}
                        <input
                          type="text"
                          className="adm-input"
                          style={{ flex: 1, minWidth: 200 }}
                          value={formState.ogImage}
                          onChange={(e) => setFormState((prev) => ({ ...prev, ogImage: e.target.value }))}
                          placeholder="/api/uploads/... or https://... or upload from computer"
                        />
                        <label className="adm-btn adm-btn-primary adm-btn-sm">
                          {uploadingImg ? 'Uploading...' : 'Upload Local Image'}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleUploadImage(e, 'og')}
                            style={{ display: 'none' }}
                          />
                        </label>
                        {formState.ogImage && (
                          <button
                            type="button"
                            className="adm-btn adm-btn-secondary adm-btn-sm"
                            onClick={() => setFormState((prev) => ({ ...prev, ogImage: '' }))}
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="adm-form-grid">
                      <div>
                        <label className="adm-label">Twitter Title</label>
                        <input
                          type="text"
                          className="adm-input"
                          value={formState.twitterTitle}
                          onChange={(e) => setFormState((prev) => ({ ...prev, twitterTitle: e.target.value }))}
                        />
                      </div>
                      <div>
                        <label className="adm-label">Twitter Description</label>
                        <input
                          type="text"
                          className="adm-input"
                          value={formState.twitterDescription}
                          onChange={(e) => setFormState((prev) => ({ ...prev, twitterDescription: e.target.value }))}
                        />
                      </div>
                    </div>
                  </>
                )}

                {editorTab === 'schema' && (
                  <div>
                    <label className="adm-label">JSON-LD Structured Data (optional JSON array)</label>
                    <textarea
                      rows={11}
                      className="adm-textarea adm-mono"
                      value={formState.jsonLdRaw}
                      onChange={(e) => setFormState((prev) => ({ ...prev, jsonLdRaw: e.target.value }))}
                      placeholder="Leave blank on new blogs to auto-generate Article JSON-LD schema"
                    />
                  </div>
                )}
              </div>

              <div className="adm-modal-footer">
                <div style={{ marginRight: 'auto', display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="adm-page-btn"
                    disabled={editorTab === 'content'}
                    onClick={() => setEditorTab(editorTab === 'schema' ? 'seo' : 'content')}
                  >
                    Prev Tab
                  </button>
                  <button
                    type="button"
                    className="adm-page-btn"
                    disabled={editorTab === 'schema'}
                    onClick={() => setEditorTab(editorTab === 'content' ? 'seo' : 'schema')}
                  >
                    Next Tab
                  </button>
                </div>
                <button type="button" onClick={() => setEditorOpen(false)} className="adm-btn adm-btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={savingPage} className="adm-btn adm-btn-primary">
                  {savingPage ? 'Saving...' : 'Save & Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* DYNAMIC FAQ CREATE / EDIT MODAL */}
      {faqModalOpen && (
        <div className="adm-modal-overlay">
          <div className="adm-modal">
            <div className="adm-modal-header">
              <h2 style={{ margin: 0, fontSize: 17, color: '#0A2540' }}>
                {faqForm.id > 0 ? `Edit FAQ #${faqForm.id}` : 'Add New Dynamic FAQ'}
              </h2>
              <button type="button" onClick={() => setFaqModalOpen(false)} className="adm-btn adm-btn-secondary adm-btn-sm">
                Close ✕
              </button>
            </div>

            <form onSubmit={handleSaveFaq} noValidate>
              <div className="adm-modal-body">
                {faqError && <div className="adm-toast err">{faqError}</div>}

                <div className="adm-form-grid" style={{ marginBottom: 12 }}>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label className="adm-label">FAQ Question *</label>
                    <input
                      type="text"
                      className="adm-input"
                      value={faqForm.question}
                      onChange={(e) => setFaqForm((p) => ({ ...p, question: e.target.value }))}
                      placeholder="e.g. Is blade-free cataract surgery painful?"
                    />
                  </div>
                  <div>
                    <label className="adm-label">Category</label>
                    <input
                      type="text"
                      className="adm-input"
                      value={faqForm.category}
                      onChange={(e) => setFaqForm((p) => ({ ...p, category: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="adm-label">Sort Order</label>
                    <input
                      type="number"
                      className="adm-input"
                      value={faqForm.sortOrder}
                      onChange={(e) => setFaqForm((p) => ({ ...p, sortOrder: Number(e.target.value) }))}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginBottom: 14 }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={faqForm.isActive}
                      onChange={(e) => setFaqForm((p) => ({ ...p, isActive: e.target.checked }))}
                    />
                    Active
                  </label>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={faqForm.showOnHome}
                      onChange={(e) => setFaqForm((p) => ({ ...p, showOnHome: e.target.checked }))}
                    />
                    Show on Home (/)
                  </label>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={faqForm.showOnFaqsPage}
                      onChange={(e) => setFaqForm((p) => ({ ...p, showOnFaqsPage: e.target.checked }))}
                    />
                    Show on /faqs/
                  </label>
                </div>

                <div>
                  <label className="adm-label">FAQ Answer (Rich Text / HTML) *</label>
                  <BlogCkEditor
                    value={faqForm.answerHtml}
                    onChange={(nextHtml) => setFaqForm((p) => ({ ...p, answerHtml: nextHtml }))}
                    placeholder="Write the FAQ answer..."
                    minHeight={180}
                  />
                </div>
              </div>

              <div className="adm-modal-footer">
                <button type="button" onClick={() => setFaqModalOpen(false)} className="adm-btn adm-btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={faqSaving} className="adm-btn adm-btn-primary">
                  {faqSaving ? 'Saving...' : 'Save FAQ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
