---
title: "Drill: claim a practice profile"
kind: forge
workspace: multiplayer
env: node
summary: "Run the signature check in Node. Keep a proof tied to one connection and protect a new name when two registrations finish out of order."
focus: ["src/proof.js"]
parts:
  - { title: "Start a claim", file: src/proof.js, symbol: registry, cue: "function ask(" }
  - { title: "Verify the signature", file: src/proof.js, symbol: registry, cue: "function finish(" }
readonly: ["preview.js","court.js","league.js","profiles.js","profiles.css","keybag.js"]
preview: preview.js
needs: ["m35/l20-who-signed"]
---

Implement `registry(players, make, verify, now)` around a Map of profiles indexed by lower-case name. The default verifier is your `check` from the last drill. It resolves to a boolean. Use the supplied clock and nonce generator.

### 1. Start a claim

`ask(id, name, publicKey)` replaces any older request from the connection. Require a string of 2–14 ASCII letters, digits or underscores and a public key string of 1–100 characters. If the name exists under another public key, return `null`. Invalid fields also return `null`.

Otherwise create a nonce with `make()`. Store a fresh request for this ID with the original name, key, nonce, deadline `now() + 30000` and a busy flag. Return the nonce. Don't create a player yet.

### 2. Verify the signature

`finish(id, signature)` is asynchronous. Return `null` for an absent or busy request. Mark a new attempt busy **before** waiting. Require a string signature of at most 100 characters and time remaining. Await `verify(publicKey, name, nonce, signature)`.

- If the Map no longer points to this request, stop without disturbing its replacement.
- Otherwise remove the request even on failure. Reject a failed or expired proof. The deadline itself is too late.
- Look up the name again. Return the existing profile only for a matching key, preserving its score and spelling.
- For a new name with fewer than 64 profiles, store and return `{ name, publicKey, rating:1000, won:0, lost:0, drawn:0 }`.

Every rejection returns `null`. The starter supplies `drop(id)` for disconnects. Use the League panel to try signing out and back in.

In **Trace**, inspect what happens when the same reply arrives twice. Save this example and try a second one where the first signature is wrong. Should sending the right answer afterwards rescue that claim? Watch the request disappear in **Calls** and check the size of `players`.

## Hints

### A different capital letter creates a new player

Map the lower-case name to a profile. Keep the exact name separately for the signature. Use `/^[A-Za-z0-9_]{2,14}$/` for the name check.

### A second request arrives before the first finishes

Use a different Map keyed by connection for pending checks. Mark a request busy before awaiting. A new request should create a whole new object.

### The deadline passes while I wait

When the promise resolves, compare object identity, consume your request and check the clock again. Only then read the current player Map and decide what to return.
