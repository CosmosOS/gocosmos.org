import { useEffect, useMemo, useRef, useState } from 'react';
import { BLOG } from '../blog/strings';
import {
  BLOG_PATH, CATEGORIES, POSTS, SEARCH_INDEX_URL,
  categoryLabel, normalizeSearch, postPath,
} from '../blog/posts';

/** The categories that have posts, in the admin's order, with their count. */
const USED_CATEGORIES = CATEGORIES
  .map(c => ({ ...c, count: POSTS.filter(p => p.category === c.value).length }))
  .filter(c => c.count > 0);

/** Title, summary, category and authors: searchable from the first keystroke.
 *  The bodies come later, from /blog/search.json (loadBodies). */
const META_TEXT: Record<string, string> = Object.fromEntries(
  POSTS.map(p => [p.slug, normalizeSearch([p.title, p.description, categoryLabel(p.category), ...p.authors].join(' '))]),
);

type Bodies = Record<string, string>;
let bodiesRequest: Promise<Bodies> | null = null;
/** Fetched once, the first time the search box is used. A failed request
 *  leaves the search on titles and summaries rather than breaking it. */
function loadBodies(): Promise<Bodies> {
  bodiesRequest ??= fetch(SEARCH_INDEX_URL)
    .then(r => (r.ok ? (r.json() as Promise<Bodies>) : {}))
    .catch(() => ({}));
  return bodiesRequest;
}

/** ?q= and ?category= of the current address (an unknown category is
 *  ignored). They make a filtered list linkable, and keep it when the
 *  visitor opens a post and comes back. */
function readFilters() {
  const params = new URLSearchParams(window.location.search);
  const category = params.get('category');
  return {
    query: params.get('q') ?? '',
    category: USED_CATEGORIES.some(c => c.value === category) ? category : null,
  };
}

function writeFilters(query: string, category: string | null) {
  const params = new URLSearchParams();
  if (query.trim()) params.set('q', query.trim());
  if (category) params.set('category', category);
  const search = params.toString();
  // replaceState: typing a word is not a page to go back to.
  window.history.replaceState(window.history.state, '', `${BLOG_PATH}${search ? `?${search}` : ''}${window.location.hash}`);
}

/** `value`, once it has stopped changing for `ms`. */
function useSettled<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setSettled(value), ms);
    return () => window.clearTimeout(id);
  }, [value, ms]);
  return settled;
}

/** A query as a shell argument, for the decorative command line. */
const shellQuote = (s: string) => `"${s.replace(/["\\$`]/g, '\\$&')}"`;

/** /blog/: every post, newest first, as an `ls -t` readout, with a search
 *  box and a category filter above it. */
