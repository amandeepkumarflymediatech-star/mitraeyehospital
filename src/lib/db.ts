import fs from 'node:fs';
import path from 'node:path';
import mysql, { type Pool, type ResultSetHeader, type RowDataPacket } from 'mysql2/promise';
import type { PageData } from '@/types/site';
import { getOrSetTtl, invalidateTtlPrefix } from '@/lib/ttl-cache';

const CACHE_TTL_MS = 60_000;

export function invalidateDbContentCache(): void {
  invalidateTtlPrefix('db:');
  invalidateTtlPrefix('resolved:');
}

export interface InquiryRecord {
  requestType: 'booking' | 'contact';
  name: string;
  phone: string;
  email: string;
  doctor: string;
  service: string;
  preferredDate: string;
  preferredTime: string;
  message: string;
  sourcePage: string;
  mailSent: boolean;
  mailMessageId?: string;
}

export interface InquiryRowItem {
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

export interface SaveInquiryResult {
  saved: boolean;
  id?: number;
  reason?: string;
}

export interface GlobalScriptsConfig {
  headerScripts: string;
  footerScripts: string;
  updatedAt?: string;
}

export interface UpsertPageInput {
  routePath: string;
  decodedPath?: string;
  category: string;
  title: string;
  metaDescription: string;
  metaKeywords: string;
  canonicalUrl: string;
  openGraph: Record<string, string>;
  twitter: Record<string, string>;
  jsonLd: Array<Record<string, unknown>>;
  headings: PageData['seo']['headings'];
  faqs: Array<{ question: string; answer: string }>;
  mainHtml: string;
  markdown?: string;
  plainText?: string;
  featuredImage?: string;
}

interface GlobalMysqlCache {
  __mysqlPool?: Pool;
  __inquiriesTableReady?: Promise<void>;
  __pagesTableReady?: Promise<void>;
  __settingsTableReady?: Promise<void>;
}

const globalCache = globalThis as unknown as GlobalMysqlCache;
const DATA_FALLBACK_DIR = path.join(process.cwd(), 'data');
const SCRIPTS_FALLBACK_FILE = path.join(DATA_FALLBACK_DIR, 'global-scripts.json');
const PAGES_FALLBACK_FILE = path.join(DATA_FALLBACK_DIR, 'admin-pages.json');

export function isMysqlConfigured(): boolean {
  if (process.env.MYSQL_URL?.trim() || process.env.DATABASE_URL?.trim()) {
    return true;
  }
  return Boolean(
    process.env.MYSQL_HOST?.trim() &&
      process.env.MYSQL_USER?.trim() &&
      process.env.MYSQL_DATABASE?.trim()
  );
}

export function getMysqlPool(): Pool | null {
  if (!isMysqlConfigured()) return null;
  if (globalCache.__mysqlPool) return globalCache.__mysqlPool;

  const uri = process.env.MYSQL_URL?.trim() || process.env.DATABASE_URL?.trim();
  const useSsl = process.env.MYSQL_SSL === 'true';

  if (uri) {
    globalCache.__mysqlPool = mysql.createPool({
      uri,
      waitForConnections: true,
      connectionLimit: 10,
      charset: 'utf8mb4',
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
    });
  } else {
    globalCache.__mysqlPool = mysql.createPool({
      host: process.env.MYSQL_HOST!.trim(),
      port: Number(process.env.MYSQL_PORT || 3306),
      user: process.env.MYSQL_USER!.trim(),
      password: process.env.MYSQL_PASSWORD ?? '',
      database: process.env.MYSQL_DATABASE!.trim(),
      waitForConnections: true,
      connectionLimit: 10,
      charset: 'utf8mb4',
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
    });
  }

  return globalCache.__mysqlPool;
}

async function ensureInquiriesTable(pool: Pool): Promise<void> {
  if (!globalCache.__inquiriesTableReady) {
    globalCache.__inquiriesTableReady = pool
      .execute(`
        CREATE TABLE IF NOT EXISTS \`inquiries\` (
          \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
          \`request_type\` ENUM('booking', 'contact') NOT NULL DEFAULT 'contact',
          \`name\` VARCHAR(255) NOT NULL,
          \`phone\` VARCHAR(20) NOT NULL,
          \`email\` VARCHAR(255) NULL,
          \`doctor\` VARCHAR(255) NULL,
          \`service\` VARCHAR(255) NULL,
          \`preferred_date\` VARCHAR(50) NULL,
          \`preferred_time\` VARCHAR(50) NULL,
          \`message\` TEXT NULL,
          \`source_page\` VARCHAR(255) NULL,
          \`mail_sent\` TINYINT(1) NOT NULL DEFAULT 0,
          \`mail_message_id\` VARCHAR(255) NULL,
          \`status\` ENUM('new', 'contacted', 'confirmed', 'closed') NOT NULL DEFAULT 'new',
          \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (\`id\`),
          INDEX \`idx_inquiries_phone\` (\`phone\`),
          INDEX \`idx_inquiries_status_created\` (\`status\`, \`created_at\`),
          INDEX \`idx_inquiries_type_created\` (\`request_type\`, \`created_at\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `)
      .then(() => undefined)
      .catch((err) => {
        globalCache.__inquiriesTableReady = undefined;
        throw err;
      });
  }
  await globalCache.__inquiriesTableReady;
}

async function ensurePagesTable(pool: Pool): Promise<void> {
  if (!globalCache.__pagesTableReady) {
    globalCache.__pagesTableReady = pool
      .execute(`
        CREATE TABLE IF NOT EXISTS \`pages\` (
          \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
          \`route_path\` VARCHAR(512) NOT NULL,
          \`decoded_path\` VARCHAR(512) NOT NULL,
          \`category\` VARCHAR(50) NOT NULL DEFAULT 'primary',
          \`status_code\` SMALLINT UNSIGNED NOT NULL DEFAULT 200,
          \`title\` VARCHAR(512) NOT NULL,
          \`meta_description\` TEXT NULL,
          \`meta_keywords\` TEXT NULL,
          \`canonical_url\` VARCHAR(512) NULL,
          \`open_graph\` JSON NULL,
          \`twitter_meta\` JSON NULL,
          \`json_ld\` JSON NULL,
          \`headings\` JSON NULL,
          \`faqs\` JSON NULL,
          \`main_html\` LONGTEXT NOT NULL,
          \`markdown\` LONGTEXT NULL,
          \`plain_text\` LONGTEXT NULL,
          \`word_count\` INT UNSIGNED NOT NULL DEFAULT 0,
          \`sitemap_meta\` JSON NULL,
          \`media_meta\` JSON NULL,
          \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (\`id\`),
          UNIQUE KEY \`uq_pages_route_path\` (\`route_path\`),
          INDEX \`idx_pages_category\` (\`category\`),
          INDEX \`idx_pages_decoded_path\` (\`decoded_path\`(255))
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `)
      .then(async () => {
        try {
          const [cols] = await pool.query<RowDataPacket[]>(
            "SHOW COLUMNS FROM `pages` LIKE 'created_at'"
          );
          if (!cols.length) {
            await pool.execute(
              'ALTER TABLE `pages` ADD COLUMN `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER `media_meta`'
            );
          }
        } catch (alterErr) {
          console.warn('[db] Could not ensure pages.created_at column:', alterErr);
        }
      })
      .catch((err) => {
        globalCache.__pagesTableReady = undefined;
        throw err;
      });
  }
  await globalCache.__pagesTableReady;
}

async function ensureSettingsTable(pool: Pool): Promise<void> {
  if (!globalCache.__settingsTableReady) {
    globalCache.__settingsTableReady = pool
      .execute(`
        CREATE TABLE IF NOT EXISTS \`site_settings\` (
          \`setting_key\` VARCHAR(128) NOT NULL,
          \`setting_value\` JSON NOT NULL,
          \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (\`setting_key\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `)
      .then(() => undefined)
      .catch((err) => {
        globalCache.__settingsTableReady = undefined;
        throw err;
      });
  }
  await globalCache.__settingsTableReady;
}

export async function saveInquiry(record: InquiryRecord): Promise<SaveInquiryResult> {
  const pool = getMysqlPool();
  if (!pool) {
    console.warn('[db] MySQL not configured (MYSQL_URL or MYSQL_HOST/MYSQL_USER/MYSQL_DATABASE). Skipping DB insert.');
    return { saved: false, reason: 'mysql_not_configured' };
  }

  await ensureInquiriesTable(pool);

  const [result] = await pool.execute<ResultSetHeader>(
    `INSERT INTO \`inquiries\` (
      request_type, name, phone, email, doctor, service,
      preferred_date, preferred_time, message, source_page,
      mail_sent, mail_message_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      record.requestType,
      record.name,
      record.phone,
      record.email || null,
      record.doctor || null,
      record.service || null,
      record.preferredDate || null,
      record.preferredTime || null,
      record.message || null,
      record.sourcePage || null,
      record.mailSent ? 1 : 0,
      record.mailMessageId || null,
    ]
  );

  return { saved: true, id: result.insertId };
}

export async function updateInquiryMailStatus(
  id: number,
  mailSent: boolean,
  mailMessageId?: string
): Promise<void> {
  const pool = getMysqlPool();
  if (!pool) return;
  await pool.execute(
    `UPDATE \`inquiries\` SET mail_sent = ?, mail_message_id = ? WHERE id = ?`,
    [mailSent ? 1 : 0, mailMessageId || null, id]
  );
}

export async function listInquiries(
  limit = 100,
  options?: { page?: number; pageSize?: number; type?: string; q?: string }
): Promise<{
  configured: boolean;
  items: InquiryRowItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}> {
  const pool = getMysqlPool();
  const pageSize = Math.max(1, Math.min(100, Math.floor(options?.pageSize || limit || 8)));
  const page = Math.max(1, Math.floor(options?.page || 1));

  if (!pool) {
    return { configured: false, items: [], total: 0, page, pageSize, totalPages: 1 };
  }

  await ensureInquiriesTable(pool);

  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (options?.type && (options.type === 'booking' || options.type === 'contact')) {
    conditions.push('request_type = ?');
    params.push(options.type);
  }
  if (options?.q?.trim()) {
    const like = `%${options.q.trim()}%`;
    conditions.push('(name LIKE ? OR phone LIKE ? OR service LIKE ? OR email LIKE ?)');
    params.push(like, like, like, like);
  }

  const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [countRows] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS cnt FROM \`inquiries\` ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.cnt || 0);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const offset = (safePage - 1) * pageSize;

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT * FROM \`inquiries\` ${whereSql} ORDER BY created_at DESC LIMIT ${pageSize} OFFSET ${offset}`,
    params
  );

