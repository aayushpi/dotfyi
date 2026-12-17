// Builds blueprint mockups as Lottie (bodymovin) JSON that draw themselves in.
//
// A "story" (see lib/mockups/*.story.mjs) is a device frame plus a list of
// views. Each view has a list of features. The animation is cut into "beats",
// one per view and one per feature, in order, and a last one that pulls back:
//
//   view 1 · feature 1 · feature 2 · view 2 · feature 1 · … · full view
//
// On a view beat the previous screen fades out and the next one is drawn in:
// every line is traced with a trim path, fills wash in behind it, greeked text
// wipes across and labels type out, sweeping from the top of the screen down.
// On a feature beat the camera zooms to the feature's box and anything drawn
// with `d.at(n, …)` for that feature is drawn in. Elements drawn inside
// `d.move(n, dx, dy, …)` slide by (dx, dy) on feature n, e.g. to swap rows.
// The last beat zooms back out to the whole of the last view.
// components/ProjectMockup.jsx plays one beat at a time, forwards or backwards.
//
// Everything is drawn in the theme's ink, so the same story renders as a
// wireframe (light) or a blueprint (dark). Run `node scripts/export-mockups.mjs`
// to write the JSON files to public/mockups for use in other Lottie tools.

export const FPS = 30;
// Frames per beat. The first view is longer: the device frame draws first.
export const TIMING = { first: 84, view: 70, feature: 56, full: 30 };
export const THEMES = {
  light: { ink: '#2c3e50', bg: '#fce2e0', hi: '#F98585', marker: '#2c3e50' },
  dark: { ink: '#fce2e0', bg: '#2c3e50', hi: '#F98585', marker: '#2c3e50' },
};

const FONTS = {
  list: [
    { fName: 'Mono', fFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', fStyle: 'Regular', ascent: 75 },
    { fName: 'Sans', fFamily: 'Inter, ui-sans-serif, system-ui, sans-serif', fStyle: 'Black', fWeight: '900', ascent: 75 },
  ],
};

// ── Lottie primitives ───────────────────────────────────────────────────────

function rgba(hex, alpha = 1) {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).concat(alpha);
}

const still = (k) => ({ a: 0, k });

// keys: [[frame, value], …] → animated property. Equal frames are dropped.
function keyed(keys) {
  const k = [];
  for (const [t, v] of keys) {
    if (k.length && t <= k[k.length - 1].t) continue;
    k.push({ t: Math.round(t * 100) / 100, s: Array.isArray(v) ? v : [v] });
  }
  if (k.length === 1) return still(k[0].s.length === 1 ? k[0].s[0] : k[0].s);
  k.forEach((kf, i) => {
    if (i < k.length - 1) {
      kf.i = { x: [0.25], y: [1] };
      kf.o = { x: [0.55], y: [0] };
    }
  });
  return { a: 1, k };
}

function transform({ p = [0, 0], a = [0, 0], s = [100, 100], r = 0, o = 100 } = {}) {
  return { ty: 'tr', p: still(p), a: still(a), s: still(s), r: still(r), o: still(o), sk: still(0), sa: still(0) };
}

const rectPath = (x, y, w, h, r = 0) => ({ ty: 'rc', d: 1, p: still([x + w / 2, y + h / 2]), s: still([w, h]), r: still(r) });
const ellipsePath = (cx, cy, rx, ry = rx) => ({ ty: 'el', d: 1, p: still([cx, cy]), s: still([rx * 2, ry * 2]) });
const linePath = (pts, closed = false) => ({
  ty: 'sh',
  d: 1,
  ks: still({ i: pts.map(() => [0, 0]), o: pts.map(() => [0, 0]), v: pts, c: closed }),
});

// Every stroke width is multiplied by this, so a width of 1 is a hairline: about
// 1 CSS px of the real apps the screens are traced from.
const LINE = 0.35;

