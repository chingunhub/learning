import { createLab } from './lab.js';
import { createPiece } from './engine/pieces.js';
import { turnOptions } from './src/options.js';
import { scene } from './src/scenarios.js';

const lab = createLab();
const view = { grid: scene(1).grid, piece: createPiece('S'), hold: null, canHold: true, next: ['O', 'I'] };
function draw() {
  const options = turnOptions(structuredClone(view));
  const [keep, swap] = options ?? [];
  lab.board(0, 'Keep', view.grid, keep?.piece, true);
  lab.board(1, 'Hold', view.grid, swap?.piece, true);
  const queue = (v) => (v ? v.next.join(' ') || 'empty' : '—');
  lab.status('Next after keep: ' + queue(keep) + '     Next after hold: ' + queue(swap));
  if (!keep) return lab.say('Return the keep branch first. Then try an empty pocket and a full one.', 'prompt');
  lab.say(
    'Current ' +
      view.piece.type +
      ' · Pocket ' +
      (view.hold ?? 'empty') +
      ' · Hold ' +
      (view.canHold ? 'ready' : 'used') +
      (swap ? ' · Holding puts ' + swap.hold + ' in the pocket.' : ''),
  );
}
lab.button('Empty pocket', () => {
  view.hold = null;
  draw();
});
lab.button('Pocket J', () => {
  view.hold = 'J';
  draw();
});
const preview = lab.button('Hide I', () => {
  view.next = view.next.length === 1 ? ['O','I'] : ['O'];
  preview.textContent = view.next.length === 1 ? 'Show I' : 'Hide I';
  draw();
});
lab.button('Toggle availability', () => {
  view.canHold = !view.canHold;
  draw();
});
draw();
