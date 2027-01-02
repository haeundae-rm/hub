/* 객실 수불서 — 계산·배치·엑셀 내보내기 (브라우저/노드 공용) */
(function (root) {
  const COLS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const NF = '#,##0;-#,##0;"-"', NF_HIDE0 = '#,##0;-#,##0;;', NF0 = '#,##0';
  const VLAB = ['전월수량', '전월금액', '입고수량', '입고금액', '출고수량', '출고금액', '재고수량', '재고금액'];

  function n(x) { return typeof x === 'number' && isFinite(x) ? x : 0; }

  /* ---------- 계산 ---------- */
  function computeSheet(sh) {
    const finals = [];
    for (const sec of sh.sections) {
      let last = -1, lv1 = [], items = [], secFinal = null, hasLv3 = false;
      sec.rows.forEach((row, idx) => {
        if (row.kind === 'item') {
          const v = row.v, P = n(row.price);
          const I = row.cI ? n(v[2]) * P : v[3];
          const K = row.cK ? n(v[4]) * P : v[5];
          const L = row.cL ? n(v[0]) + n(v[2]) - n(v[4]) : v[6];
          const M = row.mM === 'flow' ? n(v[1]) + n(I) - n(K) : row.mM === 'qty' ? n(L) * P : v[7];
          row.c = [v[0], v[1], v[2], I, v[4], K, L, M];
          items.push(row);
        } else {
          let src;
          if (row.lv === 1) { src = sec.rows.slice(last + 1, idx).filter(x => x.kind === 'item'); lv1.push(row); }
          else if (row.lv === 2) { src = lv1.length ? lv1.slice() : items.slice(); secFinal = row; }
          else { src = finals.concat(secFinal ? [secFinal] : []); hasLv3 = true; }
          last = idx;
          row._src = src;
          row.c = row.mode.map((m, k) => m === 'calc' ? src.reduce((s, x) => s + n(x.c[k]), 0) : m === 'val' ? row.v[k] : null);
        }
      });
      if (!secFinal) secFinal = lv1.length ? lv1[lv1.length - 1] : null;
      if (secFinal && !hasLv3) finals.push(secFinal);
    }
  }
  function totalRow(sh) {
    let t = null;
    for (const sec of sh.sections) for (const r of sec.rows) if (r.kind === 'sub' && r.lv === 3) t = r;
    return t;
  }
  function compute(book) { book.sheets.forEach(computeSheet); return book; }

  /* ---------- 배치 (엑셀 행 번호) ---------- */
  function layout(sh) {
    let r = 3;
    for (const sec of sh.sections) {
      if (sec.title) { sec._tr = r; r++; }
      sec._hr = r; r += 2;
      for (const row of sec.rows) row._r = r++;
      sec._notesR = [];
      for (const _ of sec.notes) sec._notesR.push(r++);
      r++;
    }
    sh._end = r;
    return sh;
  }

  /* 표시용 문자열 */
  function fmt(x) { return Math.round(x).toLocaleString('en-US'); }
  function display(row, k) {
    const x = row.c[k];
    if (x === null || x === undefined || x === '') return '';
    if (row.z0 && row.z0.includes(k) && Math.abs(x) < 0.5) return '0';
    if (Math.abs(x) < 0.5) {
      if (row.kind === 'item' && row.hz && row.hz.includes(k) && isCalc(row, k)) return '';
      return '-';
    }
    return fmt(x);
  }
  function isCalc(row, k) {
    if (row.kind === 'sub') return row.mode[k] === 'calc';
    return (k === 3 && row.cI) || (k === 5 && row.cK) || (k === 6 && row.cL) || (k === 7 && !!row.mM);
  }

  /* ---------- 다음 달 새로 만들기 ---------- */
  function rollover(book, nextMonth) {
    compute(book);
    for (const sh of book.sheets) {
      // 지난달 출고 수량 보관 (재고조사 불러오기에서 '지난달보다 크게 다름' 표시용, 2026-12-11)
      sh.prevOut = {};
      for (const sec of sh.sections) for (const row of sec.rows) if (row.kind === 'item' && n(row.c[4])) sh.prevOut[row.id] = n(row.c[4]);
      // 📈 달별 기록 (2027-01-02): 넘기기 전 달의 수량 [이월, 입고, 출고, 재고, 단가] 를 줄마다 쌓음 — 수불서 표 「월평균 출고」 · 평소보다 많이 나간 출고 ⚠
      if (book.month) {
        sh.hist = sh.hist || {};
        for (const sec of sh.sections) for (const row of sec.rows) if (row.kind === 'item') {
          const c = row.c || [], q = k => (c[k] === null || c[k] === undefined || c[k] === '' ? 0 : n(c[k]));
          if (!(q(0) || q(2) || q(4) || q(6)) && !(sh.hist[row.id])) continue;
          (sh.hist[row.id] = sh.hist[row.id] || {})[book.month] = [q(0), q(2), q(4), q(6), n(row.price)];
        }
      }
      for (const sec of sh.sections) {
        for (const row of sec.rows) {
          if (row.kind === 'sub') {
            // 변경 전 금액 메모 (계·합계·TOTAL 당월재고 금액)
            const m = row.c[7];
            if (m !== null && m !== undefined) {
              sh.memos[row.id] = sh.memos[row.id] || {};
              const old = sh.memos[row.id][sh.memoCol];
              sh.memos[row.id][sh.memoCol] = { v: Math.round(n(m)), fill: null, fmt: old ? old.fmt : (sh.memoCol === 'P' ? NF0 : null) };
            }
            const L = row.c[6], M = row.c[7];
            row.mode = row.mode.map(x => x ? 'calc' : x);
            row.v = [row.mode[0] ? L : null, row.mode[1] ? M : null, null, null, null, null, null, null];
            row.z0 = null;
          } else {
            const L = row.c[6], M = row.c[7];
            row.v = [L === null || L === undefined ? null : L, M === null || M === undefined ? null : M, null, null, null, null, null, null];
            row.cI = row.cK = row.cL = true;
            if (row.mM !== 'qty') row.mM = 'flow';
            row.z0 = null;
          }
        }
      }
    }
    book.flags = [];
    book.log = [];
    book.month = nextMonth;
    return compute(book);
  }

  /* ---------- 엑셀 내보내기 (ExcelJS) ---------- */
  async function exportXlsx(ExcelJS, book) {
    compute(book);
    book.sheets.forEach(layout);
    const wb = new ExcelJS.Workbook();
    const FONT = { name: '맑은 고딕', size: 9, bold: true };
    const med = { style: 'medium', color: { argb: 'FF000000' } };
    const BORDER = { top: med, left: med, bottom: med, right: med };
    // 1/2 부소장 「보내준 파일과 똑같은 형태」: 원본 인쇄본처럼 품목 줄은 보통 글씨 · 안쪽 가는 선 · 바깥 굵은 선
    const BODY = { name: '맑은 고딕', size: 10 }, BOLD = { name: '맑은 고딕', size: 10, bold: true };
    const thin = { style: 'thin', color: { argb: 'FF000000' } };
    const bd = (c, o) => ({ top: o && o.top ? med : thin, bottom: o && o.bottom ? med : thin, left: c === 1 ? med : thin, right: c === 13 ? med : thin });
    const fillOf = h => h ? { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + h } } : undefined;
    const byKey = {};
    book.sheets.forEach(s => byKey[s.key] = s);

    /* 수불 시트 */
    for (const sh of book.sheets) {
      const ws = wb.addWorksheet(sh.name, { views: [{ zoomScale: 90 }], properties: { defaultRowHeight: 13.5 } });
      ws.pageSetup = { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, horizontalCentered: true,
        margins: { left: 0.25, right: 0.25, top: 0.5, bottom: 0.5, header: 0.3, footer: 0.3 } };
      const widths = [11, 11, 26, 24, 10, 8, 12, 8, 12, 8, 12, 8, 12, 13, 13, 18, 9, 9, 9];
      widths.forEach((w, i) => { const c = ws.getColumn(i + 1); c.width = w; if (sh.hidden.includes(COLS[i])) c.hidden = true; });
      ws.getColumn(sh.memoCol === 'N' ? 14 : sh.memoCol === 'O' ? 15 : 16).width = sh.memoCol === 'N' ? 20 : 16;
      ws.mergeCells('A1:M1');
      const t = ws.getCell('A1'); t.value = sh.title; t.font = { name: '맑은 고딕', size: 14, bold: true }; t.alignment = { horizontal: 'center' };
      const used = new Set();
      const merge = (r1, c1, r2, c2) => {
        const cells = []; for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) cells.push(r + ':' + c);
        if (cells.length < 2 || cells.some(x => used.has(x))) return false;
        cells.forEach(x => used.add(x)); ws.mergeCells(r1, c1, r2, c2); return true;
      };
      const hfill = fillOf(sh.headerFill);
      for (const sec of sh.sections) {
        if (sec.title) { merge(sec._tr, 1, sec._tr, 13); const c = ws.getCell(sec._tr, 1); c.value = sec.title; c.font = { name: '맑은 고딕', size: 11, bold: true }; c.alignment = { horizontal: 'center' }; }
        const r = sec._hr;
        ['구분', '분류', '품목', sec.unit, '단가'].forEach((h, i) => { merge(r, i + 1, r + 1, i + 1); ws.getCell(r, i + 1).value = h; });
        ['전월이월', '당월입고', '당월출고', sec.stock].forEach((h, k) => {
          const c = 6 + 2 * k; merge(r, c, r, c + 1); ws.getCell(r, c).value = h;
          ws.getCell(r + 1, c).value = '수량'; ws.getCell(r + 1, c + 1).value = '금액';
        });
        for (const rr of [r, r + 1]) for (let c = 1; c <= 13; c++) {
          const x = ws.getCell(rr, c); x.fill = hfill; x.border = bd(c, { top: rr === r }); x.font = BOLD;
          x.alignment = { horizontal: 'center', vertical: 'middle' };
        }
        sec.rows.forEach((row, ri) => {
          const rr = row._r;
          for (let c = 1; c <= 13; c++) {
            const x = ws.getCell(rr, c);
            x.border = bd(c, { bottom: ri === sec.rows.length - 1 }); x.font = row.kind === 'item' ? BODY : BOLD;
            x.alignment = { horizontal: c <= 4 ? 'center' : 'right', vertical: 'middle', wrapText: c === 4, shrinkToFit: c === 3 };
            if (c >= 5) x.numFmt = NF;
            const f = row.fills && row.fills[c - 1]; if (f) x.fill = fillOf(f);
          }
          if (row.kind === 'item') {
            [[1, row.g], [2, row.b], [3, row.name], [4, row.unit]].forEach(([c, v]) => { if (v) ws.getCell(rr, c).value = v; });
            ws.getCell(rr, 5).value = row.price;
            [0, 1, 2, 4].forEach(k => { if (row.v[k] !== null && row.v[k] !== undefined) ws.getCell(rr, 6 + k).value = row.v[k]; });
            const fx = {
              3: row.cI ? `H${rr}*E${rr}` : null, 5: row.cK ? `J${rr}*E${rr}` : null, 6: row.cL ? `F${rr}+H${rr}-J${rr}` : null,
              7: row.mM === 'flow' ? `G${rr}+I${rr}-K${rr}` : row.mM === 'qty' ? `L${rr}*E${rr}` : null,
            };
            for (const k of [3, 5, 6, 7]) {
              const x = ws.getCell(rr, 6 + k);
              if (fx[k]) x.value = { formula: fx[k], result: n(row.c[k]) };
              else if (row.v[k] !== null && row.v[k] !== undefined) x.value = row.v[k];
              if (row.hz && row.hz.includes(k)) x.numFmt = NF_HIDE0;
            }
          } else {
            if (row.lv === 1) { merge(rr, 2, rr, 4); ws.getCell(rr, 2).value = row.label; ws.getCell(rr, 2).alignment = { horizontal: 'center', vertical: 'middle' }; }
            else { merge(rr, 1, rr, 4); ws.getCell(rr, 1).value = row.label; ws.getCell(rr, 1).alignment = { horizontal: 'center', vertical: 'middle' }; }
            const srcR = row._src.map(x => x._r);
            const contiguous = srcR.length && srcR.every((x, i) => i === 0 || x === srcR[i - 1] + 1);
            row.mode.forEach((m, k) => {
              const x = ws.getCell(rr, 6 + k), L = COLS[5 + k];
              if (m === 'calc') {
                const f = (row.lv === 1 && contiguous) ? `SUM(${L}${srcR[0]}:${L}${srcR[srcR.length - 1]})` : srcR.map(s => L + s).join('+');
                x.value = { formula: f, result: n(row.c[k]) };
              } else if (m === 'val') x.value = row.v[k];
            });
          }
          if (row.z0) row.z0.forEach(k => ws.getCell(rr, 6 + k).numFmt = NF0);
          const memo = sh.memos[row.id];
          if (memo) for (const col in memo) {
            const x = ws.getCell(col + rr), mm = memo[col];
            if (mm.v !== '' && mm.v !== null && mm.v !== undefined) x.value = mm.v;
            x.font = BODY; x.numFmt = typeof mm.v === 'string' ? '@' : (mm.fmt || NF);
            if (mm.fill) x.fill = fillOf(mm.fill);
            if (typeof mm.v === 'string') x.alignment = { horizontal: 'left' };
          }
        });
        // 세로 병합
        for (const [i, j, c, txt] of sec.merges) {
          const r1 = sec.rows[i]._r, r2 = sec.rows[j]._r;
          for (let k = i; k <= j; k++) if (sec.rows[k].kind === 'item') ws.getCell(sec.rows[k]._r, c).value = null;
          merge(r1, c, r2, c);
          ws.getCell(r1, c).value = txt || null;
        }
        sec.notes.forEach((cells, k) => {
          const rr = sec._notesR[k];
          for (const ci in cells) { const x = ws.getCell(rr, +ci + 1); x.value = cells[ci]; x.border = bd(+ci + 1); x.font = BOLD; x.numFmt = NF; }
        });
      }
      { let last = 1; ws.eachRow({ includeEmpty: false }, (row, rn) => { for (let c = 1; c <= 13; c++) if (row.getCell(c).value !== null && row.getCell(c).value !== undefined) { last = Math.max(last, rn); break; } });
        ws.pageSetup.printArea = 'A$1:M$' + last; }   // ExcelJS 가 앞에 $ 만 붙임 → $A$1:$M$n (LibreOffice · 엑셀 둘 다)
      if (sh.checkBlock) {
        const tr = totalRow(sh)._r, s1 = byKey.s1, src = byKey[sh.checkSrc];
        const a = { f: `'${s1.name}'!K${totalRow(s1)._r}`, v: n(totalRow(s1).c[5]) };
        const b = { f: `'${src.name}'!K${totalRow(src)._r}`, v: n(totalRow(src).c[5]) };
        ws.getCell('K' + (tr + 4)).value = { formula: a.f, result: a.v };
        ws.getCell('K' + (tr + 5)).value = { formula: b.f, result: b.v };
        ws.getCell('K' + (tr + 6)).value = { formula: `K${tr + 4}+K${tr + 5}`, result: a.v + b.v };
        for (const d of [4, 5, 6]) { const x = ws.getCell('K' + (tr + d)); x.font = FONT; x.numFmt = NF; }
      }
    }

    /* 검수 시트 — 1/2: 원본처럼 수불 시트가 앞, 검수는 맨 뒤 */
    const addCheck = () => {
    const ck = wb.addWorksheet('검수');
    ck.columns = [{ width: 52 }, { width: 18 }, { width: 18 }, { width: 18 }, { width: 10 }];
    ck.getCell('A1').value = `수불서 검수 (${book.month} 마감)`; ck.getCell('A1').font = { name: '맑은 고딕', size: 14, bold: true };
    ['검수 항목', '왼쪽 값', '오른쪽 값', '차이', '결과'].forEach((h, i) => {
      const c = ck.getCell(3, i + 1); c.value = h; c.font = { name: '맑은 고딕', bold: true, color: { argb: 'FFFFFFFF' } };
      c.fill = fillOf('1F4E78'); c.border = BORDER;
    });
    const T = k => { const s = byKey[k], t = totalRow(s); return { s, t }; };
    const ref = (k, col) => { const { s, t } = T(k); return { f: `'${s.name}'!${col}${t._r}`, v: n(t.c[COLS.indexOf(col) - 5]) }; };
    const plus = (a, b) => ({ f: a.f + '+' + b.f, v: a.v + b.v });
    const checks = [
      ['실재고 저장품관리 입고금액 = 소모품 출고금액 + 저장품(14층)실재고 출고금액', ref('s3', 'I'), plus(ref('s1', 'K'), ref('s2', 'K'))],
      ['전산재고 저장품관리 입고금액 = 소모품 출고금액 + 저장품(14층)전산재고 출고금액', ref('s5', 'I'), plus(ref('s1', 'K'), ref('s4', 'K'))],
      ['저장품관리(객실)실재고 : 입고금액 = 출고금액', ref('s3', 'I'), ref('s3', 'K')],
      ['저장품관리(객실)실재고 : 입고수량 = 출고수량', ref('s3', 'H'), ref('s3', 'J')],
      ['저장품관리(객실)전산재고 : 입고금액 = 출고금액', ref('s5', 'I'), ref('s5', 'K')],
      ['저장품관리(객실)전산재고 : 입고수량 = 출고수량', ref('s5', 'H'), ref('s5', 'J')],
      ['[참고] 저장품 입고금액 : 실재고 시트 = 전산재고 시트', ref('s2', 'I'), ref('s4', 'I')],
    ];
    checks.forEach(([t, a, b], i) => {
      const r = 4 + i;
      ck.getCell(r, 1).value = t;
      ck.getCell(r, 2).value = { formula: a.f, result: a.v };
      ck.getCell(r, 3).value = { formula: b.f, result: b.v };
      ck.getCell(r, 4).value = { formula: `B${r}-C${r}`, result: a.v - b.v };
      ck.getCell(r, 5).value = { formula: `IF(ABS(D${r})<1,"일치","불일치")`, result: Math.abs(a.v - b.v) < 1 ? '일치' : '불일치' };
      for (let c = 1; c <= 5; c++) { const x = ck.getCell(r, c); x.border = BORDER; x.font = { name: '맑은 고딕', size: 10, bold: true }; if (c >= 2 && c <= 4) x.numFmt = NF; }
    });
    const r0 = 4 + checks.length + 1;
    ck.getCell(r0, 1).value = '※ 전산 다운로드(전자구매) 창고별 입고 합계를 C열에 적으면 자동 비교됩니다.';
    [['소모품 입고금액 (수불서) vs 전산 소모품(객실) 합계', ref('s1', 'I'), book.erp && book.erp.consumable],
     ['저장품 입고금액 (수불서 실재고) vs 전산 저장품(객실) 합계', ref('s2', 'I'), book.erp && book.erp.stored]].forEach(([t, a, erp], i) => {
      const r = r0 + 1 + i;
      ck.getCell(r, 1).value = t; ck.getCell(r, 2).value = { formula: a.f, result: a.v };
      if (erp) ck.getCell(r, 3).value = erp;
      ck.getCell(r, 3).fill = fillOf('FFF2CC');
      ck.getCell(r, 4).value = { formula: `IF(C${r}="","",B${r}-C${r})`, result: erp ? a.v - erp : '' };
      ck.getCell(r, 5).value = { formula: `IF(C${r}="","입력대기",IF(ABS(D${r})<1,"일치","불일치"))`, result: erp ? (Math.abs(a.v - erp) < 1 ? '일치' : '불일치') : '입력대기' };
      for (let c = 1; c <= 5; c++) { const x = ck.getCell(r, c); x.border = BORDER; x.font = { name: '맑은 고딕', size: 10, bold: true }; if (c >= 2 && c <= 4) x.numFmt = NF; }
    });

    };
    addCheck();

    /* 확인필요 */
    if (book.flags && book.flags.length) {
      const fl = wb.addWorksheet('확인필요');
      fl.columns = [{ width: 26 }, { width: 30 }, { width: 90 }];
      fl.getCell('A1').value = '원본 숫자가 계산과 맞지 않는 칸 — 원본 숫자 그대로 입력(수식 아님)';
      fl.getCell('A1').font = { name: '맑은 고딕', size: 12, bold: true };
      ['시트', '품목/구분', '내용'].forEach((h, i) => { const c = fl.getCell(3, i + 1); c.value = h; c.font = { name: '맑은 고딕', bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = fillOf('C00000'); c.border = BORDER; });
      book.flags.forEach((f, i) => [f.sheet, f.label, f.msg].forEach((v, j) => { const c = fl.getCell(4 + i, j + 1); c.value = v; c.border = BORDER; c.font = { name: '맑은 고딕', size: 10, bold: true }; }));
    }
    return wb.xlsx.writeBuffer();
  }

  /* ---------- 구매 입고 매칭 ---------- */
  function normName(s) {
    return String(s || '').replace(/\[아워홈\]|\(한화호텔&리조트\)/g, '').replace(/新/g, '').replace(/[\s()\[\]_\-.,/·]/g, '').toLowerCase();
  }
  function bigrams(s) { const a = []; for (let i = 0; i < s.length - 1; i++) a.push(s.slice(i, i + 2)); return a.length ? a : [s]; }
  function sim(a, b) {
    a = normName(a); b = normName(b); if (!a || !b) return 0; if (a === b) return 1;
    if (a.includes(b) || b.includes(a)) return 0.85;
    const A = bigrams(a), B = bigrams(b).slice(); let hit = 0;
    for (const x of A) { const i = B.indexOf(x); if (i >= 0) { hit++; B.splice(i, 1); } }
    return 2 * hit / (A.length + bigrams(b).length);
  }
  function itemName(sec, idx) {
    const row = sec.rows[idx]; if (row.name) return row.name;
    for (const [i, j, c, txt] of sec.merges) if (c === 3 && i <= idx && idx <= j) return txt + (row.unit ? ' ' + row.unit : '');
    return '';
  }
  function candidates(sh, name, price) {
    const out = [];
    sh.sections.forEach((sec, si) => sec.rows.forEach((row, ri) => {
      if (row.kind !== 'item') return;
      const nm = itemName(sec, ri), s = sim(nm, name), pm = Math.abs(n(row.price) - n(price)) < 0.5;
      const score = s + (pm ? 1 : 0);
      if (s > 0.25 || (pm && s > 0.1)) out.push({ id: row.id, name: nm, unit: row.unit, price: row.price, score, pm, s });
    }));
    return out.sort((a, b) => b.score - a.score).slice(0, 8);
  }
  function findRow(sh, id) {
    for (const sec of sh.sections) { const i = sec.rows.findIndex(r => r.id === id); if (i >= 0) return { sec, i, row: sec.rows[i] }; }
    return null;
  }
  function insertAfter(book, sh, anchorId, item) {
    const f = findRow(sh, anchorId); if (!f) return null;
    const id = (book.nextId = (book.nextId || 100000) + 1);
    const row = { id, kind: 'item', g: '', b: '', name: item.name, unit: item.unit || '', price: item.price,
      v: [null, null, null, null, null, null, null, null], cI: true, cK: true, cL: true, mM: 'flow', hz: [], fills: new Array(13).fill(null) };
    const at = f.i + 1;
    f.sec.rows.splice(at, 0, row);
    for (const m of f.sec.merges) {
      if (m[0] >= at) { m[0]++; m[1]++; }
      else if (m[1] >= at - 1 && m[0] <= at - 1 && m[1] >= at) m[1]++;
    }
    return row;
  }

  /* ---------- 재고조사 연동 (2026-12-11) ----------
     재고조사 앱(근무자 입력, inv_counts)의 객실 현재고 → 수불서 출고 = 전월이월 + 당월입고 − 현재고
     · 조사 품목 하나 = 수불서 '같은 이름' 줄 묶음 (소모품 + 저장품 실재고, 新 · 옛 단가 줄 모두) — 합산 재고로 계산
     · 출고 순서: 전월이월이 있는 줄(먼저 입고) → 당월입고만 있는 줄, 같으면 저장품 먼저 (정리본 [5])
     · 저장품 전산재고(s4)는 실재고(s2)와 같은 이름·단가 줄에 같은 출고 수량
     · map[조사품목id] = { row: 수불서 줄 id (0 = 안 넣음), mul: 배수 } — 한 번 고르면 다음 달에도 그대로 */
  const INV_KEYS = ['s1', 's2'];
  function invRows(book) {
    const out = [];
    for (const key of INV_KEYS) {
      const sh = book.sheets.find(s => s.key === key); if (!sh) continue;
      sh.sections.forEach(sec => sec.rows.forEach((row, i) => {
        if (row.kind !== 'item') return;
        const name = itemName(sec, i); if (!name) return;
        out.push({ key, row, name, norm: normName(name) });
      }));
    }
    return out;
  }
  const SHEET_LAB = { s1: '소모품', s2: '저장품', s4: '저장품 전산' };
  function invLabel(x) { return `[${SHEET_LAB[x.key]}] ${x.name} · ${Math.round(n(x.row.price)).toLocaleString('en-US')}원`; }
  function invGuess(all, name) {
    let best = null, bs = 0;
    for (const x of all) { const s = sim(x.name, name); if (s > bs + 1e-9) { bs = s; best = x; } }
    return bs >= 0.75 ? best.row.id : 0;
  }
  function invSuggest(all, name, k) {
    return all.map(x => ({ x, s: sim(x.name, name) })).filter(o => o.s > 0.3).sort((a, b) => b.s - a.s).slice(0, k || 6).map(o => o.x);
  }
  // 박스로 센 품목이면 수불서 단위의 'BOX=4EA' 같은 글자에서 배수를 읽음
  function invMulGuess(invUnit, rowUnit) {
    if (!/박스|box/i.test(invUnit || '')) return 1;
    const m = String(rowUnit || '').match(/box\s*=\s*(\d[\d,]*)/i) || String(rowUnit || '').match(/1\s*box\s*(\d[\d,]*)/i);
    return m ? +m[1].replace(/,/g, '') : 1;
  }
  const gNorm = x => x.norm.replace(/리조트/g, '');
  // 조사 품목 → 수불서 줄 묶음: 고른 줄(map.rows)이 있으면 그것, 없으면 가장 비슷한 줄과 이름이 같은 줄 전부
  function invTarget(all, it, m) {
    if (m && Array.isArray(m.rows)) {
      // 고른 뒤 새로 생긴 줄(구매 입고 반영으로 넣은 新 단가 줄 등, id > upto)은 고른 줄과 이름이 같으면 자동으로 같이 계산
      const picked = all.filter(x => m.rows.includes(x.row.id)), names = new Set(picked.map(gNorm));
      return picked.concat(all.filter(x => !m.rows.includes(x.row.id) && x.row.id > (m.upto || Infinity) && names.has(gNorm(x))));
    }
    const id = invGuess(all, it.name); if (!id) return [];
    const main = all.find(x => x.row.id === id); return all.filter(x => gNorm(x) === gNorm(main));
  }
  function invPlan(book, invItems, qty, map) {
    compute(book);
    map = map || {};
    const all = invRows(book);
    const s4 = book.sheets.find(s => s.key === 's4'), s4rows = [];
    if (s4) s4.sections.forEach(sec => sec.rows.forEach((row, i) => { if (row.kind === 'item') { const nm = itemName(sec, i); if (nm) s4rows.push({ key: 's4', row, name: nm, norm: normName(nm) }); } }));
    const groups = new Map(), skipped = [];
    for (const it of invItems) {
      if (qty[it.id] === undefined || qty[it.id] === null) continue;
      const m = map[it.id] || {}, guessed = !Array.isArray(m.rows);
      const rows = invTarget(all, it, m);
      if (!rows.length) { skipped.push({ inv: it, qty: qty[it.id], rows: [], mul: m.mul || 1, guessed }); continue; }
      const mul = m.mul || invMulGuess(it.unit, rows[0].row.unit);
      const gk = rows.map(x => x.row.id).sort((a, b) => a - b).join(',');
      if (!groups.has(gk)) groups.set(gk, { rows, invs: [], stock: 0 });
      const g = groups.get(gk);
      g.invs.push({ inv: it, qty: qty[it.id], mul, rows: rows.map(x => x.row.id), guessed, unitCheck: !m.mul && /박스|box|롤/i.test(it.unit || '') && mul === 1 });
      g.stock += n(qty[it.id]) * mul;
    }
    const plan = [];
    for (const g of groups.values()) {
      const avail = r => n(r.row.v[0]) + n(r.row.v[2]);
      const total = g.rows.reduce((s, r) => s + avail(r), 0);
      let left = total - g.stock;
      const warn = [];
      if (left < 0) { warn.push(`조사 수량(${g.stock})이 전월+입고(${total})보다 많아요 — 출고 0으로 넣음`); left = 0; }
      if (g.invs.length > 1) warn.push('조사 품목 ' + g.invs.length + '개를 합쳐 계산');
      g.invs.filter(x => x.unitCheck).forEach(x => warn.push(`'${x.inv.name}' ${x.inv.unit} 단위로 셌어요 — 수불서 단위와 다르면 배수(×)를 넣어 주세요`));
      const order = g.rows.slice().sort((a, b) => ((n(b.row.v[0]) > 0) - (n(a.row.v[0]) > 0)) || ((a.key === 's2' ? 0 : 1) - (b.key === 's2' ? 0 : 1)));
      const ch = [];
      for (const r of order) {
        const out = Math.min(avail(r), left); left -= out;
        ch.push({ key: r.key, id: r.row.id, label: invLabel(r), old: r.row.v[4], now: out });
        if (r.key === 's2') {
          const tw = s4rows.find(x => x.norm === r.norm && Math.abs(n(x.row.price) - n(r.row.price)) < 0.5);
          if (tw) ch.push({ key: 's4', id: tw.row.id, label: invLabel(tw), old: tw.row.v[4], now: out });
          else if (out) warn.push(`저장품 전산재고에 '${r.name}' 같은 줄이 없어요`);
        }
      }
      // 지난달 출고와 비교 (새로 만들 때 남긴 prevOut) — 3배 이상 / 3분의 1 이하면 표시
      const outNow = total - g.stock < 0 ? 0 : total - g.stock;
      const prev = g.rows.reduce((s, r) => { const sh = book.sheets.find(x => x.key === r.key); return s + n(sh && sh.prevOut && sh.prevOut[r.row.id]); }, 0);
      const hasPrev = g.rows.some(r => { const sh = book.sheets.find(x => x.key === r.key); return sh && sh.prevOut; });
      let odd = '';
      if (hasPrev && Math.abs(outNow - prev) >= 10 && (prev > 0 ? (outNow >= prev * 3 || outNow * 3 <= prev) : outNow >= 30))
        odd = `지난달 출고 ${Math.round(prev).toLocaleString('en-US')} → 이번 ${Math.round(outNow).toLocaleString('en-US')} — 단위(박스↔낱개) · 숫자 확인`;
      if (total - g.stock < 0) odd = odd || '현재고가 전월+입고보다 많아요';
      plan.push({ invs: g.invs, stock: g.stock, total, out: outNow, prev: hasPrev ? prev : null, odd, changes: ch, warn });
    }
    return { plan, skipped, rows: all };
  }
  function invApply(book, plan) {
    let cnt = 0;
    for (const p of plan) for (const c of p.changes) {
      const sh = book.sheets.find(s => s.key === c.key); const f = sh && findRow(sh, c.id); if (!f) continue;
      f.row.v[4] = c.now; f.row.cL = true; cnt++;
    }
    compute(book);
    return cnt;
  }

  /* ---------- 저장품관리(객실) 채우기 (2026-12-11, 정리본 [6]) ----------
     소모품 · 저장품 출고분 = 객실 투입 = 저장품관리 입고, 같은 수량을 출고(폐기 · 로스)로 → 입고 = 출고
     실재고(s3) ← 소모품(s1) + 저장품 실재고(s2) 출고 / 전산재고(s5) ← 소모품(s1) + 저장품 전산재고(s4) 출고
     짝: 같은 단가 줄 중 이름이 가장 비슷한 줄. 소모품 출고는 '(소모품)' 표시 줄, 저장품 출고는 표시 없는 줄을 먼저 */
  function sheetItems(book, key) {
    const sh = book.sheets.find(s => s.key === key), o = []; if (!sh) return o;
    sh.sections.forEach(sec => sec.rows.forEach((row, i) => { if (row.kind === 'item') o.push({ key, row, name: itemName(sec, i) || '' }); }));
    return o;
  }
  function mgmtPlan(book) {
    compute(book);
    const res = [];
    for (const [dst, srcs] of [['s3', ['s1', 's2']], ['s5', ['s1', 's4']]]) {
      const D = sheetItems(book, dst), want = new Map(), miss = [];
      for (const sk of srcs) for (const x of sheetItems(book, sk)) {
        const out = n(x.row.c[4]); if (!out) continue;
        const same = D.filter(d => Math.abs(n(d.row.price) - n(x.row.price)) < 0.5);
        let best = null, bs = -1;
        for (const d of same) {
          const tag = /소모/.test(d.name), sc = sim(d.name, x.name) + ((sk === 's1') === tag ? 0.3 : 0);
          if (sc > bs) { bs = sc; best = d; }
        }
        if (!best || sim(best.name, x.name) < 0.15) { miss.push({ src: x, out }); continue; }
        const w = want.get(best.row.id) || { d: best, qty: 0, from: [] };
        w.qty += out; w.from.push(`${SHEET_LAB[sk] || sk} ${x.name} ${out}`); want.set(best.row.id, w);
      }
      const changes = [];
      for (const d of D) {
        const w = want.get(d.row.id), now = w ? w.qty : null, oldI = d.row.v[2], oldO = d.row.v[4];
        if (!w && !n(oldI) && !n(oldO)) continue;
        if (w && n(oldI) === now && n(oldO) === now) continue;
        changes.push({ key: dst, id: d.row.id, name: d.name, price: d.row.price, oldI, oldO, now, from: w ? w.from : [], stray: !w });
      }
      res.push({ key: dst, changes, miss });
    }
    return res;
  }
  function mgmtApply(book, list) {
    let c = 0;
    for (const x of list) {
      const sh = book.sheets.find(s => s.key === x.key), f = sh && findRow(sh, x.id); if (!f) continue;
      f.row.v[2] = x.now; f.row.v[4] = x.now; f.row.cI = f.row.cK = f.row.cL = true; c++;
    }
    compute(book); return c;
  }

  const api = { compute, computeSheet, layout, display, isCalc, rollover, exportXlsx, totalRow, candidates, findRow, insertAfter, sim, itemName, VLAB, COLS, invPlan, invApply, invSuggest, invTarget, mgmtPlan, mgmtApply, invLabel, invMulGuess };
  if (typeof module !== 'undefined') module.exports = api; else root.Subul = api;
})(typeof window !== 'undefined' ? window : globalThis);
