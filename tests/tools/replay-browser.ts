import { strict as assert } from 'node:assert';
import type { FrameLocator, Locator, Page } from 'playwright';
import { readFile } from 'node:fs/promises';

export async function saveTurn(game: FrameLocator) {
  const button = (name: string) => game.getByRole('button', { name, exact: true });
  assert.ok(await button('Save duel').isDisabled());
  await button('Drop').click();
  await button('Save duel').click();
  const saved = await button('Copy saved duel').getAttribute('data-tape');
  assert.ok(saved);
  const turn = JSON.parse(saved);
  assert.equal(turn.rounds.length, 1);
  assert.equal(turn.rounds[0][0], 'X');
  assert.ok(turn.rounds[0][1].endsWith('X'));
  // A demo must not replace a recording in a student's own run.
  const keys = await game
    .locator('body')
    .evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('blockfall:duel:')));
  assert.ok(keys.length && keys.every((k) => k.startsWith('blockfall:duel:v1:sample-')));
}

export async function editReplay(page: Page, game: FrameLocator) {
  const q = (id: string) => game.locator(id);
  const hit = (id: string) => q(id).click();
  await hit('#events [data-frame="199"]');
  await hit('#compare');
  await hit('#delete');
  await hit('#jump');
  assert.equal(await q('#delta').innerText(), 'Frame 199 · column');
  await q('#command').selectOption('R');
  await hit('#replace');
  await hit('#jump');
  assert.equal(await q('#delta').innerText(), 'No difference found.');
  await hit('#prev');
  await hit('#take');
  await page.keyboard.press('Space');
  await hit('#stop');
  await hit('#file');
  const branch = JSON.parse(await q('#file-text').inputValue());
  assert.equal(branch.inputs.at(-1)[1], 'X');
  assert.ok(branch.inputs.at(-1)[0] > 198);
  await hit('#close-file');
  await hit('#original');
  assert.equal(await q('#frame').getAttribute('max'), '708');
  await hit('#file');
  const original = await q('#file-text').inputValue();
  assert.ok(JSON.parse(original).inputs.some(([n, k]: [number, string]) => n === 199 && k === 'R'));
  await q('#file-text').fill(JSON.stringify({ ...branch, inputs: [[0, 'X']] }));
  await hit('#load-file');
  assert.match(await q('#message').innerText(), /Invalid tape/);
  assert.equal(await q('#frame').getAttribute('max'), '708');
  await q('#file-text').fill(original);
  await hit('#load-file');
  assert.equal(await q('#run').innerText(), 'Imported run');

  // Course two left a real recording for this course in the shared sample profile.
  await hit('#match');
  assert.equal(await q('#run').innerText(), 'Saved duel');
  await q('#frame').press('End');
  assert.equal(await q('#position').innerText(), 'Frame 36 / 36');
  assert.ok(await q('#snapshot').isDisabled());
  await hit('#swap');
  assert.equal(await q('#primary-tag').innerText(), 'Seat B');
  await hit('#file');
  await q('#lanes').selectOption('both');
  const both = await q('#file-text').inputValue();
  assert.equal(JSON.parse(both).rounds[0][0], 'X', 'Seat order survives swapping');
  const [download] = await Promise.all([page.waitForEvent('download'), hit('#save-file')]);
  try {
    assert.equal(download.suggestedFilename(), 'blockfall-duel.json');
    const file = await download.path();
    assert.equal(await readFile(file, 'utf8'), both);
    await hit('#study');
    await hit('#file');
    await q('#pick-file').setInputFiles({
      name: 'bad.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{'),
    });
    await q('#message').filter({ hasText: 'Invalid tape' }).waitFor();
    assert.equal(await q('#file-text').inputValue(), original);
    await q('#pick-file').setInputFiles(file);
    await q('#message').filter({ hasText: 'File checked' }).waitFor();
    assert.equal(await q('#file-text').inputValue(), both);
    assert.equal(await q('#run').innerText(), 'Stack study');
    await hit('#load-file');
    assert.equal(await q('#run').innerText(), 'Imported duel');
    await q('#frame').press('End');
  } finally {
    await download.delete();
  }
  await hit('#prev');
  await hit('#snapshot');
  assert.match(await q('#message').innerText(), /Stack from frame 35/);
  assert.match(await q('#code').inputValue(), /^BF1:/);
}

