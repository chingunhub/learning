import { SourceLinks } from '../components/SourceContext';
import { useContext, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { observePane } from '../components/observePane';
import { Icon } from '../components/Icon';
import { flowLevels, flowWire, nodeTitles, routeId, type Wire } from './flowLayout';
import '../styles/flow.css';
import { Stepper, useStepper, VizFrame, layerColor } from './Stepper';
import { InlineMd } from './InlineMd';

export interface FlowSpec {
  title?: string;
  colWidth?: number;
  rowHeight?: number;
  nodes: { id: string; label: string; sub?: string; col: number; row: number; color?: string; w?: number }[];
  edges: { from: string; to: string; label?: string; dashed?: boolean; color?: string }[];
  /** focus: node ids and edge keys like "a>b" */
  steps?: { focus: string[]; caption: string }[];
}

/** Step through the author's narrative or follow a single connection at a time.
 * A branch, retry or loop has its own honest path through the same boxes. */
export function Flow({ spec }: { spec: FlowSpec }) {
  const { nodes, edges, steps = [] } = spec;
  const { levels, side } = useMemo(() => flowLevels(spec), [spec]);
  const names = nodeTitles(nodes);
  const s = useStepper(Math.max(1, steps.length));
  const [trail, follow] = useState<string[]>([]);
  const [wires, connect] = useState<Wire[]>([]);
  const graph = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = graph.current!;
    const cards = Array.from(el.querySelectorAll<HTMLElement>('[data-action]'));
    function measure() {
      if (!el.offsetWidth) return;
      const bounds = el.getBoundingClientRect();
      const boxes = new Map(
        cards.map((card) => {
          const b = card.getBoundingClientRect();
          return [card.dataset.action!, { x: b.x - bounds.x, y: b.y - bounds.y, w: b.width, h: b.height }];
        }),
      );
      const across = el.ownerDocument.defaultView?.getComputedStyle(el).flexDirection === 'row';
      const next = edges.map((edge) => flowWire(edge, boxes, side.get(routeId(edge)), across));
      connect((prev) =>
        next.every((w, i) => w.path === prev[i]?.path && w.tip === prev[i]?.tip && w.id === prev[i]?.id) &&
        prev.length === next.length
          ? prev
          : next,
      );
    }
    measure();
    return observePane(measure, el, ...cards);
  }, [levels, edges, side]);
  const current = trail.at(-1);
  const step = steps[s.step];
  const active = new Set(current ? [current, trail.slice(-2).join('>')] : step?.focus);
  const links = useContext(SourceLinks);
  const node = nodes.find((n) => n.id === current);
  const definition = node && links?.find(node.label);
  const source = definition ?? (node?.sub ? links?.find(node.sub) : undefined);
  const choices = edges.filter((e) => e.from === current);
  const chosen = edges.find((e) => active.has(routeId(e)));
  const from = trail.at(-2);
  const reading = current
    ? [from && names[from], chosen?.label, names[current]].filter(Boolean).join(' → ')
    : '';
  function begin(id: string) {
    s.set(s.step);
    if (choices.some((e) => e.to === id)) follow([...trail.slice(-19), id]);
    else follow([id]);
  }
  function exit() {
    follow([]);
  }
  const rails = Array.from(side.values());
  return (
    <VizFrame title={spec.title} s={!current && step ? s : undefined}>
      <div
        className="flow-chart"
        ref={graph}
        data-size={levels.length}
        data-start={rails.includes(-1)}
        data-end={rails.includes(1)}
        data-probe={reading}
        role="group"
        aria-label="Choose a box to follow a path"
      >
        <svg className="flow-lines" aria-hidden="true">
          {wires.map((wire) => {
            const edge = edges.find((e) => routeId(e) === wire.id);
            if (!edge) return null;
            const hot = active.has(wire.id);
            return (
              <g key={wire.id} className={hot ? 'lit' : current && edge.from === current ? 'available' : ''}>
                <title>{[names[edge.from], edge.label, names[edge.to]].filter(Boolean).join(' → ')}</title>
                <path
                  d={wire.path}
                  stroke="currentColor"
                  strokeWidth={hot ? 2.1 : 1.5}
                  strokeDasharray={edge.dashed ? '4 3' : undefined}
                  fill="none"
                />
                <polygon points={wire.tip} fill="currentColor" />
                {hot && (
                  <path
                    key={current ? trail.length : s.step}
                    className="flow-pulse"
                    d={wire.path}
                    strokeWidth="4"
                    pathLength="100"
                    stroke="currentColor"
                    fill="none"
                  />
                )}
              </g>
            );
          })}
        </svg>
        {levels.map((lane, l) => (
          <div key={l} className="flow-lane">
            {lane.map((n) => {
              const next = choices.find((c) => c.to === n.id);
              const outgoing = edges
                .filter((e) => e.from === n.id)
                .map((e) => [e.label, names[e.to]].filter(Boolean).join(' → '));
              return (
                <button
                  type="button"
                  key={n.id}
                  data-action={n.id}
                  className="flow-box"
                  style={{ '--node-color': layerColor(n.color) } as CSSProperties}
                  data-lit={active.has(n.id)}
                  data-near={!!next}
                  aria-pressed={current === n.id}
                  onClick={() => begin(n.id)}
                  title={outgoing.length ? 'Follow ' + outgoing.join(' or ') : 'Inspect ' + n.label}
                >
                  <b>{n.label}</b>
                  {n.sub && <small>{n.sub}</small>}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      {current ? (
        <div className="flow-tour">
          <div className="flow-along" role="status">
            {reading}
          </div>
          {choices.length ? (
            <div className="flow-options">
              {choices.map((e) => (
                <button key={e.to} type="button" onClick={() => begin(e.to)}>
                  {e.label && <span>{e.label}</span>}
                  <Icon name="right" size={14} />
                  <b>{names[e.to]}</b>
                </button>
              ))}
            </div>
          ) : (
            <p>There are no outgoing arrows here.</p>
          )}
          <div className="flow-return">
            {source && (
              <button type="button" title={'Open ' + source.file} onClick={() => links!.go(source)}>
                <Icon name="code" size={14} />
                View code
              </button>
            )}
            {trail.length > 1 && (
              <button type="button" onClick={() => follow(trail.slice(0, -1))}>
                Undo
              </button>
            )}
            <button type="button" onClick={exit}>
              {step ? 'Return to step ' + (s.step + 1) : 'Reset path'}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="flow-ready">
            <button
              type="button"
              onClick={() => begin(nodes.find((n) => active.has(n.id))?.id ?? nodes[0].id)}
            >
              Follow a path <Icon name="right" size={13} />
            </button>
            {edges
              .filter((e) => active.has(routeId(e)) && e.label)
              .map((e) => (
                <span key={routeId(e)}>{e.label}</span>
              ))}
          </div>
          {step && <Stepper s={s} caption={<InlineMd text={step.caption} />} />}
        </>
      )}
    </VizFrame>
  );
}
