import { body } from './stickers.js';

export function deliveries(limit = 24) {
  const seen = new Map();

  return function submit(packet, seat) {
    // TODO: Check audience, request ID and any earlier receipt.
    // TODO: Only a new, valid post can spend budget and create a receipt.
  };
}
