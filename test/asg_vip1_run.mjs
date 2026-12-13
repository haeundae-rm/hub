// 💎 VIP·르씨엘 1인 1실 (2026-12-12 하우스키퍼 의견 · 소장님: 10실 미만이면 1인 1실 우선, 10실 이상이면 예전대로) — node test/asg_vip1_run.mjs (가명)
import { runAssign } from '../assign.js';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const R = (f, ss, vip) => ss.map(s => ({ room: String(f * 100 + s), floor: f, st: '1', m1: vip && vip.includes(s) ? 'VIP' : '', m2: '' }));
const cfg = { aKey: { 27: '가람', 28: '나래' }, bKey: {}, royalOk: [], pltBlue: [], quota: {} };
const rooms = [...R(27, [1, 2, 3, 4, 5, 6, 7, 8], [1, 3]), ...R(28, [1, 2, 3, 4, 5, 6, 7, 8]), ...R(26, [1, 2, 3, 4, 5, 6, 7, 8])];
const ho = { 가람: 8, 나래: 8, 다솜: 8 };
const res = runAssign(rooms, ho, cfg, [], {}, { seeds: [11, 23], iter: 40000 });
ok(res.workers['가람'].vip <= 1, 'VIP 2실(10실 미만) → A키 자기 층이라도 1인 1실 — 2701 ' + res.owner['2701'] + ' · 2703 ' + res.owner['2703']);
const many = rooms.map((x, i) => i < 12 ? Object.assign({}, x, { m1: 'VIP' }) : x);
const r2 = runAssign(many, ho, cfg, [], {}, { seeds: [11, 23], iter: 40000 });
ok(r2.workers['가람'].rooms.filter(r => r.startsWith('27')).length >= 7, 'VIP 12실(10실 이상) → 예전대로 A키가 자기 층 VIP 여러 실 (가람 27층 ' + r2.workers['가람'].rooms.filter(r => r.startsWith('27')).length + '실)');
console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
