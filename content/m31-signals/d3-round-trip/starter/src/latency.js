export function meter() {
  const pending = new Map();
  const recent = [];
  let serial = 0;

  function ping(now) {
    // TODO: Remember this time by ID and limit the pending Map.
  }
  function reply(message, now) {
    // TODO: Match one reply, then compute the statistics on a short history.
    return null;
  }
  return { ping, reply };
}
