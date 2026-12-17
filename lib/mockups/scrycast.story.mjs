// Scrycast: Magic card search inside Raycast.
//
// To add a feature, add an entry to a view's `features`:
//   { title, note, box: [x, y, width, height] }
// `box` is in this story's units (400 × 258). Draw anything that should only
// appear on that feature inside `d.at(n, …)`, n being its place in the list.

function searchRow(d, text, { back = false } = {}) {
  if (back) {
    d.poly([[36, 32], [32, 36], [36, 40]]);
    d.text(44, 38.8, text, { size: 8 });
  } else {
    d.circle(36, 35, 4.2);
    d.line(39, 38, 42.5, 41.5);
    d.text(50, 38.8, text, { size: 8 });
  }
}

function actionBar(d, left) {
  d.text(32, 239.5, left, { size: 5.5 });
  d.text(368, 239.5, 'ACTIONS ⌘K', { size: 5.5, align: 'right' });
}

// ── View 1: search by card ──────────────────────────────────────────────────
const OWNED = [false, true, false, true, true, false, false, true, false, false, true, false];

function card(d, x, y, owned) {
  d.box(x, y, 46, 64, { r: 3 });
  d.solid(x + 4, y + 9, 38, 26, { opacity: 8 });
  d.box(x + 4, y + 9, 38, 26, { faint: true });
  d.bar(x + 4, y + 4, 22, { h: 2, strong: true });
  d.bar(x + 4, y + 40, 30, { h: 2 });
  d.bar(x + 4, y + 45, 36, { h: 2 });
  d.bar(x + 4, y + 50, 26, { h: 2 });
  if (owned) d.poly([[x + 37, y + 3.5], [x + 39.5, y + 6], [x + 44, y + 1]], { hi: true, width: 1.6 });
}

function drawSearch(d) {
  searchRow(d, 't:creature c:red cmc<=3');
  d.box(292, 29, 78, 14, { r: 3 });
  d.text(298, 38.2, 'NAME (A→Z)', { size: 5.5 });
  d.poly([[358, 34.5], [361.5, 38], [365, 34.5]]);

  d.text(30, 62, 'CARDS', { size: 5.5 });
  for (let i = 0; i < 12; i++) {
    const col = i % 6;
    const row = Math.floor(i / 6);
    card(d, 30 + col * 56, 68 + row * 76, OWNED[i]);
  }
  actionBar(d, '↵ DETAILS · ⌘↵ SCRYFALL · ⌘B BOOKMARK');

  d.at(1, () => {
    d.box(292, 29, 78, 14, { r: 3, hi: true });
    d.solid(292, 45, 78, 42, { color: 'bg', r: 3 });
    d.box(292, 45, 78, 42, { r: 3 });
    ['NAME (A→Z)', 'EDHREC RANK', 'PRICE (HIGH→LOW)'].forEach((label, k) => {
      const y = 49 + k * 12;
      if (k === 1) d.solid(294, y - 1, 74, 11, { color: 'hi', opacity: 30, r: 2 });
      d.text(298, y + 6.5, label, { size: 5.5 });
    });
  });
}

