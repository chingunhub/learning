import { pocket } from '../src/pocket.js';
import { expect } from 'expect';

test(
  'Report · Master can’t see the roof',
  () => {
    // The low and high rows lack bit 4. The middle lacks bits 3 and 4.
    const rows = [1007, 999, 1007, 0, 16];
    const built = pocket(rows, 3);
    const uncovered = pocket(rows.slice(0, 4), 3);
    expect([built.ready, uncovered.ready, built.quality > uncovered.quality]).toEqual([
      true,
      false,
      true,
    ]);
  },
  { hint: 'Find the candidate with its base at 0 and its centre at 4.' },
);
