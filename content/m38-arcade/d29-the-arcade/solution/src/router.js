export function arcade(make, menu, games) {
  let active = null;

  function stop() {
    const old = active;
    active = null;
    old?.end();
  }

  function visit(mount, next) {
    stop();
    const here = make();
    active = here;
    try {
      mount(here, (...args) => {
        if (active === here) next(...args);
      });
    } catch (error) {
      if (active === here) stop();
      throw error;
    }
  }

  function play(id) {
    if (Object.hasOwn(games, id) && typeof games[id] === 'function') {
      visit(games[id], home);
    }
  }

  function home() {
    visit(menu, play);
  }

  home();
  return stop;
}
