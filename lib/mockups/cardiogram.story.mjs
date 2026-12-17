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
const TOWER = ['VER', 'NOR', 'PIA', 'LEC', 'HAM', 'RUS', 'ANT', 'ALO', 'SAI', 'GAS'];
const PASSED = 3; // LEC, passed by…
const PASSER = 4; // …HAM, who is on a fast lap
const towerY = (i) => 82 + i * 17;

function towerRow(d, i, code) {
  const y = towerY(i);
  d.text(58, y + 11, code, { size: 6 });
  d.circle(98, y + 8.5, 4);
  d.bar(110, y + 7, 14);
  d.bar(132, y + 7, 22);
  d.bar(160, y + 7, 20);
  for (let s = 0; s < 3; s++) {
    const dark = i !== PASSER && (i + s) % 3 === 0;
    d.solid(190 + s * 8, y + 6.5, 6, 4, { opacity: dark ? 85 : 18 });
  }
}

function drawTiming(d) {
  d.box(38, 60, 324, 14, { fill: true });
  d.solid(43, 64, 6, 6, { color: 'hi' });
  d.text(54, 69.5, 'GREEN FLAG', { size: 6 });
  d.bar(100, 65.5, 60);
  d.bar(300, 65.5, 54);

  TOWER.forEach((code, i) => {
    const y = towerY(i);
    if (i) d.line(38, y, 218, y, { faint: true });
    d.text(47, y + 11, i + 1, { size: 6.5, align: 'center' });
    if (i === PASSED) d.move(0, 0, 17, () => towerRow(d, i, code));
    else if (i === PASSER) d.move(0, 0, -17, () => towerRow(d, i, code));
    else towerRow(d, i, code);
  });
  // The pass: HAM moves up a place.
  d.at(0, () => d.later(22, () => {
    const y = towerY(PASSED);
    d.poly([[78, y + 10.5], [81, y + 6], [84, y + 10.5]], { hi: true, closed: true, width: 1.5 });
  }));
  // HAM's sectors go dark one by one: the fastest of the lap.
  d.at(1, () => [0, 1, 2].forEach((s) => d.later(s * 9, () => {
    d.solid(190 + s * 8, towerY(PASSED) + 6.5, 6, 4, { opacity: 100 });
  })));

  d.box(228, 82, 134, 170, { r: 2 });
  panelTitle(d, 236, 94, 'LAP-TIME ANALYSIS');
  d.line(240, 106, 240, 236, { faint: true });
  d.line(240, 236, 354, 236, { faint: true });
  [130, 160, 190, 220].forEach((y) => d.line(240, y, 354, y, { faint: true, dashed: true }));
  // The laps plot themselves in, as they would during a race.
  d.at(2, () => {
    d.later(0, () => d.poly(series(244, 352, [150, 142, 156, 138, 146, 132, 140, 128]), { faint: true, trace: 32 }));
    d.later(3, () => d.poly(series(244, 352, [190, 176, 184, 170, 178, 168, 160, 166]), { faint: true, trace: 32 }));
    d.later(6, () => d.poly(series(244, 352, [214, 200, 206, 188, 196, 180, 186, 172]), { hi: true, width: 2, trace: 32 }));
    d.later(30, () => {
      d.text(352, 168, 'HAM', { size: 5.5, align: 'right', color: 'hi' });
      d.poly(series(244, 352, [208, 205, 201, 197, 192, 187, 182, 178]), { hi: true, dashed: true });
      d.text(352, 116, '5-LAP AVG', { size: 5.5, align: 'right', color: 'hi' });
    });
  });
}