  return {
    configured: true,
    items: rows as unknown as InquiryRowItem[],
    total,
    page: safePage,
    pageSize,
    totalPages,
  };
}

export async function updateInquiryStatus(
  id: number,
  status: 'new' | 'contacted' | 'confirmed' | 'closed'
): Promise<boolean> {
  const pool = getMysqlPool();
  if (!pool) return false;
  await ensureInquiriesTable(pool);
  await pool.execute(`UPDATE \`inquiries\` SET status = ? WHERE id = ?`, [status, id]);
  return true;
}

interface PageRow extends RowDataPacket {
  id: number;
  route_path: string;
  decoded_path: string;
  category: string;
  status_code: number;
  title: string;
  meta_description: string | null;
  meta_keywords: string | null;
  canonical_url: string | null;
  open_graph: Record<string, string> | string | null;
  twitter_meta: Record<string, string> | string | null;
  json_ld: Array<Record<string, unknown>> | string | null;
  headings: PageData['seo']['headings'] | string | null;
  faqs: PageData['content']['faqs'] | string | null;
  main_html: string;
  markdown: string | null;
  plain_text: string | null;
  word_count: number;
  sitemap_meta: PageData['sitemap'] | string | null;
  media_meta: PageData['media'] | string | null;
  updated_at: string;
}

