import { useEffect, useMemo, useRef, useState } from 'react';
import { BEAT, buildStory, storyBeats } from '../lib/mockups/lottie.mjs';

const HIGHLIGHT = '#F98585';
const MARKER_INK = '#2c3e50';
const WIDE = 1024; // Tailwind's lg: the text column sits beside the drawing

// An editorial, scroll-driven mockup. The steps scroll in the text column
// while a large Lottie drawing (built from `story`, see lib/mockups/lottie.mjs)
// stays on screen and bleeds off the page's edges:
//
// - wide screens: it fills the space right of the column and runs off the
//   right edge (and the top or bottom, depending on the view);
// - narrow screens: it fills a band at the top and runs off both sides.
//
// The page moves the drawing, not the Lottie file: on each feature it glides
// and scales so that feature sits beside the text describing it.

const fade = (...layers) => {
  const image = layers.join(', ');
  return { maskImage: image, WebkitMaskImage: image, maskComposite: 'intersect', WebkitMaskComposite: 'source-in' };
};
const EDGE_FADE_WIDE = fade(
  'linear-gradient(to right, transparent 0, #000 64px)',
  'linear-gradient(to bottom, #000 calc(100% - 110px), transparent calc(100% - 56px))',
);
const EDGE_FADE_NARROW = fade('linear-gradient(to bottom, #000 calc(100% - 64px), transparent calc(100% - 30px))');

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const lerp = (a, b, t) => a + (b - a) * t;

// Where the drawing's area sits (relative to the story's own box) and how big
// the drawing is drawn before any zoom.
function measure(root, story) {
  const rect = root.getBoundingClientRect();
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const aspect = story.size.w / story.size.h;
  if (vw >= WIDE) {
    const gutter = Math.max(32, vw * 0.04);
    const region = { left: rect.width + gutter, top: 0, width: vw - rect.right - gutter, height: vh };
    let w = region.width * 1.12;
    let h = w / aspect;
    if (h > vh * 0.86) { h = vh * 0.86; w = h * aspect; }
    return { wide: true, vh, region, stage: { w, h } };
  }
  const region = { left: -rect.left, top: 0, width: vw, height: Math.round(vh * 0.46) };
  let w = vw * 1.18;
  let h = w / aspect;
  if (h > region.height * 0.96) { h = region.height * 0.96; w = h * aspect; }
  return { wide: false, vh, region, stage: { w, h } };
}

// The drawing's position and scale for one beat.
function framing(layout, story, beat) {
  const { region, stage, wide } = layout;
  if (beat.kind === 'view') {
    // Each view gets its own crop, the way a magazine reframes a picture.
    const odd = beat.vi % 2 === 1;
    const s = odd ? 1.1 : 1;
    const x = wide ? (odd ? -stage.w * 0.04 : 0) : (region.width - stage.w * s) / 2;
    const y = wide
      ? odd ? region.height - stage.h * s * 0.9 : (region.height - stage.h * s) / 2
      : (region.height - stage.h * s) / 2;
    return { x, y, s };
  }
  const k = stage.w / story.size.w;
  const [bx, by, bw, bh] = beat.feature.box;
  const s = clamp(Math.min((region.width * 0.72) / (bw * k), (region.height * 0.62) / (bh * k)), 1, 1.8);
  const tx = wide ? region.width * 0.46 : region.width / 2;
  const ty = region.height / 2;
  let x = tx - s * k * (bx + bw / 2);
  const y = ty - s * k * (by + bh / 2);
  // Keep the drawing running off the right edge (and the left, on phones).
  x = Math.max(x, region.width - stage.w * s);
  if (!wide) x = Math.min(x, 0);
  return { x, y, s };
}

