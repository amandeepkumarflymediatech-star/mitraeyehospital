import fs from 'node:fs';
import path from 'node:path';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import defaultFaqs from '@/data/default-faqs.json';
import { getMysqlPool, invalidateDbContentCache } from '@/lib/db';
import { getOrSetTtl, invalidateTtlPrefix } from '@/lib/ttl-cache';
import type { PageData } from '@/types/site';

export interface FaqItem {
  id: number;
  question: string;
  answerHtml: string;
  category: string;
  showOnHome: boolean;
  showOnFaqsPage: boolean;
  isActive: boolean;
  sortOrder: number;
  updatedAt?: string;
}

export interface UpsertFaqInput {
  question: string;
  answerHtml: string;
  category?: string;
  showOnHome?: boolean;
  showOnFaqsPage?: boolean;
  isActive?: boolean;
  sortOrder?: number;
}

interface GlobalFaqsCache {
  __faqsTableReady?: Promise<void>;
}

const globalCache = globalThis as unknown as GlobalFaqsCache;
const FAQS_FALLBACK_FILE = path.join(process.cwd(), 'data', 'faqs.json');

function readFallbackFaqs(): FaqItem[] {
  if (fs.existsSync(FAQS_FALLBACK_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(FAQS_FALLBACK_FILE, 'utf8')) as FaqItem[];
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // ignore
    }
  }
  return (defaultFaqs as Array<{
    id: number;
    question: string;
    answerHtml: string;
    showOnHome: boolean;
    showOnFaqsPage: boolean;
    sortOrder: number;
  }>).map((f) => ({
    id: f.id,
    question: f.question,
    answerHtml: f.answerHtml,
    category: 'General',
    showOnHome: Boolean(f.showOnHome),
    showOnFaqsPage: Boolean(f.showOnFaqsPage),
    isActive: true,
    sortOrder: f.sortOrder,
  }));
}

function writeFallbackFaqs(items: FaqItem[]) {
  fs.mkdirSync(path.dirname(FAQS_FALLBACK_FILE), { recursive: true });
  fs.writeFileSync(FAQS_FALLBACK_FILE, JSON.stringify(items, null, 2), 'utf8');
}

async function ensureFaqsTable(): Promise<boolean> {
  const pool = getMysqlPool();
  if (!pool) return false;

  if (!globalCache.__faqsTableReady) {
    globalCache.__faqsTableReady = (async () => {
      await pool.execute(`
        CREATE TABLE IF NOT EXISTS \`faqs\` (
          \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
          \`question\` VARCHAR(512) NOT NULL,
          \`answer_html\` TEXT NOT NULL,
          \`category\` VARCHAR(100) NOT NULL DEFAULT 'General',
          \`show_on_home\` TINYINT(1) NOT NULL DEFAULT 1,
          \`show_on_faqs_page\` TINYINT(1) NOT NULL DEFAULT 1,
          \`is_active\` TINYINT(1) NOT NULL DEFAULT 1,
          \`sort_order\` INT NOT NULL DEFAULT 0,
          \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (\`id\`),
          INDEX \`idx_faqs_active_order\` (\`is_active\`, \`sort_order\`, \`id\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      const [cntRows] = await pool.query<RowDataPacket[]>(`SELECT COUNT(*) AS cnt FROM \`faqs\``);
      const cnt = Number(cntRows[0]?.cnt || 0);
      if (cnt === 0) {
        for (const f of defaultFaqs as Array<{
          question: string;
          answerHtml: string;
          showOnHome: boolean;
          showOnFaqsPage: boolean;
          sortOrder: number;
        }>) {
          await pool.execute(
            `INSERT INTO \`faqs\` (question, answer_html, category, show_on_home, show_on_faqs_page, is_active, sort_order)
             VALUES (?, ?, 'General', ?, ?, 1, ?)`,
            [f.question, f.answerHtml, f.showOnHome ? 1 : 0, f.showOnFaqsPage ? 1 : 0, f.sortOrder]
          );
        }
      }
    })().catch((err) => {
      globalCache.__faqsTableReady = undefined;
      throw err;
    });
  }

  await globalCache.__faqsTableReady;
  return true;
}

interface FaqRow extends RowDataPacket {
  id: number;
  question: string;
  answer_html: string;
  category: string;
  show_on_home: number;
  show_on_faqs_page: number;
  is_active: number;
  sort_order: number;
  updated_at: string;
}

