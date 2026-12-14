import { strict as assert } from 'node:assert';
import { setTimeout as delay } from 'node:timers/promises';
import type { FrameLocator, Page } from 'playwright';
import { tours } from '../../shared/tours.js';
import { editReplay, raceGhost, saveTurn, testWorkshop } from './replay-browser.js';

async function workerCount(page: Page, expected: number) {
  const end = Date.now() + 5000;
  while (page.workers().length !== expected && Date.now() < end) await delay(25);
  assert.equal(page.workers().length, expected, 'planner worker count');
}

async function playArena(page: Page, game: FrameLocator) {
  await game.locator('#setup').click();
  await game.locator('#count').selectOption('2');
  await game.getByRole('button', { name: 'Done', exact: true }).click();
  const board = game.locator('#board');
  const start = await board.getAttribute('aria-label');
  assert.ok(start);
  await game.locator('#pause').click();
  await workerCount(page, 2);
  // Wait for the focused bot's first placement, independently of host CPU speed.
  await game.locator('#board:not([aria-label=' + JSON.stringify(start) + '])').waitFor({ timeout: 10000 });
  await game.locator('#reset').click();
  await workerCount(page, 0);
  assert.equal(await board.getAttribute('aria-label'), start);
}

async function tryArcade(page: Page, game: FrameLocator) {
  // A property on this document lets the test catch a disguised page reload.
  const signature = await game.locator('body').evaluate((el) => (el.dataset.visit = String(Math.random())));
  const click = (which: string) => game.locator(which).click();
  assert.notEqual(
    await game.locator('.arcade-mark').evaluate((el) => getComputedStyle(el).transform),
    'none',
  );
  await click('#options');
  await game.locator('#look-skin').selectOption('film');
  await game.locator('#look-board').selectOption('violet');
  await game.locator('#look-sound').uncheck();
  await click('#controls');
  await click('#bind-drop');
  await page.keyboard.press('c');
  assert.equal(await game.locator('#bind-hold').innerText(), 'Space');
  await click('#finish-options');
  await click('[data-shelf=battle]');
  await click('[data-mode=duel] svg');
  await page.keyboard.press('End');
  await game.getByRole('button', { name: 'Play Battle royale' }).click();
  await click('#setup');
  await game.locator('#count').selectOption('2');
  await click('#settings header button');
  await click('#pause');
  await workerCount(page, 2);
  const target = game.locator('.peep.mark:visible').first();
  await target.waitFor();
  assert.equal(
    await target.evaluate((el) => getComputedStyle(el).transform),
    'none',
    'Targeting must not apply the menu logo tilt',
  );
  await click('#return-menu');
  await workerCount(page, 0);
  await click('[data-shelf=solo]');
  await click('[data-mode=dig] svg');
  await click('#play-mode');
  const board = game.locator('#board');
  const start = await board.getAttribute('aria-label');
  assert.match(start!, /Dig.*0 points/);
  await page.keyboard.press('c');
  await game.locator('#board:not([aria-label=' + JSON.stringify(start) + '])').waitFor();
  assert.match((await board.getAttribute('aria-label'))!, /[1-9]\d* points/);
  await click('#return-menu');
  assert.equal(await game.locator('body').getAttribute('data-visit'), signature);
  await click('#options');
  assert.equal(await game.locator('#look-skin').inputValue(), 'film');
  await click('#controls');
  await click('#revert-keys');
  await click('#finish-options');
}

async function interruptShader(game: FrameLocator) {
  const choose = game.locator('#scene');
  const status = game.locator('#device');
  await game.locator('#fixture').selectOption('Perfect');
  await game.locator('#drop').click();
  const report = game.locator('#readout');
  const perfect = await report.innerText();
  assert.match(perfect, /Perfect/);
  const test = game.locator('#testContext');
  if (await test.isVisible()) {
    await test.click();
    await status.filter({ hasText: 'context lost' }).waitFor();
    assert.equal(await report.innerText(), perfect);
    await game.locator('#drop').click();
    const next = await report.innerText();
    assert.notEqual(next, perfect);
    await test.click();
    await status.filter({ hasText: 'build 2' }).waitFor();
    assert.equal(await report.innerText(), next);
  }
  await choose.selectOption('canvas');
  assert.equal(await status.innerText(), 'Canvas 2D');
  assert.equal(await game.locator('.ocean canvas:visible').count(), 1);
  await choose.selectOption('sky');
  assert.equal(await game.locator('.ocean').count(), 0);
}

