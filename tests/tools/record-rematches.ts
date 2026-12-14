/**
 * Reproduce the paired trials in the last Bot arena lesson.
 * Only checked-in reference code runs here, in a private temporary project.
 * Ship the placements, never the source of the solution.
 */
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { ROOT } from '../../server/paths.js';
import { loadCurriculum, taskSolution } from '../../server/content.js';
import { writeTree } from '../../server/runner.js';
import { faces, replayTurns, type Landing, type Rematches } from '../../web/src/viz/rematchModel.js';

const file = join(ROOT, 'web/src/viz/rematches.json');
const stats = ['triples', 'doubles', 'perfects', 'bestChain', 'bestCombo', 'quads', 'placed'];
const course = loadCurriculum();
const item = course.byKey.get('m30/d27-rematch');
assert.ok(item && item.kind !== 'lesson');
const rematch = item;
const dir = await mkdtemp(join(tmpdir(), 'blockfall-rematch-'));
const load = (path: string) => import(pathToFileURL(join(dir, path + '.js')).href);
async function record() {
  await writeTree(dir, { ...taskSolution(course, rematch), 'package.json': '{"type":"module"}' });
  const { pair, sample } = await load('src/evidenceRun');
  const { choose } = await load('src/choose');
  const { expert } = await load('src/expert');
  const { turnOptions } = await load('cpu/options');
  const { trace } = await load('src/evidence');
  const { pieceCells } = await load('engine/pieces');
  const { COLORS } = await load('engine/config');
  const colors = new Map(Object.entries(COLORS).map(([k, v]) => [v, k]));
  const data = {} as Rematches;
  for (const face of faces) {
    const games = (data[face] = [] as [Landing[], Landing[]][]);
    for (let seed = 101; seed <= 124; seed++) {
      const runs = pair(face, seed);
      const sides: [Landing[], Landing[]] = [[], []];
      for (const i of [0, 1]) {
        const run = runs[i];
        const boards: string[] = [];
        for (let n = 0; n < 48; n++) {
          const step = sample(run, i ? expert : choose);
          if (!step) break;
          const hold = step.moves[0] === 'hold';
          const { piece } = turnOptions(step.before)[Number(hold)];
          const proof = trace(step.before.grid, piece, step.moves.slice(Number(hold)));
          const cells = pieceCells(proof.piece).map(
            ({ row, col }: { row: number; col: number }) => row * 10 + col,
          );
          sides[i].push([proof.piece.type, cells, hold, proof.spin, run.game.backToBack, run.game.combo]);
          boards.push(
            run.game.grid
              .flat()
              .map((cell: string | null) => (cell === null ? '.' : colors.get(cell)))
              .join(''),
          );
        }
        const images = replayTurns(sides[i]);
        assert.deepEqual(
          images.map((f) => f.after),
          boards,
          face + ' ' + seed + ' side ' + i + ' boards',
        );
        assert.deepEqual(
          images.at(-1)?.totals,
          stats.map((k) => run[k]),
          face + ' ' + seed + ' side ' + i + ' metrics',
        );
      }
      games.push(sides);
    }
    console.log(face, games.length, 'verified pairs');
  }
  return (
    '{\n' +
    faces
      .map(
        (face) =>
          '  "' +
          face +
          '": [\n' +
          data[face].map((pair) => '    ' + JSON.stringify(pair)).join(',\n') +
          '\n  ]',
      )
      .join(',\n') +
    '\n}\n'
  );
}
try {
  const output = await record();
  if (process.argv.includes('--write')) await writeFile(file, output);
  else
    assert.ok(
      (await readFile(file, 'utf8')).replaceAll('\r\n', '\n') === output,
      'Recordings differ. Inspect the change before running with --write.',
    );
} finally {
  await rm(dir, { recursive: true, force: true });
}
