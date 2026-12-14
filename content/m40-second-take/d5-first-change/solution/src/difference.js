export function firstChange(from, through, left, right) {
  for (let frame = from; frame <= through; frame++) {
    const a = left(frame);
    const b = right(frame);
    for (const field of Object.keys(a)) {
      if (a[field] !== b[field]) {
        return { frame, field, before: a[field], after: b[field] };
      }
    }
  }
  return null;
}