// ── View 2: full card view ──────────────────────────────────────────────────
function drawDetail(d) {
  searchRow(d, 'Counterspell', { back: true });
  d.xbox(32, 60, 110, 154, { r: 7, label: 'CARD IMAGE' });
  d.line(156, 50, 156, 226, { faint: true });

  const field = (y, label, draw) => {
    d.text(166, y, label, { size: 5.5 });
    draw(y + 5);
    d.line(166, y + 18, 370, y + 18, { faint: true });
  };
  field(64, 'NAME', (y) => d.bar(166, y + 1, 70, { strong: true }));
  field(88, 'MANA COST', (y) => [170, 179].forEach((x) => d.circle(x, y + 3, 3.2, { fill: 'hi', hi: true })));
  field(112, 'TYPE', (y) => d.bar(166, y + 1, 40, { strong: true }));
  d.text(166, 136, 'ORACLE TEXT', { size: 5.5 });
  [160, 140, 96].forEach((w, i) => d.bar(166, 142 + i * 7, w));
  d.line(166, 168, 370, 168, { faint: true });
  d.text(166, 180, 'FLAVOR TEXT', { size: 5.5 });
  [150, 110].forEach((w, i) => d.bar(166, 186 + i * 7, w));

  actionBar(d, '⌘↵ SCRYFALL · ⌘⌃↵ EDHREC · ⌘P PRINTS');
  d.at(2, () => {
    d.solid(232, 120, 142, 102, { color: 'bg', r: 6 });
    d.box(232, 120, 142, 102, { r: 6 });
    [
      ['Open in Scryfall', '⌘↵'], ['Open in EDHRec', '⌘⌃↵'], ['Copy card image', '⌘⇧C'],
      ['Bookmark', '⌘B'], ['Show tags', '⌘⇧T'], ['View all prints', '⌘P'],
    ].forEach(([label, keys], k) => {
      const y = 126 + k * 15.5;
      if (k === 0) d.solid(235, y - 1, 136, 14, { color: 'hi', opacity: 30, r: 3 });
      d.text(242, y + 8.5, label.toUpperCase(), { size: 5.5 });
      d.text(366, y + 8.5, keys, { size: 5.5, align: 'right' });
    });
  });
}

// ── View 3: Scryfall Tagger ─────────────────────────────────────────────────
// Traced from the real Raycast window (public/projects/scrycast-tags.webp,
// 750 × 474 CSS px), which the chrome's window matches: 1 px = S units.
const S = 360 / 750;
const U = (x) => 20 + x * S;
const V = (y) => 22 + y * S;

function tagIcon(d, x, y, faint = false) {
  // A luggage tag, pointing left.
  d.poly([[x, y], [x + 3.5, y - 3.5], [x + 9, y - 3.5], [x + 9, y + 3.5], [x + 3.5, y + 3.5]], { closed: true, faint });
  d.circle(x + 3.6, y, 0.9, { faint });
}

function key(d, x1, x2, label) {
  d.box(U(x1), V(444), (x2 - x1) * S, 22 * S, { r: 2, fill: true });
  d.text(U((x1 + x2) / 2), V(458), label, { size: 5.5, align: 'center' });
}

function drawTagger(d) {
  // Search bar: back button, cursor, placeholder.
  d.box(U(18), V(16), 24 * S, 24 * S, { r: 2.5, fill: true });
  d.poly([[U(34), V(28)], [U(25), V(28)]]);
  d.poly([[U(29), V(24)], [U(25), V(28)], [U(29), V(32)]]);
  d.line(U(48), V(17), U(48), V(39));
  d.text(U(52), V(32.5), 'Search...', { size: 8 });

  d.line(U(285), V(55), U(285), V(434), { faint: true });

  d.text(U(16), V(82), 'ORACLE TAGS', { size: 5.5 });
  d.solid(U(8), V(92), 269 * S, 39 * S, { opacity: 8, r: 3 });
  ['counterspell', 'interrupt', 'meme', 'single english word name', 'single target instant/sorcery'].forEach((tag, i) => {
    const y = V(112 + i * 40);
    tagIcon(d, U(20), y);
    d.text(U(44), y + 2.1, tag, { size: 5.8 });
  });
  d.text(U(16), V(318), 'ART TAGS', { size: 5.5 });
  ['rath (origin)', 'rath'].forEach((tag, i) => {
    const y = V(348 + i * 40);
    tagIcon(d, U(20), y);
    d.text(U(44), y + 2.1, tag, { size: 5.8 });
  });

  // The card, cut off by the action bar.
  d.poly([[U(335), V(434)], [U(335), V(76)], [U(343), V(68)], [U(692), V(68)], [U(700), V(76)], [U(700), V(434)]]);
  d.text(U(372), V(107), 'Counterspell', { size: 7 });
  [637, 659].forEach((x) => d.circle(U(x), V(101), 4.2, { fill: 'hi', hi: true }));
  d.xbox(U(375), V(119), 285 * S, 229 * S, { label: 'ART' });
  d.text(U(372), V(366), 'Interrupt', { size: 6 });
  d.poly([[U(375), V(434)], [U(375), V(375)], [U(662), V(375)], [U(662), V(434)]], { faint: true });
  d.text(U(382), V(421), 'Counter target spell.', { size: 7 });

  // Action bar.
  d.box(U(13), V(445), 18 * S, 18 * S, { r: 2 });
  d.text(U(42), V(458), 'Counterspell — Tags', { size: 4.8 });
  d.box(U(174), V(446), 15 * S, 15 * S, { r: 2, faint: true });
  d.text(U(572), V(458), 'Search This Tag', { size: 5.5, align: 'right' });
  key(d, 584, 607, '↵');
  d.line(U(620), V(447), U(620), V(463), { faint: true });
  d.text(U(677), V(458), 'Actions', { size: 5.5, align: 'right' });
  key(d, 689, 711, '⌘');
  key(d, 715, 737, 'K');
}

