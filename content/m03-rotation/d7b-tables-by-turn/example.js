import * as tables from './src/kicks.js';

// Change only the piece. Which offsets differ?
const piece = { type: 'I', rotation: 0 };
if (tables.kicksFor) {
  console.log(tables.kicksFor(piece, 1));
  piece.type = 'T';
  console.log(tables.kicksFor(piece, 1));
} else {
  console.log('Add kicksFor in kicks.js to inspect your tables.');
}
