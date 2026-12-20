import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { attacks, phrase, synthesize, level, sampleRate, waveFile } from '../../web/src/viz/soundModel.js';
import { explainSearch, sketches, drops, turns, place } from '../../web/src/viz/proofModel.js';
import { finalists as replyCases } from '../../web/src/viz/replyModel.js';
import { imports, pathsTo, searchFiles } from '../../web/src/components/projectFiles.js';
import { FrameTape } from '../../web/src/components/frameTape.js';
import { FrameReadings, observe } from '../../web/src/components/frameReadings.js';
import { createRequire } from 'node:module';
import { describePreview } from '../../web/src/components/learnerView.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { access, mkdtemp, mkdir, readFile, rm, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadCurriculum, taskSolution, taskStart, type TaskItem } from '../../server/content.js';
import { createProgressStore, emptyProgress, parseProgress } from '../../server/progress-store.js';
import { exportProgress } from '../../server/progress-export.js';
import { createSaveOrder } from '../../server/save-order.js';
import { reviewPool } from '../../server/review.js';
import { gradeReview, reviewAttempt } from '../../server/review-workbench.js';
import { buildBrowserBundle, getBundle, previewLine } from '../../server/services.js';
import { courseSearch } from '../../server/course-search.js';
import { readingGuide } from '../../server/reading-guide.js';
import { pointToChecks } from '../../server/check-links.js';
import { checkpointInfo, forgeFiles, saveForgeFiles, taskLocked } from '../../server/workspace.js';
import { createDraft } from '../../web/src/draft.js';
import { runJob, writeTree, type Files } from '../../server/runner.js';
import { readQuestions, deal } from '../../shared/questions.js';
import { assemble } from '../../server/build-parts.js';
import { versionShelf, versionFiles } from '../../server/versions.js';
import { difference, visibleLines } from '../../web/src/components/changes.js';
import { runTool } from '../../server/mentor/tools.js';
import { mentorHints, viewNote } from '../../server/mentor/context.js';
import { hintState, openHint } from '../../server/hints.js';
import { partTarget } from '../../web/src/components/drillTarget.js';
import { nextTodo } from '../../web/src/components/sourceMap.js';
import { ROOT } from '../../server/paths.js';

const course = loadCurriculum();

test('the Mac icon launches the installed app as an agent and forwards arguments', { skip: process.platform === 'win32' }, async (t) => {
  const home = await mkdtemp(join(tmpdir(), 'Blockfall home '));
  t.after(() => rm(home, { recursive: true, force: true }));
  const root = join(home, 'Library', 'Application Support', 'Blockfall');
  const icon = await readFile(join(ROOT, 'install', 'blockfall.icns'));
  await mkdir(join(home, 'Desktop'));
  await mkdir(join(root, 'app', 'assets'), { recursive: true });
  await writeFile(join(root, 'app', 'assets', 'blockfall.icns'), icon);
  await mkdir(join(root, 'runtime', 'node', 'bin'), { recursive: true });
  await writeFile(join(root, 'runtime', 'node', 'bin', 'node'), '#!/bin/bash\nprintf "%s\\n" "$@"\n', { mode: 0o755 });

  // Run only the bundle generator. The Mac workflows exercise Launch Services.
  const installer = await readFile(join(ROOT, 'install', 'install.sh'), 'utf8');
  const makeApp = installer.match(/^make_app\(\) \{[\s\S]*?^\}/m)?.[0];
  assert.ok(makeApp);
  execFileSync('/bin/bash', ['-ec', makeApp + '\nmake_app'], { env: { HOME: home, BLOCKFALL_ROOT: root, PATH: '/usr/bin:/bin' } });

  const contents = join(home, 'Desktop', 'Blockfall.app', 'Contents');
  assert.match(await readFile(join(contents, 'Info.plist'), 'utf8'), /<key>LSUIElement<\/key>\s*<true\s*\/>/);
  assert.deepEqual(await readFile(join(contents, 'Resources', 'blockfall.icns')), icon);
  const args = execFileSync(join(contents, 'MacOS', 'Blockfall'), ['--no-open'], { encoding: 'utf8' });
  assert.deepEqual(args.trimEnd().split('\n'), [join(root, 'app', 'scripts', 'app.mjs'), '--stop-on-close', '--no-open']);
});

