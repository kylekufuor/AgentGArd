/**
 * AgentGard icon set.
 *
 * Drawn by hand for this product. No icon library is installed and none
 * should be. The rules below are the whole system, and every glyph obeys
 * all of them:
 *
 *   grid          24 x 24, live area inset 2 on every side
 *   stroke        1.5 device pixels at every rendered size (see strokeFor)
 *   caps / joins  round, always
 *   corners       1.4 - 1.8 radius on rectangles, never square, never pill
 *   fills         none, ever. The brand shield is the only filled mark.
 *   motif         a horizontal "scan line" runs through the security glyphs,
 *                 which is what ties the family together
 *
 * Adding a glyph means drawing it to those rules, not importing one.
 */

const GLYPHS = {
  /* ── Security ──────────────────────────────────────────────── */
  shield: (
    <>
      <path d="M12 3.2 4.8 5.9v5.3c0 4.1 3 6.9 7.2 8.7 4.2-1.8 7.2-4.6 7.2-8.7V5.9L12 3.2Z" />
      <path d="M5 12.3h14" />
    </>
  ),
  lock: (
    <>
      <path d="M7.6 10.4V8.1a4.4 4.4 0 0 1 8.8 0v2.3" />
      <path d="M6.3 10.4h11.4a1.5 1.5 0 0 1 1.5 1.5v6.3a1.5 1.5 0 0 1-1.5 1.5H6.3a1.5 1.5 0 0 1-1.5-1.5v-6.3a1.5 1.5 0 0 1 1.5-1.5Z" />
      <path d="M12 13.9v2" />
    </>
  ),
  key: (
    <>
      <circle cx="7.6" cy="12" r="3.4" />
      <path d="M11 12h9.4" />
      <path d="M17.4 12v3.1" />
      <path d="M14.6 12v2.2" />
    </>
  ),

  /* ── The three scan surfaces ───────────────────────────────── */
  surfaceInput: (
    <>
      <path d="M9.2 5.4H6.6a1.7 1.7 0 0 0-1.7 1.7v9.8a1.7 1.7 0 0 0 1.7 1.7h2.6" />
      <path d="M14.8 5.4h2.6a1.7 1.7 0 0 1 1.7 1.7v9.8a1.7 1.7 0 0 1-1.7 1.7h-2.6" />
      <path d="m10.9 9.6 2.4 2.4-2.4 2.4" />
    </>
  ),
  surfaceTool: (
    <>
      <path d="M8.2 5.4h9.6a1.7 1.7 0 0 1 1.7 1.7v9.8a1.7 1.7 0 0 1-1.7 1.7H8.2a1.7 1.7 0 0 1-1.7-1.7V7.1a1.7 1.7 0 0 1 1.7-1.7Z" />
      <path d="M6.5 9.5H3.3" />
      <path d="M6.5 14.5H3.3" />
      <path d="M9.8 12h6.2" />
    </>
  ),
  surfaceOutput: (
    <>
      <path d="M12.4 5.4H6.6a1.7 1.7 0 0 0-1.7 1.7v9.8a1.7 1.7 0 0 0 1.7 1.7h5.8" />
      <path d="M10.6 12h9.5" />
      <path d="m17.2 9.1 2.9 2.9-2.9 2.9" />
    </>
  ),

  /* ── Detection ─────────────────────────────────────────────── */
  gauge: (
    <>
      <path d="M4.7 17.3a8.3 8.3 0 1 1 14.6 0" />
      <path d="m12 17.3 3.6-6.2" />
      <circle cx="12" cy="17.3" r="1.1" />
    </>
  ),
  sieve: (
    <>
      <path d="M4.7 5.6h14.6l-5.6 6.6v6.2l-3.4-1.9v-4.3L4.7 5.6Z" />
      <path d="M7.9 9.2h8.2" />
    </>
  ),
  feed: (
    <>
      <path d="M4.7 7.2h14.6" />
      <path d="M4.7 12h14.6" />
      <path d="M4.7 16.8h9.3" />
      <circle cx="19.3" cy="16.8" r="1.3" />
    </>
  ),
  branch: (
    <>
      <circle cx="7.9" cy="6.4" r="2" />
      <circle cx="7.9" cy="17.6" r="2" />
      <circle cx="16.9" cy="17.6" r="2" />
      <path d="M7.9 8.4v7.2" />
      <path d="M7.9 12h6.6a2.4 2.4 0 0 1 2.4 2.4v1.2" />
    </>
  ),
  archive: (
    <>
      <path d="M4.8 8.7h14.4v9.1a1.8 1.8 0 0 1-1.8 1.8H6.6a1.8 1.8 0 0 1-1.8-1.8V8.7Z" />
      <path d="M3.6 4.6h16.8v4.1H3.6z" />
      <path d="M10 12.6h4" />
    </>
  ),

  /* ── Interface ─────────────────────────────────────────────── */
  menu: (
    <>
      <path d="M4.6 7.2h14.8" />
      <path d="M4.6 12h14.8" />
      <path d="M4.6 16.8h9.8" />
    </>
  ),
  terminal: (
    <>
      <path d="M5.4 4.6h13.2a1.8 1.8 0 0 1 1.8 1.8v11.2a1.8 1.8 0 0 1-1.8 1.8H5.4a1.8 1.8 0 0 1-1.8-1.8V6.4a1.8 1.8 0 0 1 1.8-1.8Z" />
      <path d="M3.6 8.1h16.8" />
      <path d="m7.4 11.4 2.6 2.6-2.6 2.6" />
      <path d="M12.6 16.6h4" />
    </>
  ),
  doc: (
    <>
      <path d="M6.7 3.7h6.5l5.1 5.1v11.5a1.8 1.8 0 0 1-1.8 1.8H6.7a1.8 1.8 0 0 1-1.8-1.8V5.5a1.8 1.8 0 0 1 1.8-1.8Z" />
      <path d="M13.2 3.7v5.1h5.1" />
      <path d="M8.5 14h7" />
      <path d="M8.5 17.3h4.6" />
    </>
  ),
  copy: (
    <>
      <path d="M9.6 8.8h9.1a1.7 1.7 0 0 1 1.7 1.7v9.1a1.7 1.7 0 0 1-1.7 1.7H9.6a1.7 1.7 0 0 1-1.7-1.7v-9.1a1.7 1.7 0 0 1 1.7-1.7Z" />
      <path d="M5.3 15.2h-.6a1.7 1.7 0 0 1-1.7-1.7V4.4a1.7 1.7 0 0 1 1.7-1.7h9.1a1.7 1.7 0 0 1 1.7 1.7V5" />
      <path d="M11.8 15.1h4.7" />
    </>
  ),
  mail: (
    <>
      <path d="M4.6 6.4h14.8a1.5 1.5 0 0 1 1.5 1.5v8.2a1.5 1.5 0 0 1-1.5 1.5H4.6a1.5 1.5 0 0 1-1.5-1.5V7.9a1.5 1.5 0 0 1 1.5-1.5Z" />
      <path d="m3.4 8 8.6 5.4L20.6 8" />
    </>
  ),

  /* ── Verdict ───────────────────────────────────────────────── */
  check: <path d="m5.1 12.6 4.8 4.8L18.9 6.6" />,
  close: (
    <>
      <path d="m6.6 6.6 10.8 10.8" />
      <path d="M17.4 6.6 6.6 17.4" />
    </>
  ),
  plus: (
    <>
      <path d="M12 5.4v13.2" />
      <path d="M5.4 12h13.2" />
    </>
  ),
  minus: <path d="M5.4 12h13.2" />,

  /* ── Direction ─────────────────────────────────────────────── */
  arrowRight: (
    <>
      <path d="M4.6 12h14.8" />
      <path d="m13.9 6.6 5.5 5.4-5.5 5.4" />
    </>
  ),
  arrowUpRight: (
    <>
      <path d="M7.4 16.6 16.6 7.4" />
      <path d="M8.8 7.4h7.8v7.8" />
    </>
  ),
} as const;

