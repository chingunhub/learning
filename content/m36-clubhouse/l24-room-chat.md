---
title: "Whose message is it?"
minutes: 13
---

Type `<b>Nice save!</b>` into chat. What should appear? For this game we want every angle bracket. One player shouldn't be able to design a bit of the other player's interface.

## Begin with an audience

Which room owns a message sent during a private rematch? Before accepting a post the server looks up the sender's **current** conversation. Both windows have to agree on that conversation. A message still in flight from the lobby should never land in a private room.

Our preview has one public conversation for signed-in players at home, and a separate conversation for the two signed-in participants before and after each match. Chat closes during play and while searching. Spectators can watch the game, but the private room chat stays with the two players.

```viz chatRoute
{}
```

Try sending a line to the wrong conversation. Then try a piece of markup. Notice which parts of a post are missing from the data the browser controls. The server knows the author.

## How long is a message?

In JavaScript `'🧊'.length` is 2. That's the number of UTF-16 code units. [Iterating the string](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/Symbol.iterator) reads full Unicode code points instead. A visible emoji can itself contain several code points, so be precise about what you are limiting.

```js trace
for (const raw of ["🧊", "é", "e\u0301", "👩‍💻"]) {
  const line = raw.normalize("NFC");
  const points = [...line].length;
  console.log(raw, raw.length, line.length, points);
}
```

Try the two spellings of é without normalization. Which measurement changes?

[Normalization](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize) gives certain equivalent spellings the same representation. For example, an e followed by a combining acute accent can become a single é. We'll count **after** normalization and after collapsing runs of whitespace.

## Draw text as text

The supplied renderer uses [`textContent`](https://developer.mozilla.org/en-US/docs/Web/API/Node/textContent) for names and messages. It never inserts a player's text into HTML. Keeping punctuation is safe here because we choose how to display the string.

Keep a small scrollback on the server. As with a replay, each view gets a copy. If the host supplies a filter, apply it **before** sending any rows. Later a player might block someone.

```quiz
Q: A client sends a perfectly ordinary message but adds another player's name as the author. Who signed the post?
- [ ] The name written into the message
- [x] The profile associated with the connection
- [ ] The person who first created the room
> The connection supplies the identity. The supplied server builds a new post from the fields it accepted.
```

Sign in from both windows using League. Open **Chat** and send a message. Pair the windows, open the room chat and check the old messages are gone. Leave before readying. Which history comes back?
