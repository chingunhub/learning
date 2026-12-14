// A scenario sets the board and the active piece. Every point, collision, spin and
// line clear after that belongs to the learner. Nothing here awards a result.
export function createShowcases({ stage, step, game, rules, createPiece, rotateRight, handleKey, colors }) {
  const quad = Array(4).fill('.#########');
  const options = [
    { label: 'Quad', rows: quad, type: 'I', turns: 1, row: 4, col: -2 },
    { label: 'Easy clear', rows: ['..########', '..########'], type: 'O', row: 6, col: 0 },
    { label: 'Spin', rows: ['##..######', '#..#######'], type: 'S', turns: 1, row: 16, col: 0, key: 'x' },
    {
      label: 'Mini spin',
      rows: ['###..#####', '####.#####'],
      type: 'S',
      turns: 1,
      row: 17,
      col: 2,
      key: 'z',
      from: 24,
    },
    {
      label: 'T triple',
      rows: ['....#.....', '..........', '####.#####', '###..#####', '####.#####'],
      type: 'T',
      row: 15,
      col: 2,
      key: 'z',
      from: 20,
    },
    { label: 'Perfect', rows: quad, type: 'I', turns: 1, row: 4, col: -2, clean: true, from: 20 },
  ].filter((option) => step >= (option.from || 19));
  const normalDelay = game.lockDelay;
  let current = null;
  let score = 0,
    lines = 0,
    last = '',
    remaining = 0;
  let waiting = null,
    practice = false;
  const buttons = options.map((option) => stage.button(option.label, () => choose(option)));
  const auto = stage.button('Auto finish', () => {
    auto.setAttribute('aria-pressed', String(auto.getAttribute('aria-pressed') !== 'true'));
  });
  auto.title = 'Turn on to perform the final key presses whenever you choose a setup';
  auto.setAttribute('aria-pressed', 'false');

  function choose(option) {
    if (game.over || !game.started) rules.startGame(game);
    if (game.paused) rules.togglePause(game);
    if (rules.gameState(game) !== 'playing') {
      waiting = option;
      return;
    }
    waiting = null;
    current = option;
    practice = true;
    buttons.forEach((button, i) => button.classList.toggle('on', options[i] === option));
    for (const row of game.grid) row.fill(null);
    // Keep one block on the ledge above the setup unless the goal is a perfect clear.
    if (!option.clean) game.grid[game.grid.length - option.rows.length - 1][9] = colors.J;
    option.rows.forEach((row, r) => {
      [...row].forEach((ch, c) => {
        if (ch === '#') game.grid[game.grid.length - option.rows.length + r][c] = colors['JLSZ'[(r + c) % 4]];
      });
    });
    const piece = createPiece(option.type);
    for (let i = 0; i < (option.turns || 0); i++) piece.shape = rotateRight(piece.shape);
    game.piece = { ...piece, row: option.row, col: option.col, rotation: option.turns || 0 };
    game.lastTurn = false;
    if ('lastKicked' in game) game.lastKicked = false;
    game.dropTimer = game.lockTimer = game.lockResets = 0;
    game.canHold = true;
    game.lockDelay = 4000;
    score = game.score;
    lines = game.lines;
    remaining = 0;
    if (auto.getAttribute('aria-pressed') === 'true') {
      if (option.key) handleKey(game, option.key);
      handleKey(game, ' ');
    }
  }

  function update(dt) {
    const phase = rules.gameState(game);
    if (phase === 'over') {
      current = waiting = null;
      remaining = 0;
      game.lockDelay = normalDelay;
      practice = false;
    }
    if (current && phase !== 'paused') {
      if (phase !== 'playing') game.lockDelay = normalDelay;
      if (game.lines !== lines || phase === 'entering' || (phase === 'playing' && game.piece.row < 4)) {
        game.lockDelay = normalDelay;
        last = `${current.label} · ${game.lines - lines} line${game.lines - lines === 1 ? '' : 's'} · +${game.score - score} pts`;
        remaining = 3500;
        current = null;
        buttons.forEach((button) => button.classList.remove('on'));
      }
    }
    if (phase !== 'paused') remaining -= dt;
    if (waiting && phase === 'playing') choose(waiting);
  }

  function message() {
    if (game.paused) return 'Paused · P to resume';
    if (waiting) return `${waiting.label} queued`;
    const phase = rules.gameState(game);
    if (current) {
      if (phase === 'clearing') return 'Clearing · rows still on screen';
      return game.lastTurn || !current.key
        ? 'Space to finish'
        : `${current.key.toUpperCase()} to turn · Space to finish`;
    }
    if (remaining > 0) return last;
    if (phase === 'title' || phase === 'over') return 'Enter starts · or pick a setup';
    return '← → ↓ move · ↑ X Z A turn · C hold · Space drop · P pause';
  }
  return { update, message, practice: () => practice };
}
