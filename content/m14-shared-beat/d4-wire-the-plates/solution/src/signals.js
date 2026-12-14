export function openChannels(room, state) {
  const occupied = new Set([...state.actors, ...state.crates]);
  return ['a', 'b'].filter((channel) => {
    let plates = 0;
    for (const [cell, tile] of room.tiles.entries()) {
      if (tile !== channel) continue;
      if (!occupied.has(cell)) return false;
      plates++;
    }
    return plates > 0;
  });
}
