import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, type CurriculumData, type ItemSummary, type ModuleSummary } from './api';
import { usePath, onLinkClick } from './router';
import { Sidebar } from './components/Sidebar';
import { Home } from './components/Home';
import { LessonView } from './components/LessonView';
import { TaskView } from './components/TaskView';
import { stageProgress } from './components/moduleProgress';
import { t } from './i18n';
import { Splitter, usePaneSize } from './components/Splitter';
import { UpdateNotice } from './components/UpdateNotice';
import { MentorPanel, type MentorItem } from './components/MentorPanel';

interface Ctx {
  data: CurriculumData | null;
  refresh: () => Promise<void>;
  find: (key: string) => { mod: ModuleSummary; item: ItemSummary; index: number } | null;
  neighbors: (key: string) => { prev?: ItemSummary; next?: ItemSummary };
}
export const CurriculumContext = createContext<Ctx>(null!);
export const useCurriculum = () => useContext(CurriculumContext);

/** Each part of the course gets a colour from the game's palette. */
const PART_COLORS = ['#f2a65a', '#5aa9e6', '#7bd389', '#f06c9b', '#b388eb'];
export function partColor(part: string) {
  const n = ['I', 'II', 'III', 'IV', 'V'].indexOf(part.match(/^Part ([IV]+)/)?.[1] ?? '');
  return n === -1 ? 'var(--forge)' : PART_COLORS[n];
}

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
  const onTask = /^\/(?:learn|review)\/m\d\d\/(?!l\d)/.test(path);
  const [collapsedPref, setCollapsed] = useState<boolean | null>(null);
  // Tasks need the width: collapse the curriculum there unless the user opened it.
  const collapsed = collapsedPref ?? onTask;
  useEffect(() => setCollapsed(null), [onTask]);
  const { theme, next: nextTheme } = useTheme();
  const [sidebarW, setSidebarW] = usePaneSize('sidebar', { min: 200, max: 520 });
  const [mentorW, setMentorW] = usePaneSize('mentor', { min: 320, max: 900 });
  // The drawer stays open across items and visits until the learner closes it.
  const [mentorOpen, setMentorOpenState] = useState(() => {
    try {
      return localStorage.getItem('forge-mentor-open') === '1';
    } catch {
      return false;
    }
  });
  const setMentorOpen = (open: boolean) => {
    setMentorOpenState(open);
    try {
      localStorage.setItem('forge-mentor-open', open ? '1' : '0');
    } catch {
      /* not remembered */
    }
  };

  const refresh = useCallback(async () => {
    try {
      const next = await api.curriculum();
      setData(next);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);

  const ctx = useMemo<Ctx>(() => {
    const flat: { mod: ModuleSummary; item: ItemSummary }[] = [];
    for (const mod of data?.modules ?? []) for (const item of mod.items) flat.push({ mod, item });
    return {
      data,
      refresh,
      find: (key) => {
        const index = flat.findIndex((f) => f.item.key === key);
        return index === -1 ? null : { ...flat[index], index };
      },
      neighbors: (key) => {
        const i = flat.findIndex((f) => f.item.key === key);
        return { prev: flat[i - 1]?.item, next: flat[i + 1]?.item };
      },
    };
  }, [data, refresh]);

  const progress = stageProgress(data?.modules ?? []);
  const { done, total } = progress.find((p) => p.done < p.total) ?? progress[progress.length - 1];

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
              project: project[0].toUpperCase() + project.slice(1),
              n: item.step + 1,
              title: item.title,
            })
          : t('mentor.labelModule', { n: mod.number, title: item.title }),
      scope: project ? `project-${project}` : item.key,
    };
  }
  const reviewMatch = path.match(/^\/review\/(m\d\d)\/([^/]+)$/);
  if (reviewMatch) page = <TaskView key={'review:' + reviewMatch[1] + '/' + reviewMatch[2]} itemKey={reviewMatch[1] + '/' + reviewMatch[2]} review />;
  else if (path === '/' || path === '') page = <Home />;
  else if (m) {
    const key = `${m[1]}/${m[2]}`;
    const found = ctx.find(key);
    if (!data) page = null;
    else if (!found) page = <div className="locked-screen">Not found.</div>;
    else if (found.item.kind === 'lesson') page = <LessonView key={key} itemKey={key} />;
    else page = <TaskView key={key} itemKey={key} />;
  }

  return (
    <CurriculumContext.Provider value={ctx}>
      <div
        className={
          'shell' +
          (collapsed ? ' collapsed' : '') +
          (collapsedPref === false ? ' mobile-open' : '') +
          (mentorOpen ? ' mentor-open' : '')
        }
        style={
          {
            '--sidebar-w': sidebarW ? `${sidebarW}px` : undefined,
            '--mentor-w': mentorW ? `${mentorW}px` : undefined,
          } as React.CSSProperties
        }
      >
        <header className="topbar">
          <button
            className="icon-btn"
            title="Toggle sidebar"
            onClick={() =>
              setCollapsed(window.matchMedia('(max-width: 900px)').matches ? collapsedPref === false : !collapsed)
            }
          >
            ☰
          </button>
          <a href="/" className="brand" onClick={onLinkClick}>
            <img src="/blockfall.svg" alt="" />
            Blockfall
          </a>
          <div className="spacer" />
          <UpdateNotice />
          <button
            className="icon-btn"
            title="Stop the Blockfall server"
            onClick={async () => {
              if (!confirm('Stop the Blockfall server? Your progress is saved. Start it again with "npm run app".')) return;
              await fetch('/api/shutdown', { method: 'POST' });
              document.body.innerHTML =
                '<p style="font-family:system-ui;padding:40px">Blockfall server stopped. You can close this window.</p>';
            }}
          >
            ⏻
          </button>
          {data && (
            <div className="progress-pill" title={`${done} of ${total} lessons and drills done`}>
              <div className="progress-bar">
                <div style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
              </div>
              {done}/{total}
            </div>
          )}
          <button
            className={'icon-btn mentor-btn' + (mentorOpen ? ' active' : '')}
            onClick={() => setMentorOpen(!mentorOpen)}
            title={t('mentor.buttonTitle')}
            aria-pressed={mentorOpen}
          >
            {t('mentor.button')}
          </button>
          <button className="icon-btn" onClick={nextTheme} title="Theme: auto → dark → light">
            {theme === 'auto' ? '◐' : theme === 'dark' ? '☾' : '☀'}
          </button>
        </header>
        <Sidebar path={path} />
        <Splitter
          className="sidebar-splitter"
          axis="x"
          label="Resize sidebar"
          onDrag={(x) => setSidebarW(x)}
          onReset={() => setSidebarW(null)}
        />
        <main className="main">
          {error && (
            <div className="locked-screen">
              <h2>Can't reach the Blockfall server</h2>
              <p>{error}</p>
            </div>
          )}
          {data?.progressRecovery && <div className="callout caution" role="status">{data.progressRecovery}</div>}
          {page}
        </main>
        {mentorOpen && (
          <>
            <Splitter
              className="mentor-splitter"
              axis="x"
              label="Resize mentor"
              onDrag={(x) => setMentorW(window.innerWidth - x)}
              onReset={() => setMentorW(null)}
            />
            <MentorPanel item={mentorItem} onClose={() => setMentorOpen(false)} />
          </>
        )}
      </div>
    </CurriculumContext.Provider>
  );
}
