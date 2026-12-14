import { node, action } from './profiles.js';
import { el } from './wire.js';

export function invites(api) {
  const spot = node('section');
  spot.id = 'invitations';
  el('extras').prepend(spot);
  const inside = node('section');
  inside.id = 'invite-list';
  el('people').before(inside);
  function fill(parent, data) {
    parent.replaceChildren();
    for (const offer of data.offers ?? []) {
      const box = node('div', '', 'request');
      const mine = data.me?.name === offer.from;
      box.append(
        node('b', mine ? 'Invited ' + offer.to : offer.from + ' invites you'),
        node('span', offer.seconds + 's'),
      );
      if (!mine) {
        const respond = (yes) => api.send({ kind: 'answer', key: offer.key, yes });
        box.append(
          action('Accept', () => respond(true)),
          action('Decline', () => respond(false)),
        );
      }
      parent.append(box);
    }
  }
  let previous = '';
  return {
    person(row, p, data) {
      if (!data.me || p.name === data.me.name || p.status !== 'Available') return;
      const invite = action('Challenge', () => api.send({ kind: 'invite', name: p.name }));
      invite.disabled = data.offers?.some((o) => o.from === data.me.name || o.from === p.name);
      row.append(invite);
    },
    view(data) {
      const key = JSON.stringify(data.offers?.map((o) => o.key));
      if (previous !== key) {
        previous = key;
        api.profile.refresh();
      }
      fill(spot, data);
      fill(inside, data);
    },
  };
}
