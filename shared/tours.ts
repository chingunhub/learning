import type { Stage } from './stages';

/** Only these checkpoints can be played from the library. They never go through
 * the student's editor, save routes or grader. */
export interface Tour {
  key: string;
  title: string;
  tip: string;
  lesson: string;
  /** Open a particular screen of a finished project. */
  station?: 'replay' | 'workshop' | 'race';
}

export const tours: Record<Stage['number'], Tour[]> = {
  1: [
    {
      key: 'm09/d27-sound',
      title: 'Finished game',
      tip: 'Turn on Auto finish, then try T triple and Perfect. Can you hear which reward wins when a move earns several?',
      lesson: 'm09/l27-sound',
    },
    {
      key: 'm05/d10-ghost-and-hard-drop',
      title: 'Ghost piece',
      tip: 'Steer the piece over a ledge. Watch the drop distance, then press Space to compare the real landing with the guide.',
      lesson: 'm05/l10-where-it-lands',
    },
    {
      key: 'm08/d19-clear-flash',
      title: 'Clear timing',
      tip: "Enable Auto finish and choose Quad. Notice how long the board waits. You'll revisit that pause in Game feel studio.",
      lesson: 'm08/l19-a-beat',
    },
  ],
  2: [
    {
      key: 'm12/d9-play-the-cpu',
      title: 'Duel',
      tip: 'Try Watch bots, then take control of a round. Can you do better with the very same pieces? Replay seed gives you another chance.',
      lesson: 'm12/l9-play-the-cpu',
    },
    {
      key: 'm11/d4-reachable-drops',
      title: 'Find a route',
      tip: 'Choose Ledge and step through the inputs. Look for the sideways move that a straight drop could never reach.',
      lesson: 'm11/l4-reachable-drops',
    },
    {
      key: 'm11/d6-look-ahead',
      title: 'Look ahead',
      tip: 'Try the L + I puzzle. Compare Play greedy with Play forecast and see who leaves room for the I.',
      lesson: 'm11/l6-look-ahead',
    },
  ],
  3: [
    {
      key: 'm42/d12-race-your-best',
      station: 'replay',
      title: 'Replay desk',
      tip: 'Select a Right mark, choose Compare and erase that key. Jump to First change, step back once and take over.',
      lesson: 'm40/l5-first-change',
    },
    {
      key: 'm42/d12-race-your-best',
      station: 'workshop',
      title: 'Puzzle workshop',
      tip: 'Solve Split pair with a budget of 1, then 2. Play the proof. Can you design another two-piece perfect clear?',
      lesson: 'm42/l11-prove-the-puzzle',
    },
    {
      key: 'm42/d12-race-your-best',
      station: 'race',
      title: 'Ghost race',
      tip: 'Press C, S, C, X for a T-spin double. The first tap starts the race. Finish once and race your best.',
      lesson: 'm42/l12-race-your-best',
    },
  ],
  8: [
    {
      key: 'm15/d8-seal-a-loop',
      title: 'Meet your echo',
      tip: 'Walk left three times. Seal the walk with Z and head back the other way. Where is your past self when you reach the door?',
      lesson: 'm15/l8-seal-a-loop',
    },
    {
      key: 'm16/d12-open-the-vault',
      title: 'Vault campaign',
      tip: 'Push the crate onto plate a. Use the lower passage to reach the exit, then try Borrowed Time with an echo.',
      lesson: 'm16/l12-open-the-vault',
    },
    {
      key: 'm16/d11-design-a-vault',
      title: 'Room workshop',
      tip: 'Choose Play tape to watch a solution. Rewind and try the same room yourself.',
      lesson: 'm16/l11-design-a-vault',
    },
  ],
  4: [
    {
      key: 'm37/d20-resurface',
      title: 'Deep water',
      tip: 'Drop a piece. Use Test loss to switch to the spare scene and Restore to rebuild it. You can also choose Canvas 2D directly.',
      lesson: 'm37/l20-resurface',
    },
    {
      key: 'm37/d19-texture',
      title: 'In the current',
      tip: 'Press Play. Pause on a bend in the tentacles and step forward by tenths of a second. The chart shows the waves behind the motion.',
      lesson: 'm37/l19-texture',
    },
    {
      key: 'm19/d14-compose',
      title: 'Opening night',
      tip: 'Choose Perfect, enable Sound and press Drop. Pull the time slider back to the first frame where the well is empty.',
      lesson: 'm19/l14-compose',
    },
    {
      key: 'm17/d4-weight',
      title: 'Impact',
      tip: 'Drop the long piece and scrub through contact. Watch the well move while the next piece is already in play.',
      lesson: 'm17/l4-weight',
    },
    {
      key: 'm18/d9-iridescence',
      title: 'Bubble skin',
      tip: 'Switch Bubbles off and on. Look at a corner shared by several colours, then drop to see where the light travels.',
      lesson: 'm18/l9-iridescence',
    },
  ],
  5: [
    {
      key: 'm30/d25-chase',
      title: 'Spin setup',
      tip: 'Press Play. Follow five placements, then look for the final kick. Try My turn and see if you can build a different route.',
      lesson: 'm30/l25-chase',
    },
    {
      key: 'm29/d23-prove-the-finish',
      title: 'Perfect clear',
      tip: 'Select Seven to empty and play the proof. Reduce the budget and see when the search loses sight of the finish.',
      lesson: 'm29/l23-prove-the-finish',
    },
    {
      key: 'm23/d19-contest',
      title: 'Seven rivals',
      tip: 'Run the same pieces through all seven bots. Rank by points, then by best combo. Select a rival to follow its decisions.',
      lesson: 'm23/l19-contest',
    },
    {
      key: 'm30/d27-rematch',
      title: 'Rematch',
      tip: 'Run Master on seed 4. Compare the two versions near turn 22, then try more seeds before declaring a winner.',
      lesson: 'm30/l27-rematch',
    },
  ],
  6: [
    {
      key: 'm38/d29-the-arcade',
      title: 'Arcade',
      tip: 'Try Dig with the Outline guide. Return to Menu, choose Battle and launch all seven rivals. The same controls work in every game.',
      lesson: 'm38/l23-pick-a-game',
    },
    {
      key: 'm28/d22-scorecard',
      title: 'Battle royale',
      tip: 'Start with Watch 7. Pick a rival to follow, or take over. For an eighth seat, reset and choose 7 + me.',
      lesson: 'm28/l22-scorecard',
    },
    {
      key: 'm27/d16-live-duel',
      title: 'Live duel',
      tip: 'Choose Play CPU. Try Crossfire in Setup and race the rival to the first hard drop.',
      lesson: 'm27/l16-live-duel',
    },
    {
      key: 'm26/d12-release',
      title: 'Zone',
      tip: 'Try Reach 25. Freeze the last rows, then release the bank. Queue 5 first to see some of the attack go into defence.',
      lesson: 'm26/l12-release',
    },
    {
      key: 'm24/d4-downstack',
      title: 'Time trials',
      tip: 'Try Sprint with Near finish. Then switch to Dig. The movement is identical, but which rows count towards the finish?',
      lesson: 'm24/l4-downstack',
    },
  ],
  7: [
    {
      key: 'm36/d28-the-clubhouse',
      title: 'Play a friend',
      tip: 'Choose Open player 2. In both windows leave Code blank, join the queue and ready up. The match and practice profiles stay on this computer.',
      lesson: 'm33/l10-duel',
    },
    {
      key: 'm33/d12-prediction',
      title: 'Play through lag',
      tip: 'Join a duel in both windows. Add 300 ms in Network. Tap Left with prediction on and off and compare the first frame.',
      lesson: 'm33/l12-prediction',
    },
    {
      key: 'm34/d18-first-disagreement',
      title: 'Rewind',
      tip: 'Join from both windows, play a few turns and concede. Replay the match, then change one input and find the first disagreement.',
      lesson: 'm34/l18-first-disagreement',
    },
    {
      key: 'm31/d3-round-trip',
      title: 'Measure latency',
      tip: 'Connect and try 10 pings. Move One way while they travel. Which number changes first, the median or the range?',
      lesson: 'm31/l3-round-trip',
    },
  ],
};
