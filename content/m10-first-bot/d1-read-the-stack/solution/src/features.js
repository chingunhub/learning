export function measure(grid) {
  const heights = [];
  let height = 0;
  let holes = 0;
  let bumpiness = 0;
  const width = grid[0]?.length ?? 0;

  for (let col = 0; col < width; col++) {
    let roof = 0;
    for (let row = 0; row < grid.length; row++) {
      if (grid[row][col] !== null && roof === 0) roof = grid.length - row;
      if (grid[row][col] === null && roof > 0) holes++;
    }
    if (col > 0) bumpiness += Math.abs(roof - heights[col - 1]);
    heights.push(roof);
    height += roof;
  }
  return { heights, height, holes, bumpiness };
}
