// 🧖 사우나 · 🧹 미화 근태현황 (2026-11-30 소장님) — 수기 출근부 사진 → AI 판독 → 애매한 칸 노란색 → 소장님 수정 → 다시 검수 → 엑셀
//   허브 📊 결산 안 카드. AI 는 식단표 · 인스펙션과 같은 Firebase AI Logic (Gemini) — API 키 · 규칙 변경 없음 (meta/insp_ai 설정 그대로)
//   판독 = ① 사진 전체(8장까지 · 종이 여러 장 가능)로 한 번 (표 + 사람마다 잘 보이는 사진 번호 · 1일 · 마지막 날 칸 위치) ② 사진마다 그 사진의 줄을 왼쪽 반 · 오른쪽 반 잘라 확대해 한 번 더
//          → 두 번 읽은 값이 다르면 노란 칸 (확대 쪽 값), AI 가 자신 없다고 한 칸도 노란 칸. 확대 반쪽이 너무 많이 다르면(줄이 어긋난 것) 그 반쪽은 버림
//   다시 검수 = 지금 표(소장님이 고친 것 포함)를 사진과 다시 대조 → 다른 칸 빨간색 + 미화는 오른쪽 합계(주휴 · 연차 · 공휴 · 계)와 직접 센 값 비교
//   저장 = 이 컴퓨터(브라우저 IndexedDB) — 사진 · 표. 엑셀이 결산 기록
//   ☁ 앱 기록 (12/1 소장님 「확정한 내용은 앱에 기록」): 「✅ 확정」 누르면 확정한 표만(사진 · AI 원문 빼고) close_rec/hand_{종류}_{YYYY-MM} 에 저장
//     → 다른 컴퓨터에서도 보기 · 엑셀 받기. 소장 · 부소장만 읽고 씀 (Firestore 규칙 v33 close_rec — 실명이라 하우스키퍼 계정 못 봄). 다시 확정하면 덮어쓰고 hist 에 몇 번째인지 남김
//   엑셀 = 허브 xlsxw.js (c.xlsx) — 결산 표들과 같은 모양 (title2 · KPI · 남색 머리줄 · 토 파랑 · 일/공휴 빨강)
//   시험: window.__fakeAI = async (parts, prompt) => 객체 (parts = [{b64, w, h}] — 첫 장이 전체 사진, 확대 판독 땐 잘린 사진)

const FB = 'https://www.gstatic.com/firebasejs/12.19.0/';
const MODELS = ['gemini-3.5-flash', 'gemini-2.5-flash'];
const SITE_KEY = '6LfI2yAuAAAAAEj0vYWJZS1XP7bhatqp7XudI08E';   // 인스펙션 · 식단 AI 와 같은 App Check 키
const HEIC_LIB = 'https://cdn.jsdelivr.net/npm/heic-to@1.6.7/dist/heic-to.js';
const WD = '일월화수목금토';
const HOL = {   // rmsched/core.js HOL_BASE 와 같은 날 (빨간 날 표시만)
  2026: ['01-01', '02-16', '02-17', '02-18', '03-01', '05-01', '05-05', '05-24', '06-03', '06-06', '07-17', '08-15', '09-24', '09-25', '09-26', '10-03', '10-09', '12-25'],
  2027: ['01-01', '02-06', '02-07', '02-08', '03-01', '05-01', '05-05', '05-13', '06-06', '07-17', '08-15', '09-14', '09-15', '09-16', '10-03', '10-09', '12-25']
};
const MAXPIC = 8;   // 12/1 소장님: 미화는 종이 2장 + 확대 사진 → 8장까지
export const KINDS = {
  sauna: { ic: '🧖', t: '사우나 근태현황', paper: '사우나 출근부', codes: ['A', 'B', 'C', '/', ''], rest: ['/'] },
  mihwa: { ic: '🧹', t: '미화 근태현황', paper: '미화 P/A 스케줄', codes: ['A', 'A1', 'A2', 'B', 'B1', 'C', 'C1', 'D', 'D1', 'E', 'E1', '주', '연', '공', '대휴', '병가', ''], rest: ['주', '연', '공', '대휴', '병가'] }
};

// ---------- 날짜
export const nDays = ym => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate();
export const wdOf = (ym, d) => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1, d)).getUTCDay();
export const isHol = (ym, d) => (HOL[+ym.slice(0, 4)] || []).includes(ym.slice(5, 7) + '-' + String(d).padStart(2, '0'));
const shiftYm = (ym, n) => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)).toISOString().slice(0, 7);
const ymWord = ym => (+ym.slice(0, 4)) + '년 ' + (+ym.slice(5, 7)) + '월';

// ---------- 글자 다듬기
export function norm(kind, v) {
  let s = String(v == null ? '' : v).replace(/\s+/g, '').replace(/[₁¹]/g, '1').replace(/[₂²]/g, '2');
  if (!s || s === '-' || s === '·') return '';
  if (/^[\/\\╱⁄／]+$/.test(s)) return '/';
  s = s.replace(/^[aａ]/i, 'A').replace(/^[bｂ]/i, 'B').replace(/^[cｃ]/i, 'C').replace(/^[dｄ]/i, 'D').replace(/^[eｅ]/i, 'E');
  if (kind === 'mihwa') {
    if (/^주휴?$/.test(s)) return '주'; if (/^연차?$/.test(s)) return '연'; if (/^공휴?$/.test(s)) return '공';
    if (/^대휴$/.test(s)) return '대휴'; if (/^병가?$/.test(s)) return '병가';
  }
  return s.slice(0, 4);
}
const arr = (a, n, f) => Array.from({ length: n }, (_, i) => f(Array.isArray(a) ? a[i] : undefined));
const num = v => { const n = Number(String(v == null ? '' : v).replace(/[^0-9.\-]/g, '')); return String(v == null ? '' : v).trim() === '' || !isFinite(n) ? '' : n; };
const pt = p => (Array.isArray(p) && p.length >= 2 && isFinite(+p[0]) && isFinite(+p[1]) ? [Math.max(0, Math.min(1000, +p[0])), Math.max(0, Math.min(1000, +p[1]))] : null);
let rid = 0; const newId = () => 'r' + Date.now().toString(36) + (rid++).toString(36);

// AI 답(전체 사진) → 표. 사우나: 사람마다 출근 줄 (+ 퇴근에 적힌 게 있으면 퇴근 줄). 미화: 사람마다 한 줄 + 종이 합계
export function fromAI(kind, ym, j, nPics) {
  j = j && typeof j === 'object' ? j : {};
  const nd = nDays(ym), rows = [], flag = {}, map = [];
  (Array.isArray(j.people) ? j.people : []).slice(0, 40).forEach((p, pi) => {
    if (!p || typeof p !== 'object') return;
    const name = String(p.name || '').replace(/\s+/g, '').slice(0, 12), P = p.pts || {};
    const pic = Math.round(+p.pic) >= 0 && Math.round(+p.pic) < (nPics || 1) ? Math.round(+p.pic) : 0;
    const pts = pt(P.a) && pt(P.b) ? { a: pt(P.a), b: pt(P.b), pic } : null;
    if (kind === 'sauna') {
      const a = { id: newId(), no: String(p.no || '').slice(0, 3), name, sub: '출근', v: arr(p.in, nd, x => norm(kind, x)), pts };
      rows.push(a); map.push({ pi, row: 'in', id: a.id });
      const out = arr(p.out, nd, x => norm(kind, x));
      if (out.some(Boolean)) { const b = { id: newId(), no: a.no, name, sub: '퇴근', v: out, pts: null }; rows.push(b); map.push({ pi, row: 'out', id: b.id }); }
    } else {
      const s = p.sums || {};
      const r = { id: newId(), grp: String(p.grp || '').replace(/\s+/g, '').slice(0, 8), name, v: arr(p.codes, nd, x => norm(kind, x)), pts,
        paper: { x: num(s.x), 주: num(s['주']), 연: num(s['연']), 공: num(s['공']), 계: num(s['계']) } };
      rows.push(r); map.push({ pi, row: 'in', id: r.id });
    }
  });
  (Array.isArray(j.unsure) ? j.unsure : []).forEach(u => {
    if (!u) return;
    const m = map.find(x => x.pi === +u.p && x.row === (u.row === 'out' ? 'out' : 'in')), d = Math.round(+u.d);
    if (!m || !(d >= 1 && d <= nd)) return;
    flag[m.id + '|' + (d - 1)] = { t: 'ai', why: String(u.why || 'AI가 자신 없어 한 칸').slice(0, 80), alt: norm(kind, u.alt) };
  });
  const notes = (Array.isArray(j.notes) ? j.notes : []).map(x => String(x || '').trim().slice(0, 120)).filter(Boolean).slice(0, 6);
  return { rows, flag, notes, xname: String(j.xname || '').replace(/\s+/g, '').slice(0, 6), map };
}

// 확대 판독 합치기: zoom = { rows: [{p, row, v: {일: 글자}}], unsure: [...] } (p = 전체 판독의 사람 번호)
//   반쪽에서 다른 칸이 35% 넘으면 줄이 어긋난 것 → 버림 (false). 아니면 다른 칸 = 확대 값 + 노란 칸
export function mergeZoom(kind, D, map, zoom, days) {
  const z = zoom && Array.isArray(zoom.rows) ? zoom.rows : [], ch = [];
  let seen = 0, diff = 0;
  z.forEach(zr => {
    const m = map.find(x => x.pi === +zr.p && (x.any || x.row === (zr.row === 'out' ? 'out' : 'in'))); if (!m) return;
    const r = D.rows.find(x => x.id === m.id); if (!r) return;
    Object.keys(zr.v || {}).forEach(k => {
      const d = Math.round(+k); if (!(d >= days[0] && d <= days[1])) return;
      const v = norm(kind, zr.v[k]), old = r.v[d - 1]; seen++;
      if (v !== old) { diff++; ch.push({ r, i: d - 1, v, old }); }
    });
  });
  if (seen >= 6 && diff / seen > 0.35) return false;
  ch.forEach(({ r, i, v, old }) => { r.v[i] = v; D.flag[r.id + '|' + i] = { t: 'zoom', why: '전체 사진에선 「' + (old || '빈칸') + '」, 확대하면 「' + (v || '빈칸') + '」', alt: old }; });
  (Array.isArray(zoom.unsure) ? zoom.unsure : []).forEach(u => {
    const m = u && map.find(x => x.pi === +u.p && (x.any || x.row === (u.row === 'out' ? 'out' : 'in'))), d = Math.round(+(u && u.d));
    if (!m || !(d >= days[0] && d <= days[1])) return;
    const k = m.id + '|' + (d - 1); if (!D.flag[k]) D.flag[k] = { t: 'ai', why: String(u.why || '확대해도 애매한 칸').slice(0, 80), alt: norm(kind, u.alt) };
  });
  return true;
}

// 사람별 셈 (사우나: 근무 = A · B · C 등 / 아닌 글자, 휴무 = / · 미화: 근무 = 쉬는 글자 아닌 칸, 주 · 연 · 공 · 대휴+병가 · 계)
export function counts(kind, r) {
  const v = r.v || [], K = KINDS[kind];
  const work = v.filter(x => x && !K.rest.includes(x)).length;
  if (kind === 'sauna') return { work, off: v.filter(x => x === '/').length, blank: v.filter(x => !x).length };
  const c = k => v.filter(x => x === k).length, x = c('대휴') + c('병가');
  return { work, x, 주: c('주'), 연: c('연'), 공: c('공'), 계: x + c('주') + c('연') + c('공') };
}
// 미화: 종이 합계와 다른 칸 이름들 (종이에 안 적힌 칸은 건너뜀)
export function sumDiff(r) {
  const c = counts('mihwa', r), p = r.paper || {}, out = [];
  ['x', '주', '연', '공', '계'].forEach(k => { if (p[k] !== '' && p[k] != null && Number(p[k]) !== c[k]) out.push(k); });
  return out;
}

// 다시 검수 결과 → 빨간 칸 (사진과 다른 칸). diffs = [{p: 줄 번호(지금 표 순서), d, photo, why}]
export function applyReview(kind, D, diffs) {
  Object.keys(D.flag).forEach(k => { if (D.flag[k].t === 'rv') delete D.flag[k]; });
  let n = 0;
  (Array.isArray(diffs) ? diffs : []).forEach(x => {
    const r = x && D.rows[+x.p], d = Math.round(+(x && x.d)); if (!r || !(d >= 1 && d <= r.v.length)) return;
    const ph = norm(kind, x.photo), i = d - 1;
    if (ph === r.v[i]) return;
    D.flag[r.id + '|' + i] = { t: 'rv', why: String(x.why || '사진과 달라 보여요').slice(0, 80), alt: ph }; n++;
  });
  delete D.ok;   // 검수 뒤엔 「맞아요」 표시를 다시 받음
  return n;
}
export function stat(kind, D) {
  const f = Object.values(D.flag || {});
  return { yel: f.filter(x => x.t !== 'rv').length, red: f.filter(x => x.t === 'rv').length, sums: kind === 'mihwa' ? D.rows.filter(r => sumDiff(r).length).length : 0 };
}