export const scrycast = {
  id: 'scrycast',
  name: 'Scrycast',
  label: 'Sheet 03 · Scrycast',
  meta: 'Raycast · 750 px',
  // The last step: the whole of the last view, and how to get the app.
  full: {
    title: 'Get it from the Raycast Store',
    note: 'Install Raycast on your Mac, then add Scrycast from the Store.',
    cta: 'Install from the Raycast Store',
  },
  // A real capture of the last view, laid exactly over its drawing: [x, y, w, h]
  // in this story's units, and the corner radii [tl, tr, br, bl].
  screenshot: { src: '/projects/scrycast-tags.webp', box: [20, 22, 360, 227.5], radius: [6, 6, 6, 6], alt: 'Scrycast in Raycast, showing Counterspell’s oracle and art tags beside the card' },
  size: { w: 400, h: 258 },
  frame: [12, 14, 376, 243.5], // the part of `size` that is shown
  // Raycast's window, 750 × 474 px, as in the screenshot.
  chrome(d) {
    d.box(20, 22, 360, 227.5, { r: 6 });
    d.line(20, 48.4, 380, 48.4, { faint: true });
    d.line(20, 230.3, 380, 230.3, { faint: true });
  },
  views: [
    {
      title: 'Search by card',
      summary: 'Search every Magic card from Raycast, with results as a grid of cards.',
      draw: drawSearch,
      features: [
        { title: 'Full Scryfall syntax', note: 'Type a name, or use Scryfall’s filters like t:creature c:red cmc<=3.', box: [26, 27, 200, 16] },
        { title: 'Sort the results', note: 'Sort by name, EDHRec rank or price.', box: [290, 27, 82, 62] },
        { title: 'Cards you own', note: 'Import your ManaBox collection and the cards you own get a tick.', box: [86, 68, 46, 64], marker: [86, 68] },
      ],
    },
    {
      title: 'Full card view',
      summary: 'The card at full size, with its rules text and everything you can do with it.',
      draw: drawDetail,
      features: [
        { title: 'The card itself', note: 'The full card image, so you can read it the way it’s printed.', box: [32, 60, 110, 154] },
        { title: 'Rules and details', note: 'Name, mana cost, type line, oracle text and flavour text.', box: [160, 58, 212, 146] },
        { title: 'Keyboard actions', note: 'Open the card on Scryfall or EDHRec, copy its image, bookmark it, see its tags or every printing.', box: [232, 120, 142, 102] },
      ],
    },
    {
      title: 'Scryfall Tagger',
      summary: 'Every tag the Scryfall community has given a card, next to the card itself.',
      draw: drawTagger,
      features: [
        { title: 'Oracle tags', note: 'Oracle tags describe what a card does, like counterspell or interrupt.', box: [23.8, 51.8, 129.6, 110.4] },
        { title: 'Art tags', note: 'Art tags describe what’s in the illustration.', box: [23.8, 166, 129.6, 64.3] },
        { title: 'Search by tag', note: 'Press Enter on a tag to find every other card with it.', box: [245.6, 233.2, 116, 14.4] },
      ],
    },
  ],
};
