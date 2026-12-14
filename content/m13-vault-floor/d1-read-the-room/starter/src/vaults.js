// Permanent blueprints. The running game owns its positions and recordings.
export const VAULTS = [
  {
    id: 'receiving',
    name: 'Receiving',
    limit: 12,
    slots: 0,
    cue: 'Park the crate on plate a, then take the lower passage.',
    rows: ['#########', '#@.$a#..#', '#....A.E#', '#########'],
  },
  {
    id: 'borrowed-time',
    name: 'Borrowed Time',
    limit: 7,
    slots: 1,
    cue: 'Leave an echo at the far-left plate. A finished tape keeps its place.',
    rows: ['#########', '#a..@A.E#', '#########'],
  },
  {
    id: 'crossing-hour',
    name: 'Crossing Hour',
    limit: 10,
    slots: 1,
    cue: 'One echo must open A and then B. Give your live runner time to reach the first door.',
    rows: ['############', '#a...b######', '#@##########', '#..A...B..E#', '############'],
  },
  {
    id: 'freight-lift',
    name: 'Freight Lift',
    limit: 10,
    slots: 1,
    cue: 'The crate can keep one channel powered. Someone else must hold the other.',
    rows: ['###########', '#a.$.@..b##', '#####A#####', '#####B#####', '#####E#####', '###########'],
  },
  {
    id: 'twin-locks',
    name: 'Twin Locks',
    limit: 8,
    slots: 2,
    cue: 'Door A listens to both a plates. Leave one recording on each side.',
    rows: ['###########', '#a...@...a#', '#####A#####', '#####.#####', '#####E#####', '###########'],
  },
];

export const COMMANDS = ['U', 'R', 'D', 'L', '.'];
export const isCommand = (command) => COMMANDS.includes(command);
