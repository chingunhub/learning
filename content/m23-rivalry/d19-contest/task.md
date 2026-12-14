---
title: "Drill: run seven players on one seed"
kind: forge
workspace: rivals
env: node
summary: "Give each rival a real game, record results from the engine and change the leaderboard without changing the game."
focus: ["src/contest.js"]
parts:
  - { title: "Start a run", file: src/contest.js, symbol: entrant }
  - { title: "Play one turn", file: src/contest.js, symbol: tick }
  - { title: "Rank the results", file: src/contest.js, symbol: order }
readonly: ["preview.js","race.js","race.css"]
preview: preview.js
needs: ["m23/l19-contest"]
---

Finish `src/contest.js`. **Play** gives each entrant a board, a clock for measuring search cost and a seat in a results table.

### 1. Start a run

`entrant(face, seed)` returns a fresh object with `face`, `game: seededGame(seed)`, `out: false`, `tactic` and `last` both null. Start `placed`, `bestCombo`, `bestChain`, `spins`, `quads` and `perfects` at zero.

### 2. Play one turn

`tick(run, decide = choose)` mutates a single run. Return false immediately if it's out.

1. Start with `readTurn(game)`. Give `decide(view, run.face)` the first six letters of the queue as `next`, `chain` from `game.backToBack`, `combo`, `placed` and a copy of `tactic` (or null).
2. A missing choice or a refused `playInputs(game, choice.moves)` puts that player out. Return false without counting a piece.
3. On success, increment `placed`. Remember the choice as `last` and its `intent` as `tactic`, defaulting to null. Count spin **clears**, four-row clears and perfect clears. A single turn can earn several. Track the two peak streaks.
4. Set `out` from `game.over`. A successful last lock still returns true.

### 3. Rank the results

`order(entries, metric = 'score')` returns a new array. Survivors always come first. Within each group, sort highest metric first. `score` lives on `game`. The other choices are `bestCombo`, `bestChain`, `spins`, `quads` and `perfects` on the entrant. Break ties by higher score, then more lines. Leave exact ties in their original order.

## Your experiment

Run 36 turns at seed 4. Select a rival, stop and replay its **Last move**. Switch **Rank by** without resetting. Does the same bot still lead? Repeat on a new seed.

Write down how many times Perfect emptied the well and how many spins Master earned. Those are your starting numbers. In the next two chapters you'll give Perfect a longer search and ask Master to prove a triple is reachable. Save the seed for a rematch.

## Hints

### Give both bots the same information

The two arguments to `decide` are the copy and the face. Replacing `view.next` with a slice gives your bots the **same** forecast.

### The spin count never increases

Save `game.spins` and `game.lines` as numbers before calling `playInputs`. Saving a second reference to `game` won't preserve the old scores.

### Ties and top-outs

`Number(false)` is zero. Begin a comparator with `Number(a.out) - Number(b.out)`. Follow it with `||` and the next difference to resolve ties.
