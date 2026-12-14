---
title: "Wait for the right opponent"
minutes: 12
---

Five people are waiting. Master is first, but Master wants to play a friend who knows the code LAKE. Perfect just wants a public game.

If we take the first two names off the list, we put them in the wrong match. If we stop at the first person we can't match, two strangers further back might wait forever.

## One line, several destinations

Give each waiting player a record. The server fills in the ID from the connection. The name and code come from the clean join command. An empty code means public play.

Every arrival asks one question. **Who is the earliest person I can play?**

```viz lineMatch
{}
```

Our rule is first come, first served *within compatible groups*. A private code is a meeting place for these lessons. Anyone who guesses it could join. We'll build an explicit challenge between named accounts later.

## Why not use the display name?

Player names are for humans. Two people can pick the same one, and a reconnect can create a completely different socket. For now use the connection ID as the identity in the line. Keep only one place per ID.

Return both the new line and a pair if you found one. The caller decides what to do with the pair. Pure matchmaking is easy to test before we have a single board to draw.

```quiz
Q: A joins RED1, B joins public, C joins public, D joins RED1. Who gets the first match?
- [ ] A and B
- [x] B and C
- [ ] A and D
> C is the first arrival to find a compatible player. A keeps the earlier spot and matches D later.
```

### No match is a result

Who gets removed when the next player asks for a room that nobody has joined?

```js trace
const queue = [{ id: 1, code: "LAKE" }, { id: 2, code: "" }];
const wanted = "POND";
const index = queue.findIndex(p => p.code === wanted);
const picked = queue.splice(index, 1);
console.log(picked);
```

`findIndex` returns −1 on a miss. To `splice`, −1 means the final element. Test the index before using it. Remember that zero is a perfectly good seat.

## A rule we can swap

We'll give `enter` an optional function called `compatible`. Today it's generous. Later it could check a rating band or a challenge. Filter by room code **first** so even the most permissive rule can't put a stranger in a different room.

In Play, open player 2 and use different codes. Leave the line in one window and try again with the matching code. Which player gets the first seat?