test('every drill has a path to the next edit even when a function has yet to be written', () => {
  let total = 0,
    missing = 0;
  for (const [name, steps] of course.workspaces)
    for (const drill of steps) {
      const files = taskStart(course, drill);
      if (name !== 'blockfall') {
        assert.ok(nextTodo(files, drill.focus, '', 0), drill.key);
        const count = drill.focus.reduce(
          (n, f) => n + (files[f].match(/^\s*\/\/\s*TODO\b/gm)?.length ?? 0),
          0,
        );
        if (count > 1) assert.ok(drill.parts?.length, drill.key + ' needs a route between its edits');
        if (!drill.parts) continue;
      }
      assert.ok(drill.parts?.length, drill.key);
      const sections = drill.instructions.match(/^### .+/gm) ?? [];
      assert.equal(drill.parts.length, sections.length, drill.key);
      const seen = new Set<string>();
      for (const [i, part] of drill.parts.entries()) {
        assert.ok(sections[i].startsWith('### ' + (i + 1) + '. '), drill.key);
        assert.ok(drill.focus.includes(part.file), drill.key);
        const site = partTarget(part, files);
        assert.ok(site && site.place.line, part.file);
        if (part.cue)
          assert.ok(
            files[part.file].split('\n')[site.place.line - 1].includes(part.cue),
            drill.key + ' ' + part.cue,
          );
        if (name !== 'blockfall') {
          const key = part.file + ':' + site.place.line;
          assert.ok(!site.missing && !seen.has(key), drill.key + ' ' + key);
          seen.add(key);
        }
        if (site.missing) {
          assert.equal(site.place.line, files[part.file].split('\n').length);
          missing++;
        }
        assert.equal(
          partTarget(part, taskSolution(course, drill))?.missing,
          false,
          drill.key + ' ' + part.symbol,
        );
        total++;
      }
    }
  assert.ok(total >= 367 && missing > 20);
});
test('a specific hint can be opened without showing its neighbours, including to the mentor', () => {
  for (const task of course.byKey.values()) {
    if (task.kind === 'lesson') continue;
    if (task.unlockAfter) {
      assert.equal(task.hintTitles, undefined, task.key);
      if (task.hints.length > 1) assert.equal(openHint(task, { hintsShown: 0 }, 1), null);
      continue;
    }
    assert.equal(task.hintTitles?.length, task.hints.length, task.key);
    assert.equal(new Set(task.hintTitles).size, task.hints.length, task.key);
  }
  const item = course.byKey.get('m01/d1-draw-the-well') as TaskItem;
  const work = { hintsShown: 0 };
  for (const invalid of [-1, 0.5, '4', item.hints.length, null])
    assert.equal(openHint(item, work, invalid), null);
  assert.deepEqual(hintState(item, work).hints, []);
  assert.deepEqual(openHint(item, work, 3), { changed: true, index: 3 });
  assert.deepEqual(openHint(item, work, 3), { changed: false, index: 3 });
  assert.deepEqual(hintState(item, work).hints, [item.hints[3]]);
  assert.doesNotMatch(JSON.stringify(hintState(item, work)), /How many row arrays/i);
  assert.deepEqual(
    mentorHints(item, work).map((h) => h.includes('[shown to the learner]')),
    [false, false, false, true, false, false],
  );
  const review = { hintsShown: 2 };
  assert.deepEqual(hintState(item, review).hintOrder, [0, 1]);
  openHint(item, review, 5);
  openHint(item, review);
  assert.deepEqual(hintState(item, review).hintOrder, [0, 1, 5, 2]);
  assert.deepEqual(hintState(item, work).hintOrder, [3]);
});
test('lookup connects drill vocabulary and alternate names to public lesson headings', () => {
  for (const lesson of course.byKey.values()) {
    if (lesson.kind !== 'lesson') continue;
    const record = readingGuide[lesson.key.split('-')[0]];
    assert.ok(record, lesson.key + ' has no topic guide');
    const size = lesson.body.match(/^## /gm)?.length ?? 0;
    assert.ok(
      Object.keys(record).every((n) => Number(n) >= 0 && Number(n) <= size),
      lesson.key + ' has an invalid heading',
    );
  }
  for (const [word, section] of [
    ['drawGrid', 'Painting the whole grid'],
    ['BFS', 'Search positions one button at a time'],
    ['dropDistance', 'One question, again'],
    ['B2B', 'Back-to-back'],
    ['dRoPTimer', 'Saving up time'],
    ['lesson m01 l1', undefined],
    ['predict', 'Your bot already knows how'],
  ] as const) {
    const first = courseSearch(course, word, 1).hits[0];
    assert.ok(first, word);
    assert.equal(first.heading, section, word);
  }
  const all = courseSearch(course, 'drop', undefined, true);
  assert.equal(new Set(all.hits.map((h) => h.key)).size, all.count);
  assert.ok(all.count > 24);
  assert.equal(courseSearch(course, 'drop').hits.length, 24);
  assert.equal(courseSearch(course, '     ').hits.length, 0);
  assert.equal(courseSearch(course, 'bug hunt').count, course.modules.filter((m) => m.hunt).length);
});
test('the first timer mismatch has a cell map and links only to declarations in the drill', async () => {
  const task = course.byKey.get('m01/bug-missing-time') as TaskItem;
  const out = await runJob({
    mode: 'test',
    env: task.env,
    files: taskStart(course, task),
    tests: task.tests,
  });
  pointToChecks(task, out);
  assert.equal(out.ok, false);
  const first = out.results[0];
  assert.deepEqual(first.reading, {
    path: 'value[1][1]',
    expected: '100',
    actual: '0',
    matrix: { columns: 2, rows: 4, different: [3, 5, 6, 7] },
  });
  assert.deepEqual(first.links, [
    { file: 'src/game.js', name: 'createGame' },
    { file: 'src/game.js', name: 'update' },
  ]);
  assert.match(first.message ?? '', /toEqual/);
  assert.ok(out.results.every((r) => !r.links || r.links.every((l) => task.focus.includes(l.file))));
});
test('comparison feedback keeps negation and reference equality intact and handles cyclic input', async () => {
  const out = await runJob({
    mode: 'test',
    env: 'node',
    files: { 'src/items.js': 'export const point={x:1};' },
    tests: {
      'task.test.ts': [
        "import { expect } from 'expect';",
        "test('reference',()=>expect([]).toBe([]));",
        "test('not same',()=>expect(2).not.toBe(2));",
        "test('loop',()=>{const a={};a.self=a;a.x=0;const b={};b.self=b;b.x=1;expect(a).toEqual(b);});",
        "test('subfield',()=>expect({spot:{row:4}}).toEqual({spot:{row:5}}));",
        "test('unrelated',()=>expect(3).toBe(3));",
      ].join('\n'),
    },
  });
  assert.equal(out.ok, false);
  assert.deepEqual(
    out.results.map((r) => r.passed),
    [false, false, false, false, true],
  );
  assert.deepEqual(
    out.results.slice(0, 3).map((r) => r.reading),
    [undefined, undefined, undefined],
  );
  assert.deepEqual(out.results[3].reading, { path: 'value.spot.row', actual: '4', expected: '5' });
});
test('live exceptions link back to the original file after bundling and guard insertion', async () => {
  const key = 'm01/test-location';
  const result = await buildBrowserBundle(
    key,
    {
      'preview.js': "import { fail } from './src/fault.js'; fail();",
      'src/fault.js':
        "export function fail() {\n for(let n=0;n<2;n++) {\n  throw new Error('deliberate');\n }\n}",
    },
    'preview.js',
  );
  assert.ok(result.ok);
  const js = getBundle(key, result.version)!.js;
  const index = js.split('\n').findIndex((line) => line.includes('deliberate'));
  assert.ok(index >= 0);
  assert.deepEqual(previewLine(js, index + 1, 11), { file: 'src/fault.js', line: 3 });
  assert.equal(previewLine(js, 999999, 0), undefined);
  assert.equal(previewLine(js, 999999, 1), undefined);
  assert.equal(previewLine('', 1, 1), undefined);
});
test('builds can use completed courses in the selected run, even when its other drills are unlocked', () => {
  const progress = emptyProgress();
  progress.settings.unlockAll = true;
  const cpu = course.workspaces.get('blockfall-cpu')!.at(-1)!;
  const game = course.workspaces.get('blockfall')!;
  const originals = taskSolution(course, cpu);
  assert.throws(() => assemble(course, progress, cpu, originals, ['missing']), /Unknown/);
  assert.throws(() => assemble(course, progress, cpu, originals, ['engine']), /Finish/);
  // Extras stay out of the project even if the current code knows about them.
  const last = game.at(-1)!;
  progress.workspaces.blockfall = {
    files: { 'src/grid.js': 'my saved grid', 'src/unmounted.js': 'extra' },
    latest: last.key,
    updatedAt: '',
  };
  for (const task of game)
    progress.items[task.key] = { status: 'passed', attempts: 1, hintsShown: 0, solutionRevealed: false };
  const mine = assemble(course, progress, cpu, originals, ['engine']);
  assert.equal(mine.files['engine/grid.js'], 'my saved grid');
  assert.ok(!('engine/unmounted.js' in mine.files));
  assert.notEqual(originals['engine/grid.js'], mine.files['engine/grid.js']);
  assert.deepEqual(assemble(course, progress, cpu, originals, []).files, originals);
});

test('version shelves isolate drills, preserve labels, restrict paths and keep corrupt data intact', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'blockfall-version-'));
  try {
    const key = 'm01/d1-draw-the-well';
    const shelf = versionShelf(dir, key);
    const files = { 'src/grid.js': 'a', 'preview.js': 'ignored' };
    const editable = versionFiles(files, new Set(['src/grid.js']));
    assert.deepEqual(editable, { 'src/grid.js': 'a' });
    shelf.add('passed', editable);
    const saved = shelf.add('named', editable, '  First try  ')[0];
    assert.throws(() => shelf.add('named', editable, 'FIRST TRY'));
    shelf.add('backup', editable);
    shelf.add('passed', { 'src/grid.js': 'b' });
    const items = versionShelf(dir, key).list();
    assert.equal(items.length, 3);
    assert.equal(items[0].files['src/grid.js'], 'b');
    assert.throws(() => shelf.forget(items[0].id));
    assert.equal(shelf.forget(saved.id).length, 2);
    assert.deepEqual(versionShelf(dir, 'm02/d4-movement').list(), []);
    assert.throws(() => versionShelf(dir, '../not-a-key'));
    const file = join(dir, 'versions', 'm01-d1-draw-the-well.json');
    await writeFile(file, 'broken');
    assert.throws(() => shelf.add('passed', editable), /left in place/);
    assert.equal(await readFile(file, 'utf8'), 'broken');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
test('line comparisons reconstruct both sources, handle repeated rows and fold long common stretches', () => {
  const long = Array.from({ length: 600 }, (_, i) => String(i)).join('\n');
  for (const source of ['', 'one', 'a\na\na', '1\n2\n3\n4\n', long, 'x\n'.repeat(1500)]) {
    for (const current of ['', 'a', '1\n3\n4\n', '1\n2\n5\n6', long + '\nnew', 'y\n'.repeat(1500)]) {
      const lines = difference(source, current);
      assert.equal(
        lines
          .filter((l) => l.left)
          .map((l) => l.text)
          .join('\n'),
        source,
      );
      assert.equal(
        lines
          .filter((l) => l.right)
          .map((l) => l.text)
          .join('\n'),
        current,
      );
      const display = visibleLines(lines, new Set());
      assert.equal(
        display.reduce((length, line) => length + ('start' in line ? line.length : 1), 0),
        lines.length,
      );
    }
  }
  const change = difference(long, long.replace('340', 'x'));
  assert.equal(change.filter((row) => !row.right || !row.left).length, 2);
  assert.ok(visibleLines(change, new Set()).length < 20);
});

test('mentor finds real section URLs without inspecting a workspace or reading solutions', async () => {
  const c = loadCurriculum();
  const item = c.byKey.get('m01/d1-draw-the-well')!;
  const never = () => {
    throw new Error('Unexpected project access');
  };
  const deps = { curriculum: () => c, taskFiles: never, readonlyPaths: never };
  const find = (query: string) =>
    runTool(deps, item, 'find_lessons', JSON.stringify({ query }), new AbortController().signal);
  const a = await find('drawGrid');
  assert.match(a.output, /Painting the whole grid\]\(\/learn\/m01\/l1-the-grid#section-7\)/);
  const b = await find('BFS');
  assert.match(b.output, /Search positions one button at a time/);
  assert.doesNotMatch(b.output, /\/d\d|\/bug-|solution\//);
  const empty = await find('anythingnotinthecourseever');
  assert.match(empty.output, /No lesson found/);
});

test('mentor can read an adjacent lesson and an exercise trace without leaking unrelated page data', () => {
  const drill = course.byKey.get('m01/d1-draw-the-well')!;
  const activity = {
    key: drill.key,
    lesson: 'm01/l1-the-grid',
    file: 'src/grid.js',
    section: 'Grid',
    experiment: 'JavaScript trace · example.js',
    readout: 'Step 3 of 22 · count = 4',
    choice: 'Try again · 2',
    checks: '1/3 at last submit',
    arbitrary: 'discard this',
    preview: 'sk-proj-' + '1234567890'.repeat(2),
  };
  const note = viewNote(drill, activity);
  for (const field of [
    activity.file,
    activity.lesson,
    activity.experiment,
    activity.readout,
    activity.choice,
    activity.checks,
  ]) {
    assert.ok(note.includes(field), 'missing field ' + field);
  }
  assert.ok(!note.includes(activity.arbitrary) && !note.includes(activity.preview));
  assert.equal(viewNote(drill, { ...activity, key: 'other' }), '');
  assert.equal(viewNote(drill, undefined), '');
});
test('each lesson supports warm-up and each chapter closes with linked retrieval practice', () => {
  const chapters = new Set<string>();
  const checks = new Set<string>();
  for (const item of course.byKey.values()) {
    if (item.kind !== 'lesson') continue;
    const chapter = item.key.split('/')[0];
    chapters.add(chapter);
    const fences = item.body.matchAll(/^```(quiz|checkpoint)\r?\n([\s\S]*?)^```/gm);
    let quizzes = 0;
    for (const [, kind, body] of fences) {
      const questions = readQuestions(body);
      if (kind === 'checkpoint') {
        assert.ok(!checks.has(chapter), 'Duplicate chapter check in ' + item.key);
        checks.add(chapter);
        assert.equal(questions.length, 3, item.key);
      } else {
        assert.equal(questions.length, 1, item.key);
        quizzes++;
      }
      for (const question of questions) {
        assert.ok(question.prompt && question.explain, item.key);
        const options = question.options;
        assert.ok(options.length >= 2 && options.every((o) => o.text), item.key);
        assert.equal(new Set(options.map((o) => o.text)).size, options.length, item.key);
        assert.equal(options.filter((o) => o.right).length, 1, item.key);
        if (kind === 'checkpoint') {
          const linked = course.byKey.get(question.lesson);
          assert.ok(
            linked?.kind === 'lesson' && linked.key.startsWith(chapter + '/'),
            item.key + ' → ' + question.lesson,
          );
        }
      }
    }
    assert.ok(quizzes > 0, 'Missing quick check in ' + item.key);
  }
  assert.deepEqual(checks, chapters);
});

test('changing the order of answers keeps the correct answer attached to its wording', () => {
  const text = 'Q: Pick the letter\r\n- [x] A\r\n- [ ] 0\r\n- [ ] 1\r\n> A is a letter.';
  const [mixed] = deal(text, () => 0);
  assert.deepEqual(
    mixed.options.map((o) => o.text),
    ['0', '1', 'A'],
  );
  assert.equal(mixed.options.find((o) => o.right)?.text, 'A');
  assert.equal(readQuestions(text)[0].options[0].text, 'A');
});

const started = () => ({ status: 'started' as const, attempts: 0, hintsShown: 0, solutionRevealed: false });
const knownDate = '2026-01-01T00:00:00.000Z';

test(
  'a finished sandbox releases its working directory before returning',
  {
    skip: Boolean(process.env.BLOCKFALL_KEEP_RUNS),
  },
  async () => {
    const out = await runJob({
      mode: 'run',
      env: 'node',
      files: {
        'playground.ts': "import { basename } from 'node:path'; console.log(basename(process.cwd()));",
      },
    });
    assert.equal(out.ok, true);
    const id = out.logs[0].text;
    assert.match(id, /^[a-z0-9]+$/);
    await assert.rejects(access(join(ROOT, '.runs', id)), { code: 'ENOENT' });
  },
);

test('each course starts independently and a passed step stays available after relocking', () => {
  const p = emptyProgress();
  for (const [first, next, later] of course.workspaces.values()) {
    assert.equal(taskLocked(course, p, first), false);
    assert.equal(taskLocked(course, p, next), true);
    p.items[first.key] = { ...started(), status: 'passed' };
    assert.equal(taskLocked(course, p, next), false);
    assert.equal(taskLocked(course, p, later), true);
    p.settings.unlockAll = true;
    assert.equal(taskLocked(course, p, later), false);
    p.items[later.key] = { ...started(), status: 'passed' };
    p.settings.unlockAll = false;
    assert.equal(taskLocked(course, p, later), false);
  }
});
function readOnly(task: TaskItem) {
  return new Set(course.workspaces.get(task.workspace!)!.flatMap((step) => step.readonly));
}

function memoryStorage() {
  const memory = new Map<string, string>();
  return {
    memory,
    storage: {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => memory.set(key, value),
      removeItem: (key: string) => memory.delete(key),
    },
  };
}

test('every course preserves each passing project when the learner revisits or edits an earlier step', () => {
  const p = emptyProgress();
  for (const steps of course.workspaces.values()) {
    const expected: Files[] = [];
    for (const task of steps) {
      const ro = readOnly(task);
      const before = forgeFiles(course, p, task, ro);
      const edits = { ...task.solution };
      const focus = task.focus[0];
      edits[focus] = (edits[focus] ?? before[focus]) + '\n// Authored during ' + task.key;
      const item = (p.items[task.key] = started());
      saveForgeFiles(course, p, task, item, before, edits, ro);
      p.items[task.key].status = 'passed';
      expected.push({ ...before, ...edits });
    }
    const restored = parseProgress(JSON.stringify(p));
    for (const [index, task] of steps.entries()) {
      assert.deepEqual(forgeFiles(course, restored, task, readOnly(task)), expected[index], task.key);
    }
    const first = steps[0],
      last = steps.at(-1)!;
    const before = forgeFiles(course, p, first, readOnly(first));
    saveForgeFiles(
      course,
      p,
      first,
      p.items[first.key],
      before,
      { [first.focus[0]]: 'earlier revision' },
      readOnly(first),
    );
    assert.equal(forgeFiles(course, p, first, readOnly(first))[first.focus[0]], 'earlier revision');
    assert.deepEqual(checkpointInfo(course, p, first), { latest: last.key, reconstructed: false });
    assert.deepEqual(forgeFiles(course, p, last, readOnly(last)), expected.at(-1));
  }
});

test('a legacy project keeps its latest work and reconstructs only files replaced in later steps', () => {
  const p = emptyProgress();
  const steps = course.workspaces.get('blockfall')!;
  const first = steps[0],
    last = steps.at(-1)!,
    ro = readOnly(last);
  const finished = Object.fromEntries(
    Object.entries(taskSolution(course, last)).filter(([path]) => !ro.has(path)),
  );
  finished['src/render.js'] += '\n// The original saved capstone.';
  p.workspaces.blockfall = { files: finished, updatedAt: knownDate };
  for (const task of steps) p.items[task.key] = { ...started(), status: 'passed', passedAt: knownDate };
  const early = forgeFiles(course, p, first, ro);
  assert.deepEqual(early, taskSolution(course, first));
  assert.equal(checkpointInfo(course, p, first)?.reconstructed, true);
  saveForgeFiles(course, p, first, p.items[first.key], early, { 'src/render.js': 'practice' }, ro);
  assert.equal(forgeFiles(course, p, last, ro)['src/render.js'], finished['src/render.js']);
  const vaults = course.workspaces.get('echo-vault')!;
  const cabinet = vaults.at(-1)!,
    design = vaults.at(-2)!;
  const files = taskSolution(course, cabinet);
  files['src/workshop.js'] = 'my original room';
  p.workspaces['echo-vault'] = { files, updatedAt: knownDate };
  p.items[cabinet.key] = { ...started(), status: 'passed' };
  assert.equal(forgeFiles(course, p, design, readOnly(design))['src/workshop.js'], 'my original room');
});

test('forge recalls use a fresh starter and grade a separate review record', () => {
  const p = emptyProgress();
  const exercises = [...course.workspaces.values()].flat();
  for (const task of exercises) p.items[task.key] = { ...started(), status: 'passed', passedAt: knownDate };
  assert.equal(reviewPool(course, p).filter((card) => card.kind === 'drill').length, exercises.length);
  const task = exercises.at(-1)!;
  const now = new Date('2026-01-05T00:00:00.000Z');
  const attempt = reviewAttempt(course, p, task, now);
  assert.deepEqual(attempt.files, taskStart(course, task));
  const prior = structuredClone(p.items);
  gradeReview(course, p, task, attempt, { mode: 'test', ok: true, logs: [], results: [], ms: 1 }, now);
  assert.equal(attempt.reviewOutcome, 'right');
  assert.deepEqual(p.items, prior);
  assert.deepEqual(p.workspaces, {});
  assert.equal(reviewAttempt(course, p, task, new Date('2026-01-14')).attempts, 0);
});

test('jumping from unfinished gravity to hard drop fills only missing prerequisites and preserves both attempts', () => {
  const p = emptyProgress();
  p.settings.unlockAll = true;
  const steps = course.workspaces.get('blockfall')!;
  const [grid, pieces, gravity, movement] = steps;
  const hardDrop = steps.find((step) => step.key.endsWith('ghost-and-hard-drop'))!;
  const load = (d: TaskItem) => forgeFiles(course, p, d, readOnly(d));
  const save = (d: TaskItem, edits: Files, passed = false) => {
    const current = load(d);
    const item = (p.items[d.key] ??= started());
    saveForgeFiles(course, p, d, item, current, edits, readOnly(d));
    if (passed) item.status = 'passed';
  };
  const myGrid = grid.solution['src/grid.js'] + '\n// first grid';
  const myPiece = pieces.solution['src/pieces.js'] + '\n// my pieces';
  const partial = '// still working on the clock';
  const completed = gravity.solution['src/game.js'] + '\n// fixed the clock';
  save(grid, { ...grid.solution, 'src/grid.js': myGrid }, true);
  save(pieces, { ...pieces.solution, 'src/pieces.js': myPiece }, true);
  save(gravity, { 'src/game.js': partial });
  const ghostStart = taskStart(course, hardDrop);
  assert.equal(load(hardDrop)['src/game.js'], ghostStart['src/game.js']);
  assert.equal(load(hardDrop)['src/pieces.js'], ghostStart['src/pieces.js']);
  save(hardDrop, { 'src/collision.js': '// computing a distance' });
  const advanced = load(hardDrop);
  assert.equal(load(gravity)['src/game.js'], partial);
  assert.equal(load(movement)['src/game.js'], taskStart(course, movement)['src/game.js']);
  assert.equal(load(movement)['src/pieces.js'], myPiece);
  assert.equal(load(movement)['src/grid.js'], myGrid);
  save(gravity, { ...gravity.solution, 'src/game.js': completed }, true);
  assert.equal(load(movement)['src/game.js'], completed);
  assert.deepEqual(load(hardDrop), advanced);
  assert.equal(advanced['src/collision.js'], '// computing a distance');
});

test('skipping ahead does not reveal the answer to the skipped exercise', () => {
  const p = emptyProgress();
  p.settings.unlockAll = true;
  const [first, second] = course.workspaces.get('echo-vault')!;
  const ro = readOnly(second);
  const item = (p.items[second.key] = started());
  saveForgeFiles(course, p, second, item, forgeFiles(course, p, second, ro), second.solution, ro);
  assert.equal(forgeFiles(course, p, first, ro)['src/room.js'], first.starter['src/room.js']);
  assert.equal(forgeFiles(course, p, second, ro)['src/room.js'], first.solution['src/room.js']);
});

test('finishing the bonus preserves the main route and tracks Echo Vault separately', () => {
  const p = emptyProgress();
  for (const mod of course.modules.filter((m) => m.stage === 8)) {
    for (const item of mod.items) {
      if (item.kind === 'lesson') p.lessons[item.key] = { doneAt: knownDate };
      else p.items[item.key] = { ...started(), status: 'passed' };
      p.lastVisited = item.key;
    }
  }
  const summary = exportProgress(course, p).summary;
  assert.equal(summary.next, course.modules[0].items[0].key);
  assert.equal(summary.stages.find((s) => s.stage === 8)?.next, null);
  assert.equal(summary.stages.find((s) => s.stage === 8)?.bonus, true);
  assert.equal(summary.stages.find((s) => s.stage === 3)?.next, 'm39/l1-start-the-tape');
  assert.equal(summary.done, 0);
  assert.equal(summary.furthest, null);
  assert.deepEqual(summary.bonus, { done: 24, total: 24 });
});

test('the seven-project path can finish before the optional game', () => {
  const p = emptyProgress();
  for (const mod of course.modules.filter((m) => m.stage !== 8)) {
    for (const item of mod.items) {
      if (item.kind === 'lesson') p.lessons[item.key] = { doneAt: knownDate };
      else p.items[item.key] = { ...started(), status: 'passed' };
      p.lastVisited = item.key;
    }
  }
  const summary = exportProgress(course, p).summary;
  assert.equal(summary.done, summary.total);
  assert.equal(summary.next, null);
  assert.equal(summary.bonus.done, 0);
  assert.equal(summary.stages.find((s) => s.bonus)?.next, 'm13/l1-read-the-room');
});

test('two editors save only their own changes, including edits made during an in-flight save', async () => {
  const initial = { 'a.js': 'a', 'b.js': 'b', 'provided.js': 'supplied' };
  const server = { ...initial };
  const { memory, storage } = memoryStorage();
  const options = { key: 'project', initial, readonly: ['provided.js'], delay: 60_000, storage };
  const writes: Files[] = [];
  let resume!: () => void;
  const pending = new Promise<void>((resolve) => {
    resume = resolve;
  });
  const left = createDraft({
    ...options,
    save: async (files) => {
      writes.push(files);
      if (writes.length === 1) await pending;
      Object.assign(server, files);
    },
  });
  const right = createDraft({ ...options, save: async (files) => Object.assign(server, files) });
  try {
    left.edit({ ...initial, 'a.js': 'first' });
    const saving = left.flush();
    await Promise.resolve();
    left.edit({ ...initial, 'a.js': 'second' });
    right.edit({ ...initial, 'b.js': 'other window', 'provided.js': 'wrong' });
    await right.flush();
    assert.ok(memory.size > 0);
    resume();
    await saving;
    assert.deepEqual(writes, [{ 'a.js': 'first' }, { 'a.js': 'second' }]);
    assert.deepEqual(server, { 'a.js': 'second', 'b.js': 'other window', 'provided.js': 'supplied' });
    assert.equal(memory.size, 0);
    storage.setItem(
      'project',
      JSON.stringify({ ...server, 'b.js': 'recovered', 'provided.js': 'stale helper' }),
    );
    const reopened = createDraft({
      ...options,
      initial: server,
      save: async (files) => Object.assign(server, files),
    });
    assert.equal(reopened.state().files['provided.js'], 'supplied');
    await reopened.flush();
    assert.equal(server['b.js'], 'recovered');
    reopened.dispose();
  } finally {
    resume();
    left.dispose();
    right.dispose();
  }
});

test('overlapping preview builds keep their own source and assets', async () => {
  const key = 'fixture/two-editors';
  const build = (name: string) =>
    buildBrowserBundle(
      key,
      {
        'preview.js': "import './style.css'; import { label } from './project.js'; console.log(label);",
        'project.js': 'export const label = ' + JSON.stringify(name),
        'style.css': '.' + name + ' { color: blue }',
      },
      'preview.js',
    );
  const names = ['first_editor', 'second_editor', 'third_editor'];
  const built = await Promise.all(names.map(build));
  for (const [index, result] of built.entries()) {
    assert.ok(result.ok);
    const bundle = getBundle(key, result.version);
    assert.ok(bundle);
    assert.ok(bundle.js.includes(names[index]));
    assert.ok(bundle.css.includes(names[index]));
    assert.ok(result.url.endsWith('?v=' + result.version));
  }
  assert.equal(getBundle(key)?.id, built[2].version);
  assert.equal(getBundle(key, 'expired'), undefined);
});

test('a tab opened mid-edit cannot save an obsolete recovery over a newer acknowledgement', async () => {
  const initial = { a: '', b: '' },
    server = { ...initial };
  const { storage } = memoryStorage();
  const save = createSaveOrder();
  const options = { initial, storage, key: 'concurrent', delay: 60_000 };
  const left = createDraft({
    ...options,
    save: async (files, rev) => save('task', files, rev, (patch) => Object.assign(server, patch)),
  });
  left.edit({ ...initial, a: 'first' });
  let resume!: () => void;
  const delayed = new Promise<void>((done) => {
    resume = done;
  });
  const right = createDraft({
    ...options,
    save: async (files, rev) => {
      await delayed;
      save('task', files, rev, (patch) => Object.assign(server, patch));
    },
  });
  try {
    right.edit({ ...right.state().files, b: 'second tab' });
    const inFlight = right.flush();
    left.edit({ ...initial, a: 'newer' });
    await left.flush();
    resume();
    await inFlight;
    assert.deepEqual(server, { a: 'newer', b: 'second tab' });
  } finally {
    resume();
    left.dispose();
    right.dispose();
  }
});

test('a matching server snapshot is not a durable acknowledgement of a failed save', async () => {
  const { memory, storage } = memoryStorage();
  const server = { file: 'before' };
  const options = { key: 'recovery', storage, delay: 60_000 };
  const broken = createDraft({
    ...options,
    initial: server,
    save: async (files) => {
      Object.assign(server, files);
      throw new Error('disk unavailable');
    },
  });
  broken.edit({ file: 'after' });
  await assert.rejects(broken.flush());
  broken.dispose();
  let writes = 0;
  const recovered = createDraft({
    ...options,
    initial: server,
    save: async () => {
      writes++;
    },
  });
  assert.equal(recovered.state().saved, false);
  assert.equal(memory.size, 1);
  await recovered.flush();
  assert.equal(writes, 1);
  assert.equal(memory.size, 0);
  recovered.dispose();
});

test('a temporary disk failure keeps the project available until a later save succeeds', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'blockfall-store-test-'));
  const target = join(directory, 'learner');
  try {
    await writeFile(target, 'blocks creation of the learner directory');
    const store = createProgressStore(target);
    store.get().lessons['sample/lesson'] = { doneAt: knownDate };
    store.save();
    // Both timers run in order, including on a slow event loop.
    await new Promise((done) => setTimeout(done, 210));
    assert.match(store.recovery ?? '', /Could not save to disk/);
    assert.equal(store.get().lessons['sample/lesson'].doneAt, knownDate);
    await unlink(target);
    await mkdir(target);
    store.flush();
    assert.equal(store.recovery, null);
    const disk = parseProgress(await readFile(join(target, 'progress.json'), 'utf8'));
    assert.deepEqual(disk, store.get());
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('five independent saves survive rotation, an interrupted write and a damaged recent backup', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'blockfall-backup-'));
  const file = join(dir, 'progress.json');
  try {
    const store = createProgressStore(dir);
    for (let index = 1; index <= 9; index++) {
      store.get().lastVisited = 'lesson' + index;
      store.flush();
      store.flush(); // unchanged data must not consume an older restore point
    }
    for (let i = 1; i <= 5; i++) {
      const saved = parseProgress(await readFile(file + '.backup-' + i, 'utf8'));
      assert.equal(saved.lastVisited, 'lesson' + (9 - i));
    }
    await writeFile(file, '{"version":1,');
    await writeFile(file + '.backup-1', 'bad backup');
    const restored = createProgressStore(dir);
    assert.equal(restored.get().lastVisited, 'lesson7');
    assert.match(restored.recovery ?? '', /backup-2/);
    const preserved = restored.recovery!.split('preserved at ')[1];
    assert.equal(await readFile(preserved, 'utf8'), '{"version":1,');
    assert.equal(createProgressStore(dir).get().lastVisited, 'lesson7');
  } finally {
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 120 });
  }
});

