import { createContext, useContext, useMemo, type PointerEvent } from 'react';
import { Icon } from '../components/Icon';
import type { Recording } from './compare';
import { changes, labelOf, observe, plot, type Channel } from './series';

export const PlotContext = createContext<{
  selection?: Channel;
  select: (value?: Channel) => void;
}>({ select: () => {} });

export function PlotButton({ channel, text }: { channel: Channel; text: string }) {
  const { selection, select } = useContext(PlotContext);
  const label = labelOf(channel);
  const active = !!selection && labelOf(selection) === label;
  return (
    <button
      type="button"
      className="plot-value"
      title={'Plot ' + label + ' across recorded steps'}
      aria-pressed={active}
      aria-label={'Plot ' + label}
      onClick={() => select(active ? undefined : channel)}
    >
      {text}
      <Icon name="plot" size={13} />
    </button>
  );
}

function show(v: number | boolean | undefined) {
  if (v === undefined) return '—';
  if (typeof v === 'boolean') return String(v);
  return v === 0 ? '0' : String(+v.toPrecision(5));
}

function draw(values: ReturnType<typeof observe>, length: number, low: number, high: number) {
  const { path, marks } = plot(values, length, low, high);
  return (
    <>
      <path fill="none" d={path} stroke="currentColor" strokeWidth={1.8} vectorEffect="non-scaling-stroke" />
      {marks.map(({ index, x, y }) => (
        <line
          key={index}
          x1={x}
          x2={x}
          y1={y - 0.1}
          y2={y + 0.1}
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </>
  );
}

export function Plot({
  current,
  pinned,
  channel,
  index,
  past,
  move,
  clear,
}: {
  current: Recording;
  pinned?: Recording;
  channel: Channel;
  index: number;
  past: boolean;
  move: (index: number) => void;
  clear: () => void;
}) {
  const label = labelOf(channel);
  const chart = useMemo(() => {
    const a = pinned ? observe(pinned, channel) : [];
    const b = observe(current, channel);
    const extent = [...a, ...b].filter((v) => v !== undefined).map(Number);
    const high = extent.length ? Math.max(...extent) : 0;
    const low = extent.length ? Math.min(...extent) : 0;
    const length = Math.max(a.length, b.length);
    return {
      a,
      b,
      length,
      high,
      low,
      stopsA: changes(a),
      stopsB: changes(b),
      paintedA: draw(a, length, low, high),
      paintedB: draw(b, length, low, high),
    };
  }, [current, pinned, channel]);
  const values = past ? chart.a : chart.b;
  const stops = past ? chart.stopsA : chart.stopsB;
  const left = stops.findLast((i) => i < index);
  const right = stops.find((i) => i > index);
  const cursor = (index / Math.max(1, chart.length - 1)) * 1000;
  const jump = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    move(Math.round(((event.clientX - box.x) / Math.max(1, box.width)) * (chart.length - 1)));
  };
  const displayed = show(values[index]);
  return (
    <div className="trace-plot" role="group" aria-label={'History of ' + label}>
      <div className="plot-toolbar">
        <code title={label}>{label}</code>
        {pinned && (
          <span className="plot-before" title="Pinned value">
            {show(chart.a[index])}
          </span>
        )}
        <span className="plot-after" title="Current value">
          {show(chart.b[index])}
        </span>
        <button
          className="icon-btn"
          aria-label="Previous value change"
          title="Previous value change"
          disabled={left === undefined}
          onClick={() => move(left!)}
        >
          <Icon name="back" size={15} />
        </button>
        <button
          className="icon-btn"
          aria-label="Next value change"
          title="Next value change"
          disabled={right === undefined}
          onClick={() => move(right!)}
        >
          <Icon name="next" size={15} />
        </button>
        <button className="icon-btn" aria-label="Close plot" title="Close plot" onClick={clear}>
          <Icon name="close" size={15} />
        </button>
      </div>
      {chart.stopsA.length + chart.stopsB.length > 0 ? (
        <div className="plot-panel">
          <span aria-hidden="true">
            {show(chart.high)}
            {chart.low !== chart.high && <span>{show(chart.low)}</span>}
          </span>
          <svg
            role="img"
            aria-label={label + ' is ' + displayed + ' here. Gaps mean no recorded value.'}
            preserveAspectRatio="none"
            viewBox="0 0 1000 58"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              jump(e);
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) jump(e);
            }}
          >
            <path
              d="M0 7H1000 M0 29H1000 M0 51H1000"
              fill="none"
              stroke="var(--line)"
              vectorEffect="non-scaling-stroke"
            />
            <g className="plot-line-before" opacity={past ? 1 : 0.72}>
              {chart.paintedA}
            </g>
            <g className="plot-line-after" opacity={past ? 0.65 : 1}>
              {chart.paintedB}
            </g>
            <line
              x1={cursor}
              x2={cursor}
              y1={1}
              y2={57}
              stroke="var(--text)"
              strokeDasharray="3 2"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>
      ) : (
        <div className="plot-empty">
          No recorded values for this name. Select another number to follow it.
        </div>
      )}
    </div>
  );
}
