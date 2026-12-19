// ✅ 12/19 완료 ✓ 된 방을 미정비로 바꿔도 정비한 메이드 이름 · 완료 유지 (2707호 영상) — node test/mij_keep_run.js (가명)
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
  ['jbr/' + TODAY]: { date: TODAY, src: 'app', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => { const n = +r; const who = n >= 401 && n <= 410 ? '가람' : (n >= 411 && n <= 417) || (n >= 501 && n <= 503) ? '나래' : n >= 504 && n <= 513 ? '다솜' : n >= 514 && n <= 517 ? '마루' : ''; return [r, r === '402' ? ['1', '가람', '', '', 1, 0] : r === '403' ? ['1', '가람', '룸체→801', '', 1, 0] : r === '405' ? ['1', '가람', '르씨엘', '악취(화장품)', 1, 0] : who ? ['1', who, '', '', 0, 0] : ['', '', '', '', 0, 1]]; })), xl: {}, cards: [{ n: '가람', u: '10' }, { n: '나래', u: '9' }, { n: '다솜', u: '11' }, { n: '라온', u: '휴' }, { n: '마루', u: 4, h: 3 }], groups: [], roster: MAIDS.concat(['마루']), at: Date.now() },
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
  const cardU = n => p.locator('.card[data-n="' + n + '"] .u').innerText();
  const toast = () => p.evaluate(() => { const t = [...document.querySelectorAll('.toast,#toast')].map(e => e.innerText).join(' '); return t; });
  const u0 = await cardU('가람'); console.log('   가람 카드 처음: ' + u0);
  console.log('① 완료 ✓ 방(402) 미정비 → 이름 · 완료 그대로 + 「미정비」');
  await cell('402').click(); await p.click('[data-memo="미정비"]'); await sleep(300);
  let x = await doc0('402'); ok(x[1] === '가람' && x[4] && x[2] === '미정비', '402 = 가람 · 완료 · 메모 「미정비」 ' + JSON.stringify(x));
  ok(await cardU('가람') === u0, '가람 카드 숫자 그대로 (' + await cardU('가람') + ')');
  ok(/이름 그대로/.test(await toast()), '알림: ' + (await toast()).slice(0, 80));
  ok(await p.locator('[data-memo="미정비"].on').count() === 1, '미정비 단추 켜짐');
  await p.screenshot({ path: '/tmp/mij_1.png' });
  console.log('② 다시 누르면 되돌림');
  await cell('402').click(); await p.click('[data-memo="미정비"]'); await sleep(300);
  x = await doc0('402'); ok(x[1] === '가람' && x[4] && !x[2] && !x[3], '402 되돌림 ' + JSON.stringify(x));
  console.log('③ 영상처럼 룸체 뒤 미정비 (403 = 룸체→801 · 완료)');
  await cell('403').click(); await p.click('[data-memo="미정비"]'); await sleep(300);
  x = await doc0('403'); ok(x[1] === '가람' && x[4] && x[2] === '룸체→801' && x[3] === '미정비', '403 = 가람 · 완료 · 룸체→801 + 미정비 ' + JSON.stringify(x));
  ok(await cardU('가람') === u0, '가람 카드 숫자 그대로');
  console.log('④ 메모 두 칸 찬 완료 방(405) → 둘째 칸 위에 미정비 · 원래 메모 남김 · 되돌리면 원래대로');
  await cell('405').click(); await p.click('[data-memo="미정비"]'); await sleep(300);
  x = await doc0('405'); ok(x[1] === '가람' && x[4] && x[2] === '르씨엘' && x[3] === '미정비\n악취(화장품)', '405 ' + JSON.stringify(x));
  await cell('405').click(); await p.click('[data-memo="미정비"]'); await sleep(300);
  x = await doc0('405'); ok(x[2] === '르씨엘' && x[3] === '악취(화장품)', '405 되돌림 ' + JSON.stringify(x));
  console.log('⑤ 정비 전 방(404 완료 없음)도 이름 그대로 (12/19 소장님: 정비 유무 관계없이 유지)');
  await cell('404').click(); await p.click('[data-memo="미정비"]'); await sleep(300);
  x = await doc0('404'); ok(x[1] === '가람' && x[2] === '미정비' && !x[4], '404 = 가람 그대로 · 메모 미정비 ' + JSON.stringify(x));
  ok(/Backspace/.test(await toast()), '알림에 「Backspace 로 배정 지우기」 안내');
  console.log('⑥ 정비 안 했으면 사람이 Backspace → 이름만 지워지고 「미정비」 메모는 남음');
  await cell('404').click(); await sleep(100); await p.keyboard.press('Backspace'); await sleep(300);
  x = await doc0('404'); ok(!x[1] && x[2] === '미정비', '404 이름 지움 · 미정비 남음 ' + JSON.stringify(x));
  console.log('⑥-2 재입(7)은 예전처럼 이름 한 칸 아래');
  await cell('407').click(); await p.click('[data-re="1"]'); await sleep(300);
  x = await doc0('407'); ok(!x[1] && x[2] === '가람' && x[5], '407 재입 = 이름 한 칸 아래 · 연박 ' + JSON.stringify(x));
  console.log('⑦ 직접 메모 넣어도 「미정비」 단추 메모는 남음');
  await cell('402').click(); await p.click('[data-memo="미정비"]'); await sleep(250); await p.fill('#fmemo', '고객 짐 있음'); await p.press('#fmemo', 'Enter'); await sleep(300);
  x = await doc0('402'); ok(x[1] === '가람' && x[2] === '미정비' && x[3] === '고객 짐 있음', '402 ' + JSON.stringify(x));
  for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await sleep(300); await cell('403').scrollIntoViewIfNeeded(); await p.screenshot({ path: '/tmp/mij_w' + w + '.png' }); }
  ok(!p.errs.length, '오류 없음' + (p.errs.length ? ': ' + p.errs.join(' | ') : ''));
  await b.close();
  console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
