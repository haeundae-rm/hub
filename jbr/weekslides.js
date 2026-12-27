// hub/jbr/weekslides.js — 📊 주간회의 보고 슬라이드 (2026-12-06 소장님: 「기존 PPT 글자 크기 · 너비 · 사진 비율을 복제하듯이」)
//   기준 = 다른 프로젝트 리디자인 코드 gen2.js · build_1204.js 의 수치 그대로 (인치 → 96px, pt → 4/3 px, 슬라이드 13.333 × 7.5in = 1280 × 720)
//   색 NAVY 0B2A4A · NAVY_DEEP 081D33 · TEAL 145C72 · GOLD B8894A · GOLD_DEEP 96702F · 맑은 고딕
//   글자: 킥커 12 · 제목 22 · 부제 11 · 꼬리 9 · 표 본문 12 / 세부 11 · 표 머리 11 · 숫자 카드 34 / 11 · 실적 표 12 · 설명 상자 12
//   업무 표(하우스 · 룸메이드 · 미화 · 사우나)는 한 장에 맞춤: 넘치면 글자를 0.5pt씩 줄임(본문 10 · 세부 9 아래로는 안 줄임)
//   도면 · Shift Log · 스마트오더 = 「제목 없는 그림 장」 규칙(0.5, 0.3 에서 12.33 × 6.75in 카드)으로 꽉 차게
//   사진 = 높이를 맞춰 가로로(1줄) 또는 2줄 — 사진이 더 크게 보이는 쪽을 저절로 고름 (원본 비율 그대로, 늘리거나 자르지 않음)
const I = v => +(v * 96).toFixed(2), P = v => +(v * 4 / 3).toFixed(2);
const C = { NAVY: '#0B2A4A', DEEP: '#081D33', TEAL: '#145C72', GOLD: '#B8894A', GOLD_D: '#96702F', SLATE: '#3C5670', TXT: '#27313D', MUTE: '#6B7A8C', MUTE2: '#97A4B3',
  OND: '#9FB3C8', OND2: '#C9D6E4', TINT: '#EEF3F7', TINT2: '#E4EBF3', TEAL_T: '#E2EEF1', GOLD_T: '#F6EFE3', BORDER: '#DCE4EC', RED: '#9B3B3B', GREEN: '#1E7A55' };
const box = (x, y, w, h, extra) => 'position:absolute;left:' + I(x) + 'px;top:' + I(y) + 'px;width:' + I(w) + 'px;height:' + I(h) + 'px;' + (extra || '');

