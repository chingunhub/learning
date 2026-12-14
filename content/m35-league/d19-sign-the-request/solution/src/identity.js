const curve = { name: 'ECDSA', namedCurve: 'P-256' };
const method = { name: 'ECDSA', hash: 'SHA-256' };

function pack(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}

function unpack(text) {
  return Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
}

export function message(name, nonce) {
  const fields = ['Blockfall league 1', name, nonce];
  return new TextEncoder().encode(JSON.stringify(fields));
}

export async function device() {
  const pair = await crypto.subtle.generateKey(curve, false, ['sign', 'verify']);
  const raw = await crypto.subtle.exportKey('raw', pair.publicKey);
  return { signer: pair.privateKey, publicKey: pack(raw) };
}

export async function prove(signer, name, nonce) {
  const bytes = await crypto.subtle.sign(method, signer, message(name, nonce));
  return pack(bytes);
}

export async function check(publicKey, name, nonce, signature) {
  try {
    const key = await crypto.subtle.importKey('raw', unpack(publicKey), curve, false, ['verify']);
    return await crypto.subtle.verify(method, key, unpack(signature), message(name, nonce));
  } catch {
    return false;
  }
}
