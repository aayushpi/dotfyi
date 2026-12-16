// Cardiogram: F1 race companion on an iPad in landscape.
//
// To add a feature, add an entry to a view's `features`:
//   { title, note, box: [x, y, width, height] }
// `box` is in this story's units (400 × 290) and is what the camera zooms to.
// Anything that should only appear on that feature goes in `d.at(n, …)` in the
// view's draw function, where n is the feature's position in the list.

// The screen is traced from the real app at 1180 × 820 CSS px (an 11" iPad in
// landscape), so the last step's screenshot lines up with the drawing.
const K = 340 / 1180;
const X = (x) => 30 + x * K;
const Y = (y) => 34 + y * K;
const R = (x, y, w, h) => [X(x), Y(y), w * K, h * K];

// [label, label x, label width, button x, button width], in CSS px.
const TABS = [
  ['TIMING', 107.2, 49.8, 69, 104],
  ['TRACK MAP', 214.2, 81.3, 177, 134.4],
  ['GAP TO LEADER', 354.5, 107.3, 315.5, 162.3],
  ['TELEMETRY', 518.4, 80.8, 481.7, 133.5],
  ['STRATEGY', 657.4, 72, 619.2, 126.2],
  ['RACE CONTROL', 786.9, 106.1, 749.4, 159.6],
];
const TAB_SIZE = 3.9;
const tabIndicator = (i) => [X(TABS[i][1] + TABS[i][2] / 2), Y(66), TABS[i][2] * K, 1.2];

function tabIcon(d, i, x, y) {
  // x, y: the icon's centre, in story units.
  if (i === 0) d.box(x - 1.6, y - 1.6, 3.2, 3.2, { r: 0.4 });
  if (i === 1) d.circle(x, y, 1.7);
  if (i === 2) [-1.4, 0, 1.4].forEach((k) => d.circle(x + k, y - k, 0.35, { fill: 'ink', noStroke: true }));
  if (i === 3) d.poly([[x - 1.8, y + 0.8], [x - 0.6, y - 1.2], [x + 0.6, y + 1.2], [x + 1.8, y - 0.8]]);
  if (i === 4) d.box(x - 1.6, y - 1.6, 3.2, 3.2, { r: 0.4 });
  if (i === 5) d.poly([[x - 1.2, y + 1.8], [x - 1.2, y - 1.8], [x + 1.6, y - 0.9], [x - 1.2, y]]);
}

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
// Traced from the real Race Control tab, paused on lap 35 of a replay.

function panel(d, x, y, w, h, label, count) {
  d.box(...R(x, y, w, h), { r: 14 * K });
  d.circle(X(x + 20.5), Y(y + 20), 3.5 * K, { fill: 'ink', noStroke: true });
  d.text(X(x + 32), Y(y + 24), label, { size: 4.2 });
  if (count) d.text(X(x + w - 17), Y(y + 24), count, { size: 3.6, align: 'right' });
}

function replayBar(d) {
  d.box(...R(12, 90, 1156, 56), { r: 14 * K });
  d.circle(X(46), Y(118), 19 * K);
  d.poly([[X(42), Y(111)], [X(52), Y(118)], [X(42), Y(125)]], { closed: true });
  d.box(...R(81, 105, 26, 26), { r: 7 * K });
  d.box(...R(163, 105, 26, 26), { r: 7 * K });
  d.text(X(135), Y(111), 'LAP', { size: 2.6, align: 'center' });
  d.text(X(135), Y(131), '35', { size: 5.2, align: 'center', font: 'Sans' });
  d.box(...R(205, 105.5, 71.7, 25), { r: 12.5 * K });
  d.circle(X(218.5), Y(118), 3 * K, { fill: 'ink', noStroke: true });
  d.text(X(229), Y(122.5), '54:24', { size: 3.8 });
  d.bar(X(289), Y(105.5), 40 * K, { h: 2.4 });
  // The lap ruler: a tick per lap, with the laps run so far filled in.
  d.solid(X(289), Y(126), 543 * K, 4 * K, { opacity: 18, r: 2 * K });
  d.solid(X(289), Y(126), 453 * K, 4 * K, { opacity: 85, r: 2 * K });
  for (let lap = 0; lap < 55; lap++) {
    const x = X(504.5 + lap * 6.25);
    const big = lap === 0 || (lap + 1) % 10 === 0;
    d.line(x, Y(big ? 115 : 118), x, Y(124), { faint: !big });
  }
  d.circle(X(742), Y(128), 7 * K, { fill: 'hi', hi: true });
  d.text(X(853), Y(122.5), '118:55 / 145:57', { size: 3.5 });
  d.box(...R(973.3, 102, 179.7, 32), { r: 10 * K });
  ['1×', '2×', '4×', '6×', '12×'].forEach((t, i) => {
    const [bx, bw] = [[977.3, 31.5], [1008.8, 33.5], [1042.3, 34], [1076.3, 33.7], [1110, 39]][i];
    if (i === 3) d.solid(...R(bx, 106, bw, 24), { r: 7 * K });
    d.text(X(bx + bw / 2), Y(122), t, { size: 3, align: 'center', color: i === 3 ? 'bg' : 'ink' });
  });
}