export function deck(D) {
  const { F, doc, esc, md, addD, WD, dow, f1, f2, n0, wkLabel } = D;
  const W = D.W, pv = D.pv;
  const pd = d => md(d) + '(' + WD[dow(d)] + ')';
  const PER = pd(addD(F, -7)) + ' ~ ' + pd(addD(F, -1));
  const FOOT = F.replace(/-/g, '.') + ' (' + WD[dow(F)] + ') · 주간회의 보고 · 한화리조트 해운대 객실관리';
  // T = PPT 글상자: st 의 align-items = 세로 맞춤(valign), justify-content = 가로 맞춤(align) — 글상자 안은 한 덩어리(.tx)
  const T = (x, y, w, h, html, st) => { const v = ((st || '').match(/align-items:([\w-]+)/) || [])[1], a = ((st || '').match(/justify-content:([\w-]+)/) || [])[1];
    st = (st || '').replace(/(align-items|justify-content):[\w-]+;?/g, '') + (v ? ';justify-content:' + v : '') + (a ? ';text-align:' + (a === 'center' ? 'center' : a === 'flex-end' ? 'right' : 'left') : '');
    return '<div class="t" style="' + box(x, y, w, h, st) + '"><div class="tx">' + html + '</div></div>'; };
  const kicker = (t, x, y, col) => T(x == null ? 0.5 : x, y == null ? 0.34 : y, 9, 0.26, esc(t.toUpperCase()), 'font-size:' + P(12) + 'px;font-weight:700;color:' + (col || C.GOLD_D) + ';letter-spacing:' + P(2) + 'px;align-items:center');
  const header = (k, title, sub) => (k ? kicker(k) : '') + T(0.5, 0.60, 12.333, 0.55, esc(title), 'font-size:' + P(22) + 'px;font-weight:700;color:' + C.NAVY + ';align-items:center;white-space:nowrap') +
    (sub ? T(0.5, 1.13, 12.333, 0.24, esc(sub), 'font-size:' + P(11) + 'px;color:' + C.MUTE + ';align-items:center') : '');
  const S = [];
  let KEY = '', LAB = '';   // 🔀 페이지 순서 (12/10 소장님): 장마다 이름표(k) · 보이는 이름(lab) — doc.order 대로 다시 늘어놓음
  const add = (h, dark, k, lab) => S.push({ h, dark, k: k || KEY, lab: lab || LAB });
  const tag = (k, lab) => { KEY = k; LAB = lab; };

  // 1 표지
  tag('cover', '표지');
  const deco1 = '<i class="ov" style="' + box(8.6, -2.6, 8, 8, 'border-radius:50%;background:rgba(20,92,114,.22)') + '"></i><i class="ov" style="' + box(10.6, 3.6, 5.4, 5.4, 'border-radius:50%;background:rgba(184,137,74,.15)') + '"></i>';
  const brand = T(0.5, 0.75, 9, 0.32, 'UNIES  ·  HANWHA RESORT HAEUNDAE', 'font-size:' + P(13) + 'px;font-weight:700;color:' + C.GOLD + ';letter-spacing:' + P(3) + 'px;align-items:center;white-space:pre');
  add(deco1 + brand +
    T(0.5, 2.55, 10, 0.5, esc(F.slice(2, 4) + '년 ' + +F.slice(5, 7) + '월 ' + +F.slice(8) + '일 (' + WD[dow(F)] + ')'), 'font-size:' + P(21) + 'px;color:' + C.OND2 + ';align-items:center') +
    T(0.5, 3.02, 11, 1.15, '주간 회의 보고', 'font-size:' + P(54) + 'px;font-weight:700;color:#fff;align-items:center') +
    T(0.5, 4.12, 10, 0.4, '한화리조트 해운대 객실 관리', 'font-size:' + P(16) + 'px;color:' + C.OND + ';align-items:center') +
    [['01', '인당 정비 객실 수'], ['02', '파트별 주요 추진 업무'], ['03', '기타사항']].map((a, i) => { const cx = [0.5, 4.5, 8.5][i];
      return '<i class="ov" style="' + box(cx, 5.05, 3.75, 1.15, 'border-radius:' + I(0.1) + 'px;background:rgba(255,255,255,.06);border:1px solid ' + C.SLATE + ';box-sizing:border-box') + '"></i>' +
        T(cx + 0.22, 5.05, 0.9, 1.15, a[0], 'font-size:' + P(25) + 'px;font-weight:700;color:' + C.GOLD + ';align-items:center') +
        T(cx + 0.95, 5.05, 3.75 - 1.1, 1.15, a[1], 'font-size:' + P(13.5) + 'px;font-weight:700;color:#fff;align-items:center'); }).join(''), 1);

  // 2 정비 실적
  {
    tag('perf', '정비 실적');
    const ch = pv && W.have && pv.n ? ((W.sumN / W.have) * 7 - pv.n) / pv.n * 100 : null;
    const card = (x, v, l, acc) => '<i class="ov" style="' + box(x, 1.55, 3.95, 1.15, 'border-radius:' + I(0.07) + 'px;background:' + C.TINT + ';border:1px solid ' + C.BORDER + ';box-sizing:border-box') + '"></i>' +
      T(x + 0.12, 1.65, 3.71, 0.59, esc(v), 'font-size:' + P(34) + 'px;font-weight:700;color:' + (acc || C.NAVY) + ';align-items:flex-end;line-height:1') +
      T(x + 0.12, 1.55 + 1.15 - 0.42, 3.71, 0.32, esc(l), 'font-size:' + P(11) + 'px;color:' + C.MUTE);
    const g = 0.24, cw = 3.95;
    let h = header('정비 실적', wkLabel(addD(F, -7)) + ' 정비 실적', md(addD(F, -7)).replace('/', '월 ') + '일(' + WD[dow(addD(F, -7))] + ') ~ ' + md(addD(F, -1)).replace('/', '월 ') + '일(' + WD[dow(addD(F, -1))] + ') 기준');
    h += card(0.5, f1(W.avgN) + '실', '주간 평균 정비 실적 (일)') +
      card(0.5 + cw + g, ch == null ? '–' : (ch >= 0 ? '+' : '') + ch.toFixed(1) + '%', pv ? '전주(' + f1(pv.n / 7) + '실) 대비 ' + (ch >= 0 ? '증가' : '감소') : '전주 대비', ch == null ? null : ch >= 0 ? C.GREEN : C.RED) +
      card(0.5 + (cw + g) * 2, f2(W.per) + '실', '인당 평균 정비 수');
    const colW = [1.35, 1.15, 1.23, 1.23, 1.23, 1.23, 1.23, 1.23, 1.23, 1.22];
    const v = (r, k) => k === 'per' ? (r.n != null && r.work ? f2(r.n / r.work) : '–') : r[k] == null || (k === 'n' && r.n == null) ? '–' : n0(r[k]);
    const R6 = [['정비 실적', '', 'n', f1(W.avgN)], ['인당 정비 수', '', 'per', f2(W.per)], ['R/M', '근무', 'work', f1(W.avgW)], ['', '휴무', 'off', f1(W.avgOff)], ['', '총원', 'tot', f1(W.avgTot)], ['지원', '정비보조', 'sup', f1(W.avgSup)]];
    const span = { 0: 1, 1: 1, 2: 3, 5: 1 };
    h += '<table class="dt" style="' + box(0.5, 2.92, 12.33, 0.38 + 0.42 * 6) + '"><colgroup>' + colW.map(w => '<col style="width:' + I(w) + 'px">').join('') + '</colgroup>' +
      '<tr style="height:' + I(0.38) + 'px"><th>구분</th><th></th>' + W.R.map(r => '<th>' + pd(r.d) + '</th>').join('') + '<th>평균</th></tr>' +
      R6.map((row, i) => '<tr style="height:' + I(0.42) + 'px" class="' + (i % 2 ? 'z' : '') + '">' + (span[i] ? '<td class="grp" rowspan="' + span[i] + '">' + row[0] + '</td>' : '') + '<td class="sb">' + row[1] + '</td>' +
        W.R.map(r => '<td>' + v(r, row[2]) + '</td>').join('') + '<td class="av">' + row[3] + '</td></tr>').join('') + '</table>';
    if (doc.note) h += '<i class="ov" style="' + box(0.5, 6.02, 12.33, 0.95, 'border-radius:' + I(0.06) + 'px;background:' + C.GOLD_T + ';border:1px solid ' + C.BORDER + ';box-sizing:border-box;overflow:hidden') + '"><b style="position:absolute;left:0;top:0;bottom:0;width:' + I(0.06) + 'px;background:' + C.GOLD + '"></b></i>' +
      T(0.72, 6.10, 12.33 - 0.4, 0.79, esc(doc.note).replace(/\n/g, '<br>'), 'font-size:' + P(12) + 'px;color:' + C.TXT + ';align-items:center;line-height:1.55');
    add(h);
  }

  // 업무 표
  const strip = t => String(t || '').replace(/\d{1,2}월\s?\d주차|\(\d{1,2}월.*?\)/g, '').replace(/\s/g, '');
  const topicOf = (x, plain) => plain ? (x.t || '') : (x.topic || '');
  function linesOf(L, plain) {   // 항목들 → [[종류, 글]]
    const out = [];
    L.forEach(x => {
      if (plain) { (x.sub || []).filter(Boolean).forEach(s => out.push(['p', s])); if (x.memo) out.push(['p', x.memo]); return; }
      let t = x.t || ''; if (x.st === 'done' && t && !/완료/.test(t)) t += ' (완료)';
      if (t) out.push(['m', t]);
      (x.sub || []).filter(Boolean).forEach(s => out.push(['s', s.replace(/^[-–•·]\s*/, '')]));
      if (x.memo) out.push(['d', x.memo]);
    });
    return out;
  }
  function groups(L, plain) {   // 같은 구분(주제)이 이어지면 한 줄로
    const G = [];
    L.forEach(x => { const tp = topicOf(x, plain), last = G[G.length - 1]; if (last && tp && last.tp === tp && !plain) last.items.push(x); else G.push({ tp, items: [x] }); });
    return G;
  }
  function rowsOf(k, plain) {
    const cur = ((doc.cur || {})[k] || []).filter(x => x.st !== 'drop' && (x.t || (x.sub || []).length || x.topic)), nx = ((doc.next || {})[k] || []).filter(x => x.t || (x.sub || []).length || x.topic);
    const gc = groups(cur, plain), gn = groups(nx, plain), used = new Set(), rows = [];
    gc.forEach(g => {
      const ids = new Set(g.items.map(x => x.id));
      let j = gn.findIndex((h, i) => !used.has(i) && h.items.some(y => y.src && ids.has(y.src)));
      if (j < 0 && g.tp) j = gn.findIndex((h, i) => !used.has(i) && strip(h.tp) === strip(g.tp));
      if (j < 0 && !g.tp) j = gn.findIndex((h, i) => !used.has(i) && !h.tp && h.items.some(y => g.items.some(x => strip(x.t) && strip(x.t) === strip(y.t))));
      if (j >= 0) used.add(j);
      rows.push([g, j >= 0 ? gn[j] : null]);
    });
    // 12/10 소장님 「칸을 메우게」: 짝 없는 차주 업무는 (차주 칸 순서대로) 오른쪽이 빈 줄부터 채우고, 남는 것만 아래에 — 빈칸 없이
    const left = gn.filter((h, i) => !used.has(i)); rows.forEach(r => { if (!r[1] && left.length) r[1] = left.shift(); });
    left.forEach(h => rows.push([null, h]));
    return rows;
  }
  const cell = (g, plain) => !g ? '' : linesOf(g.items, plain).map(([c, t]) => '<div class="' + c + '"><i>' + { m: '✓', s: '•', d: '◆', p: '•' }[c] + '</i>' + esc(t) + '</div>').join('');
  function cmpSlide(kick, title, heads, parts, plain) {
    tag('cmp.' + parts.map(x => x[0]).join(''), title);
    const all = []; parts.forEach(([k, lab]) => { const R = rowsOf(k, plain); R.forEach((r, i) => all.push({ k, lab, r, first: i === 0, n: R.length })); });
    if (!all.length) return;
    const colW = [0.50, 0.80, 5.115, 0.80, 5.115];
    let h = header(kick + '  ·  ' + PER, title);
    h += '<div class="cmpw" style="' + box(0.5, 1.20, 12.33, 7.02 - 1.20) + '"><table class="cmp' + (plain ? ' plain' : '') + '"><colgroup>' + colW.map(w => '<col style="width:' + I(w) + 'px">').join('') + '</colgroup>' +
      '<tr class="hd" style="height:' + I(0.26) + 'px">' + heads.map(t => '<th>' + esc(t) + '</th>').join('') + '</tr>' +
      all.map((x, i) => '<tr class="' + (i % 2 ? 'z' : '') + '" data-lab="' + esc(x.lab) + '">' + (x.first ? '<td class="pt" rowspan="' + x.n + '">' + esc(x.lab) + '</td>' : '') +
        '<td class="lb">' + esc(x.r[0] ? x.r[0].tp : '') + '</td><td class="c">' + cell(x.r[0], plain) + '</td><td class="lb">' + esc(x.r[1] ? x.r[1].tp : '') + '</td><td class="c nx">' + cell(x.r[1], plain) + '</td></tr>').join('') + '</table></div>';
    add(h);
  }
  // 사진 장
  // 파트별로 그 파트 표 뒤에 (12/4 PPT 순서: 하우스 표 → 하우스 사진 · 도면 → 룸메이드 표 → 룸메이드 사진 → 미화 · 사우나 표 → 그 사진)
  const partOf = s => /^ROOM/.test(s.kick || '') ? 'rm' : /^FACILITY/.test(s.kick || '') ? 'fac' : 'hk';
  // 12/10 소장님: 사진 · 내용 페이지 — 「내용」(s.body)을 적으면 사진 오른쪽(사진 없으면 한 장 가득)에 글 상자. 사진 없이 제목 · 내용만 있어도 한 장
  const pgOn = s => (s.items || []).length || (s.title || '').trim() || (s.body || '').trim();
  const photos = part => (doc.photos || []).filter(s => pgOn(s) && partOf(s) === part).forEach(s => {
    tag('ph.' + s.id, '사진 · ' + ((s.title || '').trim() || '제목 없음'));
    s = Object.assign({}, s, { items: s.items || [] });
    const has = !!(s.title || '').trim(), cap = s.items.some(p => p.cap), body = (s.body || '').replace(/^(\s*\n)+/, '').replace(/\s+$/, ''), n0p = !s.items.length;
    const BW = body ? (n0p ? 12.33 : 4.1) : 0, BG = body && !n0p ? 0.3 : 0;
    const y0 = has ? 1.35 : 0.3, H = (has ? 7.05 - 1.35 : 6.75) - (cap ? 0.3 : 0), Wd = 12.33 - BW - BG, pad = 0.08, gap = 0.4;
    const R = s.items.map(p => (p.w || 4) / (p.h || 3));
    const rowH = (ix, maxH) => { const sr = ix.reduce((a, i) => a + R[i], 0); return Math.min(maxH, (Wd - gap * (ix.length - 1) - pad * 2 * ix.length) / sr + pad * 2); };
    const area = (ix, h) => ix.reduce((a, i) => a + (h - 2 * pad) * (h - 2 * pad) * R[i], 0);
    const all = s.items.map((_, i) => i);
    let best = [[all, rowH(all, H)]], bestA = area(all, best[0][1]);
    if (s.items.length >= 3) { const c = Math.ceil(s.items.length / 2), A = all.slice(0, c), B = all.slice(c), hr = (H - gap - (cap ? 0.3 : 0)) / 2, hA = rowH(A, hr), hB = rowH(B, hr), a2 = area(A, hA) + area(B, hB); if (a2 > bestA) { best = [[A, hA], [B, hB]]; bestA = a2; } }
    const totH = best.reduce((a, r) => a + r[1], 0) + gap * (best.length - 1) + (best.length > 1 && cap ? 0.3 : 0);
    let y = has && !body ? y0 : y0 + Math.max(0, H - totH) / 2, h = has ? header(s.kick || '', s.title || '') : '';   // 내용 상자가 옆에 있으면 사진을 가운데 높이로
    if (body) { const bx = 0.5 + Wd + BG, by = y0, bh = (has ? 7.02 : 7.05) - y0;
      h += '<i class="ov" style="' + box(bx, by, BW, bh, 'border-radius:' + I(0.07) + 'px;background:' + C.TINT + ';border:1px solid ' + C.BORDER + ';border-left:' + I(0.05) + 'px solid ' + C.GOLD + ';box-sizing:border-box') + '"></i>' +
        '<div class="t pbody" style="' + box(bx + 0.25, by + 0.2, BW - 0.45, bh - 0.4, 'font-size:' + P(n0p ? 15 : 13) + 'px;color:' + C.TXT + ';line-height:1.6') + '"><div class="tx">' + body.replace(/\r/g, '').split('\n').map(l => l.trim() ? '<div>' + esc(l.replace(/\s+$/, '')) + '</div>' : '<div class="gap"></div>').join('') + '</div></div>';
      if (n0p) { add(h); return; } }
    best.forEach(([ix, rh]) => {
      const ws = ix.map(i => (rh - pad * 2) * R[i] + pad * 2), tw = ws.reduce((a, b) => a + b, 0) + gap * (ix.length - 1);
      let x = 0.5 + (Wd - tw) / 2;
      ix.forEach((i, j) => { const p = s.items[i], src = D.img(p.img);
        h += '<div class="pc2" style="' + box(x, y, ws[j], rh) + '">' + (src ? '<img src="' + src + '" alt="">' : '') + (p.tag ? '<em class="tg ' + (p.tag === '전' ? 'rd' : p.tag === '후' ? 'ok' : 'nv') + '">작업 ' + esc(p.tag) + '</em>' : '') + '</div>' +
          (p.cap ? T(x, y + rh + 0.06, ws[j], 0.3, esc(p.cap), 'font-size:' + P(10.5) + 'px;color:' + C.MUTE + ';justify-content:center') : '');
        x += ws[j] + gap; });
      y += rh + gap + (cap ? 0.3 : 0);
    });
    add(h);
  });

  cmpSlide('HOUSEKEEPING', '하우스키핑 주요 추진 업무', ['파트', '업무', '금주 내용 (전주 금 ~ 금주 목)', '업무', '차주 내용'], [['hk', 'HK']]);

  // 도면 (정비 지원 객실 활동판) — 제목 없는 그림 장처럼 카드 하나에 꽉 차게
  const acts = (D.acts || []).filter(a => !(doc.actOff || []).includes(a.id) && !(doc.boardOff || []).includes(a.id));
  acts.forEach(a => {
    tag('bd.' + a.id, '도면 · ' + (a.name || a.id));
    const png = D.board && D.board(a.id);
    if (png === 'wait') { add('<div class="card bdw" style="' + box(0.5, 0.3, 12.33, 6.75) + '"><b>' + esc(a.name) + '</b><span>정비 지원 앱 도면을 받는 중이에요…</span></div>'); return; }   // 12/24: 간단 도면을 먼저 보이지 않음
    if (png && /^(data|blob):/.test(png)) { add('<div class="pc2 bdimg" style="' + box(0.5, 0.3, 12.33, 6.75) + '"><img src="' + png + '" alt=""></div>'); return; }   // 정비 지원 앱 출력 16:9 그림 그대로
    const fl = {}; (a.all || D.rooms || []).forEach(r => { const f = Math.floor(+r / 100); (fl[f] = fl[f] || []).push(String(r)); });
    const fs = Object.keys(fl).map(Number).sort((x, y) => y - x), off = new Set(a.off), p = a.target ? a.proc / a.target * 100 : 0, maxN = Math.max(1, ...fs.map(f => fl[f].length));
    const nb = a.M ? Object.values(a.M).filter(s => s === '이상').length : 0;
    const rows = fs.map(f => { const L = fl[f].slice().sort(), tg = L.filter(r => !off.has(r)), dn = tg.filter(r => a.M[r]).length, q = tg.length ? Math.round(dn / tg.length * 100) : null;
      return '<div class="fr"><b>' + f + '층</b><div class="rs" style="grid-template-columns:repeat(' + maxN + ',1fr)">' + L.map(r => '<span class="' + (off.has(r) ? 'x' : a.M[r] === '이상' ? 'bad' : a.M[r] ? 'on' : '') + '">' + esc(a.lb ? a.lb(r) : r) + '</span>').join('') + '</div><em class="' + (q === 100 ? 'ok' : '') + '">' + (q == null ? '' : q + '%') + '</em><i class="fb"><i style="width:' + (q || 0) + '%"></i></i></div>'; }).join('');
    add('<div class="card bd" style="' + box(0.5, 0.3, 12.33, 6.75) + '"><div class="bh"><small>객실 청결 활동 진도 현황</small><b><i></i>' + esc(a.name) + '</b><span>' + (a.from ? '기간 ' + esc(a.from) + ' ~ ' : '') + '<br>' + md(addD(F, -1)) + '(목) 기준</span></div>' +
      '<div class="bb"><div class="bg" style="--n:' + fs.length + '">' + rows + '</div>' +
      '<div class="bs"><div class="pc">' + f1(p) + '<small>%</small></div><i class="pbar"><i style="width:' + Math.min(100, p) + '%"></i></i>' +
      '<div class="k4"><div><small>대상</small><b>' + a.target + '</b></div><div><small>처리</small><b class="ok">' + a.proc + '</b></div><div><small>이상</small><b class="bad">' + nb + '</b></div><div><small>남음</small><b>' + Math.max(0, a.target - a.proc) + '</b></div></div>' +
      (a.wk ? '<div class="wk">이번 주 +' + a.wk + (a.u || '실') + '</div>' : '') +
      '<div class="lg"><span><i class="on"></i>완료</span><span><i class="bad"></i>이상 있음</span><span><i></i>미완료</span><span><i class="x"></i>대상 제외</span></div><div class="src">정비 지원 앱 객실 활동판 기록 기준</div></div></div></div>');
  });
  // Shift Log · 스마트오더 — 카드 하나에 꽉 차게 (안쪽은 다른 프로젝트 보고서 모양 그대로, 크기만 맞춤)
  photos('hk');
  // 12/18 소장님: Shift Log 는 고객 요청 · 룸메이드 요청 두 장(통합 장 뺌) — 예전 주 문서(v 없음)는 한 장 그대로
  const SK = doc.sl && doc.sl.v === 2 ? [['slc', 'Shift Log 고객 요청'], ['slm', 'Shift Log 룸메이드 요청']] : [['sl', 'Shift Log']];
  SK.concat([['so', '스마트오더']]).forEach(([k, lab]) => { const x = D.shift(k); tag(k, lab); if (x) add('<div class="card zf" style="' + box(0.5, 0.3, 12.33, 6.75) + '"><div class="zin">' + x + '</div></div>'); });

  cmpSlide('ROOM MAID', '룸메이드 주요 추진 업무', ['파트', '주제', '금주 내용 (전주 금 ~ 금주 목)', '주제', '차주 내용'], [['rm', 'RM']]);
  photos('rm');
  cmpSlide('FACILITY', '미화·사우나 주요 추진 업무', ['구분', '구역', '금주 내용', '구역', '차주 내용'], [['pa', '미화'], ['sn', '사우나']], true);
  photos('fac');

  // 핵심 요약 (gen2 addSummarySlide 그대로, 12/6 소장님 뒤쪽)
  if (!(doc.sum || {}).off) {   // 12/10 소장님: 핵심 요약 장 넣기 · 빼기 (sum.off)
    tag('sum', '이번 주 핵심 요약');
    const sl = doc.sl, so = doc.so, ch = pv && W.have && pv.n ? ((W.sumN / W.have) * 7 - pv.n) / pv.n * 100 : null;
    const K = [[f1(W.avgN) + '실', '일 평균 정비 실적' + (ch == null ? '' : ' (전주 대비 ' + (ch >= 0 ? '+' : '') + ch.toFixed(1) + '%)')], [f2(W.per) + '실', '인당 평균 정비 수'], [n0(D.tot) + '명', '룸메이드 총원'],
      sl ? [n0(sl.total) + '건', 'Shift Log 접수 (일 평균 ' + f1(sl.total / (sl.days.length || 1)) + '건)', C.TEAL] : so ? [n0(so.total) + '건', '스마트오더 접수 (일 평균 ' + f1(so.total / (so.days.length || 1)) + '건)', C.TEAL] : [f1(W.avgSup) + '명', '정비보조 일 평균 출근', C.TEAL]];
    let h = header('EXECUTIVE SUMMARY  ·  ' + PER, '이번 주 핵심 요약');
    const ky = 1.28, kh = 0.98, kg = 0.2, kw = (12.333 - kg * 3) / 4;
    K.forEach((k, i) => { const x = 0.5 + i * (kw + kg);
      h += '<i class="ov" style="' + box(x, ky, kw, kh, 'border-radius:' + I(0.07) + 'px;background:' + C.TINT + ';border:1px solid ' + C.BORDER + ';box-sizing:border-box') + '"></i>' +
        T(x + 0.18, ky + 0.08, kw - 0.3, 0.52, esc(k[0]), 'font-size:' + P(24) + 'px;font-weight:700;color:' + (k[2] || C.NAVY) + ';align-items:flex-end;line-height:1') +
        T(x + 0.18, ky + 0.62, kw - 0.3, 0.3, esc(k[1]), 'font-size:' + P(11) + 'px;color:' + C.MUTE); });
    const cy = ky + kh + 0.22, chh = 7.02 - cy, cg = 0.2, cw = (12.333 - cg * 2) / 3;
    [['good', '핵심 성과', C.NAVY], ['risk', '이슈 · 리스크', C.RED], ['next', '차주 중점 사항', C.TEAL]].forEach(([key, nm, col], i) => {
      const x = 0.5 + i * (cw + cg), L = ((doc.sum || {})[key] || []).filter(q => q && (q.t || q.s)), n = Math.max(L.length, 1), iy0 = cy + 0.6, ih = (chh - 0.7) / n;
      h += '<i class="ov" style="' + box(x, cy, cw, chh, 'background:#fff;border:1px solid ' + C.BORDER + ';box-sizing:border-box;box-shadow:0 2px 8px rgba(27,42,64,.12)') + '"></i>' +
        '<i class="ov" style="' + box(x, cy, cw, 0.46, 'background:' + col) + '"></i>' + T(x + 0.2, cy, cw - 0.4, 0.46, nm, 'font-size:' + P(14) + 'px;font-weight:700;color:#fff;align-items:center');
      L.forEach((q, j) => { const iy = iy0 + j * ih;
        h += '<i class="ov" style="' + box(x + 0.2, iy + 0.07, 0.3, 0.3, 'border-radius:50%;background:' + col) + '"></i>' + T(x + 0.2, iy + 0.07, 0.3, 0.3, String(j + 1), 'font-size:' + P(11) + 'px;font-weight:700;color:#fff;justify-content:center;align-items:center') +
          T(x + 0.62, iy, cw - 0.8, 0.44, esc(q.t), 'font-size:' + P(13.5) + 'px;font-weight:700;color:' + C.NAVY + ';align-items:center') +
          T(x + 0.62, iy + 0.46, cw - 0.8, ih - 0.56, esc(q.s), 'font-size:' + P(12) + 'px;color:' + C.TXT + ';line-height:1.4') +
          (j < L.length - 1 ? '<i class="ov" style="' + box(x + 0.2, iy + ih - 0.06, cw - 0.4, 0, 'border-top:1px solid ' + C.BORDER) + '"></i>' : ''); });
    });
    add(h);
  }

  // 마무리
  tag('end', '감사합니다 (마무리)');
  add('<i class="ov" style="' + box(-3.4, 4.4, 7.4, 7.4, 'border-radius:50%;background:rgba(20,92,114,.20)') + '"></i><i class="ov" style="' + box(9.8, -2.8, 6, 6, 'border-radius:50%;background:rgba(184,137,74,.14)') + '"></i>' + brand +
    T(0, 3.05, 13.333, 1.1, '감사합니다', 'font-size:' + P(48) + 'px;font-weight:700;color:#fff;justify-content:center;align-items:center') +
    T(0, 4.15, 13.333, 0.4, '한화리조트 해운대 객실 관리  ·  주간 회의 보고', 'font-size:' + P(15) + 'px;color:' + C.OND + ';justify-content:center;align-items:center;white-space:pre'), 1);

  const O = order(S, (doc.sum || {}).order);
  if (D.list) return O.map(s => ({ k: s.k, lab: s.lab }));   // 준비 화면 「페이지 순서」 목록용
  const N = O.length;
  return O.map((s, i) => '<section class="sl' + (s.dark ? ' dark' : '') + '" data-k="' + esc(s.k) + '" data-lab="' + esc(s.lab) + '">' + s.h +
    T(0.5, 7.14, 7, 0.3, esc(FOOT), 'font-size:' + P(9) + 'px;color:' + C.MUTE2 + ';align-items:center') + T(13.333 - 0.5 - 2, 7.14, 2, 0.3, (i + 1) + ' / ' + N, 'font-size:' + P(9) + 'px;color:' + C.MUTE2 + ';align-items:center;justify-content:flex-end') + '</section>').join('');
}

