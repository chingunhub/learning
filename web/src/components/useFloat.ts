import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { usePreference } from './preferences';

interface Point {
  x: number;
  y: number;
}
const isPoint = (v: unknown): v is Point =>
  !!v && typeof v === 'object' && 'x' in v && Number.isFinite(v.x) && 'y' in v && Number.isFinite(v.y);
const clamp = (n: number, max: number) => Math.max(0, Math.min(max, Math.round(n)));
function viewport() {
  const v = window.visualViewport;
  return {
    w: v?.width ?? innerWidth,
    h: v?.height ?? innerHeight,
    left: v?.offsetLeft ?? 0,
    top: v?.offsetTop ?? 0,
  };
}
const fractions = (pos: Point, max: Point) => ({
  x: max.x ? clamp(pos.x, max.x) / max.x : 0,
  y: max.y ? clamp(pos.y, max.y) / max.y : 0,
});

/** Position as a fraction of the available travel. A resize keeps a corner in that corner. */
export function useFloat(workbench: boolean) {
  const [screen, setScreen] = useState(viewport);
  const [anchor, setAnchor] = usePreference('blockfall-mentor-anchor', { x: 1, y: 1 }, isPoint);
  const [size, setSize] = usePreference<Point | null>('blockfall-mentor-size', null, isPoint);
  const drag = useRef<{ start: Point; moved: boolean; apply: (dx: number, dy: number) => void } | null>(null);
  const suppress = useRef(false);
  const edge = screen.w < 550 || screen.h < 440 ? 5 : 16;
  const width = Math.max(1, screen.w - 2 * edge);
  const height = Math.max(1, screen.h - 2 * edge);
  // On a laptop, leave room for the editor tabs and start over the preview.
  // The learner can still resize the window into this space intentionally.
  const defaultWidth = workbench && screen.w >= 1000 ? Math.min(418, screen.w * 0.26 - edge) : 418;
  const defaultHeight = Math.min(610, screen.h - edge - (workbench ? 156 : 66));
  const panelW = Math.min(width, Math.max(screen.w < 500 ? width : 333, size?.x ?? defaultWidth));
  const panelH = Math.min(height, Math.max(screen.w < 500 ? height : 400, size?.y ?? defaultHeight));
  const portrait = screen.w <= 560 ? 48 : 62;
  const layout = (w: number, h: number) => {
    const max = { x: Math.max(0, width - w), y: Math.max(0, height - h) };
    const x = clamp(max.x * anchor.x, max.x);
    const y = clamp(max.y * anchor.y, max.y);
    return {
      style: { left: x + edge + screen.left, top: y + edge + screen.top, width: w, height: h },
      move: (dx: number, dy: number) => setAnchor(fractions({ x: x + dx, y: y + dy }, max)),
    };
  };
  const avatar = layout(portrait, portrait);
  const panel = layout(panelW, panelH);
  const resize = (dx: number, dy: number) => {
    const x = panel.style.left - edge - screen.left;
    const y = panel.style.top - edge - screen.top;
    // Grow toward the centre when anchored against a right or bottom edge.
    const w = Math.min(width, Math.max(333, panelW + dx * (anchor.x > 0.5 ? -1 : 1)));
    const h = Math.min(height, Math.max(400, panelH + dy * (anchor.y > 0.5 ? -1 : 1)));
    setSize({ x: w, y: h });
    setAnchor(
      fractions(
        {
          x: x + (anchor.x > 0.5 ? panelW - w : 0),
          y: y + (anchor.y > 0.5 ? panelH - h : 0),
        },
        { x: width - w, y: height - h },
      ),
    );
  };
  const stop = () => {
    if (!drag.current) return;
    suppress.current = drag.current.moved;
    drag.current = null;
    document.body.classList.remove('moving-tutor');
  };
  useEffect(() => {
    const update = () => setScreen(viewport());
    window.addEventListener('resize', update);
    window.visualViewport?.addEventListener('resize', update);
    window.visualViewport?.addEventListener('scroll', update);
    window.addEventListener('blur', stop);
    return () => {
      stop();
      window.removeEventListener('resize', update);
      window.visualViewport?.removeEventListener('resize', update);
      window.visualViewport?.removeEventListener('scroll', update);
      window.removeEventListener('blur', stop);
    };
  }, []);
  function handle(apply: (dx: number, dy: number) => void) {
    return {
      onPointerDown(e: PointerEvent<HTMLElement>) {
        if (!e.isPrimary || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        suppress.current = false;
        drag.current = { start: { x: e.clientX, y: e.clientY }, moved: false, apply };
        document.body.classList.add('moving-tutor');
      },
      onPointerMove(e: PointerEvent<HTMLElement>) {
        const d = drag.current;
        if (!d || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
        const dx = e.clientX - d.start.x;
        const dy = e.clientY - d.start.y;
        if (!d.moved && Math.hypot(dx, dy) < 5) return;
        d.moved = true;
        d.apply(dx, dy);
      },
      onPointerUp: stop,
      onPointerCancel: stop,
      onLostPointerCapture: stop,
      onKeyDown(e: KeyboardEvent<HTMLElement>) {
        const amount = e.shiftKey ? 64 : 16;
        if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
        e.preventDefault();
        apply(
          e.key === 'ArrowLeft' ? -amount : e.key === 'ArrowRight' ? amount : 0,
          e.key === 'ArrowUp' ? -amount : e.key === 'ArrowDown' ? amount : 0,
        );
      },
    };
  }
  return {
    avatar,
    panel,
    handle,
    resize,
    suppress,
    portrait,
    place: (x: number, y: number) =>
      setAnchor(
        fractions(
          {
            x: x - edge - screen.left,
            y: y - edge - screen.top,
          },
          { x: width - portrait, y: height - portrait },
        ),
      ),
    corner: (anchor.x > 0.5 ? 'left' : 'right') + ' ' + (anchor.y > 0.5 ? 'top' : 'bottom'),
    reset: () => {
      setAnchor({ x: 1, y: 1 });
      setSize(null);
    },
  };
}
