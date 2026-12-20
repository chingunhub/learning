import { CourseLink } from './components/CourseLink';
import { reviewKey } from '../../shared/review-key';
import { rememberRun, switchRun, runId } from './learningRun';
import { lazy, createContext, startTransition, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, type CurriculumData, type ItemSummary, type ModuleSummary } from './api';
import { usePath } from './router';
import { findTerm, InlineLesson, useInlineLesson } from './components/readingLinks';
import { Icon } from './components/Icon';
import { AppMenu } from './components/AppMenu';
import { isBoolean, useMedia, usePreference } from './components/preferences';
import { OutlineDrawer, Sidebar, cleanTitle } from './components/Sidebar';
import { Home } from './components/Home';
import { Feature } from './components/Feature';
import { stageProgress } from './components/moduleProgress';
import { t } from './i18n';
import { Splitter, usePaneSize } from './components/Splitter';
import { UpdateNotice } from './components/UpdateNotice';
import { Tutor } from './components/Tutor';
import { type MentorItem } from './components/MentorPanel';

const LessonView = lazy(() => import('./components/LessonView').then((m) => ({ default: m.LessonView })));
const TaskView = lazy(() => import('./components/TaskView').then((m) => ({ default: m.TaskView })));

interface ReviewTopic {
  key: string;
  cycle?: string;
}
interface Ctx {
  reviewTopic: (topic: ReviewTopic | null) => void;
  data: CurriculumData | null;
  refresh: () => Promise<void>;
  find: (key: string) => { mod: ModuleSummary; item: ItemSummary; index: number } | null;
  neighbors: (key: string) => { prev?: ItemSummary; next?: ItemSummary };
}
export const CurriculumContext = createContext<Ctx>(null!);
export const useCurriculum = () => useContext(CurriculumContext);

function useTheme() {
  const [theme, setTheme] = useState<string>(() => {
    try {
      return localStorage.getItem('forge-theme') ?? 'auto';
    } catch {
      return 'auto';
    }
  });
  useEffect(() => {
    if (theme === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('forge-theme', theme);
    } catch {
      /* ignore */
    }
  }, [theme]);
  const next = () => setTheme((t) => (t === 'auto' ? 'dark' : t === 'dark' ? 'light' : 'auto'));
  return { theme, next };
}

