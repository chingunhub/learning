import { expect } from 'expect';
import { createPiece } from '../engine/pieces.js';
import { scene } from '../src/scenarios.js';
import { turnOptions } from '../src/options.js';

const view = () => ({ ...scene(1), hold: null, canHold: true, next: ['I', 'T'] });

test(
  'keeping preserves the exact active pose and both next letters',
  () => {
    const v = view();
    v.piece = { ...v.piece, row: 7, col: 0 };
    expect(turnOptions(v)[0]).toEqual({ piece: v.piece, hold: null, next: ['I', 'T'], moves: [] });
  },
  { hint: 'Keep uses the piece already in play, including its row and facing.' },
);

test(
  'an empty hold draws one visible letter and resets the incoming pose',
  () => {
    const v = view();
    expect(turnOptions(v)[1]).toEqual({ piece: createPiece('I'), hold: 'O', next: ['T'], moves: ['hold'] });
    expect(v.next).toEqual(['I', 'T']);
  },
  { hint: 'Store the outgoing letter, spawn the first visible next letter and slice the queue.' },
);

test(
  'an occupied pocket swaps without consuming even the first preview',
  () => {
    const v = { ...view(), hold: 'J' };
    expect(turnOptions(v)[1]).toEqual({
      piece: createPiece('J'),
      hold: 'O',
      next: ['I', 'T'],
      moves: ['hold'],
    });
    expect(turnOptions({ ...v, next: [] })[1].piece.type).toBe('J');
  },
  { hint: 'Only the empty-pocket branch takes a letter from the queue.' },
);

test(
  'a used hold or an unknown incoming piece leaves just the keep branch',
  () => {
    expect(turnOptions({ ...view(), canHold: false })).toHaveLength(1);
    expect(turnOptions({ ...view(), next: [] })).toHaveLength(1);
  },
  { hint: 'The planner knows only the supplied next list. It never draws a hidden letter.' },
);

test(
  'a blocked swap is discarded, and an invalid active spawn has no turn',
  () => {
    const v = view();
    v.grid[1][3] = 'wall'; // I at spawn overlaps this cell. O at spawn does not.
    expect(turnOptions(v)).toHaveLength(1);
    v.grid[0][4] = 'wall';
    expect(turnOptions(v)).toEqual([]);
  },
  { hint: 'Test both initial and incoming poses against the real collision rules.' },
);
