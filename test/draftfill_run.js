// 🪄 초안 자동 채우기 시험 (2026-12-30) — node test/draftfill_run.js  (가명 · 만든 자료, 시계는 그날 05:10 으로 맞춤)
//   ① 방별 규칙(계산만) ② 「🌙 초안」 → 하비스 색 × 전날 정비보고서 ③ 띠 · 확인할 방 · 손댄 방 지키며 다시 맞추기 · 되돌리기
//   ④ 소식 없으면 예전처럼 전 객실 4 ⑤ 미리 표기한 날 ⑥ 자동 배정 넣은 날은 안 건드림 ⑦ 화면 폭 1000 · 1093 · 1288 · 1440 사진
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/', OUT = process.env.OUT || '/tmp/draftfill_shots'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DS = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), NOW = Date.parse(DS + 'T05:10:00+09:00'), OFF = NOW - Date.now();
const add = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10), Y = add(DS, -1);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const NM = ['가람', '나래', '다솜', '라온', '마루', '바다'];
// 전날 보고서 · 색: 앞 방들은 경우마다 하나씩, 나머지는 섞어서
const CASE = {   // 호실: [전날 6칸, 색, 오늘 감지, 바라는 상태, 확인 여부]
  2001: [['1', '가람', '', '', 0, 0], 'g', null, '3', 0], 2002: [['1', '가람', '', '', 1, 0], 'g', { hm: '03:20', at: NOW - 6e6, from: '재실' }, '1', 0],
  2003: [['4', '', '', '', 0, 0], 'o', null, '4', 0], 2004: [['4', '나래', '', '', 1, 0], 'x', null, '4', 0], 2005: [['1', '나래', '', '', 1, 0], 'w', null, '', 0],
  2006: [['4', '', '', '', 0, 0], 'g', { hm: '04:40', at: NOW - 2e6, from: '재실' }, '3', 1], 2007: [['4', '', '', '', 0, 0], 'g', { hm: '00:02', at: NOW - 9e6, from: '처음' }, '3', 0],
  2008: [['', '', '', '', 0, 1], 'g', { hm: '04:50', at: NOW - 1e6, from: '외출' }, '1', 0], 2009: [['', '', '', '', 0, 0], 'g', null, '', 1],
  2015: [['', '', '', '', 0, 1], 'g', null, '1', 0], 2016: [['2', '라온', '', '', 0, 1], 'g', { hm: '00:02', at: NOW - 9e6, from: '처음' }, '1', 0], 1310: [['1', '마루', '', '', 1, 0], 'w', null, '', 0], 1311: [['', '', '', '', 0, 0], 'w', null, '', 0], 1312: [['1', '바다', '', '', 0, 0], 'w', null, '', 1], 2010: [['3', '', '', '', 0, 0], 'g', null, '3', 0], 2011: [['1', '다솜', '악취', '', 1, 0], 'g', null, '', 1], 2110: [['1', '다솜', '시설(배관)', '', 1, 0], 'g', { hm: '00:05', at: NOW - 9e6, from: '처음' }, '1', 1], 2012: [['4', '', '', '', 0, 0], 'e', null, '4', 1],
  2013: [['4', '', '', '', 0, 0], undefined, null, '4', 1], 2014: [['4', '', '', '', 0, 0], 'g', null, '3', 0], 2017: [['2', '라온', '', '', 1, 0], 'g', null, '1', 0], 2101: [['4', '', '', '', 1, 0], 'o', { hm: '05:09', at: NOW - 1000, from: '재실' }, '1', 0] };   // 2101 = 색 한 장보다 감지가 나중 · 2014 = 단체 방 (따로 안 가림)
