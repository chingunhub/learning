export function outline(cells) {
  const edges = [];
  const filled = (x, y) => cells.some((cell) => cell.col === x && cell.row === y);
  for (const { col: x, row: y } of cells) {
    if (!filled(x, y - 1)) edges.push([x, y, x + 1, y]);
    if (!filled(x + 1, y)) edges.push([x + 1, y, x + 1, y + 1]);
    if (!filled(x, y + 1)) edges.push([x + 1, y + 1, x, y + 1]);
    if (!filled(x - 1, y)) edges.push([x, y + 1, x, y]);
  }
  return edges;
}

export function draw(ctx, segments, pitch) {
  ctx.beginPath();
  for (const [x1, y1, x2, y2] of segments) {
    ctx.moveTo(x1 * pitch, y1 * pitch);
    ctx.lineTo(x2 * pitch, y2 * pitch);
  }
  ctx.stroke();
}

export function studs(grid, garbage) {
  const marks = [];
  for (let row = 0; row < grid.length; row++) {
    for (let col = 0; col < grid[row].length; col++) {
      if (grid[row][col] === garbage) marks.push({ col, row });
    }
  }
  return marks;
}
