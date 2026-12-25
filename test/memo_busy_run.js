// 🔧 직접 쓴 「시설 작업중」 지우기 시험 (2026-12-25 소장님 1704호) — node test/memo_busy_run.js (가명)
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
  ['jbr/' + TODAY]: { date: TODAY, src: 'app', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => { const n = +r; const who = n >= 401 && n <= 410 ? '가람' : (n >= 411 && n <= 417) || (n >= 501 && n <= 503) ? '나래' : n >= 504 && n <= 513 ? '다솜' : n >= 514 && n <= 517 ? '마루' : ''; return [r, who ? ['1', who, '', '', 0, 0] : ['', '', '', '', 0, 1]]; })), xl: {}, cards: [{ n: '가람', u: '10' }, { n: '나래', u: '9' }, { n: '다솜', u: '11' }, { n: '라온', u: '휴' }, { n: '마루', u: 4, h: 3 }], groups: [], roster: MAIDS.concat(['마루']), at: Date.now() },
  ['rmsched_hk/' + T1]: { date: T1, rm: MAIDS.map(n => ({ n, u: 9, up: false })), all: MAIDS.map(n => ({ n, d: '', out: false })), mon: T1, sum: {}, note: '', helpers: [] }
};
const ENGINE_STUB = `export async function readRoster() { return ['가람', '나래', '다솜', '라온']; }
export async function buildFromXlsx(buf, ds) { const rooms = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) { const k = String(f * 100 + s); rooms.push({ room: k, st: f <= 7 ? '4' : '', name: f <= 7 ? ['가람', '나래', '다솜', '라온'][s % 4] : '', m1: '', m2: k === '401' ? '미정비' : '', done: '', st_fill: f >= 8 && s % 2 ? 'FFFFFF00' : '' }); }
  return { summary: { ok: true, checks: [] }, data: { rooms, cards: ['가람', '나래', '다솜', '라온'].map(n => ({ name: n, unit: 17, in: '' })), groups: [{ name: '시험단체', time: '15:00', rooms: ['501', '502'] }], xl: { '정비수': 68 } }, sheet: ds.slice(8) }; }
export const _test = {};`;
async function open(browser) {
  const ctx = await browser.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1500, height: 950 } });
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
  const mm = async r => { const x = await doc0(r); return [x[2], x[3]].join('|'); };
  const typed = async (r, t) => { await cell(r).click(); await sleep(100); await p.fill('#fmemo', t); await p.press('#fmemo', 'Enter'); await sleep(300); };
  const fac = async (r, s) => { await cell(r).click(); await p.click('[data-memo="시설"]'); await sleep(150); await p.click('#mpop ' + s); await sleep(300); if (await p.$('#mpop')) await p.keyboard.press('Escape'); };
  const DONE = '[data-mpraw="시설작업완료"]', DEL = '[data-mpx="del"]', JD = '[data-mpv="전등"]';
  console.log('① 시설(전등) + 직접 「시설 작업중」 → 완료');
  await fac('404', JD); await typed('404', '시설 작업중'); ok(await mm('404') === '시설(전등)|시설 작업중', '두 칸: ' + await mm('404'));
  await cell('404').click(); await sleep(100); ok(await p.inputValue('#fmemo') === '시설 작업중', '메모 칸에 「시설 작업중」이 나옴');
  await fac('404', DONE); ok(await mm('404') === '시설작업완료|', '✓ 완료 → 작업중 같이 지워짐: ' + await mm('404'));
  console.log('② 이미 「시설작업완료 + 시설 작업중」으로 남은 방 (1704호 그대로)');
  for (const r of ['405', '406', '407']) { await fac(r, DONE); await typed(r, '시설 작업중'); }
  ok(await mm('405') === '시설작업완료|시설 작업중', '사진과 같은 상태: ' + await mm('405'));
  if (process.env.SHOT) for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await sleep(250); await cell('405').click(); await sleep(150); await p.screenshot({ path: process.env.SHOT + '/busy_' + w + '.png' }); }
  await typed('405', ''); ok(await mm('405') === '시설작업완료|', '메모 칸 비우고 Enter → 지워짐');
  await fac('406', DONE); ok(await mm('406') === '시설작업완료|', '✓ 완료 다시 눌러도 지워짐');
  await fac('407', DEL); ok(await mm('407') === '|', '지우기 한 번 → 둘 다 지워짐: ' + await mm('407'));
  if (process.env.SHOT) { await cell('405').click(); await sleep(150); await p.screenshot({ path: process.env.SHOT + '/busy_after.png' }); }
  console.log('③ 다른 메모는 그대로');
  await typed('408', '시설 작업중'); await fac('408', DONE); ok(await mm('408') === '시설작업완료|', '작업중만 있던 방 → 완료로 바뀜');
  await fac('409', JD); await typed('409', '시설팀 3시 방문'); await fac('409', DONE); ok(await mm('409') === '시설작업완료|시설팀 3시 방문', '「시설팀 3시 방문」은 안 지움: ' + await mm('409'));
  await typed('410', '손님 짐 있음\n시설 작업중'); await fac('410', DONE); ok(await mm('410') === '손님 짐 있음|시설작업완료', '여러 줄 메모는 작업중 줄만 빠짐: ' + await mm('410'));
  await typed('411', '시설 작업중'); await cell('411').click(); await p.click('[data-memo="르씨엘"]'); await sleep(300); await fac('411', DONE); ok(await mm('411') === '르씨엘|시설작업완료', '르씨엘 그대로: ' + await mm('411'));
  ok(!p.errs.length, '화면 오류 없음 ' + p.errs.slice(0, 2).join(' / '));
  await b.close(); console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