// ── View 2: pit stop simulator ──────────────────────────────────────────────
const ROW = (i) => 112 + i * 15;
const GRID = ['VER', 'NOR', 'PIA', 'LEC', 'HAM', 'RUS', 'ANT', 'ALO', 'SAI'];
// The whole field pits ("PIT ALL"), but PIA (P3) stops under the safety car,
// which costs less time.
const STRATEGIC = 2;
// The places that change: [car, live place, projected place], 0-based.
const SWAPS = [[0, 0, 1], [1, 1, 2], [2, 2, 0]];
const BUTTONS = ['PIT', 'VSC', 'SC'];
const widths = [26, 18, 30, 22, 24, 16, 28, 20, 24];

function drawPitSim(d) {
  panelTitle(d, 38, 68, 'PIT STOP SIMULATOR');
  d.text(38, 85, 'PIT ALL', { size: 5.5 });
  [['PIT', 22], ['VSC PIT', 34], ['SC PIT', 30]].reduce((x, [label, w]) => {
    d.box(x, 78, w, 10, { r: 2 });
    d.text(x + w / 2, 85, label, { size: 5.5, align: 'center' });
    return x + w + 4;
  }, 70);

  d.text(38, 104, 'LIVE RACE PACE', { size: 6 });
  BUTTONS.forEach((b, k) => d.text(142.5 + k * 16, 104, b, { size: 4, align: 'center' }));
  d.text(236, 104, 'PROJECTED ORDER', { size: 6 });

  GRID.forEach((code, i) => {
    const y = ROW(i);
    if (i) d.line(38, y - 1, 186, y - 1, { faint: true });
    d.text(44, y + 8, i + 1, { size: 6, align: 'center' });
    d.text(52, y + 8, code, { size: 5.5 });
    d.bar(78, y + 5.5, widths[i] * 0.5);
    d.bar(108, y + 5.5, 16);
    BUTTONS.forEach((_, k) => d.box(136 + k * 16, y + 3, 13, 8, { r: 1.5, faint: true }));
  });
  // Pit everyone: "PIT ALL", and every car's PIT button lights in turn. Then
  // PIA's stop is switched to one under the safety car.
  d.at(0, () => {
    d.solid(70, 78, 22, 10, { color: 'hi', opacity: 35, r: 2 });
    GRID.forEach((_, i) => d.later(4 + i * 2, () => d.solid(136, ROW(i) + 3, 13, 8, { color: 'hi', r: 1.5 })));
  });
  d.at(0, () => d.above(() => d.later(30, () => {
    d.solid(38, ROW(STRATEGIC) - 1, 148, 14, { color: 'hi', opacity: 18 });
    d.solid(136, ROW(STRATEGIC) + 3, 13, 8, { color: 'bg', r: 1.5 });
    d.box(136, ROW(STRATEGIC) + 3, 13, 8, { r: 1.5, faint: true });
    d.solid(136 + 2 * 16, ROW(STRATEGIC) + 3, 13, 8, { color: 'hi', r: 1.5 });
  })));

  // Only the places that change are shown. They re-sort on the next step.
  SWAPS.forEach(([car, from]) => d.text(242, ROW(from) + 8, from + 1, { size: 6, align: 'center' }));
  SWAPS.forEach(([car, from, to]) => d.move(1, 0, ROW(to) - ROW(from), () => {
    const row = (strategic) => {
      d.text(250, ROW(from) + 8, GRID[car], { size: 5.5, color: strategic ? 'hi' : 'ink' });
      d.bar(272, ROW(from) + 5.5, widths[car] * 0.5, { hi: strategic });
    };
    // PIA turns coral once her stop is switched.
    if (car === STRATEGIC) {
      d.until(0, () => row(false));
      d.at(0, () => d.later(30, () => row(true)));
    } else row(false);
  }));
  d.at(1, () => d.later(20, () => SWAPS.forEach(([car, from, to]) => {
    const strategic = car === STRATEGIC;
    d.line(188, ROW(from) + 7, 232, ROW(to) + 7, { hi: strategic, faint: !strategic, width: strategic ? 1.5 : 1 });
    const delta = from - to;
    d.text(360, ROW(to) + 8, delta > 0 ? `+${delta}` : `−${-delta}`, { size: 6, align: 'right', color: strategic ? 'hi' : 'ink' });
  })));
}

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