function parseJsonCol<T>(val: T | string | null, fallback: T): T {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }
  return val;
}

function rowToPageData(row: PageRow): PageData {
  return {
    url: `https://www.mitraeyehospital.com${row.route_path}`,
    finalUrl: `https://www.mitraeyehospital.com${row.route_path}`,
    status: row.status_code,
    routePath: row.route_path,
    decodedPath: row.decoded_path,
    category: row.category,
    sitemap: parseJsonCol(row.sitemap_meta, null),
    seo: {
      title: row.title,
      metaDescription: row.meta_description || '',
      metaKeywords: row.meta_keywords || '',
      robots: '',
      author: '',
      canonical: row.canonical_url || `https://www.mitraeyehospital.com${row.route_path}`,
      alternates: [],
      openGraph: parseJsonCol(row.open_graph, {}),
      twitter: parseJsonCol(row.twitter_meta, {}),
      otherMeta: {},
      jsonLd: parseJsonCol(row.json_ld, []),
      headings: parseJsonCol(row.headings, { h1: [], h2: [], h3: [], h4: [], h5: [], h6: [] }),
    },
    content: {
      pageTitleBanner: null,
      breadcrumbs: [],
      wordCount: row.word_count,
      faqs: parseJsonCol(row.faqs, []),
      markdown: row.markdown || '',
      plainText: row.plain_text || '',
      mainHtml: row.main_html,
    },
    media: parseJsonCol(row.media_meta, { images: [], videos: [], documents: [] }),
    links: { internal: [], external: [], tel: [], mailto: [] },
  };
}

