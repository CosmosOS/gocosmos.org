// Turns the built index.html into one prerendered page per route: the landing
// page per locale (html/index.html in English, html/fr/index.html and
// html/zh/index.html), each with its own <html lang>, title, description,
// canonical and hreflang links; then the English-only blog, html/blog/
// index.html and one html/blog/<slug>/index.html per post. Then removes the
// throwaway SSR bundle. Runs as the last step of `npm run build`.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'https://gocosmos.org';
const root = fileURLToPath(new URL('..', import.meta.url));
const indexPath = `${root}html/index.html`;

const { render, LOCALES, STRINGS, POSTS, BLOG } = await import(new URL('../dist-ssr/entry-server.js', import.meta.url).href);

const marker = '<div id="root"></div>';
const template = readFileSync(indexPath, 'utf8');
for (const needle of [marker, '<html lang="en"', '<title>', '<meta name="description" content="', '</head>']) {
  if (!template.includes(needle)) throw new Error(`prerender: ${needle} not found in ${indexPath}`);
}

const escapeHtml = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const absolute = url => (url.startsWith('/') ? `${SITE}${url}` : url);

// Every page links the feed, so a feed reader pointed at any URL of the site
// finds the blog.
const feedLink = `  <link rel="alternate" type="application/rss+xml" title="Cosmos blog" href="/blog/feed.xml">`;

/** Open Graph / Twitter card tags: how a shared link previews in chat apps. */
function socialTags({ title, description, url, type, image, imageAlt, published }) {
  const tags = [
    ['property', 'og:site_name', 'Cosmos'],
    ['property', 'og:type', type],
    ['property', 'og:title', title],
    ['property', 'og:description', description],
    ['property', 'og:url', url],
    ['property', 'og:image', absolute(image ?? '/assets/cosmos-logo.png')],
    ...(image && imageAlt ? [['property', 'og:image:alt', imageAlt]] : []),
    ...(published ? [['property', 'article:published_time', published]] : []),
    ['name', 'twitter:card', image ? 'summary_large_image' : 'summary'],
  ];
  return tags.map(([attr, key, value]) => `  <meta ${attr}="${key}" content="${escapeHtml(value)}">`).join('\n');
}

async function writePage({ path, lang, title, description, head, route }) {
  const html = template
    .replace('<html lang="en"', `<html lang="${lang}"`)
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${escapeHtml(description)}">`)
    .replace('</head>', `${head}\n</head>`)
    .replace(marker, `<div id="root">${await render(route)}</div>`);
  const out = `${root}html${path}index.html`;
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
  console.log(`prerender: ${path} → ${out.slice(root.length)}`);
}

// Every landing page lists every language (plus x-default → English) so
// search engines pair the three copies instead of indexing them as duplicates.
const alternates = LOCALES.map(l => `  <link rel="alternate" hreflang="${l.lang}" href="${SITE}${l.path}">`)
  .concat(`  <link rel="alternate" hreflang="x-default" href="${SITE}/">`)
  .join('\n');

for (const locale of LOCALES) {
  const { meta } = STRINGS[locale.code];
  const webfont = locale.webfont ? `  <link rel="stylesheet" href="${locale.webfont}">\n` : '';
  await writePage({
    path: locale.path,
    lang: locale.lang,
    title: meta.title,
    description: meta.description,
    head: `${webfont}  <link rel="canonical" href="${SITE}${locale.path}">\n${alternates}\n${feedLink}`,
    route: { page: 'home', locale: locale.code },
  });
}

// The blog exists in English only: no hreflang alternates.
await writePage({
  path: '/blog/',
  lang: 'en',
  title: BLOG.meta.title,
  description: BLOG.meta.description,
  head: [
    `  <link rel="canonical" href="${SITE}/blog/">`,
    feedLink,
    socialTags({ title: BLOG.meta.title, description: BLOG.meta.description, url: `${SITE}/blog/`, type: 'website' }),
  ].join('\n'),
  route: { page: 'blog' },
});

for (const post of POSTS) {
  const url = `${SITE}/blog/${post.slug}/`;
  await writePage({
    path: `/blog/${post.slug}/`,
    lang: 'en',
    title: BLOG.meta.postTitle(post.title),
    description: post.description,
    head: [
      `  <link rel="canonical" href="${url}">`,
      feedLink,
      socialTags({
        title: post.title,
        description: post.description,
        url,
        type: 'article',
        image: post.cover,
        imageAlt: post.coverAlt,
        published: post.date,
      }),
    ].join('\n'),
    route: { page: 'post', slug: post.slug },
  });
}

rmSync(`${root}dist-ssr`, { recursive: true, force: true });
