---
title: "What may a player ask for?"
minutes: 10
---

A browser could send `{"score":9000}`. It could also send `{"key":" "}`.

Only one of those tells us **what the player tried to do**. A server can take the space bar, drop a piece on its own board and find out the score. That's what makes it authoritative.

## A tiny language

A **protocol** is an agreement on what messages mean. For our first duel we'll give players four verbs.

| Message | Request |
| --- | --- |
| join | Enter the public queue or meet a friend using a room code |
| ready | Say whether you're ready to start |
| input | Apply a key to your own seat in this round |
| leave | Withdraw from the room |

Here's a movement request.

```json
{ "kind": "input", "round": 3, "seq": 8, "key": "ArrowLeft" }
```

`round` stops an old match from leaking into the next one. `seq` is a serial number for commands from one player. A later layer will decide if this number has been used. There is no player field. The server already knows which connection sent it.

```viz packetWire
{}
```

## Rebuild it

Destructure only the keys you want. Validate the types and values. Return a new object with exactly the permitted fields. This also makes messages easier to reason about in a debugger.

A safe integer is useful for a command number because we must be able to tell neighbouring IDs apart. A unicast message to one socket, a broadcast to all sockets and the shape of a decoded command are three separate decisions.

```quiz
Q: A spectator sends a correctly formed input. Can the decoder decide whether to move the piece?
- [ ] Yes, all valid input packets must move a piece
- [x] No, it still needs a seat and a current round
> Valid shape is just the first check. The room will check authority, then the game will check the move.
```

## Mind the space bar

Clean up a display name. Trim spaces around a room code. But a `key` consisting of exactly one space is **hard drop**. A blanket call to trim every string would silently break the most satisfying button in the game.

Two fields change on this trip through a deliberately tiny decoder. The claimed score should disappear. The hard drop should survive.

```js trace
const raw = '{"kind":"input","key":" ","seq":7,"score":9000}';
const { kind, key, seq } = JSON.parse(raw);
const command = { kind, key: key.trim(), seq };
console.log(JSON.stringify(command), command.key.length);
```

This little experiment only shows projection, the act of choosing fields. The drill still needs round and type checks.

Open Play and try **Claim points**. The movement request survives, but look at what happened to the claimed score and the extra seat number.

```checkpoint
Q: A freshly created socket has zero buffered bytes. Can the client send immediately?
L: m31/l1-socket
- [x] Only when the socket is also open
- [ ] Always, because its queue is empty
- [ ] Only after receiving its own ping
> Queue size describes pending bytes. The connection can still be opening.
---
Q: One browser sends a tap, disconnects and rejoins. Which object belongs in the set of current peers?
L: m31/l2-listener
- [x] Only the new socket for that player
- [ ] Both sockets until the next tap
- [ ] A string containing the shared display name
> Remove the exact socket that closed. The new connection has its own identity.
---
Q: Ping 6 leaves at 100 ms and ping 7 at 130 ms. Reply 6 arrives at 210 ms. How long did ping 6 take?
L: m31/l3-round-trip
- [x] 110 ms
- [ ] 80 ms
- [ ] 55 ms
> Use the timestamp saved under ID 6. The observed round trip doesn't tell us how long each direction took.
```