test('mentor observations cover lab numbers and skip player names, room codes and chat', () => {
  const { JSDOM } = createRequire(import.meta.url)('jsdom');
  const shell = new JSDOM(`<main></main>`);
  const doc = shell.window.document as Document;
  const read = (html: string, quiet = false) => {
    doc.body.innerHTML = html;
    const summary = describePreview(doc, quiet);
    assert.doesNotMatch(summary, /secret|ABCD|Guest/i);
    return summary;
  };
  try {
    const reserved = '<input id="code" value="ABCD"><textarea id="file-text">secret</textarea>';
    const log = '<main id="desk" data-mode="replay"><section id="frame-log"><b id="frame-count">12</b><b id="quiet-count">10</b><b id="input-count">2</b><code id="last-mark">secret</code></section></main>';
    assert.equal(read(log), 'Replay lab · Input recorder · Frames 12 · Quiet 10 · Events 2');
    const desk = '<main id="desk" data-mode="replay"><b id="run">Stack study</b><span id="state">Playing</span><span id="position">Frame 30 / 42</span><b id="pressed">Turn · C</b><div id="diff"><span id="delta">Frame 30 · column</span></div></main>';
    assert.match(read(desk + reserved), /Stack study · Playing · Frame 30 \/ 42 · Turn · C · Frame 30 · column/);
    assert.doesNotMatch(read(desk + reserved,true), /42|Turn · C/);
    assert.match(read('<main id="desk" data-mode="workshop"><span id="goal-tag">T-spin · JT</span><button id="solve"></button><input id="budget" value="2"/><p id="message">Solved · 2 boards. secret</p></main>' + reserved), /Workshop · T-spin · JT · Paint · Budget 2 · Solved · 2 boards/);
    const common = `<span id="signal">Online</span><div id="connection" hidden></div>
      <input id="code" value="ABCD"/><div id="user0">Guest</div>
      <div id="messages">secret</div><p id="notice">Guest in room ABCD</p>`;
    assert.equal(read(common + '<dialog id="talk" open>secret</dialog>'), 'Online · Chat panel open');
    assert.equal(
      read(common + '<dialog id="profiles" open><input id="handle" value="Guest"/></dialog>'),
      'Online · Practice league panel open',
    );
    const score = read(
      common + '<canvas id="left" aria-label="Guest. Ready. 12 lines. 408 points. T"></canvas>',
    );
    assert.match(score, /left 12 lines\. 408 points/);
    const film =
      common +
      `<div id="cinema"><button id="play-film">Pause</button>
      <input id="frame" type="range" max="82" value="46"/>
      <select id="edit"><option value="3">secret</option></select>
      <span id="film-state">First visible difference at tick 46. Same seat on both sides.</span></div>`;
    assert.match(read(film), /Tick 46 \/ 82 · Omitting an input · First visible difference at tick 46/);
    assert.doesNotMatch(read(film, true), /Tick 46 \/ 82/);
    const timing = read(
      '<span id="link">Online</span><div id="tally"></div><div id="tick">14</div><span id="ack1">9</span><span id="time">280 ms</span><span id="what0">Guest</span><span id="json">secret</span>',
    );
    assert.match(timing, /Tick 14 · Game 280 ms/);
    assert.match(timing, /Seat B · Ack 9/);
    const masks = read(
      '<div id="forecast">2 cleared</div><div id="states"><div><strong>Before</strong><span>12</span><span>31</span></div></div>',
    );
    assert.match(masks, /2 cleared · Before top down \[12, 31\]/);
    assert.equal(
      read(
        '<div id="choices"><button>Dig</button></div><canvas id="poster"></canvas><span id="game-name">Dig</span>',
      ),
      'Arcade · Dig · 1 choices',
    );
  } finally {
    shell.window.close();
  }
});

