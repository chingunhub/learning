import { expect } from 'expect';
import * as subject from '../src/shards.js';
import { launch, badge } from '../launch.js';
import { createPiece, pieceCells } from '../engine/pieces.js';
const cells = Array.from({ length: 40 }, (_, i) => ({
  row: 16 + Math.floor(i / 10),
  col: i % 10,
  color: 'c' + i,
}));
const note = Object.freeze({
  ...createPiece('S'),
  row: 16,
  col: 2,
  spin: 'none',
  rows: 4,
  cells,
  broke: 0,
  perfect: false,
});
const f = Object.freeze({ x: 2, y: 10, vx: 3, vy: -8, spin: -5, life: 1000, delay: 40 });

test(
  'Even a spinning perfect clear launches the full snapshot only once',
  () => {
    expect(subject.makeBurst({ ...note, perfect: true, spin: 'full', broke: 9 })).toEqual(
      cells.map(launch),
    );
  },
  { hint: 'Check perfect first. The original cells already contain the locking piece.' },
);

test(
  'A spin lifts exactly the four coloured piece cells',
  () => {
    for (const spin of ['full', 'mini']) {
      expect(subject.makeBurst({ ...note, spin })).toEqual(
        pieceCells(note)
          .map((c) => ({ ...c, color: note.color }))
          .map(launch),
      );
    }
  },
  { hint: 'Pass the landing to pieceCells and give each resulting position its colour.' },
);

test(
  'A broken badge scales with the old chain, a four sends only edges',
  () => {
    expect(subject.makeBurst({ ...note, broke: 7 })).toEqual(badge(7).map(launch));
    expect(subject.makeBurst(note)).toEqual(
      cells.filter((c) => [0, 9].includes(c.col)).map(launch),
    );
    expect(subject.makeBurst({ ...note, rows: 1 })).toEqual([]);
  },
  { hint: 'For a four, select the two outer columns before assigning the launch index.' },
);

test(
  'The lifetime begins after the delay and has an exclusive end',
  () => {
    expect(subject.sample(f, 39)).toBeNull();
    expect(subject.sample(f, 40).alpha).toBe(1);
    expect(subject.sample(f, 1040)).toBeNull();
  },
  { hint: 'Reject elapsed times outside [0, life).' },
);

test(
  'A half-second of flight and an earlier scrub are independent',
  () => {
    const pose = subject.sample(f, 540);
    expect(pose.x).toBeCloseTo(3.5);
    expect(pose.y).toBeCloseTo(8.5);
    expect(pose.angle).toBeCloseTo(-2.5);
    expect(pose.alpha).toBeCloseTo(0.25);
    expect(subject.sample(f, 140).y).toBeCloseTo(9.3);
  },
  { hint: 'Use seconds in the trajectory. Only opacity uses elapsed divided by life.' },
);
