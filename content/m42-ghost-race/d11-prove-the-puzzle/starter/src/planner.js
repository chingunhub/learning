// The viewer calls your solver in a separate thread so editing stays responsive.
// This tiny adapter uses the same worker packaging as the battle royale.
import { solve } from './solve.js';

self.onmessage = ({ data }) => {
  const { puzzle, budget } = data;
  try {
    self.postMessage({ answer: solve(puzzle, budget) });
  } catch (error) {
    self.postMessage({ error: error.message || 'Check the solve function.' });
  }
};
