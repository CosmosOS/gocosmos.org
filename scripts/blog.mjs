// The blog, at build time. Posts are Markdown files with YAML front matter in
// content/blog/ (written by hand or by Sveltia CMS at /admin/). This module
// reads and renders them in Node, so visitors download HTML, never a Markdown
// parser or a highlighter. Two consumers:
//   - blogPlugin(), the Vite plugin in vite.config.ts: the `virtual:blog`
//     module (post list, categories, one lazy chunk per post body),
//     /blog/feed.xml, /blog/search.json, and the dev server's /admin/ route;
//   - scripts/prerender.mjs, through the SSR bundle, which writes one static
//     page per post.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked } from 'marked';
import { parse as parseYaml } from 'yaml';
import { createHighlighter } from 'shiki';

export const SITE = 'https://gocosmos.org';
const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const CONTENT_DIR = resolve(ROOT, 'content/blog');
const ADMIN_CONFIG = resolve(ROOT, 'public/admin/config.yml');
const PUBLIC_DIR = resolve(ROOT, 'public');

const VIRTUAL_ID = 'virtual:blog';
const RESOLVED_VIRTUAL_ID = '\0' + VIRTUAL_ID;

// A slug becomes a URL segment and a file name: keep it to what both accept
// without escaping. The CMS's ascii slugs (public/admin/config.yml) are
// exactly this shape.
const SLUG_RE = /^[a-z0-9][a-z0-9_~-]*$/;

/* ------------------------------------------------------------------ */
/* Highlighting                                                        */
/* ------------------------------------------------------------------ */

// Dual theme: Shiki writes both palettes as CSS variables (--shiki-dark /
// --shiki-light) and styles.css picks one from [data-theme], so a code block
// follows the theme toggle without re-rendering. Picked for contrast on the
// code background (--bg-1): the faintest token (comments) is 6.38:1 on
// #0B0B11 in github-dark-default and 4.83:1 on #FAFAFC in
// github-light-high-contrast; github-light-default's comments fall to 4.36:1.
const THEMES = { dark: 'github-dark-default', light: 'github-light-high-contrast' };
const LANGS = [
  'csharp', 'fsharp', 'vb', 'xml', 'json', 'jsonc', 'yaml', 'toml', 'ini',
  'shellscript', 'powershell', 'bat', 'asm', 'c', 'cpp', 'rust', 'diff', 'make', 'cmake',
  'docker', 'typescript', 'javascript', 'tsx', 'html', 'css', 'markdown', 'python',
];
let highlighterPromise;
const getHighlighter = () =>
  (highlighterPromise ??= createHighlighter({ themes: Object.values(THEMES), langs: LANGS }));

/* ------------------------------------------------------------------ */
/* Markdown                                                            */
/* ------------------------------------------------------------------ */

const escapeHtml = s => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const stripTags = html => html.replace(/<[^>]*>/g, '');

