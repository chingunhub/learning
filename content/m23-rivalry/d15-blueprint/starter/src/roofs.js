// Each line is a shape to aim for *before* the T turns into the opening.
// The first pattern and its relatives use the TKI idea. See https://four.lol/openers/tki/
const drawings = [
  ['..........', 'L..ZZ.S...', 'L...ZZSSOO', 'LL.IIIISOO'],
  ['.....S....', 'L..ZZSS.OO', 'L...ZZSJOO', 'LL.IIIIJJJ'],
  ['.......J..', 'L..ZZ.SJJJ', 'L...ZZSSOO', 'LL.IIIISOO'],
  ['.....S....', 'L..ZZSSJJ.', 'L...ZZSJOO', 'LL.IIIIJOO'],
  ['...S......', 'L..SS.....', 'L...SJJJOO', 'LL.IIIIJOO'],
  ['...S......', 'L..SSOOZZ.', 'L...SOOJZZ', 'LL.IIIIJJJ'],
  ['..Z.......', '.ZZ....L..', 'JZ...LLLOO', 'JJJ.IIIIOO'],
  ['.....S....', 'J....SS...', 'JJJ...SLOO', 'IIII.LLLOO'],
  ['.....S....', 'L....SS...', 'LZZ...SJJJ', 'LLZZ.IIIIJ'],
  ['S.........', 'SS..ZZ.LLL', 'JS...ZZLOO', 'JJJ.IIIIOO'],
];
const reflect = { S: 'Z', Z: 'S', J: 'L', L: 'J' };
export const roofs = drawings.flatMap((rows, i) => {
  const name = 'Roof ' + (i + 1);
  const mirror = rows.map((row) =>
    [...row]
      .reverse()
      .map((c) => reflect[c] ?? c)
      .join(''),
  );
  return [
    { name, rows },
    { name, rows: mirror },
  ];
});
