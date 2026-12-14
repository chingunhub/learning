export interface CourseHit {
  key: string;
  /** A section of this lesson, counted from one. */
  section?: number;
  heading?: string;
  /** Only a matching term from the public reading guide. */
  term?: string;
}
export interface CourseMatches {
  hits: CourseHit[];
  count: number;
}
