import { createContext, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { askTutor } from '../components/tutorEvents';
import { Icon } from '../components/Icon';
import { PIECE_COLORS } from './GridViz';

export const LabReset = createContext(0);

/** A lesson experiment owns only its local state. Reset never touches a learner's files.
 * The plain-language result doubles as the mentor's description of the experiment. */
export function Lab({
  title,
  reset,
  result,
  children,
}: {
  title: string;
  reset: () => void;
  result: string;
  children: ReactNode;
}) {
  // Announce the settled observation. A running animation can change this text every frame.
  // Reset also stops nested timers such as a playing Timeline.
  const [take, restart] = useState(0);
  const [settled, announce] = useState(result);
  useEffect(() => {
    const timer = window.setTimeout(() => announce(result), 260);
    return () => clearTimeout(timer);
  }, [result]);
  return (
    <section className="lab" aria-label={title} data-lab={title}>
      <header>
        <strong>{title}</strong>
        <span className="lab-tools">
          <button
            className="icon-btn"
            type="button"
            title="Ask the mentor about this result"
            aria-label="Ask about this experiment"
            onClick={() => askTutor('In “' + title + '” I got “' + result + '”. Can you help me trace why?')}
          >
            <Icon name="chat" size={15} />
            <span>Ask</span>
          </button>
          <button
            className="icon-btn"
            type="button"
            onClick={() => {
              reset();
              restart((n) => n + 1);
            }}
          >
            <Icon name="refresh" size={15} />
            Reset
          </button>
        </span>
      </header>
      <div className="lab-body">
        <LabReset value={take}>{children}</LabReset>
      </div>
      <output className="lab-result" aria-live="off">
        {result}
      </output>
      <span role="status" className="lab-announce">
        {settled}
      </span>
    </section>
  );
}

export function Matrix({
  rows,
  name,
  press,
  marked = [],
  size = 36,
}: {
  rows: string[];
  name: string;
  press?: (r: number, c: number) => void;
  marked?: string[];
  size?: number;
}) {
  const style = { '--cols': rows[0].length, '--size': size + 'px' } as CSSProperties;
  return (
    <div className="matrix" role={press ? 'group' : 'img'} aria-label={name} style={style}>
      {rows.map((row, r) =>
        [...row].map((cell, c) => {
          const key = r + ',' + c;
          const occupied = cell !== '.';
          const label = `row ${r}, column ${c} · ${occupied ? 'filled' : 'empty'}`;
          const props = {
            className: [
              'cell',
              occupied && 'occupied',
              cell === '!' && 'overlap',
              marked.includes(key) && 'changed',
            ]
              .filter(Boolean)
              .join(' '),
            style: {
              '--tint': PIECE_COLORS[cell] ?? (cell === '!' ? '#e74d72' : '#25304a'),
            } as CSSProperties,
          };
          return press ? (
            <button
              key={key}
              type="button"
              title={label}
              aria-label={label}
              aria-pressed={occupied}
              {...props}
              onClick={() => press(r, c)}
            />
          ) : (
            <span key={key} {...props}>
              {cell === '!' ? '×' : ''}
            </span>
          );
        }),
      )}
    </div>
  );
}

export function Meter({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <label className="lab-meter">
      <span>{label}</span>
      <strong>
        {value} / {max} ms
      </strong>
      <progress max={max} value={value} aria-label={label} />
    </label>
  );
}
