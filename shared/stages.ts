/** Each independently startable course is a stage in the module manifests. */
export interface Stage {
  number: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  bonus?: boolean;
  name: string;
  description: string;
  outline: string[];
  boardTheme?: 'vault';
}

export const stages: Stage[] = [
  {
    number: 1,
    name: 'Build Blockfall',
    description:
      'Turn a blank canvas into a falling-block game. Draw the well, make pieces move, score spins and give each landing a sound.',
    outline: [
      '..........',
      '....TTT...',
      '.....T....',
      '..........',
      '..........',
      '.........L',
      'J......LLL',
      'JJJ.SS.OOZ',
      'IIIISS.OOZ',
    ],
  },
  {
    number: 2,
    name: 'Code a CPU opponent',
    description:
      'Teach a bot to read the stack, find legal moves and look ahead. Then face it with the same twelve pieces.',
    outline: [
      '....OO....',
      '....OO....',
      '..........',
      '###.......',
      '..........',
      '..........',
      '.....#####',
    ],
  },
  {
    number: 3,
    name: 'Replay & Training Lab',
    description:
      'Rewind a game and play a different ending. Build spin and perfect-clear puzzles, prove a solution and race your best run.',
    outline: ['....T.....', '...TTT....', '..........', '...#......', '###...####', '####.#####'],
  },
  {
    number: 4,
    name: 'Game feel studio',
    description:
      'Keep the next piece moving as the last one bursts into light. Make bubbles, shape a sound, animate a face and dive into shaders.',
    outline: ['.....TT...', '....TT....', 'OO...I....', 'OO...I..SS', '##...I.SS#'],
  },
  {
    number: 5,
    name: 'Build a bot arena',
    description:
      'Search for spins and perfect clears, build seven distinct rivals and compare their decisions on the same board.',
    outline: ['....TTT...', '.....T....', '###.#.####', '##...#####', '###.######'],
  },
  {
    number: 6,
    name: 'Game modes and battles',
    description:
      'Make an arcade with nine modes, from timed runs and Zone practice to real-time duels and a battle royale with seven bots.',
    outline: ['....I.....', '....I.....', '###.######', '########.#', '########.#'],
  },
  {
    number: 7,
    name: 'Multiplayer lab',
    description:
      'Bring two players into the same room. Handle late inputs, reconnect a dropped player and settle a match fairly.',
    outline: ['..O...O..', '...I.I...', '....T....'],
  },
  {
    number: 8,
    bonus: true,
    name: 'Build Echo Vault',
    description:
      'Record a walk, rewind and let your past self hold a door open. Design a puzzle room and add it to the campaign.',
    outline: ['#########', '#e..@A.E#', '#########'],
    boardTheme: 'vault',
  },
];

export const isBonus = (number: number) => stages.some((stage) => stage.number === number && stage.bonus);

export interface Milestone {
  face: import('../web/src/art/avatars.js').Face;
  id: string;
  title: string;
  body: string;
  /** Where the learner can see what they built. */
  link: { href: string; label: string };
}

/** A useful handoff at the last playable drill of each course. */
const finishes: Milestone[] = [
  {
    id: 'm09/d27-sound',
    face: 'stacker',
    title: 'You built Blockfall.',
    body: 'That first row of cells now has its own physics, scoring and sound. Next you can teach an opponent to play it.',
    link: { href: '/course/2', label: 'Build a CPU' },
  },
  {
    id: 'm12/d9-play-the-cpu',
    face: 'master',
    title: 'Your CPU is in the game.',
    body: 'You can trace a decision from a seed to its landing. Next, rewind the run and take over one frame before the drop.',
    link: { href: '/course/3', label: 'Build the replay lab' },
  },
  {
    id: 'm42/d12-race-your-best',
    face: 'speed',
    title: 'Your ghost is ready.',
    body: 'You turned a recording into a training partner. Keep a favourite puzzle and give your next perfect clear some impact.',
    link: { href: '/course/4', label: 'Try game feel' },
  },
  {
    id: 'm16/d12-open-the-vault',
    face: 'perfect',
    title: 'The vault is open.',
    body: 'Your own puzzle joins the campaign. Every escape can be replayed from inputs alone. Keep your project and try designing another room.',
    link: { href: '/course/8', label: 'Visit my builds' },
  },
  {
    id: 'm19/d14-compose',
    face: 'speed',
    title: 'Your game has a pulse.',
    body: 'The rules, the visuals and the audio now run on their own clocks. You can give the same landing a different personality by changing a single cue.',
    link: { href: '/learn/m37/l15-the-centre-of-a-pixel', label: 'Explore shaders' },
  },
  {
    id: 'm37/d20-resurface',
    face: 'perfect',
    title: 'The water is back.',
    body: 'The world around your game can go dark and come back while the pieces keep falling. Try that world in a battle or build the rivals who will play there.',
    link: { href: '/course/5', label: 'Meet the rivals' },
  },
  {
    id: 'm30/d27-rematch',
    face: 'adaptive',
    title: 'Seven rivals, one arena.',
    body: 'You can replay the spins and compare them across seeds. Now give those decisions a deadline, send garbage between boards and see which player survives.',
    link: { href: '/course/6', label: 'Build a battle' },
  },
  {
    id: 'm28/d22-scorecard',
    face: 'wide',
    title: 'Seven rivals, one survivor.',
    body: 'Read the story behind a win in Results. Now give all your modes a front door and make a game you can keep.',
    link: { href: '/learn/m38/l23-pick-a-game', label: 'Build the menu' },
  },
  {
    id: 'm38/d29-the-arcade',
    face: 'stacker',
    title: 'Your arcade is open.',
    body: 'You built nine modes, a control layout and a menu that takes you between them. Download a copy, or connect two browsers and see how the rules change.',
    link: { href: '/course/7', label: 'Build multiplayer' },
  },
  {
    id: 'm36/d28-the-clubhouse',
    face: 'counter',
    title: 'Two windows. One game.',
    body: 'Your own server can match players, recover a seat and replay the duel. Save your club and open the same build in two windows to play it again.',
    link: { href: '/course/7', label: 'Visit my builds' },
  },
];
export const milestones: Record<string, Milestone> = Object.fromEntries(finishes.map((f) => [f.id, f]));
