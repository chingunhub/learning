import type { Curriculum } from './content.js';
import type { CourseMatches, CourseHit } from '../shared/search.js';
import { readingGuide } from './reading-guide.js';

interface Section extends CourseHit {
  title: string;
  words: string;
  tags: string[];
  titleWords: string;
  topic: string;
  summary: string;
  details: string;
  stage: number;
  lesson: boolean;
}
const cache = new WeakMap<Curriculum, Section[]>();
const normalize = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9_$]+/g, ' ')
    .trim();
const simplify = (title: string) => title.replace(/[*_`]/g, '').trim();
const splitNames = (text: string) => normalize(text.replace(/([a-z])([A-Z])/g, '$1 $2'));
const pad = (s: string) => ' ' + s + ' ';
const clean = (text: string) =>
  text
    .replace(/^```(\S*)[^\n]*\n([\s\S]*?)^```\s*$/gm, (_, tag, s) => (tag === 'js' || tag === 'ts' ? s : ''))
    .replace(/\]\(https?:\/\/[^)]+\)/g, ']');

function indexCourse(cur: Curriculum) {
  const sections: Section[] = [];
  for (const m of cur.modules)
    for (const item of m.hunt ? [...m.items, m.hunt] : m.items) {
      const lesson = item.kind === 'lesson';
      const title = normalize(item.title.replace(/^(?:drill|extra|juice):\s*/i, ''));
      const words = normalize(
        [
          item.key,
          m.title,
          lesson ? 'lesson' : item.kind === 'bughunt' ? 'bug hunt debug' : 'drill',
          lesson ? '' : item.workspace,
        ].join(' '),
      );
      const summary = lesson ? '' : normalize([item.summary, ...item.focus].join(' '));
      const content = clean(lesson ? item.body : item.instructions).split(/^##\s+(?!#)/m);
      const guide = lesson ? readingGuide[item.key.split('-')[0]] : undefined;
      content.forEach((part, i) => {
        const term = guide?.[i] ?? '';
        const heading = i ? simplify(part.split('\n', 1)[0]) : '';
        sections.push({
          key: item.key,
          title,
          words,
          stage: m.stage,
          lesson,
          summary,
          section: i && lesson ? i : undefined,
          heading: (lesson && heading) || undefined,
          tags: term.split(/\s+/),
          topic: pad(normalize(term)),
          titleWords: pad(normalize(heading)),
          details: pad(splitNames(part) + ' ' + normalize(part)),
        });
      });
    }
  return sections;
}

/** Each result represents one stop in the course. Keep its best passage,
 * so a frequently repeated name doesn't fill the drawer with one lesson. */
export function courseSearch(cur: Curriculum, raw: string, stage?: number, more = false): CourseMatches {
  const query = normalize(raw.slice(0, 120));
  if (!query) return { hits: [], count: 0 };
  if (!cache.has(cur)) cache.set(cur, indexCourse(cur));
  const keys = [...new Set(query.split(' '))].slice(0, 10);
  const found = new Map<string, { score: number; hit: CourseHit }>();
  const phrase = pad(query);
  for (const s of cache.get(cur)!) {
    let score = 0;
    let omit = false;
    for (const word of keys) {
      const atom = pad(word);
      if (s.topic.includes(atom)) score += 46;
      else if (pad(s.title).includes(atom)) score += 42;
      else if (s.titleWords.includes(atom)) score += 39;
      else if (pad(s.words).includes(atom)) score += 18;
      else if (pad(s.summary).includes(atom)) score += 17;
      else if (word.length > 1 && s.details.includes(atom)) score += 12;
      else if (s.title.includes(word) || s.topic.includes(' ' + word) || s.titleWords.includes(' ' + word))
        score += 7;
      else if (
        word.length > 2 &&
        (s.words.includes(word) || s.summary.includes(word) || s.details.includes(' ' + word))
      )
        score += 4;
      else {
        omit = true;
        break;
      }
    }
    if (omit) continue;
    if (s.title === query || normalize(s.key) === query) score += 180;
    if (s.topic.includes(phrase)) score += 86;
    if (s.titleWords === phrase) score += 84;
    else if (s.titleWords.includes(phrase)) score += 45;
    if (s.title.includes(query)) score += 55;
    if (!s.topic.includes(phrase) && s.details.includes(phrase)) score += 6;
    if (stage === s.stage) score += 12;
    if (s.lesson) score += 2;
    if ((found.get(s.key)?.score ?? -1) >= score) continue;
    const term = s.tags.find((t) => normalize(t) === query);
    found.set(s.key, { score, hit: { key: s.key, term, section: s.section, heading: s.heading } });
  }
  const hits = [...found.values()].sort((a, b) => b.score - a.score).map((m) => m.hit);
  return { hits: more ? hits : hits.slice(0, 24), count: hits.length };
}
