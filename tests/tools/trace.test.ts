import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { loadCurriculum, taskStart, taskSolution } from '../../server/content.js';
import { ROOT } from '../../server/paths.js';
import { compileTrace } from '../../server/trace.js';
import { EXAMPLE, type TraceLog } from '../../shared/trace.js';
import { compareExample, firstChange } from '../../web/src/trace/compare.js';
import { canvasSize, commandAt, paintSteps } from '../../web/src/trace/paint.js';
import { changes, observe, plot, plotReading } from '../../web/src/trace/series.js';
import { experiments, positionAt, moveExample } from '../../web/src/components/moveCase.js';
import { boardCaption, boardTrack } from '../../web/src/trace/board.js';
import { verdict, failurePoint, readExamples } from '../../web/src/trace/myExamples.js';
import { recordedVisits } from '../../web/src/trace/visits.js';
import { callTimeline, atCall } from '../../web/src/trace/calls.js';
import { compareTurns, faces, type Rematches } from '../../web/src/viz/rematchModel.js';

test('the two recorded boards keep their real lengths, shared crop and point of divergence', () => {
  const games: Rematches = JSON.parse(readFileSync(join(ROOT, 'web/src/viz/rematches.json'), 'utf8'));
  let locks = 0;
  for (const face of faces) {
    assert.equal(games[face].length, 24);
    for (const pair of games[face]) {
      const { height, sides } = compareTurns(pair, 0);
      for (const frames of sides) {
        locks += frames.length;
        for (const frame of frames) {
          assert.equal(frame.after.length, 200);
          const omitted = (20 - height) * 10;
          assert.equal(frame.before.slice(0, omitted), '.'.repeat(omitted));
          assert.ok(frame.landing[1].every((c) => c < 0 || (c >= (20 - height) * 10 && c < 200)));
        }
      }
    }
  }
  assert.equal(locks, 9207);
  const master = compareTurns(games.master[2], 0);
  assert.equal(master.split, 10);
  assert.deepEqual(master.marks, [44]);
  assert.equal(master.first, 44);
  assert.deepEqual(master.sides[1][44].rows, [17, 18, 19]);
  assert.equal(master.sides[1][44].landing[0], 'T');
  const pc = compareTurns(games.perfect[0], 2);
  assert.equal(pc.sides[1][pc.first].after, '.'.repeat(200));
  assert.equal(compareTurns(games.speed[16], 6).length, 44);
  assert.deepEqual(
    compareTurns(games.speed[23], 6).sides.map((s) => s.length),
    [48, 47],
  );
});

// Only checked-in, trusted course examples are evaluated here. Live learner
// code runs exclusively in the disposable browser worker.
const recorder = readFileSync(join(ROOT, 'sandbox', 'trace-worker.js'), 'utf8');
async function trusted(example: string, files = {}, focus: string[] = []) {
  const built = await compileTrace(example, files, focus);
  if ('error' in built) throw new Error([built.file, built.line, built.error].join(' '));
  const wrapper =
    recorder +
    '\nrecordExample(points,async function(__bfHere,__bfTap,console,__bfDocument){"use strict";\n' +
    built.script +
    '\n})';
  const log: TraceLog = await runInNewContext(
    wrapper,
    { points: built.points, TextDecoder, TextEncoder, structuredClone, performance, atob, btoa },
    { timeout: 4000 },
  );
  return { log, points: built.points };
}
test('a cursor jumps to recorded statements, while a declaration follows just its calls', async () => {
  const file = 'turn.js';
  const files = { [file]: 'export const turn =\n x => x + 1;\nexport function unused() {}' };
  const { log, points } = await trusted(
    "import {turn} from './turn.js'; console.log(turn(1), turn(2));",
    files,
    [file],
  );
  const film = { ...log, points };
  const stops = recordedVisits(film, { file, line: 1, name: 'turn' });
  assert.deepEqual(
    stops.map((i) => points[log.steps[i].point].kind),
    ['call', 'call'],
  );
  assert.equal(recordedVisits(film, { file, line: 2 }).length, 4);
  assert.deepEqual(recordedVisits(film, { file, line: 3, name: 'unused' }), []);
  assert.deepEqual(recordedVisits(film, { file: 'other.js', line: 1, name: 'turn' }), []);
  assert.deepEqual(recordedVisits(film, { file, line: 80 }), []);
});

