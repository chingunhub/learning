// Small worked examples for the lesson diagrams. The curriculum tests check these
// observations against the actual engine, both with and without moves at rest.
export const pocket = ['...#......', '###...####', '####.#####'];
export const overhang = ['...#T.....', '###.TT####', '####T#####'];
export const underRoof = ['...#......', '###TTT####', '####T#####'];
export const single = ['..........', '...##.....', '###.######'];
export const double = ['..........', '..........', '...#......'];
export const split = ['..........', '##....####', '##....####'];
export const firstO = ['..........', '##..OO####', '##..OO####'];
export const twoO = ['..........', '##OOOO####', '##OOOO####'];
export const layerCounts = [
  // Each layer lists the counts visited, waiting, and distinct landings.
  [
    [1, 7, 0],
    [8, 33, 1],
    [41, 69, 6],
    [110, 92, 18],
    [202, 104, 28],
    [306, 96, 35],
    [402, 85, 38],
    [487, 80, 38],
    [567, 78, 38],
    [645, 75, 38],
    [720, 72, 38],
    [792, 72, 38],
    [864, 72, 38],
    [936, 71, 38],
    [1007, 63, 38],
    [1070, 48, 38],
    [1118, 32, 38],
    [1150, 17, 38],
    [1167, 8, 38],
    [1175, 3, 38],
    [1178, 0, 38],
  ],
  [
    [1, 7, 0],
    [8, 29, 1],
    [37, 51, 6],
    [88, 63, 14],
    [151, 71, 22],
    [222, 73, 29],
    [295, 73, 33],
    [368, 72, 34],
    [440, 72, 34],
    [512, 72, 34],
    [584, 72, 34],
    [656, 72, 34],
    [728, 72, 34],
    [800, 72, 34],
    [872, 71, 34],
    [943, 62, 34],
    [1005, 58, 34],
    [1063, 41, 34],
    [1104, 24, 35],
    [1128, 11, 35],
    [1139, 3, 35],
    [1142, 0, 35],
  ],
];

export function puzzleFrame(action: number) {
  const empty = '..........';
  const top =
    action === 0
      ? ['....T.....', '...TTT....', empty]
      : action === 1
        ? ['....T.....', '....TT....', '....T.....']
        : [empty, empty, empty];
  return [
    ...top,
    empty,
    ...(action === 2 ? overhang : action === 3 ? underRoof : action >= 4 ? double : pocket),
  ];
}

export function laneEvents(end: number) {
  return [end - 57, end - 38, end - 19, end];
}

export function tapeFault(source: string) {
  // A deliberately tiny exercise with a fixed free-play start. Only the editable fields are shown.
  let data;
  try {
    data = JSON.parse(source);
  } catch {
    return { step: 0, why: 'The text ends before JSON can form a value. Check quotes, commas and brackets.' };
  }
  if (data?.version !== 1) return { step: 1, why: 'Unknown version. The viewer knows version 1.' };
  if (!Number.isInteger(data.frames) || data.frames < 0 || data.frames > 6000)
    return { step: 2, why: 'A duration must be a whole number from 0 to 6,000 frames.' };
  if (!Array.isArray(data.inputs)) return { step: 3, why: 'Inputs need to be a list of pairs.' };
  let previous = 0;
  for (const [i, mark] of data.inputs.entries()) {
    const prefix = 'Pair ' + (i + 1) + ' ';
    if (!Array.isArray(mark) || mark.length !== 2)
      return { step: 3, why: prefix + 'must have a frame and a command.' };
    if (!Number.isInteger(mark[0]) || mark[0] <= previous || mark[0] > data.frames)
      return {
        step: 3,
        why: prefix + 'needs an integer frame after ' + previous + ' and within ' + data.frames + '.',
      };
    if (typeof mark[1] !== 'string' || !/^[LRDCZAHSX]$/.test(mark[1]))
      return { step: 3, why: prefix + 'uses an unknown command.' };
    previous = mark[0];
  }
  return {
    step: 4,
    why:
      'Accepted for seed 42. ' +
      data.inputs.length +
      ' inputs, ' +
      (data.frames - previous) +
      ' quiet frames at the end. The engine calculates the score.',
  };
}
