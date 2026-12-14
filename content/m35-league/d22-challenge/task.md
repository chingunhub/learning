---
title: "Drill: send a challenge that can expire"
kind: forge
workspace: multiplayer
env: node
summary: "Find a player in the local directory and invite them to an unrated duel. Set a deadline, verify who responded and withdraw the other invitations on acceptance."
focus: ["src/challenge.js"]
parts:
  - { title: "Clear expired offers", file: src/challenge.js, symbol: offers, cue: "function sweep(" }
  - { title: "Offer a duel", file: src/challenge.js, symbol: offers, cue: "function offer(" }
  - { title: "Answer an offer", file: src/challenge.js, symbol: offers, cue: "function answer(" }
  - { title: "Clear a player", file: src/challenge.js, symbol: offers, cue: "function clear(" }
  - { title: "List invitations", file: src/challenge.js, symbol: offers, cue: "function list(" }
readonly: ["preview.js","court.js","invites.js","requests.js"]
preview: preview.js
needs: ["m35/l22-challenge"]
---

Implement `offers(make)`. Store requests by unique key in `pending`. The caller provides `allowed(from, to)`, which checks the current profiles and their availability.

### 1. Clear expired offers

Use `sweep(now)` to remove expired requests. Try the exact instant an invitation expires.

### 2. Offer a duel

`offer(from, to, now, allowed)` removes expired entries. Reject self, unavailable pairs, a sender with another outgoing invitation and an exact reverse of an existing invitation. Otherwise save `{ key:make(), from, to, until:now+20000 }` and return the key.

### 3. Answer an offer

`answer(who, key, yes, now, allowed)` removes expired entries. An unknown key, a different recipient or a non-boolean response changes nothing else. Consume a valid response. On a decline or a pair no longer allowed, return `null`. On acceptance clear every remaining invitation involving either player and return `[from,to]`.

### 4. Clear a player

`clear(id)` removes every request to or from that ID.

### 5. List invitations

`list(id, now)` removes expired requests. Return fresh copies of just the rows involving that ID, in creation order.

Every failed offer or answer returns `null`. A deadline expires at equality. In the preview the venue already clears offers when a player joins the line, signs out or leaves.

## Hints

### Keeping track of outstanding offers

A Map lets you look up a response by key. A short loop over the same Map can check both ends of an offer or clear stale records.

### Two players challenge each other

Check `current.from === to && current.to === from` separately from your single outgoing invitation rule. Multiple other players may invite you.

### A wrong answer deletes the invitation

Do the recipient and type checks before deleting. Consume a valid answer before checking whether the two players can still meet.
