export interface NewBlogTemplateInput {
  title: string;
  routePath: string;
  categoryLabel?: string;
  author?: string;
  publishedDate?: string;
  featuredImage?: string;
  excerpt?: string;
  bodyHtml: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildBlogMainHtml(input: NewBlogTemplateInput): string {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || '0x4AAAAAAGhDFeKEsUoPWhNj';
  const title = escapeHtml(input.title.trim());
  const categoryLabel = escapeHtml((input.categoryLabel || 'Eye Care').trim());
  const author = escapeHtml((input.author || 'Dr. Harinder Mitra').trim());
  const publishedDate = escapeHtml(
    (input.publishedDate || new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })).trim()
  );
  const featuredImage = input.featuredImage?.trim();

  const imageBlock = featuredImage
    ? `
      <div class="mb-5">
        <figure class="m-0 hover-lift text-center" style="border-radius: 24px; overflow: hidden; box-shadow: 0 12px 35px rgba(0, 59, 115, 0.08); background: #F8FAFD;">
          <img src="${escapeHtml(featuredImage)}" alt="${title}" style="width: 100%; max-height: 480px; object-fit: cover;" />
        </figure>
      </div>
    `
    : '';

  return `
<section class="page-title">
  <div class="bg-layer" style="background-image: url(/assets/images/background/banner-patient-care.jpg); background-position: center right; background-size: cover;"></div>
  <div class="auto-container">
    <div class="content-box">
      <h1>${title}</h1>
      <ul class="bread-crumb clearfix">
        <li><a href="/">Home</a></li>
        <li><a href="/blog/">Blog</a></li>
        <li>Article</li>
      </ul>
    </div>
  </div>
</section>

<section class="sidebar-page-container p_relative" style="padding: 90px 0 70px;">
  <div class="auto-container">
    <div class="row gx-lg-5 clearfix">
      <div class="col-lg-8 col-md-12 col-sm-12 content-side content-side-wide">
        <article class="service-details-content">
          <div class="content-style-one mb-5">
            <div class="d-flex align-items-center flex-wrap gap-3 mb-4 pb-3" style="border-bottom: 1px solid #E2E8F0; font-size: 0.9rem; color: #64748B;">
              <span class="badge" style="background: rgba(0, 163, 196, 0.12); color: #00A3C4; font-weight: 700; padding: 7px 14px; border-radius: 20px;">
                ${categoryLabel}
              </span>
              <span><i class="far fa-calendar-alt me-1" style="color: #00A3C4;"></i> ${publishedDate}</span>
              <span><i class="far fa-user me-1" style="color: #00A3C4;"></i> By <strong>${author}</strong></span>
            </div>
            ${imageBlock}
            <div class="blog-rich-body" style="font-size: 1.08rem; color: #1a202c; line-height: 1.9;">
              ${input.bodyHtml}
            </div>
          </div>
        </article>
      </div>

      <div class="col-lg-4 col-md-12 col-sm-12 sidebar-side">
        <div class="service-sidebar">
          <div class="sidebar-widget p-4 mb-4" style="background: #ffffff; border-radius: 20px; border: 1px solid #E2E8F0; box-shadow: 0 10px 30px rgba(0, 59, 115, 0.06);">
            <h3 style="font-size: 1.25rem; font-weight: 800; color: #003B73; margin-bottom: 14px;">Book Eye Consultation</h3>
            <form action="/api/submit-inquiry.php" method="POST" class="sidebar-appointment-form">
              <input type="hidden" name="source_page" value="${title}" />
              <div class="mb-3">
                <input type="text" name="name" class="form-control" placeholder="Patient Full Name *" required style="height: 46px; border-radius: 10px;" />
              </div>
              <div class="mb-3">
                <input type="tel" name="phone" class="form-control" placeholder="10-Digit Mobile Number *" pattern="[6-9][0-9]{9}" maxlength="10" required style="height: 46px; border-radius: 10px;" />
              </div>
              <div class="mb-3">
                <select name="service" class="form-select form-control" style="height: 46px; border-radius: 10px;">
                  <option value="General Checkup">Routine Eye Examination</option>
                  <option value="Blade-Free Cataract">Robotic Blade-Free Cataract</option>
                  <option value="Wavelight Plus InnovEyes">Wavelight Plus InnovEyes LASIK</option>
                  <option value="Vitreo-Retina">Vitreo-Retinal Treatment</option>
                  <option value="Glaucoma Management">Glaucoma Treatment</option>
                </select>
              </div>
              <div class="mb-3">
                <input type="date" name="preferred_date" class="form-control" style="height: 46px; border-radius: 10px;" />
              </div>
              <div class="mb-3">
                <div class="cf-turnstile" data-sitekey="${escapeHtml(siteKey)}" data-theme="light" data-size="flexible"></div>
              </div>
              <button type="submit" class="theme-btn btn-one w-100 py-2">Book Appointment</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
`.trim();
}

