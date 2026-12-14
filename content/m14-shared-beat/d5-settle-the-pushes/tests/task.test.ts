import { expect } from 'expect';
import { resolve } from '../src/resolve.js';
const walk = (from, to) => ({ from, to, push: null });
const push = (from, box, target) => ({ from, to: box, push: { from: box, to: target } });
test(
  'two agreeing pushes move one crate and both actors',
  () => {
    expect(resolve({ actors: [4, 4], crates: [5] }, [push(4, 5, 6), push(4, 5, 6)])).toEqual({
      actors: [5, 5],
      crates: [6],
    });
  },
  { hint: 'Identical source and destination claims describe a single physical push.' },
);
test(
  'a crate pulled in two directions stays put, while unrelated walks work',
  () => {
    expect(resolve({ actors: [4, 1, 8], crates: [5] }, [push(4, 5, 6), push(1, 5, 9), walk(8, 7)])).toEqual({
      actors: [4, 1, 7],
      crates: [5],
    });
  },
  { hint: 'A rejected pusher must also remain at its own starting cell.' },
);
test(
  'two different crates cannot land on the same cell',
  () => {
    const state = { actors: [0, 4], crates: [1, 3] };
    expect(resolve(state, [push(0, 1, 2), push(4, 3, 2)])).toEqual(state);
  },
  { hint: 'Check for competing destinations as well as competing directions on one crate.' },
);
test(
  'a successful crate has priority over a walker entering its destination',
  () => {
    expect(resolve({ actors: [0, 2], crates: [] }, [walk(0, 1), walk(2, 1)])).toEqual({
      actors: [1, 1],
      crates: [],
    });
    expect(resolve({ actors: [0, 7], crates: [1] }, [push(0, 1, 2), walk(7, 2)])).toEqual({
      actors: [1, 7],
      crates: [2],
    });
    expect(
      resolve({ actors: [0, 6, 8], crates: [1] }, [push(0, 1, 2), push(6, 1, 3), walk(8, 2)]).actors,
    ).toEqual([0, 6, 2]);
  },
  { hint: 'Only accepted crate destinations can block an ordinary walker.' },
);
test(
  'independent pushes preserve crate order even when a crate moves to cell zero',
  () => {
    const state = Object.freeze({ actors: Object.freeze([2, 5]), crates: Object.freeze([4, 1]) });
    const plans = [push(2, 1, 0), push(5, 4, 3)];
    expect(resolve(state, plans)).toEqual({ actors: [1, 4], crates: [3, 0] });
    expect(resolve({ actors: [5, 2], crates: state.crates }, plans.toReversed())).toEqual({
      actors: [4, 1],
      crates: [3, 0],
    });
  },
  { hint: 'Keep the input crate order and use a missing-value check that preserves destination zero.' },
);
