import { body } from './src/stickers.js';

// The same check now handles accepted text and a small ID-only sticker.
export function emotes(api) {
  api.clean = body;
  return {};
}