export function App() {
  const [data, setData] = useState<CurriculumData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const path = usePath();
  const library = /^\/course\/(\d+)$/.exec(path);
  const home = path === '/' || path === '' || !!library;
  const onTask = /^\/(?:learn|review)\/m\d\d\/(?!l\d)/.test(path);
  const [readingNav, setReadingNav] = usePreference('blockfall-reading-outline', true, isBoolean);
  const [drawer, setDrawer] = useState(false);
  const [term, searchFor] = useState('');
  const wide = useMedia('(min-width: 1060px)');
  const canPin = wide && !onTask && path.startsWith('/learn/');
  const pinned = canPin && readingNav;
  const openSearch = () => {
    if (pinned) {
      const input = document.querySelector<HTMLInputElement>('.sidebar input');
      input?.focus();
      input?.select();
    } else {
      searchFor('');
      setDrawer(true);
    }
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        !e.defaultPrevented &&
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === 'k' &&
        !document.querySelector('dialog[open]')
      ) {
        e.preventDefault();
        openSearch();
      }
    };
    const word = (e: Event) => {
      if (pinned || document.querySelector('dialog[open]')) return;
      searchFor((e as CustomEvent<string>).detail.slice(0, 120));
      setDrawer(true);
    };
    window.addEventListener('keydown', key);
    window.addEventListener(findTerm, word);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener(findTerm, word);
    };
  }, [pinned]);
  useEffect(() => {
    setDrawer(false);
  }, [path, canPin]);
  useEffect(() => {
    document.querySelector('.main')?.scrollTo(0, 0);
  }, [path]);
  const { theme, next: nextTheme } = useTheme();
  const [sidebarW, setSidebarW] = usePaneSize('sidebar', { min: 200, max: 520 });
  const refresh = useCallback(async () => {
    try {
      const next = await api.curriculum();
      if (next.learningRun) rememberRun(next.learningRun.id);
      startTransition(() => {
        setData(next);
        setError(null);
      });
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh, home]);

  const [topic, reviewTopic] = useState<ReviewTopic | null>(null);
  const ctx = useMemo<Ctx>(() => {
    const flat: { mod: ModuleSummary; item: ItemSummary }[] = [];
    for (const mod of data?.modules ?? []) for (const item of mod.items) flat.push({ mod, item });
    return {
      data,
      reviewTopic,
      refresh,
      find: (key) => {
        const index = flat.findIndex((f) => f.item.key === key);
        if (index !== -1) return { ...flat[index], index };
        const mod = data?.modules.find((m) => m.hunt?.key === key);
        return mod?.hunt ? { mod, item: mod.hunt, index } : null;
      },
      neighbors: (key) => {
        // Optional cases never intercept Next. Finishing one returns to
        // the same chapter boundary as finishing its last regular drill.
        const hunt = data?.modules.find((m) => m.hunt?.key === key)?.hunt;
        const i = flat.findIndex((f) => f.item.key === (hunt?.unlockAfter ?? key));
        if (i === -1) return {};
        const neighbor = (index: number) =>
          flat[index]?.mod.stage === flat[i].mod.stage ? flat[index].item : undefined;
        return { prev: neighbor(hunt ? i : i - 1), next: neighbor(i + 1) };
      },
    };
  }, [data, refresh]);

  const progress = stageProgress(data?.modules ?? []);
  const moduleId = path.match(/^\/(?:learn|review)\/(m\d\d)\//)?.[1];
  const activeStage = data?.modules.find((mod) => mod.id === moduleId)?.stage;
  const activeProgress = progress.find((p) => p.stage.number === activeStage);
  const done = activeProgress?.done ?? progress.reduce((sum, p) => sum + p.done, 0);
  const total = activeProgress?.total ?? progress.reduce((sum, p) => sum + p.total, 0);

  let page: React.ReactNode = null;
  const m = path.match(/^\/learn\/(m\d\d)\/([^/]+)/);
  const openItem = m && data ? ctx.find(`${m[1]}/${m[2]}`) : undefined;
  let mentorItem: MentorItem | null = null;
  if (openItem) {
    const { mod, item } = openItem;
    // Forge steps share one thread per project; the server uses the same rule.
    const project = item.kind !== 'lesson' && item.workspace ? item.workspace : null;
    mentorItem = {
      key: item.key,
      kind: item.kind === 'lesson' ? 'lesson' : 'task',
      title: item.title,
      label:
        project && item.step !== undefined
          ? t('mentor.labelStep', {
              project: project
                .split('-')
                .map((p) => p[0].toUpperCase() + p.slice(1))
                .join(' '),
              n: item.step + 1,
              title: cleanTitle(item.title),
            })
          : t('mentor.labelModule', { n: mod.number, title: cleanTitle(item.title) }),
      scope: project ? `project-${project}` : item.key,
    };
  }
  const requestedLesson = useInlineLesson(
    path,
    !!(
      (openItem && openItem.item.kind !== 'lesson' && !openItem.item.locked) ||
      (path.startsWith('/review/') && topic?.cycle)
    ),
  );
  const reviewMatch = path.match(/^\/review\/(m\d\d)\/([^/]+)$/);
  if (topic && ((home && !topic.cycle) || (topic.cycle && path === '/review/' + topic.key))) {
    const source = ctx.find(topic.key)?.item;
    const key = topic.cycle ? reviewKey(topic.key, topic.cycle) : topic.key;
    if (source)
      mentorItem = {
        key,
        scope: key,
        kind: topic.cycle ? 'task' : 'lesson',
        title: source.title,
        label: (topic.cycle ? 'Review' : 'Warm-up') + ' · ' + cleanTitle(source.title),
      };
  }
  if (reviewMatch)
    page = (
      <TaskView
        key={'review:' + reviewMatch[1] + '/' + reviewMatch[2]}
        itemKey={reviewMatch[1] + '/' + reviewMatch[2]}
        review
      />
    );
  else if (home) page = <Home selected={library ? Number(library[1]) : undefined} />;
  else if (m) {
    const key = `${m[1]}/${m[2]}`;
    const found = ctx.find(key);
    if (!data) page = null;
    else if (!found) page = <div className="locked-screen">Not found.</div>;
    else if (found.item.kind === 'lesson') page = <LessonView key={key} itemKey={key} />;
    else page = <TaskView key={key} itemKey={key} />;
  } else
    page = (
      <div className="locked-screen">
        Page unavailable. <CourseLink href="/">Return to your courses</CourseLink>
      </div>
    );
  const label = openItem ? cleanTitle(openItem.item.title) : reviewMatch ? 'Review' : 'Course library';
  useEffect(() => {
    document.title = label + ' · Blockfall';
  }, [label]);

  return (
    <CurriculumContext.Provider value={ctx}>
      <div
        className={'shell' + (pinned ? ' with-sidebar' : '') + (onTask ? ' coding' : '')}
        style={{ '--sidebar-w': sidebarW ? `${sidebarW}px` : undefined } as React.CSSProperties}
      >
        <header className="topbar">
          <button
            className="icon-btn outline-open"
            title="Course outline"
            aria-label="Toggle course outline"
            aria-expanded={pinned || drawer}
            onClick={() => {
              searchFor('');
              canPin ? setReadingNav(!pinned) : setDrawer(!drawer);
            }}
          >
            <Icon name="outline" size={19} />
          </button>
          <CourseLink href="/" className="brand" title="Course library">
            <img src="/blockfall.svg" alt="" />
            Blockfall
          </CourseLink>
          {activeProgress && (
            <div className="active-course">
              <span aria-hidden="true">/</span>
              <button onClick={openSearch}>{activeProgress.stage.name}</button>
              {onTask && (
                <>
                  <span aria-hidden="true">/</span>
                  <b title={label}>{label}</b>
                </>
              )}
            </div>
          )}
          <div className="spacer" />
          <UpdateNotice />
          {activeProgress && (
            <span className="progress-pill" title={`${done} of ${total} lessons and drills completed`}>
              <progress value={done} max={total} aria-label="Completed lessons and drills" />
              {done} / {total}
            </span>
          )}
          <button
            className="icon-btn find-btn"
            title="Find a lesson or drill · Ctrl + K"
            aria-label={activeProgress ? 'Search courses' : undefined}
            aria-keyshortcuts="Control+k Meta+k"
            onClick={openSearch}
          >
            <Icon name="search" size={17} />
            {!activeProgress && (
              <>
                <span>Search</span>
                <kbd aria-hidden="true">Ctrl K</kbd>
              </>
            )}
          </button>
          <Tutor item={mentorItem} workbench={onTask} library={home} />
          <AppMenu theme={theme} cycle={nextTheme} />
        </header>
        {pinned && (
          <aside aria-label="Course navigation" className="sidebar-region">
            <Sidebar path={path} />
            <Splitter
              className="sidebar-splitter"
              axis="x"
              label="Resize sidebar"
              onDrag={(x) => setSidebarW(x)}
              onReset={() => setSidebarW(null)}
            />
          </aside>
        )}
        {drawer && <OutlineDrawer initialFilter={term} close={() => setDrawer(false)} path={path} />}
        <main className="main" id="main">
          {error && (
            <div className="locked-screen">
              <h2>Couldn’t open Blockfall</h2>
              <p>{error}</p>
              <button className="btn" onClick={() => void refresh()}>
                Try again
              </button>
              {runId !== 'main' && (
                <button className="btn" onClick={() => switchRun('main')}>
                  Open original run
                </button>
              )}
            </div>
          )}
          {data?.progressRecovery && (
            <div className="callout caution" role="status">
              {data.progressRecovery}
            </div>
          )}
          <InlineLesson value={requestedLesson}>
            <Feature name={onTask ? 'editor' : home ? 'library' : 'lesson'} key={home ? 'home' : path}>
              {page ??
                (!data && !error ? (
                  <div className="page-loading" role="status">
                    Opening Blockfall…
                  </div>
                ) : null)}
            </Feature>
          </InlineLesson>
        </main>
      </div>
    </CurriculumContext.Provider>
  );
}
