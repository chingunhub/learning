/** The course is one stage for now. Modules say which stage they're in, in their module.json. */
export interface Stage {
  number: 1;
  name: string;
}

export const stages: Stage[] = [{ number: 1, name: 'Build the game' }];

export interface Milestone {
  id: string;
  title: string;
  body: string;
  /** Where the learner can see what they built. */
  link: { href: string; label: string };
}

/** Passing one of these items for the first time shows its screen. None yet. */
export const milestones: Record<string, Milestone> = {};
