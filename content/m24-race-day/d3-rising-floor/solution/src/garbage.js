import { GARBAGE } from '../rivals/counter.js';

export function gaps(count, random, last = null) {
  const columns = [];
  for (let i = 0; i < count; i++) {
    const choices = last === null ? 10 : 9;
    let gap = Math.floor(random() * choices);
    if (last !== null && gap >= last) gap++;
    columns.push(gap);
    last = gap;
  }
  return columns;
}

export function raise(grid, columns) {
  const next = grid.map((row) => row.slice());
  let overflow = false;
  for (const gap of columns) {
    const top = next.shift();
    if (top.some((cell) => cell !== null)) overflow = true;
    const row = Array(10).fill(GARBAGE);
    row[gap] = null;
    next.push(row);
  }
  return { grid: next, overflow };
}
