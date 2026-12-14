// Compact geometry for two families of first-bag setups. A letter represents
// one group of four cells. Rows begin at column 0 and run from row 16 to 19.
// https://four.lol/perfect-clears/opener/
// https://four.lol/perfect-clears/grace-system/
const patterns = [
  ['Grace', 'LLLJJJ', 'LZOOSJ', 'ZZOOSS', 'ZIIIIS'],
  ['Grace', 'SIIIIZ', 'SSOOZZ', 'JSOOZL', 'JJJLLL'],
  ['PCO', 'LLLZZ', 'LOOTZZ', 'JOOTTSS', 'JJJTSS'],
  ['PCO', 'JJJZZ', 'OOJTZZ', 'OOLTTSS', 'LLLTSS'],
  ['PCO', 'LLLIZZ', 'LOOITZZ', 'JOOITTSS', 'JJJITSS'],
  ['PCO', 'JJJIZZ', 'OOJITZZ', 'OOLITTSS', 'LLLITSS'],
  ['PCO', 'ILLLZZ', 'ILOOTZZ', 'IJOOTTSS', 'IJJJTSS'],
  ['PCO', 'IJJJZZ', 'IOOJTZZ', 'IOOLTTSS', 'ILLLTSS'],
  ['PCO', 'JJLLZZ', 'JOOLTZZ', 'JOOLTTSS', 'IIIITSS'],
  ['PCO', 'LOOJZZ', 'LOOJTZZ', 'LLJJTTSS', 'IIIITSS'],
  ['PCO', 'IIIIZZ', 'JJLLTZZ', 'JOOLTTSS', 'JOOLTSS'],
  ['PCO', 'IIIIZZ', 'LOOJTZZ', 'LOOJTTSS', 'LLJJTSS'],
];
const mirror = { S: 'Z', Z: 'S', J: 'L', L: 'J', I: 'I', T: 'T', O: 'O', '.': '.' };

export const layouts = patterns.flatMap(([name, ...lines]) => {
  const rows = lines.map((line) => line.padEnd(10, '.'));
  const flipped = rows.map((line) =>
    [...line]
      .reverse()
      .map((c) => mirror[c])
      .join(''),
  );
  return [
    { name, rows },
    { name, rows: flipped },
  ];
});
