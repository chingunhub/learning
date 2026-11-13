import { BEST_KEY } from './config.js';

// In all three functions, `storage` is something like the browser's localStorage: it has
// getItem(key) and setItem(key, text). Use the one you're given, never localStorage itself.

// A count the game could really have produced: a whole number, zero or more.
const isCount = (value) => Number.isInteger(value) && value >= 0;

// The best game on record, as { score, lines }.
// If there is none, or what's stored can't be trusted, it's { score: 0, lines: 0 }.
export function loadBest(storage) {
  try {
    // Either line can throw: a storage that refuses, or text that isn't JSON.
    const data = JSON.parse(storage.getItem(BEST_KEY));
    // It parsed. Is it the shape we saved? Believe nothing that isn't checked.
    if (data !== null && typeof data === 'object' && isCount(data.score) && isCount(data.lines)) {
      return { score: data.score, lines: data.lines };
    }
  } catch {
    // Fall through to "no best yet".
  }
  return { score: 0, lines: 0 };
}

// Store a best game. True if it was saved, false if the storage refused.
export function saveBest(storage, best) {
  try {
    storage.setItem(BEST_KEY, JSON.stringify({ score: best.score, lines: best.lines }));
    return true;
  } catch {
    // A private window, or a full cupboard. The game carries on without it.
    return false;
  }
}

// A game has ended. If it beat the best on record, save it.
// Returns { best, isNew }: the best after this game, and whether this game set it.
export function recordResult(storage, game) {
  const best = loadBest(storage);
  if (game.score <= best.score) return { best, isNew: false };
  const next = { score: game.score, lines: game.lines };
  saveBest(storage, next);
  // It is the best this player has done, whether or not the storage took it.
  return { best: next, isNew: true };
}
