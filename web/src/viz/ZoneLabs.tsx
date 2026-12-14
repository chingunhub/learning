import { useState } from 'react';
import { Lab } from './Lab';
import { Range, Choices } from './LabWidgets';
import { Meter } from './RaceLabs';
import { Listen } from './Listen';
import { Mascot } from '../components/Mascot';

export function Quarter() {
  const [value, credit] = useState(17),
    [remaining, tick] = useState(0);
  const [duration, buy] = useState(0);
  const [message, explain] = useState('');
  const live = remaining > 0;
  const q = Math.floor(value / 6);
  function spend() {
    if (!q || live) return;
    credit(value - q * 6);
    tick(q * 5000);
    buy(q * 5000);
    explain(q + ' quarters spent. ' + (value % 6) + ' left in the meter.');
  }
  return (
    <Lab
      title="Buy time with rows"
      reset={() => {
        credit(5);
        tick(0);
        explain('');
      }}
      result={
        live
          ? message + ' ' + (remaining / 1000).toFixed(1) + 's remaining. Extra clears cannot refill it.'
          : q
            ? 'You can buy ' + q * 5 + ' seconds and keep ' + (value % 6) + ' lines.'
            : 'Clear ' + (6 - value) + ' more to activate.'
      }
    >
      <div className="zone-dial">
        {Array.from({ length: 4 }, (_, j) => (
          <div key={j}>
            <b>{j < q ? '5s' : Math.max(0, value - j * 6) + ' / 6'}</b>
            <div>
              {Array.from({ length: 6 }, (_, i) => (
                <span key={i} className={j * 6 + i < value ? 'earned' : ''} />
              ))}
            </div>
          </div>
        ))}
      </div>
      {live ? (
        <div className="race-bars">
          <Meter name="Left" n={remaining} goal={duration} text={remaining / 1000 + ' s'} />
        </div>
      ) : (
        <Range label="Lines" max={24} value={value} onChange={credit} />
      )}
      <div className="lab-actions">
        <button
          type="button"
          className="btn small"
          onClick={() => {
            if (!live) credit(Math.min(24, value + 1));
            else explain('That row went into the bank.');
          }}
        >
          Clear one
        </button>
        <button type="button" className="btn small primary" disabled={!q || live} onClick={spend}>
          Activate
        </button>
        <button
          type="button"
          className="btn small"
          disabled={!live}
          onClick={() => tick(Math.max(0, remaining - 1000))}
        >
          +1 second
        </button>
      </div>
    </Lab>
  );
}

function column(y: number, height: number, ice: number, piece: number, showPiece: boolean, stack = true) {
  const start = 26 - height - ice;
  return (
    <g transform={'translate(' + y + ',0)'}>
      <rect x="0" y="0" width="100" height="260" fill="#121932" rx="3" />
      {Array.from({ length: 26 }, (_, i) => {
        const cold = i >= 26 - ice;
        const relative = i - start;
        return (
          <g key={i} transform={'translate(0,' + i * 10 + ')'}>
            {Array.from({ length: 10 }, (_, x) => {
              const moving =
                showPiece &&
                ((relative === piece && x === 4) || (relative === piece + 1 && x >= 3 && x <= 5));
              const filled = stack && relative === height - 1 && x >= 7;
              const color =
                relative < 0
                  ? '#161c32'
                  : cold
                    ? ['#70acdc', '#658ad4', '#99dada'][(i + Math.floor(x / 2)) % 3]
                    : moving
                      ? '#ffb365'
                      : filled
                        ? '#81e2c3'
                        : '#24304b';
              return <rect key={x} x={x * 10 + 0.4} y=".4" width="9.2" height="9.2" rx="1.5" fill={color} />;
            })}
          </g>
        );
      })}
      <path d={'M0,' + start * 10 + 'h100'} stroke="#b2bdd5" strokeWidth="1.3" strokeDasharray="3 2" />
      <path d={'M0,' + (26 - ice) * 10 + 'h100'} stroke="#71faff" strokeWidth="2" />
    </g>
  );
}