function rowToFaq(r: FaqRow): FaqItem {
  return {
    id: Number(r.id),
    question: String(r.question),
    answerHtml: String(r.answer_html),
    category: String(r.category || 'General'),
    showOnHome: Boolean(r.show_on_home),
    showOnFaqsPage: Boolean(r.show_on_faqs_page),
    isActive: Boolean(r.is_active),
    sortOrder: Number(r.sort_order || 0),
    updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : undefined,
  };
}

export async function listFaqs(options?: {
  onlyActive?: boolean;
  showOnHome?: boolean;
  showOnFaqsPage?: boolean;
  q?: string;
}): Promise<{ storage: 'mysql' | 'file'; items: FaqItem[] }> {
  const base = await getOrSetTtl('faqs:all', 60_000, async () => {
    const ready = await ensureFaqsTable().catch(() => false);
    const pool = ready ? getMysqlPool() : null;

    if (pool) {
      const [rows] = await pool.query<FaqRow[]>(
        `SELECT * FROM \`faqs\` ORDER BY sort_order ASC, id ASC`
      );
      return { storage: 'mysql' as const, items: rows.map(rowToFaq) };
    }
    return {
      storage: 'file' as const,
      items: readFallbackFaqs().sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id),
    };
  });

  let items = base.items;
  if (options?.onlyActive) items = items.filter((f) => f.isActive);
  if (options?.showOnHome) items = items.filter((f) => f.showOnHome);
  if (options?.showOnFaqsPage) items = items.filter((f) => f.showOnFaqsPage);
  if (options?.q?.trim()) {
    const s = options.q.trim().toLowerCase();
    items = items.filter(
      (f) => f.question.toLowerCase().includes(s) || f.answerHtml.toLowerCase().includes(s)
    );
  }

  return { storage: base.storage, items };
}

export async function createFaqInDb(input: UpsertFaqInput): Promise<{ storage: 'mysql' | 'file'; item: FaqItem }> {
  const ready = await ensureFaqsTable().catch(() => false);
  const pool = ready ? getMysqlPool() : null;

  if (pool) {
    const [res] = await pool.execute<ResultSetHeader>(
      `INSERT INTO \`faqs\` (question, answer_html, category, show_on_home, show_on_faqs_page, is_active, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        input.question.trim(),
        input.answerHtml.trim(),
        (input.category || 'General').trim(),
        input.showOnHome === false ? 0 : 1,
        input.showOnFaqsPage === false ? 0 : 1,
        input.isActive === false ? 0 : 1,
        Number(input.sortOrder ?? 0),
      ]
    );
    const [rows] = await pool.execute<FaqRow[]>(`SELECT * FROM \`faqs\` WHERE id = ? LIMIT 1`, [res.insertId]);
    invalidateTtlPrefix('faqs:');
    invalidateDbContentCache();
    return { storage: 'mysql', item: rowToFaq(rows[0]) };
  }

  const all = readFallbackFaqs();
  const nextId = all.reduce((m, x) => Math.max(m, x.id), 0) + 1;
  const item: FaqItem = {
    id: nextId,
    question: input.question.trim(),
    answerHtml: input.answerHtml.trim(),
    category: (input.category || 'General').trim(),
    showOnHome: input.showOnHome !== false,
    showOnFaqsPage: input.showOnFaqsPage !== false,
    isActive: input.isActive !== false,
    sortOrder: Number(input.sortOrder ?? nextId),
    updatedAt: new Date().toISOString(),
  };
  all.push(item);
  writeFallbackFaqs(all);
  invalidateTtlPrefix('faqs:');
  invalidateDbContentCache();
  return { storage: 'file', item };
}

