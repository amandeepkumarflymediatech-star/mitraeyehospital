'use client';

import { useEffect } from 'react';
import Script from 'next/script';

const PLUGIN_SCRIPTS = [
  '/assets/js/popper.min.js?v=1.1',
  '/assets/js/bootstrap.min.js?v=1.1',
  '/assets/js/owl.js?v=1.1',
  '/assets/js/wow.js?v=1.1',
  '/assets/js/validation.js?v=1.1',
  '/assets/js/jquery.fancybox.js?v=1.1',
  '/assets/js/appear.js?v=1.1',
  '/assets/js/scrollbar.js?v=1.1',
  '/assets/js/isotope.js?v=1.1',
  '/assets/js/jquery-ui.js?v=1.1',
];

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

export function LegacyScripts() {
  useEffect(() => {
    let cancelled = false;

    async function boot() {
      await loadScriptSequential('/assets/js/jquery.js?v=1.1');
      if (cancelled) return;
      await Promise.all(PLUGIN_SCRIPTS.map((src) => loadScriptSequential(src)));
      if (cancelled) return;
      await loadScriptSequential('/assets/js/script.js?v=8.3');
    }

    boot();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Script
      src="https://challenges.cloudflare.com/turnstile/v0/api.js"
      strategy="lazyOnload"
    />
  );
}
