// 엑셀(.xlsx) 만들기 (2026-11-19) — 결산 문서용 작은 도구. 압축 없이 묶음 (엑셀 · 구글 시트 · 한셀 모두 열림)
// book([{ name, rows: [[{v, s}]], cols: [폭…], merge: ['A1:C1'], freeze: 머리줄 행 번호 }]) → Blob
// s(모양) = (결산 4종 11/27) hsat · hsun · z0 · z1 · nm0 · nm1 · w0 · w1 · tl · tn · tw · yel · kl · kv · kvw · grp · em0 · em1 · d0 · d1 · td2 · title2 · note · hl / title · sub · head · cell · cellb · num · won · wrap · in · out · carry · done · kpil · kpiv · sec · subr · foot · tot
// freezeCol: 왼쪽 고정 열 수 · rowH: 머리줄 아래 줄 높이 (11/27)
// f: 수식 (예 'COUNTIF(D7:AH7,"주")', = 없이) — v 는 미리 셈한 값 (12/1)
// heights: { 행번호(0부터): 높이 } — 합친 칸은 엑셀이 높이를 저절로 못 맞춰서 직접 줌
const ST = ['', 'title', 'sub', 'head', 'cell', 'cellb', 'num', 'won', 'wrap', 'in', 'out', 'carry', 'done', 'kpil', 'kpiv', 'sec', 'subr', 'foot', 'tot',
  // 11/27 결산 4종 (통일 디자인): 머리 주말 · 줄무늬 · 이름 · 금액 · 합계 줄 · 노란 붙여넣기 칸 · 가로 KPI · 소수 2자리 · 강조(합계 열)
  'hsat', 'hsun', 'z0', 'z1', 'nm0', 'nm1', 'w0', 'w1', 'tl', 'tn', 'tw', 'yel', 'kl', 'kv', 'grp', 'em0', 'em1', 'd0', 'd1', 'td2', 'title2', 'note', 'kvw', 'hl',
  // 11/29 📅 근태현황 (소장님 엑셀 조건부 서식 색): 날짜 · 토 · 일 · 칸(평일/주말) · 휴(0 → 「휴」) · 글자(연차 · 교육) · 입사 전 · 특근 +/−
  'kd', 'kdw', 'kdsat', 'kdsun', 'kn', 'knw', 'kh', 'khw', 'kt', 'ktw', 'ko', 'kp', 'km', 'k0',
  // 12/1 정비보조 출역현황 (10월 양식): 출근 칸(1 → 「출근」 · 시간 · 금액) 파랑 · 시간제/금액 노랑
  'pd', 'pv'];
