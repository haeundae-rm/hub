// 📊 결산 (2026-11-19) — 허브 첫 화면 '결산' 버튼 안
//   12/1: ① 🧾 정비보조 월 출역표 → 📅 정비보조 근태현황(supatt.js)으로 바뀜 (같은 출퇴근 기록 + 검수 · 고치기 · 새 엑셀)
//   ② 연차 대장 출력 → 연차 · 근무 화면으로 가는 길만
export function setupClose() {
  function html() {
    return '<div class="card"><h2>📋 연차 대장</h2><p class="note" style="margin:0 0 12px">룸메이드 연차 대장(A4 가로)과 월별 잔여 안내는 연차 · 근무 화면의 「대장 출력」에서 뽑아요.</p><a class="big-btn sec linkbtn" href="./leave/">연차 · 근무 열기</a></div>';
  }
  return { html };
}
