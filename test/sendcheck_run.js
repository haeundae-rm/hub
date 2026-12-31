// 📱 보내기 전 전체 확인 시험 (2026-12-31) — CHROME=… RM=../rm node test/sendcheck_run.js  (가명)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM ? path.resolve(process.env.RM) : path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/', OUT = '/tmp/sendcheck_shots'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); }, sleep = ms => new Promise(r => setTimeout(r, ms));
const day = t => new Date(t + 9 * 3600e3).toISOString().slice(0, 10), now = Date.now(), TODAY = day(now), YD = day(now - 864e5), T1 = day(now + 864e5);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const mk = (st, nm, done, yl) => [st, nm || '', '', '', done || 0, yl || 0];
const r = {}, y = {}, s = {}; ROOMS.forEach(k => { r[k] = mk('', ''); y[k] = mk('1', '나래', 1); s[k] = 'w'; });
const put = (k, st, c, o = {}) => { r[k] = mk(st, o.nm == null ? '가람' : o.nm, o.done, o.yl); s[k] = c; if (o.y) y[k] = o.y; };
put('1201', '3', 'o'); put('1202', '1', 'x'); put('1203', '4', 'o'); put('1204', '1', 'g'); put('1205', '3', 'g', { y: mk('1', '나래') }); put('1206', '3', 'g'); put('1207', '4', 'w'); put('1208', '1', 'o', { done: 1 }); put('1209', '2', 'g'); put('1210', '', 'o', { nm: '', yl: 1 }); put('1211', '', 'o', { nm: '' }); put('1212', '', 'o');
const seed = (o = {}) => Object.assign({ 'meta/rsync': { on: true, at: now }, 'exitw_board/now': { at: now, day: TODAY, ver: 'test', n: ROOMS.length, s },
  ['jbr/' + YD]: { date: YD, src: 'app', file: '', rooms: ROOMS, r: y, xl: {}, cards: [], groups: [], roster: [], at: now - 864e5 },
  ['jbr/' + TODAY]: { date: TODAY, src: 'app', file: '', rooms: ROOMS, r, xl: {}, cards: [{ n: '가람', u: 9, in: false }], groups: [], roster: ['가람'], asg: { put: 1 }, at: now } }, o);
async function open(b, sd) {
  const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
  await ctx.addInitScript(s => { let ps = null; try { if (window.parent !== window) ps = window.parent.__seed; } catch (e) {} window.__seed = ps || s; window.__live = 1; window.__hubFast = 1; window.__dlgReal = 1; }, sd);
  await ctx.route('**/*', async route => { const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f); if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.json$/.test(file) ? 'application/json' : /\.css$/.test(file) ? 'text/css' : 'application/octet-stream'; return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) }); });
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e)));
  await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('[data-jlogin]'); await p.click('[data-jwho="0"]'); await p.fill('#jpw', 'pw'); await p.click('[data-jlogin]'); await p.waitForSelector('.c[data-i]'); await sleep(1500); return p;
}
const dlg = async p => { await p.click('[data-jsend]'); await p.waitForSelector('.uid', { timeout: 8000 }); return p.innerText('.uid'); };
(async () => {
  const src = fs.readFileSync(path.join(ROOT.hub, 'jbr/sendcheck.js'), 'utf8').replace(/'\.\/draftfill\.js\?v=[^']*'/, "'" + require('url').pathToFileURL(path.join(ROOT.hub, 'jbr/draftfill.js')).href + "'");
  fs.writeFileSync(OUT + '/m.mjs', src); const M = await import(OUT + '/m.mjs');
  console.log('① 계산'); const q = M.compare({ r, y, s, at: now, xt: {} }), B = q.bad.map(o => o.r).join(), C = q.chk.map(o => o.r).join();
  ok(B === '1201,1202,1212', '손님이 계신데 나간 방: 3·1·공실 배정 → ' + B); ok(C === '1206,1207,1209', '안 맞는 방: 이월인데 전날 완료 · 공실 · 재실인데 녹색 → ' + C); ok(q.n === ROOMS.length, '전 객실 ' + q.n);
  ok(M.compare({ r: { 1204: mk('1', '가람') }, y, s: { 1204: 'g' }, at: 100, xt: { 1204: { hm: '09:00', at: 50, rv: { at: 200 } } } }).bad.length === 1, '색 한 장 뒤에 다시 재실 감지가 왔으면 그것이 먼저');
  ok(M.compare({ r: { 1204: mk('1', '가람') }, y, s: {}, at: 1, xt: {} }).chk.length === 1, '색을 못 읽은 배정 방도 알려 줌');
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  console.log('② 안 맞는 방이 있을 때'); let p = await open(b, seed()), t = await dlg(p);
  ok(/⛔ 손님이 계신데 나간 방으로 적힌 방 3실/.test(t) && /1201호 \(가람\)/.test(t) && /⚠ 하비스와 안 맞는 방 3실/.test(t), '확인 창에 호실 · 까닭'); ok(/돌아가기/.test(t) && /그대로 보내기/.test(t), '단추 두 개');
  await p.screenshot({ path: OUT + '/1_안맞는방.png' }); await p.click('.uid .bt button:first-child'); await sleep(1500); ok(!(await p.$('#asgx iframe')) && !(await p.evaluate(() => window.__seed['uploads/latest'])), '돌아가기 = 안 보냄');
  await dlg(p); await p.click('.uid .bt .ok'); await sleep(800); ok(/embed=send/.test(await p.$eval('#asgx iframe', x => x.getAttribute('src')).catch(() => '')), '그대로 보내기 = 보냄'); ok(!p.errs.length, '오류 없음 ' + p.errs.join(' '));
  console.log('③ 다 맞을 때 · 소식 없음 · 내일'); const g = {}, gs = {}; ROOMS.forEach(k => { g[k] = mk('', ''); gs[k] = 'w'; }); g[1204] = mk('1', '가람'); gs[1204] = 'g'; const J = d => Object.assign({}, seed()['jbr/' + TODAY], { date: d, r: g });
  p = await open(b, seed({ ['jbr/' + TODAY]: J(TODAY), 'exitw_board/now': { at: now, s: gs } })); t = await dlg(p); ok(/✅ 전 객실/.test(t) && !/⛔|⚠/.test(t), '안 맞는 방 없음'); await p.screenshot({ path: OUT + '/2_다맞음.png' });
  p = await open(b, seed({ 'exitw_board/now': { at: now - 9 * 6e4, s } })); t = await dlg(p); ok(/전체 확인을 못 했어요/.test(t) && /직접 확인함, 보내기/.test(t), '소식이 묵음 → 못 했다고 알림'); await p.screenshot({ path: OUT + '/3_소식없음.png' });
  p = await open(b, seed({ ['jbr/' + T1]: J(T1) })); if (T1.slice(0, 7) !== TODAY.slice(0, 7)) { const k = '[data-mon="' + T1.slice(0, 7) + '"]'; if (!(await p.locator(k).first().isVisible().catch(() => false))) await p.locator('button', { hasText: +TODAY.slice(5, 7) + '월 ▾' }).first().click(); await p.locator(k).first().click(); await sleep(400); } await p.click('#days [data-d="' + T1 + '"]'); await sleep(400); t = await dlg(p); ok(/아직 오늘이 아니어서/.test(t), '내일 것은 못 맞춰 본다고 알림');
  await b.close(); console.log('\n' + pass + ' 통과 · ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
