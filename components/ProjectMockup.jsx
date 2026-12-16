import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildStory, storyBeats } from '../lib/mockups/lottie.mjs';

const HIGHLIGHT = '#F98585';
const MARKER_INK = '#2c3e50';
const WIDE = 1024; // Tailwind's lg: the drawing sits beside the text column
const BACK_SPEED = 2.2; // stepping back un-draws faster than drawing in

// A blueprint mockup of a project that draws itself in, one step at a time.
// The steps are the story's views and their features (lib/mockups/*.story.mjs);
// the previous/next buttons and the left/right arrow keys move between them.
// The last step pulls back to the whole screen and links to the app (`href`).
//
// On wide screens the drawing sits beside the text column, as large as the
// screen allows, and runs off the right edge of the page. On narrow screens it
// runs edge to edge under the project's description.

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// The arrow keys go to the mockup that has focus, or else to the one most in
// view, so you can step through one while reading without clicking it first.
const mounted = new Map(); // root element → visible ratio

function measure(root, story) {
  const rect = root.getBoundingClientRect();
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const [, , fw, fh] = story.frame ?? [0, 0, story.size.w, story.size.h];
  const aspect = fw / fh;
  if (vw >= WIDE) {
    const item = root.closest('[data-project]') || root;
    const top = item.getBoundingClientRect().top - rect.top + 12;
    const gutter = Math.max(32, vw * 0.04);
    let h = Math.min(vh * 0.74, 660);
    let w = h * aspect;
    let shown = w * 0.9; // the rest runs off the page
    const room = vw - rect.right - gutter;
    if (shown > room) {
      shown = room;
      w = shown / 0.9;
      h = w / aspect;
    }
    return { wide: true, top, left: vw - rect.left - shown, shown, w, h };
  }
  const w = vw * 1.1;
  return { wide: false, left: -rect.left, shown: vw, w, h: w / aspect };
}

