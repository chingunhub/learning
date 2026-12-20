import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { withTestServer } from './test-server.js';
import { emptyProgress } from '../../server/progress-store.js';
import { fileURLToPath } from 'node:url';
import { strict as assert } from 'node:assert';
import type { BrowserContext, Page } from 'playwright';
import { loadCurriculum } from '../../server/content.js';
import type { LearnerView } from '../../shared/learnerView.js';

const drill = '/learn/m01/d1-draw-the-well';
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true });
async function pop(page: Page, label: string) {
  const [child] = await Promise.all([page.context().waitForEvent('page'), button(page, label).click()]);
  return child;
}

// WebKit can report the target closing before the final pointer-up ack.
async function returnPane(p: Page, label: string) {
  const closed = p.waitForEvent('close');
  try {
    await button(p, label).click();
  } catch (e) {
    if (!p.isClosed()) throw e;
  }
  await closed;
}

// Deliberately stub both providers and the browser microphone. No keys, audio,
// WebRTC connections, external calls or paid responses in this test.
async function standIn(ctx: BrowserContext) {
  await ctx.addInitScript({ path: fileURLToPath(new URL('./stand-in.js', import.meta.url)) });
  const chat: { activity?: LearnerView; message: string }[] = [];
  const status = {
    provider: 'openai',
    model: 'mock',
    providers: ['anthropic', 'openai'].map((id) => ({
      id,
      name: id === 'openai' ? 'OpenAI' : 'Anthropic',
      hasKey: true,
      remembered: false,
      models: ['mock'],
      defaultModel: 'mock',
      efforts: ['medium'],
      defaultEffort: 'medium',
    })),
    keystore: { kind: 'none', where: '' },
    summaries: false,
    session: { cost: 0, replies: 0, unknown: false },
  };
  const call = {
    id: 'mock-call',
    seconds: 1,
    maxSeconds: 600,
    voiceCost: 0,
    backendCost: 0,
    cost: 0,
    backend: 'Test',
    tools: [],
    codes: [],
    capAsk: null,
    askSeconds: 0,
    capAt: 2,
    ended: null,
    error: null,
  };
  await ctx.route('**/api/mentor/**', async (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname.slice('/api/mentor/'.length);
    if (path === 'chat') {
      chat.push(req.postDataJSON());
      const delta =
        chat.at(-1)?.message === 'Test a tiny example'
          ? [
              'Open [the canvas section](/learn/m01/l1-the-grid#section-4).',
              '',
              '```js trace',
              'const x = 2;',
              'console.log(x + 3);',
              '```',
              '',
              '```board',
              'I.#',
              '---',
              '.I#',
              '```',
              '',
              '```board',
              'not a board',
              '```',
              '',
              '```viz-flow',
              '{}',
              '```',
            ].join('\n')
          : 'Trace row ' + chat.length + '.';
      return route.fulfill({
        body: 'data: ' + JSON.stringify({ type: 'text', delta }) + '\n\ndata: {"type":"done"}\n\n',
        contentType: 'text/event-stream',
      });
    }
    let json: unknown = {};
    if (path === 'status') json = status;
    else if (path === 'models') json = { models: ['mock'] };
    else if (path === 'thread') json = { messages: [], lastItem: null };
    else if (path === 'voice/session' && req.method() === 'POST') json = { id: call.id, sdp: 'answer' };
    else if (path.startsWith('voice/')) json = call;
    await route.fulfill({ json });
  });
  return chat;
}

async function desk(page: Page, root: string) {
  const chat = await standIn(page.context());
  const host = page.locator('.cm-host');
  const width = () => host.evaluate((el) => el.clientWidth);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(root + drill);
  await page.waitForSelector('.cm-content');
  const contained = async () =>
    assert.ok(
      await page
        .locator('.main')
        .evaluate((el) => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1),
      'a long in-panel table must not scroll the whole desk',
    );
  await contained();
  const size = await width();
  assert.ok(size > 360, 'the editor should have room for code');
  const handle = page.getByRole('separator', { name: 'Resize brief and editor' });
  const percent = Number(await handle.getAttribute('aria-valuenow'));
  assert.ok(percent > 0 && percent < 50);
  await handle.press('Shift+ArrowRight');
  await page.waitForFunction(
    (n) => Number(document.querySelector('.brief-splitter')?.getAttribute('aria-valuenow')) > n,
    percent,
  );
  assert.ok((await width()) < size);
  assert.match((await handle.getAttribute('aria-valuetext')) ?? '', /pixels from the left/);
  await handle.press('Enter');
  await page.waitForFunction(
    (n) => Number(document.querySelector('.brief-splitter')?.getAttribute('aria-valuenow')) === n,
    percent,
  );
  assert.equal(await width(), size);
  await button(page, 'Lesson').click();
  await page.waitForSelector('.inline-lesson .lab');
  await page.locator('.reading-pane').evaluate((el) => (el.scrollTop = 420));
  await page.waitForFunction(() => (document.querySelector('.reading-pane')?.scrollTop ?? 0) >= 400);
  await page.getByRole('button', { name: /^Hints/ }).click();
  const gap = button(page, 'The gap is only on two sides');
  await gap.click();
  await page.locator('.hint-name[data-hint="4"]').waitFor();
  assert.equal(await page.locator('.hint-seen').count(), 1);
  assert.match(await page.locator('.hint-choices').innerText(), /How much narrower/);
  assert.doesNotMatch(await page.locator('.hint-choices').innerText(), /How many row arrays/i);
  await gap.click();
  assert.equal(await gap.getAttribute('aria-expanded'), 'false');
  await gap.click();
  assert.equal(await page.locator('.hint-seen').count(), 1);
  const clues = await pop(page, 'Pop out brief');
  await clues.setViewportSize({ width: 314, height: 450 });
  await clues.waitForFunction(() => {
    const card = document.querySelector('.hint-name[data-hint="4"]')?.parentElement;
    return (
      card && card.getBoundingClientRect().bottom <= innerHeight + 1 && card.getBoundingClientRect().top > 0
    );
  });
  await returnPane(clues, 'Return brief to Blockfall');
  await gap.waitFor();
  await button(page, 'Lesson').click();
  const reader = await pop(page, 'Pop out brief');
  await reader.waitForFunction(() => (document.querySelector('.reading-pane')?.scrollTop ?? 0) > 80);
  assert.ok((await width()) > size);
  await button(reader, 'Step through').first().click();
  await reader.locator('.trace-status').waitFor();
  await button(reader, 'Edit example').click();
  await reader
    .locator('#trace-edit')
    .fill(
      [
        'const row = [0,0,0];',
        'const grid = new Array(3).fill(row);',
        'grid[0][1] = 7;',
        'console.log(grid[2][1]);',
      ].join('\n'),
    );
  await button(reader, 'Run').click();
  await reader.locator('.trace-player [aria-label="Next step"]').click();
  await reader.locator('.trace-player [aria-label="Next step"]').click();
  assert.equal(await reader.locator('.watch-grid b.changed').count(), 3);
  await button(page, 'Open mentor').click();
  const input = '.mentor-input textarea';
  await page.locator('.mentor-empty').waitFor();
  assert.equal(await page.locator('.mentor-log').evaluate((el) => el.scrollTop), 0);
  await button(page, 'Let me predict the next step').click();
  assert.match(await page.locator(input).inputValue(), /wait for my answer/);
  assert.equal(chat.length, 0);
  await page.locator(input).fill('Why did all three cells light up?');
  const tutor = await pop(page, 'Pop out mentor');
  assert.equal(await tutor.locator(input).inputValue(), 'Why did all three cells light up?');
  await button(tutor, 'Send').click();
  await tutor.getByText('Trace row 1.').waitFor();
  assert.equal(chat[0].activity?.lesson, 'm01/l1-the-grid');
  assert.match(chat[0].activity?.readout ?? '', /^Step 3 /);
  await button(reader, 'Ask mentor about this step').click();
  await tutor.waitForFunction(() =>
    (document.querySelector('.mentor-input textarea') as HTMLTextAreaElement)?.value.includes('predict'),
  );
  assert.equal(chat.length, 1, 'Ask should create a draft, never send it');
  await button(reader, 'Step through').first().click();
  assert.equal(await reader.getByLabel('Trace position').inputValue(), '2');
  await reader.locator('.trace-player [aria-label="Next step"]').click();
  assert.equal(await reader.locator('.trace-log pre').textContent(), '7');
  await reader.keyboard.press('Escape');
  await returnPane(reader, 'Return brief to Blockfall');
  await page.waitForSelector('.inline-lesson');
  await button(tutor, 'Context').click();
  await tutor.getByLabel('Include activity details').uncheck();
  await button(tutor, 'Context').click();
  await tutor.locator(input).fill('Without activity');
  await button(tutor, 'Send').click();
  await tutor.getByText('Trace row 2.').waitFor();
  assert.equal(chat[1].activity, undefined);
  let posted = 0;
  await page.context().route('**/api/trace*', (route) => {
    posted++;
    const body = route.request().postDataJSON();
    assert.equal(Object.keys(body.files ?? {}).length, 0);
    return route.continue();
  });
  await tutor.locator(input).fill('Test a tiny example');
  await button(tutor, 'Send').click();
  await tutor.getByRole('link', { name: 'the canvas section' }).click();
  await page.locator('.inline-lesson .reading-bar[data-section="The canvas"]').waitFor();
  assert.equal(new URL(page.url()).pathname, drill);
  const sketch = tutor.locator('.mentor-msg.assistant .mentor-sketch');
  await sketch.waitFor();
  assert.equal(
    await tutor.locator('.viz, .lab').count(),
    1,
    'Only the valid tile drawing may become a diagram',
  );
  await sketch.getByText('Inspect a cell').click();
  await sketch.getByRole('button', { name: 'Next step' }).click();
  await sketch.locator('.probe-location').getByText('Empty').waitFor();
  assert.match(
    (await sketch.locator('.cell-probe').getAttribute('data-probe')) ?? '',
    /Step 1 I · Step 2 Empty/,
  );
  await button(tutor, 'Expand diagram').click();
  const expanded = tutor.locator('.diagram-zoom[open]');
  await expanded.getByText('2 cells changed').waitFor();
  await expanded.getByRole('button', { name: 'Previous step' }).click();
  await tutor.keyboard.press('Escape');
  await expanded.waitFor({ state: 'hidden' });
  await sketch.locator(':scope > .viz .probe-location').getByText('I', { exact: true }).waitFor();
  assert.ok((await tutor.locator('.mentor-msg.assistant').last().innerText()).includes('not a board'));
  await button(tutor, 'Try example').click();
  await tutor.locator('#trace-edit').waitFor();
  assert.equal(posted, 0, 'Only Run may compile a mentor example');
  await tutor.keyboard.press('Escape');
  await button(tutor, 'Try example').click();
  await tutor.locator('#trace-edit').fill('const x=7;\nconsole.log(x+3);');
  await button(tutor, 'Run').click();
  await tutor.locator('dialog[open]').getByRole('button', { name: 'Next step', exact: true }).click();
  await tutor.locator('.trace-log pre').getByText('10').waitFor();
  assert.equal(posted, 1);
  await button(tutor, 'Close trace').click();
  await page.context().unroute('**/api/trace*');
  await button(tutor, 'Talk').click();
  await tutor.locator('.mentor-call.live').waitFor();
  await tutor.close();
  await page.locator('.mentor-call.live').waitFor();
  assert.equal(await width(), size);
  await button(page, 'Minimize mentor').click();
  await button(page, 'Mute').click();
  const counts = () => page.evaluate(() => Reflect.get(window, 'testCall'));
  assert.equal((await counts()).enabled, false);
  await button(page, 'End call').click();
  await page.locator('.mentor-call.live').waitFor({ state: 'hidden' });
  assert.deepEqual(await counts(), { opened: 1, closed: 1, stopped: 1, enabled: false });
  const preview = await pop(page, 'Pop out preview');
  const game = preview.frameLocator('iframe.preview-frame');
  await game.getByRole('button', { name: 'Your cell', exact: true }).click();
  await game.locator('.stage-status').filter({ hasText: 'grid[7][3]' }).waitFor();
  await returnPane(preview, 'Return preview to Blockfall');
  await page.frameLocator('iframe.preview-frame').locator('.stage-status').waitFor();
  await page.setViewportSize({ width: 340, height: 720 });
  await button(page, 'Open editor').click();
  await page.locator('.pane-choices').getByText('Brief', { exact: true }).click();
  await page.waitForSelector('.inline-lesson');
  await contained();
  assert.equal((await (await page.request.get(root + '/api/curriculum')).json()).lastVisited, drill.slice(7));
  console.log('Shared trace, mentor draft, context switch, detached call and compact workbench passed.');
}

