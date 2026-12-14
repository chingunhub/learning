export function gallery(match) {
  const watching = new Map();

  function watch(id, number) {
    // TODO: Only a free visitor can watch a live public room.
  }
  function find(id) {
    // TODO: Forget a link to a room that no longer exists.
  }
  function handle(id, command) {
    // TODO: Distinguish watching, leaving and playing.
  }
  function list() {
    // TODO: Make a public directory with fresh names arrays.
    return [];
  }
  return { handle, find, list };
}
