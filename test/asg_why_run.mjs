// 💡 방마다 「왜 이분께」 한 줄 시험 (2026-12-10 소장님) — node test/asg_why_run.mjs  (만든 자료 · 가명)
import { runAssign } from '../assign.js';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const aKey = { 14: '가람', 15: '나래', 16: '다솜', 30: '마루', 31: '바다' }, bKey = { 14: '사랑', 15: '아라', 16: '하늘' };
const cfg = { aKey, bKey, royalOk: ['마루', '바다'], pltBlue: [], quota: {} };
const R = (f, ss) => ss.map(s => ({ room: String(f * 100 + s), floor: f, st: '1', m1: '', m2: '' }));
const rooms = [...R(14, [1, 2, 3, 4, 10, 11]), ...R(15, [1, 2, 3, 10, 11]), ...R(16, [1, 2, 3, 4, 5, 10, 11]), ...R(31, [1, 2, 5, 6])];
const ho = { 가람: 6, 나래: 3, 사랑: 2, 바다: 8, 구름: 6 };   // 15층 B키·16층 A·B키 휴무 · 구름 = 헬퍼
const res = runAssign(rooms, ho, cfg, [], {}, { seeds: [11], iter: 20000, fix: { 3105: '바다' } });
const W = res.why || {};
ok(Object.keys(res.owner).filter(r => r !== '2901').every(r => W[r]), '배정된 방마다 이유가 있음 (' + Object.keys(W).length + '실)');
ok(/14층 A키 담당 구역/.test(W['1401'] || ''), '1401 → ' + W['1401']);
ok(/^16층 /.test(W['1601'] || '') && !/옮기기 ·/.test(W['1601']), '1601 → ' + W['1601']);
ok(/손으로 고친 칸/.test(W['3105'] || ''), '3105 → ' + W['3105']);
ok(/^로얄/.test(W['3101'] || ''), '3101 → ' + W['3101']);
ok(!Object.values(W).some(t => /가람|나래|사랑|바다|구름/.test(t)), '이유 글에 이름은 안 넣음 (역할로만)');
console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
