import { recover } from './src/preferences.js';

const settings = { sound: false, guide: 'cells', scene: 'retired' };
const saved = { version: 1, settings };
console.log(recover(saved, true));
console.log(recover({ ...saved, version: 2 }, true));
