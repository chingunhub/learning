import { check } from './identity.js';

export function registry(
  players,
  make = () => crypto.randomUUID(),
  verify = check,
  now = () => performance.now(),
) {
  const requests = new Map();
  const lookup = (name) => players.get(name.toLowerCase());

  function ask(id, name, publicKey) {
    // TODO: Replace an earlier request. Check name and key, give it 30 seconds.
    return null;
  }
  async function finish(id, signature) {
    // TODO: Start at most one verification for this request.
    // After the wait, check the request, deadline and current player again.
    return null;
  }
  return { ask, finish, drop: (id) => requests.delete(id) };
}
