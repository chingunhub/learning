---
title: "Drill: draw the multiplayer boundary"
kind: forge
workspace: multiplayer
env: node
summary: "Define the language of a duel. Accept a request to move and leave the resulting position, score and opponent to the server."
focus: ["src/protocol.js"]
parts:
  - { title: "Reject invalid input", file: src/protocol.js, symbol: decode }
  - { title: "Rebuild a command", file: src/protocol.js, symbol: decode, cue: "Recognise each" }
readonly: ["preview.js","court.js"]
preview: preview.js
needs: ["m31/l4-protocol"]
---

### 1. Reject invalid input

Implement `decode(text)`. Return a new command containing only the fields below. Reject unknown kinds, malformed JSON, non-objects, arrays, non-string input and text longer than 512 characters by returning `null`.

### 2. Rebuild a command

- `{kind:'join', name, code}`. Both fields must be strings. Trim them. A name contains 2–14 ASCII letters, digits or underscores. Uppercase the room code. It must be empty for public matchmaking, or four ASCII letters or digits.
- `{kind:'ready', value}`. The value must be a boolean.
- `{kind:'leave'}`.
- `{kind:'input', round, seq, key}`. Both numbers must be positive safe integers. Accept only entries in the supplied `keys` list. There is no pause, restart or bot handoff.

Ignore extra properties when rebuilding valid requests. Keep the exact key text, including a single space.

In Play choose Connect. Edit any of the sample packets, then press **Inspect**. The server returns your cleaned command or `null`.

## Hints

### Malformed input stops the server

Guard the text's type and length before parsing. Catch a parse error locally. Remember that `typeof null` is `'object'`.

### Room codes and display names get mixed up

The regular expression `/^[A-Za-z0-9_]{2,14}$/` describes the whole display name. Use a different character set and length for room codes.

### The accepted message carries extra fields

`keys.includes(key)` is a membership check. Construct a new object with only the properties you want instead of copying the whole packet.
