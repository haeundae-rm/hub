// 🎨 완료 칸 메모 색 시험 (2026-12-04 소장님): 「악취탈취완료」 · 시설 메모는 완료여도 안 흐려짐, 「악취해제」 · 「시설작업완료」는 흐려짐 — node test/memo_done_color.js (가명)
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
const SET = { '401': ['2', '가람', '악취(담배)', '', 1], '402': ['2', '가람', '악취탈취완료', '', 1], '403': ['2', '가람', '악취해제', '', 1], '404': ['2', '나래', '시설(전등)', '', 1],
  '405': ['2', '나래', '시설작업완료', '', 1], '406': ['2', '나래', '르씨엘', '', 1], '407': ['2', '다솜', '', '', 1], '408': ['2', '다솜', '악취탈취완료', '', 0], '409': ['2', '다솜', '시설(비데)', '', 0], '410': ['2', '다솜', '조기퇴실', '', 1] };
const SEED = { ['jbr/' + TODAY]: { date: TODAY, src: 'app', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => { const v = SET[r]; return [r, v ? [v[0], v[1], v[2], v[3], v[4], 0] : ['1', '', '', '', 0, 0]]; })), xl: {}, cards: [], groups: [], roster: ['가람', '나래', '다솜'], at: Date.now() } };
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
    // 메모 글자가 실제로 보이는 진하기 = 자기와 윗칸 opacity 곱
    const look = r => cell(r).evaluate(c => { const s = c.querySelector('.mm span'); if (!s) return null; let o = 1; for (let e = s; e && e !== document.body; e = e.parentElement) o *= +getComputedStyle(e).opacity; return { o: Math.round(o * 100) / 100, bg: getComputedStyle(s).backgroundColor, loud: s.classList.contains('loud'), t: s.textContent }; });
    if (W === 1440) {
      const L = {}; for (const r of Object.keys(SET)) L[r] = await look(r);
      console.log(JSON.stringify(L));
      ok(L['402'].o === 1 && L['402'].bg === 'rgb(220, 203, 243)', '402 악취탈취완료 (완료) = 연보라 그대로, 안 흐려짐');
      ok(L['402'].bg === L['408'].bg, '탈취완료 색 = 완료 전과 같음');
      ok(L['403'].o < 0.7, '403 악취해제 (완료) = 흐려짐 (' + L['403'].o + ')');
      ok(L['404'].o === 1 && L['404'].bg === 'rgb(232, 220, 200)', '404 시설(전등) (완료) = 안 흐려짐');
      ok(L['405'].o < 0.7, '405 시설작업완료 (완료) = 흐려짐 (' + L['405'].o + ')');
      ok(L['401'].o === 1 && L['406'].o === 1, '악취(담배) · 르씨엘 그대로 안 흐려짐');
      ok(L['410'].o < 0.7, '410 조기퇴실 (완료) = 흐려짐 그대로');
    }
    await cell('401').scrollIntoViewIfNeeded(); await sleep(200);
    const box = await cell('417').boundingBox(), b0 = await cell('401').boundingBox();
    await p.screenshot({ path: OUT + '/완료색_' + W + '.png', clip: { x: Math.max(0, b0.x - 6), y: Math.max(0, b0.y - 6), width: Math.min(W - b0.x + 6, box.x + box.width - b0.x + 12), height: box.y + box.height - b0.y + 12 } });
    ok(!errs.length, W + 'px 오류 없음' + (errs.length ? ' ' + errs[0] : ''));
    await ctx.close();
  }
  await b.close(); console.log('통과 ' + pass + ' · 실패 ' + fail); process.exit(fail ? 1 : 0);
})();
