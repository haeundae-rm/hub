// 🧺 「린넨 회수」 메모 색 시험 (2026-12-20 소장님): 메모에 「린넨 회수」 → 🧺 + 청록 · 완료여도 안 흐려짐 · 「회수(VIP린넨)」 단추 메모는 그대로
//   node test/linen_memo_run.js [사진 폴더]   — 이름은 모두 가명
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: process.env.HUB || path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.argv[2] || '/tmp/linen'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const SET = { '401': ['1', '가람', '린넨 회수', '', 0], '402': ['1', '가람', '우선', '', 0], '403': ['1', '가람', '회수(VIP린넨)', '', 0], '404': ['1', '나래', '린넨회수 2세트', '', 1],
  '405': ['2', '나래', 'VIP', '린넨 회수', 0], '406': ['3', '나래', '린넨 회수', '', 0], '407': ['1', '다솜', '시설(전등)', '', 0], '408': ['1', '다솜', '린넨 교체', '', 0], '409': ['4', '다솜', '', '', 0], '411': ['4', '다솜', '린넨 회수', '', 0], '410': ['1', '다솜', '우선', '린넨 회수', 0] };
const SEED = { ['jbr/' + TODAY]: { date: TODAY, src: 'app', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => { const v = SET[r]; return [r, v ? [v[0], v[1], v[2], v[3], v[4], 0] : ['1', '', '', '', 0, 0]]; })), xl: {}, cards: [{ n: '가람', u: '10' }, { n: '나래', u: '9' }, { n: '다솜', u: '11' }], groups: [], roster: ['가람', '나래', '다솜'], at: Date.now() } };
async function ctxOf(b, vp) {
  const ctx = await b.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul' }, vp));
  await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; window.__hubFast = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, SEED);
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
    if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$|\.mjs$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.css$/.test(file) ? 'text/css' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); p.on('dialog', d => d.accept());
  return p;
}
(async () => {
  const b = await chromium.launch();
  for (const W of [1000, 1093, 1288, 1440]) {
    const p = await ctxOf(b, { viewport: { width: W, height: 900 } });
    await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 8000 }); await sleep(500);
    const cell = r => p.locator('.c[data-i]').filter({ has: p.locator('.no', { hasText: new RegExp('^' + r) }) }).first();
    const look = r => cell(r).evaluate(c => [...c.querySelectorAll('.mm span')].map(s => { let o = 1; for (let e = s; e && e !== document.body; e = e.parentElement) o *= +getComputedStyle(e).opacity; return { o: Math.round(o * 100) / 100, bg: getComputedStyle(s).backgroundColor, t: s.textContent }; }));
    const AMB = 'rgb(167, 216, 207)';   // 중간 청록 #A7D8CF (12/25)
    if (W === 1440) {
      const L = {}; for (const r of Object.keys(SET)) L[r] = await look(r);
      ok(L['401'][0].bg === AMB && /^🧺 린넨 회수/.test(L['401'][0].t), '401 「린넨 회수」 = 🧺 청록 (' + L['401'][0].t + ')');
      ok(L['404'][0].bg === AMB && L['404'][0].o === 1, '404 「린넨회수 2세트」(띄어쓰기 없음) · 완료여도 안 흐려짐');
      ok(L['405'][0].bg !== AMB && L['405'][1].bg === AMB, '405 VIP 칩 그대로 · 두 번째 칸만 청록');
      ok(L['403'][0].bg !== AMB && !/🧺/.test(L['403'][0].t), '403 「회수(VIP린넨)」 단추 메모는 원래 색');
      ok(L['408'][0].bg !== AMB, '408 「린넨 교체」는 일반 메모');
      ok(L['402'][0].bg !== AMB, '402 「우선」 메모 색 그대로');
      await cell('409').click(); await sleep(150); await p.fill('#fmemo', '린넨 회수'); await p.press('#fmemo', 'Enter'); await sleep(400);
      const L9 = await look('409'); ok(L9[0] && L9[0].bg === AMB, '메모 칸에 「린넨 회수」 Enter → 바로 청록');
      await p.keyboard.press('Escape'); await p.mouse.click(5, 5); await sleep(3500);
    }
    await cell('401').scrollIntoViewIfNeeded(); await sleep(200);
    const b0 = await cell('401').boundingBox();
    await p.screenshot({ path: OUT + '/린넨회수_' + W + '.png', clip: { x: 0, y: Math.max(0, b0.y - 160), width: W, height: Math.min(320, b0.height + 180) } });
    ok(!p.errs.length, W + 'px 오류 없음' + (p.errs.length ? ' ' + p.errs[0] : ''));
    await p.context().close();
  }
  await b.close();
  console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
