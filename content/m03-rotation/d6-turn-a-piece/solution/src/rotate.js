// Turning a square matrix by a quarter. Both functions return a NEW matrix
// and leave the one they were given exactly as it was.

// A quarter turn clockwise.
export function rotateRight(matrix) {
  const n = matrix.length;
  const turned = [];
  for (let r = 0; r < n; r++) {
    const row = [];
    for (let c = 0; c < n; c++) {
      // Row r of the new matrix is column r of the old one, read from the bottom up.
      row.push(matrix[n - 1 - c][r]);
    }
    turned.push(row);
  }
  return turned;
}

// A quarter turn counter-clockwise.
export function rotateLeft(matrix) {
  const n = matrix.length;
  const turned = [];
  for (let r = 0; r < n; r++) {
    const row = [];
    for (let c = 0; c < n; c++) {
      // Row r of the new matrix is a column of the old one, counted from the last, read top down.
      row.push(matrix[c][n - 1 - r]);
    }
    turned.push(row);
  }
  return turned;
}
