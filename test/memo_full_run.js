// 📝 12/27 메모 두 칸이 다 차도 시설 · 회수 · 악취 등 단추 메모 넣기 (3007호 르씨엘 + 린넨회수 완료) — node test/memo_full_run.js [사진폴더] (가명)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const T1 = new Date(Date.parse(TODAY + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10);
const Y1 = new Date(Date.parse(TODAY + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const MAIDS = ['가람', '나래', '다솜', '라온'];
const SEED = {
  'meta/rsync': { on: true, at: Date.now() },
  ['jbr/' + Y1]: { date: Y1, src: 'excel', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => [r, ['1', '가람', '', '', 1, 0]])), xl: {}, cards: [], groups: [], roster: MAIDS, at: Date.now() },
  ['jbr/' + TODAY]: { date: TODAY, src: 'app', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => { const n = +r; const who = n >= 401 && n <= 410 ? '가람' : (n >= 411 && n <= 417) || (n >= 501 && n <= 503) ? '나래' : n >= 504 && n <= 513 ? '다솜' : n >= 514 && n <= 517 ? '마루' : ''; return [r, r === '405' ? ['1', '가람', '르씨엘', '악취(화장품)', 0, 0] : r === '406' ? ['1', '가람', 'VIP', '회수(다리미)', 0, 0] : r === '404' ? ['1', '가람', '르씨엘', '린넨회수 완료', 0, 0] : r === '407' ? ['1', '가람', '르씨엘', '고객 짐 있음', 0, 0] : r === '408' ? ['4', '', '가람', '미정비 · 확인 요망', 0, 0] : r === '409' ? ['1', '가람', '린넨회수 완료', '르씨엘', 0, 0] : r === '410' ? ['1', '가람', '르씨엘', '801에서 옴', 0, 0] : who ? ['1', who, '', '', 0, 0] : ['', '', '', '', 0, 1]]; })), xl: {}, cards: [{ n: '가람', u: '10' }, { n: '나래', u: '9' }, { n: '다솜', u: '11' }, { n: '라온', u: '휴' }, { n: '마루', u: 4, h: 3 }], groups: [], roster: MAIDS.concat(['마루']), at: Date.now() },
  ['rmsched_hk/' + T1]: { date: T1, rm: MAIDS.map(n => ({ n, u: 9, up: false })), all: MAIDS.map(n => ({ n, d: '', out: false })), mon: T1, sum: {}, note: '', helpers: [] }
};
const ENGINE_STUB = `export async function readRoster() { return ['가람', '나래', '다솜', '라온']; }
export async function buildFromXlsx(buf, ds) { const rooms = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) { const k = String(f * 100 + s); rooms.push({ room: k, st: f <= 7 ? '4' : '', name: f <= 7 ? ['가람', '나래', '다솜', '라온'][s % 4] : '', m1: '', m2: k === '401' ? '미정비' : '', done: '', st_fill: f >= 8 && s % 2 ? 'FFFFFF00' : '' }); }
  return { summary: { ok: true, checks: [] }, data: { rooms, cards: ['가람', '나래', '다솜', '라온'].map(n => ({ name: n, unit: 17, in: '' })), groups: [{ name: '시험단체', time: '15:00', rooms: ['501', '502'] }], xl: { '정비수': 68 } }, sheet: ds.slice(8) }; }
export const _test = {};`;
async function open(browser) {
  const ctx = await browser.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1500, height: 950 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, SEED);
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
    if (f.endsWith('/')) f += 'index.html';
    if (app === 'rm' && f === 'app/engine.js') return route.fulfill({ status: 200, contentType: 'application/javascript', body: ENGINE_STUB });
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|404/.test(m.text())) p.errs.push(m.text()); });
  p.on('dialog', x => x.accept());
  await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 8000 });
  return p;
}
const doc = (p, k) => p.evaluate(k => JSON.parse(JSON.stringify(window.__seed[k] || null)), k);
const asp = p => p.innerText('#asp');
(async () => {
  const b = await chromium.launch();
  const p = await open(b);
  await p.locator('#days button', { hasText: (+TODAY.slice(8)) + '일' }).first().click().catch(() => {}); await sleep(300);
  const cell = r => p.locator('.c[data-i]').filter({ has: p.locator('.no', { hasText: new RegExp('^' + r) }) }).first();
  const doc0 = async r => { const d = await doc(p, 'jbr/' + TODAY); return d.r[r]; };
  const OUT = process.argv[2] || '/tmp/mfull'; fs.mkdirSync(OUT, { recursive: true });
  const mm = async r => (await doc0(r)).slice(2, 4).join('|');
  const chips = async r => (await cell(r).locator('.mm span').allInnerTexts()).join('|').replace(/💧 |🧺 /g, '');
  const pop = async (r, k) => { await cell(r).click(); await p.click('[data-memo="' + k + '"]'); await sleep(150); };
  const JD = '#mpop [data-mpv="전등"]';
  const eq = async (r, want, l) => { const g = await mm(r); ok(g === want, l + ': ' + JSON.stringify(g)); };
  console.log('① 르씨엘 + 「린넨회수 완료」 방에 시설 (3007호 그대로)');
  await pop('404', '시설'); await p.click(JD); await sleep(300);
  await eq('404', '르씨엘|시설(전등)\n린넨회수 완료', '들어감 · 린넨회수 완료 그대로');
  ok(!/다 차 있어요/.test(await p.innerText('body')), '거절 안내 없음');
  await p.screenshot({ path: OUT + '/pop.png' });
  await p.click('#mpop [data-mpv="비데"]'); await sleep(300); await eq('404', '르씨엘|시설(전등·비데)\n린넨회수 완료', '하나 더');
  await p.click('#mpop [data-mpv="비데"]'); await sleep(300); await eq('404', '르씨엘|시설(전등)\n린넨회수 완료', '다시 누르면 빠짐');
  await p.keyboard.press('Escape'); ok(await chips('404') === '르씨엘|시설(전등)|린넨회수 완료', '격자 칩 3개: ' + await chips('404'));
  await cell('404').click(); await sleep(150); ok(await p.inputValue('#fmemo') === '린넨회수 완료', '메모 칸엔 직접 쓴 메모만'); ok(await p.locator('[data-memo="시설"].on').count() === 1, '시설 단추 켜짐');
  await sleep(3500);
  for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await sleep(300); await cell('404').scrollIntoViewIfNeeded(); await p.screenshot({ path: OUT + '/' + w + '.png' }); const bx = await cell('404').boundingBox(); await p.screenshot({ path: OUT + '/c' + w + '.png', clip: { x: bx.x - 6, y: bx.y - 6, width: bx.width * 4 + 18, height: bx.height + 12 } });
    const cut = await cell('404').locator('.mm').evaluate(e => { const b = e.getBoundingClientRect(), c = e.parentElement.getBoundingClientRect(); return [...e.children].map(s => s.scrollHeight > s.clientHeight + 1 || s.getBoundingClientRect().bottom > Math.min(b.bottom, c.bottom) + 1); });
    console.log('     ' + w + 'px 칸 ' + Math.round(bx.width) + '×' + Math.round(bx.height) + ' · 잘린 칩 ' + JSON.stringify(cut)); }
  await p.setViewportSize({ width: 1500, height: 950 });
  await pop('404', '시설'); await p.click('#mpop [data-mpraw="시설작업완료"]'); await sleep(300); await eq('404', '르씨엘|시설작업완료\n린넨회수 완료', '✓ 완료');
  await pop('404', '시설'); await p.click('#mpop [data-mpx="del"]'); await sleep(300); await eq('404', '르씨엘|린넨회수 완료', '지우기 → 처음 그대로');
  console.log('② 두 칸 다 단추 메모 (VIP + 회수) 에 시설 · 악취');
  await pop('406', '시설'); await p.click(JD); await sleep(200); await p.keyboard.press('Escape'); await eq('406', 'VIP|회수(다리미)\n시설(전등)', '셋째 단추 메모');
  await pop('406', '악취'); await p.click('#mpop [data-mpv="담배"]'); await sleep(300); await eq('406', 'VIP|회수(다리미)\n시설(전등)\n악취(담배)', '넷째도');
  ok(await p.locator('[data-memo].on').count() >= 4 || (await cell('406').click(), await sleep(100), await p.locator('[data-memo].on').count() >= 4), '단추 네 개 켜짐');
  await cell('406').click(); await sleep(100); await p.fill('#fmemo', '침대 확인'); await p.press('#fmemo', 'Enter'); await sleep(300); await eq('406', 'VIP|회수(다리미)\n시설(전등)\n악취(담배)\n침대 확인', '직접 메모 더해도 단추 메모 그대로');
  await pop('406', '회수'); await p.click('#mpop [data-mpv="다리미"]'); await sleep(200); await p.keyboard.press('Escape'); await eq('406', 'VIP|시설(전등)\n악취(담배)\n침대 확인', '회수만 빠짐');
  console.log('③ 예전엔 말없이 덮어쓰던 단추 (악취 · VIP · 우선)');
  await pop('407', '악취'); await p.click('#mpop [data-mpv="담배"]'); await sleep(300); await eq('407', '르씨엘|악취(담배)\n고객 짐 있음', '악취 — 「고객 짐 있음」 안 사라짐');
  await cell('407').click(); await p.click('[data-memo="당직"]'); await sleep(300); await eq('407', '르씨엘|악취(담배)\n당직\n고객 짐 있음', '당직');
  await cell('407').click(); await p.click('[data-memo="당직"]'); await sleep(300); await eq('407', '르씨엘|악취(담배)\n고객 짐 있음', '당직 다시 누르면 빠짐');
  await pop('407', '우선'); await p.click('#mpop [data-mpv="14시"]'); await sleep(300); await eq('407', '르씨엘|악취(담배)\n우선 14시까지\n고객 짐 있음', '우선');
  console.log('④ 미정비 방 (메모1 = 이름)');
  await pop('408', '시설'); await p.click(JD); await sleep(200); await p.keyboard.press('Escape'); await eq('408', '가람|미정비 · 시설(전등) · 확인 요망', '이름 · 미정비 그대로');
  await pop('408', '시설'); await p.click(JD); await sleep(200); await p.keyboard.press('Escape'); await eq('408', '가람|미정비 · 확인 요망', '빼면 처음 그대로');
  console.log('⑤ 첫 칸이 직접 메모');
  await pop('409', '시설'); await p.click(JD); await sleep(200); await p.keyboard.press('Escape'); await eq('409', '린넨회수 완료|르씨엘\n시설(전등)', '들어감');
  await cell('409').click(); await p.click('[data-memo="르씨엘"]'); await sleep(300); await eq('409', '린넨회수 완료|시설(전등)', '르씨엘만 빠짐');
  console.log('⑥ 여러 방 한꺼번에 · 룸체 상대 방');
  await cell('407').click(); await cell('410').click({ modifiers: ['Control'] }); await p.click('[data-memo="시설"]'); await sleep(150); await p.click(JD); await sleep(300); await p.keyboard.press('Escape');
  await eq('407', '르씨엘|악취(담배)\n우선 14시까지\n시설(전등)\n고객 짐 있음', '407'); await eq('410', '르씨엘|시설(전등)\n801에서 옴', '410');
  console.log('⑦ 휴대폰 보기 (#478)');
  for (const w of [360, 390, 412]) { await p.setViewportSize({ width: w, height: 844 }); await sleep(400);
    await cell('412').scrollIntoViewIfNeeded(); await cell('412').click(); await sleep(150); if (!(await p.locator('#ebar [data-memo="르씨엘"]:not([disabled])').count())) { await cell('412').click(); await sleep(150); }
    await p.click('[data-memo="르씨엘"]'); await sleep(200); await p.fill('#fmemo', '린넨회수 완료'); await p.press('#fmemo', 'Enter'); await sleep(250);
    await p.click('[data-memo="시설"]'); await sleep(200); await p.click(JD); await sleep(250); await p.screenshot({ path: OUT + '/m' + w + '_pop.png' }); await p.keyboard.press('Escape'); await sleep(150);
    await eq('412', '르씨엘|시설(전등)\n린넨회수 완료', w + 'px 시설 들어감');
    const cut = await cell('412').locator('.mm').evaluate(e => { const b = e.getBoundingClientRect(); return [...e.children].filter(s => s.scrollHeight > s.clientHeight + 1 || s.scrollWidth > s.clientWidth + 1 || s.getBoundingClientRect().bottom > b.bottom + 1).length; });
    ok(cut === 0 && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + 'px 메모 세 줄 안 잘림 · 옆 넘침 없음');
    await p.screenshot({ path: OUT + '/m' + w + '.png' });
    await p.click('[data-memo="르씨엘"]'); await sleep(150); await p.click('[data-memo="시설"]'); await sleep(150); await p.click('#mpop [data-mpx="del"]'); await sleep(200); await p.fill('#fmemo', ''); await p.press('#fmemo', 'Enter'); await sleep(200); }
  ok(!p.errs.length, '오류 없음 ' + p.errs.join(' / '));
  console.log(pass + ' 통과 / ' + fail + ' 실패'); await b.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
