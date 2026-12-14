import { createLab } from './lab.js';
import { scene, SCENES } from './src/scenarios.js';
import { simulateDrop } from './src/simulate.js';

const lab = createLab();
let early = false;
let position = scene(1);
function draw() {
  const { grid, piece } = position;
  const before = JSON.stringify(position);
  // Protect the repeatable example and catch a shallow-copy bug as it happens.
  const source = structuredClone(position);
  const result = simulateDrop(source.grid, source.piece);
  const changed = before !== JSON.stringify(source);
  lab.board(0, 'Before', grid, piece);
  lab.board(1, early ? 'At contact' : 'After clear', early ? grid : result?.grid ?? grid, early && result?.piece);
  toggle.disabled = !result;
  toggle.textContent = early ? 'Remove rows' : 'At contact';
  lab.say(changed ? 'The trial changed the source. Copy every row before locking the piece.' :
    result ? 'Try the square over the double gap. Inspect it at contact, then remove the rows.'
      : 'No landing here. Try Double with the O centred. If that fails, check simulateDrop.', changed ? 'prompt' : 'info');
  lab.status(
    result ? 'Landing row ' + result.piece.row + '   Rows cleared ' + result.cleared : 'No simulated landing',
  );
}
SCENES.forEach(({ name }, i) =>
  lab.button(name, () => {
    position = scene(i);
    draw();
  }),
);
for (const [label, dc] of [
  ['←', -1],
  ['→', 1],
]) {
  const button = lab.button(label, () => {
    const col = position.piece.col + dc;
    if (col >= -1 && col < 10) position.piece = { ...position.piece, col };
    draw();
  });
  button.setAttribute('aria-label', dc < 0 ? 'Move left' : 'Move right');
}
const toggle = lab.button('At contact', () => { early = !early; draw(); });
draw();
