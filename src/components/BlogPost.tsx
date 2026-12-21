import { useEffect, useRef, type RefObject } from 'react';
import type { Post } from '../blog/posts';
import { BLOG_PATH, avatarUrl, categoryLabel, categoryPath, formatDate } from '../blog/posts';
import { BLOG } from '../blog/strings';
import { Comments } from './Comments';

/**
 * Code blocks and tables are prerendered as tab stops (tabindex="0") so a
 * keyboard can scroll the ones wider than the column. Once the layout is
 * known, the ones that fit drop out of the tab order: a stop with nothing to
 * scroll is only an extra Tab press. Re-checked on resize.
 */
function useScrollableTabStops(ref: RefObject<HTMLElement>) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    const boxes = Array.from(root.querySelectorAll<HTMLElement>('pre, .table-wrap'));
    const update = () => {
      for (const el of boxes) el.tabIndex = el.scrollWidth > el.clientWidth ? 0 : -1;
    };
    update();
    const ro = new ResizeObserver(update);
    boxes.forEach(el => ro.observe(el));
    return () => ro.disconnect();
  }, [ref]);
}

/** /blog/<slug>/: one post and its comment thread. */
export function BlogPost({ post }: { post: Post | null }) {
  const prose = useRef<HTMLDivElement>(null);
  useScrollableTabStops(prose);
  if (!post) {
    return (
      <section className="blog-page">
        <div className="container post">
          <a className="post-back" href={BLOG_PATH}><span aria-hidden="true">←</span>{BLOG.back}</a>
          <header className="post-header">
            <h1 className="post-title">{BLOG.notFound.title}</h1>
            <p className="post-lede">{BLOG.notFound.sub}</p>
          </header>
        </div>
      </section>
    );
  }
  return (
    <article className="blog-page">
      <div className="container post">
        <a className="post-back" href={BLOG_PATH}><span aria-hidden="true">←</span>{BLOG.back}</a>
        <header className="post-header">
          <p className="post-kicker">
            <a href={categoryPath(post.category)} aria-label={BLOG.categoryLink(categoryLabel(post.category))}>
              {categoryLabel(post.category)}
            </a>
            {' · '}<time dateTime={post.date}>{formatDate(post.date)}</time> · {BLOG.readingTime(post.readingMinutes)}
          </p>
          <h1 className="post-title">{post.title}</h1>
          <p className="post-lede">{post.description}</p>
          {post.authors.length > 0 && (
            <ul className="post-authors" aria-label={BLOG.authors}>
              {post.authors.map(login => (
                <li key={login}>
                  <a href={`https://github.com/${encodeURIComponent(login)}`} aria-label={BLOG.authorProfile(login)}>
                    {/* Decorative: the login next to it is the name. */}
                    <img src={avatarUrl(login)} alt="" width={32} height={32} loading="lazy" decoding="async" />
                    <span>{login}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </header>
        {post.cover && (
          <img className="post-cover" src={post.cover} alt={post.coverAlt} decoding="async" />
        )}
        {/* Rendered and highlighted at build time by scripts/blog.mjs. */}
        <div className="prose" ref={prose} dangerouslySetInnerHTML={{ __html: post.html }} />
        <section className="post-comments" aria-labelledby="comments">
          <h2 id="comments" className="post-comments-title">{BLOG.comments.title}</h2>
          <Comments slug={post.slug} />
        </section>
      </div>
    </article>
  );
}
