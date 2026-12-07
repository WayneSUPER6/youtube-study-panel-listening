'use strict';
// Run with Playwright available through NODE_PATH. Uses a disposable browser
// profile, the unpacked extension, and intercepted local fixtures for YouTube.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const english = 'lesson-english';
const other = 'lesson-other';
const cueText = 'The data center uses a chip foundry.';
const englishTrackLabel = '人工字幕轨 · 英语（美国）';
const fileText = [
  '1', '00:00:01,250 --> 00:00:09,500', 'The data center needs cap x.', '',
  '2', '00:00:03,000 --> 00:00:04,000', 'A second speaker.', '',
  '3', '00:00:10,000 --> 00:00:14,000', 'A vector database can help.'
].join('\r\n');

function videoPage(videoId) {
  const track = (lang, extra = '', kind = '') => ({
    languageCode: lang, name: { simpleText: lang === 'en-US' ? '英语（美国）' : lang }, kind,
    vssId: (kind ? 'a.' : '.') + lang,
    baseUrl: 'https://www.youtube.com/api/timedtext?v=' + videoId + '&lang=' + lang + extra
  });
  const tracks = [track('de', '&tlang=en'), track('fr')];
  if (videoId === english) tracks.push(track('en', '&kind=asr', 'asr'), track('en-US'));
  const response = { videoDetails: { videoId, title: 'Tech fixture' },
    captions: { playerCaptionsTracklistRenderer: { captionTracks: tracks } } };
  return '<!doctype html><meta charset="utf-8"><title>Tech fixture - YouTube</title>' +
    '<style>body{display:flex;margin:0;background:#151515}#movie_player{width:720px;height:490px;position:relative}' +
    '#secondary-inner{width:440px}video{width:100%;height:320px}.ytp-left-controls{position:relative}</style>' +
    '<div id="movie_player"><video class="html5-main-video"></video><div class="ytp-left-controls"></div>' +
    '<div class="ytp-caption-window-container">YouTube CC</div></div><div id="secondary-inner"></div>' +
    '<script>document.querySelector("#movie_player").getPlayerResponse=()=>' + '(' + JSON.stringify(response) + ');</script>';
}

