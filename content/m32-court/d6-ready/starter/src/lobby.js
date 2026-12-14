export function table(pair, number) {
  // TODO: Give each player their own ready flag. Leave join codes behind.
  return null;
}

export function configure(room, id, rule) {
  // TODO: A real change by the host invalidates both confirmations.
  return false;
}

export function ready(room, id, value) {
  // TODO: Only the event that takes the room live should return true.
  return false;
}
