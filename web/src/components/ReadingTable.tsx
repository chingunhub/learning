import { observePane } from './observePane';
import { useLayoutEffect, useRef, type ReactNode } from 'react';

/** Explanatory tables can be read one record at a time in a narrow brief.
 * Keep lookups like kick offsets and scores aligned across rows instead. */
export function ReadingTable({ children }: { children?: ReactNode }) {
  const container = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const view = container.current!;
    const table = view.querySelector('table')!;
    const labels = Array.from(table.tHead?.rows[0]?.cells ?? [], (cell) => {
      cell.scope = 'col';
      return cell.textContent.trim();
    });
    const rows = Array.from(table.tBodies[0]?.rows ?? []);
    const sizes: number[] = [];
    rows.forEach((row) =>
      Array.from(row.cells).forEach((cell, i) => {
        if (labels[i]) cell.dataset.field = labels[i];
        sizes.push(cell.textContent.trim().length);
      }),
    );
    const count = labels.length;
    const verbose =
      sizes.some((n) => n > 22) || sizes.filter((n) => n >= 14).length >= Math.max(2, rows.length);
    const longName = labels.some((label) => label.length > 17);
    const cards = count > 2 && (verbose || longName);
    view.dataset.layout = cards ? 'records' : count === 2 && sizes.some((n) => n > 30) ? 'pairs' : 'values';
    view.dataset.dense = String(count > 3);
    view.setAttribute('aria-label', labels.filter(Boolean).join(', ').slice(0, 140) || 'Table');
    function measure() {
      if (!view.clientWidth) return;
      const extra = view.scrollWidth - view.clientWidth;
      view.dataset.slide = String(extra > 1);
      view.dataset.start = String(view.scrollLeft > 1);
      view.dataset.end = String(view.scrollLeft < extra - 1);
      if (extra > 1) view.tabIndex = 0;
      else view.removeAttribute('tabindex');
    }
    measure();
    const stop = observePane(measure, view, table);
    view.addEventListener('scroll', measure, { passive: true });
    return () => {
      stop();
      view.removeEventListener('scroll', measure);
    };
  }, [children]);
  return (
    <div className="reading-table">
      <div ref={container} className="table-scroll" role="group">
        <table>{children}</table>
      </div>
    </div>
  );
}
