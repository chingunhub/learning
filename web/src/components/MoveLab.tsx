import { askTutor } from './tutorEvents';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import type { Files } from '../api';
import { Trace } from '../trace/Trace';
import { Icon } from './Icon';
import { covers, experiments, moveExample, transition, type Position } from './moveCase';
import type { Place } from './sourceMap';
import '../styles/move-lab.css';

export type MoveProject = { scope: string; files: Files; focus: string[]; jump: (where: Place) => void };
type Props = {
  project: MoveProject;
  original: Position;
  container: HTMLElement;
  pinned: boolean;
  stale: boolean;
  close: () => void;
};

const nudges = [
  [-1, 0, 'up'],
  [0, -1, 'left'],
  [0, 1, 'right'],
  [1, 0, 'down'],
] as const;
const keys = [
  ['ArrowLeft', 'Left'],
  ['ArrowRight', 'Right'],
  ['ArrowDown', 'Down'],
  ['ArrowUp', 'Up'],
  ['z', 'Z'],
  ['a', 'A'],
  [' ', 'Space'],
  ['c', 'C'],
  ['p', 'P'],
  ['Enter', 'Enter'],
];

// Keep the original frame immutable. A stroke counts as one undo, however
// many squares it touched. The copy never replaces the running game.
export function MoveLab({ project, original, container, pinned, stale, close }: Props) {
  const pop = useRef<HTMLDialogElement>(null);
  const [history, save] = useState([original]);
  const position = history.at(-1)!;
  const { grid, stats } = position;
  const phase = transition(stats);
  const piece = phase && phase !== 'Paused' ? null : position.piece;
  const moves = useMemo(() => experiments(project.files, original, project.focus), [project, original]);
  const [fn, choose] = useState(moves[0].fn);
  const move = moves.find((m) => m.fn === fn)!;
  const [dt, time] = useState(1000 / 60);
  const [key, press] = useState(
    phase === 'Title screen' || phase === 'Game over' ? 'Enter' : phase === 'Paused' ? 'p' : 'ArrowLeft',
  );
  const [direction, turn] = useState(1);
  const [cursor, over] = useState(0);
  const [cell, select] = useState(0);
  const stroke = useRef<{ add: boolean; visited: Set<number>; id: number } | null>(null);
  const changed = grid.flat().filter((v, i) => v !== original.grid[Math.floor(i / 10)][i % 10]).length;
  const shift = piece && (piece.row !== original.piece?.row || piece.col !== original.piece?.col);
  const conflict = grid.some((row, r) => row.some((x, c) => x && covers(piece, r, c)));
  const { source, focus } = moveExample(position, move, { key, dt, direction });
  const detail =
    fn === 'update'
      ? dt.toFixed(dt % 1 ? 2 : 0) + ' ms'
      : fn === 'handleKey'
        ? keys.find((k) => k[0] === key)?.[1]
        : fn === 'tryMove'
          ? direction === 1
            ? 'right'
            : direction === 0
              ? 'down'
              : 'left'
          : fn === 'tryRotate'
            ? direction === 1
              ? 'clockwise'
              : 'counter-clockwise'
            : '';
  const reading = [
    'Frame ' + original.frame + ' · ' + fn,
    detail,
    phase,
    piece ? piece.type + ' row ' + piece.row + ' col ' + piece.col : 'No active piece',
    changed === 1 ? '1 edited cell' : changed + ' edited cells',
    conflict ? 'overlap' : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const ask = () => {
    const board = grid.map((row, r) =>
      row.map((color, c) => (covers(piece, r, c) ? (color ? 'X' : piece!.type) : color ? '#' : '.')).join(''),
    );
    const shape = piece ? ' Active shape ' + piece.shape.map((row) => row.join('')).join('/') + '.' : '';
    const question = [
      'Help me predict this move before I trace it. Which cells should I watch?',
      reading + '.' + shape,
      'Visible board only. # is locked, X is an overlap.',
      '```board',
      ...board,
      '```',
    ];
    close();
    askTutor(question.join('\n'));
  };
  const commit = (next: Position) => save((prev) => [...prev.slice(-59), next]);
  const paint = (i: number, add: boolean, append = false) => {
    const r = Math.floor(i / 10),
      c = i % 10;
    save((prev) => {
      const base = prev.at(-1)!;
      const value = base.grid[r][c];
      if (add === !!value) return prev;
      const rows = base.grid.slice();
      rows[r] = [...rows[r]];
      rows[r][c] = add ? '#62cbd0' : null;
      return [...(append ? prev.slice(0, -1) : prev.slice(-59)), { ...base, grid: rows }];
    });
    over(i);
  };
  useLayoutEffect(() => {
    const el = pop.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    const owner = container.ownerDocument.defaultView;
    owner?.addEventListener('pagehide', close);
    return () => owner?.removeEventListener('pagehide', close);
  }, [container, close]);
  const aim = (i: number) =>
    pop.current?.querySelector<HTMLButtonElement>('[data-tile="' + i + '"]')?.focus();
  return createPortal(
    <dialog
      className="move-lab"
      ref={pop}
      aria-labelledby="try-title"
      data-case={reading}
      onCancel={(e) => {
        if (e.target === e.currentTarget) {
          e.preventDefault();
          close();
        }
      }}
      onClick={(e) => {
        if (e.target === pop.current) close();
      }}
    >
      <div>
        <header>
          <div>
            <span>
              FRAME {original.frame}
              {pinned ? ' · B · CURRENT' : ''}
            </span>
            <h2 id="try-title">Try a move</h2>
          </div>
          <button type="button" className="icon-btn" onClick={close} aria-label="Back to frame lab">
            <Icon name="close" />
          </button>
        </header>
        <div className="move-body">
          <div className="move-scene">
            <div className="move-square">
              <div
                className="move-grid"
                role="group"
                aria-label="Board copy. Move with arrows. Space toggles a block."
                onPointerDown={(e) => {
                  if (e.button !== 0 || !e.isPrimary) return;
                  const button = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-tile]');
                  if (!button) return;
                  const i = Number(button.dataset.tile);
                  const add = !grid[Math.floor(i / 10)][i % 10];
                  button.focus({ preventScroll: true });
                  stroke.current = { id: e.pointerId, add, visited: new Set([i]) };
                  e.currentTarget.setPointerCapture(e.pointerId);
                  paint(i, add);
                }}
                onPointerMove={(e) => {
                  const drawing = stroke.current;
                  if (!drawing || drawing.id !== e.pointerId) return;
                  const tile = e.currentTarget.ownerDocument
                    .elementFromPoint(e.clientX, e.clientY)
                    ?.closest<HTMLElement>('[data-tile]');
                  if (!tile || !e.currentTarget.contains(tile)) return;
                  const i = Number(tile.dataset.tile);
                  if (drawing.visited.has(i)) return;
                  drawing.visited.add(i);
                  paint(i, drawing.add, true);
                }}
                onLostPointerCapture={() => {
                  stroke.current = null;
                }}
              >
                {grid.flat().map((color, i) => {
                  const r = Math.floor(i / 10),
                    c = i % 10,
                    active = covers(piece, r, c);
                  const label =
                    'Row ' +
                    r +
                    ', column ' +
                    c +
                    ' · ' +
                    (color ? 'locked' : 'empty') +
                    (active ? ' · active' : '');
                  return (
                    <button
                      type="button"
                      key={i}
                      data-tile={i}
                      title={label}
                      aria-label={label}
                      aria-pressed={!!color}
                      tabIndex={i === cell ? 0 : -1}
                      onFocus={() => {
                        select(i);
                        over(i);
                      }}
                      onPointerEnter={() => over(i)}
                      onClick={(e) => {
                        if (e.detail === 0) paint(i, !color);
                      }}
                      onKeyDown={(e) => {
                        const step = nudges.find(([, , a]) => e.key.toLowerCase() === 'arrow' + a);
                        if (step) {
                          e.preventDefault();
                          aim(
                            Math.min(19, Math.max(0, r + step[0])) * 10 +
                              Math.min(9, Math.max(0, c + step[1])),
                          );
                        }
                      }}
                      className={[
                        active ? 'current' : '',
                        color ? 'locked' : '',
                        original.grid[r][c] !== color ? 'edited' : '',
                      ].join(' ')}
                      style={{ '--brick': (active ? piece?.color : color) ?? 'transparent' } as CSSProperties}
                    >
                      {active && color ? '×' : ''}
                    </button>
                  );
                })}
              </div>
              <div className="move-rows" aria-hidden="true">
                {grid.map((_, r) => (
                  <span key={r} className={r === Math.floor(cursor / 10) ? 'here' : ''}>
                    {r}
                  </span>
                ))}
              </div>
              <div className="move-cols" aria-hidden="true">
                {grid[0].map((_, c) => (
                  <span key={c} className={c === cursor % 10 ? 'here' : ''}>
                    {c}
                  </span>
                ))}
              </div>
            </div>
            <output>
              grid[{Math.floor(cursor / 10)}][{cursor % 10}]
            </output>
            <button
              type="button"
              className="move-share"
              title="Draft a question with a copy of this board"
              onClick={ask}
            >
              Ask mentor
            </button>
          </div>
          <section>
            <p>Try one call on a copy. Your project and recording stay as they are.</p>
            <label className="move-choice">
              Action
              <select
                value={fn}
                onChange={(e) => {
                  choose(e.target.value);
                  turn(1);
                }}
              >
                {moves.map((m) => (
                  <option key={m.fn} value={m.fn}>
                    {m.title}
                  </option>
                ))}
              </select>
            </label>
            {fn === 'update' && (
              <label className="move-choice">
                Elapsed time
                <select value={dt} onChange={(e) => time(Number(e.target.value))}>
                  {[0, 1000 / 60, 35, 100, 435, 500, 1035].map((ms) => (
                    <option value={ms} key={ms}>
                      {ms === 1000 / 60 ? '1 frame · 60 Hz' : ms + ' ms'}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {fn === 'handleKey' && (
              <label className="move-choice">
                Key down
                <select value={key} onChange={(e) => press(e.target.value)}>
                  {keys.map(([value, label]) => (
                    <option value={value} key={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {(fn === 'tryMove' || fn === 'tryRotate') && (
              <label className="move-choice">
                Direction
                <select value={direction} onChange={(e) => turn(Number(e.target.value))}>
                  <option value={1}>{fn === 'tryMove' ? 'Right' : 'Clockwise'}</option>
                  <option value={-1}>{fn === 'tryMove' ? 'Left' : 'Counter-clockwise'}</option>
                  {fn === 'tryMove' && <option value={0}>Down</option>}
                </select>
              </label>
            )}
            <div className="move-adjust">
              <span>
                {phase ||
                  (piece ? piece.type + ' · row ' + piece.row + ', col ' + piece.col : 'Between pieces')}
              </span>
              {piece && !phase && (
                <div className="move-nudge">
                  {nudges.map(([dr, dc, title]) => (
                    <button
                      key={title}
                      type="button"
                      aria-label={'Place piece ' + title}
                      disabled={
                        piece.col + dc < 1 - piece.shape.length ||
                        piece.col + dc > 9 ||
                        piece.row + dr < -piece.shape.length ||
                        piece.row + dr > 19
                      }
                      onClick={() =>
                        commit({ ...position, piece: { ...piece, row: piece.row + dr, col: piece.col + dc } })
                      }
                    >
                      <Icon name={title} size={16} />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <small>
              Drag on the grid to add or erase blocks.{' '}
              {piece && !phase
                ? 'The arrows place the piece directly, even across a wall.'
                : 'The game keeps its recorded state.'}
            </small>
            <div className="move-revert">
              <button disabled={history.length < 2} onClick={() => save((prev) => prev.slice(0, -1))}>
                Undo
              </button>
              <button disabled={!shift && !changed} onClick={() => commit(original)}>
                Original
              </button>
            </div>
            {fn === 'update' && typeof stats.dropTimer === 'number' && (
              <code>dropTimer = {Number(stats.dropTimer.toFixed(2))}</code>
            )}
            <div className="move-predict">
              <code>{fn}()</code>
              <p>
                {conflict
                  ? 'A × marks a piece on top of a locked cell. What will your code do?'
                  : move.prompt}
              </p>
            </div>
          </section>
        </div>
        <footer>
          <small>
            {stale
              ? 'Code changed. This uses the version from when you copied the frame.'
              : original.hasRandom
                ? 'Queue copied. A new bag uses a fixed random value.'
                : 'Try Pin run, change a square, then trace again.'}
          </small>
          <Trace
            {...{ source, focus, files: project.files, scope: project.scope }}
            label="Trace move"
            onAsk={close}
            jump={
              stale
                ? undefined
                : (where) => {
                    close();
                    project.jump(where);
                  }
            }
          />
        </footer>
      </div>
    </dialog>,
    container,
  );
}
