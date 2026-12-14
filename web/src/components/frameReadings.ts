// Only snapshot game fields the course teaches. An incomplete draft might
// have missing fields or getters. Reading a getter can change the simulation.
export type Reading = number | boolean | string | null;
export type Sample = Record<string, Reading | undefined>;
const fields = [
  'piece.row',
  'piece.col',
  'piece.rotation',
  'piece.type',
  'dropTimer',
  'dropInterval',
  'lockTimer',
  'lockResets',
  'moveDir',
  'moveTimer',
  'softDrop',
  'hold',
  'canHold',
  'lastTurn',
  'lastKicked',
  'score',
  'lines',
  'level',
  'combo',
  'backToBack',
  'spins',
  'entryTimer',
  'clearing.timer',
  'buffer.turn',
  'buffer.hold',
  'started',
  'paused',
  'over',
];
const paths = fields.map((field) => field.split('.'));
function own(value: unknown, key: string) {
  return value && typeof value === 'object' ? Object.getOwnPropertyDescriptor(value, key)?.value : undefined;
}
export function observe(game: unknown): Sample {
  const row: Sample = Object.create(null);
  try {
    for (let i = 0; i < fields.length; i++) {
      let value = game;
      for (const key of paths[i]) value = own(value, key);
      if (typeof value === 'boolean' || value === null) row[fields[i]] = value;
      else if (typeof value === 'number')
        row[fields[i]] = Number.isFinite(value) ? Number(value.toFixed(3)) : String(value);
      else if (typeof value === 'string' && /^[IJLOSTZ]$/.test(value)) row[fields[i]] = value;
    }
    const grid = own(game, 'grid');
    // Comparing just the number of locked cells misses a sideways shift.
    // The grid trace represents occupancy, ignoring changes of paint colour.
    if (Array.isArray(grid) && grid.length === 20) {
      let mask = '';
      for (let r = 0; r < 20; r++) {
        const line = own(grid, String(r));
        if (!Array.isArray(line) || line.length !== 10) return row;
        for (let c = 0; c < 10; c++) mask += own(line, String(c)) ? '1' : '0';
      }
      row.grid = mask;
    }
  } catch {
    /* A malformed object should not stop the game. */
  }
  return row;
}
export function level(field: string, value: Reading | undefined): number | undefined {
  if (value === undefined || value === null) return;
  if (typeof value === 'boolean') return Number(value);
  if (typeof value === 'number') return value;
  if (field === 'grid') return value.split('1').length - 1;
  const letter = 'IJLOSTZ'.indexOf(value);
  return letter < 0 ? undefined : letter;
}
export function formatReading(field: string, value: Reading | undefined) {
  if (value === undefined) return '—';
  if (field === 'grid') return level(field, value) + ' locked';
  return String(value);
}

type Pair = Sample[];
export class FrameReadings {
  frames: Pair[] = [];
  fields = new Set<string>();
  first = new Map<string, number>();

  put(id: number, row: Pair) {
    // A seek reconstructs the same deterministic frames. Keep the graph
    // beyond the cursor unless the replay or a new input actually diverges.
    const previous = this.frames[id];
    if (previous) {
      const same =
        row.length === previous.length &&
        row.every(
          (s, i) =>
            Object.keys(s).length === Object.keys(previous[i]).length &&
            Object.keys(s).every((field) => previous[i][field] === s[field]),
        );
      if (same) return;
      this.truncate(id);
    }
    this.frames[id] = row;
    this.index(id, row);
  }
  private index(id: number, row: Pair) {
    for (const sample of row)
      for (const field of Object.keys(sample)) {
        this.fields.add(field);
        if (row.length === 2 && !this.first.has(field) && row[0][field] !== row[1][field])
          this.first.set(field, id);
      }
  }
  truncate(length: number) {
    if (this.frames.length <= length) return;
    this.frames.length = length;
    this.fields.clear();
    this.first.clear();
    this.frames.forEach((row, id) => this.index(id, row));
  }
  change(id: number, field: string, delta: -1 | 1) {
    if (!this.frames[id]) return;
    for (let i = delta > 0 ? id + 1 : id - 1; i >= 0 && i < this.frames.length; i += delta) {
      if (i === 0 || this.frames[i].some((sample, j) => sample[field] !== this.frames[i - 1][j][field]))
        return i;
    }
  }
}