function seed(o) {
  o = o || {}; const r = {}, s = {}, xt = {};
  ROOMS.forEach((k, i) => { const c = CASE[k]; if (c) { r[k] = c[0]; if (c[1]) s[k] = c[1]; if (c[2]) xt[k] = c[2]; return; }
    const v = i % 5; r[k] = v < 2 ? ['1', NM[i % 6], '', '', 1, 0] : v === 2 ? ['', '', '', '', 0, 1] : ['4', NM[i % 6], '', '', 1, 0]; s[k] = v < 2 ? 'w' : i % 11 === 0 ? 'x' : 'o'; });
  const D = { 'meta/rsync': { on: true, at: NOW },
    ['jbr/' + Y]: { date: Y, src: 'app', rooms: ROOMS, r, xl: {}, cards: [], groups: [{ name: '시험단체', time: '', rooms: '2014' }], roster: NM, at: NOW },
    'meta/blocks': { list: [{ id: 'b1', name: '욕실 보수', from: Y, to: add(DS, 3), rooms: ['1501'] }] }, 'meta/recur': { list: [{ id: 'x1', room: '1405', dows: [], memo: '장기 투숙', from: '', to: '' }] },
    ['exitw/' + DS]: { date: DS, at: NOW, rooms: xt }, ['rmsched_hk/' + DS]: { date: DS, rm: NM.map(n => ({ n, u: 9 })), all: NM.map(n => ({ n, d: '', out: false })), mon: DS } };
  if (o.board !== false) D['exitw_board/now'] = { at: NOW - (o.age || 5000), day: DS, ver: '0.8.0', n: Object.keys(s).length, s };
  return Object.assign(D, o.extra || {});
}
async function open(b, sd, vp, hour) {   // hour = 그날 그 시각으로 (기본 05:10)
  const off = OFF + (hour ? (hour - 5) * 3600e3 : 0); if (hour && sd['exitw_board/now']) sd['exitw_board/now'].at += off - OFF;
  const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: vp || { width: 1440, height: 900 } });
  await ctx.addInitScript(([s, off]) => { const D = Date; window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } };
    window.__seed = s; window.__live = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, [sd, off]);
  await ctx.route('**/*', async route => {
    const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    return route.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); p.dlg = [];
  p.on('dialog', x => { p.dlg.push(x.message()); x.accept(); });
  await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 8000 }); await sleep(700); return p;
}
const doc = (p, k) => p.evaluate(k => JSON.parse(JSON.stringify(window.__seed[k] || null)), k);
const yes = async p => { await sleep(250); const t = await p.evaluate(() => document.body.innerText); const b = p.locator('dialog button, .dlg button, [role=dialog] button').filter({ hasText: /확인|네|예/ }); if (await b.count()) await b.last().click(); await sleep(500); return t; };
const make = async p => { await p.click('[data-jnew="' + DS + '"]'); const t = await yes(p); await sleep(300); return t; };
const cell = r => '.c[data-i="' + ROOMS.indexOf(String(r)) + '"]';
const band = p => p.evaluate(() => (document.querySelector('.dfb') || {}).innerText || '');
const board = (p, ch) => p.evaluate(ch => { Object.assign(window.__seed['exitw_board/now'].s, ch); window.__fsFire(); }, ch);

