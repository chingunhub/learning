import { createCampaign } from './src/campaign.js';

const run=typeof __BLOCKFALL_PROFILE__==='string'&&__BLOCKFALL_PROFILE__!=='main'?__BLOCKFALL_PROFILE__+':':'';
const legacyKey = run+'echo-vault:cabinet:v1';
const prefix = run+'echo-vault:win:v2:';
const roomPrefix = (level) => prefix + encodeURIComponent(level.id) + ':';

function preferred(candidate, previous) {
  return (
    candidate &&
    (!previous ||
      candidate.echoes < previous.echoes ||
      (candidate.echoes === previous.echoes && candidate.beats < previous.beats))
  );
}

export function mergeBests(stored, live) {
  const best = { ...stored };
  for (const [id, entry] of Object.entries(live)) {
    if (preferred(entry, best[id])) best[id] = entry;
  }
  return best;
}

function readLegacy(storage) {
  const raw = storage.getItem(legacyKey);
  try {
    const data = raw ? JSON.parse(raw) : null;
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch {
    return {};
  }
}

// A separate key per winning recording keeps a stale window from replacing another win.
// Oldest keys are tried first for ties. Replay validation uses the player's current level.
export function readCabinet(storage, levels) {
  const legacy = readLegacy(storage);
  const best = { ...createCampaign(levels, legacy).best };
  const rooms = new Map(levels.map((level) => [roomPrefix(level), level]));
  for (const level of levels) {
    const entry = best[level.id];
    if (!entry) continue;
    const migrated = roomPrefix(level) + '0000000000000000:' + entry.text;
    if (storage.getItem(migrated) === null) {
      try {
        storage.setItem(migrated, entry.text);
      } catch {
        /* The older cabinet is still readable. */
      }
    }
  }
  const keys = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key?.startsWith(prefix)) keys.push(key);
  }
  for (const key of keys.sort()) {
    const nameEnd = key.indexOf(':', prefix.length);
    const level = rooms.get(key.slice(0, nameEnd + 1));
    if (!level) continue;
    const text = storage.getItem(key);
    const entry = createCampaign([level], { [level.id]: text }).best[level.id];
    if (preferred(entry, best[level.id])) best[level.id] = entry;
  }
  return best;
}

export function isCabinetKey(key) {
  return key === null || key === legacyKey || key.startsWith(prefix);
}

export async function saveRecording(storage, level, record) {
  const insert = () => {
    const existing = readCabinet(storage, [level])[level.id];
    if (!preferred(record, existing)) return;
    const time = String(Date.now()).padStart(16, '0');
    const id = globalThis.crypto?.randomUUID?.() ?? record.text;
    storage.setItem(roomPrefix(level) + time + ':' + id, record.text);
  };
  // Serialize same-room comparisons on browsers with Web Locks. Distinct immutable keys
  // retain simultaneous recordings even in a browser without the lock API.
  if (globalThis.navigator?.locks) await navigator.locks.request(roomPrefix(level), insert);
  else insert();
}
