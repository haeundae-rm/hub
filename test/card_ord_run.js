// 🔤 메이드 카드 줄 순서 [층 | 가나다] 알약 시험 (2026-12-18, 가명) — RM=../rm node test/card_ord_run.js
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const HUB = path.resolve(__dirname, '..'), RMD = process.env.RM || path.resolve(__dirname, '../../rm'), OUT = process.env.OUT || '/tmp/card_ord'; let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); }; fs.mkdirSync(OUT, { recursive: true });
const BASE = 'https://haeundae-rm.github.io/';
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
// 가명 22명 (엑셀 카드 순서처럼 섞음)
const NM = ['소담','가람','하늘','다솜','은솔','바다','나래','초롱','미리','아름','여울','라온','보라','새롬','한별','단비','자람','고운','빛나','이슬','마루','사랑'];
const aKey = {}, bKey = {}; let k = 0;
for (let f = 31; f >= 4; f--) { aKey[f] = NM[k % 20]; k++; }
for (let f = 31; f >= 4; f -= 4) bKey[f] = NM[(f * 7) % 20];
const owner = {}; Object.entries(aKey).forEach(([f, n]) => owner[f] = n);
const r = Object.fromEntries(ROOMS.map((x, i) => { const f = Math.floor(+x / 100); const n = owner[f] || ''; const done = i % 3 === 0; return [x, n ? ['1', n, '', done ? '완료' : '', 0, 0] : ['', '', '', '', 0, 1]]; }));
const cnt = {}; Object.values(r).forEach(x => { if (x[1]) cnt[x[1]] = (cnt[x[1]] || 0) + 1; });
const cards = NM.map((n, i) => ({ n, u: i >= 20 ? '휴' : String(cnt[n] || 0) }));
const SEED = {
  'meta/rsync': { on: true, at: Date.now() },
  'meta/assign': { cfg: { aKey, bKey } },
  ['jbr/' + TODAY]: { date: TODAY, src: 'app', rooms: ROOMS, r, xl: {}, cards, groups: [], roster: NM, at: Date.now(), cin: { '가람': '09:10', '하늘': '09:20', '나래': '09:05' } }
};
async function shot(b, w, ord, file, check) {
  const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(([s, ord]) => { window.__seed = s; window.__live = 1; if (ord) localStorage.setItem('jbrCardOrd', ord); sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, [SEED, ord]);
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    if (app === 'rm' && f === 'app/engine.js') return route.fulfill({ status: 200, contentType: 'application/javascript', body: 'export const _test={};export async function readRoster(){return []}' });
    const file = app === 'rm' && f === 'app/store.js' ? path.join(HUB, 'test/fake_store.js') : app === 'hub' ? path.join(HUB, f) : app === 'rm' ? path.join(RMD, f) : '/nope';
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('response', r => { if (r.status() === 404) console.log('404', r.url()); });
  await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 15000 }).catch(()=>{}); if (errs.length) console.log('ERRS', errs); await p.locator('#days button', { hasText: (+TODAY.slice(8)) + '일' }).first().click().catch(() => {}); await p.waitForSelector('.cards .card[data-n]', { timeout: 8000 });
  await p.waitForTimeout(800);
  const bx = await p.locator('div.cards').first().boundingBox();
  const y0 = Math.max(0, bx.y - 60);
  await p.screenshot({ path: path.join(OUT, file), clip: { x: 0, y: y0, width: w, height: Math.min(bx.height + 200, 700) } });
  const order = await p.$$eval('.cards .card[data-n]', a => a.map(e => e.dataset.n).join(' '));
  ok(!errs.length, w + 'px 오류 없음 ' + errs.join('|'));
  if (check) await check(p, order);
  await ctx.close();
}
const names = p => p.$$eval('.cards .card[data-n]', a => a.map(e => e.dataset.n));
(async () => {
  const b = await chromium.launch();
  await shot(b, 1288, '', '1_층_1288.png', async (p, order) => {
    const n = order.split(' ');
    ok(n[0] === '소담' && n[1] === '가람', '처음 = 층 순서 (31층 소담 → 30층 가람): ' + n.slice(0, 3).join(' '));
    ok(n.slice(-2).join() === '마루,사랑', '휴무는 맨 뒤');
    ok(await p.locator('.svb .ordsw button.on').innerText() === '층', '알약 「층」 켜짐 (저장 줄 안)');
    ok(await p.locator('.cards .ordsw').count() === 0, '카드 줄엔 단추 없음');
    await p.locator('.ordsw button[data-cord="ga"]').click(); await p.waitForTimeout(300);
    const g = await names(p); const work = g.slice(0, -2);
    ok(work.join() === [...work].sort((a, b) => a.localeCompare(b, 'ko')).join(), '가나다 누르면 가나다: ' + g.slice(0, 4).join(' '));
    ok(g.slice(-2).join() === '마루,사랑', '가나다에서도 휴무 맨 뒤');
    ok(await p.evaluate(() => localStorage.getItem('jbrCardOrd')) === 'ga', '컴퓨터에 기억');
    await p.locator('.cards .card[data-n="나래"]').click(); await p.waitForTimeout(300);
    ok(await p.locator('.cards .card.focus').getAttribute('data-n') === '나래', '정렬 뒤 카드 누르기 = 그 메이드 (번호 안 꼬임)');
    await p.locator('.cards .card[data-n="나래"]').click(); await p.waitForTimeout(200);
    await p.locator('.cards .card[data-n="고운"] .cin').click(); await p.waitForTimeout(400);
    ok(await p.locator('.cards .card[data-n="고운"]').evaluate(e => e.classList.contains('in')), '정렬 뒤 정비 들어감 점 = 그 메이드');
    await p.locator('.ordsw button[data-cord="fl"]').click(); await p.waitForTimeout(300);
    ok((await names(p))[0] === '소담', '층 다시 누르면 층 순서');
    await p.screenshot({ path: path.join(OUT, '0_전체_1288.png') });
  });
  for (const w of [1000, 1093, 1288, 1440]) await shot(b, w, 'ga', '2_가나다_' + w + '.png', async p => {
    const a = await p.locator('.svb .ordsw').boundingBox(), s = await p.locator('.svb').boundingBox();
    ok(a && a.y + a.height <= s.y + s.height + 1 && a.x + a.width <= w, w + 'px 알약이 저장 줄 안');
  });
  await b.close();
  console.log('\n' + pass + ' 통과 · ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
