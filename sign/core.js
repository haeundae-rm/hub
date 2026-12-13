// hub/sign/core.js — ✍️ 서명 받기 (2026-12-13 소장님: 근로자 서명을 가장 빠르게 전자로 받아 보관)
// 교육 참석 확인 · 공지 · 규정 확인 · 서약 · 동의서 세 가지를 한 틀로. 관리자 화면(admin.js)과 서명 화면(go.js)이 같이 씀
// 저장 (규칙 v47): sign_req/{id} = 서명 요청 한 건 (소장 · 부소장만 만들고 고침, 로그인한 휴대폰은 읽기)
//                  sign_req/{id}/by/{이름} = 한 사람 서명 (만들기만 — 고치기 · 지우기 없음. 지우기는 소장 · 부소장)
// 서명 모양 = 정비 레포트 연차 신청서와 같은 손가락 선 (SVG path 'M x y L x y …', 300×120 칸)
export const KINDS = {
  sign: { t: '서명', s: '제목만 · 바로 서명', agree: '', day: '날짜' },   // 12/13 새 요청은 모두 이것 (종류 고르기 없음)
  edu: { t: '교육 참석 확인', s: '안전 · 법정 · 직무 교육 서명부', agree: '위 교육을 받았음을 확인합니다.', day: '교육 날짜' },
  notice: { t: '공지 · 규정 확인', s: '읽고 확인 서명', agree: '위 내용을 읽고 확인했습니다.', day: '시행 날짜' },
  pledge: { t: '서약 · 동의서', s: '전문을 보여 주고 서명 · 1인 1장 보관', agree: '위 내용을 읽고 이해했으며 이에 동의(서약)합니다.', day: '작성 날짜' }
};
export const KIND_KEYS = ['edu', 'notice', 'pledge'];
// 대상 고르기 파트 (허브 직원 명단 staff.job 과 같은 이름)
export const PARTS = ['룸메이드', '정비보조', '하우스맨', '하우스키퍼', '오더테이커', '미화', '사우나', '관리', '기타'];

export const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const seoul = (t = Date.now()) => new Date(t + 9 * 3600e3);
export const ymd = (t = Date.now()) => seoul(t).toISOString().slice(0, 10);
export const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
export const md = d => (d ? Number(d.slice(5, 7)) + '/' + Number(d.slice(8)) + '(' + DAYS[new Date(d + 'T00:00:00Z').getUTCDay()] + ')' : '');
export const longDate = d => (d ? d.slice(0, 4) + '년 ' + Number(d.slice(5, 7)) + '월 ' + Number(d.slice(8)) + '일 (' + DAYS[new Date(d + 'T00:00:00Z').getUTCDay()] + ')' : '');
export const hm = t => { if (!t) return ''; const d = seoul(Number(t)); return ('0' + d.getUTCHours()).slice(-2) + ':' + ('0' + d.getUTCMinutes()).slice(-2); };
export const stamp = t => (t ? md(ymd(Number(t))) + ' ' + hm(t) : '');

// 이름 = 문서 이름이라 빈칸 · 「/」 를 뺌 (메이드 앱 등록 이름도 빈칸 없음 — 공지 대상과 같은 방식)
export const cleanName = n => String(n || '').replace(/\s+/g, '').replace(/[\/.#$\[\]]/g, '').slice(0, 20);
export function nameList(txt) {
  const out = [], seen = {};
  String(txt || '').split(/[,\n、·]+/).map(cleanName).forEach(n => { if (n && !seen[n]) { seen[n] = 1; out.push(n); } });
  return out;
}

/** 서명 선 정리 · 검사 (정비 레포트 leave.js sign 과 같은 기준) */
export function cleanSig(v) {
  const s = String(v || '').replace(/[^ML0-9 ]/g, '').replace(/\s+/g, ' ').trim();
  if (s.length < 8 || s[0] !== 'M' || (s.match(/L/g) || []).length < 3) throw new Error('서명 칸에 이름을 써 주세요.');
  if (s.length > 30000) throw new Error('서명이 너무 길어요. 다시 써 주세요.');
  return s;
}
/** 서명 그림 (SVG) — 화면 · 인쇄 같이 씀 */
export function sigSvg(s, h) {
  const p = String(s || '').replace(/[^ML0-9 ]/g, '');
  return '<svg class="sigimg" viewBox="0 0 300 120" style="height:' + (h || 40) + 'px;width:auto" aria-label="서명"><path d="' + p + '" fill="none" stroke="#111" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}

/** 손가락 서명 칸: canvas 에 붙이면 선을 그리고 o.get()/o.clear() 로 씀 (내부 600×240, 좌표 300×120) */
export function pad(c, onChange) {
  const g = c.getContext('2d'); let drawing = false, last = null, sig = '';
  const reset = () => { g.clearRect(0, 0, c.width, c.height); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = '#111'; };
  reset();
  const pt = e => { const r = c.getBoundingClientRect(); return [Math.max(0, Math.min(300, Math.round((e.clientX - r.left) / r.width * 300))), Math.max(0, Math.min(120, Math.round((e.clientY - r.top) / r.height * 120)))]; };
  c.style.touchAction = 'none';
  c.onpointerdown = e => { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (x) {} drawing = true; last = pt(e); sig = (sig ? sig + ' ' : '') + 'M ' + last[0] + ' ' + last[1]; g.beginPath(); g.arc(last[0] * 2, last[1] * 2, 3, 0, 7); g.fillStyle = '#111'; g.fill(); };
  c.onpointermove = e => { if (!drawing) return; e.preventDefault(); const p = pt(e); if (Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) < 2) return;
    g.beginPath(); g.moveTo(last[0] * 2, last[1] * 2); g.lineTo(p[0] * 2, p[1] * 2); g.stroke(); last = p; if (sig.length < 29000) sig += ' L ' + p[0] + ' ' + p[1]; };
  c.onpointerup = c.onpointercancel = () => { if (!drawing) return; drawing = false; if (onChange) onChange(); };
  return { get: () => sig, ok: () => !!sig && (sig.match(/L/g) || []).length >= 3, clear: () => { sig = ''; reset(); if (onChange) onChange(); } };
}

/** 서명 주소 (근로자에게 보내는 링크 · QR) */
export const goUrl = id => new URL('go.html?id=' + encodeURIComponent(id) + '&p=2', location.href).href;   // p=2: 카톡이 예전 미리보기(허브 배너)를 기억한 주소와 다르게 — 그림 바꾸면 숫자 올리기
/** 요청 한 건의 상태 */
export function reqState(r, today) {
  if (!r) return 'none';
  if (r.open === false) return 'closed';
  if (r.due && r.due < (today || ymd())) return 'late';
  return 'open';
}
