// 📊 메이드 「내 근무」 OT 실시간 시험 (2027-01-01) — node test/otcalc_test.js (가명 · 가짜 Firestore)
//   ① 계산 코드가 결산(jbr/index.html · jbr.js)과 한 글자도 같은지 ② index.js otLive 통째: 방 옮김 · VOC · 메모만 · 늦게 끝난 옛 계산 · 실패
const fs = require('fs'), path = require('path'), Module = require('module');
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const rd = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('못 찾음: ' + a); return s.slice(i, j); };
const O = require('../otcalc.js'), me = rd('../otcalc.js'), html = rd('../../../jbr/index.html'), jbr = rd('../../../jbr/jbr.js');
console.log('① 결산과 같은 코드');
ok(me.includes(cut(html, 'function dedApply(', 'function awSplitHtml(')), 'dedApply · awSplit = jbr/index.html 그대로');
ok(me.includes(cut(jbr, 'export function schedRoster(', '\n}\n').replace('export ', '')), 'schedRoster = jbr/jbr.js 그대로');
ok(['const unitOf = ', 'const people = ', 'const awPay = '].every(a => me.includes(cut(html, a, '\n'))), '유닛 · 2901 나눔 · 지급 대상 규칙도 그대로');
ok(/otMin: 9\.5, otBase: 9, trainee: true/.test(html), '결산 기본값 9.5 · 9 · 교육생 포함');

const DB = {}, TS = { __ts: 1 }; let NOW = Date.parse('2026-12-31T13:53:00+09:00'), reads = 0, clock = 1000, boom = false, hook = null; const writes = [];
const clean = v => JSON.parse(JSON.stringify(v, (k, x) => (x && x.__ts ? NOW : x))), snap = p => { reads++; const v = DB[p] && clean(DB[p]), t = clock; return { exists: !!v, id: p.split('/').pop(), readTime: { toMillis: () => t }, data: () => v }; };
const ref = p => ({ p, id: p.split('/').pop(), get: async () => snap(p), set: async (d, o) => put(p, d, o) });
const put = (p, d, o) => { writes.push(p); DB[p] = o && o.merge ? Object.assign({}, DB[p], clean(d)) : clean(d); };
const coll = (c, w = []) => ({ where: (k, op, v) => coll(c, w.concat([[k, op, v]])), get: async () => ({ docs: Object.keys(DB).filter(k => k.startsWith(c + '/') && k.split('/').length === 2 && w.every(([a, op, v]) => (op === '>=' ? DB[k][a] >= v : DB[k][a] <= v))).map(snap) }) });
const fdb = { doc: ref, collection: c => coll(c), getAll: async (...r) => { if (boom) throw new Error('끊김'); const s = r.map(x => snap(x.p)); if (hook) { const h = hook; hook = null; await h(); } return s; }, runTransaction: async f => f({ get: x => x.get(), set: (x, d, o) => put(x.p, d, o) }) };
const load = Module._load; Module._load = function (q, ...a) {
  if (q === 'firebase-admin/app') return { initializeApp() {} }; if (q === 'firebase-admin/firestore') return { getFirestore: () => fdb, FieldValue: { serverTimestamp: () => TS } }; if (q === 'firebase-admin/messaging') return { getMessaging: () => ({}) };
  if (q === 'firebase-functions/v2') return { setGlobalOptions() {} }; if (q === 'firebase-functions/v2/firestore') return { onDocumentWritten: (o, f) => f }; if (q === 'firebase-functions/v2/scheduler') return { onSchedule: (o, f) => f };
  if (q === 'firebase-functions/logger') return { info() {}, warn() {}, error() {} }; return load.call(this, q, ...a); };
