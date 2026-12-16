import { Blueprint, Box, Line, Bar, XBox, Label, Marker, Dim } from './Blueprint';

const HIGHLIGHT = '#F98585';

// Turns a list of y values into an evenly spaced polyline across [x0, x1].
function series(x0, x1, ys) {
  const step = (x1 - x0) / (ys.length - 1);
  return ys.map((y, i) => `${x0 + i * step},${y}`).join(' ');
}

// ── Cardiogram: F1 race companion, iPad landscape ───────────────────────────
export function CardiogramMockup() {
  const rows = Array.from({ length: 10 }, (_, i) => i);
  return (
    <Blueprint
      label="Sheet 01 · Cardiogram"
      meta="iPad · landscape"
      title="Wireframe of Cardiogram's timing view on an iPad: a tab bar, a status banner, a ten-row timing tower and a lap-time chart."
      viewBox="0 0 400 290"
      notes={[
        'A tab bar switches between six full-screen views: timing, track map, telemetry, strategy, race control and weather.',
        'The timing tower shows tyres, stint length, gaps and sector times for every car.',
        'Lap-time analysis compares drivers over a 5–10 lap window, with rolling averages.',
      ]}
    >
      <Dim x1={20} x2={380} y={12} label="1180 PX" />

      {/* Device */}
      <Box x={20} y={24} w={360} h={256} r={14} />
      <Box x={30} y={34} w={340} h={236} r={4} />

      {/* Tab bar */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Bar key={i} x={42 + i * 44} y={43} w={i === 0 ? 26 : 22} strong={i === 0} />
      ))}
      <rect x={40} y={51} width={30} height={2} stroke="none" fill={HIGHLIGHT} />
      <Line x1={30} y1={54} x2={370} y2={54} faint />

      {/* Race status banner */}
      <Box x={38} y={60} w={324} h={14} fill />
      <rect x={43} y={64} width={6} height={6} stroke="none" fill={HIGHLIGHT} />
      <Bar x={54} y={65.5} w={40} strong />
      <Bar x={300} y={65.5} w={54} />

      {/* Timing tower */}
      {rows.map((i) => {
        const y = 82 + i * 17;
        return (
          <g key={i}>
            {i > 0 && <Line x1={38} y1={y} x2={218} y2={y} faint />}
            <Label x={48} y={y + 11} anchor="middle">{i + 1}</Label>
            <Bar x={58} y={y + 7} w={28} strong />
            <circle cx={100} cy={y + 8.5} r={4} />
            <Bar x={112} y={y + 7} w={16} />
            <Bar x={136} y={y + 7} w={22} />
            <Bar x={164} y={y + 7} w={20} />
            {[0, 1, 2].map((s) => (
              <rect
                key={s}
                x={192 + s * 8} y={y + 6.5} width={6} height={4}
                fill="currentColor"
                fillOpacity={(i + s) % 3 === 0 ? 0.85 : 0.15}
              />
            ))}
          </g>
        );
      })}

      {/* Lap-time analysis */}
      <Box x={228} y={82} w={134} h={170} r={2} />
      <Bar x={236} y={90} w={60} strong />
      <Line x1={240} y1={106} x2={240} y2={236} faint />
      <Line x1={240} y1={236} x2={354} y2={236} faint />
      {[130, 160, 190, 220].map((y) => (
        <Line key={y} x1={240} y1={y} x2={354} y2={y} faint dashed />
      ))}
      <polyline points={series(244, 352, [150, 142, 156, 138, 146, 132, 140, 128])} strokeOpacity={0.45} />
      <polyline points={series(244, 352, [190, 176, 184, 170, 178, 168, 160, 166])} strokeOpacity={0.45} />
      <polyline points={series(244, 352, [214, 200, 206, 188, 196, 180, 186, 172])} stroke={HIGHLIGHT} strokeWidth="2" />

      <Marker x={34} y={44} n={1} />
      <Marker x={38} y={84} n={2} />
      <Marker x={362} y={84} n={3} />
    </Blueprint>
  );
}

// ── Elder Dragon Actuary: Commander game log, phone ─────────────────────────
function Phone({ x, y = 14, children }) {
  return (
    <g>
      <Box x={x} y={y} w={124} h={258} r={16} />
      <Box x={x + 6} y={y + 6} w={112} h={246} r={11} faint />
      <rect x={x + 46} y={y + 11} width={32} height={6} rx={3} fill="currentColor" fillOpacity={0.85} stroke="none" />
      {children}
    </g>
  );
}

