import { expect } from 'expect';
import * as subject from '../src/jobs.js';
import { roster } from '../src/roster.js';
import { control, forget } from '../src/pilot.js';
const rivals = () =>
  roster(
    ['master', 'perfect', 'adaptive'].map((face) => ({ face, id: face })),
    4,
  ).seats;
import { snapshot } from '../src/snapshot.js';
import { coach } from '../src/tactics.js';
import { prepare } from '../src/rehearse.js';

test(
  'Only a copy of the board crosses the boundary',
  () => {
    const [seat] = rivals();
    seat.version = 4;
    const sent = subject.request(seat, 17);
    expect(structuredClone(sent)).toEqual({
      id: 'master',
      face: 'master',
      ticket: 17,
      version: 4,
      view: snapshot(seat),
    });
    sent.view.grid[0][0] = 'changed';
    expect(seat.game.grid[0][0]).toBeNull();
  },
  { hint: 'Use the public snapshot as the view. Raw seats include functions.' },
);

test(
  'The right specialist answers the addressed request',
  () => {
    const [, seat] = rivals();
    prepare(seat.game, 'Perfect');
    const job = subject.request(seat, 22);
    const reply = subject.answer(structuredClone(job));
    expect(reply).toEqual({
      id: seat.id,
      version: seat.version,
      ticket: 22,
      pick: coach(snapshot(seat), seat.face),
    });
    expect(reply.pick.moves.at(-1)).toBe('drop');
  },
  { hint: 'Run the same coach function as the duel, with the specialist named on the job.' },
);

test(
  'A valid response can also say no move',
  () => {
    const [seat] = rivals();
    const job = subject.request(seat, 3);
    job.face = 'unavailable';
    const reply = subject.answer(job);
    expect(reply.pick).toBeNull();
    expect(subject.current(seat, job, reply)).toBe(true);
  },
  { hint: 'Check the envelope. A null pick is a real answer.' },
);

test(
  'A ticket, version or seat mismatch rejects the result',
  () => {
    const [seat] = rivals();
    const job = subject.request(seat, 7);
    const reply = subject.answer(job);
    expect(subject.current(seat, job, reply)).toBe(true);
    for (const change of [{ id: 'x' }, { version: 1 }, { ticket: 9 }]) {
      expect(subject.current(seat, job, { ...reply, ...change })).toBe(false);
      expect(subject.current(seat, { ...job, ...change }, reply)).toBe(false);
    }
    control(seat, true);
    control(seat, false);
    expect(subject.current(seat, job, reply)).toBe(false);
  },
  { hint: 'Match the live seat, queued job and reply, even after handing back control.' },
);

test(
  'An empty slot on a live bot is required',
  () => {
    const [seat] = rivals();
    const job = subject.request(seat, 4),
      reply = subject.answer(job);
    for (const change of [
      { human: true },
      { program: {} },
      { game: { over: true } },
      { id: 'other' },
    ]) {
      expect(subject.current({ ...seat, ...change }, job, reply)).toBe(false);
    }
  },
  { hint: 'Never start a second program, move a human or wake an eliminated seat.' },
);

test(
  'One reply for every message on this port',
  () => {
    const replies = [];
    const port = {
      onmessage: null,
      postMessage(value) {
        replies.push(value);
      },
    };
    subject.listen(port);
    const jobs = rivals()
      .slice(0, 2)
      .map((s, i) => subject.request(s, i));
    for (const data of jobs) port.onmessage({ data });
    expect(replies).toEqual(jobs.map((job) => subject.answer(job)));
  },
  { hint: "Read the message's data property. The tests supply the port." },
);
