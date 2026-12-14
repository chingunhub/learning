---
title: "Drill: let Perfect choose a plan"
kind: forge
workspace: rivals
env: node
summary: "Choose between a proven finish, a known opening and a survivable move. Audit a full ten-turn attempt."
focus: ["src/perfect.js"]
readonly: ["preview.js"]
preview: preview.js
needs: ["m21/l10-perfect"]
---

Write `perfect(view, roots, budget = 48)` in `src/perfect.js`. Return `null` if there are no legal roots. Otherwise return a copy of the chosen offer plus `reason` and `plan`. Keep the view and offers unchanged.

## Decide in this order

1. If any root is a perfect clear, use `bestOf` and `stackValue` to select one of those clears. Return `reason: 'clear'` with a one-offer plan.
2. Run `shortFinish(view, 4, budget)`. If solved, choose its first offer, keep the full plan, and use `'finish'`.
3. Try `fromBook(view)`. If successful, use its first offer, its plan and its name as the reason.
4. Pick the best root by `masterValue(move, view.chain ?? 0)` minus **1.5 times its tallest column**. Use an empty plan. Say `'limit'` if the short search stopped early or `'stack'` otherwise.

A plan is a list of offers. The returned top-level `moves` must be the inputs for **one** piece. The game asks again after every lock.

## Try it in Play

Watch **Ten-turn trial** on Bag 4 with the default budget. Seek through the pocket exchanges. Select **Current decision** to see how far the bot could plan at the beginning. Compare **Off book**. Toggle **Edit starting cells** and spoil the opening with a high block.

## Hints

### The bot overlooks an immediate clear

Test `roots.length` before searching. Use `roots.filter(m => m.perfect)` to avoid comparing an immediate victory with an ordinary move.

### Where do I put the opening name?

The opening name belongs to the record returned by `fromBook`. Return `{ ...plan[0], reason, plan }`.

### My fallback has no long-term plan

An empty plan in the fallback means the move is useful now. It still has legal `moves`.
