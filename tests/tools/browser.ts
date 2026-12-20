/**
 * Run with npm run test:browser after installing Chromium with Playwright.
 * Use an empty data directory and a loopback port chosen by the OS.
 */
import { verifyStudy } from './study.js';
import { verifyTours } from './play-samples.js';
import { checkReplayLesson } from './replay-browser.js';
import { withTestServer } from './test-server.js';
import { chromium, firefox, webkit, type Page } from 'playwright';
import { loadCurriculum } from '../../server/content.js';
import { strict as assert } from 'node:assert';

async function checkLayouts(page: Page, root: string, failures: string[]) {
  const curriculum = loadCurriculum();
  const options = [1280, 340];
  let total = 0;
  for (const item of curriculum.byKey.values()) {
    if (item.kind !== 'lesson') continue;
    total++;
    await page.goto(root + '/learn/' + item.key);
    await page.locator('.lesson-footer').waitFor();
    const lab = page.locator('.lab');
    const count = await lab.count();
    const expected = item.body.match(/^```viz [\w-]+/gm)?.length ?? 0;
    if (count < 1 || count !== expected)
      failures.push(item.key + ' missing an interactive experiment (' + count + ' of ' + expected + ')');
    const grids = item.body.match(/^`{3}viz-grid\r?$/gm)?.length ?? 0;
    if ((await page.locator('.cell-probe').count()) !== grids)
      failures.push(item.key + ' missing a grid diagram');
    const expectedChecks = item.body.match(/^```(quiz|checkpoint)\r?$/gm)?.length ?? 0;
    if ((await page.locator('.quiz').count()) !== expectedChecks)
      failures.push(item.key + ' missing a question');
    const expectedTraces = item.body.match(/^```js trace\r?$/gm)?.length ?? 0;
    // Count authored code blocks here. A lab can also generate an input from
    // its live controls, exercised separately by the study tests.
    const traceCount = await page
      .locator('.codeblock-head')
      .getByRole('button', { name: 'Step through', exact: true })
      .count();
    if (traceCount !== expectedTraces)
      failures.push(item.key + ' missing a runnable example (' + traceCount + ' of ' + expectedTraces + ')');
    for (const width of options) {
      await page.setViewportSize({ width, height: 800 });
      const problems = await page.evaluate(() => {
        const collapsed = Array.from(
          document.querySelectorAll<HTMLElement>(
            '.matrix > .cell:first-child,canvas.mascot,.motion-panel,.motion-probe',
          ),
        ).filter((e) => {
          const box = e.getBoundingClientRect();
          return box.width < 8 || box.height < 8;
        });
        const cut = Array.from(
          document.querySelectorAll<HTMLElement>(
            '.main,.quiz,.check-bar,.checkpoint,.lab, .viz,.matrix,.lab-body,.row-lab > div,.lab-pair,.lab header,.lab-options,.lesson-page,.lesson-footer,.lab-result,.reading-table,.table-scroll button,.codeblock-head,.codeblock[data-wrap=true] pre',
          ),
        ).filter((e) => e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 2);
        // A table can fit its parent by breaking headings in the middle of a word.
        // Range geometry catches that even when scrollWidth looks fine.
        const splits: string[] = [];
        for (const cell of document.querySelectorAll<HTMLElement>('.prose th, .prose td')) {
          if (cell.clientHeight < 40) continue;
          const texts = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
          for (let n = texts.nextNode(); n; n = texts.nextNode()) {
            for (const word of (n.textContent ?? '').matchAll(/[a-zA-Z0-9]{2,}/g)) {
              const range = document.createRange();
              range.setStart(n, word.index);
              range.setEnd(n, word.index + word[0].length);
              const tops = Array.from(range.getClientRects(), (r) => r.top);
              if (Math.max(...tops) - Math.min(...tops) > 8) splits.push('split word ' + word[0]);
            }
          }
        }
        return [
          ...new Set([
            ...splits,
            ...cut.map(
              (e) =>
                'overflow ' +
                (e.className + ' ' + Math.round(e.getBoundingClientRect().width) + '/' + e.scrollWidth),
            ),
            ...collapsed.map(
              (e) =>
                'collapsed ' +
                (e.className + ' ' + Math.round(e.getBoundingClientRect().width) + '/' + e.scrollWidth),
            ),
          ]),
        ];
      });
      if (problems.length) failures.push([item.key, width, ...problems].join(' · '));
    }
    if (count && /^m(39|40|41|42)\//.test(item.key)) await checkReplayLesson(lab.first(), item.key);
    if (count)
      await lab
        .first()
        .getByRole('button', { name: 'Reset', exact: true })
        .click()
        .catch((e) => failures.push(item.key + ' reset ' + e.message.slice(0, 80)));
  }
  console.log(total + ' lessons rendered at ' + options.join(' and ') + ' px.');
}
await withTestServer(async (root) => {
  const choice = process.env.BLOCKFALL_BROWSER ?? 'chromium';
  const engine =
    choice === 'firefox' ? firefox : choice === 'webkit' ? webkit : choice === 'chromium' ? chromium : null;
  assert.ok(engine, 'BLOCKFALL_BROWSER must be chromium, firefox or webkit.');
  const browser = await engine.launch();
  console.log(engine.name(), browser.version());
  try {
    const errors: string[] = [];
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    ctx.setDefaultTimeout(10000);
    ctx.on('page', (p) => {
      p.on('pageerror', (e) => errors.push(p.url() + ' ' + e.message));
      p.on('console', (m) => {
        if (m.type() === 'error') errors.push(p.url() + ' ' + m.text().slice(0, 100));
      });
    });
    const page = await ctx.newPage();
    await verifyTours(page, root);
    await checkLayouts(page, root, errors);
    await verifyStudy(page, root);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}, undefined, true);