function stroke(color, width = 1, opacity = 100, dashed = false) {
  const s = { ty: 'st', c: still(color), o: still(opacity), w: still(width * LINE), lc: 2, lj: 2, ml: 4 };
  if (dashed) {
    s.d = [
      { n: 'd', nm: 'dash', v: still(2) },
      { n: 'g', nm: 'gap', v: still(1.6) },
      { n: 'o', nm: 'offset', v: still(0) },
    ];
  }
  return s;
}
const fill = (color, opacity = 100) => ({ ty: 'fl', c: still(color), o: still(opacity), r: 1 });
const group = (items, tr) => ({ ty: 'gr', it: [...items, tr || transform()] });

function layer(ty, nm, op, extra = {}) {
  return {
    ddd: 0, ty, nm, sr: 1,
    ks: { o: still(100), r: still(0), p: still([0, 0, 0]), a: still([0, 0, 0]), s: still([100, 100, 100]) },
    ao: 0, ip: 0, op, st: 0, bm: 0,
    ...extra,
  };
}

const clampN = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// ── Draw-in animation ───────────────────────────────────────────────────────

// Frames to trace a shape of this size.
const traceTime = (w, h) => clampN(9 + (Math.abs(w) + Math.abs(h)) * 0.045, 9, 26);

// Traces the paths before it in a group from nothing to whole.
const trim = (t0, d) => ({ ty: 'tm', s: still(0), e: keyed([[0, 0], [t0, 0], [t0 + d, 100]]), o: still(0), m: 1 });

// Opacity that washes in from 0 to `to` between t0 and t0 + d.
const washIn = (t0, d, to) => keyed([[0, 0], [t0, 0], [t0 + d, to]]);

function textLayer(op, t, color, t0) {
  const l = layer(5, `text: ${t.str}`, op);
  l.ks.p = still([t.x, t.y, 0]);
  if (t.rotate) l.ks.r = still(t.rotate);
  // Types out left to right: characters inside the selector's range are
  // hidden, and the range's start sweeps from 0% to 100%.
  const d = clampN(4 + t.str.length * 1.1, 6, 22);
  l.t = {
    d: {
      k: [{
        s: {
          s: t.size, f: t.font, t: t.str,
          j: t.align === 'center' ? 2 : t.align === 'right' ? 1 : 0,
          tr: t.font === 'Mono' ? 40 : 0, lh: t.size * 1.2, ls: 0,
          fc: color.slice(0, 3),
        },
        t: 0,
      }],
    },
    p: {},
    m: { g: 1, a: still([0, 0]) },
    a: [{
      nm: 'type on',
      s: { t: 0, xe: still(0), ne: still(0), a: still(100), b: 1, rn: 0, sh: 1, r: 1, s: keyed([[0, 0], [t0, 0], [t0 + d, 100]]), e: still(100), o: still(0) },
      a: { o: still(0) },
    }],
  };
  return l;
}

// ── Drawing API used by stories ─────────────────────────────────────────────
//
// Coordinates are the story's own units (its `size`). Options shared by most
// calls: `faint` (lighter line), `hi` (coral), `dashed`.
//
// Each call records an element with its bounding box; the element's groups are
// built later, once its bucket's start frame is known, so it can be drawn in
// at its place in the sweep.

export class Draw {
  constructor(theme) {
    this.c = {
      ink: rgba(theme.ink),
      bg: rgba(theme.bg),
      hi: rgba(theme.hi),
      marker: rgba(theme.marker),
    };
    this.buckets = new Map(); // "from|until" → { from, until, els: [] }
    this.scope = { from: null, until: null, moves: [], lag: 0, layer: 0 };
    this.layers = 0;
  }

  _bucket() {
    const key = `${this.scope.from}|${this.scope.until}|${this.scope.layer}`;
    if (!this.buckets.has(key)) this.buckets.set(key, { ...this.scope, els: [] });
    return this.buckets.get(key);
  }
  // build(t0) → shape groups, top first.
  _el(bbox, build) { this._bucket().els.push({ bbox, build, moves: this.scope.moves, lag: this.scope.lag }); return this; }
  _color(name) { return this.c[name] || this.c.ink; }