async function unloadWarnings(page: Page, root: string) {
  // Check the browser event without actually throwing away the work.
  const warns = () =>
    page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })));
  const active = async (wanted: boolean) =>
    page.waitForFunction(
      (expected) => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })) === expected,
      wanted,
    );
  await page.setViewportSize({ width: 1240, height: 720 });
  await page.goto(root + '/learn/m01/l1-the-grid');
  await button(page, 'One row').click();
  assert.equal(await warns(), false);
  await button(page, 'Step through').first().click();
  await page.locator('.trace-player').waitFor();
  await active(true);
  await button(page, 'Close trace').click();
  await active(false);
  await page.keyboard.press('Control+Shift+m');
  const box = page.locator('.mentor-input textarea');
  await box.fill('Unsent question');
  await active(true);
  await button(page, 'Minimize mentor').click();
  assert.equal(await warns(), true);
  await page.locator('.topbar .brand').click();
  await page.locator('.home').waitFor();
  await page.getByLabel('App settings').click();
  await page.locator('.runs-row').click();
  await page.locator('#run-name').fill('Cancelled attempt');
  const question = page.waitForEvent('dialog');
  const create = button(page, 'Start fresh').click();
  const confirm = await question;
  assert.match(confirm.message(), /Unsent mentor questions/);
  await confirm.dismiss();
  await create;
  await button(page, 'Close learning runs').click();
  await page.keyboard.press('Control+Shift+m');
  await button(page, 'Find another lesson or drill').click();
  await page.locator('.outline-drawer input').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('.mentor-topic').filter({ hasText: 'Unsent question' }).click();
  await page.waitForURL(root + '/learn/m01/l1-the-grid?run=main');
  assert.equal(await box.inputValue(), 'Unsent question');
  await box.fill('');
  await active(false);
  await button(page, 'Talk').click();
  await page.locator('.mentor-call.live').waitFor();
  await active(true);
  await box.fill('A question for after the call');
  await page.route(
    '**/api/mentor/status*',
    (route) => route.fulfill({ contentType: 'application/json', body: '{"providers":' }),
    { times: 1 },
  );
  await button(page, 'End').click();
  const retry = page.locator('.mentor-panel').getByRole('button', { name: 'Retry', exact: true });
  await retry.waitFor();
  assert.equal(await box.inputValue(), 'A question for after the call');
  await retry.click();
  await retry.waitFor({ state: 'hidden' });
  assert.equal(await box.inputValue(), 'A question for after the call');
  await page.route(
    '**/api/mentor/chat*',
    (route) =>
      route.fulfill({
        contentType: 'text/event-stream',
        body: 'data: {"type":"text","delta":"A partial answer"}\n\n',
      }),
    { times: 1 },
  );
  await box.press('Enter');
  const reply = page.locator('.mentor-msg.assistant').last();
  await reply.getByText(/reply was interrupted/).waitFor();
  assert.ok((await reply.innerText()).includes('A partial answer'));
  await page.route(
    '**/api/mentor/thread*',
    (route) =>
      route.fulfill({
        contentType: 'application/json',
        body: '{"ok":',
      }),
    { times: 1 },
  );
  page.once('dialog', (d) => d.accept());
  await button(page, 'New conversation').click();
  await page.locator('.mentor-notice').filter({ hasText: 'Could not confirm the reset' }).waitFor();
  assert.ok((await reply.innerText()).includes('A partial answer'));
  console.log('Kept a draft after a broken status response and a partial answer after a failed reset.');
  await active(false);
  await page.goto(root);
  await page.locator('.home').waitFor();
  assert.equal(await page.locator('.tutor-window').isVisible(), false);
  await page.keyboard.press('Control+Shift+m');
  await page.locator('.tutor-window').waitFor();
  await page.locator('.mentor-topic').filter({ hasText: 'The grid, and drawing it' }).first().waitFor();
  await page.getByLabel('App settings').click();
  await page.locator('.runs-row').click();
  await button(page, 'Close learning runs').click();
  assert.equal(await page.locator('.tutor-window').isVisible(), true);
  await page.goto(root + drill);
  await page.locator('.tutor-window').waitFor();
  await button(page, 'Editor tools').click();
  // At 720p the right side of this menu and the mentor overlap.
  const wrap = page.locator('.drill-menu button').filter({ hasText: 'Wrap long lines' });
  const right = (await wrap.boundingBox())!.width - 8;
  await wrap.click({ position: { x: right, y: 12 } });
  await button(page, 'Editor tools').click();
  await wrap.click();
  await button(page, 'Minimize mentor').click();
  await page.locator('.cm-content').click();
  assert.equal(await warns(), false, 'Opening a saved drill should not trap the window');
  await page.keyboard.insertText('/* check pending edits */');
  await active(true);
  await active(false);
  console.log('Quiet reading, guarded work, a clear library and settings above the open mentor.');
}

