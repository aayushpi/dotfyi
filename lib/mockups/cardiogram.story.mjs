// Cardiogram: F1 race companion on an iPad in landscape.
//
// To add a feature, add an entry to a view's `features`:
//   { title, note, box: [x, y, width, height] }
// `box` is in this story's units (400 × 290) and is what the camera zooms to.
// Anything that should only appear on that feature goes in `d.at(n, …)` in the
// view's draw function, where n is the feature's position in the list.

const TABS = ['TIMING', 'TRACK MAP', 'GAP', 'TELEMETRY', 'STRATEGY', 'RACE CONTROL'];
const TAB_SIZE = 6;
const CHAR = TAB_SIZE * 0.64;
const tabX = [];
TABS.reduce((x, t) => { tabX.push(x); return x + t.length * CHAR + 12; }, 58);
const tabIndicator = (i) => [tabX[i] + (TABS[i].length * CHAR) / 2, 52.5, TABS[i].length * CHAR + 4, 2];

function series(x0, x1, ys) {
  const step = (x1 - x0) / (ys.length - 1);
  return ys.map((y, i) => [x0 + i * step, y]);
}

function panelTitle(d, x, y, label) {
  d.circle(x + 2, y - 2, 1.8, { fill: 'ink', noStroke: true });
  d.text(x + 8, y, label, { size: 6 });
}

// ── View 1: timing ──────────────────────────────────────────────────────────
function drawTiming(d) {
  d.box(38, 60, 324, 14, { fill: true });
  d.solid(43, 64, 6, 6, { color: 'hi' });
  d.text(54, 69.5, 'GREEN FLAG', { size: 6 });
  d.bar(100, 65.5, 60);
  d.bar(300, 65.5, 54);

  for (let i = 0; i < 10; i++) {
    const y = 82 + i * 17;
    if (i) d.line(38, y, 218, y, { faint: true });
    d.text(47, y + 11, i + 1, { size: 6.5, align: 'center' });
    d.bar(58, y + 7, 26, { strong: true });
    d.circle(98, y + 8.5, 4);
    d.bar(110, y + 7, 14);
    d.bar(132, y + 7, 22);
    d.bar(160, y + 7, 20);
    for (let s = 0; s < 3; s++) {
      d.solid(190 + s * 8, y + 6.5, 6, 4, { opacity: (i + s) % 3 === 0 ? 85 : 18 });
    }
  }

  d.box(228, 82, 134, 170, { r: 2 });
  panelTitle(d, 236, 94, 'LAP-TIME ANALYSIS');
  d.line(240, 106, 240, 236, { faint: true });
  d.line(240, 236, 354, 236, { faint: true });
  [130, 160, 190, 220].forEach((y) => d.line(240, y, 354, y, { faint: true, dashed: true }));
  d.poly(series(244, 352, [150, 142, 156, 138, 146, 132, 140, 128]), { faint: true });
  d.poly(series(244, 352, [190, 176, 184, 170, 178, 168, 160, 166]), { faint: true });
  d.poly(series(244, 352, [214, 200, 206, 188, 196, 180, 186, 172]), { hi: true, width: 2 });
  d.at(2, () => {
    d.poly(series(244, 352, [208, 205, 201, 197, 192, 187, 182, 178]), { hi: true, dashed: true });
    d.text(352, 116, '5-LAP AVG', { size: 5.5, align: 'right', color: 'hi' });
  });
}

// ── View 2: pit stop simulator ──────────────────────────────────────────────
const ROW = (i) => 112 + i * 15;
const MOVER = 2; // the car we simulate a stop for
const DROPS_TO = 7;
const widths = [26, 18, 30, 22, 24, 16, 28, 20, 24];

function projectedOrder(pitting) {
  const order = widths.map((_, i) => i);
  if (!pitting) return order;
  order.splice(MOVER, 1);
  order.splice(DROPS_TO, 0, MOVER);
  return order;
}

