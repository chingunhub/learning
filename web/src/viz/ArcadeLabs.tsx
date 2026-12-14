import { useState } from 'react';
import { Lab } from './Lab';
import { Choices, Range, Chip } from './LabWidgets';
import { Mascot } from '../components/Mascot';

const green = '#71ebd2',
  gold = '#ffcc7a',
  fog = '#bed0e9',
  muted = '#8295b2',
  rose = '#ff95a6',
  night = '#0d1a2e';
const lineup = ['Sprint', 'Dig', 'Blitz'];

export function ModeList() {
  const [index, set] = useState(1),
    [slot, insert] = useState(3);
  const games = lineup.slice();
  games.splice(slot, 0, 'Marathon');
  const found = games.indexOf(lineup[index]);
  const byID = lineup[index],
    byIndex = games[index];
  return (
    <Lab
      title="An extra game in the line-up"
      reset={() => {
        set(1);
        insert(3);
      }}
      result={
        'Saved slot ' +
        index +
        ' opens ' +
        byIndex +
        '. Saved ID “' +
        byID.toLowerCase() +
        '” opens ' +
        byID +
        ' in slot ' +
        found +
        '. ' +
        (index === found
          ? 'The two choices still agree. Try inserting earlier.'
          : 'Same player, two destinations.')
      }
    >
      <Choices options={lineup} current={index} select={set} label="Remember this game" />
      <svg
        className="motion-panel"
        viewBox="0 0 392 214"
        role="img"
        aria-label={'Slot goes to ' + byIndex + ', ID goes to ' + byID}
      >
        <rect width="392" height="214" fill={night} />
        {[0, 1].map((i) => {
          const hue = i ? green : gold,
            end = 40 + 44 * (i ? found : index);
          return (
            <g key={i}>
              <rect
                x="14"
                y={48 + 73 * i}
                width="115"
                height="44"
                rx="9"
                fill={hue}
                fillOpacity=".12"
                stroke={hue}
              />
              <text x="71" y={75 + 73 * i} fill={hue} textAnchor="middle" fontSize="16" fontWeight="650">
                {i ? 'ID · ' + byID : 'Slot · ' + index}
              </text>
              <path
                d={'M129 ' + (70 + 73 * i) + 'C174 ' + (70 + 73 * i) + ' 175 ' + end + ' 224 ' + end}
                fill="none"
                stroke={hue}
                strokeWidth="3"
                strokeDasharray={i ? '' : '7 4'}
              />
            </g>
          );
        })}
        {games.map((g, i) => (
          <g key={g}>
            <rect
              x={224}
              y={22 + 44 * i}
              width="154"
              height="36"
              rx="6"
              fill={i === slot ? '#5b417b' : '#253a57'}
              stroke={i === found ? green : i === index ? gold : 'none'}
            />
            <text x="238" y={46 + 44 * i} fontSize="17" fill={fog}>
              {i}
            </text>
            <text x={264} y={46 + 44 * i} fontSize="17" fill="white">
              {g}
            </text>
          </g>
        ))}
      </svg>
      <Range value={slot} onChange={insert} label="Insert at" max={3} />
    </Lab>
  );
}

export function EventPath() {
  const paths = [['icon', 'button', 'shelf'], ['button', 'shelf'], ['shelf']];
  const [hit, fire] = useState(0),
    [step, move] = useState(0),
    [revision, draw] = useState(1);
  const path = paths[hit];
  const picked =
    hit === 2
      ? 'No mode button on this path.'
      : 'The shelf can find ' + (revision % 2 ? 'Sprint' : 'Blitz') + ' with closest().';
  function aim(i: number) {
    fire(i);
    move(0);
  }
  return (
    <Lab
      title="Follow the click"
      reset={() => {
        aim(0);
        draw(1);
      }}
      result={
        'Target · ' +
        path[0] +
        '. Current step · ' +
        path[step] +
        '. ' +
        (step === path.length - 1 ? picked : 'Follow the event up to the shelf.')
      }
    >
      <div
        className="arc-event"
        onClick={(e) => {
          const closest = (e.target as Element).closest<HTMLElement>('[data-part]');
          aim(Number(closest?.dataset.part ?? 2));
        }}
      >
        <button type="button" data-part="2" aria-label="Click the shelf">
          Shelf
        </button>
        <div>
          <button key={revision} type="button" data-part="1">
            <span data-part="0" title="Click the icon">
              <Chip piece={revision % 2 ? 'T' : 'L'} />
            </span>
            {revision % 2 ? 'Sprint' : 'Blitz'}
          </button>
          <small>Button #{revision}</small>
        </div>
      </div>
      <div className="arc-hop" aria-label="Path from target to listener">
        {path.map((name, i) => (
          <span key={name} aria-current={i === step ? 'step' : undefined}>
            {name}
          </span>
        ))}
      </div>
      <div className="lab-actions">
        <button type="button" className="btn small" onClick={() => aim(0)}>
          Hit icon
        </button>
        <button
          type="button"
          className="btn primary small"
          disabled={step >= path.length - 1}
          onClick={() => move(step + 1)}
        >
          Bubble up
        </button>
        <button
          type="button"
          className="btn small"
          onClick={() => {
            draw(revision + 1);
            aim(0);
          }}
        >
          Replace button
        </button>
      </div>
    </Lab>
  );
}

