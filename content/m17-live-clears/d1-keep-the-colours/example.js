import { takeCells } from './src/capture.js';

// After the clear, can we still read the original paint?
const grid = [['T', 'I'], ['S', 'J']];
const cells = takeCells({ grid, clearing: { rows: [1] } });
grid[1].fill(null);
console.log(cells);