  /** Draw `fn` so it is drawn in on feature `n` (0-based, within this view). */
  at(n, fn) { return this._scoped({ ...this.scope, from: n }, fn); }
  /** Draw `fn` so it disappears on feature `n`, e.g. the "before" state. */
  until(n, fn) { return this._scoped({ ...this.scope, until: n }, fn); }
  /** Slide what `fn` draws by (dx, dy) on feature `n`. */
  move(n, dx, dy, fn) { return this._scoped({ ...this.scope, moves: [...this.scope.moves, { n, dx, dy }] }, fn); }
  /** Draw `fn` above everything drawn so far, e.g. to cover part of it. */
  above(fn) { return this._scoped({ ...this.scope, layer: ++this.layers }, fn); }
  /** Start drawing what `fn` draws `frames` later than it would be. */
  later(frames, fn) { return this._scoped({ ...this.scope, lag: this.scope.lag + frames }, fn); }
  _scoped(scope, fn) {
    const prev = this.scope;
    this.scope = scope;
    fn(this);
    this.scope = prev;
    return this;
  }

  box(x, y, w, h, { r = 0, dashed = false, fill: f = false, faint = false, hi = false, width = 1 } = {}) {
    const col = hi ? this.c.hi : this.c.ink;
    return this._el([x, y, w, h], (t0) => {
      const d = traceTime(w, h);
      const out = [group([rectPath(x, y, w, h, r), trim(t0, d), stroke(col, width, faint ? 60 : 100, dashed)])];
      if (f) out.push(group([rectPath(x, y, w, h, r), { ...fill(col), o: washIn(t0 + d * 0.5, d * 0.6, hi ? 18 : 7) }]));
      return out;
    });
  }

  line(x1, y1, x2, y2, opts = {}) { return this.poly([[x1, y1], [x2, y2]], opts); }

  /** `trace`: frames to draw the line in, to draw it slowly like live data. */
  poly(pts, { faint = false, hi = false, dashed = false, width = 1, closed = false, trace } = {}) {
    const xs = pts.map((q) => q[0]);
    const ys = pts.map((q) => q[1]);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    const w = Math.max(...xs) - x;
    const h = Math.max(...ys) - y;
    return this._el([x, y, w, h], (t0) => [
      group([linePath(pts, closed), trim(t0, trace ?? traceTime(w, h)), stroke(hi ? this.c.hi : this.c.ink, width, faint ? 50 : 100, dashed)]),
    ]);
  }

  /** Greeked text. */
  bar(x, y, w, { h = 3, strong = false, hi = false } = {}) {
    return this.solid(x, y, w, h, { color: hi ? 'hi' : 'ink', opacity: hi ? 100 : strong ? 85 : 30 });
  }

  /** A filled block. Wipes in from its left edge. */
  solid(x, y, w, h, { color = 'ink', opacity = 100, r = 0 } = {}) {
    return this._el([x, y, w, h], (t0) => {
      const d = clampN(6 + w * 0.08, 6, 16);
      const wipe = {
        ...transform({ p: [x, y + h / 2], a: [x, y + h / 2] }),
        s: keyed([[0, [0, 100]], [t0, [0, 100]], [t0 + d, [100, 100]]]),
      };
      return [group([rectPath(x, y, w, h, r), fill(this._color(color), opacity)], wipe)];
    });
  }

  circle(cx, cy, r, { fill: f = null, fillOpacity = 100, faint = false, hi = false, noStroke = false, width = 1 } = {}) {
    return this._el([cx - r, cy - r, r * 2, r * 2], (t0) => {
      const d = traceTime(r * 3, r * 3);
      const out = [];
      if (!noStroke) out.push(group([ellipsePath(cx, cy, r), trim(t0, d), stroke(hi ? this.c.hi : this.c.ink, width, faint ? 60 : 100)]));
      if (f) out.push(group([ellipsePath(cx, cy, r), { ...fill(this._color(f)), o: washIn(t0 + (noStroke ? 0 : d * 0.5), 6, fillOpacity) }]));
      return out;
    });
  }

