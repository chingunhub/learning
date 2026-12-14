/** A single stroke weight at editor and navigation sizes. */
const paths = {
  map: 'M10 3h4v4h-4zM3 17h5v4H3zM16 17h5v4h-5zM12 7v5M5.5 17v-5h13v5',
  menu: 'M3 5h18M3 12h18M3 19h18',
  outline: 'M3 4h18v16H3z M9 4v16M5.8 8h.4m-.4 4h.4',
  close: 'M6 6l12 12M18 6 6 18',
  minimize: 'M5 13h14',
  detach: 'M9 5H5v14h14v-4M13 4h7v7M10 14 20 4',
  attach: 'M10 4H4v16h16v-6M20 4 10 14M10 7v7h7',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  shrink: 'M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5',
  next: 'M9 5l7 7-7 7',
  right: 'M4 12h16m-7-7 7 7-7 7',
  left: 'M20 12H4m7-7-7 7 7 7',
  up: 'm5 15 7-7 7 7',
  down: 'm5 9 7 7 7-7',
  book: 'M3 5q4-2 9 1 5-3 9-1v14q-4-2-9 1-5-3-9-1z M12 6v14',
  code: 'm7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  lock: 'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  check: 'm4 12 5 5 11-11',
  mic: 'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 10v2a7 7 0 0 0 14 0v-2M12 19v3',
  muted: 'M3 3l18 18M9 9v3a3 3 0 0 0 5 2m1-4V5a3 3 0 0 0-5-2M5 10v2a7 7 0 0 0 12 5m2-4v-3M12 19v3',
  send: 'm3 4 18 8-18 8 3-8z M6 12h15',
  settings:
    'M4 6h6m4 0h6M4 12h11m4 0h1M4 18h2m4 0h10M14 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M19 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M10 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  chat: 'M20 14a4 4 0 0 1-4 4H9l-5 3V8a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4zM8 10h8M8 13h5',
  refresh: 'M4 10a8 8 0 1 1 2 8M4 4v6h6',
  folder: 'M3 5h7l2 3h9v11H3z',
  terminal: 'm4 6 6 6-6 6m9 0h7',
  pause: 'M8 5h2v14H8zM14 5h2v14h-2z',
  step: 'M5 5v14l11-7zM19 5v14',
  back: 'M15 5l-7 7 7 7',
  film: 'M3 5h18v14H3zM7 5v14M17 5v14M3 10h4m-4 4h4m10-4h4m-4 4h4M11 10l3 2-3 2z',
  play: 'M6 4v16l14-8z',
  more: 'M4 12h.4m7.4 0h.4m7.4 0h.4',
  monitor: 'M3 4h18v13H3zM12 17v3m-4 1h8',
  dark: 'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10z',
  light:
    'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v1m0 18v1M2 12h1m18 0h1M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  auto: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 3v18m3-17v16m3-14v12',
  power: 'M12 2v10M6 6a9 9 0 1 0 12 0',
  search: 'M16 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0m-2 4 6 6',
  new: 'M12 4v16M4 12h16',
  file: 'M5 3h9l5 5v13H5zM14 3v5h5M9 12h6M9 16h4',
  drag: 'M9 5v.2m6-.2v.2M9 12v.2m6-.2v.2M9 19v.2m6-.2v.2',
  bug: 'M6 10a6 6 0 0 1 12 0v5a6 6 0 0 1-12 0z M6 10h12m-6 1v10M7 6 4 3m13 3 3-3M6 11 2 9m4 6H2m5 3-4 3m15-10 4-2m-4 6h4m-5 3 4 3',
  copy: 'M9 9h11v12H9zM15 5V3H4v13h1',
  key: 'M3 5h18v14H3zM6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M9 15h6',
  wrap: 'M3 5h18M3 11h14a4 4 0 0 1 0 8h-5m3-3-3 3 3 3M3 17h4',
  bookmark: 'M6 3h12v18l-6-4-6 4z',
  plot: 'M3 4v16h18 M6 15l5-7 4 4 6-8',
  resize: 'M7 19 19 7M13 19l6-6',
};
export function Icon({ name, size = 17 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      className="icon"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'more' || name === 'drag' ? 3 : 1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
