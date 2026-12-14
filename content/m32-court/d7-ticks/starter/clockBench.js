// An instrumented test bench. Each connection gets an independent pair of
// boards. Advance them by hand while building the fixed-step server.
export function operate(host, step, { round, lobby, inbox, snapshot }) {
  host.on('connection', (s) => {
    const room = lobby.table(
      [
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
      ],
      1,
    );
    room.rule = 'Crossfire';
    let world, boxes, held, note;
    const reset = () => {
      world = round.round(room, 4);
      boxes = inbox ? [inbox.inbox(1), inbox.inbox(1)] : null;
      held = [[], []];
      note = 'Each seat starts one drop away from four lines.';
    };
    function update() {
      const match = world?.match;
      const players = match?.seats.map((seat, i) => {
        // Before the encoding lesson, the viewer gets only a few metrics.
        const piece = seat.game.piece;
        return {
          lines: seat.game.lines,
          sent: seat.stats.sent,
          blocked: seat.stats.cancelled,
          queued: boxes ? (boxes[i]?.queued.length ?? 0) : held[i].length,
          last: boxes?.[i]?.last ?? 0,
          ack: boxes?.[i]?.ack ?? 0,
          piece: piece?.type,
          row: piece?.row,
          col: piece?.col,
          incoming: seat.pending.reduce((n, p) => n + p.lines, 0),
          picture: snapshot?.picture(seat),
        };
      });
      s.send(
        JSON.stringify({
          kind: 'frame',
          players,
          note,
          tick: world?.ticks,
          carry: world?.carry,
          time: match?.ms,
        }),
      );
    }
    reset();
    update();
    s.on('message', (text) => {
      let cmd;
      try {
        cmd = JSON.parse(text);
      } catch {
        return;
      }
      if (cmd?.do === 'reset') reset();
      if (!world?.match) return;
      const seats = world.match.seats;
      if (cmd?.do === 'drop' && [0, 1].includes(cmd.side)) {
        const i = cmd.side;
        if (boxes) {
          const box = boxes[i];
          const seq = cmd.repeat ? box.last : box.last + 1;
          const ok = inbox.accept(box, { kind: 'input', round: 1, seq, key: ' ' });
          note = 'Drop #' + seq + (ok ? ' queued.' : ' refused.');
        } else {
          held[i].push(' ');
          note = 'Drop queued. Advance the clock.';
        }
      }
      if (cmd?.do === 'tick' && [5, 20, 95, 500].includes(cmd.dt)) {
        const events = round.advance(
          world,
          cmd.dt,
          () =>
            boxes
              ? boxes.map((box, i) => inbox.supply(box, seats[i]))
              : held.map((list) => list.shift()),
          () => boxes?.forEach((box, i) => inbox.confirm(box, seats[i])),
        );
        const changes = events?.map(
          (h) => (h.from ? 'B' : 'A') + ' sent ' + h.sent + ', cancelled ' + h.cancelled,
        );
        note = changes?.length
          ? changes.join('  /  ')
          : 'Added ' + cmd.dt + ' ms. Server time advances in 20 ms steps.';
      }
      update();
    });
  });
}
