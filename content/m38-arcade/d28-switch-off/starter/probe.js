// Give the student's scene real browser resources and count their owners.
// Only used in the lifetime drill. Launches the same matches as the arcade.
import { $ } from './src/desk.js';

function meter(lifetime) {
  const tickets = new Set(),
    workers = new Set(),
    listeners = new Set();
  const clock = {
    requestAnimationFrame(fn) {
      const id = requestAnimationFrame((now) => {
        tickets.delete(id);
        fn(now);
      });
      tickets.add(id);
      return id;
    },
    cancelAnimationFrame(id) {
      tickets.delete(id);
      cancelAnimationFrame(id);
    },
  };
  const room = lifetime(clock);
  const life = {
    ...room,
    listen(target, type, fn) {
      room.listen(
        {
          addEventListener(event, callback) {
            target.addEventListener(event, callback);
            listeners.add(callback);
          },
          removeEventListener(event, callback) {
            target.removeEventListener(event, callback);
            if (event === type) listeners.delete(callback);
          },
        },
        type,
        fn,
      );
    },
  };
  function measure(pool) {
    return {
      ...pool,
      createPool(size, spawn, fail) {
        return pool.createPool(
          size,
          () => {
            const worker = spawn();
            const terminate = worker.terminate.bind(worker);
            workers.add(worker);
            worker.terminate = () => {
              workers.delete(worker);
              terminate();
            };
            return worker;
          },
          fail,
        );
      },
    };
  }
  const report = () => [workers.size, tickets.size, listeners.size];
  // If cleanup is incomplete, a reload is the only safe retry for this test.
  return { life, measure, report };
}

export function probe(lifetime, home, room) {
  let active;
  function launch(id) {
    const { life, measure, report } = meter(lifetime);
    active = life;
    room(
      id,
      life,
      () => {
        const before = report();
        const errors = life.end();
        const after = report();
        const clean = after.every((n) => n === 0);
        const summary = document.createElement('dialog');
        summary.id = 'audit';
        summary.innerHTML =
          '<strong>Scene exit</strong><table><thead><tr><th>Resource</th><th>Live</th><th>Left</th></tr></thead><tbody>' +
          ['Workers', 'Future frames', 'Global listeners']
            .map(
              (label, i) =>
                '<tr><td>' +
                label +
                '</td><td>' +
                before[i] +
                '</td><td>' +
                after[i] +
                '</td></tr>',
            )
            .join('') +
          '</tbody></table><p></p><button class="primary">Menu</button>';
        const pass = clean && !errors?.length && before[1] && before[2];
        const message =
          !before[1] || !before[2]
            ? 'No active loop or input. Start the resources first.'
            : !clean
              ? 'Some resources are still active. Check your cleanup stack.'
              : errors?.length
                ? 'A cleanup threw an error. Inspect end().'
                : before[0]
                  ? 'All three returned to zero.'
                  : 'For a worker test, start Battle royale before leaving.';
        summary.querySelector('p').textContent = message;
        const again = summary.querySelector('button');
        again.textContent = pass ? 'Menu' : 'Reload';
        const close = () => {
          if (pass) {
            summary.remove();
            menu();
          } else location.reload();
        };
        again.onclick = close;
        summary.oncancel = (e) => {
          e.preventDefault();
          close();
        };
        $('root').append(summary);
        summary.showModal();
      },
      measure,
    );
  }
  function menu() {
    active = null;
    home(null, launch);
  }
  window.addEventListener('pagehide', (e) => {
    if (!e.persisted) active?.end();
  });
  menu();
}
