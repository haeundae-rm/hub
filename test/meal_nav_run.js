// 주간 식단표 ‹ › 단추 (2026-12-27): 날짜 글줄이 단추를 덮어 PC 에서 안 눌리던 것 — node test/meal_nav_run.js  (가명 · 만든 자료)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/', OUT = '/tmp/meal_nav'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const D = '2026-12-27', at = h => Date.parse(D + 'T' + h + ':00+09:00');
const rooms = Array.from({ length: 367 }, (_, i) => ({ room: String((4 + i % 28) * 100 + 5 + Math.floor(i / 28)), name: '메이드' + i % 40 }));
function seed(many) {
  const s = { 'meta/relay': { ok: true, at: at('10:22') }, 'sup_meta/relay': { ok: true, at: at('10:20') }, 'meta/rsync_srv': { mode: 'live', runMode: 'live', state: 'ok', at: at('10:23') },
    'uploads/latest': { date: D, state: 'done', doneAt: at('08:20'), who: '소장', rooms: 367, maids: 40 }, ['days/' + D]: { maids: Array.from({ length: 40 }, (_, i) => '메이드' + i) },
    ['uploads/rep_' + D]: { rooms }, ['sup/' + D]: { plan: [{ d: D, w: '정비보조A', m: '메이드1', n: 10, r: '405' }] }, ['errors/e1']: { day: D, name: '메이드1' } };
  [1, 2, 3].forEach(i => { s['lost/x' + i] = { date: D, room: '50' + i, item: '우산', chk: false, at: at('09:4' + i) }; });
  rooms.slice(0, 27).forEach((x, i) => { s['days/' + D + '/recs/r' + i] = { room: x.room, maid: x.name, status: many && i < 4 ? '이상' : '완료', issues: many && i < 4 ? ['욕실'] : [], memo: '', at: at('09:10') + i * 15e4 }; });
  for (let i = 0; i < 14; i++) s['notices/hub-' + i] = { src: 'hub', title: '시험 공지 ' + i, body: '', from: '2026-12-01', to: '2026-12-31' };
  if (many) { s['meta/relay'].at = s['sup_meta/relay'].at = s['meta/rsync_srv'].at = at('09:50'); s['leave_apps/a'] = { status: '대기', deleted: false }; }
  const days = {}; ['2026-12-21', '2026-12-28'].forEach(m => { for (let i = 0; i < 7; i++) { const d = new Date(Date.parse(m) + i * 864e5).toISOString().slice(0, 10); days[d] = { b: ['쌀밥', '미역국 (쇠고기:국산)', '김치'], l: ['비빔밥', '된장국', '제육볶음 (돼지고기:국산)', '김치'], d: ['쌀밥', '순두부찌개', '생선구이'] }; } });
  s['meta/meals'] = { days, notes: ['식단은 바뀔 수 있어요'], at: at('08:00') };
  return s;
}
(async () => {
  const b = await chromium.launch();
  const open = async (w, h, many) => {
    const c = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: h }, hasTouch: w < 900 });
    await c.addInitScript(s => { window.__seed = s; window.__live = 1; window.__hubFast = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' })); }, seed(many));
    await c.route('**/*', route => {
      const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const [app, ...x] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = x.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.css$/.test(file) ? 'text/css' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) });
    });
    await c.clock.install({ time: at('10:23') });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); await p.goto(BASE + 'hub/'); await p.clock.runFor(4000); await p.waitForSelector('.hb7-hero', { timeout: 15000 }); await p.clock.runFor(2000); return p;
  };
  const go = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.clock.runFor(2500); };

  for (const [w, h] of [[390, 844], [820, 1100], [1000, 720], [1093, 720], [1288, 720], [1440, 738], [1920, 950]]) {
    const p = await open(w, h); await go(p, '#meal');
    // 단추 네 귀퉁이 안쪽과 가운데에서 맨 위에 있는 게 단추 자신인지
    const clear = () => p.evaluate(() => Array.from(document.querySelectorAll('.ml-nav button')).every(b => { const r = b.getBoundingClientRect(); return [[.15, .15], [.85, .15], [.5, .5], [.15, .85], [.85, .85]].every(([x, y]) => b.contains(document.elementFromPoint(r.left + r.width * x, r.top + r.height * y))); }));
    const range = () => p.evaluate(() => document.querySelector('.ml-range').textContent);
    ok(await clear(), w + ' 단추 위를 덮는 것이 없음');
    for (const [a, want] of [['next', '12/28'], ['next', '1/4'], ['prev', '12/28'], ['prev', '12/21'], ['prev', '12/14'], ['next', '12/21']]) {
      const r = await p.locator('[data-ml=' + a + ']').boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2;
      if (w < 900) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y);
      await p.clock.runFor(500); const t = await range();
      ok(t.startsWith(want + ' ') && await clear(), w + ' ' + (a === 'next' ? '›' : '‹') + ' → ' + t);
    }
    await p.screenshot({ path: OUT + '/' + w + '.png' });
    ok(!p.errs.length, w + ' 오류 없음 ' + p.errs.join()); await p.context().close();
  }
  await b.close(); console.log('\n' + pass + ' 통과 · ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
