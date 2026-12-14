import { expect } from 'expect';
import * as subject from '../src/lanes.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
const triple = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
const double = ['...#......', '###...####', '####.#####'];
const mini = ['###..#####', '####.#####'];

function view(rows = [], type = 'T', next = '', hold = null, canHold = false) {
  return { grid: boardFrom(rows), piece: createPiece(type), next: [...next], hold, canHold };
}
const wall = (n, combo = 0, incoming = 0) => ({
  ...view([...Array(n - 1).fill('######....'), '#########.'], 'I', 'TLO', 'J', true),
  combo,
  incoming,
});

test(
  'Seven usable rows with a clean lane',
  () => {
    const { grid } = wall(7);
    expect(subject.lanes(grid)).toEqual({ ready: 7, residue: 3, rough: 0, holes: 0, peak: 7 });
  },
  { hint: "The intentional drop into the lane is not one of the wall's five neighbouring pairs." },
);

test(
  'One missing cell at the foot changes the answer',
  () => {
    const { grid } = wall(9);
    grid[19][2] = null;
    expect(subject.lanes(grid)).toMatchObject({
      ready: 0,
      residue: 3,
      peak: 9,
      holes: 1,
      rough: 0,
    });
    grid[19][2] = 'blue';
    grid[17][4] = null;
    expect(subject.lanes(grid).ready).toBe(2);
  },
  { hint: 'Count up from row 19. Stop when any of columns 0 through 5 has a gap.' },
);

test(
  'Read the whole lane and the peak on either side',
  () => {
    const grid = boardFrom(['.........#', '#.........', '##........', '####......', '######....']);
    const before = JSON.stringify(grid);
    expect(subject.lanes(grid)).toEqual({ ready: 1, residue: 1, peak: 5, rough: 3, holes: 4 });
    expect(JSON.stringify(grid)).toBe(before);
  },
  {
    hint: 'A single block in a high row has height five here, but it contributes only one occupied cell.',
  },
);

test(
  'The grade prices both a premature clear and the wrong residue',
  () => {
    const { grid } = wall(7);
    const grade = (cleared) => subject.wallValue({ grid, cleared });
    expect(grade(0)).toBe(7);
    expect(grade(2)).toBe(-73);
    grid[19][8] = null;
    expect(grade(0)).toBe(-8);
    grid[19][8] = 'blue';
    grid[18][6] = 'blue';
    expect(grade(0)).toBe(-53);
  },
  {
    hint: 'Apply the residue charge once. It is zero, 15 or 60, regardless of the size of the error.',
  },
);
