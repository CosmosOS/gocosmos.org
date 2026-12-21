import { useEffect, useMemo, useRef, useState } from 'react';
import { BLOG } from '../blog/strings';
import {
  BLOG_PATH, CATEGORIES, POSTS, SEARCH_INDEX_URL,
  avatarUrl, categoryLabel, normalizeSearch, postPath,
} from '../blog/posts';

/** The categories that have posts, in the admin's order. */
const USED_CATEGORIES = CATEGORIES.filter(c => POSTS.some(p => p.category === c.value));

/** Title, summary, category and authors: searchable from the first keystroke.
 *  The bodies come later, from /blog/search.json (loadBodies). */
const META_TEXT: Record<string, string> = Object.fromEntries(
  POSTS.map(p => [p.slug, normalizeSearch([p.title, p.description, categoryLabel(p.category), ...p.authors].join(' '))]),
);

type Bodies = Record<string, string>;
let bodiesRequest: Promise<Bodies> | null = null;
/** Fetched once, the first time the search is used. A failed request leaves
 *  the search on titles and summaries rather than breaking it. */
function loadBodies(): Promise<Bodies> {
  bodiesRequest ??= fetch(SEARCH_INDEX_URL)
    .then(r => (r.ok ? (r.json() as Promise<Bodies>) : {}))
    .catch(() => ({}));
  return bodiesRequest;
}

/** ?q= and ?category= of the current address. ?category= takes several
 *  values, comma-separated (?category=releases,devlogs); unknown ones are
 *  dropped, and the result follows the admin's order whatever the
 *  address's. The filters make a list linkable, and keep it when the
 *  visitor opens a post and comes back. */
function readFilters() {
  const params = new URLSearchParams(window.location.search);
  const wanted = (params.get('category') ?? '').split(',');
  return {
    query: params.get('q') ?? '',
    categories: USED_CATEGORIES.map(c => c.value).filter(v => wanted.includes(v)),
  };
}

