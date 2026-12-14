export function lengths(grid, turns) {
  let cells = 0;
  let occupied = 0;
  for (const row of grid) {
    const count = row.filter((c) => c !== null).length;
    cells += count;
    if (count > 0) occupied++;
  }
  const result = [];
  for (let n = 1; n <= turns; n++) {
    const needed = (cells + 4 * n) / grid[0].length;
    if (Number.isInteger(needed) && needed >= occupied) result.push(n);
  }
  return result;
}
