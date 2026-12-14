export function gallery(match) {
  const watching = new Map();
  function watch(id, number) {
    if (match.find(id) || match.waiting().some((p) => p.id === id)) return false;
    const room = [...match.rooms].find((r) => r.number === number);
    if (!room || room.code || room.phase !== 'live') return false;
    watching.set(id, room);
    return true;
  }
  function find(id) {
    const room = watching.get(id);
    if (room && !match.rooms.has(room)) watching.delete(id);
    return watching.get(id);
  }
  function handle(id, command) {
    if (command.kind === 'leave') watching.delete(id);
    else if (command.kind === 'watch') return watch(id, command.number);
    else if (find(id)) return false;
    return match.handle(id, command);
  }
  function list() {
    return [...match.rooms]
      .filter((r) => !r.code && r.phase === 'live')
      .map((r) => ({ number: r.number, names: r.players.map((p) => p.name), rule: r.rule }));
  }
  return { handle, find, list };
}
