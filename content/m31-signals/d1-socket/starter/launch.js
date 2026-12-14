// The art direction for this exercise. One repeatable velocity per source cell.
export function launch(cell, index) {
  const side = cell.col < 4.5 ? -1 : 1;
  return {
    x: cell.col + 0.5,
    y: cell.row + 0.5,
    color: cell.color,
    vx: side * (1.2 + (index % 5)) + Math.sin(index * 7),
    vy: -6 - ((index * 7) % 8),
    spin: (index % 2 ? -1 : 1) * (4 + (index % 6)),
    delay: (index % 10) * 9,
    life: 860 + (index % 5) * 38,
  };
}

// Coordinates relative to the well. The back-to-back badge is on the right.
export function badge(length) {
  return Array.from({ length: Math.min(18, 4 + length) }, (_, i) => ({
    col: 11.7 + 0.68 * Math.cos(i * 2.4),
    row: 13.5 + 0.48 * Math.sin(i * 2.4),
    color: i % 2 ? '#ffc04c' : '#fff2c9',
  }));
}
