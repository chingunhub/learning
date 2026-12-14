---
title: "Drill: switch styles without flickering"
kind: forge
workspace: rivals
env: node
summary: "Pick one of six specialists for this board. Commit to a plan for a few turns unless an opportunity interrupts it."
focus: ["src/adaptive.js"]
readonly: ["preview.js"]
preview: preview.js
needs: ["m23/l16-adaptive"]
---

Write `adapt(view, roots, previous = null, budget = 12)` in `src/adaptive.js`. Return exactly `{ style, why, age }`. No move should be played here.

If the style matches `previous.style`, increment its age. Otherwise begin at one. Never mutate the previous record.

## Use the first rule that matches

| Condition | style | why |
| --- | --- | --- |
| An immediate perfect clear | perfect | clear |
| Peak plus incoming at least 15, or at least two garbage rows | counter | pressure |
| A full T spin with lines now | master | spin |
| Peak at most four and `shortFinish(view, 3, budget)` solves | perfect | finish |
| Three lane cells and either four ready rows or an active combo | wide | wall |
| An offer clears four rows | stacker | quad |
| A previous style younger than four turns | previous style | stay |
| At least three holes | counter | cover |
| Empty board | perfect | start |
| Column 6 is empty | speed | shaft |
| Otherwise | master | open |

Get `heights` and `holes` from `measure`. Missing incoming pressure and combo mean zero. Use `inspect` for garbage and `lanes` for the wall. Only run the short finish search when the earlier rules allow it.

## Try it in Play

On **6–3** compare **Fresh decision** and **2 locks as 4-Wide**. Increase incoming pressure. Find the exact point where they agree. Try a ready quad and a spin.

## Hints

### How can I tell if the bot switched?

Make an inner `pick(style, why)` that builds the record using `previous?.style`. You'll need it on many exits.

### Multiple specialists want the turn

Order matters. Return immediately from each matching branch. Don't compare specialists' private scores.

### The expensive check runs every time

A short-circuit condition like `peak <= 4 && expensiveCheck()` lets the cheap test protect the expensive one.
