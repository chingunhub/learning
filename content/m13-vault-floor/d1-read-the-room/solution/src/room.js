const ALPHABET = '#.@$EabAB';

export function parseRoom(rows) {
  if (!Array.isArray(rows) || typeof rows[0] !== 'string' || !rows[0].length) return null;
  const width = rows[0].length;
  const tiles = [];
  const crates = [];
  let spawn = null;
  let exit = null;
  for (const row of rows) {
    if (typeof row !== 'string' || row.length !== width) return null;
    for (const symbol of row) {
      if (!ALPHABET.includes(symbol)) return null;
      const cell = tiles.length;
      if (symbol === '@') {
        if (spawn !== null) return null;
        spawn = cell;
      }
      if (symbol === 'E') {
        if (exit !== null) return null;
        exit = cell;
      }
      if (symbol === '$') crates.push(cell);
      tiles.push(symbol === '@' || symbol === '$' ? '.' : symbol);
    }
  }
  if (spawn === null || exit === null) return null;
  return { width, height: rows.length, tiles, spawn, exit, crates };
}