  /**
   * An audio waveform: bars centred on `cy` that bounce for about two seconds
   * once drawn in, then settle.
   */
  wave(x, cy, heights, { barW = 1.4, gap = 1.6, color = 'hi' } = {}) {
    heights.forEach((h, k) => {
      const bx = x + k * (barW + gap);
      this._el([bx, cy - h / 2, barW, h], (t0) => {
        const keys = [[0, [100, 0]], [t0, [100, 0]]];
        for (let i = 0; i < 8; i++) keys.push([t0 + 4 + i * 6, [100, 100 * (0.25 + 0.75 * (((k * 7 + i * 5) % 9) / 8))]]);
        keys.push([t0 + 54, [100, 60]]);
        const tr = { ...transform({ p: [bx, cy], a: [bx, cy] }), s: keyed(keys) };
        return [group([rectPath(bx, cy - h / 2, barW, h, barW / 2), fill(this._color(color))], tr)];
      });
    });
    return this;
  }

  /** Crossed box: image or media placeholder. */
  xbox(x, y, w, h, { r = 0, label } = {}) {
    this.box(x, y, w, h, { r });
    this._el([x, y, w, h], (t0) => [group([rectPath(x, y, w, h, r), { ...fill(this.c.ink), o: washIn(t0 + 6, 8, 5) }])]);
    this.line(x, y, x + w, y + h, { faint: true });
    this.line(x + w, y, x, y + h, { faint: true });
    if (label) this.plate(x + w / 2, y + h / 2 + 2.5, label, { align: 'center' });
    return this;
  }

  text(x, y, str, { size = 7, align = 'left', color = 'ink', font = 'Mono', rotate = 0 } = {}) {
    const s = String(str);
    const w = s.length * size * 0.62;
    const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    this._bucket().els.push({
      bbox: [left, y - size, w, size],
      text: { x, y, str: s, size, align, color, font, rotate },
      moves: this.scope.moves,
      lag: this.scope.lag,
    });
    return this;
  }

  /** Text on a page-coloured plate, so it can sit on top of lines. */
  plate(x, y, str, { size = 7, align = 'left' } = {}) {
    const w = String(str).length * size * 0.64 + 6;
    const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w + 3 : x - 3;
    this.solid(left, y - size, w, size + 4, { color: 'bg' });
    return this.text(x, y, str, { size, align });
  }

  /** Dimension line with end ticks and a centred label. */
  dim(x1, x2, y, label) {
    this.line(x1, y - 4, x1, y + 4);
    this.line(x2, y - 4, x2, y + 4);
    this.line(x1, y, x2, y);
    if (label) this.plate((x1 + x2) / 2, y + 2.5, label, { align: 'center' });
    return this;
  }
}

// ── Assembling a story ──────────────────────────────────────────────────────

/**
 * The beats of a story, in order, each with the frames it spans: it is drawn
 * in from `start` and has settled by `end`. Shared with the player component.
 */
export function storyBeats(story) {
  const beats = [];
  let t = 0;
  story.views.forEach((view, vi) => {
    const len = vi === 0 ? TIMING.first : TIMING.view;
    beats.push({ kind: 'view', vi, view, start: t, end: t + len });
    t += len;
    view.features.forEach((feature, fi) => {
      beats.push({ kind: 'feature', vi, fi, view, feature, start: t, end: t + TIMING.feature });
      t += TIMING.feature;
    });
  });
  const last = story.views.length - 1;
  beats.push({ kind: 'full', vi: last, view: story.views[last], start: t, end: t + TIMING.full });
  return beats;
}

const fadeOut = (at, d = 8) => keyed([[0, 100], [at, 100], [at + d, 0]]);

// When an element drawn inside `d.move` slides: it eases over 20 frames,
// starting 10 frames into the feature's beat.
const MOVE_AT = 10;
const MOVE_FOR = 20;

