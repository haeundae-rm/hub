// 허브 첫 화면: 오래 띄워 둬도 헛경고 없음 · 확인할 것이 많아도 아래 칸 글자가 안 겹침 (2026-12-27) — node test/home_fit_run.js  (가명 · 만든 자료, 시계 흉내)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/', OUT = '/tmp/home_fit'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const D = '2026-12-27', at = h => Date.parse(D + 'T' + h + ':00+09:00');
const rooms = Array.from({ length: 367 }, (_, i) => ({ room: String((4 + i % 28) * 100 + 5 + Math.floor(i / 28)), name: '메이드' + i % 40 }));
function seed(many) {
  const s = { 'meta/relay': { ok: true, at: at('10:22') }, 'sup_meta/relay': { ok: true, at: at('10:20') }, 'meta/rsync_srv': { mode: 'live', runMode: 'live', state: 'ok', at: at('10:23') },
    'uploads/latest': { date: D, state: 'done', doneAt: at('08:20'), who: '소장', rooms: 367, maids: 40 }, ['days/' + D]: { maids: Array.from({ length: 40 }, (_, i) => '메이드' + i) },
    ['uploads/rep_' + D]: { rooms }, ['sup/' + D]: { plan: [{ d: D, w: '정비보조A', m: '메이드1', n: 10, r: '405' }] }, ['errors/e1']: { day: D, name: '메이드1' } };
  [1, 2, 3].forEach(i => { s['lost/x' + i] = { date: D, room: '50' + i, item: '우산', chk: false, at: at('09:4' + i) }; });
  rooms.slice(0, 27).forEach((x, i) => { s['days/' + D + '/recs/r' + i] = { room: x.room, maid: x.name, status: many && i < 4 ? '이상' : '완료', issues: many && i < 4 ? ['욕실'] : [], memo: '', at: at('09:10') + i * 15e4 }; });
  if (many) { s['meta/relay'].at = s['sup_meta/relay'].at = s['meta/rsync_srv'].at = at('09:50'); s['leave_apps/a'] = { status: '대기', deleted: false }; }
  return s;
}
(async () => {
  const b = await chromium.launch();
  const open = async (w, h, many) => {
    const c = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: h } });
    await c.addInitScript(s => { window.__seed = s; window.__live = 1; window.__hubFast = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' })); }, seed(many));
    await c.route('**/*', route => {
      const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const [app, ...x] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = x.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.css$/.test(file) ? 'text/css' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) });
    });
    await c.clock.install({ time: at('10:23') });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); await p.goto(BASE + 'hub/'); await p.clock.runFor(4000); await p.waitForSelector('.hb7-hero .meta', { timeout: 15000 }); await p.clock.runFor(2000); return p;
  };
  const todo = p => p.evaluate(() => Array.from(document.querySelectorAll('.hm-todo li b'), x => x.textContent));
  const redraw = async p => { await p.evaluate(() => { location.hash = '#apps'; }); await p.clock.runFor(300); await p.evaluate(() => { location.hash = ''; }); await p.clock.runFor(1000); };
  console.log('① 한참 띄워 두기: 서버가 멀쩡하면 헛경고 없음, 진짜 멈추면 뜸');
  let p = await open(1440, 900);
  ok(!(await todo(p)).some(x => /멈/.test(x)), '처음: 멈춤 경고 없음');
  let seen = [];
  for (let m = 1; m <= 25; m++) {
    await p.evaluate(() => { const n = Date.now(); window.__seed['meta/rsync_srv'].at = window.__seed['meta/relay'].at = window.__seed['sup_meta/relay'].at = n; });
    await p.clock.runFor(60e3); await redraw(p);
    seen.push(...(await todo(p)).filter(x => /멈/.test(x)));
  }
  ok(!seen.length, '25분 동안 1분마다 다시 그려도 멈춤 경고 없음 ' + seen.slice(0, 2).join(' / '));
  for (let m = 0; m < 12; m++) await p.clock.runFor(60e3);
  await redraw(p);
  ok((await todo(p)).some(x => /서버 연동이 \d+분째 멈췄어요/.test(x)), '진짜로 멈추면 12분 안에 경고: ' + (await todo(p))[0]);
  ok(!p.errs.length, '오류 없음 ' + p.errs.join()); await p.context().close();
  console.log('② 확인할 것이 많아도 글자가 안 겹침');
  for (const [w, h] of [[1000, 800], [1093, 800], [1120, 900], [1288, 860], [1288, 800], [1440, 900], [1920, 1032]]) {
    p = await open(w, h, true);
    const r = await p.evaluate(() => {
      const R = e => e.getBoundingClientRect(); let ov = 0;
      document.querySelectorAll('.hb-list').forEach(l => { const L = Array.from(l.querySelectorAll('.hb-tx')); L.forEach((x, i) => { if (R(x).bottom > (L[i + 1] ? R(L[i + 1]).top : R(l).bottom) + 1) ov++; }); });
      const T = Array.from(document.querySelectorAll('.hb7-tw a')); T.slice(0, 13).forEach((x, i) => { if (R(T[i + 1]).top - R(x).top < 11) ov++; });
      const c = document.querySelector('.hm-todo'), u = c.querySelector('ul'), s = document.querySelector('.hb-s'), m = document.querySelector('.hb-m'), f = document.querySelector('.foot');
      const flw = document.querySelector('.hb-pf .fl-w');
      return { ov, n: c.querySelectorAll('li').length, blank: Math.round(R(s).bottom - R(flw).bottom), hit: innerWidth >= 1100 && (R(c).bottom > R(m).top + 1 || R(m).bottom > R(f).top + 1), sc: u.scrollHeight - u.clientHeight, can: getComputedStyle(u).overflowY, page: document.documentElement.scrollHeight - innerHeight };
    });
    ok(!r.ov && !r.hit && r.blank < 40 && (r.sc < 2 || r.can === 'auto'), w + '×' + h + ' ' + JSON.stringify(r));
    await p.screenshot({ path: OUT + '/' + w + 'x' + h + '.png' }); await p.context().close();
  }
  await b.close(); console.log('\n통과 ' + pass + ' · 실패 ' + fail); process.exit(fail ? 1 : 0);
})();