// 🔀 페이지 순서 (12/10 소장님): ord = 소장님이 정한 이름표 순서. 그 뒤 새로 생긴 장(새 사진 페이지 · 새 활동 등)은 원래 앞 장 바로 뒤에, 없어진 장은 건너뜀
export function order(S, ord) {
  if (!Array.isArray(ord) || !ord.length) return S;
  const by = new Map(S.map(s => [s.k, s])), out = [], seen = new Set();
  ord.forEach(k => { if (by.has(k) && !seen.has(k)) { out.push(by.get(k)); seen.add(k); } });
  S.forEach((s, i) => { if (seen.has(s.k)) return; let j = -1;
    for (let q = i - 1; q >= 0 && j < 0; q--) j = out.indexOf(S[q]);
    out.splice(j + 1, 0, s); seen.add(s.k); });
  return out;
}

// 화면에 놓인 뒤 맞추기: 업무 표는 한 장에 들어갈 때까지 글자를 0.5pt씩 줄임 · Shift Log 카드는 안쪽을 카드에 꽉 차게 키우거나 줄임
export function fit(root) {
  // 업무 표 한 장 맞추기: PPT 그대로(본문 12pt · 세부 11pt · 줄 간격 1.3) → 넘치면 항목 사이 → 줄 간격 → 세부 글자 → 본문 글자 순으로 조금씩
  // 12/10 소장님: ✓ 항목 사이 한 칸(한 줄쯤) 띄움 — 넘치면 이 간격부터 16 → 10 → 6 → 2 로 줄임
  const shrink = w => {
    const t = w.querySelector('table');
    let m = 12, s = 11, lh = 1.3, gap = 16; const set = () => { t.style.setProperty('--fm', P(m) + 'px'); t.style.setProperty('--fs', P(s) + 'px'); t.style.setProperty('--lh', lh); t.style.setProperty('--gap', gap + 'px'); t.style.setProperty('--pb', '2px'); };
    set();
    for (let k = 0; k < 16 && t.offsetHeight > w.clientHeight; k++) { if (gap > 10) gap = 10; else if (gap > 6) gap = 6; else if (gap > 2) gap = 2; else if (lh > 1.2) lh = 1.2; else if (s > 10) s -= 0.5; else if (lh > 1.1) lh = 1.1; else if (m > 10) { m -= 0.5; s = Math.max(9, s - 0.5); } else if (s > 9) s -= 0.5; else break; set(); }
    return t.offsetHeight <= w.clientHeight;
  };
  const pad = w => { const t = w.querySelector('table');   // 남는 아래 여백은 칸마다 조금씩 나눠 PPT 처럼 표가 아래로 넉넉하게 (칸당 최대 18px)
    if (t.offsetHeight < w.clientHeight * 0.9) { const rows = t.querySelectorAll('tr').length - 1, pb = Math.min(18, Math.floor((w.clientHeight * 0.9 - t.offsetHeight) / Math.max(1, rows))); if (pb > 2) t.style.setProperty('--pb', pb + 'px'); } };
  const body = t => [...t.querySelectorAll('tr')].filter(r => !r.classList.contains('hd'));
  const reLab = t => {   // 파트 칸(HK · RM …)을 남은 줄 기준으로 다시 묶음
    t.querySelectorAll('td.pt').forEach(x => x.remove());
    const R = body(t); for (let a = 0; a < R.length;) { let b = a; while (b + 1 < R.length && R[b + 1].dataset.lab === R[a].dataset.lab) b++;
      const td = document.createElement('td'); td.className = 'pt'; td.rowSpan = b - a + 1; td.textContent = R[a].dataset.lab || ''; R[a].insertBefore(td, R[a].firstChild); a = b + 1; }
  };
  // 12/10 소장님 「용모복장 항목이 보고서에 안 나옴」: 가장 작은 글자로도 한 장에 안 들어가면 아래 줄을 다음 장(「계속」)으로 넘김 — 예전엔 잘려서 안 보였음
  const Q = [...root.querySelectorAll('.cmpw')];
  for (let guard = 0; Q.length && guard < 12; guard++) {
    const w = Q.shift(), t = w.querySelector('table'); if (!t) continue;
    if (shrink(w) || body(t).length < 2) { pad(w); continue; }
    const sl = w.closest('.sl'), cl = sl.cloneNode(true); cl.classList.add('cont'); sl.after(cl);
    const w2 = cl.querySelector('.cmpw'), t2 = w2.querySelector('table'); body(t2).forEach(r => r.remove());
    const hd2 = t2.querySelector('tr.hd'); let first = null;
    while (t.offsetHeight > w.clientHeight && body(t).length > 1) { const R = body(t), r = R[R.length - 1]; if (first) first.before(r); else hd2.after(r); first = r; reLab(t); }
    reLab(t); reLab(t2);
    const lab = sl.dataset.lab || ''; cl.querySelectorAll('.t .tx').forEach(x => { if (lab && x.textContent === lab) x.textContent = lab + ' (계속)'; });
    shrink(w); pad(w); Q.unshift(w2);
  }
  // 쪽 번호 다시 (계속 장이 끼면)
  const S = root.querySelectorAll('section.sl'); S.forEach((sl, n) => sl.querySelectorAll('.t .tx').forEach(x => { if (/^\d+ \/ \d+$/.test(x.textContent)) x.textContent = (n + 1) + ' / ' + S.length; }));
  root.querySelectorAll('.zf').forEach(c => {
    const z = c.querySelector('.zin'); if (!z) return; z.style.zoom = 1;
    const cs = getComputedStyle(c), pw = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight), ph = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);   // 12/10 소장님: 액자 안 여백만큼 빼고 맞춤
    const k = Math.min((c.clientWidth - pw) / z.scrollWidth, (c.clientHeight - ph) / z.scrollHeight); z.style.zoom = Math.max(0.5, Math.min(1.6, k)).toFixed(3);
  });
}