// ---------- 확대할 반쪽 계산: 사람마다 1일 · 마지막 날 칸 가운데(0~1000) → 사진 픽셀 → 돌아간 사각형
//   반환 { cx, cy, ang, w, h } (가운데 · 날짜 방향 각도 · 날짜 방향 길이 · 줄 방향 길이, 원본 픽셀)
// 사진별로 줄 나누기 (종이 2장 · 나눠 찍은 사진 → 줄마다 「잘 보이는 사진」 pts.pic). 사우나 퇴근 줄은 바로 위 출근 줄 따라감.
//   pic -1 = 칸 위치 모름 (확대 못 함)
export function picGroups(rows) {
  const g = new Map(); let last = -1;
  rows.forEach((r, i) => {
    let k = r.pts && r.pts.a ? (+r.pts.pic || 0) : -1;
    if (r.sub === '퇴근' && !r.pts) k = last; else last = k;
    if (!g.has(k)) g.set(k, []); g.get(k).push(i);
  });
  return [...g.entries()].sort((a, b) => a[0] - b[0]).map(([pic, idx]) => ({ pic, idx }));
}
export function zoomBox(kind, rows, nd, W, H, d0, d1) {
  const R = rows.filter(r => r.pts && r.pts.a && r.pts.b);
  if (R.length < 2 || nd < 2) return null;
  const P = q => [q[0] / 1000 * W, q[1] / 1000 * H];
  const A = R.map(r => P(r.pts.a)), B = R.map(r => P(r.pts.b));
  const ux = B.reduce((s, b, i) => s + (b[0] - A[i][0]), 0) / R.length / (nd - 1), uy = B.reduce((s, b, i) => s + (b[1] - A[i][1]), 0) / R.length / (nd - 1);
  const cw = Math.hypot(ux, uy); if (!(cw > 2)) return null;
  const ex = ux / cw, ey = uy / cw, nx = -ey, ny = ex;   // 날짜 방향 · 줄 방향(단위)
  const along = p => p[0] * ex + p[1] * ey, across = p => p[0] * nx + p[1] * ny;
  const ac = A.map(across), lo = Math.min(...ac), hi = Math.max(...ac), sp = (hi - lo) / Math.max(1, R.length - 1);
  if (!(hi - lo > cw)) return null;
  const top = lo - (kind === 'sauna' ? 1.0 : 2.6) * Math.max(sp, cw * 0.6), bot = hi + (kind === 'sauna' ? 1.15 : 1.0) * Math.max(sp, cw * 0.6);
  const a0 = A.reduce((s, a) => s + along(a), 0) / R.length;   // 1일 칸 가운데 (날짜 방향)
  const left = a0 + (d0 - 1 - 0.8) * cw - (d0 === 1 ? 4.2 * cw : 0), right = a0 + (d1 - 1 + 0.8) * cw;
  const ca = (left + right) / 2, cc = (top + bot) / 2;
  return { cx: ca * ex + cc * nx, cy: ca * ey + cc * ny, ang: Math.atan2(ey, ex), w: right - left, h: bot - top };
}
// 칸 하나 가운데 (원본 픽셀) — 칸 누르면 사진 그 부분 보여 주기
export function cellPt(r, nd, W, H, i) {
  if (!r || !r.pts) return null;
  const t = nd > 1 ? i / (nd - 1) : 0, a = r.pts.a, b = r.pts.b;
  return { x: (a[0] + (b[0] - a[0]) * t) / 1000 * W, y: (a[1] + (b[1] - a[1]) * t) / 1000 * H, cw: Math.hypot((b[0] - a[0]) / 1000 * W, (b[1] - a[1]) / 1000 * H) / Math.max(1, nd - 1), ang: Math.atan2((b[1] - a[1]) * H, (b[0] - a[0]) * W) };
}

// ---------- AI 부탁 글
const head = (kind, ym, nd) => (kind === 'sauna' ? '사우나 파트 「출근부」' : '미화 「P/A 스케줄」') + ' 손글씨 표 사진입니다 (' + ymWord(ym) + ', 1~' + nd + '일). 칸 하나하나 확대해서 보듯 정확히 옮겨 적어 주세요. 사진이 옆으로 돌아가 있어도 표 방향대로 읽어 주세요.\n';
export function prompt1(kind, ym, nPics) {
  const nd = nDays(ym), many = nPics > 1 ? '- 사진이 ' + nPics + '장입니다 (0번부터). 종이가 여러 장이거나(예: 위 · 아래 표가 다른 종이), 같은 종이를 나눠 찍거나 확대한 사진일 수 있어요. 모두 합쳐 한 표로 읽되, 같은 사람이 여러 사진에 나오면 한 번만 넣기 (가장 크고 또렷한 사진 기준으로 읽고, 사진끼리 달라 보이면 unsure).\n- pic = 그 사람 줄 전체(1~' + nd + '일)가 다 보이는 사진 중 가장 크게 나온 사진 번호, pts 는 그 사진 기준. 줄 전체가 나온 사진이 없으면 pts 를 빼기.\n' : '';
  if (kind === 'sauna') return head(kind, ym, nd) +
`표 모양: 한 사람이 3줄(출근 · 퇴근 · 서명). 왼쪽에 NO · 성명 · 구분. 가로로 1~${nd}일.
칸 글자: A · B · C (근무조), / (사선 = 휴무), 빈칸. 다른 글자가 보이면 보이는 그대로.
규칙:
- in = 출근 줄 ${nd}칸, out = 퇴근 줄 ${nd}칸 (빈칸은 ""), sign = 서명 줄에 서명이 있으면 1 없으면 0 (${nd}개).
- 사선(/)이 옆 칸까지 길게 걸치면 사선이 시작한 칸 하나만 "/".
- 흘려 쓴 글자(B 가 h 처럼 보이는 등), 지우고 다시 쓴 칸, 수정테이프, 칸 밖으로 나간 글자, 겹친 글자, 줄이 그어진 글자는 가장 그럴듯한 값을 넣고 unsure 에 꼭 적기 (why = 이유, alt = 다른 후보). p = people 순서(0부터), row = "in" 또는 "out".
- 조금이라도 자신 없으면 unsure. 지어내지 말기. 이름은 표에 인쇄된 그대로.
- 표 밖 손글씨 메모(대체근무 등)는 notes 에 한 줄씩.
- pts = 사람마다 출근 줄의 1일 칸 가운데(a)와 ${nd}일 칸 가운데(b) 위치 [x, y] (사진 왼쪽 위 0 · 오른쪽 아래 1000).
${many}JSON 하나만 답하세요:
{"people":[{"no":"1","name":"홍길동","in":["A","B","/",""],"out":["","",""],"sign":[1,1,0],"pic":0,"pts":{"a":[120,210],"b":[960,215]}}],"unsure":[{"p":0,"row":"in","d":7,"read":"B","alt":"A","why":"흘려 써서 h처럼 보임"}],"notes":[]}`;
  return head(kind, ym, nd) +
`표 모양: 위 칸 · 아래 칸으로 나뉘어 있을 수 있음 (각각 날짜 머리줄이 있음). 맨 왼쪽 세로 글씨 = 조 (외부조 · 내부조 · 객실 · 지원 · 로비조 · 공조 등, 한 조가 여러 줄), 그 옆 성명. 가로로 1~${nd}일. 오른쪽 끝 합계 칸 = 병가 · 주휴 · 연차 · 공휴 · 계.
칸 글자: A A1 A2 B B1 C C1 D D1 E E1 (근무조 — 숫자는 글자 오른쪽 아래에 작게 붙음. A 뒤 꼬리처럼 그은 짧은 가로획은 2, 세로획은 1), 주 (주휴), 연 (연차), 공 (공휴), 대휴, 병가, 빈칸.
규칙:
- codes = ${nd}칸 (빈칸 ""). 칸 색(분홍 · 초록 · 파랑)은 무시하고 글자만.
- sums = 오른쪽 합계 숫자 그대로 {"x": 병가 칸, "주": 주휴, "연": 연차, "공": 공휴, "계": 계}. 손글씨라 0 · 6 · 8 · 9 를 잘 구분. 합계 칸 머리에 손글씨로 다른 이름(예: 대휴)이 덧써 있으면 xname 에.
- 종이를 덧붙이거나 덧칠하고 고쳐 쓴 칸, 색칠 때문에 흐린 칸, A1/A2 · E/E1 · B/B1 · C/C1 구분이 애매한 칸은 가장 그럴듯한 값을 넣고 unsure 에 꼭 적기 (p = people 순서 0부터, why = 이유, alt = 다른 후보).
- 조금이라도 자신 없으면 unsure. 지어내지 말기. 성함 칸에 손글씨로 덧쓴 이름은 보이는 대로 + notes 에 「이름 흐림」.
- 표 밖 손글씨 메모는 notes 에 한 줄씩. 아래 근무시간 안내 표는 옮기지 않기.
- pts = 사람마다 1일 칸 가운데(a)와 ${nd}일 칸 가운데(b) 위치 [x, y] (사진 왼쪽 위 0 · 오른쪽 아래 1000).
${many}JSON 하나만 답하세요:
{"xname":"","people":[{"grp":"외부조","name":"홍길동","codes":["A","주","A1",""],"sums":{"x":0,"주":5,"연":1,"공":2,"계":8},"pic":0,"pts":{"a":[100,150],"b":[880,150]}}],"unsure":[{"p":0,"d":26,"read":"A2","alt":"A1","why":"덧붙인 종이 위 흐린 글씨"}],"notes":[]}`;
}
const lineOf = (kind, r, i) => (i + '. ' + (kind === 'sauna' ? r.name + ' ' + r.sub + ' 줄' : (r.grp ? r.grp + ' ' : '') + r.name));
export function promptZoom(kind, ym, rows, d0, d1, withNames, only) {
  const nd = nDays(ym), L = [];
  rows.forEach((r, i) => { if (only && !only.includes(i)) return; L.push(lineOf(kind, r, i)); });
  return head(kind, ym, nd) +
`이 사진은 같은 표에서 ${d0}~${d1}일 부분만 잘라 크게 확대한 것입니다.${withNames ? '' : ' (성명 칸은 잘려 있을 수 있어요 — 위에서 아래 줄 차례로 맞춰 주세요)'}
읽을 줄 (위에서 아래 차례, 앞 숫자 = p — 줄마다 그 숫자 그대로):
${L.join('\n')}
${kind === 'sauna' ? '사우나는 사람마다 출근 · 퇴근 · 서명 3줄 — 서명 줄은 읽지 않기. row = "in"(출근) 또는 "out"(퇴근).\n' : '미화는 한 사람 한 줄. 위 칸 · 아래 칸 사이 날짜 머리줄은 건너뛰기. row = "in".\n'}칸 글자: ${kind === 'sauna' ? 'A · B · C · / (사선 = 휴무) · 빈칸' : 'A A1 A2 B B1 C C1 D D1 E E1 · 주 · 연 · 공 · 대휴 · 병가 · 빈칸 (작은 숫자 1 · 2 를 꼭 구분)'}
${d0}~${d1}일 칸만, 보이는 그대로. 애매한 칸은 unsure 에 (why · alt).
JSON 하나만: {"rows":[{"p":0,"row":"in","v":{"${d0}":"A","${d0 + 1}":"/"}}],"unsure":[{"p":0,"row":"in","d":${d0},"alt":"B","why":"흘려 씀"}]}`;
}
export function promptReview(kind, ym, D, d0, d1, only) {
  const nd = nDays(ym);
  const L = D.rows.map((r, i) => (only && !only.includes(i) ? null : lineOf(kind, r, i) + ': ' + r.v.slice(d0 - 1, d1).map((v, k) => (d0 + k) + '=' + (v || '빈칸')).join(' '))).filter(Boolean).join('\n');
  return head(kind, ym, nd) +
`아래는 사람이 이 사진을 보고 옮겨 적은 표 중 ${d0}~${d1}일 부분입니다 (앞 숫자 = p). 사진과 칸마다 하나하나 대조해서, 사진과 다른 칸만 알려 주세요.
${L}
- 같으면 넣지 말기. 다른 칸만 diffs 에 (photo = 사진에 보이는 글자, 빈칸이면 "", why = 짧은 이유).
- 확실히 다를 때만. 애매하면 why 에 「애매」라고 적기.
JSON 하나만: {"diffs":[{"p":0,"d":${d0},"photo":"A","why":"사진은 A"}]}`;
}

// ---------- AI 부르기 (meal.js 와 같은 방법 + 사진 여러 장)
let modelP = null;
async function getModel(cfg, name) {
  const [A, AI, AC] = await Promise.all([import(FB + 'firebase-app.js'), import(FB + 'firebase-ai.js'), import(FB + 'firebase-app-check.js')]);
  const app = A.getApp(), key = cfg.siteKey || SITE_KEY;
  if (key && !window.__inspAppCheck) {
    const P = cfg.acType === 'v3' ? AC.ReCaptchaV3Provider : AC.ReCaptchaEnterpriseProvider;
    try { AC.initializeAppCheck(app, { provider: new P(key), isTokenAutoRefreshEnabled: true }); } catch (e) { console.warn('App Check', e); }
    window.__inspAppCheck = 1;
  }
  const ai = AI.getAI(app, { backend: cfg.backend === 'dev' ? new AI.GoogleAIBackend() : new AI.VertexAIBackend(cfg.location || 'global') });
  return AI.getGenerativeModel(ai, { model: name, generationConfig: { responseMimeType: 'application/json', temperature: 0 } });
}
async function callAI(S, parts, text) {
  if (window.__fakeAI) return window.__fakeAI(parts, text);
  let cfg = {}; try { cfg = (await S.get('meta/insp_ai')) || {}; } catch (e) {}
  const names = cfg.handModel ? [cfg.handModel] : cfg.model ? [cfg.model] : MODELS;
  let err = null;
  for (const n of names) {
    try {
      if (!modelP || modelP.name !== n) modelP = { name: n, m: getModel(cfg, n) };
      const m = await modelP.m;
      const r = await m.generateContent([text].concat(parts.map(p => ({ inlineData: { data: p.b64, mimeType: 'image/jpeg' } }))));
      return JSON.parse(String(r.response.text()).replace(/^```(json)?|```$/g, '').trim());
    } catch (e) { err = e; modelP = null; if (!/not found|404|unsupported|is not supported|requires the Firebase AI API/i.test(String(e && e.message))) break; }
  }
  throw err;
}

