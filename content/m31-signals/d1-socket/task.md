---
title: "Drill: open a two-way connection"
kind: forge
workspace: multiplayer
engine: blockfall
libraries: { cpu: blockfall-cpu, rivals: rivals, studio: studio, modes: modes, replay: replay }
env: node
summary: "Open a real WebSocket from the preview. Keep track of when it's safe to send, listen for a reply and close it cleanly."
focus: ["src/link.js"]
parts:
  - { title: "Connect the socket", file: src/link.js, symbol: link }
  - { title: "Send a line", file: src/link.js, symbol: link, cue: "function send(" }
  - { title: "Close only once", file: src/link.js, symbol: link, cue: "function close(" }
readonly: ["preview.js","court.js","signals.js","signals.css","wire.js","launch.js"]
preview: preview.js
needs: ["m31/l1-socket"]
---

Write `link(url, handlers = {}, Socket = WebSocket)` in `src/link.js`. Returns are immediate. Events arrive later.

Open **Project files → Imports** and choose `src/link.js`. Which side imports it? Now choose `court.js`. Both files are here in the editor, but one runs in a browser tab and the other starts in Node. The socket carries the messages between them.

### 1. Connect the socket

Use `new Socket(url)` once and return an object with `send(text)` and `close()`. Passing in the constructor lets the checks control the timing without needing a network.

Forward the socket events to optional callbacks.

- `open` calls `handlers.open()`.
- `message` calls `handlers.text(event.data)`. Keep the text unchanged.
- `error` calls `handlers.error()`.
- `close` marks this connection closed, then calls `handlers.close(event.code, event.reason)`.

### 2. Send a line

Return `false` from `send` when the input isn't a string, the socket isn't open, closing has started, or `bufferedAmount` is above 65,536 bytes. Otherwise call `socket.send(text)` once and return `true`.

### 3. Close only once

`close()` requests a socket close at most once. From that point on, refuse sends even before the browser delivers the close event. The peer can also close first.

In Play, connect, send two lines and disconnect. If you're using a saved ZIP for this course, see its README for the local server command.

## Hints

### The test socket never connects

Use the constructor parameter even though it looks like the browser's WebSocket. The preview passes in a version that keeps Node logs separate from the game.

### A missing callback breaks the listener

An optional call such as `handlers.text?.(event.data)` is safe when the caller left out that callback.

### The socket sends after I close it

Keep a boolean in the same function that created the socket. The event listeners and both returned methods can all reach it.
