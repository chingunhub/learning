import { expect } from 'expect';
import * as subject from '../src/navigation.js';

function shelf() {
  const list = document.createElement('div');
  list.innerHTML =
    '<button data-mode="a"><i></i></button><button disabled data-mode="b"><i></i></button><button></button><button data-mode="c"></button>';
  document.body.replaceChildren(list);
  const seen: string[] = [];
  const off = subject.connect(list, (id) => seen.push(id));
  const buttons = Array.from(list.querySelectorAll('button'));
  return { list, seen, off, buttons };
}
function press(el, key) {
  const e = new window.KeyboardEvent('keydown', { key, cancelable: true, bubbles: true });
  el.dispatchEvent(e);
  return e.defaultPrevented;
}
test('Arrows wrap both ways including a list of one', () => {
  for (const key of ['ArrowUp', 'ArrowLeft']) {
    expect(subject.destination(3, 0, key)).toBe(2);
    expect(subject.destination(7, 6, key)).toBe(5);
  }
  for (const key of ['ArrowRight', 'ArrowDown']) {
    expect(subject.destination(5, 4, key)).toBe(0);
    expect(subject.destination(5, 2, key)).toBe(3);
    expect(subject.destination(1, 0, key)).toBe(0);
  }
});
test('Home and End respect empty lists and invalid positions', () => {
  expect(subject.destination(4, 3, 'Home')).toBe(0);
  expect(subject.destination(4, 1, 'End')).toBe(3);
  expect(subject.destination(4, -1, 'Home')).toBeNull();
  expect(subject.destination(0, 0, 'End')).toBeNull();
  expect(subject.destination(4, 4, 'ArrowUp')).toBeNull();
  expect(subject.destination(3, 0, 'Enter')).toBeNull();
});
test('The icon inside a button picks it just once', () => {
  const { list, buttons, seen } = shelf();
  buttons[0].querySelector('i')!.click();
  expect(document.activeElement === buttons[0]).toBe(true);
  buttons[1].querySelector('i')!.click();
  buttons[2].click();
  list.click();
  buttons[3].click();
  expect(seen).toEqual(['a', 'c']);
});
test('An arrow skips a disabled button and moves focus', () => {
  const { buttons, seen } = shelf();
  buttons[0].focus();
  expect(press(buttons[0], 'ArrowDown')).toBe(true);
  expect(document.activeElement === buttons[3]).toBe(true);
  expect(press(buttons[3], 'Home')).toBe(true);
  expect(document.activeElement === buttons[0]).toBe(true);
  expect(press(buttons[0], 'Enter')).toBe(false);
  expect(press(buttons[0], ' ')).toBe(false);
  expect(press(buttons[1], 'End')).toBe(false);
  expect(seen).toEqual(['c', 'a']);
});
test('Rebuilt buttons still work. After cleanup they go quiet', () => {
  const { list, seen, off } = shelf();
  list.innerHTML = '<button data-mode="x"></button><button data-mode="y"></button>';
  list.firstElementChild!.click();
  press(list.firstElementChild, 'End');
  expect(seen).toEqual(['x', 'y']);
  off();
  list.firstElementChild!.click();
  expect(press(list.firstElementChild, 'End')).toBe(false);
  expect(seen).toEqual(['x', 'y']);
});
