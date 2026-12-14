export function tidy(raw) {
  if (typeof raw !== 'string') return null;
  const line = raw.normalize('NFC').replace(/\s+/gu, ' ').trim();
  if ([...line].length > 140 || !/[\p{L}\p{N}\p{P}\p{S}]/u.test(line)) return null;
  if (/[\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069]/u.test(line)) return null;
  return line;
}

export function feed(limit = 36, make = () => crypto.randomUUID()) {
  const rows = [];
  function append(from, body) {
    const row = { id: make(), from, body: { ...body } };
    rows.push(row);
    if (rows.length > limit) rows.shift();
    return row.id;
  }
  function list(allow = () => true) {
    return rows.filter((row) => allow(row.from)).map((row) => ({ ...row, body: { ...row.body } }));
  }
  return { append, list };
}