const shapes = [
  [4, 5, 6, 7],
  [1, 5, 9, 10],
  [5, 6, 9, 10],
  [4, 5, 6, 9],
];
export function GhostStroke() {
  const [shape, select] = useState(3),
    [filled, paint] = useState(shapes[3]);
  const [outside, toggle] = useState(1);
  function change(i: number) {
    select(i);
    paint(shapes[i]);
  }
  const directions = [
    [0, -1, 0, 0, 1, 0],
    [1, 0, 1, 0, 1, 1],
    [0, 1, 1, 1, 0, 1],
    [-1, 0, 0, 1, 0, 0],
  ];
  const segments = filled.flatMap((i) =>
    directions.map(([dx, dy, a, b, c, d]) => {
      const x = i % 4,
        y = Math.floor(i / 4);
      const hidden = filled.some((n) => n % 4 === x + dx && Math.floor(n / 4) === y + dy);
      return { from: [x + a, y + b], to: [x + c, y + d], hidden };
    }),
  );
  const count = segments.filter((e) => !e.hidden).length;
  return (
    <Lab
      title="Which edges touch air?"
      reset={() => {
        change(3);
        toggle(1);
      }}
      result={
        filled.length +
        ' cells own ' +
        segments.length +
        ' sides. ' +
        (segments.length - count) / 2 +
        ' shared borders hide ' +
        (segments.length - count) +
        ' sides. Draw ' +
        count +
        ' outer segments.'
      }
    >
      <Choices
        options={['Bar', 'Bend', 'Square', 'T']}
        current={shape}
        select={change}
        label="Starting shape"
      />
      <div className="lab-pair">
        <div className="matrix arc-pixels" role="group" aria-label="Change the landing cells">
          {Array.from({ length: 16 }, (_, i) => (
            <button
              type="button"
              key={i}
              aria-label={'Cell ' + (i % 4) + ', ' + Math.floor(i / 4)}
              aria-pressed={filled.includes(i)}
              onClick={() => {
                select(-1);
                paint(filled.includes(i) ? filled.filter((n) => n !== i) : [...filled, i]);
              }}
            />
          ))}
        </div>
        <svg
          className="motion-panel arc-outline"
          viewBox="-0.2 -0.2 4.4 4.4"
          role="img"
          aria-label={(outside ? count : segments.length) + ' segments'}
        >
          <rect x="-.2" y="-.2" width="4.4" height="4.4" fill={night} />
          {filled.map((i) => (
            <rect key={i} x={i % 4} y={Math.floor(i / 4)} width="1" height="1" fill={green} opacity=".09" />
          ))}
          {segments.map(({ from, to, hidden }, i) =>
            outside && hidden ? null : (
              <line
                key={i}
                x1={from[0]}
                x2={to[0]}
                y1={from[1]}
                y2={to[1]}
                strokeWidth=".066"
                strokeLinecap="round"
                stroke={hidden ? gold : green}
              />
            ),
          )}
        </svg>
      </div>
      <Choices options={['All borders', 'Outside only']} current={outside} select={toggle} />
    </Lab>
  );
}

