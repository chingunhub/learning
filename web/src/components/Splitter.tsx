import { observePane } from './observePane';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';

/** A pane size in px, remembered per viewer (null = the layout's default). */
export function usePaneSize(key: string, { min, max }: { min: number; max: number }) {
  const storageKey = `forge-pane-${key}`;
  const [size, setSizeState] = useState<number | null>(() => {
    try {
      const v = Number(localStorage.getItem(storageKey));
      return v > 0 ? v : null;
    } catch {
      return null;
    }
  });
  const setSize = useCallback(
    (px: number | null) => {
      const next = px === null ? null : Math.round(Math.min(max, Math.max(min, px)));
      setSizeState(next);
      try {
        if (next === null) localStorage.removeItem(storageKey);
        else localStorage.setItem(storageKey, String(next));
      } catch {
        /* storage unavailable: the size just isn't remembered */
      }
    },
    [min, max, storageKey],
  );
  return [size, setSize] as const;
}

/**
 * A drag handle between two panes. `onDrag` receives the pointer position (clientX for a
 * vertical divider, clientY for a horizontal one); the parent turns it into a size.
 * Double-click resets to the default layout.
 */
export function Splitter({
  axis,
  onDrag,
  onReset,
  label,
  className = '',
}: {
  className?: string;
  axis: 'x' | 'y';
  onDrag: (clientPos: number) => void;
  onReset: () => void;
  label: string;
}) {
  const handle = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = handle.current!;
    const area = el.closest('.sidebar-region')?.parentElement ?? el.parentElement!;
    function measure() {
      const box = el.getBoundingClientRect();
      const outer = area.getBoundingClientRect();
      const offset =
        axis === 'x' ? box.left + box.width / 2 - outer.left : box.top + box.height / 2 - outer.top;
      const size = axis === 'x' ? outer.width : outer.height;
      if (!size || !box.width || !box.height) return;
      const percent = Math.max(0, Math.min(100, Math.round((100 * offset) / size)));
      el.setAttribute('aria-valuenow', String(percent));
      el.setAttribute(
        'aria-valuetext',
        Math.round(offset) + ' pixels from the ' + (axis === 'x' ? 'left' : 'top'),
      );
    }
    measure();
    // CSS clamps depend on both panes. Observe their actual dimensions,
    // including when another panel opens or the viewport gets narrower.
    return observePane(measure, area, ...Array.from(el.parentElement!.children));
  }, [axis]);
  return (
    <div
      ref={handle}
      className={`splitter splitter-${axis} ${className}`}
      role="separator"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
      aria-description="Use arrow keys to resize. Hold Shift for a larger step. Enter restores the default."
      tabIndex={0}
      aria-orientation={axis === 'x' ? 'vertical' : 'horizontal'}
      aria-label={label}
      title={`${label} · Drag or use arrows to resize, double-click or press Enter to reset`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === 'Home') {
          e.preventDefault();
          onReset();
          return;
        }
        const back = axis === 'x' ? 'ArrowLeft' : 'ArrowUp';
        const ahead = axis === 'x' ? 'ArrowRight' : 'ArrowDown';
        if (e.key !== back && e.key !== ahead) return;
        e.preventDefault();
        const box = e.currentTarget.getBoundingClientRect();
        const here = axis === 'x' ? box.left + box.width / 2 : box.top + box.height / 2;
        onDrag(here + (e.key === back ? -1 : 1) * (e.shiftKey ? 64 : 16));
      }}
      onDoubleClick={onReset}
      onPointerDown={(e) => {
        e.preventDefault();
        const el = e.currentTarget;
        el.setPointerCapture(e.pointerId);
        // iframes (previews) would swallow pointer events mid-drag; CSS disables them while dragging.
        el.ownerDocument.body.classList.add('dragging', `dragging-${axis}`);
        const move = (ev: PointerEvent) => onDrag(axis === 'x' ? ev.clientX : ev.clientY);
        const up = () => {
          el.ownerDocument.body.classList.remove('dragging', `dragging-${axis}`);
          el.removeEventListener('pointermove', move);
          el.removeEventListener('pointerup', up);
          el.removeEventListener('pointercancel', up);
          el.removeEventListener('lostpointercapture', up);
        };
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerup', up);
        el.addEventListener('pointercancel', up);
        el.addEventListener('lostpointercapture', up);
      }}
    />
  );
}
