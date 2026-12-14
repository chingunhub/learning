export function destination(length, index, key) {
  if (index < 0 || index >= length) return null;
  if (key === 'Home') return 0;
  if (key === 'End') return length - 1;
  if (key === 'ArrowLeft' || key === 'ArrowUp') return (index + length - 1) % length;
  if (key === 'ArrowRight' || key === 'ArrowDown') return (index + 1) % length;
  return null;
}

export function connect(list, pick) {
  function owner(event) {
    const button = event.target.closest('button[data-mode]:enabled');
    return list.contains(button) ? button : null;
  }

  function click(event) {
    const button = owner(event);
    if (!button) return;
    button.focus();
    pick(button.dataset.mode);
  }

  function keydown(event) {
    const buttons = [...list.querySelectorAll('button[data-mode]:enabled')];
    const index = buttons.indexOf(owner(event));
    const next = destination(buttons.length, index, event.key);
    if (next === null) return;
    event.preventDefault();
    buttons[next].focus();
    pick(buttons[next].dataset.mode);
  }

  list.addEventListener('click', click);
  list.addEventListener('keydown', keydown);
  return () => {
    list.removeEventListener('click', click);
    list.removeEventListener('keydown', keydown);
  };
}
