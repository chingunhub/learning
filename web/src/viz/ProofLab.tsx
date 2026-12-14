import { useState } from 'react';
import { Lab } from './Lab';
import { Choices, Range } from './LabWidgets';
import { drops, explainSearch, pathText, place, sketches, turns, type ProofStep } from './proofModel';
import { Icon } from '../components/Icon';

const actionName = {
  expand: 'Expand',
  try: 'Try a drop',
  dead: 'No route',
  cached: 'Cache hit',
  limit: 'Limit',
  return: 'Back to parent',
  win: 'Found a finish',
  done: 'Solved',
};
function Position({ snapshot, first, initial }: { snapshot: ProofStep; first: number; initial: string }) {
  const { action, row, path } = snapshot;
  const plan = action === 'done' ? path : undefined;
  const last = path.at(-1);
  const preview = action === 'expand' && (path.length ? drops(row)[0] : first);
  return (
    <svg
      className="proof-board"
      viewBox="0 0 332 172"
      role="img"
      aria-label={(plan ? 'Both rows clear. ' : '') + 'Drops ' + pathText(path) + '. ' + actionName[action]}
    >
      <rect width="332" height="172" fill="#12172a" rx="12" />
      {Array.from({ length: 10 }, (_, c) => {
        const next = typeof preview === 'number' && (c === preview || c === preview + 1);
        const now = last !== undefined && (c === last || c === last + 1);
        const occupancy = plan ? (initial[c] === '#' ? '#' : 'O') : row[c];
        return (
          <g key={c} transform={'translate(' + (7 + c * 32) + ' 8)'}>
            {[0, 1, 2, 3].map((i) => {
              const block = i >= 2 ? occupancy : next ? 'ghost' : '.';
              return (
                <rect
                  key={i}
                  x="0"
                  y={i * 32}
                  width="30"
                  height="30"
                  rx="4"
                  fill={
                    block === 'ghost'
                      ? '#514336'
                      : block === '#'
                        ? '#626e8b'
                        : block === 'O'
                          ? '#ffcd58'
                          : '#202842'
                  }
                  stroke={block === 'ghost' ? '#ffcd58' : block === 'O' && now && !plan ? 'white' : 'none'}
                  strokeWidth={2}
                  strokeDasharray={block === 'ghost' ? '4 3' : undefined}
                />
              );
            })}
            <text x="15" y="153" textAnchor="middle" fill={next ? '#ffcd58' : '#b6c2df'}>
              {c}
            </text>
          </g>
        );
      })}
      {plan?.map((col, index) => (
        <g key={col} transform={'translate(' + (38 + col * 32) + ' 103)'}>
          <circle r="12" fill="#2f2a38" />
          <text y="5" textAnchor="middle" fill="white">
            {index + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}

function Route({ path, initial }: { path: number[]; initial: string }) {
  const row = path.reduce(place, initial);
  return (
    <span className="proof-route">
      <code>{pathText(path)}</code>
      <span aria-hidden="true">
        {[...row].map((c, i) => (
          <i key={i} data-cell={c} />
        ))}
      </span>
    </span>
  );
}

function Search({ memo = false }: { memo?: boolean }) {
  const [puzzle, pick] = useState(memo ? 2 : 0);
  const { row, first: defaultCol } = sketches[puzzle];
  const [first, start] = useState(defaultCol);
  const [budget, allow] = useState(memo ? 13 : 3);
  const [cached, toggle] = useState(memo);
  const maxBudget = (shape: string) =>
    Math.max(...drops(shape).map((c) => explainSearch(shape, c, Infinity, false).used));
  const run = explainSearch(row, first, budget, cached);
  const { history } = run;
  const max = history.length - 1;
  const [cursor, seek] = useState(memo ? max : 2);
  const i = Math.min(cursor, max);
  const snapshot = history[i];
  const { calls, action, message, used, hits, answer, previous } = snapshot;
  const replay = memo && previous !== undefined ? history[previous] : undefined;
  const repeated = history.findIndex((s, n) => n > i && s.action === 'cached');
  const repeat = repeated === -1 ? history.findIndex((s) => s.action === 'cached') : repeated;
  const choose = (p: number, col = sketches[p].first) => {
    pick(p);
    start(col);
    if (p !== puzzle) allow(maxBudget(sketches[p].row));
    seek(0);
  };
  const limit = maxBudget(row);
  const summary =
    (action === 'dead' && calls.length > 1 ? 'Dead end' : actionName[action]) +
    ' · ' +
    used +
    ' of ' +
    budget +
    (memo ? ' · ' + hits + ' cached' : '');
  return (
    <Lab
      title={memo ? 'Where did the work repeat?' : 'Follow the call stack'}
      reset={() => {
        pick(memo ? 2 : 0);
        start(memo ? 0 : 7);
        allow(memo ? 13 : 3);
        toggle(memo);
        seek(memo ? Infinity : 2);
      }}
      result={summary + '. ' + message}
    >
      {!memo ? (
        <Choices
          options={sketches.map((s) => s.name)}
          current={puzzle}
          select={(p) => choose(p)}
          label="Gaps"
        />
      ) : (
        <Choices
          options={['Search every time', 'Remember failures']}
          current={Number(cached)}
          select={(n) => {
            toggle(!!n);
            seek(Infinity);
          }}
          label="Memory"
        />
      )}
      <div className="proof-layout">
        <div className="proof-left">
          <Position snapshot={snapshot} first={first} initial={row} />
          {!memo ? (
            <div className="proof-first" role="group" aria-label="First drop">
              <span>Try first</span>
              {drops(row).map((c) => (
                <button
                  key={c}
                  className="btn small"
                  aria-pressed={first === c}
                  type="button"
                  aria-label={'Try column ' + c + ' first'}
                  onClick={() => choose(puzzle, c)}
                >
                  {c}
                </button>
              ))}
            </div>
          ) : (
            <div className="proof-first">
              <span>
                {hits} {hits === 1 ? 'hit' : 'hits'}
              </span>
              <button
                type="button"
                className="btn small"
                disabled={repeat === -1}
                onClick={() => seek(repeat)}
              >
                {repeated === -1 ? 'First hit' : 'Next hit'} <Icon name="right" size={14} />
              </button>
            </div>
          )}
        </div>
        <div className="proof-right">
          <div className="proof-heading">
            <span>{replay ? 'Same position' : action === 'done' ? 'Returned plan' : 'Call stack'}</span>
            <b>
              {used} / {budget} spent
            </b>
          </div>
          {replay ? (
            <div className="proof-same">
              <button type="button" onClick={() => seek(previous!)}>
                First proof of failure <Icon name="right" size={14} />
                <Route path={replay.path} initial={row} />
              </button>
              <div>
                Reused here
                <Route path={snapshot.path} initial={row} />
              </div>
            </div>
          ) : action === 'done' ? (
            <ol className="proof-finish">
              {snapshot.path.map((col, n) => (
                <li key={col}>
                  <button
                    type="button"
                    onClick={() =>
                      seek(
                        history.findIndex(
                          (s) =>
                            (s.action === 'try' || s.action === 'win') &&
                            s.path.length === n + 1 &&
                            s.path.every((c, i) => c === snapshot.path[i]),
                        ),
                      )
                    }
                  >
                    Drop at column {col} <Icon name="right" size={14} />
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <div className="proof-stack">
              {Array.from({ length: turns(row) }, (_, level) => {
                const call = calls[level];
                const active = level === calls.length - 1;
                if (!call)
                  return (
                    <div key={level} className="proof-empty">
                      Depth {level + 1}
                    </div>
                  );
                const result =
                  answer === undefined
                    ? actionName[action]
                    : answer === null
                      ? 'null'
                      : answer === 'limit'
                        ? 'Limit'
                        : pathText(answer);
                return (
                  <button
                    key={level}
                    type="button"
                    className="proof-visit"
                    data-active={active}
                    onClick={() => seek(call.start)}
                    title={'Return to the start of call ' + (level + 1)}
                  >
                    <code>visit({turns(call.row)})</code>
                    <span>{active ? result : 'Waiting'}</span>
                    <Route path={call.path} initial={row} />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
      <Range
        label="Allowance"
        min={0}
        max={limit}
        value={budget}
        onChange={(n) => {
          allow(n);
          seek(memo ? Infinity : i);
        }}
      />
      <div className="proof-controls">
        <button type="button" className="btn small" disabled={!i} onClick={() => seek(i - 1)}>
          Back
        </button>
        <input
          type="range"
          aria-label="Search step"
          min={0}
          max={max}
          value={i}
          disabled={max === 0}
          onChange={(e) => seek(+e.target.value)}
        />
        <button type="button" className="btn small primary" disabled={i === max} onClick={() => seek(i + 1)}>
          Next
        </button>
        <button type="button" className="btn small" onClick={() => seek(i === max ? 0 : max)} disabled={!max}>
          {i === max ? 'Start' : 'Finish'}
        </button>
      </div>
    </Lab>
  );
}
export function Proof() {
  return <Search />;
}
export function CachePaths() {
  return <Search memo />;
}
