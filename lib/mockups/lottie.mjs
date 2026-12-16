// Builds scroll-driven blueprint mockups as Lottie (bodymovin) JSON.
//
// A "story" (see lib/mockups/*.story.mjs) is a device frame plus a list of
// views. Each view has a list of features. The animation is cut into equal
// "beats", one per view and one per feature, in reading order:
//
//   view 1 · feature 1 · feature 2 · view 2 · feature 1 · …
//
// On a view beat the previous screen slides out and the next one slides in.
// On a feature beat the camera zooms to the feature's box, a coral numbered
// marker pops in, and anything drawn with `d.at(n, …)` for that feature
// appears. Scroll position picks the frame (components/ScrollMockup.jsx).
//
// Everything is drawn in the theme's ink, so the same story renders as a
// wireframe (light) or a blueprint (dark). Run `node scripts/export-mockups.mjs`
// to write the JSON files to public/mockups for use in other Lottie tools.

export const FPS = 30;
export const BEAT = 30; // frames per beat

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

function stroke(color, width = 1, opacity = 100, dashed = false) {
  const s = { ty: 'st', c: still(color), o: still(opacity), w: still(width), lc: 2, lj: 2, ml: 4 };
  if (dashed) {
    s.d = [
      { n: 'd', nm: 'dash', v: still(3) },
      { n: 'g', nm: 'gap', v: still(3) },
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

function textLayer(op, t, color) {
  const l = layer(5, `text: ${t.str}`, op);
  l.ks.p = still([t.x, t.y, 0]);
  if (t.rotate) l.ks.r = still(t.rotate);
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
    a: [],
  };
  return l;
}

// ── Drawing API used by stories ─────────────────────────────────────────────
//
// Coordinates are the story's own units (its `size`). Options shared by most
// calls: `faint` (lighter line), `hi` (coral), `dashed`.

export class Draw {
  constructor(theme) {
    this.c = {
      ink: rgba(theme.ink),
      bg: rgba(theme.bg),
      hi: rgba(theme.hi),
      marker: rgba(theme.marker),
    };
    this.buckets = new Map(); // "from|until" → { from, until, shapes: [], texts: [] }
    this.scope = { from: null, until: null };
  }

  _bucket() {
    const key = `${this.scope.from}|${this.scope.until}`;
    if (!this.buckets.has(key)) this.buckets.set(key, { ...this.scope, shapes: [], texts: [] });
    return this.buckets.get(key);
  }
  _shape(g) { this._bucket().shapes.push(g); return this; }
  _color(name) { return this.c[name] || this.c.ink; }

  /** Draw `fn` so it appears on feature `n` (0-based, within this view). */
  at(n, fn) { return this._scoped({ from: n, until: this.scope.until }, fn); }
  /** Draw `fn` so it disappears on feature `n`, e.g. the "before" state. */
  until(n, fn) { return this._scoped({ from: this.scope.from, until: n }, fn); }
  _scoped(scope, fn) {
    const prev = this.scope;
    this.scope = scope;
    fn(this);
    this.scope = prev;
    return this;
  }

  box(x, y, w, h, { r = 0, dashed = false, fill: f = false, faint = false, hi = false, width = 1 } = {}) {
    const items = [rectPath(x, y, w, h, r)];
    if (f) items.push(fill(hi ? this.c.hi : this.c.ink, hi ? 18 : 7));
    items.push(stroke(hi ? this.c.hi : this.c.ink, width, faint ? 45 : 100, dashed));
    return this._shape(group(items));
  }

  line(x1, y1, x2, y2, opts = {}) { return this.poly([[x1, y1], [x2, y2]], opts); }

  poly(pts, { faint = false, hi = false, dashed = false, width = 1, closed = false } = {}) {
    return this._shape(group([linePath(pts, closed), stroke(hi ? this.c.hi : this.c.ink, width, faint ? 35 : 100, dashed)]));
  }

  /** Greeked text. */
  bar(x, y, w, { h = 3, strong = false, hi = false } = {}) {
    return this.solid(x, y, w, h, { color: hi ? 'hi' : 'ink', opacity: hi ? 100 : strong ? 85 : 30 });
  }

  solid(x, y, w, h, { color = 'ink', opacity = 100, r = 0 } = {}) {
    return this._shape(group([rectPath(x, y, w, h, r), fill(this._color(color), opacity)]));
  }

  circle(cx, cy, r, { fill: f = null, fillOpacity = 100, faint = false, hi = false, noStroke = false, width = 1 } = {}) {
    const items = [ellipsePath(cx, cy, r)];
    if (f) items.push(fill(this._color(f), fillOpacity));
    if (!noStroke) items.push(stroke(hi ? this.c.hi : this.c.ink, width, faint ? 45 : 100));
    return this._shape(group(items));
  }

  /** Crossed box: image or media placeholder. */
  xbox(x, y, w, h, { r = 0, label } = {}) {
    this._shape(group([rectPath(x, y, w, h, r), fill(this.c.ink, 5), stroke(this.c.ink, 1)]));
    this.line(x, y, x + w, y + h, { faint: true });
    this.line(x + w, y, x, y + h, { faint: true });
    if (label) this.plate(x + w / 2, y + h / 2 + 2.5, label, { align: 'center' });
    return this;
  }

  text(x, y, str, { size = 7, align = 'left', color = 'ink', font = 'Mono', rotate = 0 } = {}) {
    this._bucket().texts.push({ x, y, str: String(str), size, align, color, font, rotate });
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

/** The beats of a story, in scroll order. Shared with the scroll component. */
export function storyBeats(story) {
  const beats = [];
  story.views.forEach((view, vi) => {
    beats.push({ kind: 'view', vi, view });
    view.features.forEach((feature, fi) => beats.push({ kind: 'feature', vi, fi, view, feature }));
  });
  return beats;
}

// Opacity track: fades in on frame `inAt` (null = visible from the start) and
// out on frame `outAt` (null = never).
function fadeKeys(inAt, outAt, inFrom = 0.15, inTo = 0.5) {
  const k = [];
  if (inAt == null || inAt <= 0) k.push([0, 100]);
  else k.push([0, 0], [inAt + inFrom * BEAT, 0], [inAt + inTo * BEAT, 100]);
  if (outAt != null) k.push([outAt, 100], [outAt + 0.3 * BEAT, 0]);
  return k;
}

function drawingLayers(d, op, frameOf) {
  const out = [];
  for (const b of d.buckets.values()) {
    const fade = keyed(fadeKeys(b.from == null ? null : frameOf(b.from), b.until == null ? null : frameOf(b.until)));
    if (b.shapes.length) {
      const l = layer(4, `shapes ${b.from}|${b.until}`, op, { shapes: [...b.shapes].reverse() });
      l.ks.o = fade;
      out.push(l);
    }
    for (const t of b.texts) {
      const l = textLayer(op, t, d._color(t.color));
      l.ks.o = fade;
      out.push(l);
    }
  }
  // Lottie draws the first layer on top; we drew bottom-up.
  return out.reverse();
}

function numberLayers(layers) {
  layers.forEach((l, i) => { l.ind = i + 1; });
  return layers;
}

function cameraTarget(story, beat) {
  const { w, h } = story.size;
  if (beat.kind === 'view') return { s: 100, p: [0, 0] };
  const [bx, by, bw, bh] = beat.feature.box;
  const zoom = Math.max(1, Math.min(story.zoom ?? 1.5, (0.82 * w) / bw, (0.82 * h) / bh));
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const px = clamp(w / 2 - zoom * (bx + bw / 2), w - w * zoom, 0);
  const py = clamp(h / 2 - zoom * (by + bh / 2), h - h * zoom, 0);
  return { s: zoom * 100, p: [px, py] };
}

// `camera: false` leaves out the zoom to each feature, for players that move
// the whole drawing themselves (components/ScrollMockup does, on the page).
export function buildStory(story, themeName = 'light', { camera: zoom = true } = {}) {
  const theme = THEMES[themeName] || THEMES.light;
  const { w, h } = story.size;
  const beats = storyBeats(story);
  const op = beats.length * BEAT + 1;
  const beatFrame = (i) => i * BEAT;
  const viewBeat = (vi) => beats.findIndex((b) => b.kind === 'view' && b.vi === vi);
  const featureBeat = (vi, fi) => beats.findIndex((b) => b.kind === 'feature' && b.vi === vi && b.fi === fi);

  const assets = [];
  const top = []; // main-comp layers, top first

  // Camera: everything below is parented to it.
  const camera = layer(3, 'camera', op);
  camera.ind = 1;
  {
    const s = [];
    const p = [];
    let prev = cameraTarget(story, beats[0]);
    s.push([0, [prev.s, prev.s, 100]]);
    p.push([0, [...prev.p, 0]]);
    beats.forEach((b, i) => {
      if (i === 0) return;
      const next = cameraTarget(story, b);
      s.push([beatFrame(i) + 0.1 * BEAT, [prev.s, prev.s, 100]], [beatFrame(i) + 0.62 * BEAT, [next.s, next.s, 100]]);
      p.push([beatFrame(i) + 0.1 * BEAT, [...prev.p, 0]], [beatFrame(i) + 0.62 * BEAT, [...next.p, 0]]);
      prev = next;
    });
    if (zoom) {
      camera.ks.s = keyed(s);
      camera.ks.p = keyed(p);
    }
  }
  const parented = (l) => { l.parent = 1; return l; };

  // Feature markers: dashed coral outline + numbered marker, one beat each.
  beats.forEach((b, i) => {
    if (b.kind !== 'feature') return;
    const [x, y, bw, bh] = b.feature.box;
    const d = new Draw(theme);
    const mx = b.feature.marker?.[0] ?? x;
    const my = b.feature.marker?.[1] ?? y;
    const outline = group([rectPath(x - 2, y - 2, bw + 4, bh + 4, 3), fill(d.c.hi, 10), stroke(d.c.hi, 1.5, 100, true)]);
    const pop = {
      ...transform({ p: [mx, my], a: [mx, my] }),
      s: keyed([[0, [40, 40]], [beatFrame(i) + 0.3 * BEAT, [40, 40]], [beatFrame(i) + 0.6 * BEAT, [100, 100]]]),
    };
    const marker = group([ellipsePath(mx, my, 7), fill(d.c.hi), stroke(d.c.marker, 1)], pop);
    const fade = keyed(fadeKeys(beatFrame(i), i + 1 < beats.length ? beatFrame(i + 1) : null, 0.2, 0.55));
    const shapes = layer(4, `feature ${b.vi}.${b.fi}`, op, { shapes: [marker, outline] });
    shapes.ks.o = fade;
    const num = textLayer(op, { x: mx, y: my + 2.6, str: String(b.fi + 1), size: 7.5, align: 'center', font: 'Mono' }, d.c.marker);
    num.ks.o = fade;
    top.push(parented(num), parented(shapes));
  });

  // Active-view indicator (e.g. the underline under the current tab).
  if (story.indicator) {
    const d = new Draw(theme);
    const pos = (vi) => story.indicator[vi];
    const k = [[0, [pos(0)[0], pos(0)[1]]]];
    const wk = [[0, [pos(0)[2], pos(0)[3]]]];
    story.views.forEach((_, vi) => {
      if (vi === 0) return;
      const f = beatFrame(viewBeat(vi));
      k.push([f + 0.1 * BEAT, [pos(vi - 1)[0], pos(vi - 1)[1]]], [f + 0.55 * BEAT, [pos(vi)[0], pos(vi)[1]]]);
      wk.push([f + 0.1 * BEAT, [pos(vi - 1)[2], pos(vi - 1)[3]]], [f + 0.55 * BEAT, [pos(vi)[2], pos(vi)[3]]]);
    });
    const rect = { ty: 'rc', d: 1, p: keyed(k), s: keyed(wk), r: still(1) };
    top.push(parented(layer(4, 'indicator', op, { shapes: [group([rect, fill(d.c.hi)])] })));
  }

  // Views: each is a precomp that slides and fades in on its beat.
  story.views.forEach((view, vi) => {
    const d = new Draw(theme);
    view.draw(d);
    const frameOf = (fi) => beatFrame(featureBeat(vi, fi));
    const id = `view_${vi}`;
    assets.push({ id, layers: numberLayers(drawingLayers(d, op, frameOf)) });
    const inAt = vi === 0 ? null : beatFrame(viewBeat(vi));
    const outAt = vi + 1 < story.views.length ? beatFrame(viewBeat(vi + 1)) : null;
    const l = layer(0, `view: ${view.title}`, op, { refId: id, w, h });
    l.ks.o = keyed(fadeKeys(inAt, outAt, 0.2, 0.6));
    const slide = [];
    if (inAt == null) slide.push([0, [0, 0, 0]]);
    else slide.push([0, [16, 0, 0]], [inAt + 0.2 * BEAT, [16, 0, 0]], [inAt + 0.6 * BEAT, [0, 0, 0]]);
    if (outAt != null) slide.push([outAt, [0, 0, 0]], [outAt + 0.3 * BEAT, [-16, 0, 0]]);
    l.ks.p = keyed(slide);
    top.push(parented(l));
  });

  // Device frame and other chrome that stays put across views.
  {
    const d = new Draw(theme);
    story.chrome(d);
    drawingLayers(d, op, () => 0).forEach((l) => top.push(parented(l)));
  }

  return {
    v: '5.7.4',
    fr: FPS,
    ip: 0,
    op,
    w,
    h,
    nm: story.name,
    ddd: 0,
    assets,
    fonts: FONTS,
    layers: numberLayers([camera, ...top]),
    markers: beats.map((b, i) => ({
      tm: beatFrame(i),
      cm: b.kind === 'view' ? b.view.title : `${b.view.title}: ${b.feature.title}`,
      dr: BEAT,
    })),
  };
}