export function Shelf() {
  const [n, set] = useState(14);
  const [fresh, change] = useState(false);
  const live = Math.min(20, 26 - n);
  const restore = 20 - live;
  const original = fresh ? 0 : Math.min(5, Math.floor(live / 2) - 1);
  const canFit = live >= 2;
  const next = canFit && !fresh ? original + restore : 0;
  return (
    <Lab
      title="Raise the floor, then release"
      reset={() => {
        set(0);
        change(false);
      }}
      result={
        !canFit
          ? 'This T cannot fit in the remaining space. Release now and try a fresh spawn at row zero.'
          : 'Restore ' +
            restore +
            ' rows. ' +
            (fresh
              ? 'The fresh piece starts at row 0.'
              : 'The T moves from row ' +
                original +
                ' to ' +
                next +
                '. Distance above the floor stays the same.')
      }
    >
      <div className="lab-pair">
        <svg
          viewBox="0 0 241 289"
          className="zone-section"
          role="img"
          aria-label={
            live + ' live rows over ' + n + ' banked rows. After release there are twenty live rows.'
          }
        >
          {column(2, live, n, original, canFit)}
          {column(139, 20, 0, next, true, live > 0)}
          <path d="M111 130h18m-6 -6l6 6 -6 6" stroke="var(--forge)" strokeWidth="2" fill="none" />
          <g fill="var(--text)" fontSize="12" textAnchor="middle" fontWeight="600">
            <text x="52" y="280">
              Zone
            </text>
            <text x="189" y="280">
              Released
            </text>
          </g>
        </svg>
        <div className="lab-options">
          <Range label="Frozen" value={n} max={26} onChange={set} />
          <div className="ar-receipt">
            <span>Live rows</span>
            <b>{live}</b>
          </div>
          <div className="ar-receipt">
            <span>Rows to restore</span>
            <b>{restore}</b>
          </div>
          <Choices
            options={['In flight', 'Fresh spawn']}
            current={Number(fresh)}
            select={(i) => change(!!i)}
          />
          <button type="button" className="btn small" onClick={() => set(26)}>
            Fill to 26
          </button>
        </div>
      </div>
      <span className="lab-count">
        The cyan line is the floor. The dashed line marks row zero. Blue bands hold frozen rows.
      </span>
    </Lab>
  );
}

