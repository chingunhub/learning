/** A small line clear lives entirely in the result banner, even on a phone.
 * The tick is the static fallback for reduced motion and later passes. */
export function Celebrate({ first }: { first: boolean }) {
  return (
    <svg viewBox="0 0 34 24" className={first ? 'pass-mark first' : 'pass-mark'} aria-hidden="true">
      <g className="pass-row">
        <path fill="currentColor" d="M2 14h5v5H2zM8 14h5v5H8zM20 14h5v5h-5zM26 14h5v5h-5z" />
        <rect className="pass-tile" x="14" y="14" width="5" height="5" rx=".8" fill="currentColor" />
      </g>
      <path
        className="pass-tick"
        d="M9 12l5 5L25 6"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
