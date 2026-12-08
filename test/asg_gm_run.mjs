// 🏢 1405 총지배인 객실 = 신입 제외 시험 (2026-12-09) — node test/asg_gm_run.mjs  (만든 자료 · 가명)
//   신입 = VIP 빼는 분과 같음: 입사 3개월 미만(opts.vipNo) · 정량 8 미만 · 교육생. 14F 담당이 신입이어도 1405 는 다른 분께. 손으로 고친 칸(opts.fix)은 그대로
import { runAssign } from '../assign.js';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const P = ['가람', '나래', '다솜', '라온', '마루', '바다', '사랑', '아라', '자람', '차오', '카라', '타래'];
const cfg0 = { aKey: {}, bKey: {}, royalOk: ['가람', '나래', '다솜'], pltBlue: [], quota: {} };
for (let f = 5; f <= 31; f++) { cfg0.aKey[f] = P[f % P.length]; cfg0.bKey[f] = P[(f + 5) % P.length]; }
const A14 = cfg0.aKey[14], B14 = cfg0.bKey[14];
function day(seed) { const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(seed), rooms = [];
  for (let f = 5; f <= 31; f++) for (let s = 1; s <= (f >= 30 ? 12 : 16); s++) { const r = String(f * 100 + s); if (r === '1405' || rnd() < 0.3) rooms.push({ room: r, floor: f, st: '1', m1: '', m2: '' }); }
  return rooms; }
const opt = { seeds: [11], iter: 40000 };
function run(seed, o, cfgX) { const rooms = day(seed), ho = {}; P.forEach(n => { ho[n] = 0; });
  const units = rooms.reduce((s, x) => s + (['3001', '3002', '3101', '3102'].includes(x.room) ? 2 : 1), 0); P.forEach((n, i) => { ho[n] = Math.floor(units / P.length) + (i < units % P.length ? 1 : 0); });
  return runAssign(rooms, ho, Object.assign({}, cfg0, cfgX || {}), [], {}, Object.assign({}, opt, o || {})); }
console.log('① 신입 없음 → 1405 는 평소처럼 배정');
{ const r = run(7); ok(r.owner['1405'] && !r.left.includes('1405'), '1405 → ' + r.owner['1405']); }
console.log('② 14F A키가 입사 3개월 미만 → 1405 는 다른 분');
for (const sd of [7, 19, 33]) { const r = run(sd, { vipNo: [A14] }); ok(r.owner['1405'] && r.owner['1405'] !== A14 && !r.left.includes('1405'), '시드 ' + sd + ': 1405 → ' + r.owner['1405'] + ' (신입 ' + A14 + ' 아님)'); }
console.log('③ 14F A·B키 둘 다 신입(정량 8 미만 · 교육생) → 그래도 신입 아닌 분');
{ const r = run(7, { trainees: { [B14]: { floors: [], max: 2 } } }, { quota: { [A14]: 7 } }); ok(r.owner['1405'] && ![A14, B14].includes(r.owner['1405']), '1405 → ' + r.owner['1405']); }
console.log('④ 손으로 고친 칸은 신입이어도 그대로');
{ const r = run(7, { vipNo: [A14], fix: { '1405': A14 } }); ok(r.owner['1405'] === A14 && r.stats.fixed.includes('1405'), '1405 → ' + r.owner['1405'] + ' (고친 그대로)'); }
console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
