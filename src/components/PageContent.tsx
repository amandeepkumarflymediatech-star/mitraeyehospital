'use client';

import { useEffect, useMemo, useRef } from 'react';
import { usePathname } from 'next/navigation';

interface PageContentProps {
  html: string;
  jsonLd?: Array<Record<string, unknown>>;
}

declare global {
  interface Window {
    jQuery?: any;
    $?: any;
    turnstile?: {
      render: (container: HTMLElement) => void;
      reset: (container?: HTMLElement) => void;
    };
    playInSpotlight?: (videoId: string, title: string) => void;
    filterGallery?: (category: string, btn: HTMLElement) => void;
  }
}

function buildSafeYouTubeEmbedUrl(rawUrl: string): string {
  const cleaned = rawUrl.replace(/&amp;/g, '&').trim();
  try {
    const u = new URL(cleaned, 'https://www.mitraeyehospital.com');
    if (/youtube\.com$|youtube-nocookie\.com$/i.test(u.hostname)) {
      // Remove enablejsapi=1 (site does not use YT.Player JS API and enablejsapi without matching origin triggers Error 153)
      u.searchParams.delete('enablejsapi');
      u.searchParams.delete('origin');
      if (!u.searchParams.has('rel')) {
        u.searchParams.set('rel', '0');
      }
      return u.toString();
    }
    return cleaned;
  } catch {
    return cleaned;
  }
}

/**
 * Normalizes YouTube iframes and data-embed attributes synchronously (both SSR and client)
 * so the browser never initiates an iframe request without referrerpolicy="strict-origin-when-cross-origin"
 * or with unconfigured enablejsapi=1 (YouTube Error 153).
 */
