import { CourseLink } from './CourseLink';
import { useEffect, useRef, useState } from 'react';
import { useCurriculum } from '../App';
import type { ItemSummary, ModuleSummary } from '../api';
import { onLinkClick } from '../router';
import { isDone, stageProgress } from './moduleProgress';
import { useMarks } from './readingPlace';
import { CourseSearch, Matches } from './CourseSearch';
import { Icon } from './Icon';

export function KindIcon({ item }: { item: ItemSummary }) {
  const state = isDone(item) ? 'done' : item.locked ? 'locked' : item.kind === 'lesson' ? 'lesson' : 'drill';
  return (
    <span className={'kind-icon ' + state} aria-label={state}>
      <Icon
        name={
          state === 'done'
            ? 'check'
            : state === 'locked'
              ? 'lock'
              : state === 'lesson'
                ? 'book'
                : item.kind === 'bughunt'
                  ? 'bug'
                  : 'code'
        }
        size={15}
      />
    </span>
  );
}

export function Ring({ value, size = 18 }: { value: number; size?: number }) {
  const r = size / 2 - 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="ring">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth="2.5" />
      {value > 0 && (
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={value === 1 ? 'var(--ok)' : 'var(--forge)'}
          strokeWidth="2.5"
          strokeDasharray={`${c * value} ${c}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      )}
    </svg>
  );
}
export function cleanTitle(title: string) {
  const text = title.replace(/^(?:drill|extra|juice):\s*/i, '');
  return text[0]?.toUpperCase() + text.slice(1);
}

function Entry({ item, path, close }: { item: ItemSummary; path: string; close?: () => void }) {
  const href = '/learn/' + item.key;
  return (
    <CourseLink
      href={href}
      onClick={(e) => {
        onLinkClick(e);
        if (e.defaultPrevented) close?.();
      }}
      aria-current={path === href ? 'page' : undefined}
      className={item.locked ? 'locked' : ''}
    >
      <KindIcon item={item} />
      <span>
        {item.kind === 'bughunt' ? 'Bug hunt · ' : ''}
        {cleanTitle(item.title)}
      </span>
    </CourseLink>
  );
}

function ModuleBlock({
  mod,
  path,
  index,
  expanded,
  close,
}: {
  mod: ModuleSummary;
  path: string;
  index: number;
  expanded: boolean;
  close?: () => void;
}) {
  const [open, setOpen] = useState(expanded);
  useEffect(() => {
    if (expanded) setOpen(true);
  }, [expanded]);
  const done = mod.items.filter(isDone).length;
  return (
    <div className="mod">
      <button
        className="mod-head"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        title={`${done} of ${mod.items.length} completed`}
      >
        <span className="mod-num">{String(index + 1).padStart(2, '0')}</span>
        <span>{mod.title}</span>
        <Ring value={done / mod.items.length} />
        <Icon name={open ? 'down' : 'next'} size={14} />
      </button>
      {open && (
        <div className="mod-items">
          {entries(mod).map((item) => (
            <Entry key={item.key} item={item} path={path} close={close} />
          ))}
        </div>
      )}
    </div>
  );
}

const entries = (m: ModuleSummary) => (m.hunt ? [...m.items, m.hunt] : m.items);
export function Sidebar({
  path,
  close,
  initialFilter = '',
}: {
  path: string;
  close?: () => void;
  initialFilter?: string;
}) {
  const { data, find } = useCurriculum();
  const [showMarks, show] = useState(false);
  const marks = useMarks().filter((m) => find(m.key)?.item.kind === 'lesson');
  const modules = data?.modules ?? [];
  const courses = stageProgress(modules).filter((course) => course.total > 0);
  const active = modules.find((m) => path.includes('/' + m.id + '/'));
  const recent = modules.find((m) => entries(m).some((i) => i.key === data?.lastVisited));
  const [stage, setStage] = useState(active?.stage ?? recent?.stage ?? 1);
  const [filter, setFilter] = useState(initialFilter);
  const course = courses.find((c) => c.stage.number === stage) ?? courses[0];
  const body = useRef<HTMLDivElement>(null);
  const query = useRef<HTMLInputElement>(null);
  const searchTerm = filter.trim();
  const saved = !!marks.length && showMarks && !searchTerm;
  useEffect(() => {
    const container = body.current;
    if (!container) return;
    container.removeAttribute('data-pick');
    container.scrollTop = 0;
    const observer = new MutationObserver(() => {
      if (container.dataset.pick !== searchTerm) return;
      const hit = container.querySelector('a');
      if (hit) {
        container.removeAttribute('data-pick');
        hit.click();
      }
    });
    if (searchTerm) observer.observe(container, { childList: true });
    return () => observer.disconnect();
  }, [searchTerm, saved]);
  const inDrill =
    !!active &&
    path.startsWith('/learn/') &&
    !active.items.some((i) => i.kind === 'lesson' && path === '/learn/' + i.key) &&
    !entries(active).find((i) => path === '/learn/' + i.key)?.locked;

  useEffect(() => {
    if (active) setStage(active.stage);
  }, [active?.id]);
  useEffect(() => {
    if (initialFilter) query.current?.select();
  }, [initialFilter]);
  useEffect(() => {
    if (filter || saved) return;
    body.current?.querySelector('[aria-current=page]')?.scrollIntoView({ block: 'nearest' });
  }, [path, filter, stage, saved]);
  if (!data || !course) return null;
  const here = modules.filter((m) => m.stage === course.stage.number);

  return (
    <nav className="sidebar" aria-label="Course outline">
      <div className="sidebar-head">
        <div className="outline-query">
          <Icon name="search" size={16} />
          <input
            ref={query}
            value={filter}
            aria-label="Find a lesson or drill"
            placeholder={marks.length ? 'Find a lesson' : 'Lesson, drill or function'}
            maxLength={120}
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => {
              show(false);
              setFilter(e.target.value);
            }}
            autoFocus={!!close}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && saved) {
                show(false);
                e.preventDefault();
              }
              if (e.key === 'Enter' && saved) {
                body.current?.querySelector('a')?.click();
                return;
              }
              if (e.key === 'Escape' && filter) {
                setFilter('');
                e.preventDefault();
              }
              if (e.key === 'Enter' && searchTerm) {
                const hit = body.current?.querySelector('a');
                if (hit) hit.click();
                else body.current?.setAttribute('data-pick', searchTerm);
              }
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                body.current?.querySelector('a')?.focus();
              }
            }}
          />
          {filter && (
            <button
              className="icon-btn tiny"
              onClick={() => {
                setFilter('');
                query.current?.focus();
              }}
              aria-label="Clear search"
            >
              <Icon name="close" size={14} />
            </button>
          )}
        </div>
        {!!marks.length && (
          <button
            className="icon-btn section-mark"
            aria-label="Saved sections"
            aria-pressed={saved}
            title={saved ? 'Return to the course outline' : 'Saved sections · ' + marks.length}
            onClick={() => {
              setFilter('');
              show(!saved);
            }}
          >
            <Icon name="bookmark" size={16} />
          </button>
        )}
        {close && (
          <button aria-label="Close outline" className="icon-btn" onClick={close}>
            <Icon name="close" />
          </button>
        )}
      </div>
      {!searchTerm && !saved && (
        <div className="course-select">
          <span className="eyebrow">{course.stage.bonus ? 'Optional bonus' : 'Course'}</span>
          <select aria-label="Select course" value={stage} onChange={(e) => setStage(Number(e.target.value))}>
            {courses.map(({ stage }) => (
              <option key={stage.number} value={stage.number}>
                {stage.bonus ? 'Bonus · ' : ''}{stage.name}
              </option>
            ))}
          </select>
          <Icon name="down" size={16} />
          <div className="course-meter">
            <progress max={course.total} value={course.done} aria-label="Course progress" />
            <small>
              {course.done} / {course.total}
            </small>
          </div>
        </div>
      )}
      <div
        className="sidebar-body"
        ref={body}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
          const rows = [...body.current!.querySelectorAll<HTMLElement>('a, button')];
          const next = rows.indexOf(e.target as HTMLElement) + (e.key === 'ArrowDown' ? 1 : -1);
          (rows[next] ?? query.current)?.focus();
          e.preventDefault();
        }}
      >
        {saved ? (
          <>
            <div className="find-note">
              <strong>Saved sections · {marks.length}</strong>
              <button type="button" className="back-to-outline" onClick={() => show(false)}>
                All courses
              </button>
            </div>
            <Matches saved hits={marks} inDrill={inDrill} close={close ?? (() => show(false))} />
          </>
        ) : searchTerm ? (
          <CourseSearch
            key={searchTerm}
            query={searchTerm}
            stage={active?.stage}
            inDrill={inDrill}
            close={close ?? (() => setFilter(''))}
          />
        ) : (
          here.map((m, n) => (
            <ModuleBlock
              key={m.id}
              mod={m}
              index={n}
              path={path}
              close={close}
              expanded={
                active?.stage === stage
                  ? m.id === active.id
                  : course.open?.key.startsWith(m.id + '/') || false
              }
            />
          ))
        )}
      </div>
      <CourseLink
        className="to-library"
        href="/"
        onClick={(e) => {
          onLinkClick(e);
          if (e.defaultPrevented) close?.();
        }}
      >
        <Icon name="left" size={15} /> Course library
      </CourseLink>
    </nav>
  );
}

export function OutlineDrawer({
  path,
  close,
  initialFilter,
}: {
  path: string;
  close: () => void;
  initialFilter: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const root = dialog.current!;
    root.showModal();
    root.querySelector('input')?.focus();
    return () => root.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="outline-drawer"
      aria-label="Browse courses"
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <Sidebar path={path} initialFilter={initialFilter} close={close} />
    </dialog>
  );
}
