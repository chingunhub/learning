---
title: "The third window has no seat"
minutes: 11
---

The most interesting duel in the building is under way. You don't want to join, just watch.

Both wells are already being drawn from public information. It should be easy to show those pictures in a third window. But what happens if the spectator sends a key?

## Two different questions

- **Which room can I see?** A spectator needs a room reference for the camera.
- **Which seat can I play?** Only the original players have entries in `room.players`.

Keep a separate `Map` from watcher ID to room. The venue can try the player's room first, then ask the gallery. When a spectator looks themselves up in `players`, `findIndex` returns −1. That's a useful value. No mailbox, no prediction, no player controls.

```viz galleryDesk
{}
```

Try a private room. Imagine the directory carefully hides that row, but the watch handler accepts any number typed by a client. What if someone guesses the private room's number?

## Every way in needs the rule

Only list **public live** matches. Check those same two conditions at the moment someone asks to watch. A person waiting in the queue could be paired at any time. Make them withdraw first.

An existing watcher gets to see the result even though we no longer advertise the game. Once the room is actually gone from `match.rooms`, throw away the reference. Check membership of the **object**, using the Set you already have.

### Room 4 is back

The old room closed. A new one just opened under the same number. Does a watcher of the first room get the second one too?

```js trace
const first = { id: 4 };
const rooms = new Set([first]);
const watching = first;
rooms.delete(first);
rooms.add({ id: 4 });
console.log(rooms.has(watching));
```

Try a Set containing only numbers. Which detail of the first room did we lose?

## Try a key anyway

Hiding the controls is helpful for people. It's the server's job to enforce the distinction. Route all commands through the new layer. A watcher may watch or leave. A player can continue to play.

```quiz
Q: A watcher presses Leave after the winner appears. What happens to the match?
- [ ] The player who was winning receives a second win
- [ ] Everyone is sent back to the lobby
- [x] The watcher's link to the room disappears
> The watcher never owned a seat. Neither the players nor the match clock need to change.
```

In Play start a public Crossfire duel and choose **Spectator**. Click the match in the third window. A late join skips the old fanfare. Finish a fresh clear and look for the next event ID. Try a four-character room code on the next game and inspect the directory again.

```checkpoint
Q: A browser has sent through key 9. The server knows 8 and has applied 6. Which keys should the client still draw, and which might need resending?
L: m33/l11-waiting-for-a-reply
- [x] Draw 7–9 and retry only 9 if needed
- [ ] Draw 9 only and retry 7–9
- [ ] Forget all nine
> Keys 7 and 8 are safely queued but absent from the picture. Only 9 lacks a receipt.
---
Q: A prediction moved left twice. The server then shows that the first left failed. Where does the remaining left start?
L: m33/l12-prediction
- [x] On the newest confirmed board
- [ ] On the last predicted board
- [ ] On the original spawn no matter how much time passed
> Rebuild from the server's picture with the remaining commands. An old guess has already spent those commands once.
---
Q: A spectator guesses a private room number omitted from the directory. Which part must reject the request?
L: m33/l14-spectators
- [x] The server's watch handler
- [ ] The hidden row in the directory
- [ ] The spectator's local keyboard handler
> Checking at the point where access is granted covers requests that never went through the visible directory.
```
