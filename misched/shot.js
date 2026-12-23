// hub/misched/shot.js — 📷 근무표 이미지(가로) · 🖨 인쇄 (2026-12-05 소장님 「휴대폰으로 이미지 받아 사진첩에, 가로 형태로, 인쇄 버튼도, 세련되고 정갈하게」)
//   화면 · 저장소 모름: app.js 가 표 자료(doc) + 칸 색(colorOf)을 넘기면 캔버스로 한 달 표를 그려 PNG 로 돌려줌
//   저장: 휴대폰은 공유 창(navigator.share files) → 아이폰 「이미지 저장」 = 사진 앱 · 안드로이드 「갤러리/사진에 저장」. 못 쓰면 내려받기
//   인쇄: A4 가로에 꽉 차게 따로 그린 그림(drawPage) 한 장 (화면 표 모양과 상관없이 휴대폰에서도 같은 결과)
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
