import { useEffect, useRef } from 'react';
import { GISCUS, discussionTerm } from '../blog/config';
import { BLOG } from '../blog/strings';

const ORIGIN = 'https://giscus.app';

/* giscus' built-in themes. transparent_dark lets the starfield show through
   like every other section; the light page is plain white, so `light`. */
const giscusTheme = () => (document.documentElement.dataset.theme === 'light' ? 'light' : 'transparent_dark');

/**
 * The post's GitHub Discussions thread, through giscus. Client-only: the
 * prerendered page carries an empty slot, the script swaps itself for an
 * iframe (titled "Comments" by giscus) after hydration, lazily once the slot
 * nears the viewport. Follows the nav theme toggle without reloading it.
 */
export function Comments({ slug }: { slug: string }) {
  const slot = useRef<HTMLDivElement>(null);
  const configured = GISCUS.categoryId !== '';

  useEffect(() => {
    const host = slot.current;
    if (!host || !configured) return undefined;

    const script = document.createElement('script');
    script.src = `${ORIGIN}/client.js`;
    script.async = true;
    script.crossOrigin = 'anonymous';
    const attrs: Record<string, string> = {
      repo: GISCUS.repo,
      'repo-id': GISCUS.repoId,
      category: GISCUS.category,
      'category-id': GISCUS.categoryId,
      mapping: 'specific',
      term: discussionTerm(slug),
      strict: '1',
      'reactions-enabled': '1',
      'emit-metadata': '0',
      'input-position': 'top',
      theme: giscusTheme(),
      lang: 'en',
      loading: 'lazy',
    };
    for (const [k, v] of Object.entries(attrs)) script.setAttribute(`data-${k}`, v);
    host.appendChild(script);

    const followTheme = new MutationObserver(() => {
      host.querySelector<HTMLIFrameElement>('iframe.giscus-frame')?.contentWindow
        ?.postMessage({ giscus: { setConfig: { theme: giscusTheme() } } }, ORIGIN);
    });
    followTheme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    return () => {
      followTheme.disconnect();
      host.replaceChildren();
    };
  }, [slug, configured]);

  if (!configured) return <p className="post-comments-closed">{BLOG.comments.closed}</p>;
  return (
    <>
      <p className="post-comments-sub">{BLOG.comments.sub}</p>
      {/* giscus puts its iframe in the first `.giscus` element of the page. */}
      <div ref={slot} className="giscus" />
    </>
  );
}
