export interface ParsedHtmlTag {
  tag: 'script' | 'meta' | 'link' | 'style' | 'noscript';
  attrs: Record<string, string | boolean>;
  innerHtml: string;
}

function parseAttributes(attrString: string): Record<string, string | boolean> {
  const attrs: Record<string, string | boolean> = {};
  const attrRe = /([a-zA-Z0-9_:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = attrRe.exec(attrString)) !== null) {
    const rawName = match[1];
    const value = match[2] ?? match[3] ?? match[4];
    const reactName = normalizeAttrName(rawName);
    attrs[reactName] = value === undefined ? true : value;
  }
  return attrs;
}

function normalizeAttrName(name: string): string {
  const lower = name.toLowerCase();
  const map: Record<string, string> = {
    class: 'className',
    charset: 'charSet',
    crossorigin: 'crossOrigin',
    referrerpolicy: 'referrerPolicy',
    nomodule: 'noModule',
    fetchpriority: 'fetchPriority',
    'http-equiv': 'httpEquiv',
  };
  return map[lower] || lower;
}

/**
 * Parses raw HTML snippets pasted by admins (script, meta, link, style, noscript tags)
 * into structured descriptors so React renders valid elements in <head> and before </body>.
 */
export function parseInjectedSnippets(rawHtml: string): ParsedHtmlTag[] {
  if (!rawHtml || !rawHtml.trim()) return [];
  const tags: ParsedHtmlTag[] = [];

  // Remove HTML comments
  const cleaned = rawHtml.replace(/<!--[\s\S]*?-->/g, '');

  const tagRe = /<(script|style|noscript)([^>]*)>([\s\S]*?)<\/\1>|<(meta|link)([^>]*?)\s*\/?>/gi;
  let match: RegExpExecArray | null;

  while ((match = tagRe.exec(cleaned)) !== null) {
    if (match[1]) {
      const tag = match[1].toLowerCase() as 'script' | 'style' | 'noscript';
      const attrs = parseAttributes(match[2] || '');
      const innerHtml = (match[3] || '').trim();
      tags.push({ tag, attrs, innerHtml });
    } else if (match[4]) {
      const tag = match[4].toLowerCase() as 'meta' | 'link';
      const attrs = parseAttributes(match[5] || '');
      tags.push({ tag, attrs, innerHtml: '' });
    }
  }

  return tags;
}