async function run() {
  const context = await chromium.launchPersistentContext('', {
    channel: process.env.STUDY_BROWSER || 'msedge', headless: true, viewport: { width: 1240, height: 760 },
    ignoreDefaultArgs: ['--disable-extensions'],
    args: ['--disable-extensions-except=' + root, '--load-extension=' + root]
  });
  try {
    const external = [];
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.hostname === 'www.youtube.com' && url.pathname === '/watch') {
        return route.fulfill({ contentType: 'text/html; charset=utf-8', body: videoPage(url.searchParams.get('v')) });
      }
      if (url.hostname === 'www.youtube.com' && url.pathname === '/api/timedtext') {
        const text = url.searchParams.has('tlang') ? 'Translated from German.'
          : url.searchParams.has('kind') ? 'An automatic transcript.' : cueText;
        const count = url.searchParams.get('lang') === 'en-US' ? 279 : 1;
        const events = Array.from({ length: count }, (_, index) => ({
          tStartMs: 1000 + index * 4000, dDurationMs: 4000, segs: [{ utf8: text }]
        }));
        return route.fulfill({ json: { events } });
      }
      if (url.protocol === 'chrome-extension:') return route.continue();
      if (url.pathname !== '/favicon.ico') external.push(url.origin + url.pathname);
      return route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    const item = id => page.locator('#yt-study-' + id);
    const rows = page.locator('#yt-study-list .yt-study-cue');
    const waitText = (locator, text) => locator.filter({ hasText: text }).first().waitFor({ state: 'visible' });
    const waitTrackSummary = title => page.getByTitle(title, { exact: true }).waitFor();
    const visit = async videoId => {
      await page.goto('https://www.youtube.com/watch?v=' + videoId);
      await item('toggle').waitFor();
      if (!(await item('panel').isVisible())) await item('toggle').click();
    };
    const download = async button => {
      const ready = page.waitForEvent('download');
      await button.click();
      const file = await ready;
      return fs.readFile(await file.path(), 'utf8');
    };
    const upload = (name, contents) => item('import-file').setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(contents) });
    const phraseDrag = async (text, first, last) => {
      await text.scrollIntoViewIfNeeded();
      await text.hover();
      const words = text.locator('.yt-study-word');
      const a = await words.nth(first).boundingBox();
      const b = await words.nth(last).boundingBox();
      await page.mouse.move(a.x + 0.5, a.y + a.height / 2);
      await page.mouse.down();
      await page.mouse.move(b.x + b.width - 0.5, b.y + b.height / 2, { steps: 8 });
      await page.mouse.up();
      if (!(await item('dict').isVisible())) {
        const state = await page.evaluate(({a, b}) => ({
          selection: getSelection().toString(),
          start: document.elementFromPoint(a.x + 1, a.y + a.height / 2)?.outerHTML.slice(0, 150),
          end: document.elementFromPoint(b.x + b.width - 1, b.y + b.height / 2)?.outerHTML.slice(0, 150)
        }), {a, b});
        throw Error('Phrase selection did not open the dictionary: ' + JSON.stringify(state));
      }
    };

    await visit(english);
    await rows.nth(278).waitFor({ state: 'attached' });
    await waitTrackSummary(englishTrackLabel + ' · 279 句');
    assert.equal(await item('track-count').innerText(), '279 句');
    const sizes = [];
    for (const width of [1240, 980, 390]) {
      await page.setViewportSize({ width, height: 760 });
      const size = await page.evaluate(() => {
        const list = document.querySelector('#yt-study-list');
        const area = list.getBoundingClientRect();
        const status = document.querySelector('#yt-study-status').getBoundingClientRect();
        const tools = document.querySelector('.yt-study-tools').getBoundingClientRect();
        const footer = document.querySelector('.yt-study-footer').getBoundingClientRect();
        const visibleRows = [...list.children].filter(row => {
          const box = row.getBoundingClientRect();
          return box.top >= area.top && box.bottom <= area.bottom;
        }).length;
        return { list: Math.round(area.height), status: Math.round(status.height), visibleRows,
          unused: Math.round(footer.top - tools.bottom - area.height), scrollable: list.scrollHeight > list.clientHeight };
      });
      sizes.push({ width, ...size });
    }
    console.log('279 cues, sidebar measurements:', JSON.stringify(sizes));
    assert.ok(sizes.every(size => size.status === 0 && size.unused <= 1 && size.scrollable && size.visibleRows >= 2),
      'loaded subtitles should occupy the space between the controls and footer at every width');
    await page.setViewportSize({ width: 1240, height: 760 });
    assert.equal(await rows.first().locator('.yt-study-cue-text').innerText(), cueText);
    await item('hide').click();
    assert.equal(await rows.first().locator('.yt-study-cue-text').isVisible(), false);
    assert.equal(await page.locator('.ytp-caption-window-container').isVisible(), false);
    await item('hide').click();
    await upload('tech.srt', fileText);
    await waitTrackSummary('本地字幕 · tech.srt · 3 句');
    await rows.first().locator('.yt-study-cue-time').click();
    assert.ok(Math.abs(await page.locator('video').evaluate(v => v.currentTime) - 1.17) < 0.02);
    await page.locator('video').evaluate(v => { v.currentTime = 3.2; v.dispatchEvent(new Event('timeupdate')); });
    await waitText(page.locator('.yt-study-cue.active'), 'second speaker');
    await page.locator('video').evaluate(v => { v.currentTime = 5; v.dispatchEvent(new Event('timeupdate')); });
    await waitText(page.locator('.yt-study-cue.active'), 'cap x');
    await rows.first().hover();
    await rows.first().locator('.yt-study-edit').click();
    await item('correction-text').fill('The data center needs CapEx.');
    await item('correction-save').click();
    await waitTrackSummary('本地字幕 · tech.srt · 3 句 · 已校正 1 句');
    await phraseDrag(rows.first().locator('.yt-study-cue-text'), 1, 2);
    await waitText(item('dict').locator('strong'), 'data center');
    const meaning = item('dict').getByRole('textbox', { name: '本句释义' });
    assert.ok((await meaning.inputValue()).includes('数据中心'));
    await meaning.fill('数据中心（本句指服务器机房）');
    await item('dict').getByText('收藏这个词组').click();
    await waitText(item('vocab-count'), '1');
    await item('vocab-toggle').click();
    await waitText(item('vocab-list'), '服务器机房');
    await item('recall').click();
    const details = item('vocab-list').locator('details');
    assert.equal(await details.evaluate(el => el.open), false);
    await details.locator('summary').click();
    assert.equal(await details.evaluate(el => el.open), true);
    const anki = await download(item('vocab-anki'));
    assert.ok(anki.includes('data center<br>The data center needs CapEx.\t数据中心（本句指服务器机房）'));
    assert.ok(anki.includes('https://youtu.be/' + english + '?t=1'));
    assert.ok((await download(item('vocab-csv'))).includes('本句释义\r\n'));
    await item('vocab-toggle').click();

    await item('settings-btn').click();
    assert.equal(await item('ai-enabled').inputValue(), 'local');
    await waitText(item('dict-status'), /已载入 \d+ 词/);
    await item('settings').getByText('科技术语表', { exact: true }).click();
    await item('glossary').fill((await item('glossary').inputValue()) + '\nvector database = 向量数据库');
    await item('ai-save').click();
    await item('settings-btn').click();
    await phraseDrag(rows.nth(2).locator('.yt-study-cue-text'), 1, 2);
    await waitText(item('dict'), '向量数据库');
    await item('dict').getByRole('button', { name: '关闭词典' }).click();
    await rows.first().locator('[data-word="needs"]').click();
    await waitText(item('dict'), '本地词典');
    assert.ok((await meaning.inputValue()).length > 0);
    await item('dict').getByRole('button', { name: '关闭词典' }).click();

    await page.reload();
    await waitTrackSummary('本地字幕 · tech.srt · 3 句 · 已校正 1 句');
    assert.equal(await rows.first().locator('.yt-study-cue-text').innerText(), 'The data center needs CapEx.');
    await item('track').selectOption({ label: englishTrackLabel });
    await waitText(rows.first(), cueText);
    await waitTrackSummary(englishTrackLabel + ' · 279 句');
    await item('track').selectOption({ label: '本地字幕 · tech.srt' });
    await waitText(rows.first(), 'needs CapEx.');
    await upload('bad.srt', '1\n00:00:05,000 --> 00:00:01,000\nBad.');
    await waitText(item('toast'), '导入失败');
    assert.equal(await rows.count(), 3);
    await page.locator('summary').filter({ hasText: '更多' }).click();
    const srt = await download(item('download'));
    assert.ok(srt.includes('00:00:01,250 --> 00:00:09,500\nThe data center needs CapEx.'));
    await visit(other);
    await waitText(item('status'), '缺少原始英文字幕');
    assert.equal(await rows.count(), 0);
    assert.equal(await item('track-count').innerText(), '字幕');
    assert.ok((await item('status').boundingBox()).height < 80, 'empty-track guidance fits in a compact notice');
    await item('track').selectOption({ label: '机器翻译 · de → en' });
    await waitText(rows.first(), 'Translated from German.');
    await visit(english);
    await waitTrackSummary('本地字幕 · tech.srt · 3 句 · 已校正 1 句');
    assert.deepEqual(external, []);
    assert.deepEqual(errors, []);
    console.log('PASS unpacked MV3: source selection, blind listening, timed import/seek, overlaps, correction, phrase drag, offline glossary and dictionary, recall, Anki/CSV, reload, subtitle export and video isolation.');
  } finally {
    await context.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