function headingId(text, used) {
  const base = stripTags(text).toLowerCase()
    .replace(/&[a-z]+;|&#\d+;/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '') || 'section';
  let id = base;
  for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
  used.add(id);
  return id;
}

// What a screen reader announces when focus lands on a code block.
const LANG_NAMES = {
  csharp: 'C#', fsharp: 'F#', vb: 'Visual Basic', xml: 'XML', json: 'JSON', jsonc: 'JSON',
  yaml: 'YAML', toml: 'TOML', ini: 'INI', shellscript: 'shell', powershell: 'PowerShell',
  bat: 'batch', asm: 'assembly', c: 'C', cpp: 'C++', rust: 'Rust', diff: 'diff', make: 'Makefile',
  cmake: 'CMake', docker: 'Dockerfile', typescript: 'TypeScript', javascript: 'JavaScript',
  tsx: 'TSX', html: 'HTML', css: 'CSS', markdown: 'Markdown', python: 'Python',
};

/** An image drawn once per theme (a chart, a diagram) is two files, x-dark
 *  and x-light. A post names the dark one; this gives the light one's path
 *  when that file sits beside it in public/, null for any other image. */
function lightTwin(href) {
  const match = /^(\/[^?#]*)-dark(\.[a-z0-9]+)$/i.exec(href);
  if (!match) return null;
  const light = `${match[1]}-light${match[2]}`;
  return existsSync(join(PUBLIC_DIR, light)) ? light : null;
}

/** `slug` only names the post in build errors. */
function markdownToHtml(markdown, highlighter, slug) {
  const fail = msg => { throw new Error(`blog: content/blog/${slug}.md: ${msg}`); };
  const used = new Set(['comments']); // the comments section's own id
  const loaded = new Set(highlighter.getLoadedLanguages());
  // The page's <h1> is the post title. Whatever level an author starts the
  // body at (`#` in the CMS's "Heading 1", or `##`), its biggest heading
  // becomes an <h2> and the rest follow, so the outline never skips a level.
  let shift = 0;
  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth }) {
        const level = Math.min(Math.max(depth + shift, 2), 6);
        const inner = this.parser.parseInline(tokens);
        return `<h${level} id="${headingId(inner, used)}">${inner}</h${level}>\n`;
      },
      // A block wider than the column scrolls sideways, so Shiki's <pre>
      // carries tabindex="0" for the keyboard; a name and a role tell a
      // screen reader what it landed on. BlogPost.tsx drops the tab stop
      // from blocks that fit.
      code({ text, lang }) {
        const wanted = (lang || '').trim().split(/\s+/)[0].toLowerCase();
        const language = loaded.has(wanted) ? wanted : 'text';
        const label = language === 'text' ? 'Code sample' : `Code sample, ${LANG_NAMES[language] ?? language}`;
        return highlighter.codeToHtml(text, { lang: language, themes: THEMES, defaultColor: false })
          .replace('<pre ', `<pre role="group" aria-label="${escapeHtml(label)}" `) + '\n';
      },
      // Lazy images (posts can be long), and a titled image becomes a figure
      // whose caption is the title: ![alt](src "caption"). No alt text fails
      // the build: a screenshot often carries the point of a paragraph.
      // An image with a light twin (lightTwin above) is written twice, and
      // styles.css gives a box to the one of the current theme only: the
      // other is lazy too, so it is fetched when the theme changes, not
      // before.
      image({ href, title, text }) {
        if (!text.trim()) fail(`image ${href} needs a description (the alt text)`);
        const tag = (src, theme) =>
          `<img${theme ? ` class="img-${theme}"` : ''} src="${escapeHtml(src)}" alt="${escapeHtml(text)}" loading="lazy" decoding="async">`;
        const light = lightTwin(href);
        const img = light ? tag(href, 'dark') + tag(light, 'light') : tag(href);
        return title ? `<figure>${img}<figcaption>${escapeHtml(title)}</figcaption></figure>` : img;
      },
      // An image alone on its line stands on its own as a centred figure,
      // captioned or not, like a screenshot between two paragraphs; a
      // <figure> can't sit inside a <p> (the parser would split it and leave
      // empty paragraphs). An image inside a sentence stays inline.
      paragraph({ tokens }) {
        const inner = this.parser.parseInline(tokens);
        if (/^<figure>[\s\S]*<\/figure>$/.test(inner)) return `${inner}\n`;
        if (/^(?:<img [^>]*>)+$/.test(inner.trim())) return `<figure>${inner.trim()}</figure>\n`;
        return `<p>${inner}</p>\n`;
      },
    },
  });
  const tokens = marked.lexer(markdown);
  let top = 7;
  marked.walkTokens(tokens, t => { if (t.type === 'heading') top = Math.min(top, t.depth); });
  shift = top === 7 ? 0 : 2 - top;
  // A wide table scrolls inside its own focusable, named wrapper rather
  // than getting `display: block`, which strips its table semantics in some
  // screen readers.
  return marked.parser(tokens)
    .replace(/<table>/g, '<div class="table-wrap" tabindex="0" role="group" aria-label="Table"><table>')
    .replace(/<\/table>/g, '</table></div>');
}

/* ------------------------------------------------------------------ */
/* Categories                                                          */
/* ------------------------------------------------------------------ */

/** The category list, read from the admin's `category` select field
 *  (public/admin/config.yml): one list for the editor's picker and the
 *  site's filter, so they can't drift apart. [{ value, label }], in the
 *  admin's order. */
export function loadCategories() {
  const fail = msg => { throw new Error(`blog: public/admin/config.yml: ${msg}`); };
  const config = parseYaml(readFileSync(ADMIN_CONFIG, 'utf8')) ?? {};
  const field = config.collections?.find(c => c.name === 'posts')?.fields?.find(f => f.name === 'category');
  if (!Array.isArray(field?.options) || field.options.length === 0) {
    fail('the posts collection needs a `category` select field with options');
  }
  return field.options.map(o => {
    const value = typeof o === 'string' ? o : o?.value;
    const label = typeof o === 'string' ? o : o?.label;
    if (typeof value !== 'string' || !SLUG_RE.test(value) || typeof label !== 'string') {
      fail('each category option needs a lowercase `value` (it shows in URLs) and a `label`');
    }
    return { value, label };
  });
}

/* ------------------------------------------------------------------ */
/* Posts                                                               */
/* ------------------------------------------------------------------ */

const FRONT_MATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