const keys = ['Space', 'C', 'X', 'J'];
const actions = ['Drop', 'Hold', 'Turn'];
export function SwapInput() {
  const [layout, map] = useState([0, 1, 2]),
    [swap, rule] = useState(1);
  const [action, choose] = useState(0),
    [last, tryKey] = useState(-1);
  const duplicate = layout.find((k) => layout.filter((x) => x === k).length > 1);
  const owners = actions.filter((_, i) => layout[i] === last);
  function assign(k: number) {
    const old = layout.indexOf(k);
    map(layout.map((v, i) => (i === action ? k : i === old && swap ? layout[action] : v)));
    tryKey(k);
  }
  const hues = [green, gold, '#c2adff'];
  return (
    <Lab
      title="Give Drop the Hold key"
      reset={() => {
        map([0, 1, 2]);
        rule(1);
        choose(0);
        tryKey(-1);
      }}
      result={
        duplicate !== undefined
          ? keys[duplicate] + ' is claimed twice. A lookup can reach only the first owner.'
          : last >= 0
            ? 'Pressing ' +
              keys[last] +
              ' now means ' +
              owners.join(' and ') +
              '. Every action can still be reached.'
            : 'Pick an action, then assign a physical key. Compare overwriting a key with swapping both ends.'
      }
    >
      <Choices
        options={['Overwrite', 'Swap']}
        current={swap}
        select={(i) => {
          map([0, 1, 2]);
          tryKey(-1);
          rule(i);
        }}
      />
      <Choices options={actions} current={action} select={choose} label="Action to rebind" />
      <svg
        className="motion-panel"
        viewBox="0 0 392 199"
        role="img"
        aria-label={layout.map((k, i) => actions[i] + ' takes ' + keys[k]).join('. ')}
      >
        <rect width="392" height="199" fill={night} />
        {keys.map((k, i) => (
          <g key={k}>
            <rect
              x={18}
              y={13 + i * 46}
              width="90"
              height="34"
              rx="6"
              fill="#253855"
              stroke={i === duplicate ? rose : i === last ? green : muted}
            />
            <text x="63" y={36 + i * 46} textAnchor="middle" fontSize="17" fill="#fafaff">
              {k}
            </text>
          </g>
        ))}
        {layout.map((k, i) => (
          <g key={i}>
            <path
              d={
                'M108 ' +
                (30 + 46 * k) +
                ' C206 ' +
                (30 + 46 * k) +
                ' 197 ' +
                (46 + 54 * i) +
                ' 278 ' +
                (46 + 54 * i)
              }
              stroke={duplicate === k ? rose : hues[i]}
              strokeWidth="3"
              strokeDasharray={action === i ? '' : '6 3'}
              fill="none"
            />
            <rect
              x="278"
              y={26 + 54 * i}
              width="96"
              height="40"
              fill="#1b3150"
              stroke={hues[i]}
              strokeWidth={i === action ? 3 : 1}
              rx="9"
            />
            <text x="326" y={52 + 54 * i} fontSize="17" fill={hues[i]} textAnchor="middle">
              {actions[i]}
            </text>
          </g>
        ))}
      </svg>
      <Choices options={keys} current={last} select={assign} label="Assign this key" />
    </Lab>
  );
}
export function OptionRecovery() {
  const [state, change] = useState(1),
    [conflict, set] = useState(false);
  const valid = state !== 3,
    both = valid && !conflict;
  const entries = [
    [
      'Scene',
      state === 1 ? 'Fog' : 'Deep water',
      state === 1 || !valid ? 'Valley' : 'Deep water',
      state !== 1 && valid,
    ],
    ['Skin', 'Bubbles', valid ? 'Bubbles' : 'Crystal', valid],
    ['Sound', state === 2 ? '"false"' : 'false', state === 2 || !valid ? 'On' : 'Off', state !== 2 && valid],
    ['Drop', 'C', both ? 'C' : 'Space', both],
    ['Hold', conflict ? 'C' : 'Space', both ? 'Space' : 'C', both],
  ];
  return (
    <Lab
      title="A save from last year"
      reset={() => {
        change(1);
        set(false);
      }}
      result={
        !valid
          ? 'No data reached the parser. Start with fresh settings.'
          : entries.filter((row) => row[3]).length +
            ' of 5 choices kept. ' +
            (conflict
              ? 'Both key fields return to their defaults together.'
              : state === 2
                ? 'The text “false” is a string. Sound keeps its default.'
                : state === 1
                  ? 'Fog has retired. The other choices still work.'
                  : 'The entire profile is usable.')
      }
    >
      <Choices
        options={['Valid', 'Retired scene', 'Wrong type', 'Blocked']}
        current={state}
        select={change}
      />
      <div className="arc-save">
        <span>Setting</span>
        <span>Saved</span>
        <span>Loaded</span>
        {entries.map(([field, saved, out, kept]) => (
          <div key={String(field)}>
            <b>{field}</b>
            <span className="arc-stored">{valid ? saved : '—'}</span>
            <strong data-kept={kept}>{out}</strong>
          </div>
        ))}
      </div>
      <label className="lab-check">
        <input type="checkbox" checked={conflict} onChange={(e) => set(e.target.checked)} disabled={!valid} />
        Give both actions C
      </label>
    </Lab>
  );
}