// ---------- 사진
async function looksHeic(file) {
  if (/\.(heic|heif)$/i.test(file.name || '') || /hei[cf]/i.test(file.type || '')) return true;
  try { const b = new Uint8Array(await file.slice(4, 12).arrayBuffer()), t = String.fromCharCode.apply(null, b); return /^ftyp(heic|heix|hevc|heim|heis|hevm|hevs|mif1|msf1)/.test(t); } catch (e) { return false; }
}
const imgOf = src => new Promise((res, rej) => { const u = typeof src === 'string' ? src : URL.createObjectURL(src), im = new Image(); im.onload = () => { if (typeof src !== 'string') URL.revokeObjectURL(u); res(im); }; im.onerror = () => rej(new Error('사진을 못 읽었어요')); im.src = u; });
async function decode(file) {
  if (!file || !file.size) throw new Error('사진 파일이 비어 있어요');
  try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) {}
  try { return await imgOf(file); } catch (e) {}
  if (await looksHeic(file)) {
    try { const L = window.__heicLib || await import(HEIC_LIB); return await L.heicTo({ blob: file, type: 'bitmap' }); }
    catch (e) { throw new Error('HEIC(고효율 사진)을 바꾸지 못했어요 — 카메라 설정에서 \'고효율 사진\'을 꺼 주세요'); }
  }
  throw new Error('사진을 못 읽었어요');
}
// 이 컴퓨터에 둘 사진: 긴 쪽 4000px (확대 판독용 원본), rot = 90° 단위 돌리기
function drawTo(src, edge, rot) {
  const sw = src.width, sh = src.height, s = Math.min(1, edge / Math.max(sw, sh)), w = Math.round(sw * s), h = Math.round(sh * s), side = rot % 180 !== 0;
  const cv = document.createElement('canvas'); cv.width = side ? h : w; cv.height = side ? w : h;
  const g = cv.getContext('2d'); g.translate(cv.width / 2, cv.height / 2); g.rotate(rot * Math.PI / 180); g.drawImage(src, -w / 2, -h / 2, w, h);
  return cv;
}
const b64 = cv => { const u = cv.toDataURL('image/jpeg', 0.88); return { b64: u.slice(u.indexOf(',') + 1), w: cv.width, h: cv.height, src: u }; };
async function cropRot(src, box, maxW) {
  const im = await imgOf(src), s = Math.min(2.2, maxW / box.w), cv = document.createElement('canvas');
  cv.width = Math.round(box.w * s); cv.height = Math.round(box.h * s);
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
  g.translate(cv.width / 2, cv.height / 2); g.scale(s, s); g.rotate(-box.ang); g.translate(-box.cx, -box.cy); g.drawImage(im, 0, 0);
  return b64(cv);
}

// ---------- 이 컴퓨터에 저장 (IndexedDB) — 시험 · 막힌 브라우저는 메모리
const MEM = {};
let dbP = null;
function idb() {
  if (dbP) return dbP;
  dbP = new Promise(res => { try { const q = indexedDB.open('hub_handatt', 1); q.onupgradeneeded = () => q.result.createObjectStore('t'); q.onsuccess = () => res(q.result); q.onerror = () => res(null); } catch (e) { res(null); } });
  return dbP;
}
async function dbGet(k) { const db = await idb(); if (!db) return MEM[k] || null; return new Promise(res => { try { const q = db.transaction('t').objectStore('t').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(MEM[k] || null); } catch (e) { res(MEM[k] || null); } }); }
async function dbPut(k, v) { MEM[k] = v; const db = await idb(); if (!db) return; return new Promise(res => { try { const t = db.transaction('t', 'readwrite'); t.objectStore('t').put(v, k); t.oncomplete = () => res(); t.onerror = () => res(); } catch (e) { res(); } }); }
async function dbDel(k) { delete MEM[k]; const db = await idb(); if (!db) return; return new Promise(res => { try { const t = db.transaction('t', 'readwrite'); t.objectStore('t').delete(k); t.oncomplete = () => res(); t.onerror = () => res(); } catch (e) { res(); } }); }
const KEY = (kind, ym) => kind + '_' + ym;
const REC = (kind, ym) => 'close_rec/hand_' + kind + '_' + ym;
const recStamp = r => String((r && (r.upd || r.done)) || '');   // 서버 확정본이 마지막으로 바뀐 때 (확정 · 🗓️ 화면에서 고침)
// 서버에 올릴 확정본: 표 · 확인 안 끝난 칸 표시 · 종이 메모 · 검수 · 확정 시각만 (사진 · 칸 위치 · AI 원문 빼고)
export function recOf(D) {
  const o = v => (v == null ? '' : v);
  return { rows: D.rows.map(r => { const x = { id: r.id, no: o(r.no), name: o(r.name), v: (r.v || []).map(o) }; if (r.sub != null) x.sub = r.sub; if (r.grp != null) x.grp = r.grp; if (r.paper) x.paper = Object.fromEntries(Object.entries(r.paper).map(([k, v]) => [k, o(v)])); return x; }),
    flag: Object.fromEntries(Object.entries(D.flag || {}).map(([k, f]) => [k, { t: o(f && f.t), why: o(f && f.why) }])), notes: (D.notes || []).slice(0, 6), review: D.review ? { at: o(D.review.at), n: +D.review.n || 0 } : null, xname: o(D.xname), done: o(D.done) };
}
function col(i) { let t = ''; i++; while (i) { const m = (i - 1) % 26; t = String.fromCharCode(65 + m) + t; i = Math.floor((i - 1) / 26); } return t; }

// ---------- 엑셀 (결산 표와 같은 모양 · xlsxw.js)
// 미화 P/A 스케줄 (12/1 소장님 10월 엑셀 구조 그대로 · 디자인만 다듬음): 제목 + 결재(부소장 · 소장) · 작성자
//   위 표(외부조 · 내부조 · 객실 · 지원 …) / 아래 표(로비조 · 공조) — 날짜 · 요일 2줄 머리 · 조 칸 세로로 합침 · 오른쪽 대휴(아래는 병가) · 주휴 · 연차 · 공휴 · 계 (엑셀 수식)
//   밑에 근무조 시간표(구분 · 근무 시간 · 비고) · 오른쪽 안내 상자 · 색 범례. A4 가로 한 장
const PA_TIME = [['A', '06:30 ~ 14:30', '휴식시간 (1 + 0.5×2) 포함'], ['A1  A2', '07:00 ~ 15:00', '〃'], ['B', '08:00 ~ 16:00', '〃'], ['B1', '08:30 ~ 16:30', '〃'], ['C', '09:00 ~ 17:00', '〃'],
  ['C1', '09:30 ~ 17:30', '〃'], ['D', '10:00 ~ 18:00', '〃'], ['D1', '11:00 ~ 20:00', '〃'], ['E', '14:30 ~ 22:00', '〃'], ['E1', '22:30 ~ 05:00', '휴게시간 2시간 포함']];
