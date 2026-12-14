---
title: "Drill: design a vault"
kind: forge
workspace: echo-vault
env: node
summary: "Find the shortest solo escape and author a room with a demonstrable echo solution."
focus: ["src/design.js","src/workshop.js"]
parts:
  - { title: "Find the solo route", file: src/design.js, symbol: soloDistance }
  - { title: "Design your room", file: src/workshop.js, symbol: workshop }
  - { title: "Prove the escape", file: src/workshop.js, symbol: witness }
readonly: ["preview.js","src/inspection.js"]
preview: preview.js
needs: ["m16/l11-design-a-vault","m14/l6-advance-the-beat","m15/l7-play-a-tape","m16/l10-bottle-a-run"]
---

### 1. Find the solo route

Write `soloDistance(room, limit)` in `src/design.js`. It returns the shortest number of beats that gets a solo runner to E within the given nonnegative budget, or `null`. Reuse `makeWorld` and `stepWorld` so your solver obeys exactly the rules the player faces.

### 2. Design your room

Then make **your** campaign room in `src/workshop.js`. Edit the supplied bypass or draw a different layout.

- Keep the ID `workshop` and give the room a name and a cue. Use a valid blueprint up to 12 cells wide and 8 high, with at most one crate, a plate and matching door, and an original layout.
- Give it 1–12 beats per track and one or two echo slots. Make solo escape impossible within that budget.

### 3. Prove the escape

Choose **Try the room** to play your draft. After an escape with at least one sealed echo, copy the winning `witness` into `src/workshop.js`. You can also write its `tapes` and `track` by hand. Use **Next witness beat** to inspect the recording you saved.

The grader accepts different room shapes and solutions. The cabinet in the final drill uses the room you pass here.

## Try it in play

Run the witness, then use **Try the room** and solve it manually another way. If you find a solo shortcut, try sealing one tile and rerun your search. Check that your witness still works after the edit.

## Hints

### The solver revisits the same room

Start a queue with one solo world and a set containing its layout key. A head index is enough to consume a JavaScript array in FIFO order.

### A win on the final beat is missed

Check for a win before deciding whether the current depth may expand. A child at exactly the budget may already be the finish.

### The room is solvable without an echo

Give one actor a reason to stay somewhere and the other a route through the resulting door. Trace every side passage for a solo bypass.

### My recording is one step short

Start a fresh run for each sealed tape. On the final live track allow for the one-beat delay between reaching a plate and entering its door. The preview shows the witness one beat at a time.