(async () => {
  console.log('① 방별 규칙');
  const M = await import('../jbr/draftfill.js');
  for (const k of Object.keys(CASE)) { const c = CASE[k], f = M.fillRoom(M.nowColor(c[1], c[2], NOW - 5000), c[0], c[2]); ok(f.v === c[3] && !!f.w === !!c[4], k + ' 전날 [' + (c[0][0] || (c[0][5] ? '연박' : '공실')) + (c[0][4] ? ' 완료' : '') + '] + ' + (c[1] || '못 읽음') + (c[2] ? ' (' + c[2].from + ' ' + c[2].hm + ')' : '') + ' → ' + (f.v || '공실') + (f.w ? ' · 확인: ' + f.w : '')); }
  ok(M.fillRoom('g', ['1', '', '', '', 0, 0], { hm: '05:00', at: 5, from: '재실', rv: { at: 9 } }).v === '3', '다시 재실로 되돌려진 감지는 새 퇴실로 안 봄');
  ok(!M.boardOk({ at: 0, s: {} }, 1) && !M.boardOk({ at: Date.now() - 9 * 60e3, s: Object.fromEntries(ROOMS.map(r => [r, 'o'])) }, Date.now()), '묵은 소식(9분) · 빈 소식은 안 씀');
  { const D1 = ['1', '가람', '', '', 1, 0], V = ['', '', '', '', 0, 0], E = (at, from, cl, uc, rv) => ({ hm: 'x', at, from, cl: cl && { at: cl }, uc: uc && { at: uc }, rv: rv && { at: rv } }), H = M.held;   // 🚧 일부러 미정비로 둔 방
    ok(H(D1, null, E(10, '재실', 20)) === 'no' && H(D1, null, E(10, '재실', 20, 30)) === 'no', '정비완료 뒤 손님 없이 녹색으로 돌아간 방 → 공실'); ok(H(D1, null, E(40, '재실', 20)) === '', '정비완료 → 팔림 → 그날 밤 퇴실은 진짜 퇴실'); ok(H(D1, E(50, '외출'), E(10, '재실', 20)) === '', '0시 뒤 퇴실 감지가 있으면 진짜 퇴실');
    ok(H(D1, null, E(10, '재실')) === 'no' && H(D1, null, E(40, '재실', 0, 0, 30)) === '?', '흰색이 된 적 없이 완료: 손님 드나듦 없으면 공실, 다시 재실이 있었으면 확인'); ok(H(V, null, null) === 'no' && H(V, null, E(9, '재실')) === '', '전날 공실: 나간 기록 있으면 퇴실, 없으면 공실');
    ok(H(V, E(5, '처음'), null) === '?' && H(D1, E(50, '처음'), E(10, '재실', 20)) === '?' && H(D1, null, E(40, '처음', 20)) === '?', '판독 PC 를 껐다 켠 뒤 녹색이던 방 → 1 로 두고 확인'); ok(!H(['1', '', '', '', 0, 0], null, null) && !H(['', '', '', '', 0, 1], null, null) && !H(['2', '라온', '', '', 1, 0], null, null), '미완료(이월), 연박, 재실 방은 해당 없음');
    const f = M.fillRoom('g', ['1', '가람', '', '', 0, 0], null, E(10, '재실', 20, 25)); ok(f.v === '3' && /정비완료가 풀린/.test(f.w), '완료 직후 지시등을 띄워 완료가 풀린 방 → 이월 + 확인'); }
  const b = await chromium.launch();
  await Promise.all([(async () => {
    const L = []; const o2 = (c, l) => L.push([c, l]);
    const p = await open(b, seed());
    const t = await make(p); o2(/하비스 색과 전날 정비보고서/.test(t + p.dlg.join()), '확인 창에 「하비스 색과 전날 정비보고서로」');
    let d = await doc(p, 'jbr/' + DS);
    o2(!!d && Object.keys(CASE).every(k => d.r[k][0] === CASE[k][3]), '방마다 바라는 상태 (22가지 경우 모두)');
    o2(ROOMS.every(k => !d.r[k][1] && !d.r[k][4]), '정비자 · 완료는 비어 있음'); o2(ROOMS.filter(k => d.r[k][5]).join() === '1405', '연박은 자동으로 안 넣음 (장기 투숙 1405 만 예전대로)');
    o2(d.r['1501'][0] === '4' && /시설\(욕실 보수\)/.test(d.r['1501'][2]), '기간 작업 방은 예전대로 4 + 시설 메모');
    let bt = await band(p); o2(/하비스로 채움/.test(bt) && /연박과 재입만/.test(bt) && /확인할 방 7/.test(bt) && /지금 하비스와 같음/.test(bt), '띠: ' + bt.replace(/\n/g, ' '));
    await p.click('[data-dfchk]'); await sleep(200); bt = await band(p); o2(/공실인데 전날[^\n]*1312/.test(bt) && /공실로 둠[^\n]*전날 메모: 악취[^\n]*2011/.test(bt) && /지 확인 2009/.test(bt) && !/2014|2015|2017/.test(bt), '확인할 방 펼침: ' + bt.split('\n').slice(-6).join(' | '));
    await p.click('.dfb [data-impgo="' + ROOMS.indexOf('1312') + '"]'); await sleep(150); await p.keyboard.press('1'); await sleep(300); o2(/확인할 방 6/.test(await band(p)), '1312 를 1로 고치면 확인 목록에서 빠짐');
    await p.click(cell(2003)); await p.keyboard.press('5'); await sleep(300);
    await board(p, { 2003: 'g', 2004: 'g', 1312: 'g', 2001: 'w', 1501: 'w', 1405: 'g' }); await sleep(300);
    bt = await band(p); o2(/바뀐 2실 맞추기/.test(bt), '그 뒤 바뀐 방 2실만 (손댄 2003 연박 · 1312, 기간 작업, 장기 투숙 빼고)');
    await p.click('[data-dffill]'); await sleep(400); d = await doc(p, 'jbr/' + DS);
    o2(d.r['2004'][0] === '1' && d.r['2001'][0] === '' && d.r['2003'][5] === 1 && d.r['1312'][0] === '1' && d.r['1501'][0] === '4' && d.r['1405'][5] === 1, '맞추기: 2004 → 1, 2001 → 공실, 손댄 방 그대로');
    await p.click(cell(1312)); await p.keyboard.press('4'); await sleep(250); o2(/지금 하비스와 같음/.test(await band(p)), '한 번 손댄 방은 4로 돌려놔도 다시 안 건드림');
    // ⚡ 실시간 자동 반영과 같이: 감지 있던 방(2002)이 다시 재실 → 4 로 되돌림 · 2004 새 퇴실 감지는 그대로 1 · 맞추기가 되돌리지 않음
    const fire = (r, o) => p.evaluate(([ds, r, o]) => { const m = window.__seed['exitw/' + ds].rooms; m[r] = Object.assign({}, m[r], o); window.__fsFire(); }, [DS, r, o]);
    let xm = (await doc(p, 'exitw/' + DS)).rooms; o2(xm['2002'].ap === '1' && xm['2002'].pst === '4' && xm['2001'] === undefined, '감지 있던 방을 1로 채우면 「자동 4 → 1」 표시를 남김');
    const T1 = await p.evaluate(() => Date.now()); await fire('2002', { rv: { at: T1, hm: '05:11', to: '재실' } }); await fire('1901', { hm: '05:11', at: T1, from: '재실' }); await sleep(3600);
    d = await doc(p, 'jbr/' + DS); o2(d.r['2002'][0] === '4', '다시 재실(잠깐 깜빡임) → 1 을 4 로 되돌림'); o2(d.r['1901'][0] === '1', '초안 뒤 새 퇴실 → 실시간으로 1');
    o2(/지금 하비스와 같음/.test(await band(p)), '색 한 장이 늦게 와도(아직 재실 색) 방금 들어간 1 을 4 로 되돌리자고 하지 않음');
    const lg = await p.evaluate(ds => Object.keys(window.__seed).filter(k => k.startsWith('jbr/' + ds + '/log')).map(k => window.__seed[k]), DS);
    o2(lg.some(x => x.k === 'new' && x.dr) && lg.some(x => x.dr === 1 && x.n === 2 && x.ch['2004'].b[0] === '4'), '변경 기록에 전 · 후 (⏪ 되돌리기 가능)');
    await p.evaluate(ds => { window.__seed['jbr/' + ds].asg = { put: 1 }; window.__fsFire(); }, DS); await sleep(300); o2(!(await band(p)), '자동 배정을 넣은 뒤엔 띠 없음 · 안 건드림');
    o2(!p.errs.length, '오류 없음 ' + p.errs.join(' | ')); return ['② ③ ⑥ 채우기 · 띠 · 다시 맞추기', L];
  })(), (async () => {
    const L = []; const o2 = (c, l) => L.push([c, l]);
    const p = await open(b, seed({ board: false })); const t = await make(p); const d = await doc(p, 'jbr/' + DS);
    o2(/자동 채우기는 못 해요/.test(t + p.dlg.join()), '확인 창에 까닭'); o2(ROOMS.filter(k => k !== '1405' && !(CASE[k] && CASE[k][2])).every(k => d.r[k][0] === '4') && !d.dr, '전 객실 4 (예전 그대로, 그날 퇴실 감지가 온 방만 1)'); o2(/소식이 없어/.test(await band(p)), '띠에 안내');
    await p.click(cell(1203)); await p.keyboard.press('5'); await sleep(200);
    await p.evaluate(b => { window.__seed['exitw_board/now'] = b; window.__fsFire(); }, seed()['exitw_board/now']); await sleep(300);
    o2(/하비스로 채우기/.test(await band(p)), '소식이 오면 「하비스로 채우기」 단추'); await p.click('[data-dffill]'); await sleep(300); const e = await doc(p, 'jbr/' + DS);
    o2(e.r['1203'][5] === 1 && e.r['1203'][0] === '' && e.r['2010'][0] === '3' && e.r['2005'][0] === '', '채움 · 먼저 표시한 연박은 그대로'); o2(!p.errs.length, '오류 없음 ' + p.errs.join(' | ')); return ['④ 판독 소식 없음', L];
  })(), (async () => {
    const L = []; const o2 = (c, l) => L.push([c, l]);
    const r = Object.fromEntries(ROOMS.map(k => [k, ['4', '', '', '', 0, 0]])); r['2005'] = ['4', '', 'VIP', '', 0, 0]; r['2001'] = ['4', '', '시설(전등)', '', 0, 0]; r['2010'] = ['', '', '', '', 0, 1];
    const p = await open(b, seed({ extra: { ['jbr/' + DS]: { date: DS, src: 'app', rooms: ROOMS, r, xl: {}, cards: [], groups: [], roster: NM, at: NOW } } }));
    await p.locator('#days button[data-d="' + DS + '"]').first().click(); await sleep(200); await p.click('[data-dffill]'); await sleep(300); const d = await doc(p, 'jbr/' + DS);
    o2(d.r['2005'].join('|') === '||VIP||0|0', '메모만 있던 방: 공실로, VIP 메모 그대로'); o2(d.r['2001'][0] === '4' && d.r['2010'][5] === 1, '시설 메모 방 · 미리 표시한 연박은 그대로'); o2(!p.errs.length, '오류 없음 ' + p.errs.join(' | ')); return ['⑤ 미리 표기해 둔 날', L];
  })(), (async () => {   // ⑨ 「당직」을 미리 적으면 초안이 생김 → 초안 단추가 남고, 눌러도 메모 그대로 (12/30 소장님)
    const L = []; const o2 = (c, l) => L.push([c, l]);
    const PRE = { 2005: ['4', '', '당직', '', 0, 0], 2006: ['4', '', '', '당직 교대', 0, 0], 2010: ['4', '', '당직', '짐 있음', 0, 0], 2004: ['', '', '당직', '', 0, 0] };
    const memo = d => ['2005', '2006', '2010', '2004'].map(k => d.r[k].slice(2, 4).join('/')).join(), M0 = '당직/,/당직 교대,당직/짐 있음,당직/';
    const D1 = add(DS, 1), sd = seed({ board: false }), p0 = await open(b, sd, null, 15); o2(await p0.locator('[data-jnew="' + D1 + '"]').count() === 1, '전날 낮: 처음엔 「초안」 단추');
    await p0.evaluate(([d, pre]) => window.JBR.sv.newDay(d, pre, []), [D1, PRE]); await sleep(400); o2(memo(await doc(p0, 'jbr/' + D1)) === M0, '미리 적은 메모로 초안이 생김');
    o2(await p0.locator('[data-jnew],[data-jfill]').count() === 0, '판독 소식이 없으면 단추 없음 (누를 것이 없음)');
    await p0.evaluate(s => { window.__seed['exitw_board/now'] = s; window.__fsFire(); }, Object.assign({}, seed()['exitw_board/now'], { at: NOW + 10 * 3600e3 })); await sleep(500);
    o2(await p0.locator('[data-jfill="' + D1 + '"]').count() === 1, '소식이 오면 메모를 미리 적은 날도 「초안」 단추가 보임'); await p0.screenshot({ path: OUT + '/memo_btn.png' });
    await p0.click('[data-jfill]'); const w0 = await yes(p0); await sleep(400); o2(/메모와 손으로 표시한 방은 그대로/.test(w0 + p0.dlg.join()) && /아직 오늘 정비 중/.test(w0 + p0.dlg.join()), '확인 창: 메모 그대로 + 새벽 안내'); const d1 = await doc(p0, 'jbr/' + D1);
    o2(memo(d1) === M0 && !!d1.dr, '채운 뒤에도 메모 4실 그대로'); o2(await p0.locator('[data-jfill]').count() === 0, '한 번 채우면 단추는 들어감'); o2(!p0.errs.length, '오류 없음 ' + p0.errs.join(' | ')); await p0.context().close();
    const E = seed(), d2 = JSON.parse(JSON.stringify(d1)); d2.date = DS; d2.dr.at = NOW - 14 * 3600e3; E['jbr/' + DS] = d2; const p = await open(b, E, { width: 1000, height: 860 });
    o2(await p.locator('[data-jfill="' + DS + '"]').count() === 1, '0시가 지나면 「초안」 단추가 다시 보임'); o2(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '1000px 넘침 없음'); await p.screenshot({ path: OUT + '/memo_dawn.png' });
    await p.click('[data-jfill]'); await yes(p); await sleep(400); const d3 = await doc(p, 'jbr/' + DS); o2(memo(d3) === M0, '새벽에 다시 채워도 메모 4실 그대로'); o2(d3.r['2005'][0] === '4' && d3.r['2006'][0] === '3' && (d3.dr.chk || []).some(c => String(c.r) === '2005' && /당직/.test(c.w)), '당직 방은 하비스가 공실이어도 4 로 두고 확인할 방에 (12/31), 이월은 그대로');
    o2(await p.locator('[data-jfill]').count() === 0 && /하비스로 채움/.test(await band(p)), '맞춘 뒤엔 단추 없이 보통 띠'); o2(!p.errs.length, '오류 없음 ' + p.errs.join(' | '));
    return ['⑨ 메모를 미리 적은 날', L];
  })(), (async () => {   // ⑩ 자동 배정 창: 손님이 나간 기록 없이 녹색인 방 한 번 더 알림
    const L = []; const o2 = (c, l) => L.push([c, l]);
    const E = seed(), p0 = await open(b, E); await make(p0); E['jbr/' + DS] = await doc(p0, 'jbr/' + DS); await p0.context().close();
    const p = await open(b, E); await p.click('#tabs [data-asgo="asg"]'); const f = p.frameLocator('#asgx iframe');
    await f.locator('#asp [data-as="date"][data-v="' + DS + '"]').click({ timeout: 15000 }); await f.locator('#asp [data-as="app"]').click(); await sleep(900);
    const t = await f.locator('#asp').innerText(); o2(/일부러 미정비로 둔 방일 수 있어요: 2110 \(1실\)/.test(t), '자동 배정 창: 아직 1인 2110 만 알리고, 공실로 거른 2009, 2011 은 안 나옴 ' + ((t.match(/⚠ 시설[^\n]*/) || [t.slice(0, 400)])[0])); await p.screenshot({ path: OUT + '/hold_asg.png' });
    o2(!p.errs.length, '오류 없음 ' + p.errs.join(' | ')); return ['⑩ 자동 배정 창 알림', L];
  })(), (async () => {   // ⑧ 실수로 낮에 만든 초안
    const L = []; const o2 = (c, l) => L.push([c, l]);
    const E = seed(); const p0 = await open(b, E); await make(p0); const d0 = await doc(p0, 'jbr/' + DS); await p0.context().close();
    d0.dr.at = NOW - 14 * 3600e3; d0.r['2001'][0] = '3'; E['jbr/' + DS] = d0; E['exitw_board/now'].s['2001'] = 'w'; d0.r['1204'] = ['', '', '', '', 0, 1];
    const p = await open(b, E, { width: 1000, height: 860 }); await p.locator('#days button[data-d="' + DS + '"]').first().click(); await sleep(300); const t = await band(p);
    o2(/어제 15:10에 미리 만든/.test(t) && /지금 맞추기 \(1실/.test(t), '새벽엔 주황 띠: ' + t.replace(/\n/g, ' ')); o2(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '주황 띠 1000px 넘침 없음'); await p.screenshot({ path: OUT + '/early.png' });
    await p.click('[data-dffill]'); await sleep(400); const e = await doc(p, 'jbr/' + DS); o2(e.r['2001'][0] === '' && e.r['1204'][5] === 1, '맞추기 → 이월이 공실로, 손으로 표시한 연박은 그대로'); o2(/하비스로 채움/.test(await band(p)) && !/미리 만든/.test(await band(p)), '맞춘 뒤엔 보통 띠'); o2(!p.errs.length, '오류 없음 ' + p.errs.join(' | ')); await p.context().close();
    const D1 = add(DS, 1), q = await open(b, seed(), null, 15); await q.click('[data-jnew="' + D1 + '"]'); const w = await yes(q); o2(/아직 오늘 정비 중/.test(w + q.dlg.join()), '낮 3시: 확인 창에 새벽 안내'); await sleep(300);
    o2(!!(await doc(q, 'jbr/' + D1)) && !(await doc(q, 'jbr/' + DS)), '내일 초안만 만들어짐 (오늘 문서는 안 건드림)'); const bt = await q.evaluate(() => [...document.querySelectorAll('.dfb')].map(e => e.innerText).join(' ')); o2(/0시 전에 만든 초안/.test(bt), '띠에 「새벽에 한 번 더」 안내'); o2(!q.errs.length, '오류 없음 ' + q.errs.join(' | '));
    return ['⑧ 실수로 낮에 만든 초안', L];
  })(), (async () => {
    const L = [];
    for (const w of [1000, 1093, 1288, 1440]) { const p = await open(b, seed(), { width: w, height: 860 }); await make(p); await sleep(2800); await board(p, { 2004: 'g' }); await sleep(200); await p.click('[data-dfchk]'); await sleep(300);
      const o = await p.evaluate(() => { const f = document.querySelector('.dfb'), r = f.getBoundingClientRect(); return { over: document.documentElement.scrollWidth - innerWidth, cut: [...f.querySelectorAll('*')].some(e => e.getBoundingClientRect().right > r.right + 1), h: Math.round(r.height) }; });
      await p.screenshot({ path: OUT + '/w' + w + '.png' }); L.push([o.over <= 0 && !o.cut, w + 'px 넘침 없음 (띠 높이 ' + o.h + ')']); await p.context().close(); }
    return ['⑦ 화면 폭', L];
  })()]).then(A => A.forEach(([t, L]) => { console.log(t); L.forEach(x => ok(...x)); }));
  await b.close(); console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
