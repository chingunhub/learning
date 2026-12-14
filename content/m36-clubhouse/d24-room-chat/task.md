---
title: "Drill: send text to the right room"
kind: forge
workspace: multiplayer
env: node
summary: "Keep a little scrollback per conversation. Clean Unicode text, attach the sender on the server and show the same post only to people who can read it."
focus: ["src/text.js"]
parts:
  - { title: "Clean the text", file: src/text.js, symbol: tidy }
  - { title: "Store a message", file: src/text.js, symbol: feed, cue: "function append(" }
  - { title: "Filter for the reader", file: src/text.js, symbol: feed, cue: "function list(" }
readonly: ["preview.js","court.js","commons.js","talk.js","talk.css"]
preview: preview.js
needs: ["m36/l24-room-chat"]
---

Write `tidy(raw)` and `feed(limit, make)` in `src/text.js`. The venue supplies a separate feed for the lobby and each room.

### 1. Clean the text

Reject non-strings. Normalize to NFC, collapse each run of whitespace to one ordinary space and trim. Reject a result longer than 140 Unicode code points. Require at least one letter, number, punctuation mark or symbol. Reject leftover control characters, unmatched surrogates and the directional control ranges in the supplied expressions. Return the cleaned line or `null`.

### 2. Store a message

`feed` returns `{ append, list }`. It starts empty.

`append(from, body)` creates a fresh `{ id:make(), from, body }` with a **copy** of the already validated flat body. Remove the oldest row if over the positive limit. Return the ID.

### 3. Filter for the reader

`list(allow = () => true)` returns, in order, only rows whose sender passes `allow(from)`. Copy the rows and the body objects.

Use two signed-in profiles. In Chat try entering `<b>hello</b>` and a message with repeated spaces. Inspect `talk.js` to see how your returned strings get to the screen.

## Hints

### Spaces and emoji change the length

Call `normalize` on a string, then `replace(/\s+/gu, " ")` and `trim()`. Count `[...line].length`.

### The message has no visible characters

The supplied expressions use Unicode property escapes. `visible.test(line)` needs one match. `forbidden.test(line)` needs none.

### An old feed changes when I edit a copy

Keep `rows` in the feed closure. Use `{ ...row, body:{ ...row.body } }` to copy the nested body too.
