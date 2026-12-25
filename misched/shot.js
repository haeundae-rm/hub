// hub/misched/shot.js — 📷 근무표 이미지(가로) · 🖨 인쇄 (2026-12-05 소장님 「휴대폰으로 이미지 받아 사진첩에, 가로 형태로, 인쇄 버튼도, 세련되고 정갈하게」)
//   화면 · 저장소 모름: app.js 가 표 자료(doc) + 칸 색(colorOf)을 넘기면 캔버스로 한 달 표를 그려 PNG 로 돌려줌
//   저장: 휴대폰은 공유 창(navigator.share files) → 아이폰 「이미지 저장」 = 사진 앱 · 안드로이드 「갤러리/사진에 저장」. 못 쓰면 내려받기
//   인쇄: A4 가로에 꽉 차게 따로 그린 그림(drawPage) 한 장 (화면 표 모양과 상관없이 휴대폰에서도 같은 결과)
import { PA_TIME, PA_LOW } from '../handatt.js?v=2026.12.26-1';   // 종이 양식의 근무 시간표 · 아래 표에 들어가는 조 (결산 엑셀과 같은 것)
const FONT = '"Pretendard","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",-apple-system,system-ui,sans-serif';
const NAVY = '#10233F', BRAND = '#1D3A6E', GOLD = '#C8A96A', INK = '#111827', MUTED = '#6B7280', LINE = '#E3E8EF', SAT = '#2F6FD0', SUN = '#C0392B';

function rr(c, X, Y, W, H, r) {
  c.beginPath(); c.moveTo(X + r, Y); c.arcTo(X + W, Y, X + W, Y + H, r); c.arcTo(X + W, Y + H, X, Y + H, r); c.arcTo(X, Y + H, X, Y, r); c.arcTo(X, Y, X + W, Y, r); c.closePath();
}
function fitText(c, t, max, size, weight) {
  let s = size; c.font = `${weight} ${s}px ${FONT}`;
  while (s > 8 && c.measureText(t).width > max) { s -= 1; c.font = `${weight} ${s}px ${FONT}`; }
  return s;
}

