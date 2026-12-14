export function withdraw(line, id) {
  // TODO: Return a new line with this ID removed.
  return line;
}

export function enter(line, player, compatible = () => true) {
  // TODO: Keep one place per ID. Match the first compatible waiting player.
  return { line, pair: null };
}
