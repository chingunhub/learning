import { CourseLink } from './CourseLink';
import { observePane } from './observePane';
import { useEffect, useRef, useState } from 'react';
import { api, type LessonData } from '../api';
import { useCurriculum } from '../App';
import { Icon } from './Icon';
import { askTutor } from './tutorEvents';
import { cleanTitle } from './Sidebar';
import { useMarks, toggleMark, useReadingPlace } from './readingPlace';
import { seekHeading } from './readingLinks';
import { Markdown } from './Markdown';
import { navigate } from '../router';

/** Use the rendered headings so punctuation and inline code match the page. */
export function ReadingBar({
  lessonKey,
  chapter,
  back,
}: {
  lessonKey: string;
  chapter: string;
  back?: () => void;
}) {
  const bar = useRef<HTMLElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const [headings, setHeadings] = useState<HTMLElement[]>([]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const page = bar.current!.parentElement!;
    const scroller = page.closest('.task-scroll, .main');
    if (!scroller) return;
    const heads = Array.from(page.querySelectorAll<HTMLElement>('h1, .prose > h2'));
    setHeadings(heads);
    function read() {
      if (!scroller?.clientHeight) return;
      const end = scroller.scrollHeight - scroller.clientHeight;
      const ratio = end > 0 ? scroller.scrollTop / end : 1;
      if (line.current) line.current.style.transform = `scaleX(${ratio})`;
      const at = scroller.getBoundingClientRect().top + scroller.clientHeight * 0.28;
      let current = 0;
      for (let i = 1; i < heads.length && heads[i].getBoundingClientRect().top < at; i++) current = i;
      setIndex(current);
    }
    read();
    scroller.addEventListener('scroll', read, { passive: true });
    const stop = observePane(read, page, scroller);
    return () => {
      stop();
      scroller.removeEventListener('scroll', read);
    };
  }, []);

  const section = headings[index]?.textContent ?? chapter;
  const saved = useMarks().some((mark) => mark.key === lessonKey && mark.section === index);
  function ask() {
    const selection = bar.current?.ownerDocument.getSelection();
    const selected =
      selection?.anchorNode &&
      selection.focusNode &&
      bar.current?.parentElement?.contains(selection.anchorNode) &&
      bar.current?.parentElement?.contains(selection.focusNode) &&
      !selection.isCollapsed
        ? selection.toString().trim().slice(0, 900)
        : '';
    askTutor(
      selected
        ? `I’m reading “${section}”. Could you walk me through this part with a small example?\n\n${selected}`
        : `Can you help me understand “${section}”? Let me predict what happens in a small example first.`,
    );
  }
  return (
    <nav className="reading-bar" ref={bar} aria-label="Lesson sections" data-section={section}>
      {back && (
        <button
          type="button"
          className="icon-btn tiny"
          onClick={back}
          aria-label="Back to current lesson"
          title="Back to this drill’s lesson"
        >
          <Icon name="left" size={16} />
        </button>
      )}
      <label className="sections" title="Jump to a section">
        <Icon name="book" size={15} />
        <span>{index ? section : chapter}</span>
        <Icon name="down" size={14} />
        <select
          aria-label="Jump to a section"
          value={index}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (bar.current?.parentElement) seekHeading(bar.current.parentElement, n);
          }}
        >
          {headings.map((h, i) => (
            <option key={i} value={i}>
              {i ? h.textContent : 'Introduction'}
            </option>
          ))}
        </select>
      </label>
      <button
        className="icon-btn section-mark"
        type="button"
        aria-label="Save this section"
        aria-pressed={saved}
        title={saved ? 'Remove this bookmark' : 'Save this section in the course outline'}
        onClick={() =>
          toggleMark({ key: lessonKey, section: index, heading: index ? section : 'Introduction' })
        }
      >
        <Icon name="bookmark" size={16} />
      </button>
      <button
        className="icon-btn"
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={ask}
        title="Ask about the current section or selected text"
        aria-label="Ask mentor about this section"
      >
        <Icon name="chat" size={15} />
        <span>Ask mentor</span>
      </button>
      <span ref={line} className="read-line" aria-hidden="true" />
    </nav>
  );
}

export function LessonView({ itemKey }: { itemKey: string }) {
  const [lesson, setLesson] = useState<LessonData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const { find, neighbors, refresh, data } = useCurriculum();
  const top = useRef<HTMLElement>(null);
  useReadingPlace(top, itemKey, !!lesson && !lesson.done);
  useEffect(() => {
    let active = true;
    setError(null);
    api.item<LessonData>(itemKey).then(
      (data) => {
        if (active) setLesson(data);
      },
      (err: Error) => {
        if (active) setError(err.message);
      },
    );
    top.current?.closest('.task-scroll, .main')?.scrollTo(0, 0);
    return () => {
      active = false;
    };
  }, [itemKey, loadAttempt]);
  useEffect(() => {
    if (!lesson || !top.current) return;
    const page = top.current;
    let dispose: (() => void) | undefined;
    const jump = () => {
      if (location.pathname !== '/learn/' + itemKey) return;
      const hit = /^#section-(\d+)$/.exec(location.hash);
      dispose?.();
      dispose = seekHeading(page, hit ? Number(hit[1]) : 0);
    };
    window.addEventListener('blockfall:anchor', jump);
    if (location.hash) jump();
    return () => {
      dispose?.();
      window.removeEventListener('blockfall:anchor', jump);
    };
  }, [itemKey, lesson]);
  const ctx = find(itemKey);
  const { prev, next } = neighbors(itemKey);
  const chapter =
    (data?.modules.filter((m) => m.stage === ctx?.mod.stage).findIndex((m) => m.id === ctx?.mod.id) ?? -1) +
    1;

  async function finish() {
    setFinishing(true);
    setError(null);
    try {
      await api.completeLesson(itemKey);
      await refresh();
      if (next) await navigate(`/learn/${next.key}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setFinishing(false);
    }
  }

  return (
    <article className="lesson-page" data-lesson={itemKey} ref={top}>
      {!lesson && !error && <p className="page-loading">Loading lesson…</p>}
      {error && !lesson && (
        <div className="callout caution" role="alert">
          {error}{' '}
          <button className="btn" onClick={() => setLoadAttempt((n) => n + 1)}>
            Retry
          </button>
        </div>
      )}
      {lesson && (
        <>
          <ReadingBar
            lessonKey={itemKey}
            chapter={`${String(chapter).padStart(2, '0')} · ${ctx?.mod.title ?? ''}`}
          />
          <h1>{lesson.title}</h1>
          <div className="lesson-meta">
            {lesson.minutes ?? 10} min read
            {lesson.done && (
              <span>
                <Icon name="check" size={14} /> Completed
              </span>
            )}
          </div>
          <Markdown authored text={lesson.body} />
          {error && <p role="alert">{error}</p>}
          <div className="lesson-footer">
            {prev ? (
              <CourseLink className="btn" href={`/learn/${prev.key}`}>
                <Icon name="left" size={16} /> {cleanTitle(prev.title)}
              </CourseLink>
            ) : (
              <span />
            )}
            <button className="btn primary" onClick={finish} disabled={finishing}>
              {next ? (
                <>
                  {next.kind === 'lesson' ? 'Next' : 'Open drill'} · {cleanTitle(next.title)}{' '}
                  <Icon name="right" size={16} />
                </>
              ) : (
                'Mark complete'
              )}
            </button>
          </div>
        </>
      )}
    </article>
  );
}
