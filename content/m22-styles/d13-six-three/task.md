---
title: "Drill: speed up without missing a spin"
kind: forge
workspace: rivals
env: node
summary: "Build around one empty column, reward short commands and recognise when a T spin is worth a detour."
focus: ["src/speed.js"]
parts:
  - { title: "Value a 6–3 stack", file: src/speed.js, symbol: shaftValue }
  - { title: "Choose an action", file: src/speed.js, symbol: speed }
readonly: ["preview.js"]
preview: preview.js
needs: ["m22/l13-six-three"]
---

Write `shaftValue(move)` and `speed(view, roots, budget = 3, search)` in `src/speed.js`.

### 1. Value a 6–3 stack

Use `move.stats`. Remove column 6 from the height profile. Sum absolute differences of adjacent entries in these nine heights. Let `ready` be their minimum. Use this grade.

| Contribution | Weight |
| --- | ---: |
| Each ready layer, counting at most four | +2 |
| Each unit of roughness on the joined sides | −1.5 |
| Each hole | −20 |
| Tallest side height | −1 per unit |
| Height in column 6 | −7 per unit |
| Each row cleared | −8 |
| Each input, including drop | −0.2 |

### 2. Choose an action

Use `bestOf` on the appropriate group. Return a copy of the winner with a `reason`. No choices means `null`.

1. **clear**. Take a perfect clear by `stackValue`.
2. **escape**. If at least five incoming lines are expected, or any of the top five rows is occupied, choose by `stackValue` from every offer.
3. **spin**. Prefer a full T spin that clears lines. Pick the highest `masterValue` among them.
4. **quad**. Take four rows at once by `stackValue`.
5. **setup**. Ask `setUp(view, roots, budget, search)` and use it only if it has a `reply`.
6. **build**. Use `shaftValue`.

## Try it in Play

Switch from **T in hold** to **Spin setup**. Watch the roof placement, then push **Incoming** to five. Why can the bot decide to stop setting up?

## Hints

### Measuring the two sides

`filter` gives you the heights in order. Compute the differences after filtering. You still need the old `heights[6]`.

### Recognising a scoring T-spin

The spin filter needs three facts. Test for a T, a full spin, and a positive number of cleared lines.

### Speed Demon always plays like Master

Use `const plan = setUp(…)`. Inspect `plan?.reply`. Returning any plan here would quietly turn Speed Demon into Master.