const PA_NOTE = '근무시간 준수   ① 시업 · 종료 시간   ② 근무지 (담당 구역)\n\n조별 중식시간   ① 11:30 ~ 12:30   ② 12:00 ~ 13:00\n\n근무지 구분   ① A1 → B1F   ② A2 → 1F\n\n◎ 대체근무 후 휴게시간 : 10:00 ~ 22:00 (12H)';
const PA_LOW = ['로비조', '공조'];
const PA_REST = { 주: ['#FCE3D0', '#9A3412', '주휴'], 공: ['#DCE6F7', '#1E40AF', '공휴'], 연: ['#D8F0E0', '#166534', '연차'], 대휴: ['#FFF0A6', '#854D0E', '대휴'], 병가: ['#FBDDE5', '#9F1239', '병가'] };
export function paSheet(ym, D) {
  const nd = nDays(ym), NAVY = '#10233F', LINE = '#C9D3E0', D0 = 3, G = D0 + nd, T0 = G + 1, LAST = T0 + 4, LD = col(D0 + nd - 1);
  const st = o => Object.assign({ h: 'center', v: 'center', bd: { t: ['thin', LINE], b: ['thin', LINE], l: ['thin', LINE], r: ['thin', LINE] } }, o);
  const plain = o => Object.assign({ v: 'center' }, o);
  const rows = [], merge = [], heights = {};
  const put = (r, c, v, s, f) => { (rows[r] = rows[r] || [])[c] = f ? { v, s, f } : { v, s }; };
  const box = (r0, c0, r1, c1, v, s) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) put(r, c, r === r0 && c === c0 ? v : '', s); if (r1 > r0 || c1 > c0) merge.push(col(c0) + (r0 + 1) + ':' + col(c1) + (r1 + 1)); };
  // 제목 · 결재
  box(0, 1, 1, G - 1, (+ym.slice(2, 4)) + '년 P/A 스케줄  (  ' + (+ym.slice(5, 7)) + '월  )', plain({ b: 1, sz: 22, c: NAVY, h: 'center' }));
  const sg = { bd: { t: ['thin', '#94A3B8'], b: ['thin', '#94A3B8'], l: ['thin', '#94A3B8'], r: ['thin', '#94A3B8'] }, h: 'center', v: 'center' };
  box(0, T0, 1, T0, '결\n재', Object.assign({ b: 1, sz: 10, c: '#FFFFFF', bg: NAVY, wrap: 1 }, sg));
  box(0, T0 + 1, 0, T0 + 2, '부 소 장', Object.assign({ b: 1, sz: 10, c: NAVY, bg: '#E8EEF6' }, sg));
  box(0, T0 + 3, 0, T0 + 4, '소    장', Object.assign({ b: 1, sz: 10, c: NAVY, bg: '#E8EEF6' }, sg));
  box(1, T0 + 1, 1, T0 + 2, '', sg); box(1, T0 + 3, 1, T0 + 4, '', sg);
  heights[0] = 22; heights[1] = 40;
  box(2, 1, 2, 9, '작성자 :', plain({ b: 1, sz: 11, c: '#334155', h: 'left' }));
  const st2 = stat('mihwa', D);
  box(2, 10, 2, LAST, '한화리조트 해운대 · 미화   |   수기 출근부 사진 판독 (AI) → 소장 확인' + (D.done ? ' · 확정 ' + D.done.slice(5, 16).replace('T', ' ') : ''), plain({ sz: 8.5, c: '#94A3B8', h: 'right' }));
  heights[2] = 22; heights[3] = 6;
  // 표 두 개
  const up = D.rows.filter(r => !PA_LOW.includes(r.grp)), low = D.rows.filter(r => PA_LOW.includes(r.grp));
  const blocks = low.length && up.length ? [[up, '대휴'], [low, '병가']] : [[D.rows, '대휴']];
  let R = 4;
  const hdr = { b: 1, sz: 10, c: '#FFFFFF', bg: NAVY, bd: { t: ['thin', '#3B4F6B'], b: ['thin', '#3B4F6B'], l: ['thin', '#3B4F6B'], r: ['thin', '#3B4F6B'] }, h: 'center', v: 'center', wrap: 1 };
  blocks.forEach(([list, xl], bi) => {
    if (bi) { heights[R] = 10; R++; }
    const has = k => list.some(r => r.v.includes(k)), xlab = has(xl === '대휴' ? '병가' : '대휴') ? '대휴\n병가' : xl;
    box(R, 1, R + 1, 2, '성    명', hdr);
    for (let d = 1; d <= nd; d++) {
      const wd = wdOf(ym, d), red = wd === 0 || isHol(ym, d), c = D0 + d - 1;
      put(R, c, d, Object.assign({}, hdr, { c: red ? '#FFB4B4' : wd === 6 ? '#B9D3FF' : '#FFFFFF' }));
      put(R + 1, c, WD[wd], st({ b: 1, sz: 9.5, bg: red ? '#FDECEC' : wd === 6 ? '#EAF1FD' : '#EEF2F7', c: red ? '#B42318' : wd === 6 ? '#1D4ED8' : '#475467' }));
    }
    [xlab, '주\n휴', '연\n차', '공\n휴', '계'].forEach((t, k) => box(R, T0 + k, R + 1, T0 + k, xlab === t && t.length === 2 ? t[0] + '\n' + t[1] : t, Object.assign({}, hdr, k === 4 ? { bg: '#1F3A60' } : {})));
    heights[R] = 20; heights[R + 1] = 18; R += 2;
    let i = 0;
    while (i < list.length) {
      let j = i; while (j + 1 < list.length && list[j + 1].grp === list[i].grp) j++;
      const g = list[i].grp || '', n = j - i + 1;
      box(R + i, 1, R + j, 1, n >= 2 && g.length <= 4 ? g.split('').join('\n') : g, st({ b: 1, sz: g.length > 2 && n < 2 ? 8 : 10, c: NAVY, bg: '#E8EEF6', wrap: 1, shrink: n < 2 ? 1 : 0 }));
      i = j + 1;
    }
    list.forEach((r, k) => {
      const rr = R + k, cn = counts('mihwa', r), rg = 'D' + (rr + 1) + ':' + LD + (rr + 1), z = k % 2;
      put(rr, 2, r.name, st({ b: 1, sz: 10.5, c: '#0F172A', bg: z ? '#F8FAFC' : '#FFFFFF' }));
      r.v.forEach((v, di) => {
        const wd = wdOf(ym, di + 1), red = wd === 0 || isHol(ym, di + 1), P2 = PA_REST[v], f = D.flag[r.id + '|' + di];
        const base = P2 ? { bg: P2[0], c: P2[1], b: 1 } : { bg: red ? '#FFF7F7' : wd === 6 ? '#F5F8FE' : z ? '#F8FAFC' : '#FFFFFF', c: '#1E293B', b: 1 };
        if (f) Object.assign(base, { c: '#DC2626', bd: { t: ['medium', '#DC2626'], b: ['medium', '#DC2626'], l: ['medium', '#DC2626'], r: ['medium', '#DC2626'] } });
        put(rr, D0 + di, v, st(Object.assign({ sz: v.length > 2 ? 8 : 10.5 }, base)));
      });
      put(rr, G, '', plain({}));
      const cf = k2 => 'COUNTIF(' + rg + ',"' + k2 + '")';
      const tc = { sz: 10.5, b: 1, c: '#334155', bg: '#F1F5F9' };
      put(rr, T0, cn.x, st(tc), cf('대휴') + '+' + cf('병가'));
      put(rr, T0 + 1, cn['주'], st(tc), cf('주')); put(rr, T0 + 2, cn['연'], st(tc), cf('연')); put(rr, T0 + 3, cn['공'], st(tc), cf('공'));
      put(rr, T0 + 4, cn['계'], st({ sz: 11, b: 1, c: '#FFFFFF', bg: '#334E73' }), 'SUM(' + col(T0) + (rr + 1) + ':' + col(T0 + 3) + (rr + 1) + ')');
      heights[rr] = 26;
    });
    R += list.length;
  });
  // 근무조 시간표 · 안내 · 색 범례
  R++; heights[R - 1] = 18;
  const L0 = R, lh = { b: 1, sz: 10, c: '#FFFFFF', bg: NAVY, h: 'center', v: 'center', bd: hdr.bd };
  box(R, 1, R, 2, '구 분', lh); box(R, D0, R, D0 + 7, '근 무 시 간', lh); box(R, D0 + 8, R, D0 + 15, '비    고', lh); heights[R] = 20;
  PA_TIME.forEach(([k, t, b], i) => {
    const z = i % 2 ? '#F8FAFC' : '#FFFFFF';
    box(R + 1 + i, 1, R + 1 + i, 2, k, st({ b: 1, sz: 11, c: NAVY, bg: '#E8EEF6' }));
    box(R + 1 + i, D0, R + 1 + i, D0 + 7, t, st({ b: 1, sz: 11, c: '#1E293B', bg: z }));
    box(R + 1 + i, D0 + 8, R + 1 + i, D0 + 15, b, st({ sz: 9.5, c: '#475467', bg: z }));
    heights[R + 1 + i] = 20;
  });
  const NB = D0 + 17, NE = D0 + nd - 1;
  if (NE - NB >= 6) box(L0, NB, L0 + PA_TIME.length, NE, PA_NOTE, { sz: 9.5, b: 1, c: '#1E293B', bg: '#F8FAFC', wrap: 1, h: 'left', v: 'center', ind: 1, bd: { t: ['medium', NAVY], b: ['medium', NAVY], l: ['medium', NAVY], r: ['medium', NAVY] } });
  box(L0, T0, L0, LAST, '색 구분', lh);
  ['주', '연', '공', '대휴', '병가'].forEach((k, i) => {
    const P2 = PA_REST[k], rr = L0 + 1 + i * 2;
    put(rr, T0, k, st({ b: 1, sz: 10, bg: P2[0], c: P2[1] })); box(rr, T0 + 1, rr, LAST, P2[2], plain({ b: 1, sz: 10, c: '#334155', h: 'left', ind: 1 }));
  });
  R = L0 + PA_TIME.length + 2;
  if (st2.yel + st2.red) { box(R, 1, R, LAST, '빨간 테두리 칸 = 아직 확인이 안 끝난 칸 (' + (st2.yel + st2.red) + '칸)', plain({ sz: 9, b: 1, c: '#DC2626', h: 'left' })); R++; }
  if (D.notes && D.notes.length) box(R, 1, R, LAST, '종이 메모: ' + D.notes.join(' / '), plain({ sz: 9, c: '#64748B', h: 'left' }));
  for (let r = 0; r < rows.length; r++) rows[r] = rows[r] || [];
  const cols = [1.2, 4.4, 8.6].concat(Array.from({ length: nd }, () => 4.3), [1.2], [5.2, 5.2, 5.2, 5.2, 5.8]);
  return { name: (+ym.slice(2, 4)) + '년 ' + (+ym.slice(5, 7)) + '월 P·A 스케줄', rows, merge, heights, cols, pages: 1, center: 1, margin: 0.3 };
}
export function sheets(kind, ym, D) {
  const K = KINDS[kind], nd = nDays(ym), st = stat(kind, D), title = ymWord(ym) + '  ' + K.t;
  const people = kind === 'sauna' ? D.rows.filter(r => r.sub === '출근') : D.rows;
  const C = D.rows.map(r => counts(kind, r));
  const workSum = people.reduce((s, r) => s + counts(kind, r).work, 0);
  const kp = [['인원', people.length + '명'], ['근무 연인원', workSum + '일'], ['확인 필요 칸', st.yel + st.red ? (st.yel + st.red) + '칸 남음' : '없음']];
  if (kind === 'mihwa') kp.push(['합계 다른 줄', st.sums ? st.sums + '줄' : '없음 (모두 일치)']);
  const lead = kind === 'sauna' ? 3 : 2, w = 6;
  const rows = [[{ v: title, s: 'title2' }], [{ v: '한화리조트 해운대 · 유니에스   |   ' + K.paper + ' 사진 판독 (AI) → 소장 확인' + (D.done ? ' · 확정 ' + D.done.slice(5, 16).replace('T', ' ') : '') + '   |   만든 시각 ' + new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' '), s: 'sub' }], []];
  const lab = [], val = [], merge = []; let c = 0;
  kp.forEach(([k, v]) => { lab[c] = { v: k, s: 'kl' }; val[c] = { v, s: 'kv' }; for (let i = 1; i < w; i++) { lab[c + i] = { v: '', s: 'kl' }; val[c + i] = { v: '', s: 'kv' }; } merge.push(col(c) + '4:' + col(c + w - 1) + '4', col(c) + '5:' + col(c + w - 1) + '5'); c += w + 1; });
  rows.push(lab, val, []);
  const dh = Array.from({ length: nd }, (_, i) => { const wd = wdOf(ym, i + 1), red = wd === 0 || isHol(ym, i + 1); return { v: (i + 1) + '\n' + WD[wd], s: red ? 'hsun' : wd === 6 ? 'hsat' : 'hl' }; });
  const tail = kind === 'sauna' ? ['근무일수', '휴무(/)'] : ['근무', D.xname ? D.xname + '·병가' : '병가·대휴', '주휴', '연차', '공휴', '계', '종이 합계'];
  rows.push((kind === 'sauna' ? ['NO', '성  명', '구분'] : ['조', '성  명']).map(v => ({ v, s: 'hl' })).concat(dh, tail.map(v => ({ v, s: 'hl' }))));
  const hr = rows.length;
  const cellS = (r, i, k) => { const v = r.v[i], f = D.flag[r.id + '|' + i];
    if (f) return { v, s: 'yel' };
    if (!v) return { v: '', s: 'z' + k };
    if (v === '/' || v === '주' || v === '공') return { v, s: 'kh' };
    if (v === '연' || v === '대휴' || v === '병가') return { v, s: 'kt' };
    return { v, s: 'z' + k }; };
  let z = 0;
  D.rows.forEach((r, ri) => {
    const k = (kind === 'sauna' ? (r.sub === '출근' ? z++ : z - 1) : z++) % 2, cn = C[ri];
    const lead = kind === 'sauna' ? [{ v: r.sub === '출근' ? r.no : '', s: 'z' + k }, { v: r.sub === '출근' ? r.name : '', s: 'nm' + k }, { v: r.sub, s: 'z' + k }] : [{ v: r.grp, s: 'z' + k }, { v: r.name, s: 'nm' + k }];
    const t = kind === 'sauna' ? (r.sub === '출근' ? [{ v: cn.work, s: 'em0' }, { v: cn.off, s: 'z' + k }] : [{ v: cn.work || '', s: 'z' + k }, { v: '', s: 'z' + k }])
      : (() => { const sd = sumDiff(r); return [{ v: cn.work, s: 'em0' }, { v: cn.x, s: 'z' + k }, { v: cn['주'], s: 'z' + k }, { v: cn['연'], s: 'z' + k }, { v: cn['공'], s: 'z' + k }, { v: cn['계'], s: 'em0' },
        { v: sd.length ? '다름 (종이 ' + ['x', '주', '연', '공', '계'].map(q => r.paper[q] === '' ? '-' : r.paper[q]).join('·') + ')' : '일치', s: sd.length ? 'km' : 'kp' }]; })();
    rows.push(lead.concat(r.v.map((_, i) => cellS(r, i, k)), t));
  });
  const tot = Array.from({ length: nd }, (_, i) => people.filter(r => r.v[i] && !K.rest.includes(r.v[i])).length);
  rows.push([{ v: '근무 인원', s: 'tl' }].concat(Array.from({ length: lead - 1 }, () => ({ v: '', s: 'tl' })), tot.map(v => ({ v: v || '', s: 'tn' })), [{ v: workSum, s: 'tn' }], tail.slice(1).map(() => ({ v: '', s: 'tn' }))));
  merge.push('A' + rows.length + ':' + col(lead - 1) + rows.length);
  rows.push([], [{ v: '표기', s: 'sec' }],
    [{ v: kind === 'sauna' ? 'A · B · C = 근무조 · / = 휴무 · 근무일수 = 출근 줄에 근무조 글자가 있는 날' : 'A~E1 = 근무조 · 주 = 주휴 · 연 = 연차 · 공 = 공휴 · 근무 = 쉬는 글자가 아닌 날 · 계 = 병가(대휴) + 주휴 + 연차 + 공휴 · 종이 합계 = 표 오른쪽 손글씨 합계와 직접 센 값 비교', s: 'sub' }],
    [{ v: '노란 칸 = 확정할 때까지 확인이 안 끝난 칸 (사진 판독이 애매 · 검수에서 다름)', s: 'sub' }]);
  D.notes && D.notes.length && rows.push([{ v: '종이 메모: ' + D.notes.join(' / '), s: 'sub' }]);
  const sh1 = { name: K.t, rows, merge, heights: { 0: 34, 1: 18, 3: 18, 4: 30, [hr - 1]: 30 }, cols: (kind === 'sauna' ? [5, 9, 6] : [8, 9]).concat(Array.from({ length: nd }, () => 4.4), tail.map((t, i) => (i === tail.length - 1 && kind === 'mihwa' ? 22 : 7.5))), freeze: hr, freezeCol: lead, rowH: 18 };
  // 확인 기록 — AI 판독에서 바뀐 칸 · 남은 칸
  const r2 = [[{ v: ymWord(ym) + '  ' + K.t + ' — 확인 기록', s: 'title2' }], [{ v: 'AI 가 읽은 값과 최종 값이 다른 칸 · 아직 확인 안 된 칸', s: 'sub' }], []];
  r2.push(['성  명', '구분', '날짜', 'AI 판독', '최종', '상태', '이유'].map(v => ({ v, s: 'hl' })));
  const h2 = r2.length; let q = 0;
  D.rows.forEach(r => r.v.forEach((v, i) => {
    const k = r.id + '|' + i, f = D.flag[k], a = D.ai && D.ai[k] != null ? D.ai[k] : null;
    if (!f && (a == null || a === v)) return;
    const z2 = q++ % 2;
    r2.push([{ v: r.name, s: 'nm' + z2 }, { v: kind === 'sauna' ? r.sub : r.grp, s: 'z' + z2 }, { v: (+ym.slice(5, 7)) + '/' + (i + 1) + ' (' + WD[wdOf(ym, i + 1)] + ')', s: 'z' + z2 }, { v: a == null ? v : a || '빈칸', s: 'z' + z2 }, { v: v || '빈칸', s: f ? 'yel' : 'em0' },
      { v: f ? (f.t === 'rv' ? '검수: 사진과 다름' : '확인 필요') : '소장 고침', s: f ? 'km' : 'kp' }, { v: f ? f.why : '', s: 'nm' + z2 }]);
  }));
  if (r2.length === h2) r2.push([{ v: 'AI 판독 그대로 · 고친 칸 없음', s: 'sub' }]);
  const sh2 = { name: '확인 기록', rows: r2, merge: [], heights: { 0: 34 }, cols: [10, 8, 11, 9, 9, 16, 50], freeze: h2 };
  return kind === 'mihwa' ? [paSheet(ym, D), sh1, sh2] : [sh1, sh2];
}

