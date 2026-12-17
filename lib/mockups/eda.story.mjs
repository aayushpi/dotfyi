// Elder Dragon Actuary: Commander game tracker, desktop browser.
//
// To add a feature, add an entry to a view's `features`:
//   { title, note, box: [x, y, width, height] }
// `box` is in this story's units (400 × 270). Draw anything that should only
// appear on that feature inside `d.at(n, …)`, n being its place in the list.

const NAV = [['DASHBOARD', 170], ['STATS', 216], ['HISTORY', 246], ['LIVE', 284]];
const CHAR = 6 * 0.64;
const navIndicator = (i) => [NAV[i][1] + (NAV[i][0].length * CHAR) / 2, 49, NAV[i][0].length * CHAR + 4, 2];

function heading(d, x, y, label) {
  d.text(x, y, label, { size: 11, font: 'Sans' });
}

// ── View 1: history timeline ────────────────────────────────────────────────
const GAMES = [
  { date: 'DEC 14', winner: 1, players: 4 },
  { date: 'DEC 11', winner: 3, players: 4 },
  { date: 'DEC 07', winner: 0, players: 3 },
  { date: 'NOV 30', winner: 2, players: 4 },
];

function drawTimeline(d) {
  heading(d, 24, 70, 'History');
  d.text(24, 84, 'DECEMBER', { size: 5.5 });
  d.line(34, 90, 34, 250, { faint: true });

  GAMES.forEach((g, i) => {
    const y = 90 + i * 40;
    d.circle(34, y + 20, 3, { fill: i === 0 ? 'ink' : 'bg' });
    d.text(44, y + 7, g.date, { size: 5.5 });
    d.box(44, y + 10, 182, 26, { r: 3, fill: i === 0 });
    for (let s = 0; s < g.players; s++) {
      const win = s === g.winner;
      d.circle(56 + s * 13, y + 23, 5, { fill: win ? 'hi' : null, hi: win });
    }
    d.bar(112, y + 18, 60, { strong: true });
    d.bar(112, y + 25, 40);
    d.text(218, y + 25.5, `${g.players}P`, { size: 5.5, align: 'right' });
  });

  d.box(236, 58, 144, 192, { r: 3 });
  d.bar(244, 68, 70, { strong: true, h: 4 });
  d.bar(244, 77, 50);
  d.line(236, 86, 380, 86, { faint: true });
  d.text(244, 98, 'GAME FLOW', { size: 5.5 });
  const flow = [[0.45, false], [0.7, false], [1, true], [0.85, false]];
  d.until(2, () => flow.forEach((_, i) => d.bar(262, 106 + i * 18, 104, { h: 6 })));
  d.at(2, () => {
    flow.forEach(([len, win], i) => {
      const y = 106 + i * 18;
      d.circle(250, y + 3, 4, { fill: win ? 'hi' : null, hi: win });
      d.solid(262, y, 104 * len, 6, { color: win ? 'hi' : 'ink', opacity: win ? 100 : 70 });
      if (!win) d.text(268 + 104 * len, y + 5.5, 'KO', { size: 5 });
    });
  });
  d.line(236, 182, 380, 182, { faint: true });
  d.text(244, 194, 'FAST MANA', { size: 5.5 });
  [0, 1, 2].forEach((i) => d.box(244 + i * 42, 200, 38, 10, { r: 5 }));
  d.bar(244, 222, 96);
  d.bar(244, 230, 70);
}

