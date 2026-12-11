// 🏗 특화(23·24F) 한 분 두 층 몰림 막기 시험 (2026-12-11 하우스키퍼 의견) — node test/asg_spec_run.mjs  (만든 자료 · 가명)
import { runAssign } from '../assign.js';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const R = (f, ss) => ss.map(s => ({ room: String(f * 100 + s), floor: f, st: '1', m1: '', m2: '' }));
// 23층 B키 = 가람(출근) · 23층 A키·24층 A·B키 휴무 · 특화 가능자 = 가람, 나래
const cfg = { aKey: { 23: '휴1', 24: '휴2', 7: '다솜', 12: '휴4' }, bKey: { 23: '가람', 24: '휴3' }, royalOk: [], pltBlue: [], quota: {}, specOk: ['가람', '나래'] };
const rooms = [...R(23, [16, 17]), ...R(24, [1, 2, 3, 4]), ...R(7, [1, 2, 3, 4, 5, 6]), ...R(12, [1, 2, 3, 4, 5, 6])];
const ho = { 가람: 6, 나래: 6, 다솜: 6 };   // 예전 엔진: 가람 23+24 (층 효율) · 나래 12
const res = runAssign(rooms, ho, cfg, [], {}, { seeds: [11, 23], iter: 40000 });
const both = Object.entries(res.workers).filter(([, w]) => w.floors.includes(23) && w.floors.includes(24)).map(([n]) => n);
ok(both.length === 0, '23·24층을 한 분이 둘 다 받지 않음 — ' + Object.entries(res.workers).map(([n, w]) => n + ' ' + w.floors.join('·')).join(' / '));
ok(!Object.values(res.workers).some(w => (w.floors.includes(23) || w.floors.includes(24)) && w.floors.length >= 3), '특화 받은 분은 3개 층 없음');
const r2 = runAssign(rooms, ho, cfg, [], {}, { seeds: [11, 23], iter: 40000, specBoth: 0, spec3f: 0 });
ok(Object.keys(r2.owner).length === Object.keys(res.owner).length, '끄기(specBoth 0 · spec3f 0)도 오류 없음');
console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