function drawPitSim(d) {
  panelTitle(d, 38, 68, 'PIT STOP SIMULATOR');

  d.text(38, 85, 'PIT ALL', { size: 5.5 });
  [['PIT', 22], ['VSC PIT', 34], ['SC PIT', 30]].reduce((x, [label, w]) => {
    d.box(x, 78, w, 10, { r: 2 });
    d.text(x + w / 2, 85, label, { size: 5.5, align: 'center' });
    return x + w + 4;
  }, 70);
  d.text(206, 85, 'PIT TIME', { size: 5.5 });
  [['+22s', 30], ['+13s', 30], ['+11s', 30]].reduce((x, [label, w]) => {
    d.box(x, 78, w, 10, { r: 5, dashed: true });
    d.text(x + w / 2, 85, label, { size: 5.5, align: 'center' });
    return x + w + 4;
  }, 246);

  d.text(38, 104, 'LIVE RACE PACE', { size: 6 });
  d.text(236, 104, 'PROJECTED ORDER', { size: 6 });

  widths.forEach((w, i) => {
    const y = ROW(i);
    if (i) d.line(38, y - 1, 186, y - 1, { faint: true });
    d.text(44, y + 8, i + 1, { size: 6, align: 'center' });
    d.bar(52, y + 4, w * 0.6, { strong: true });
    d.bar(52, y + 9, w);
    d.bar(92, y + 5.5, 14);
    d.bar(112, y + 5.5, 16);
    [0, 1, 2].forEach((b) => d.box(136 + b * 16, y + 3, 13, 8, { r: 1.5, faint: true }));
  });
  d.at(0, () => {
    d.solid(38, ROW(MOVER) - 1, 148, 14, { color: 'hi', opacity: 18 });
    d.solid(136, ROW(MOVER) + 3, 13, 8, { color: 'hi', r: 1.5 });
  });

  const drawRight = (pitting) => {
    projectedOrder(pitting).forEach((driver, j) => {
      const y = ROW(j);
      const moved = pitting && driver === MOVER;
      d.text(242, y + 8, j + 1, { size: 6, align: 'center' });
      d.bar(250, y + 4, widths[driver] * 0.6, { strong: !moved, hi: moved });
      d.bar(250, y + 9, widths[driver], { hi: moved });
      if (pitting && j !== driver) {
        d.text(360, y + 8, moved ? `-${DROPS_TO - MOVER}` : '+1', { size: 6, align: 'right', color: moved ? 'hi' : 'ink' });
      }
      const from = ROW(driver) + 7;
      d.line(188, from, 232, y + 7, { hi: moved, faint: !moved, width: moved ? 1.5 : 1 });
    });
  };
  d.until(1, () => drawRight(false));
  d.at(1, () => drawRight(true));
  d.at(1, () => {
    d.text(300, y8(DROPS_TO), 'CLEAR AIR', { size: 5, color: 'hi' });
  });

  d.at(2, () => {
    d.solid(246, 78, 30, 10, { color: 'hi', opacity: 35, r: 5 });
    d.solid(232, 89.5, 58, 9, { color: 'bg', r: 2 });
    d.box(232, 89.5, 58, 9, { r: 2, hi: true });
    d.text(238, 96.2, '−', { size: 6.5 });
    d.text(261, 96.2, '+24s', { size: 5.5, align: 'center' });
    d.text(284, 96.2, '+', { size: 6.5, align: 'right' });
  });
}
const y8 = (j) => ROW(j) + 8;

// ── View 3: race control and team radio ─────────────────────────────────────
const MESSAGES = [
  ['L34', 64, false], ['L33', 96, true], ['L31', 80, false], ['L28', 110, false],
  ['L27', 70, true], ['L22', 92, false], ['L19', 60, false], ['L15', 84, false],
];

