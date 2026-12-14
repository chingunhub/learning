// Keep the CryptoKey as a structured clone, never as a string. Sign-in
// is local to this browser profile, origin and teaching league.
function database() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('blockfall.practice-devices', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('pairs');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Two tabs can request the same handle at once. Re-check inside the single
// read/write transaction. Never replace an existing key with a new guess.
function obtain(db, key, proposed) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('pairs', proposed ? 'readwrite' : 'readonly');
    const store = tx.objectStore('pairs');
    let pair;
    const read = store.get(key);
    read.onsuccess = () => {
      pair = read.result;
      if (!pair && proposed) {
        pair = proposed;
        store.add(pair, key);
      }
    };
    tx.oncomplete = () => resolve(pair);
    tx.onabort = () => reject(tx.error ?? new Error('Could not save this practice key.'));
  });
}

export async function findDevice(scope, name, create) {
  const db = await database();
  const key = JSON.stringify([scope, name.toLowerCase()]);
  try {
    const existing = await obtain(db, key);
    if (existing) return existing;
    const proposed = await create();
    return await obtain(db, key, proposed);
  } finally {
    db.close();
  }
}
