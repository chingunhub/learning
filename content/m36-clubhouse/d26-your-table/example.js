import { rules } from './src/safety.js';

// Only one player changes their mind.
const book = { blocks: [], reports: [], muted: [], host: 'A' };
const safety = rules(book);
if (safety) {
  safety.block('A', 'B', true);
  safety.block('B', 'A', true);
  safety.block('A', 'B', false);
  console.log(book.blocks, safety.blocked('A', 'B'));
}
