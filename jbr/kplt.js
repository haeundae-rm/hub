// hub/jbr/kplt.js — 📊 PLT · 키즈 배정 현황 (2026-12-04 소장님)
//   하우스맨이 따로 쓰던 엑셀 「26년 PLT / 키즈 헬퍼 배정 현황」을 정비보고서 안으로.
//   메이드들이 꺼리는 방(PLT 2901 · 키즈 1807~1811)을 고르게 나누려고 「누가 얼마나 했나」를 봄.
//   계산은 엑셀 배정현황 시트와 똑같이 (12/4 엑셀 값과 한 사람도 안 틀리게 맞춰 봄):
//     누적 = 그 사람 횟수 합 · 균등 기준 = 그 사람이 명단에 있던 달마다 (그 달 합계 ÷ 그 달 인원) 의 합 · 배정률 = 누적 ÷ 균등 기준
//   11월까지 = 엑셀 지난 기록(meta/kplt, 「엑셀 지난 기록 넣기」로 한 번 올림) · 12월부터 = 정비보고서 배정에서 저절로 (방 하나 = 1회)
//   달 명단: 엑셀 달 = 그 시트 명단 · 앱 달 = 그 달 출근한 분 (PLT 는 PLT 가능자만 — 자동 배정 ⚙️ 로얄 가능 + PLT 가능) + 실제로 한 분
(function () {
  const ROOMS = { plt: ['2901'], kids: ['1807', '1808', '1809', '1810', '1811'] };
  const LV = { plt: [0.97, 1.03], kids: [0.8, 1.2] };   // 엑셀 배정현황 「낮음 · 높음 기준」 그대로
  const nm = v => String(v == null ? '' : v).replace(/\s+/g, '');
  const split = s => String(s || '').split(/[,，·]/).map(nm).filter(Boolean);
  const NOT = /^(교육생|퇴사)$/;
  // 하루 → { plt:[이름…], kids:[이름…], ppl:[그날 출근한 분] }   nmOf(호실) = 그 방 정비자 칸, cards = [{n,u}]
  function day(nmOf, cards) {
    const o = { plt: [], kids: [], ppl: [] };
    ['plt', 'kids'].forEach(k => ROOMS[k].forEach(r => split(nmOf(r)).forEach(n => { if (!NOT.test(n)) o[k].push(n); })));
    (cards || []).forEach(c => { const n = nm(c.n); if (n && !NOT.test(n) && !/휴/.test(String(c.u)) && c.u !== '퇴사' && !o.ppl.includes(n)) o.ppl.push(n); });
    return o;
  }
  // kind 'plt' | 'kids' · base = meta/kplt[kind] { months:{ 'YYYY-MM': { n:{이름:횟수}, ppl:[이름] } } } · from = 앱 집계 시작 달 'YYYY-MM'
  // days = { 'YYYY-MM-DD': day() 결과 } (upTo 까지) · pltOk = PLT 가능자 · upTo = 그 날까지 · onDay = 그날 (오늘 표시)
  function calc(o) {
    const kind = o.kind, M = {}, from = o.from, ok = new Set((o.pltOk || []).map(nm)), ex = new Set((o.ex || []).map(nm));   // ex = 아예 빼는 분 (12/4 키즈: 18층 담당 — 따로 수당 받고 매일 하심)
    const bm = (o.base && o.base.months) || {};
    Object.keys(bm).filter(m => m < from && m <= o.upTo.slice(0, 7)).forEach(m => { const x = bm[m] || {}, n = {}; Object.keys(x.n || {}).forEach(k => { if (!ex.has(nm(k))) n[nm(k)] = (n[nm(k)] || 0) + (+x.n[k] || 0); });
      M[m] = { n, ppl: new Set((x.ppl || []).map(nm).concat(Object.keys(n)).filter(k => !ex.has(k))), xl: true }; });
    Object.keys(o.days || {}).filter(ds => ds.slice(0, 7) >= from && ds <= o.upTo).sort().forEach(ds => { const d = o.days[ds], m = ds.slice(0, 7), X = M[m] = M[m] || { n: {}, ppl: new Set(), xl: false };
      d.ppl.forEach(n => { if (!ex.has(n) && (kind === 'kids' || ok.has(n))) X.ppl.add(n); });
      d[kind].forEach(n => { if (ex.has(n)) return; X.n[n] = (X.n[n] || 0) + 1; X.ppl.add(n); }); });
    const ms = Object.keys(M).sort(), cur = o.upTo.slice(0, 7), P = {};
    ms.forEach(m => { const X = M[m]; X.tot = Object.values(X.n).reduce((a, b) => a + b, 0); X.cnt = X.ppl.size; X.avg = X.cnt ? X.tot / X.cnt : 0;
      X.ppl.forEach(n => { const p = P[n] = P[n] || { n, cum: 0, fair: 0, mons: 0, mon: 0 }; p.cum += X.n[n] || 0; p.fair += X.avg; p.mons++; if (m === cur) p.mon = X.n[n] || 0; }); });
    const lv = LV[kind], today = (o.days && o.days[o.onDay]) || { plt: [], kids: [], ppl: [] };
    // 보이는 분 = 이번 달 명단 (앱 달이면 출근한 분 · PLT 는 가능자) — 이번 달 자료가 아직 없으면 가장 최근 달 명단
    const show = M[cur] ? M[cur].ppl : ms.length ? M[ms[ms.length - 1]].ppl : new Set();
    const names = new Set([...show].concat(kind === 'plt' ? [...ok] : []));
    const rows = [...names].map(n => { const p = P[n] || { n, cum: 0, fair: 0, mons: 0, mon: 0 }, rate = p.fair > 0 ? p.cum / p.fair : null;
      return Object.assign({}, p, { rate, st: rate == null ? 'na' : rate < lv[0] ? 'lo' : rate > lv[1] ? 'hi' : 'mid', work: today.ppl.includes(n), now: today[kind].filter(x => x === n).length, ok: kind !== 'plt' || ok.has(n) }); })
      .sort((a, b) => (a.rate == null ? -1 : a.rate) - (b.rate == null ? -1 : b.rate) || a.cum - b.cum || a.n.localeCompare(b.n, 'ko'));
    return { ex: [...ex], rows, months: ms.map(m => ({ m, tot: M[m].tot, cnt: M[m].cnt, xl: M[m].xl })), cur, today: today[kind], first: ms[0] || '', lv };
  }
  // 엑셀 「26년 PLT / 키즈 헬퍼 배정 현황」 → { kind, months } (XLSX = SheetJS) — 'YYYY-MM' 이름 시트 · B열 「이름」 줄 아래 · 날짜 칸 숫자 합
  function readXl(XLSX, buf, fileName, before) {
    const wb = XLSX.read(buf, { type: 'array', cellDates: true });
    const head = wb.Sheets['배정현황'] ? XLSX.utils.sheet_to_json(wb.Sheets['배정현황'], { header: 1, defval: null }).slice(0, 4).flat().filter(Boolean).join(' ') : '';
    const kind = /PLT/i.test(head + ' ' + fileName) ? 'plt' : /키즈|특정/.test(head + ' ' + fileName) ? 'kids' : '';
    const months = {};
    wb.SheetNames.filter(s => /^\d{4}-\d{2}$/.test(s) && (!before || s < before)).forEach(s => {
      const A = XLSX.utils.sheet_to_json(wb.Sheets[s], { header: 1, defval: null }), hi = A.findIndex(r => r && nm(r[1]) === '이름'); if (hi < 0) return;
      const H = A[hi], dc = H.map((h, j) => (h instanceof Date || (typeof h === 'number' && h > 40000 && h < 60000)) ? j : -1).filter(j => j >= 0);
      const n = {}, ppl = [];
      A.slice(hi + 1).forEach(r => { const k = r && nm(r[1]); if (!k || /^(합계|계|번호)$/.test(k)) return; if (!ppl.includes(k)) ppl.push(k);
        const c = dc.reduce((a, j) => a + (typeof r[j] === 'number' && r[j] > 0 ? r[j] : 0), 0); if (c) n[k] = (n[k] || 0) + c; });
      if (ppl.length) months[s] = { n, ppl };
    });
    return { kind, months };
  }
  window.KPLT = { ROOMS, LV, day, calc, readXl, nm };
})();
