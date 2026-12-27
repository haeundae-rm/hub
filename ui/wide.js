/* 12/27 따로 열리는 화면(플로어 키 · 출퇴근 · 야간 보고서 · 습득물 · 퇴실 감지 · 서명)의 PC 배치 도우미 — 모양은 ui/wide.css
   --wz = 큰 모니터 확대(1~1.25배, 허브 안쪽 화면과 같은 셈), --wh = 제목 띠 아래 한 화면 높이. 1000px 아래(휴대폰)는 아무 일도 안 함 */
(function () {
  var R = document.documentElement;
  function fit() {
    var W = window.innerWidth, H = window.innerHeight, top = document.querySelector('.top');
    if (W < 1000) { R.style.removeProperty('--wz'); R.style.removeProperty('--wh'); return; }
    var z = Math.max(1, Math.min(1.25, W / 1440, H / 900));
    R.style.setProperty('--wz', z.toFixed(3));
    R.style.setProperty('--wh', Math.floor((H - (top ? top.offsetHeight : 62)) / z) + 'px');
  }
  addEventListener('resize', fit); addEventListener('load', fit);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fit); else fit();
  // 제목 띠가 늦게 나타나거나(연차: 자료를 읽은 뒤) 높이가 바뀌면 다시 셈
  document.addEventListener('DOMContentLoaded', function () { var t = document.querySelector('.top'); if (t && window.ResizeObserver) new ResizeObserver(fit).observe(t); });
  // 화면을 다시 그리기 전에 부르고, 그린 뒤 돌려받은 것을 부르면 [data-keep] 칸의 스크롤 자리가 그대로
  window.WideKeep = function () {
    var S = {};
    document.querySelectorAll('[data-keep]').forEach(function (e) { if (e.scrollTop) S[e.getAttribute('data-keep')] = e.scrollTop; });
    return function () { document.querySelectorAll('[data-keep]').forEach(function (e) { var y = S[e.getAttribute('data-keep')]; if (y) e.scrollTop = y; }); };
  };
})();
