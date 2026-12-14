import { body, suggestion } from './src/stickers.js';

// The hint suggests a face. Does the server accept its ID?
const id = suggestion({ perfect: true, spin: 'full' });
console.log(id, body({ type: 'sticker', id }));
console.log(body({ type: 'sticker', id: 'unknown' }));
