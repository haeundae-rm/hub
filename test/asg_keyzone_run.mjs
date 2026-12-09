// 🔑 A키 구역 먼저 · 헬퍼 구역 단위 시험 (2026-12-09 소장님) — node test/asg_keyzone_run.mjs  (만든 자료 · 가명)
//   ① A키가 출근하면 그 층 A구역은 그분이 (층 효율 때문에 남에게 넘기지 않음 — 12/8 15층 같은 날)
//   ② 한 층 A·B키가 다 쉬어 헬퍼가 들어가면 번호가 띄엄띄엄 섞이지 않게 (구역 · 이어진 번호 단위)
import { runAssign } from '../assign.js';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const B_SUF = ['10', '11', '15', '16', '17'], zone = r => B_SUF.includes(r.slice(-2)) ? 'B' : 'A';
const P = ['가람', '나래', '다솜', '라온', '마루', '바다', '사랑', '아라'];
const aKey = { 14: '가람', 15: '나래', 16: '다솜', 17: '라온', 18: '마루' }, bKey = { 14: '바다', 15: '사랑', 16: '아라', 17: '하늘', 18: '구름' };
const cfg = { aKey, bKey, royalOk: [], pltBlue: [], quota: {} };
const R = (f, ss) => ss.map(s => ({ room: String(f * 100 + s), floor: f, st: '1', m1: '', m2: '' }));
const opt = { seeds: [11, 23], iter: 60000 };
console.log('① 12/8 같은 날: 15층 A키 출근 · B키 휴무 · 17층 A·B 휴무 · 다른 분은 층 2개까지 요청');
{ const rooms = [...R(15, [3, 5, 6, 7, 8, 11, 13, 14, 16]), ...R(17, [3, 5, 6, 7, 11, 12, 14]), ...R(14, [1, 2, 3, 4, 5, 6, 7, 8]), ...R(16, [1, 2, 3, 4, 5, 6, 7, 8])];
  const ho = { 나래: 8, 가람: 8, 다솜: 8, 마루: 8 };   // 마루 = 다른 층 담당(18층 방 없음) → 헬퍼
  const res = runAssign(rooms, ho, cfg, [], {}, Object.assign({}, opt, { req: [{ t: 'floors', name: '마루', max: 2 }] }));
  const aRooms = Object.keys(res.owner).filter(r => r.startsWith('15') && zone(r) === 'A');
  const lost = aRooms.filter(r => res.owner[r] !== '나래');
  ok(lost.length === 0 || res.workers['나래'].rooms.every(r => r.startsWith('15')), '15층 A구역 ' + aRooms.length + '실 중 남이 받은 방 ' + lost.length + ' (나래 = ' + res.workers['나래'].rooms.join(' ') + ')'); }
console.log('② 17층 A·B키 모두 휴무 → 헬퍼 둘이 구역 단위로');
{ const rooms = [...R(17, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]), ...R(14, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), ...R(16, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])];
  const ho = { 가람: 12, 다솜: 12, 마루: 8, 바다: 8 };
  const res = runAssign(rooms, ho, cfg, [], {}, opt);
  const L = Object.keys(res.owner).filter(r => r.startsWith('17')).sort();
  let breaks = 0; ['A', 'B'].forEach(z => { const seq = L.filter(r => zone(r) === z).map(r => res.owner[r]); const seen = {}; seq.forEach((n, i) => { if (i && n !== seq[i - 1] && seen[n]) breaks++; seen[n] = 1; }); });
  ok(breaks === 0, '17층 번호 띄엄띄엄 섞임 ' + breaks + '곳 — ' + L.map(r => r.slice(2) + res.owner[r].slice(0, 1)).join(' ')); }
console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