export default function ScrollMockup({ story }) {
  const beats = useMemo(() => storyBeats(story), [story]);
  const viewStarts = useMemo(() => beats.flatMap((b, i) => (b.kind === 'view' ? [i] : [])), [beats]);
  const rootRef = useRef(null);
  const drawingRef = useRef(null);
  const regionRef = useRef(null);
  const mountRef = useRef(null);
  const stepRefs = useRef([]);
  const animRef = useRef(null);
  const frameRef = useRef(0);
  const layoutRef = useRef(null);
  const [layout, setLayout] = useState(null);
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
    if (!theme || !layout) return undefined;
    let anim;
    let cancelled = false;
    import('lottie-web/build/player/lottie_svg').then(({ default: lottie }) => {
      if (cancelled || !mountRef.current) return;
      anim = lottie.loadAnimation({
        container: mountRef.current,
        renderer: 'svg',
        loop: false,
        autoplay: false,
        animationData: buildStory(story, theme, { camera: false }),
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
    // The drawing only needs rebuilding when the theme changes, not on resize.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story, theme, layout != null]);

  // Scroll position → Lottie frame and the drawing's place on the page.
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = null;

    const update = () => {
      raf = null;
      const l = layoutRef.current;
      if (!l || !rootRef.current) return;
      const line = l.wide ? l.vh * 0.5 : l.region.height + (l.vh - l.region.height) * 0.35;
      let pos = 0;
      stepRefs.current.forEach((el, i) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        if (line >= r.top) pos = i + Math.min(1, (line - r.top) / r.height);
      });
      const index = Math.min(beats.length - 1, Math.floor(pos));

      // Same timing as the Lottie beats: each step's change happens between
      // 10% and 62% of the way through it.
      const into = reduce.matches ? 1 : ease(clamp((pos - index - 0.1) / 0.52, 0, 1));
      const frame = reduce.matches ? (pos <= 0 ? 0 : (index + 0.99) * BEAT) : Math.min(pos, beats.length) * BEAT;
      frameRef.current = frame;
      animRef.current?.goToAndStop(frame, true);

      let from = framing(l, story, beats[Math.max(0, index - 1)]);
      let to = framing(l, story, beats[index]);
      let t = index === 0 ? 1 : into;
      // Past the last step, pull back to the whole screen before it scrolls away.
      const outro = clamp((pos - (beats.length - 0.3)) / 0.3, 0, 1);
      if (outro > 0) {
        from = to;
        to = framing(l, story, beats[viewStarts[viewStarts.length - 1]]);
        t = reduce.matches ? 1 : ease(outro);
      }
      if (drawingRef.current) {
        drawingRef.current.style.transform =
          `translate(${lerp(from.x, to.x, t)}px, ${lerp(from.y, to.y, t)}px) scale(${lerp(from.s, to.s, t)})`;
      }
      // As the story's end scrolls up, let the drawing fade so the next
      // story's page takes over instead of cutting across it.
      if (regionRef.current) {
        const bottom = rootRef.current.getBoundingClientRect().bottom;
        const [start, end] = l.wide ? [l.vh * 0.7, l.vh * 0.25] : [l.region.height * 1.5, l.region.height * 0.5];
        const exit = reduce.matches ? (bottom > end ? 1 : 0) : clamp((bottom - end) / (start - end), 0, 1);
        regionRef.current.style.opacity = exit;
      }
      setActive(index);
    };

    const remeasure = () => {
      if (!rootRef.current) return;
      layoutRef.current = measure(rootRef.current, story);
      setLayout(layoutRef.current);
      update();
    };
    const onScroll = () => {
      if (raf == null) raf = requestAnimationFrame(update);
    };

    remeasure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', remeasure);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', remeasure);
      if (raf != null) cancelAnimationFrame(raf);
    };
  }, [beats, story, viewStarts]);

  const activeView = beats[active].vi;
  const goToView = (vi) => {
    const el = stepRefs.current[viewStarts[vi]];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  };

  const wide = layout?.wide ?? true;
  const region = layout?.region;

  return (
    <div ref={rootRef} className="relative mt-6">
      {/* The drawing's layer: sticks for the length of the story and takes no
          space of its own (the negative margin), so the steps scroll past it. */}
      <div
        className="sticky top-0 z-10 pointer-events-none"
        style={{ height: '100vh', marginBottom: '-100vh' }}
      >
        {region && (
          <div
            ref={regionRef}
            className="absolute bg-bg"
            style={{
              left: region.left,
              top: region.top,
              width: region.width,
              height: region.height,
              // On wide screens the next story's page slides over the last one;
              // a soft top edge keeps that from reading as a hard cut.
              ...(wide ? fade('linear-gradient(to bottom, transparent 0, #000 72px)') : {}),
            }}
          >
            {/* Soft edges where the drawing meets the text column and the caption. */}
            <div className="absolute inset-0 overflow-hidden" style={wide ? EDGE_FADE_WIDE : EDGE_FADE_NARROW}>
              {/* No will-change here: the SVG has to redraw sharp at each scale. */}
              <div
                ref={drawingRef}
                className="absolute left-0 top-0 text-ink"
                style={{ width: layout.stage.w, height: layout.stage.h, transformOrigin: '0 0' }}
              >
                <div ref={mountRef} aria-hidden="true" className="w-full h-full" />
              </div>
            </div>

            <div
              className={`absolute bottom-0 pointer-events-auto flex flex-wrap items-center gap-x-4 gap-y-1 py-2 font-mono text-[11px] leading-4 uppercase tracking-[0.08em] ${
                wide ? 'left-0 pr-4 pb-6' : 'left-6 pr-3'
              }`}
            >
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
        )}
      </div>

      <ol
        className="list-none p-0 m-0"
        style={wide ? { paddingTop: '22vh', paddingBottom: '38vh' } : { paddingTop: region ? region.height + 8 : '46vh', paddingBottom: '20vh' }}
      >
        {beats.map((b, i) => (
          <li
            key={i}
            ref={(el) => { stepRefs.current[i] = el; }}
            className={`flex flex-col justify-center py-6 transition-opacity duration-300 motion-reduce:transition-none ${
              wide ? 'min-h-[56vh]' : 'min-h-[34vh]'
            } ${i === active ? 'opacity-100' : 'opacity-40'}`}
          >
            {b.kind === 'view' ? (
              <div>
                <p className="m-0 mb-1 font-mono text-[11px] uppercase tracking-[0.08em]">
                  View {b.vi + 1} of {story.views.length}
                </p>
                <h4 className="font-serif font-black text-2xl leading-8 text-ink m-0 mb-2">{b.view.title}</h4>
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
