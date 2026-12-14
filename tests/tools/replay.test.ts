import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadCurriculum, taskSolution } from '../../server/content.js';
import { writeTree } from '../../server/runner.js';
import { stages } from '../../shared/stages.js';
import {
  double,
  firstO,
  laneEvents,
  layerCounts,
  overhang,
  pocket,
  puzzleFrame,
  single,
  split,
  tapeFault,
  underRoof,
} from '../../web/src/viz/replayModel.js';

const curriculum = loadCurriculum();
const replay = curriculum.workspaces.get('replay')!;
const files = taskSolution(curriculum, replay.at(-1)!);
let dir: string;
let lab: Record<string, any>;
before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'blockfall-replay-'));
  await writeTree(dir, {
    ...files,
    'package.json': '{"type":"module"}',
    'inspect.js':
      [
        'fixtures',
        'handoff',
        'src/rules',
        'src/steps',
        'src/tape',
        'src/player',
        'src/drive',
        'src/code',
        'src/archive',
        'src/routes',
        'src/solve',
        'src/judge',
        'src/race',
        'engine/pieces',
        'cpu/turn',
        'cpu/plan',
        'cpu/duel',
        'cpu/challenger',
      ]
        .map((mod) => "export * from './" + mod + ".js';")
        .join('\n') + "\nexport { holdPiece } from './engine/game.js';",
  });
  lab = await import(pathToFileURL(join(dir, 'inspect.js')).href);
});
after(async () => {
  if (dir) await rm(dir, { recursive: true, force: true, maxRetries: 4 });
});

