import { waiting } from './packets.js';

export function aim(seats, i) {
  const me = seats[i];
  if (!me || me.game.over) return -1;
  const live = [];
  for (let offset = 1; offset < seats.length; offset++) {
    const j = (i + offset) % seats.length;
    if (!seats[j].game.over) live.push(j);
  }
  if (!live.length) return -1;
  const pinned = live.find((j) => seats[j].id === me.pin);
  if (pinned !== undefined) return pinned;

  const offset = Math.floor(me.placed / 3) % live.length;
  const order = live.slice(offset).concat(live.slice(0, offset));
  function value(j) {
    const rival = seats[j];
    if (me.mode === 'leader') return rival.stats.sent;
    if (me.mode === 'spread') return -waiting(rival.pending);
    if (me.mode === 'return') return waiting(me.pending.filter((p) => p.from === rival.id));
    return 0;
  }
  return order.reduce((best, j) => (value(j) > value(best) ? j : best));
}