const DRIVERS = [
  ['VER', 27, 59.5], ['NOR', 92.5, 61.4], ['RUS', 159.9, 59.8], ['ANT', 225.7, 61.3], ['PIA', 292.9, 55.8],
  ['GAS', 354.7, 60.5], ['HAM', 421.2, 64], ['LEC', 491.2, 58.4], ['COL', 555.5, 60.2], ['SAI', 621.7, 55.7],
  ['BEA', 683.3, 59.5], ['HUL', 748.8, 59.8], ['BOR', 814.7, 60.3], ['CAM', 881, 63.6], ['ALO', 950.6, 59.9],
  ['STR', 1016.5, 59], ['BOT', 1081.5, 60.1],
  ['LAW', 27, 62.4], ['HAD', 95.4, 61.7], ['LIN', 163.1, 55], ['PER', 224.1, 58.4], ['ALB', 288.5, 59],
];

function notifyPanel(d) {
  d.box(...R(12, 158, 1156, 116), { r: 14 * K });
  d.circle(X(32.5), Y(184), 3.5 * K, { fill: 'ink', noStroke: true });
  d.text(X(44), Y(188), 'NOTIFY ME ABOUT', { size: 4.2 });
  d.box(...R(1004.5, 171, 146.5, 26), { r: 13 * K });
  d.circle(X(1019.5), Y(184), 4 * K, { fill: 'ink', noStroke: true });
  d.text(X(1030), Y(188), '⚑ Track-wide flags', { size: 3.3, font: 'Sans' });
  DRIVERS.forEach(([code, x, w], i) => {
    const y = i < 17 ? 205 : 237;
    d.box(...R(x, y, w, 26), { r: 13 * K, faint: true });
    d.circle(X(x + 15), Y(y + 13), 4 * K, { fill: 'ink', noStroke: true, fillOpacity: 60 });
    d.text(X(x + 25), Y(y + 17.5), code, { size: 3.3, font: 'Sans' });
  });
}

// Newest first: [lap, lines, green flag].
const MESSAGES = [
  ['L32', ['Car 6 (HAD) time 1:39.527 deleted - track limits at turn 14 lap 31', '21:01:10']],
  ['L32', ['FIA stewards: incident involving cars 6 (HAD) and 63 (RUS) will', 'be investigated after the race (20:35:11)']],
  ['L31', ['Incident involving cars 6 (HAD) and 63 (RUS) noted (20:35:11)']],
  ['L30', ['FIA stewards: pit lane incident involving car 6 (HAD) reviewed', 'no further investigation - unsafe release (20:35:33)']],
  ['L29', ['Pit lane incident involving car 6 (HAD) noted - unsafe release', '(20:35:33)']],
  ['L27', ['Clear in track sector 9'], true],
  ['L27', ['Clear in track sector 6'], true],
  ['L27', ['Clear in track sector 5'], true],
  ['L27', ['Car 6 (HAD) lap deleted - track limits at turn 14 lap 26 20:52:24', '(PIT)']],
  ['L27', ['Track surface slippery in track sector 9']],
  ['L27', ['Track surface slippery in track sector 6']],
  ['L27', ['Track surface slippery in track sector 5']],
];

function raceControlLog(d, messages, newest) {
  let y = 334;
  messages.forEach(([lap, lines, green], i) => {
    const h = lines.length > 1 ? 30 : 16;
    if (y + h > 762) return;
    if (i) d.line(X(27), Y(y - 7.5), X(464), Y(y - 7.5), { faint: true });
    const isNew = newest && i === 0;
    d.solid(...R(27, y, 4, h), { color: isNew ? 'hi' : 'ink', opacity: isNew || green ? 100 : 35, r: 2 * K });
    d.text(X(41), Y(y + h / 2 + 4.5), lap, { size: 3.5 });
    lines.forEach((line, k) => d.text(X(99), Y(y + 12 + k * 15), line, { size: 3.4, font: 'Sans' }));
    y += h + 15;
  });
}

const RADIO = [
  ['HAD', '04:52:44'], ['HAM', '04:38:31'], ['HAM', '04:37:30'], ['RUS', '04:35:27'],
  ['HAM', '04:31:54'], ['LEC', '04:29:22'], ['HAD', '04:19:43'], ['HAD', '04:16:10'],
  ['HAD', '04:13:07'], ['LEC', '03:28:59'], ['LEC', '03:27:59'],
];

