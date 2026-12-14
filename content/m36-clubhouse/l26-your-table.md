---
title: "A block, a report and a mute"
minutes: 14
---

Someone at your table is bothering you. Do you need to wait for a moderator to stop seeing their messages? Should that person also lose the ability to talk to everybody else?

Those are separate decisions. We'll give each a different owner.

## A personal decision

A **block** is stored in one direction. If A blocks B we store `[A, B]`. But its effect in our game works in both directions. Don't show them each other's messages or match them for another duel. If both players blocked each other and A changes their mind, B's decision still stands.

```viz whoSees
{}
```

Make two blocks, then remove just one. Try looking from a third player's window. The general directory can still show the names. The chat feed is filtered for each reader on the server.

## A report is a specific piece of evidence

A player can report a visible post. Send its **ID**. The server looks it up in the current conversation as that reader sees it. The sender and message come from this lookup.

Why keep a copy? Scrollback only remembers the last few lines. A pending report must survive the next burst of conversation. That's also a reason to be deliberate about retention. Our exercise saves just the reported line with the report and drops it from that list when reviewed.

### A moving line number

Report the first line, then let scrollback move on by one post. Does the first slot still identify the line we wanted to review?

```js trace
const feed = [{ id: 7, text: "First" }, { id: 8, text: "Next" }];
const report = { index: 0, copy: { ...feed[0] } };
feed.shift();
console.log(feed[report.index].id, report.copy.id);
```

Try an ID lookup on the shortened list. It avoids pointing at the wrong message. Can it still show us the text?

## A decision for everyone

The first registered profile in this drill becomes the **local host**. This is a role in your disposable league on this computer. It grants no rights over the course. There's no platform password or administration service.

The host can dismiss a report, mute further posts by the reported player, or restore their ability to post. A mute leaves older messages and the ability to read alone. Only the host receives the review queue.

A hidden button cannot enforce any of this. The server compares the name of the signed-in player to `book.host`, even if a request claims to be from an administrator.

```quiz
Q: A blocks B, then B blocks A. A removes their own block. Can they see each other's messages yet?
- [ ] Yes, either player can remove the relationship
- [x] No, B still owns a separate block
- [ ] Only the host can ever undo it
> The saved decisions are directional. The test for interaction checks both.
```

Use two **made-up** profiles. Post a harmless test line from the second, report it from the first and review it in **League**. Mute, verify the second window can still read, then unmute. Open the player list and try blocking instead. Notice what happens to challenges.
