const curve = { name: 'ECDSA', namedCurve: 'P-256' };
const method = { name: 'ECDSA', hash: 'SHA-256' };

function pack(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}

function unpack(text) {
  return Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
}

export function message(name, nonce) {
  // TODO: Give this request a stable label and exact byte representation.
}

export async function device() {
  // TODO: Generate a pair and export the public half only.
}

export async function prove(signer, name, nonce) {
  // TODO: Sign the request and pack the signature for the wire.
}

export async function check(publicKey, name, nonce, signature) {
  // TODO: Import the public half, verify and reject malformed data.
}
