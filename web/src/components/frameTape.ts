export type Action =
  | { type: 'cell'; x: number; y: number }
  | { type: 'keydown' | 'keyup'; key: string }
  | { type: 'button'; index: number; label: string };
export type FrameClock = {
  connect: (listener: (action: Action) => void) => void;
  frame: (id: number, actions: Action[]) => void;
  state: () => string;
  read?: () => unknown;
};
export const frameLimit = 60 * 15;

/** Capture only game keys, playfield clicks and named rehearsal buttons, assigned to a 60 Hz simulation clock. */
export class FrameTape {
  frame = 0;
  end = 0;
  private actions = new Map<number, Action[]>();
  private held = new Set<string>();

  reset() {
    this.frame = this.end = 0;
    this.held.clear();
    this.actions.clear();
  }

  rewind() {
    this.frame = 0;
    this.held.clear();
  }

  // Editing an earlier frame deliberately starts a new branch. Release any
  // inherited held direction so a shortened recording can't leave a stuck key.
  record(action: Action) {
    if (this.frame >= frameLimit) return;
    const next = this.frame + 1;
    if (this.frame < this.end) {
      for (const id of this.actions.keys()) if (id > this.frame) this.actions.delete(id);
      this.end = this.frame;
      this.actions.set(
        next,
        [...this.held].map((key) => ({ type: 'keyup', key })),
      );
    }
    const list = this.actions.get(next) ?? [];
    list.push(action);
    this.actions.set(next, list);
  }

  advance() {
    if (this.frame >= frameLimit) return [];
    this.end = Math.max(this.end, ++this.frame);
    const list = this.actions.get(this.frame) ?? [];
    for (const a of list) {
      if (a.type === 'keydown') this.held.add(a.key);
      if (a.type === 'keyup') this.held.delete(a.key);
    }
    return list;
  }

  get cues() {
    return Array.from(this.actions.keys());
  }

  // A local recording only contains input events and their frame numbers.
  // It can be replayed after an edit or against a saved version.
  save() {
    return JSON.stringify({
      v: 1,
      end: this.end,
      inputs: Array.from(this.actions).filter(([n]) => n <= this.end),
    });
  }

  load(encoded: string) {
    const bad = () => new Error('Cannot read this recording. Save a new one to replace it.');
    if (encoded.length > 256000) throw bad();
    const { v, end, inputs } = JSON.parse(encoded);
    if (v !== 1 || !Number.isInteger(end) || end < 1 || end > frameLimit || !Array.isArray(inputs))
      throw bad();
    const keys = [
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Shift',
      'Enter',
      'Escape',
      ' ',
      'a',
      'c',
      'p',
      'r',
      'x',
      'z',
    ];
    const checked = new Map<number, Action[]>();
    let previous = 0;
    for (const step of inputs) {
      if (!Array.isArray(step)) throw bad();
      const [at, list] = step;
      if (!Number.isInteger(at) || at <= previous || at > end || !Array.isArray(list) || list.length > 128)
        throw bad();
      previous = at;
      const parsed: Action[] = [];
      for (const event of list) {
        const { type, key, x, y, index, label } = event;
        if ((type === 'keyup' || type === 'keydown') && keys.includes(key)) parsed.push({ type, key });
        else if (
          type === 'cell' &&
          Number.isFinite(x) &&
          Number.isFinite(y) &&
          x >= 0 &&
          x <= 1 &&
          y >= 0 &&
          y <= 1
        )
          parsed.push({ type, x, y });
        else if (
          type === 'button' &&
          Number.isInteger(index) &&
          index >= 0 &&
          index < 64 &&
          typeof label === 'string' &&
          label.length <= 80
        )
          parsed.push({ type, index, label });
        else throw bad();
      }
      checked.set(at, parsed);
    }
    this.reset();
    this.actions = checked;
    this.end = end;
  }

  lastAction() {
    let text = '';
    for (const [at, list] of this.actions) {
      if (at > this.frame) break;
      for (const a of list) {
        if (a.type === 'keyup') continue;
        text = a.type === 'cell' ? 'Cell' : a.type === 'button' ? a.label : a.key === ' ' ? 'Space' : a.key;
      }
    }
    return text;
  }

  get count() {
    let total = 0;
    for (const list of this.actions.values()) total += list.filter((a) => a.type !== 'keyup').length;
    return total;
  }
}
