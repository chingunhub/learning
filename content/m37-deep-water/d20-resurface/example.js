import { tide } from './src/tide.js';

const events = {};
const log = [];
const canvas = {
  getContext: () => ({}),
  addEventListener(name, handler) { events[name] = handler; },
  removeEventListener(name) { delete events[name]; },
};
let number = 0;
function create() {
  const id = ++number;
  return {
    draw(ms) { log.push([id, ms]); },
    dispose() { log.push(['close', id]); },
  };
}
const sea = tide(canvas, create);
sea.draw(42, 0.5, false);
events.webglcontextlost?.({ preventDefault() { log.push('lost'); } });
log.push(sea.draw(84, 1, false));
events.webglcontextrestored?.();
sea.draw(126, 1, false);
sea.dispose();
console.log(log);
