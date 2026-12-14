export function takeCells(game) {
  const cells = [];
  if (game.clearing === null) return cells;
  for (const row of game.clearing.rows) {
    for (let col = 0; col < game.grid[row].length; col++) {
      cells.push({ row, col, color: game.grid[row][col] });
    }
  }
  return cells;
}
