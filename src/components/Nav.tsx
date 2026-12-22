import { useEffect, useState } from 'react';
import { ICONS } from '../icons';
import { useTheme } from '../hooks/useTheme';
import { useMotionToggle } from '../hooks/useMotion';
import { LOCALES, useI18n } from '../i18n';
import type { Route } from '../routes';
import { BLOG_PATH } from '../blog/posts';
import { BLOG } from '../blog/strings';
import { VortexLabel } from './VortexLabel';

export function Nav({ route }: { route: Route }) {
  const { t, locale, info } = useI18n();
  const onHome = route.page === 'home';
  // Section links are in-page anchors on the landing page, and go back to it
  // from the blog.
  const home = onHome ? '' : info.path;
  const [theme, setTheme] = useTheme();
  const [motionOff, setMotionOff] = useMotionToggle();
  // State-bearing aria-labels only after mount: the prerendered HTML must be
  // identical whatever the stored theme/motion preference.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  // The page's only "Get started": the hero deliberately has none, so the
  // button slides into the nav once the visitor scrolls past the hero CTA
  // row. False on the server too: every visit starts at the top of the page
  // with that row on screen. The blog pages have no "Get started" at all: a
  // reader is there for the posts, and the logo leads back to the landing.
  const [ctaShown, setCtaShown] = useState(false);

  useEffect(() => {
    if (!onHome) return undefined;
    const heroCtas = document.querySelector('.hero-ctas');
    if (!heroCtas) {
      setCtaShown(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([entry]) => setCtaShown(!entry.isIntersecting),
      // The row is already unreadable once it slides under the nav pill
      // (12px offset + 58px height) — treat that band as off-screen.
      { rootMargin: '-80px 0px 0px 0px' },
    );
    io.observe(heroCtas);
    return () => io.disconnect();
  }, [onHome]);

  return (
    <header className="nav">
      <div className="nav-inner glass">
        <a className="nav-brand" href={onHome ? '#top' : info.path}>
          <img src="/assets/cosmos-logo.png" alt="Cosmos" />
        </a>
        <nav className="nav-links">
          <a href={`${home}#features`}>{t.nav.features}</a>
          <a href={`${home}#projects`}>{t.nav.projects}</a>
          <a href={`${home}#timeline`}>{t.nav.history}</a>
          {/* The blog is in English: hreflang says so from /fr/ and /zh/.
              aria-current: "page" on the list itself, "true" (inside the
              blog) on a post. */}
          <a
            href={BLOG_PATH}
            hrefLang={locale === 'en' ? undefined : 'en'}
            aria-current={route.page === 'blog' ? 'page' : route.page === 'post' ? 'true' : undefined}
          >
            {t.nav.blog}
            {t.nav.blogInEnglish && <span className="sr-only">{t.nav.blogInEnglish}</span>}
          </a>
        </nav>
        <div className="nav-actions">
          {/* Plain links to the other prerendered pages: each language is its
              own URL, so a crawler and a bookmark both land on the right copy.
              hreflang lets assistive tech announce the target language;
              lang makes "中文" read in Chinese, not as English gibberish.
              On the blog the current language's link leads to the landing
              page, not to this one: aria-current="true" marks it current
              without claiming it is this page, and BLOG.langNote (the
              footer's copy reuses it) says where the links go. */}
          {!onHome && <span id="lang-note" hidden>{BLOG.langNote}</span>}
          <nav className="lang-switch" aria-label={t.nav.language} aria-describedby={onHome ? undefined : 'lang-note'}>
            {LOCALES.map(l => (
              <a
                key={l.code}
                href={l.path}
                hrefLang={l.lang}
                lang={l.lang}
                aria-label={l.name}
                aria-current={l.code === locale ? (onHome ? 'page' : 'true') : undefined}
              >
                {l.label}
              </a>
            ))}
          </nav>
          {/* Both icons are always in the markup and CSS picks one via
              [data-motion]/[data-theme], so the prerendered HTML matches on
              hydration whatever the stored preferences. */}
          <button
            className="icon-btn motion-toggle"
            aria-label={mounted && motionOff ? t.nav.resumeMotion : t.nav.pauseMotion}
            onClick={() => setMotionOff(!motionOff)}
          >
            <span className="icon-pause">{ICONS.pause}</span>
            <span className="icon-play">{ICONS.play}</span>
          </button>
          <button
            className="icon-btn theme-toggle"
            aria-label={mounted ? (theme === 'dark' ? t.nav.toLight : t.nav.toDark) : t.nav.toggleTheme}
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            <span className="icon-sun">{ICONS.sun}</span>
            <span className="icon-moon">{ICONS.moon}</span>
          </button>
          {/* aria-label keeps the name when ≤980px CSS hides the text span. */}
          <a className="btn btn-secondary glass" href="https://github.com/CosmosOS/Cosmos/tree/gen3" target="_blank" rel="noreferrer" aria-label={t.nav.github}>
            {ICONS.github}<span>{t.nav.github}</span>
          </a>
          {onHome && (
            <div className={`nav-cta${ctaShown ? ' is-visible' : ''}`}>
              <div className="nav-cta-inner">
                <a
                  className="btn btn-primary"
                  href="https://cosmosos.github.io/"
                  target="_blank"
                  rel="noreferrer"
                  aria-label={t.nav.getStartedLabel}
                >
                  <VortexLabel text={t.nav.getStarted} />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
