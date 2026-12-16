import { useEffect, useMemo, useRef, useState } from 'react';
import { BEAT, buildStory, storyBeats } from '../lib/mockups/lottie.mjs';

const HIGHLIGHT = '#F98585';
const MARKER_INK = '#2c3e50';

// A blueprint mockup that plays as you scroll. The drawing sticks to the top
// of the screen while the steps underneath scroll past; each step is one beat
// of the Lottie animation built from `story` (see lib/mockups/lottie.mjs).
export default function ScrollMockup({ story }) {
  const beats = useMemo(() => storyBeats(story), [story]);
  const viewStarts = useMemo(() => beats.flatMap((b, i) => (b.kind === 'view' ? [i] : [])), [beats]);
  const mountRef = useRef(null);
  const stageRef = useRef(null);
  const stepRefs = useRef([]);
  const animRef = useRef(null);
  const frameRef = useRef(0);
  const [active, setActive] = useState(0);
  const [theme, setTheme] = useState(null);

  // Follow the site's light/dark class on <html>.
  useEffect(() => {
    const read = () => setTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light');
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  // (Re)build the animation for the current theme.
  useEffect(() => {
    if (!theme) return undefined;
    let anim;
    let cancelled = false;
    import('lottie-web/build/player/lottie_svg').then(({ default: lottie }) => {
      if (cancelled || !mountRef.current) return;
      anim = lottie.loadAnimation({
        container: mountRef.current,
        renderer: 'svg',
        loop: false,
        autoplay: false,
        animationData: buildStory(story, theme),
        rendererSettings: { preserveAspectRatio: 'xMidYMid meet' },
      });
      animRef.current = anim;
      anim.addEventListener('DOMLoaded', () => anim.goToAndStop(frameRef.current, true));
    });
    return () => {
      cancelled = true;
      anim?.destroy();
      animRef.current = null;
    };
  }, [story, theme]);

  // Scroll position → frame. The "reading line" sits a little below the
  // drawing; the step crossing it is the active one.
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = null;
    const update = () => {
      raf = null;
      const stage = stageRef.current;
      if (!stage) return;
      const stageBottom = stage.getBoundingClientRect().bottom;
      const line = stageBottom + (window.innerHeight - stageBottom) * 0.35;
      let pos = 0;
      stepRefs.current.forEach((el, i) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        if (line >= r.top) pos = i + Math.min(1, (line - r.top) / r.height);
      });
      const index = Math.min(beats.length - 1, Math.floor(pos));
      // With reduced motion, jump straight to each step's finished state.
      const frame = reduce.matches
        ? pos <= 0 ? 0 : (index + 0.99) * BEAT
        : Math.min(pos, beats.length) * BEAT;
      frameRef.current = frame;
      animRef.current?.goToAndStop(frame, true);
      setActive(index);
    };
    const onScroll = () => {
      if (raf == null) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf != null) cancelAnimationFrame(raf);
    };
  }, [beats]);

  const activeView = beats[active].vi;
  const goToView = (vi) => {
    const el = stepRefs.current[viewStarts[vi]];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  };

  return (
    <div className="relative mt-3">
      <div ref={stageRef} className="sticky top-0 z-10 bg-bg pt-3 pb-2">
        {/* Capped at about half the screen's height, so the steps stay in view. */}
        <div
          className="blueprint-grid border border-border-subtle rounded-sm text-ink"
          style={{ maxWidth: `calc(52vh * ${story.size.w / story.size.h})` }}
        >
          <div
            ref={mountRef}
            aria-hidden="true"
            style={{ aspectRatio: `${story.size.w} / ${story.size.h}` }}
          />
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-border-subtle px-3 py-1.5 font-mono text-[11px] leading-4 uppercase tracking-[0.08em]">
            <span className="whitespace-nowrap">{story.label}</span>
            <nav aria-label={`${story.name} views`} className="flex gap-1">
              {story.views.map((view, vi) => (
                <button
                  key={view.title}
                  type="button"
                  onClick={() => goToView(vi)}
                  aria-current={vi === activeView ? 'step' : undefined}
                  title={view.title}
                  className={`min-w-[24px] h-6 px-1.5 rounded-sm border font-mono text-[11px] cursor-pointer ${
                    vi === activeView ? 'border-ink bg-ink text-bg' : 'border-border-subtle bg-transparent text-ink'
                  }`}
                >
                  <span className="sr-only">{view.title}, view </span>
                  {String(vi + 1).padStart(2, '0')}
                </button>
              ))}
            </nav>
          </div>
        </div>
      </div>

      <ol className="list-none p-0 m-0">
        {beats.map((b, i) => (
          <li
            key={i}
            ref={(el) => { stepRefs.current[i] = el; }}
            className={`min-h-[36vh] flex flex-col justify-center py-6 transition-opacity duration-300 motion-reduce:transition-none ${
              i === active ? 'opacity-100' : 'opacity-40'
            }`}
          >
            {b.kind === 'view' ? (
              <div>
                <p className="m-0 mb-1 font-mono text-[11px] uppercase tracking-[0.08em]">
                  View {b.vi + 1} of {story.views.length}
                </p>
                <h4 className="font-serif font-black text-xl leading-7 text-ink m-0 mb-2">{b.view.title}</h4>
                <p className="m-0">{b.view.summary}</p>
              </div>
            ) : (
              <div className="grid grid-cols-[20px_1fr] gap-2.5 items-start">
                <span
                  aria-hidden="true"
                  className="mt-[3px] w-[18px] h-[18px] rounded-full flex items-center justify-center font-mono text-[10px] font-semibold"
                  style={{ background: HIGHLIGHT, color: MARKER_INK }}
                >
                  {b.fi + 1}
                </span>
                <div>
                  <h5 className="font-sans font-black text-base leading-6 text-ink m-0 mb-1">{b.feature.title}</h5>
                  <p className="m-0 text-[16px] leading-[1.5]">{b.feature.note}</p>
                </div>
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
