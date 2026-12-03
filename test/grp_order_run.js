// ⏰ 단체 목록 입실 빠른 순 시험 (2026-12-03) — W=1288 node test/grp_order_run.js
//   가명 · 만든 자료. 12/3 실제: 단체 시간 저장 뒤 Backspace 두 번에 30실 이름 · 완료 ✓ 가 지워져 메이드 카드 −5
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.env.OUT || '/tmp/grp_order_shots'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['가람', '나래', '다솜', '라온', '마루', '바다'];
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
function dayDoc(ds) {
  const r = {}; ROOMS.forEach((rm, i) => { r[rm] = [String((i % 4) + 1), i % 3 ? NAMES[i % 6] : '', '', '', 0, 0]; }); ['1201', '1202', '1203', '1204', '1205', '1206', '901', '902'].forEach((k, j) => { r[k] = ['3', NAMES[j % 6], '', '', k === '1203' ? 1 : 0, 0]; });
  return { date: ds, src: 'app', file: '', rooms: ROOMS, r, xl: {}, cards: NAMES.map(n => ({ n, u: '9', in: false })),
    groups: [{ name: '시간없는단체', time: '', rooms: '1201,1202' }, { name: '저녁단체', time: '17시', rooms: '1203,1204' }, { name: '이른단체', time: '14:00', rooms: '1205,1206' }, { name: '반단체', time: '15시반', rooms: '901' }, { name: '삼시단체', time: '15시', rooms: '902' }], roster: NAMES, at: Date.now() - 3600e3, by: '시험' };
}
const SEED = { 'meta/rsync': { on: true, at: Date.now() - 60000 } }; SEED['jbr/' + TODAY] = dayDoc(TODAY);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: +(process.env.W || 1288), height: 900 } });
  await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; }, SEED);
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
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('dialog', x => x.accept());
  await p.goto(BASE + 'hub/jbr/');
  await p.waitForSelector('[data-jlogin]'); await p.click('[data-jwho="0"]'); await p.fill('#jpw', 'pw'); await p.click('[data-jlogin]');
  await p.waitForSelector('.c[data-i]', { timeout: 8000 });
  const W = process.env.W || 1288;
  await p.click('[data-drawer="grp"]'); await sleep(300);
  const order = await p.$$eval('.glist .grp b', x => x.map(e => e.textContent));
  ok(order.join(',') === '이른단체,삼시단체,반단체,저녁단체,시간없는단체', '입실 빠른 순: ' + order.join(' → '));
  const ks = await p.$$eval('.glist .grp', x => x.map(e => e.dataset.gk));
  ok(ks.join(',') === '2,4,3,1,0', '번호(색)는 그대로: ' + ks.join(','));
  await p.click('.glist .grp[data-gk="1"] .gedb'); await sleep(300);
  ok(await p.inputValue('#gname') === '저녁단체', '✏️ 고치기 → 맞는 단체 열림');
  const sh = await p.$('.glist'); await sh.screenshot({ path: OUT + '/단체순서_' + W + '.png' });
  await p.screenshot({ path: OUT + '/전체_' + W + '.png' });
  ok(!errs.length, '오류 없음 ' + errs.join(' | '));
  console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); await b.close(); process.exit(fail ? 1 : 0);
})();
