// 📝 12/18 메모 두 칸이 단추 메모(르씨엘 + 악취)로 차도 직접 쓴 메모 넣기 (2212호) — node test/memo_tail_run.js (가명)
//   정비보고서 「🌙 초안 만들기」(전 객실 4) → 연박 · 공실 표시 → 🧩 자동 배정 「📋 정비보고서 앱에서 불러오기」(출근자 = HK 전파)
//   → 차이 표시 · 자동 배정 꺼짐 → 📦 미정비 남기기(유닛 기준, 엔진이 고릅니다 / 층 누르기) → 차이 0 → 확인 창(초안 숫자) → 엔진 → ✅ 확정 → 정비보고서에 이름 · 미정비 · 카드 · 기록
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
  ['jbr/' + TODAY]: { date: TODAY, src: 'app', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => { const n = +r; const who = n >= 401 && n <= 410 ? '가람' : (n >= 411 && n <= 417) || (n >= 501 && n <= 503) ? '나래' : n >= 504 && n <= 513 ? '다솜' : n >= 514 && n <= 517 ? '마루' : ''; return [r, r === '405' ? ['1', '가람', '르씨엘', '악취(화장품)', 0, 0] : r === '406' ? ['1', '가람', 'VIP', '회수(다리미)', 0, 0] : who ? ['1', who, '', '', 0, 0] : ['', '', '', '', 0, 1]]; })), xl: {}, cards: [{ n: '가람', u: '10' }, { n: '나래', u: '9' }, { n: '다솜', u: '11' }, { n: '라온', u: '휴' }, { n: '마루', u: 4, h: 3 }], groups: [], roster: MAIDS.concat(['마루']), at: Date.now() },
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
  console.log('① 르씨엘 + 악취(화장품) 방에 직접 메모');
  await cell('405').click(); await sleep(150); await p.fill('#fmemo', '침대 밑 확인'); await p.press('#fmemo', 'Enter'); await sleep(400);
  let r = await doc0('405'); ok(r[2] === '르씨엘' && r[3] === '악취(화장품)\n침대 밑 확인', '저장: ' + JSON.stringify(r.slice(2, 4)));
  const chips = await cell('405').locator('.mm span').allInnerTexts(); ok(chips.join('|').replace('💧 ', '') === '르씨엘|악취(화장품)|침대 밑 확인', '격자 칩 3개: ' + chips.join('|'));
  await sleep(3500); for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await sleep(300); await cell('405').scrollIntoViewIfNeeded(); await p.screenshot({ path: '/tmp/mt_' + w + '.png' }); const bx = await cell('405').boundingBox(); await p.screenshot({ path: '/tmp/mtc_' + w + '.png', clip: { x: Math.max(0, bx.x - 6), y: Math.max(0, bx.y - 6), width: bx.width * 4 + 12, height: bx.height * 2 + 12 } }); } await p.setViewportSize({ width: 1500, height: 950 });
  await cell('405').click(); await sleep(150); ok(await p.inputValue('#fmemo') === '침대 밑 확인', '메모 칸 다시 열면 직접 메모만: ' + await p.inputValue('#fmemo'));
  ok(await p.locator('[data-memo="악취"].on').count() === 1 && await p.locator('[data-memo="르씨엘"].on').count() === 1, '단추 켜짐 그대로');
  console.log('② 악취 항목 더해도 직접 메모 남음');
  await p.click('[data-memo="악취"]'); await sleep(150); await p.fill('#mpin', '담배'); await p.keyboard.press('Enter'); await sleep(400);
  r = await doc0('405'); ok(r[3] === '악취(담배)\n침대 밑 확인' || r[3] === '악취(화장품·담배)\n침대 밑 확인', '악취 바꿈: ' + JSON.stringify(r[3]));
  console.log('③ 르씨엘 빼면 직접 메모는 남음');
  await cell('405').click(); await sleep(100); await p.click('[data-memo="르씨엘"]'); await sleep(300);
  r = await doc0('405'); ok(!r[2].includes('르씨엘') && (r[2] + r[3]).includes('침대 밑 확인'), '르씨엘 뺌: ' + JSON.stringify(r.slice(2, 4)));
  console.log('④ 메모 지우면 아래 줄도 지움');
  await cell('406').click(); await p.fill('#fmemo', '*고객 짐 있음'); await p.press('#fmemo', 'Enter'); await sleep(300);
  r = await doc0('406'); ok(r[3] === '회수(다리미)\n*고객 짐 있음', '중요 메모도 붙음: ' + JSON.stringify(r[3]));
  ok(await cell('406').locator('.mm .imp').count() === 1, '❗ 중요 칩');
  await p.click('#mpop [data-x]').catch(() => {});
  await cell('406').click(); await p.fill('#fmemo', ''); await p.press('#fmemo', 'Enter'); await sleep(300);
  r = await doc0('406'); ok(r[2] === 'VIP' && r[3] === '회수(다리미)', '지움: ' + JSON.stringify(r.slice(2, 4)));
  ok(!p.errs.length, '오류 없음 ' + p.errs.join(' / '));
  console.log(pass + ' 통과 / ' + fail + ' 실패'); await b.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
