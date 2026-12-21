import { useEffect, useRef, type RefObject } from 'react';
import type { Post } from '../blog/posts';
import { BLOG_PATH, avatarUrl, categoryLabel, categoryPath } from '../blog/posts';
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

/** The way back to the list, written as the directory it is: `← blog/`,
 *  in the `ls` blue of the info line's `announcements/` below it. The
 *  link's name starts with the visible "blog" ("blog, all posts"), so a
 *  voice command can say what it reads. */
const BackLink = () => (
  <a className="post-back" href={BLOG_PATH} aria-label={`blog, ${BLOG.back}`}>
    <span aria-hidden="true">←</span>
    <span className="post-back-dir">blog/</span>
  </a>
);

/** /blog/<slug>/: one post and its comment thread. */
export function BlogPost({ post }: { post: Post | null }) {
  const prose = useRef<HTMLDivElement>(null);
  useScrollableTabStops(prose);
  if (!post) {
    return (
      <section className="blog-page">
        <div className="container post">
          <BackLink />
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
        <BackLink />
        <header className="post-header">
          <h1 className="post-title">{post.title}</h1>
          <p className="post-lede">{post.description}</p>
          {/* One info line in the list's voice (.post-row-info): the
              authors, then the category, date and reading time. Last in
              the source, so the page's heading comes first to a screen
              reader; CSS shows it above the title. The {' '} keep the
              columns apart in the text read out. */}
          <p className="post-info">
            {post.authors.map(login => (
              <span key={login}>
                <a className="post-info-author" href={`https://github.com/${encodeURIComponent(login)}`} aria-label={BLOG.authorProfile(login)}>
                  {/* Decorative: the login next to it is the name. */}
                  <img src={avatarUrl(login)} alt="" width={24} height={24} decoding="async" />
                  {login}
                </a>{' '}
              </span>
            ))}
            {/* The category leads to the list filtered to it, written as the
                list's `ls blog/` prints it. */}
            <a className="post-info-cat" href={categoryPath(post.category)} aria-label={BLOG.categoryLink(categoryLabel(post.category))}>
              {post.category}<span aria-hidden="true">/</span>
            </a>{' '}
            <time dateTime={post.date}>{post.date}</time>{' '}
            <span>{BLOG.readingTime(post.readingMinutes)}</span>
          </p>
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
