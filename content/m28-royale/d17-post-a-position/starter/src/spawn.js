// Blockfall bundles src/planner.js separately so the exported game works
// offline. In a hosted game a worker can also load a module from a URL.
import source from '@blockfall/planner';

export function spawn() {
  const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
  try {
    return new Worker(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}
