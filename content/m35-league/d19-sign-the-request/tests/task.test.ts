import { expect } from 'expect';
import * as subject from '../src/identity.js';
const { message, device, prove, check } = subject;
const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

test(
  'Two different requests cannot become the same concatenation',
  () => {
    expect(new TextDecoder().decode(message('snow', '氷'))).toBe(
      JSON.stringify(['Blockfall league 1', 'snow', '氷']),
    );
    expect(message('ab', 'c')).not.toEqual(message('a', 'bc'));
  },
  { hint: 'Encode the exact ordered array as JSON and UTF-8.' },
);

test(
  'Only the public half can be passed around as text',
  async () => {
    const pair = await device();
    expect(Object.keys(pair).sort()).toEqual(['publicKey', 'signer']);
    expect(pair.signer.type).toBe('private');
    expect(pair.signer.extractable).toBe(false);
    expect(pair.signer.usages).toEqual(['sign']);
    expect(bytes(pair.publicKey)).toHaveLength(65);
    const other = await device();
    expect(pair.publicKey).not.toBe(other.publicKey);
  },
  {
    hint: 'Request a fresh P-256 pair, false for extractability and the signing and verification usages.',
  },
);

test(
  'An independent verifier accepts the exact message',
  async () => {
    const { signer, publicKey } = await device();
    const proof = await prove(signer, 'Bird', 'a1');
    const raw = bytes(publicKey);
    const k = await crypto.subtle.importKey(
      'raw',
      raw,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify'],
    );
    expect(
      await crypto.subtle.verify(
        { name: 'ECDSA', hash: 'SHA-256' },
        k,
        bytes(proof),
        message('Bird', 'a1'),
      ),
    ).toBe(true);
  },
  {
    hint: 'The proof is the signature of the message bytes, packed as text after the promise resolves.',
  },
);

test(
  'A different name, challenge or key changes the answer',
  async () => {
    const { signer, publicKey } = await device();
    const other = await device();
    const proof = await prove(signer, 'Lake', 'abc');
    expect(await check(publicKey, 'Lake', 'abc', proof)).toBe(true);
    expect(await check(publicKey, 'lake', 'abc', proof)).toBe(false);
    expect(await check(publicKey, 'Lake', 'abd', proof)).toBe(false);
    expect(await check(other.publicKey, 'Lake', 'abc', proof)).toBe(false);
  },
  { hint: 'Import the supplied public key and verify the exact name and challenge.' },
);

test(
  'Malformed text and short keys are ordinary failures',
  async () => {
    const { publicKey } = await device();
    for (const input of ['', '☃', 'YWJj']) {
      expect(await check(input, 'Lake', 'abc', 'YWJj')).toBe(false);
      expect(await check(publicKey, 'Lake', 'abc', input)).toBe(false);
    }
  },
  { hint: 'Try both unpack and the awaited Web Crypto calls inside the catch boundary.' },
);
