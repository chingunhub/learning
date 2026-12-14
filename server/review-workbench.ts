import { reviewCopy } from './review-copy.js';
import { recallSubject } from './mentor/subject.js';
import { emitActivity } from './mentor/activity.js';
import { openHint, hintState } from './hints.js';
import { pointToChecks } from './check-links.js';
import type { Express, Request, Response } from 'express';
import { taskStart, isTaskLocal, type Curriculum, type TaskItem } from './content.js';
import {
  activeRun,
  getProgress,
  saveProgress,
  flush,
  solutionAvailable,
  type Progress,
  type ReviewAttempt,
} from './progress.js';
import { applyReview, reviewPool } from './review.js';
import { runJob, type Files, type RunOutput } from './runner.js';
import { createSaveOrder } from './save-order.js';
import { buildBrowserBundle, mountPreviewRoutes } from './services.js';

export function reviewAttempt(cur: Curriculum, p: Progress, task: TaskItem, now = new Date()): ReviewAttempt {
  if (p.items[task.key]?.status !== 'passed')
    throw new Error('Only a previously passed drill can be reviewed.');
  const card = reviewPool(cur, p).find((c) => c.id === 'drill:' + task.key);
  const attempts = (p.review.attempts ??= {});
  const old = attempts[task.key];
  if (old && (!card || new Date(card.due) > now || old.cycle === card.due)) return old;
  if (!card || new Date(card.due) > now) throw new Error('This drill is not due for review yet.');
  return (attempts[task.key] = {
    cycle: card.due,
    files: taskStart(cur, task),
    status: 'started',
    attempts: 0,
    hintsShown: 0,
    solutionRevealed: false,
  });
}

export function gradeReview(
  cur: Curriculum,
  p: Progress,
  task: TaskItem,
  attempt: ReviewAttempt,
  out: RunOutput,
  now = new Date(),
) {
  attempt.attempts++;
  attempt.lastResult = {
    passed: out.results.filter((r) => r.passed).length,
    total: out.results.length,
    at: now.toISOString(),
  };
  if (out.ok) attempt.status = 'passed';
  // First graded recall is evidence. Later retries are practice, not additional spaced-repetition credit.
  const card = reviewPool(cur, p).find((c) => c.id === 'drill:' + task.key);
  if (!attempt.reviewOutcome && card?.due === attempt.cycle) {
    const outcome =
      out.ok && !attempt.hintsShown && !attempt.solutionRevealed && !attempt.coached ? 'right' : 'wrong';
    if (applyReview(cur, p, card.id, outcome, now, true)) attempt.reviewOutcome = outcome;
  }
}

interface Dependencies {
  curriculum(): Curriculum;
  readonlyPaths(task: TaskItem): string[];
  progress?: () => Progress;
  save?: () => void;
  run?: typeof runJob;
}