async function playDuel(page: Page, a: FrameLocator) {
  const [b] = await Promise.all([page.context().waitForEvent('page'), a.locator('#peer').click()]);
  try {
    await a.locator('#join').click();
    await a.locator('#title').filter({ hasText: 'Looking' }).waitFor();
    await b.locator('#join').click();
    await a.locator('#title').filter({ hasText: 'Ready to play' }).waitFor();
    await a.locator('#rule').selectOption('Crossfire');
    await b.waitForFunction(
      () => (document.querySelector('#rule') as HTMLSelectElement)?.value === 'Crossfire',
    );
    await a.locator('#ready').click();
    await b.locator('#status0').filter({ hasText: 'Ready' }).waitFor();
    await b.locator('#ready').click();
    // First move in Crossfire clears four rows on each board. Observe both ends.
    await a.locator('#drop').click();
    for (const view of [a, b]) await view.locator('#left[aria-label*="4 lines"]').waitFor();
    await b.locator('#drop').click();
    for (const view of [a, b]) await view.locator('#right[aria-label*="4 lines"]').waitFor();
    await a.locator('#leave').click();
    await a.locator('#leave').filter({ hasText: 'Confirm concede' }).click();
    await b.locator('#leave').filter({ hasText: 'Back to lobby' }).waitFor();
    await a.locator('#open-film').click();
    await a.locator('#film-state').filter({ hasText: 'match the server' }).waitFor();
  } finally {
    await b.close();
  }
}

export async function verifyTours(page: Page, root: string) {
  const curriculum = async () => (await page.request.get(root + '/api/curriculum')).json();
  const before = await curriculum();
  const player = page.locator('.demo-player');
  let count = 0;
  for (const [number, lineup] of Object.entries(tours)) {
    await page.setViewportSize({ width: 1280, height: 740 });
    await page.goto(root + '/course/' + number);
    await page.getByRole('button', { name: 'Try a demo', exact: true }).click();
    const tabs = player.locator('.demo-tabs button');
    await tabs.first().waitFor();
    assert.equal(await tabs.count(), lineup.length);
    for (const [index, tour] of lineup.entries()) {
      if (index) await tabs.nth(index).click();
      const game = player.frameLocator('iframe[title=' + JSON.stringify(tour.title) + ']');
      await game.locator('#root button, #root canvas').first().waitFor({ state: 'attached' });
      assert.equal(await game.locator('.preview-error').count(), 0, tour.title);
      if (tour.key === 'm09/d27-sound') {
        await game.getByRole('button', { name: 'Auto finish', exact: true }).click();
        await game.getByRole('button', { name: 'T triple', exact: true }).click();
        await game.locator('.stage-status').filter({ hasText: 'T triple · 3 lines' }).waitFor();
      }
      if (tour.key === 'm12/d9-play-the-cpu') await saveTurn(game);
      if (tour.station === 'replay') await editReplay(page, game);
      if (tour.station === 'workshop') {
        await testWorkshop(page, game);
        await workerCount(page, 0);
      }
      if (tour.station === 'race') await raceGhost(page, game);
      if (tour.key === 'm37/d20-resurface') await interruptShader(game);
      if (tour.key === 'm38/d29-the-arcade') await tryArcade(page, game);
      if (tour.key === 'm28/d22-scorecard') await playArena(page, game);
      if (tour.key === 'm36/d28-the-clubhouse') await playDuel(page, game);
      await page.setViewportSize({ width: 340, height: 720 });
      if (tour.station) {
        assert.ok(
          await game.locator('html').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
          tour.title,
        );
      }
      const clipped = await player.evaluate((el) =>
        [el, ...el.querySelectorAll('header, footer')].some(
          (node) => node.scrollWidth > node.clientWidth + 1,
        ),
      );
      assert.ok(!clipped, 'Demo clipping on small screen ' + tour.title);
      await page.setViewportSize({ width: 1280, height: 740 });
      count++;
    }
    await player.getByRole('button', { name: 'Close demo' }).click();
  }
  assert.deepEqual(await curriculum(), before, 'Playing demos should not update course progress');
  console.log(
    count +
      ' demos launched. Checked CPU handoff, replay edits, puzzle proofs, ghost racing, a triple, worker arena and a two-window match.',
  );
}