test('replay uses both earlier libraries and supplies a comparison to multiplayer', () => {
  assert.equal(stages.filter((stage) => !stage.bonus).length, 7);
  assert.deepEqual(
    stages.filter((stage) => stage.bonus).map((s) => s.name),
    ['Build Echo Vault'],
  );
  assert.equal(replay.length, 12);
  assert.deepEqual(replay[0].libraries, { engine: 'blockfall', cpu: 'blockfall-cpu' });
  const multiplayer = curriculum.workspaces.get('multiplayer')!;
  assert.equal(multiplayer[0].libraries?.replay, 'replay');
  const end = taskSolution(curriculum, multiplayer.at(-1)!);
  assert.equal(end['replay/difference.js'], files['src/difference.js']);
  assert.match(end['replayDesk.js'], /firstChange\(entry.tick/);
  assert.ok(curriculum.modules.filter((mod) => mod.stage === 8).every((mod) => mod.id.startsWith('m1')));
  for (const mod of curriculum.modules.filter((mod) => mod.stage === 3)) {
    assert.ok(mod.hunt);
    for (const item of mod.items) {
      const source = item.kind === 'lesson' ? item.body : item.instructions;
      for (const [, key] of source.matchAll(/\]\(\/learn\/([^#)]+)/g))
        assert.ok(curriculum.byKey.has(key), item.key + ' links to missing ' + key);
    }
  }
});

test('every practice example, board code, demonstration, and search proof agrees with the game', () => {
  const codes = new Set<string>();
  for (const { name, puzzle, route } of lab.examples) {
    const code = lab.share(puzzle);
    assert.ok(code, name);
    assert.deepEqual(lab.readCode(code), puzzle);
    assert.ok(!codes.has(code));
    codes.add(code);
    const tape = lab.demonstration(lab, puzzle, route);
    assert.equal(lab.judge(tape), tape.events.at(-1).frame, name);
    assert.deepEqual(lab.unpack(lab.pack(tape)), tape);
    const proof = lab.solve(puzzle, 24);
    assert.equal(proof.status, 'solved', name);
    const verified = lab.demonstration(lab, puzzle, proof.path);
    assert.equal(lab.judge(verified), verified.events.at(-1).frame, name);
    const reader = lab.player(tape);
    const saved = structuredClone(lab.inspect(reader(tape.frames)));
    assert.deepEqual(lab.challengeHere(reader(0)), puzzle);
    assert.deepEqual(lab.inspect(reader(tape.frames)), saved, name);
    assert.ok(lab.bestRun(puzzle, null, tape));
  }
  assert.equal(codes.size, 8);
  const study = lab.study(lab);
  const seek = lab.player(study);
  assert.equal(seek(study.frames).locks, 26);
  assert.equal(seek(30).locks, 0);
  assert.equal(seek(31).locks, 1);
  const world = seek(209);
  const crop = lab.challengeHere(world);
  assert.ok(crop.queue.startsWith(world.game.piece.type));
  assert.ok(lab.validPuzzle(crop));
  const full = structuredClone(world.game.grid);
  full[11][0] = 'blue';
  assert.equal(lab.challengeHere({ ...world, game: { ...world.game, grid: full } }), null);
});

test('the search diagram matches a real traversal at every depth including the pruned case', () => {
  const { puzzle } = lab.examples[0];
  const { grid } = lab.makeWorld({ seed: 42, puzzle }).game;
  for (const stop of [0, 1]) {
    const queue = [lab.spawn(grid, 'T')];
    const seen = new Set([lab.poseKey(queue[0])]);
    const landings = new Set<string>();
    const layers: number[][] = [];
    for (let head = 0; head < queue.length; head++) {
      const here = queue[head];
      const outcome = lab.landing(grid, here);
      if (outcome) landings.add(outcome.id);
      if (!stop || !outcome)
        for (const key of lab.INPUTS) {
          const next = lab.step(grid, here, key);
          if (!next || seen.has(lab.poseKey(next))) continue;
          seen.add(lab.poseKey(next));
          queue.push(next);
        }
      layers[here.path.length] = [head + 1, queue.length - 1 - head, landings.size];
    }
    assert.deepEqual(layers, layerCounts[stop]);
  }
});

function picture(world: any, active: boolean) {
  const { game } = world;
  const grid = game.grid.map((row: (string | null)[]) =>
    row.map((cell) => (cell === null ? '.' : cell === lab.createPiece('O').color ? 'O' : '#')),
  );
  if (active && !lab.finished(world))
    for (const { row, col } of lab.pieceCells(game.piece)) grid[row][col] = game.piece.type;
  return grid.map((row: string[]) => row.join(''));
}

test('slide, tuck, single, double and race illustrations reproduce the actual frames', () => {
  const { puzzle, route } = lab.examples[0];
  assert.deepEqual(puzzle.rows.slice(-3), pocket);
  const tape = lab.demonstration(lab, puzzle, route);
  assert.deepEqual(
    tape.events.map((e: { frame: number }) => e.frame),
    laneEvents(114),
  );
  const seek = lab.player(tape);
  const times = [0, ...laneEvents(114)];
  for (const [i, n] of times.entries()) {
    const rows = picture(seek(n), true);
    assert.deepEqual([...rows.slice(0, 3), '..........', ...rows.slice(-3)], puzzleFrame(i));
  }
  assert.deepEqual(picture(seek(times[2]), true).slice(-3), overhang);
  assert.deepEqual(picture(seek(times[3]), true).slice(-3), underRoof);
  assert.deepEqual(picture(seek(114), true).slice(-3), double);
  assert.equal(seek(114).game.score, 950);
  const plain = lab.demonstration(lab, puzzle, 'CSX');
  const before = lab.player(plain)(plain.frames);
  assert.equal(before.game.score, 100);
  assert.deepEqual(picture(before, false).slice(-3), single);
  assert.equal(lab.judge(plain), null);
});

test('budget examples distinguish search failure from incomplete evidence', () => {
  const { puzzle } = lab.examples[3];
  assert.deepEqual(puzzle.rows.slice(-3), split);
  const world = lab.makeWorld({ seed: 1, puzzle });
  lab.drive(world, 'X');
  assert.deepEqual(picture(world, false).slice(-3), firstO);
  const extra = structuredClone(puzzle);
  extra.rows[5] = '#.........';
  for (const budget of [0, 1, 2, 9, 10]) {
    assert.equal(lab.solve(puzzle, budget).status, budget < 2 ? 'limit' : 'solved');
    assert.equal(lab.solve(extra, budget).status, budget < 10 ? 'limit' : 'impossible');
  }
  const text = '{"version":1,"frames":9,"inputs":[[2,"L"],[7,"X"]]}';
  for (const [source, step] of [
    [text, 4],
    [text.slice(0, -1), 0],
    [text.replace('7,', '2,'), 3],
    [text.replace('9,', '6,'), 3],
  ] as const)
    assert.equal(tapeFault(source).step, step);
});

test('the recorded CPU duel matches both live seats at every lock including holds and soft drops', () => {
  const { matchSample } = lab;
  const game = lab.createDuel(matchSample.seed);
  const tapes = lab.openDuel(JSON.stringify(matchSample), lab);
  assert.deepEqual(JSON.parse(lab.packDuel(tapes)), matchSample);
  const [left, right] = tapes.map((tape: any) => lab.player(lab.unpack(lab.pack(tape))));
  const drops = tapes[0].events.filter((event: { key: string }) => event.key === 'X');
  assert.equal(drops.length, 12);
  for (const [i, drop] of drops.entries()) {
    const plan = lab.planTurn(lab.readTurn(game.human), 0);
    for (const key of plan.moves.slice(0, -1)) {
      if (key === 'hold') lab.holdPiece(game.human);
      else assert.ok(lab.move(game.human, key));
    }
    lab.finishRound(game, (view: unknown) => lab.planTurn(view, 3, lab.CHALLENGER));
    for (const [watch, real] of [
      [left, game.human],
      [right, game.cpu],
    ]) {
      const at = watch(drop.frame);
      assert.equal(at.locks, i + 1);
      for (const field of ['grid', 'piece', 'queue', 'hold', 'lines', 'score'])
        assert.deepEqual(at.game[field], real[field], 'round ' + (i + 1) + ' ' + field);
    }
  }
  assert.deepEqual([game.human.lines, game.cpu.lines], [3, 4]);
  for (const rounds of [[], [['X']], [['XL', 'XX']], [['HX', 'S']], Array(13).fill(['X', 'X'])])
    assert.equal(lab.openDuel(JSON.stringify({ ...matchSample, rounds }), lab), null);
  assert.equal(lab.openDuel('{', lab), null);
});
