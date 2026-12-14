export function compareTrials(baseline, challenger) {
  const report = {
    pairs: [],
    wins: 0,
    draws: 0,
    losses: 0,
    meanDelta: null,
    worst: null,
    newTopOuts: [],
  };
  const finished = (run) => run.end === 'limit' || run.end === 'top-out';
  const bySeed = new Map(challenger.filter(finished).map((run) => [run.seed, run]));
  let sum = 0;
  for (const original of baseline) {
    const revised = bySeed.get(original.seed);
    if (!finished(original) || !revised) continue;
    const delta = revised.lines - original.lines;
    const pair = { seed: original.seed, delta };
    report.pairs.push(pair);
    sum += delta;
    if (delta > 0) report.wins++;
    else if (delta < 0) report.losses++;
    else report.draws++;
    if (!report.worst || delta < report.worst.delta) report.worst = pair;
    if (original.end === 'limit' && revised.end === 'top-out')
      report.newTopOuts.push(original.seed);
  }
  if (report.pairs.length) report.meanDelta = sum / baseline.length;
  return report;
}
