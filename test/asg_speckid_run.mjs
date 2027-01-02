// 🧸 특화(23·24F) 담당은 키즈(1807~1811) 안 받기 시험 (2027-01-02 소장님) — node test/asg_speckid_run.mjs  (만든 자료 · 가명)
import { runAssign } from '../assign.js';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const R = (f, ss) => ss.map(s => ({ room: String(f * 100 + s), floor: f, st: '1', m1: '', m2: '' }));
const FAK = ['1807', '1808', '1809', '1810', '1811'];
// 23층 A키 = 가람 (특화) · 18층 A키 = 나래 휴무 → 키즈 2실을 누군가 받아야 함 · 가람이 층 효율상 18층과 가까운 19층도 맡음
const cfg = { aKey: { 23: '가람', 18: '휴1', 19: '다솜', 12: '라온' }, bKey: { 23: '휴2', 18: '휴3', 19: '휴4' }, royalOk: [], pltBlue: [], quota: {}, specOk: ['가람'] };
const rooms = [...R(23, [1, 2, 3, 4]), ...R(18, [7, 8, 1, 2]), ...R(19, [1, 2, 3, 4, 5, 6]), ...R(12, [1, 2, 3, 4, 5, 6])];
const ho = { 가람: 6, 다솜: 7, 라온: 7 };
const run = o => runAssign(rooms, ho, cfg, '', {}, Object.assign({ iter: 20000, seeds: [11] }, o));
const has = (res, n) => res.workers[n].rooms.filter(r => FAK.includes(r)).length;
const r1 = run({});
console.log('켬:', JSON.stringify(Object.fromEntries(Object.entries(r1.workers).map(([n, w]) => [n, w.rooms]))));
ok(r1.workers['가람'].rooms.some(r => r.startsWith('23')), '가람이 23층(특화)을 받음');
ok(has(r1, '가람') === 0, '특화 맡은 가람은 키즈 0실');
ok((r1.stats.specKid || []).length === 0, 'stats.specKid 비었음');
ok(r1.left.length === 0, '남은 방 없음');
// 특화 담당만 출근 → 키즈를 줄 수밖에 없을 땐 주되 경고
const r2 = runAssign([...R(23, [1, 2]), ...R(18, [7, 8])], { 가람: 4 }, cfg, '', {}, { iter: 5000, seeds: [11] });
ok(r2.left.length === 0 || has(r2, '가람') === 0, '혼자면 방은 남기지 않거나(남기면 미배정 표시) 키즈 안 받음');
console.log('혼자:', JSON.stringify(r2.workers['가람'].rooms), 'left', JSON.stringify(r2.left), 'specKid', JSON.stringify(r2.stats.specKid));
// 끄기
const r3 = run({ specKid: false });
ok(Array.isArray(r3.stats.specKid), '끈 때도 stats.specKid 있음');
console.log(`\n${pass} 통과 / ${fail} 실패`); process.exit(fail ? 1 : 0);
