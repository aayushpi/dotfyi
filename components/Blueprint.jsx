// Blueprint / wireframe drawing kit.
//
// Every mark is drawn in `currentColor` (the site's ink), so the same drawing
// reads as a wireframe in light mode (navy on pink) and as a blueprint in dark
// mode (pink on navy). Coral is reserved for numbered annotation markers.
//
// Usage:
//   <Blueprint label="Sheet 01 · Cardiogram" meta="iPad · 1:4" viewBox="0 0 400 300"
//     title="Wireframe of …" notes={['First note', 'Second note']}>
//     <Box x={20} y={20} w={360} h={260} r={12} />
//     <Marker x={30} y={30} n={1} />
//   </Blueprint>

const HIGHLIGHT = '#F98585';
const MARKER_INK = '#2c3e50'; // fixed: navy on coral passes contrast in both themes
const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';

export function Blueprint({ label, meta, title, viewBox = '0 0 400 300', notes = [], children }) {
  return (
    <figure className="m-0 mt-3 mb-1">
      <div className="blueprint-grid border border-border-subtle rounded-sm text-ink">
        <svg
          viewBox={viewBox}
          role="img"
          aria-label={title}
          className="blueprint-drawing block w-full h-auto"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
        >
          {children}
        </svg>
        {(label || meta) && (
          <div className="flex flex-wrap justify-between gap-x-4 border-t border-border-subtle px-3 py-1.5 font-mono text-[11px] leading-4 uppercase tracking-[0.08em]">
            <span className="whitespace-nowrap">{label}</span>
            <span className="whitespace-nowrap">{meta}</span>
          </div>
        )}
      </div>
      {notes.length > 0 && (
        <figcaption>
          <ol className="list-none p-0 m-0 mt-3 flex flex-col gap-1.5 text-[15px] leading-[1.45]">
            {notes.map((note, i) => (
              <li key={i} className="grid grid-cols-[20px_1fr] gap-2.5 items-start">
                <span
                  aria-hidden="true"
                  className="mt-[2px] w-[18px] h-[18px] rounded-full flex items-center justify-center font-mono text-[10px] font-semibold"
                  style={{ background: HIGHLIGHT, color: MARKER_INK }}
                >
                  {i + 1}
                </span>
                <span>{note}</span>
              </li>
            ))}
          </ol>
        </figcaption>
      )}
    </figure>
  );
}

// ── Primitives (SVG user units) ─────────────────────────────────────────────

/** Outline: frames, devices, panels, inputs. */
export function Box({ x, y, w, h, r = 0, dashed = false, fill = false, faint = false }) {
  return (
    <rect
      x={x} y={y} width={w} height={h} rx={r}
      strokeDasharray={dashed ? '3 3' : undefined}
      strokeOpacity={faint ? 0.45 : 1}
      fill={fill ? 'currentColor' : 'none'}
      fillOpacity={fill ? 0.07 : undefined}
    />
  );
}

/** A straight line; `faint` for dividers and guides. */
export function Line({ x1, y1, x2, y2, faint = false, dashed = false }) {
  return (
    <line
      x1={x1} y1={y1} x2={x2} y2={y2}
      strokeOpacity={faint ? 0.35 : 1}
      strokeDasharray={dashed ? '3 3' : undefined}
    />
  );
}

/** Greeked text: `strong` for headings and names, default for body copy. */
export function Bar({ x, y, w, h = 3, strong = false }) {
  return (
    <rect x={x} y={y} width={w} height={h} stroke="none" fill="currentColor" fillOpacity={strong ? 0.85 : 0.3} />
  );
}

/** Crossed box: an image, chart or media placeholder. */
export function XBox({ x, y, w, h, r = 0, label }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={r} fill="currentColor" fillOpacity={0.05} />
      <line x1={x} y1={y} x2={x + w} y2={y + h} strokeOpacity={0.35} />
      <line x1={x + w} y1={y} x2={x} y2={y + h} strokeOpacity={0.35} />
      {label && (
        <Label x={x + w / 2} y={y + h / 2 + 3} anchor="middle" plate>
          {label}
        </Label>
      )}
    </g>
  );
}

/** Small mono label. `plate` puts the page colour behind it so it sits on lines. */
export function Label({ x, y, children, anchor = 'start', size = 8, plate = false, invert = false }) {
  const text = (
    <text
      x={x} y={y}
      textAnchor={anchor}
      stroke="none"
      fill={invert ? 'var(--color-bg)' : 'currentColor'}
      fontFamily={MONO}
      fontSize={size}
      letterSpacing="0.06em"
    >
      {children}
    </text>
  );
  if (!plate) return text;
  const width = String(children).length * size * 0.66 + 8;
  const left = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x - 4;
  return (
    <g>
      <rect x={left} y={y - size} width={width} height={size + 5} stroke="none" style={{ fill: 'var(--color-bg)' }} />
      {text}
    </g>
  );
}

/** Numbered coral marker; pair it with the same-numbered entry in `notes`. */
export function Marker({ x, y, n }) {
  return (
    <g>
      <circle cx={x} cy={y} r={7} fill={HIGHLIGHT} stroke={MARKER_INK} />
      <text
        x={x} y={y + 3} textAnchor="middle" stroke="none" fill={MARKER_INK}
        fontFamily={MONO} fontSize={8} fontWeight="700"
      >
        {n}
      </text>
    </g>
  );
}

/** Horizontal dimension line with end ticks and a centred measure. */
export function Dim({ x1, x2, y, label }) {
  return (
    <g>
      <line x1={x1} y1={y - 4} x2={x1} y2={y + 4} />
      <line x1={x2} y1={y - 4} x2={x2} y2={y + 4} />
      <line x1={x1} y1={y} x2={x2} y2={y} />
      {label && (
        <Label x={(x1 + x2) / 2} y={y + 3} anchor="middle" plate>
          {label}
        </Label>
      )}
    </g>
  );
}
