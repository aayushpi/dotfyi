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

// ── View 2: Scryfall Tagger ─────────────────────────────────────────────────
function tagIcon(d, x, y) {
  d.poly([[x, y], [x + 5, y], [x + 8, y + 3], [x + 5, y + 6], [x, y + 6]], { closed: true });
}

function drawTagger(d) {
  searchRow(d, 'Lightning Bolt — Tags', { back: true });
  d.text(28, 62, 'ORACLE TAGS', { size: 5.5 });
  [64, 48, 72, 40].forEach((w, i) => {
    const y = 67 + i * 17;
    if (i === 0) d.solid(24, y - 2, 172, 16, { opacity: 8, r: 3 });
    tagIcon(d, 32, y + 3);
    d.bar(46, y + 4.5, w, { strong: i === 0 });
  });
  d.text(28, 146, 'ART TAGS', { size: 5.5 });
  [56, 80, 44].forEach((w, i) => {
    const y = 151 + i * 17;
    tagIcon(d, 32, y + 3);
    d.bar(46, y + 4.5, w);
  });
  d.line(200, 50, 200, 226, { faint: true });
  d.xbox(236, 60, 100, 140, { r: 6, label: 'CARD' });
  d.bar(236, 208, 70, { strong: true });
  d.bar(236, 215, 90);

  d.until(2, () => actionBar(d, '↵ SEARCH TAG · ⌘↵ OPEN ON SCRYFALL'));
  d.at(2, () => {
    d.solid(24, 65, 172, 16, { color: 'hi', opacity: 30, r: 3 });
    d.solid(28, 232, 60, 11, { color: 'hi', r: 2 });
    d.text(32, 239.5, '↵ SEARCH TAG', { size: 5.5 });
    d.text(96, 239.5, '· ⌘↵ OPEN ON SCRYFALL', { size: 5.5 });
    d.text(368, 239.5, 'ACTIONS ⌘K', { size: 5.5, align: 'right' });
  });
}

// ── View 3: full card view ──────────────────────────────────────────────────
function drawDetail(d) {
  searchRow(d, 'Lightning Bolt', { back: true });
  d.xbox(32, 60, 110, 154, { r: 7, label: 'CARD IMAGE' });
  d.line(156, 50, 156, 226, { faint: true });

  const field = (y, label, draw) => {
    d.text(166, y, label, { size: 5.5 });
    draw(y + 5);
    d.line(166, y + 18, 370, y + 18, { faint: true });
  };
  field(64, 'NAME', (y) => d.bar(166, y + 1, 70, { strong: true }));
  field(88, 'MANA COST', (y) => d.circle(170, y + 3, 3.2, { fill: 'hi', hi: true }));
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
  size: { w: 400, h: 258 },
  frame: [12, 14, 376, 242], // the part of `size` that is shown
  chrome(d) {
    d.box(20, 22, 360, 226, { r: 10 });
    d.line(20, 50, 380, 50, { faint: true });
    d.line(20, 228, 380, 228, { faint: true });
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
      title: 'Scryfall Tagger',
      summary: 'Every tag the Scryfall community has given a card, next to the card itself.',
      draw: drawTagger,
      features: [
        { title: 'Oracle tags', note: 'Oracle tags describe what a card does, like burn or removal.', box: [24, 54, 174, 82] },
        { title: 'Art tags', note: 'Art tags describe what’s in the illustration.', box: [24, 138, 174, 68] },
        { title: 'Search by tag', note: 'Press Enter on a tag to find every other card with it, or open the search on Scryfall.', box: [22, 230, 180, 16] },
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
  ],
};