function readFallbackPages(): Record<string, PageData> {
  if (!fs.existsSync(PAGES_FALLBACK_FILE)) return {};
  try {
    return JSON.parse(fs.readFileSync(PAGES_FALLBACK_FILE, 'utf8')) as Record<string, PageData>;
  } catch {
    return {};
  }
}

function writeFallbackPages(map: Record<string, PageData>) {
  fs.mkdirSync(DATA_FALLBACK_DIR, { recursive: true });
  fs.writeFileSync(PAGES_FALLBACK_FILE, JSON.stringify(map, null, 2), 'utf8');
}

export async function getPageFromMysql(routePath: string): Promise<PageData | null> {
  return getOrSetTtl(`db:page:${routePath}`, CACHE_TTL_MS, async () => {
    const pool = getMysqlPool();
    if (!pool) {
      const fallback = readFallbackPages();
      return fallback[routePath] || null;
    }

    try {
      await ensurePagesTable(pool);
      const [rows] = await pool.execute<PageRow[]>(
        `SELECT * FROM \`pages\` WHERE route_path = ? OR decoded_path = ? LIMIT 1`,
        [routePath, routePath]
      );
      if (!rows.length) return null;
      return rowToPageData(rows[0]);
    } catch {
      return null;
    }
  });
}

export async function listDbPagesMeta(): Promise<
  Array<{
    routePath: string;
    decodedPath: string;
    category: string;
    title: string;
    metaDescription: string;
    wordCount: number;
    ogImage: string | null;
    updatedAt: string;
    wasEditedAfterSeed?: boolean;
  }>
> {
  return getOrSetTtl('db:pagesMeta', CACHE_TTL_MS, async () => {
    const pool = getMysqlPool();
    if (!pool) {
      const fallback = readFallbackPages();
      return Object.values(fallback).map((p) => ({
        routePath: p.routePath,
        decodedPath: p.decodedPath,
        category: p.category,
        title: p.seo.title,
        metaDescription: p.seo.metaDescription,
        wordCount: p.content.wordCount,
        ogImage: p.seo.openGraph['og:image'] || null,
        updatedAt: new Date().toISOString(),
        wasEditedAfterSeed: true,
      }));
    }

    try {
      await ensurePagesTable(pool);
      let rows: RowDataPacket[];
      try {
        [rows] = await pool.query<RowDataPacket[]>(
          `SELECT route_path, decoded_path, category, title, meta_description, word_count, open_graph, created_at, updated_at
           FROM \`pages\` ORDER BY updated_at DESC`
        );
      } catch {
        // Fallback if database user lacks ALTER privilege on legacy tables without created_at
        [rows] = await pool.query<RowDataPacket[]>(
          `SELECT route_path, decoded_path, category, title, meta_description, word_count, open_graph, updated_at
           FROM \`pages\` ORDER BY updated_at DESC`
        );
      }
      return rows.map((r) => {
        const og = parseJsonCol<Record<string, string>>(r.open_graph, {});
        const createdMs = r.created_at ? new Date(r.created_at).getTime() : 0;
        const updatedMs = r.updated_at ? new Date(r.updated_at).getTime() : 0;
        return {
          routePath: String(r.route_path),
          decodedPath: String(r.decoded_path),
          category: String(r.category),
          title: String(r.title || ''),
          metaDescription: String(r.meta_description || ''),
          wordCount: Number(r.word_count || 0),
          ogImage: og['og:image'] || null,
          updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : '',
          wasEditedAfterSeed: createdMs > 0 ? updatedMs - createdMs > 5000 : false,
        };
      });
    } catch (err) {
      console.error('[db] listDbPagesMeta error:', err);
      return [];
    }
  });
}

