/** The same question format is used for quick checks, chapter checks and review. */
export function readQuestions(source: string) {
  return source
    .replace(/\r\n/g, '\n')
    .split(/^---$/m)
    .map((block) => {
      const lines = block.trim().split('\n');
      const field = (key: string) =>
        lines
          .find((line) => line.startsWith(key))
          ?.slice(key.length)
          .trim() ?? '';
      return {
        prompt: field('Q:'),
        lesson: field('L:'),
        options: lines
          .filter((line) => /^- \[[ x]\]/.test(line))
          .map((line) => ({
            text: line.replace(/^- \[[ x]\]\s*/, ''),
            right: line.startsWith('- [x]'),
          })),
        explain: lines
          .filter((line) => line.startsWith('>'))
          .map((line) => line.replace(/^>\s?/, ''))
          .join(' '),
      };
    });
}

export type Question = ReturnType<typeof readQuestions>[number];

/** Decide the order once at the start of an attempt. Keep answers attached to labels. */
export function deal(source: string, random = Math.random) {
  const questions = readQuestions(source);
  for (const { options } of questions) {
    for (let i = options.length - 1; i > 0; i--) {
      const n = Math.floor(random() * (i + 1));
      [options[i], options[n]] = [options[n], options[i]];
    }
  }
  return questions;
}
