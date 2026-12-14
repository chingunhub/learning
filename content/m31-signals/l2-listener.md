---
title: "A reply or a broadcast?"
minutes: 10
---

Keep both browser windows open for this one. You're going to build the first thing one player can do to the other player.

## Meet the other end

Open `court.js`. Each time a new player connects, Node calls a function with a new socket. A **Set** outside the callback remembers the current sockets.

```js
const peers = new Set();
host.on('connection', socket => listen(socket, peers));
```

Inside `listen`, subscribe with `socket.on('message', text => …)`. The little Node adapter in this project gives you a **string** here. In the browser you read `event.data`. The two APIs have different shapes.

Typing a letter doesn't tell anyone what the letter means. Let's agree on two message types.

- `{"kind":"ping","id":7}` asks the server to reply to the sender. It should get a `pong` with the same number.
- `{"kind":"tap","cell":3}` asks the server to highlight column 3 for everyone **else**.

Each message is JSON text. Call `JSON.parse` to read it. Build a fresh object and `JSON.stringify` it before sending. That last step lets us decide exactly what leaves the server.

```viz dispatchWire
{}
```

An immediate local highlight and an echoed tap can make a single action appear twice. Our tap includes no echo. Pings have the opposite rule. A ping from the next window tells you nothing about your connection.

```quiz
Q: You open two more windows after your first one. All three connect and one sends a tap. How many sockets should get a message?
- [ ] One
- [x] Two
- [ ] Three
> Iterate the shared Set and skip the sender. Removing a closed socket also keeps the count honest.
```

### Two Adas

Use two ordinary objects as our sockets. Which one does this code disconnect?

```js trace
const first = { name: "Ada" };
const other = { name: "Ada" };
const peers = new Set([first, other]);
peers.delete({ name: "Ada" });
console.log(peers.size);
```

Try `peers.delete(first)`. The connection handler already has the exact object you need when it installs a listener for close.

## A silent leak

Try disconnecting the second player, then connecting again. That's a **new socket**. If we never remove the old one, the Set grows every time a player reconnects. Save a reference to the right socket by closing over it.

In Play choose **Connect**, **Open player 2**, then **Connect** in the new window. Ping, tap a column, and switch sides. The newest message appears first in each log.

If you're curious about the parts Blockfall supplies, [the ws server documentation](https://github.com/websockets/ws/blob/master/doc/ws.md) shows the connection event, HTTP upgrade and transport options.
