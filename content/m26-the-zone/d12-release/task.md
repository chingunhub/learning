---
title: "Drill: connect the Zone to battle"
kind: forge
workspace: modes
env: node
summary: "Treat early release, expiry and a blocked spawn as three ways into one decision. Cancel incoming damage before sending the balance."
focus: ["src/zone.js"]
parts:
  - { title: "Handle the Zone key", file: src/zone.js, symbol: press }
  - { title: "Resolve one turn", file: src/zone.js, symbol: resolveZone }
readonly: ["preview.js"]
preview: preview.js
needs: ["m26/l12-release"]
---

Wire the meter, bank and attack together in `src/zone.js`. Each seat starts with `seat.zone = emptyZone()`. The preview calls your resolver from `frame`.

### 1. Handle the Zone key

`press(seat, ms)` returns a boolean. Ignore a topped-out player. If active, set `seat.release = true` and return true. Otherwise install the result of `activate` and return whether activation succeeded. This function sends nothing.

### 2. Resolve one turn

`resolveZone(seat, note, ms)` returns the usual `{ outgoing, cancelled, rise }` from `settle`.

- **Idle** — update `seat.zone` with `earn` for the note's rows or zero, then return an ordinary `settle(seat, note, ms)`.
- **Active** — install the result of `freeze(seat.zone, seat.game, note)`. Check for a blocked spawn (`game.over`), expiry (`timeLeft` is zero) or `seat.release`. With no reason to release, settle with amount 0 and shelter true.
- **Release** — compute `surge` once. Store its fields plus `at: ms` and the saved `bank` on `seat.lastBurst`. Call `thaw` with a fresh spawn if you have a note or the player was blocked. Replace the meter with `emptyZone` carrying the unspent charge. Clear the release flag. Settle with the summary's `total` and shelter true.

Keep all three exits on the same path. A release mustn't award ordinary attack a second time.

## Try it in Play

In **Reach 25** queue five incoming rows and lock. If the next piece fits, press **V** to release. Repeat with **Reach 26** where there's no room at all. Compare stored attack, cancellation and sent lines.

In **One quarter**, start the Zone. Then advance the clock without placing a piece. Can you still move the same piece after the timer expires?

## Hints

### The second press starts a new Zone

`activate` returns a zone. Store it before checking `quarters`. A second press should only leave a request.

### More than one ending happens at once

Check for a blocked spawn after the floor has moved. One `if` can check all the reasons to finish.

### The bank pays out twice

Capture the old bank before calling `emptyZone`. A fresh meter prevents a second payment even when the next call has the same timestamp.