async function newRun(page: Page, root: string) {
  const other = await page.context().newPage();
  await other.goto(root + drill);
  await other.waitForSelector('.cm-content');
  await page.setViewportSize({ width: 1240, height: 720 });
  await page.goto(root);
  await page.getByLabel('App settings').click();
  await page.locator('.runs-row').click();
  await page.locator('#run-name').fill('Second pass');
  // Finish the new run’s warm-up request before intentionally navigating away.
  const loaded = page.waitForResponse((r) => /\/api\/review\?run=[a-f0-9-]{36}/.test(r.url()));
  await button(page, 'Start fresh').click();
  await page.waitForURL(/\?run=[a-f0-9-]{36}/);
  const id = new URL(page.url()).searchParams.get('run')!;
  await page.locator('.home').waitFor();
  assert.ok((await loaded).ok());
  const data = async (path: string) => (await page.request.get(root + path)).json();
  assert.equal((await data('/api/curriculum?run=' + id)).lastVisited, undefined);
  await page.goto(root + drill);
  const cm = page.locator('.cm-content');
  await cm.click();
  await page.keyboard.press('Control+End');
  const saved = page.waitForResponse(
    (r) => r.url().includes('/save?run=' + id) && r.request().postData()?.includes(id) === true,
  );
  await page.keyboard.press('Enter');
  await page.keyboard.insertText('// in ' + id);
  await page.keyboard.press('Control+s');
  assert.equal((await saved).status(), 200);
  await page.reload();
  await other.reload();
  assert.ok((await cm.innerText()).includes(id));
  assert.ok(!(await other.locator('.cm-content').innerText()).includes(id));
  // The two tabs disagree on the preferred run. Copy links in both directions.
  const drillLink = async (source: Page, run: string) => {
    assert.equal(new URL(source.url()).searchParams.get('run'), run);
    await source.locator('.topbar .brand').click();
    const link = source.locator('.home a[href^="' + drill + '"]').first();
    const href = new URL((await link.getAttribute('href'))!, root);
    assert.equal(href.searchParams.get('run'), run);
    return href.href;
  };
  const main = await drillLink(other, 'main');
  const named = await drillLink(page, id);
  const copy = await page.context().newPage();
  for (const url of [main, named, main]) {
    await copy.goto(url);
    assert.equal((await copy.locator('.cm-content').innerText()).includes(id), url === named);
  }
  await copy.close();
  await other.close();
  console.log('Saved a fresh run and opened copied links from both runs without crossing their files.');
}

/** Pin a working gravity loop. Then change only the time multiplier, using
 * CodeMirror. The two wells should diverge on the same tape after a rebuild. */
async function compare(page: Page, root: string) {
  const course = loadCurriculum();
  const first = course.workspaces.get('blockfall')!.slice(0, 3);
  for (const step of first) {
    const result = await page.request.post(root + '/api/items/' + step.key + '/submit', {
      data: { files: step.solution },
    });
    assert.ok((await result.json()).ok, step.key);
  }
  await page.goto(root + '/learn/' + first[2].key + '?run=main');
  await button(page, 'Open frame lab').click();
  await button(page, 'Pin A').click();
  await page
    .frameLocator('.film-views iframe')
    .nth(1)
    .getByRole('button', { name: 'Fast', exact: true })
    .click();
  const status = (target: Page, n: number) =>
    target.frameLocator('.film-views iframe').nth(n).locator('.stage-status');
  for (let i = 0; i < 9; i++) await button(page, 'Next frame').click();
  const base = await status(page, 0).textContent();
  assert.match(base ?? '', /\/ 100/);
  assert.equal(await status(page, 1).textContent(), base);
  await page.locator('.file-tab').getByText('game.js', { exact: true }).click();
  await page.locator('.cm-line').filter({ hasText: 'game.dropTimer += dt;' }).click();
  await page.keyboard.press('End');
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowLeft');
  await page.keyboard.type('2 * ');
  await page.waitForFunction((before) => {
    const boards = document.querySelectorAll<HTMLIFrameElement>('.film-views iframe');
    const b = boards[1]?.contentDocument?.querySelector('.stage-status')?.textContent;
    return (
      document.querySelector('.film-views')?.getAttribute('data-frame') === '10' &&
      b?.includes('/ 100') &&
      b !== before
    );
  }, base);
  assert.equal(await status(page, 0).textContent(), base);
  const changed = await status(page, 1).textContent();
  await button(page, 'Inspect').click();
  const watch = page.getByLabel('Watch game field');
  assert.equal(await watch.inputValue(), 'piece.row');
  await button(page, 'Jump to first difference in this field').click();
  await page.locator('.film-views[data-frame="3"]').waitFor();
  assert.match((await page.locator('.frame-inspector').getAttribute('data-reading')) ?? '', /A 0 .*B 1/);
  await button(page, 'Jump to earliest difference across all fields').click();
  await page.locator('.film-views[data-frame="1"]').waitFor();
  assert.equal(await watch.inputValue(), 'dropTimer');
  await watch.selectOption('piece.row');
  await button(page, 'Next field change').click();
  await page.locator('.film-views[data-frame="3"]').waitFor();
  await button(page, 'Inputs').click();
  await button(page, 'Save inputs').click();
  await button(page, 'Load inputs').waitFor();
  await page.getByLabel('Seek to frame').fill('10');
  await page.locator('.film-views[data-frame="10"]').waitFor();
  const film = await pop(page, 'Pop out preview');
  await film.locator('.film-views[data-frame="10"] iframe').nth(1).waitFor({ state: 'attached' });
  await button(film, 'Next frame').click();
  await film.getByLabel('Seek to frame').fill('5');
  await film.locator('.film-views[data-frame="5"]').waitFor();
  await button(film, 'Try a move').click();
  await film.locator('.move-lab[open]').waitFor();
  await film.getByLabel('Elapsed time').selectOption('435');
  await button(film, 'Trace move').click();
  await film.locator('.trace-status').waitFor();
  await film.keyboard.press('End');
  await film.locator('.trace-log pre').filter({ hasText: 'Timer' }).waitFor();
  await film.keyboard.press('Escape');
  await film.locator('.trace-player').waitFor({ state: 'hidden' });
  await button(film, 'Back to frame lab').click();
  assert.equal(await film.locator('.film-views').getAttribute('data-frame'), '5');
  await returnPane(film, 'Return preview to Blockfall');
  await button(page, 'Replay inputs').click();
  await page.locator('.frame-lab[data-live=false] .film-views[data-frame="11"]').waitFor();
  await page.getByLabel('Seek to frame').fill('10');
  await page.locator('.film-views[data-frame="10"]').waitFor();
  assert.equal(await status(page, 0).textContent(), base);
  assert.equal(await status(page, 1).textContent(), changed);
  console.log('Pinned a build, changed gravity, rewound on another display and reproduced both readings.');
  await button(page, 'Leave frame lab').click();
  await page.getByRole('button', { name: /Code versions/ }).click();
  const panel = page.getByRole('dialog', { name: 'Code versions' });
  await panel.locator('[data-edit="old"]').filter({ hasText: 'game.dropTimer += dt;' }).waitFor();
  await panel.locator('[data-edit="new"]').filter({ hasText: 'game.dropTimer += 2 * dt;' }).waitFor();
  await button(page, 'Compare in motion').click();
  await button(page, 'Inspect').click();
  await button(page, 'Inputs').click();
  await button(page, 'Load inputs').click();
  await panel.locator('.film-views[data-frame="10"]').waitFor();
  await button(page, 'Delete saved inputs').click();
  await button(page, 'Yes').click();
  await button(page, 'Load inputs').waitFor({ state: 'hidden' });
  console.log(
    'Saw the first timer difference on frame 1, movement on frame 3 and reused inputs across sessions.',
  );
  assert.equal(await status(page, 0).textContent(), base);
  assert.equal(await status(page, 1).textContent(), changed);
  await panel.getByRole('button', { name: 'Code', exact: true }).click();
  await panel.getByPlaceholder('Name this version').fill('Double gravity');
  await button(page, 'Save').click();
  await panel.getByText('No changes', { exact: true }).waitFor();
  await button(page, 'Close versions').click();
  const cm = page.locator('.cm-content');
  await button(page, 'Project files').click();
  await page.locator('.file-options button').filter({ hasText: 'render.js' }).first().click();
  await cm.click();
  await page.keyboard.press('Control+End');
  await page.keyboard.press('Enter');
  await page.keyboard.insertText('// custom paint');
  await page.getByRole('button', { name: /Code versions/ }).click();
  await panel.locator('.version-list button').filter({ hasText: 'Last passing' }).click();
  await panel.getByLabel('Changed files').selectOption({ label: 'src/game.js' });
  await button(page, 'Restore file').click();
  await button(page, 'Apply restore').click();
  await panel.waitFor({ state: 'hidden' });
  assert.ok((await cm.innerText()).includes('game.dropTimer += dt;'));
  await page.locator('.file-tab').getByText('render.js', { exact: true }).click();
  assert.ok((await cm.innerText()).includes('// custom paint'));
  await page.setViewportSize({ width: 352, height: 640 });
  await button(page, 'Code').click();
  await button(page, 'Editor tools').click();
  await button(page, 'Versions').click();
  await panel.locator('[data-edit="old"]').filter({ hasText: 'game.dropTimer += 2 * dt;' }).waitFor();
  assert.ok(await panel.evaluate((node) => node.scrollWidth <= node.clientWidth));
  await button(page, 'Restore file').click();
  await button(page, 'Apply restore').click();
  await panel.waitFor({ state: 'hidden' });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.reload();
  await page.locator('.file-tab').getByText('game.js', { exact: true }).click();
  assert.ok((await cm.innerText()).includes('game.dropTimer += 2 * dt;'));
  const result = await (await page.request.get(root + '/api/items/' + first[2].key)).json();
  assert.equal(result.status, 'passed');
  assert.equal(result.attempts, 1);
  assert.ok(result.files['src/render.js'].includes('// custom paint'));
  const versions = await (await page.request.get(root + '/api/items/' + first[2].key + '/versions')).json();
  assert.deepEqual(
    versions.map((v: { kind: string }) => v.kind),
    ['backup', 'named', 'passed'],
  );
  assert.ok(!versions.some((v: { files: object }) => Object.hasOwn(v.files, 'preview.js')));
  console.log(
    'Restored a single file, compared saved builds and brought back the previous edit from a phone layout.',
  );
}

