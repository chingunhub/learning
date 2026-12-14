import { BLANK, HEIGHT } from './src/rules.js';

// The same short input streams are used for the tour, drills and practice opponents.
function challenge(name, queue, rows, route, goal = 'perfect') {
  const puzzle = { queue, goal, rows: [...Array(HEIGHT - rows.length).fill(BLANK), ...rows] };
  return { name, puzzle, route };
}

const pocket = ['...#......', '###...####', '####.#####'];
export const examples = [
  challenge('T pocket', 'T', pocket, 'CSCX', 'spin'),
  challenge('Mirror', 'T', ['......#...', '####...###', '#####.####'], 'RZSCX', 'spin'),
  challenge('Set the table', 'JT', pocket, 'LLXCSCX', 'spin'),
  challenge('Split pair', 'OO', ['##....####', '##....####'], 'XLLX'),
  challenge('Square', 'O', ['####..####', '####..####'], 'X'),
  challenge('Bridge', 'I', ['###....###'], 'X'),
  challenge('Twins', 'II', Array(4).fill('.########.'), 'LLLZLXRRRCRX'),
  challenge('After the turn', 'TO', ['####..####', '####..####', '###...####', '####.#####'], 'CSCXX'),
];

export const commands = {
  L: 'Left',
  R: 'Right',
  C: 'Turn',
  Z: 'CCW',
  A: '180°',
  D: 'Down',
  H: 'Hold',
  S: 'Slide',
  X: 'Drop',
};

export function demonstration(tape, puzzle, path) {
  const recording = tape.newTape({ seed: 8, puzzle });
  const wait = (n) => {
    for (let i = 0; i < n; i++) tape.write(recording, null);
  };
  wait(puzzle ? 38 : 7);
  for (const key of path) {
    if (key === ' ') wait(7);
    else {
      wait(puzzle ? 18 : key === 'D' ? 0 : 3);
      tape.write(recording, key);
    }
  }
  wait(10);
  return recording;
}

export function study(tape) {
  // Turn 9 has a tuck. Step through it before trying a different landing.
  return demonstration(
    tape,
    null,
    'HLLLAX AX HLLLX LLX CX RRX HRRRRCX HRRAX RRRRDDDDDDDDDDDDDDDDZX AX RRRCX LLLX ' +
      'LLLDDDDDDDDDDDDDDDDCX HRRRRCX HLLLAX RRRRDDDDDDDDDDDDDDDDZX HRRCX HAX X HLDDDDDDDDDDDDDDDDCCX RAX RRRRAX HLAX LLLLX LLAX RRX',
  );
}