test('a rewind has a shared past and a new move discards old differences', () => {
  const grid = Array.from({ length: 20 }, () => Array(10).fill(null));
  const a = {
    piece: { row: 1 },
    grid,
    get score() {
      throw Error('do not invoke');
    },
  };
  const readings = new FrameReadings();
  const original = observe(a);
  assert.equal(original.score, undefined);
  assert.equal(original.grid, '0'.repeat(200));
  grid[19][4] = '#f09';
  const next = observe(a);
  a.piece.row = 2;
  readings.put(0, [original, original]);
  readings.put(1, [original, next]);
  readings.put(2, [original, observe(a)]);
  readings.put(0, [original, original]);
  assert.equal(readings.first.get('grid'), 1);
  assert.equal(readings.first.get('piece.row'), 2);
  assert.equal(readings.change(0, 'piece.row', 1), 2);
  assert.equal(readings.change(2, 'grid', -1), 1);
  readings.truncate(1);
  readings.put(1, [next, next]);
  assert.equal(readings.first.size, 0);
  assert.equal(readings.frames.length, 2);
});

test('a saved recording contains bounded game inputs, loads atomically and releases held keys when branching', () => {
  const tape = new FrameTape();
  tape.record({ type: 'keydown', key: 'ArrowRight' });
  tape.advance();
  tape.record({ type: 'button', index: 1, label: 'Quad' });
  tape.advance();
  tape.record({ type: 'cell', x: 0.3, y: 0.8 });
  tape.advance();
  const saved = tape.save();
  tape.reset();
  tape.load(saved);
  assert.deepEqual(tape.cues, [1, 2, 3]);
  assert.equal(tape.end, 3);
  for (const [at, action] of [
    [1, { type: 'keydown', key: 'd' }],
    [0, { type: 'keyup', key: 'x' }],
    [2, { type: 'cell', x: -1, y: 0.4 }],
    [2, { type: 'button', index: 100, label: 'a' }],
  ]) {
    assert.throws(() => tape.load(JSON.stringify({ v: 1, end: 2, inputs: [[at, [action]]] })));
    assert.equal(tape.save(), saved);
  }
  assert.throws(() => tape.load(JSON.stringify({ v: 1, end: 901, inputs: [] })));
  tape.advance();
  tape.record({ type: 'keydown', key: 'ArrowLeft' });
  assert.deepEqual(tape.advance(), [
    { type: 'keyup', key: 'ArrowRight' },
    { type: 'keydown', key: 'ArrowLeft' },
  ]);
  assert.equal(tape.end, 2);
  assert.deepEqual(tape.cues, [1, 2]);
});

