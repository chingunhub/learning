function caption(n) {
  if (n.perfect) return [6, 'Perfect clear'];
  if (n.clutch) return [5, 'Clutch'];
  if (n.spin !== 'none') return [4, n.type + ' spin'];
  if (n.rows === 4) return [3, 'Four lines'];
  if (n.broke > 0) return [2, 'Chain break'];
  if (n.rows) return [1, n.rows === 1 ? '1 line' : n.rows + ' lines'];
  return [0, ''];
}

export function advance(show, dt, note = null) {
  let marks = show.marks
    .map((m) => ({ note: m.note, age: m.age + dt }))
    .filter((m) => m.age < 1600);
  if (note) marks.push({ note, age: 0 });
  marks = marks.slice(-4);

  let best = 0;
  let title = '';
  for (const mark of marks) {
    if (mark.age >= 950) continue;
    const [priority, text] = caption(mark.note);
    if (priority >= best) {
      best = priority;
      title = text;
    }
  }
  return { marks, title };
}