async function repair(page: Page, root: string) {
  await page.goto(root + '/learn/m01/bug-missing-time?run=main');
  await page.locator('.cm-content').waitFor();
  await page.locator('.submit-btn').click();
  const firstFailure = page.locator('.test-detail');
  await firstFailure.locator('.check-matrix').waitFor();
  assert.equal(await firstFailure.locator('.check-path').textContent(), 'value[1][1]');
  await button(page, 'Trace example').click();
  await page.getByLabel('Follow in the example').selectOption({ label: 'update' });
  const visits = page.locator('.visit-controls [role=status]');
  assert.equal(await visits.textContent(), '1 / 4');
  await button(page, 'Next visit').click();
  assert.equal(await visits.textContent(), '2 / 4');
  assert.match((await page.locator('.trace-player').getAttribute('data-reading')) ?? '', /dt = 270/);
  await button(page, 'Previous visit').click();
  assert.match((await page.locator('.trace-player').getAttribute('data-reading')) ?? '', /dt = 330/);
  await button(page, 'Close trace').click();
  await button(page, 'update').click();
  await page.locator('.cm-activeLine').filter({ hasText: 'function update(' }).waitFor();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Alt+Enter');
  await visits.waitFor();
  assert.equal(await visits.textContent(), '1 / 4');
  assert.match(await page.locator('.trace-player .line.hl').innerText(), /game\.dropTimer \+= dt/);
  await page.setViewportSize({ width: 320, height: 540 });
  assert.ok(await page.locator('.trace-visits').evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
  await button(page, 'Next visit').click();
  assert.equal(await visits.textContent(), '2 / 4');
  await button(page, 'Stop following this location').click();
  await visits.waitFor({ state: 'hidden' });
  await button(page, 'Close trace').click();
  await page.setViewportSize({ width: 1280, height: 720 });
  console.log('Followed update from a failed test, then revisited the timer statement at phone width.');
  await button(page, 'Trace').click();
  await button(page, 'Pin run').click();
  await button(page, 'Close trace').click();
  await page.locator('.cm-line').filter({ hasText: 'game.dropTimer = 0;' }).click();
  await page.keyboard.press('End');
  await page.keyboard.press('Shift+Home');
  await page.keyboard.insertText('game.dropTimer -= game.dropInterval;');
  await page.locator('.check-stale').waitFor();
  await button(page, 'Trace').click();
  const first = button(page, 'Jump to first recorded difference');
  await first.waitFor();
  const pos = page.getByLabel('Trace position');
  assert.equal(await pos.getAttribute('aria-valuetext'), 'Step 17 of 40');
  await button(page, 'Plot game.dropTimer').click();
  const plot = page.getByRole('group', { name: 'History of game.dropTimer' });
  assert.equal(await plot.locator('.plot-before').textContent(), '0');
  assert.equal(await plot.locator('.plot-after').textContent(), '100');
  assert.match(
    (await page.locator('.trace-player').getAttribute('data-reading')) ?? '',
    /pinned 0 · current 100 · First difference at step 17/,
  );
  await button(page, 'Next value change').click();
  assert.equal(await pos.getAttribute('aria-valuetext'), 'Step 25 of 40');
  await button(page, 'Previous value change').click();
  await button(page, 'Pinned').click();
  assert.equal(await button(page, 'Ask mentor about this step').count(), 0);
  assert.equal(await button(page, 'Open this line in the editor').count(), 0);
  await button(page, 'Current').click();
  await page.setViewportSize({ width: 340, height: 690 });
  assert.ok(await plot.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
  await first.click();
  await button(page, 'Close trace').click();
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.locator('.submit-btn').click();
  await page.locator('.test-row').first().waitFor();
  assert.equal(await page.locator('.test-row.fail').count(), 0);
  console.log('Pinned the bug, repaired it in the editor, plotted both clocks and passed its checks.');
  await button(page, 'Solution').click();
  await button(page, 'Reveal solution').click();
  await button(page, 'Differences').click();
  await button(page, 'Run both').click();
  const compared = button(page, 'Jump to the compared output');
  await compared.getByText('Same recorded prints').waitFor();
  await button(page, 'Close trace').click();
  await page.locator('.cm-line').filter({ hasText: 'game.dropTimer -= game.dropInterval;' }).click();
  await page.keyboard.press('End');
  await page.keyboard.press('Shift+Home');
  await page.keyboard.insertText('game.dropTimer = 0;');
  const changed = page.locator('.solution-review [data-edit=new]').filter({ hasText: 'game.dropTimer = 0;' });
  await changed.getByRole('button').click();
  await page.locator('.cm-activeLine').filter({ hasText: 'game.dropTimer = 0;' }).waitFor();
  await button(page, 'Run both').click();
  await compared.getByText('Print 1').waitFor();
  const printed = page.locator('.trace-log pre');
  const before = await printed.innerText();
  await page.locator('.sample-outcome').getByRole('button', { name: 'Reference', exact: true }).click();
  assert.notEqual(await printed.innerText(), before);
  await button(page, 'Yours').click();
  assert.equal(await printed.innerText(), before);
  await button(page, 'Edit example').click();
  await page.locator('#trace-edit').fill('console.log(3+5)');
  await button(page, 'Run').click();
  await compared.getByText('Same recorded prints').waitFor();
  assert.equal(await printed.innerText(), '8');
  await button(page, 'Close trace').click();
  await page.locator('.cm-activeLine').filter({ hasText: 'game.dropTimer = 0;' }).waitFor();
  console.log(
    'Compared the revealed reference with a live edit, changed the shared input and kept the file intact.',
  );
}
async function lookup(page: Page, root: string) {
  await page.goto(root + drill + '?run=main');
  await page.locator('.file-tab').filter({ hasText: 'render.js' }).click();
  await page.locator('.cm-line').filter({ hasText: 'function drawGrid(' }).click();
  await page.keyboard.press('Home');
  for (let n = 0; n < 18; n++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Control+k');
  const filter = page.getByLabel('Find a lesson or drill');
  await filter.waitFor();
  assert.equal(await filter.inputValue(), 'drawGrid');
  await filter.press('Enter');
  const heading = (p: Page, name: string) =>
    p.locator('.prose > h2[data-found]:visible').filter({ hasText: name });
  await heading(page, 'Painting the whole grid').waitFor();
  const reader = await pop(page, 'Pop out brief');
  await reader.locator('.inline-lesson').waitFor();
  await button(page, 'Search courses').click();
  await filter.fill('BFS');
  await filter.press('Enter');
  await heading(reader, 'Search positions one button at a time').waitFor();
  await button(reader, 'Back to current lesson').click();
  await reader
    .locator('.inline-lesson:visible .reading-bar[data-section="Painting the whole grid"]')
    .waitFor();
  assert.equal(new URL(page.url()).pathname, drill);
  await returnPane(reader, 'Return brief to Blockfall');
  await button(page, 'Search courses').click();
  await filter.fill('B2B');
  await page.locator('.search-entry a.icon-btn').first().click();
  await page.waitForURL(/m08\/l20-.*#section-2/);
  await page.reload();
  await heading(page, 'Back-to-back').waitFor();
  assert.equal(new URL(page.url()).hash, '#section-2');
  console.log(
    'Looked up a symbol, read another chapter in the detached brief and reopened a section by URL.',
  );
}

async function drawing(page: Page, root: string) {
  await page.goto(root + '/learn/m01/l1-the-grid?run=main');
  await page
    .locator('.codeblock')
    .filter({ hasText: 'querySelector' })
    .first()
    .getByText('Step through')
    .click();
  const canvas = page.locator('.paint-trace canvas');
  const colour = async (x: number, y: number) =>
    canvas.evaluate(
      (e, [x, y]) => Array.from((e as HTMLCanvasElement).getContext('2d')!.getImageData(x, y, 1, 1).data),
      [x, y],
    );
  await button(page, 'Next drawing call').click();
  await button(page, 'Next drawing call').click();
  const blue = [90, 169, 230, 255],
    orange = [242, 166, 90, 255];
  assert.deepEqual(await colour(70, 40), blue);
  assert.deepEqual(await colour(100, 40), orange);
  const box = await canvas.boundingBox();
  assert.ok(box);
  await canvas.click({ position: { x: box.width / 4, y: box.height * 0.3 } });
  await page.waitForFunction(() =>
    document.querySelector('.paint-trace canvas')?.getAttribute('aria-label')?.endsWith('1 command'),
  );
  assert.deepEqual(await colour(100, 40), [0, 0, 0, 0]);
  await button(page, 'Pin run').click();
  await button(page, 'Edit example').click();
  const edit = page.locator('#trace-edit');
  await edit.fill((await edit.inputValue()).replace('90,', '60,'));
  await button(page, 'Run').click();
  const first = button(page, 'Jump to first recorded difference');
  await first.waitFor();
  assert.equal(await first.getAttribute('title'), 'First change in Canvas call 2 · x · 90 → 60');
  assert.deepEqual(await colour(70, 40), orange);
  await button(page, 'Pinned').click();
  assert.deepEqual(await colour(70, 40), blue);
  await button(page, 'Close trace').click();
  console.log('Followed a painted pixel to its source, changed x and compared the actual pixels.');
}

async function bookmarks(page: Page, root: string) {
  const run = await (
    await page.request.post(root + '/api/learning-runs', { data: { name: 'Reading' } })
  ).json();
  const suffix = '?run=' + run.id;
  const heading = (name: string, p = page) => p.locator('.reading-bar:visible[data-section="' + name + '"]');
  const first = '/learn/m01/l1-the-grid';
  await page.setViewportSize({ width: 1230, height: 720 });
  await page.goto(root + first + suffix);
  await page.getByLabel('Jump to a section').selectOption({ label: 'The canvas' });
  await heading('The canvas').waitFor();
  await button(page, 'Save this section').click();
  await button(page, 'Saved sections').click();
  await page.locator('.search-entry').filter({ hasText: 'The canvas' }).waitFor();
  await page.reload();
  await heading('The canvas').waitFor();
  await page.setViewportSize({ width: 352, height: 710 });
  await page.waitForFunction(() => {
    const el = [...document.querySelectorAll('.lesson-page h2')].find((h) => h.textContent === 'The canvas');
    return !!el && el.getBoundingClientRect().top >= 80 && el.getBoundingClientRect().top < 160;
  });
  const pane = page.locator('.codeblock').filter({ hasText: 'querySelector' }).first();
  const wrap = pane.getByRole('button', { name: 'Wrap example lines' });
  const overflow = () => pane.locator('pre').evaluate((e) => e.scrollWidth > e.clientWidth + 1);
  assert.equal(await overflow(), false);
  await wrap.click();
  assert.equal(await overflow(), true);
  await wrap.click();
  await page.setViewportSize({ width: 1210, height: 718 });
  // The outline must accept a bookmark before the editor or its files arrive.
  let release!: () => void;
  const pause = new Promise<void>((resolve) => {
    release = resolve;
  });
  const files = (url: URL) => url.pathname === '/api/items/' + drill.slice(7);
  await page.route(
    files,
    async (route) => {
      await pause;
      await route.continue();
    },
    { times: 1 },
  );
  try {
    await Promise.all([
      page.waitForRequest((req) => files(new URL(req.url()))),
      page.goto(root + drill + suffix),
    ]);
    await button(page, 'Search courses').click();
    await button(page, 'Saved sections').click();
    await page.locator('.search-entry a').first().click();
    assert.equal(new URL(page.url()).pathname, drill);
    assert.equal(await page.locator('.cm-content').count(), 0);
  } finally {
    release();
  }
  await heading('The canvas').waitFor();
  const child = await pop(page, 'Pop out brief');
  await heading('The canvas', child).waitFor();
  await button(child, 'Save this section').click();
  await returnPane(child, 'Return brief to Blockfall');
  await button(page, 'Search courses').click();
  assert.equal(await button(page, 'Saved sections').count(), 0);
  await page.keyboard.press('Escape');
  await page.goto(root + first + suffix + '#section-2');
  await heading('A grid is an array of rows').waitFor();
  console.log(
    'Resumed at a paragraph after reload, kept it in view at phone width and opened a bookmark in a drill.',
  );
}

async function project(page: Page, root: string) {
  await page.goto(root + drill + '?run=main');
  const editor = page.locator('.cm-content[aria-label="src/grid.js"]');
  await editor.click();
  await page.keyboard.press('Control+End');
  const sample = '// follow [row] and $column';
  await page.keyboard.press('Enter');
  await page.keyboard.insertText(sample);
  await page.keyboard.press('Control+Shift+f');
  const text = page.getByLabel('Find text across files');
  await text.fill('[row] and $column');
  await text.press('Enter');
  await page.waitForFunction(() => window.getSelection()?.toString() === '[row] and $column');
  await page.keyboard.press('Control+p');
  const modal = page.getByRole('dialog', { name: 'Project files' });
  await modal.getByRole('button', { name: 'Imports' }).click();
  await modal.locator('.import-route strong').getByText('src/grid.js').waitFor();
  await modal.locator('.project-edge button:last-child').first().click();
  const source = page.getByRole('textbox', { name: 'preview.js', exact: true });
  await source.waitFor();
  assert.equal(await source.getAttribute('aria-readonly'), 'true');
  assert.equal(await source.getAttribute('tabindex'), '0');
  await source.focus();
  assert.ok(await source.evaluate((el) => el === el.ownerDocument.activeElement));
  await page.keyboard.press('Control+End');
  await page.waitForFunction(() => document.querySelector('.cm-scroller')!.scrollTop > 0);
  await button(page, 'Back to previous location').click();
  await editor.waitFor();
  await page.waitForFunction(() => window.getSelection()?.toString() === '[row] and $column');
  await page.keyboard.press('Control+p');
  await page.getByLabel('Find a project file').fill('src/render.js:3');
  await page.keyboard.press('Enter');
  await page.locator('.cm-content[aria-label="src/render.js"]').waitFor();
  console.log('Searched live text, followed a static import, recovered the selection and jumped by line.');
}

async function chooseCourse(page: Page, root: string) {
  await page.goto(root + '/course/1');
  const map = page.getByRole('dialog', { name: 'Course map' });
  for (const [width, height, destination] of [
    [1240, 720, 'Game feel studio'],
    [1120, 770, 'Replay & Training Lab'],
    [320, 612, 'Build Echo Vault'],
    [320, 612, 'Multiplayer lab'],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.getByRole('button', { name: /Course map/ }).click();
    const nodes = map.locator('.route-stop');
    assert.equal(await nodes.count(), 7);
    assert.equal(await map.locator('.route-bonus').count(), 1);
    await map.getByTitle(destination, { exact: true }).click();
    await map.getByRole('heading', { name: destination }).waitFor();
    assert.ok(await nodes.evaluateAll((list) => list.every((n) => n.scrollWidth <= n.clientWidth + 1)));
    await map.getByRole('link', { name: 'View course' }).click();
    await map.waitFor({ state: 'hidden' });
    await page.locator('.course-cover h2').filter({ hasText: destination }).waitFor();
  }
  await page.setViewportSize({ width: 1240, height: 720 });
  console.log('Explored the seven main projects and the bonus and changed courses at desktop and phone widths.');
}

async function calls(page: Page, root: string) {
  await page.goto(root + '/learn/m35/l20-who-signed');
  await button(page, 'Step through').first().click();
  await button(page, 'Calls').click();
  const active = page.locator('.call-band[aria-current=step]');
  const next = button(page, 'Next step in this call');
  await page.locator('.call-band').filter({ hasText: 'claim #1' }).click();
  await next.click();
  await next.click();
  assert.match(await page.locator('.trace-status').innerText(), /Waiting at await/);
  assert.equal(await next.innerText(), 'Resume');
  const pos = page.getByLabel('Trace position');
  const pause = Number(await pos.inputValue());
  await next.click();
  assert.ok(Number(await pos.inputValue()) > pause + 1);
  assert.equal(await active.innerText(), 'claim #1');
  assert.match(await page.locator('.trace-status').innerText(), /Resumed after await/);
  await page.setViewportSize({ width: 320, height: 480 });
  await button(page, 'Previous step in this call').click();
  assert.equal(Number(await pos.inputValue()), pause);
  assert.ok(
    await page
      .locator('.trace-box')
      .evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1),
  );
  await page.locator('.call-band').filter({ hasText: 'claim #2' }).click();
  assert.equal(await active.innerText(), 'claim #2');
  await button(page, 'Close trace').click();
  await page.setViewportSize({ width: 1260, height: 744 });
  console.log('Followed one async claim past its wait and back while another was running.');
}

async function drillSteps(page: Page, root: string) {
  await page.goto(root + drill + '?run=main');
  await page.locator('.cm-content').waitFor();
  const toggle = page.locator('.part-current');
  if (!(await toggle.isVisible())) await button(page, 'Brief').click();
  const instructions = page.getByRole('region', { name: 'Brief', exact: true });
  assert.equal(await instructions.getAttribute('tabindex'), '0');
  await instructions.focus();
  await page.keyboard.press('PageDown');
  await page.waitForFunction(() => document.querySelector('.task-scroll')!.scrollTop > 0);
  await page.keyboard.press('Home');
  await page.waitForFunction(() => document.querySelector('.task-scroll')!.scrollTop === 0);
  await toggle.click();
  await page
    .locator('.part-list')
    .getByRole('button', { name: /Paint a single cell/ })
    .click();
  const selection = (fn: string) =>
    page
      .locator('.cm-activeLine')
      .filter({ hasText: 'function ' + fn + '(' })
      .waitFor();
  await selection('drawCell');
  await page.getByLabel('Done · Paint a single cell').check();
  await page.keyboard.press('Control+.');
  await selection('drawGrid');
  await page.reload();
  await selection('drawGrid');
  assert.match(await toggle.innerText(), /1\/3/);
  await page.waitForFunction(() => {
    const bar = document.querySelector('.part-bar')!;
    const heading = document.querySelectorAll('.task-scroll .prose>h3')[2];
    const gap = heading?.getBoundingClientRect().top - bar.getBoundingClientRect().bottom;
    return gap >= 0 && gap < 180;
  });
  await page.setViewportSize({ width: 335, height: 570 });
  if (!(await toggle.isVisible())) await button(page, 'Brief').click();
  await toggle.click();
  assert.ok(await page.getByLabel('Done · Paint a single cell').isChecked());
  await page
    .locator('.part-list')
    .getByRole('button', { name: /Build an empty grid/ })
    .click();
  await button(page, 'Open editor').click();
  await selection('createGrid');
  await page.setViewportSize({ width: 1260, height: 744 });
  console.log(
    'Jumped from the brief to editable code, restored the selected line and checks, and changed files on a phone.',
  );
}

async function personalExamples(page: Page, root: string) {
  await page.goto(root + drill + '?run=main');
  const open = async () => {
    await page.locator('.cm-content').waitFor();
    await button(page, 'Trace').click();
    await button(page, 'Edit example').click();
  };
  await open();
  const original = await page.locator('#trace-edit').inputValue();
  const saved = `const cost=200;
let timer=435;
if(timer>=cost)timer-=cost;
console.assert(timer===35,'Lost time',timer);
console.log('After the check');`;
  await page.locator('#trace-edit').fill(saved);
  await button(page, 'My examples').click();
  await page.getByLabel('Example name').fill('Slow frame');
  await button(page, 'Save copy').click();
  await button(page, 'Load').waitFor();
  await button(page, 'Close trace').click();
  await page.reload();
  await open();
  assert.equal(await page.locator('#trace-edit').inputValue(), original);
  await button(page, 'My examples').click();
  await button(page, 'Load').click();
  assert.equal(await page.locator('#trace-edit').inputValue(), saved);
  await button(page, 'Undo load').click();
  assert.equal(await page.locator('#trace-edit').inputValue(), original);
  await button(page, 'My examples').click();
  let called = 0;
  await page.route('**/api/trace*', (route) => {
    called++;
    return route.continue();
  });
  try {
    await button(page, 'Run all').click();
    await button(page, 'Find failure').click();
    await page.locator('.trace-status').filter({ hasText: 'Line 4 · Assertion failed' }).waitFor();
    assert.equal(await page.locator('.case-label').innerText(), 'Lost time 235');
    assert.equal(await page.locator('.trace-log').count(), 0);
    assert.equal(called, 1);
    await button(page, 'Edit example').click();
    await page.locator('#trace-edit').fill(saved.replace('if(', 'while('));
    await button(page, 'My examples').click();
    await button(page, 'Replace').click();
    await button(page, 'Yes, replace').click();
    await button(page, 'Run all').click();
    await page.locator('.example-head [data-state=pass]').waitFor();
    assert.equal(called, 2);
    await button(page, 'Close trace').click();
  } finally {
    await page.unroute('**/api/trace*');
  }
  console.log('Saved a failing check, reloaded it, inspected the precise recording and repaired the case.');
}

async function inspectCells(page: Page, root: string) {
  await page.goto(root + '/learn/m01/l1-the-grid?run=main');
  const pixel = () =>
    page.locator('.redraw-board canvas').evaluate((c) => {
      const ctx = (c as HTMLCanvasElement).getContext('2d')!;
      return Array.from(ctx.getImageData(225, 135, 1, 1).data);
    });
  const orange = [242, 166, 90, 255];
  assert.deepEqual(await pixel(), orange);
  await button(page, 'One row').click();
  assert.deepEqual(await pixel(), orange);
  await button(page, 'One row').click();
  assert.notDeepEqual(await pixel(), orange);
  await button(page, 'Grid [1][2] · empty').click();
  await button(page, 'Redraw').click();
  await page.locator('.lab-result').filter({ hasText: 'The grid decided' }).waitFor();
  assert.deepEqual(await pixel(), orange);
  const pixelGrid = page.locator('.viz').filter({ hasText: 'measured in pixels' });
  const raw = pixelGrid.locator('.probe-layer>rect');
  const box = (await raw.boundingBox())!;
  await raw.click({ position: { x: box.width / 2, y: box.height / 2 } });
  const toggle = pixelGrid.locator('.probe-toggle');
  assert.match(await pixelGrid.innerText(), /x 60 · y 30 px/);
  await toggle.press('ArrowLeft');
  assert.match(await pixelGrid.innerText(), /x 30 · y 30 px/);
  await toggle.press('Escape');
  await page.goto(root + '/learn/m03/l7b-kick-tables?run=main');
  const graphic = page.locator('.viz').filter({ hasText: 'A T turning from facing 0 to facing 3' });
  const overlay = graphic.locator('.probe-layer>rect');
  const size = (await overlay.boundingBox())!;
  await overlay.click({ position: { x: (size.width * 3.5) / 8, y: (size.height * 3.5) / 6 } });
  await graphic.getByRole('button', { name: 'Step 2 · T', exact: true }).click();
  assert.equal(await graphic.locator('.stepper .count').innerText(), '2 / 6');
  assert.match(
    (await graphic.locator('.cell-probe').getAttribute('data-probe')) ?? '',
    /Row 3 · col 3.*Step 1 S · Step 2 T/,
  );
  console.log(
    'Verified a redraw against canvas pixels, followed one cell through a kick and checked its coordinates.',
  );
}

async function soundLab(page: Page, root: string) {
  await page.goto(root + '/learn/m19/l11-melody?run=main');
  const lab = page.locator('.lab:has(.audio-roll)');
  const result = lab.locator('.lab-result');
  await lab.getByLabel('Spacing').press('Home');
  await lab.getByRole('button', { name: 'Note 1 · 330 Hz at 24 ms' }).click();
  assert.match(await result.innerText(), /6 running at 30 ms/);
  await lab.getByRole('button', { name: 'Step through' }).click();
  await page.getByLabel('Trace position').waitFor();
  await page.waitForSelector('.trace-player .hl');
  await page.getByLabel('Trace position').press('End');
  await page.locator('.trace-log pre').filter({ hasText: '6 running' }).waitFor();
  await button(page, 'Close trace').click();
  const [sound] = await Promise.all([
    page.waitForEvent('download'),
    lab.getByRole('button', { name: 'Save WAV' }).click(),
  ]);
  assert.equal(sound.suggestedFilename(), 'Blockfall-Perfect.wav');
  assert.equal(await sound.failure(), null);
  await sound.delete();
  await lab.getByLabel('Solo').check();
  assert.match(await result.innerText(), /1 running at 30 ms/);
  await page.goto(root + '/learn/m19/l12-envelopes?run=main');
  await button(page, 'Inspect waveform').click();
  const sample = page.locator('.sample-reading[data-value]');
  const read = async () => Number(await sample.getAttribute('data-value'));
  await sample.waitFor();
  const mode = await sample.getAttribute('data-mode');
  if (await page.evaluate(() => typeof OfflineAudioContext !== 'undefined')) assert.equal(mode, 'audio');
  else assert.equal(mode, 'calculated');
  assert.equal(await sample.getAttribute('data-index'), '2400');
  assert.ok(Math.abs(await read()) < 0.00001);
  await page.locator('.lab').getByLabel('Probe').press('ArrowRight');
  await page.locator('.sample-reading[data-index="2448"]').waitFor();
  const quiet = await read();
  assert.ok(quiet > 0.003 && quiet < 0.006);
  await button(page, 'Straight fall').click();
  await page.waitForFunction(
    () => Number(document.querySelector('.sample-reading')?.getAttribute('data-value')) > 0.012,
  );
  const loud = await read();
  assert.ok(loud > quiet * 3);
  await page.locator('.lab').getByLabel('Probe').press('End');
  assert.ok(Math.abs(await read()) < 0.00001);
  console.log('Counted six simultaneous tones, saved a WAV and measured both envelopes · ' + mode + '.');
}

async function branches(page: Page, root: string) {
  await page.goto(root + '/learn/m11/l6-look-ahead?run=main');
  const puzzle = page.locator('.lab:has(.reply-well)');
  await button(page, 'Show all 17').click();
  assert.equal(await puzzle.locator('[data-best=true]').count(), 3);
  await button(page, 'Across at 2').click();
  await puzzle.locator('.lab-result').filter({ hasText: '-29.25' }).waitFor();
  await puzzle.locator('select').selectOption('1');
  await button(page, 'Score this').click();
  await puzzle.locator('.lab-result').filter({ hasText: '-15.90' }).waitFor();
  assert.equal(await puzzle.locator('.reply-well circle').count(), 1);
  await page.locator('.branch-list button').last().click();
  await page.locator('.branch-picture .matrix[aria-label*="##IIIIL..."]').waitFor();
  await page.goto(root + '/learn/m15/l9-branch-in-time?run=main');
  const tape = page.locator('.cut-tape');
  await tape.getByText('Inspect', { exact: true }).click();
  assert.match(await tape.locator('code').innerText(), /RRR.R.*3/);
  await tape.getByText('Keep prefix', { exact: true }).click();
  assert.equal(await tape.locator('[data-gone=true]').count(), 2);
  await page.getByLabel('Cut after beat').selectOption({ index: 0 });
  await page.getByLabel('Next input').selectOption('L');
  assert.equal(await tape.locator('code').innerText(), "track = 'L' · cursor = 1");
  await page.goto(root + '/learn/m16/l11-design-a-vault?run=main');
  await page.locator('.branch-list button').last().click();
  await page.locator('.branch-picture .vault-tile[data-cell="@"]:nth-child(4)').waitFor();
  await page.locator('.stepper .caption').filter({ hasText: 'A dead end' }).waitFor();
  await page.goto(root + '/learn/m21/l7-proof?run=main');
  const search = page.locator('.lab:has(.proof-layout)');
  const result = search.locator('.lab-result');
  const allowance = search.locator('input[aria-label="Allowance"]');
  await allowance.press('ArrowLeft');
  await button(page, 'Finish').click();
  assert.match((await result.textContent()) ?? '', /Limit · 2 of 2/);
  await button(page, 'Try column 6 first').click();
  await button(page, 'Finish').click();
  assert.match((await result.textContent()) ?? '', /Solved · 2 of 2.*6, then 8/);
  await button(page, 'Drop at column 8').click();
  assert.match((await result.textContent()) ?? '', /Found a finish.*\[8\]/);
  await page.goto(root + '/learn/m21/l8-memory?run=main');
  await allowance.press('Home');
  for (let n = 0; n < 9; n++) await allowance.press('ArrowRight');
  await button(page, 'Search every time').click();
  assert.match((await result.textContent()) ?? '', /Limit · 9 of 9/);
  await button(page, 'Remember failures').click();
  assert.match((await result.textContent()) ?? '', /No route · 9 of 9 · 4 cached/);
  await button(page, 'First hit').click();
  const twin = search.locator('.proof-same .proof-route');
  const gaps = await twin.evaluateAll((nodes) =>
    nodes.map((el) => [...el.querySelectorAll('i')].map((i) => i.dataset.cell).join('')),
  );
  assert.equal(gaps.length, 2);
  assert.equal(gaps[0], gaps[1]);
  assert.notEqual(await twin.nth(0).innerText(), await twin.nth(1).innerText());
  await search.locator('.proof-same button').click();
  assert.match((await result.textContent()) ?? '', /Store this failure/);
  console.log('Changed one drop to beat a budget and followed a cache hit back to its proof.');
  console.log('Compared legal replies, cut a recording at beat zero and followed a dead end in the solver.');
}

async function copyMove(page: Page, root: string) {
  const course = loadCurriculum();
  const turn = course.workspaces.get('blockfall')!.find((item) => item.key.startsWith('m03/d7b-'))!;
  for (const step of course.workspaces.get('blockfall')!.slice(3, turn.step! + 1)) {
    const result = await page.request.post(root + '/api/items/' + step.key + '/submit', {
      data: { files: step.solution },
    });
    const checked = await result.json();
    assert.equal(checked.ok, true, step.key + ' · ' + JSON.stringify(checked).slice(0, 350));
  }
  await page.goto(root + '/learn/' + turn.key + '?run=main');
  const graph = page.locator('.flow-chart');
  await graph.locator('[data-action="tables"]').click();
  await page.locator('.flow-options button').filter({ hasText: 'kicksFor' }).click();
  assert.match((await graph.getAttribute('data-probe')) ?? '', /LONG_TABLE.*kicksFor/);
  await page.locator('.flow-options button').filter({ hasText: 'findKick' }).click();
  await button(page, 'View code').click();
  await page.locator('.cm-activeLine').filter({ hasText: 'function findKick(' }).waitFor();
  await page.locator('.flow-return').getByText('Undo').click();
  await page.locator('.flow-return').getByText('Return to step 1').click();
  assert.equal(await graph.locator('.flow-box').count(), 4);
  console.log('Followed a lookup through the kick table to the actual function, then backed out.');
  await button(page, 'Open frame lab').click();
  await button(page, 'Inspect').click();
  await button(page, 'Try a move').click();
  await button(page, 'Trace move').click();
  await page.locator('.trace-board').waitFor();
  await button(page, 'Pin run').click();
  await button(page, 'Close trace').click();
  const square = page.locator('[data-tile="24"]');
  await square.click();
  assert.equal(await square.getAttribute('aria-pressed'), 'true');
  await button(page, 'Trace move').click();
  await page.locator('.move-outcome .compare-output').filter({ hasText: 'Column 2' }).waitFor();
  await page.keyboard.press('Home');
  await button(page, 'Next position').click();
  assert.match(await page.locator('.trace-board b').innerText(), /Overlap at \[2\]\[4\]/);
  await button(page, 'Close-up').click();
  await page.locator('.trace-board svg[data-closeup=true]').waitFor();
  await button(page, 'Close trace').click();
  await button(page, 'Undo').click();
  assert.equal(await square.getAttribute('aria-pressed'), 'false');
  await square.press('Space');
  assert.equal(await square.getAttribute('aria-pressed'), 'true');
  await button(page, 'Back to frame lab').click();
  await button(page, 'Try a move').click();
  assert.equal(await square.getAttribute('aria-pressed'), 'false');
  await button(page, 'Back to frame lab').click();
  assert.equal(await page.locator('.film-views').getAttribute('data-frame'), '0');
  await button(page, 'Try a move').click();
  await square.click();
  let posted = false;
  page.on('request', (r) => {
    if (r.url().includes('/api/mentor/chat')) posted = true;
  });
  await page.locator('.move-lab').getByRole('button', { name: 'Ask mentor' }).click();
  const question = page.locator('.mentor-input textarea');
  const preview = button(page, 'Preview board · 10 × 20');
  await preview.click();
  const board = page.locator('.mentor-draft[open] .mentor-sketch svg[role=img]');
  await board.waitFor();
  const drawing = (await board.getAttribute('aria-label'))!.split(', ');
  assert.equal(drawing.length, 20);
  assert.equal(drawing[2][4], '#');
  assert.equal(posted, false);
  await button(page, 'Back to draft').click();
  assert.match(await question.inputValue(), /Frame 0 · tryRotate/);
  await button(page, 'Send').click();
  await page.locator('.mentor-msg.user summary').last().click();
  await page.locator('.mentor-my-board .probe-toggle').last().click();
  assert.equal(posted, true);
  assert.equal(await page.locator('.film-views').getAttribute('data-frame'), '0');
  console.log(
    'Traced a wall kick, changed one square, compared the outcomes and kept the original position.',
  );
}

async function reviewSupport(page: Page) {
  const folder = await mkdtemp(join(tmpdir(), 'blockfall-recall-'));
  try {
    const p = emptyProgress();
    const [step] = loadCurriculum().workspaces.get('blockfall')!;
    const then = '2025-01-01T00:00:00.000Z';
    p.items[step.key] = {
      status: 'passed',
      attempts: 1,
      passedAt: then,
      solutionRevealed: true,
      hintsShown: 0,
    };
    p.lessons[step.needs[0]] = { doneAt: then };
    await writeFile(join(folder, 'progress.json'), JSON.stringify(p));
    await withTestServer(async (root) => {
      const requests: { itemKey: string; message: string; activity?: LearnerView }[] = [];
      const listen = (req: import('playwright').Request) => {
        if (req.url().startsWith(root + '/api/mentor/chat')) requests.push(req.postDataJSON());
      };
      page.on('request', listen);
      await page.goto(root + '/?run=main');
      const warmup = page.locator('.review-warmup');
      await warmup.getByRole('button', { name: 'Start', exact: true }).click();
      await warmup.getByText('The top-right corner', { exact: true }).click();
      await warmup.getByRole('button', { name: 'Ask mentor' }).click();
      const input = page.locator('.mentor-input textarea');
      await input.waitFor();
      assert.match(await input.inputValue(), /top-right corner/);
      await button(page, 'Send').click();
      await page.locator('.mentor-msg.assistant').last().waitFor();
      await button(page, 'Minimize mentor').click();
      await warmup.getByRole('button', { name: 'Next', exact: true }).click();
      await warmup.getByRole('link', { name: 'Open the drill' }).click();
      await page.locator('.cm-content').waitFor();
      await button(page, 'Next drill step').click();
      await button(page, 'Editor tools').click();
      await button(page, 'Ask about code').click();
      await input.waitFor();
      assert.doesNotMatch(await input.inputValue(), /top-right corner/);
      await input.fill('Can you check my review attempt?');
      await button(page, 'Send').click();
      await page.locator('.mentor-msg.assistant').last().waitFor();
      await page.waitForFunction(() =>
        document.querySelector('.mentor-msg.assistant')?.textContent?.includes('Trace row'),
      );
      assert.equal(requests[0]?.itemKey, step.needs[0]);
      assert.match(requests[0]?.activity?.choice ?? '', /top-right corner/);
      assert.match(requests[1]?.itemKey, /^recall\/\d+\/m01\/d1-draw-the-well$/);
      assert.equal(requests[1]?.activity?.key, requests[1].itemKey);
      assert.equal(requests[1]?.activity?.file, 'src/grid.js');
      assert.match(requests[1]?.activity?.section ?? '', /empty grid/);
      page.off('request', listen);
      await button(page, 'Minimize mentor').click();
      await button(page, 'Submit').click();
      await page.locator('.review-warmup').waitFor({ state: 'hidden' });
      await page.getByText(/Practise here as much/).waitFor();
      const original = await (await page.request.get(root + '/api/items/' + step.key)).json();
      assert.equal(original.attempts, 1);
      assert.equal(original.status, 'passed');
      assert.ok(original.solutionRevealed);
      console.log(
        'Asked about a warm-up and a review in different threads. The first project kept its grade.',
      );
      await page.goto('about:blank');
    }, folder);
  } finally {
    await rm(folder, { recursive: true, force: true, maxRetries: 4 });
  }
}

async function recordings(page: Page, root: string) {
  await page.goto(root + '/learn/m30/l27-rematch?run=main');
  const lab = page.locator('.lab[data-lab="Twenty-four rematches"]');
  const move = (name: string) => lab.getByRole('button', { name, exact: true }).click();
  const turn = lab.getByLabel('Replay turn');
  const revised = lab.locator('.take-board').last();
  await turn.waitFor();
  assert.equal(await turn.inputValue(), '45');
  assert.equal(await revised.locator('svg rect[stroke="#fff"]').count(), 4);
  await move('Before');
  assert.equal(await revised.locator('svg rect[stroke="#fff"]').count(), 0);
  assert.equal(await revised.locator('strong b').textContent(), '0');
  await move('After');
  assert.equal(await revised.locator('strong b').textContent(), '1');
  await move('First split · 11');
  assert.equal(await turn.inputValue(), '11');
  await move('Highlight · 45');
  await revised.getByText('T-spin triple', { exact: true }).waitFor();
  await move('Perfect');
  await move('After');
  await revised.getByText('Perfect clear', { exact: true }).waitFor();
  assert.equal(await revised.locator('rect').count(), 1);
  await page.setViewportSize({ width: 320, height: 556 });
  await move('Speed Demon');
  await lab.getByLabel('Study measure').selectOption({ label: 'Locks' });
  await lab.locator('.seed-picks button[aria-pressed=true]').press('End');
  assert.equal(await turn.inputValue(), '48');
  await revised.getByText('Out', { exact: true }).waitFor();
  assert.equal(await revised.locator('strong b').textContent(), '47');
  await move('Previous turn');
  await move('Play replay');
  await revised.getByText('Out', { exact: true }).waitFor();
  await move('Reset');
  await revised.getByText('T-spin triple', { exact: true }).waitFor();
  assert.ok(await lab.evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
  await page.setViewportSize({ width: 1260, height: 744 });
  console.log('Scrubbed a real triple and an empty board, then replayed an early top-out at phone width.');
}

export async function verifyStudy(page: Page, root: string) {
  await desk(page, root);
  await unloadWarnings(page, root);
  await newRun(page, root);
  await compare(page, root);
  await repair(page, root);
  await lookup(page, root);
  await drawing(page, root);
  await bookmarks(page, root);
  await project(page, root);
  await chooseCourse(page, root);
  await calls(page, root);
  await drillSteps(page, root);
  await personalExamples(page, root);
  await inspectCells(page, root);
  await branches(page, root);
  await recordings(page, root);
  await soundLab(page, root);
  await copyMove(page, root);
  await reviewSupport(page);
}
