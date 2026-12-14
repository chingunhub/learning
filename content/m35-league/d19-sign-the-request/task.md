---
title: "Drill: sign and verify a request"
kind: forge
workspace: multiplayer
env: node
summary: "Create a disposable signing key with Web Crypto. Make a signature depend on the player and the exact challenge, then prove that changing either breaks it."
focus: ["src/identity.js"]
parts:
  - { title: "Encode the request", file: src/identity.js, symbol: message }
  - { title: "Create a key pair", file: src/identity.js, symbol: device }
  - { title: "Sign the request", file: src/identity.js, symbol: prove }
  - { title: "Check the signature", file: src/identity.js, symbol: check }
readonly: ["preview.js","court.js","signingDesk.js","signing.css"]
preview: preview.js
needs: ["m35/l19-sign-the-request"]
---

Complete `src/identity.js`. Use the supplied `curve` and `method` options. The byte helpers `pack` and `unpack` convert between binary data and Base64 text.

### 1. Encode the request

`message(name, nonce)` encodes the JSON array `['Blockfall league 1', name, nonce]` with `new TextEncoder()`. Return its bytes.

### 2. Create a key pair

`device()` generates an ECDSA key pair with a non-extractable private key. Request `['sign','verify']`. Export only the public key as `'raw'`. Return `{ signer: pair.privateKey, publicKey: pack(raw) }`.

### 3. Sign the request

`prove(signer, name, nonce)` signs the message using `method` and returns the packed signature.

### 4. Check the signature

`check(publicKey, name, nonce, signature)` imports the unpacked public key as `'raw'`, using `curve`, `false` and `['verify']`. Verify the unpacked signature against the same message using `method`. Return the boolean result. Handle an invalid key or signature by returning false, including when the promise rejects.

Use **Signature lab** to inspect your functions. It draws a small sample of the public key and the signature. It never displays the private key.

## Hints

### Two requests produce the same message

Use `new TextEncoder().encode(JSON.stringify(fields))` to keep every field boundary. Each separate call with the same values must give the same bytes.

### Which key leaves this device?

`await crypto.subtle.exportKey('raw', pair.publicKey)` gives you the buffer to pack. The signer stays a CryptoKey.

### A rejected verification escapes my check

`verify(method, key, signatureBytes, messageBytes)` takes the signature before the message. Use `return await` in the try block so a rejection reaches your catch.