export async function updateFaqInDb(
  id: number,
  input: Partial<UpsertFaqInput>
): Promise<{ storage: 'mysql' | 'file'; item: FaqItem | null }> {
  const ready = await ensureFaqsTable().catch(() => false);
  const pool = ready ? getMysqlPool() : null;

  if (pool) {
    const [existingRows] = await pool.execute<FaqRow[]>(`SELECT * FROM \`faqs\` WHERE id = ? LIMIT 1`, [id]);
    if (!existingRows.length) return { storage: 'mysql', item: null };
    const cur = rowToFaq(existingRows[0]);
    const next = {
      question: input.question !== undefined ? input.question.trim() : cur.question,
      answerHtml: input.answerHtml !== undefined ? input.answerHtml.trim() : cur.answerHtml,
      category: input.category !== undefined ? input.category.trim() : cur.category,
      showOnHome: input.showOnHome !== undefined ? input.showOnHome : cur.showOnHome,
      showOnFaqsPage: input.showOnFaqsPage !== undefined ? input.showOnFaqsPage : cur.showOnFaqsPage,
      isActive: input.isActive !== undefined ? input.isActive : cur.isActive,
      sortOrder: input.sortOrder !== undefined ? Number(input.sortOrder) : cur.sortOrder,
    };

    await pool.execute(
      `UPDATE \`faqs\`
       SET question = ?, answer_html = ?, category = ?, show_on_home = ?, show_on_faqs_page = ?, is_active = ?, sort_order = ?
       WHERE id = ?`,
      [
        next.question,
        next.answerHtml,
        next.category,
        next.showOnHome ? 1 : 0,
        next.showOnFaqsPage ? 1 : 0,
        next.isActive ? 1 : 0,
        next.sortOrder,
        id,
      ]
    );
    const [rows] = await pool.execute<FaqRow[]>(`SELECT * FROM \`faqs\` WHERE id = ? LIMIT 1`, [id]);
    invalidateTtlPrefix('faqs:');
    invalidateDbContentCache();
    return { storage: 'mysql', item: rowToFaq(rows[0]) };
  }

  const all = readFallbackFaqs();
  const idx = all.findIndex((f) => f.id === id);
  if (idx === -1) return { storage: 'file', item: null };
  all[idx] = {
    ...all[idx],
    ...input,
    updatedAt: new Date().toISOString(),
  };
  writeFallbackFaqs(all);
  invalidateTtlPrefix('faqs:');
  invalidateDbContentCache();
  return { storage: 'file', item: all[idx] };
}

