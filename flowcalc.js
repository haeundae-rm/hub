// ⏱ 예상 정비 종료시각 (2027-01-01 소장님 「인디게이터 공실과 배정을 대조하면 더 정확할 것 같다」) — 화면 없는 계산만, 시험 test/flow_eta_run.js
//   완료 시각 = 메이드가 누른 완료와 하비스 공실(exitw/{날}.rooms.{호실}.cl) 중 먼저. 메이드 기록의 약 1/4 은 3실 이상 몰아서 누른 것이라 누른 시각만으로는 속도가 틀어짐
//   예상 = 메이드마다 남은 방을 한 방씩 이어 놓고, 전체의 95% 가 끝나는 시각 · 마지막 방이 끝나는 시각을 봄
//     (예전: 남은 방 ÷ 전체 최근 1시간 속도 → 방이 빨리 끝난 메이드가 계속 일하는 셈이라 실제 마지막보다 중앙값 2시간쯤 일렀음)
//   숫자는 2026-12-18 ~ 12-31 14일 실제 기록으로 맞춤
export const PACE = { start: 9 * 60 + 30, n: 3, k: 6, am: 55, pm: 40, h0: 10 * 60, h1: 14 * 60, most: 0.95 };
const UC_WIN = 10 * 60e3;   // 정비보고서(jbr xwAuto)와 같음: 공실 뒤 10분 안에 다시 녹색이면 완료가 아님
// 하비스 공실 시각 (ms) — 퇴실 감지보다 앞선 것, 곧 풀린 것, 직원 투숙 방은 안 씀
export function clAt(e, now) {
  const c = e && e.cl && Number(e.cl.at); if (!c || c > now || e.cap === 'duty' || c < (Number(e.at) || 0)) return 0;
  const u = e.uc && Number(e.uc.at); return u && u > c && u - c <= UC_WIN ? 0 : c;
}
// 한 방에 드는 시간(분)의 기본값: 오전은 퇴실을 기다리느라 더디고(55분) 오후 2시부터 40분
export const baseMin = m => PACE.am + (PACE.pm - PACE.am) * Math.max(0, Math.min(1, (m - PACE.h0) / (PACE.h1 - PACE.h0)));
// 그 메이드의 한 방 시간 = 최근 3실에 걸린 시간 + 기본값 6실치 (한두 번 몰아 누른 것에 안 흔들리게)
export function maidPlan(ts, rem, nm) {
  const S = [PACE.start].concat(ts).slice(-PACE.n - 1), last = S[S.length - 1];
  const per = (Math.max(0, last - S[0]) + PACE.k * baseMin(nm)) / (S.length - 1 + PACE.k), from = Math.max(last, nm - per / 2), L = [];
  for (let i = 1; i <= rem; i++) L.push(Math.max(nm + 5, from + per * i));
  return L;
}
// maids [{ n, all, dn, ts: 끝낸 시각(분, 오름차순, 로얄은 두 번) }] → { most 95% 시각 | null(이미 지남), last 마지막 방, late [{ n, rem, eta }] }
export function etaOf(maids, nm) {
  const P = []; let dn = 0, all = 0; const late = [];
  maids.forEach(m => { all += m.all; dn += m.dn; const rem = m.all - m.dn; if (rem <= 0) return; const L = maidPlan(m.ts, rem, nm); P.push(...L); late.push({ n: m.n, rem, eta: L[L.length - 1] }); });
  P.sort((a, b) => a - b); late.sort((a, b) => b.eta - a.eta || b.rem - a.rem);
  const need = Math.ceil(all * PACE.most) - dn;
  return { most: need > 0 && P.length ? P[need - 1] : null, last: P.length ? P[P.length - 1] : null, late };
}
