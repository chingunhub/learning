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
    requests.delete(id);
    if (typeof name !== 'string' || !/^[A-Za-z0-9_]{2,14}$/.test(name)) return null;
    if (typeof publicKey !== 'string' || publicKey.length < 1 || publicKey.length > 100)
      return null;
    const profile = lookup(name);
    if (profile && profile.publicKey !== publicKey) return null;
    const nonce = make();
    requests.set(id, { name, publicKey, nonce, until: now() + 30000, busy: false });
    return nonce;
  }
  async function finish(id, signature) {
    const request = requests.get(id);
    if (!request || request.busy) return null;
    request.busy = true;
    const { name, publicKey, nonce, until } = request;
    const valid =
      now() < until &&
      typeof signature === 'string' &&
      signature.length <= 100 &&
      (await verify(publicKey, name, nonce, signature));
    if (requests.get(id) !== request) return null;
    requests.delete(id);
    if (!valid || now() >= until) return null;
    const profile = lookup(name);
    if (profile) return profile.publicKey === publicKey ? profile : null;
    if (players.size >= 64) return null;
    const fresh = { name, publicKey, rating: 1000, won: 0, lost: 0, drawn: 0 };
    players.set(name.toLowerCase(), fresh);
    return fresh;
  }
  return { ask, finish, drop: (id) => requests.delete(id) };
}
