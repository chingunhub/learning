import { transition } from '../components/moveCase';
import type { Sample } from '../../../shared/trace';
import type { Recording } from './compare';

type Cell = { r: number; c: number };
type Piece = { row: number; col: number; name: string; color: string; tiles: Cell[] };
type Well = (string | null)[][];
export type BoardStep = {
  grid: Well;
  piece?: Piece;
  phase: string;
  blocked: Cell[];
  above: number;
  gridAt: number;
  readAt: number;
  active?: Piece;
  stage: 'argument' | 'local' | 'game' | 'grid';
};
export interface BoardTrack {
  steps: (BoardStep | undefined)[];
  changes: number[];
}

function child(v: Sample | undefined, name: string) {
  return v && typeof v === 'object' ? v.entries?.find(([key]) => key === name)?.[1] : undefined;
}
function array(value: Sample | undefined, max: number) {
  if (
    value &&
    typeof value === 'object' &&
    value.type === 'Array' &&
    value.entries &&
    value.entries.length === value.size &&
    value.size <= max
  )
    return value.entries.map(([, x]) => x);
}
function color(v: Sample | undefined) {
  return typeof v === 'string' && /^#[\da-f]{6}$/i.test(v) ? v : undefined;
}
function asGrid(value: Sample | undefined): Well | undefined {
  const grid = array(value, 20);
  if (grid?.length !== 20) return;
  const result: Well = [];
  for (const r of grid) {
    const row = array(r, 10);
    if (row?.length !== 10 || !row.every((v) => v === null || !!color(v))) return;
    result.push(row as (string | null)[]);
  }
  return result;
}
function asPiece(name: string, value: Sample | undefined): Piece | undefined {
  if (!value || typeof value !== 'object' || value.type !== 'Object') return;
  const row = child(value, 'row'),
    col = child(value, 'col');
  const shape = array(child(value, 'shape'), 4);
  if (
    typeof row !== 'number' ||
    !Number.isInteger(row) ||
    typeof col !== 'number' ||
    !Number.isInteger(col) ||
    !shape
  )
    return;
  const tiles: Cell[] = [];
  for (const [dr, r] of shape.entries()) {
    const cells = array(r, 4);
    if (!cells) return;
    for (const [dc, x] of cells.entries()) {
      if (x !== 1 && x !== 0) return;
      if (x) tiles.push({ r: row + dr, c: col + dc });
    }
  }
  if (!tiles.length) return;
  return { name, row, col, tiles, color: color(child(value, 'color')) ?? '#69d6d7' };
}

/** Draw what the recorder saw. Never solve a move or call the student's functions
 * to fill a gap. A helper may only see a piece, so keep the grid's step number. */
export function boardTrack(film: Recording): BoardTrack {
  let grid: Well | undefined, active: Piece | undefined, previous: BoardStep | undefined;
  let gridAt = 0,
    lastSignature = '';
  const changes: number[] = [];
  const steps = film.steps.map((step, i) => {
    const point = film.points[step.point];
    const get = (name: string) => step.values[point.names.indexOf(name)];
    const game = get('game');
    const nextGrid = asGrid(get('grid')) ?? asGrid(child(game, 'grid'));
    if (nextGrid) {
      grid = nextGrid;
      gridAt = step.turn;
    }
    const inGame = child(game, 'piece');
    if (inGame !== undefined) active = asPiece('game.piece', inGame);
    const locals = point.names.map((name, n) => asPiece(name, step.values[n])).filter((p) => !!p);
    // The most recent local, e.g. moved in a kick loop, is the trial pose.
    const trial = locals.at(-1);
    const phase = trial
      ? ''
      : transition({
          started: child(game, 'started'),
          over: child(game, 'over'),
          paused: child(game, 'paused'),
          clearing: child(game, 'clearing'),
          entryTimer: child(game, 'entryTimer'),
        });
    const piece = trial ?? (inGame === undefined || (phase && phase !== 'Paused') ? undefined : active);
    if (!grid) return undefined;
    if (!piece && inGame === undefined && !nextGrid) return previous;
    const blocked = (piece?.tiles ?? []).filter(
      ({ r, c }) => c < 0 || c >= 10 || r >= 20 || (r >= 0 && grid![r][c] !== null),
    );
    const above = (piece?.tiles ?? []).filter(({ r, c }) => r < 0 && c >= 0 && c < 10).length;
    const stage: BoardStep['stage'] = trial
      ? trial.name === 'piece'
        ? 'argument'
        : 'local'
      : piece
        ? 'game'
        : 'grid';
    const current: BoardStep = {
      grid,
      phase,
      gridAt,
      readAt: step.turn,
      piece,
      active: trial ? active : undefined,
      stage,
      blocked,
      above,
    };
    const signature = JSON.stringify([grid, piece?.tiles, phase, active?.tiles]);
    if (signature !== lastSignature) changes.push(i);
    lastSignature = signature;
    previous = current;
    return current;
  });
  return { steps, changes };
}

export function boardCaption(scene: BoardStep) {
  const { piece, blocked, above } = scene;
  const hit = blocked[0];
  const issue = hit
    ? hit.c < 0
      ? 'Left wall'
      : hit.c >= 10
        ? 'Right wall'
        : hit.r >= 20
          ? 'Floor'
          : 'Overlap at [' + hit.r + '][' + hit.c + ']'
    : above
      ? above + ' above the top'
      : 'No overlap';
  return scene.phase || (piece ? 'Row ' + piece.row + ' · col ' + piece.col + ' · ' + issue : 'Grid only');
}
