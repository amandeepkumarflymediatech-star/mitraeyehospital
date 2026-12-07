# Mitra Eye Hospital — Next.js App Router Project

Source website: `https://www.mitraeyehospital.com/`  
Crawled & converted on: `2026-12-07`

## Running the Next.js Project

```bash
npm install
npm run dev      # Start development server on http://localhost:3000
npm run build    # Production build (pre-renders all 366 static routes)
npm run start    # Start production server
npm run db:seed  # Create MySQL tables and seed all pages, SEO metadata, and media assets
npm run typecheck
```

### Admin Panel (`/admin/`)

Visit `/admin/` to manage content, SEO, global scripts, and leads:

- **Login Credentials:** Configure `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `ADMIN_AUTH_SECRET` in `.env.local` (kept out of Git via `.gitignore`).
- **Blogs & SEO Manager:** Create new blog posts (with featured image upload to `public/assets/images/uploads/blogs/`), edit SEO metadata (`title`, `meta description`, `keywords`, `canonical`, `Open Graph`, `Twitter`, `JSON-LD`), and update HTML content for any existing page or blog in MySQL.
- **Global Header & Footer Scripts:** Paste Google Analytics, GTM, Meta Pixel, verification meta tags, chat widgets, or custom scripts for `<head>` and before `</body>`; updates apply site-wide immediately.
- **Appointment & Contact Leads:** View and update inquiry statuses (`new`, `contacted`, `confirmed`, `closed`) stored in MySQL.

### MySQL Database Setup

1. Copy `.env.example` to `.env.local` and set `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, and `MYSQL_DATABASE` (or `MYSQL_URL`).
2. Import [sql/schema.sql](file:///d:/mitraeyehospital/sql/schema.sql) or run `npm run db:seed` to create `inquiries`, `pages`, `media_assets`, and `site_settings` tables and populate all 359 live pages, SEO metadata, and 566 media records.
3. All appointment bookings and contact form submissions via `/api/submit-inquiry/` are saved into the `inquiries` table automatically (and `inquiries` is auto-created if not already present).
4. Set `USE_MYSQL_CONTENT=true` in `.env.local` if you want pages to resolve content and SEO metadata from the MySQL `pages` table (falling back to `pages-data/` JSON if unavailable).

### Environment Variables

Copy `.env.example` to `.env.local` and configure SMTP credentials for Nodemailer:

- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` (or `SMTP_SERVICE=gmail` with an App Password)
- `MAIL_FROM` (defaults to `SMTP_USER`) and `MAIL_TO` (defaults to `mitraeyehospital@gmail.com`)
- `SEND_PATIENT_CONFIRMATION=true` to also send a confirmation email to the patient if an email address is provided
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY` & `TURNSTILE_SECRET_KEY`: Set both in `.env.local` to configure and enforce Cloudflare Turnstile CAPTCHA verification on all contact & booking forms (`/api/submit-inquiry/`).
- `INQUIRY_WEBHOOK_URL`: Set this in `.env.local` to forward submitted appointment/contact inquiries as JSON to your CRM, webhook, or email automation service.

## Project Structure

| Path | Description |
| :--- | :--- |
| `src/app/layout.tsx` | Root layout with CSS bundles, Google Fonts, Google verification, header, footer, floating CTAs, and legacy jQuery plugin runtime. |
| `src/app/page.tsx` | Homepage (`/`) with `Metadata` and JSON-LD structured data. |
| `src/app/service/[slug]/page.tsx` | Static-generated `/service/<slug>/` specialty pages (7 routes). |
| `src/app/[slug]/page.tsx` | Static-generated primary pages & medical articles (351 routes, including Hindi/Punjabi UTF-8 slugs). |
| `src/app/thank-you/page.tsx` | Post-submission confirmation page (`/thank-you/`). |
| `src/app/not-found.tsx` | Branded 404 page. |
| `src/app/sitemap.ts` & `src/app/robots.ts` | Dynamic App Router `/sitemap.xml` and `/robots.txt`. |
| `src/app/api/submit-inquiry/route.ts` | Next.js API Route Handler replacing `/api/submit-inquiry.php` (wired via `rewrites()` in `next.config.mjs`). |
| `src/lib/content.ts` & `src/lib/seo.ts` | Data loaders and `Metadata` builders (normalizing relative `og:image` paths). |
| `src/components/` | `SiteHeader`, `SiteFooter`, `FloatingWidgets`, `PageContent`, `LegacyScripts`. |
| `next.config.mjs` | `trailingSlash: true`, `images: { unoptimized: true }`, legacy redirects (`/lasik-surgery/`, `/blog/:slug/`, etc.), and `/api/submit-inquiry.php` rewrite. |
| `public/` | All 526 downloaded local assets (`/assets/...`, `/wp-content/...`, `/_external/...`). |

## Summary Statistics

- **Total URLs crawled:** 412 (`359` from `sitemap.xml` + `53` additional URLs discovered via internal links)
- **Live `200 OK` pages:** 403
  - `home`: 1
  - `primary`: 41 (About, Doctors, Vision & Mission, Technology, Gallery, Videos, FAQs, Insurance, Medical Tourism, Blog index, Contact, Appointment, Conditions & Location landing pages)
  - `service`: 9 (`/service/...` specialty pages)
  - `blog`: 352 (English, Hindi, and Punjabi medical articles & guides)
- **Broken internal links (`404`) on source site:** 9 (listed in `pages-index.json` under `pages` with `status: 404`)
- **Total extracted words (live pages):** 363,789
- **Embedded videos detected:** 19 (lazy YouTube embeds `.lazy-yt-wrapper` & iframes)
- **Local media & static assets in `public/`:** 526 files (39.52 MB — images, icons, CSS, JS, fonts, and external thumbnails)

## Directory Structure

| Path | Description |
| :--- | :--- |
| `pages-index.json` | Master index of all 412 crawled URLs, routes, categories, status codes, SEO summaries, and file mappings. |
| `site-config.json` | Global layout config: header top bar, clinic hours, main navigation & megamenu, footer widgets, social links, floating CTAs, GA4/GTM/Meta Pixel IDs, and Turnstile site key. |
| `media-manifest.json` | Inventory of discovered media/asset URLs, HTTP status, byte sizes, local paths under `public/`, and referring pages. |
| `pages-data/<fileKey>.json` | Full structured JSON per page: routing metadata, complete SEO tags (`title`, `description`, `keywords`, `canonical`, `openGraph`, `twitter`, `jsonLd`, `headings`), FAQs, Markdown, plain text, main HTML, images, videos, documents, and internal/external links. |
| `content/<fileKey>.md` | Markdown file per page with JSON frontmatter containing SEO metadata + clean Markdown body (ready for Next.js MDX / `fs` static generation). |
| `raw-html/<fileKey>.html` | Exact original HTML snapshot of every fetched page. |
| `public/` | Static assets mirroring original URL paths (`/assets/...`, `/wp-content/...`, and `/_external/...` for off-domain thumbnails), ready to copy directly into a Next.js `public/` directory. |
| `sitemap.xml` & `robots.txt` | Original XML sitemap and robots directives from the live site. |

## Next.js Migration Notes

1. **Images & Static Assets:** Copy `public/` directly into your Next.js project root's `public/` folder. All `/assets/...` and `/wp-content/...` paths will resolve identically without rewriting image URLs inside content.
2. **Fix Relative `og:image` Bug from Source Site:** Many inner pages on the source site used relative `og:image` values without a leading slash (e.g. `assets/images/uploads/2021/06/about-section-image.jpg` instead of `/assets/images/...`), which caused social scrapers to resolve invalid paths like `/about-us/assets/...`. All valid root `/assets/images/...` files have been downloaded into `public/assets/...`; normalize `og:image` with a leading `/` (or full canonical URL) in Next.js `generateMetadata()`.
3. **Unicode (Hindi/Punjabi) Routes:** 21+ blog slugs contain UTF-8 Hindi/Punjabi characters (`decodedPath` vs percent-encoded `routePath` in `pages-index.json`). Ensure Next.js dynamic `[slug]` routing decodes/matches `decodedPath` properly.
4. **Redirects for Old Broken Links:** Consider adding `redirects()` in `next.config.js` for the 9 `404` internal links found on the old site (such as `/lasik-surger/` -> `/service/lasik-surgery/` and `/service/*/index.html/` -> `/service/*/`).
5. **Interactive Forms & Videos:** Appointment/contact forms use Cloudflare Turnstile (`cf-turnstile`), and videos use lazy-loaded YouTube embeds (`data-embed` URLs captured inside each page's `media.videos` array in `pages-data/*.json`).
