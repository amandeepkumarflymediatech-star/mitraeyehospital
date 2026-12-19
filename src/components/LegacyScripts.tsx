'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Script from 'next/script';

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

  useEffect(() => {
    let cancelled = false;

    async function boot() {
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
    }

    boot();
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return (
    <Script
      src="https://challenges.cloudflare.com/turnstile/v0/api.js"
      strategy="lazyOnload"
    />
  );
}
