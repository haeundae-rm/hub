// 🔒 메이드별 유닛 고정 (2026-12-16 하우스키퍼 의견 12/13: 관리자가 넣은 유닛은 절대 고정, 안 맞으면 경고) — node test/asg_units_run.mjs (가명)
import { runAssign } from '../assign.js';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const R = (f, ss) => ss.map(s => ({ room: String(f * 100 + s), floor: f, st: '1', m1: '', m2: '' }));
const cfg = { aKey: { 12: '가람', 13: '나래' }, bKey: {}, royalOk: [], pltBlue: [], quota: {} };
const rooms = [...R(12, [1, 2, 3, 4, 5, 6, 7, 8]), ...R(13, [1, 2, 3, 4, 5, 6, 7, 8]), ...R(14, [1, 2, 3, 4, 5, 6, 7, 8])];
const O = { seeds: [11, 23], iter: 30000 };
// ① 설정 합 = 방 수 → 설정 그대로
const ho = { 가람: 9, 나래: 8, 다솜: 7 };
const a = runAssign(rooms, ho, cfg, [], {}, O);
ok(Object.keys(ho).every(n => Math.abs(a.workers[n].load - ho[n]) < 1e-9), '설정 그대로 (' + Object.keys(ho).map(n => n + ' ' + ho[n] + '→' + a.workers[n].load).join(', ') + ')');
ok(a.stats.fixUnits === true && a.stats.unitGap === 0, 'stats.fixUnits · unitGap 0');
// ② 설정 합 < 방 수 → 아무도 늘리지 않고 남은 방은 미배정
const ho2 = { 가람: 8, 나래: 8, 다솜: 6 };
const b = runAssign(rooms, ho2, cfg, [], {}, O);
ok(Object.keys(ho2).every(n => b.workers[n].load <= ho2[n] + 1e-9), '방이 남아도 설정보다 늘지 않음 (' + Object.keys(ho2).map(n => n + ' ' + ho2[n] + '→' + b.workers[n].load).join(', ') + ')');
ok(b.left.length === 2 && b.stats.unitGap === -2, '남은 2실 미배정 · unitGap −2 (미배정 ' + b.left.length + ')');
// ③ 예전 방식(그래도 엔진이 나누게) = fixUnits false → 엔진이 늘려서 다 배정
const c = runAssign(rooms, ho2, cfg, [], {}, Object.assign({ fixUnits: false }, O));
ok(c.left.length === 0 && c.stats.fixUnits === false, 'fixUnits:false 면 예전처럼 엔진이 유닛 조정 (미배정 ' + c.left.length + ')');
// ④ 2901 PLT: PLT 명단과 로얄 명단에 다 있는 분이 2901 을 두 번 받지 않음
const cfg2 = Object.assign({}, cfg, { pltBlue: ['가람', '나래'], royalOk: ['가람', '다솜'] });
const rooms2 = [...rooms.slice(0, 23), { room: '2901', floor: 29, st: '1', m1: '', m2: '' }];
const d = runAssign(rooms2, { 가람: 9, 나래: 8, 다솜: 7 }, cfg2, [], {}, O);
const own = String(d.owner['2901'] || '').split(/,\s*/).filter(Boolean);
ok(own.length > 0 && new Set(own).size === own.length, '2901 담당 중복 없음 (' + own.join(', ') + ')');
ok(['가람', '나래', '다솜'].every(n => Math.abs(d.workers[n].load - { 가람: 9, 나래: 8, 다솜: 7 }[n]) < 1e-9), '2901 들어가도 유닛 그대로');
// ⑤ 2유닛 방(로얄)이 남았는데 두 분이 1유닛씩 남은 경우 → 방 하나 넘겨서라도 다 배정 (유닛 그대로)
const cfg3 = { aKey: {}, bKey: {}, royalOk: ['가람', '나래'], pltBlue: [], quota: {} };
const rooms3 = [...R(12, [1, 2, 3, 4, 5, 6, 7]), ...R(13, [1, 2, 3, 4, 5, 6, 7]), { room: '3001', floor: 30, st: '1', m1: '', m2: '' }, { room: '3002', floor: 30, st: '1', m1: '', m2: '' }];
const ho3 = { 가람: 9, 나래: 9 };
const e = runAssign(rooms3, ho3, cfg3, [], {}, O);
ok(e.left.length === 0 && ['가람', '나래'].every(n => Math.abs(e.workers[n].load - ho3[n]) < 1e-9), '로얄 2유닛도 자리 맞춰 다 배정 (미배정 ' + e.left.join(',') + ' · ' + ['가람', '나래'].map(n => n + ' ' + e.workers[n].load).join(', ') + ')');
console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
