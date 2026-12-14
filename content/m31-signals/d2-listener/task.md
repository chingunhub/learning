---
title: "Drill: light up the other player's well"
kind: forge
workspace: multiplayer
env: node
summary: "Keep track of connected sockets on a Node server. Route a ping to one player and a column tap to everyone else."
focus: ["src/echo.js"]
parts:
  - { title: "Track the connection", file: src/echo.js, symbol: listen }
  - { title: "Parse one message", file: src/echo.js, symbol: listen, cue: "socket.on('message'" }
  - { title: "Route a ping or tap", file: src/echo.js, symbol: listen, cue: "Reply to a ping" }
readonly: ["preview.js","court.js"]
preview: preview.js
needs: ["m31/l2-listener"]
---

Implement `listen(socket, peers)`. It runs once per **Node connection**, in the server process. The browser link you wrote in Drill 1 is still on the other end.

### 1. Track the connection

Add the socket to the shared Set. Remove it when `'close'` fires.

### 2. Parse one message

On `'message'`, parse the text. Ignore malformed JSON and unknown messages without closing the socket.

### 3. Route a ping or tap

A `'ping'` carrying a nonnegative safe integer `id` gets exactly `{ kind:'pong', id }`, sent back to this socket.

A `'tap'` carrying an integer `cell` from 0 to 9 goes to each **other** connected socket, as `{ kind:'tap', cell }`.

Call `peer.send` with JSON text. Do not trust or echo any other fields. After you change code, reopen player 2 from the new preview. The old window still belongs to the previous build.

## Hints

### Where does one connection keep its listeners?

Both the message handler and the close handler belong inside `listen`. You'll have access to the same Set and to this one socket.

### A message parses but still crashes

A valid JSON value can also be `null`. After `try` and `catch`, an optional access like `data?.kind` handles that case.

### My tap comes back to me

The sockets themselves identify the recipient. For a tap, iterate the Set and skip `peer === socket`.
