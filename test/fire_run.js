// 95% 불꽃: 넘기 전엔 없음, 넘으면 하루 한 번, 끝나면 날씨 그림으로 돌아옴 (2027-01-02) — node test/fire_run.js  (가명 · 만든 자료, 시계 흉내)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/', OUT = '/tmp/fire_run'; fs.mkdirSync(OUT, { recursive: true });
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
  const open = async (w, h, many, tweak, hm = '10:23') => {
    const c = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: h } });
    await c.addInitScript(s => { window.__seed = s; window.__live = 1; window.__hubFast = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' })); }, tweak ? tweak(seed(many)) : seed(many));
    await c.route('**/*', route => {
      const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const [app, ...x] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = x.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.css$/.test(file) ? 'text/css' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) });
    });
    await c.clock.install({ time: at(hm) });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); await p.goto(BASE + 'hub/'); await p.clock.runFor(4000); await p.waitForSelector('.hb7-hero .dn', { timeout: 15000 }); await p.clock.runFor(2000); return p;
  };
  const day = (n, hm) => s => { const k = 'days/' + D + '/recs/'; Object.keys(s).forEach(x => x.startsWith(k) && delete s[x]); rooms.slice(0, n).forEach((x, i) => { s[k + 'r' + i] = { room: x.room, maid: x.name, status: '완료', issues: [], memo: '', at: at('09:10') + i * (at(hm) - at('09:15')) / n }; }); return s; };
  const wx = p => p.evaluate(() => { const c = { current: { temperature_2m: 1, weather_code: 0, is_day: 1 } }; window.__wx = c; window.dispatchEvent(new CustomEvent('wx', { detail: c })); });
  const st = p => p.evaluate(() => { const b = document.querySelector('.fx95'), w = document.querySelector('.hb7-hero .fx:not(.fx95)'); return { fire: !!b, on: b ? +b.style.opacity : 0, wx: w ? w.style.opacity : null, in: b ? !!b.closest('.hb7-hero') : null }; });
  const go = async (n, hm, w = 1440, h = 900) => { const p = await open(w, h, false, day(n, hm), hm); await wx(p); return p; };
  const ever = async (p, ms) => { let f = false; for (let i = 0; i < ms; i += 500) { f = f || (await st(p)).fire; await p.clock.runFor(500); } return f; };
  await Promise.all([
    (async () => { const p = await go(348, '17:40'); ok(!(await ever(p, 7000)), '94.8% (348/367) → 안 터짐'); ok(!p.errs.length, '오류 없음 ' + p.errs.join()); })(),
    (async () => { const p = await go(360, '11:30'); ok(!(await ever(p, 7000)), '낮 12시 전에는 안 터짐'); })(),
    (async () => {
      const p = await go(349, '17:40'); let s; for (let i = 0; i < 12 && !(s = await st(p)).fire; i++) await p.clock.runFor(500); ok(s.fire && s.in, '95% (349/367) → 터짐');
      await p.clock.runFor(7000); s = await st(p); ok(!s.fire && s.wx === '', '끝나면 눈으로 돌아옴 ' + JSON.stringify(s)); ok(!(await ever(p, 7000)), '다시 안 터짐');
      await p.reload(); await p.clock.runFor(5000); ok(!(await ever(p, 7000)), '새로고침해도 그날은 안 터짐');
ok(!p.errs.length, '오류 없음 ' + p.errs.join());
    })(),
    ...[[1440, 900], [1093, 614], [1000, 700], [390, 844]].map(async ([w, h]) => {   // 다시 보기(?fx=fire)로 도는 중간을 봄
      const p = await open(w, h, false, day(349, '17:40'), '17:40'); await p.goto(BASE + 'hub/?fx=fire'); let s; await p.clock.runFor(1000); await wx(p);
      for (let i = 0; i < 40 && !(s = await st(p)).fire; i++) await p.clock.runFor(150); ok(s.fire, w + 'px ?fx=fire 다시 보기');
      await p.clock.runFor(1100); await p.evaluate(() => { const m = document.getElementById('main'), x = m.innerHTML; m.innerHTML = x; m.querySelectorAll('.fx').forEach(e => e.remove()); }); await p.clock.runFor(900);
      s = await st(p); ok(s.fire && s.in && s.on > .9 && s.wx !== null && +s.wx < .1, w + 'px 눈은 옅어지고, 판을 새로 그려도 이어짐 ' + JSON.stringify(s));
      const e = await p.evaluate(() => [document.documentElement.scrollWidth - innerWidth, innerWidth >= 1000 ? document.documentElement.scrollHeight - innerHeight : 0]); ok(e[0] <= 0 && e[1] <= 0, w + 'px 화면 안 밀림'); await p.screenshot({ path: OUT + '/fire_' + w + '.png' }); ok(!p.errs.length, '오류 없음 ' + p.errs.join());
    }),
    (async () => { const p = await go(367, '20:30', 390, 844); ok(await ever(p, 7000), '100%, 휴대폰, 밤에 처음 열어도 한 번'); ok(!p.errs.length, '오류 없음 ' + p.errs.join()); })()
  ]);
  console.log('통과 ' + pass + ' · 실패 ' + fail); await b.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
