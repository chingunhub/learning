// Assertions have already run. The panel is a shortcut through a long diff.
// Keep the message intact for matchers with richer semantics (negation,
// approximate numbers, subsets, prototypes, reference equality, etc.).
const absent = Symbol('no value');
const plain = (value) =>
  value !== null &&
  typeof value === 'object' &&
  (Array.isArray(value) ||
    Object.getPrototypeOf(value) === Object.prototype ||
    Object.getPrototypeOf(value) === null);

function field(data, key) {
  const descriptor = Object.getOwnPropertyDescriptor(data, key);
  if (!descriptor) return absent;
  if (!('value' in descriptor)) throw Error('Accessor');
  return descriptor.value;
}

function block(value) {
  const keys = Object.keys(value);
  if (keys.length > 1000) throw Error('Too many keys');
  return keys;
}

function label(value) {
  if (value === absent) return 'missing';
  if (value === undefined) return 'undefined';
  if (Object.is(value, -0)) return '-0';
  if (typeof value === 'bigint') return String(value) + 'n';
  if (typeof value === 'string') return JSON.stringify(value.length > 85 ? value.slice(0, 84) + '…' : value);
  if (value === null || typeof value === 'boolean' || typeof value === 'number') return String(value);
  if (Array.isArray(value)) return 'Array(' + value.length + ')';
  if (!plain(value)) throw Error('Unsupported value');
  const keys = block(value);
  if (keys.includes('$$typeof') || keys.includes('asymmetricMatch')) throw Error('Matcher');
  return (
    '{' +
    keys
      .slice(0, 5)
      .map((k) => k.slice(0, 15))
      .join(', ') +
    (keys.length > 5 ? ', …' : '') +
    '}'
  );
}

const scalar = (v) => v === null || ['number', 'boolean', 'string'].includes(typeof v);

function differencesInGrid(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || a.length < 2 || a.length > 32)
    return;
  const first = field(a, 0);
  if (!Array.isArray(first)) return;
  const columns = first.length;
  if (!Number.isInteger(columns) || columns < 2 || columns > 20) return;
  const different = [];
  for (let r = 0; r < a.length; r++) {
    const row = field(a, r),
      target = field(b, r);
    if (!Array.isArray(row) || !Array.isArray(target) || row.length !== columns || target.length !== columns)
      return;
    for (let c = 0; c < columns; c++) {
      const left = field(row, c),
        right = field(target, c);
      if (!scalar(left) || !scalar(right)) return;
      if (!Object.is(left, right)) different.push(r * columns + c);
    }
  }
  if (different.length) return { rows: a.length, columns, different };
}

// Return the first different leaf in expected-key order. Stay bounded on
// deep or cyclic data. A display failure must never change a grade.
function compare(actual, expected, path, depth, limit) {
  if (depth > 12 || --limit.left < 0) throw Error('Too complex');
  if (Object.is(actual, expected)) return;
  if (plain(actual) && plain(expected) && Array.isArray(actual) === Array.isArray(expected)) {
    const array = Array.isArray(actual);
    if (array && actual.length !== expected.length)
      return { path: path + '.length', expected: label(expected.length), actual: label(actual.length) };
    for (const name of new Set([...block(expected), ...block(actual)])) {
      const a = field(actual, name),
        b = field(expected, name);
      if ((a === undefined && b === absent) || (a === absent && b === undefined)) continue;
      const key = /^\d+$/.test(name)
        ? '[' + name + ']'
        : /^[a-zA-Z_$][\w$]*$/.test(name)
          ? '.' + name
          : '[' + JSON.stringify(name) + ']';
      const match = compare(a, b, path + key, depth + 1, limit);
      if (match) {
        if (!match.matrix && array) {
          const matrix = differencesInGrid(actual, expected);
          if (matrix) match.matrix = matrix;
        }
        return match;
      }
    }
    return;
  }
  const a = label(actual),
    b = label(expected);
  if (a !== b) return { path, actual: a, expected: b };
}

export function checkReading(error) {
  try {
    const result = error?.matcherResult;
    if (!result || result.pass !== false || !['toEqual', 'toBe', 'toStrictEqual'].includes(result.name))
      return;
    let { actual, expected } = result;
    if (result.name === 'toBe' && plain(actual) && plain(expected)) return;
    if (
      typeof actual === 'string' &&
      typeof expected === 'string' &&
      actual.length < 16000 &&
      expected.length < 16000 &&
      /^[\[{]/.test(expected) &&
      /^[\[{]/.test(actual)
    ) {
      try {
        const a = JSON.parse(actual),
          b = JSON.parse(expected);
        if (JSON.stringify(a) === actual && JSON.stringify(b) === expected) {
          actual = a;
          expected = b;
        }
      } catch {
        /* Treat strings as strings. */
      }
    }
    const reading = compare(actual, expected, 'value', 0, { left: 1600 });
    if (reading && reading.path.length < 150) return reading;
  } catch {
    /* Full assertion still available. */
  }
}