export type IconName = keyof typeof GLYPHS;

/**
 * Optical stroke lock. The rendered stroke is 1.5 device pixels whatever
 * the box size, so a 14px icon in a label and a 28px icon in a card read
 * as the same hand rather than the same file scaled.
 */
function strokeFor(size: number) {
  return Number(((1.5 * 24) / size).toFixed(3));
}

export function Icon({
  name,
  size = 20,
  className,
  style,
}: {
  name: IconName;
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      aria-hidden="true"
      focusable="false"
    >
      {GLYPHS[name]}
    </svg>
  );
}

/**
 * The brand shield. Filled, not stroked, because it is a mark and not an
 * icon. Kept here so the two never drift apart.
 */
export function GardMark({
  size = 22,
  className,
  color = "var(--accent)",
}: {
  size?: number;
  className?: string;
  color?: string;
}) {
  return (
    <svg
      width={size}
      height={Math.round(size * (38 / 32))}
      viewBox="0 0 32 38"
      fill="none"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <line
        x1="16"
        y1="2"
        x2="16"
        y2="0"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect x="4" y="2" width="24" height="15" rx="5" fill={color} />
      <rect x="7" y="6" width="7" height="4.5" rx="2" fill="#fff" />
      <rect x="18" y="6" width="7" height="4.5" rx="2" fill="#fff" />
      <path
        d="M16 37C16 37 2 29 2 21L2 15 16 11 30 15 30 21C30 29 16 37 16 37Z"
        fill={color}
      />
      <path
        d="M8 22L13 27 24 16"
        fill="none"
        stroke="#fff"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