export function ResourceFrames() {
  const [release, rule] = useState(0),
    [count, visit] = useState(1),
    [open, enter] = useState(true);
  const [drops, press] = useState(0);
  const active = release ? Number(open) : count;
  function clear(i: number) {
    rule(i);
    visit(1);
    enter(true);
    press(0);
  }
  return (
    <Lab
      title="One key, how many drops?"
      reset={() => clear(0)}
      result={
        active +
        ' active ' +
        (active === 1 ? 'loop' : 'loops') +
        ' · ' +
        active * 2 +
        ' workers · ' +
        active +
        ' keydown ' +
        (active === 1 ? 'listener' : 'listeners') +
        '. ' +
        (active === Number(open)
          ? 'The running rooms match what you see.'
          : 'Only ' + Number(open) + ' of these rooms is on screen.')
      }
    >
      <Choices options={['Remove canvas', 'End the scene']} current={release} select={clear} />
      <div className="arc-life">
        <div className="arc-life-rooms">
          {Array.from({ length: count }, (_, i) => {
            const current = i === count - 1 && open,
              live = !release || current;
            return (
              <section key={i} data-active={current} data-alive={live}>
                <strong>Visit {i + 1}</strong>
                <span>{current ? 'Playing' : live ? 'Hidden' : 'Closed'}</span>
                <div aria-label={live ? 'One loop and two workers' : 'Released'}>
                  <b>↻</b>
                  <i></i>
                  <i></i>
                </div>
              </section>
            );
          })}
        </div>
        <output>
          Space caused <strong>{drops}</strong> {drops === 1 ? 'drop' : 'drops'}
        </output>
      </div>
      <div className="lab-actions">
        <button
          type="button"
          className="btn small"
          disabled={count === 4 && !open}
          onClick={() => {
            if (!open) visit(count + 1);
            enter(!open);
            press(0);
          }}
        >
          {open ? 'Leave match' : 'Open match'}
        </button>
        <button type="button" className="btn primary small" onClick={() => press(active)}>
          Tap Space
        </button>
        <button
          type="button"
          className="btn small"
          disabled={count === 4}
          onClick={() => {
            visit(count + 1);
            enter(true);
            press(0);
          }}
        >
          Revisit
        </button>
      </div>
    </Lab>
  );
}

export function ArcadeRoute() {
  const [rooms, go] = useState(['Menu', 'Dig']);
  const [guard, secure] = useState(1),
    [reply, note] = useState('');
  const current = rooms.at(-1)!,
    home = current === 'Menu';
  function visit(id: string) {
    go([...rooms, id]);
    note('');
  }
  function delayed() {
    if (home || (!guard && current !== 'Dig')) {
      note('The screen name differs from Dig. Exit was ignored.');
      return;
    }
    if (guard && rooms.length !== 2) {
      note('This is a different scene. The old Exit has no authority here.');
      return;
    }
    go([...rooms, 'Menu']);
    note(
      rooms.length === 2
        ? 'This callback belongs to the current visit.'
        : 'The name matched. The old button just ended a new game.',
    );
  }
  function clear(i: number) {
    secure(i);
    go(['Menu', 'Dig']);
    note('');
  }
  return (
    <Lab
      title="A late click on Exit"
      reset={() => clear(1)}
      result={reply || 'Keep the callback from visit 2. Leave Dig, open it again and send that callback.'}
    >
      <Choices options={['Compare names', 'Compare visits']} current={guard} select={clear} />
      <div className="arc-visits">
        <Mascot
          face={home ? 'adaptive' : current === 'Dig' ? 'perfect' : 'master'}
          size={62}
          mood={home ? 'idle' : 'focus'}
        />
        <div>
          <small>Now showing</small>
          <b>
            {current} · visit {rooms.length}
          </b>
        </div>
      </div>
      <div className="arc-hop" aria-label="Recent visits">
        {rooms.slice(-4).map((r, i, a) => (
          <span key={rooms.length - a.length + i} aria-current={i === a.length - 1 ? 'step' : undefined}>
            {r} {rooms.length + 1 - a.length + i}
          </span>
        ))}
      </div>
      <div className="lab-actions">
        {home ? (
          ['Dig', 'Duel'].map((id) => (
            <button key={id} type="button" className="btn small" onClick={() => visit(id)}>
              Open {id}
            </button>
          ))
        ) : (
          <button type="button" className="btn small" onClick={() => visit('Menu')}>
            Leave {current}
          </button>
        )}
        <button type="button" className="btn primary small" onClick={delayed}>
          Send Exit from visit 2
        </button>
      </div>
    </Lab>
  );
}
