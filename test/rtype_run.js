// 🏷 특수 객실 타입 약자 시험 (2026-11-29) — node test/rtype_run.js (가명)
//   정비보고서 격자 룸넘버 오른쪽에 타입 약자 (3101·3102·3001·3002·2901·2909·2910·24층·23층·1807~1811·1707·1708만, 모든 날)
//   다른 방엔 없음 · 칸 너비 · 높이 그대로 (1000·1093·1288·1440px) · 이름 · 메모 안 가림
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.env.OUT || '/tmp';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const NM = ['가람', '나래', '다솜', '마루', '바다', '사랑', '아라', '자람', '하늘', '별빛'];
const r = Object.fromEntries(ROOMS.map((x, i) => [x, [String(1 + (i % 4)), NM[Math.floor(i / 9) % 10], i % 7 === 0 ? 'VIP' : i % 11 === 0 ? '키즈' : '', i % 13 === 0 ? '13:00' : '', i % 5 === 0 ? 1 : 0, i % 6 === 0 ? 1 : 0]]));
const SEED = { 'meta/rsync': { on: true, at: Date.now() },
  ['jbr/' + TODAY]: { date: TODAY, src: 'app', rooms: ROOMS, r, xl: {}, cards: NM.map(n => ({ n, u: '9' })), groups: [], roster: NM, at: Date.now() } };
const EXP = { 3101: 'RYH', 3102: 'RYL', 3001: 'RYH', 3002: 'RYL', 2901: 'PLT', 2909: 'HTT', 2910: 'HTT', 2401: 'FQJ', 2404: 'FQJ', 2406: 'HTJ', 2407: 'HTP', 2412: 'FOB', 2301: 'HTJ', 2306: 'HTJ', 2310: 'HTP', 2317: 'FOB', 1807: 'FAK', 1811: 'FAK', 1707: 'FAW', 1708: 'FAW' };
const NONE = ['2305', '2311', '2405', '2411', '3107', '2907', '2911', '2801', '2201', '1806', '1812', '1709', '1405'];
const V = (process.env.MOCK || '').split(',').filter(Boolean);
(async () => {
  const b = await chromium.launch();
  for (const w of [1000, 1093, 1288, 1440]) {
    const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: 900 }, deviceScaleFactor: process.env.DSF ? +process.env.DSF : 1 });
    await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, SEED);
    await ctx.route('**/*', async route => {
      const u = route.request().url();
      if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
      if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
      const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json';
      return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
    });
    const p = await ctx.newPage(); p.on('pageerror', e => { fail++; console.log('  ❌ ERR', String(e)); }); p.on('dialog', x => x.accept());
    await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 8000 });
    await p.locator('#days button', { hasText: (+TODAY.slice(8)) + '일' }).first().click().catch(() => {}); await sleep(400);
    const size = () => p.$$eval('.c[data-i]', L => L.filter(e => /^(3101|2401|1807|2801|1806)$/.test(e.querySelector('.no').firstChild.textContent.trim())).map(e => { const b = e.getBoundingClientRect(); return Math.round(b.width) + 'x' + Math.round(b.height); }));
    const shot = async tag => {
      for (const [a, z] of [['3101', '2317'], ['1817', '1701']]) {
        await p.locator('.c[data-i]').filter({ has: p.locator('.no', { hasText: a }) }).first().scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollTo(0, 0)); const A = await p.locator('.c[data-i]').filter({ has: p.locator('.no', { hasText: a }) }).first().boundingBox(), Z = await p.locator('.c[data-i]').filter({ has: p.locator('.no', { hasText: z }) }).first().boundingBox();
        await p.screenshot({ path: OUT + '/rt_' + tag + '_' + a + '_' + w + '.png', fullPage: true, clip: { x: 0, y: A.y - 8, width: w, height: Z.y + Z.height - A.y + 70 } });
      }
    };
    if (V.length) {
      const base = await size();
      for (const v of V) { await p.evaluate(v => { document.documentElement.dataset.rtv = v; window.JBR.redraw(); }, v); await sleep(200); await shot(v); ok(JSON.stringify(await size()) === JSON.stringify(base), w + 'px 시안 ' + v + ' 칸 크기 그대로 ' + base.join(' ')); }
    } else {
      const got = await p.$$eval('.c[data-i]', L => Object.fromEntries(L.map(e => [e.querySelector('.no').firstChild.textContent.trim(), (e.querySelector('.no .ty') || {}).textContent || ''])));
      if (w === 1288) {
        ok(Object.entries(EXP).every(([k, v]) => got[k] === v), '특수 객실 약자 맞음 ' + Object.keys(EXP).map(k => k + got[k]).join(' '));
        ok(NONE.every(k => !got[k]), '다른 방엔 약자 없음');
        const n = Object.values(got).filter(Boolean).length; ok(n === 44, '약자 붙은 방 ' + n + '실');
      }
      const over = await p.$$eval('.c[data-i] .no', L => L.filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent)); ok(!over.length, over.join(' ') + ' ' + w + 'px 룸넘버 줄 넘침 없음');
      if (process.env.SHOT) await shot('fin');
    }
    await ctx.close();
  }
  await b.close();
  console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
