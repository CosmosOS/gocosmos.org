import { BLOG } from '../blog/strings';
import { POSTS, postPath } from '../blog/posts';

/** /blog/: every post, newest first, as an `ls -t` readout. */
export function BlogIndex() {
  return (
    <section className="blog-page">
      <div className="container">
        <header className="section-head blog-head">
          <div className="cs-eyebrow">{BLOG.eyebrow}</div>
          <h1 className="cs-h1">{BLOG.title}</h1>
          <p className="section-sub">{BLOG.sub}</p>
          <a className="blog-rss" href="/blog/feed.xml" type="application/rss+xml">{BLOG.rss}</a>
        </header>
        <div className="term-block">
          <div className="term-cmd" aria-hidden="true">
            <span className="term-user">cosmos@gen3</span>:<span className="term-path">~</span>$ ls -t blog/
          </div>
          {POSTS.length === 0 ? (
            <p className="post-list-empty">{BLOG.empty}</p>
          ) : (
            <ol className="post-list" aria-label={BLOG.list}>
              {/* Each row is an <article> whose title link stretches over the
                  whole row (.post-row-link::after): one tab stop and one
                  accessible name per post, the description and meta stay
                  plain text a screen reader reads after the title. */}
              {POSTS.map(p => (
                <li key={p.slug}>
                  <article className="post-row term-row">
                    <time className="post-row-date" dateTime={p.date}>{p.date}</time>
                    <div className="post-row-main">
                      <h2 className="post-row-title">
                        <a className="post-row-link" href={postPath(p.slug)}>{p.title}</a>
                      </h2>
                      <p className="post-row-desc">{p.description}</p>
                      <p className="post-row-meta">
                        {BLOG.readingTime(p.readingMinutes)}
                        {p.authors.length > 0 && <> · {p.authors.join(', ')}</>}
                        {p.tags.length > 0 && <span className="post-row-tags"> · {p.tags.map(t => `#${t}`).join(' ')}</span>}
                      </p>
                    </div>
                  </article>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}
