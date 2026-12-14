export function table(pair, number) {
  const players = pair.map(({ id, name }) => ({ id, name, ready: false }));
  return { number, players, rule: 'Duel', phase: 'lobby' };
}

export function configure(room, id, rule) {
  if (room.phase !== 'lobby' || room.players[0].id !== id) return false;
  if (!['Duel', 'Zone', 'Crossfire'].includes(rule) || room.rule === rule) return false;
  room.rule = rule;
  for (const p of room.players) p.ready = false;
  return true;
}

export function ready(room, id, value) {
  if (room.phase !== 'lobby' || typeof value !== 'boolean') return false;
  const player = room.players.find((p) => p.id === id);
  if (!player) return false;
  player.ready = value;
  if (!room.players.every((p) => p.ready)) return false;
  room.phase = 'live';
  return true;
}
