export function resolve(state, plans) {
  const pushes = plans.map((plan) => plan.push).filter(Boolean);
  const accepted = new Map();
  for (const push of pushes) {
    const conflict = pushes.some(
      (other) =>
        (other.from === push.from && other.to !== push.to) ||
        (other.to === push.to && other.from !== push.from),
    );
    if (!conflict) accepted.set(push.from, push.to);
  }
  const landings = new Set(accepted.values());
  const actors = plans.map((plan) => {
    if (plan.push) return accepted.has(plan.push.from) ? plan.to : plan.from;
    return landings.has(plan.to) ? plan.from : plan.to;
  });
  return { actors, crates: state.crates.map((cell) => accepted.get(cell) ?? cell) };
}
