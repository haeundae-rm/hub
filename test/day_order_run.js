// 📅 날짜 줄 순서 시험 (2026-12-22) — node test/day_order_run.js (가명)
//   앞날 하나(오늘+7)만 먼저 표기돼 저장된 상태에서도 날짜 줄이 1 → 말일 순서대로인지 (12/22 「22일 다음 29일」 사례)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const NOW = '2026-12-22T09:00:00+09:00', TODAY = '2026-12-22', AHEAD = '2026-12-29';
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const day = (d, st) => ({ date: d, src: 'app', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => [r, [st, st === '1' ? '가람' : '', '', '', 0, 0]])), xl: {}, cards: [], groups: [], roster: ['가람', '나래'], at: Date.parse(NOW) });
const SEED = { 'meta/rsync': { on: true, at: Date.parse(NOW) }, ['jbr/' + AHEAD]: day(AHEAD, '4') };
for (let i = 1; i <= 22; i++) { const d = '2026-12-' + String(i).padStart(2, '0'); SEED['jbr/' + d] = day(d, '1'); }
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1500, height: 950 } });
  await ctx.clock.install({ time: new Date(NOW) });
  await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, SEED);
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 10000 });
  const read = () => p.evaluate(() => [...document.querySelectorAll('#days [data-d]')].map(x => +x.dataset.d.slice(8)));
  const want = Array.from({ length: 31 }, (_, i) => i + 1).join();
  const L = await read(); console.log('  날짜 줄: ' + L.join(' ')); ok(L.join() === want, '1일 → 31일 순서대로');
  await p.click('#days [data-d="' + AHEAD + '"]'); await p.waitForTimeout(300);
  ok((await read()).join() === want, '29일을 눌러도 순서 그대로');
  ok(await p.evaluate(d => { const x = document.querySelector('#days [data-d="' + d + '"]').classList; return x.contains('on') && x.contains('pre') && !x.contains('fut'); }, AHEAD), '29일 = 미리 표기된 날 그대로 (자료 안 바뀜)');
  if (process.argv[2]) await p.locator('#days').screenshot({ path: process.argv[2] });
  ok(!errs.length, '화면 오류 없음 ' + errs.join(' | '));
  await b.close(); console.log(pass + ' 통과 · ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
