// 🟣 늦은퇴실 자동 퇴실 시험 (2026-12-24) — node test/late_auto_run.js  (가명 · 만든 자료, 시계 흉내)
//   하비스 녹색 20초 → meta/late_{날}.rooms.{호실}.out · 다시 재실 → 되돌림 · 되돌린 방은 다시 안 누름 · 지정 전 감지 / 처음부터 녹색 / 손으로 4 = 그대로 · 창 두 개 = 같은 시각
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const R = require('../cloud/functions/rmpush');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/', OUT = '/tmp/late_auto'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const D = '2026-12-24', T0 = Date.parse(D + 'T11:00:00+09:00'), NAMES = ['가람', '나래', '다솜', '라온'];
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const L = (at, o) => Object.assign({ at, out: false, outAt: 0, outHm: '', by: '소장', set: T0 - 3600e3 }, o);
const SEED = { 'meta/rsync': { on: true, at: T0 },
  ['jbr/' + D]: { date: D, src: 'app', rooms: ROOMS, r: Object.fromEntries(ROOMS.map((r, i) => [r, ['4', r === '1206' ? '' : NAMES[i % 4], '', '', 0, 0]])), xl: {}, cards: [], groups: [], roster: NAMES, at: T0 },
  ['meta/late_' + D]: { date: D, rooms: { 1201: L('13:00'), 1202: L('13:00'), 1203: L('13:00', { set: T0 + 3600e3 }), 1204: L(''), 1205: L(''), 1206: L('') } },
  ['exitw/' + D]: { date: D, at: T0, rooms: {} } };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1288, height: 900 } });
  await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' })); }, SEED);
  await ctx.route('**/*', route => {
    const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    return route.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.css$/.test(file) ? 'text/css' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  await ctx.clock.install({ time: T0 });
  const open = async () => { const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 15000 }); await p.clock.runFor(5000); return p; };
  const p = await open(), q = await open();
  const now = pg => pg.evaluate(() => Date.now());
  const late = (r, pg) => (pg || p).evaluate(o => JSON.parse(JSON.stringify(window.__seed['meta/late_' + o.d].rooms[o.r])), { d: D, r });
  const st = r => p.evaluate(o => window.__seed['jbr/' + o.d].r[o.r][0], { d: D, r });
  const ex = (pg, r, v) => pg.evaluate(o => { const s = window.__seed['exitw/' + o.d]; s.rooms[o.r] = Object.assign({}, o.v.hm ? {} : s.rooms[o.r], o.v); window.__fsFire(); }, { d: D, r, v });
  const at = await now(p);
  for (const pg of [p, q]) await ex(pg, '1201', { hm: '11:00', at, from: '재실' });
  await ex(p, '1202', { hm: '11:00', at, from: '재실' }); await ex(p, '1203', { hm: '11:00', at, from: '재실' }); await ex(p, '1204', { hm: '11:00', at, from: '처음' }); await ex(p, '1205', { hm: '11:00', at, from: '외출' }); await ex(p, '1206', { hm: '11:00', at, from: '재실' });
  const before = await p.evaluate(d => JSON.parse(JSON.stringify(window.__seed['meta/late_' + d])), D);
  await p.clock.runFor(8000);
  ok(await st('1201') === '1' && !(await late('1201')).out, '녹색 8초: 「1」은 바로 · 늦은퇴실 알림은 아직');
  const i5 = ROOMS.indexOf('1205'); await p.click('.c[data-i="' + i5 + '"]'); await p.keyboard.press('4'); await p.clock.runFor(500);
  await p.clock.runFor(20000); await q.clock.runFor(30000);
  const a = await late('1201'), a2 = await late('1201', q);
  ok(a.out && a.auto && a.outAt === at && a.outHm === '11:00' && a.at === '13:00', '녹색 20초 넘음 → 퇴실 자동 (감지 시각 11:00 · 예정 13:00 그대로)');
  ok(a2.out && a2.outAt === a.outAt, '창 두 개가 적어도 같은 시각 → 두 번 안 울림');
  const after = await p.evaluate(d => JSON.parse(JSON.stringify(window.__seed['meta/late_' + d])), D);
  const ev = R.fresh('late', before, after, await now(p)), pl = R.plan(ev, { 1201: ['가람'] }, {}, {}, {}, [{ id: 'x', data: { name: '가람', token: 't', at: await now(p) } }], await now(p));
  ok(pl.msgs.some(m => m.room === '1201' && /정비 가능해요/.test(m.body)), '서버 함수(그대로): 담당 메이드에게 「정비 가능해요」');
  ok(!R.fresh('late', after, after, await now(p)).length, '같은 내용이 다시 저장돼도 또 안 보냄');
  ok(!(await late('1203')).out, '지정하기 전에 뜬 녹색 → 안 누름');
  ok(!(await late('1204')).out, '감시 켤 때 이미 녹색(처음) → 안 누름');
  ok(await st('1205') === '4' && !(await late('1205')).out, '사람이 4로 되돌린 방 → 안 누름');
  ok((await late('1206')).out, '담당 없는 방 → 퇴실 표시 (나중에 배정된 메이드 화면에 보임)');
  console.log('  되돌리기');
  await ex(p, '1202', { rv: { hm: '11:02', at: (await now(p)) + 1, to: '재실' } }); await p.clock.runFor(7000);
  const c = await late('1202'); ok(!c.out && c.outAt === 0 && await st('1202') === '4', '다시 재실 → 퇴실 표시 · 「1」 되돌림');
  const at2 = await now(p); await ex(p, '1202', { hm: '11:03', at: at2, from: '재실' }); await p.clock.runFor(30000);
  ok((await late('1202')).out && (await late('1202')).outAt === at2, '진짜 퇴실이 다시 뜨면 새로 알림');
  await p.evaluate(d => window.JBR.late.out(d, '1201', false), D); await p.clock.runFor(30000);
  ok(!(await late('1201')).out && await st('1201') === '1', '사람이 「되돌리기」 → 같은 감지로 다시 안 누름');
  await p.evaluate(d => window.JBR.late.out(d, '1204', true), D);
  const m = await late('1204'); ok(m.out && !m.auto && m.outBy === '소장', '직접 누르는 「퇴실했어요」는 그대로');
  for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await p.clock.runFor(500);
    if (w === 1000) { await p.click('[data-memo="늦은퇴실"]'); await p.clock.runFor(500); await p.click('#mpop [data-mpx="list"]'); await p.clock.runFor(500); }
    await p.screenshot({ path: OUT + '/' + w + '.png' }); }
  ok(/1202 퇴실 11:03 자동/.test((await p.innerText('body')).replace(/\s+/g, ' ')), '늦은퇴실 목록에 「퇴실 11:03 자동」');
  ok(!p.errs.length && !q.errs.length, '화면 오류 없음 ' + p.errs.concat(q.errs).join(' / '));
  await b.close(); console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