// ── View 2: log a game ──────────────────────────────────────────────────────
function drawLogGame(d) {
  heading(d, 24, 70, 'Log a game');
  d.text(24, 86, 'PLAYERS', { size: 5.5 });
  [2, 3, 4, 5, 6].forEach((n, i) => {
    const x = 60 + i * 16;
    if (n === 4) d.solid(x, 79, 14, 10, { r: 2 });
    else d.box(x, 79, 14, 10, { r: 2 });
    d.text(x + 7, 86.2, n, { size: 6, align: 'center', color: n === 4 ? 'bg' : 'ink' });
  });

  [0, 1, 2, 3].forEach((i) => {
    const y = 96 + i * 30;
    d.box(24, y, 208, 24, { r: 3 });
    d.circle(36, y + 12, 6);
    d.text(36, y + 14.5, i + 1, { size: 6, align: 'center' });
    d.box(48, y + 6, 58, 12, { r: 2 });
    d.bar(53, y + 10.5, 30, { strong: true });
    d.box(112, y + 6, 100, 12, { r: 2 });
    d.circle(119, y + 12, 2.6);
    d.bar(126, y + 10.5, 54);
    d.circle(222, y + 12, 4);
  });
  d.at(0, () => d.circle(222, 138, 4, { fill: 'hi', hi: true }));

  d.at(1, () => {
    d.box(112, 132, 100, 12, { r: 2, hi: true });
    d.solid(112, 146, 112, 50, { color: 'bg', r: 3 });
    d.box(112, 146, 112, 50, { r: 3 });
    [0, 1, 2].forEach((k) => {
      const y = 150 + k * 15;
      if (k === 0) d.solid(114, y - 1, 108, 14, { color: 'hi', opacity: 25, r: 2 });
      d.bar(118, y + 3, [56, 44, 62][k], { strong: true });
      d.bar(118, y + 8, [70, 60, 50][k]);
      [0, 1, 2].slice(0, 3 - (k % 2)).forEach((p) => d.circle(212 - p * 7, y + 5.5, 2.6));
    });
  });

  d.text(244, 102, 'WIN CONDITION', { size: 5.5 });
  [[244, 108, 40], [288, 108, 34], [326, 108, 44], [244, 122, 52], [300, 122, 36]].forEach(([x, y, w]) => d.box(x, y, w, 10, { r: 5 }));
  d.at(2, () => d.solid(288, 108, 34, 10, { color: 'hi', r: 5 }));

  d.text(244, 150, 'FAST MANA', { size: 5.5 });
  [0, 1, 2].forEach((k) => {
    const y = 156 + k * 14;
    d.bar(244, y + 3.5, [60, 48, 54][k]);
    d.box(352, y, 18, 10, { r: 5 });
    d.circle(357, y + 5, 3, { fill: 'ink', noStroke: true });
  });
  d.at(2, () => {
    d.solid(352, 170, 18, 10, { color: 'hi', r: 5 });
    d.circle(365, 175, 3, { fill: 'bg', noStroke: true });
  });

  d.text(244, 206, 'BRACKET', { size: 5.5 });
  [1, 2, 3, 4, 5].forEach((n, i) => {
    d.box(244 + i * 18, 211, 16, 10, { r: 2 });
    d.text(252 + i * 18, 218.2, n, { size: 5.5, align: 'center' });
  });

  d.solid(306, 234, 74, 15, { r: 3 });
  d.text(343, 243.8, 'SAVE GAME', { size: 6, align: 'center', color: 'bg' });
}

// ── View 3: live game ───────────────────────────────────────────────────────
// Traced from the real board (public/projects/eda-live.webp, 1280 × 781 CSS
// px), which fills the browser's content area: 1 px = K units from (14, 31).
const K = 372 / 1280;
const X = (x) => 14 + x * K;
const Y = (y) => 31 + y * K;

// Seat origins in CSS px; the top two face the far side of the table.
const SEATS = [
  { x: 0, y: 0, flip: true, name: 'DAVE' },
  { x: 641, y: 0, flip: true, name: 'PRIYA' },
  { x: 0, y: 390, flip: false, name: 'YOU' },
  { x: 641, y: 390, flip: false, name: 'MARISOL' },
];

function lifeTotal(d, seat, value, color = 'ink') {
  const cy = Y(seat.y + (seat.flip ? 182 : 211));
  const size = 26;
  d.text(X(seat.x + 320), seat.flip ? cy - size * 0.36 : cy + size * 0.36, value, { size, align: 'center', font: 'Sans', color, rotate: seat.flip ? 180 : 0 });
}

function pill(d, x, y, w, h, label, { dashed = false, flip = false } = {}) {
  d.box(X(x), Y(y), w * K, h * K, { r: (h * K) / 2, dashed, fill: !dashed });
  const cx = X(x + w / 2);
  const cy = Y(y + h / 2);
  d.text(cx, flip ? cy - 1.5 : cy + 1.5, label, { size: 4, align: 'center', rotate: flip ? 180 : 0 });
}

function drawLive(d) {
  // The board is full screen: it covers the app's nav.
  d.solid(14.5, 31.5, 371, 21, { color: 'bg' });
  SEATS.forEach((seat, i) => {
    d.box(X(seat.x), Y(seat.y), 639 * K, 390 * K, { fill: true });
    if (i === 2) d.box(X(seat.x + 4), Y(seat.y + 4), 631 * K, 382 * K, { faint: true }); // whose turn it is
    const { flip } = seat;
    const lifeY = seat.y + (flip ? 180 : 211);
    // − and + either side of the life total (+ on the left for the far seats).
    [[215, flip ? '+' : '−'], [424, flip ? '−' : '+']].forEach(([x, glyph]) => {
      d.circle(X(seat.x + x), Y(lifeY), 32 * K, { fill: 'ink', fillOpacity: 12 });
      d.text(X(seat.x + x), Y(lifeY) + (flip ? -2.6 : 2.6), glyph, { size: 9, align: 'center', font: 'Sans', rotate: flip ? 180 : 0 });
    });
    if (i !== 3) lifeTotal(d, seat, '40');
    d.text(X(seat.x + 320), Y(seat.y + (flip ? 245 : 146)) + (flip ? -2 : 2), seat.name, { size: 5, align: 'center', font: 'Sans', rotate: flip ? 180 : 0 });
    pill(d, seat.x + 253, seat.y + (flip ? 339 : 18), 134, 34, '+ COMMANDER', { dashed: true, flip });
    pill(d, flip ? seat.x + 4 : seat.x + 581, seat.y + (flip ? 361 : 5), 54, 25, 'KO', { flip });
  });
  // Turn bar.
  d.box(X(170), Y(705), 301 * K, 57 * K, { r: (57 * K) / 2 });
  d.solid(X(222), Y(710), 196 * K, 47 * K, { r: (47 * K) / 2 });
  d.text(X(320), Y(733.5) + 1.6, '0:05  END TURN', { size: 4.5, align: 'center', color: 'bg' });

  const marisol = SEATS[3];
  d.until(1, () => lifeTotal(d, marisol, '40'));
  d.at(1, () => {
    lifeTotal(d, marisol, '33', 'hi');
    // The drag that dealt it: from your seat onto Marisol's.
    d.until(2, () => {
      d.poly([[X(380), Y(560)], [X(560), Y(470)], [X(760), Y(500)]], { hi: true, width: 2 });
      d.poly([[X(735), Y(480)], [X(760), Y(500)], [X(733), Y(520)]], { hi: true, width: 2 });
    });
  });
}

