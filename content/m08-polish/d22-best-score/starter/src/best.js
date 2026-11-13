import { BEST_KEY } from './config.js';

// In all three functions, `storage` is something like the browser's localStorage: it has
// getItem(key) and setItem(key, text). Use the one you're given, never localStorage itself.

// The best game on record, as { score, lines }.
// If there is none, or what's stored can't be trusted, it's { score: 0, lines: 0 }.
export function loadBest(storage) {
  // TODO
}

// Store a best game. True if it was saved, false if the storage refused.
export function saveBest(storage, best) {
  // TODO
}

// A game has ended. If it beat the best on record, save it.
// Returns { best, isNew }: the best after this game, and whether this game set it.
export function recordResult(storage, game) {
  // TODO
}