export async function upsertPageInDb(input: UpsertPageInput): Promise<{ storage: 'mysql' | 'file' }> {
  const decodedPath = input.decodedPath || input.routePath;
  const plainText = (input.plainText ?? input.mainHtml.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
  const wordCount = plainText ? plainText.split(/\s+/).length : 0;

  const pool = getMysqlPool();
  if (!pool) {
    const map = readFallbackPages();
    map[input.routePath] = {
      url: `https://www.mitraeyehospital.com${input.routePath}`,
      finalUrl: `https://www.mitraeyehospital.com${input.routePath}`,
      status: 200,
      routePath: input.routePath,
      decodedPath,
      category: input.category,
      sitemap: {
        lastmod: new Date().toISOString().slice(0, 10),
        changefreq: 'weekly',
        priority: input.category === 'blog' ? '0.7' : '0.8',
      },
      seo: {
        title: input.title,
        metaDescription: input.metaDescription,
        metaKeywords: input.metaKeywords,
        robots: '',
        author: '',
        canonical: input.canonicalUrl || `https://www.mitraeyehospital.com${input.routePath}`,
        alternates: [],
        openGraph: input.openGraph,
        twitter: input.twitter,
        otherMeta: {},
        jsonLd: input.jsonLd,
        headings: input.headings,
      },
      content: {
        pageTitleBanner: input.headings.h1[0] || input.title,
        breadcrumbs: [],
        wordCount,
        faqs: input.faqs,
        markdown: input.markdown || '',
        plainText,
        mainHtml: input.mainHtml,
      },
      media: {
        images: input.featuredImage
          ? [
              {
                originalUrl: input.featuredImage,
                resolvedUrl: input.featuredImage,
                localPath: input.featuredImage,
                alt: input.title,
                width: null,
                height: null,
                sourceType: 'featured',
              },
            ]
          : [],
        videos: [],
        documents: [],
      },
      links: { internal: [], external: [], tel: [], mailto: [] },
    };
    writeFallbackPages(map);
    invalidateDbContentCache();
    return { storage: 'file' };
  }

  await ensurePagesTable(pool);
  const sitemapMeta = {
    lastmod: new Date().toISOString().slice(0, 10),
    changefreq: 'weekly',
    priority: input.category === 'blog' ? '0.7' : '0.8',
  };
  const mediaMeta = {
    images: input.featuredImage
      ? [
          {
            originalUrl: input.featuredImage,
            resolvedUrl: input.featuredImage,
            localPath: input.featuredImage,
            alt: input.title,
            width: null,
            height: null,
            sourceType: 'featured',
          },
        ]
      : [],
    videos: [],
    documents: [],
  };

  await pool.execute(
    `INSERT INTO \`pages\` (
      route_path, decoded_path, category, status_code, title,
      meta_description, meta_keywords, canonical_url,
      open_graph, twitter_meta, json_ld, headings, faqs,
      main_html, markdown, plain_text, word_count, sitemap_meta, media_meta
    ) VALUES (?, ?, ?, 200, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      decoded_path = VALUES(decoded_path),
      category = VALUES(category),
      title = VALUES(title),
      meta_description = VALUES(meta_description),
      meta_keywords = VALUES(meta_keywords),
      canonical_url = VALUES(canonical_url),
      open_graph = VALUES(open_graph),
      twitter_meta = VALUES(twitter_meta),
      json_ld = VALUES(json_ld),
      headings = VALUES(headings),
      faqs = VALUES(faqs),
      main_html = VALUES(main_html),
      markdown = VALUES(markdown),
      plain_text = VALUES(plain_text),
      word_count = VALUES(word_count),
      sitemap_meta = VALUES(sitemap_meta),
      media_meta = VALUES(media_meta)`,
    [
      input.routePath,
      decodedPath,
      input.category,
      input.title,
      input.metaDescription || null,
      input.metaKeywords || null,
      input.canonicalUrl || `https://www.mitraeyehospital.com${input.routePath}`,
      JSON.stringify(input.openGraph || {}),
      JSON.stringify(input.twitter || {}),
      JSON.stringify(input.jsonLd || []),
      JSON.stringify(input.headings || { h1: [], h2: [], h3: [], h4: [], h5: [], h6: [] }),
      JSON.stringify(input.faqs || []),
      input.mainHtml,
      input.markdown || null,
      plainText,
      wordCount,
      JSON.stringify(sitemapMeta),
      JSON.stringify(mediaMeta),
    ]
  );

  invalidateDbContentCache();
  return { storage: 'mysql' };
}

export async function deletePageInDb(routePath: string, markStaticDeleted = true): Promise<void> {
  const pool = getMysqlPool();
  if (!pool) {
    const map = readFallbackPages();
    delete map[routePath];
    writeFallbackPages(map);
  } else {
    await ensurePagesTable(pool);
    await pool.execute(`DELETE FROM \`pages\` WHERE route_path = ? OR decoded_path = ?`, [routePath, routePath]);
  }

  if (markStaticDeleted) {
    await addDeletedRoute(routePath);
  }
  invalidateDbContentCache();
}

const DELETED_ROUTES_FALLBACK_FILE = path.join(DATA_FALLBACK_DIR, 'deleted-routes.json');

export async function getDeletedRoutes(): Promise<string[]> {
  return getOrSetTtl('db:deletedRoutes', CACHE_TTL_MS, async () => {
    const pool = getMysqlPool();
    if (pool) {
      try {
        await ensureSettingsTable(pool);
        const [rows] = await pool.execute<RowDataPacket[]>(
          `SELECT setting_value FROM \`site_settings\` WHERE setting_key = 'deleted_routes' LIMIT 1`
        );
        if (rows.length) {
          const parsed = parseJsonCol<unknown>(rows[0].setting_value, []);
          return Array.isArray(parsed) ? parsed.map(String) : [];
        }
        return [];
      } catch {
        // fall through
      }
    }

    if (fs.existsSync(DELETED_ROUTES_FALLBACK_FILE)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(DELETED_ROUTES_FALLBACK_FILE, 'utf8')) as unknown;
        return Array.isArray(parsed) ? parsed.map(String) : [];
      } catch {
        return [];
      }
    }
    return [];
  });
}

