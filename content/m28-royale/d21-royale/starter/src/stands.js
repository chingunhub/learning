// Small boards are drawn at a lower cadence. The spotlight uses the full
// renderer. Neither drawing operation advances a piece or a worker.
import { drawAvatar } from '@blockfall/art';
import { pieceCells } from '../engine/pieces.js';
import { react } from '../studio/mood.js';
import { waiting } from './packets.js';
import { names, $ } from './desk.js';

export const title = (s) => (s.id === 'guest' ? (s.human ? 'You' : 'Guest CPU') : names[s.face]);
const ink = [
  '#ba9cfb',
  '#ffb4c8',
  '#aae370',
  '#ff867c',
  '#69bffc',
  '#ffb25d',
  '#7ae6d4',
  '#ffee9a',
];
export const colour = (i) => ink[i % ink.length];

export function stands(seats, choose) {
  $('stands').replaceChildren();
  const entries = seats.map((s, i) => {
    const el = document.createElement('button');
    el.className = 'peep';
    el.type = 'button';
    el.style.setProperty('--ink', colour(i));
    el.id = 'seat-' + s.id;
    el.innerHTML =
      '<div><canvas aria-hidden="true" width="86" height="86"></canvas><b></b></div><canvas class="well" width="200" height="400" aria-hidden="true"></canvas><span></span>';
    $('stands').append(el);
    el.onclick = () => choose(i);
    const [avatar, well] = el.querySelectorAll('canvas');
    return {
      el,
      face: avatar.getContext('2d'),
      ctx: well.getContext('2d'),
      name: el.querySelector('b'),
      info: el.querySelector('span'),
    };
  });
  const podium = document.createElement('section');
  podium.className = 'podium';
  podium.innerHTML = '<b>Most sent</b><div></div><div></div><div></div>';
  $('stands').append(podium);
  function peaks(all) {
    podium.hidden = (all ? seats.length : seats.length - 1) !== 7;
    if (podium.hidden) return;
    const leaders = seats
      .map((s, i) => ({ s, i }))
      .sort((a, b) => b.s.stats.sent - a.s.stats.sent)
      .slice(0, 3);
    for (const [k, { s, i }] of leaders.entries()) {
      const el = podium.children[k + 1];
      const name = s.face === 'speed' ? 'Speed' : title(s);
      const award = s.stats.sent ? name + ' · ' + s.stats.sent : '–';
      if (el.textContent !== award) {
        el.textContent = award;
        el.style.color = colour(i);
      }
    }
  }
  function render(s, i, selected, all, aim, fx, ms, still, human) {
    const { el, face, ctx, name, info } = entries[i];
    if (i === 0) peaks(all);
    el.hidden = !all && i === selected;
    if (el.hidden) return;
    const g = s.game,
      z = s.zone;
    const target = i === aim;
    const active = Boolean(z.quarters),
      queued = waiting(s.pending);
    const hot = fx.time - fx.sentAt < 900;
    const mood = g.over ? 'stun' : hot ? 'smug' : react(s.face, fx.note, fx.age);
    const marker = s.rank
      ? '#' + s.rank + ' · ' + s.stats.sent + ' sent'
      : queued
        ? queued + ' in'
        : active
          ? z.bank.length + ' banked'
          : hot
            ? '+' + fx.sent + ' sent'
            : s.stats.sent + ' sent';
    const description =
      title(s) +
      ' · ' +
      marker +
      (target ? ' · target' : '') +
      ' · ' +
      (human ? 'Pin rival' : 'Watch board');
    const short = innerWidth <= 640 && s.face === 'speed' ? 'Speed' : title(s);
    if (name.textContent !== short) name.textContent = short;
    if (info.textContent !== marker) info.textContent = marker;
    if (el.getAttribute('aria-label') !== description) {
      el.setAttribute('aria-label', description);
      el.title = description;
    }
    el.classList.toggle('out', g.over);
    el.classList.toggle('mark', target && !s.rank);
    el.classList.toggle('warn', !s.rank && queued > 0);
    el.classList.toggle('hit', hot && !still);
    el.classList.toggle('selected', all && i === selected);
    drawAvatar(
      face,
      s.face,
      { mood, since: (ms - fx.age) / 1000, level: fx.heat },
      ms / 1000,
      1,
      still,
    );
    const p = 400 / (g.grid.length + z.bank.length);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, 200, 400);
    ctx.translate((200 - 10 * p) / 2, 0);
    ctx.fillStyle = '#121e39';
    ctx.fillRect(0, 0, p * 10, 400);
    function block(x, y, c) {
      ctx.fillStyle = c;
      ctx.fillRect(x * p + 0.7, y * p + 0.7, p - 1.4, p - 1.4);
      ctx.fillStyle = '#ffffff47';
      ctx.fillRect(x * p + 1, y * p + 1, p - 2, 2.2);
    }
    for (const [y, row] of g.grid.entries())
      for (let x = 0; x < 10; x++) if (row[x]) block(x, y, row[x]);
    if (!g.over) for (const c of pieceCells(g.piece)) block(c.col, c.row, g.piece.color);
    if (z.bank.length) {
      const y = p * g.grid.length;
      ctx.fillStyle = '#347eaa';
      ctx.fillRect(0, y, p * 10, 400 - y);
      ctx.fillStyle = '#8cebfb';
      for (let h = 0; h < z.bank.length; h++) ctx.fillRect(0, y + p * h, p * 10, h ? 1 : 4);
    }
    if (queued && !g.over) {
      ctx.fillStyle = '#ff6b7c';
      const y = 400 - Math.min(400, p * queued);
      ctx.fillRect(0, y, 7, 400 - y);
    }
    if (g.over) {
      ctx.fillStyle = '#060e22ad';
      ctx.fillRect(0, 0, p * 10, 400);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 56px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('#' + s.rank, p * 5, 216);
    }
  }
  return render;
}
