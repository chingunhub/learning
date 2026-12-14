export function rules(book) {
  function blocked(a, b) {
    return book.blocks.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  }
  function block(who, other, on) {
    if (who === other || typeof on !== 'boolean') return false;
    const i = book.blocks.findIndex(([a, b]) => a === who && b === other);
    if (on && i < 0) book.blocks.push([who, other]);
    else if (!on && i >= 0) book.blocks.splice(i, 1);
    else return false;
    return true;
  }
  function report(who, post) {
    if (!post || post.from === who || blocked(who, post.from)) return false;
    if (book.reports.length >= 24 || book.reports.some((r) => r.id === post.id)) return false;
    book.reports.push({ id: post.id, from: post.from, body: { ...post.body }, by: who });
    return true;
  }
  function resolve(who, id, choice) {
    if (who !== book.host || !['dismiss', 'mute'].includes(choice)) return false;
    const i = book.reports.findIndex((r) => r.id === id);
    if (i < 0) return false;
    const [entry] = book.reports.splice(i, 1);
    if (choice === 'mute' && !book.muted.includes(entry.from)) book.muted.push(entry.from);
    return true;
  }
  function restore(who, name) {
    const i = book.muted.indexOf(name);
    if (who !== book.host || i < 0) return false;
    book.muted.splice(i, 1);
    return true;
  }
  return { blocked, block, report, resolve, restore };
}