function drawRaceControl(d) {
  replayBar(d);
  notifyPanel(d);
  d.at(2, () => {
    d.box(...R(1004.5, 171, 146.5, 26), { r: 13 * K, hi: true, width: 1.4 });
    d.circle(X(1019.5), Y(184), 4 * K, { fill: 'hi', noStroke: true });
  });

  panel(d, 12, 286, 467.2, 474, 'RACE CONTROL', 67);
  d.until(0, () => raceControlLog(d, MESSAGES.slice(1), false));
  d.at(0, () => raceControlLog(d, MESSAGES, true));

  panel(d, 491.2, 286, 323.4, 474, 'TEAM RADIO', 12);
  RADIO.forEach(([code, time], i) => {
    const y = 331.5 + i * 38;
    if (i) d.line(X(506), Y(y - 5), X(800), Y(y - 5), { faint: true });
    d.circle(X(520.2), Y(y + 14), 14 * K);
    d.poly([[X(517), Y(y + 9)], [X(525), Y(y + 14)], [X(517), Y(y + 19)]], { closed: true });
    d.text(X(550.2), Y(y + 19), code, { size: 3.8, font: 'Sans' });
    d.text(X(799.5), Y(y + 18), time, { size: 3.2, align: 'right' });
  });
  d.at(1, () => {
    d.circle(X(520.2), Y(345.5), 14 * K, { fill: 'hi', hi: true });
    [3, 6, 4, 8, 5, 7, 3, 6, 4, 7, 5, 3].forEach((h, k) => d.solid(X(600 + k * 10), Y(345.5) - h / 4, 1.4, h / 2, { color: 'hi' }));
  });

  panel(d, 826.6, 286, 341.4, 474, 'WEATHER & CONDITIONS');
  [
    [839.6, 333, 101.8, 95, 'TRACK TEMP', '13.6', '°C'], [949.4, 333, 101.8, 95, 'AIR TEMP', '11.8', '°C'],
    [1059.2, 333, 96.7, 95, 'HUMIDITY', '32', '%'], [839.6, 436, 101.8, 112, 'WIND', '1.2', 'm/s'],
    [949.4, 436, 101.8, 112, 'RAINFALL', 'NO', ''],
  ].forEach(([x, y, w, h, label, value, unit]) => {
    d.box(...R(x, y, w, h), { r: 9 * K, faint: true });
    // "TRACK TEMP" wraps onto two lines in its tile.
    const lines = label === 'TRACK TEMP' ? ['TRACK', 'TEMP'] : [label];
    lines.forEach((l, k) => d.text(X(x + 17), Y(y + 26 + k * 12), l, { size: 3.3 }));
    d.text(X(x + 17), Y(y + 60 + (lines.length - 1) * 12), value, { size: 6.3 });
  });
  [[560, 'TRACK TEMPERATURE', '13.6°C'], [609.3, 'AIR TEMPERATURE', '11.8°C'], [658.5, 'HUMIDITY', '31.8%'], [707.8, 'WIND SPEED', '1.2 m/s']]
    .forEach(([y, label, value]) => {
      d.box(...R(839.6, y, 315.4, 39.3), { r: 14 * K, faint: true });
      d.text(X(854.6), Y(y + 26), label, { size: 3.9 });
      d.text(X(1140), Y(y + 28), value, { size: 4.6, align: 'right' });
    });

  d.box(...R(12, 772, 1156, 36), { r: 14 * K });
  d.box(...R(16, 778, 131.2, 28), { r: 14 * K });
  d.circle(X(36), Y(792), 6 * K, { fill: 'ink', noStroke: true });
  d.text(X(51), Y(796), 'TRACK CLEAR', { size: 3.3 });
  [[791.2, 'Track', 826.3, '13.6°'], [878.4, 'Air', 897.5, '11.8°'], [949.5, 'Hum', 979.4, '32%'], [1017, 'Wind', 1049.6, '1.2m/s'], [1108.8, 'Rain', 1136.6, 'NO']]
    .forEach(([lx, label, vx, value]) => {
      d.text(X(lx), Y(795), label, { size: 3.4, font: 'Sans' });
      d.text(X(vx), Y(795), value, { size: 3.4 });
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
  screenshot: {
    src: '/projects/cardiogram-race-control.webp',
    box: [30, 34, 340, 820 * K],
    radius: [4, 4, 4, 4],
    alt: 'Cardiogram’s Race Control tab, paused on lap 35 of the 2026 Las Vegas Grand Prix: the race-control log, team radio and the weather.',
  },
  chrome(d) {
    d.box(20, 24, 360, 256, { r: 14 });
    d.box(30, 34, 340, 820 * K, { r: 4 });
    d.box(...R(12, 24, 1156, 54), { r: 14 * K });
    d.box(...R(19, 31, 40, 40), { r: 10 * K });
    d.poly([[X(33), Y(53)], [X(33), Y(47)], [X(39), Y(42)], [X(45), Y(47)], [X(45), Y(53)]]);
    TABS.forEach(([label, lx], i) => {
      tabIcon(d, i, X(lx - 15), Y(51));
      d.text(X(lx), Y(56), label, { size: TAB_SIZE });
    });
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
      summary: 'The race-control feed, team radio and the weather, all in one place.',
      draw: drawRaceControl,
      features: [
        { title: 'Race-control log', note: 'Every message, newest first, with its flag colour and lap.', box: R(12, 286, 467.2, 474) },
        { title: 'Team radio', note: 'Team radio clips play right in the app.', box: R(491.2, 286, 323.4, 474) },
        { title: 'Notifications', note: 'Pick the drivers you care about, and track-wide flags, and their messages pop up as they happen.', box: R(12, 158, 1156, 116) },
      ],
    },
  ],
};
