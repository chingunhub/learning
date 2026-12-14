/** Only labels and imported paths. The projects themselves stay in their own runs. */
export interface ProjectPart {
  course: number;
  folder: string;
  name: string;
  personal: boolean;
  passed: number;
  total: number;
  imported: string[];
}
export interface Playable {
  url: string;
  parts: ProjectPart[];
}
