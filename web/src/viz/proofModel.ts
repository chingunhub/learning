// The bottom two rows are identical. A dot in this sketch stands for two
// free cells, one on each row. Every queue contains just enough O pieces.
// A block resting above either row makes the two-row finish impossible.
export const sketches = [
  { name: 'Four spaces', row: '######....', first: 7 },
  { name: 'Six spaces', row: '####......', first: 5 },
  { name: 'Split', row: '...####...', first: 0 },
];
export function drops(row: string) {
  return [...row].flatMap((c, i) => (c === '.' && row[i + 1] === '.' ? [i] : []));
}
export function place(row: string, col: number) {
  return row.slice(0, col) + 'OO' + row.slice(col + 2);
}
export function turns(row: string) {
  return [...row].filter((c) => c === '.').length / 2;
}
export const pathText = (moves: number[]) => '[' + moves.join(', ') + ']';
export type Answer = number[] | null | 'limit';
type Action = 'expand' | 'try' | 'dead' | 'cached' | 'limit' | 'return' | 'win' | 'done';
interface Visit {
  row: string;
  path: number[];
  start: number;
}
export interface ProofStep extends Visit {
  action: Action;
  calls: Visit[];
  message: string;
  used: number;
  hits: number;
  previous?: number;
  answer?: Answer;
}

// Record the decisions in the same order as finish(view, turns, budget).
// The stack shows what is still waiting. Only completed failures go in dead.
export function explainSearch(initial: string, first: number, budget: number, cache: boolean) {
  const history: ProofStep[] = [];
  const stack: Visit[] = [];
  const dead = new Map<string, number>();
  let used = 0,
    hits = 0;
  function visit(row: string, path: number[]): Answer {
    const frame = { row, path, start: history.length };
    stack.push(frame);
    function show(action: Action, message: string, more: Partial<ProofStep> = {}) {
      history.push({ ...frame, action, message, calls: stack.slice(), used, hits, ...more });
    }
    function done(result: Answer) {
      stack.pop();
      return result;
    }
    const previous = dead.get(row);
    if (cache && previous !== undefined) {
      hits++;
      show(
        'cached',
        pathText(history[previous].path) +
          ' and ' +
          pathText(path) +
          ' leave the same gaps with the same O pieces left. Return null for free.',
        { previous, answer: null },
      );
      return done(null);
    }
    if (used >= budget) {
      show(
        'limit',
        'We need another expansion here. The limit stops the whole search. This branch is still unproven.',
        { answer: 'limit' },
      );
      return done('limit');
    }
    used++;
    const cols = drops(row);
    if (!path.length && cols.includes(first)) cols.unshift(...cols.splice(cols.indexOf(first), 1));
    show(
      'expand',
      cols.length
        ? 'Spend one expansion. Try the O at ' + cols.join(', ') + ', in that order.'
        : 'Spend one expansion. There are no adjacent free columns. The O cannot fit.',
    );
    // An immediate clear is checked before recursion. It costs no extra call.
    const winning = cols.find((c) => !place(row, c).includes('.'));
    if (winning !== undefined) {
      show(
        'win',
        'A drop at ' +
          winning +
          ' fills both rows. This call can return ' +
          pathText([winning]) +
          ' without a deeper search.',
        { row: place(row, winning), path: [...path, winning], answer: [winning] },
      );
      return done([winning]);
    }
    for (const col of cols) {
      const after = place(row, col);
      const trail = [...path, col];
      show(
        'try',
        'Try column ' +
          col +
          '. The current call waits. Can the next call finish in ' +
          turns(after) +
          (turns(after) === 1 ? ' turn?' : ' turns?'),
        { row: after, path: trail },
      );
      const child = visit(after, trail);
      if (child === 'limit') return done('limit');
      if (child) {
        const answer = [col, ...child];
        show(
          'return',
          'The child hands back ' +
            pathText(child) +
            '. Put ' +
            col +
            ' at the front to return ' +
            pathText(answer) +
            '.',
          { answer },
        );
        return done(answer);
      }
      show(
        'return',
        'Column ' +
          col +
          ' returned null. The parent still has its original board. ' +
          (col === cols.at(-1) ? 'That was its last branch.' : 'Try its next drop.'),
      );
    }
    if (cache) dead.set(row, history.length);
    show(
      'dead',
      (!path.length ? 'Every first drop failed. ' : 'This call has no solution. ') +
        (cache ? 'Store this failure, then return null.' : 'Return null.'),
      { answer: null },
    );
    return done(null);
  }
  const answer = visit(initial, []);
  if (Array.isArray(answer)) {
    history.push({
      row: '..........',
      path: answer,
      calls: [],
      action: 'done',
      used,
      hits,
      answer,
      start: 0,
      message:
        'Drop at ' + answer.join(', then ') + '. Both rows clear. The first call returns the entire route.',
    });
  }
  return { history, used, hits, answer, status: answer === 'limit' ? 'limit' : answer ? 'solved' : 'none' };
}