function writeFilters(query: string, categories: string[]) {
  const params = new URLSearchParams();
  if (query.trim()) params.set('q', query.trim());
  if (categories.length) params.set('category', categories.join(','));
  // URLSearchParams escapes the commas; the values are lowercase slugs, so
  // the readable form is safe.
  const search = params.toString().replace(/%2C/g, ',');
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

const Prompt = () => (
  <><span className="term-user">cosmos@gen3</span>:<span className="term-path">~</span>$ </>
);

/** The directories a listing reads, in shell syntax: blog/,
 *  blog/devlogs/, or blog/{releases,devlogs}/ for several. */
const lsPath = (categories: string[]) =>
  categories.length === 0 ? 'blog/'
    : categories.length === 1 ? `blog/${categories[0]}/`
      : `blog/{${categories.join(',')}}/`;

/** /blog/: every post, newest first, as a terminal session. `ls blog/`
 *  lists the categories as directories (each one a toggle; several can be
 *  on, and a post shows if it is in any of them), and the listing's own
 *  command takes the search as its grep argument: the visitor types into
 *  the command line. */
export function BlogIndex() {
  const [query, setQuery] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [bodies, setBodies] = useState<Bodies | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const urlRead = useRef(false);

  // Declared before the reader below: on mount it must skip, or it would
  // strip the address's filters before they are read.
  useEffect(() => {
    if (urlRead.current) writeFilters(query, categories);
  }, [query, categories]);
  // The prerendered list is unfiltered and hydration has to match it, so the
  // address's filters apply only once the page is live.
  useEffect(() => {
    const filters = readFilters();
    setQuery(filters.query);
    setCategories(filters.categories);
    urlRead.current = true;
  }, []);

  /** Turns one directory on or off, keeping the admin's order. */
  const toggle = (value: string) => setCategories(on =>
    USED_CATEGORIES.map(c => c.value).filter(v => (v === value ? !on.includes(v) : on.includes(v))));

  const wantBodies = () => {
    if (!bodies) void loadBodies().then(setBodies);
  };
  // A query that arrives in the address never focuses the field.
  useEffect(() => {
    if (query.trim()) wantBodies();
  }, [query]);

  // Every word has to be found, in any order: in the title, summary,
  // category or authors, or in the body.
  const words = useMemo(() => normalizeSearch(query).split(' ').filter(Boolean), [query]);
  const shown = POSTS.filter(p =>
    (categories.length === 0 || categories.includes(p.category))
    && words.every(w => META_TEXT[p.slug].includes(w) || (bodies?.[p.slug] ?? '').includes(w)));

  const filtered = categories.length > 0 || words.length > 0;
  // Settled, because a screen reader reads this line out after each change
  // (role="status"), and one announcement per keystroke drowns the typing.
  const status = useSettled(BLOG.search.status(shown.length, categories.map(categoryLabel), query.trim()), 400);

  const clear = () => {
    setQuery('');
    setCategories([]);
    input.current?.focus();
  };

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
          {POSTS.length === 0 ? (
            <>
              <div className="term-cmd" aria-hidden="true"><Prompt />ls -t blog/</div>
              <p className="post-list-empty">{BLOG.empty}</p>
            </>
          ) : (
            // Filters apply as they change: there is nothing to submit.
            <form className="blog-session" role="search" aria-label={BLOG.search.region} onSubmit={e => e.preventDefault()}>
              <div className="term-cmd blog-ls" aria-hidden="true"><Prompt />ls blog/</div>
              {/* The output of `ls blog/`: one toggle button (aria-pressed)
                  per category with posts. Any number can be on; none on
                  lists everything. */}
              <div className="blog-dirs" role="group" aria-label={BLOG.search.categories}>
                {USED_CATEGORIES.map(c => (
                  <button
                    key={c.value}
                    type="button"
                    className="blog-dir"
                    aria-pressed={categories.includes(c.value)}
                    onClick={() => toggle(c.value)}
                  >
                    <span className="blog-dir-name">{c.value}<span aria-hidden="true">/</span></span>
                  </button>
                ))}
              </div>
              {/* The listing's command, with the search typed into it. A
                  click anywhere on the line puts the caret in the field. */}
              <div className="term-cmd blog-grep" onClick={() => input.current?.focus()}>
                <span aria-hidden="true">
                  <Prompt />ls -t {lsPath(categories)} | grep -i "
                </span>
                <label className="sr-only" htmlFor="blog-search">{BLOG.search.label}</label>
                {/* The field grows with its text: a hidden copy of the text
                    (data-value) sizes the grid cell the input fills. */}
                <span className="blog-query" data-value={query || BLOG.search.placeholder}>
                  <input
                    ref={input}
                    id="blog-search"
                    type="search"
                    // size 1: an input's default width (20 characters) would
                    // otherwise set the cell's width instead of its text.
                    size={1}
                    value={query}
                    placeholder={BLOG.search.placeholder}
                    autoComplete="off"
                    spellCheck={false}
                    enterKeyHint="search"
                    onFocus={wantBodies}
                    onChange={e => setQuery(e.target.value)}
                    onKeyDown={e => {
                      // Escape empties the field, as Chromium's search
                      // fields do (Firefox's don't).
                      if (e.key === 'Escape' && query) {
                        e.preventDefault();
                        setQuery('');
                      }
                    }}
                  />
                </span>
                <span aria-hidden="true">"</span>
              </div>
              {shown.length > 0 && (
                <ol className="post-list" aria-label={BLOG.list}>
                  {/* Each row is an <article> whose title link stretches over
                      the whole row (.post-row-link::after): one tab stop and
                      one accessible name per post. The info line comes last
                      in the source, so a screen reader jumping by heading
                      lands on the title and reads the summary next; CSS
                      shows it first, as the `ls -l` columns of the file. */}
                  {shown.map(p => (
                    <li key={p.slug}>
                      <article className="post-row term-row">
                        <div className="post-row-body">
                          <h2 className="post-row-title">
                            <a className="post-row-link" href={postPath(p.slug)}>{p.title}</a>
                          </h2>
                          <p className="post-row-desc">{p.description}</p>
                        </div>
                        {/* The post page's info line (.post-info), same
                            order: authors, category, date, reading time.
                            The {' '} keep the columns apart in the text a
                            screen reader reads; the flex layout ignores them. */}
                        <p className="post-row-info">
                          {/* Authors as their GitHub pictures only. Not
                              links: the whole row already opens the post,
                              and the post page links each profile. The alt
                              is the login, so a screen reader still hears
                              who wrote it. */}
                          {p.authors.length > 0 && (
                            <>
                              <span className="post-row-authors">
                                {p.authors.map(login => (
                                  <img key={login} src={avatarUrl(login)} alt={login} width={24} height={24} loading="lazy" decoding="async" />
                                ))}
                              </span>
                              {' '}
                            </>
                          )}
                          <span className="post-row-cat">{p.category}<span aria-hidden="true">/</span></span>{' '}
                          <time dateTime={p.date}>{p.date}</time>{' '}
                          <span>{BLOG.readingTime(p.readingMinutes)}</span>
                        </p>
                      </article>
                    </li>
                  ))}
                </ol>
              )}
              {/* The listing's footer, like the projects' "12 repos · …". */}
              <div className="proj-foot post-list-foot">
                <p className="post-list-status" role="status">{status}</p>
                {filtered && (
                  <>
                    {' '}<span aria-hidden="true">·</span>{' '}
                    <button type="button" className="blog-clear" onClick={clear}>{BLOG.search.clear}</button>
                  </>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
