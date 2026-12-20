// 12/20 체크인 전 최대 VC 저장 (vcmax.js) 시험: node test/vcmax_run.mjs
import { keepVcMax, inWindow, dayOf } from '../vcmax.js';
let ok = 0, bad = 0; const t = (c, m) => { c ? ok++ : bad++; if (!c) console.log('❌', m); };
const K = (h, m) => Date.parse('2026-12-21T' + String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':00+09:00');
const db = {}; const S = { get: async p => db[p] || null, set: async (p, v) => { db[p] = v; } };
t(inWindow(K(13, 59)) && !inWindow(K(14, 0)) && !inWindow(K(5, 59)), '창 6:00~13:59');
t(dayOf(K(0, 30)) === '2026-12-21', '한국 날짜');
t(await keepVcMax(S, { vc: 40, at: K(9, 40) }, 'a', K(9, 41)), '첫 값 저장');
t(db['meta/vcmax_2026-12-21'].vc === 40 && db['meta/vcmax_2026-12-21'].from === K(9, 40), '첫 값 · 시작 시각');
t(!(await keepVcMax(S, { vc: 35, at: K(10, 0) }, 'a', K(10, 0))), '작은 값은 안 씀');
t(await keepVcMax(S, { vc: 92, at: K(13, 59) }, 'a', K(13, 59)), '큰 값 저장');
t(db['meta/vcmax_2026-12-21'].vc === 92 && db['meta/vcmax_2026-12-21'].from === K(9, 40), '최대 92 · 시작 9:40 유지');
t(!(await keepVcMax(S, { vc: 120, at: K(14, 1) }, 'a', K(14, 1))), '14시 뒤는 안 셈');
t(!(await keepVcMax(S, { vc: 130, at: K(11, 0) }, 'a', K(11, 20))), '5분 넘은 옛 소식은 안 셈');
t(!(await keepVcMax(S, null, 'a')) && !(await keepVcMax(S, { at: K(9, 0) }, 'a', K(9, 0))), '판독기 없음');
console.log(ok + '개 통과 · ' + bad + '개 실패'); if (bad) process.exit(1);