export async function testWorkshop(page: Page, game: FrameLocator) {
  const q = (id: string) => game.locator(id);
  const hit = (id: string) => q(id).click();
  const report = (hasText: string) => q('#message').filter({ hasText }).waitFor({ timeout: 8000 });
  assert.equal(await q('#preset').inputValue(), '3');
  await q('#budget').fill('1');
  await hit('#solve');
  await report('Limit reached');
  assert.ok(await q('#paths').isHidden());
  await q('#budget').fill('2');
  await hit('#solve');
  await report('Solved');
  assert.equal(await q('#path-keys').innerText(), 'X L L X');
  assert.equal(await q('#cells .projection').count(), 4);
  await hit('#prove');
  await q('#rate').selectOption('2');
  await report('Goal verified');
  assert.match(await q('#primary-result').innerText(), /Perfect clear · 2 lines/);

  await hit('#workshop');
  await q('#preset').selectOption('0');
  const pocket = await q('#code').inputValue();
  await hit('#land');
  assert.equal(await q('#route option').count(), 38);
  const route = (await q('#route option').allTextContents()).find((s) => s.endsWith('CSCX'));
  assert.ok(route && route.includes('T-spin · 2 lines'));
  await q('#route').selectOption({ label: route });
  assert.equal(await q('#cells .projection').count(), 4);
  assert.equal(await q('#cells .projection[aria-pressed=true]').count(), 0);
  await hit('#next-route');
  assert.notEqual(await q('#path-keys').innerText(), 'C S C X');
  await hit('#prev-route');
  assert.equal(await q('#path-keys').innerText(), 'C S C X');
  assert.equal(await q('#code').inputValue(), pocket);

  const buttons = q('#cells button');
  await buttons.first().scrollIntoViewIfNeeded();
  const box = await buttons.first().boundingBox();
  assert.ok(box);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 2.5 * box.width, box.y + box.height / 2, { steps: 12 });
  await page.mouse.up();
  assert.equal(await q('#filled').innerText(), '20 blocks');
  assert.ok(await q('#paths').isHidden());
  assert.notEqual(await q('#code').inputValue(), pocket);
  await hit('#undo');
  assert.equal(await q('#code').inputValue(), pocket);
  await q('#code').fill(pocket.slice(0, -2) + 'zz');
  await hit('#read');
  await report('Invalid board code');
  assert.equal(await q('#filled').innerText(), '17 blocks');
  await hit('#restore');
  assert.equal(await q('#code').inputValue(), pocket);
  await hit('#blank');
  await q('#code').fill(pocket);
  await hit('#read');
  assert.equal(await q('#filled').innerText(), '17 blocks');

  // Cancel before the first poll. A synchronous search would finish before the second click.
  await q('#goal').selectOption('perfect');
  await q('#pieces').fill('JJJJ');
  await q('#budget').fill('100');
  const running = await q('#solve').evaluate((button: HTMLButtonElement) => {
    button.click();
    const busy = button.getAttribute('aria-busy');
    button.click();
    return busy;
  });
  assert.equal(running, 'true');
  await report('Search cancelled');
  assert.equal(await q('#pieces').inputValue(), 'JJJJ');
}