async function saveDeletedRoutes(routes: string[]): Promise<void> {
  const unique = [...new Set(routes)];
  const pool = getMysqlPool();
  if (pool) {
    await ensureSettingsTable(pool);
    await pool.execute(
      `INSERT INTO \`site_settings\` (setting_key, setting_value) VALUES ('deleted_routes', ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [JSON.stringify(unique)]
    );
    invalidateDbContentCache();
    return;
  }
  fs.mkdirSync(DATA_FALLBACK_DIR, { recursive: true });
  fs.writeFileSync(DELETED_ROUTES_FALLBACK_FILE, JSON.stringify(unique, null, 2), 'utf8');
  invalidateDbContentCache();
}

export async function addDeletedRoute(routePath: string): Promise<void> {
  const current = await getDeletedRoutes();
  if (!current.includes(routePath)) {
    current.push(routePath);
    await saveDeletedRoutes(current);
  }
}

export async function removeDeletedRoute(routePath: string): Promise<void> {
  const current = await getDeletedRoutes();
  if (current.includes(routePath)) {
    await saveDeletedRoutes(current.filter((r) => r !== routePath));
  }
}

export async function getGlobalScripts(): Promise<GlobalScriptsConfig> {
  return getOrSetTtl('db:globalScripts', CACHE_TTL_MS, async () => {
    const pool = getMysqlPool();
    if (pool) {
      try {
        await ensureSettingsTable(pool);
        const [rows] = await pool.execute<RowDataPacket[]>(
          `SELECT setting_value, updated_at FROM \`site_settings\` WHERE setting_key = 'global_scripts' LIMIT 1`
        );
        if (rows.length) {
          const val = parseJsonCol<Partial<GlobalScriptsConfig>>(rows[0].setting_value, {});
          return {
            headerScripts: val.headerScripts || '',
            footerScripts: val.footerScripts || '',
            updatedAt: rows[0].updated_at ? new Date(rows[0].updated_at).toISOString() : undefined,
          };
        }
      } catch {
        // fall through to local file
      }
    }

    if (fs.existsSync(SCRIPTS_FALLBACK_FILE)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(SCRIPTS_FALLBACK_FILE, 'utf8')) as Partial<GlobalScriptsConfig>;
        return {
          headerScripts: parsed.headerScripts || '',
          footerScripts: parsed.footerScripts || '',
          updatedAt: parsed.updatedAt,
        };
      } catch {
        // ignore
      }
    }

    return { headerScripts: '', footerScripts: '' };
  });
}