/** Review has its own drafts, hints and grading history. It never calls the course saveFiles/itemProgress paths. */
export function mountReviewWorkbench(app: Express, deps: Dependencies) {
  const progress = deps.progress ?? getProgress;
  const save =
    deps.save ??
    (() => {
      saveProgress();
      flush();
    });
  const run = deps.run ?? runJob;
  const ordered = createSaveOrder();
  const prefix = '/api/review/items/:mod/:item';
  function target(req: Request, res: Response) {
    const cur = deps.curriculum(),
      p = progress();
    const task = cur.byKey.get(req.params.mod + '/' + req.params.item);
    if (!task || task.kind === 'lesson') {
      res.status(404).json({ error: 'No such review drill' });
      return null;
    }
    try {
      const attempt = reviewAttempt(cur, p, task);
      if (req.method !== 'GET' && req.body.cycle !== attempt.cycle) {
        res.status(409).json({
          error: 'This review belongs to an older session. Reload to open the current review.',
        });
        return null;
      }
      return { cur, p, task, attempt };
    } catch (error) {
      res.status(409).json({ error: (error as Error).message });
      return null;
    }
  }
  const snapshot = (cur: Curriculum, task: TaskItem, attempt: ReviewAttempt, incoming: Files = {}) =>
    reviewCopy(cur, task, attempt, deps.readonlyPaths, incoming);
  app.get(prefix, (req, res) => {
    const at = target(req, res);
    if (!at) return;
    const { task, attempt: a } = at;
    save();
    res.json({
      kind: task.kind,
      key: task.key,
      id: task.id,
      title: task.title,
      summary: task.summary,
      env: task.env,
      status: a.status,
      locked: false,
      instructions: task.instructions,
      parts: task.parts,
      focus: task.focus,
      example: task.example,
      readonly: deps.readonlyPaths(task),
      preview: !!task.preview,
      files: snapshot(at.cur, task, a),
      ...hintState(task, a),
      needs: task.needs.map((key) => ({
        key,
        title: at.cur.byKey.get(key)?.title ?? key,
      })),
      attempts: a.attempts,
      lastResult: a.lastResult,
      solutionAvailable: solutionAvailable(a),
      solutionRevealed: a.solutionRevealed,
      reviewCycle: a.cycle,
      reviewOutcome: a.reviewOutcome,
    });
  });
  app.post(prefix + '/save', (req, res) => {
    const at = target(req, res);
    if (!at) return;
    ordered(
      activeRun().id + '/' + at.task.key + ':' + at.attempt.cycle,
      req.body.files ?? {},
      req.body.version,
      (accepted) => {
        at.attempt.files = snapshot(at.cur, at.task, at.attempt, accepted);
        const files = Object.fromEntries(
          Object.keys(accepted)
            .filter((k) => Object.hasOwn(at.attempt.files, k))
            .map((k) => [k, at.attempt.files[k]]),
        );
        emitActivity(
          { type: 'save', item: recallSubject(at.task, at.attempt), files },
          req.get('x-blockfall-desk'),
        );
        save();
      },
    );
    res.json({ ok: true });
  });
  for (const mode of ['run', 'submit'] as const)
    app.post(prefix + '/' + mode, async (req, res) => {
      const at = target(req, res);
      if (!at) return;
      const files = snapshot(at.cur, at.task, at.attempt, req.body.files);
      const out = await run({
        mode: mode === 'submit' ? 'test' : 'run',
        files,
        tests: mode === 'submit' ? at.task.tests : undefined,
        env: mode === 'submit' ? at.task.env : 'node',
        entry: mode === 'run' ? Object.keys(files).find(isTaskLocal) : undefined,
      });
      const item = recallSubject(at.task, at.attempt);
      if (mode === 'submit') {
        pointToChecks(at.task, out);
        gradeReview(at.cur, at.p, at.task, at.attempt, out);
        emitActivity(
          { type: 'submit', item, out, attempts: at.attempt.attempts },
          req.get('x-blockfall-desk'),
        );
        save();
      } else emitActivity({ type: 'run', item, out }, req.get('x-blockfall-desk'));
      res.json({
        ...out,
        attempts: at.attempt.attempts,
        solutionAvailable: solutionAvailable(at.attempt),
        reviewOutcome: at.attempt.reviewOutcome,
      });
    });
  app.post(prefix + '/hint', (req, res) => {
    const at = target(req, res);
    if (!at) return;
    const opened = openHint(at.task, at.attempt, req.body?.index);
    if (!opened) return void res.status(400).json({ error: 'Choose an available hint.' });
    if (opened.changed) {
      emitActivity(
        {
          type: 'hint',
          item: recallSubject(at.task, at.attempt),
          shown: opened.index + 1,
          total: at.task.hints.length,
          text: at.task.hints[opened.index],
        },
        req.get('x-blockfall-desk'),
      );
      save();
    }
    res.json(hintState(at.task, at.attempt));
  });
  app.post(prefix + '/solution', (req, res) => {
    const at = target(req, res);
    if (!at) return;
    if (!solutionAvailable(at.attempt))
      return void res.status(403).json({ error: 'Make at least 3 review attempts first.' });
    at.attempt.solutionRevealed = true;
    emitActivity({ type: 'solution', item: recallSubject(at.task, at.attempt) }, req.get('x-blockfall-desk'));
    save();
    res.json({ files: at.task.solution });
  });
  app.post(prefix + '/reset', (req, res) => {
    const at = target(req, res);
    if (!at) return;
    const path = String(req.body.path ?? ''),
      files = taskStart(at.cur, at.task);
    if (!(path in files) || deps.readonlyPaths(at.task).includes(path))
      return void res.status(400).json({ error: 'Unknown editable file' });
    res.json({ path, content: files[path] });
  });
  app.post(prefix + '/preview', async (req, res) => {
    const at = target(req, res);
    if (!at) return;
    if (!at.task.preview) return void res.status(400).json({ error: 'This task has no preview' });
    const out = await buildBrowserBundle(
      'review/' + at.task.key,
      snapshot(at.cur, at.task, at.attempt, req.body.files),
      at.task.preview,
    );
    res.json(out);
  });
  mountPreviewRoutes(app, 'review');
}
