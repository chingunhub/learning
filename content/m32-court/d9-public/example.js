import { pack, unpack } from './src/snapshot.js';
import { COLORS } from './engine/config.js';

// Can ten cells make the round trip as one string?
const row = Array(10).fill(null);
row[3] = COLORS.O;
row[5] = COLORS.I;
const lines = pack([row]);
if (lines) console.log(lines, unpack(lines));