// ---------- 화면
const CSS = `
.ha-card .ha-ym{display:flex;align-items:center;gap:10px;margin:0 0 10px}.ha-card .ha-ym b{font-size:16px}
.ha-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ha-two button{display:flex;flex-direction:column;align-items:flex-start;gap:3px;text-align:left;border:1.5px solid var(--line);background:var(--surface);border-radius:14px;padding:12px 14px;cursor:pointer;font:inherit;color:var(--ink)}
.ha-two button:hover{border-color:var(--brand)}.ha-two b{font-size:16px}.ha-two small{font-size:12.5px;color:var(--muted)}.ha-two small.w{color:#9C5A11;font-weight:700}.ha-two small.ok{color:var(--ok);font-weight:700}
#hap{position:fixed;inset:0;z-index:58;background:var(--bg);display:flex;flex-direction:column}
#hap .ha-bar{display:flex;align-items:center;gap:10px;padding:calc(8px + env(safe-area-inset-top)) 14px 8px;background:var(--navy);color:#fff;flex:none}
#hap .ha-bar b{font-size:16px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#hap .ha-bar button{white-space:nowrap;flex:none}#hap .ha-bar .sp{flex:1}#hap .ha-bar button{border:1.5px solid #ffffff55;background:none;color:#fff;border-radius:10px;padding:6px 12px;font:700 13px inherit;cursor:pointer}
#hap .ha-body{flex:1;overflow:auto;padding:12px 14px 120px}
.ha-steps{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}.ha-steps span{padding:4px 10px;border-radius:99px;background:#EEF2F8;color:#6B7280;font-size:12.5px;font-weight:700}.ha-steps span.on{background:var(--navy);color:#fff}.ha-steps span.dn{background:#E3F4EA;color:#1E6B47}
.ha-box{background:var(--surface);border-radius:16px;padding:14px;box-shadow:var(--shadow);margin:0 0 12px}.ha-box h3{margin:0 0 8px;font-size:15px}
.ha-pics{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-start}.ha-pic{position:relative;border:1.5px solid var(--line);border-radius:10px;overflow:hidden;background:#fff}.ha-pic img{display:block;max-height:150px;max-width:220px}
.ha-pic .bt{position:absolute;right:4px;top:4px;display:flex;gap:4px}.ha-pic .bt button{border:0;border-radius:8px;background:#10233Fcc;color:#fff;font-size:13px;width:28px;height:28px;cursor:pointer}.ha-pic i{position:absolute;left:4px;top:4px;background:#10233Fcc;color:#fff;font-style:normal;font-size:11px;border-radius:6px;padding:1px 6px}
.ha-add{width:120px;height:120px;border:2px dashed var(--line);border-radius:10px;background:none;cursor:pointer;font:700 13px inherit;color:var(--muted)}
.ha-pics.sm img{max-height:64px;max-width:120px}.ha-pics.sm .ha-add{width:84px;height:64px;font-size:11px}.ha-pics.sm .ha-pic .bt button{width:22px;height:22px;font-size:11px}.ha-pics.sm .ha-pic i{display:none}
.ha-tips{font-size:12.5px;color:var(--muted);margin:8px 0 0;line-height:1.5}
.ha-wipe{margin-top:10px;border:1.5px solid #F2C4C0;background:#FFF6F5;border-radius:12px;padding:12px}.ha-wipe b{display:block;color:#B3261E}.ha-wipe>small{color:var(--muted)}.ha-acts .ha-wbtn{flex:0 1 140px}.ha-acts .big-btn small{font-weight:500;font-size:12px;opacity:.8}
.ha-acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.ha-acts .big-btn{width:auto;flex:1 1 180px;min-height:46px;font-size:15px}
.ha-busy{padding:14px;border-radius:12px;background:#FFF8E1;color:#7A5B00;font-weight:700}.ha-busy small{display:block;font-weight:500;margin-top:4px}
.ha-err{padding:10px 12px;border-radius:12px;background:var(--warn-soft);color:var(--warn);font-weight:700;margin:8px 0}
.ha-sum{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px}.ha-sum span{padding:6px 12px;border-radius:10px;background:#EEF2F8;font-size:13px;font-weight:700}.ha-sum span.y{background:#FFF4C2;color:#7A5B00}.ha-sum span.r{background:#FDECEC;color:#B3261E}.ha-sum span.g{background:#E3F4EA;color:#1E6B47}
.ha-leg{font-size:12px;color:var(--muted);margin:6px 0 0}.ha-leg i{display:inline-block;width:12px;height:12px;border-radius:3px;vertical-align:-2px;margin:0 3px 0 8px}
.ha-wrap{overflow:auto;max-height:calc(100vh - 260px);border:1px solid var(--line);border-radius:12px;background:#fff}
table.ha-t{border-collapse:separate;border-spacing:0;font-size:12.5px}table.ha-t th,table.ha-t td{border-right:1px solid #E5E9F0;border-bottom:1px solid #E5E9F0;padding:0;text-align:center;height:30px;min-width:31px;white-space:nowrap}
table.ha-t thead th{position:sticky;top:0;z-index:3;background:#10233F;color:#fff;font-size:11.5px;line-height:1.1;padding:3px 2px}table.ha-t thead th.sat{color:#BFD7FF}table.ha-t thead th.sun{color:#FFC2C2}
table.ha-t .nm{position:sticky;left:0;z-index:2;background:#F7F9FC;text-align:left;padding:0 8px;font-weight:700;min-width:78px;cursor:pointer}table.ha-t thead th.nm{z-index:4;background:#10233F}
table.ha-t .nm small{display:block;font-size:10.5px;color:#6B7280;font-weight:600}
table.ha-t td.c{cursor:pointer;font-weight:700;font-size:13px}table.ha-t td.c:hover{box-shadow:inset 0 0 0 2px var(--navy)}table.ha-t td.we{background:#FDF6F6}
table.ha-t td.rs{color:#9AA7B4}table.ha-t td.lv{color:#9C5A11;background:#FFF0DA}
table.ha-t td.y{background:#FFF0A8!important;color:#5C4500;box-shadow:inset 0 0 0 1.5px #E0B400}table.ha-t td.r{background:#FDD9D9!important;color:#9B1C1C;box-shadow:inset 0 0 0 1.5px #E35D5D}
table.ha-t td.ed{position:relative}table.ha-t td.ed::after{content:'';position:absolute;right:2px;top:2px;width:6px;height:6px;border-radius:50%;background:#1D4ED8}
table.ha-t td.on{box-shadow:inset 0 0 0 3px #E8730C!important}
table.ha-t td.s{background:#F3F6FB;font-weight:800;min-width:38px;padding:0 4px}table.ha-t td.s.bad{background:#FDECEC;color:#B3261E}table.ha-t td.s.good{background:#E3F4EA;color:#1E6B47}
table.ha-t td.pp{cursor:pointer;color:#475467;font-weight:600}table.ha-t tr.sub2 .nm{font-weight:500;color:#6B7280}
table.ha-t tfoot td{position:sticky;bottom:0;background:#EAF0F6;font-weight:800;z-index:1}table.ha-t tfoot td.nm{z-index:3}
#hapop{position:fixed;z-index:62;background:#fff;border:1px solid var(--line);border-radius:14px;box-shadow:0 12px 36px #0e1e3650;padding:10px;width:340px;max-width:calc(100vw - 16px)}
#hapop .ph{display:flex;align-items:center;gap:6px;font-size:14px;margin:0 0 6px}#hapop .ph small{color:var(--muted)}#hapop .ph button{margin-left:auto;border:0;background:none;font-size:18px;cursor:pointer}
#hapop canvas{display:block;width:100%;border-radius:8px;background:#F3F4F6;margin:0 0 6px}#hapop .why{font-size:12.5px;border-radius:8px;padding:6px 8px;margin:0 0 6px;background:#FFF8D6;color:#6B5200}#hapop .why.r{background:#FDECEC;color:#9B1C1C}
#hapop .cds{display:flex;flex-wrap:wrap;gap:4px}#hapop .cds button{min-width:40px;height:36px;border:1.5px solid var(--line);border-radius:9px;background:#fff;font:800 14px inherit;cursor:pointer}#hapop .cds button.cur{background:var(--navy);color:#fff;border-color:var(--navy)}#hapop .cds button.alt{border-color:#E0B400;background:#FFF8D6}
#hapop .row{display:flex;gap:6px;margin-top:8px}#hapop .row input{flex:1;min-width:0;border:1.5px solid var(--line);border-radius:9px;padding:6px 8px;font:inherit}#hapop .row button{border:0;border-radius:9px;padding:6px 12px;font:800 13px inherit;cursor:pointer;background:#EEF2F8}#hapop .row button.ok{background:#1E8E3E;color:#fff}
#hapop .nav{display:flex;gap:6px;margin-top:8px}#hapop .nav button{flex:1;border:1.5px solid var(--line);border-radius:9px;background:#fff;padding:6px;font:700 13px inherit;cursor:pointer}
.ha-notes{font-size:13px;margin:8px 0 0;padding-left:18px;color:#475467}
.ha-full img{max-width:100%;border-radius:10px;border:1px solid var(--line)}
@media (max-width:700px){.ha-two{grid-template-columns:1fr}.ha-wrap{max-height:none}}
`;

