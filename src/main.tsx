import ReactDOM from 'react-dom/client';
import { App } from './App';
import { localeInfo } from './i18n';
import { routeFromPath, routeLocale } from './routes';
import { loadPost, type Post } from './blog/posts';

const container = document.getElementById('root');
if (!container) throw new Error('Missing #root element');

// The page is the URL: / is English, /fr/ and /zh/ the translations, /blog/
// and /blog/<slug>/ the (English) blog. The prerendered pages were rendered
// with the same rule, so hydration matches.
const route = routeFromPath(window.location.pathname);
// The dev server answers /fr/ and /zh/ with the root index.html (lang="en",
// no locale webfont); production pages already carry both.
const { lang, webfont } = localeInfo(routeLocale(route));
if (document.documentElement.lang !== lang) document.documentElement.lang = lang;
if (webfont && !document.querySelector(`link[href="${webfont}"]`)) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = webfont;
  document.head.appendChild(link);
}

// Production pages ship prerendered markup (scripts/prerender.mjs); the dev
// server serves it empty, so fall back to a client-only render. An unknown
// post slug has no prerendered page: a server with an SPA fallback answers it
// with the landing page's markup, which must be replaced, not hydrated.
const start = (post: Post | null = null) => {
  const prerendered = container.firstElementChild && !(route.page === 'post' && !post);
  if (prerendered) {
    ReactDOM.hydrateRoot(container, <App route={route} post={post} />);
  } else {
    ReactDOM.createRoot(container).render(<App route={route} post={post} />);
  }
};

// A post page hydrates with the same post it was prerendered with: fetch its
// chunk first. The prerendered article is already on screen meanwhile.
if (route.page === 'post') loadPost(route.slug).then(start, () => start(null));
else start();