test('imports link the browser, worker and server independently and stop on a cycle', () => {
  const files: Files = {
    'preview.js': "// import y from './ignore.js'\nimport { first } from './src/a.js';",
    'court.js': "export { second } from './src/b.js';",
    'src/planner.js': "import * as lib from './b.js';",
    'src/a.js': "import {second as alt} from './b.js';\nexport function first(",
    'src/b.js': "import '../preview.js';\nexport const second = 2;",
  };
  const links = Object.keys(files).flatMap((file) => imports(files, file));
  assert.equal(links.length, 5);
  assert.equal(links[0].site.line, 2);
  const entries = ['preview.js', 'court.js', 'src/planner.js'].map((file) => ({ file, name: file }));
  const paths = pathsTo({ links, entries }, 'src/b.js');
  assert.deepEqual(
    paths.map((row) => row.steps.length),
    [3, 2, 2],
  );
  assert.deepEqual(pathsTo({ links, entries }, 'ignore.js'), []);
  const cur = loadCurriculum();
  for (const tasks of cur.workspaces.values()) {
    const sources = taskSolution(cur, tasks.at(-1)!);
    const edges = Object.keys(sources).flatMap((file) => imports(sources, file));
    assert.deepEqual(
      edges.filter((e) => !e.found && !e.supplied).map((e) => e.to),
      [],
    );
  }
});
test('project search is literal, with editable scope, full words and UTF-16 cursor offsets', () => {
  const files: Files = {
    'a.js': '// 🟦 spin, SPIN, spinKind, $spin, spin2\nconst text = "[]"',
    'b.js': 'let spin;',
  };
  const found = searchFiles(files, ['a.js'], 'spin', false, true);
  assert.deepEqual(
    found.results.map((x) => [x.line, x.column]),
    [
      [1, 6],
      [1, 12],
    ],
  );
  assert.equal(searchFiles(files, ['a.js', 'b.js'], 'spin', true, true).results.length, 2);
  assert.equal(searchFiles(files, ['a.js'], '[]', true, false).results[0].column, 14);
  const capped = searchFiles(files, ['a.js'], 'spin', false, false, 1);
  assert.equal(capped.results.length, 1);
  assert.equal(capped.more, true);
});