// o = { title, sub, stamp, ym, nd, wdOf(d), isHol(d), rows: [{ name, grp, v }], groupRows (미화 조 제목줄), jobTag (사우나 직무 꼬리표),
//       rest: ['주', ...], restT: {}, isWork(c), count(d), low(d), colorOf(c) → { bg, bd, fg, hide }, jobColor(g) → { bg, fg }, legend: [[code, word]] }
export function draw(o, scale = 2) {
  const M = 36, NAMEW = o.jobTag ? 168 : 132, DW = 38, RW = 46, nd = o.nd, R = o.rest;
  const HEAD = 118, TH = 50, RH = 38, GH = 30, FH = 40, LEG = 64;
  const W = M * 2 + NAMEW + nd * DW + RW * (1 + R.length);
  let lines = 0; const G = []; let last = null;
  o.rows.forEach(r => { if (o.groupRows && r.grp !== last) { last = r.grp; if (r.grp) G.push({ g: r.grp }); } G.push({ r }); });
  G.forEach(x => { lines += x.g ? GH : RH; });
  const H = HEAD + 22 + TH + lines + FH + LEG + M;
  const cv = document.createElement('canvas'); cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
  const c = cv.getContext('2d'); c.scale(scale, scale); c.textBaseline = 'middle';
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
  // 머리: 남색 띠 + 금색 선
  c.fillStyle = NAVY; c.fillRect(0, 0, W, HEAD); c.fillStyle = GOLD; c.fillRect(0, HEAD, W, 4);
  c.fillStyle = GOLD; c.font = `700 15px ${FONT}`; c.textAlign = 'left'; c.fillText('한화리조트 해운대  ·  미화 · 사우나', M, 36);
  c.fillStyle = '#fff'; c.font = `800 36px ${FONT}`; c.fillText(o.title, M, 76);
  c.textAlign = 'right'; c.fillStyle = 'rgba(255,255,255,.78)'; c.font = `600 16px ${FONT}`; c.fillText(o.sub || '', W - M, 44);
  c.fillStyle = 'rgba(255,255,255,.55)'; c.font = `500 14px ${FONT}`; c.fillText(o.stamp || '', W - M, 74);
  // 표
  const X0 = M, Y0 = HEAD + 22, DX = X0 + NAMEW, RX = DX + nd * DW, TW = W - M * 2;
  rr(c, X0, Y0, TW, TH + lines + FH, 12); c.save(); c.clip();
  c.fillStyle = BRAND; c.fillRect(X0, Y0, TW, TH);
  c.textAlign = 'center';
  c.fillStyle = '#fff'; c.font = `700 15px ${FONT}`; c.fillText('이름', X0 + NAMEW / 2, Y0 + TH / 2);
  const WD = '일월화수목금토';
  for (let d = 1; d <= nd; d++) {
    const x = DX + (d - 1) * DW, wd = o.wdOf(d), red = wd === 0 || o.isHol(d);
    if (red || wd === 6) { c.fillStyle = red ? SUN : SAT; c.fillRect(x, Y0, DW, TH); }
    c.fillStyle = '#fff'; c.font = `800 15px ${FONT}`; c.fillText(String(d), x + DW / 2, Y0 + 17);
    c.font = `600 12px ${FONT}`; c.fillStyle = 'rgba(255,255,255,.85)'; c.fillText(WD[wd], x + DW / 2, Y0 + 35);
  }
  c.fillStyle = '#fff'; c.font = `700 14px ${FONT}`;
  ['근무'].concat(R.map(k => k === '/' ? '휴무' : k)).forEach((t, i) => { const s = fitText(c, t, RW - 6, 14, 700); c.fillText(t, RX + i * RW + RW / 2, Y0 + TH / 2); });
  let y = Y0 + TH;
  G.forEach((x, i) => {
    if (x.g) {
      c.fillStyle = '#F2F5FA'; c.fillRect(X0, y, TW, GH);
      c.fillStyle = BRAND; c.font = `800 14px ${FONT}`; c.textAlign = 'left'; c.fillText(x.g, X0 + 14, y + GH / 2); c.textAlign = 'center';
      y += GH; return;
    }
    const r = x.r;
    c.fillStyle = INK; c.textAlign = 'left';
    let nx = X0 + 14;
    if (o.jobTag && r.grp) {
      const jc = o.jobColor(r.grp); c.font = `800 13px ${FONT}`; const tw = c.measureText(r.grp).width + 14;
      c.fillStyle = jc.bg; rr(c, nx, y + RH / 2 - 11, tw, 22, 6); c.fill(); c.fillStyle = jc.fg; c.fillText(r.grp, nx + 7, y + RH / 2 + 1); nx += tw + 8;
    }
    c.fillStyle = INK; fitText(c, r.name || '', X0 + NAMEW - nx - 8, 17, 800); c.fillText(r.name || '', nx, y + RH / 2 + 1);
    c.textAlign = 'center';
    let work = 0; const cnt = {}; R.forEach(k => { cnt[k] = 0; });
    for (let d = 1; d <= nd; d++) {
      const v = r.v[d - 1] || '', xx = DX + (d - 1) * DW;
      if (o.wdOf(d) === 0 || o.isHol(d)) { c.fillStyle = '#FDF6F5'; c.fillRect(xx, y, DW, RH); } else if (o.wdOf(d) === 6) { c.fillStyle = '#F5F8FD'; c.fillRect(xx, y, DW, RH); }
      if (!v) continue;
      if (o.isWork(v)) work++; else if (v in cnt) cnt[v]++;
      const k = o.colorOf(v);
      c.fillStyle = k.bg; rr(c, xx + 3, y + 4, DW - 6, RH - 8, 6); c.fill();
      if (k.hide) continue;
      c.fillStyle = k.fg; fitText(c, v, DW - 9, v.length > 1 ? 13 : 16, 800); c.fillText(v, xx + DW / 2, y + RH / 2 + 1);
    }
    c.fillStyle = INK; c.font = `800 16px ${FONT}`; c.fillText(String(work), RX + RW / 2, y + RH / 2 + 1);
    c.fillStyle = MUTED; c.font = `700 15px ${FONT}`; R.forEach((k, j) => { if (cnt[k]) c.fillText(String(cnt[k]), RX + (j + 1) * RW + RW / 2, y + RH / 2 + 1); });
    y += RH;
    c.fillStyle = LINE; c.fillRect(X0, y - 1, TW, 1);
  });
  // 출근 인원
  c.fillStyle = '#EEF2F8'; c.fillRect(X0, y, TW, FH);
  c.fillStyle = BRAND; c.font = `800 15px ${FONT}`; c.textAlign = 'left'; c.fillText('출근 인원', X0 + 14, y + FH / 2 + 1); c.textAlign = 'center';
  for (let d = 1; d <= nd; d++) { c.fillStyle = o.low(d) ? '#B23A48' : INK; c.font = `800 16px ${FONT}`; c.fillText(String(o.count(d)), DX + (d - 1) * DW + DW / 2, y + FH / 2 + 1); }
  // 세로 선 (가늘게)
  c.fillStyle = LINE;
  c.fillRect(DX, Y0 + TH, 1, lines + FH); c.fillRect(RX, Y0 + TH, 1, lines + FH);
  for (let d = 1; d < nd; d++) if (o.wdOf(d) === 0) c.fillRect(DX + d * DW, Y0 + TH, 1, lines + FH);
  c.restore();
  c.strokeStyle = '#D5DCE6'; c.lineWidth = 1; rr(c, X0 + .5, Y0 + .5, TW - 1, TH + lines + FH - 1, 12); c.stroke();
  // 아래: 범례 · 출력 시각
  const LY = Y0 + TH + lines + FH + 30; let lx = X0;
  c.textAlign = 'left';
  (o.legend || []).forEach(([code, word]) => {
    const k = o.colorOf(code); c.fillStyle = k.bg; rr(c, lx, LY - 12, 30, 24, 6); c.fill();
    if (!k.hide) { c.fillStyle = k.fg; c.font = `800 13px ${FONT}`; c.textAlign = 'center'; c.fillText(code, lx + 15, LY + 1); c.textAlign = 'left'; }
    c.fillStyle = MUTED; c.font = `600 14px ${FONT}`; c.fillText(word, lx + 38, LY + 1); lx += 38 + c.measureText(word).width + 22;
  });
  c.textAlign = 'right'; c.fillStyle = '#9CA3AF'; c.font = `500 13px ${FONT}`; c.fillText(o.foot || '', W - M, LY + 1);
  return cv;
}
// 🖨 인쇄용 그림 (2026-12-23 소장님 「A4 를 꽉 채울 정도로 여백 없애고 글귀도 키워 줘」)
//   휴대폰 그림(draw)은 그대로 두고, 인쇄만 A4 가로 비율(287×200mm = 297×210 에서 사방 5mm)에 딱 맞춰 따로 그림
//   사람 수에 맞춰 줄 높이를 늘리거나 줄여 늘 종이 끝까지 참 · 글자는 칸이 허락하는 만큼 크게. 5mm 는 프린터가 못 찍는 가장자리
export const PAGE = { w: 1435, h: 1000 };   // 1칸 = 0.2mm
export function drawPage(o, scale = 2.4) {
  const W = PAGE.w, H = PAGE.h, nd = o.nd, R = o.rest;
  const HEAD = 62, GAP = 6, TH = 58, LEG = 36, NAMEW = o.jobTag ? 172 : 124, RW = R.length > 3 ? 38 : 44;
  const DW = (W - NAMEW - RW * (1 + R.length)) / nd, TOP = HEAD + GAP;
  const G = []; let last = null;
  o.rows.forEach(r => { if (o.groupRows && r.grp !== last) { last = r.grp; if (r.grp) G.push({ g: r.grp }); } G.push({ r }); });
  const nG = G.filter(x => x.g).length, nR = G.length - nG;
  // 조 제목줄은 사람 줄의 0.6, 출근 인원 줄은 1 만큼
  const RH = (H - TOP - TH - LEG) / (nR + 1 + nG * .6), GH = RH * .6, FH = RH, TB = H - LEG;
  const cap = (n, r = .66) => Math.min(n, RH * r);
  const cv = document.createElement('canvas'); cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
  const c = cv.getContext('2d'); c.scale(scale, scale); c.textBaseline = 'middle';
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
  // 머리 띠 (한 줄)
  c.fillStyle = NAVY; c.fillRect(0, 0, W, HEAD - 3); c.fillStyle = GOLD; c.fillRect(0, HEAD - 3, W, 3);
  c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = `800 36px ${FONT}`; c.fillText(o.title, 16, 31);
  c.textAlign = 'right'; c.font = `700 20px ${FONT}`; c.fillText([o.sub, o.stamp].filter(Boolean).join('  ·  '), W - 16, 31);
  // 표 머리
  const DX = NAMEW, RX = DX + nd * DW, dx = d => DX + (d - 1) * DW;
  c.fillStyle = BRAND; c.fillRect(0, TOP, W, TH); c.textAlign = 'center';
  c.fillStyle = '#fff'; c.font = `800 24px ${FONT}`; c.fillText('이름', NAMEW / 2, TOP + TH / 2);
  const WD = '일월화수목금토';
  for (let d = 1; d <= nd; d++) {
    const wd = o.wdOf(d), red = wd === 0 || o.isHol(d);
    if (red || wd === 6) { c.fillStyle = red ? SUN : SAT; c.fillRect(dx(d), TOP, DW, TH); }
    c.fillStyle = '#fff'; c.font = `800 23px ${FONT}`; c.fillText(String(d), dx(d) + DW / 2, TOP + 19);
    c.font = `700 19px ${FONT}`; c.fillText(WD[wd], dx(d) + DW / 2, TOP + 43);
  }
  ['근무'].concat(R.map(k => k === '/' ? '휴무' : k)).forEach((t, i) => { c.fillStyle = '#fff'; fitText(c, t, RW - 7, 22, 800); c.fillText(t, RX + i * RW + RW / 2, TOP + TH / 2); });
  let y = TOP + TH;
  G.forEach(x => {
    if (x.g) {
      c.fillStyle = '#E6ECF5'; c.fillRect(0, y, W, GH);
      c.fillStyle = BRAND; c.font = `800 ${Math.min(24, GH * .78)}px ${FONT}`; c.textAlign = 'left'; c.fillText(x.g, 10, y + GH / 2 + 1); c.textAlign = 'center';
      y += GH; return;
    }
    const r = x.r, my = y + RH / 2 + 1; let nx = 8;
    c.textAlign = 'left';
    if (o.jobTag && r.grp) {
      const jc = o.jobColor(r.grp), s = cap(20, .55), bh = s + 10; c.font = `800 ${s}px ${FONT}`; const tw = c.measureText(r.grp).width + 10;
      c.fillStyle = jc.bg; rr(c, nx, my - bh / 2 - 1, tw, bh, 5); c.fill(); c.fillStyle = jc.fg; c.fillText(r.grp, nx + 5, my); nx += tw + 6;
    }
    c.fillStyle = INK; fitText(c, r.name || '', NAMEW - nx - 4, cap(34), 800); c.fillText(r.name || '', nx, my);
    c.textAlign = 'center';
    let work = 0; const cnt = {}; R.forEach(k => { cnt[k] = 0; });
    for (let d = 1; d <= nd; d++) {
      const v = r.v[d - 1] || '', xx = dx(d);
      if (o.wdOf(d) === 0 || o.isHol(d)) { c.fillStyle = '#FDF1EF'; c.fillRect(xx, y, DW, RH); } else if (o.wdOf(d) === 6) { c.fillStyle = '#EFF4FC'; c.fillRect(xx, y, DW, RH); }
      if (!v) continue;
      if (o.isWork(v)) work++; else if (v in cnt) cnt[v]++;
      const k = o.colorOf(v);
      c.fillStyle = k.bg; rr(c, xx + 1.5, y + 1.5, DW - 3, RH - 3, 4); c.fill();
      if (k.hide) continue;
      c.fillStyle = k.fg; fitText(c, v, DW - 6, cap(v.length > 1 ? 23 : 28, .72), 800); c.fillText(v, xx + DW / 2, my);
    }
    c.fillStyle = INK; c.font = `800 ${cap(24)}px ${FONT}`; c.fillText(String(work), RX + RW / 2, my);
    c.fillStyle = '#374151'; c.font = `700 ${cap(23)}px ${FONT}`; R.forEach((k, j) => { if (cnt[k]) c.fillText(String(cnt[k]), RX + (j + 1) * RW + RW / 2, my); });
    y += RH;
    c.fillStyle = '#C3CCD9'; c.fillRect(0, y - .5, W, 1);
  });
  // 출근 인원
  const fy = y + FH / 2 + 1;
  c.fillStyle = '#E6ECF5'; c.fillRect(0, y, W, FH);
  c.fillStyle = BRAND; c.textAlign = 'left'; fitText(c, '출근 인원', NAMEW - 12, cap(26), 800); c.fillText('출근 인원', 8, fy); c.textAlign = 'center';
  for (let d = 1; d <= nd; d++) { c.fillStyle = o.low(d) ? '#B23A48' : INK; fitText(c, String(o.count(d)), DW - 3, cap(24), 800); c.fillText(String(o.count(d)), dx(d) + DW / 2, fy); }
  // 세로 선 · 테두리
  const B0 = TOP + TH;
  c.fillStyle = '#C3CCD9'; c.fillRect(RX - .5, B0, 1, TB - B0);
  for (let d = 1; d <= nd; d++) c.fillRect(dx(d) - .5, B0, 1, TB - B0);
  for (let i = 1; i <= R.length; i++) c.fillRect(RX + i * RW - .5, B0, 1, TB - B0);
  c.fillStyle = '#8FA0B8'; c.fillRect(DX - 1, B0, 2, TB - B0); c.fillRect(RX - 1, B0, 2, TB - B0);
  c.strokeStyle = '#8FA0B8'; c.lineWidth = 1.5; c.strokeRect(.75, TOP + .75, W - 1.5, TB - TOP - 1.5);
  // 아래 한 줄: 범례 · 출력 시각
  const LY = H - LEG / 2 + 4; let lx = 2;
  c.textAlign = 'left';
  (o.legend || []).forEach(([code, word]) => {
    const k = o.colorOf(code); c.fillStyle = k.bg; rr(c, lx, LY - 13, 38, 26, 5); c.fill();
    if (!k.hide) { c.fillStyle = k.fg; fitText(c, code, 34, 18, 800); c.textAlign = 'center'; c.fillText(code, lx + 19, LY + 1); c.textAlign = 'left'; }
    c.fillStyle = '#374151'; c.font = `700 19px ${FONT}`; c.fillText(word, lx + 45, LY + 1); lx += 45 + c.measureText(word).width + 20;
  });
  c.textAlign = 'right'; c.fillStyle = MUTED; c.font = `600 17px ${FONT}`; c.fillText(o.foot || '', W - 2, LY + 1);
  return cv;
}
// 🧹 미화 = 기존 종이 양식 「P/A 스케줄」 (2026-12-26 소장님 「직원들이 보기 불편, 기존 양식과 유사하게」) — 이미지 · 인쇄 같은 그림
//   제목 · 작성자 · 결재 / 위 표(외부조 · 내부조 · 객실 · 지원) / 아래 표(로비조 · 공조) / 근무 시간표 · 안내 상자. 쉬는 날만 형광펜 색
//   o = { ym, nd, wdOf, isHol, rows, count(r) → { x, 주, 연, 공, 계 }, stamp }, pad = 그림 둘레 흰 여백 (인쇄는 0: 종이 여백 5mm 가 따로 있음)
const PEN = { 주: '#FF8CC6', 연: '#8FD75C', 공: '#5DB1E4', 대휴: '#FFB55E', 병가: '#CFC9DC', 교육: '#E5E7EB', 퇴사: '#D1D5DB' };
const SUMC = ['#CBC7D6', '#E0AFA8', '#9AD465', '#97CFE8', '#F3C497'], BLK = '#111111', RED = '#D92D20';
const NOTE = [['근무시간 준수 :', '(1) 시업시간, 종료시간', '(2) 근무지(담당구역)'], ['조별 중식시간 :', '(1) 11:30 ~ 12:30', '(2) 12:00 ~ 13:00'], ['근무지 구분 :', '(1) A1 → B1F', '(2) A2 → 1F']];
export function drawForm(o, pad = 0, scale = 2.4) {
  const W = PAGE.w, H = PAGE.h, nd = o.nd, GW = 46, NW = 104, SW = 38, TOP = 74, HH = 25, GAP = 10;
  const DX = GW + NW, DW = (W - DX - SW * 5) / nd, RX = DX + nd * DW, dx = d => DX + (d - 1) * DW;
  const cv = document.createElement('canvas'); cv.width = Math.round((W + pad * 2) * scale); cv.height = Math.round((H + pad * 2) * scale);
  const c = cv.getContext('2d'); c.scale(scale, scale); c.fillStyle = '#fff'; c.fillRect(0, 0, W + pad * 2, H + pad * 2); c.translate(pad, pad); c.textBaseline = 'middle';
  const text = (t, x, y, size, max, { w = 700, col = BLK, al = 'center' } = {}) => { c.textAlign = al; c.fillStyle = col; if (max) fitText(c, t, max, size, w); else c.font = `${w} ${size}px ${FONT}`; c.fillText(t, x, y + 1); };
  const fill = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const hl = (x0, x1, y, t = 1) => fill(x0 - t / 2, y - t / 2, x1 - x0 + t, t, BLK), vl = (x, y0, y1, t = 1) => fill(x - t / 2, y0 - t / 2, t, y1 - y0 + t, BLK);
  const frame = (x, y, w, h, t = 2) => { hl(x, x + w, y, t); hl(x, x + w, y + h, t); vl(x, y, y + h, t); vl(x + w, y, y + h, t); };
  // 세로쓰기 (조 이름 · 합계 머리)
  const tall = (t, x, y, h, size) => { const a = [...t], g = Math.min(h / a.length, size * 1.5); a.forEach((k, i) => text(k, x, y + h / 2 + (i - (a.length - 1) / 2) * g, Math.min(size, g))); };
  // 근무 글자: 숫자는 종이처럼 오른쪽 아래에 작게 (A₁ · B₁)
  const code = (v, x, y, size) => {
    if ([...v].length === 2 && PEN[v] && RH >= 30) { tall(v, x, y - RH / 2, RH, Math.min(20, RH * .42)); return; }   // 대휴 · 병가: 두 글자를 위아래로
    const m = /^([A-E])([12])$/.exec(v); if (!m) { text(v, x, y, size, DW - 4); return; }
    size *= .9;
    c.font = `700 ${size}px ${FONT}`; const a = c.measureText(m[1]).width; c.font = `700 ${size * .66}px ${FONT}`; const b = c.measureText(m[2]).width, x0 = x - (a + b) / 2;
    text(m[1], x0, y, size, 0, { al: 'left' }); text(m[2], x0 + a, y + size * .24, size * .66, 0, { al: 'left' });
  };
  // 제목 · 작성자 · 결재 (서명은 종이에 손으로)
  text(`${+o.ym.slice(0, 4)}년  P/A 스케줄  ( ${+o.ym.slice(5, 7)}월 )`, W / 2, 28, 42, 0, { w: 800 });
  text('작성자 :', 2, 56, 21, 0, { al: 'left' });
  text(o.stamp || '', W / 2, 62, 14, 0, { w: 500, col: '#6B7280' });
  const AX = W - 269, AY = 1, AH = TOP - 9;
  frame(AX, AY, 268, AH, 1.5); vl(AX + 38, AY, AY + AH); vl(AX + 153, AY, AY + AH); hl(AX + 38, AX + 268, AY + 24);
  tall('결재', AX + 19, AY, AH, 19); text('계 장', AX + 95, AY + 12, 17); text('소 장', AX + 210, AY + 12, 17);
  // 위 · 아래 표
  const byGrp = a => { const m = new Map(); a.forEach(r => { const g = r.grp || ''; if (!m.has(g)) m.set(g, []); m.get(g).push(r); }); return [...m]; };
  const low = o.rows.filter(r => PA_LOW.includes(r.grp)), up = o.rows.filter(r => !PA_LOW.includes(r.grp));
  const T = [[up, '대휴', '#A9D2E8'], [low, '병가', '#CF93C8']].filter(t => t[0].length), n = o.rows.length;
  const BHmin = n > 20 ? 187 : 220, room = H - TOP - T.length * (HH * 2 + GAP) - 4;
  const RH = Math.min(66, (room - BHmin) / Math.max(1, n)), fs = Math.min(29, RH * .7);
  let y = TOP;
  T.forEach(([list, xl, gc]) => {
    const has = k => list.some(r => r.v.includes(k)), y0 = y, y1 = y + HH * 2, yE = y1 + list.length * RH;
    // 첫 합계 칸: 종이처럼 위 = 대휴, 아래 = 병가. 그 표에 실제로 있는 글자가 다르면 그 이름으로
    const xt = has('대휴') && has('병가') ? '대병' : has('대휴') ? '대휴' : has('병가') ? '병가' : xl;
    [xt, '주휴', '연차', '공휴', '계'].forEach((t, i) => { fill(RX + i * SW, y0, SW, yE - y0, SUMC[i]); if (t === '대휴') fill(RX, y0, SW, HH * 2, PEN.대휴); if (t === '대병') { text('대휴', RX + SW / 2, y0 + HH / 2, 16); text('병가', RX + SW / 2, y0 + HH * 1.5, 16); } else tall(t, RX + i * SW + SW / 2, y0, HH * 2, 19); });
    text('성   명', DX / 2, y0 + HH, 24);
    for (let d = 1; d <= nd; d++) { const red = o.wdOf(d) === 0 || o.isHol(d); text(String(d), dx(d) + DW / 2, y0 + HH / 2, 21, DW - 4); text('일월화수목금토'[o.wdOf(d)], dx(d) + DW / 2, y0 + HH * 1.5 - 1, 19, 0, { col: red ? RED : BLK }); }
    let gy = y1; const lines = [];
    byGrp(list).forEach(([g, rs]) => {
      const gh = rs.length * RH; fill(0, gy, GW, gh, gc);
      if (rs.length > 1) tall(g, GW / 2, gy, gh, 24); else text(g, GW / 2, gy + gh / 2, Math.min(21, RH * .6), GW - 4);
      rs.forEach((r, i) => {
        const ry = gy + i * RH, my = ry + RH / 2, k = o.count(r);
        text(r.name, GW + NW / 2, my, Math.min(29, RH * .7), NW - 8);
        for (let d = 1; d <= nd; d++) { const v = r.v[d - 1] || ''; if (PEN[v]) fill(dx(d), ry, DW, RH, PEN[v]); if (v) code(v, dx(d) + DW / 2, my, fs); }
        if (k.x) fill(RX, ry, SW, RH, xt === '병가' ? PEN.병가 : PEN.대휴);
        [k.x, k.주, k.연, k.공, k.계].forEach((t, j) => text(String(t), RX + j * SW + SW / 2, my, Math.min(25, RH * .66)));
        if (i) lines.push([GW, ry, 1]);
      });
      if (gy > y1) lines.push([0, gy, 2]);
      gy += gh;
    });
    lines.forEach(([x, ly, t]) => hl(x, W, ly, t));
    hl(DX, RX, y0 + HH); hl(0, W, y1, 2); vl(GW, y1, yE); vl(DX, y0, yE, 2); vl(RX, y0, yE, 2);
    for (let d = 2; d <= nd; d++) vl(dx(d), y0, yE);
    for (let i = 1; i < 5; i++) vl(RX + i * SW, y0, yE);
    frame(1, y0, W - 2, yE - y0); y = yE + GAP;
  });
  // 근무 시간표 (종이 왼쪽 아래)
  const BY = y + 2, bh = Math.min(300, H - 1 - BY), rh = bh / (PA_TIME.length + 1), X = [1, 150, 440, 730], bs = Math.min(19, rh * .8);
  [['구분', '근 무 시 간', '비   고']].concat(PA_TIME).forEach((r, i) => { r.forEach((t, j) => text(t, (X[j] + X[j + 1]) / 2, BY + (i + .5) * rh, bs, X[j + 1] - X[j] - 12)); if (i) hl(X[0], X[3], BY + i * rh); });
  vl(X[1], BY, BY + bh); vl(X[2], BY, BY + bh); frame(X[0], BY, X[3] - X[0], bh);
  // 안내 상자 (종이 오른쪽 아래) + 색 이름
  const NX = 790, u = bh / 11; frame(NX, BY, W - 1 - NX, bh);
  NOTE.forEach(([h, a, b], i) => { const ly = BY + u * (1.2 + i * 2.85); text(h, NX + 24, ly, bs, 0, { al: 'left' }); text(a, NX + 176, ly, bs, 0, { al: 'left' }); text(b, NX + 176, ly + u * 1.15, bs, 0, { al: 'left' }); });
  text('◎ 대체근무 후 휴게시간 : 10:00 ~ 22:00(12H)', NX + 24, BY + u * 9.9, bs, 0, { al: 'left' });
  [['주 휴', '주'], ['연 차', '연'], ['공 휴', '공'], ['대 휴', '대휴']].forEach(([t, k], i) => { const by = BY + u * (.9 + i * 2.5), bw = 118, bx = W - 24 - bw; fill(bx, by, bw, u * 1.7, PEN[k]); frame(bx, by, bw, u * 1.7, 1); text(t, bx + bw / 2, by + u * .85, bs); });
  return cv;
}
export const toBlob = cv => new Promise(res => cv.toBlob(b => res(b), 'image/png'));

// 휴대폰 사진첩: 공유 창의 「이미지 저장」(아이폰) · 「사진/갤러리에 저장」(안드로이드). 공유 못 하는 기기는 내려받기
export async function save(blob, name, title) {
  const file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title }); return 'share'; } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  return 'download';
}

// 인쇄: 그림 한 장만 A4 가로로
export function printImg(url) {
  let box = document.getElementById('prImg');
  if (!box) { box = document.createElement('div'); box.id = 'prImg'; document.body.appendChild(box); }
  box.innerHTML = `<img alt="근무표" src="${url}">`;
  document.body.classList.add('printimg');
  const img = box.firstChild, go = () => { setTimeout(() => { window.print(); }, 60); };
  const done = () => { document.body.classList.remove('printimg'); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  if (img.complete) go(); else img.onload = go;
}
