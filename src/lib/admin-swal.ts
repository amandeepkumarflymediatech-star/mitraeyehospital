'use client';

import Swal from 'sweetalert2';
import type { PageData } from '@/types/site';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const BASE_CLASSES = {
  popup: 'adm-swal-popup',
  title: 'adm-swal-title',
  htmlContainer: 'adm-swal-html',
  confirmButton: 'adm-btn adm-btn-primary',
  cancelButton: 'adm-btn adm-btn-secondary',
  denyButton: 'adm-btn adm-btn-secondary',
};

export function swalToast(icon: 'success' | 'error' | 'info' | 'warning', title: string) {
  return Swal.fire({
    toast: true,
    position: 'top-end',
    icon,
    title,
    showConfirmButton: false,
    timer: 2600,
    timerProgressBar: true,
    customClass: {
      popup: 'adm-swal-toast',
    },
  });
}

export function swalSuccess(title: string, text?: string) {
  return Swal.fire({
    icon: 'success',
    title,
    text: text || undefined,
    confirmButtonText: 'OK',
    buttonsStyling: false,
    customClass: BASE_CLASSES,
  });
}

export function swalError(title: string, text?: string) {
  return Swal.fire({
    icon: 'error',
    title,
    text: text || undefined,
    confirmButtonText: 'OK',
    buttonsStyling: false,
    customClass: {
      ...BASE_CLASSES,
      confirmButton: 'adm-btn adm-btn-danger',
    },
  });
}

export async function swalConfirmDelete(options: {
  title: string;
  text: string;
  confirmButtonText?: string;
}): Promise<boolean> {
  const res = await Swal.fire({
    icon: 'warning',
    title: options.title,
    text: options.text,
    showCancelButton: true,
    reverseButtons: true,
    focusCancel: true,
    confirmButtonText: options.confirmButtonText || 'Yes, Delete',
    cancelButtonText: 'Cancel',
    buttonsStyling: false,
    customClass: {
      ...BASE_CLASSES,
      confirmButton: 'adm-btn adm-btn-danger-solid',
      actions: 'adm-swal-actions',
    },
  });
  return res.isConfirmed;
}

export async function swalReadPage(page: PageData): Promise<'edit' | 'live' | 'close'> {
  const title = escapeHtml(page.seo.title || '(Untitled)');
  const route = escapeHtml(page.decodedPath || page.routePath);
  const category = escapeHtml(page.category || 'page');
  const metaDesc = page.seo.metaDescription
    ? escapeHtml(page.seo.metaDescription)
    : '<em style="color:#94a3b8;">No meta description set</em>';
  const canonical = escapeHtml(page.seo.canonical || `https://www.mitraeyehospital.com${page.routePath}`);
  const excerptRaw = (page.content.plainText || '').trim();
  const excerpt = excerptRaw
    ? escapeHtml(excerptRaw.slice(0, 520) + (excerptRaw.length > 520 ? '...' : ''))
    : '<em style="color:#94a3b8;">No text preview available</em>';

  const res = await Swal.fire({
    title: `Read Entry: ${page.decodedPath || page.routePath}`,
    width: 720,
    showCancelButton: true,
    showDenyButton: true,
    confirmButtonText: 'Edit SEO & Content',
    denyButtonText: 'Open Live Page ↗',
    cancelButtonText: 'Close',
    buttonsStyling: false,
    customClass: {
      ...BASE_CLASSES,
      actions: 'adm-swal-actions',
    },
    html: `
      <div class="adm-swal-read-grid">
        <div class="adm-swal-read-box">
          <div class="adm-swal-read-label">SEO Title</div>
          <div class="adm-swal-read-val" style="font-weight:700;color:#0A2540;">${title}</div>
        </div>
        <div class="adm-swal-read-box">
          <div class="adm-swal-read-label">Route &amp; Category</div>
          <div class="adm-swal-read-val adm-mono">${route} <span class="adm-badge adm-badge-blue">${category}</span></div>
        </div>
        <div class="adm-swal-read-box adm-swal-span-2">
          <div class="adm-swal-read-label">Meta Description</div>
          <div class="adm-swal-read-val">${metaDesc}</div>
        </div>
        <div class="adm-swal-read-box">
          <div class="adm-swal-read-label">Canonical URL</div>
          <div class="adm-swal-read-val adm-mono" style="font-size:12px;">${canonical}</div>
        </div>
        <div class="adm-swal-read-box">
          <div class="adm-swal-read-label">Stats</div>
          <div class="adm-swal-read-val">Words: <strong>${page.content.wordCount}</strong> • Schemas: <strong>${page.seo.jsonLd?.length || 0}</strong></div>
        </div>
        <div class="adm-swal-read-box adm-swal-span-2">
          <div class="adm-swal-read-label">Content Excerpt</div>
          <div class="adm-swal-read-excerpt">${excerpt}</div>
        </div>
      </div>
    `,
  });

  if (res.isConfirmed) return 'edit';
  if (res.isDenied) return 'live';
  return 'close';
}

export async function swalReadFaq(faq: {
  id: number;
  question: string;
  answerHtml: string;
  category: string;
  showOnHome: boolean;
  showOnFaqsPage: boolean;
  isActive: boolean;
  sortOrder: number;
}): Promise<'edit' | 'close'> {
  const cleanAns = escapeHtml(faq.answerHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
  const res = await Swal.fire({
    title: `FAQ #${faq.sortOrder} Details`,
    width: 640,
    showCancelButton: true,
    confirmButtonText: 'Edit FAQ',
    cancelButtonText: 'Close',
    buttonsStyling: false,
    customClass: {
      ...BASE_CLASSES,
      actions: 'adm-swal-actions',
    },
    html: `
      <div class="adm-swal-read-grid">
        <div class="adm-swal-read-box adm-swal-span-2">
          <div class="adm-swal-read-label">Question</div>
          <div class="adm-swal-read-val" style="font-weight:700;color:#0A2540;">${escapeHtml(faq.question)}</div>
        </div>
        <div class="adm-swal-read-box">
          <div class="adm-swal-read-label">Category &amp; Order</div>
          <div class="adm-swal-read-val">${escapeHtml(faq.category || 'General')} • Sort #${faq.sortOrder}</div>
        </div>
        <div class="adm-swal-read-box">
          <div class="adm-swal-read-label">Visibility</div>
          <div class="adm-swal-read-val" style="display:flex;gap:6px;flex-wrap:wrap;">
            <span class="adm-badge ${faq.isActive ? 'adm-badge-green' : 'adm-badge-gray'}">${faq.isActive ? 'Active' : 'Hidden'}</span>
            ${faq.showOnHome ? '<span class="adm-badge adm-badge-blue">Home</span>' : ''}
            ${faq.showOnFaqsPage ? '<span class="adm-badge adm-badge-blue">/faqs/</span>' : ''}
          </div>
        </div>
        <div class="adm-swal-read-box adm-swal-span-2">
          <div class="adm-swal-read-label">Answer</div>
          <div class="adm-swal-read-excerpt">${cleanAns || '<em style="color:#94a3b8;">Empty answer</em>'}</div>
        </div>
      </div>
    `,
  });

  return res.isConfirmed ? 'edit' : 'close';
}