export function ElderDragonActuaryMockup() {
  const seatWins = [44, 62, 30, 52];
  // Win-rate ring: radius 28 → circumference ≈ 176.
  const ring = 2 * Math.PI * 28;
  return (
    <Blueprint
      label="Sheet 02 · Elder Dragon Actuary"
      meta="Phone · 2 screens"
      title="Wireframe of Elder Dragon Actuary on two phones: a seat-by-seat game logging form, and a stats screen with a win-rate ring and win rate by seat."
      viewBox="0 0 400 296"
      notes={[
        'Log 2–6 player games seat by seat, with commander search from Scryfall.',
        'Win rate overall, by commander and by seat position.',
        'Everything stays in the browser, with JSON and CSV export.',
      ]}
    >
      {/* Screen A: log a game */}
      <Phone x={56}>
        <Bar x={70} y={40} w={46} h={4} strong />
        {[0, 1, 2, 3].map((i) => {
          const y = 54 + i * 40;
          const winner = i === 1;
          return (
            <g key={i}>
              <Box x={70} y={y} w={96} h={34} r={3} fill={winner} />
              <circle cx={82} cy={y + 17} r={7} />
              <Label x={82} y={y + 20} anchor="middle">{i + 1}</Label>
              <Bar x={94} y={y + 11} w={48} strong />
              <Bar x={94} y={y + 20} w={32} />
              <circle
                cx={156} cy={y + 17} r={4}
                fill={winner ? HIGHLIGHT : 'none'}
                stroke={winner ? HIGHLIGHT : 'currentColor'}
              />
            </g>
          );
        })}
        <rect x={70} y={232} width={96} height={22} rx={3} fill="currentColor" stroke="none" />
        <Label x={118} y={246} anchor="middle" invert>SAVE GAME</Label>
      </Phone>

      {/* Screen B: stats */}
      <Phone x={220}>
        <Bar x={234} y={40} w={34} h={4} strong />
        <Box x={318} y={35} w={14} h={14} r={2} />
        <polyline points="325,39 325,45" />
        <polyline points="322,42.5 325,45.5 328,42.5" />

        <circle cx={282} cy={92} r={28} strokeWidth="6" strokeOpacity={0.15} style={{ vectorEffect: 'none' }} />
        <circle
          cx={282} cy={92} r={28}
          strokeWidth="6" stroke={HIGHLIGHT}
          strokeDasharray={`${ring * 0.38} ${ring}`}
          transform="rotate(-90 282 92)"
          style={{ vectorEffect: 'none' }}
        />
        <Label x={282} y={95} anchor="middle">WIN %</Label>

        {seatWins.map((w, i) => {
          const y = 140 + i * 14;
          return (
            <g key={i}>
              <Label x={234} y={y + 5}>{`S${i + 1}`}</Label>
              <rect x={250} y={y} width={78} height={6} fill="currentColor" fillOpacity={0.1} stroke="none" />
              <rect x={250} y={y} width={w} height={6} fill="currentColor" fillOpacity={0.85} stroke="none" />
            </g>
          );
        })}

        {[0, 1, 2].map((i) => {
          const y = 206 + i * 16;
          return (
            <g key={i}>
              <Line x1={234} y1={y - 4} x2={330} y2={y - 4} faint />
              <Bar x={234} y={y + 2} w={50} strong />
              <Bar x={306} y={y + 2} w={22} />
            </g>
          );
        })}
      </Phone>

      <Label x={118} y={290} anchor="middle">LOG A GAME</Label>
      <Label x={282} y={290} anchor="middle">STATS</Label>

      <Marker x={68} y={56} n={1} />
      <Marker x={256} y={66} n={2} />
      <Marker x={340} y={35} n={3} />
    </Blueprint>
  );
}

// ── Scrycast: Raycast extension ─────────────────────────────────────────────
export function ScrycastMockup() {
  const names = [58, 72, 46, 64, 52, 68, 40];
  const owned = [true, false, true, true, false, false, true];
  return (
    <Blueprint
      label="Sheet 03 · Scrycast"
      meta="Raycast · 750 px"
      title="Wireframe of Scrycast in Raycast: a search bar with a Scryfall query, a list of cards with owned markers, a card detail pane and a keyboard action bar."
      viewBox="0 0 400 258"
      notes={[
        'Search the whole Scryfall database with its full query syntax.',
        'Cards from your imported ManaBox collection are marked as owned.',
        'Keyboard actions open EDHRec, Tagger tags, every printing and more.',
      ]}
    >
      <Dim x1={20} x2={380} y={10} label="750 PX" />

      {/* Window + search */}
      <Box x={20} y={22} w={360} h={226} r={10} />
      <circle cx={44} cy={35} r={4.5} />
      <line x1={47.5} y1={38.5} x2={51} y2={42} />
      <Label x={60} y={39} size={9}>t:creature c:red cmc&lt;=3</Label>
      <Box x={300} y={29} w={70} h={14} r={3} />
      <Bar x={306} y={34.5} w={38} />
      <polyline points="356,34 360,38 364,34" />
      <Line x1={20} y1={50} x2={380} y2={50} faint />

      {/* Results */}
      {names.map((w, i) => {
        const y = 56 + i * 24;
        return (
          <g key={i}>
            {i === 1 && <rect x={24} y={y} width={142} height={22} rx={4} fill="currentColor" fillOpacity={0.08} stroke="none" />}
            <rect x={30} y={y + 3} width={12} height={16} rx={1.5} />
            <Bar x={50} y={y + 6} w={w} strong />
            <Bar x={50} y={y + 13} w={w * 0.6} />
            {owned[i] && <polyline points={`${150},${y + 11} ${153},${y + 14} ${159},${y + 7}`} stroke={HIGHLIGHT} strokeWidth="2" />}
          </g>
        );
      })}
      <Line x1={170} y1={50} x2={170} y2={226} faint />

      {/* Detail */}
      <XBox x={182} y={60} w={72} h={100} r={4} label="CARD" />
      <Bar x={266} y={64} w={78} strong />
      <Bar x={266} y={74} w={56} />
      <Bar x={266} y={90} w={96} />
      <Bar x={266} y={98} w={90} />
      <Bar x={266} y={106} w={60} />
      <Line x1={182} y1={172} x2={368} y2={172} faint />
      {[180, 188, 196, 204].map((y, i) => (
        <Bar key={y} x={182} y={y} w={[180, 172, 186, 110][i]} />
      ))}

      {/* Action bar */}
      <Line x1={20} y1={226} x2={380} y2={226} faint />
      <Label x={40} y={240}>↵ DETAILS · ⌘↵ SCRYFALL · ⌘P PRINTS</Label>
      <Label x={368} y={240} anchor="end">ACTIONS ⌘K</Label>

      <Marker x={28} y={27} n={1} />
      <Marker x={164} y={60} n={2} />
      <Marker x={26} y={230} n={3} />
    </Blueprint>
  );
}