test('personal checks point to the first failure and still reach the end of the script', async () => {
  const record = async (source: string) => {
    const { log, points } = await trusted(source);
    return { ...log, points };
  };
  const film = await record(`let timer=435;
if(timer>=200)timer-=200;
console.assert(timer===35,'Wrong leftover',timer);
console.assert(timer>=0);
console.assert(false,'Another failure');
console.log('End',timer);`);
  assert.equal(verdict(film).label, '2 of 3 failed');
  assert.equal(film.checks?.first?.message, 'Wrong leftover 235');
  assert.equal(film.points[film.steps[failurePoint(film)].point].line, 3);
  assert.equal(film.output.at(-1), 'End 235');
  assert.equal(verdict(await record('console.log(true);')).state, 'none');
  assert.equal(verdict(await record('console.assert(2+2===4)')).state, 'pass');
  assert.equal(verdict(await record("console.assert(true);throw new Error('Stop');")).state, 'error');
  const long = await record(
    "for(let i=0;i<1500;i++){console.log(i);console.assert(i!==1300,'value',i);} console.log('end');",
  );
  assert.equal(long.output.length, 32);
  assert.equal(long.checks?.total, 1500);
  assert.equal(long.checks?.failed, 1);
  assert.equal(long.checks?.first?.message, 'value 1300');
  assert.equal(failurePoint(long), long.steps.length - 1);
  assert.deepEqual(readExamples(null), []);
  const entry = { id: 'a', name: 'One', text: 'console.assert(true)' };
  assert.deepEqual(readExamples(JSON.stringify([entry])), [entry]);
  assert.throws(() => readExamples(JSON.stringify([entry, entry])));
  assert.throws(() => readExamples(JSON.stringify([{ ...entry, id: '__proto__' }])));
  assert.throws(() => readExamples(JSON.stringify([{ ...entry, text: 'x'.repeat(16385) }])));
});
test('a copied turn uses the actual board, the learner’s kick order and a fresh trace', async () => {
  const course = loadCurriculum();
  const item = course.workspaces.get('blockfall')!.find((t) => t.key.startsWith('m03/d7b-'))!;
  const files = taskSolution(course, item);
  const grid = Array.from({ length: 20 }, () => Array<string | null>(10).fill(null));
  const piece = {
    type: 'T',
    shape: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: '#5aa9e6',
    rotation: 0,
    col: 3,
    row: 0,
  };
  let touched = false;
  const game = {
    grid,
    piece,
    dropTimer: 13,
    dropInterval: 500,
    get lines() {
      touched = true;
      return 42;
    },
    random() {
      touched = true;
      return 0;
    },
    other: 'private note',
    toJSON() {
      touched = true;
      throw Error('no');
    },
  };
  const copy = positionAt(game, 9)!;
  assert.ok(copy);
  assert.equal(touched, false);
  const [turn] = experiments(files, copy, item.focus);
  assert.equal(turn.fn, 'tryRotate');
  assert.notEqual(copy.grid, grid);
  assert.equal(positionAt({ ...game, grid: Array(20).fill(grid[0]) }, 9), undefined);
  assert.equal(positionAt({ ...game, piece: { ...piece, type: 'T, hello' } }, 9), undefined);
  const run = async () => {
    const { source, focus } = moveExample(copy, turn, { direction: 1, dt: 16, key: 'ArrowUp' });
    assert.doesNotMatch(source, /private note/);
    const { log, points } = await trusted(source, files, focus);
    assert.equal(log.error, undefined);
    const track = boardTrack({ ...log, points });
    assert.ok(track.changes.length);
    return { log, points, track };
  };
  const before = await run();
  assert.equal(before.log.output[0], 'Row 0 Column 3');
  copy.grid[2][4] = '#62cbd0';
  const after = await run();
  assert.equal(after.log.output[0], 'Row 0 Column 2');
  assert.equal(grid[2][4], null);
  assert.equal(piece.col, 3);
  assert.ok(after.track.steps.some((s) => s && boardCaption(s).includes('Overlap at [2][4]')));
  assert.equal(after.track.steps.at(-1)!.piece?.col, 2);
  assert.equal(after.track.steps.at(-1)!.blocked.length, 0);
  assert.ok(after.track.changes.every((i, k) => k === 0 || i > after.track.changes[k - 1]));
  assert.equal(
    compareExample({ ...before.log, points: before.points }, { ...after.log, points: after.points }).field,
    'Print 1',
  );
});
test('entry and clear states can still buffer a key without a phantom collision', async () => {
  const course = loadCurriculum();
  const item = course.workspaces.get('blockfall')!.at(-1)!;
  const files = taskSolution(course, item);
  const grid = Array.from({ length: 20 }, () => Array<string | null>(10).fill(null));
  grid[19].fill('#62cbd0');
  const piece = {
    type: 'O',
    shape: [
      [1, 1],
      [1, 1],
    ],
    color: '#5aa9e6',
    rotation: 0,
    col: 3,
    row: 18,
  };
  for (const clearing of [{ rows: [19], spin: 'none', timer: 100 }, null]) {
    const copy = positionAt(
      {
        piece,
        grid,
        clearing,
        entryTimer: clearing ? null : 15,
        buffer: { turn: 0, hold: false },
        over: false,
        paused: false,
        started: true,
        queue: ['Z', 'O'],
        random: () => 0.2,
      },
      32,
    )!;
    const choices = experiments(files, copy, item.focus);
    assert.ok(!choices.some((x) => x.fn === 'tryMove'));
    const key = choices.find((x) => x.fn === 'handleKey')!;
    const { source, focus } = moveExample(copy, key, { direction: 1, dt: 16, key: 'ArrowUp' });
    const { log, points } = await trusted(source, files, focus);
    assert.equal(log.error, undefined);
    assert.match(log.output.join(' '), /turn: 1/);
    const last = boardTrack({ ...log, points }).steps.at(-1)!;
    assert.equal(last.piece, undefined);
    assert.equal(boardCaption(last), clearing ? 'Clearing rows' : 'Entry delay');
  }
});
test('reference comparisons follow recorded output across two different algorithms', async () => {
  const sample = async (source: string) => {
    const { log, points } = await trusted(source);
    return { ...log, points };
  };
  const ref = await sample('let n=0; for(let i=0;i<4;i++)n+=i; console.log(n); console.log(4);');
  const match = await sample('console.log(6); console.log(4);');
  const changed = await sample('console.log(6); console.log(5); console.log(9);');
  const short = await sample('console.log(6);');
  assert.ok(ref.count > match.count);
  assert.ok(firstChange(ref, match));
  assert.equal(compareExample(ref, match).field, undefined);
  const second = compareExample(ref, changed);
  assert.equal(second.field, 'Print 2');
  assert.equal(ref.steps[second.theirs].output, 2);
  assert.equal(changed.steps[second.mine].output, 2);
  assert.equal(compareExample(ref, short).after, 'No output');
  const rect = (n: number) =>
    sample("const c=document.querySelector('canvas').getContext('2d'); c.fillRect(3,4," + n + ',5)');
  const draw = compareExample(await rect(1), await rect(7));
  assert.equal(draw.field, 'Draw 1');
  assert.notEqual(draw.before, draw.after);
});
test('recursive calls, concise callbacks and thrown paths keep separate lifetimes', async () => {
  const { log, points } = await trusted(`
  function dive(n){
    if(n===0)throw new Error("empty");
    try{return dive(n-1)+1;}
    catch{return 4;}
  }
  const tasks=[2,1].map(n=>dive(n));
  console.log(tasks);
  `);
  assert.equal(log.error, undefined);
  assert.equal(log.output[0], '[5, 4]');
  const film = { ...log, points };
  const shape = callTimeline(film);
  assert.equal(
    shape.calls.map((c) => c.name).join(','),
    'map callback,dive,dive,dive,map callback,dive,dive',
  );
  assert.deepEqual([...shape.calls.map((c) => c.row)], [1, 2, 3, 4, 1, 2, 3]);
  for (const call of shape.calls) {
    assert.equal(call.own[0], call.start);
    const sample = log.steps[call.start];
    assert.equal(sample.call, call.id);
    assert.equal(points[sample.point].kind, 'call');
    const last = atCall(film, shape, call.end);
    assert.equal(last.current.id, call.id);
    assert.equal(last.right, undefined);
    assert.equal(last.left, call.own.at(-2));
  }
});
test('await can resume in reverse order and a rejection can enter a catch block', async () => {
  const { log, points } = await trusted(`
    const events=[];
    const replies=[];
    async function enter(n) {
      try{
        const value=await new Promise((ok,bad)=>replies.push({ok,bad}));
        events.push(n+value);
      }catch{events.push(-n);}
    }
    const first=enter(1);
    const second=enter(2);
    replies[1].ok(10);
    replies[0].bad('cancel');
    await Promise.all([first,second]);
    console.log(events);
  `);
  assert.equal(log.error, undefined);
  assert.equal(log.output[0], '[12, -1]');
  const film = { ...log, points };
  const map = callTimeline(film);
  const [first, second] = map.calls.filter((c) => c.name === 'enter');
  assert.ok(first.start < second.start && first.end > second.end);
  assert.ok(map.paused && first.row !== second.row);
  for (const call of [first, second]) {
    const { pause, back } = call.waits[0];
    const cursor = atCall(film, map, pause);
    assert.ok(back && cursor.when?.back === back);
    assert.equal(cursor.right, back);
    assert.equal(log.steps[back].call, call.id);
    assert.equal(points[log.steps[back].point].kind, call === first ? 'step' : 'resume');
  }
  assert.equal(map.root.waits.length, 1);
});
test('tracing a shared array preserves identity and the history before a mutation', async () => {
  const { log, points } = await trusted(`const row=[0,0];
const grid=[row,row];
grid[0][1]=7;
console.log(row[1]);`);
  assert.equal(log.error, undefined);
  const cells = (index: number) => {
    const grid = log.steps[index].values[1];
    assert.ok(grid && typeof grid === 'object' && grid.entries);
    return grid.entries.map(([, r]) => {
      assert.ok(r && typeof r === 'object' && r.entries);
      return [r.id, r.entries[1][1]];
    });
  };
  assert.equal(points[log.steps[2].point].line, 3);
  assert.equal(JSON.stringify(cells(1)), '[[1,0],[1,0]]');
  assert.equal(JSON.stringify(cells(2)), '[[1,7],[1,7]]');
  assert.equal(log.output.join(' '), '7');
});
test('instrumentation preserves loops, labels, one-line branches, throws, directives and callbacks', async () => {
  const { log } = await trusted(`'use strict';
function count(xs) {
  'use strict';
  let result=0;
  outer: for(const [i,x] of xs.entries()){
    if(!x)continue;
    for(let j=0;j<x;j++)if(i===2)break outer;else result++;
  }
  return result;
}
const select=({n=1})=>n*2;
function empty(){return}
let x=3;
try { do if(x===1)throw count([0,3,8]);while(--x); }
catch(e){console.log(x,e,[{}, {n:4}].map(select), empty());}
let i=0;
while(i++<3) if(i===2)break;
console.log(i);`);
  assert.equal(log.error, undefined);
  assert.equal(log.output.join(' '), '1 3 [2, 8] undefined 2');
});
test('tracing handles awaits, cycles and huge values without reading accessors', async () => {
  const { log } = await trusted(`let reads=0;
const item={get value(){reads++;return 1;}};
item.self=item;
const nodes=Array(20000).fill(item);
const number=await Promise.resolve(9);
console.log(number,reads,nodes.length);`);
  assert.equal(log.error, undefined);
  assert.equal(log.output.join(' '), '9 0 20000');
  assert.ok(JSON.stringify(log).length < 100000);
});
test('trace reports the input file and never resolves modules outside the given project', async () => {
  const error = await compileTrace(
    'import {test} from "./src/a.js"; test();',
    { 'src/a.js': '\nexport const test = ;' },
    ['src/a.js'],
  );
  assert.ok('error' in error);
  assert.equal(error.file, 'src/a.js');
  assert.equal(error.line, 2);
  for (const name of ['../../package.json', 'node:fs', './no-such-file.js', 'esbuild']) {
    const result = await compileTrace('import "' + name + '";');
    assert.ok('error' in result);
  }
});
test('a trace comparison finds the first changed value or branch and ignores cosmetic line edits', async () => {
  async function film(code: string) {
    const { log, points } = await trusted(code);
    return { ...log, points };
  }
  const base = await film('const grid=[[0,0]]; grid[0][1]=5; console.log(grid[0][1]);');
  const adjusted = await film('const grid=[[0,0]];\ngrid[0][1]=6;\nconsole.log(grid[0][1]);');
  const indented = await film('\nconst grid = [[0,0]];\n  grid[0][1] = 5;\n console.log(grid[0][1]);');
  assert.equal(firstChange(base, indented), undefined);
  assert.deepEqual(firstChange(base, adjusted), { index: 1, field: 'grid[0][1]', before: '5', after: '6' });
  const a = await film('const x=0; if(x===0) console.log(1);');
  const b = await film('const x=0; if(x===1) console.log(1);');
  assert.deepEqual(firstChange(a, b), { index: 1, field: 'Condition', before: 'true', after: 'false' });
  const same = await film('const a=[];const b=[a,a];');
  const copy = await film('const a=[];const b=[a,[]];');
  assert.equal(firstChange(same, copy)?.field, 'b[1] identity');
  const one = await film('console.log("red");');
  const two = await film('console.log("gold");');
  assert.equal(firstChange(one, two)?.field, 'Console 1');
});
test('a plot follows a path across time without treating a missing observation as zero', async () => {
  const { log, points } = await trusted(
    'const g={x:[0],done:false,"name here":8}; g.x.push(1); g.done=true; g.x[0]=2;',
  );
  const film = structuredClone({ ...log, points });
  assert.deepEqual(observe(film, { path: ['g', 'x'], size: 'length' }), [1, 2, 2, 2]);
  const flag = observe(film, { path: ['g', 'done'] });
  assert.deepEqual(flag, [false, false, true, true]);
  assert.deepEqual(changes(flag), [0, 2]);
  assert.deepEqual(observe(film, { path: ['g', 'x', '1'] }), [undefined, 1, 1, 1]);
  assert.equal(plotReading({ path: ['g', 'x', '0'] }, film, 3), 'Plot g.x[0] = 2');
  assert.equal(plotReading({ path: ['g', 'name here'] }, film, 2), 'Plot selected value = 8');
  const { marks, path } = plot([0, 1, undefined, 1, 2], 5, 0, 2);
  assert.deepEqual(
    marks.map((m) => m.index),
    [0, 1, 3, 4],
  );
  assert.equal(path, 'M0 51H250V29M750 29H1000V7');
  assert.equal(plot([true], 1, 1, 1).path, 'M0 29');
});
test('every public drill example runs on its starter and its finished project', async (t) => {
  let examples = 0;
  const c = loadCurriculum();
  for (const item of c.byKey.values()) {
    if (item.kind === 'lesson') continue;
    const key = item.key;
    assert.ok(item.example, key + ' needs a reproducible input');
    let faultyOutput: string[] | undefined;
    for (const [label, get] of [
      ['starter', taskStart],
      ['finished', taskSolution],
    ] as const) {
      const name = key + ' ' + label;
      const src: Record<string, string> = get(c, item);
      assert.ok(!Object.hasOwn(src, EXAMPLE), 'example.js is separate from ' + name);
      const { log, points } = await trusted(item.example, src, item.focus);
      assert.equal(log.error, undefined, name + ' · ' + log.error);
      assert.ok(log.steps.length > 0, name);
      assert.equal(log.steps.length, log.count, name + ' should fit an entire trace');
      if (item.kind === 'bughunt') {
        assert.ok(log.output.length, name + ' needs a visible symptom');
        if (label === 'starter') faultyOutput = log.output;
        else assert.notDeepEqual(log.output, faultyOutput, key + ' must expose the fault in Trace');
      }
      if (label === 'finished') {
        assert.equal(log.checks?.failed ?? 0, 0, 'Personal check failed · ' + name);
        assert.ok(
          log.steps.some((step) => item.focus.includes(points[step.point].file)),
          'Example missed the drill · ' + name,
        );
        assert.ok(log.output.length, 'Show the outcome · ' + name);
      }
      examples++;
    }
  }
  t.diagnostic(examples + ' drill traces');
});
test('painting, rewinding, comparing and following a pixel back to its call', async () => {
  const source = `const canvas=document.querySelector('canvas');
const ctx=canvas.getContext('2d');
ctx.fillStyle='#abcdef';
ctx.fillRect(0,0,40,20);
ctx.save();
ctx.globalAlpha=.25;
ctx.fillRect(30,0,-10,20);
ctx.restore();
ctx.clearRect(21,0,1,1);
ctx.fillRect(11,0,1,1);
canvas.width=240;
ctx.fillRect(10,10,20,20);`;
  const { log, points } = await trusted(source);
  assert.equal(log.error, undefined);
  const calls = log.paint!;
  assert.equal(calls.length, 6);
  const { visits, at } = paintSteps(log);
  assert.deepEqual(
    visits.map((i) => points[log.steps[i].point].line),
    [4, 7, 9, 10, 11, 12],
  );
  assert.deepEqual(at, visits);
  assert.equal(commandAt(calls, 2, 21, 0), 1);
  assert.equal(commandAt(calls, 2, 29, 19), 1);
  assert.equal(commandAt(calls, 2, 30, 0), 0);
  assert.equal(commandAt(calls, 3, 21, 0), 2);
  assert.equal(commandAt(calls, 5, 21, 0), undefined);
  assert.equal(commandAt(calls, 6, 21, 13), 5);
  assert.deepEqual(canvasSize(calls, 5), { w: 240, h: 150, start: 5 });
  const alpha = calls.map((p) => (p.kind === 'fillRect' ? p.alpha : undefined));
  assert.equal(alpha[1], 0.25);
  assert.equal(alpha[3], 1);
  const moved = await trusted(source.replace('11,0', '18,0'));
  assert.deepEqual(firstChange({ ...log, points }, { ...moved.log, points: moved.points }), {
    index: visits[3],
    field: 'Canvas call 4 · x',
    before: '11',
    after: '18',
  });
  const large = await trusted("document.querySelector('canvas').height=1e9;");
  assert.match(large.log.error!, /canvas sizes/);
  const loop = await trusted(
    "const ctx=document.querySelector('canvas').getContext('2d');for(let i=0;i<700;i++)ctx.fillRect(i,0,1,1);",
  );
  assert.match(loop.log.error!, /512 drawing calls/);
});
test('all runnable lesson snippets work in isolation', async (t) => {
  let count = 0;
  for (const item of loadCurriculum().byKey.values()) {
    if (item.kind !== 'lesson') continue;
    const before = count;
    for (const match of item.body.matchAll(/^```js trace[^\n]*\r?\n([\s\S]*?)^```/gm)) {
      const { log } = await trusted(match[1]);
      assert.equal(log.error, undefined, item.key + ' · ' + log.error);
      assert.ok(log.steps.length > 0, item.key);
      assert.ok(log.output.length, item.key + ' should show the result');
      assert.equal(log.steps.length, log.count, item.key + ' should fit an entire trace');
      count++;
    }
    assert.ok(count > before, item.key + ' needs an experiment');
  }
  t.diagnostic(count + ' lesson traces');
});
