import { CourseLink } from './CourseLink';
import { observePane } from './observePane';
import {
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ContextType,
  type Ref,
  type ReactNode,
} from 'react';
import { api, type TaskData, type Files, type LessonData } from '../api';
import { useCurriculum } from '../App';
import { afterThis } from './moduleProgress';
import type { useWorkbench } from './useWorkbench';
import { Markdown, SourceLinks } from './Markdown';
import { SolutionReview } from './SolutionReview';
import { DrillSteps, type StepPlan } from './DrillSteps';
import type { Place } from './sourceMap';
import { ReadingBar } from './LessonView';
import { Icon } from './Icon';
import type { CourseHit } from '../../../shared/search';
import { InlineLesson, seekHeading } from './readingLinks';

export type LeftTab = 'brief' | 'lesson' | 'hints' | 'solution';

interface BriefProps {
  plan: StepPlan;
  task: TaskData;
  files: Files;
  active: string;
  jump: (target: Place) => void;
  review: boolean;
  leftTab: LeftTab;
  setLeftTab: (tab: LeftTab) => void;
  sourceLinks: ContextType<typeof SourceLinks>;
  work: ReturnType<typeof useWorkbench>;
  ref: Ref<HTMLElement>;
}

/** Moving the panel to another document clears browser scroll offsets.
 * Follow a paragraph, rather than a pixel count, as the width changes. */
function ReadingPane({
  hidden,
  detached,
  label,
  lesson = false,
  children,
}: {
  hidden: boolean;
  detached: boolean;
  label: string;
  lesson?: boolean;
  children: ReactNode;
}) {
  const scroll = useRef<HTMLDivElement>(null);
  const bookmark = useRef<{ top: number; end: boolean; anchor?: Element; offset: number } | null>(null);
  const restoring = useRef(false);
  function remember() {
    const pane = scroll.current;
    if (!pane || !pane.clientHeight || restoring.current) return;
    const y = pane.getBoundingClientRect().top;
    const reference = y + (lesson ? 52 : 10);
    const anchor = Array.from(pane.querySelectorAll('.prose > *, .hint-card, .solution-file')).find(
      (el) => el.getBoundingClientRect().bottom >= reference,
    );
    const top = pane.scrollTop;
    bookmark.current = {
      top,
      end: top > 0 && pane.scrollHeight - pane.clientHeight - top <= 2,
      anchor,
      offset: anchor ? anchor.getBoundingClientRect().top - y : 0,
    };
  }
  useLayoutEffect(() => {
    const saved = bookmark.current;
    const pane = scroll.current!;
    const view = pane.ownerDocument.defaultView;
    if (hidden || !saved || !view) return;
    restoring.current = true;
    function restore() {
      if (!saved || !pane.clientHeight) return;
      if (saved.end) pane.scrollTop = pane.scrollHeight;
      else if (saved.top > 0 && saved.anchor && pane.contains(saved.anchor)) {
        pane.scrollTop +=
          saved.anchor.getBoundingClientRect().top - pane.getBoundingClientRect().top - saved.offset;
      } else pane.scrollTop = saved.top;
    }
    restore();
    const frame = view.requestAnimationFrame(() => {
      restore();
      restoring.current = false;
    });
    return () => {
      view.cancelAnimationFrame(frame);
      restoring.current = false;
    };
  }, [hidden, detached]);
  return (
    <div
      ref={scroll}
      className={'task-scroll' + (lesson ? ' reading-pane' : '')}
      role="region"
      aria-label={label}
      tabIndex={0}
      hidden={hidden}
      onScroll={remember}
    >
      {children}
    </div>
  );
}

/** Reading alongside the editor is independent of the main navigation.
 * Switching tabs keeps the experiment, quiz answers and scroll position. */