test('the lookahead experiment matches all 102 actual replies in the CPU drill', async (t) => {
  const task = course.workspaces.get('blockfall-cpu')![5];
  const source = `
    import {rankMoves} from './src/rank.js';
    import {reachableDrops} from './src/search.js';
    import {scene} from './src/scenarios.js';
    import {seededGame,readTurn} from './src/turn.js';
    import {straightDrops} from './src/straight.js';
    import {createPiece,pieceCells} from './engine/pieces.js';
    const game=seededGame(32);
    game.grid=scene(0).grid;
    game.canHold=false;
    const {grid,piece,next}=readTurn(game);
    const board=grid=>grid.slice(-8).map(row=>row.map(cell=>cell===null?'.':
      cell===createPiece('I').color?'I':cell===createPiece('L').color?'L':'#').join(''));
    export const options=rankMoves(grid,reachableDrops(grid,piece)).slice(0,6).map(move=>({
      root:board(move.grid),value:move.value,
      replies:rankMoves(move.grid,straightDrops(move.grid,createPiece(next[0]))).map(reply=>{
        const cols=pieceCells(reply.piece).map(c=>c.col);
        const id=Math.min(...cols)+(new Set(cols).size===1?7:0);
        return {id,grid:board(reply.grid),score:reply.value,cleared:reply.cleared};
      })
    }));`;
  const dir = await mkdtemp(join(tmpdir(), 'blockfall-replies-'));
  t.after(() => rm(dir, { recursive: true, force: true, maxRetries: 5 }));
  await writeTree(dir, {
    ...taskSolution(course, task),
    'package.json': '{"type":"module"}',
    'check.js': source,
  });
  const { options } = await import(pathToFileURL(join(dir, 'check.js')).href);
  assert.equal(options.length, 6);
  replyCases.forEach(({ now, replies, high }, i) => {
    const actual = options[i];
    assert.deepEqual(now.rows, actual.root);
    assert.ok(Math.abs(now.score - actual.value) < 1e-9);
    assert.equal(actual.replies.length, 17);
    assert.ok(Math.abs(high - actual.replies[0].score) < 1e-9);
    for (const landing of actual.replies) {
      const shown = replies[landing.id];
      assert.equal(landing.cleared, 0);
      assert.deepEqual(shown.rows, landing.grid);
      assert.ok(Math.abs(shown.score - landing.score) < 1e-9);
    }
  });
  assert.equal(replyCases[0].tied.length, 3);
  assert.deepEqual(
    replyCases[1].tied.map((move) => move.id),
    [2],
  );
});

