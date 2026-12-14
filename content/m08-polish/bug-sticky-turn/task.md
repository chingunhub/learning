---
title: "The turn that plays twice"
kind: bughunt
scene: m08/d21-between-pieces
summary: "Tap rotate as the next piece is arriving. It turns correctly. The following piece also turns, even with both hands off the keyboard."
---

Tap rotate as the next piece is arriving. It turns correctly. The following piece also turns, even with both hands off the keyboard.

## Reproduce it

**Trace** starts at the end of an entry delay. It lets two pieces enter. Only the first one has a request waiting. Inspect the buffer as soon as control returns to the player.

## Prove the fix

The first T should face right. The second should spawn upright. Repeat with hold in the buffer. A new hold and a new turn must still be allowed together.

## Hints

### 1

Check both the orientation and the request still waiting after the first arrival.

### 2

Find where the code reads the two requests. Does reading that object change the object?

### 3

Keep local copies of turn and hold and clear both fields before applying either request.
