import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';

const ROOT_DIR = process.cwd();

function loadEnvFiles() {
  // Load .env.local first (higher priority), then .env (matching Next.js precedence)
  for (const filename of ['.env.local', '.env']) {
    const envPath = path.join(ROOT_DIR, filename);
    if (!fs.existsSync(envPath)) continue;
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  }
}

async function getConnection() {
  const uri = process.env.MYSQL_URL?.trim() || process.env.DATABASE_URL?.trim();
  const useSsl = process.env.MYSQL_SSL === 'true';

  if (uri) {
    return mysql.createConnection({
      uri,
      charset: 'utf8mb4',
      multipleStatements: true,
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
    });
  }

  const host = process.env.MYSQL_HOST?.trim() || '127.0.0.1';
  const port = Number(process.env.MYSQL_PORT || 3306);
  const user = process.env.MYSQL_USER?.trim() || 'root';
  const password = process.env.MYSQL_PASSWORD ?? '';
  const database = process.env.MYSQL_DATABASE?.trim() || 'mitraeyehospital';

  const conn = await mysql.createConnection({
    host,
    port,
    user,
    password,
    charset: 'utf8mb4',
    multipleStatements: true,
    ssl: useSsl ? { rejectUnauthorized: false } : undefined,
  });

  try {
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${database.replace(/`/g, '')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } catch (err) {
    // Non-root MySQL users may only have privileges on an already-created database
    if (err?.code !== 'ER_DBACCESS_DENIED_ERROR' && err?.code !== 'ER_ACCESS_DENIED_ERROR') {
      throw err;
    }
  }
  await conn.changeUser({ database });
  return conn;
}

async function main() {
  loadEnvFiles();
  const conn = await getConnection();
  console.log('Connected to MySQL. Creating tables if needed...');

  await conn.query(`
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
      \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (\`id\`),
      UNIQUE KEY \`uq_pages_route_path\` (\`route_path\`),
      INDEX \`idx_pages_category\` (\`category\`),
      INDEX \`idx_pages_decoded_path\` (\`decoded_path\`(255))
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

    CREATE TABLE IF NOT EXISTS \`media_assets\` (
      \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      \`original_url\` VARCHAR(768) NOT NULL,
      \`local_path\` VARCHAR(512) NOT NULL,
      \`content_type\` VARCHAR(128) NULL,
      \`bytes\` INT UNSIGNED NOT NULL DEFAULT 0,
      \`ok\` TINYINT(1) NOT NULL DEFAULT 1,
      \`referenced_by\` JSON NULL,
      \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (\`id\`),
      UNIQUE KEY \`uq_media_original_url\` (\`original_url\`),
      INDEX \`idx_media_local_path\` (\`local_path\`(255))
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

    CREATE TABLE IF NOT EXISTS \`site_settings\` (
      \`setting_key\` VARCHAR(128) NOT NULL,
      \`setting_value\` JSON NOT NULL,
      \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (\`setting_key\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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

  // Seed site-config.json
  const siteConfig = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'site-config.json'), 'utf8'));
  await conn.execute(
    `INSERT INTO \`site_settings\` (setting_key, setting_value) VALUES ('site_config', ?)
     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
    [JSON.stringify(siteConfig)]
  );
  console.log('Seeded site_settings.');

  // Seed live pages
  const pagesIndex = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'pages-index.json'), 'utf8'));
  const seenRoutes = new Set();
  let pageCount = 0;

  for (const entry of pagesIndex.pages) {
    if (entry.status !== 200 || seenRoutes.has(entry.routePath)) continue;
    seenRoutes.add(entry.routePath);
    const pageData = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, entry.files.json), 'utf8'));

    await conn.execute(
      `INSERT INTO \`pages\` (
        route_path, decoded_path, category, status_code, title,
        meta_description, meta_keywords, canonical_url,
        open_graph, twitter_meta, json_ld, headings, faqs,
        main_html, markdown, plain_text, word_count, sitemap_meta, media_meta
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        decoded_path = VALUES(decoded_path),
        category = VALUES(category),
        status_code = VALUES(status_code),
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
        pageData.routePath,
        pageData.decodedPath,
        pageData.category,
        pageData.status,
        pageData.seo.title || '',
        pageData.seo.metaDescription || null,
        pageData.seo.metaKeywords || null,
        pageData.seo.canonical || null,
        JSON.stringify(pageData.seo.openGraph || {}),
        JSON.stringify(pageData.seo.twitter || {}),
        JSON.stringify(pageData.seo.jsonLd || []),
        JSON.stringify(pageData.seo.headings || {}),
        JSON.stringify(pageData.content.faqs || []),
        pageData.content.mainHtml || '',
        pageData.content.markdown || null,
        pageData.content.plainText || null,
        pageData.content.wordCount || 0,
        JSON.stringify(pageData.sitemap || null),
        JSON.stringify(pageData.media || {}),
      ]
    );
    pageCount++;
  }
  console.log(`Seeded ${pageCount} pages.`);

  // Seed media_assets
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'media-manifest.json'), 'utf8'));
  let mediaCount = 0;
  for (const asset of manifest.assets) {
    if (!asset.url || asset.url.length > 760) continue;
    await conn.execute(
      `INSERT INTO \`media_assets\` (original_url, local_path, content_type, bytes, ok, referenced_by)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         local_path = VALUES(local_path),
         content_type = VALUES(content_type),
         bytes = VALUES(bytes),
         ok = VALUES(ok),
         referenced_by = VALUES(referenced_by)`,
      [
        asset.url,
        asset.localPath,
        asset.contentType || null,
        asset.bytes || 0,
        asset.ok ? 1 : 0,
        JSON.stringify(asset.referencedBy || []),
      ]
    );
    mediaCount++;
  }
  console.log(`Seeded ${mediaCount} media assets.`);

  // Seed default FAQs if table is empty
  const [faqCntRows] = await conn.query(`SELECT COUNT(*) AS cnt FROM \`faqs\``);
  if (Number(faqCntRows[0]?.cnt || 0) === 0) {
    const defaultFaqs = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'src', 'data', 'default-faqs.json'), 'utf8'));
    for (const f of defaultFaqs) {
      await conn.execute(
        `INSERT INTO \`faqs\` (question, answer_html, category, show_on_home, show_on_faqs_page, is_active, sort_order)
         VALUES (?, ?, 'General', ?, ?, 1, ?)`,
        [f.question, f.answerHtml, f.showOnHome ? 1 : 0, f.showOnFaqsPage ? 1 : 0, f.sortOrder]
      );
    }
    console.log(`Seeded ${defaultFaqs.length} FAQs.`);
  }

  await conn.end();
  console.log('MySQL seed complete!');
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