test('the call stack and cache experiments match the playable search on every first drop and allowance', async (t) => {
  const task = course.byKey.get('m21/d8-memory') as TaskItem;
  const source = `
    import {finish} from './src/finish.js';
    import {offers} from './src/offers.js';
    import {stateKey} from './src/memo.js';
    import {straightDrops} from './cpu/straight.js';
    import {createPiece,pieceCells} from './engine/pieces.js';
    export function check(row,remaining,first,budget,cache){
      const grid=Array.from({length:20},(_,r)=>[...row].map(c=>r<18||c==='.'?null:'#AAAAAA'));
      const piece=createPiece('O');
      const view={piece,grid,hold:null,canHold:false,next:Array(remaining-1).fill('O')};
      const cols=m=>Math.min(...pieceCells(m.piece).map(c=>c.col));
      function expand(state){
        const moves=offers({...state,canHold:false},straightDrops)
          .filter(m=>pieceCells(m.piece).every(c=>c.row>=18))
          .sort((a,b)=>cols(a)-cols(b));
        const i=moves.findIndex(m=>cols(m)===first);
        if(state===view && i>=0)moves.unshift(...moves.splice(i,1));
        return moves;
      }
      const result=finish(view,remaining,budget,expand,cache?stateKey:null);
      return {...result,plan:result.plan.map(cols)};
    }
  `;
  const dir = await mkdtemp(join(tmpdir(), 'blockfall-stack-'));
  t.after(() => rm(dir, { recursive: true, force: true, maxRetries: 5 }));
  await writeTree(dir, {
    ...taskSolution(course, task),
    'package.json': '{"type":"module"}',
    'check.js': source,
  });
  const { check } = await import(pathToFileURL(join(dir, 'check.js')).href);
  for (const { row } of sketches)
    for (const col of drops(row))
      for (const cache of [false, true]) {
        for (let budget = 0; budget <= 13; budget++) {
          const { history, status, answer, used, hits } = explainSearch(row, col, budget, cache);
          const plan = Array.isArray(answer) ? answer : [];
          assert.deepEqual(
            { status, plan, used, hits },
            check(row, turns(row), col, budget, cache),
            [row, col, budget, cache].join(' '),
          );
          assert.equal(history.filter((s) => s.action === 'expand').length, used);
          for (const moment of history) {
            if (moment.action !== 'done') assert.equal(moment.path.reduce(place, row), moment.row);
            if (moment.previous !== undefined) {
              const prior = history[moment.previous];
              assert.equal(prior.action, 'dead');
              assert.equal(prior.row, moment.row);
              assert.notDeepEqual(prior.path, moment.path);
            }
          }
        }
      }
});

