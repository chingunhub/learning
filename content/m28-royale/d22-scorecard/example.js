import { ledger, log } from './src/report.js';

// Two hits carry the same release. Count it only once.
const book = ledger();
const note = { rows: 2, type: 'T', spin: 'full', chain: 5, combo: 2 };
const burst = { at: 800, lines: 21 };
if (book) {
  log(book, { at: 800, sent: 35, note }, burst);
  log(book, { at: 800, sent: 0, note: null }, burst);
  console.log(book.spins, book.releases, book.spike);
}
