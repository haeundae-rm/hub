// 「비품교체」 메모 색 시험 (2026-12-26 소장님): 메모에 「비품교체」 → 차분한 황토 · 다른 메모 색과 안 겹침 · 완료여도 안 흐려짐
//   node test/bipum_memo_run.js [사진 폴더]   — 이름은 모두 가명
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: process.env.HUB || path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.argv[2] || '/tmp/bipum'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const SET = { '401': ['1', '가람', '비품교체', '', 0], '402': ['1', '가람', '우선', '', 0], '403': ['1', '가람', '린넨 회수', '', 0], '404': ['1', '나래', '비품 교체 2개', '', 1],
  '405': ['2', '나래', 'VIP', '비품교체', 0], '406': ['2', '나래', '비품교체', '', 0], '407': ['1', '다솜', '시설(전등)', '', 0], '408': ['1', '다솜', '비품 확인', '', 0], '409': ['4', '다솜', '', '', 0], '410': ['1', '다솜', '악취(담배)', '비품교체', 0],
  '411': ['4', '다솜', '비품교체', '', 0], '412': ['1', '다솜', '린넨 회수\n비품교체', '', 0], '413': ['1', '다솜', '르씨엘', '', 0], '414': ['1', '다솜', '우선', '비품교체', 0], '415': ['3', '다솜', '비품교체', '', 0], '416': ['1', '다솜', '* 비품교체 먼저', '', 0] };
const SEED = { ['jbr/' + TODAY]: { date: TODAY, src: 'app', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => { const v = SET[r]; return [r, v ? [v[0], v[1], v[2], v[3], v[4], 0] : ['1', '', '', '', 0, 0]]; })), xl: {}, cards: [{ n: '가람', u: '10' }, { n: '나래', u: '9' }, { n: '다솜', u: '11' }], groups: [], roster: ['가람', '나래', '다솜'], at: Date.now() } };
async function ctxOf(b, vp) {
  const ctx = await b.newContext(Object.assign({ deviceScaleFactor: 2, locale: 'ko-KR', timezoneId: 'Asia/Seoul' }, vp));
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
    const CLAY = 'rgb(223, 174, 149)', LIN = 'rgb(167, 216, 207)';   // 차분한 황토 #DFAE95 · 린넨 청록
    if (W === 1440) {
      const L = {}; for (const r of Object.keys(SET)) L[r] = await look(r);
      ok(L['401'][0].bg === CLAY && /^비품교체/.test(L['401'][0].t), '401 「비품교체」 = 황토');
      ok(L['404'][0].bg === CLAY && L['404'][0].o === 1, '404 「비품 교체 2개」(띄어 씀) · 완료여도 안 흐려짐');
      ok(L['405'][0].bg !== CLAY && L['405'][1].bg === CLAY, '405 VIP 칩 그대로 · 둘째 칸만 황토');
      ok(L['412'].length === 2 && L['412'][0].bg === LIN && L['412'][1].bg === CLAY, '412 한 메모 두 줄(린넨 회수 · 비품교체) = 칩 두 개, 각자 색');
      ok(['402', '403', '407', '408', '413'].every(r => L[r][0].bg !== CLAY), '우선 · 린넨 · 시설 · 「비품 확인」 · 르씨엘은 원래 색');
      ok(L['416'].length === 1 && L['416'][0].bg !== CLAY && /❗/.test(L['416'][0].t), '416 「*」 중요 메모는 빨강 그대로');
      await cell('409').click(); await sleep(150); await p.fill('#fmemo', '비품교체'); await p.press('#fmemo', 'Enter'); await sleep(400);
      const L9 = await look('409'); ok(L9[0] && L9[0].bg === CLAY, '메모 칸에 「비품교체」 Enter → 바로 황토');
      await p.keyboard.press('Escape'); await p.mouse.click(5, 5); await sleep(3500);
    }
    const cut = await p.evaluate(() => [...document.querySelectorAll('.c[data-i] .mm span')].filter(s => /비품/.test(s.textContent)).filter(s => { const a = s.getBoundingClientRect(), c = s.closest('.c').getBoundingClientRect(); return s.scrollHeight > s.clientHeight + 1 || a.bottom > c.bottom + 1 || a.right > c.right + 1; }).map(s => s.closest('.c').textContent));
    ok(!cut.length, W + 'px 비품교체 글자가 칸 밖으로 안 넘치고 안 잘림 ' + cut.join(' | '));
    let b0 = null;   // 화면이 다시 그려지는 순간과 겹치면 한 번 더
    for (let k = 0; k < 10 && !b0; k++) { try { await cell('401').evaluate(e => e.scrollIntoView({ block: 'center' })); await sleep(200); b0 = await cell('401').boundingBox({ timeout: 2000 }); } catch (e) { await sleep(200); } }
    await p.screenshot({ path: OUT + '/비품교체_' + W + '.png', clip: { x: 0, y: Math.max(0, b0.y - 160), width: W, height: Math.min(320, b0.height + 180) } });
    ok(!p.errs.length, W + 'px 오류 없음' + (p.errs.length ? ' ' + p.errs[0] : ''));
    await p.context().close();
  }
  await b.close();
  console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
