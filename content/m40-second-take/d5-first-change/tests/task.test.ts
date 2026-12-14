import { expect } from 'expect';

import { firstChange } from '../src/difference.js';

const same = (frame) => ({ score: 100, turn: frame % 4 });

test(
  'A pair can disagree for a single frame',
  () => {
    const left = (n) => ({ column: n === 3 ? 2 : 4 }),
      right = () => ({ column: 4 });
    expect(firstChange(0, 8, left, right)).toEqual({ frame: 3, field: 'column', before: 2, after: 4 });
    expect(firstChange(4, 8, left, right)).toBeNull();
  },
  { hint: 'Compare the frames in order. Matching end pictures can hide a bump.' },
);

test(
  'The range includes frame zero and the final frame',
  () => {
    const changed = (n) => ({ score: n === 4 ? 101 : 100, turn: n % 4 });
    expect(firstChange(4, 4, same, changed)).toEqual({ frame: 4, field: 'score', before: 100, after: 101 });
    expect(
      firstChange(
        0,
        1,
        () => ({ hold: null }),
        () => ({ hold: 'I' }),
      ),
    ).toEqual({ frame: 0, field: 'hold', before: null, after: 'I' });
  },
  { hint: 'Inspect both endpoints, even when they coincide.' },
);

test(
  'Compare values in field order without coercion',
  () => {
    expect(firstChange(0, 2, same, same)).toBeNull();
    expect(
      firstChange(
        1,
        1,
        () => ({ b: 0, a: 1 }),
        () => ({ b: false, a: 0 }),
      ),
    ).toEqual({ frame: 1, field: 'b', before: 0, after: false });
  },
  { hint: '=== distinguishes zero from false. Compare each reading, not object identity.' },
);

test(
  'Read each side once per frame and stop at the first change',
  () => {
    const a = [],
      b = [];
    firstChange(
      11,
      15,
      (n) => {
        a.push(n);
        return { x: n };
      },
      (n) => {
        b.push(n);
        return { x: n === 12 ? 0 : n };
      },
    );
    expect(a).toEqual([11, 12]);
    expect(b).toEqual([11, 12]);
    expect(firstChange(4, 2, same, same)).toBeNull();
  },
  { hint: 'Read the two frames before the field loop, then return from inside that loop.' },
);