function Reference({
  lessonKey,
  primary,
  change,
  back,
  request,
}: {
  lessonKey: string;
  primary: string;
  change: (key: string) => void;
  back: () => void;
  request?: CourseHit;
}) {
  const article = useRef<HTMLElement>(null);
  const [lesson, setLesson] = useState<LessonData>();
  const [error, note] = useState('');
  const [attempt, retry] = useState(0);
  const { find, refresh } = useCurriculum();
  const completed = find(lessonKey)?.item.done;
  useEffect(() => {
    let current = true;
    api.reference(lessonKey).then(
      (result) => {
        if (current) setLesson(result);
      },
      (e) => {
        if (current) note(e.message);
      },
    );
    return () => {
      current = false;
    };
  }, [lessonKey, attempt]);

  useEffect(() => {
    if (!article.current || !lesson || request?.key !== lessonKey) return;
    const page = article.current;
    const owner = page.ownerDocument.defaultView!;
    let dispose: (() => void) | undefined;
    const frame = owner.requestAnimationFrame(() => {
      dispose = seekHeading(page, request.section ?? 0);
    });
    return () => {
      owner.cancelAnimationFrame(frame);
      dispose?.();
    };
  }, [request, lesson, lessonKey]);

  if (!lesson)
    return error ? (
      <p role="alert">
        {error}{' '}
        <button
          className="btn small"
          onClick={() => {
            note('');
            retry(attempt + 1);
          }}
        >
          Retry
        </button>
      </p>
    ) : (
      <p className="page-loading">Opening lesson…</p>
    );
  return (
    <article
      className="lesson-page inline-lesson"
      data-lesson={lessonKey}
      ref={article}
      onClickCapture={(e) => {
        // Keep checkpoint links in this reader. Modifier-click still opens a
        // normal full-page lesson, just like any other curriculum link.
        if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.button !== 0) return;
        const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="/learn/"]');
        const key = link?.pathname.slice(7);
        if (!key || find(key)?.item.kind !== 'lesson') return;
        e.preventDefault();
        e.stopPropagation();
        if (key === lessonKey) e.currentTarget.parentElement?.scrollTo(0, 0);
        else change(key);
      }}
    >
      <ReadingBar
        lessonKey={lessonKey}
        chapter={lesson.title}
        back={lessonKey !== primary ? () => change(primary) : undefined}
      />
      <h1>{lesson.title}</h1>
      <Markdown authored text={lesson.body} />
      {error && <p role="alert">{error}</p>}
      <div className="lesson-footer">
        {completed ? (
          <span>
            <Icon name="check" size={14} /> Completed
          </span>
        ) : (
          <button
            className="btn small"
            onClick={async () => {
              try {
                await api.completeLesson(lessonKey);
                await refresh();
                note('');
              } catch (e) {
                note((e as Error).message);
              }
            }}
          >
            Mark read
          </button>
        )}
        <button className="btn small primary" onClick={back}>
          Back to drill <Icon name="right" size={14} />
        </button>
      </div>
    </article>
  );
}

