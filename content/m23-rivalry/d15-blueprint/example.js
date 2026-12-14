import { blueprint } from './src/blueprint.js';
import { roofs } from './src/roofs.js';
import { boardFrom } from './cpu/scenarios.js';
import { createPiece } from './engine/pieces.js';

// Leave one square-shaped gap before the T arrives.
const target = roofs[0];
const grid = boardFrom(target.rows.map(row => row.replaceAll('O', '.')));
const view = { grid, piece: createPiece('O'), next: ['T'], hold: null };
const plan = blueprint(view, [target]);
console.log(plan?.name, plan?.route);
