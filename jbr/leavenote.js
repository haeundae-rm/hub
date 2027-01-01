// hub/jbr/leavenote.js — 룸메이드 당월 연차 사용 안내문 (2027-01-01 소장님: 사용 개수만, 날짜 · 누적 · 잔여는 넣지 않음)
(function () {
  const r1 = v => Math.round(v * 10) / 10, e = s => String(s).replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
  // P = 근태현황 연차대장 계산 (jbr/index.html ktPlan). 메이드 「내 근무」 와 같은 숫자 = 선지급 1 + 근태현황 연차 (반차 0.5)
  function list(P) {
    const L = P.rows.map(x => ({ n: x.name, v: x.v })).concat(P.miss.map(x => ({ n: x.n, v: x.a })), P.out.map(x => ({ n: x.n, v: x.a })), P.off.map(x => ({ n: x.name, v: x.cur })));
    return L.map(x => ({ n: x.n, v: r1(x.v) })).filter(x => x.v > 0).sort((a, b) => a.n.localeCompare(b.n, 'ko'));
  }
  const title = m => m.slice(0, 4) + '년 ' + (+m.slice(5)) + '월 연차 사용 안내';
  function html(m, L) {
    const n = L.length, c = n > 66 ? 4 : n > 16 ? 3 : 2, R = Math.ceil(n / c), h = Math.min(13, Math.max(5.2, 176 / Math.max(R, 1))), f = Math.min(16, Math.max(10, h * 1.45));   // 사람이 많아도 A4 한 장 (줄 높이 mm, 글자 pt)
    const cell = x => '<div class="r"><span class="n">' + e(x.n) + '</span><span class="v"><b>' + x.v + '</b>일</span></div>';
    const cols = Array.from({ length: c }, (_, k) => '<div class="c">' + L.slice(k * R, (k + 1) * R).map(cell).join('') + '</div>').join('');
    return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>' + title(m).replace(/ /g, '_') + '</title><style>@page{size:A4 portrait;margin:0}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      'body{margin:0;font-family:"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif;color:#1b2333}.pg{width:210mm;height:296mm;padding:20mm 18mm 15mm;display:flex;flex-direction:column;overflow:hidden}' +
      '.k{display:flex;justify-content:space-between;font-size:9.5pt;color:#6b7280}h1{margin:9mm 0 0;font-size:30pt;letter-spacing:-.03em;line-height:1.15;color:#16264a}h1 em{font-style:normal;color:#a87b2d}.s{margin:3.5mm 0 8mm;font-size:12pt;color:#4b5563}' +
      '.g{display:grid;grid-template-columns:repeat(' + c + ',1fr);gap:0 9mm;border-top:.7mm solid #16264a;padding-top:1.5mm}.r{display:flex;align-items:center;justify-content:space-between;height:' + h.toFixed(2) + 'mm;border-bottom:.25mm solid #dfe3ea;font-size:' + f.toFixed(1) + 'pt;padding:0 1.5mm}' +
      '.n{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.v{color:#6b7280;font-size:.8em;white-space:nowrap}.v b{font-size:1.3em;color:#16264a;margin-right:.6mm;font-variant-numeric:tabular-nums}' +
      '.z{margin-top:auto;border-top:.25mm solid #c9cfda;padding-top:4mm;display:flex;justify-content:space-between;align-items:flex-end;font-size:10.5pt;color:#4b5563}.z b{color:#16264a}</style></head><body><div class="pg">' +
      '<div class="k"><span>룸메이드 안내문</span><span>한화리조트 해운대</span></div><h1><em>' + (+m.slice(5)) + '월</em> 연차 사용 안내</h1><p class="s">' + m.slice(0, 4) + '년 ' + (+m.slice(5)) + '월 한 달 동안 사용하신 연차 개수입니다.</p>' +
      '<div class="g">' + cols + '</div><div class="z"><span>내용이 다르면 객실과 사무실로 말씀해 주십시오.</span><b>유니에스 객실과</b></div></div></body></html>';
  }
  window.LVNOTE = { list, html, title };
})();