export function BriefPane({
  task,
  files,
  active,
  jump,
  plan,
  review,
  leftTab,
  setLeftTab,
  sourceLinks,
  work,
  ref,
}: BriefProps) {
  const { data, find, neighbors } = useCurriculum();
  const [hints, setHints] = useState(task.hints);
  const [order, saveOrder] = useState(task.hintOrder ?? task.hints.map((_, i) => i));
  const [expanded, expand] = useState<number | null>(null);
  const activeHint = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const card = activeHint.current;
    const pane = card?.closest('.task-scroll');
    if (!card || !pane || leftTab !== 'hints') return;
    // When moving to a narrow companion window the topic list can grow
    // several lines taller. Keep the answer, not just the title, in view.
    const reveal = () => {
      if (!pane.clientHeight) return;
      const full = card.offsetHeight > pane.clientHeight;
      card.scrollIntoView({ block: full ? 'start' : 'nearest' });
    };
    reveal();
    return observePane(reveal, pane);
  }, [expanded, leftTab, work.reader.detached]);
  const [solution, setSolution] = useState<Files | null>(null);
  const [pending, wait] = useState(false);
  const [error, note] = useState('');
  // Preserve the learner's place, quiz and lab state in the drill's own
  // lesson while they look up a function in another chapter.
  const [pages, setPages] = useState<string[]>([]);
  const reading = pages.at(-1);
  const [request, receive] = useState<CourseHit>();
  const { reader } = work;
  const itemKey = task.key;
  const ctx = find(itemKey);
  const hunt = ctx?.mod.hunt?.unlockAfter === itemKey ? ctx.mod.hunt : undefined;
  const { next } = neighbors(itemKey);
  const primary = task.needs[0]?.key;
  function read(key: string) {
    setPages((previous) => [...previous.filter((k) => k === primary && k !== key), key]);
  }
  const selectedLesson = useContext(InlineLesson);
  useLayoutEffect(() => {
    if (
      !selectedLesson ||
      selectedLesson === request ||
      !primary ||
      find(selectedLesson.key)?.item.kind !== 'lesson'
    )
      return;
    work.showBrief();
    read(selectedLesson.key);
    receive(selectedLesson);
    setLeftTab('lesson');
  }, [selectedLesson, request, primary, find, work, setLeftTab]);
  function openLesson(key: string) {
    read(key);
    setLeftTab('lesson');
  }
  async function withFeedback(action: () => Promise<void>) {
    if (pending) return;
    wait(true);
    note('');
    try {
      await action();
    } catch (e) {
      note((e as Error).message);
    } finally {
      wait(false);
    }
  }
  function showHint(index?: number) {
    if (index !== undefined && order.includes(index)) {
      expand(expanded === index ? null : index);
      return;
    }
    void withFeedback(async () => {
      const next = await api.hint(itemKey, review ? task.reviewCycle : false, index);
      setHints(next.hints);
      saveOrder(next.hintOrder ?? next.hints.map((_, i) => i));
      if (index !== undefined) expand(index);
    });
  }
  const tab = (id: LeftTab) => ({
    className: 'tab' + (leftTab === id ? ' active' : ''),
    'aria-pressed': leftTab === id,
    onClick: () => (id === 'lesson' ? openLesson(reading || primary) : setLeftTab(id)),
  });
  return (
    <section className="task-left" aria-label="Drill instructions" ref={ref}>
      <div className="task-head">
        <div className="task-kicker">
          <span className="eyebrow">
            {review ? 'Review' : task.kind === 'bughunt' ? 'Bug hunt' : 'Drill'}{' '}
            {task.step !== undefined ? task.step + 1 : ''}
          </span>
          {task.status === 'passed' && (
            <span className="passed">
              <Icon name="check" size={14} /> Passed
            </span>
          )}
          <div className="spacer" />
          {ctx && (
            <span className="module-name" title={afterThis(data?.modules ?? [], ctx.mod, task.key)}>
              {ctx.mod.title}
            </span>
          )}
          {reader.detached ? (
            <button
              className="icon-btn tiny"
              onClick={reader.attach}
              title="Return to Blockfall"
              aria-label="Return brief to Blockfall"
            >
              <Icon name="attach" size={16} />
            </button>
          ) : (
            <>
              <button
                className="icon-btn tiny"
                onClick={work.popBrief}
                title="Move the brief and lesson to another screen"
                aria-label="Pop out brief"
              >
                <Icon name="detach" size={15} />
              </button>
              {!work.mobile && (
                <button
                  className="icon-btn tiny"
                  onClick={() => work.expand('brief')}
                  title={work.solo === 'brief' ? 'Restore workspace' : 'Expand brief'}
                  aria-label="Expand or restore brief"
                >
                  <Icon name={work.solo === 'brief' ? 'shrink' : 'expand'} size={15} />
                </button>
              )}
            </>
          )}
        </div>
        <h1>{task.title.replace(/^Drill:\s*/i, '')}</h1>
      </div>
      <div className="tabs" role="group" aria-label="Study tools">
        <button {...tab('brief')}>Brief</button>
        {primary && (
          <button {...tab('lesson')} title="Read and experiment alongside your code">
            Lesson
          </button>
        )}
        <button {...tab('hints')}>
          Hints{' '}
          <span className="count">
            {hints.length}/{task.hintCount}
          </span>
        </button>
        <button {...tab('solution')}>
          Solution {!task.solutionAvailable && <Icon name="lock" size={13} />}
        </button>
      </div>
      {reader.blocked && (
        <p role="alert" className="popup-blocked">
          Allow pop-ups for Blockfall to use a second display.
        </p>
      )}
      {error && (
        <p role="alert" className="popup-blocked">
          {error}
        </p>
      )}
      <SourceLinks.Provider value={sourceLinks}>
        <ReadingPane label="Brief" hidden={leftTab !== 'brief'} detached={reader.detached}>
          <DrillSteps plan={plan} visible={leftTab === 'brief' && (work.brief || reader.detached)} />
          {review && (
            <div className="callout note">
              <b>Review workspace</b>
              <p>Your code and mentor chat here are separate from the original project.</p>
              <p>
                {task.reviewOutcome === 'right'
                  ? 'Recall passed. Your result is recorded.'
                  : task.reviewOutcome === 'wrong'
                    ? 'Practise here as much as you like. Try again from memory in three days.'
                    : 'Try the first submission on your own. Using a hint or getting a mentor reply first schedules another practice in three days.'}
              </p>
              <CourseLink href="/">Back to the course</CourseLink>
            </div>
          )}

          <>
            {task.kind === 'bughunt' && !review && (
              <p className="case-intro">
                <Icon name="bug" size={16} />
                Optional case · Separate copy
              </p>
            )}
            {task.checkpoint && (
              <div className="callout note">
                <b>Earlier checkpoint</b>
                <p>
                  {task.checkpoint.reconstructed &&
                    'This step has no saved checkpoint. Files rewritten later open at their course versions. '}
                  Edits here belong to this checkpoint.{' '}
                  <CourseLink href={`/learn/${task.checkpoint.latest}`}>
                    Open your latest project →
                  </CourseLink>
                </p>
              </div>
            )}
            <Markdown authored text={task.instructions} />
            {!review && task.status === 'passed' && (
              <div className="callout tip" style={{ marginTop: 20 }}>
                <div className="callout-title">{task.kind === 'bughunt' ? 'Case solved' : 'Done'}</div>
                <p>
                  {next ? (
                    <CourseLink href={`/learn/${next.key}`}>Continue to {next.title} →</CourseLink>
                  ) : task.kind === 'bughunt' ? (
                    <CourseLink href={`/course/${ctx?.mod.stage}`}>Return to the course →</CourseLink>
                  ) : (
                    <>
                      Your final build is ready in the live preview.{' '}
                      <CourseLink href={`/course/${ctx?.mod.stage}`}>View my builds →</CourseLink>
                    </>
                  )}
                </p>
                {hunt && (
                  <p>
                    <CourseLink href={'/learn/' + hunt.key}>
                      {hunt.status === 'passed' ? 'Solved' : 'Optional bug hunt'} · {hunt.title} →
                    </CourseLink>
                  </p>
                )}
              </div>
            )}
          </>
        </ReadingPane>
        {pages.map((key) => (
          <ReadingPane
            lesson
            label="Lesson"
            key={key}
            detached={reader.detached}
            hidden={leftTab !== 'lesson' || key !== reading}
          >
            <Reference
              request={request}
              lessonKey={key}
              primary={primary}
              change={openLesson}
              back={() => setLeftTab('brief')}
            />
          </ReadingPane>
        ))}
        <ReadingPane label="Hints" hidden={leftTab !== 'hints'} detached={reader.detached}>
          {task.needs.length > 0 && (
            <div className="hint-lessons">
              <strong>Review beside your code</strong>
              {task.needs.map((item) => (
                <button key={item.key} onClick={() => openLesson(item.key)}>
                  <Icon name="book" size={15} />
                  {item.title}
                </button>
              ))}
            </div>
          )}
          {task.hintTitles ? (
            <div className="hint-choices">
              <p>Which part is giving you trouble? Open just that hint and try the change in your code.</p>
              {task.hintTitles.map((title, index) => {
                const at = order.indexOf(index);
                const open = expanded === index && at >= 0;
                return (
                  <div className="hint-card" key={index} ref={open ? activeHint : undefined}>
                    <button
                      className="hint-name"
                      aria-expanded={open}
                      disabled={pending}
                      aria-label={title}
                      onClick={() => showHint(index)}
                      data-hint={open ? index + 1 : undefined}
                    >
                      <span>{title}</span>
                      {at >= 0 && (
                        <span className="hint-seen" title="Opened before" aria-label="Opened before">
                          <Icon name="check" size={13} />
                        </span>
                      )}
                      <Icon name={open ? 'up' : 'down'} size={15} />
                    </button>
                    {open && <Markdown authored text={hints[at]} />}
                  </div>
                );
              })}
            </div>
          ) : (
            <>
              <p>Start with one hint. Try it in your code before asking for the next.</p>
              {hints.map((h, i) => (
                <div className="hint-card" key={i}>
                  <div className="n">Hint {i + 1}</div>
                  <Markdown authored text={h} />
                </div>
              ))}
              {hints.length < task.hintCount ? (
                <button className="btn" disabled={pending} onClick={() => showHint()}>
                  Show hint {hints.length + 1} of {task.hintCount}
                </button>
              ) : (
                <div className="empty">No more hints.</div>
              )}
            </>
          )}
        </ReadingPane>
      </SourceLinks.Provider>
      <ReadingPane label="Solution" hidden={leftTab !== 'solution'} detached={reader.detached}>
        {!task.solutionAvailable ? (
          <p style={{ color: 'var(--text-dim)' }}>
            The reference solution unlocks after you pass, or after 3 submitted attempts ({task.attempts}/3 so
            far). Try the hints first.
          </p>
        ) : !solution ? (
          <>
            <p style={{ color: 'var(--text-dim)' }}>
              {task.status === 'passed'
                ? 'The reference takes one approach. Compare what each function assumes and the cases your tests cover.'
                : 'Looking now is OK — but try to rebuild it yourself afterwards without peeking.'}
            </p>
            <button
              className="btn"
              disabled={pending}
              onClick={() =>
                withFeedback(async () =>
                  setSolution((await api.solution(itemKey, review ? task.reviewCycle : false)).files),
                )
              }
            >
              Reveal solution
            </button>
          </>
        ) : (
          <SolutionReview {...{ task, solution, files, active, jump }} />
        )}
      </ReadingPane>
      {work.mobile && !reader.detached && (
        <button className="btn small primary start-coding" onClick={work.showEditor}>
          Open editor <Icon name="right" />
        </button>
      )}
    </section>
  );
}
