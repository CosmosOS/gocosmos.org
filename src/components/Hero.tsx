import { useEffect, useRef, useState } from 'react';
import type * as AsciinemaPlayer from 'asciinema-player';
import 'asciinema-player/dist/bundle/asciinema-player.css';
import { ICONS } from '../icons';
import { motionOff, subscribeMotion } from '../hooks/useMotion';
import { useI18n } from '../i18n';
import { BLOG_PATH } from '../blog/posts';

/** Shown until the GitHub API answers (and if it never does). */
const FALLBACK_VERSION = 'v3.0.79';

export function Hero() {
  const { t, locale } = useI18n();
  const playerRef = useRef<HTMLDivElement>(null);
  const [version, setVersion] = useState(FALLBACK_VERSION);

  useEffect(() => {
    let cancelled = false;
    // The repo also hosts Gen2 releases (UserKit_*) and a rolling tools-latest
    // tag, so scan the list for the newest vX.Y.Z tag instead of /latest.
    fetch('https://api.github.com/repos/CosmosOS/Cosmos/releases?per_page=30')
      .then(r => (r.ok ? r.json() : null) as Promise<{ tag_name?: string }[] | null>)
      .then(releases => {
        const tag = releases?.find(rel => /^v\d/.test(rel.tag_name ?? ''))?.tag_name;
        if (!cancelled && tag) setVersion(tag);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const node = playerRef.current;
    if (!node) return undefined;
    let player: ReturnType<typeof AsciinemaPlayer.create> | undefined;
    let observer: IntersectionObserver | undefined;
    let cancelled = false;
    let timer = 0;
    let started = false;
    let inView = false;
    let userPaused = false; // paused via the player's own keyboard bindings
    let wantPlaying = false; // what this component last asked of the player
    let isPlaying = false;
    let onTermClick: ((e: MouseEvent) => void) | undefined;
    let onTermKeyDown: ((e: KeyboardEvent) => void) | undefined;

    // play()/pause() reject forever once the cast fails to load — keep the
    // control calls from spamming unhandled-rejection errors.
    const quiet = (p?: Promise<unknown>) => { p?.catch(() => {}); };
    const play = () => { wantPlaying = true; quiet(player?.play()); };
    const pause = () => { wantPlaying = false; quiet(player?.pause()); };

    // Also stop the loop while the tab is in the background.
    const onVisibility = () => {
      if (!started) return;
      if (document.hidden) pause();
      else if (inView && !userPaused) play();
    };
    document.addEventListener('visibilitychange', onVisibility);

    // The player sizes its type to fill the width by measuring glyphs at
    // creation time and never re-measures on font swap — so wait for the mono
    // webfont (with a timeout fallback) before creating it. The player module
    // itself is dynamically imported (it can't run during prerendering and
    // this keeps it out of the main bundle); the fetch overlaps the font wait.
    const fontsReady = 'fonts' in document
      ? Promise.all([document.fonts.load("14px 'JetBrains Mono'"), document.fonts.ready]).catch(() => undefined)
      : Promise.resolve(undefined);
    const fallback = new Promise(resolve => { timer = window.setTimeout(resolve, 1500); });

    Promise.all([import('asciinema-player'), Promise.race([fontsReady, fallback])]).then(([{ create }]) => {
      if (cancelled) return;
      player = create('/assets/cosmos-build-run.cast', node, {
        cols: 100,
        rows: 20,
        preload: true,
        // With motion off the cast never autostarts (the start overlay stays
        // visible instead — see styles.css) and a manual play runs once.
        loop: !motionOff(),
        controls: 'auto',
        theme: 'cosmos',
        terminalFontFamily: "'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, Consolas, monospace",
        terminalLineHeight: 1.5,
        poster: 'npt:0.3',
      });
      // A pause we didn't ask for is the user's (space, the control bar, or a
      // click on the terminal) — never auto-resume over it.
      player.addEventListener('pause', () => { isPlaying = false; if (wantPlaying) userPaused = true; });
      player.addEventListener('play', () => { isPlaying = true; userPaused = false; });
      // Click on the terminal toggles playback, so a visitor can freeze the
      // boot log and seek around with the control bar. Pausing goes through
      // the player directly (not pause()) so wantPlaying stays true and the
      // pause listener above attributes it to the user. Control-bar clicks
      // keep their own meaning.
      onTermClick = e => {
        if (!player || (e.target as HTMLElement).closest('.ap-control-bar')) return;
        if (isPlaying) {
          quiet(player.pause());
        } else {
          started = true;
          play();
        }
      };
      node.addEventListener('click', onTermClick);
      // ←/→ step one line instead of the player's hardwired 5s jump. step()
      // isn't on the public API, so forward the arrows to the player's own
      // ,/. frame-step bindings (the cast is generated one-line-per-event by
      // compress-cast.py, so one step = one line). Stepping is a no-op while
      // playing, so a first press during playback pauses instead. Shift+←/→
      // keep the native coarse jump.
      onTermKeyDown = e => {
        if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        e.stopPropagation();
        const target = e.target as HTMLElement;
        const step = () => target.dispatchEvent(
          new KeyboardEvent('keydown', { key: e.key === 'ArrowLeft' ? ',' : '.', bubbles: true }),
        );
        if (isPlaying) quiet(player?.pause().then(step));
        else step();
      };
      node.addEventListener('keydown', onTermKeyDown, true);
      // Start once the terminal is fully on screen. Geometry comes from each
      // entry, so late player resizing can't skew the decision; if the terminal
      // is taller than the viewport, settle for the largest reachable share.
      // After the first start the same observer pauses the loop whenever the
      // terminal leaves the viewport — otherwise it animates its DOM forever
      // while the visitor scrolls the rest of the page.
      observer = new IntersectionObserver(
        entries => {
          for (const entry of entries) {
            if (!started) {
              // No autostart under reduced motion / the pause toggle; the
              // visitor starts playback themselves (overlay or click).
              if (motionOff()) continue;
              const height = entry.boundingClientRect.height || 1;
              const viewport = entry.rootBounds?.height ?? window.innerHeight;
              // Compare vertical visibility only: on phones the player sits
              // in a horizontal scroller that clips it sideways, capping
              // intersectionRatio below any sane threshold forever. The cap
              // drops to 0.85 when clipped so a 5%-step threshold is always
              // crossed near the requirement (callbacks only fire on ratio
              // steps, and the reachable ratio range shrinks with the clip).
              const clipped = entry.intersectionRect.width < entry.boundingClientRect.width - 1;
              const needed = Math.min(clipped ? 0.85 : 0.95, (viewport * 0.9) / height);
              const verticalShare = entry.intersectionRect.height / height;
              if (verticalShare >= needed) {
                started = true;
                inView = true;
                play();
              }
            } else {
              inView = entry.intersectionRatio > 0;
              if (!inView) pause();
              else if (!document.hidden && !userPaused) play();
            }
          }
        },
        { threshold: Array.from({ length: 21 }, (_, i) => i * 0.05) },
      );
      observer.observe(node);
    });

    // Flipping the nav toggle to "off" mid-playback pauses like a user pause
    // (wantPlaying stays true, so the pause listener attributes it to the
    // user and the viewport observer won't auto-resume it).
    const unsubMotion = subscribeMotion(() => {
      if (motionOff() && isPlaying) quiet(player?.pause());
    });

    return () => {
      cancelled = true;
      unsubMotion();
      document.removeEventListener('visibilitychange', onVisibility);
      if (onTermClick) node.removeEventListener('click', onTermClick);
      if (onTermKeyDown) node.removeEventListener('keydown', onTermKeyDown, true);
      window.clearTimeout(timer);
      observer?.disconnect();
      player?.dispose();
    };
  }, []);

  return (
    <section className="hero" id="top">
      <div className="hero-glow" aria-hidden="true" />
      <div className="hero-inner">
        <div className="hero-eyebrow glass">
          <span className="gen-pill glass">GEN3</span>
          <span>{t.hero.release} · {version}</span>
        </div>
        <h1 className="hero-title">
          {t.hero.titleBefore}<span className="hero-accent glass">{t.hero.titleAccent}</span>{t.hero.titleAfter}<br />
          {t.hero.titleLine2}<br />
          {t.hero.titleLine3}
        </h1>
        <p className="hero-sub">{t.hero.sub}</p>
        <div className="hero-ctas">
          <a className="btn btn-secondary btn-lg glass" href="https://chat.gocosmos.org/" target="_blank" rel="noreferrer">
            {ICONS.msg}<span>{t.hero.join}</span>
          </a>
          <a className="btn btn-secondary btn-lg glass" href="https://github.com/CosmosOS/Cosmos/tree/gen3" target="_blank" rel="noreferrer">
            {ICONS.github}<span>{t.hero.star}</span>
          </a>
          {/* The blog is a page of this site: same tab, unlike its two
              neighbours. It is in English, which hreflang and the link's
              name say from /fr/ and /zh/, as the top bar's link does. The
              name is an aria-label here, not a hidden span: in a flex
              button Chrome puts a space before one ("博客 （英文）"). */}
          <a
            className="btn btn-secondary btn-lg glass"
            href={BLOG_PATH}
            hrefLang={locale === 'en' ? undefined : 'en'}
            aria-label={t.nav.blogInEnglish ? `${t.nav.blog}${t.nav.blogInEnglish}` : undefined}
          >
            {ICONS.newspaper}<span>{t.nav.blog}</span>
          </a>
        </div>
      </div>

      <div className="container">
        {/* The label lives on the scroller (a real region — labels are
            ignored on the unroled player div), which is also focusable so
            arrow keys can scroll it where it clips (≤720px / high zoom). */}
        <div
          className="term-scroll"
          role="region"
          tabIndex={0}
          aria-label={t.hero.recording}
        >
          <div className="term-player" ref={playerRef} />
        </div>
      </div>
    </section>
  );
}
