/** Saved sources belong to a specific exercise in a specific learning run.
 * They never carry grades, reference answers or supplied libraries. */
export type VersionKind = 'passed' | 'backup' | 'named';
export interface CodeVersion {
  id: string;
  kind: VersionKind;
  name: string;
  at: string;
  files: Record<string, string>;
}
export const maxLabels = 12;
export const versionTitle = (v: CodeVersion) =>
  v.kind === 'passed' ? 'Last passing code' : v.kind === 'backup' ? 'Before last restore' : v.name;