Date.now = () => NOW;
const F = require('../index.js');
const edit = async (id, fn) => { const p = 'jbr/' + id, b = DB[p] ? clean(DB[p]) : null; clock += 10; fn(DB[p] = DB[p] || {}); const a = clean(DB[p]), s = v => ({ exists: !!v, data: () => v });
  await F.otLive({ params: { id }, time: new Date(NOW).toISOString(), data: { before: s(b), after: s(a) } }); };
const ot = (n, m = '2026-12') => DB['leave_work/ot_' + n + '_' + m];
(async () => {
  const day = (ds, plan) => { const r = {}; let i = 401; plan.forEach(([n, c]) => { for (let k = 0; k < c; k++) r[String(i++)] = ['1', n, '', '', 0, 0]; }); r['3001'] = ['', '', '', '', 0, 1]; r['2901'] = ['', '', '', '', 0, 1]; DB['jbr/' + ds] = { date: ds, src: 'app', r, cards: plan.map(([n]) => ({ n })) }; };
  DB['leave_people/pa'] = { name: '가람' }; DB['leave_people/pb'] = { name: '나래', alias: ['나래2'] }; DB['leave_people/pc'] = { name: '다솜' }; DB['leave_people/hk'] = { name: '가람', grp: 'hk' };
  day('2026-12-30', [['가람', 10], ['나래', 9]]); day('2026-12-31', [['가람', 12], ['나래', 11], ['다솜', 9]]); day('2026-11-30', [['가람', 12]]);
  console.log('② 방이 다른 분께 넘어감 (결산 창 없이)');
  await edit('2026-12-31', d => { d.r['413'][1] = '가람'; });   // 나래 → 가람
  ok(ot('pa').days['2026-12-31'].ot === 4 && ot('pa').tot === 5 && ot('pa').days['2026-12-31'].a === 13, '받은 분 12 → 13실 · OT 4 · 합계 5');
  ok(ot('pb').days['2026-12-31'].ot === 1 && ot('pb').tot === 1, '준 분 11 → 10실 · OT 1');
  ok(!ot('hk') && !ot('pa', '2026-11'), '하우스키퍼 · 12월 전 달은 안 건드림');
  ok(DB['meta/ot_srv'].on === true, 'meta/ot_srv.on');
  console.log('③ 메모 · 완료만 바뀜');
  let r0 = reads, w0 = writes.length; await edit('2026-12-31', d => { d.r['401'][2] = '악취'; d.r['401'][4] = 1; }); ok(reads === r0 && writes.length === w0, '읽기 0 · 쓰기 0');
  console.log('④ 지난 날 고침 · 간단 · 로얄 · 2901 · 별칭');
  w0 = writes.length; await edit('2026-12-30', d => { d.r['401'][0] = '간단'; }); ok(ot('pa').days['2026-12-30'].u === 9.5 && ot('pa').days['2026-12-30'].ot === 0.5 && ot('pa').days['2026-12-30'].a === 10, '간단 = 0.5유닛 (달력은 10실)');
  ok(writes.slice(w0).filter(p => p.startsWith('leave_work')).join() === 'leave_work/ot_pa_2026-12', '바뀐 분만 씀');
  await edit('2026-12-30', d => { d.r['3001'][1] = '나래2'; }); ok(ot('pb').days['2026-12-30'].u === 11 && ot('pb').days['2026-12-30'].ot === 2, '로얄 2유닛 · 별칭도 같은 분으로 합침 (9 + 2)');
  await edit('2026-12-30', d => { d.r['2901'][1] = '가람,다솜'; }); ok(ot('pc').days['2026-12-30'].u === 1 && ot('pa').days['2026-12-30'].u === 10.5, '2901 은 두 분 다 1유닛');
  console.log('⑤ VOC 차감 · 다시 풀기');
  await edit('cfg-2026-12', d => { d.deduct = [{ n: '가람', d: '2026-12-31', u: 1, room: '401' }]; }); ok(ot('pa').days['2026-12-31'].u === 12 && ot('pa').days['2026-12-31'].ot === 3 && ot('pa').days['2026-12-31'].a === 13, 'OT 3 · 달력 13실 그대로');
  await edit('cfg-2026-12', d => { d.deduct = []; }); ok(ot('pa').days['2026-12-31'].ot === 4, '풀면 OT 4');
  console.log('⑥ 시상: 교육생 방이 대상자 유닛으로');
  await edit('2026-12-31', d => { d.r['601'] = ['1', '교육생', '', '', 1, 0]; }); await edit('cfg-2026-12', d => { d.awards = [{ n: '다솜', u: 1, st: '당월 지급 대상' }]; });
  ok(ot('pc').days['2026-12-31'].u === 10 && ot('pc').days['2026-12-31'].ot === 1 && ot('pc').days['2026-12-31'].a === 9, '다솜 9 + 1 = 10유닛 · OT 1 · 달력 9실'); ok(ot('pc').aw === 1 && ot('pc').days['2026-12-31'].r === 1 && !('aw' in ot('pa')), '폰에 보일 시상 1유닛 (그 중 날짜 OT 로 들어간 몫 1) · 다른 분은 없음');
  await edit('cfg-2026-12', d => { d.awards[0].st = '이월'; }); ok(!('aw' in ot('pc')) && ot('pc').days['2026-12-31'].ot === 0, '이월로 바꾸면 바로 사라짐'); await edit('cfg-2026-12', d => { d.awards[0].st = '시상 완료'; d.awards[0].u = 3; }); ok(ot('pc').aw === 3 && ot('pc').tot === 1, '교육생 방이 모자라도 받을 시상은 3 그대로');
  console.log('⑦ 두 변경이 겹침: 옛 자료를 읽은 계산이 늦게 끝나도 새 숫자를 안 덮음');
  hook = async () => { await edit('2026-12-31', d => { d.r['414'][1] = '가람'; }); };
  await edit('2026-12-31', d => { d.r['401'][1] = '다솜'; }); ok(ot('pa').days['2026-12-31'].a === 13 && ot('pb').days['2026-12-31'].a === 9, '가람 13 − 1 + 1 = 13실 · 나래 9실 (나중 것까지 반영)');
  console.log('⑧ 실패하면 창이 대신 올리게 · 풀리면 통째로');
  boom = true; let th = 0; const e1 = edit('2026-12-31', d => { d.r['402'][1] = '다솜'; }); await e1.catch(() => { th = 1; }); ok(th && DB['meta/ot_srv'].on === false && DB['meta/ot_srv'].err === '끊김', '세 번 해도 안 되면 on:false');
  boom = true; setTimeout(() => { boom = false; }, 300); await edit('2026-12-31', d => { d.r['402'][1] = '가람'; }); ok(DB['meta/ot_srv'].on === true, '잠깐 끊긴 것은 저절로 다시 해서 성공'); await edit('2026-12-31', d => { d.r['402'][1] = '다솜'; });
  delete DB['meta/ot_srv']; delete DB['leave_work/ot_pb_2026-12']; await edit('2026-12-31', d => { d.r['403'][1] = '다솜'; }); ok(DB['meta/ot_srv'].on === true && ot('pb') && ot('pa').days['2026-12-31'].a === 11, '다음 변경 때 모두 다시 맞춤');
  console.log('⑨ 새해 첫 변경: 지난달도 다시 맞춤 (12/31 13:34 옛 숫자가 이때 고쳐짐)');
  NOW = Date.parse('2027-01-01T08:00:00+09:00'); DB['leave_work/ot_pa_2026-12'] = { pid: 'pa', tot: 99, days: {} }; day('2027-01-01', []); await edit('2027-01-01', d => { d.r['401'] = ['1', '가람', '', '', 0, 0]; });
  ok(ot('pa').tot !== 99 && ot('pa').v === 2 && ot('pa', '2027-01').days['2027-01-01'].a === 1, '12월 · 1월 둘 다');
  console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
