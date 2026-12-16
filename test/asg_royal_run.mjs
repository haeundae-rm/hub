// 👑 로얄 상한 · ✋ 손으로 고친 칸 시험 (2026-12-05) — node test/asg_royal_run.mjs  (만든 자료 · 가명)
//   로얄 한 분 최대 2실 · 로얄 가능자가 모자랄 때만 3실(stats.royal3) · 4실 금지 · 그래도 모자라면 가능자 아닌 분(stats.royalExt)
//   opts.fix = {객실: 이름} → 그 방은 그 분 그대로 (stats.fixed)
import { runAssign } from '../assign.js';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const R = ['3001', '3002', '3101', '3102'];
const P = ['가람', '나래', '다솜', '라온', '마루', '바다', '사랑', '아라', '자람', '차오', '카라', '타래'];
const cfg0 = { aKey: {}, bKey: {}, royalOk: [], pltBlue: [], quota: {} };
for (let f = 5; f <= 31; f++) { cfg0.aKey[f] = P[f % P.length]; cfg0.bKey[f] = P[(f + 5) % P.length]; }
function day(seed) { const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(seed), rooms = [];
  for (let f = 5; f <= 31; f++) for (let s = 1; s <= (f >= 30 ? 12 : 16); s++) { const r = String(f * 100 + s); if (R.includes(r) || rnd() < 0.3) rooms.push({ room: r, floor: f, st: '1', m1: '', m2: '' }); }
  return rooms; }
const roy = res => Object.fromEntries(Object.entries(res.workers).map(([n, w]) => [n, w.rooms.filter(r => R.includes(r)).length]).filter(([, k]) => k));
const opt = { seeds: [11], iter: 40000 };
function run(okList, away, o) { const rooms = day(7), ho = {}; P.filter(n => !away.includes(n)).forEach(n => { ho[n] = 0; });
  const units = rooms.reduce((s, x) => s + (R.includes(x.room) ? 2 : x.room === '2901' ? 3 : 1), 0), ns = Object.keys(ho); ns.forEach((n, i) => { ho[n] = Math.floor(units / ns.length) + (i < units % ns.length ? 1 : 0); });
  const cfg = Object.assign({}, cfg0, { royalOk: okList }); return runAssign(rooms, ho, cfg, [], {}, Object.assign({}, opt, o || {})); }
const A30 = cfg0.aKey[30], A31 = cfg0.aKey[31];
console.log('① 가능자 넉넉 → 한 분 2실까지');
{ const r = run(['가람', '나래', '다솜'], [A30, A31]), c = roy(r); ok(Object.values(c).every(k => k <= 2) && Object.values(c).reduce((a, b) => a + b, 0) === 4 && !r.stats.royal3.length && !r.stats.royalExt.length, JSON.stringify(Object.values(c))); }
console.log('② 가능자 1명 (12/5 같은 날) → 4실 안 됨');
{ const r = run(['가람'], [A30, A31]), c = roy(r); ok(Object.values(c).every(k => k <= 3) && Object.values(c).reduce((a, b) => a + b, 0) === 4, '나눔 ' + JSON.stringify(c));
  ok(r.stats.royalExt.length > 0 || r.stats.royal3.length > 0, '경고 있음 (3실 ' + r.stats.royal3.join(',') + ' / 가능자 아님 ' + r.stats.royalExt.join(',') + ')'); }
console.log('③ 가능자 2명이면 3실 없이 2+2');
{ const r = run(['가람', '나래'], [A30, A31]), c = roy(r); ok(c['가람'] === 2 && c['나래'] === 2 && !r.stats.royal3.length && !r.stats.royalExt.length, JSON.stringify(c)); }
console.log('④ opts.fix: 손으로 고친 방은 그대로');
{ const r0 = run(['가람', '나래', '다솜'], [A30, A31]), k = Object.keys(r0.owner).find(x => x !== '2901' && !R.includes(x) && r0.owner[x] !== '라온'), to = r0.owner[k] === '라온' ? '마루' : '라온';
  const r = run(['가람', '나래', '다솜'], [A30, A31], { fix: { [k]: to, '9999': '가람', '3001': '없는분' } });
  ok(r.owner[k] === to && r.stats.fixed.length === 1 && r.stats.fixed[0] === k, k + ' → ' + to + ' 그대로 · 없는 방 · 출근 안 한 분은 무시'); }
console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
