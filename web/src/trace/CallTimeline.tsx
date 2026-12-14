import { useLayoutEffect, useMemo, useRef, type CSSProperties } from 'react';
import { Icon } from '../components/Icon';
import type { Recording } from './compare';
import { callTimeline, atCall, type Span } from './calls';
import '../styles/calls.css';

export function CallTimeline({
  film,
  index,
  move,
}: {
  film: Recording;
  index: number;
  move: (index: number) => void;
}) {
  const view = useRef<HTMLDivElement>(null);
  const map = useMemo(() => callTimeline(film), [film]);
  const { current, left, right, when } = atCall(film, map, index);
  const length = film.steps.length;
  const cursor = (100 * (index + 0.5)) / length + '%';
  const line = (call: Span) => film.steps[call.start]?.turn;
  const label = (call: Span) => call.name + (call.visit ? ' #' + call.visit : '');
  useLayoutEffect(() => {
    const pane = view.current!;
    const at = pane.querySelector<HTMLElement>('.call-head')!;
    const y = current.row * 23;
    if (y < pane.scrollTop || y + 22 > pane.scrollTop + pane.clientHeight)
      pane.scrollTop = y - pane.clientHeight / 2 + 10;
    const x = at.offsetLeft;
    if (x < pane.scrollLeft + 6 || x > pane.scrollLeft + pane.clientWidth - 6)
      pane.scrollLeft = x - pane.clientWidth * 0.35;
  }, [index, current]);
  const detail = when
    ? when.back !== undefined
      ? 'Await · continues on step ' + film.steps[when.back].turn
      : 'Await · no later step in this call'
    : map.paused
      ? 'Stripes show an await. Width counts recorded steps.'
      : 'Width counts steps, including nested calls.';
  const jump = when?.back !== undefined ? 'Resume' : 'Next';
  return (
    <section className="call-timeline" aria-label="Function calls">
      <div className="call-row">
        <button
          type="button"
          className="call-current"
          onClick={() => move(current.start)}
          title={'Start of ' + label(current) + ' · step ' + line(current)}
        >
          {label(current)}
        </button>
        <span className="call-detail">{detail}</span>
        <div className="spacer" />
        <button
          className="icon-btn"
          type="button"
          title="Previous step in this call"
          aria-label="Previous step in this call"
          disabled={left === undefined}
          onClick={() => left !== undefined && move(left)}
        >
          <Icon name="back" size={14} />
        </button>
        <button
          type="button"
          className="call-next"
          title="Next step in this call"
          aria-label="Next step in this call"
          disabled={right === undefined}
          onClick={() => right !== undefined && move(right)}
        >
          {jump}
          <Icon name="next" size={14} />
        </button>
        <button
          type="button"
          title="Jump to the last recorded step in this call"
          className="call-end"
          disabled={current.end === index}
          onClick={() => move(current.end)}
        >
          End
        </button>
      </div>
      <div className="call-window" ref={view}>
        <div className="call-sheet" style={{ height: map.lanes * 23, minWidth: Math.min(3600, length * 5) }}>
          {map.all.map((call) => {
            const width = call.end + 1 - call.start;
            const first = film.steps[call.start]?.turn,
              last = film.steps[call.end]?.turn;
            const title =
              label(call) + ' · ' + (first === last ? 'step ' + first : 'steps ' + first + '–' + last);
            const percent = (n: number) => (100 * n) / width + '%';
            return (
              <button
                className="call-band"
                key={call.id}
                type="button"
                aria-label={title}
                title={title}
                aria-current={call === current ? 'step' : undefined}
                data-tone={call.row % 5}
                data-mode={call.mode}
                onClick={() => move(call.own[0] ?? call.start)}
                style={
                  {
                    top: call.row * 23,
                    left: (100 * call.start) / length + '%',
                    width: (100 * width) / length + '%',
                  } as CSSProperties
                }
              >
                {call.waits.map(({ pause, back }) => (
                  <i
                    key={pause}
                    style={{
                      left: percent(pause - call.start),
                      width: percent((back ?? call.end + 1) - pause),
                    }}
                  />
                ))}
                <span>{label(call)}</span>
              </button>
            );
          })}
          <div className="call-head" style={{ left: cursor }} />
        </div>
      </div>
    </section>
  );
}
