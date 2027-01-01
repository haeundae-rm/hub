// hub/jbr/subhol.js — 대체공휴일 유급 (2027-01-01 소장님)
//   대체공휴일에 출근한 룸메이드에게 유급을 주고(2026년 1일 · 2027년부터 1.5일), 만근 미달인 달에 연차처럼 씀.
//   남은 것은 그해 안에서 달마다 이어지고, 12월 말까지 못 쓴 것은 일괄 정산. 해가 바뀌면 0 부터.
//   부여 = 그날 출근자에서 저절로 (정비보고서 유닛 → 없으면 룸메이드 국공휴 표) + 손으로 고친 것(ov)
//   사용 = 근태현황 칸 「유급」(1일) · 「유급0.5」(반일) 그대로 (jbr/cfg-YYYY-MM.kt.mk) — 따로 적는 장부가 없어 어긋나지 않음
//   저장 rmsched/sub-YYYY (소장 · 부소장만) = { ov:[{d,n,v}], auto:[{m,n,d}] 자동으로 넣은 칸(되돌리기용), out:[{n,at,by}] 명단에서 뺀 분(퇴사 처리가 끝나 정산 못 하는 분 등), done:{at,by,rows:[{n,v}]} 연말 정산 }
(function () {
  const FIX = { 2026: ['2026-10-05'],   // 올해는 10/5 만 (소장님)
    2027: ['2027-02-09', '2027-05-03', '2027-07-19', '2027-08-16', '2027-10-04', '2027-10-11', '2027-12-27'] };   // sched.js HOLDAY 와 같은 날. 그 뒤 해는 국공휴 표의 「대체공휴일」
  const rate = y => (+y <= 2026 ? 1 : 1.5), USE = { '유급': 1, '유급0.5': 0.5 }, WORK = ['출근', '교육', 'TF팀'];
  const nm = v => String(v == null ? '' : v).replace(/\s+/g, ''), r1 = v => Math.round(v * 10) / 10, sum = (L, f) => r1(L.reduce((a, x) => a + f(x), 0));
  const daysOf = (y, hol) => [...new Set((FIX[y] || []).concat(+y === 2026 ? [] : ((hol && hol.days) || []).filter(x => /대체\s*공휴/.test(x.name || '')).map(x => x.date)))].filter(d => String(d).slice(0, 4) === String(y)).sort();
  const mkOf = cfg => ((cfg && cfg.kt && cfg.kt.mk) || []).map(a => (Array.isArray(a) ? a : [a.n, a.d, a.v]));
  // 같은 사람 다른 표기 → 연차 명단 이름
  const canon = ppl => { const M = {}; (ppl || []).forEach(p => (p.alias || []).forEach(a => { M[nm(a)] = nm(p.name); })); (ppl || []).forEach(p => { M[nm(p.name)] = nm(p.name); }); return n => M[nm(n)] || nm(n); };
  // 그날 출근자: 정비보고서에 이름이 있는 분 + 근태현황에 출근 · 교육 · TF팀으로 적은 분. 정비보고서가 없는 날은 국공휴 표 「출근」
  function workers(d, doc, hol, cfg, ppl) {
    const c = canon(ppl), out = new Set((ppl || []).filter(p => p.out).map(p => nm(p.name))), S = new Set(); let src = '';
    Object.keys((doc && doc.r) || {}).forEach(r => { const v = doc.r[r] && doc.r[r][1]; if (v) String(v).split(r === '2901' ? ',' : '\n').forEach(n => { if (nm(n)) S.add(c(n)); }); });
    if (S.size) { src = '정비보고서'; mkOf(cfg).forEach(([n, k, v]) => { if (+k === +d.slice(8) && WORK.includes(v)) S.add(c(n)); }); }
    else { ((hol && hol.rows) || []).forEach(r => { if ((r.v || {})[d] === '출근') S.add(c(r.name)); }); if (S.size) src = '국공휴 표'; }
    const ui = new Set(((cfg && cfg.kt && cfg.kt.gb) || []).filter(g => (Array.isArray(g) ? g[1] : g.g) === '유아이티').map(g => c(Array.isArray(g) ? g[0] : g.n)));
    return { src, list: [...S].filter(n => !out.has(n) && !ui.has(n) && !/^(교육생|퇴사)$/.test(n)) };
  }
  // src = { y, today, days:[{d, src, list}], cfg:{달: cfg}, ppl, sub } → 사람별 부여 · 사용 · 잔여
  function calc(src) {
    const c = canon(src.ppl), P = {}, v0 = rate(src.y), sub = src.sub || {}, at = n => (P[n] = P[n] || { n, g: {}, use: [] });
    src.days.forEach(x => x.list.forEach(n => { at(c(n)).g[x.d] = v0; }));
    (sub.ov || []).forEach(o => { const p = at(c(o.n)); if (+o.v > 0) p.g[o.d] = +o.v; else delete p.g[o.d]; });
    Object.keys(src.cfg).filter(m => m.slice(0, 4) === String(src.y)).forEach(m => mkOf(src.cfg[m]).forEach(([n, d, v]) => { if (USE[v]) at(c(n)).use.push({ d: m + '-' + String(d).padStart(2, '0'), v: USE[v] }); }));
    const quit = {}; (src.ppl || []).forEach(p => { if (p.quit) quit[nm(p.name)] = p.quit; });
    const order = {}; src.days.forEach(x => x.list.forEach(n => { const k = c(n); if (order[k] == null) order[k] = Object.keys(order).length; }));
    const rows = Object.values(P).filter(p => Object.keys(p.g).length || p.use.length).map(p => { p.use.sort((a, b) => (a.d < b.d ? -1 : 1)); const have = sum(Object.values(p.g), v => v), used = sum(p.use, u => u.v); return Object.assign(p, { have, used, left: r1(have - used), quit: quit[p.n] && quit[p.n] <= src.today ? quit[p.n] : '' }); })
      .sort((a, b) => (order[a.n] == null ? 1e6 : order[a.n]) - (order[b.n] == null ? 1e6 : order[b.n]) || a.n.localeCompare(b.n, 'ko'));
    const X = new Set((sub.out || []).map(o => c(o.n))), gone = rows.filter(r => X.has(r.n)); for (let i = rows.length - 1; i >= 0; i--) if (X.has(rows[i].n)) rows.splice(i, 1);   // 뺀 분 = 명단, 합계, 자동 소진, 출력에서 모두 빠짐 (되돌리면 그대로)
    const pos = rows.filter(r => r.left > 0), D = sub.done || null;
    const cur = JSON.stringify(pos.map(r => [r.n, r.left]).sort()), old = D ? JSON.stringify((D.rows || []).map(r => [r.n, r.v]).sort()) : '';
    return { y: src.y, rate: v0, out: (sub.out || []).map(o => ({ n: c(o.n), at: o.at, by: o.by, have: (gone.find(r => r.n === c(o.n)) || {}).have || 0 })), rows, by: Object.fromEntries(rows.map(r => [r.n, r])), canon: c, have: sum(rows, r => r.have), used: sum(rows, r => r.used), left: sum(pos, r => r.left), pos, over: rows.filter(r => r.left < 0), done: D, drift: !!D && cur !== old };
  }
  // 그날(x) v 일을 써도 되나: 부여일 다음 날부터, 그리고 나중에 이미 쓴 날들도 모자라지 않게
  function can(p, x, v) { const U = p.use, pts = [x].concat(U.map(u => u.d).filter(d => d > x)); return pts.every(t => sum(Object.keys(p.g).filter(d => d < t), d => p.g[d]) - sum(U.filter(u => u.d <= t), u => u.v) >= v - 1e-9); }
  // 만근 미달자 자동 소진 계획. T = 근태현황 계산(ktCalc) · hol = 공휴일 날짜들(되도록 피함)
  //   미달 일수만큼, 보유한 하루 단위로. 평일 「휴」 칸 먼저, 한 날에 몰리지 않게 나눔
  function plan(T, C, hol) {
    const H = new Set(hol || []), load = {}, add = [], why = { full: [], gone: [], none: [], cell: [] }, seen = new Set(), wd = x => new Date(x + 'T00:00:00Z').getUTCDay();
    const last = T.cal[T.cal.length - 1], end = !!T.lastD && T.lastD >= last;
    C.rows.forEach(p => p.use.forEach(u => { load[u.d] = (load[u.d] || 0) + 1; }));
    T.rows.forEach(r => { const p = C.by[C.canon(r.n)]; if (!p) return; seen.add(p.n); if (p.left <= 0) return;
      if (r.tk >= 0) { why.full.push(p.n); return; }
      const q = { g: p.g, use: p.use.slice() }, days = [];
      const tier = i => (r.cells[i].mk ? 4 : 0) + (wd(T.cal[i]) % 6 === 0 ? 2 : 0) + (H.has(T.cal[i]) ? 1 : 0);
      for (let k = 0; k < -r.tk; k++) {
        const L = r.cells.map((c, i) => i).filter(i => r.cells[i].k === 'h' && !r.cells[i].sug && !(r.cells[i].u > 0) && !days.includes(i));
        const ok = L.filter(i => can(q, T.cal[i], 1)); if (!ok.length) break;
        ok.sort((a, b) => tier(a) - tier(b) || (load[T.cal[a]] || 0) - (load[T.cal[b]] || 0) || b - a);
        const i = ok[0]; days.push(i); q.use.push({ d: T.cal[i], v: 1 }); load[T.cal[i]] = (load[T.cal[i]] || 0) + 1;
      }
      if (days.length) add.push({ n: p.n, rn: r.n, tk: r.tk, left: p.left, days: days.sort((a, b) => a - b).map(i => T.cal[i]), after: r1(p.left - days.length) });
      else (p.left < 1 ? why.none : why.cell).push(p.n); });
    C.rows.forEach(p => { if (p.left > 0 && !seen.has(p.n)) why.gone.push(p.n); });
    return { add, why, end };
  }
  // ---------- 출력
  const md = d => +d.slice(5, 7) + '/' + +d.slice(8), useTx = p => p.use.map(u => md(u.d) + (u.v === 1 ? '' : ' (' + u.v + ')')).join(', ');
  const note = (p, o) => (p.left < 0 ? '보유보다 ' + -p.left + '일 더 씀' : p.left > 0 ? (o.done ? '정산' : o.closed || p.quit ? '정산 대상' : '이월') : '소진 완료') + (p.quit ? ', ' + md(p.quit) + ' 퇴사' : '');
  function books(C, o) {
    const ds = o.days, bd = 'all', hd = { b: 1, sz: 10, c: '#FFFFFF', bg: '#1B2A4A', h: 'center', v: 'center', wrap: 1, bd }, t = (x, k) => Object.assign({ sz: 10, h: 'center', v: 'center', bd, bg: k % 2 ? '#F5F8FB' : '#FFFFFF' }, x), F = { b: 1, sz: 10, h: 'center', v: 'center', bd, bg: '#E6ECF5' };
    const head = ['번호', '성  명'].concat(ds.map(d => md(d) + '\n출근'), ['보유 (일)', '사용일', '소진 (일)', '잔여 (일)', '비  고']);
    const top = [[{ v: C.y + '년 대체공휴일 유급 현황', s: 'title2' }], [{ v: '한화리조트 해운대, 유니에스   |   대상 ' + C.rows.length + '명, 1회 출근당 유급 ' + C.rate + '일   |   만든 시각 ' + o.now, s: 'sub' }], []];
    const rows = top.concat([head.map(v => ({ v, s: hd }))]), r0 = rows.length + 1, L = o.col, cH = 2 + ds.length;
    C.rows.forEach((p, k) => { const R = rows.length + 1; rows.push([{ v: k + 1, s: t({}, k) }, { v: p.n, s: t({ b: 1 }, k) }].concat(ds.map(d => ({ v: p.g[d] || '', s: t({}, k) })), [{ v: p.have, f: ds.length ? 'SUM(C' + R + ':' + L(cH - 1) + R + ')' : undefined, s: t({ b: 1 }, k) }, { v: useTx(p), s: t({ wrap: 1 }, k) }, { v: p.used, s: t({}, k) }, { v: p.left, f: L(cH) + R + '-' + L(cH + 2) + R, s: t({ b: 1, c: p.left > 0 ? '#B45309' : p.left < 0 ? '#B3261E' : '#1E6B47' }, k) }, { v: note(p, o), s: t({}, k) }])); });
    const e = rows.length, tot = (i, v) => ({ v, f: C.rows.length ? 'SUM(' + L(i) + r0 + ':' + L(i) + e + ')' : undefined, s: F });
    rows.push([{ v: '합  계', s: F }, { v: '', s: F }].concat(ds.map((d, i) => tot(2 + i, sum(C.rows, p => p.g[d] || 0))), [tot(cH, C.have), { v: '', s: F }, tot(cH + 2, C.used), tot(cH + 3, r1(C.have - C.used)), { v: '', s: F }]));
    rows.push([], [{ v: '대체공휴일 출근자에게 유급 부여, 만근 미달 시 연차처럼 사용, 잔여는 연말까지 이월 후 일괄 정산', s: 'sub' }]);
    const s1 = { name: '누적 현황', rows, merge: ['A' + (e + 1) + ':B' + (e + 1)], cols: [7, 13].concat(ds.map(() => 9), [10, 24, 10, 10, 20]), freeze: 4, heights: { 0: 34, 3: 32 }, rowH: 20, pages: 0 };
    const ev = []; C.rows.forEach(p => { Object.keys(p.g).forEach(d => ev.push([d, p.n, '부여', p.g[d]])); p.use.forEach(u => ev.push([u.d, p.n, '사용', -u.v])); }); ev.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    const run = {}, r2 = [[{ v: C.y + '년 대체공휴일 유급 부여, 사용 내역', s: 'title2' }], [{ v: '날짜순, 잔여는 그 줄까지의 본인 잔여', s: 'sub' }], [], ['일자', '성  명', '구분', '일수', '잔여 (일)'].map(v => ({ v, s: hd }))];
    ev.forEach((x, k) => { run[x[1]] = r1((run[x[1]] || 0) + x[3]); r2.push([{ v: x[0], s: t({}, k) }, { v: x[1], s: t({ b: 1 }, k) }, { v: x[2], s: t({ c: x[2] === '부여' ? '#1D4ED8' : '#B45309' }, k) }, { v: x[3], s: t({ nf: '+0.0;-0.0;0' }, k) }, { v: run[x[1]], s: t({}, k) }]); });
    return [s1, { name: '부여 사용 내역', rows: r2, cols: [14, 13, 9, 9, 11], freeze: 4, heights: { 0: 34, 3: 26 }, rowH: 19 }];
  }
  function printHtml(C, o) {
    const e = s => String(s).replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x])), ds = o.days, n = C.rows.length, pad = n > 34 ? 2 : n > 30 ? 3 : 4;
    return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>' + C.y + '년_대체공휴일_유급_현황</title><style>@page{size:A4 portrait;margin:11mm 12mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0;font:12px "Malgun Gothic","Noto Sans KR",sans-serif;color:#16202c}h1{font-size:21px;margin:0 0 4px;text-align:center}p{margin:0 0 10px;text-align:center;color:#4b5563}table{width:100%;border-collapse:collapse}th,td{border:1px solid #b9c3d0;padding:' + pad + 'px 5px;text-align:center}th{background:#1b2a4a;color:#fff}tbody tr:nth-child(even) td{background:#f5f8fb}tr{break-inside:avoid}tfoot{display:table-row-group}tfoot td{background:#e6ecf5;font-weight:700}.n{font-weight:700}.l{color:#b45309;font-weight:700}.f{margin-top:9px;text-align:left;font-size:11px}</style></head><body><h1>' + C.y + '년 대체공휴일 유급 현황</h1><p>한화리조트 해운대, 유니에스 | 대상 ' + n + '명, 1회 출근당 유급 ' + C.rate + '일 | ' + e(o.now) + '</p><table><thead><tr><th>번호</th><th>성명</th>' + ds.map(d => '<th>' + md(d) + '</th>').join('') + '<th>보유</th><th>사용일</th><th>소진</th><th>잔여</th><th>비고</th></tr></thead><tbody>' +
      C.rows.map((p, k) => '<tr><td>' + (k + 1) + '</td><td class="n">' + e(p.n) + '</td>' + ds.map(d => '<td>' + (p.g[d] || '') + '</td>').join('') + '<td>' + p.have + '일</td><td>' + useTx(p) + '</td><td>' + (p.used ? p.used + '일' : '') + '</td><td class="' + (p.left ? 'l' : '') + '">' + p.left + '일</td><td>' + e(note(p, o)) + '</td></tr>').join('') +
      '</tbody><tfoot><tr><td colspan="2">합계</td>' + ds.map(d => '<td>' + sum(C.rows, p => p.g[d] || 0) + '</td>').join('') + '<td>' + C.have + '일</td><td></td><td>' + C.used + '일</td><td>' + r1(C.have - C.used) + '일</td><td></td></tr></tfoot></table><p class="f">대체공휴일 출근자에게 유급 부여, 만근 미달 시 연차처럼 사용, 잔여는 연말까지 이월 후 일괄 정산</p></body></html>';
  }
  window.SUBH = { rate, daysOf, workers, calc, plan, can, books, printHtml, note, md, useTx, USE, nm };
})();
