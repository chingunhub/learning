export function waiting(queue) {
  // TODO: include packets in flight.
  return 0;
}

export function cancel(queue, power) {
  // TODO: consume the oldest debt first.
  return { pending: queue, outgoing: power, cancelled: 0 };
}

export function collect(queue, ms, cap = 6) {
  // TODO: take only rows due by this instant.
  return { pending: queue, holes: [] };
}