export interface NewSeoPageTemplateInput {
  title: string;
  routePath: string;
  subtitle?: string;
  bodyHtml: string;
}

export function buildSeoPageMainHtml(input: NewSeoPageTemplateInput): string {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || '0x4AAAAAAGhDFeKEsUoPWhNj';
  const title = escapeHtml(input.title.trim());
  const subtitle = escapeHtml((input.subtitle || 'Mitra Eye Hospital & LASIK Laser Centre').trim());

  return `
<section class="page-title">
  <div class="bg-layer" style="background-image: url(/assets/images/background/banner-patient-care.jpg); background-position: center right; background-size: cover;"></div>
  <div class="auto-container">
    <div class="content-box">
      <h1>${title}</h1>
      <ul class="bread-crumb clearfix">
        <li><a href="/">Home</a></li>
        <li>${title}</li>
      </ul>
    </div>
  </div>
</section>

<section class="sidebar-page-container p_relative" style="padding: 80px 0 70px;">
  <div class="auto-container">
    <div class="row gx-lg-5 clearfix">
      <div class="col-lg-8 col-md-12 col-sm-12 content-side">
        <div class="service-details-content">
          <div class="content-style-one">
            <span class="badge px-3 py-1 mb-3" style="background: rgba(0, 163, 196, 0.12); color: #00A3C4; font-size: 0.85rem; font-weight: 700; border-radius: 20px;">
              ${subtitle}
            </span>
            <div style="font-size: 1.04rem; line-height: 1.85; color: #334155;">
              ${input.bodyHtml}
            </div>
          </div>
        </div>
      </div>

      <div class="col-lg-4 col-md-12 col-sm-12 sidebar-side">
        <div class="service-sidebar">
          <div class="sidebar-widget p-4 mb-4" style="background: #ffffff; border-radius: 20px; border: 1px solid #E2E8F0; box-shadow: 0 10px 30px rgba(0, 59, 115, 0.06);">
            <h3 style="font-size: 1.25rem; font-weight: 800; color: #003B73; margin-bottom: 14px;">Book Eye Consultation</h3>
            <form action="/api/submit-inquiry.php" method="POST" class="sidebar-appointment-form">
              <input type="hidden" name="source_page" value="${title}" />
              <div class="mb-3">
                <input type="text" name="name" class="form-control" placeholder="Patient Full Name *" required style="height: 46px; border-radius: 10px;" />
              </div>
              <div class="mb-3">
                <input type="tel" name="phone" class="form-control" placeholder="10-Digit Mobile Number *" pattern="[6-9][0-9]{9}" maxlength="10" required style="height: 46px; border-radius: 10px;" />
              </div>
              <div class="mb-3">
                <select name="service" class="form-select form-control" style="height: 46px; border-radius: 10px;">
                  <option value="General Checkup">Routine Eye Examination</option>
                  <option value="Blade-Free Cataract">Robotic Blade-Free Cataract</option>
                  <option value="Wavelight Plus InnovEyes">Wavelight Plus InnovEyes LASIK</option>
                  <option value="Vitreo-Retina">Vitreo-Retinal Treatment</option>
                  <option value="Glaucoma Management">Glaucoma Treatment</option>
                </select>
              </div>
              <div class="mb-3">
                <div class="cf-turnstile" data-sitekey="${escapeHtml(siteKey)}" data-theme="light" data-size="flexible"></div>
              </div>
              <button type="submit" class="theme-btn btn-one w-100 py-2">Book Appointment</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
`.trim();
}

export interface BlogCardItem {
  routePath: string;
  title: string;
  excerpt: string;
  image: string;
  categoryLabel?: string;
}