export default function ProjectMockup({ story, href }) {
  const beats = useMemo(() => storyBeats(story), [story]);
  const rootRef = useRef(null);
  const mountRef = useRef(null);
  const animRef = useRef(null);
  const frameRef = useRef(0);
  const rafRef = useRef(null);
  const startedRef = useRef(false);
  const stepRef = useRef(0);
  const [step, setStep] = useState(0);
  const [pressed, setPressed] = useState(null); // 'left' | 'right' while an arrow key presses its keycap
  const pressTimer = useRef(null);
  const [layout, setLayout] = useState(null);
  const [theme, setTheme] = useState(null);

  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const show = useCallback((frame) => {
    frameRef.current = frame;
    animRef.current?.goToAndStop(frame, true);
  }, []);

  // Play the timeline from one frame to another, forwards or backwards.
  const play = useCallback((from, to, speed = 1) => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (reduced() || !animRef.current) {
      show(to);
      return;
    }
    const dir = Math.sign(to - from);
    let frame = from;
    let last = performance.now();
    show(frame);
    const tick = (now) => {
      frame += dir * ((now - last) / 1000) * 30 * speed;
      last = now;
      if ((dir > 0 && frame >= to) || (dir < 0 && frame <= to) || dir === 0) {
        show(to);
        rafRef.current = null;
        return;
      }
      show(frame);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [show]);

  const rest = useCallback((i) => beats[i].end - 1, [beats]);

  const goTo = useCallback((next) => {
    const cur = stepRef.current;
    if (next < 0 || next >= beats.length || next === cur) return;
    startedRef.current = true;
    stepRef.current = next;
    setStep(next);
    // Draw the next step in, or un-draw this one. Never more than one step's
    // worth: after quick presses, skip ahead to the step being asked for.
    if (next === cur + 1) play(Math.max(frameRef.current, beats[next].start), rest(next));
    else if (next === cur - 1) play(Math.min(frameRef.current, beats[cur].end - 1), rest(next), BACK_SPEED);
    else play(beats[next].start, rest(next)); // jump: draw the step from its start
  }, [beats, play, rest]);

  const goToRef = useRef(goTo);
  goToRef.current = goTo;

  // Follow the site's light/dark class on <html>.
  useEffect(() => {
    const read = () => setTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light');
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  // Size and place the drawing.
  useEffect(() => {
    const remeasure = () => rootRef.current && setLayout(measure(rootRef.current, story));
    remeasure();
    const observer = new ResizeObserver(remeasure);
    observer.observe(document.documentElement);
    if (rootRef.current) observer.observe(rootRef.current);
    return () => observer.disconnect();
  }, [story]);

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
      anim.addEventListener('DOMLoaded', () => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
        show(startedRef.current ? rest(stepRef.current) : 0);
        if (!startedRef.current && (mounted.get(rootRef.current) || 0) >= 0.35) {
          startedRef.current = true;
          play(0, rest(0));
        }
      });
    });
    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      anim?.destroy();
      animRef.current = null;
    };
  }, [story, theme, show, play, rest]);

  // Draw the first view in when the mockup comes into view, and track how much
  // of it is visible for the arrow keys.
  useEffect(() => {
    const root = rootRef.current;
    mounted.set(root, 0);
    const observer = new IntersectionObserver(
      ([entry]) => {
        mounted.set(root, entry.intersectionRatio);
        if (entry.intersectionRatio >= 0.35 && !startedRef.current && animRef.current) {
          startedRef.current = true;
          play(0, rest(0));
        }
      },
      { threshold: [0, 0.2, 0.35, 0.5, 0.75, 1] },
    );
    observer.observe(root);
    return () => {
      observer.disconnect();
      mounted.delete(root);
    };
  }, [play, rest]);

  // Left and right arrow keys.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const active = document.activeElement;
      if (active && (active.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName))) return;
      const root = rootRef.current;
      let mine = root.contains(active);
      if (!mine && ![...mounted.keys()].some((r) => r.contains(active))) {
        // Nothing focused in any mockup: the one most in view takes the keys.
        let best = null;
        let ratio = 0.3;
        for (const [r, v] of mounted) if (v > ratio) { best = r; ratio = v; }
        mine = best === root;
      }
      if (!mine) return;
      e.preventDefault();
      goToRef.current(stepRef.current + (e.key === 'ArrowRight' ? 1 : -1));
      // Press the matching key on screen.
      setPressed(e.key === 'ArrowRight' ? 'right' : 'left');
      clearTimeout(pressTimer.current);
      pressTimer.current = setTimeout(() => setPressed(null), 140);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      clearTimeout(pressTimer.current);
    };
  }, []);

  const beat = beats[step];
  const showShot = beat.kind === 'full';
  // Where the screenshot sits: its box in the story's units, scaled to the
  // drawing as drawn.
  const shot = useMemo(() => {
    if (!story.screenshot || !layout) return null;
    const [fx, fy, fw] = story.frame ?? [0, 0, story.size.w, story.size.h];
    const k = layout.w / fw;
    const [x, y, w, h] = story.screenshot.box;
    const r = (story.screenshot.radius ?? [0, 0, 0, 0]).map((v) => `${v * k}px`).join(' ');
    return {
      src: story.screenshot.src,
      alt: story.screenshot.alt,
      style: { left: (x - fx) * k, top: (y - fy) * k, width: w * k, height: h * k, borderRadius: r },
    };
  }, [story, layout]);
  const wide = layout?.wide ?? true;
  const figureStyle = layout
    ? wide
      ? { position: 'absolute', top: layout.top, left: layout.left, width: layout.shown, height: layout.h }
      : { position: 'relative', marginLeft: layout.left, width: layout.shown, height: layout.h }
    : { position: 'absolute', visibility: 'hidden' };

  return (
    <div
      ref={rootRef}
      role="group"
      aria-roledescription="carousel"
      aria-label={`${story.name} mockup`}
      className="relative mt-4"
      style={layout?.wide ? { minHeight: Math.max(0, layout.h + layout.top - 4) } : undefined}
    >
      <div
        className="overflow-hidden bg-bg z-10 pointer-events-none"
        style={{
          ...figureStyle,
          // Soft edge where the drawing meets the text column.
          ...(wide
            ? { maskImage: 'linear-gradient(to right, transparent 0, #000 40px)', WebkitMaskImage: 'linear-gradient(to right, transparent 0, #000 40px)' }
            : {}),
        }}
      >
        <div
          className="absolute top-0"
          style={{ width: layout?.w, height: layout?.h, left: wide ? 0 : -(layout ? (layout.w - layout.shown) / 2 : 0) }}
        >
          <div ref={mountRef} aria-hidden="true" className="absolute inset-0 text-ink" />
          {shot && (
            // The real app, laid exactly over its drawing once the last step has
            // zoomed back out to the whole screen.
            <img
              src={shot.src}
              alt={shot.alt}
              aria-hidden={!showShot}
              loading="lazy"
              decoding="async"
              className="absolute max-w-none motion-safe:transition-opacity motion-safe:duration-700"
              style={{
                ...shot.style,
                opacity: showShot ? 1 : 0,
                transitionDelay: showShot ? '650ms' : '0ms',
              }}
            />
          )}
        </div>
      </div>

      <div className={wide ? '' : 'mt-4'}>
        <p className="m-0 mb-2 font-mono text-[11px] leading-4 uppercase tracking-[0.08em]">
          {story.label} · {beat.kind === 'full' ? (story.screenshot ? 'The real thing' : 'Full view') : `View ${beat.vi + 1} of ${story.views.length}`}
        </p>
        <div aria-live="polite" className="min-h-[8.5rem]">
          {beat.kind === 'view' && (
            <>
              <h4 className="font-serif font-black text-2xl leading-8 text-ink m-0 mb-2">{beat.view.title}</h4>
              <p className="m-0">{beat.view.summary}</p>
            </>
          )}
          {beat.kind === 'full' && (
            <>
              <h4 className="font-serif font-black text-2xl leading-8 text-ink m-0 mb-2">{story.full.title}</h4>
              <p className="m-0 mb-3">{story.full.note}</p>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-sans font-black text-lg leading-7"
              >
                {story.full.cta} <span aria-hidden="true">↗</span>
              </a>
            </>
          )}
          {beat.kind === 'feature' && (
            <div className="grid grid-cols-[20px_1fr] gap-2.5 items-start">
              <span
                aria-hidden="true"
                className="mt-[3px] w-[18px] h-[18px] rounded-full flex items-center justify-center font-mono text-[10px] font-semibold"
                style={{ background: HIGHLIGHT, color: MARKER_INK }}
              >
                {beat.fi + 1}
              </span>
              <div>
                <p className="m-0 mb-0.5 font-mono text-[11px] leading-4 uppercase tracking-[0.08em]">{beat.view.title}</p>
                <h5 className="font-sans font-black text-base leading-6 text-ink m-0 mb-1">{beat.feature.title}</h5>
                <p className="m-0 text-[16px] leading-[1.5]">{beat.feature.note}</p>
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center gap-2">
          <KeyCap label="Previous step" pressed={pressed === 'left'} disabled={step === 0} onClick={() => goTo(step - 1)}>←</KeyCap>
          <KeyCap label="Next step" pressed={pressed === 'right'} disabled={step === beats.length - 1} onClick={() => goTo(step + 1)}>→</KeyCap>
        </div>
      </div>
    </div>
  );
}

// A keyboard key: the arrow keys press it too.
function KeyCap({ label, pressed, disabled, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      data-pressed={pressed || undefined}
      className="group relative w-12 h-11 p-0 bg-transparent border-none cursor-pointer disabled:cursor-default disabled:opacity-35"
    >
      {/* The key's side, then its top, which sinks when pressed. */}
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 top-[3px] rounded-[7px] bg-ink" />
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 bottom-[3px] rounded-[7px] border border-ink bg-bg text-ink font-sans text-[19px] leading-none flex items-center justify-center transition-transform duration-75 group-active:translate-y-[3px] group-data-[pressed]:translate-y-[3px] group-disabled:translate-y-0"
      >
        {children}
      </span>
    </button>
  );
}