function normalizeEmbedHtml(rawHtml: string): string {
  if (!rawHtml) return rawHtml;

  let out = rawHtml.replace(
    /data-embed=(["'])(https:\/\/www\.youtube(?:-nocookie)?\.com\/embed\/[^"']+)\1/gi,
    (_m, q: string, url: string) => `data-embed=${q}${buildSafeYouTubeEmbedUrl(url)}${q}`
  );

  // Normalize low-contrast inline colors across static and DB-managed HTML
  out = out.replace(/\bstyle=(["'])([^"']*)\1/gi, (_m, q: string, styleVal: string) => {
    const updated = styleVal
      .replace(/#00a3c4/gi, '#00728A')
      .replace(/rgba\(\s*0\s*,\s*163\s*,\s*196\s*,/gi, 'rgba(0, 114, 138,')
      .replace(/#94a3b8/gi, '#64748B');
    return `style=${q}${updated}${q}`;
  });

  // Serve self-hosted WebP thumbnails for homepage YouTube embeds (eliminates short external cache TTL)
  out = out
    .replace(/https:\/\/i\.ytimg\.com\/vi\/6PpaQWCCTXo\/hqdefault\.jpg/gi, '/assets/images/banner/yt-6PpaQWCCTXo.webp')
    .replace(/https:\/\/i\.ytimg\.com\/vi\/EQ1fumDrzkA\/hqdefault\.jpg/gi, '/assets/images/banner/yt-EQ1fumDrzkA.webp');

  out = out.replace(/<iframe\b([^>]*)>/gi, (full, attrs: string) => {
    if (!/youtube(?:-nocookie)?\.com\/embed\//i.test(attrs)) {
      return full;
    }

    let nextAttrs = attrs.replace(
      /\bsrc=(["'])(https:\/\/www\.youtube(?:-nocookie)?\.com\/embed\/[^"']+)\1/i,
      (_m, q: string, url: string) => `src=${q}${buildSafeYouTubeEmbedUrl(url).replace(/&/g, '&amp;')}${q}`
    );

    if (!/\breferrerpolicy=/i.test(nextAttrs)) {
      nextAttrs += ' referrerpolicy="strict-origin-when-cross-origin"';
    } else {
      nextAttrs = nextAttrs.replace(
        /\breferrerpolicy=(["'])[^"']*\1/i,
        'referrerpolicy="strict-origin-when-cross-origin"'
      );
    }

    if (/\ballow=/i.test(nextAttrs)) {
      nextAttrs = nextAttrs.replace(
        /\ballow=(["'])[^"']*\1/i,
        'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"'
      );
    } else {
      nextAttrs +=
        ' allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"';
    }

    return `<iframe${nextAttrs}>`;
  });

  return out;
}

// JSON-LD schemas are rendered inside <head> by src/app/(site)/layout.tsx.
export function PageContent({ html }: PageContentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const safeHtml = useMemo(() => normalizeEmbedHtml(html), [html]);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    // Close mobile menu and open dropdowns after client-side navigation
    document.body.classList.remove('mobile-menu-visible');
    document.querySelectorAll('li.dropdown.open-dropdown').forEach((el) => {
      el.classList.remove('open-dropdown');
    });

    // Enforce minimum date = today on date pickers
    const today = new Date().toISOString().split('T')[0];
    root.querySelectorAll<HTMLInputElement>('input[type="date"]').forEach((input) => {
      const min = input.getAttribute('min');
      if (!min || min < today) {
        input.setAttribute('min', today);
      }
    });

    // Global handlers for /videos/ page inline onclick attributes
    window.playInSpotlight = (videoId: string, title: string) => {
      const iframe = document.getElementById('spotlightIframe') as HTMLIFrameElement | null;
      const titleEl = document.getElementById('spotlightTitle');
      if (iframe) {
        iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
        iframe.setAttribute(
          'allow',
          'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
        );
        iframe.setAttribute('allowfullscreen', 'true');
        iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?rel=0&autoplay=1`;
      }
      if (titleEl) {
        titleEl.innerText = title;
      }
      window.scrollTo({ top: 380, behavior: 'smooth' });
    };

    window.filterGallery = (category: string, btn: HTMLElement) => {
      document.querySelectorAll('.btn-filter').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll<HTMLElement>('.video-card-col').forEach((col) => {
        const cardCat = col.getAttribute('data-category');
        col.style.display = category === 'all' || cardCat === category ? '' : 'none';
      });
    };

    // Lazy YouTube click + instant zero-dependency Homepage FAQ accordion click handler
    const onLazyClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;

      const faqBtn = target?.closest('.meh-faq-trigger') as HTMLButtonElement | null;
      if (faqBtn) {
        const card = faqBtn.closest('.meh-faq-card');
        if (!card) return;
        const willOpen = !card.classList.contains('is-open');
        const grid = card.closest('.meh-faq-grid');
        if (grid) {
          grid.querySelectorAll('.meh-faq-card.is-open').forEach((openCard) => {
            openCard.classList.remove('is-open');
            openCard.querySelector('.meh-faq-trigger')?.setAttribute('aria-expanded', 'false');
          });
        }
        if (willOpen) {
          card.classList.add('is-open');
          faqBtn.setAttribute('aria-expanded', 'true');
        }
        return;
      }

      const box = target?.closest('.lazy-yt-wrapper') as HTMLElement | null;
      if (!box) return;
      const embedUrl = box.getAttribute('data-embed');
      if (!embedUrl) return;
      const title = box.getAttribute('data-title') || 'Video';
      const ifr = document.createElement('iframe');
      ifr.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      ifr.setAttribute('title', title);
      ifr.setAttribute('style', 'position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:inherit;');
      ifr.setAttribute(
        'allow',
        'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
      );
      ifr.setAttribute('allowfullscreen', 'true');
      ifr.setAttribute('src', buildSafeYouTubeEmbedUrl(embedUrl));
      box.parentNode?.replaceChild(ifr, box);
    };
    root.addEventListener('click', onLazyClick);

    // Re-initialize interactive widgets if jQuery is already loaded (e.g. client-side Link navigation)
    const initWidgets = () => {
      const $ = window.jQuery;
      if (!$) return;

      const $root = $(root);

      const carouselConfigs: Array<[string, Record<string, unknown>]> = [
        [
          '.banner-carousel',
          {
            loop: true,
            margin: 0,
            nav: true,
            animateOut: 'fadeOut',
            animateIn: 'fadeIn',
            smartSpeed: 1000,
            autoplay: 6000,
            navText: ['<span class="fal fa-angle-left" aria-hidden="true"></span>', '<span class="fal fa-angle-right" aria-hidden="true"></span>'],
            responsive: { 0: { items: 1 }, 600: { items: 1 }, 800: { items: 1 }, 1024: { items: 1 } },
          },
        ],
        [
          '.single-item-carousel',
          {
            loop: true,
            margin: 30,
            nav: true,
            smartSpeed: 500,
            autoplay: 1000,
            navText: ['<span class="fal fa-angle-left" aria-hidden="true"></span>', '<span class="fal fa-angle-right" aria-hidden="true"></span>'],
            responsive: { 0: { items: 1 }, 480: { items: 1 }, 600: { items: 1 }, 800: { items: 1 }, 1200: { items: 1 } },
          },
        ],
        [
          '.two-item-carousel',
          {
            loop: true,
            margin: 30,
            nav: true,
            smartSpeed: 500,
            autoplay: 1000,
            navText: ['<span class="fal fa-angle-left" aria-hidden="true"></span>', '<span class="fal fa-angle-right" aria-hidden="true"></span>'],
            responsive: { 0: { items: 1 }, 480: { items: 1 }, 600: { items: 1 }, 800: { items: 2 }, 1200: { items: 2 } },
          },
        ],
        [
          '.three-item-carousel',
          {
            loop: true,
            margin: 30,
            nav: true,
            smartSpeed: 500,
            autoplay: 1000,
            navText: ['<span class="fal fa-angle-left" aria-hidden="true"></span>', '<span class="fal fa-angle-right" aria-hidden="true"></span>'],
            responsive: { 0: { items: 1 }, 480: { items: 1 }, 600: { items: 2 }, 800: { items: 2 }, 1200: { items: 3 } },
          },
        ],
        [
          '.four-item-carousel',
          {
            loop: true,
            margin: 30,
            nav: true,
            smartSpeed: 500,
            autoplay: 1000,
            navText: ['<span class="fal fa-angle-left" aria-hidden="true"></span>', '<span class="fal fa-angle-right" aria-hidden="true"></span>'],
            responsive: { 0: { items: 1 }, 480: { items: 1 }, 600: { items: 2 }, 800: { items: 3 }, 1200: { items: 4 } },
          },
        ],
      ];

      if ($.fn.owlCarousel) {
        for (const [selector, cfg] of carouselConfigs) {
          $root.find(selector).each(function (this: HTMLElement) {
            if (!$(this).hasClass('owl-loaded')) {
              $(this).owlCarousel(cfg);
            }
            this.querySelectorAll('.owl-prev, .owl-next').forEach((btn) => {
              btn.removeAttribute('role');
              if (btn.classList.contains('owl-prev')) {
                btn.setAttribute('aria-label', 'Previous slide');
              } else if (btn.classList.contains('owl-next')) {
                btn.setAttribute('aria-label', 'Next slide');
              }
            });
          });
        }
      }

      // Tabs box
      $root.find('.tabs-box').each(function (this: HTMLElement) {
        const $box = $(this);
        if ($box.data('tabs-bound')) return;
        $box.data('tabs-bound', true);
        $box.find('.tab-buttons .tab-btn').on('click', function (this: HTMLElement, ev: Event) {
          ev.preventDefault();
          const target = $($(this).attr('data-tab'));
          if (!target.length || target.is(':visible')) return;
          $box.find('.tab-buttons .tab-btn').removeClass('active-btn');
          $(this).addClass('active-btn');
          $box.find('.tabs-content .tab').fadeOut(0).removeClass('active-tab');
          target.fadeIn(100).addClass('active-tab');
        });
      });

      // Accordion box
      $root.find('.accordion-box').each(function (this: HTMLElement) {
        const $box = $(this);
        if ($box.data('acc-bound')) return;
        $box.data('acc-bound', true);
        $box.on('click', '.acc-btn', function (this: HTMLElement) {
          const target = $(this).parents('.accordion');
          if (!$(this).hasClass('active')) {
            $box.find('.accordion .acc-btn').removeClass('active');
          }
          if ($(this).next('.acc-content').is(':visible')) return;
          $(this).addClass('active');
          $box.children('.accordion').removeClass('active-block');
          $box.find('.accordion').children('.acc-content').slideUp(300);
          target.addClass('active-block');
          $(this).next('.acc-content').slideDown(300);
        });
      });

      // Fancybox
      if ($.fn.fancybox) {
        const $lb = $root.find('.lightbox-image').not('[data-fancybox-bound]');
        if ($lb.length) {
          $lb.attr('data-fancybox-bound', '1').fancybox({
            openEffect: 'fade',
            closeEffect: 'fade',
            helpers: { media: {} },
          });
        }
      }

      // Sanitize cloned owl headings for single H1 SEO
      root.querySelectorAll('.owl-item.cloned h1').forEach((el) => {
        const div = document.createElement('div');
        div.className = el.className;
        div.innerHTML = el.innerHTML;
        const style = el.getAttribute('style');
        if (style) div.setAttribute('style', style);
        el.parentNode?.replaceChild(div, el);
      });
    };

    const timer = window.setTimeout(initWidgets, 60);
    const onLegacyReady = () => initWidgets();
    window.addEventListener('meh-legacy-ready', onLegacyReady);

    // Render Turnstile widgets once API is loaded
    const configuredSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
    const renderTurnstileWidgets = () => {
      const ts = window.turnstile;
      if (!ts) return false;
      root.querySelectorAll<HTMLElement>('.cf-turnstile').forEach((el) => {
        if (configuredSiteKey) {
          el.setAttribute('data-sitekey', configuredSiteKey);
        }
        if (!el.hasChildNodes()) {
          try {
            ts.render(el);
          } catch {
            // ignore
          }
        }
      });
      return true;
    };

    renderTurnstileWidgets();
    const onTurnstileReady = () => renderTurnstileWidgets();
    window.addEventListener('meh-turnstile-ready', onTurnstileReady);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('meh-legacy-ready', onLegacyReady);
      window.removeEventListener('meh-turnstile-ready', onTurnstileReady);
      root.removeEventListener('click', onLazyClick);
    };
  }, [safeHtml, pathname]);

  return <div ref={containerRef} dangerouslySetInnerHTML={{ __html: safeHtml }} />;
}
