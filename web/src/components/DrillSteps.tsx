import { useLayoutEffect, useRef, useState } from 'react';
import type { DrillPart } from '../../../shared/drill-part';
import { usePreference } from './preferences';
import { Icon } from './Icon';
import '../styles/steps.css';

type Progress = { at: number; checked: number[] };
const initial: Progress = { at: -1, checked: [] };
const valid = (data: unknown): data is Progress => {
  const s = data as Progress;
  return !!s && Number.isInteger(s.at) && Array.isArray(s.checked) && s.checked.every(Number.isInteger);
};

export function useSteps(key: string | null, parts: DrillPart[] = [], onVisit: (part: DrillPart) => void) {
  // Every review is a new attempt. Only persist the original drill's notes.
  const [progress, update] = usePreference(key === null ? null : 'blockfall:parts:' + key, initial, valid);
  const [request, seek] = useState(0);
  const at = parts[progress.at] ? progress.at : -1;
  const checked = new Set(progress.checked.filter((n) => !!parts[n]));
  function mark(i: number) {
    const copy = new Set(checked);
    if (copy.has(i)) copy.delete(i);
    else copy.add(i);
    update({ at, checked: [...copy] });
  }
  function visit(index: number) {
    update({ at: index, checked: [...checked] });
    seek((n) => n + 1);
    if (parts[index]) onVisit(parts[index]);
  }
  function next() {
    for (let i = 1; i <= parts.length; i++) {
      const index = (i + at) % parts.length;
      if (!checked.has(index) && (index !== at || at === -1)) return visit(index);
    }
    if (parts.length) visit((at + 1) % parts.length);
  }
  return { parts, at, request, checked, next, mark, visit, restored: progress.at };
}

export type StepPlan = ReturnType<typeof useSteps>;

/** The ticks are personal notes. Moving around a long brief has no effect
 * on the grade. A popup and the original tab share a single copy. */
export function DrillSteps({ plan, visible }: { plan: StepPlan; visible: boolean }) {
  const { parts, at, checked, mark, request, visit, next } = plan;
  const [open, show] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const arrived = useRef(-1);
  useLayoutEffect(() => {
    show(false);
  }, [request]);
  useLayoutEffect(() => {
    if (!visible || !parts.length || !box.current) return;
    const head = box.current;
    const pane = head.closest<HTMLElement>('.task-scroll')!;
    if (open) {
      const row = head.querySelector<HTMLElement>('[aria-current=step]');
      if (row) row.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (arrived.current === request) return;
    const view = pane.ownerDocument.defaultView!;
    const frame = view.requestAnimationFrame(() => {
      if (!pane.clientHeight) return;
      arrived.current = request;
      const headings = pane.querySelectorAll<HTMLElement>('.prose > h3');
      if (at < 0 || !headings[at]) {
        if (request) pane.scrollTop = 0;
        return;
      }
      pane.scrollTop +=
        headings[at].getBoundingClientRect().top - pane.getBoundingClientRect().top - head.offsetHeight - 10;
    });
    return () => view.cancelAnimationFrame(frame);
  }, [at, visible, request, open, parts]);
  if (!parts.length) return null;
  function choose(index: number) {
    show(false);
    visit(index);
  }
  const current = parts[at];
  function tick(index: number) {
    return (
      <input
        type="checkbox"
        checked={checked.has(index)}
        aria-label={'Done · ' + parts[index].title}
        title="Keep track for yourself. Only Submit records a grade."
        onChange={() => mark(index)}
      />
    );
  }
  return (
    <div
      className="drill-steps"
      ref={box}
      data-index={at}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          e.stopPropagation();
          show(false);
          toggle.current?.focus();
        }
      }}
    >
      <div className="part-bar">
        {!open && current && tick(at)}
        <h2 className="part-heading">
          <button
            type="button"
            className="part-current"
            aria-expanded={open}
            aria-description="Drill steps. Jump to a step in the brief and open its file."
            title={current?.title ?? 'Jump to a step in the brief and open its file'}
            ref={toggle}
            onClick={() => show(!open)}
          >
            {(!current || open) && <Icon name="outline" size={15} />}
            <strong>{!open && current ? at + 1 + '. ' + current.title : 'Drill steps'}</strong>
            <span title={checked.size + ' of ' + parts.length + ' marked done'}>
              {checked.size}/{parts.length}
            </span>
            <Icon name={open ? 'up' : 'down'} size={14} />
          </button>
        </h2>
        <button
          type="button"
          className="part-next"
          aria-label="Next drill step"
          title="Go to the next edit · Ctrl + ."
          onClick={() => {
            show(false);
            next();
          }}
        >
          <Icon name="next" size={16} />
        </button>
      </div>
      {open && (
        <div className="part-list">
          <button type="button" className="part-intro" onClick={() => choose(-1)}>
            Back to the introduction
          </button>
          {parts.map((p, i) => (
            <div key={i} data-done={checked.has(i)}>
              {tick(i)}
              <button type="button" aria-current={i === at ? 'step' : undefined} onClick={() => choose(i)}>
                <span>
                  <strong>
                    {i + 1}. {p.title}
                  </strong>
                  <code>
                    {p.file} · {p.symbol}
                  </code>
                </span>
                <Icon name="right" size={14} />
              </button>
            </div>
          ))}
          <small>Use the ticks to track your work. Submit checks your code.</small>
        </div>
      )}
    </div>
  );
}
