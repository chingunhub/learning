import type { FlowSpec } from './Flow';

type Edge = FlowSpec['edges'][number];
type Node = FlowSpec['nodes'][number];
export const routeId = (edge: Edge) => edge.from + '>' + edge.to;

/** Place each action once. Closing an existing path creates a return edge, so
 * repeating a game loop never gives it another level. Shortcuts skip levels. */
export function flowLevels({ nodes, edges }: FlowSpec) {
  const rank = new Map(nodes.map((n) => [n.id, 0]));
  const children = new Map(nodes.map((n) => [n.id, new Set<string>()]));
  function leads(from: string, to: string): boolean {
    return from === to || [...children.get(from)!].some((id) => leads(id, to));
  }
  for (const { from, to } of edges) if (!leads(to, from)) children.get(from)!.add(to);
  function raise(from: string, r: number) {
    if (rank.get(from)! >= r) return;
    rank.set(from, r);
    for (const next of children.get(from)!) raise(next, r + 1);
  }
  for (const n of nodes) for (const next of children.get(n.id)!) raise(next, 1);
  // An input with a single consumer can enter right beside the other input.
  for (const n of nodes)
    if (!rank.get(n.id) && children.get(n.id)!.size === 1) {
      const [consumer] = children.get(n.id)!;
      rank.set(n.id, rank.get(consumer)! - 1);
    }
  const count = 1 + Math.max(...rank.values());
  const levels = Array.from({ length: count }, (_, i) => nodes.filter((n) => rank.get(n.id) === i));
  const side = new Map<string, -1 | 1>();
  for (const edge of edges) {
    const a = rank.get(edge.from)!,
      b = rank.get(edge.to)!;
    if (b === a + 1) continue;
    const sideLevel = levels[a].length > 1 ? levels[a] : levels[b];
    const first = sideLevel.length > 1 ? sideLevel[0].id === edge.from || sideLevel[0].id === edge.to : false;
    side.set(routeId(edge), first ? -1 : 1);
  }
  return { levels, side };
}

type Box = { x: number; y: number; w: number; h: number };
export type Wire = { id: string; path: string; tip: string };
export function flowWire(
  edge: Edge,
  boxes: Map<string, Box>,
  side: -1 | 1 | undefined,
  across: boolean,
): Wire {
  // Work along the forward axis. Rotate to put the arrows down the page in
  // a narrow reader. The final triangle always sits outside the destination.
  function axis(id: string) {
    const { x, y, w, h } = boxes.get(id)!;
    return across
      ? { start: x, end: x + w, cross: y + h / 2, low: y, high: y + h }
      : { start: y, end: y + h, cross: x + w / 2, low: x, high: x + w };
  }
  const a = axis(edge.from),
    b = axis(edge.to);
  const pt = (u: number, v: number) => (across ? u + ',' + v : v + ',' + u);
  const id = routeId(edge);
  if (side) {
    const ay = side < 0 ? a.low : a.high,
      by = side < 0 ? b.low : b.high;
    const cross = side < 0 ? Math.min(ay, by) - 14 : Math.max(ay, by) + 14;
    const ax = (a.start + a.end) / 2,
      bx = (b.start + b.end) / 2;
    const path =
      'M' +
      pt(ax, ay) +
      ' Q' +
      pt(ax, cross) +
      ' ' +
      pt(ax + Math.sign(bx - ax) * 10, cross) +
      ' L' +
      pt(bx - Math.sign(bx - ax) * 10, cross) +
      ' Q' +
      pt(bx, cross) +
      ' ' +
      pt(bx, by + side * 5);
    const tip = [pt(bx, by + 1 * side), pt(bx - 4, by + 7 * side), pt(bx + 4, by + 7 * side)].join(' ');
    return { id, path, tip };
  }
  const u = (a.end + b.start) / 2;
  const path =
    'M' + pt(a.end, a.cross) + ' C' + pt(u, a.cross) + ' ' + pt(u, b.cross) + ' ' + pt(b.start - 5, b.cross);
  const tip = [pt(b.start - 1, b.cross), pt(b.start - 7, b.cross - 4), pt(b.start - 7, b.cross + 4)].join(
    ' ',
  );
  return { id, path, tip };
}

export function nodeTitles(nodes: Node[]) {
  return Object.fromEntries(nodes.map((n) => [n.id, n.label]));
}
