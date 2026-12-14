import { defaults, assign, translate } from './src/bindings.js';

const first = assign(defaults, 'drop', 'c');
const next = assign(first, 'hold', 'j');
console.log('old hold', defaults.hold, 'new hold', next.hold);
console.log('press C', JSON.stringify(translate(next, 'c')));
console.log('press Space', translate(next, ' '));