test('the five musical cues match the studio motif, and a saved waveform keeps the quiet tail', async (t) => {
  const task = course.byKey.get('m19/d11-melody') as TaskItem;
  const dir = await mkdtemp(join(tmpdir(), 'blockfall-audio-'));
  t.after(() => rm(dir, { recursive: true, force: true, maxRetries: 5 }));
  await writeTree(dir, { ...taskSolution(course, task), 'package.json': '{"type":"module"}' });
  const { score } = await import(pathToFileURL(join(dir, 'src/motif.js')).href);
  const cues = [{ rows: 1 }, { spin: 'T' }, { broke: 1 }, { rows: 4 }, { perfect: true }];
  assert.equal(cues.length, attacks.length);
  for (let n = 1; n <= 32; n++)
    for (const [cue, facts] of cues.entries()) {
      const notes = phrase(cue, n, 64);
      assert.deepEqual(
        notes,
        score({ combo: n, chain: n, lost: 0, broke: 0, rows: 0, perfect: false, spin: 'none', ...facts }),
      );
      const { samples } = synthesize(notes, 6, false);
      assert.equal(samples[0], 0);
      assert.equal(samples.at(-1), 0);
      assert.ok(samples.every((value) => Math.abs(value) < 0.5));
    }
  const voice = { at: 0, hz: 440, type: 'sine' as const, peak: 0.055, ms: 200 };
  assert.equal(level(voice, 6), 0.055);
  assert.equal(level(voice, 208), 0);
  const raw = synthesize([voice], 6, false).samples;
  assert.ok(Math.abs(raw[2400]) < 0.000001);
  const wav = Buffer.from(waveFile(raw));
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wav.toString('ascii', 8, 12), 'WAVE');
  assert.equal(wav.readUInt32LE(24), sampleRate);
  assert.equal(wav.length, raw.length * 2 + 44);
  assert.equal(wav.readUInt32LE(40), wav.length - 44);
  assert.equal(wav.readInt16LE(44 + 2448 * 2), Math.round(raw[2448] * 32767));
});
