import { parseInjectedSnippets } from '@/lib/scripts-parser';

export function GlobalScriptsHead({ rawHtml }: { rawHtml: string }) {
  const tags = parseInjectedSnippets(rawHtml);
  if (!tags.length) return null;

  return (
    <>
      {tags.map((item, idx) => {
        const key = `gh-${item.tag}-${idx}`;
        if (item.tag === 'meta') {
          return <meta key={key} {...(item.attrs as Record<string, string>)} />;
        }
        if (item.tag === 'link') {
          return <link key={key} {...(item.attrs as Record<string, string>)} />;
        }
        if (item.tag === 'style') {
          return (
            <style
              key={key}
              {...(item.attrs as Record<string, string>)}
              dangerouslySetInnerHTML={{ __html: item.innerHtml }}
            />
          );
        }
        if (item.tag === 'script') {
          if (item.innerHtml) {
            return (
              <script
                key={key}
                {...(item.attrs as Record<string, string>)}
                dangerouslySetInnerHTML={{ __html: item.innerHtml }}
              />
            );
          }
          return <script key={key} {...(item.attrs as Record<string, string>)} />;
        }
        return null;
      })}
    </>
  );
}
