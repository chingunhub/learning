import { useState } from 'react';
import { type BoardTrack, boardCaption } from './board';
import { Icon } from '../components/Icon';
import '../styles/board-watch.css';

export function BoardWatch({
  track,
  index,
  turn,
  move,
  expanded,
}: {
  expanded: boolean;
  track: BoardTrack;
  index: number;
  turn: number;
  move: (n: number) => void;
}) {
  const [zoom, show] = useState(false);
  const scene = track.steps[index];
  if (!scene) return null;
  const { grid, piece, active, blocked } = scene;
  const at = track.changes.findLastIndex((n) => n <= index);
  const next = track.changes[at + 1];
  const prev = track.changes[index === track.changes[at] ? at - 1 : at];
  const caption = boardCaption(scene);
  const text = piece?.name ?? 'grid';
  // Include the open sky and the side walls in the view box when a trial
  // crosses the well. Coordinates stay in the game's row/column space.
  const left = Math.min(-0.4, Math.max(-4, piece?.col ?? 0));
  const top = Math.min(-0.4, Math.max(-4, piece?.row ?? 0));
  const w = Math.max(10.4, Math.min(14, (piece?.col ?? 0) + 4)) - left;
  const h = Math.max(20.4, Math.min(24, (piece?.row ?? 0) + 4)) - top;
  const crop = piece && zoom;
  const field = crop ? [piece.col - 1.5, piece.row - 1.5, 7, 7] : [left, top, w, h];
  const mesh = Array.from(
    { length: 21 },
    (_, n) => 'M0 ' + n + 'h10' + (n <= 10 ? 'M' + n + ' 0v20' : ''),
  ).join('');
  const cells = grid.flatMap((row, r) =>
    row.flatMap((v, c) =>
      v
        ? [
            <rect
              key={10 * r + c}
              x={c + 0.04}
              y={r + 0.04}
              width=".92"
              height=".92"
              rx=".12"
              fill={v}
              opacity=".7"
            />,
          ]
        : [],
    ),
  );
  return (
    <details className="trace-board" open={expanded}>
      <summary>
        Board · <code>{text}</code>
      </summary>
      <div>
        <svg data-closeup={!!crop} viewBox={field.join(' ')} role="img" aria-label={text + ' · ' + caption}>
          <rect width="10" height="20" fill="#141e35" stroke="#50617f" strokeWidth=".08" />
          <path
            d={crop ? mesh : 'M5 0V20M0 5H10M0 10H10M0 15H10'}
            fill="none"
            stroke="#354461"
            strokeWidth={crop ? '.035' : '.08'}
          />
          {cells}
          {active?.tiles.map(({ r, c }, i) => (
            <rect
              key={'old' + i}
              x={c + 0.07}
              y={r + 0.07}
              width=".86"
              height=".86"
              rx=".15"
              stroke="#dfe5ff"
              strokeWidth=".1"
              fill="none"
            />
          ))}
          {piece?.tiles.map(({ r, c }, i) => (
            <rect
              key={i}
              x={c + 0.04}
              y={r + 0.04}
              width=".92"
              height=".92"
              rx=".12"
              fill={piece.color}
              stroke="#fff"
              strokeWidth=".08"
            />
          ))}
          {blocked.map(({ r, c }, i) => (
            <g key={'hit' + i} transform={`translate(${c} ${r})`}>
              <rect
                x="-.04"
                y="-.04"
                width="1.08"
                height="1.08"
                fill="#ce2445"
                stroke="#fff"
                strokeWidth=".13"
              />
              <path d="M.18 .18L.82 .82M.82 .18L.18 .82" stroke="#fff" strokeWidth=".18" />
            </g>
          ))}
        </svg>
        <div>
          <b data-hit={!!blocked.length}>{caption}</b>
          {active && <span>Outline · game.piece</span>}
          {scene.gridAt !== turn && <small>Grid from step {scene.gridAt}</small>}
          {scene.readAt !== turn && <small>Position from step {scene.readAt}</small>}
          <nav aria-label="Recorded positions">
            <button
              type="button"
              className="icon-btn"
              aria-label="Previous position"
              disabled={prev === undefined}
              onClick={() => move(prev)}
            >
              <Icon name="left" size={14} />
            </button>
            <span>
              {at + 1} / {track.changes.length}
            </span>
            <button
              type="button"
              className="icon-btn"
              aria-label="Next position"
              disabled={next === undefined}
              onClick={() => move(next)}
            >
              <Icon name="right" size={14} />
            </button>
          </nav>
          {piece && (
            <button type="button" className="board-scale" onClick={() => show(!zoom)}>
              {zoom ? 'Whole board' : 'Close-up'}
            </button>
          )}
        </div>
      </div>
    </details>
  );
}