export const _int = { cropRot, imgOf, drawTo, b64 };
export function setupHand(c) {
  const { S, esc, ymd } = c;
  if (!document.getElementById('ha-css')) { const s = document.createElement('style'); s.id = 'ha-css'; s.textContent = CSS; document.head.appendChild(s); }
  const thisYm = () => ymd().slice(0, 7);
  let ym = shiftYm(thisYm(), -1);   // 결산은 보통 지난달
  const srv = {};   // ☁ 앱 기록 { 'sauna_2026-10': 서버 문서 | null | {err} }
  const sum = {};   // 카드에 보일 상태 { 'sauna_2026-10': {...} }
  let P = null;     // 열린 창 { kind, ym, D, busy, err, msg, sel, full }
  async function peek() {
    const m0 = ym;
    for (const k of Object.keys(KINDS)) { const D = await dbGet(KEY(k, ym)); sum[KEY(k, ym)] = D ? { st: stat(k, D), done: D.done || '', n: D.rows.length, pics: (D.photos || []).length } : null; }
    c.draw();
    for (const k of Object.keys(KINDS)) { let r = null; try { r = await c.S.get(REC(k, m0)); } catch (e) { r = { err: (e && (e.code || e.message)) || 'x' }; } srv[KEY(k, m0)] = r; }
    c.draw();
  }
  let peeked = '';
  function html() {
    if (peeked !== ym) { peeked = ym; peek(); }
    const cloud = k => { const r = srv[KEY(k, ym)]; if (r === undefined || (r && r.err)) return '';
      const s = sum[KEY(k, ym)];
      if (!r) return s && s.done ? '<small class="w">☁ 앱 기록 없음 — 창을 열고 「✅ 확정」을 다시 누르면 남아요</small>' : '';
      const same = s && s.done && s.done === r.done;
      return '<small class="ok">☁ 앱 기록 · 확정 ' + esc(String(r.done || '').slice(5, 16).replace('T', ' ')) + (r.by ? ' · ' + esc(r.by) : '') + (r.upd ? ' · 고침 ' + esc(String(r.upd).slice(5, 16).replace('T', ' ')) : '') + (s && s.done && !same && !r.upd ? ' (이 컴퓨터 확정과 다름)' : '') + '</small>'; };
    const line0 = k => { const s = sum[KEY(k, ym)], r = srv[KEY(k, ym)];
      if (!s && r && !r.err) return '<small class="ok">✅ 확정 · ' + ((r.D && r.D.rows) || []).length + '줄 (다른 컴퓨터)</small>';
      if (!s) return '<small>' + (sum.hasOwnProperty(KEY(k, ym)) ? '아직 없음 · 출근부 사진을 올려 주세요' : '…') + '</small>';
      if (s.done) return '<small class="ok">✅ 확정 · ' + s.n + '줄</small>';
      if (!s.n) return '<small>사진 ' + s.pics + '장 · 판독 전</small>';
      const left = s.st.yel + s.st.red;
      return '<small class="' + (left || s.st.sums ? 'w' : 'ok') + '">' + (left ? '확인할 칸 ' + left + '개' : '확인 끝') + (s.st.sums ? ' · 합계 다른 줄 ' + s.st.sums : '') + '</small>'; };
    const line = k => line0(k) + cloud(k);
    return '<div class="card ha-card"><h2>🧖 사우나 · 🧹 미화 근태현황</h2><p class="note" style="margin:0 0 12px">손으로 쓴 출근부 사진을 올리면 AI가 표로 옮겨요. 애매한 칸은 노란색으로 알려 주고, 고친 뒤 「다시 검수」로 한 번 더 대조해요. 엑셀로 받을 수 있어요.</p>' +
      '<div class="ha-ym"><button class="ref" data-ha="prev" aria-label="이전 달">‹</button><b>' + ymWord(ym) + '</b><button class="ref" data-ha="next" aria-label="다음 달"' + (ym >= thisYm() ? ' disabled' : '') + '>›</button></div>' +
      '<div class="ha-two">' + Object.keys(KINDS).map(k => '<button data-ha="open" data-k="' + k + '"><b>' + KINDS[k].ic + ' ' + KINDS[k].t + '</b>' + line(k) + '</button>').join('') + '</div>' +
      '<a class="big-btn sec linkbtn" href="./hand/view.html#' + ym + '" style="margin-top:10px">🗓️ 확정 스케줄 보기 · 고치기 <small>(어느 기기에서든)</small></a>' +
      '<p class="note">작업 중인 사진과 표는 이 컴퓨터에만 저장돼요. 「✅ 확정」한 표는 ☁ 앱에도 기록돼요 (사진은 빼고 · 소장 · 부소장만 봄) — 다른 컴퓨터에서도 보고 엑셀로 받을 수 있어요.</p></div>';
  }

  // ----- 창
  async function open(kind) {
    let D = await dbGet(KEY(kind, ym)), ro = false, pulled = '';
    let r = srv[KEY(kind, ym)]; if (r === undefined || (r && r.err)) { try { r = await S.get(REC(kind, ym)); srv[KEY(kind, ym)] = r; } catch (e) { r = null; } }
    if (!D) {
      if (r && r.D && (r.D.rows || []).length) { ro = true; D = Object.assign({ photos: [], ai: {}, flag: {}, notes: [] }, JSON.parse(JSON.stringify(r.D))); D.rows.forEach(x => { x.pts = null; }); }
    } else if (r && r.D && (r.D.rows || []).length && recStamp(r) > (D.syncAt || D.done || '')) {
      // 12/1: 🗓️ 확정 스케줄 화면(hand/view.html · 다른 기기)에서 고친 게 더 새것 → 표는 그걸로, 사진 · 칸 위치(pts)는 이 컴퓨터 것 그대로
      const pts = {}; D.rows.forEach(x => { pts[x.id] = x.pts; });
      const R = JSON.parse(JSON.stringify(r.D));
      D = Object.assign({}, D, { rows: R.rows.map(x => Object.assign(x, { pts: pts[x.id] || null })), flag: R.flag || {}, notes: R.notes || D.notes || [], done: R.done || D.done, syncAt: recStamp(r) });
      await dbPut(KEY(kind, ym), JSON.parse(JSON.stringify(D)));
      pulled = '☁ ' + (r.upd ? (r.updBy || '') + ' ' + String(r.upd).slice(5, 16).replace('T', ' ') + '에 확정 스케줄 화면에서 고친' : '다른 기기에서 확정한') + ' 표를 받아왔어요 (사진은 이 컴퓨터 것 그대로).';
    }
    D = D || { photos: [], rows: [], flag: {}, ai: {}, notes: [] };
    P = { kind, ym, D, ro, busy: '', err: '', msg: pulled, sel: null };
    document.body.classList.add('sb-lock'); draw();
    try { history.pushState(Object.assign({}, history.state, { hap: 1 }), ''); } catch (e) {}
  }
  function closeNow() { const el = document.getElementById('hap'); if (el) el.remove(); popClose(); P = null; document.body.classList.remove('sb-lock'); peeked = ''; c.draw(); }
  function close() { if (P && P.busy) return; if (history.state && history.state.hap) { history.back(); return; } closeNow(); }
  window.addEventListener('popstate', () => { if (P && !(history.state && history.state.hap)) { if (P.busy) { try { history.pushState(Object.assign({}, history.state, { hap: 1 }), ''); } catch (e) {} return; } closeNow(); } });
  const save = () => { if (!P) return Promise.resolve(); P.D.at = Date.now(); return dbPut(KEY(P.kind, P.ym), JSON.parse(JSON.stringify(P.D))); };

  function stepsHtml(D) {
    const s = stat(P.kind, D), has = D.rows.length, step = !D.photos.length ? 0 : !has ? 1 : D.done ? 4 : D.review ? 3 : 2;
    return '<div class="ha-steps">' + ['① 사진 올리기', '② AI 판독', '③ 확인 · 수정', '④ 다시 검수', '⑤ 확정 · 엑셀'].map((t, i) => '<span class="' + (i < step ? 'dn' : i === step ? 'on' : '') + '">' + t + '</span>').join('') + '</div>';
  }
  function picsHtml(D) {
    return '<div class="ha-pics' + (D.rows.length ? ' sm' : '') + '">' + D.photos.map((p, i) => '<div class="ha-pic"><img src="' + p.src + '" alt="출근부 사진 ' + (i + 1) + '"><i>' + (i + 1) + '</i><span class="bt"><button data-ha="rot" data-i="' + i + '" title="오른쪽으로 돌리기">↻</button><button data-ha="pview" data-i="' + i + '" title="크게 보기">🔍</button><button data-ha="pdel" data-i="' + i + '" title="빼기">✕</button></span></div>').join('') +
      (D.photos.length < MAXPIC ? '<button class="ha-add" data-ha="pick">📷<br>' + (D.photos.length ? (D.rows.length ? '사진 더' : '사진 더<br><small>(' + D.photos.length + '/' + MAXPIC + '장)</small>') : '사진 올리기') + '</button>' : '') + '</div>';
  }
  function tableHtml(D) {
    const kind = P.kind, nd = nDays(P.ym), K = KINDS[kind];
    const dh = Array.from({ length: nd }, (_, i) => { const w = wdOf(P.ym, i + 1); return '<th class="' + (w === 0 || isHol(P.ym, i + 1) ? 'sun' : w === 6 ? 'sat' : '') + '">' + (i + 1) + '<br>' + WD[w] + '</th>'; }).join('');
    const tail = kind === 'sauna' ? ['근무', '휴무'] : ['근무', D.xname || '병가', '주휴', '연차', '공휴', '계'];
    let h = '<div class="ha-wrap"><table class="ha-t"><thead><tr><th class="nm">' + (kind === 'sauna' ? '성명 · 구분' : '조 · 성명') + '</th>' + dh + tail.map(t => '<th>' + esc(t) + '</th>').join('') + (kind === 'mihwa' ? '<th>종이 합계<br><small>병·주·연·공·계</small></th>' : '') + '</tr></thead><tbody>';
    D.rows.forEach((r, ri) => {
      const cn = counts(kind, r), sd = kind === 'mihwa' ? sumDiff(r) : [];
      h += '<tr class="' + (kind === 'sauna' && r.sub !== '출근' ? 'sub2' : '') + '"><td class="nm" data-ha="row" data-r="' + ri + '">' + (kind === 'sauna' ? (r.sub === '출근' ? esc(r.name || '(이름)') : '') + '<small>' + esc(r.sub) + '</small>' : esc(r.name || '(이름)') + '<small>' + esc(r.grp || '') + '</small>') + '</td>';
      r.v.forEach((v, i) => {
        const k = r.id + '|' + i, f = D.flag[k], w = wdOf(P.ym, i + 1), a = D.ai && D.ai[k];
        const cl = ['c', w === 0 || w === 6 || isHol(P.ym, i + 1) ? 'we' : '', f ? (f.t === 'rv' ? 'r' : 'y') : '', a != null && a !== v ? 'ed' : '', K.rest.includes(v) ? (v === '연' || v === '대휴' || v === '병가' ? 'lv' : 'rs') : '', P.sel && P.sel.r === ri && P.sel.i === i ? 'on' : ''].filter(Boolean).join(' ');
        h += '<td class="' + cl + '" data-ha="cell" data-r="' + ri + '" data-i="' + i + '"' + (f ? ' title="' + esc(f.why) + '"' : '') + '>' + esc(v) + '</td>';
      });
      if (kind === 'sauna') h += '<td class="s">' + (r.sub === '출근' ? cn.work : cn.work || '') + '</td><td class="s">' + (r.sub === '출근' ? cn.off : '') + '</td>';
      else {
        const sc = q => '<td class="s' + (sd.includes(q) ? ' bad' : '') + '"' + (sd.includes(q) ? ' title="종이 ' + esc(r.paper[q]) + '"' : '') + '>' + cn[q] + '</td>';
        h += '<td class="s">' + cn.work + '</td>' + sc('x') + sc('주') + sc('연') + sc('공') + sc('계') +
          '<td class="s pp ' + (sd.length ? 'bad' : 'good') + '" data-ha="paper" data-r="' + ri + '" title="눌러서 종이 합계 고치기">' + ['x', '주', '연', '공', '계'].map(q => r.paper[q] === '' || r.paper[q] == null ? '-' : r.paper[q]).join('·') + (sd.length ? ' ✗' : ' ✓') + '</td>';
      }
      h += '</tr>';
    });
    const ppl = kind === 'sauna' ? D.rows.filter(r => r.sub === '출근') : D.rows;
    h += '</tbody><tfoot><tr><td class="nm">근무 인원</td>' + Array.from({ length: nd }, (_, i) => '<td>' + (ppl.filter(r => r.v[i] && !K.rest.includes(r.v[i])).length || '') + '</td>').join('') + '<td>' + ppl.reduce((s, r) => s + counts(kind, r).work, 0) + '</td>' + tail.slice(1).map(() => '<td></td>').join('') + (kind === 'mihwa' ? '<td></td>' : '') + '</tr></tfoot></table></div>';
    return h;
  }
  function body() {
    const D = P.D, K = KINDS[P.kind], s = stat(P.kind, D);
    let h = P.ro ? '' : stepsHtml(D);
    if (P.err) h += '<div class="ha-err">' + esc(P.err) + '</div>';
    if (P.msg) h += '<div class="ha-busy" style="background:#E3F4EA;color:#1E6B47">' + esc(P.msg) + '</div>';
    if (P.ro) h += '<div class="ha-box ha-ro"><h3>☁ 앱 기록 (다른 컴퓨터에서 확정한 표)</h3><p class="note" style="margin:0">확정 ' + esc(String(D.done || '').slice(5, 16).replace('T', ' ')) + ' · 사진은 확정한 컴퓨터에만 있어요. 여기선 보기 · 엑셀 받기만 돼요. 칸을 고치려면 <a href="./hand/view.html#' + P.ym + '"><b>🗓️ 확정 스케줄 보기 · 고치기</b></a>에서 하세요.</p>';
    else h += '<div class="ha-box"><h3>📷 ' + esc(K.paper) + ' 사진</h3>' + picsHtml(D) +
      (D.rows.length ? '' : '<p class="ha-tips">종이를 평평하게 두고 위에서, 그림자 없이 찍어 주세요. 사진은 ' + MAXPIC + '장까지 — 종이가 두 장이면 장마다 찍고, 칸이 작으면 가까이 나눠 찍어 같이 올리면 더 정확해요. 한 사람 줄(1일~말일)이 끊기지 않고 다 나온 사진이 하나는 있어야 확대 판독이 돼요.</p>');
    if (P.busy) h += '<div class="ha-busy" style="margin-top:10px">⏳ ' + esc(P.busy) + '<small>사진이 크면 1~3분 걸려요. 이 창을 닫지 말아 주세요.</small></div>';
    else if (P.wipe) h += '<div class="ha-wipe"><b>🗑 초기화 — 무엇을 지울까요?</b><small>지운 것은 되돌릴 수 없어요.</small><div class="ha-acts">' +
      (D.rows.length ? '<button class="big-btn sec" data-ha="wipe1">📋 판독한 표만 지우기<br><small>사진은 남겨요 → 사진 더 올리고 다시 판독</small></button>' : '') +
      '<button class="big-btn sec" data-ha="wipe2" style="color:#B3261E">🗑 사진 · 표 모두 지우기<br><small>처음 상태로</small></button><button class="big-btn sec" data-ha="wipe0">취소</button></div></div>';
    else if (D.photos.length) h += '<div class="ha-acts"><button class="big-btn' + (D.rows.length ? ' sec' : '') + '" data-ha="read">' + (D.rows.length ? '↻ 처음부터 다시 판독' : '🔎 AI 판독 시작') + '</button><button class="big-btn sec ha-wbtn" data-ha="wipe">🗑 초기화</button></div>';
    h += '</div>';
    if (!D.rows.length) return h;
    const left = s.yel + s.red;
    h += '<div class="ha-box"><h3>📋 판독 결과 <small style="color:var(--muted);font-weight:500">' + (P.kind === 'sauna' ? D.rows.filter(r => r.sub === '출근').length : D.rows.length) + '명</small></h3>' +
      '<div class="ha-sum">' + (s.yel ? '<span class="y">🟨 확인할 칸 ' + s.yel + '개</span>' : '') + (s.red ? '<span class="r">🟥 검수에서 다른 칸 ' + s.red + '개</span>' : '') +
      (P.kind === 'mihwa' ? (s.sums ? '<span class="r">합계 다른 줄 ' + s.sums + '줄</span>' : '<span class="g">✓ 종이 합계 모두 일치</span>') : '') +
      (!left && !s.sums ? '<span class="g">✓ 확인할 칸 없음</span>' : '') + (D.review ? '<span>검수 ' + esc(D.review.at.slice(5, 16).replace('T', ' ')) + ' · 다른 칸 ' + D.review.n + '</span>' : '') + (D.done ? '<span class="g">✅ 확정 ' + esc(D.done.slice(5, 16).replace('T', ' ')) + '</span>' : '') + '</div>' +
      '<p class="note" style="margin:0 0 8px">칸을 누르면 사진의 그 부분이 크게 떠요. 글자를 고르거나 「맞아요」를 누르면 노란색이 풀려요. 이름 칸을 누르면 이름 고치기 · 줄 빼기.</p>' +
      tableHtml(D) +
      '<p class="ha-leg">표기:<i style="background:#FFF0A8;box-shadow:inset 0 0 0 1.5px #E0B400"></i>AI가 애매하다고 본 칸<i style="background:#FDD9D9;box-shadow:inset 0 0 0 1.5px #E35D5D"></i>다시 검수에서 사진과 다른 칸<i style="background:#1D4ED8;border-radius:50%;width:8px;height:8px"></i>소장님이 고친 칸</p>' +
      (D.notes && D.notes.length ? '<ul class="ha-notes">' + D.notes.map(n => '<li>종이 메모: ' + esc(n) + '</li>').join('') + '</ul>' : '') +
      (P.ro ? '<div class="ha-acts"><button class="big-btn" data-ha="xlsx">⬇ 엑셀로 받기</button></div>' : '<div class="ha-acts"><button class="big-btn sec" data-ha="addrow">＋ 사람 줄 더하기</button>' + (P.busy ? '' : '<button class="big-btn sec" data-ha="review">🔁 다시 검수</button><button class="big-btn sec" data-ha="xlsx">⬇ 엑셀로 받기</button><button class="big-btn" data-ha="done">' + (D.done ? '✅ 확정됨 (다시 확정)' : '✅ 확정') + '</button>') + '</div>') +
      '<p class="note">「다시 검수」 = 지금 표(고친 것 포함)를 사진과 한 번 더 대조해요. 사진과 다른 칸은 빨간색으로 알려 줘요.' + (P.kind === 'mihwa' ? ' 오른쪽 종이 합계와 직접 센 값도 늘 비교해요.' : '') + '</p></div>';
    return h;
  }
  function draw() {
    if (!P) return;
    let el = document.getElementById('hap');
    const sc = el && el.querySelector('.ha-body') ? el.querySelector('.ha-body').scrollTop : 0, tw = el && el.querySelector('.ha-wrap'), tsl = tw ? tw.scrollLeft : 0, tst = tw ? tw.scrollTop : 0;
    if (!el) { el = document.createElement('div'); el.id = 'hap'; el.setAttribute('role', 'dialog'); document.body.appendChild(el); }
    const K = KINDS[P.kind];
    el.innerHTML = '<div class="ha-bar"><b>' + K.ic + ' ' + esc(K.t) + ' · ' + ymWord(P.ym) + '</b><span class="sp"></span>' + (!P.ro && (P.D.photos.length || P.D.rows.length) ? '<button data-ha="wipe" title="이 달 사진 · 표 지우기">🗑 초기화</button>' : '') + '<button data-ha="x">✕ 닫기</button></div><div class="ha-body">' + body() + '</div>';
    const b = el.querySelector('.ha-body'); if (b) b.scrollTop = sc;
    const w2 = el.querySelector('.ha-wrap'); if (w2) { w2.scrollLeft = tsl; w2.scrollTop = tst; }
  }

  // ----- 사진 고르기 · 돌리기
  function pick() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true; inp.style.display = 'none';
    inp.addEventListener('change', async () => { const fs = [...(inp.files || [])]; inp.remove(); for (const f of fs) await addPic(f); });
    document.body.appendChild(inp); inp.click();
  }
  async function addPic(file) {
    if (!P || P.D.photos.length >= MAXPIC) return;
    P.err = ''; P.busy = '사진 준비 중…'; draw();
    try { const bmp = await decode(file); const cv = drawTo(bmp, 4000, 0); if (bmp.close) try { bmp.close(); } catch (e) {} const o = b64(cv); P.D.photos.push({ src: o.src, w: o.w, h: o.h }); await save(); }
    catch (e) { P.err = e && e.message || '사진을 못 읽었어요'; }
    P.busy = ''; draw();
  }
  async function rotate(i) {
    const p = P.D.photos[i]; if (!p) return;
    P.busy = '사진 돌리는 중…'; draw();
    const im = await imgOf(p.src), o = b64(drawTo(im, 4000, 90));
    P.D.photos[i] = { src: o.src, w: o.w, h: o.h };
    P.D.rows.forEach(r => { if (r.pts && (+r.pts.pic || 0) === i) r.pts = null; });   // 그 사진 위치가 바뀜 → 칸 확대 위치 다시 판독해야
    P.busy = ''; await save(); draw();
  }

  // ----- 판독
  const small = async (p, edge) => { const im = await imgOf(p.src); return b64(drawTo(im, edge, 0)); };
  async function read() {
    const D = P.D, kind = P.kind, ymm = P.ym, nd = nDays(ymm);
    if (D.rows.length && !confirm('지금 표(고친 칸 포함)를 지우고 처음부터 다시 판독할까요?')) return;
    P.err = ''; P.msg = '';
    try {
      P.busy = 'AI가 사진 전체를 읽는 중… (1/3)'; draw();
      const edge = D.photos.length > 4 ? 2400 : 3072;   // 사진 많으면 조금 작게 (한 번에 보내는 크기 제한)
      const parts = []; for (const p of D.photos) parts.push(await small(p, edge));
      const j = await callAI(S, parts, prompt1(kind, ymm, parts.length));
      const R = fromAI(kind, ymm, j, parts.length);
      if (!R.rows.length) throw new Error('표에서 사람 줄을 못 찾았어요. 표 전체가 나오게, 정면에서 다시 찍어 올려 주세요.');
      const N = { rows: R.rows, flag: R.flag, notes: R.notes, xname: R.xname, ai: {}, photos: D.photos };
      // 확대 판독 (사진마다 그 사진에 나온 줄만 · 왼쪽 반 · 오른쪽 반)
      const half = Math.ceil(nd / 2), plan = [[1, half], [half, nd]];
      const jobs = picGroups(N.rows).filter(g => g.pic >= 0 && D.photos[g.pic]), tot = 1 + jobs.length * plan.length;
      let used = 0, drop = 0, step = 1;
      for (const g of jobs) {
        const ph = D.photos[g.pic], rows = g.idx.map(i => N.rows[i]);
        for (let k = 0; k < plan.length; k++) {
          const [d0, d1] = plan[k], box = zoomBox(kind, rows, nd, ph.w, ph.h, d0, d1);
          step++; if (!box) continue;
          P.busy = 'AI가 ' + (jobs.length > 1 ? (g.pic + 1) + '번 사진 ' : '') + d0 + '~' + d1 + '일 부분을 확대해서 읽는 중… (' + step + '/' + tot + ')'; draw();
          const crop = await cropRot(ph.src, box, 2600);
          let z = null; try { z = await callAI(S, [crop], promptZoom(kind, ymm, N.rows, d0, d1, d0 === 1, g.idx)); } catch (e) { console.warn('확대 판독', e); }
          if (!z) continue;
          const map = g.idx.map(i => ({ pi: i, any: 1, id: N.rows[i].id }));
          if (mergeZoom(kind, N, map, z, [d0, d1])) used++; else drop++;
        }
      }
      N.rows.forEach(r => r.v.forEach((v, i) => { N.ai[r.id + '|' + i] = v; }));
      P.D = N; await save();
      const s = stat(kind, N);
      P.msg = '판독 끝 — ' + (kind === 'sauna' ? N.rows.filter(r => r.sub === '출근').length : N.rows.length) + '명' + (used ? ' · 확대 판독 ' + used + '번 대조' : ' · 확대 판독 못 함 (전체 사진만)') + (drop ? ' (줄이 어긋난 반쪽 ' + drop + '개는 안 씀)' : '') + ' · 확인할 칸 ' + s.yel + '개' + (kind === 'mihwa' ? ' · 합계 다른 줄 ' + s.sums + '줄' : '');
    } catch (e) {
      console.warn('근태 판독', e);
      P.err = e && e.message && /[가-힣]/.test(e.message) ? e.message : 'AI가 읽지 못했어요 (' + String(e && (e.code || e.message) || e).slice(0, 120) + '). 잠시 뒤 다시 해 주세요.';
    }
    P.busy = ''; draw();
  }
  async function review() {
    const D = P.D, kind = P.kind, ymm = P.ym, nd = nDays(ymm);
    P.err = ''; P.msg = '';
    try {
      if (!D.photos.length) throw new Error('사진이 없어요. 사진을 다시 올려 주세요.');
      const half = Math.ceil(nd / 2), plan = [[1, half], [half + 1, nd]], all = [];
      // 할 일: 사진마다 그 사진의 줄을 확대해서 · 위치 모르는 줄은 사진 전체로 한 번에
      const jobs = [], rest = [];
      for (const g of picGroups(D.rows)) {
        const ph = g.pic >= 0 && D.photos[g.pic], rows = g.idx.map(i => D.rows[i]);
        plan.forEach(([d0, d1]) => { const box = ph && zoomBox(kind, rows, nd, ph.w, ph.h, d0, d1); if (box) jobs.push({ ph, box, d0, d1, idx: g.idx }); else rest.push({ d0, d1, idx: g.idx }); });
      }
      plan.forEach(([d0, d1]) => { const idx = rest.filter(x => x.d0 === d0).flatMap(x => x.idx).sort((a, b) => a - b); if (idx.length) jobs.push({ d0, d1, idx }); });
      for (let k = 0; k < jobs.length; k++) {
        const { ph, box, d0, d1, idx } = jobs[k];
        P.busy = 'AI가 고친 표를 사진과 다시 대조하는 중… (' + (k + 1) + '/' + jobs.length + ')'; draw();
        const parts = []; if (box) parts.push(await cropRot(ph.src, box, 2600)); else for (const p of D.photos) parts.push(await small(p, D.photos.length > 4 ? 2400 : 3072));
        const j = await callAI(S, parts, promptReview(kind, ymm, D, d0, d1, idx));
        (Array.isArray(j && j.diffs) ? j.diffs : []).forEach(x => { if (x && idx.includes(+x.p) && +x.d >= d0 && +x.d <= d1) all.push(x); });
      }
      const n = applyReview(kind, D, all);
      D.review = { at: new Date(Date.now() + 9 * 3600e3).toISOString(), n };
      await save();
      const s = stat(kind, D);
      P.msg = n ? '다시 검수 끝 — 사진과 달라 보이는 칸 ' + n + '개 (빨간색). 눌러서 확인해 주세요.' : '다시 검수 끝 — 사진과 다른 칸이 없어요.' + (s.yel ? ' 다만 노란 칸 ' + s.yel + '개가 아직 남았어요.' : '') + (s.sums ? ' 합계 다른 줄 ' + s.sums + '줄.' : '');
    } catch (e) {
      console.warn('검수', e);
      P.err = e && e.message && /[가-힣]/.test(e.message) ? e.message : '검수하지 못했어요 (' + String(e && (e.code || e.message) || e).slice(0, 120) + ').';
    }
    P.busy = ''; draw();
  }

  // ----- 칸 고치기 (작은 창)
  function popClose() { const el = document.getElementById('hapop'); if (el) el.remove(); if (P) P.sel = null; }
  function popOpen(ri, i, anchor) {
    if (!P) return;
    P.sel = { r: ri, i }; draw();
    anchor = document.querySelector('#hap td[data-r="' + ri + '"][data-i="' + i + '"]') || anchor;
    const D = P.D, r = D.rows[ri], K = KINDS[P.kind], k = r.id + '|' + i, f = D.flag[k], v = r.v[i], a = D.ai && D.ai[k];
    let el = document.getElementById('hapop'); if (!el) { el = document.createElement('div'); el.id = 'hapop'; document.body.appendChild(el); }
    const day = (+P.ym.slice(5, 7)) + '/' + (i + 1) + ' (' + WD[wdOf(P.ym, i + 1)] + ')';
    el.innerHTML = '<div class="ph"><b>' + esc(r.name) + '</b><small>' + esc(P.kind === 'sauna' ? r.sub : r.grp) + ' · ' + day + '</small><button data-ha="pclose" aria-label="닫기">✕</button></div>' +
      '<canvas width="640" height="300"></canvas>' +
      (f ? '<div class="why' + (f.t === 'rv' ? ' r' : '') + '">' + (f.t === 'rv' ? '🔁 검수: ' : f.t === 'zoom' ? '🔎 ' : '🟨 ') + esc(f.why) + (f.alt != null && f.alt !== v ? ' · 다른 후보 「' + esc(f.alt || '빈칸') + '」' : '') + '</div>' : '') +
      (a != null && a !== v ? '<div class="why" style="background:#EEF2FF;color:#1D4ED8">처음 AI 판독: 「' + esc(a || '빈칸') + '」 → 고친 값 「' + esc(v || '빈칸') + '」</div>' : '') +
      '<div class="cds">' + K.codes.map(x => '<button data-ha="set" data-v="' + esc(x) + '" class="' + (x === v ? 'cur' : f && f.alt === x ? 'alt' : '') + '">' + (x === '' ? '빈칸' : esc(x)) + '</button>').join('') + '</div>' +
      '<div class="row"><input data-hain="1" maxlength="4" placeholder="다른 글자" value=""><button data-ha="setin">넣기</button>' + (f ? '<button class="ok" data-ha="okcell">✓ 맞아요</button>' : '') + '</div>' +
      '<div class="nav"><button data-ha="mv" data-d="-1">‹ 앞 칸</button><button data-ha="mv" data-d="1">뒤 칸 ›</button><button data-ha="nextflag">다음 확인 칸 ⏭</button></div>';
    const R = anchor.getBoundingClientRect(), pw = Math.min(340, innerWidth - 16), ph = 470;
    let x = R.right + 8, y = R.top - 60; if (x + pw > innerWidth - 8) x = R.left - pw - 8; if (x < 8) x = Math.max(8, Math.min(innerWidth - pw - 8, R.left)); if (y + ph > innerHeight - 8) y = innerHeight - ph - 8; if (y < 8) y = 8;
    el.style.left = x + 'px'; el.style.top = y + 'px';
    drawCrop(el.querySelector('canvas'), r, i);
  }
  async function drawCrop(cv, r, i) {
    if (!P || !cv) return;
    const rr = r.pts ? r : P.D.rows.find(x => x.name === r.name && x.pts), ph = P.D.photos[rr && rr.pts && +rr.pts.pic || 0] || P.D.photos[0]; if (!ph) return;
    const g = cv.getContext('2d'), im = await imgOf(ph.src), nd = nDays(P.ym);
    let q = cellPt(rr, nd, ph.w, ph.h, i);
    if (!q) { const s = Math.min(cv.width / ph.w, cv.height / ph.h); g.drawImage(im, (cv.width - ph.w * s) / 2, (cv.height - ph.h * s) / 2, ph.w * s, ph.h * s); return; }
    if (r.sub === '퇴근') q = Object.assign({}, q, { x: q.x - Math.sin(q.ang) * q.cw * 1.1, y: q.y + Math.cos(q.ang) * q.cw * 1.1 });   // 퇴근 = 출근 아래 줄 (대략)
    const span = q.cw * 7.5, s = cv.width / span;
    g.save(); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.translate(cv.width / 2, cv.height / 2); g.scale(s, s); g.rotate(-q.ang); g.translate(-q.x, -q.y); g.drawImage(im, 0, 0); g.restore();
    g.strokeStyle = '#E8730C'; g.lineWidth = 3; const bw = q.cw * s * 1.15; g.strokeRect(cv.width / 2 - bw / 2, cv.height / 2 - bw * 0.55, bw, bw * 1.1);
  }
  function setCell(v) {
    const sel = P && P.sel; if (!sel) return;
    const r = P.D.rows[sel.r], k = r.id + '|' + sel.i, had = !!P.D.flag[k];
    r.v[sel.i] = norm(P.kind, v); delete P.D.flag[k]; P.D.done = '';
    save(); if (had) nextFlag(true); else focusCell(sel.r, sel.i);
  }
  function okCell() { const sel = P && P.sel; if (!sel) return; const r = P.D.rows[sel.r]; delete P.D.flag[r.id + '|' + sel.i]; P.D.done = ''; save(); nextFlag(true); }
  function nextFlag(after) {
    const D = P.D, keys = []; D.rows.forEach((r, ri) => r.v.forEach((_, i) => { if (D.flag[r.id + '|' + i]) keys.push([ri, i]); }));
    if (!keys.length) { popClose(); draw(); return; }
    const cur = P.sel ? P.sel.r * 100 + P.sel.i : -1, nx = keys.find(([a, b]) => a * 100 + b > cur) || keys[0];
    focusCell(nx[0], nx[1]);
  }
  function focusCell(ri, i) {
    P.sel = { r: ri, i }; draw();
    const td = document.querySelector('#hap td[data-r="' + ri + '"][data-i="' + i + '"]');
    if (td) { td.scrollIntoView({ block: 'nearest', inline: 'nearest' }); popOpen(ri, i, td); }
  }

  function rowMenu(ri) {
    const r = P.D.rows[ri]; if (!r) return;
    const nm = prompt('이름 고치기 (비우면 이 줄을 빼요)' + (P.kind === 'mihwa' ? '\n조를 바꾸려면 「조 이름」처럼 띄어 써 주세요. 예: 로비조 홍길동' : ''), (P.kind === 'mihwa' && r.grp ? r.grp + ' ' : '') + r.name);
    if (nm === null) return;
    const t = nm.trim();
    if (!t) { if (!confirm(r.name + ' 줄을 뺄까요?')) return; P.D.rows.splice(ri, 1); }
    else if (P.kind === 'mihwa' && /\s/.test(t)) { const [g, ...n] = t.split(/\s+/); r.grp = g; r.name = n.join(''); }
    else { const old = r.name; r.name = t.replace(/\s+/g, ''); if (P.kind === 'sauna') P.D.rows.forEach(x => { if (x.name === old && x.no === r.no) x.name = r.name; }); }
    P.D.done = ''; save(); draw();
  }
  function addRow() {
    const nm = prompt(P.kind === 'mihwa' ? '더할 사람 (조 이름). 예: 로비조 홍길동' : '더할 사람 이름'); if (!nm || !nm.trim()) return;
    const nd = nDays(P.ym), t = nm.trim().split(/\s+/);
    if (P.kind === 'mihwa') P.D.rows.push({ id: newId(), grp: t.length > 1 ? t[0] : '', name: t.slice(t.length > 1 ? 1 : 0).join(''), v: Array(nd).fill(''), pts: null, paper: { x: '', 주: '', 연: '', 공: '', 계: '' } });
    else P.D.rows.push({ id: newId(), no: String(P.D.rows.filter(r => r.sub === '출근').length + 1), name: t.join(''), sub: '출근', v: Array(nd).fill(''), pts: null });
    P.D.done = ''; save(); draw();
  }
  function paperEdit(ri) {
    const r = P.D.rows[ri]; if (!r) return;
    const cur = ['x', '주', '연', '공', '계'].map(q => r.paper[q] === '' || r.paper[q] == null ? '-' : r.paper[q]).join(' ');
    const v = prompt(r.name + ' — 종이 오른쪽 합계 (' + (P.D.xname || '병가') + ' 주휴 연차 공휴 계, 띄어 쓰기 · 안 적혀 있으면 -)', cur); if (v === null) return;
    const a = v.trim().split(/[\s,·]+/); ['x', '주', '연', '공', '계'].forEach((q, i) => { r.paper[q] = a[i] == null || a[i] === '-' ? '' : num(a[i]); });
    save(); draw();
  }
  async function done() {
    const s = stat(P.kind, P.D);
    if ((s.yel + s.red || s.sums) && !confirm('아직 ' + [s.yel + s.red ? '확인할 칸 ' + (s.yel + s.red) + '개' : '', s.sums ? '합계 다른 줄 ' + s.sums + '줄' : ''].filter(Boolean).join(' · ') + '가 남았어요. 그래도 확정할까요?\n(엑셀에는 남은 칸이 노란색으로 나와요)')) return;
    P.D.done = new Date(Date.now() + 9 * 3600e3).toISOString(); P.D.syncAt = P.D.done; await save();
    P.msg = '✅ 확정했어요 · ☁ 앱에 기록하는 중…'; draw();
    const kind = P.kind, m = P.ym, D = P.D, k = KEY(kind, m), by = (c.who && c.who()) || '';
    try {
      let old = srv[k]; if (old === undefined || (old && old.err)) old = await S.get(REC(kind, m)).catch(() => null);
      const hist = ((old && old.hist) || []).concat([{ done: D.done, by, n: D.rows.length }]).slice(-20);
      const doc = { kind: 'hand', sub: kind, ym: m, done: D.done, by, n: D.rows.length, D: recOf(D), hist, at: S.SERVER_TIME };
      await S.set(REC(kind, m), doc); srv[k] = Object.assign({}, doc, { at: Date.now() });
      if (P && P.D === D) { P.msg = '✅ 확정했어요 · ☁ 앱에도 기록했어요 (다른 컴퓨터에서도 보여요). 「엑셀로 받기」로 결산 파일을 받으세요.'; draw(); }
    } catch (e) {
      const code = (e && (e.code || e.message)) || String(e);
      if (P && P.D === D) { P.msg = ''; P.err = '확정은 이 컴퓨터에 저장했지만 ☁ 앱 기록은 못 했어요 (' + code + ')' + (/permission/.test(code) ? ' — 서버 규칙(v33)을 아직 게시하지 않았거나 소장 · 부소장 계정이 아니에요' : '') + '. 나중에 「✅ 확정」을 다시 누르면 돼요.'; draw(); }
    }
  }
  async function xlsx() {
    const sh = sheets(P.kind, P.ym, P.D), blob = c.xlsx.book(sh);
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = KINDS[P.kind].t.replace(/\s/g, '') + '_' + P.ym + '.xlsx';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  function viewPic(i) {
    const p = P.D.photos[i]; if (!p) return;
    const w = window.open('', '_blank'); if (!w) { alert('새 창이 막혔어요. 팝업을 허용해 주세요.'); return; }
    w.document.write('<!doctype html><title>출근부 사진</title><body style="margin:0;background:#222"><img src="' + p.src + '" style="max-width:none;display:block"></body>'); w.document.close();
  }

  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-ha]');
    if (!t) { if (P && P.sel && !(e.target.closest && e.target.closest('#hapop'))) { popClose(); draw(); } return; }
    const a = t.getAttribute('data-ha'), I = +t.getAttribute('data-i');
    if (a === 'prev') { ym = shiftYm(ym, -1); c.draw(); return; }
    if (a === 'next') { if (ym < thisYm()) ym = shiftYm(ym, 1); c.draw(); return; }
    if (a === 'open') { open(t.getAttribute('data-k')); return; }
    if (!P) return;
    if (P.busy && !['x', 'pclose'].includes(a)) return;
    if (a === 'x') { close(); return; }
    if (P.ro && !['xlsx', 'pclose', 'nextflag'].includes(a)) { if (a === 'cell' || a === 'row' || a === 'paper') { P.msg = '☁ 앱 기록(다른 컴퓨터에서 확정한 표)은 여기선 보기 · 엑셀만 돼요. 칸 고치기는 아래 「🗓️ 확정 스케줄 보기 · 고치기」에서 해요.'; draw(); } return; }
    if (a !== 'cell' && a !== 'set' && a !== 'setin' && a !== 'okcell' && a !== 'mv' && a !== 'nextflag') { P.msg = ''; }
    if (a === 'pick') pick();
    else if (a === 'rot') rotate(I);
    else if (a === 'pview') viewPic(I);
    else if (a === 'pdel') { if (!confirm('이 사진을 뺄까요?')) return; P.D.photos.splice(I, 1); P.D.rows.forEach(r => { if (!r.pts) return; const k = +r.pts.pic || 0; if (k === I) r.pts = null; else if (k > I) r.pts.pic = k - 1; }); save(); draw(); }
    else if (a === 'read') read();
    else if (a === 'review') review();
    else if (a === 'cell') { popOpen(+t.getAttribute('data-r'), I, t); }
    else if (a === 'pclose') { popClose(); draw(); }
    else if (a === 'set') setCell(t.getAttribute('data-v'));
    else if (a === 'setin') { const inp = document.querySelector('#hapop [data-hain]'); if (inp && inp.value.trim()) setCell(inp.value); }
    else if (a === 'okcell') okCell();
    else if (a === 'mv') { const s = P.sel, d = +t.getAttribute('data-d'); if (!s) return; const nd = nDays(P.ym); let ri = s.r, i = s.i + d; if (i < 0) { ri--; i = nd - 1; } if (i >= nd) { ri++; i = 0; } if (ri >= 0 && ri < P.D.rows.length) focusCell(ri, i); }
    else if (a === 'nextflag') nextFlag(true);
    else if (a === 'row') rowMenu(+t.getAttribute('data-r'));
    else if (a === 'addrow') addRow();
    else if (a === 'paper') paperEdit(+t.getAttribute('data-r'));
    else if (a === 'done') done();
    else if (a === 'xlsx') xlsx();
    else if (a === 'wipe') { P.wipe = 1; P.err = ''; P.msg = ''; draw(); const w = document.querySelector('#hap .ha-wipe'); if (w) w.scrollIntoView({ block: 'center' }); }   // 12/1 초기화 (표만 · 모두)
    else if (a === 'wipe0') { P.wipe = 0; draw(); }
    else if (a === 'wipe1') { P.wipe = 0; P.D = { photos: P.D.photos, rows: [], flag: {}, ai: {}, notes: [] }; P.msg = '판독한 표를 지웠어요. 사진을 더 올리고 「AI 판독 시작」을 눌러 주세요.'; save(); draw(); }
    else if (a === 'wipe2') { P.wipe = 0; dbDel(KEY(P.kind, P.ym)); P.D = { photos: [], rows: [], flag: {}, ai: {}, notes: [] }; P.msg = '사진과 표를 모두 지웠어요.'; draw(); }
  });
  document.addEventListener('keydown', e => {
    if (!P || !P.sel || P.busy) return;
    if (e.target && e.target.matches && e.target.matches('[data-hain]')) { if (e.key === 'Enter' && e.target.value.trim()) setCell(e.target.value); return; }
    if (e.key === 'Escape') { popClose(); draw(); return; }
    if (e.key === 'Enter') { okCell(); e.preventDefault(); return; }
    const K = KINDS[P.kind], up = e.key.toUpperCase();
    if (/^[A-E]$/.test(up) && K.codes.includes(up)) { setCell(up); e.preventDefault(); }
    else if (e.key === '/' && K.codes.includes('/')) { setCell('/'); e.preventDefault(); }
    else if (e.key === 'Delete' || e.key === 'Backspace') { setCell(''); e.preventDefault(); }
  });
  window.addEventListener('resize', () => { if (P && P.sel) { const td = document.querySelector('#hap td.on'); if (td) popOpen(P.sel.r, P.sel.i, td); } });
  return { html, busy: () => !!(P && P.busy), isOpen: () => !!P, _test: { get P() { return P; } } };
}