export function injectBlogCardsIntoArchiveHtml(archiveHtml: string, items: BlogCardItem[]): string {
  if (!items.length) return archiveHtml;
  const marker = '<div class="row g-4">';
  const idx = archiveHtml.indexOf(marker);
  if (idx === -1) return archiveHtml;

  const cardsHtml = items
    .map((item) => {
      const href = escapeHtml(item.routePath);
      const title = escapeHtml(item.title);
      const excerpt = escapeHtml(item.excerpt || '');
      const img = escapeHtml(item.image || '/assets/images/background/banner-patient-care.jpg');
      const badge = escapeHtml(item.categoryLabel || 'Eye Care');
      return `
        <div class="col-lg-4 col-md-6 mb-3">
          <div class="h-100 hover-lift d-flex flex-column" style="background: #ffffff; border-radius: 14px; border: 1px solid #E2E8F0; box-shadow: 0 4px 14px rgba(0, 59, 115, 0.05); overflow: hidden; padding: 0;">
            <div style="height: 175px; position: relative; overflow: hidden; background: #F8FAFC;">
              <a href="${href}" style="width: 100%; height: 100%; display: block;">
                <img src="${img}" alt="${title}" width="360" height="175" loading="lazy" style="width: 100%; height: 100%; object-fit: cover;" />
              </a>
              <span class="badge" style="position: absolute; top: 12px; left: 12px; background: rgba(0, 59, 115, 0.9); color: #00E5FF; font-weight: 700; padding: 4px 10px; border-radius: 12px; font-size: 0.72rem; z-index: 2;">${badge}</span>
            </div>
            <div class="d-flex flex-column flex-grow-1" style="padding: 18px;">
              <h3 style="font-size: 1.05rem; font-weight: 700; color: #003B73; line-height: 1.4; margin-bottom: 10px;">
                <a href="${href}" style="color: inherit; text-decoration: none;">${title}</a>
              </h3>
              ${excerpt ? `<p style="font-size: 0.88rem; color: #64748B; line-height: 1.55; margin-bottom: 14px;">${excerpt}</p>` : ''}
              <a href="${href}" class="mt-auto" style="font-size: 0.85rem; font-weight: 700; color: #00A3C4; text-decoration: none;">Read Article &rarr;</a>
            </div>
          </div>
        </div>
      `;
    })
    .join('\n');

  const insertPos = idx + marker.length;
  return archiveHtml.slice(0, insertPos) + '\n' + cardsHtml + archiveHtml.slice(insertPos);
}

function findMatchingClosingDiv(html: string, openDivIdx: number): number {
  let depth = 0;
  let i = openDivIdx;
  while (i < html.length) {
    const nextOpen = html.indexOf('<div', i);
    const nextClose = html.indexOf('</div>', i);
    if (nextClose === -1) return -1;
    if (nextOpen !== -1 && nextOpen < nextClose) {
      const chAfter = html[nextOpen + 4];
      if (!chAfter || /[\s>/]/.test(chAfter)) {
        depth++;
      }
      i = nextOpen + 4;
    } else {
      depth--;
      if (depth === 0) {
        return nextClose + 6;
      }
      i = nextClose + 6;
    }
  }
  return -1;
}

function buildBlogPageHref(pageNum: number): string {
  return pageNum <= 1 ? '/blog/' : `/blog/?page=${pageNum}`;
}

