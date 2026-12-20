import { localeFromPath, type Locale } from './i18n';

/* Every page the site prerenders. The landing page exists per locale; the
   blog is English-only (posts are written in English), so its pages render
   under the en strings. */
export type Route =
  | { page: 'home'; locale: Locale }
  | { page: 'blog' }
  | { page: 'post'; slug: string };

/** `/blog/` → blog, `/blog/<slug>/` → post, anything else → a landing page. */
export function routeFromPath(pathname: string): Route {
  const path = pathname.replace(/index\.html$/, '');
  const m = path.match(/^\/blog(?:\/([^/]+))?\/?$/);
  if (m) return m[1] ? { page: 'post', slug: decodeURIComponent(m[1]) } : { page: 'blog' };
  return { page: 'home', locale: localeFromPath(path) };
}

export function routeLocale(route: Route): Locale {
  return route.page === 'home' ? route.locale : 'en';
}