export async function saveGlobalScripts(
  headerScripts: string,
  footerScripts: string
): Promise<{ storage: 'mysql' | 'file'; updatedAt: string }> {
  const updatedAt = new Date().toISOString();
  const value: GlobalScriptsConfig = { headerScripts, footerScripts, updatedAt };

  const pool = getMysqlPool();
  if (pool) {
    await ensureSettingsTable(pool);
    await pool.execute(
      `INSERT INTO \`site_settings\` (setting_key, setting_value) VALUES ('global_scripts', ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [JSON.stringify(value)]
    );
    invalidateDbContentCache();
    return { storage: 'mysql', updatedAt };
  }

  fs.mkdirSync(DATA_FALLBACK_DIR, { recursive: true });
  fs.writeFileSync(SCRIPTS_FALLBACK_FILE, JSON.stringify(value, null, 2), 'utf8');
  invalidateDbContentCache();
  return { storage: 'file', updatedAt };
}

export interface EditableSiteSettings {
  siteName: string;
  email: string;
  phone: string;
  receptionPhone: string;
  whatsappNumber: string;
  address: string;
  schedule: string;
  facebookUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
  updatedAt?: string;
}

const SETTINGS_FALLBACK_FILE = path.join(DATA_FALLBACK_DIR, 'site-settings-override.json');

export const DEFAULT_EDITABLE_SITE_SETTINGS: EditableSiteSettings = {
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
};

export async function getEditableSiteSettings(): Promise<EditableSiteSettings> {
  return getOrSetTtl('db:siteSettings', CACHE_TTL_MS, async () => {
    const pool = getMysqlPool();
    if (pool) {
      try {
        await ensureSettingsTable(pool);
        const [rows] = await pool.execute<RowDataPacket[]>(
          `SELECT setting_value, updated_at FROM \`site_settings\` WHERE setting_key = 'public_site_settings' LIMIT 1`
        );
        if (rows.length) {
          const val = parseJsonCol<Partial<EditableSiteSettings>>(rows[0].setting_value, {});
          return {
            ...DEFAULT_EDITABLE_SITE_SETTINGS,
            ...val,
            updatedAt: rows[0].updated_at ? new Date(rows[0].updated_at).toISOString() : undefined,
          };
        }
      } catch {
        // fall through
      }
    }

    if (fs.existsSync(SETTINGS_FALLBACK_FILE)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(SETTINGS_FALLBACK_FILE, 'utf8')) as Partial<EditableSiteSettings>;
        return { ...DEFAULT_EDITABLE_SITE_SETTINGS, ...parsed };
      } catch {
        // ignore
      }
    }

    return { ...DEFAULT_EDITABLE_SITE_SETTINGS };
  });
}