export function paginateBlogArchiveHtml(
  archiveHtml: string,
  requestedPage = 1,
  pageSize = 12
): string {
  const rowMarkerIdx = archiveHtml.indexOf('row g-4');
  if (rowMarkerIdx === -1) return archiveHtml;
  const gridStart = archiveHtml.lastIndexOf('<div', rowMarkerIdx);
  if (gridStart === -1) return archiveHtml;
  const openTagEnd = archiveHtml.indexOf('>', gridStart);
  if (openTagEnd === -1) return archiveHtml;
  const gridEnd = findMatchingClosingDiv(archiveHtml, gridStart);
  if (gridEnd === -1 || gridEnd <= openTagEnd) return archiveHtml;

  const gridInner = archiveHtml.slice(openTagEnd + 1, gridEnd - 6);
  const cards: string[] = [];
  let pos = 0;
  while (pos < gridInner.length) {
    const cardOpen = gridInner.indexOf('<div', pos);
    if (cardOpen === -1) break;
    const cardEnd = findMatchingClosingDiv(gridInner, cardOpen);
    if (cardEnd === -1) break;
    cards.push(gridInner.slice(cardOpen, cardEnd));
    pos = cardEnd;
  }

  if (cards.length === 0) return archiveHtml;

  const totalItems = cards.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(totalPages, Math.max(1, Number.isFinite(requestedPage) ? requestedPage : 1));
  const startIdx = (currentPage - 1) * pageSize;
  const visibleCards = cards.slice(startIdx, startIdx + pageSize);

  const showStart = startIdx + 1;
  const showEnd = Math.min(totalItems, startIdx + visibleCards.length);

  // Build compact page button list with ellipsis
  const pageTokens: Array<number | 'ellipsis'> = [];
  const pushUnique = (n: number) => {
    if (!pageTokens.includes(n)) pageTokens.push(n);
  };
  pushUnique(1);
  if (currentPage - 2 > 2) pageTokens.push('ellipsis');
  for (let p = Math.max(2, currentPage - 1); p <= Math.min(totalPages - 1, currentPage + 1); p++) {
    pushUnique(p);
  }
  if (currentPage + 2 < totalPages - 1) pageTokens.push('ellipsis');
  if (totalPages > 1) pushUnique(totalPages);

  const btnBaseStyle =
    'display: inline-flex; align-items: center; justify-content: center; min-width: 40px; height: 40px; padding: 0 13px; border-radius: 10px; font-size: 0.9rem; font-weight: 700; text-decoration: none; transition: all 0.2s ease;';

  const pageLinksHtml = pageTokens
    .map((tok) => {
      if (tok === 'ellipsis') {
        return `<span style="display:inline-flex;align-items:center;padding:0 6px;color:#64748B;font-weight:700;">&hellip;</span>`;
      }
      const isActive = tok === currentPage;
      const style = isActive
        ? `${btnBaseStyle} background: #003B73; color: #ffffff; border: 1px solid #003B73; box-shadow: 0 4px 12px rgba(0, 59, 115, 0.2);`
        : `${btnBaseStyle} background: #ffffff; color: #003B73; border: 1px solid #CBD5E1;`;
      return `<a href="${buildBlogPageHref(tok)}" style="${style}"${isActive ? ' aria-current="page"' : ''}>${tok}</a>`;
    })
    .join('\n');

  const prevHtml =
    currentPage > 1
      ? `<a href="${buildBlogPageHref(currentPage - 1)}" style="${btnBaseStyle} background: #ffffff; color: #003B73; border: 1px solid #CBD5E1;">&larr; Prev</a>`
      : `<span style="${btnBaseStyle} background: #F1F5F9; color: #94A3B8; border: 1px solid #E2E8F0; cursor: not-allowed;">&larr; Prev</span>`;

  const nextHtml =
    currentPage < totalPages
      ? `<a href="${buildBlogPageHref(currentPage + 1)}" style="${btnBaseStyle} background: #ffffff; color: #003B73; border: 1px solid #CBD5E1;">Next &rarr;</a>`
      : `<span style="${btnBaseStyle} background: #F1F5F9; color: #94A3B8; border: 1px solid #E2E8F0; cursor: not-allowed;">Next &rarr;</span>`;

  const paginationNavHtml =
    totalPages > 1
      ? `
<nav aria-label="Blog pagination" class="mt-4 pt-3 d-flex flex-wrap align-items-center justify-content-between gap-3" style="border-top: 1px solid #E2E8F0;">
  <div style="font-size: 0.9rem; color: #475569; font-weight: 600;">
    Showing <span style="color: #003B73;">${showStart}&ndash;${showEnd}</span> of <span style="color: #003B73;">${totalItems}</span> Articles &middot; Page ${currentPage} of ${totalPages}
  </div>
  <div class="d-flex flex-wrap align-items-center gap-2">
    ${prevHtml}
    ${pageLinksHtml}
    ${nextHtml}
  </div>
</nav>`
      : '';

  const openTag = archiveHtml.slice(gridStart, openTagEnd + 1);
  const replacedGrid = `${openTag}\n${visibleCards.join('\n')}\n</div>\n${paginationNavHtml}`;
  return archiveHtml.slice(0, gridStart) + replacedGrid + archiveHtml.slice(gridEnd);
}
