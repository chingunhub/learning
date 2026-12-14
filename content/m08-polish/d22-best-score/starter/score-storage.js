// The preview can remember a refused write for this session. The learner's
// saveBest still sees the browser error and reports that persistence failed.
export function createScoreStorage(getStorage, suffix = '') {
  if(typeof __BLOCKFALL_PROFILE__==='string'&&__BLOCKFALL_PROFILE__!=='main')suffix+='.'+__BLOCKFALL_PROFILE__;
  const unsaved = new Map();

  function change(key, value) {
    const name = key + suffix;
    try {
      const storage = getStorage();
      if (value === null) storage.removeItem(name);
      else storage.setItem(name, value);
      unsaved.delete(name);
    } catch (error) {
      unsaved.set(name, value);
      throw error;
    }
  }

  return {
    getItem(key) {
      const name = key + suffix;
      return unsaved.has(name) ? unsaved.get(name) : getStorage().getItem(name);
    },
    setItem(key, value) {
      change(key, String(value));
    },
    removeItem(key) {
      change(key, null);
    },
  };
}

// Both a key press and a gravity update can end a game. Check immediately after each.
export function watchGameOver(game, record) {
  let wasOver = false;
  return () => {
    const over = game.over === true;
    if (over && !wasOver) record();
    wasOver = over;
  };
}
