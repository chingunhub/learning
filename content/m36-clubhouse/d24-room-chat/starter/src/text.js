// At least one visible letter, number, punctuation mark or symbol.
const visible = /[\p{L}\p{N}\p{P}\p{S}]/u;
const forbidden = /[\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069]/u;

export function tidy(raw) {
  // TODO: Normalize, collapse whitespace, count code points and validate.
  return null;
}

export function feed(limit = 36, make = () => crypto.randomUUID()) {
  const rows = [];
  function append(from, body) {
    // TODO: Store a fresh small record and return its ID.
  }
  function list(allow = () => true) {
    // TODO: Filter before copying. Each reader gets a separate body.
    return [];
  }
  return { append, list };
}