export async function raceGhost(page: Page, game: FrameLocator) {
  const q = (id: string) => game.locator(id);
  const hit = (id: string) => q(id).click();
  assert.equal(await q('#rival-tag').innerText(), 'Demo');
  await hit('#again');
  await page.keyboard.type('csx');
  assert.match(await q('#message').innerText(), /Goal missed/);
  assert.ok(await q('#best').isDisabled());
  await hit('#again');
  await page.keyboard.type('cscx');
  assert.match(await q('#message').innerText(), /Personal best/);
  assert.equal(await q('#primary-result').innerText(), 'T-spin · 2 lines');
  const best = await q('#pb').innerText();
  await hit('#best');
  assert.equal(await q('#rival-tag').innerText(), 'Your best');
  await page.keyboard.type('cscx');
  await hit('#review');
  await hit('#prev');
  await hit('#snapshot');
  assert.equal(await q('#code').inputValue(), 'BF1:T:T:00000000001spbrj');
  await hit('#replay');
  await hit('#file');
  await hit('#use-ghost');
  assert.equal(await q('#rival-tag').innerText(), 'Tape');
  assert.ok(best.startsWith('Best '));
  assert.ok((await q('#pb').innerText()).startsWith('Best '));
  const keys = await q('body').evaluate(() =>
    Object.keys(localStorage).filter((k) => k.startsWith('blockfall:ghost:')),
  );
  assert.ok(keys.length && keys.every((k) => k.startsWith('blockfall:ghost:sample-')));
}

// Exercise the diagrams at the narrow width as part of the all-lessons walkthrough.
export async function checkReplayLesson(lab: Locator, key: string) {
  const click = (name: string) => lab.getByRole('button', { name, exact: true }).click();
  const result = async (expected: RegExp) =>
    assert.match(await lab.locator('.lab-result').innerText(), expected, key);
  const slide = (name: string, key: string) => lab.getByRole('slider', { name, exact: true }).press(key);
  switch (key) {
    case 'm39/l1-start-the-tape':
      await click('Left');
      await click('Wait 10');
      await click('Drop');
      await result(/12 frames · 0\.24 s\. 10 quiet/);
      assert.deepEqual(await lab.locator('.reel-log b').allTextContents(), ['1 L', '12 X']);
      break;
    case 'm39/l2-one-frame':
      await click('Gravity first');
      await result(/Row 3 · column 3\..*Left is blocked/);
      break;
    case 'm39/l3-playhead':
      await click('Frame 7');
      await click('Frame 3');
      await result(/Rewind from 7.*3 calls to drive.*Turn at 5/);
      break;
    case 'm40/l4-second-take':
      await slide('Cut after', 'End');
      await result(/New input starts at 9.*locked the first piece/);
      break;
    case 'm40/l5-first-change':
      await click('First change');
      await result(/Frame 2.*earliest disagreement/);
      await click('Copy both');
      await result(/All nine states match/);
      break;
    case 'm40/l6-carry-a-run':
      await result(/Pair 2/);
      await click('Fake score');
      await result(/Accepted.*engine calculates the score/);
      break;
    case 'm41/l7-paint-the-well':
      await click('Run stroke');
      await result(/column 4 is filled/);
      await click('Toggle');
      await result(/column 4 is empty/);
      await click('Undo');
      await result(/Run the sample stroke/);
      break;
    case 'm41/l8-share-a-board':
      await click('Two corners');
      await result(/512 \+ 1 = 513.*e9/);
      await click('Full');
      await result(/1023.*refuses/);
      break;
    case 'm41/l9-judge-the-finish':
      await click('Drop now');
      await result(/CSX.*Ordinary single/);
      await click('Turn');
      await click('Drop now');
      await result(/CSCX.*Full T-spin double/);
      break;
    case 'm42/l10-find-a-route':
      await click('Next layer');
      await result(/CSC is reachable/);
      await click('Stop at floor');
      await click('Empty the queue');
      await result(/Queue empty.*out of reach/);
      break;
    case 'm42/l11-prove-the-puzzle':
      await slide('Board budget', 'ArrowRight');
      await result(/Solved · 2 boards/);
      await click('Add a block');
      await result(/Limit/);
      await slide('Board budget', 'End');
      await result(/Impossible · 10 boards/);
      break;
    case 'm42/l12-race-your-best':
      await click('1 frame behind');
      await result(/No winner yet/);
      await click('Next frame');
      await result(/Ghost wins/);
      await click('Tie');
      await result(/Tie/);
      break;
    default:
      throw new Error('Missing replay lesson check for ' + key);
  }
}
