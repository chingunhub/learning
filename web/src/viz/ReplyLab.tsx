import { useState } from 'react';
import { Lab } from './Lab';
import { PIECE_COLORS } from './GridViz';
import { finalists } from './replyModel';
import '../styles/replies.css';

type Reply = (typeof finalists)[number]['replies'][number];
const side = (r: Reply) => (r.across ? 'Across' : 'Upright');
function Landing({ reply, show }: { reply: Reply; show: boolean }) {
  const { x, across, rows, marks } = reply;
  return (
    <svg
      className="reply-well"
      viewBox="0 0 252 228"
      role="img"
      aria-label={side(reply) + ' starting in column ' + x + '. ' + marks.length + ' covered empty cells.'}
    >
      <rect width="252" height="228" rx="12" fill="#11182b" />
      {Array.from({ length: 10 }, (_, c) => (
        <text
          key={c}
          x={18 + c * 24}
          y="21"
          textAnchor="middle"
          fill={c >= x && c < x + (across ? 4 : 1) ? '#ffca86' : '#8596b9'}
          fontSize={12}
        >
          {c}
        </text>
      ))}
      {rows.flatMap((row, r) =>
        [...row].map((tile, c) => {
          const path = tile === '.' && r < reply.y && c >= x && c < x + (across ? 4 : 1);
          return (
            <g key={r * 10 + c} transform={`translate(${7 + c * 24},${30 + r * 24})`}>
              <rect
                width="22"
                height="22"
                rx="4"
                fill={PIECE_COLORS[tile] ?? (path ? '#332e38' : '#202b43')}
              />
              {tile === 'I' && <path d="M4 4h14" stroke="#ffdbad" strokeWidth="2.4" strokeLinecap="round" />}
              {show && marks.includes(r + ',' + c) && (
                <circle cx="11" cy="11" r="5" fill="none" stroke="#ffaab0" strokeWidth="1.8" />
              )}
            </g>
          );
        }),
      )}
    </svg>
  );
}

export function ReplyLab() {
  const [root, select] = useState(0);
  const [id, aim] = useState(3);
  const [tried, mark] = useState<number[][]>([]);
  const [revealed, show] = useState<number[]>([]);
  const { name, now, replies, tied, high } = finalists[root];
  const reply = replies[id];
  const seen = tried[root] ?? [];
  const all = revealed.includes(root) || seen.length === 17;
  const known = all || seen.includes(id);
  const score = reply.score.toFixed(2);
  const best = reply.score === high;
  const cost = (now.score + 0.5 * reply.score).toFixed(3);
  const low = Math.min(...replies.map((r) => r.score));
  function tryIt() {
    const copy = tried.slice();
    copy[root] = [...seen, id];
    mark(copy);
  }
  const answer = known
    ? best
      ? tied.length === 1
        ? 'This is the only best reply.'
        : 'One of ' + tied.length + ' equally good replies.'
      : all
        ? 'The best reply earns ' + (high - reply.score).toFixed(2) + ' more. Try a marked column.'
        : 'There is a better reply. Can you make the surface smoother or leave fewer holes?'
    : 'Predict the score and check this landing.';
  return (
    <Lab
      title="Find a home for the I"
      reset={() => {
        select(0);
        aim(3);
        show([]);
        mark([]);
      }}
      result={
        name +
        ' · ' +
        side(reply) +
        ' from column ' +
        reply.x +
        '. ' +
        (known ? 'Reply ' + score + '. ' : '') +
        answer
      }
    >
      <div className="reply-grid">
        <div className="reply-stage">
          <Landing reply={reply} show={known} />
          <small>{known ? 'Each ring marks a hole.' : 'Bottom eight rows · orange I'}</small>
        </div>
        <div className="reply-choice">
          <label>
            Place the L
            <select value={root} onChange={(e) => select(Number(e.currentTarget.value))}>
              {finalists.map((r, i) => (
                <option key={r.name} value={i}>
                  {r.name} · {r.now.score.toFixed(2)}
                </option>
              ))}
            </select>
          </label>
          <div>
            {[true, false].map((flat) => (
              <div
                key={String(flat)}
                className="reply-group"
                role="group"
                aria-label={flat ? 'Across' : 'Upright'}
              >
                <span>{flat ? 'Across' : 'Upright'} · first column</span>
                <div className="reply-columns">
                  {replies
                    .filter((r) => flat === r.across)
                    .map((r) => {
                      const checked = all || seen.includes(r.id);
                      const title = side(r) + ' at ' + r.x;
                      return (
                        <button
                          type="button"
                          key={r.id}
                          aria-pressed={r.id === id}
                          data-best={checked && r.score === high}
                          aria-label={title}
                          title={checked ? title + ' · ' + r.score.toFixed(2) : title}
                          onClick={() => aim(r.id)}
                        >
                          <b>{r.x}</b>
                          <span>
                            {checked && <i style={{ height: 4 + (15 * (r.score - low)) / (high - low) }} />}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </div>
            ))}
          </div>
          <div className="lab-actions">
            <button type="button" className="btn small primary" onClick={tryIt} disabled={known}>
              {known ? 'Scored' : 'Score this'}
            </button>
            <button
              type="button"
              className="btn small"
              onClick={() =>
                all
                  ? aim(tied[(tied.findIndex((r) => r.id === id) + 1) % tied.length].id)
                  : show([...revealed, root])
              }
              disabled={all && best && tied.length === 1}
            >
              {all ? (best && tied.length > 1 ? 'Next tie' : 'Best reply') : 'Show all 17'}
            </button>
            <span className="lab-count">{all ? 17 : seen.length} / 17</span>
          </div>
        </div>
      </div>
      {known && (
        <div className="reply-bill">
          <span>
            Height <b>{reply.height} × −0.5</b>
          </span>
          <span>
            Holes <b>{reply.holes} × −6</b>
          </span>
          <span>
            Bumpiness <b>{reply.bumps} × −0.35</b>
          </span>
          <span>
            Reply <b>{score}</b>
          </span>
          <strong>
            {now.score.toFixed(2)} + 0.5 × ({score}) = {cost}
          </strong>
        </div>
      )}
    </Lab>
  );
}
