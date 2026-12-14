export function choices(games, group, remembered) {
  const rows = games.filter((game) => game.group === group);
  const keep = rows.some((game) => game.id === remembered);
  const selected = keep ? remembered : (rows[0]?.id ?? null);
  return { rows, selected };
}

export function render(list, rows, selected) {
  const buttons = rows.map((game) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.mode = game.id;
    button.setAttribute('aria-pressed', String(game.id === selected));
    button.textContent = game.title;
    return button;
  });
  list.replaceChildren(...buttons);
}
