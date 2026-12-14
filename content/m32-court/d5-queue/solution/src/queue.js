export function withdraw(line, id) {
  return line.filter((player) => player.id !== id);
}

export function enter(line, player, compatible = () => true) {
  if (line.some((p) => p.id === player.id)) return { line, pair: null };
  const first = line.find((p) => p.code === player.code && compatible(p, player));
  if (!first) return { line: [...line, player], pair: null };
  return { line: withdraw(line, first.id), pair: [first, player] };
}
