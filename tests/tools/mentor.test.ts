import { readSketch, questionSketch, changesInSketch } from '../../shared/sketch.js';
import test from 'node:test';
import { strict as assert } from 'node:assert';
import { EventEmitter, once } from 'node:events';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdtemp, rm } from 'node:fs/promises';
import express from 'express';
import type { VoiceHost } from '../../server/mentor/voice.js';
import type { VoiceLink } from '../../server/mentor/providers/types.js';
import type { MentorDeps } from '../../server/mentor/tools.js';
import { addDelta, finalTurns, type SpokenTurn } from '../../shared/transcript.js';

test('overlapping Live transcripts keep each speaker together without merging later questions', () => {
  const turns: SpokenTurn[] = [];
  // Both channels emit words until the tutor pauses before the learner has finished.
  addDelta(turns, 'user', 'What is this lesson', 2600, 3600);
  addDelta(turns, 'assistant', 'It covers', 3600, 3800);
  addDelta(turns, 'user', ' about ?', 3800, 4200);
  addDelta(turns, 'assistant', ' reading', 4200, 5400);
  addDelta(turns, 'user', ' Please answer in just one', 5400, 6200);
  addDelta(turns, 'user', ' short', 6400, 6600);
  addDelta(turns, 'user', ' sentence.', 7000, 7400);
  addDelta(turns, 'assistant', ' a grid.', 7400, 8400);
  addDelta(turns, 'user', 'Next?', 8600, 9000);
  assert.deepEqual(finalTurns(turns).map((t) => t.text), [
    'What is this lesson about? Please answer in just one short sentence.',
    'It covers reading a grid.',
    'Next?',
  ]);
  // A lesson change or a typed message keeps adjacent speech separate.
  addDelta(turns, 'user', 'New page', 9000, 9400, turns.length);
  turns.push({ role: 'user', text: 'typed', kind: 'typed' });
  addDelta(turns, 'user', 'Read it', 9400, 9800);
  assert.deepEqual(turns.slice(2).map((t) => t.text), ['Next?', 'New page', 'typed', 'Read it']);
  addDelta(turns, 'assistant', 'Call fill', 10000, 10400);
  addDelta(turns, 'assistant', 'Rect.', 10400, 10600);
  addDelta(turns, 'assistant', 'Then check', 11000, 11400);
  turns.push({ role: 'user', text: 'Why?', kind: 'typed' });
  addDelta(turns, 'assistant', '.', 11400, 11600);
  addDelta(turns, 'assistant', 'Because', 13000, 13200);
  assert.deepEqual(turns.slice(-3).map((t) => t.text), ['Call fillRect. Then check.', 'Why?', 'Because']);
});

/** The real routes and tools, with a local transport and a disposable run.
 * Do not contact a provider or read the user's app or its stored keys. */
