import { useState } from 'react';
import { type FrameReadings, formatReading, level } from './frameReadings';
import { type FrameTape } from './frameTape';
import { Icon } from './Icon';

type Props = {
  data: FrameReadings;
  tape: FrameTape;
  seek: (id: number) => void;
  slot?: string;
  copy?: (owner: HTMLElement) => void;
  ready: boolean;
  load: (source: string) => void;
};

function Store({ slot, tape, load, ready }: Required<Pick<Props, 'slot' | 'tape' | 'load' | 'ready'>>) {
  const [stored, remember] = useState(() => {
    try {
      return !!localStorage.getItem(slot);
    } catch {
      return false;
    }
  });
  const [question, confirm] = useState('');
  const [note, say] = useState('');
  function act(action: string) {
    say('');
    if (
      action !== question &&
      ((action === 'save' && stored) || (action === 'load' && tape.end) || action === 'delete')
    ) {
      confirm(action);
      return;
    }
    confirm('');
    try {
      if (action === 'load') {
        const value = localStorage.getItem(slot);
        if (!value) {
          remember(false);
          say('There are no saved inputs here.');
          return;
        }
        load(value);
        say('Loaded the saved inputs.');
      } else if (action === 'save') {
        localStorage.setItem(slot, tape.save());
        remember(true);
        say('Inputs saved in this browser for this drill and run.');
      } else if (action === 'delete') {
        localStorage.removeItem(slot);
        remember(false);
        say('Saved inputs removed.');
      }
    } catch {
      say(
        action === 'load'
          ? 'Unable to load these inputs. Save a new recording to replace them.'
          : 'Could not change this browser’s storage.',
      );
    }
  }
  return (
    <div className="film-store">
      {question ? (
        <>
          <span>
            {question === 'delete'
              ? 'Delete saved inputs?'
              : question === 'save'
                ? 'Replace saved inputs?'
                : 'Replace the timeline?'}
          </span>
          <button onClick={() => act(question)} disabled={!ready}>
            Yes
          </button>
          <button onClick={() => confirm('')}>Cancel</button>
        </>
      ) : (
        <>
          <button onClick={() => act('save')} disabled={!ready || !tape.end}>
            Save inputs
          </button>
          {stored && (
            <>
              <button onClick={() => act('load')} disabled={!ready}>
                Load inputs
              </button>
              <button
                aria-label="Delete saved inputs"
                title="Delete saved inputs"
                onClick={() => act('delete')}
              >
                <Icon name="close" size={12} />
              </button>
            </>
          )}
        </>
      )}
      {note && <small role="status">{note}</small>}
    </div>
  );
}

