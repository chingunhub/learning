/**
 * A real progression in a disposable data directory. Unlike the verifier,
 * each step uses the files the previous HTTP save left behind. There is
 * no unlock, reference overlay in the client, or access to a personal run.
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadCurriculum, taskStart } from '../../server/content.js';
import type { CurriculumData, TaskData, RunOutput } from '../../web/src/api.js';
import { unzipSync, strFromU8 } from 'fflate';
import type { Playable } from '../../shared/builds.js';
import { withTestServer } from './test-server.js';

const course = loadCurriculum();
const data = await mkdtemp(join(tmpdir(), 'blockfall-journey-'));
const runName = 'From scratch';
let suffix = '';

function request(base: string) {
  return async <T>(path: string, body?: unknown) => {
    const res = await fetch(
      base + '/api/' + path + suffix,
      body === undefined
        ? {}
        : {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body),
          },
    );
    const json = await res.json();
    if (!res.ok) throw new Error(path + ' ' + res.status + ' ' + json.error);
    return json as T;
  };
}

let completed = 0;
let assertions = 0;
let maxSave = 0;
const checks: [string, string, string][] = [];
const fixes: [string, string, string][] = [];
const filesWithMarkers = new Map<string, string>();

try {
  await withTestServer(async (root) => {
    const send = request(root);
    const { id } = await send<{ id: string }>('learning-runs', { name: runName });
    suffix = '?run=' + id;
    const initial = await send<CurriculumData>('curriculum');
    assert.equal(initial.settings.unlockAll, false);
    const all = initial.modules.flatMap((m) => m.items);
    assert.equal(all.filter((i) => i.kind !== 'lesson' && !i.locked).length, course.workspaces.size);
    assert.ok(initial.modules.every((m) => m.hunt?.locked && m.hunt.unlockAfter === m.items.at(-1)?.key));
    for (const [workspace, steps] of course.workspaces) {
      const started = Date.now();
      filesWithMarkers.clear();
      for (const [n, step] of steps.entries()) {
        const path = 'items/' + step.key;
        const lesson = step.needs[0];
        const next = steps[n + 1];
        const hunt = course.modules.find((m) => m.hunt?.unlockAfter === step.key)?.hunt;
        if (hunt) {
          const locked = await send<TaskData>('items/' + hunt.key);
          assert.ok(locked.locked && !locked.example && Object.keys(locked.files).length === 0, hunt.key);
          const res = await fetch(root + '/api/items/' + hunt.key + '/submit' + suffix, { method: 'POST' });
          assert.equal(res.status, 409);
        }
        assert.equal(course.byKey.get(lesson)?.kind, 'lesson');
        await send('items/' + lesson + '/complete', {});
        const task = await send<TaskData>(path);
        assert.equal(task.locked, false, step.key);
        assert.equal(task.status, 'new', step.key);
        assert.equal(task.attempts, 0, step.key);
        assert.ok(task.example, step.key);
        assert.equal(task.solutionRevealed, false);
        if (step.key === 'm01/d1-draw-the-well') {
          assert.deepEqual(task.hints, []);
          const hint = await send<TaskData>(path + '/hint', { index: 3 });
          assert.deepEqual(hint.hintOrder, [3]);
          assert.deepEqual(hint.hints, [step.hints[3]]);
        }
        const expected = taskStart(course, step);
        assert.deepEqual(Object.keys(task.files).sort(), Object.keys(expected).sort(), step.key);
        for (const [file, content] of Object.entries(task.files)) {
          const expectedContent = filesWithMarkers.get(file) ?? expected[file];
          assert.ok(content === expectedContent, step.key + ' changed ' + file);
        }
        if (next) {
          const locked = await send<TaskData>('items/' + next.key);
          assert.equal(locked.locked, true, next.key + ' should wait');
          assert.deepEqual(locked.files, {});
          assert.equal(locked.example, undefined);
        }

        const edits: Record<string, string> = {};
        for (const [file, source] of Object.entries(step.solution)) {
          assert.ok(task.focus.includes(file) && !task.readonly.includes(file), step.key + ' ' + file);
          // Distinguish our saved files from repository fallback code.
          const marked = source.trimEnd() + '\n// Written in ' + step.key + '\n';
          edits[file] = marked;
          filesWithMarkers.set(file, marked);
          checks.push([step.key, file, marked]);
        }
        const saveStart = performance.now();
        await send(path + '/save', { files: edits, version: { editor: randomUUID(), revision: 1 } });
        maxSave = Math.max(maxSave, performance.now() - saveStart);
        const result = await send<RunOutput>(path + '/submit', { persist: false });
        assert.ok(
          result.ok && result.firstPass,
          step.key +
            ' ' +
            JSON.stringify(
              result.crashed ?? result.compileErrors ?? result.results.filter((r) => !r.passed),
            ).slice(0, 400),
        );
        assertions += result.results.length;
        completed++;
        if (hunt) {
          const report = 'items/' + hunt.key;
          const copy = await send<TaskData>(report);
          assert.ok(copy.example && !copy.locked && copy.preview && !copy.workspace);
          assert.deepEqual(copy.files, taskStart(course, hunt));
          const failed = await send<RunOutput>(report + '/submit', { persist: false });
          assert.ok(
            !failed.ok &&
              failed.results.some((test) => test.name === 'Report · ' + hunt.title && !test.passed),
            hunt.key,
          );
          const file = hunt.focus[0];
          const fixed = hunt.solution[file] + '\n// fixed in ' + hunt.key + '\n';
          const readOnly = hunt.readonly[0];
          assert.ok(readOnly);
          await send(report + '/save', {
            files: { [file]: fixed, [readOnly]: '// This must not travel.' },
            version: { editor: randomUUID(), revision: 1 },
          });
          const corrected = await send<TaskData>(report);
          assert.equal(corrected.files[readOnly], copy.files[readOnly]);
          assert.equal(corrected.files[file], fixed);
          const passed = await send<RunOutput>(report + '/submit', { persist: false });
          assert.ok(passed.ok && passed.firstPass, hunt.key);
          const restored = await send<{ content: string }>(report + '/reset', { path: file, persist: false });
          assert.equal(restored.content, copy.files[file]);
          fixes.push([hunt.key, file, fixed]);
          const untouched = await send<TaskData>(path);
          for (const [name, value] of filesWithMarkers) assert.equal(untouched.files[name], value);
        }
      }
      console.log(workspace, steps.length, 'drills saved and graded in', Date.now() - started, 'ms');
    }
    const size = (await stat(join(data, 'runs', id, 'progress.json'))).size;
    console.log('Largest measured save', maxSave.toFixed(1), 'ms · progress', size, 'bytes');
  }, data);
  // Force a cold load. Check each earlier saved checkpoint after all future steps.
  await withTestServer(async (root) => {
    const send = request(root);
    const summary = await send<CurriculumData>('curriculum');
    const reopened = await send<TaskData>('items/m01/d1-draw-the-well');
    assert.deepEqual(reopened.hintOrder, [3]);
    assert.equal(reopened.hints.length, 1);
    assert.equal(summary.learningRun?.name, runName);
    const items = summary.modules.flatMap((m) => m.items);
    assert.ok(
      items.every((item) => (item.kind === 'lesson' ? item.done : item.status === 'passed' && !item.locked)),
    );
    assert.equal(fixes.length, summary.modules.length);
    assert.ok(summary.modules.every((m) => m.hunt?.status === 'passed'));
    for (const [key, path, source] of fixes) {
      const task = await send<TaskData>('items/' + key);
      assert.equal(task.attempts, 2, key);
      assert.equal(task.files[path], source, key);
    }
    console.log(fixes.length, 'optional cases reproduced, repaired and preserved outside the main projects.');
    for (const [key, file, marked] of checks) {
      const step = await send<TaskData>('items/' + key);
      assert.equal(step.attempts, 1);
      assert.ok(step.files[file] === marked, key + ' lost ' + file + ' after relaunch');
    }
    const final = course.workspaces.get('multiplayer')!.at(-1)!;
    const player = 'builds/' + final.key;
    const supplied = await send<Playable>(player, { use: [] });
    assert.ok(supplied.parts.length >= 4);
    assert.ok(supplied.parts.every((p) => !p.personal && p.passed === p.total));
    const use = supplied.parts.map((p) => p.folder);
    const myGame = await send<Playable>(player, { use });
    assert.ok(myGame.parts.every((p) => p.personal));
    const download = await fetch(root + '/api/' + player + suffix + '&download=1&use=' + use.join(','));
    assert.equal(download.status, 200);
    const zip = unzipSync(new Uint8Array(await download.arrayBuffer()));
    const libraries = course.workspaces.get(final.workspace!)![0].libraries!;
    const libraryFiles = new Set<string>();
    for (const part of myGame.parts) {
      assert.ok(part.imported.length > 0);
      const steps = course.workspaces.get(libraries[part.folder])!;
      const expected = new Map<string, string>();
      for (const [key, path, value] of checks) {
        if (path.startsWith('src/') && steps.some((t) => t.key === key))
          expected.set(part.folder + path.slice(3), value);
      }
      for (const [path, value] of expected) {
        assert.ok(zip[path] && strFromU8(zip[path]) === value, 'Export lost ' + path);
        libraryFiles.add(path);
      }
      assert.ok(strFromU8(zip['README.md']).includes(part.name + ' · My saved project'));
    }
    const after = await send<TaskData>('items/' + final.key);
    for (const path of libraryFiles)
      assert.ok(!after.files[path].includes('// Written in '), 'The grader must keep its own ' + path);
    assert.ok(!Object.keys(zip).some((k) => /^(?:data|tests|solution)\/|league\.json/.test(k)));
    console.log('Combined', libraryFiles.size, 'earlier source files in an independent multiplayer build.');
    suffix = '';
    const untouched = await send<CurriculumData>('curriculum');
    assert.ok(
      untouched.modules
        .flatMap((m) => m.items)
        .every((item) => (item.kind === 'lesson' ? !item.done : item.status === 'new')),
    );
    assert.ok(untouched.modules.every((m) => m.hunt?.locked));
    console.log(
      completed,
      'drills ·',
      assertions,
      'checks ·',
      checks.length,
      'saved files verified after restart.',
    );
  }, data);
} finally {
  await rm(data, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 });
}
