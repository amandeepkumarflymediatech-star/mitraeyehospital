'use client';

import { useEffect, useRef } from 'react';
import { parseInjectedSnippets } from '@/lib/scripts-parser';

export function GlobalScriptsFooter({ rawHtml }: { rawHtml: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const appliedRef = useRef<string>('');

  useEffect(() => {
    if (!rawHtml || appliedRef.current === rawHtml) return;
    appliedRef.current = rawHtml;

    const container = containerRef.current;
    if (!container) return;
    container.innerHTML = '';

    const tags = parseInjectedSnippets(rawHtml);
    for (const item of tags) {
      if (item.tag === 'script') {
        const script = document.createElement('script');
        for (const [k, v] of Object.entries(item.attrs)) {
          const attrName = k === 'className' ? 'class' : k.toLowerCase();
          if (v === true) {
            script.setAttribute(attrName, '');
          } else if (typeof v === 'string') {
            script.setAttribute(attrName, v);
          }
        }
        if (item.innerHtml) {
          script.textContent = item.innerHtml;
        }
        container.appendChild(script);
      } else if (item.tag === 'style') {
        const style = document.createElement('style');
        style.textContent = item.innerHtml;
        container.appendChild(style);
      } else if (item.tag === 'noscript') {
        const noscript = document.createElement('noscript');
        noscript.innerHTML = item.innerHtml;
        container.appendChild(noscript);
      }
    }
  }, [rawHtml]);

  return <div ref={containerRef} data-global-footer-scripts="1" suppressHydrationWarning />;
}