function drawRaceControl(d) {
  d.box(38, 60, 324, 26, { r: 2 });
  panelTitle(d, 44, 70, 'TRACK-WIDE FLAGS');
  [0, 1, 2, 3, 4].forEach((i) => d.box(46 + i * 13, 74, 9, 7, { r: 1, fill: i === 0 }));
  [0, 1, 2, 3, 4, 5].forEach((i) => {
    d.box(140 + i * 37, 70, 32, 10, { r: 5 });
    d.bar(146 + i * 37, 73.5, 20, { strong: i % 2 === 0 });
  });
  d.at(2, () => {
    d.solid(72, 74, 9, 7, { color: 'hi', r: 1 });
    d.solid(140 + 37, 70, 32, 10, { color: 'hi', opacity: 40, r: 5 });
  });

  d.box(38, 92, 200, 160, { r: 2 });
  panelTitle(d, 44, 104, 'RACE CONTROL');
  const log = (offset) => MESSAGES.slice(0, offset ? 7 : 8).forEach(([lap, w, flag], i) => {
    const y = 110 + (i + offset) * 17;
    d.line(44, y, 232, y, { faint: true });
    d.box(46, y + 5, 7, 7, { r: 1, fill: flag });
    d.text(60, y + 11, lap, { size: 6 });
    d.bar(80, y + 7, w + 30);
  });
  d.until(0, () => log(0));
  d.at(0, () => {
    log(1);
    d.solid(44, 110.5, 188, 16.5, { color: 'hi', opacity: 15 });
    d.solid(46, 115, 7, 7, { color: 'hi', r: 1 });
    d.text(60, 121, 'L35', { size: 6 });
    d.bar(80, 117, 120, { strong: true });
  });

  d.box(244, 92, 118, 96, { r: 2 });
  panelTitle(d, 250, 104, 'TEAM RADIO');
  [0, 1, 2, 3].forEach((i) => {
    const y = 112 + i * 19;
    d.circle(256, y + 7, 5);
    d.poly([[254.5, y + 4.5], [258.5, y + 7], [254.5, y + 9.5]], { closed: true });
    d.bar(266, y + 3.5, 18, { strong: true });
    d.bar(266, y + 9, 30);
    d.bar(336, y + 6, 18);
  });
  d.at(1, () => {
    d.circle(256, 119, 5, { fill: 'hi', hi: true });
    [3, 6, 4, 8, 5, 7, 3, 6, 4].forEach((h, k) => d.solid(300 + k * 4, 119 - h / 2, 2, h, { color: 'hi' }));
  });

  d.box(244, 194, 118, 58, { r: 2 });
  panelTitle(d, 250, 206, 'OVERTAKES');
  [0, 1].forEach((i) => {
    const y = 214 + i * 16;
    d.bar(252, y + 4, 22, { strong: true });
    d.poly([[282, y + 5.5], [300, y + 5.5]]);
    d.poly([[296, y + 2.5], [300, y + 5.5], [296, y + 8.5]]);
    d.bar(308, y + 4, 22);
  });
}

export const cardiogram = {
  id: 'cardiogram',
  name: 'Cardiogram',
  label: 'Sheet 01 · Cardiogram',
  meta: 'iPad · landscape',
  // The last step: the whole of the last view, and how to get the app.
  full: {
    title: 'Try it on race day',
    note: 'It runs in the browser. Open it on an iPad in landscape, next to the TV.',
    cta: 'Open car-diogram.vercel.app',
  },
  size: { w: 400, h: 290 },
  frame: [12, 16, 376, 272], // the part of `size` that is shown
  indicator: [tabIndicator(0), tabIndicator(4), tabIndicator(5)],
  chrome(d) {
    d.box(20, 24, 360, 256, { r: 14 });
    d.box(30, 34, 340, 236, { r: 4 });
    d.box(38, 40, 10, 10, { r: 2 });
    TABS.forEach((t, i) => d.text(tabX[i], 47.5, t, { size: TAB_SIZE }));
    d.line(30, 54, 370, 54, { faint: true });
  },
  views: [
    {
      title: 'Timing',
      summary: 'The main view: a live timing tower beside lap-time analysis, like the broadcast graphics but on a second screen.',
      draw: drawTiming,
      features: [
        { title: 'Race status', note: 'The banner follows the flag (green, yellow, safety car, red, chequered), the lap and the latest race-control message.', box: [38, 60, 324, 14] },
        { title: 'Timing tower', note: 'Every car’s tyre and its age, stint length, last lap, gap to the car ahead and to the leader, and sector times.', box: [38, 80, 182, 172] },
        { title: 'Lap-time analysis', note: 'Compare drivers over a 5, 6, 7 or 10 lap window, with rolling averages.', box: [228, 82, 134, 170] },
      ],
    },
    {
      title: 'Pit stop simulator',
      summary: 'What happens if a car pits now? Tap a stop and see where it rejoins.',
      draw: drawPitSim,
      features: [
        { title: 'Simulate a stop', note: 'Tap a normal, VSC or safety-car stop on any car. “Pit all” stops the whole field so you can compare.', box: [38, 140, 150, 16] },
        { title: 'Projected order', note: 'The right column re-sorts with the pit loss added. Lines show who moves, and gaps over five seconds are flagged as clear air.', box: [186, 108, 178, 140] },
        { title: 'Pit loss per circuit', note: 'Pit-loss times start from the circuit’s defaults and can be tuned by hand.', box: [204, 76, 158, 26] },
      ],
    },
    {
      title: 'Race control & team radio',
      summary: 'The race-control feed, team radio and overtakes, all in one place.',
      draw: drawRaceControl,
      features: [
        { title: 'Race-control log', note: 'Every message, newest first, with its flag colour and lap.', box: [38, 92, 200, 160] },
        { title: 'Team radio', note: 'Team radio clips play right in the app.', box: [244, 92, 118, 96] },
        { title: 'Track-wide flags', note: 'Track-wide flags and the drivers they apply to, as they happen.', box: [38, 60, 324, 26] },
      ],
    },
  ],
};
