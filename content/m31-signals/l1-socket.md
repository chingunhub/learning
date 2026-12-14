---
title: "The first round trip"
minutes: 12
---

It's your turn to build the part of a game that lives **between two players**.

Imagine you press Left. On your machine, it's an event. On the other player's screen, nothing happens. Even if you have identical copies of the game, the copies don't share variables, a clock or even the same idea of what time it is.

We'll start with a smaller question. Can you send one line of text to a Node program and get it back?

## Two programs

In the earlier courses a preview had one entry point. Now there are two.

- `preview.js` starts in your browser. The buttons and pictures are supplied. You write the client in `src/`.
- `court.js` starts in a separate Node process on your computer. Blockfall handles the listening port and the WebSocket handshake. You'll write what the server does once a player connects.

You can start this course directly. If you want to see how gravity, garbage or the Zone work, the earlier courses build those files from scratch. A copy of those game rules lives beside your new code.

## Construction isn't connection

A WebSocket is a two-way connection that stays open. Either end may send the next message. Constructing the socket starts an attempt to connect, and **returns immediately**.

```js
const socket = new WebSocket(url);
socket.addEventListener('open', () => {
  console.log('We can send now');
});
```

If we put `send` on the very next line outside the callback, it would usually run before the handshake finished. Try both orders.

```viz handshake
{}
```

## Four events and one queue

`open` tells you when you're connected. `message` carries the reply in `event.data`. `error` signals a problem. `close` gives you the closing code and a short reason. A failed attempt can produce both error and close.

Before sending, check `readyState`. It progresses through connecting (0), open (1), closing (2) and closed (3). And even when it's open, the computer can be busy. `bufferedAmount` measures the bytes you've handed to this socket that still need to go out.

We'll use a limit of 64 KiB for the exercise. When the queue is already too big we'll refuse the **new** message and let the caller decide what to do. That's a game design choice. A chat message and a movement key might need very different recovery strategies.

```quiz
Q: Your function calls send successfully. What have you learned?
- [ ] The other player has already moved
- [x] The browser accepted the text for sending
- [ ] The server understood the text
> We'll need an explicit reply before we can establish anything about the receiving end.
```

### Does open mean true?

Here's a faulty check on a recorded connection. Predict the *last* state that gets through.

```js trace
const label = ["connecting", "open", "closing", "closed"];
for (const state of [0, 1, 2, 3]) {
  if (state) console.log("Send during", label[state]);
}
```

Change the condition to admit only state 1. In the real client you can spell that constant `WebSocket.OPEN`.

## Try it yourself

Open Play, choose **Connect**, then send a short line. The server returns the exact text. Try a second message without reconnecting. Let the connection close and check which control is still available.

The local server starts when you connect. Your code runs on this machine, so use code you trust. If you edit a file, the new preview gets a new server. Later, open player 2 from that same preview to join it.

[MDN's WebSocket reference](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket) lists the events and state values if you want to explore further.