function moveKeys(moves, featureStart) {
  let at = [0, 0];
  const keys = [[0, at]];
  [...moves].sort((a, b) => featureStart(a.n) - featureStart(b.n)).forEach(({ n, dx, dy }) => {
    const f = featureStart(n) + MOVE_AT;
    keys.push([f, at]);
    at = [at[0] + dx, at[1] + dy];
    keys.push([f + MOVE_FOR, at]);
  });
  return keys;
}

// Shape and text layers for one drawing. `when(bucket)` gives the bucket's
// { start, spread, out }: elements start tracing between `start` and
// `start + spread`, top-left first, and the bucket fades on frame `out`.
// `featureStart(n)` is the first frame of feature n's beat.
function drawingLayers(d, op, size, when, featureStart = () => 0) {
  const out = [];
  for (const b of d.buckets.values()) {
    const { start, spread, out: outAt } = when(b);
    const sweep = ([x, y]) => start + spread * (0.72 * clampN(y / size.h, 0, 1) + 0.28 * clampN(x / size.w, 0, 1));
    const delay = (el) => sweep(el.bbox) + (el.lag || 0);
    const opacity = outAt == null ? still(100) : fadeOut(outAt);
    const shapes = [];
    for (const el of b.els) {
      const moves = el.moves?.length ? moveKeys(el.moves, featureStart) : null;
      if (el.text) {
        const l = textLayer(op, el.text, d._color(el.text.color), delay(el) + 4);
        l.ks.o = opacity;
        if (moves) l.ks.p = keyed(moves.map(([t, [dx, dy]]) => [t, [el.text.x + dx, el.text.y + dy, 0]]));
        out.push({ text: l });
      } else if (moves) {
        shapes.push([group(el.build(delay(el)), { ...transform(), p: keyed(moves) })]);
      } else {
        shapes.push(el.build(delay(el)));
      }
    }
    if (shapes.length) {
      // Lottie draws the first shape on top; elements were drawn bottom-up.
      const l = layer(4, `shapes ${b.from}|${b.until}`, op, { shapes: shapes.reverse().flat() });
      l.ks.o = opacity;
      out.unshift({ shapes: l });
    }
  }
  // Text above shapes, later text above earlier.
  const texts = out.filter((o) => o.text).map((o) => o.text).reverse();
  const shapeLayers = out.filter((o) => o.shapes).map((o) => o.shapes);
  return [...texts, ...shapeLayers];
}

function numberLayers(layers) {
  layers.forEach((l, i) => { l.ind = i + 1; });
  return layers;
}

// The part of the story's drawing that is shown: [x, y, w, h].
const frameOf = (story) => story.frame ?? [0, 0, story.size.w, story.size.h];

function cameraTarget(story, beat) {
  const [fx, fy, fw, fh] = frameOf(story);
  if (beat.kind !== 'feature') return { s: 100, p: [-fx, -fy] };
  const [bx, by, bw, bh] = beat.feature.box;
  // Always zoom in a little: the zoom is what points at the feature.
  const zoom = Math.max(1.25, Math.min(story.zoom ?? 1.5, (0.82 * fw) / bw, (0.82 * fh) / bh));
  // Centre the feature, but keep its top-left corner (or `marker`) in frame.
  const [mx, my] = beat.feature.marker ?? [bx, by];
  const px = clampN(Math.max(fw / 2 - zoom * (bx + bw / 2), 14 - zoom * mx), fw - zoom * (fx + fw), -zoom * fx);
  const py = clampN(Math.max(fh / 2 - zoom * (by + bh / 2), 14 - zoom * my), fh - zoom * (fy + fh), -zoom * fy);
  return { s: zoom * 100, p: [px, py] };
}

