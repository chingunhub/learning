---
title: "Drill: give players and the host different controls"
kind: forge
workspace: multiplayer
env: node
summary: "Let two players avoid each other. Preserve one reported message for the local host and keep the power to mute out of the public protocol."
focus: ["src/safety.js"]
parts:
  - { title: "Update a block", file: src/safety.js, symbol: rules, cue: "function block(" }
  - { title: "Check both directions", file: src/safety.js, symbol: rules, cue: "function blocked(" }
  - { title: "Report a post", file: src/safety.js, symbol: rules, cue: "function report(" }
  - { title: "Review the report", file: src/safety.js, symbol: rules, cue: "function resolve(" }
  - { title: "Lift a mute", file: src/safety.js, symbol: rules, cue: "function restore(" }
readonly: ["preview.js","court.js","steward.js","safetyDesk.js"]
preview: preview.js
needs: ["m36/l26-your-table"]
---

Complete `rules(book)`. The host supplies a local object with `host`, `blocks`, `reports` and `muted`. Mutate these arrays only on successful changes. Every action returns true for a change and false otherwise.

### 1. Update a block

`block(who, other, on)` adds or removes exactly `[who, other]`. Reject self, a non-boolean flag, duplicates and removing a decision that isn't there.

### 2. Check both directions

`blocked(a,b)` checks both directions. Does the answer change if you swap the two names?

### 3. Report a post

`report(who, post)` receives a **server lookup**, possibly missing. Reject missing, self, blocked, already pending IDs and a full list of 24 reports. Append `{ id, from, body, by:who }`, copying the flat body.

### 4. Review the report

`resolve(who, id, choice)` is host-only. Accept only `'dismiss'` or `'mute'` for a pending report. Remove the report. On mute add its author to `muted` once.

### 5. Lift a mute

`restore(who, name)` is host-only. Remove an existing name from `muted`.

Test these actions in Play. The first profile registered in this lab is the host. A block is immediate for the next list, chat or pairing decision. It doesn't terminate a match already under way.

## Hints

### Who can remove a block?

Use `.some` over both orientations for interaction. For removal, `.findIndex` must find only the original direction.

### Which message goes in the report?

Keep a copy of `post.body`. The game never asks the reporting player to supply the body or name.

### Reviewing a missing report deletes another one

Check host and decision first. A missing `findIndex` gives −1. Guard that value before `splice`, or a bad report could remove the last one.
