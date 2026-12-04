// 📊 자동 배정 PLT · 키즈 형평성 비교 (2026-12-04) — 준비: git show main:assign.js > old_assign.mjs · cp assign.js new_assign.mjs (같은 폴더) → node asg_fair_cmp.mjs [날 수]
import * as O from './old_assign.mjs'; import * as N from './new_assign.mjs';
const C = O.DEF_CFG, FAK = ['1807','1808','1809','1810','1811'], A18 = C.aKey[18];
function day(seed) {
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(seed);
  const rooms = [];
  for (let f = 5; f <= 29; f++) { const n = f >= 27 ? 10 : f >= 23 && f <= 24 ? 16 : 18; for (let s = 1; s <= n; s++) { const r = String(f * 100 + s); if (r === '2901' || FAK.includes(r) || rnd() < 0.45) rooms.push({ room: r, floor: f, st: '1', m1: '', m2: '', theme: FAK.includes(r) }); } }
  const names = [...new Set([...Object.values(C.aKey), ...Object.values(C.bKey)])].sort(() => rnd() - 0.5);
  if (!names.slice(0, Math.round(rooms.length / 9)).includes(A18)) names.unshift(A18);
  const ho = {}; names.slice(0, Math.round(rooms.length / 9)).forEach(n => { ho[n] = 9; });
  const kids = {}, plt = {}; Object.keys(ho).forEach(n => { kids[n] = [Math.floor(rnd() * 4), Math.floor(rnd() * 10)]; plt[n] = Math.round((rnd() * 10 - 5) * 10) / 10; });
  return { rooms, ho, kids, plt };
}
const floorsAvg = res => { const ws = Object.values(res.workers).filter(w => w.rooms.length); return ws.reduce((s, w) => s + w.floors.length, 0) / ws.length; };
const K = +process.argv[2] || 10; let same = 0, t = { fO: 0, fN: 0, kO: 0, kN: 0, kMinO: 0, kMinN: 0, pO: 0, pN: 0, three: [0, 0] };
for (let i = 1; i <= K; i++) {
  const d = day(i * 131 + 7), o = { seeds: [11, 23], iter: 60000 };
  const a = O.runAssign(d.rooms, d.ho, C, [], {}, o), b0 = N.runAssign(d.rooms, d.ho, C, [], {}, o);
  if (JSON.stringify(a.owner) === JSON.stringify(b0.owner)) same++;
  const b = N.runAssign(d.rooms, d.ho, C, [], {}, Object.assign({}, o, { kids: d.kids, plt: d.plt }));
  const kidSum = res => FAK.map(r => res.owner[r]).filter(n => n && n !== A18).reduce((s, n) => s + d.kids[n][0], 0);
  const pltSum = res => String(res.owner['2901'] || '').split(', ').filter(Boolean).reduce((s, n) => s + (d.plt[n] || 0), 0);
  t.fO += floorsAvg(a); t.fN += floorsAvg(b); t.kO += kidSum(a); t.kN += kidSum(b); t.pO += pltSum(a); t.pN += pltSum(b);
  t.three[0] += Object.values(a.workers).filter(w => w.floors.length >= 3).length; t.three[1] += Object.values(b.workers).filter(w => w.floors.length >= 3).length;
}
console.log('자료 없을 때 예전과 똑같음', same + '/' + K);
console.log('평균 층', (t.fO / K).toFixed(2), '→', (t.fN / K).toFixed(2), '| 3개 층 인원', t.three.join(' → '));
console.log('키즈 받은 분(18층 담당 빼고) 순번 횟수 합', t.kO, '→', t.kN, '(낮을수록 적게 한 분에게)');
console.log('2901 세 분 (누적−균등) 합', t.pO.toFixed(1), '→', t.pN.toFixed(1), '(낮을수록 적게 한 분에게)');