export function buildStory(story, themeName = 'light') {
  const theme = THEMES[themeName] || THEMES.light;
  const { w, h } = story.size;
  const beats = storyBeats(story);
  const op = beats[beats.length - 1].end + 1;
  const viewBeat = (vi) => beats.find((b) => b.kind === 'view' && b.vi === vi);
  const featureBeat = (vi, fi) => beats.find((b) => b.kind === 'feature' && b.vi === vi && b.fi === fi);

  const assets = [];
  const top = []; // main-comp layers, top first

  // Camera: everything below is parented to it.
  const camera = layer(3, 'camera', op);
  {
    const s = [];
    const p = [];
    let prev = cameraTarget(story, beats[0]);
    s.push([0, [prev.s, prev.s, 100]]);
    p.push([0, [...prev.p, 0]]);
    beats.forEach((b, i) => {
      if (i === 0) return;
      const next = cameraTarget(story, b);
      const settle = b.kind === 'feature' ? 20 : 16;
      s.push([b.start, [prev.s, prev.s, 100]], [b.start + settle, [next.s, next.s, 100]]);
      p.push([b.start, [...prev.p, 0]], [b.start + settle, [...next.p, 0]]);
      prev = next;
    });
    camera.ks.s = keyed(s);
    camera.ks.p = keyed(p);
  }
  const parented = (l) => { l.parent = 1; return l; };

  // Active-view indicator (e.g. the underline under the current tab).
  if (story.indicator) {
    const d = new Draw(theme);
    const pos = (vi) => story.indicator[vi];
    const k = [[0, [pos(0)[0], pos(0)[1]]]];
    const wk = [[0, [pos(0)[2], pos(0)[3]]]];
    story.views.forEach((_, vi) => {
      if (vi === 0) return;
      const f = viewBeat(vi).start;
      k.push([f + 4, [pos(vi - 1)[0], pos(vi - 1)[1]]], [f + 20, [pos(vi)[0], pos(vi)[1]]]);
      wk.push([f + 4, [pos(vi - 1)[2], pos(vi - 1)[3]]], [f + 20, [pos(vi)[2], pos(vi)[3]]]);
    });
    const rect = { ty: 'rc', d: 1, p: keyed(k), s: keyed(wk), r: still(1) };
    const l = layer(4, 'indicator', op, { shapes: [group([rect, fill(d.c.hi)])] });
    l.ks.o = washIn(22, 8, 100);
    top.push(parented(l));
  }

  // Views: each is a precomp, drawn in on its beat and faded out on the next
  // view's.
  story.views.forEach((view, vi) => {
    const d = new Draw(theme);
    view.draw(d);
    const vb = viewBeat(vi);
    const when = (b) => {
      const fb = b.from == null ? null : featureBeat(vi, b.from);
      const start = fb ? fb.start + 10 : vb.start + (vi === 0 ? 14 : 8);
      const spread = fb ? 8 : 34;
      const out = b.until == null ? null : featureBeat(vi, b.until).start + 6;
      return { start, spread, out };
    };
    const id = `view_${vi}`;
    const featureStart = (n) => featureBeat(vi, n).start;
    assets.push({ id, layers: numberLayers(drawingLayers(d, op, story.size, when, featureStart)) });
    const next = vi + 1 < story.views.length ? viewBeat(vi + 1).start : null;
    const l = layer(0, `view: ${view.title}`, op, { refId: id, w, h });
    l.ip = vb.start;
    if (next != null) {
      l.op = next + 12;
      l.ks.o = fadeOut(next, 10);
      l.ks.p = keyed([[0, [0, 0, 0]], [next, [0, 0, 0]], [next + 10, [-12, 0, 0]]]);
    }
    top.push(parented(l));
  });

  // Device frame and other chrome that stays put: drawn first, at the start.
  {
    const d = new Draw(theme);
    story.chrome(d);
    drawingLayers(d, op, story.size, () => ({ start: 0, spread: 16, out: null })).forEach((l) => top.push(parented(l)));
  }

  return {
    v: '5.7.4',
    fr: FPS,
    ip: 0,
    op,
    w: frameOf(story)[2],
    h: frameOf(story)[3],
    nm: story.name,
    ddd: 0,
    assets,
    fonts: FONTS,
    layers: numberLayers([camera, ...top]),
    markers: beats.map((b) => ({
      tm: b.start,
      cm: b.kind === 'view' ? b.view.title : b.kind === 'full' ? 'Full view' : `${b.view.title}: ${b.feature.title}`,
      dr: b.end - b.start,
    })),
  };
}