/** Splits a post file and checks the fields every page needs. */
function parsePost(file, raw, categories) {
  const slug = basename(file, '.md');
  const fail = msg => { throw new Error(`blog: content/blog/${slug}.md: ${msg}`); };
  if (!SLUG_RE.test(slug)) fail('file name must be lowercase letters, digits and hyphens');
  const match = raw.match(FRONT_MATTER_RE);
  if (!match) fail('missing the --- front matter block');
  const data = parseYaml(match[1]) ?? {};
  const body = match[2];

  const str = v => (typeof v === 'string' ? v.trim() : '');
  const title = str(data.title);
  const description = str(data.description);
  // The `yaml` parser keeps an unquoted 2026-12-13 as a string (YAML 1.2 core
  // schema); a quoted or full ISO date-time is cut to its day.
  const date = str(data.date).slice(0, 10);
  if (!title) fail('`title` is required');
  if (!description) fail('`description` is required');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) fail('`date` must be YYYY-MM-DD');
  if (str(data.cover) && !str(data.cover_alt)) fail('`cover_alt` is required when there is a `cover`');
  const category = str(data.category);
  if (!categories.some(c => c.value === category)) {
    fail(`\`category\` must be one of ${categories.map(c => c.value).join(', ')} (public/admin/config.yml)`);
  }

  // ~230 words a minute, code included: rough, but it only has to be honest.
  const words = body.split(/\s+/).filter(Boolean).length;
  return {
    meta: {
      slug,
      title,
      description,
      date,
      category,
      cover: str(data.cover) || null,
      coverAlt: str(data.cover_alt),
      readingMinutes: Math.max(1, Math.round(words / 230)),
    },
    body,
  };
}

function readPostFiles(categories = loadCategories()) {
  if (!existsSync(CONTENT_DIR)) return [];
  return readdirSync(CONTENT_DIR)
    .filter(f => f.endsWith('.md'))
    .map(f => parsePost(f, readFileSync(join(CONTENT_DIR, f), 'utf8'), categories))
    // Newest first, then by title for a stable order.
    .sort((a, b) => b.meta.date.localeCompare(a.meta.date) || a.meta.title.localeCompare(b.meta.title));
}

/** Every post's metadata, newest first. */
export function loadPostIndex() {
  return readPostFiles().map(p => p.meta);
}

/** One post rendered to HTML. */
export async function renderPost(file, raw) {
  const { meta, body } = parsePost(file, raw, loadCategories());
  return { ...meta, html: markdownToHtml(body, await getHighlighter(), meta.slug) };
}

/* ------------------------------------------------------------------ */
/* Search                                                              */
/* ------------------------------------------------------------------ */

const decodeEntities = s => s
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

/** Lowercase, accents and extra spaces dropped: what the search compares.
 *  Same function as normalizeSearch() in src/blog/posts.ts, which applies it
 *  to the visitor's query. */
const normalizeSearch = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();

/** /blog/search.json: each post's body as plain searchable text, by slug
 *  (code included: people search for API names). The list page fetches it
 *  the first time someone uses the search box, so the posts' text never
 *  weighs on a page load; titles, summaries and categories are searchable
 *  before it arrives. */
export async function renderSearchIndex() {
  const highlighter = await getHighlighter();
  const index = {};
  for (const { meta, body } of readPostFiles()) {
    index[meta.slug] = normalizeSearch(decodeEntities(stripTags(markdownToHtml(body, highlighter, meta.slug))));
  }
  return JSON.stringify(index);
}

/* ------------------------------------------------------------------ */
/* RSS                                                                 */
/* ------------------------------------------------------------------ */

