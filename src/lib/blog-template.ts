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
            <div class="blog-article-body" style="font-size: 1.04rem; line-height: 1.85; color: #334155;">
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