// Message text is greeked (about 5.3 CSS px a character), except the message
// that comes in on the first feature, which is real.
const greek = (d, x, y, str) => d.bar(X(x), Y(y - 6), Math.min(str.length * 5.3, 365) * K, { h: 2 });

function raceControlLog(d) {
  const rows = [];
  let y = 334;
  for (const [lap, lines, green] of MESSAGES) {
    const h = lines.length > 1 ? 30 : 16;
    if (y + h > 762) break;
    rows.push({ y, h, lap, lines, green });
    y += h + 15;
  }
  const [newest, ...older] = rows;
  // The older messages start one message higher and are pushed down when the
  // newest comes in.
  const push = newest.h + 15;
  older.forEach(({ y, h, lap, lines, green }) => d.move(0, 0, push * K, () => {
    const top = y - push;
    d.line(X(27), Y(top - 7.5), X(464), Y(top - 7.5), { faint: true });
    d.solid(...R(27, top, 4, h), { opacity: green ? 100 : 35, r: 2 * K });
    d.text(X(41), Y(top + h / 2 + 4.5), lap, { size: 3.5 });
    lines.forEach((line, k) => greek(d, 99, top + 12 + k * 15, line));
  }));
  d.at(0, () => d.later(18, () => {
    const { y, h, lap, lines } = newest;
    d.solid(...R(27, y, 4, h), { color: 'hi', r: 2 * K });
    d.text(X(41), Y(y + h / 2 + 4.5), lap, { size: 3.5 });
    lines.forEach((line, k) => d.text(X(99), Y(y + 12 + k * 15), line, { size: 3.2, font: 'Sans' }));
  }));
}

const RADIO = [
  ['HAD', '04:52:44'], ['HAM', '04:38:31'], ['HAM', '04:37:30'], ['RUS', '04:35:27'],
  ['HAM', '04:31:54'], ['LEC', '04:29:22'], ['HAD', '04:19:43'], ['HAD', '04:16:10'],
  ['HAD', '04:13:07'], ['LEC', '03:28:59'], ['LEC', '03:27:59'],
];

// The radio clip that plays on the second feature: HAM, the second row.
const CLIP = 1;
const radioY = (i) => 331.5 + i * 38;