export async function saveEditableSiteSettings(
  input: Partial<EditableSiteSettings>
): Promise<{ storage: 'mysql' | 'file'; settings: EditableSiteSettings }> {
  const current = await getEditableSiteSettings();
  const updatedAt = new Date().toISOString();
  const settings: EditableSiteSettings = {
    ...current,
    ...input,
    updatedAt,
  };

  const pool = getMysqlPool();
  if (pool) {
    await ensureSettingsTable(pool);
    await pool.execute(
      `INSERT INTO \`site_settings\` (setting_key, setting_value) VALUES ('public_site_settings', ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [JSON.stringify(settings)]
    );
    invalidateDbContentCache();
    return { storage: 'mysql', settings };
  }

  fs.mkdirSync(DATA_FALLBACK_DIR, { recursive: true });
  fs.writeFileSync(SETTINGS_FALLBACK_FILE, JSON.stringify(settings, null, 2), 'utf8');
  invalidateDbContentCache();
  return { storage: 'file', settings };
}

export interface SeoFilesConfig {
  robotsTxtOverride: string;
  llmsExtraSection: string;
  sitemapExcludedRoutes: string[];
  updatedAt?: string;
}

const SEO_FILES_FALLBACK_FILE = path.join(DATA_FALLBACK_DIR, 'seo-files-config.json');

export const DEFAULT_SEO_FILES_CONFIG: SeoFilesConfig = {
  robotsTxtOverride: '',
  llmsExtraSection: '',
  sitemapExcludedRoutes: [],
};

export async function getSeoFilesConfig(): Promise<SeoFilesConfig> {
  return getOrSetTtl('db:seoFilesConfig', CACHE_TTL_MS, async () => {
    const pool = getMysqlPool();
    if (pool) {
      try {
        await ensureSettingsTable(pool);
        const [rows] = await pool.execute<RowDataPacket[]>(
          `SELECT setting_value, updated_at FROM \`site_settings\` WHERE setting_key = 'seo_files_config' LIMIT 1`
        );
        if (rows.length) {
          const val = parseJsonCol<Partial<SeoFilesConfig>>(rows[0].setting_value, {});
          return {
            ...DEFAULT_SEO_FILES_CONFIG,
            ...val,
            sitemapExcludedRoutes: Array.isArray(val.sitemapExcludedRoutes) ? val.sitemapExcludedRoutes : [],
            updatedAt: rows[0].updated_at ? new Date(rows[0].updated_at).toISOString() : undefined,
          };
        }
      } catch {
        // fall through
      }
    }

    if (fs.existsSync(SEO_FILES_FALLBACK_FILE)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(SEO_FILES_FALLBACK_FILE, 'utf8')) as Partial<SeoFilesConfig>;
        return {
          ...DEFAULT_SEO_FILES_CONFIG,
          ...parsed,
          sitemapExcludedRoutes: Array.isArray(parsed.sitemapExcludedRoutes) ? parsed.sitemapExcludedRoutes : [],
        };
      } catch {
        // ignore
      }
    }

    return { ...DEFAULT_SEO_FILES_CONFIG };
  });
}

export async function saveSeoFilesConfig(
  input: Partial<SeoFilesConfig>
): Promise<{ storage: 'mysql' | 'file'; config: SeoFilesConfig }> {
  const current = await getSeoFilesConfig();
  const updatedAt = new Date().toISOString();
  const config: SeoFilesConfig = {
    robotsTxtOverride: input.robotsTxtOverride ?? current.robotsTxtOverride,
    llmsExtraSection: input.llmsExtraSection ?? current.llmsExtraSection,
    sitemapExcludedRoutes: Array.isArray(input.sitemapExcludedRoutes)
      ? input.sitemapExcludedRoutes
      : current.sitemapExcludedRoutes,
    updatedAt,
  };

  const pool = getMysqlPool();
  if (pool) {
    await ensureSettingsTable(pool);
    await pool.execute(
      `INSERT INTO \`site_settings\` (setting_key, setting_value) VALUES ('seo_files_config', ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [JSON.stringify(config)]
    );
    invalidateDbContentCache();
    return { storage: 'mysql', config };
  }

  fs.mkdirSync(DATA_FALLBACK_DIR, { recursive: true });
  fs.writeFileSync(SEO_FILES_FALLBACK_FILE, JSON.stringify(config, null, 2), 'utf8');
  invalidateDbContentCache();
  return { storage: 'file', config };
}