test('review help, files, reference access, spoken navigation and scheduling belong to the current attempt', async (t) => {
  const folder = await mkdtemp(join(tmpdir(), 'blockfall-mentor-'));
  process.env.BLOCKFALL_DATA = folder;
  delete process.env.BLOCKFALL_MENTOR_VOICE_MODEL;
  assert.equal((await import('../../server/paths.js')).DATA_DIR, folder);
  const { getProgress, flushAll } = await import('../../server/progress.js');
  t.after(async () => {
    flushAll();
    await rm(folder, { recursive: true, force: true, maxRetries: 4 });
  });
  const { reviewAttempt, gradeReview } = await import('../../server/review-workbench.js');
  const { loadCurriculum } = await import('../../server/content.js');
  const { itemContext } = await import('../../server/mentor/context.js');
  const { recallSubject, findSubject, threadScope, subjectFiles } =
    await import('../../server/mentor/subject.js');
  const { runTool, referenceOpen } = await import('../../server/mentor/tools.js');
  const { mountVoice } = await import('../../server/mentor/voice.js');
  const { emitActivity } = await import('../../server/mentor/activity.js');
  const cur = loadCurriculum();
  const [drill, second] = cur.workspaces.get('blockfall')!;
  const deps: MentorDeps = {
    curriculum: () => cur,
    readonlyPaths: (task) => task.readonly,
    taskFiles: () => ({ 'src/grid.js': '// original solution marker' }),
  };
  const p = getProgress();
  p.items[drill.key] = {
    status: 'passed',
    passedAt: '2026-01-01T00:00:00.000Z',
    attempts: 2,
    hintsShown: 1,
    solutionRevealed: false,
  };
  const original = structuredClone(p.items);
  const now = new Date('2026-01-05');
  const attempt = reviewAttempt(cur, p, drill, now);
  const subject = recallSubject(drill, attempt);
  assert.equal(findSubject(cur, subject.key)?.key, subject.key);
  assert.notEqual(threadScope(drill), threadScope(subject));
  assert.ok(referenceOpen(drill));
  assert.ok(!referenceOpen(subject));
  attempt.files['src/grid.js'] += '\n// trying a new loop';
  attempt.files['src/config.js'] = 'overwritten constant';
  const context = itemContext(deps, subject);
  assert.match(context, /trying a new loop/);
  assert.doesNotMatch(context, /original solution marker/);
  assert.notEqual(subjectFiles(deps, subject)['src/config.js'], 'overwritten constant');
  const tool = (name: string) =>
    runTool(deps, subject, name, JSON.stringify({ path: 'src/grid.js' }), new AbortController().signal);
  assert.match((await tool('read_file')).output, /trying a new loop/);
  assert.match((await tool('read_reference')).output, /not available/);

  const events: string[] = [];
  const socket = Object.assign(new EventEmitter(), {
    send: (packet: { type: string }) => {
      events.push(JSON.stringify(packet));
      if (packet.type === 'session.close') {
        setImmediate(() => socket.emit('event', { type: 'session.closed', usage: { seconds: 30 } }));
      }
    },
    close() {},
  });
  const saved: string[] = [];
  const offers: Parameters<VoiceLink['create']>[0][] = [];
  const connection = {
    voice: {
      create: async (offer: Parameters<VoiceLink['create']>[0]) => {
        offers.push(offer);
        return { session: { id: 'local-call' }, transport: { sdp: 'local-answer' } };
      },
      attach: () => socket,
      hangup: async () => {},
    },
  };
  const app = express();
  app.use(express.json());
  mountVoice(app, {
    deps,
    openai: () => connection as unknown as ReturnType<VoiceHost['openai']>,
    backendModel: () => 'local-test-model',
    recent: () => [],
    saveTurns: (item) => saved.push(threadScope(item)),
    spend() {},
  });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const base = 'http://127.0.0.1:' + address.port + '/api/mentor/voice/';
  async function post(path: string, body: object) {
    const response = await fetch(base + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    assert.equal(response.status, 200);
    return response.json() as Promise<{ ok?: boolean; id?: string; voiceModel?: string; voiceCost?: number }>;
  }
  try {
    const { id, voiceModel } = await post('session', { desk: 'main-tab', itemKey: second.needs[0], sdp: 'v=0' });
    assert.equal(id, 'local-call');
    assert.equal(offers[0].session.model, 'gpt-live-1.2');
    assert.equal(voiceModel, offers[0].session.model);
    assert.equal(offers[0].transport.type, 'webrtc');
    assert.equal(offers[0].session.delegation?.type, 'responses');
    const event = (payload: object) => post('event', { id, ...payload });
    const before = events.length;
    emitActivity({ type: 'open', item: drill }, 'other-tab');
    emitActivity({ type: 'open', item: drill }, 'main-tab');
    assert.equal(events.length, before);
    assert.ok((await event({ type: 'focus', itemKey: subject.key, order: 2 })).ok);
    assert.ok(events.some((e) => e.includes('trying a new loop')));
    assert.ok(events.every((e) => !e.includes('original solution marker')));
    assert.equal((await event({ type: 'focus', itemKey: drill.key, order: 1 })).ok, false);
    assert.equal((await event({ type: 'typed', itemKey: drill.key, text: 'late message' })).ok, false);
    emitActivity({ type: 'hint', item: subject, total: 3, shown: 1, text: 'unrelated reading' }, 'other-tab');
    assert.ok(events.every((e) => !e.includes('unrelated reading')));
    emitActivity({ type: 'hint', item: subject, total: 3, shown: 1, text: 'try another loop' }, 'main-tab');
    assert.ok(events.some((e) => e.includes('try another loop')));
    assert.equal(attempt.coached, undefined);
    assert.ok((await event({ type: 'typed', itemKey: subject.key, text: 'Could I have a clue?' })).ok);
    assert.equal(attempt.coached, undefined);
    socket.emit('event', {
      type: 'session.output_transcript.delta',
      delta: 'Compare the two array identities.',
      start_ms: 0,
      end_ms: 1000,
    });
    assert.equal(attempt.coached, true);
    const show = (path: string, code: string) =>
      socket.emit('event', {
        type: 'response.event',
        event: {
          type: 'response.output_item.done',
          item: {
            type: 'function_call',
            name: 'show_code',
            call_id: 'sketch',
            arguments: JSON.stringify({ path, code, caption: 'Predict the next step' }),
          },
        },
      });
    show('board.txt', '###\n#');
    show('board.txt', 'I.#\n---\n.I#');
    show('vault.txt', '#@.#\n---\n#.@#');
    const session = (await (await fetch(base + 'session?id=' + id)).json()) as {
      codes: string[]; voiceModel: string; backend: string; voiceCost: number;
    };
    assert.equal(session.voiceModel, voiceModel);
    assert.equal(session.voiceCost, 0.0125);
    assert.equal(session.backend, 'local-test-model');
    assert.deepEqual(session.codes, [
      'Predict the next step\n\n```board\nI.#\n---\n.I#\n```',
      'Predict the next step\n\n```board vault\n#@.#\n---\n#.@#\n```',
    ]);
    socket.emit('event', { type: 'session.usage.updated', usage: { seconds: 20 } });
    const closed = await post('end', { id });
    assert.equal(closed.voiceCost, 0.025);
    socket.emit('close');
    assert.deepEqual(saved, [threadScope(subject)]);
  } finally {
    socket.emit('close');
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  gradeReview(cur, p, drill, attempt, { mode: 'test', ok: true, logs: [], results: [], ms: 1 }, now);
  assert.equal(attempt.reviewOutcome, 'wrong');
  assert.equal(p.review.entries['drill:' + drill.key].due, '2026-01-08T00:00:00.000Z');
  assert.ok(referenceOpen(subject));
  await tool('read_reference');
  assert.equal(attempt.solutionRevealed, true);
  assert.deepEqual(p.items, original);
  const later = recallSubject(drill, reviewAttempt(cur, p, drill, new Date('2026-01-09')));
  assert.notEqual(threadScope(later), threadScope(subject));
  assert.equal(findSubject(cur, subject.key), undefined);
  assert.ok(!referenceOpen(later));
  assert.ok(!referenceOpen(subject));
  assert.deepEqual(subjectFiles(deps, subject), {});
});

test('Mentor drawings are bounded rectangles of tiles in both chat and calls', () => {
  const tiny = readSketch('..T\r\n.#.\r\n---\r\n...\r\n.#T')!;
  assert.deepEqual(tiny.frames, [
    ['..T', '.#.'],
    ['...', '.#T'],
  ]);
  assert.equal(changesInSketch(tiny, 1), '2 cells changed');
  assert.equal(readSketch('#@e.#\n#A.$E', 'vault')?.vault, true);
  assert.equal(readSketch('XX')?.width, 2);
  for (const bad of [
    '',
    '---',
    '###\n---',
    '...\n.',
    '..\n---\n..\n..',
    '##.\n\n.##',
    'I @',
    '..@',
    '..\n{}',
    '####___',
    'X'.repeat(13),
    '#\n'.repeat(27),
    '.\n---\n'.repeat(6) + '.',
    '#'.padStart(2710),
  ])
    assert.equal(readSketch(bad), undefined);
  assert.equal(readSketch('.', 'other'), undefined);
  assert.equal(readSketch('..T', 'vault'), undefined);
  const hit = questionSketch('What moves?\n```board\n..I\n..I\n```\nRow 0?')!;
  assert.equal(hit.before, 'What moves?');
  assert.equal(hit.after, 'Row 0?');
  assert.equal(hit.sketch.height, 2);
  assert.equal(questionSketch('```board\n..I\n..I\n'), undefined);
  assert.equal(questionSketch('```board\n(window.x = 1)\n```'), undefined);
});
