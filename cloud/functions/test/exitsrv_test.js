// 🟢 퇴실 감지 서버 처리 시험 (2026-12-24) — node test/exitsrv_test.js (가명 · 가짜 Firestore)
//   ① 계산(exitsrv.js)이 정비보고서 창의 xwAuto · xwCarry 와 같은 결과인지: jbr/index.html 의 원래 코드를 그대로 꺼내 무작위 장면을 같이 돌려 봄
//   ② index.js 함수 통째: 계산만 / 실제 처리 / 끔, 사람이 그새 고친 방, 두 번 처리 안 함
const fs = require('fs'), path = require('path'), Module = require('module');
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const X = require('../exitsrv.js');
const clone = o => JSON.parse(JSON.stringify(o));
let NOW = Date.parse('2026-12-24T11:00:00+09:00'); const T0 = NOW, DAY = '2026-12-24', realNow = Date.now; Date.now = () => NOW;
const canon = o => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((a, q) => { a[q] = v[q]; return a; }, {}) : v));

// ---- 정비보고서 창 (원래 코드)
const src = fs.readFileSync(path.join(__dirname, '../../../jbr/index.html'), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('jbr/index.html 에서 못 찾음: ' + a); return src.slice(i, j); };
const body = cut('const DUTY_RX', 'const dutyLate') + cut('const XW_SEEN = new Set();', 'setInterval(() => { try { xwCarry()');
function win(state) {   // state = { r, xw, late, xwn, xy } 를 고침
  const rooms = Object.keys(state.r), D = { rooms: rooms.map(k => { const a = state.r[k]; return { st: a[0], nm: a[1], m1: a[2], m2: a[3], done: !!a[4], yl: !!a[5] }; }) };
  const load = () => rooms.forEach((k, i) => { const a = state.r[k]; Object.assign(D.rooms[i], { st: a[0], nm: a[1], m1: a[2], m2: a[3], done: !!a[4], yl: !!a[5] }); });
  const mrg = (o, m) => Object.keys(m).forEach(k => { o[k] = m[k] && o[k] ? Object.assign({}, o[k], m[k]) : m[k]; });
  const window = { JBR: { mkRooms: () => state.mk || null, boardNow: () => state.bd || null, rawRooms: () => state.yr || null, exSrv: () => state.srvLive, sv: { rooms: (ds, ch) => { Object.keys(ch).forEach(k => { state.r[k] = ch[k].a; }); } }, xw: ds => (ds === DAY ? state.xw : state.xy), xwMark: (ds, m) => mrg(state.xw, m),
    late: Object.assign(() => state.late, { out: (ds, k, on, au) => { const c = state.late[k] || {}, e = state.xw[k]; state.late[k] = Object.assign({}, c, { out: !!on, outAt: on ? au.at : 0, outHm: on ? au.hm : '', auto: !!(on && au), xa: au ? au.at : (e && e.at) || c.xa || 0 }); } }),
    xwn: { put: (ds, m) => mrg(state.xwn, m), map: () => state.xwn, xwOn: () => true } } };
  const f = new Function('window', 'P', 'TODAY', 'live', 'dayData', 'packX', 'canDone', 'JD', 'toast', 'day', 'drawLive', 'Date', body + '\nreturn { xwAuto, xwCarry };')(window, { rooms, days: { [DAY]: state } }, DAY, () => true, () => D,
    x => [x.st || '', x.nm || '', x.m1 || '', x.m2 || '', x.done ? 1 : 0, x.yl ? 1 : 0], x => !!x && (/^[1-4]$/.test(x.st) || /간단/.test(x.st)), {}, () => {}, DAY, () => {}, Date);
  return () => { load(); f.xwAuto(); load(); f.xwCarry(); };
}
// ---- 서버 (같은 자료를 계산으로)
function srv(state) { let seen = {};
  return () => { const base = { now: NOW, r: state.r, xw: state.xw, late: state.late, seen, asg: state.asg, mk: state.mk }, s = X.step(base); seen = s.seen;
    const mrg = (o, m) => Object.keys(m).forEach(k => { o[k] = m[k] && o[k] ? Object.assign({}, o[k], m[k]) : m[k]; });
    Object.keys(s.ch).forEach(k => { state.r[k] = s.ch[k].a; }); mrg(state.xw, s.mark); mrg(state.xwn, s.nt); Object.assign(state.late, s.late);
    mrg(state.xwn, X.carry({ now: NOW, r: state.r, xt: state.xw, xy: state.xy, cur: state.xwn, board: board(state.bd), yr: state.yr })); };
}
// 하비스 색 한 장 (12/31): 시험 방 말고도 350실을 채워야 믿음
function board(bd, at) { if (!bd) return null; const s = {}; for (let i = 0; i < 360; i++) s['x' + i] = 'w'; return { at: at || NOW, s: Object.assign(s, bd) }; }
let sd = 7; const rnd = n => { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return (sd >> 8) % n; }, pick = a => a[rnd(a.length)];
const HM = t => new Date(t + 9 * 36e5).toISOString().slice(11, 16);
function scene(n) {
  const s = { r: {}, xw: {}, late: {}, xwn: {}, xy: {} }; if (!rnd(3)) s.asg = { put: 1 };
  for (let i = 0; i < n; i++) { const k = String(401 + i); s.r[k] = [pick(['1', '2', '3', '4', '4', '4', '', '간단']), rnd(5) ? pick(['가람', '나래', '다솜']) : '', rnd(5) ? '' : pick(['당직', '악취']), rnd(9) ? '' : 'h/u', rnd(8) ? 0 : 1, rnd(9) ? 0 : 1];
    if (!rnd(5)) s.late[k] = { at: '', out: false, outAt: 0, outHm: '', set: T0 - rnd(3) * 6e4 };
    if (!rnd(6)) s.xy[k] = { hm: '10:00', at: T0 - 864e5, rv: rnd(2) ? { at: T0 - 864e5 + 6e5 } : undefined, cl: rnd(3) ? undefined : { at: T0 - 864e5 + 3e5 }, uc: rnd(3) ? undefined : { at: T0 - 864e5 + 4e5 } }; }
  if (rnd(4)) { s.bd = {}; Object.keys(s.r).forEach(k => { s.bd[k] = pick(['g', 'g', 'o', 'w', 'x']); }); }   // 12/31 지금 하비스 색 (넷 중 하나는 소식 없음)
  if (rnd(6)) { s.yr = {}; Object.keys(s.r).forEach(k => { s.yr[k] = [pick(['1', '3', '4', '2', '']), '', '', '', rnd(3) ? 0 : 1, rnd(6) ? 0 : 1]; }); }   // 전날 정비보고서
  return s;
}
// 판독 PC · 사람이 하는 일 하나
function event(s, noAssign) {
  const k = pick(Object.keys(s.r)), e = s.xw[k], q = rnd(10); NOW += 1;   // 감지 시각은 늘 새 값 (진짜 PC 처럼)
  if (q < 4 || !e) return { k, xw: { hm: HM(NOW), at: NOW - rnd(3) * 1000 - rnd(2) * 7, from: rnd(7) ? pick(['재실', '외출']) : '처음' } };
  if (q < 6) return { k, add: { rv: { at: NOW, hm: HM(NOW), to: '재실' } } };
  if (q < 7 && rnd(2)) return { k, mk: { at: NOW, on: !!rnd(2) } };   // 1/1 청소중 빗자루
  if (q < 7) return { k, add: { cl: { at: NOW, hm: HM(NOW) } } };
  if (q < 8 && e.cl) return { k, add: { uc: { at: NOW, hm: HM(NOW) } } };
  const a = s.r[k].slice(); if (!noAssign && !rnd(3)) { a[1] = a[1] ? '' : '가람'; return { k, r: a }; }   // 12/27 배정 넣기 · 빼기도
  if (!rnd(5)) { a[2] = a[2] ? '' : '당직'; return { k, r: a }; } if (!rnd(5)) return { k, late: { duty: '당직', out: true, outAt: NOW, outHm: HM(NOW) } };   // 12/31 직원 투숙 방: 메모 넣기 · 빼기 · 퇴실 확정
  if (rnd(2)) a[4] = a[4] ? 0 : 1; else a[0] = pick(['1', '2', '3', '4']); return { k, r: a };
}
const apply = (s, ev) => { if (ev.mk) (s.mk = s.mk || {})[ev.k] = clone(ev.mk); if (ev.xw) s.xw[ev.k] = clone(ev.xw); if (ev.add) s.xw[ev.k] = Object.assign({}, s.xw[ev.k], clone(ev.add)); if (ev.r) s.r[ev.k] = ev.r.slice(); if (ev.late) s.late[ev.k] = Object.assign({}, s.late[ev.k], ev.late); };

