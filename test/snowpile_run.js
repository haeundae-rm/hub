// 첫 화면 쌓인 눈 (2026-12-27): 12~2월만 · 마우스 대면 떨어짐 · 다시 그려도 이어짐 · 누르기 방해 없음 · 다른 화면/뜬 창에서는 안 나옴 — node test/snowpile_run.js  (가명 자료, 시계 흉내)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/', OUT = '/tmp/snowpile'; fs.mkdirSync(OUT, { recursive: true });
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
  const open = async (w, h, many, qs = '', touch = false) => {
    const c = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch });
    await c.addInitScript(s => { window.__seed = s; window.__live = 1; window.__hubFast = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' })); }, seed(many));
    await c.route('**/*', route => {
      const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const [app, ...x] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = x.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.css$/.test(file) ? 'text/css' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) });
    });
    await c.clock.install({ time: at('10:23') });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); await p.goto(BASE + 'hub/' + qs); await p.clock.runFor(4000); await p.waitForSelector('.hb7-hero .meta', { timeout: 15000 }); await p.clock.runFor(2000); return p;
  };
  const st = p => p.evaluate(() => window.__pile()), box = (p, q) => p.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, q);
  const go = async (p, h) => { await p.evaluate(h => { location.hash = h; }, h); await p.clock.runFor(600); };
  const M = await import('file://' + path.join(ROOT.hub, 'ui/snowpile.js')), T = (d, q) => M.pileOn(Date.parse(d + '+09:00'), q);
  console.log('① 나오는 기간');
  ok(!T('2026-11-30T23:59:00') && T('2026-12-01T00:00:00') && T('2027-01-15T12:00:00') && T('2027-02-28T23:59:00') && !T('2027-03-01T00:00:00') && !T('2027-07-01T12:00:00'), '12/1 0시 켜짐 · 2/28 까지 · 3/1 0시 꺼짐');
  ok(T('2027-07-01T12:00:00', 'on') && !T('2026-12-27T12:00:00', 'off'), '미리 보기 pile=on / off');
  for (const [w, h] of [[1000, 800], [1093, 800], [1288, 860], [1440, 900], [390, 844]]) {
    const p = await open(w, h, false); console.log('② ' + w + '×' + h);
    let a = await st(p); ok(a.n === 4 && a.idle && a.snow.every(x => x > 50), '네 칸에 쌓임, 쉬는 중 ' + JSON.stringify(a));
    await p.screenshot({ path: OUT + '/' + w + '.png' });
    const b = await box(p, '.hb7-hero');
    await p.mouse.move(b.x + 60, b.y - 40); await p.clock.runFor(100);
    for (let i = 0; i <= 12; i++) { await p.mouse.move(b.x + 60 + b.w * .45 * i / 12, b.y - 3); await p.clock.runFor(33); }
    let c = await st(p); ok(c.balls > 5 && c.dust > 10 && c.snow[0] < a.snow[0] * .85, '쓸면 떨어짐 ' + JSON.stringify(c));
    await p.screenshot({ path: OUT + '/' + w + '_hit.png' });
    await p.mouse.move(b.x + b.w / 2, b.y + b.h / 2); await p.clock.runFor(3500); c = await st(p);
    await p.evaluate(() => { const m = document.querySelector('#main'); m.innerHTML = m.innerHTML; }); await p.clock.runFor(200);
    let d = await st(p); ok(d.n === 4 && d.snow.every((x, i) => Math.abs(x - c.snow[i]) < 25), '새 숫자로 다시 그려도 무너진 모양 그대로 ' + c.snow + ' → ' + d.snow);
    await p.clock.runFor(75000); d = await st(p); ok(d.idle && d.balls === 0 && Math.abs(d.snow[0] - a.snow[0]) < 15, '다시 다 쌓이고 쉼 ' + JSON.stringify(d));
    const hit = await p.evaluate(b => !!document.elementFromPoint(b.x + b.w / 2, b.y + 2).closest('.hb7-hero') && document.documentElement.scrollWidth <= innerWidth, b); ok(hit, '눈 위를 눌러도 칸이 받음 · 옆으로 안 넘침');
    if (w === 1440) {
      const align = await p.evaluate(() => { const c = document.querySelector('.snowp canvas').getBoundingClientRect(), h = document.querySelector('.hb7-hero').getBoundingClientRect(); return Math.abs(c.top + 26 - h.top) + Math.abs(c.left + 6 - h.left); }); ok(align < 1, '눈 자리가 칸에 맞음 ' + align);
      await p.evaluate(() => { const v = document.createElement('div'); v.className = 'vp'; document.body.appendChild(v); }); await p.mouse.move(b.x + 30, b.y - 3); await p.mouse.move(b.x + 200, b.y - 3, { steps: 6 }); await p.clock.runFor(60);
      ok((await st(p)).balls === 0, '뜬 창 안에서는 반응 안 함'); await p.evaluate(() => document.querySelector('.vp').remove());
      await go(p, '#people'); ok((await st(p)).n === 0, '안쪽 화면에는 눈 없음'); await go(p, ''); ok((await st(p)).n === 4, '첫 화면으로 오면 다시');
      await p.setViewportSize({ width: 1288, height: 860 }); await p.clock.runFor(500); const e = await p.evaluate(() => { const c = document.querySelector('.snowp canvas').getBoundingClientRect(), h = document.querySelector('.hb7-hero').getBoundingClientRect(); return Math.abs(c.top + 26 - h.top) + Math.abs(c.width - 12 - h.width); }); ok(e < 3, '창 크기를 바꿔도 맞음 ' + e);
      await p.mouse.click(b.x + 100, b.y + 6); await p.clock.runFor(500); ok(/work/.test(await p.evaluate(() => location.hash)), '눈 바로 아래를 누르면 화면이 열림');
    }
    ok(!p.errs.length, '오류 없음 ' + p.errs.join()); await p.context().close();
  }
  { console.log('③ 휴대폰 손가락'); const p = await open(390, 844, false, '', true), cdp = await p.context().newCDPSession(p), T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const b = await box(p, '.hb7-hero'), a = await st(p), y = b.y + b.h * .6;
    await T('touchStart', b.x + 40, y); await p.clock.runFor(16); ok((await st(p)).snow[0] === a.snow[0], '숫자 자리를 짚기만 하면 그대로');
    for (let i = 1; i <= 12; i++) { await T('touchMove', b.x + 40 + i * 23, y); await p.clock.runFor(30); } await T('touchEnd'); await p.clock.runFor(60);
    let c = await st(p); ok(c.snow[0] < a.snow[0] * .5 && c.balls > 5, '칸 가운데를 옆으로 한 번 쓸면 그 위 눈이 절반 넘게 떨어짐 ' + a.snow[0] + ' → ' + c.snow[0]); await p.screenshot({ path: OUT + '/390_swipe.png' });
    ok(await p.evaluate(() => !location.hash), '쓸어도 화면이 열리지 않음');
    await p.clock.runFor(75000); await p.waitForTimeout(100); const a2 = await st(p);
    await T('touchStart', 200, 600); for (let i = 1; i <= 15; i++) { await T('touchMove', 200, 600 - i * 18); await p.clock.runFor(30); await p.waitForTimeout(20); } await T('touchEnd'); await p.waitForTimeout(150); await p.clock.runFor(60);
    c = await st(p); const top = await p.evaluate(() => scrollY); ok(top > 150, '화면 내리기 그대로 됨 ' + top); ok(c.snow[3] < a2.snow[3] * .85, '화면을 내리면 눈이 떨어짐 ' + a2.snow + ' → ' + c.snow);
    await p.evaluate(() => scrollTo(0, 0)); await p.clock.runFor(200); await p.touchscreen.tap(b.x + 100, b.y + 40); await p.clock.runFor(500); ok(/work/.test(await p.evaluate(() => location.hash)), '톡 누르면 화면이 열림');
    ok(!p.errs.length, '오류 없음 ' + p.errs.join()); await p.context().close(); }
  { const p = await open(1440, 900, false, '?pile=off'); ok((await st(p)).n === 0 && !(await p.evaluate(() => document.querySelector('.snowp canvas'))?.length), '끄면 눈 없음'); await p.context().close(); }
  await b.close(); console.log('\n통과 ' + pass + ' · 실패 ' + fail); process.exit(fail ? 1 : 0);
})();