function releaseValue(n: number, q: number) {
  return Math.floor((n * (q + 2)) / 4) + 4 * Math.max(0, n - 19);
}
export function Crescendo() {
  const [lines, bank] = useState(20),
    [q, start] = useState(4);
  const tier = Math.min(6, Math.floor(lines / 4));
  const notes = [0, 7, 12, 16, 19, 24, 26, 31, 36].slice(0, 3 + tier).map((interval, i) => ({
    at: i * (80 - 6 * tier),
    hz: 165 * 2 ** (interval / 12),
    ms: 300 + 45 * tier,
    peak: 0.04 + 0.004 * tier,
    type: (i === 0 ? 'triangle' : 'sine') as OscillatorType,
  }));
  const bonus = releaseValue(lines, q);
  return (
    <Lab
      title="Hear the last four rows"
      reset={() => {
        bank(4);
        start(1);
      }}
      result={
        'Tier ' +
        tier +
        '. ' +
        bonus +
        ' bonus rows. ' +
        notes.length +
        ' notes start within ' +
        notes.at(-1)!.at +
        ' ms. The charge changes the reward, the bank sets the tune.'
      }
    >
      <div className="lab-pair">
        <svg
          className="zone-section"
          viewBox="0 0 270 204"
          role="img"
          aria-label="Release bonus by bank size. The line steepens after 19 rows."
        >
          {[0, 20, 40, 60].map((y) => (
            <g key={y} transform={'translate(0,' + (176 - y * 2.32) + ')'}>
              <path d="M28 0H260" stroke="var(--line)" strokeWidth="1.4" />
              <text x="20" y="4" textAnchor="end" fontSize="11" fill="var(--text-dim)">
                {y}
              </text>
            </g>
          ))}
          <path
            d={
              'M' +
              Array.from(
                { length: 27 },
                (_, i) => 28 + i * 8.9 + ' ' + (176 - releaseValue(i, q) * 2.32),
              ).join('L')
            }
            fill="none"
            stroke="var(--forge)"
            strokeWidth="2.6"
          />
          <path
            d={'M' + (28 + lines * 8.9) + ' ' + (176 - bonus * 2.32) + 'V176'}
            stroke="var(--text)"
            strokeDasharray="3 3"
          />
          <circle
            cx={28 + lines * 8.9}
            cy={176 - bonus * 2.32}
            r="5"
            fill="#ed9452"
            stroke="var(--text)"
            strokeWidth="1.4"
          />
          {[0, 8, 16, 20, 26].map((x) => (
            <text key={x} x={28 + x * 8.9} y="194" fontSize="11" fill="var(--text-dim)" textAnchor="middle">
              {x}
            </text>
          ))}
        </svg>
        <div className="lab-options">
          <Range label="Bank" value={lines} min={1} max={26} onChange={bank} />
          <Range label="Quarters" value={q} min={1} max={4} onChange={start} />
          <div className="ar-receipt">
            <span>Bonus rows</span>
            <b>{bonus}</b>
          </div>
          <div className="ar-receipt">
            <span>Note spacing</span>
            <b>{80 - 6 * tier} ms</b>
          </div>
        </div>
      </div>
      <Listen score={notes} />
      <span className="lab-count">
        Frozen rows run along the bottom. Height shows the bonus before stored power.
      </span>
    </Lab>
  );
}

export function Release() {
  const [due, queue] = useState(9),
    [checks, set] = useState([true, false, false]);
  const [receipt, pay] = useState<number | null>(null),
    [calls, step] = useState(0);
  const end = checks.some(Boolean);
  const withheld = receipt === null ? 0 : Math.min(receipt, 17);
  const settled = receipt !== null;
  return (
    <Lab
      title="Three reasons, one payment"
      reset={() => {
        queue(9);
        set([false, false, false]);
        pay(null);
        step(0);
      }}
      result={
        settled
          ? (calls > 1 ? 'No second payment. ' : 'Released once. ') +
            withheld +
            ' cancelled and ' +
            (17 - withheld) +
            ' sent.'
          : calls && !end
            ? 'No exit condition. The bank stays protected.'
            : end
              ? 'An exit is pending. How much will get through?'
              : 'Time and room remain. Try a quiet tick or request a release.'
      }
    >
      <div className="lab-pair">
        <div className="lab-options">
          <Mascot face="perfect" size={80} mood={settled ? 'bliss' : end ? 'focus' : 'idle'} />
          <div className="ar-receipt">
            <span>Available power</span>
            <b>{settled ? 0 : 17}</b>
          </div>
          <div className="ar-receipt">
            <span>Queued</span>
            <b>{due - withheld}</b>
          </div>
          <div className="ar-receipt">
            <span>Sent</span>
            <b>{settled ? 17 - withheld : 0}</b>
          </div>
        </div>
        <div className="lab-options">
          {!settled && <Range label="Incoming" max={24} value={due} onChange={queue} />}
          {['Manual release', 'Deadline', 'Blocked spawn'].map((label, i) => (
            <label key={i}>
              <input
                type="checkbox"
                checked={checks[i]}
                disabled={settled}
                onChange={() => set(checks.map((v, j) => (j === i ? !v : v)))}
              />
              {label}
            </label>
          ))}
          <button
            className="btn small primary"
            onClick={() => {
              if (end && !settled) pay(due);
              step(settled ? calls + 1 : 1);
            }}
          >
            {settled ? 'Resolve again' : 'Resolve frame'}
          </button>
        </div>
      </div>
    </Lab>
  );
}
