/* 📎 첨부 서류 (어메니티 · 구매신청서 · 생수 · 냉장고TV · 폐기린넨) — 2026-12-09 부소장 Claude
   서식 틀(att/*.json) + 입력값(vals) → 계산 · 화면 표 · 엑셀(ExcelJS) 만들기 · 엑셀 읽어 값 바꾸기
   틀의 칸: { v: 값 또는 '=식', s: 서식번호, e: 'n'|'t'|'s'(고칠 수 있는 칸), o: 고르기 목록, cm: 값에 따라 색, mk: 빨간 테두리 표시 가능, k: 처음부터 표시 } */
(function () {
  const colNum = c => { let n = 0; for (const ch of c) n = n * 26 + ch.charCodeAt(0) - 64; return n; };
  const colName = n => { let s = ''; while (n) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = (n - 1 - r) / 26; } return s; };
  const split = a => { const m = /^([A-Z]+)(\d+)$/.exec(a); return [colNum(m[1]), +m[2]]; };
  // 12/16: 화면에서만 쓰는 열 (틀의 sheet.scr = 열 번호 목록, 구매신청서 '입고 확인') — 엑셀 받기 · 올리기 · 인쇄에서 뺌
  const isScr = (s, a) => !!(s.scr && s.scr.includes(split(a)[0]));
  const addr = (c, r) => colName(c) + r;

  /* ---------- 식 → JS ---------- */
  const DIV = { err: '#DIV/0!' }, VAL = { err: '#VALUE!' };
  function compile(f, sheet) {
    const src = f.slice(1); let i = 0, out = '';
    const ref = () => {
      let sh = sheet;
      const m = /^(?:'([^']+)'|([A-Za-z0-9가-힣_]+))!/.exec(src.slice(i));
      if (m && src[i + m[0].length - 1] === '!') { sh = m[1] || m[2]; i += m[0].length; }
      const a = /^\$?([A-Z]+)\$?(\d+)/.exec(src.slice(i)); if (!a) return null; i += a[0].length;
      const A1 = a[1] + a[2];
      if (src[i] === ':') { const b = /^:\$?([A-Z]+)\$?(\d+)/.exec(src.slice(i)); i += b[0].length; return `G(${JSON.stringify(sh)},${JSON.stringify(A1)},${JSON.stringify(b[1] + b[2])})`; }
      return `R(${JSON.stringify(sh)},${JSON.stringify(A1)})`;
    };
    while (i < src.length) {
      const ch = src[i];
      if (ch === '"') { const j = src.indexOf('"', i + 1); out += JSON.stringify(src.slice(i + 1, j)); i = j + 1; continue; }
      if (/[0-9.]/.test(ch)) { const m = /^[0-9.]+/.exec(src.slice(i)); out += m[0]; i += m[0].length; continue; }
      if (ch === "'" || /[A-Z$]/.test(ch) || /[가-힣]/.test(ch)) {
        const fn = /^([A-Z]+)\(/.exec(src.slice(i));
        if (fn && !/^[A-Z]+\d/.test(src.slice(i))) { out += 'F.' + fn[1] + '('; i += fn[0].length; continue; }
        const r = ref(); if (r) { out += r; continue; }
      }
      // 12/16: 비교 (>= <= <> > < =) — IF 안에서 씀 (린넨 재고조사)
      const cmp = /^(>=|<=|<>|>|<|=)/.exec(src.slice(i));
      if (cmp) { out += { '>=': '>=', '<=': '<=', '<>': '!=', '>': '>', '<': '<', '=': '==' }[cmp[1]]; i += cmp[1].length; continue; }
      if ('+-*/(),'.includes(ch)) { out += ch; i++; continue; }
      if (ch === ' ') { i++; continue; }
      throw new Error('식을 못 읽음: ' + f);
    }
    return out;
  }
  function Book(tpl, vals, marks, fills) {
    this.tpl = tpl; this.vals = vals || {}; this.marks = marks || {}; this.fills = fills || {}; this.cache = {}; this.fns = {};   // fills = 손으로 칠한 칸 색 {시트: {칸: '#RRGGBB'}}
    this.sh = {}; tpl.sheets.forEach(s => { this.sh[s.name] = s; });
  }
  Book.prototype.raw = function (sheet, a) {
    const s = this.sh[sheet]; if (!s) return null; const c = s.cells[a];
    const v = this.vals[sheet] && a in this.vals[sheet] ? this.vals[sheet][a] : (c ? c.v : undefined);
    return v === undefined ? null : v;
  };
  Book.prototype.get = function (sheet, a) {
    const key = sheet + '!' + a; if (key in this.cache) return this.cache[key];
    const v = this.raw(sheet, a);
    if (typeof v === 'string' && v[0] === '=') {
      // 12/16: 칸 하나만 가리키는 식(='데이터입력'!M1)은 글자도 그대로 보여 줌
      const one = /^=(?:'([^']+)'!|([A-Za-z0-9가-힣_]+)!)?\$?([A-Z]+)\$?(\d+)$/.exec(v);
      if (one) { this.cache[key] = 0; const r = this.get(one[1] || one[2] || sheet, one[3] + one[4]); this.cache[key] = r; return r; }
      this.cache[key] = 0;   // 돌고 도는 식 막기
      let fn = this.fns[key];
      if (!fn) {
        const body = compile(v, sheet);
        fn = this.fns[key] = new Function('R', 'G', 'F', 'return (' + body + ');');
      }
      let r;
      try { r = fn(this.R, this.G, FN); if (typeof r === 'number' && !isFinite(r)) r = DIV.err; }
      catch (e) { r = e && e.err ? e.err : '#VALUE!'; }
      this.cache[key] = r; return r;
    }
    return v;
  };
  Book.prototype.reset = function () { this.cache = {}; };
  Book.prototype.bind = function () {
    const self = this;
    this.R = (s, a) => { const v = self.get(s, a); if (typeof v === 'string' && v[0] === '#') throw { err: v }; return N(v); };
    this.G = (s, a, b) => { const [c1, r1] = split(a), [c2, r2] = split(b); const out = []; for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) out.push(self.get(s, addr(c, r))); return out; };
    return this;
  };
  function N(x) { if (x === null || x === undefined || x === '') return 0; if (typeof x === 'number') return x; const n = Number(x); if (isNaN(n)) throw VAL; return n; }
  const FN = {
    SUM: (...a) => a.flat().reduce((t, x) => t + (typeof x === 'number' ? x : 0), 0),
    // 12/16: 엑셀처럼 * ? 를 쓰면 '들어 있는' 글자로 셈 (대여물품 '*지원팀*'), 대소문자 무시
    COUNTIF: (arr, crit) => {
      const c = String(crit);
      if (!/[*?]/.test(c)) return arr.filter(x => String(x ?? '') === c).length;
      const re = new RegExp('^' + c.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[\\s\\S]*').replace(/\?/g, '.') + '$', 'i');
      return arr.filter(x => x !== null && x !== undefined && x !== '' && re.test(String(x))).length;
    },
    COUNTA: (...a) => a.flat().filter(x => x !== null && x !== undefined && x !== '').length,
    // 12/16 린넨 재고조사: IF · MIN · MAX · ROUND, COUNTIF 의 ">0" 같은 비교 조건
    IF: (c, a, b) => (c ? a : (b === undefined ? false : b)),
    MIN: (...a) => { const n = a.flat().filter(x => typeof x === 'number'); return n.length ? Math.min(...n) : 0; },
    MAX: (...a) => { const n = a.flat().filter(x => typeof x === 'number'); return n.length ? Math.max(...n) : 0; },
    ROUND: (x, d) => { const k = Math.pow(10, d || 0); return Math.round(x * k) / k; },
  };
  const COUNTIF0 = FN.COUNTIF;
  FN.COUNTIF = (arr, crit) => {
    const m = /^(>=|<=|<>|>|<)(-?[0-9.]+)$/.exec(String(crit));
    if (!m) return COUNTIF0(arr, crit);
    const t = +m[2], op = m[1];
    return arr.filter(x => typeof x === 'number' && (op === '>=' ? x >= t : op === '<=' ? x <= t : op === '>' ? x > t : op === '<' ? x < t : x !== t)).length;
  };

  /* ---------- 숫자 모양 ---------- */
  function fmtNum(v, nf) {
    if (v === null || v === undefined || v === '') return '';
    if (typeof v === 'string') return v;
    if (!nf || nf === 'General') return Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100);
    const secs = []; let cur = '', q = false;
    for (const ch of nf) { if (ch === '"') q = !q; if (ch === ';' && !q) { secs.push(cur); cur = ''; } else cur += ch; }
    secs.push(cur);
    let sec = secs[0], x = v, sign = '';
    if (v < 0) { if (secs[1] !== undefined) { sec = secs[1]; x = -v; } else { sign = '-'; x = -v; } }
    else if (v === 0 && secs[2] !== undefined) sec = secs[2];
    if (sec === '') return '';
    let used = false;
    const out = sec.replace(/"([^"]*)"|([#0,]+(?:\.0+)?)/g, (m, lit, pat) => {
      if (lit !== undefined) return lit;
      if (used) return ''; used = true;
      const dec = (pat.split('.')[1] || '').length;
      const [ip, dp] = x.toFixed(dec).split('.');
      return (pat.includes(',') ? ip.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : ip) + (dp ? '.' + dp : '');
    });
    return sign + out;
  }

  /* ---------- 화면 표 ---------- */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function css(st, extra) {
    const o = [];
    if (st.f) o.push('background:' + st.f);
    if (st.fc) o.push('color:' + st.fc);
    if (st.b) o.push('font-weight:800');
    if (st.sz) o.push('font-size:' + Math.max(10, st.sz * 1.25).toFixed(1) + 'px');
    if (st.ha) o.push('text-align:' + st.ha);
    if (st.va) o.push('vertical-align:' + st.va);
    if (st.w) o.push('white-space:pre-line');
    const bw = x => { const [k, c] = x.split('#'); return `${k === 'medium' ? 2 : k === 'thick' ? 3 : 1}px solid ${c ? '#' + c : '#000'}`; };
    for (const [k, n] of [['bt', 'top'], ['bb', 'bottom'], ['bl', 'left'], ['br', 'right']]) if (st[k]) o.push(`border-${n}:${bw(st[k])}`);
    if (st.dg) o.push('background-image:linear-gradient(to top right,transparent calc(50% - .6px),#000 50%,transparent calc(50% + .6px)),linear-gradient(to bottom right,transparent calc(50% - .6px),#000 50%,transparent calc(50% + .6px))');
    if (extra) o.push(extra);
    return o.join(';');
  }
  // 12/11 부소장: 칸 합치기 · 나누기 — bk.mg[시트] 가 있으면 틀의 병합 대신 그 목록을 씀 (저장 json 의 g)
  function mergesOf(bk, s) { return bk && bk.mg && Array.isArray(bk.mg[s.name]) ? bk.mg[s.name] : s.merges; }
  const rangeOf = m => { const [a, b] = m.split(':'); const [c1, r1] = split(a), [c2, r2] = split(b || a); return [Math.min(c1, c2), Math.min(r1, r2), Math.max(c1, c2), Math.max(r1, r2)]; };
  const hits = (p, q) => p[0] <= q[2] && q[0] <= p[2] && p[1] <= q[3] && q[1] <= p[3];
  // 고른 범위(a1:a2)를 합침 — 걸친 병합은 먼저 풀고, 걸친 병합까지 넓혀서 합침
  function mergeRange(bk, sheet, a1, a2) {
    const s = bk.sh[sheet]; let R = rangeOf(a1 + ':' + a2), list = mergesOf(bk, s).slice(), grew = true;
    while (grew) { grew = false; for (const m of list) { const q = rangeOf(m); if (hits(R, q) && !(q[0] >= R[0] && q[1] >= R[1] && q[2] <= R[2] && q[3] <= R[3])) { R = [Math.min(R[0], q[0]), Math.min(R[1], q[1]), Math.max(R[2], q[2]), Math.max(R[3], q[3])]; grew = true; } } }
    if (R[0] === R[2] && R[1] === R[3]) return null;
    list = list.filter(m => !hits(R, rangeOf(m))).concat([addr(R[0], R[1]) + ':' + addr(R[2], R[3])]);
    (bk.mg = bk.mg || {})[sheet] = list; return addr(R[0], R[1]) + ':' + addr(R[2], R[3]);
  }
  // 고른 범위에 걸친 병합을 모두 나눔 → 나눈 병합 수
  function splitRange(bk, sheet, a1, a2) {
    const s = bk.sh[sheet], R = rangeOf(a1 + ':' + a2), list = mergesOf(bk, s), keep = list.filter(m => !hits(R, rangeOf(m)));
    if (keep.length === list.length) return 0;
    (bk.mg = bk.mg || {})[sheet] = keep; return list.length - keep.length;
  }
  // 그 칸이 들어 있는 병합 범위 (없으면 null)
  function mergeAt(bk, sheet, a) { const s = bk.sh[sheet], p = rangeOf(a); return mergesOf(bk, s).find(m => hits(p, rangeOf(m))) || null; }
  function mergeMap(s, bk) {
    const top = {}, hid = new Set();
    for (const m of mergesOf(bk, s)) {
      const [a, b] = m.split(':'); const [c1, r1] = split(a), [c2, r2] = split(b);
      top[a] = [c2 - c1 + 1, r2 - r1 + 1];
      for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) if (r !== r1 || c !== c1) hid.add(addr(c, r));
    }
    return { top, hid };
  }
  function show(bk, sheet, a, cell) {
    const v = bk.get(sheet, a); const st = cell && cell.s ? bk.tpl.styles[cell.s] : {};
    if (typeof v === 'string' && v[0] === '#') return v;
    return fmtNum(v, st.nf);
  }
  function renderSheet(bk, sheetName, opt) {
    const s = bk.sh[sheetName]; bk.reset();
    // 12/28: opt.panel = { a: 왼쪽 위 칸, c2, r2, html } — 화면에만 얹는 칸 (교체 이력). 틀의 칸이 아니라서 엑셀 받기 · 올리기에는 없음
    const P = opt && opt.panel, pr = P ? rangeOf(P.a + ':' + addr(P.c2, P.r2)) : null, inP = (c, r) => pr && c >= pr[0] && c <= pr[2] && r >= pr[1] && r <= pr[3], cols = P ? Math.max(s.cols, P.c2) : s.cols;
    const mm = mergeMap(s, bk); const W = c => Math.round(((s.w[c] || 8.43) * 7 + 5) * (opt && opt.zoom || 1.15));
    let h = `<table class="att" data-sheet="${esc(s.name)}"><colgroup>`;
    for (let c = 1; c <= cols; c++) h += `<col${s.scr && s.scr.includes(c) ? ' class="scr"' : ''} style="width:${W(c)}px">`;
    h += '</colgroup>';
    for (let r = 1; r <= s.rows; r++) {
      const ht = s.h[r] ? Math.round(s.h[r] * 1.33 * 1.1) : 22;
      h += `<tr style="height:${ht}px">`;
      for (let c = 1; c <= cols; c++) {
        const a = addr(c, r);
        if (inP(c, r)) { if (a === P.a) h += `<td class="rlogtd" colspan="${pr[2] - pr[0] + 1}" rowspan="${pr[3] - pr[1] + 1}">${P.html}</td>`; continue; }
        if (mm.hid.has(a)) continue;
        const cell = s.cells[a]; const sp = mm.top[a];
        const span = sp ? `${sp[0] > 1 ? ` colspan="${sp[0]}"` : ''}${sp[1] > 1 ? ` rowspan="${sp[1]}"` : ''}` : '';
        if (!cell) { h += `<td${span}></td>`; continue; }
        let st = cell.s ? bk.tpl.styles[cell.s] : {};
        if (sp) {   // 병합 칸: 오른쪽 · 아래 선은 끝 칸의 것
          const sty = x => (x && x.s ? bk.tpl.styles[x.s] : {});
          const rt = sty(s.cells[addr(c + sp[0] - 1, r)]), bt = sty(s.cells[addr(c, r + sp[1] - 1)]);
          st = Object.assign({}, st, { br: rt.br, bb: bt.bb });
        }
        let extra = '';
        const v = bk.get(s.name, a);
        if (cell.cm && s.cmap && s.cmap[v]) { const cm = s.cmap[v]; extra += `;background:${cm.f}` + (cm.fc ? `;color:${cm.fc}` : ''); }
        const mk = cell.mk && isMarked(bk, s.name, a, cell);
        if (mk) extra += ';box-shadow:inset 0 0 0 3px #e00000';
        const uf = fillOf(bk, s.name, a); if (uf) extra += `;background:${uf}`;
        const ov = typeof cell.v === 'string' && cell.v[0] === '=' && bk.vals[s.name] && a in bk.vals[s.name];
        const scr = isScr(s, a); const cls = cell.e || ov || scr ? ` class="${[cell.e ? 'e' : '', ov ? 'ov' : '', scr ? 'scr' : ''].join(' ').trim()}"` : '';
        h += `<td${span}${cls} data-a="${a}" style="${css(st, extra)}">${esc(show(bk, s.name, a, cell))}</td>`;
      }
      h += '</tr>';
    }
    return h + '</table>';
  }
  function fillOf(bk, sheet, a) { const f = bk.fills && bk.fills[sheet]; return f && f[a] ? f[a] : null; }
  function setFill(bk, sheet, a, color) {
    bk.fills = bk.fills || {};
    if (color) (bk.fills[sheet] = bk.fills[sheet] || {})[a] = color;
    else if (bk.fills[sheet]) { delete bk.fills[sheet][a]; if (!Object.keys(bk.fills[sheet]).length) delete bk.fills[sheet]; }
  }
  function isMarked(bk, sheet, a, cell) {
    const m = bk.marks[sheet]; if (m && a in m) return !!m[a];
    return !!(cell && cell.k);
  }

  /* ---------- 엑셀 만들기 ---------- */
  const argb = h => 'FF' + h.replace('#', '').toUpperCase();
  async function exportXlsx(ExcelJS, bk) {
    bk.reset();
    const wb = new ExcelJS.Workbook(); wb.creator = '객실/사우나 수불서';
    for (const s of bk.tpl.sheets) {
      const ws = wb.addWorksheet(s.name, { pageSetup: { paperSize: 9, orientation: s.orient || 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: s.fit === 1 ? 1 : 0, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 } } });
      for (let c = 1; c <= s.cols; c++) if (!(s.scr && s.scr.includes(c))) ws.getColumn(c).width = s.w[c] || 8.43;
      for (const [r, ht] of Object.entries(s.h)) ws.getRow(+r).height = ht;
      for (const [a, cell] of Object.entries(s.cells)) {
        if (isScr(s, a)) continue;
        const xc = ws.getCell(a); const raw = bk.raw(s.name, a); const val = bk.get(s.name, a);
        if (typeof raw === 'string' && raw[0] === '=') {
          const res = typeof val === 'string' && val[0] === '#' ? { error: val } : (val ?? 0);
          xc.value = { formula: raw.slice(1), result: res };
        } else if (raw !== null && raw !== undefined && raw !== '') xc.value = raw;
        const st = cell.s ? bk.tpl.styles[cell.s] : {};
        let fill = st.f;
        if (cell.cm && s.cmap && s.cmap[val]) fill = s.cmap[val].f;
        fill = fillOf(bk, s.name, a) || fill;
        const fc = cell.cm && s.cmap && s.cmap[val] && s.cmap[val].fc ? s.cmap[val].fc : st.fc;
        if (fill) xc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(fill) } };
        xc.font = { name: '맑은 고딕', size: st.sz || 10, bold: !!st.b, color: fc ? { argb: argb(fc) } : undefined };
        xc.alignment = { horizontal: st.ha, vertical: st.va || 'middle', wrapText: !!st.w };
        if (st.nf) xc.numFmt = st.nf;
        const mk = cell.mk && isMarked(bk, s.name, a, cell);
        if (mk) { const b = { style: 'medium', color: { argb: 'FFFF0000' } }; xc.border = { top: b, left: b, bottom: b, right: b }; }
        else {
          const bx = x => { if (!x) return undefined; const [k, c] = x.split('#'); return { style: k, color: { argb: c ? argb(c) : 'FF000000' } }; };
          const bo = { top: bx(st.bt), bottom: bx(st.bb), left: bx(st.bl), right: bx(st.br) };
          if (st.dg) bo.diagonal = { up: true, down: true, style: 'thin', color: { argb: 'FF000000' } };
          if (bo.top || bo.bottom || bo.left || bo.right || bo.diagonal) xc.border = bo;
        }
      }
      for (const m of mergesOf(bk, s)) ws.mergeCells(m);
    }
    return wb.xlsx.writeBuffer();
  }

  /* ---------- 엑셀 읽어 값 바꾸기 ---------- */
  // 같은 이름 시트(없으면 같은 순서)의 같은 칸에서 고칠 수 있는 칸 값만 가져옴
  async function importXlsx(ExcelJS, bk, buf) {
    const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf);
    const partial = !!wb.getWorksheet('_사진읽기');   // Claude 「수불서 사진 읽기」 파일: 값 있는 칸만
    const names = wb.worksheets.map(w => w.name).filter(n => n !== '_사진읽기'); let changed = 0, sheets = 0; const miss = [];
    bk.tpl.sheets.forEach((s, i) => {
      const ws = wb.getWorksheet(s.name) || (names.length === bk.tpl.sheets.length ? wb.worksheets[i] : null);
      if (!ws) { if (!partial) miss.push(s.name); return; }
      sheets++;
      for (const [a, cell] of Object.entries(s.cells)) {
        if (!cell.e || isScr(s, a)) continue;
        let v = ws.getCell(a).value;
        if (v && typeof v === 'object') v = 'result' in v ? v.result : v.richText ? v.richText.map(t => t.text).join('') : v.text ?? null;
        if (v instanceof Date) v = v.toISOString().slice(0, 10);
        if (v === undefined || v === '') v = null;
        if (partial && v === null) continue;
        if (cell.e === 'n' && typeof v === 'string') { const n = Number(v.replace(/,/g, '')); v = v.trim() === '' || v.trim() === '-' ? null : (isNaN(n) ? v : n); }
        const before = bk.raw(s.name, a);
        if ((before ?? null) !== (v ?? null)) { setVal(bk, s.name, a, v); changed++; }
        if (cell.mk && !partial) {
          const b = ws.getCell(a).border; const red = b && b.top && b.top.color && /FF0000$/i.test(b.top.color.argb || '');
          if (!!red !== isMarked(bk, s.name, a, cell)) { (bk.marks[s.name] = bk.marks[s.name] || {})[a] = !!red; changed++; }
        }
      }
    });
    bk.reset();
    return { changed, sheets, miss };
  }
  function setVal(bk, sheet, a, v) { (bk.vals[sheet] = bk.vals[sheet] || {})[a] = v; bk.reset(); }
  function unset(bk, sheet, a) { if (bk.vals[sheet]) delete bk.vals[sheet][a]; bk.reset(); }

  // 다음 달 새로 만들기 (틀의 roll): 합계 금액을 메모로 · 당월재고 → 전월이월 · 입고/출고 비우기 · 제목의 'YY년 M월' 다음 달로
  function rollover(bk) {
    const R = bk.tpl.roll; if (!R) return null; bk.reset();
    const num = v => (typeof v === 'number' ? v : null);
    const memo = (R.memo || []).map(([s, f, t]) => [s, t, num(bk.get(s, f))]);
    const copy = (R.copy || []).map(([s, f, t]) => [s, t, num(bk.get(s, f))]);
    let title = null;
    if (R.title) {
      const [ts, ta] = R.title; const t = String(bk.raw(ts, ta) ?? '');
      title = t.replace(/(\d+)년 (\d+)월/, (m, y, mo) => { y = +y; mo = +mo + 1; if (mo > 12) { mo = 1; y++; } return `${y}년 ${mo}월`; });
      setVal(bk, ts, ta, title);
    }
    for (const [s, a, v] of memo) setVal(bk, s, a, v);
    for (const [s, a, v] of copy) setVal(bk, s, a, v === 0 ? null : v);
    for (const [s, a, v] of R.clear || []) setVal(bk, s, a, v);
    bk.reset();
    return { title };
  }
  function monthOf(bk) { const R = bk.tpl.roll; if (!R || !R.title) return null; const m = /(\d+)년 (\d+)월/.exec(String(bk.raw(R.title[0], R.title[1]) ?? '')); return m ? `${m[1]}년 ${m[2]}월` : null; }

  // 저장용: 틀과 다른 값만
  function diff(bk) {
    const out = {};
    for (const s of bk.tpl.sheets) for (const [a, v] of Object.entries(bk.vals[s.name] || {})) {
      const c = s.cells[a]; const t = c && c.v !== undefined ? c.v : null;
      if ((v ?? null) !== t) (out[s.name] = out[s.name] || {})[a] = v;
    }
    return out;
  }

  window.SubulAtt = { mergesOf, mergeRange, splitRange, mergeAt, rangeOf, Book: (t, v, m, c) => new Book(t, v, m, c).bind(), fillOf, setFill, renderSheet, exportXlsx, importXlsx, setVal, diff, fmtNum, compile, split, addr, isMarked, rollover, monthOf, unset };
})();