export const eda = {
  id: 'eda',
  name: 'Elder Dragon Actuary',
  label: 'Sheet 02 · Elder Dragon Actuary',
  meta: 'Desktop · browser',
  // The last step: the whole of the last view, and how to get the app.
  full: {
    title: 'Log your next game',
    note: 'It runs in the browser, so you can open it at the table.',
    cta: 'Open gocommando.vercel.app',
  },
  // A real capture of the last view, laid exactly over its drawing: [x, y, w, h]
  // in this story's units, and the corner radii [tl, tr, br, bl].
  screenshot: { src: '/projects/eda-live.webp', box: [14, 31, 372, 227], radius: [0, 0, 6, 6], alt: 'The Elder Dragon Actuary live game board, with four seats and Marisol at 33 life' },
  size: { w: 400, h: 270 },
  // The live board covers the nav, so the indicator shrinks away on view 3.
  indicator: [navIndicator(2), [354, 49, 50, 2], [354, 49, 0, 0]],
  chrome(d) {
    d.box(14, 14, 372, 244, { r: 6 });
    [22, 30, 38].forEach((x) => d.circle(x, 22.5, 2.3));
    d.box(120, 18, 160, 9, { r: 4.5, faint: true });
    d.text(200, 24.6, 'gocommando.vercel.app', { size: 5.5, align: 'center' });
    d.line(14, 31, 386, 31, { faint: true });
    d.box(24, 37, 10, 10, { r: 2 });
    d.text(40, 45, 'ELDER DRAGON ACTUARY', { size: 6 });
    NAV.forEach(([label, x]) => d.text(x, 45, label, { size: 6 }));
    d.solid(330, 36, 48, 12, { r: 2 });
    d.text(354, 44.3, 'LOG GAME', { size: 5.5, align: 'center', color: 'bg' });
    d.line(14, 51, 386, 51, { faint: true });
  },
  views: [
    {
      title: 'History timeline',
      summary: 'Every game you’ve logged, newest first, on a timeline.',
      draw: drawTimeline,
      features: [
        { title: 'A timeline of games', note: 'Games are grouped by date, so a long playgroup history stays easy to scan.', box: [24, 80, 204, 170] },
        { title: 'Winner at a glance', note: 'Each game shows its commanders and player count, with the winner in coral.', box: [44, 100, 182, 26] },
        { title: 'Game flow', note: 'Open a game to see who was knocked out when, and what fast mana showed up.', box: [236, 58, 144, 192] },
      ],
    },
    {
      title: 'Logging a game',
      summary: 'A quick form for recording a game after it ends.',
      draw: drawLogGame,
      features: [
        { title: 'Seat by seat', note: 'Pick 2–6 players, fill each seat with a player and their commander, and mark the winner.', box: [24, 78, 208, 136] },
        { title: 'Commander search', note: 'Commander search pulls legal commanders from Scryfall, with mana cost and type line. Partners work too.', box: [112, 130, 112, 66] },
        { title: 'How it was won', note: 'Record the win condition, the fast mana each opponent played and the game’s bracket.', box: [240, 96, 140, 128] },
      ],
    },
    {
      title: 'Live game',
      summary: 'A board for the table while you play, so the game logs itself.',
      draw: drawLive,
      features: [
        { title: 'Made for the table', note: 'The board fills the screen. Each seat faces its player with a big life total, and the top seats are flipped for people across the table.', box: [14, 31, 372, 227] },
        { title: 'Dealing damage', note: 'Tap − and + on a seat, or set a commander and drag from one seat onto another to deal damage.', box: [200, 144, 186, 114], marker: [206, 150] },
        { title: 'Commanders and knockouts', note: 'Each seat sets its commander, and commander damage, poison and knockouts are tracked for every seat.', box: [262, 144, 124, 22], marker: [262, 146] },
      ],
    },
  ],
};