export const CSS = `
.sl{position:relative;text-align:left;width:1280px;height:720px;flex:none;background:#fff;overflow:hidden;box-sizing:border-box;padding:0;color:#27313D;font-family:'Malgun Gothic','맑은 고딕','Noto Sans KR','Noto Sans CJK KR',sans-serif;font-size:16px;box-shadow:0 2px 12px #0B2A4A22}
.sl.dark{background:#081D33;color:#fff}
.sl .t{position:absolute;display:flex;flex-direction:column;justify-content:flex-start;line-height:1.2;overflow:visible;word-break:keep-all;overflow-wrap:anywhere}
.sl .ov{position:absolute;display:block}
.sl table{border-collapse:collapse;table-layout:fixed}
.sl table.dt{font-size:16px}.sl table.dt th,.sl table.dt td{border:1px solid #DCE4EC;text-align:center;vertical-align:middle;padding:0 4px;color:#27313D;background:#fff}
.sl table.dt th{background:#0B2A4A;color:#fff;font-weight:700}.sl table.dt tr.z td{background:#EEF3F7}
.sl table.dt td.grp{background:#081D33!important;color:#fff;font-weight:700}.sl table.dt td.sb{font-weight:700}.sl table.dt td.av{background:#F6EFE3!important;color:#96702F;font-weight:700}
.sl .cmpw{overflow:hidden}
.sl table.cmp{width:100%;--fm:16px;--fs:14.67px;--lh:1.3;--gap:16px;--pb:2px}.sl table.cmp th,.sl table.cmp td{border:1px solid #DCE4EC}
.sl table.cmp th{background:#0B2A4A;color:#fff;font-weight:700;font-size:14.67px;text-align:center;vertical-align:middle;padding:2px 5px}
.sl table.cmp td.pt{background:#081D33;color:#fff;font-weight:700;font-size:14.67px;text-align:center;vertical-align:middle;padding:0;white-space:nowrap;letter-spacing:-.5px}
.sl table.cmp td.lb{background:#fff;color:#27313D;font-weight:700;font-size:14.67px;text-align:center;vertical-align:middle;padding:2px 5px;word-break:keep-all}
.sl table.cmp td.c{background:#fff;vertical-align:top;padding:1.33px 9.33px var(--pb) 9.33px}.sl table.cmp tr.z td.c,.sl table.cmp tr.z td.lb{background:#EEF3F7}.sl table.cmp td.c.nx{background:#E2EEF1!important}
.sl table.cmp td.c>div{position:relative;padding-left:35px;line-height:var(--lh);word-break:keep-all}.sl table.cmp td.c>div>i{position:absolute;left:0;font-style:normal}.sl table.cmp td.c>div.m:not(:first-child),.sl table.cmp td.c>div.d:not(:first-child){margin-top:var(--gap)}
.sl table.cmp .m{font-size:var(--fm);font-weight:700;color:#0B2A4A}.sl table.cmp .d{font-size:var(--fm);font-weight:700;color:#96702F}
.sl table.cmp .s{font-size:var(--fs);color:#6B7A8C;margin-left:35px}.sl table.cmp .p{font-size:var(--fs);color:#6B7A8C}
.sl table.cmp td.c>div.s,.sl table.cmp td.c>div.p{padding-left:14px}.sl table.cmp td.c>div.s>i,.sl table.cmp td.c>div.p>i{left:1px}   /* 12/10 소장님: 세부 줄 「–」 → 「•」, 자리 줄임 (35px → 14px) */
.sl .card{position:absolute;background:#fff;border:1px solid #DCE4EC;box-shadow:0 2px 10px rgba(27,42,64,.17);box-sizing:border-box;padding:8px;overflow:hidden}
.sl .zf{display:flex;align-items:center;justify-content:center;padding:26px 34px}.sl .zin{width:1180px;flex:none}
.sl .pbody .bl{display:flex;gap:8px}.sl .pbody .bl i{font-style:normal;color:#B8894A;font-weight:700}.sl .pbody .tx>div{white-space:pre-wrap}.sl .pbody .tx>div+div{margin-top:4px}.sl .pbody .tx>div.gap{height:1em}   /* 12/10 소장님: 메모의 띄어쓰기, 빈 줄, 줄 바꿈 그대로 */
.sl .pc2{position:absolute;background:#fff;border:1px solid #DCE4EC;box-shadow:0 2px 10px rgba(27,42,64,.17);box-sizing:border-box;padding:${I(0.08)}px}
.sl .pc2 img{width:100%;height:100%;display:block;object-fit:fill}.sl .pc2.bdimg img{object-fit:contain}.sl .card.bdw{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:#F4F6F9}.sl .card.bdw b{font-size:26px;color:#0B2A4A}.sl .card.bdw span{font-size:18px;color:#6B7A8C}.sl .pc2.bdimg{padding:22px 28px}   /* 12/10 소장님: 액자 안 그림이 답답 → 안쪽 여백 */
.sl .pc2 .tg{position:absolute;left:${I(0.08) + 8}px;top:${I(0.08) + 8}px;font:700 14px inherit;color:#fff;padding:3px 10px;border-radius:99px;font-style:normal;background:#0B2A4A}.sl .pc2 .tg.rd{background:#9B3B3B}.sl .pc2 .tg.ok{background:#1E7A55}
.sl .bd{display:flex;flex-direction:column;padding:12px 16px 10px}
.sl .bd .bh{display:grid;grid-template-columns:1fr auto;align-items:end;margin-bottom:8px}.sl .bd .bh small{grid-column:1/-1;font-size:11px;color:#6B7A8C}
.sl .bd .bh b{font-size:21px;color:#0B2A4A;display:flex;align-items:center;gap:8px}.sl .bd .bh b>i{width:12px;height:12px;border-radius:50%;background:#1E8E5A}
.sl .bd .bh span{font-size:12px;color:#6B7A8C;text-align:right;line-height:1.3}
.sl .bd .bb{flex:1;display:grid;grid-template-columns:1fr 250px;gap:16px;min-height:0}
.sl .bd .bg{display:grid;grid-template-rows:repeat(var(--n),1fr);gap:2px;min-height:0}
.sl .bd .fr{display:grid;grid-template-columns:34px 1fr 40px 46px;gap:6px;align-items:center;min-height:0}
.sl .bd .fr>b{font-size:11.5px;color:#0B2A4A;text-align:right}.sl .bd .fr>em{font-style:normal;font-size:11px;color:#6B7A8C;text-align:right}.sl .bd .fr>em.ok{color:#1E7A55;font-weight:700}
.sl .bd .fb{height:5px;background:#EEF1F4;border-radius:3px;overflow:hidden}.sl .bd .fb>i{display:block;height:100%;background:#1E8E5A}
.sl .bd .rs{display:grid;gap:2px;height:100%}.sl .bd .rs span{display:flex;align-items:center;justify-content:center;font-size:10.5px;color:#97A4B3;border:1px solid #DCE4EC;border-radius:2px;background:#fff;min-height:0}
.sl .bd .rs span.on{background:#1E8E5A;border-color:#1E8E5A;color:#fff;font-weight:700}.sl .bd .rs span.bad{background:#fff;border:2px solid #C0392B;color:#C0392B;font-weight:700}
.sl .bd .rs span.x{background:repeating-linear-gradient(135deg,#F4F6F9 0 4px,#E6EAF0 4px 6px);color:#C3CAD3}
.sl .bd .bs{background:#F4F7FA;border-radius:10px;padding:16px;display:flex;flex-direction:column;gap:10px}
.sl .bd .pc{font-size:54px;font-weight:800;color:#0B2A4A;line-height:1}.sl .bd .pc small{font-size:22px;margin-left:2px}
.sl .bd .pbar{display:block;height:8px;background:#E4EBF3;border-radius:4px;overflow:hidden}.sl .bd .pbar>i{display:block;height:100%;background:#1E8E5A}
.sl .bd .k4{display:grid;grid-template-columns:1fr 1fr;gap:6px}.sl .bd .k4 div{background:#fff;border:1px solid #DCE4EC;border-radius:6px;padding:6px 8px}.sl .bd .k4 small{display:block;font-size:11px;color:#6B7A8C}.sl .bd .k4 b{font-size:20px;color:#0B2A4A}.sl .bd .k4 b.ok{color:#1E7A55}.sl .bd .k4 b.bad{color:#C0392B}
.sl .bd .wk{font-size:16px;font-weight:700;color:#1E7A55}
.sl .bd .lg{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:12px;color:#4B5563}.sl .bd .lg i{display:inline-block;width:14px;height:11px;border:1px solid #DCE4EC;margin-right:4px;vertical-align:-1px;background:#fff}.sl .bd .lg i.on{background:#1E8E5A;border-color:#1E8E5A}.sl .bd .lg i.bad{border:2px solid #C0392B}.sl .bd .lg i.x{background:repeating-linear-gradient(135deg,#F4F6F9 0 3px,#E6EAF0 3px 5px)}
.sl .bd .src{margin-top:auto;font-size:11px;color:#97A4B3}
`;