export async function deleteFaqFromDb(id: number): Promise<{ storage: 'mysql' | 'file'; deleted: boolean }> {
  const ready = await ensureFaqsTable().catch(() => false);
  const pool = ready ? getMysqlPool() : null;

  if (pool) {
    const [res] = await pool.execute<ResultSetHeader>(`DELETE FROM \`faqs\` WHERE id = ?`, [id]);
    invalidateTtlPrefix('faqs:');
    invalidateDbContentCache();
    return { storage: 'mysql', deleted: res.affectedRows > 0 };
  }

  const all = readFallbackFaqs();
  const next = all.filter((f) => f.id !== id);
  writeFallbackFaqs(next);
  invalidateTtlPrefix('faqs:');
  invalidateDbContentCache();
  return { storage: 'file', deleted: next.length < all.length };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function renderFaqTwoColGridHtml(faqs: FaqItem[]): string {
  const renderItem = (f: FaqItem, idx: number) => {
    const isFirst = idx === 0;
    return `
    <div class="meh-faq-card${isFirst ? ' is-open' : ''}">
      <button class="meh-faq-trigger" type="button" aria-expanded="${isFirst ? 'true' : 'false'}">
        <span class="meh-faq-num">${String(idx + 1).padStart(2, '0')}</span>
        <span class="meh-faq-q">${escapeHtml(f.question)}</span>
        <span class="meh-faq-toggle" aria-hidden="true">+</span>
      </button>
      <div class="meh-faq-panel">
        <div class="meh-faq-panel-inner">
          ${f.answerHtml}
        </div>
      </div>
    </div>
  `.trim();
  };

  return `
<section class="meh-faq-section" id="faqs">
  <style>
    .meh-faq-section {
      padding: 68px 0;
      background: linear-gradient(180deg, #F8FAFD 0%, #FFFFFF 100%);
      border-top: 1px solid #E2E8F0;
    }
    .meh-faq-wrap {
      max-width: 1200px;
      margin: 0 auto;
    }
    .meh-faq-header {
      text-align: center;
      max-width: 680px;
      margin: 0 auto 42px;
    }
    .meh-faq-eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 14px;
      border-radius: 999px;
      background: rgba(0, 163, 196, 0.12);
      color: #00728A;
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.8px;
      text-transform: uppercase;
      margin-bottom: 12px;
    }
    .meh-faq-title {
      font-size: clamp(1.75rem, 3vw, 2.35rem);
      font-weight: 800;
      color: #003B73;
      line-height: 1.2;
      margin: 0 0 12px;
    }
    .meh-faq-subtitle {
      color: #475569;
      font-size: 1rem;
      line-height: 1.6;
      margin: 0;
    }
    .meh-faq-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px 20px;
      align-items: start;
    }
    .meh-faq-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 14px;
      box-shadow: 0 4px 14px rgba(0, 59, 115, 0.04);
      overflow: hidden;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .meh-faq-card:hover {
      border-color: #93C5FD;
      box-shadow: 0 8px 22px rgba(0, 59, 115, 0.08);
    }
    .meh-faq-card.is-open {
      border-color: #00A3C4;
      box-shadow: 0 10px 26px rgba(0, 163, 196, 0.12);
    }
    .meh-faq-trigger {
      width: 100%;
      background: #FFFFFF;
      border: 0;
      padding: 16px 18px;
      display: flex;
      align-items: center;
      gap: 12px;
      text-align: left;
      cursor: pointer;
      transition: background-color 0.2s ease;
    }
    .meh-faq-card.is-open .meh-faq-trigger {
      background: #F0FAFC;
    }
    .meh-faq-num {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 30px;
      height: 30px;
      border-radius: 8px;
      background: #EFF6FF;
      color: #003B73;
      font-size: 0.78rem;
      font-weight: 800;
      flex-shrink: 0;
    }
    .meh-faq-card.is-open .meh-faq-num {
      background: #003B73;
      color: #FFFFFF;
    }
    .meh-faq-q {
      flex: 1;
      font-size: 0.97rem;
      font-weight: 700;
      color: #091E36;
      line-height: 1.45;
    }
    .meh-faq-toggle {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 30px;
      height: 30px;
      border-radius: 50%;
      background: #F1F5F9;
      color: #003B73;
      font-size: 1.1rem;
      font-weight: 700;
      line-height: 1;
      flex-shrink: 0;
      transition: transform 0.22s ease, background-color 0.2s ease, color 0.2s ease;
    }
    .meh-faq-card.is-open .meh-faq-toggle {
      background: #00A3C4;
      color: #FFFFFF;
      transform: rotate(45deg);
    }
    .meh-faq-panel {
      display: none;
      border-top: 1px solid #E2E8F0;
      background: #FFFFFF;
    }
    .meh-faq-card.is-open .meh-faq-panel {
      display: block;
    }
    .meh-faq-panel-inner {
      padding: 14px 18px 16px 60px;
      color: #475569;
      font-size: 0.94rem;
      line-height: 1.65;
    }
    .meh-faq-panel-inner p {
      margin: 0;
      color: #475569;
      line-height: 1.65;
    }
    .meh-faq-panel-inner p + p {
      margin-top: 8px;
    }
    .meh-faq-footer-cta {
      margin-top: 32px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 12px;
    }
    @media (max-width: 991px) {
      .meh-faq-section {
        padding: 52px 0;
      }
      .meh-faq-grid {
        grid-template-columns: 1fr;
        gap: 12px;
      }
    }
    @media (max-width: 575px) {
      .meh-faq-section {
        padding: 42px 0;
      }
      .meh-faq-header {
        margin-bottom: 28px;
      }
      .meh-faq-trigger {
        padding: 14px 14px;
        gap: 10px;
      }
      .meh-faq-q {
        font-size: 0.93rem;
      }
      .meh-faq-panel-inner {
        padding: 12px 14px 14px;
      }
    }
  </style>
  <div class="auto-container">
    <div class="meh-faq-wrap">
      <div class="meh-faq-header">
        <span class="meh-faq-eyebrow">Got Questions?</span>
        <h2 class="meh-faq-title">Frequently Asked Questions</h2>
        <p class="meh-faq-subtitle">
          Clear clinical answers about cataract surgery, LASIK, Contoura Vision, retina care, and recovery at Mitra Eye Hospital.
        </p>
      </div>
      <div class="meh-faq-grid">
        ${faqs.map((f, idx) => renderItem(f, idx)).join('\n')}
      </div>
      <div class="meh-faq-footer-cta">
        <a href="/faqs/" class="theme-btn btn-one">View All Patient FAQs</a>
        <a href="/book-an-appointment/" class="theme-btn btn-two">Ask Our Eye Specialists</a>
      </div>
    </div>
  </div>
</section>
  `.trim();
}

export function renderClinicalFaqsAccordionHtml(faqs: FaqItem[]): string {
  const cards = faqs
    .map((f, idx) => {
      const isFirst = idx === 0;
      const cid = `dynamic-faq-collapse-${f.id}-${idx}`;
      const hid = `dynamic-faq-head-${f.id}-${idx}`;
      return `
        <div class="card mb-3 border-0 rounded-4 overflow-hidden shadow-sm" style="border: 1px solid #EDF2F7 !important;">
          <div class="card-header p-0 bg-white" id="${hid}">
            <button class="btn btn-link w-100 text-start text-decoration-none p-4 d-flex align-items-center justify-content-between ${isFirst ? '' : 'collapsed'}" type="button" data-toggle="collapse" data-target="#${cid}" aria-expanded="${isFirst ? 'true' : 'false'}" aria-controls="${cid}" style="color: #003B73; font-weight: 700; font-size: 1.05rem;">
              <span class="d-flex align-items-center">
                <i class="fas fa-question-circle text-cyan me-2" style="font-size: 1.15rem;"></i>
                ${escapeHtml(f.question)}
              </span>
              <i class="fas fa-chevron-down" style="font-size: 0.9rem; color: #00728A; transition: transform 0.25s;"></i>
            </button>
          </div>
          <div id="${cid}" class="collapse ${isFirst ? 'show' : ''}" aria-labelledby="${hid}" data-parent="#clinicalAccordion">
            <div class="card-body p-4 pt-0" style="background: #ffffff; color: #475569; font-size: 0.95rem; line-height: 1.65;">
              ${f.answerHtml}
            </div>
          </div>
        </div>
      `;
    })
    .join('\n');

  return `<div class="accordion" id="clinicalAccordion">\n${cards}\n</div>`;
}

export function buildFaqJsonLd(faqs: FaqItem[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: stripTags(f.answerHtml),
      },
    })),
  };
}