(async () => {
  console.log('① 창과 같은 계산');
  let bad = 0, acts = 0, first = '';
  for (let t = 0; t < 400; t++) {
    NOW = T0 + t * 36e5 % 6e6; const a = scene(12), b = clone(a), w = win(a), v = srv(b);
    for (let i = 0; i < 40; i++) { if (i === 20 && a.asg) { a.asg.sentAt = b.asg.sentAt = 1; } const ev = event(a); apply(a, ev); apply(b, ev); w(); v(); NOW += pick([3e3, 3e3, 12e3, 25e3, 11 * 6e4]); w(); v();
      Object.values(b.late).forEach(x => delete x.outBy); acts++;
      if (canon(a) !== canon(b)) { bad++; if (!first) first = Object.keys(a.r).filter(k => canon([a.r[k], a.xw[k], a.late[k], a.xwn[k]]) !== canon([b.r[k], b.xw[k], b.late[k], b.xwn[k]])).slice(0, 1).map(k => k + '\n창 ' + canon([a.r[k], a.xw[k], a.late[k], a.xwn[k]]) + '\n서버 ' + canon([b.r[k], b.xw[k], b.late[k], b.xwn[k]])).join(''); break; } }
  }
  ok(!bad, '무작위 장면 400개 · 일 ' + acts + '번: 방 상태 · 처리 표시 · 알림 · 늦은퇴실 · 이월이 모두 같음 (다름 ' + bad + ')' + (first ? '\n' + first : ''));
  console.log('② 계산만: 창이 먼저 고쳐도 · 서버가 먼저여도 비교가 맞음');
  let T = { same: 0, diff: 0, only: 0, more: 0 }, dl = '';
  for (let t = 0; t < 200; t++) {
    NOW = T0 + t * 1e6; const a = scene(12), w = win(a); let st = null;
    const sh = () => { st = X.shadow({ now: NOW, day: DAY, r: a.r, xw: a.xw, late: a.late, st, asg: a.asg, mk: a.mk }).next; };
    for (let i = 0; i < 6; i++) { const k = String(401 + i * 2); apply(a, { k, xw: { hm: HM(NOW), at: NOW, from: '재실' } });
      if (rnd(2)) { sh(); w(); } else { w(); sh(); } NOW += 21e3; if (rnd(2)) { sh(); w(); } else { w(); sh(); } NOW += 4e3; sh(); w();
      if (rnd(2)) { apply(a, { k, add: rnd(2) ? { rv: { at: NOW, to: '재실' } } : { cl: { at: NOW } } }); if (rnd(2)) { sh(); w(); } else { w(); sh(); } NOW += 5e3; } }
    NOW += 4 * 6e4; w(); sh(); Object.keys(T).forEach(k => { T[k] += st.sum[k]; }); if (!dl && st.sum.diff) dl = canon(st.sum.list.filter(x => x.k === 'diff')[0]);
  }
  ok(T.same > 1000 && !T.diff && !T.only, '창이 켜져 있으면 모두 「같음」 ' + canon(T) + ' ' + dl);
  { NOW = T0; const a = scene(0); a.r['401'] = ['4', '가람', '', '', 0, 0]; a.xw['401'] = { hm: '11:00', at: NOW, from: '재실' }; let st = null; const z = canon(a);
    [0, 21e3, 4 * 6e4].forEach(d => { NOW = T0 + d; st = X.shadow({ now: NOW, day: DAY, r: a.r, xw: a.xw, late: a.late, st }).next; });
    ok(st.sum.only === 2 && !st.sum.diff && canon(a) === z, '창이 닫혀 있으면 「창이 안 함」 2 (퇴실 반영 · 메이드 알림), 자료는 안 건드림');
    a.xw['401'].ap = 'st4'; st = X.shadow({ now: NOW, day: DAY, r: a.r, xw: a.xw, late: a.late, st }).next; ok(st.sum.diff === 1, '결론이 다르면 「다름」으로 잡힘');
    ok(!X.shadow({ now: NOW, day: DAY, r: a.r, xw: a.xw, late: a.late, st }).changed, '바뀐 게 없으면 다시 안 씀'); }

  console.log('②-2 미정비 입실 (1/1)');
  { const go = (mk, pst, from) => { const e = { hm: '11:00', at: T0, from: from || '재실', ap: '1', pst, rv: { at: T0 + 9e5, hm: '11:15', to: '재실' } }, s = X.step({ now: T0 + 9e5, r: { 401: ['1', '가람', '', '', 0, 0] }, xw: { 401: e }, mk: mk && { 401: mk } }); return s.mark['401'].rap + (s.ch['401'] ? s.ch['401'].a[0] : '-'); };
    ok(go({ at: T0 + 3e5, on: true }, '4') === 'mi-' && go({ at: T0 + 3e5, on: false, off: T0 + 8e5 }, '4') === 'mi-', '퇴실 뒤 청소중이던 방 → 「1」 그대로');
    ok(go(null, '4') === '14' && go({ at: T0 - 6e5, on: true }, '4') === '14' && go({ at: T0 + 10e5, on: true }, '4') === '14', '빗자루 없음 · 퇴실 전 · 입실 뒤 빗자루 → 예전처럼 「4」');
    ok(go({ at: T0 + 3e5, on: true }, '2') === '12', '재실(2)이던 방은 「2」로'); ok(go({ at: T0 - 3e3, on: true }, '4', '처음') === 'mi-', '감시를 켤 때 이미 청소중이던 방'); }
  { const go = (rap, sec, mk, st) => { const e = { hm: '11:00', at: T0, from: '재실', ap: '1', pst: '4', rap, rv: { at: T0 + 9e5, to: '재실' } }, s = X.step({ now: T0 + 9e5 + sec * 1e3, r: { 401: [st || '4', '가람', '', '', 0, 0] }, xw: { 401: e }, mk: mk || { 401: { at: T0 + 3e5, on: true } } }); return ((s.mark['401'] || {}).rap || '') + (s.ch['401'] ? s.ch['401'].a[0] : '-'); };
    ok(go('mi', 10) === 'mi21' && go('1', 10) === 'mi1' && go('1', 3) === '-', '옛 창이 「4」로 되돌린 방 → 8초 뒤 「1」로 바로잡음'); ok(go('mi2', 10) === '-' && go('mi', 100) === '-' && go('1', 700) === '-' && go('1', 10, { 402: {} }) === '-', '바로잡은 뒤나 시간이 지난 뒤 사람이 누른 「4」, 청소중 아니던 방은 그대로'); }
  console.log('③ 서버 함수 통째');
  const DB = {}; let autoId = 0, writes = [], hook = null; const TS = { __ts: 1 };
  const clean = v => JSON.parse(JSON.stringify(v, (k, x) => (x && x.__ts ? NOW : x)));
  const deep = (a, b) => { const o = Object.assign({}, a); Object.keys(b).forEach(k => { o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) ? deep(o[k], b[k]) : b[k]; }); return o; };
  const put = (p, d, o) => { writes.push(p); DB[p] = o && o.merge ? deep(DB[p] || {}, clean(d)) : clean(d); };
  const ref = p => ({ path: p, get: async () => ({ exists: p in DB, data: () => clean(DB[p]) }), set: async (d, o) => put(p, d, o), collection: c => ({ doc: () => ref(p + '/' + c + '/a' + (++autoId)) }) });
  const fdb = { doc: ref, collection: () => ({ get: async () => ({ docs: [] }) }), runTransaction: async f => { if (hook) { hook(); hook = null; } const q = []; const r = await f({ get: x => { if (q.length) throw new Error('읽기는 쓰기보다 먼저'); return x.get(); }, set: (x, d, o) => q.push([x.path, d, o]) }); q.forEach(a => put(...a)); return r; } };
  const orig = Module._load; Module._load = function (req, ...a) {
    if (req === 'firebase-admin/app') return { initializeApp() {} }; if (req === 'firebase-admin/firestore') return { getFirestore: () => fdb, FieldValue: { serverTimestamp: () => TS } }; if (req === 'firebase-admin/messaging') return { getMessaging: () => ({}) };
    if (req === 'firebase-functions/v2') return { setGlobalOptions() {} }; if (req === 'firebase-functions/v2/firestore') return { onDocumentWritten: (o, f) => f }; if (req === 'firebase-functions/v2/scheduler') return { onSchedule: (o, f) => f };
    if (req.startsWith('firebase-functions')) return Object.assign(() => {}, { info() {}, warn() {}, error() {}, onRequest: (o, f) => f || o, onCall: (o, f) => f || o, HttpsError: Error, defineSecret: () => ({ value: () => '' }) });
    return orig.call(this, req, ...a); };
  const F = require('../index.js'), R = require('../rmpush.js');
  const st0 = setTimeout; global.setTimeout = (f, ms) => { NOW += ms; return st0(f, 0); };
  const watch = id => F.exitWatch({ params: { id: id || DAY } });
  const base = () => { Object.keys(DB).forEach(k => delete DB[k]); NOW = T0; writes = [];
    DB['jbr/' + DAY] = { date: DAY, src: 'app', r: { 401: ['4', '가람', '메모', '', 0, 0], 402: ['4', '', '', '', 0, 0], 403: ['4', '나래', '', '', 0, 0], 404: ['3', '다솜', '', '', 0, 0] }, cards: [1] };
    DB['exitw_board/now'] = Object.assign(board({ 404: 'g' }), { at: T0 }); DB['jbr/' + X.prevDay(DAY)] = { r: { 404: ['1', '다솜', '', '', 0, 0] } };
    DB['exitw/' + DAY] = { date: DAY, rooms: { 401: { hm: '11:00', at: NOW, from: '재실' } } }; };
  const J = k => DB['jbr/' + DAY].r[k], n = k => ((DB['meta/xwn_' + DAY] || {}).rooms || {})[k], data = () => writes.filter(p => !/^meta\/exit_/.test(p));
  base(); await watch(); await F.exitTick();
  ok(!data().length && J('401')[0] === '4' && DB['meta/exit_srv'].runMode === 'shadow' && DB['meta/exit_state'].dec['401'].an.v === '1', '처음 올리면 계산만: 정비보고서 · 알림에 아무것도 안 씀');
  await watch('hb'); base(); DB['meta/exit_srv'] = { mode: 'off' }; await watch(); await F.exitTick(); ok(!data().length && DB['meta/exit_srv'].state === 'off', '끔: 아무것도 안 함');
  base(); DB['meta/exit_srv'] = { mode: 'live' }; await watch();
  ok(canon(J('401')) === canon(['1', '가람', '메모', '', 0, 0]) && DB['jbr/' + DAY].cards.length === 1, '실제 처리: 4 → 1, 메모 · 카드 그대로');
  ok(n('401') && n('401').at === T0 && NOW - T0 >= 20e3 && NOW - T0 < 25e3, '메이드 알림은 20초 뒤 (' + (NOW - T0) / 1000 + '초)');
  const lg = Object.keys(DB).filter(k => k.startsWith('jbr/' + DAY + '/log/')); ok(lg.length === 1 && DB[lg[0]].ch['401'].b[0] === '4' && DB[lg[0]].k === 'room', '변경 기록에 남음 (되돌리기 가능)');
  const e401 = DB['exitw/' + DAY].rooms['401']; ok(e401.hm === '11:00' && e401.ap === '1' && e401.pst === '4' && e401.an === '1', '처리 표시가 창과 같은 모양');
  await F.exitTick(); ok(n('404') && n('404').carry && !n('404').hm, '이월 방 카드도'); writes = []; await watch(); await F.exitTick(); ok(!data().length, '같은 퇴실은 두 번 처리 안 함');
  DB['jbr/' + DAY].r['401'][0] = '4'; await F.exitTick(); ok(J('401')[0] === '4', '사람이 4로 되돌리면 그대로 둠');
  DB['exitw/' + DAY].rooms['402'] = { hm: HM(NOW), at: NOW, from: '재실' }; await watch(); ok(J('402')[0] === '1' && !n('402') && DB['exitw/' + DAY].rooms['402'].an === 'nomaid', '배정 없는 방: 퇴실만, 알림 없음');
  const x0 = clone(DB['meta/xwn_' + DAY]); NOW += 6e4; DB['jbr/' + DAY].r['402'][1] = '다솜'; await F.exitTick(); ok(!n('402'), '막 배정된 방은 바로 안 보냄 (배정이 메이드 앱에 들어갈 때까지)'); NOW += 151e3; await F.exitTick();
  ok(n('402') && R.fresh('xwn', x0, DB['meta/xwn_' + DAY], NOW).map(q => q.room).join() === '402', '나중에 배정되면 2분 반 뒤 그 방만 알림');
  DB['exitw/' + DAY].rooms['403'] = { hm: HM(NOW), at: NOW, from: '재실' }; hook = () => { DB['jbr/' + DAY].r['403'] = ['3', '나래', '', '', 0, 0]; }; await watch();
  ok(J('403')[0] === '3' && DB['exitw/' + DAY].rooms['403'].ap === 'st3', '계산하는 사이 사람이 고친 방은 안 덮어씀');
  DB['exitw/' + DAY].rooms['401'].cl = { at: NOW, hm: HM(NOW) }; hook = () => { DB['meta/exit_srv'].mode = 'shadow'; }; await watch(); ok(!J('401')[4], '끄는 순간부터 바로 멈춤');
  base(); DB['meta/exit_srv'] = { mode: 'live' }; DB['jbr/' + DAY].src = 'excel'; await watch(); await F.exitTick(); ok(!data().length, '엑셀 사본인 날은 쉼');
  base(); DB['meta/exit_srv'] = { mode: 'live' }; DB['jbr/' + DAY].asg = { put: 1 }; await watch(); await F.exitTick(); ok(J('401')[0] === '1' && !n('401'), '초안(보내기 전): 1 퇴실만, 메이드 알림은 기다림');
  DB['jbr/' + DAY].asg.sentAt = NOW; await F.exitTick(); ok(n('401') && n('401').hm === '11:00', '「보내기」 뒤 바로 알림');
  { const cy = (st, y, t, nm, bd, yr) => !!X.carry({ yr: yr === undefined ? { 401: ['1', '나래', '', '', 0, 0] } : yr, board: bd === undefined ? board({ 401: 'g' }) : bd, now: NOW, r: { 401: [st, nm == null ? '가람' : nm, '', '', 0, 0] }, xt: t ? { 401: t } : {}, xy: { 401: y }, cur: {} })['401'], y = { hm: '20:00', at: 100 };
    ok(cy('3', y) && cy('4', y) && cy('1', y), '어제 퇴실한 채인 방: 3 · 4 · 1 모두 「전날 퇴실」');
    ok(!cy('4', Object.assign({ rv: { at: 200 } }, y)) && !cy('4', Object.assign({ cl: { at: 200 } }, y)) && !cy('4', y, { rv: { at: 300 } }) && !cy('4', y, { cl: { at: 300 } }) && !cy('4', y, null, '') && !cy('2', y) && !cy('', y) && !cy('4', {}), '다시 재실 · 이미 공실 · 배정 없음 · 재실 청소 · 어제 소식 없음은 안 뜸');
    // 12/31 2215호: 어제 퇴실 기록만 남고 새 손님이 든 방
    ok(['o', 'x', 'w', 'e'].every(c => ['4', '1', '3'].every(st => !cy(st, y, null, '가람', board({ 401: c })))), '하비스가 지금 재실 · 외출 · 공실 · 비상이면 3 · 4 · 1 모두 안 뜸 (2215호)');
    ok(['4', '1', '3'].every(st => !cy(st, y, null, '가람', board({}))), '색을 못 읽은 방은 안 뜸');
    ok([null, board({ 401: 'g' }, NOW - 9 * 6e4), { at: NOW, s: { 401: 'g' } }].every(b => ['4', '1', '3'].every(st => !cy(st, y, null, '가람', b))), '색 소식이 없거나 묵었으면 안 띄움');
    ok([null, { 401: ['1', '나래', '', '', 1, 0] }, { 401: ['', '', '', '', 0, 0] }, { 401: ['2', '나래', '', '', 0, 0] }, { 401: ['4', '', '', '', 0, 1] }].every(q => ['4', '1', '3'].every(st => !cy(st, y, null, '가람', undefined, q))), '전날 정비완료 · 공실 · 재실 · 연박 · 기록 없음은 녹색이어도 안 뜸');
    ok(['1', '3', '4'].every(q => cy('3', y, null, '가람', undefined, { 401: [q, '', '', '', 0, 0] })), '녹색 + 전날 미정비(1 · 3 · 4 미완료)면 뜸');
    ok(X.carry({ now: NOW, r: { 401: ['4', '가람', '', '', 0, 0] }, xt: {}, xy: { 401: y }, cur: { 401: { carry: true } }, board: board({ 401: 'o' }) })['401'] === null, '이미 뜬 표시도 손님이 계시면 지움'); }
  Date.now = realNow; console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
