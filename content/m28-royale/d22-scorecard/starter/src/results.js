// A read-only scorecard. The learner's report owns the values.
import { title, colour } from './stands.js';
import { time } from './card.js';
import { drawAvatar } from '@blockfall/art';
import { $ } from './desk.js';
import './results.css';

const sections = {
  Battle: [
    ['sent', 'Sent'],
    ['cancelled', 'Block'],
    ['taken', 'Taken'],
  ],
  Speed: [
    ['pps', 'PPS'],
    ['apm', 'APM'],
    ['efficiency', 'Sent/pc'],
  ],
  Streaks: [
    ['combo', 'Combo'],
    ['b2b', 'B2B'],
    ['perfect', 'PC'],
  ],
  Zone: [
    ['releases', 'Used'],
    ['deepest', 'Rows'],
    ['spike', 'Spike'],
  ],
};
const notes = {
  Battle: 'Sent after cancellation · Block counts cancelled rows · Taken counts rows that rose.',
  Speed:
    'Pieces per second · rows sent per minute · rows sent per piece. Each clock stops at elimination.',
  Streaks: 'Longest combo · longest back-to-back streak · perfect clears.',
  Zone: 'Releases · largest frozen bank · biggest single send, inside or outside the Zone.',
};
const format = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(n > 10 ? 1 : 2));
function element(tag, message, style) {
  const el = document.createElement(tag);
  if (message != null) el.textContent = message;
  if (style) el.className = style;
  return el;
}
export function open(rows, seats, focus) {
  const dialog = element('dialog');
  dialog.id = 'results';
  dialog.innerHTML = `<header><b>Round results</b><button id="done">Close</button></header>
    <div id="topics"></div><p id="chart-key"></p>
    <section id="race-table"></section><section id="details"></section>`;
  $('root').append(dialog);
  dialog.onclose = () => {
    dialog.remove();
    $('stage').focus({ preventScroll: true });
  };
  $('done').onclick = () => dialog.close();
  const positions = rows
    .map((r, i) => i)
    .sort((a, b) => (rows[a].rank ?? 0) - (rows[b].rank ?? 0) || rows[b].sent - rows[a].sent);
  let page = 'Battle';
  function details() {
    const r = rows[focus];
    const lines = r.clears;
    const spins = Object.entries(r.spins).sort(([a], [b]) => a.localeCompare(b));
    const metrics = [
      ['Time', time(r.time)],
      ['Pieces', r.placed],
      ['Score', r.score.toLocaleString()],
      ['Lines', r.lines],
      ['Generated', r.generated],
      ['PPS', r.pps.toFixed(2)],
      ['APM', r.apm.toFixed(1)],
      ['LPM', r.lpm.toFixed(1)],
      ['Singles', lines[0]],
      ['Doubles', lines[1]],
      ['Triples', lines[2]],
      ['Fours', lines[3]],
      ['Perfect', r.perfect],
      ['Mini', r.minis],
      ['Combo', r.combo],
      ['B2B', r.b2b],
    ];
    const block = $('details');
    const head = element('b', title(seats[focus]));
    head.style.color = colour(focus);
    const cards = element('div');
    for (const [label, value] of metrics) {
      const cell = element('div', label);
      cell.append(element('b', value));
      cards.append(cell);
    }
    const spinLine = element(
      'p',
      spins.length
        ? 'Full spins · ' +
            spins
              .map(
                ([key, n]) =>
                  key[0] + ' ' + ['', 'single', 'double', 'triple', 'four'][key[1]] + ' × ' + n,
              )
              .join(' · ')
        : 'No full spin clears',
    );
    block.replaceChildren(head, cards, spinLine);
  }
  function table() {
    for (const option of $('topics').children)
      option.setAttribute('aria-pressed', String(option.textContent === page));
    $('chart-key').textContent = notes[page];
    const columns = sections[page];
    const head = element('div', null, 'score-row');
    head.append(
      element('span', '#'),
      element('b', 'Player'),
      ...columns.map(([, label]) => element('span', label)),
    );
    const menu = $('race-table');
    menu.replaceChildren(head);
    for (const i of positions) {
      const r = rows[i];
      const seat = seats[i];
      const line = element('button', null, 'score-row');
      const label = element('b');
      label.style.color = colour(i);
      const canvas = element('canvas');
      canvas.width = canvas.height = 90;
      canvas.setAttribute('aria-hidden', 'true');
      drawAvatar(
        canvas.getContext('2d'),
        seat.face,
        { mood: r.rank === 1 ? 'win' : seat.game.over ? 'stun' : 'focus', since: 0 },
        0.5,
        1,
        true,
      );
      label.append(canvas, element('span', title(seat)));
      line.append(
        element('span', r.rank ?? '–'),
        label,
        ...columns.map(([key]) => element('span', format(r[key]))),
      );
      line.setAttribute('aria-pressed', String(i === focus));
      line.setAttribute(
        'aria-label',
        title(seat) + ' · ' + columns.map(([k, v]) => v + ' ' + format(r[k])).join(' · '),
      );
      line.onclick = () => {
        focus = i;
        for (const el of menu.querySelectorAll('button'))
          el.setAttribute('aria-pressed', String(el === line));
        details();
        if (dialog.scrollHeight > dialog.clientHeight)
          $('details').scrollIntoView({ block: 'nearest' });
      };
      menu.append(line);
    }
    details();
  }
  for (const key of Object.keys(sections)) {
    const button = element('button', key);
    button.onclick = () => {
      page = key;
      table();
    };
    $('topics').append(button);
  }
  table();
  dialog.showModal();
}
