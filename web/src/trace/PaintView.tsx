import { useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { Icon } from '../components/Icon';
import type { Recording } from './compare';
import { canvasSize, commandAt, callText, paintLabel, paintSteps } from './paint';

export function Paint({ film, index, move }: { film: Recording; index: number; move: (i: number) => void }) {
  const surface = useRef<HTMLCanvasElement>(null);
  const [cursor, point] = useState<{ x: number; y: number }>();
  const n = film.steps[index]?.drawn ?? 0;
  const calls = film.paint!;
  const { w, h, start } = canvasSize(calls, n);
  const { at, visits } = useMemo(() => paintSteps(film), [film]);
  const prev = visits.findLast((i) => i < index);
  const next = visits.find((i) => i > index);
  const hit = cursor && commandAt(calls, n, cursor.x, cursor.y);
  const hitIndex = hit !== undefined ? at[hit] : undefined;
  const source = hitIndex !== undefined && film.points[film.steps[hitIndex].point];
  const current = calls[hit ?? n - 1];
  useLayoutEffect(() => {
    const ctx = surface.current!.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    for (let i = start; i < n; i++) {
      const p = calls[i];
      if (p.kind === 'size') continue;
      if (p.kind === 'clearRect') ctx.clearRect(p.x, p.y, p.w, p.h);
      else {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.ink;
        ctx.fillRect(p.x, p.y, p.w, p.h);
      }
    }
    ctx.globalAlpha = 1;
  }, [w, h, n, start, calls]);
  function pixel(e: MouseEvent<HTMLCanvasElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.floor(((e.clientX - box.left) * w) / box.width),
      y: Math.floor(((e.clientY - box.top) * h) / box.height),
    };
  }
  return (
    <section className="paint-trace" aria-label="Drawing calls">
      <div className="paint-controls">
        <button
          type="button"
          className="icon-btn tiny"
          disabled={prev == null}
          title="Previous drawing call"
          aria-label="Previous drawing call"
          onClick={() => prev != null && move(prev)}
        >
          <Icon name="back" size={15} />
        </button>
        <code title={paintLabel(current)}>
          {current ? callText(current) : calls.length ? 'Before drawing' : 'No drawing calls yet'}
        </code>
        <button
          type="button"
          className="icon-btn tiny"
          disabled={next == null}
          title="Next drawing call"
          aria-label="Next drawing call"
          onClick={() => next != null && move(next)}
        >
          <Icon name="next" size={15} />
        </button>
      </div>
      <canvas
        ref={surface}
        width={w}
        height={h}
        role="img"
        aria-label={'Practice canvas · ' + w + ' by ' + h + ' · ' + n + (n === 1 ? ' command' : ' commands')}
        style={{ backgroundSize: (30 / w) * 100 + '% ' + (30 / h) * 100 + '%' }}
        onMouseMove={(e) => point(pixel(e))}
        onMouseLeave={() => point(undefined)}
        onClick={(e) => {
          const { x, y } = pixel(e);
          const drawing = commandAt(calls, n, x, y);
          if (drawing != null && at[drawing] != null) move(at[drawing]);
        }}
      />
      <span>
        {cursor ? (
          <>
            <code>
              x {cursor.x} · y {cursor.y}
            </code>
            {source ? ' · Jump to line ' + source.line : ' · Unpainted'}
          </>
        ) : n ? (
          'Choose a square to find its drawing call.'
        ) : (
          w + ' × ' + h + ' pixels · Grid every 30 px'
        )}
      </span>
    </section>
  );
}