function Graph({ tape, data, field, seek, ready }: Props & { field: string }) {
  const end = Math.max(1, tape.end);
  const width = 480;
  const x = (frame: number) => Math.round((100 * width * frame) / end) / 100;
  const series = (data.frames[0] ?? []).map((_, i) => data.frames.map((row) => level(field, row[i][field])));
  const numbers = series.flat().filter((v) => v !== undefined);
  const min = Math.min(...numbers),
    max = Math.max(...numbers);
  const y = (n: number) => (min === max ? 21 : Math.round(100 * (36 - (30 * (n - min)) / (max - min))) / 100);
  const path = (values: (number | undefined)[]) => {
    let drawing = false,
      d = '';
    values.forEach((v, i) => {
      if (v === undefined) {
        if (drawing) d += 'H' + x(i);
        drawing = false;
        return;
      }
      if (!drawing) d += 'M' + x(i) + ' ' + y(v);
      else if (v !== values[i - 1]) d += 'H' + x(i) + 'V' + y(v);
      drawing = true;
    });
    return drawing ? d + 'H' + x(values.length - 1) : d;
  };
  return (
    <svg
      className="film-graph"
      viewBox={'0 0 ' + width + ' 42'}
      preserveAspectRatio="none"
      aria-hidden="true"
      onClick={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        if (ready && rect.width)
          seek(Math.max(0, Math.min(end, Math.round((end * (e.clientX - rect.left)) / rect.width))));
      }}
    >
      {tape.cues.map((n) => (
        <path
          key={n}
          d={'M' + x(n) + ' 0v42'}
          stroke="#826fc9"
          strokeDasharray="2 3"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {series.map((points, i) => (
        <path
          key={i}
          d={path(points)}
          fill="none"
          stroke={series.length === 2 && i === 0 ? '#ffbc79' : '#70ead2'}
          vectorEffect="non-scaling-stroke"
          strokeWidth={series.length === 2 && i === 0 ? 3 : 1.5}
        />
      ))}
      <path
        d={'M' + x(tape.frame) + ' 0v42'}
        stroke="#fff"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function Cells({ mask, other }: { mask: string; other?: string }) {
  let common = '',
    diff = '';
  for (let i = 0; i < mask.length; i++)
    if (mask[i] === '1') {
      const mark = 'M' + (i % 10) + ' ' + Math.floor(i / 10) + 'h1v1h-1Z';
      if (other && other[i] !== '1') diff += mark;
      else common += mark;
    }
  return (
    <svg viewBox="0 0 10 20" width="25" height="50" aria-hidden="true">
      <path fill={other ? '#697792' : 'currentColor'} d={common} />
      <path fill="currentColor" d={diff} />
    </svg>
  );
}

export function FrameInspector(props: Props) {
  const { data, tape, ready, slot, seek } = props;
  const [choice, choose] = useState('piece.row');
  const [storing, store] = useState(false);
  const fields = Array.from(data.fields);
  const field = data.fields.has(choice) ? choice : fields[0];
  const row = data.frames[tape.frame] ?? [];
  const isPair = row.length === 2;
  const diff = data.first.get(field);
  const first = data.first.entries().next().value;
  const prev = data.change(tape.frame, field, -1),
    next = data.change(tape.frame, field, 1);
  const labels = row.map(
    (sample, i) => (isPair ? (i ? 'B ' : 'A ') : '') + formatReading(field, sample[field]),
  );
  const unvisited = data.frames.length <= tape.end;
  const shift = field === 'grid' && isPair && row[0].grid !== row[1].grid;
  const details =
    shift && typeof row[0].grid === 'string' && typeof row[1].grid === 'string'
      ? Array.from(row[0].grid).filter((cell, i) => cell !== (row[1].grid as string)[i]).length +
        ' cells differ'
      : '';
  return (
    <div
      className="frame-inspector"
      data-reading={
        ready && field
          ? [
              field + ' ' + labels.join(' / '),
              details,
              diff === undefined ? '' : 'first difference at frame ' + diff,
            ]
              .filter(Boolean)
              .join(' · ')
          : ''
      }
    >
      {field ? (
        <>
          <div className="film-fields">
            <select value={field} aria-label="Watch game field" onChange={(e) => choose(e.target.value)}>
              {fields.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
            <output>
              {labels.map((label, i) => (
                <span key={i} className={isPair && i === 0 ? 'film-a' : 'film-b'}>
                  {label}
                </span>
              ))}
              {details && <small>{details}</small>}
            </output>
          </div>
          <div className="film-plot">
            {field === 'grid' &&
              row.map((sample, i) =>
                typeof sample.grid === 'string' ? (
                  <span key={i} className={isPair && i === 0 ? 'film-a' : 'film-b'}>
                    <Cells mask={sample.grid} other={row[1 - i]?.grid as string | undefined} />
                  </span>
                ) : null,
              )}
            <button
              title="Previous change"
              aria-label="Previous field change"
              disabled={!ready || prev === undefined}
              onClick={() => seek(prev!)}
            >
              <Icon name="left" size={14} />
            </button>
            <Graph {...props} field={field} />
            <button
              title="Next change"
              aria-label="Next field change"
              disabled={!ready || next === undefined}
              onClick={() => seek(next!)}
            >
              <Icon name="right" size={14} />
            </button>
          </div>
          <div className="film-differences">
            {isPair &&
              (diff !== undefined ? (
                <button
                  aria-label="Jump to first difference in this field"
                  onClick={() => seek(diff)}
                  disabled={!ready}
                >
                  First split · {diff}
                </button>
              ) : (
                <span>In sync{unvisited ? ' so far' : ''}</span>
              ))}
            {first && first[1] !== diff && (
              <button
                aria-label="Jump to earliest difference across all fields"
                disabled={!ready}
                title={first[0]}
                onClick={() => {
                  choose(first[0]);
                  seek(first[1]);
                }}
              >
                Earliest · {first[1]}
              </button>
            )}
            {unvisited && (
              <button disabled={!ready} onClick={() => seek(tape.end)}>
                Check to end
              </button>
            )}
            {props.copy && (
              <button
                className="move-copy"
                disabled={!ready}
                title="Try one call on a copy of the current board"
                onClick={(e) => props.copy?.(e.currentTarget.ownerDocument.body)}
              >
                Try a move
              </button>
            )}
            {slot && (
              <button className="film-inputs" onClick={() => store(!storing)} aria-expanded={storing}>
                Inputs
              </button>
            )}
          </div>
        </>
      ) : (
        <span>{ready ? 'No readings yet. Check createGame in the editor.' : 'Reading game…'}</span>
      )}
      {storing && slot && <Store slot={slot} tape={tape} ready={ready} load={props.load} />}
    </div>
  );
}