const cdata = s => `<![CDATA[${s.replace(/]]>/g, ']]]]><![CDATA[>')}]]>`;
// Feed readers show the HTML outside the site: root-relative links and
// images must become absolute.
const absolutize = html => html.replace(/(\s(?:src|href)=")\/(?!\/)/g, `$1${SITE}/`);
// A feed reader has no theme to follow and none of the site's CSS: it gets
// the image the post names, not its light twin as well.
const dropLightTwins = html => html.replace(/<img class="img-light"[^>]*>/g, '');
const rfc822 = date => new Date(`${date}T00:00:00Z`).toUTCString();
/** Every post's author in the feed: the blog speaks for the project, and the
 *  posts sign off as the team (an `authors` key left in a post is ignored). */
const FEED_AUTHOR = 'The Cosmos Team';

export async function renderFeed() {
  const highlighter = await getHighlighter();
  const categories = loadCategories();
  const label = value => categories.find(c => c.value === value).label;
  const posts = readPostFiles(categories)
    .map(({ meta, body }) => ({ ...meta, html: markdownToHtml(body, highlighter, meta.slug) }));
  const items = posts.map(p => `    <item>
      <title>${escapeHtml(p.title)}</title>
      <link>${SITE}/blog/${p.slug}/</link>
      <guid isPermaLink="true">${SITE}/blog/${p.slug}/</guid>
      <pubDate>${rfc822(p.date)}</pubDate>
      <dc:creator>${FEED_AUTHOR}</dc:creator>
      <category>${escapeHtml(label(p.category))}</category>
      <description>${escapeHtml(p.description)}</description>
      <content:encoded>${cdata(absolutize(dropLightTwins(p.html)))}</content:encoded>
    </item>`).join('\n');
  // lastBuildDate is the newest post's date, not the clock: an unchanged
  // blog then produces a byte-identical feed on every deploy.
  const updated = posts[0] ? rfc822(posts[0].date) : rfc822('2026-12-13');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>Cosmos blog</title>
    <link>${SITE}/blog/</link>
    <description>Release notes, devlogs and deep dives from the people who build Cosmos.</description>
    <language>en</language>
    <lastBuildDate>${updated}</lastBuildDate>
    <atom:link href="${SITE}/blog/feed.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;
}

/* ------------------------------------------------------------------ */
/* Vite plugin                                                         */
/* ------------------------------------------------------------------ */

const isPostFile = id => id.startsWith(CONTENT_DIR + '/') && id.endsWith('.md');
// The admin config holds the category list, so it feeds the blog too.
const isBlogSource = id => isPostFile(id) || id === ADMIN_CONFIG;

export function blogPlugin() {
  let ssr = false;
  return {
    name: 'cosmos-blog',
    configResolved(config) { ssr = !!config.build.ssr; },

    resolveId(id) { return id === VIRTUAL_ID ? RESOLVED_VIRTUAL_ID : null; },

    // The list carries metadata only. Each body is its own chunk, imported by
    // the one page that shows it, so the home page never downloads articles.
    load(id) {
      if (id !== RESOLVED_VIRTUAL_ID) return null;
      // No this.addWatchFile(CONTENT_DIR): the dev server feeds watch files to
      // its import analysis, which can't resolve a folder. configureServer
      // and handleHotUpdate below invalidate this module instead.
      const categories = loadCategories();
      const files = readPostFiles(categories);
      const posts = files.map(p => p.meta);
      // Absolute file paths: the importer is virtual, so there is no
      // directory to resolve a relative path against.
      const loaders = posts
        .map(p => `  ${JSON.stringify(p.slug)}: () => import(${JSON.stringify(join(CONTENT_DIR, `${p.slug}.md`))}),`)
        .join('\n');
      // search.json keeps one address; a version from the posts' text makes
      // a browser fetch it again after a post is added or edited.
      const version = createHash('sha256').update(JSON.stringify(files.map(f => [f.meta.slug, f.body]))).digest('hex').slice(0, 10);
      return [
        `export const posts = ${JSON.stringify(posts)};`,
        `export const categories = ${JSON.stringify(categories)};`,
        `export const searchIndexUrl = ${JSON.stringify(`/blog/search.json?v=${version}`)};`,
        `export const bodies = {\n${loaders}\n};`,
        '',
      ].join('\n');
    },

    async transform(code, id) {
      const file = id.split('?')[0];
      if (!isPostFile(file)) return null;
      const post = await renderPost(file, code);
      return { code: `export default ${JSON.stringify(post)};`, map: null };
    },

    // Front matter feeds the list as well as the post, and a new or deleted
    // file changes the list: reload the page instead of patching one module.
    configureServer(server) {
      const reload = file => {
        if (!isBlogSource(file)) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED_VIRTUAL_ID);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.add(CONTENT_DIR);
      server.watcher.on('add', reload);
      server.watcher.on('unlink', reload);
      server.middlewares.use(async (req, res, next) => {
        const url = (req.url ?? '').split('?')[0];
        // Vite's SPA fallback answers /admin/ with the site's own index.html;
        // only /admin/index.html reaches public/admin/. Same rewrite as the
        // Sveltia docs' Vite guide.
        if (url === '/admin' || url === '/admin/') req.url = '/admin/index.html';
        if (url === '/blog/feed.xml') {
          res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
          res.end(await renderFeed());
          return;
        }
        if (url === '/blog/search.json') {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(await renderSearchIndex());
          return;
        }
        next();
      });
    },
    handleHotUpdate({ file, server }) {
      if (!isBlogSource(file)) return undefined;
      const mod = server.moduleGraph.getModuleById(RESOLVED_VIRTUAL_ID);
      if (mod) server.moduleGraph.invalidateModule(mod);
      server.ws.send({ type: 'full-reload' });
      return [];
    },

    async generateBundle() {
      if (ssr) return;
      this.emitFile({ type: 'asset', fileName: 'blog/feed.xml', source: await renderFeed() });
      this.emitFile({ type: 'asset', fileName: 'blog/search.json', source: await renderSearchIndex() });
    },
  };
}
