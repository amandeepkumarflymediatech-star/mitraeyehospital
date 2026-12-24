'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

function loadStylesheetOnce(href: string) {
  if (document.querySelector(`link[data-deferred-href="${href}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  link.setAttribute('data-deferred-href', href);
  document.head.appendChild(link);
}

function loadScriptSequential(src: string): Promise<void> {
  return new Promise((resolve) => {
    if (document.querySelector(`script[data-legacy-src="${src}"]`)) {
      resolve();
      return;
    }
    const s = document.createElement('script');
    s.src = src;
    s.async = false;
    s.setAttribute('data-legacy-src', src);
    s.onload = () => resolve();
    s.onerror = () => resolve();
    document.body.appendChild(s);
  });
}

function loadTurnstileOnce() {
  if (!document.querySelector('.cf-turnstile')) return;
  if (window.turnstile) {
    window.dispatchEvent(new Event('meh-turnstile-ready'));
    return;
  }
  const src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
  if (document.querySelector(`script[data-turnstile-loader="1"]`)) return;
  const s = document.createElement('script');
  s.src = src;
  s.async = true;
  s.defer = true;
  s.setAttribute('data-turnstile-loader', '1');
  s.onload = () => {
    window.dispatchEvent(new Event('meh-turnstile-ready'));
  };
  document.body.appendChild(s);
}

function getNeededAssets() {
  const scripts: string[] = [];
  const styles: string[] = [];

  if (
    document.querySelector(
      '.owl-carousel, .banner-carousel, .single-item-carousel, .two-item-carousel, .three-item-carousel, .four-item-carousel, .five-item-carousel, .project-carousel, .project-carousel-2'
    )
  ) {
    styles.push('/assets/css/owl.css?v=1.2', '/assets/css/animate.css?v=1.2');
    scripts.push('/assets/js/owl.js?v=1.2');
  }

  if (document.querySelector('.lightbox-image, [data-fancybox]')) {
    styles.push('/assets/css/jquery.fancybox.min.css?v=1.2');
    scripts.push('/assets/js/jquery.fancybox.js?v=1.2');
  }

  if (document.querySelector('#datepicker, .price-range-slider')) {
    styles.push('/assets/css/jquery-ui.css?v=1.2');
    scripts.push('/assets/js/jquery-ui.js?v=1.2');
  }

  if (document.querySelector('.sortable-masonry')) {
    scripts.push('/assets/js/isotope.js?v=1.2');
  }

  if (document.querySelector('#contact-form')) {
    scripts.push('/assets/js/validation.js?v=1.2');
  }

  if (document.querySelector('.count-box, .count-bar')) {
    scripts.push('/assets/js/appear.js?v=1.2');
  }

  if (document.querySelector('.wow')) {
    styles.push('/assets/css/animate.css?v=1.2');
    scripts.push('/assets/js/wow.js?v=1.2');
  }

  if (
    document.querySelector(
      '[data-toggle]:not(.accordion-header button), [data-bs-toggle], .modal'
    )
  ) {
    scripts.push('/assets/js/popper.min.js?v=1.2', '/assets/js/bootstrap.min.js?v=1.2');
  }

  if (window.innerWidth < 1200) {
    scripts.push('/assets/js/scrollbar.js?v=1.2');
  }

  return { scripts, styles };
}

export function LegacyScripts() {
  const pathname = usePathname();

  // 1. Load non-critical stylesheets (icons & utility helpers) right after first paint so FCP/LCP never block
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      loadStylesheetOnce('/assets/css/font-awesome-all.css?v=2.1');
      loadStylesheetOnce('/assets/css/flaticon.css?v=2.1');
      loadStylesheetOnce('/assets/css/elpath.css?v=1.2');
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  // 2. Instant zero-dependency vanilla handlers for mobile drawer, sticky header, FAQ accordions & scroll-top
  useEffect(() => {
    const mobileMenuOuter = document.querySelector('.mobile-menu .menu-outer');
    const desktopNav = document.querySelector('.main-header .main-menu .navigation');
    if (mobileMenuOuter && desktopNav && !mobileMenuOuter.hasChildNodes()) {
      mobileMenuOuter.innerHTML = desktopNav.outerHTML;
    }

    const onClick = (ev: MouseEvent) => {
      const target = ev.target as HTMLElement | null;
      if (!target) return;

      if (target.closest('.mobile-nav-toggler')) {
        document.body.classList.add('mobile-menu-visible');
        return;
      }
      if (target.closest('.mobile-menu .close-btn') || target.closest('.mobile-menu .menu-backdrop')) {
        document.body.classList.remove('mobile-menu-visible');
        return;
      }
      const scrollTopBtn = target.closest('.scroll-top');
      if (scrollTopBtn) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      // Mobile accordion dropdown toggle fallback before jQuery loads
      const dropdownBtn = target.closest('.mobile-menu .dropdown > a');
      if (dropdownBtn && !window.jQuery) {
        const subUl = dropdownBtn.parentElement?.querySelector<HTMLElement>('ul, .megamenu');
        if (subUl) {
          ev.preventDefault();
          const isOpen = subUl.style.display === 'block';
          subUl.style.display = isOpen ? 'none' : 'block';
        }
      }
    };

    const onScroll = () => {
      const header = document.querySelector('.main-header');
      const scrollBtn = document.querySelector('.scroll-top');
      const scrolled = window.scrollY >= 100;
      if (header) header.classList.toggle('fixed-header', scrolled);
      if (scrollBtn) scrollBtn.classList.toggle('open', scrolled);
    };

    document.addEventListener('click', onClick);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      document.removeEventListener('click', onClick);
      window.removeEventListener('scroll', onScroll);
    };
  }, [pathname]);

  // 3. Defer heavy legacy JS (jQuery, Owl, Bootstrap, Scrollbar) & Turnstile until interaction or idle
  useEffect(() => {
    let cancelled = false;
    let legacyBooted = false;
    let idleTimer: number | undefined;
    let io: IntersectionObserver | undefined;

    async function bootLegacy() {
      if (legacyBooted || cancelled) return;
      legacyBooted = true;

      const { scripts, styles } = getNeededAssets();
      for (const href of styles) {
        loadStylesheetOnce(href);
      }

      await loadScriptSequential('/assets/js/jquery.js?v=1.2');
      if (cancelled) return;

      if (scripts.length > 0) {
        await Promise.all(scripts.map((src) => loadScriptSequential(src)));
        if (cancelled) return;
      }

      await loadScriptSequential('/assets/js/script.js?v=8.4');
      if (!cancelled) {
        window.dispatchEvent(new Event('meh-legacy-ready'));
      }
    }

    const triggerAll = () => {
      detachTriggers();
      bootLegacy();
      loadTurnstileOnce();
    };

    const onFirstFocusIn = (ev: FocusEvent) => {
      const t = ev.target as HTMLElement | null;
      if (t?.closest('form')) {
        loadTurnstileOnce();
      }
    };

    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'touchstart', 'scroll'];
    const detachTriggers = () => {
      for (const evName of events) {
        window.removeEventListener(evName, triggerAll);
      }
      document.removeEventListener('focusin', onFirstFocusIn);
      if (idleTimer) window.clearTimeout(idleTimer);
      io?.disconnect();
    };

    for (const evName of events) {
      window.addEventListener(evName, triggerAll, { passive: true, once: true });
    }
    document.addEventListener('focusin', onFirstFocusIn, { passive: true });

    const turnstileEl = document.querySelector('.cf-turnstile');
    if (turnstileEl && 'IntersectionObserver' in window) {
      io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            loadTurnstileOnce();
            io?.disconnect();
          }
        },
        { rootMargin: '250px' }
      );
      io.observe(turnstileEl);
    }

    idleTimer = window.setTimeout(() => {
      bootLegacy();
      loadTurnstileOnce();
    }, 3200);

    return () => {
      cancelled = true;
      detachTriggers();
    };
  }, [pathname]);

  return null;
}