function drawRaceControl(d) {
  replayBar(d);
  notifyPanel(d);

  panel(d, 12, 286, 467.2, 474, 'RACE CONTROL', 67);
  raceControlLog(d);

  panel(d, 491.2, 286, 323.4, 474, 'TEAM RADIO', 12);
  RADIO.forEach(([code, time], i) => {
    const y = radioY(i);
    if (i) d.line(X(506), Y(y - 5), X(800), Y(y - 5), { faint: true });
    d.circle(X(520.2), Y(y + 14), 14 * K);
    d.poly([[X(517), Y(y + 9)], [X(525), Y(y + 14)], [X(517), Y(y + 19)]], { closed: true });
    d.text(X(550.2), Y(y + 19), code, { size: 3.8, font: 'Sans' });
    d.bar(X(748.5), Y(y + 12.5), 51 * K, { h: 2 });
  });
  d.at(1, () => {
    const y = radioY(CLIP);
    d.circle(X(520.2), Y(y + 14), 14 * K, { fill: 'hi', hi: true });
    d.wave(X(592), Y(y + 14), [3, 6, 4, 8, 5, 7, 3, 6, 4, 7, 5, 3, 6, 4, 2]);
    // A speech bubble under the waveform, clear of the drivers' names (text
    // always draws above shapes, so the bubble can't cover them).
    d.later(12, () => {
      const [bx, by, bw, bh] = R(594, y + 36, 200, 34);
      const tx = X(612);
      d.solid(bx, by, bw, bh, { color: 'bg', r: 2 });
      d.box(bx, by, bw, bh, { r: 2, hi: true, width: 1.4 });
      d.solid(tx - 1.6, by - 0.4, 3.2, 0.9, { color: 'bg' });
      d.poly([[tx - 1.6, by], [tx, by - 2.6], [tx + 1.6, by]], { hi: true, width: 1.4 });
      d.text(bx + bw / 2, by + bh / 2 + 1.6, '“Great job guys”', { size: 4.4, font: 'Sans', align: 'center' });
    });
  });

  panel(d, 826.6, 286, 341.4, 474, 'WEATHER & CONDITIONS');
  [
    [839.6, 333, 101.8, 95, 2, '13.6'], [949.4, 333, 101.8, 95, 1, '11.8'],
    [1059.2, 333, 96.7, 95, 1, '32'], [839.6, 436, 101.8, 112, 1, '1.2'],
    [949.4, 436, 101.8, 112, 1, 'NO'],
  ].forEach(([x, y, w, h, labelLines, value]) => {
    d.box(...R(x, y, w, h), { r: 9 * K, faint: true });
    for (let k = 0; k < labelLines; k++) d.bar(X(x + 17), Y(y + 19 + k * 12), (k ? 34 : 54) * K, { h: 1.6 });
    d.text(X(x + 17), Y(y + 60 + (labelLines - 1) * 12), value, { size: 6.3 });
  });
  [[560, 138, '13.6°C'], [609.3, 117, '11.8°C'], [658.5, 64, '31.8%'], [707.8, 79, '1.2 m/s']]
    .forEach(([y, labelW, value]) => {
      d.box(...R(839.6, y, 315.4, 39.3), { r: 14 * K, faint: true });
      d.bar(X(854.6), Y(y + 19), labelW * K, { h: 1.8 });
      d.text(X(1140), Y(y + 28), value, { size: 4.6, align: 'right' });
    });

  d.box(...R(12, 772, 1156, 36), { r: 14 * K });
  d.box(...R(16, 778, 131.2, 28), { r: 14 * K });
  d.circle(X(36), Y(792), 6 * K, { fill: 'ink', noStroke: true });
  d.text(X(51), Y(796), 'TRACK CLEAR', { size: 3.3 });
  d.bar(X(791.2), Y(788), 360 * K, { h: 2 });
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
        { title: 'Positions change', note: 'The tower re-sorts the moment a car gets past, so you see every overtake as it happens.', box: [38, 100, 182, 90] },
        { title: 'Fastest sectors', note: 'Sector times fill in as each car crosses the line, and the quickest go dark, so you can see who is on a fast lap.', box: [130, 112, 90, 50] },
        { title: 'Lap-time analysis', note: 'Lap times plot in as they’re set. Compare drivers over a 5, 6, 7 or 10 lap window, with rolling averages.', box: [228, 82, 134, 170] },
      ],
    },
    {
      title: 'Pit stop simulator',
      summary: 'What happens if a car pits now? Tap a stop and see where it rejoins.',
      draw: drawPitSim,
      features: [
        { title: 'Pit the whole field', note: 'Tap “Pit all” to send every car in at once, then change any car’s stop. Here PIA pits under the safety car while everyone else makes a normal stop.', box: [38, 74, 150, 150] },
        { title: 'See who gains', note: 'The projected order re-sorts with each stop’s time loss. PIA’s cheaper stop under the safety car takes her from third to the lead.', box: [186, 100, 178, 60] },
      ],
    },
    {
      title: 'Race control & team radio',
      summary: 'The race-control feed, team radio and the weather, all in one place.',
      draw: drawRaceControl,
      features: [
        { title: 'Race-control messages', note: 'Messages from race control land at the top of the log as they’re issued, with the lap and flag colour.', box: R(12, 286, 467.2, 474) },
        { title: 'Team radio', note: 'Team radio clips play right in the app, as soon as they’re broadcast.', box: R(491.2, 286, 323.4, 474) },
      ],
    },
  ],
};
