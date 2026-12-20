import './styles/colors_and_type.css';
import './styles/styles.css';

import { useReveal } from './hooks/useReveal';
import { useGlassLight } from './hooks/useGlassLight';
import { I18nProvider, STRINGS } from './i18n';
import { routeLocale, type Route } from './routes';
import type { Post } from './blog/posts';
import { Starfield } from './components/Starfield';
import { Ufo } from './components/Ufo';
import { Nav } from './components/Nav';
import { Hero } from './components/Hero';
import { Features } from './components/Features';
import { Timeline } from './components/Timeline';
import { Contributors } from './components/Contributors';
import { Projects } from './components/Projects';
import { BlogIndex } from './components/BlogIndex';
import { BlogPost } from './components/BlogPost';
import { Footer } from './components/Footer';

/** `post` is the loaded post on a post page (null: no post has that slug). */
export function App({ route, post = null }: { route: Route; post?: Post | null }) {
  useReveal();
  useGlassLight();
  const locale = routeLocale(route);
  const t = STRINGS[locale];
  return (
    <I18nProvider value={locale}>
      <a className="skip-link glass" href="#main">{t.nav.skip}</a>
      <Starfield />
      <Ufo />
      <Nav route={route} />
      <main id="main">
        {route.page === 'home' && (
          <>
            <Hero />
            <Features />
            <Projects />
            <Timeline />
            <Contributors />
          </>
        )}
        {route.page === 'blog' && <BlogIndex />}
        {route.page === 'post' && <BlogPost post={post} />}
      </main>
      <Footer route={route} />
    </I18nProvider>
  );
}
