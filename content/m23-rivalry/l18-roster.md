---
title: "Seven ways to read one board"
minutes: 14
---

There are seven faces on our team now. We have a good way to ask each one for advice. Have we built a good way to **use** that advice?

Imagine the arena has to know whether a bot is returning a setup, a book entry, a forecast with three moves or a plain drop. Adding a new strategy would mean changing every display and every game loop. All the game really needs is one list of legal inputs for this turn.

## A small contract

Give every player a copy of the same kind of position. Accept the same answer from each player.

```js
const choice = choose(view, 'adaptive');
if (choice) {
  playInputs(game, choice.moves);
  memory = choice.intent;
}
```

Extra information can explain a choice. It must never give a bot permission to paint its preferred board directly into the game.

Try a first turn recorded with the seven policies. Two players can arrive at the same place for different reasons.

```viz chooser
{}
```

## Stacker is our control

We need someone to test an uncomfortable idea. What if a simpler plan is enough? Stacker wants one clean gap on the right. Reward the shortest of the nine building columns twice. Charge for the highest. That favours a platform that is tall **all the way across**. Charge heavily for a hole and for blocking the last column.

Give four rows a proper reward. Nudge Stacker away from spending one or two early. At a dangerous height, switch back to the ordinary safety score. A perfect clear can interrupt the plan too.

## Try a tempting mistake

One of Master's patterns can make a small spin on the way to a much better one. A perfectly reasonable rule is “take a T-spin if one exists”. We did that. Master ate part of its own roof one move before a double.

Order matters. Take a perfect clear first, then a full T clearing at least two. Check the opening book **before** accepting a single. Finish with the general setup search.

```quiz
Q: What goes wrong if all seven players share the same budget object?
- [ ] Cheap calls start turning into full searches
- [x] The first player can spend the later players' searches
- [ ] They will all play identical moves
> The closure remembers its counters. Make a new meter inside each call to choose.
```

## Different jobs, different limits

An exact finish checks many cheap continuations. A spin search explores many positions of a single piece. Give each job a separate limit. Passing `0` is a useful experiment. A default like `settings.searches || 7` would silently replace that deliberate zero with seven. The operator `??` only falls back for `null` or `undefined`.

### Two policies, one group of offers

A strategy can be a value stored under a name. Negative scores are useful when the thing to minimise is a cost. Higher still wins.

```js trace
const strategies = new Map([
  ['fast', m => -m.keys],
  ['safe', m => -m.holes],
]);
const moves = [{ keys: 2, holes: 1 }, { keys: 5, holes: 0 }];
for (const name of ['fast', 'safe']) {
  const score = strategies.get(name);
  console.log(name, moves.map(score));
}
```

Add a third strategy that dislikes both problems. Find the price per hole at which it just stops preferring the shorter route. This small example is also a convenient place to practise passing functions around before you bring the full board into it.

## Leave a place for a second opinion

Imagine a future battle rule where a bot has to intercept incoming garbage. All of the legal moves are right here in `roots`. Accept an optional **callback**. Pass it the original view, the chosen policy name, the list of offers and the specialist's recommendation. It can return the same pick or choose a different one.

```js
function takeFour(view, style, roots, pick) {
  return roots.find(move => move.cleared === 4) ?? pick;
}
const reply = choose(view, 'wide', { consider: takeFour });
```

We'll use those knobs again when seven bots share one machine.