export async function getDynamicFaqJsonLd(): Promise<Record<string, unknown> | null> {
  const { items } = await listFaqs({ onlyActive: true });
  if (!items.length) return null;
  return buildFaqJsonLd(items);
}

export async function applyDynamicFaqsToPage(page: PageData): Promise<PageData> {
  const isHome = page.routePath === '/';
  const isFaqsPage = page.routePath === '/faqs/';

  // Per Google FAQ structured-data policy & SEO audit, only emit FAQPage markup on pages
  // where the FAQ questions visually appear on the page.
  if (!isHome && !isFaqsPage) {
    const nonFaqJsonLd = (page.seo.jsonLd || []).filter((j) => j['@type'] !== 'FAQPage');
    return nonFaqJsonLd.length === (page.seo.jsonLd || []).length
      ? page
      : { ...page, seo: { ...page.seo, jsonLd: nonFaqJsonLd } };
  }

  const { items } = await listFaqs({
    onlyActive: true,
    showOnHome: isHome ? true : undefined,
    showOnFaqsPage: isFaqsPage ? true : undefined,
  });

  if (!items.length) return page;

  let nextHtml = page.content.mainHtml;
  if (isHome) {
    const newFaqSection = renderFaqTwoColGridHtml(items);
    const re = /<section class="faq-section-clean">[\s\S]*?<\/section>/i;
    if (re.test(nextHtml)) {
      nextHtml = nextHtml.replace(re, newFaqSection);
    }
  } else if (isFaqsPage) {
    const marker = '<div class="accordion" id="clinicalAccordion">';
    const startIdx = nextHtml.indexOf(marker);
    if (startIdx !== -1) {
      // Find matching closing </div> before the CTA section
      const ctaIdx = nextHtml.indexOf('<!-- CTA', startIdx);
      const sectionEndIdx = nextHtml.indexOf('</section>', startIdx);
      const boundary = ctaIdx !== -1 ? ctaIdx : sectionEndIdx;
      if (boundary !== -1) {
        const tailHtml = nextHtml.slice(startIdx, boundary);
        // Replace up to the last closing </div> inside the clinicalAccordion column
        const lastColClose = tailHtml.lastIndexOf('</div>\n                </div>');
        const endOffset = lastColClose !== -1 ? startIdx + lastColClose : startIdx + tailHtml.lastIndexOf('</div>');
        if (endOffset > startIdx) {
          nextHtml =
            nextHtml.slice(0, startIdx) +
            renderClinicalFaqsAccordionHtml(items) +
            nextHtml.slice(endOffset);
        }
      }
    }
  }

  const nonFaqJsonLd = (page.seo.jsonLd || []).filter((j) => j['@type'] !== 'FAQPage');
  return {
    ...page,
    content: {
      ...page.content,
      mainHtml: nextHtml,
      faqs: items.map((f) => ({ question: f.question, answer: stripTags(f.answerHtml) })),
    },
    seo: {
      ...page.seo,
      jsonLd: [...nonFaqJsonLd, buildFaqJsonLd(items)],
    },
  };
}
