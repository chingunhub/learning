import { expect } from 'expect';
import * as subject from '../src/sight.js';

function canonical(lines) {
  return lines
    .map(([x, y, a, b]) =>
      [
        [x, y],
        [a, b],
      ]
        .sort()
        .join('|'),
    )
    .sort();
}
const cell = (col, row) => Object.freeze({ col, row });
test('One cell draws four sides at its own grid location', () => {
  expect(canonical(subject.outline([cell(2, 5)]))).toEqual(
    canonical([
      [2, 5, 3, 5],
      [3, 5, 3, 6],
      [2, 6, 3, 6],
      [2, 5, 2, 6],
    ]),
  );
  expect(subject.outline([])).toEqual([]);
});
test('Bends lose their shared edges and keep their inner corners', () => {
  const cells = Object.freeze([cell(1, 2), cell(2, 2), cell(1, 3)]);
  expect(canonical(subject.outline(cells))).toEqual(
    canonical([
      [1, 2, 2, 2],
      [2, 2, 3, 2],
      [3, 2, 3, 3],
      [3, 3, 2, 3],
      [2, 3, 2, 4],
      [2, 4, 1, 4],
      [1, 4, 1, 3],
      [1, 3, 1, 2],
    ]),
  );
  expect(subject.outline([cell(1, 2), cell(2, 3)])).toHaveLength(8);
});
test('A square has eight unit segments, a T has ten', () => {
  const base = [cell(3, 5), cell(3, 6), cell(4, 5)];
  expect(subject.outline([...base, cell(4, 6)])).toHaveLength(8);
  expect(subject.outline([...base, cell(2, 5)])).toHaveLength(10);
});
test('Lift the pen between segments. Scale both ends', () => {
  const log: unknown[] = [];
  const ctx = Object.fromEntries(
    ['beginPath', 'moveTo', 'lineTo', 'stroke'].map((name) => [
      name,
      (...args) => log.push([name, ...args]),
    ]),
  );
  subject.draw(
    ctx,
    [
      [1, 4, 2, 4],
      [8, 2, 8, 1],
    ],
    7.5,
  );
  expect(log).toEqual([
    ['beginPath'],
    ['moveTo', 7.5, 30],
    ['lineTo', 15, 30],
    ['moveTo', 60, 15],
    ['lineTo', 60, 7.5],
    ['stroke'],
  ]);
  log.length = 0;
  subject.draw(ctx, [], 12);
  expect(log).toEqual([['beginPath'], ['stroke']]);
});
test('Only garbage gets a marker. The scoring grid stays intact', () => {
  const grid = Object.freeze([Object.freeze(['I', '#', null]), Object.freeze(['#', 'O', '#'])]);
  expect(subject.studs(grid, '#')).toEqual([cell(1, 0), cell(0, 1), cell(2, 1)]);
  expect(subject.studs(grid, 'I')).toEqual([cell(0, 0)]);
  expect(subject.studs(grid, 'x')).toEqual([]);
});
