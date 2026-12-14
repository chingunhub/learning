// One height per column, followed by three numbers the CPU will score.
export function measure(grid) {
  const heights = new Array(grid[0]?.length ?? 0).fill(0);
  // TODO: Scan each column from the top. Once its roof is found, count empty cells below.
  return { heights, height: 0, holes: 0, bumpiness: 0 };
}
