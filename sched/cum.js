// hub/sched/cum.js — 누적 현황(hist) 셈 (2026-12-24). 화면 없이 계산만
// 해가 바뀌어도 이어서 셈. 자동 편성 · 편성 화면 표 · 보기 화면 표가 모두 이 숫자를 씀 (예전엔 자동 편성만 명단에 따로 적어 둔 누적을 써서 「확정하기」만 누른 달이 빠지고, 두 번 넘기면 두 번 더해졌음)
// hist = { ec: { 'YYYY-MM': { 이름: [E일수, C일수] } }, hol: [{ date, name, att: { 이름: '출'|'휴' } }], work: { 'YYYY-MM': { 이름: 출근율 } } }
// 쓰는 곳: sched/sched.js · sched/view.js

// 기록이 있는 달 (확정을 푼 달은 null 로 남음 — Firestore merge 는 칸을 지우지 못해서)
export const ecMonths = hist => Object.keys((hist && hist.ec) || {}).filter(k => hist.ec[k] && Object.keys(hist.ec[k]).length).sort();

// 그 사람의 누적. from <= 달 < to ('YYYY-MM', 없으면 끝까지)
export function cumOf(hist, name, to, from) {
  const inR = k => (!to || k < to) && (!from || k >= from);
  const v = ecMonths(hist).filter(inR).map(k => hist.ec[k][name]).filter(Boolean);
  const h = ((hist && hist.hol) || []).filter(x => inR(x.date.slice(0, 7))).map(x => (x.att || {})[name]).filter(Boolean);
  const work = Object.keys((hist && hist.work) || {}).filter(k => inR(k) && hist.work[k]).map(k => hist.work[k][name]).filter(x => x != null);
  const sum = (a, i) => a.reduce((t, x) => t + x[i], 0);
  const sE = sum(v, 0), sC = sum(v, 1);
  return { m: v.length, sE, sC, E: v.length ? sE / v.length : null, C: v.length ? sC / v.length : null, holW: h.filter(x => x === '출').length, holT: h.length, work };
}