let CRC = null;
function crc32(u8) {
  if (!CRC) { CRC = new Uint32Array(256); for (let n = 0; n < 256; n++) { let x = n; for (let k = 0; k < 8; k++) x = x & 1 ? 0xEDB88320 ^ (x >>> 1) : x >>> 1; CRC[n] = x >>> 0; } }
  let x = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) x = CRC[(x ^ u8[i]) & 255] ^ (x >>> 8); return (x ^ 0xFFFFFFFF) >>> 0;
}
function zip(files) {
  const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
  files.forEach(([name, text]) => {
    const raw = enc.encode(text), nm = enc.encode(name), crc = crc32(raw);
    const h = new Uint8Array(30 + nm.length), hv = new DataView(h.buffer);
    hv.setUint32(0, 0x04034b50, true); hv.setUint16(4, 20, true); hv.setUint16(6, 0x0800, true);
    hv.setUint32(14, crc, true); hv.setUint32(18, raw.length, true); hv.setUint32(22, raw.length, true); hv.setUint16(26, nm.length, true); h.set(nm, 30);
    const cd = new Uint8Array(46 + nm.length), cv = new DataView(cd.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true);
    cv.setUint32(16, crc, true); cv.setUint32(20, raw.length, true); cv.setUint32(24, raw.length, true); cv.setUint16(28, nm.length, true); cv.setUint32(42, off, true); cd.set(nm, 46);
    parts.push(h, raw); cen.push(cd); off += h.length + raw.length;
  });
  const cenLen = cen.reduce((s, x) => s + x.length, 0), end = new Uint8Array(22), ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true); ev.setUint32(12, cenLen, true); ev.setUint32(16, off, true);
  return new Blob(parts.concat(cen, [end]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
const x = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
export function col(i) { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
const FONT = 'Malgun Gothic';
const STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
  '<numFmts count="6"><numFmt numFmtId="169" formatCode="[=1]&quot;출근&quot;;[&lt;100]0.0#&quot;h&quot;;#,##0"/><numFmt numFmtId="167" formatCode="0;\-0;&quot;휴&quot;;@"/><numFmt numFmtId="168" formatCode="\+0;\-0;0"/><numFmt numFmtId="164" formatCode="#,##0"/><numFmt numFmtId="165" formatCode="0.00"/><numFmt numFmtId="166" formatCode="#,##0&quot;원&quot;"/></numFmts>' +
  '<fonts count="23"><font><sz val="10"/><name val="' + FONT + '"/></font><font><b/><sz val="16"/><color rgb="FF0E1E36"/><name val="' + FONT + '"/></font><font><sz val="9"/><color rgb="FF6B7280"/><name val="' + FONT + '"/></font>' +
  '<font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="' + FONT + '"/></font><font><b/><sz val="10"/><name val="' + FONT + '"/></font><font><b/><sz val="10"/><color rgb="FFB91C1C"/><name val="' + FONT + '"/></font><font><b/><sz val="10"/><color rgb="FF047857"/><name val="' + FONT + '"/></font>' +
  '<font><sz val="9"/><color rgb="FF4B5563"/><name val="' + FONT + '"/></font><font><b/><sz val="14"/><color rgb="FF111827"/><name val="' + FONT + '"/></font><font><b/><sz val="12"/><color rgb="FF0E1E36"/><name val="' + FONT + '"/></font><font><sz val="8.5"/><color rgb="FF6B7280"/><name val="' + FONT + '"/></font><font><b/><sz val="10"/><color rgb="FFBFD7FF"/><name val="' + FONT + '"/></font><font><b/><sz val="10"/><color rgb="FFFFC2C2"/><name val="' + FONT + '"/></font><font><b/><sz val="10"/><color rgb="FF10233F"/><name val="' + FONT + '"/></font><font><b/><sz val="18"/><color rgb="FF10233F"/><name val="' + FONT + '"/></font><font><b/><sz val="15"/><color rgb="FF10233F"/><name val="' + FONT + '"/></font><font><b/><sz val="10"/><color rgb="FF9A3412"/><name val="' + FONT + '"/></font><font><sz val="9"/><color rgb="FF475467"/><name val="' + FONT + '"/></font><font><sz val="10"/><color rgb="FF9AA7B4"/><name val="' + FONT + '"/></font><font><b/><sz val="10"/><color rgb="FF9C5A11"/><name val="' + FONT + '"/></font><font><b/><sz val="10"/><color rgb="FF1E6B47"/><name val="' + FONT + '"/></font><font><b/><sz val="10"/><color rgb="FFB3261E"/><name val="' + FONT + '"/></font><font><b/><sz val="10"/><color rgb="FF1D4ED8"/><name val="' + FONT + '"/></font></fonts>' +
  '<fills count="13"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0E1E36"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF7F9FC"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE6ECF5"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF4C2"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFDF0E6"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF3F6FB"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEEF2F8"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFDF2F2"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF4F6F8"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF0DA"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDCEBFA"/></patternFill></fill></fills>' +
  '<borders count="8"><border/><border><bottom style="thin"><color rgb="FFD6DCE5"/></bottom></border><border><bottom style="medium"><color rgb="FF0E1E36"/></bottom></border>' +
  '<border><left style="thick"><color rgb="FF0E1E36"/></left></border><border><left style="thin"><color rgb="FFD6DCE5"/></left><right style="thin"><color rgb="FFD6DCE5"/></right><top style="thin"><color rgb="FFD6DCE5"/></top><bottom style="thin"><color rgb="FFD6DCE5"/></bottom></border><border><left style="thin"><color rgb="FFDDE3EC"/></left><right style="thin"><color rgb="FFDDE3EC"/></right><top style="thin"><color rgb="FFDDE3EC"/></top><bottom style="thin"><color rgb="FFDDE3EC"/></bottom></border><border><left style="thin"><color rgb="FFDDE3EC"/></left><right style="thin"><color rgb="FFDDE3EC"/></right><top style="medium"><color rgb="FF10233F"/></top><bottom style="thin"><color rgb="FFDDE3EC"/></bottom></border><border><left style="thick"><color rgb="FFE8833A"/></left></border></borders>' +
  '<cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="59">' +
  '<xf/>' +
  '<xf fontId="1" borderId="2" applyFont="1" applyBorder="1"/>' +                                                                     // title
  '<xf fontId="2" applyFont="1"/>' +                                                                                                  // sub
  '<xf fontId="3" fillId="2" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' + // head
  '<xf borderId="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf>' +                                             // cell
  '<xf fontId="4" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf>' +                    // cellb
  '<xf borderId="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>' +          // num
  '<xf numFmtId="164" borderId="1" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf>' +        // won
  '<xf borderId="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +                                // wrap
  '<xf fontId="6" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>' + // in
  '<xf fontId="5" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>' + // out
  '<xf fontId="5" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +       // carry
  '<xf fontId="6" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>' + // done
  '<xf fontId="7" fillId="3" borderId="4" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="bottom" indent="1"/></xf>' +   // kpil
  '<xf fontId="8" fillId="3" borderId="4" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" indent="1"/></xf>' +   // kpiv
  '<xf fontId="9" borderId="3" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" indent="1"/></xf>' +                        // sec
  '<xf fontId="2" applyFont="1" applyAlignment="1"><alignment horizontal="right" vertical="bottom" wrapText="1"/></xf>' +                             // subr
  '<xf fontId="10" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +                                                   // foot
  '<xf fontId="4" numFmtId="164" borderId="2" applyFont="1" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="top"/></xf>' + // tot
  '<xf fontId="11" fillId="2" borderId="5" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf fontId="12" fillId="2" borderId="5" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf borderId="5" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf fillId="3" borderId="5" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf fontId="13" borderId="5" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" indent="1"/></xf><xf fontId="13" fillId="3" borderId="5" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" indent="1"/></xf><xf numFmtId="164" borderId="5" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf><xf numFmtId="164" fillId="3" borderId="5" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf><xf fontId="13" fillId="4" borderId="6" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" indent="1"/></xf><xf fontId="13" fillId="4" borderId="6" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf fontId="13" numFmtId="164" fillId="4" borderId="6" applyFont="1" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf><xf fillId="5" borderId="5" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf fontId="17" fillId="7" borderId="7" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="bottom" indent="1"/></xf><xf fontId="15" fillId="7" borderId="7" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf><xf fontId="13" fillId="8" borderId="5" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" indent="1"/></xf><xf fontId="16" fillId="6" borderId="5" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf fontId="16" numFmtId="164" fillId="6" borderId="5" applyFont="1" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf><xf numFmtId="165" borderId="5" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="165" fillId="3" borderId="5" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf fontId="13" numFmtId="165" fillId="4" borderId="6" applyFont="1" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf fontId="14" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf><xf fontId="17" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf fontId="15" numFmtId="166" fillId="7" borderId="7" applyFont="1" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf><xf fontId="3" fillId="2" borderId="5" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
  '<xf fontId="13" borderId="5" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf fontId="13" fillId="9" borderId="5" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf fontId="22" fillId="9" borderId="5" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf fontId="5" fillId="9" borderId="5" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf borderId="5" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf fillId="9" borderId="5" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="167" fontId="18" fillId="10" borderId="5" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="167" fontId="18" fillId="9" borderId="5" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf fontId="19" fillId="11" borderId="5" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf fontId="19" fillId="9" borderId="5" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf fillId="10" borderId="5" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="168" fontId="20" fillId="4" borderId="6" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="168" fontId="21" fillId="4" borderId="6" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="168" fontId="13" fillId="4" borderId="6" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
  '<xf numFmtId="169" fontId="13" fillId="12" borderId="5" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="169" fontId="13" fillId="5" borderId="5" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" shrinkToFit="1"/></xf></cellXfs></styleSheet>';
// 11/30 직접 모양 (정비보고서 격자 = 인쇄처럼): s 에 글자 대신 { b 굵게, sz 크기, c 글자색, bg 칸색, h 가로(center·left·right), v 세로, wrap, nf 숫자모양, bd 테두리 } 를 주면 그 모양을 새로 만듦
//   bd = { t, b, l, r } 각각 [굵기(thin·medium·thick·hair), 색] — 'all' 은 네 변 같은 선. 색은 '#RRGGBB'
let CUS = null;
const hx = c => 'FF' + String(c).replace('#', '').toUpperCase();
function cusIdx(o) {
  const k = JSON.stringify(o); let i = CUS.key.indexOf(k); if (i < 0) { i = CUS.key.length; CUS.key.push(k); CUS.list.push(o); }
  return ST.length + i;
}
function cusXml() {
  const L = CUS.list; if (!L.length) return STYLES;
  const font = o => '<font>' + (o.b ? '<b/>' : '') + (o.i ? '<i/>' : '') + '<sz val="' + (o.sz || 10) + '"/>' + (o.c ? '<color rgb="' + hx(o.c) + '"/>' : '') + '<name val="' + FONT + '"/></font>';
  const fill = o => '<fill><patternFill patternType="solid"><fgColor rgb="' + hx(o.bg) + '"/></patternFill></fill>';
  const side = (n, v) => v ? '<' + n + ' style="' + v[0] + '"><color rgb="' + hx(v[1] || '#BBBBBB') + '"/></' + n + '>' : '<' + n + '/>';
  const border = o => { const b = o.bd === 'all' ? { t: ['thin'], b: ['thin'], l: ['thin'], r: ['thin'] } : o.bd || {}; return '<border>' + side('left', b.l) + side('right', b.r) + side('top', b.t) + side('bottom', b.b) + '<diagonal/></border>'; };
  const nfs = [...new Set(L.map(o => o.nf).filter(Boolean))], nfId = f => 180 + nfs.indexOf(f);
  const cnt = (tag, s) => +s.match(new RegExp('<' + tag + ' count="(\\d+)"'))[1];
  let S = STYLES; const F0 = cnt('fonts', S), B0 = cnt('borders', S), I0 = cnt('fills', S);
  const xf = L.map((o, k) => '<xf numFmtId="' + (o.nf ? nfId(o.nf) : 0) + '" fontId="' + (F0 + k) + '" fillId="' + (o.bg ? I0 + k : 0) + '" borderId="' + (B0 + k) + '" applyFont="1" applyBorder="1"' + (o.bg ? ' applyFill="1"' : '') + (o.nf ? ' applyNumberFormat="1"' : '') + ' applyAlignment="1"><alignment' + (o.h ? ' horizontal="' + o.h + '"' : '') + ' vertical="' + (o.v || 'center') + '"' + (o.wrap ? ' wrapText="1"' : '') + (o.shrink ? ' shrinkToFit="1"' : '') + (o.ind ? ' indent="' + o.ind + '"' : '') + '/></xf>').join('');
  const rep = (tag, add, n) => { S = S.replace(new RegExp('<' + tag + ' count="\\d+">'), m => '<' + tag + ' count="' + (cnt(tag, S) + n) + '">').replace('</' + tag + '>', add + '</' + tag + '>'); };
  rep('fonts', L.map(font).join(''), L.length);
  rep('fills', L.map(o => o.bg ? fill(o) : '<fill><patternFill patternType="none"/></fill>').join(''), L.length);
  rep('borders', L.map(border).join(''), L.length);
  rep('cellXfs', xf, L.length);
  if (nfs.length) rep('numFmts', nfs.map(f => '<numFmt numFmtId="' + nfId(f) + '" formatCode="' + x(f) + '"/>').join(''), nfs.length);
  return S;
}
function sheetXml(sh) {
  const rows = sh.rows.map((row, ri) => {
    const cells = (row || []).map((c, ci) => {
      if (c == null) return '';
      const v = c.v, s = c.s && typeof c.s === 'object' ? cusIdx(c.s) : ST.indexOf(c.s || 'cell'), ref = col(ci) + (ri + 1), sa = s > 0 ? ' s="' + s + '"' : '';
      if (c.f) return '<c r="' + ref + '"' + sa + (typeof v === 'number' ? '' : ' t="str"') + '><f>' + x(c.f) + '</f>' + (v === '' || v == null ? '' : '<v>' + x(v) + '</v>') + '</c>';   // 12/1 수식 (f · v = 미리 셈한 값)
      if (v === '' || v == null) return sa ? '<c r="' + ref + '"' + sa + '/>' : '';
      if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '"' + sa + '><v>' + v + '</v></c>';
      return '<c r="' + ref + '"' + sa + ' t="inlineStr"><is><t xml:space="preserve">' + x(v) + '</t></is></c>';
    }).join('');
    const hv = sh.heights && sh.heights[ri];
    const ht = hv ? ' ht="' + hv + '" customHeight="1"' : sh.rowH && sh.freeze && ri >= sh.freeze && (row || []).length ? ' ht="' + sh.rowH + '" customHeight="1"' : ri === 0 ? ' ht="26" customHeight="1"' : (row || []).some(c => c && c.s === 'head') ? ' ht="22" customHeight="1"' : '';
    return '<row r="' + (ri + 1) + '"' + ht + '>' + cells + '</row>';
  }).join('');
  const cols = sh.cols ? '<cols>' + sh.cols.map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join('') + '</cols>' : '';
  const fc = sh.freezeCol || 0, pane = sh.freeze && fc ? '<pane xSplit="' + fc + '" ySplit="' + sh.freeze + '" topLeftCell="' + col(fc) + (sh.freeze + 1) + '" activePane="bottomRight" state="frozen"/>' : sh.freeze ? '<pane ySplit="' + sh.freeze + '" topLeftCell="A' + (sh.freeze + 1) + '" activePane="bottomLeft" state="frozen"/>' : '';
  const merge = sh.merge && sh.merge.length ? '<mergeCells count="' + sh.merge.length + '">' + sh.merge.map(m => '<mergeCell ref="' + m + '"/>').join('') + '</mergeCells>' : '';
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' + (sh.scale ? '' : '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>') +
    '<sheetViews><sheetView workbookViewId="0" showGridLines="0">' + pane + '</sheetView></sheetViews>' + cols + '<sheetData>' + rows + '</sheetData>' + merge +
    (sh.center ? '<printOptions horizontalCentered="1"/>' : '') + (sh.margin ? '<pageMargins left="' + sh.margin + '" right="' + sh.margin + '" top="' + sh.margin + '" bottom="' + sh.margin + '" header="0.1" footer="0.1"/>' : '<pageMargins left="0.35" right="0.35" top="0.45" bottom="0.45" header="0.2" footer="0.2"/>') +
    (sh.scale ? '<pageSetup paperSize="9" orientation="landscape" scale="' + sh.scale + '"/>' : '<pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="' + (sh.pages || 0) + '"/>') +
    (sh.breaks && sh.breaks.length ? '<rowBreaks count="' + sh.breaks.length + '" manualBreakCount="' + sh.breaks.length + '">' + sh.breaks.map(r => '<brk id="' + r + '" max="16383" man="1"/>').join('') + '</rowBreaks>' : '') + '</worksheet>';
}
export function book(sheets) {
  CUS = { key: [], list: [] }; const SX = sheets.map(sheetXml);
  const n = sheets.length, safe = s => String(s).replace(/[\\\/?*\[\]:]/g, ' ').slice(0, 31);
  const files = [
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      sheets.map((_, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
      sheets.map((s, i) => '<sheet name="' + x(safe(s.name)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets>' +
      (sheets.some(s => s.freeze && s.titles !== false) ? '<definedNames>' + sheets.map((s, i) => s.freeze && s.titles !== false ? '<definedName name="_xlnm.Print_Titles" localSheetId="' + i + '">\'' + x(safe(s.name)) + '\'!$' + s.freeze + ':$' + s.freeze + '</definedName>' : '').join('') + '</definedNames>' : '') + '</workbook>'],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      sheets.map((_, i) => '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') +
      '<Relationship Id="rId' + (n + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ['xl/styles.xml', cusXml()]
  ].concat(SX.map((t, i) => ['xl/worksheets/sheet' + (i + 1) + '.xml', t]));
  return zip(files);
}
