import { expect } from 'expect';
import * as subject from '../src/directory.js';

const games = Object.freeze([
  Object.freeze({ id: 'mix', title: 'Remix', group: 'event' }),
  Object.freeze({ id: 'hot', title: '<b>Hot</b> & cold', group: 'solo' }),
  Object.freeze({ id: 'dig', title: 'Dig', group: 'solo' }),
]);
test('Filter the visible games in directory order', () => {
  const result = subject.choices(games, 'solo', 'dig');
  expect(result.rows).toEqual(games.slice(1));
  expect(result.selected).toBe('dig');
});
test('A game on the other shelf cannot be selected here', () => {
  expect(subject.choices(games, 'solo', 'mix').selected).toBe('hot');
  expect(subject.choices(games, 'event', null).selected).toBe('mix');
});
test('An empty group has no selection', () => {
  expect(subject.choices(games, 'gone', 'dig')).toEqual({ rows: [], selected: null });
  expect(subject.choices([], 'solo', null)).toEqual({ rows: [], selected: null });
});
test('Each button carries its own ID, title and pressed state', () => {
  const list = document.createElement('div');
  subject.render(list, games.slice(1), 'dig');
  expect(
    [...list.children].map((b) => [
      b.tagName,
      b.type,
      b.dataset.mode,
      b.textContent,
      b.getAttribute('aria-pressed'),
    ]),
  ).toEqual([
    ['BUTTON', 'button', 'hot', games[1].title, 'false'],
    ['BUTTON', 'button', 'dig', 'Dig', 'true'],
  ]);
  expect(list.querySelector('b')).toBeNull();
});
test('Rerender replaces only this shelf, even with an empty array', () => {
  const list = document.createElement('div');
  list.textContent = 'last season';
  subject.render(list, games, 'mix');
  subject.render(list, [games[2]], 'dig');
  expect(list.childNodes).toHaveLength(1);
  expect(list.textContent).toBe('Dig');
  subject.render(list, [], null);
  expect(list.childNodes).toHaveLength(0);
});
