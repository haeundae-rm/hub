// 👥 2901 여러 명 이름 시험 (2026-12-04 소장님): 「오선녀 +2」 대신 세 분 다 보이게 — node test/plt_names_run.js (가명)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.env.OUT || '/tmp';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
// [상태, 이름, 메모1, 메모2, 완료, 연박]
const SET = { '2901': ['1', '오가람, 김나래, 박다솜', '', '', 1], '2902': ['1', '최하늘', '', '', 0], '2903': ['2', '이바다', '르씨엘', '', 0] };
const SEED = { ['jbr/' + TODAY]: { date: TODAY, src: 'app', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => { const v = SET[r]; return [r, v ? [v[0], v[1], v[2], v[3], v[4], 0] : ['1', '', '', '', 0, 0]]; })), xl: {}, cards: [], groups: [], roster: ['오가람', '김나래', '박다솜', '최하늘', '이바다', '정새봄'], at: Date.now() } };
(async () => {
  const b = await chromium.launch();
  for (const W of [1000, 1093, 1288, 1440]) {
    const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: W, height: 900 } });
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
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 8000 }); await sleep(500);
    const cell = r => p.locator('.c[data-i]').filter({ has: p.locator('.no', { hasText: new RegExp('^' + r) }) }).first();
    const vis = await cell('2901').evaluate(c => { const n = c.querySelector('.nm'), cr = c.getBoundingClientRect(); return [...n.querySelectorAll('span')].map(s => { const r = s.getBoundingClientRect(); return r.right <= cr.right + 0.5 && r.bottom <= cr.bottom + 0.5 && r.width > 0; }); });
    ok(vis.length === 3 && vis.every(Boolean), W + 'px 2901 세 분 이름 모두 칸 안에 보임');
    ok(/\+/.test(await cell('2901').innerText()) === false, W + 'px 「+2」 표시 없음');
    const h1 = (await cell('2901').boundingBox()).height, h0 = (await cell('2801').boundingBox()).height;
    ok(Math.abs(h1 - h0) < 1, W + 'px 칸 높이 그대로 (' + Math.round(h1) + 'px)');
    const b0 = await cell('2901').boundingBox(), b1 = await cell('2905').boundingBox();
    await p.screenshot({ path: OUT + '/2901_' + W + 'px.png', clip: { x: Math.max(0, b0.x - 40), y: b0.y - 6, width: b1.x + b1.width - b0.x + 46, height: b0.height + 12 } });
    ok(!errs.length, W + 'px 오류 없음' + (errs.length ? ' ' + errs[0] : ''));
    await ctx.close();
  }
  await b.close(); console.log('통과 ' + pass + ' · 실패 ' + fail); process.exit(fail ? 1 : 0);
})();
