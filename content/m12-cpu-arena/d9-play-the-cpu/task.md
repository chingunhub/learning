---
title: "Drill: play your CPU"
kind: forge
workspace: blockfall-cpu
env: node
summary: "Run and referee a turn-based match between a human and a CPU."
focus: ["src/duel.js"]
parts:
  - { title: "Start a match", file: src/duel.js, symbol: createDuel }
  - { title: "Commit a round", file: src/duel.js, symbol: finishRound }
readonly: ["preview.js"]
preview: preview.js
needs: ["m12/l9-play-the-cpu","m11/l6-look-ahead","m12/l7-seeded-trials","m12/l8-paired-seeds"]
---

Finish `src/duel.js`. The supplied preview handles input and draws both wells. You own the match state and result.

### 1. Start a match

`createDuel(seed, limit = 12)` returns `{ human, cpu, round: 0, limit, winner: null }`. Give each side its own `seededGame(seed)`. The limit is a positive number of rounds.

### 2. Commit a round

`finishRound(duel, decide)` updates the duel and returns `duel.winner`. For a finished match, return its stored winner immediately. Otherwise do the following.

1. If the human is still playing, commit the current pose using `playInputs(human, ['drop'])`. All human movement and hold happened before this call.
2. Give a living CPU one decision using `readTurn(cpu)`. Apply its plan with `playInputs`. A missing or refused plan loses. A spawn top-out also loses. An already lost human still gives the CPU this opportunity.
3. Increment `round` once. Two losses give `'draw'`. A single loss gives `'human'` or `'cpu'` to the survivor. At the limit compare `lines` and draw on equality. Otherwise leave `winner` as `null`.

Use the arrow keys or the buttons. Space or **Drop** commits both turns. **Replay seed** resets both games. The **CPU** button restarts the seed and switches between greedy and lookahead with the weights you tuned in `src/challenger.js`. The CPU's last path appears below the two wells. Try beating both on the same seed.

## Try it in play

Press **Watch bots** to borrow the greedy planner on your side. Stop with **Take over** as soon as you see a placement you would play differently. **Undo** first cancels an unfinished turn, then rewinds complete rounds by replaying both sets of controls.

Win or lose, try one counterfactual. Undo a round and choose a new landing against the same opponent. Can you change the result? This local referee deliberately waits for a pair of commits. Real-time battle will replace that shared round with two clocks.

## Hints

### Same seed, different bags

Call `seededGame(seed)` independently for each player. Copying one game shares its random function.

### The CPU loses turns when my spawn is blocked

Commit the CPU's opportunity before adjudicating either side. The joint-loss rule depends on both outcomes.

### My score breaks an apparent draw

The comparison uses cleared lines. Hard-drop points and combos do not break a tie in this arena.

### Repeated Space changes a finished game

Test `duel.winner !== null` before moving either side or asking for another plan.