export function BlogIndex() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [bodies, setBodies] = useState<Bodies | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const urlRead = useRef(false);

  // Declared before the reader below: on mount it must skip, or it would
  // strip the address's filters before they are read.
  useEffect(() => {
    if (urlRead.current) writeFilters(query, category);
  }, [query, category]);
  // The prerendered list is unfiltered and hydration has to match it, so the
  // address's filters apply only once the page is live.
  useEffect(() => {
    const filters = readFilters();
    setQuery(filters.query);
    setCategory(filters.category);
    urlRead.current = true;
  }, []);

  const wantBodies = () => {
    if (!bodies) void loadBodies().then(setBodies);
  };
  // A query that arrives in the address never focuses the box.
  useEffect(() => {
    if (query.trim()) wantBodies();
  }, [query]);

  // Every word has to be found, in any order: in the title, summary,
  // category or authors, or in the body.
  const words = useMemo(() => normalizeSearch(query).split(' ').filter(Boolean), [query]);
  const shown = POSTS.filter(p =>
    (!category || p.category === category)
    && words.every(w => META_TEXT[p.slug].includes(w) || (bodies?.[p.slug] ?? '').includes(w)));

  const filtered = category !== null || words.length > 0;
  // Settled, because a screen reader reads this line out after each change
  // (role="status"), and one announcement per keystroke drowns the typing.
  const status = useSettled(BLOG.search.status(shown.length, category && categoryLabel(category), query.trim()), 400);

  const clear = () => {
    setQuery('');
    setCategory(null);
    input.current?.focus();
  };

  // The command line follows the filters: `ls -t blog/releases/`, or
  // `grep -ril "gc" blog/` while searching.
  const dir = category ? `blog/${category}/` : 'blog/';
  const command = query.trim() ? `grep -ril ${shellQuote(query.trim())} ${dir}` : `ls -t ${dir}`;

  return (
    <section className="blog-page">
      <div className="container">
        <header className="section-head blog-head">
          <div className="cs-eyebrow">{BLOG.eyebrow}</div>
          <h1 className="cs-h1">{BLOG.title}</h1>
          <p className="section-sub">{BLOG.sub}</p>
          <a className="blog-rss" href="/blog/feed.xml" type="application/rss+xml">{BLOG.rss}</a>
        </header>
        {POSTS.length > 0 && (
          // Filters apply as they change: there is nothing to submit.
          <form className="blog-tools" role="search" aria-label={BLOG.search.region} onSubmit={e => e.preventDefault()}>
            <div className="blog-search">
              <label className="blog-search-label" htmlFor="blog-search">{BLOG.search.label}</label>
              <input
                ref={input}
                id="blog-search"
                type="search"
                value={query}
                placeholder={BLOG.search.placeholder}
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="search"
                onFocus={wantBodies}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={e => {
                  // Firefox has no clear button in a search field: Escape
                  // empties it everywhere.
                  if (e.key === 'Escape' && query) {
                    e.preventDefault();
                    setQuery('');
                  }
                }}
              />
            </div>
            {/* Toggle buttons (aria-pressed), one per category with posts:
                a second press on the current one goes back to All. */}
            <div className="blog-cats" role="group" aria-labelledby="blog-cats-label">
              <span className="blog-cats-label" id="blog-cats-label">{BLOG.search.categories}</span>
              <button type="button" className="blog-cat" aria-pressed={category === null} onClick={() => setCategory(null)}>
                {BLOG.search.all}<span className="blog-cat-count">{POSTS.length}</span>
              </button>
              {USED_CATEGORIES.map(c => (
                <button
                  key={c.value}
                  type="button"
                  className="blog-cat"
                  aria-pressed={category === c.value}
                  onClick={() => setCategory(category === c.value ? null : c.value)}
                >
                  {c.label}<span className="blog-cat-count">{c.count}</span>
                </button>
              ))}
            </div>
          </form>
        )}
        <div className="term-block">
          <div className="term-cmd" aria-hidden="true">
            <span className="term-user">cosmos@gen3</span>:<span className="term-path">~</span>$ {command}
          </div>
          {POSTS.length === 0 ? (
            <p className="post-list-empty">{BLOG.empty}</p>
          ) : (
            <>
              <div className="post-list-bar">
                <p className="post-list-status" role="status">{status}</p>
                {filtered && <button type="button" className="blog-clear" onClick={clear}>{BLOG.search.clear}</button>}
              </div>
              {shown.length > 0 && (
                <ol className="post-list" aria-label={BLOG.list}>
                  {/* Each row is an <article> whose title link stretches over
                      the whole row (.post-row-link::after): one tab stop and
                      one accessible name per post, the description and meta
                      stay plain text a screen reader reads after the title. */}
                  {shown.map(p => (
                    <li key={p.slug}>
                      <article className="post-row term-row">
                        <time className="post-row-date" dateTime={p.date}>{p.date}</time>
                        <div className="post-row-main">
                          <h2 className="post-row-title">
                            <a className="post-row-link" href={postPath(p.slug)}>{p.title}</a>
                          </h2>
                          <p className="post-row-desc">{p.description}</p>
                          <p className="post-row-meta">
                            {categoryLabel(p.category)} · {BLOG.readingTime(p.readingMinutes)}
                            {p.authors.length > 0 && <> · {p.authors.join(', ')}</>}
                          </p>
                        </div>
                      </article>
                    </li>
                  ))}
                </ol>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
