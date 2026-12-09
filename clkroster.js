// 🕘 출근 명단 (2026-12-09 소장님: 출근 대상자만 [출근하기]) — 정비보고서 출근 카드(휴 · 퇴사 · 공란 빼고)를 메이드 휴대폰이 읽는 meta/clk_{날} 에 같이 씀
//   카드가 바뀌는 곳(정비보고서 저장 · 인원 추가 · 빼기 · 자동 배정 넣기 · 노쇼 · 확정 취소)마다 같은 묶음에 넣음 → 인원 추가하면 그 자리에서 출근 가능
//   메이드 앱(rm/app/clockui.js)은 이 명단 + 이미 보낸 배정 명단(days/{날}.maids)을 합쳐 봄. 둘 다 비면 막지 않음
export function rosterNames(cards) {
  const seen = {};
  return (cards || []).filter(k => k && k.n && !/휴|퇴사|공란/.test(String(k.u == null ? '' : k.u))).map(k => String(k.n).trim().slice(0, 20)).filter(n => n && !seen[n] && (seen[n] = 1));
}
export function rosterOp(S, ds, cards) { return { op: 'merge', path: 'meta/clk_' + ds, data: { names: rosterNames(cards), at: S.SERVER_TIME } }; }
