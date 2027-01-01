// 📋 결산마감 특이사항 (2026-11-19) — 허브 '📊 결산' 안. 예전 엑셀 「OO월 해운대 결산마감 특이사항」(입퇴사현황 · 특이사항 · 설정)을 앱으로
//   · 특이사항 한 건 = close_items/{id}. 현장에서 생기는 대로 한 건씩 넣으면 월말 문서가 저절로 만들어짐
//     kind: once(한 번) · monthly(매월, 끝나는 달까지) · times(n회차, 소개비 3회 같은 것). 상태는 달마다 st['YYYY-MM'] = 요청 / 본사 전달 / 완료 / 보류
//     (12/3 바꿈) 다음 달 목록엔 매월 · 회차 건만 넘어감. 완료 여부로 이월하던 것은 없앰 (완료는 본사가 판단)
//     매달 1~10일은 지난달 결산이 먼저 열림 + 그 기간에 이번 달로 적은 글은 지난달 화면에 「지난달로 옮기기」
//   · 그 달 메모 = close_month/{YYYY-MM}: locked(마감) · hr{직원id:{reason,memo}}(퇴사사유·비고) · hrx[](명단에 없는 분 직접 추가)
//   · 입퇴사 현황 = 직원 명단 staff 에서 그 달 입사일 · 퇴사일인 분만 골라 읽음 (서류는 입퇴사 앱에 그대로)
//   · 보기 · 쓰기는 소장 · 부소장만 (규칙 v16 isBoss) + 화면 비밀번호. 하우스키퍼는 결산 버튼 자체가 안 보임
//   · 내려받기 = 엑셀(요약 · 입퇴사 현황 · 특이사항 3장) · PDF(A4 가로 인쇄 → 'PDF로 저장')
// 읽기 아끼기: 결산 화면을 열 때 한 번 (특이사항 전체 + 그 달 메모 + 그 달 입퇴사자), 저장하면 화면만 고침
export const TYPES = ['퇴사', '임금인상', '인센티브', '경조', '소개비', '프로모션', '특근', 'OT', '대체공휴일', '근태정정', '조퇴', '연차', '공상 처리', '서류', '안내', '기타'];
// 부서 = 파트. 이 순서대로 목록 · 엑셀 · PDF 가 묶여 정렬됨 (2026-12-03 소장님: 룸메이드 / 사우나 / 미화 / 관리자 등 파트별로)
export const DEPTS = ['룸메이드', '정비보조', '하우스맨', '하우스키퍼', '오더테이커', '유아이티(보조)', '사우나', '미화', '관리자', '전체', '기타'];
/** 이 건의 파트 (목록에 없는 옛 글자는 '기타') */
export const partOf = it => (it && DEPTS.indexOf(it.dept) >= 0 ? it.dept : '기타');
const partIdx = it => DEPTS.indexOf(partOf(it));
export const STATES = ['요청', '본사 전달', '완료', '보류'];
const TCOL = { 퇴사: '#B91C1C', 임금인상: '#1D4ED8', 인센티브: '#047857', 경조: '#7C3AED', 소개비: '#0E7490', 프로모션: '#B45309', 특근: '#9A3412', OT: '#9A3412', 대체공휴일: '#BE185D', 근태정정: '#4B5563', 조퇴: '#4B5563', 연차: '#0F766E', '공상 처리': '#B91C1C', 서류: '#4B5563', 안내: '#4B5563', 기타: '#4B5563' };
const SCOL = { 요청: '#B45309', '본사 전달': '#1D4ED8', 완료: '#047857', 보류: '#6B7280' };

// ---------- 계산 (화면 · 엑셀 · 시험에서 같이 씀)
export const ymAdd = (ym, n) => { const d = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)); return d.toISOString().slice(0, 7); };
export const ymDiff = (a, b) => (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7));
export const ymLabel = ym => +ym.slice(5, 7) + '월';
/** 그 달에 이 항목이 있는가 (이월 빼고) */
export function activeIn(it, ym) {
  if (!it || it.del || !it.start || ym < it.start) return false;
  if (it.kind === 'monthly') return !it.end || ym <= it.end;
  if (it.kind === 'times') return ymDiff(it.start, ym) < Math.max(1, +it.n || 1);
  return ym === it.start;
}
export const stOf = (it, ym) => (it.st && it.st[ym]) || '요청';
/** 그 달 목록 = 그 달에 걸친 건만. 줄 = { it, ym, carry(늘 false · 옛 모양 유지), round('2/3') }. 파트(DEPTS 순) → 넣은 순
 *  12/3 소장님: 요청 · 완료는 본사가 판단 → 「완료 안 함 = 이월」 없앰. 다음 달에도 봐야 하는 건 「매월 반복」(끝나는 월) · 「회차」로만 넘어감 */
export function rowsFor(items, M) {
  const out = [];
  items.forEach(it => {
    if (!it || it.del) return;
    if (activeIn(it, M)) out.push(row(it, M, false));
  });
  out.sort((a, b) => (partIdx(a.it) - partIdx(b.it)) || (a.carry === b.carry ? 0 : a.carry ? -1 : 1) || (a.ym < b.ym ? -1 : a.ym > b.ym ? 1 : 0) || ((+a.it.at || 0) - (+b.it.at || 0)) || (a.it.id < b.it.id ? -1 : 1));
  return out;
}
function row(it, ym, carry) {
  const round = it.kind === 'times' ? (ymDiff(it.start, ym) + 1) + '/' + Math.max(1, +it.n || 1) + '회차' : it.kind === 'monthly' ? '매월' : '';
  return { it, ym, carry, round, st: stOf(it, ym) };
}
/** 결산 기간: 매달 10일까지는 지난달 결산이 먼저 열림 (12/3 소장님: 매달 초 지난달 급여 정산 → 지난달 것을 이번 달에 쓰는 실수 막기) */
export const CLOSE_DAY = 10;
export const closeYmOf = day => (+day.slice(8, 10) <= CLOSE_DAY ? ymAdd(day.slice(0, 7), -1) : day.slice(0, 7));
const kstDay = ms => new Date(+ms + 9 * 3600e3).toISOString().slice(0, 10);
/** 다음 달 1~10일에 다음 달로 적은 글 = 이 달(M) 것을 잘못 적었을 수 있는 글. 이 달에 비슷한 글이 있으면 dup */
export function strayItems(items, M) {
  const nx = ymAdd(M, 1), a = nx + '-01', b = nx + '-' + String(CLOSE_DAY).padStart(2, '0');
  const mine = (items || []).filter(it => it && !it.del && activeIn(it, M));
  return (items || []).filter(it => it && !it.del && it.tag !== 'resign' && it.start === nx && it.at && kstDay(it.at) >= a && kstDay(it.at) <= b)
    .map(it => ({ it, dup: mine.find(x => (x.name || '') === (it.name || '') && (x.type === it.type || textSim(x.text, it.text) >= 0.5)) || null }))
    .sort((x, y) => (+x.it.at || 0) - (+y.it.at || 0));
}
// 📄 종이 사직서 (1/1, paperq.js): 입퇴사 앱(HrStaff 봇)이 그 줄을 다시 보내면 퇴사일이 빈칸이 됨 → 결산 열 때 되살림
//   사람이 직원 명단에서 지운 것(uid ≠ 봇) · 그 뒤 새 근로계약(hrId 가 달라짐 = 재입사)은 그대로 둠
const HR_BOT = 'wytSL9o4vvN4U2G3z6R64hafC9t2';
export const paperLost = (staff, today) => (staff || []).filter(p => p && /^\d{4}-\d{2}-\d{2}$/.test(p.pleft || '') && !p.left && p.uid === HR_BOT && (p.hrId || '') === (p.phr || ''))
  .map(p => ({ id: p.id, left: p.pleft, status: p.pleft < today ? '퇴사' : p.status || '재직' }));
// ---------- 사직서 접수 → 특이사항 자동 (2026-12-03 소장님: 퇴사자도 특이사항에 자동으로)
//   입퇴사 서류 앱(HrStaff)이 1시간마다 staff.left(퇴사일)를 보냄 → 결산을 열 때 퇴사일이 지난달 ~ 다음 달인 분을 close_items/res-{직원id} 로 넣음
//   한 사람 한 건(id 고정) → 중복 없음. 지운 건(del)은 다시 안 넣음. 퇴사일이 정정되면 달 · 글을 따라 고침(손으로 고친 글은 그대로). 마감된 달엔 안 넣음
export const resignId = staffId => ('res-' + staffId).slice(0, 40);
export const resignText = p => '사직서 접수 · 마지막 근로일 ' + md(p.left) + (p.hired ? ' (입사 ' + p.hired + ')' : '');
export const deptOf = job => (DEPTS.indexOf(job) >= 0 ? job : /메이드/.test(job || '') ? '룸메이드' : /관리|소장/.test(job || '') ? '관리자' : '기타');
/** 넣거나 고칠 퇴사 건: [{ id, d(저장할 값), old }] — all = { id: 저장된 값(지운 것 포함) } · locked(ym) = 마감된 달? */
export function resignDue(staff, all, today, locked) {
  const cur = today.slice(0, 7), from = ymAdd(cur, -1), to = ymAdd(cur, 1), out = [];
  (staff || []).forEach(p => {
    if (!p || !p.id || !/^\d{4}-\d{2}-\d{2}$/.test(p.left || '')) return;
    const ym = p.left.slice(0, 7); if (ym < from || ym > to || (locked && locked(ym))) return;
    const id = resignId(p.id), old = all[id];
    if (old && (old.del || (old.resign && old.resign.left === p.left))) return;             // 지웠거나 그대로
    if (old && old.start && locked && locked(old.start)) return;                             // 원래 달이 마감됐으면 안 건드림
    const d = old ? Object.assign({}, old, { start: ym, text: old.resign && old.text === resignText({ left: old.resign.left, hired: old.resign.hired }) ? resignText(p) : old.text, resign: { left: p.left, hired: p.hired || '' } })
      : { name: p.name || '', staffId: p.id, dept: deptOf(p.job), type: '퇴사', text: resignText(p), ot: 0, days: 0, amount: 0, kind: 'once', start: ym, end: '', n: 0, docs: [], memo: '', tag: 'resign', resign: { left: p.left, hired: p.hired || '' }, st: {}, del: false, at: Date.now() };
    delete d.id; out.push({ id, d, old });
  });
  return out;
}
export function summary(rows, hr) {
  const s = { n: rows.length, open: 0, carry: 0, amount: 0, ot: 0, days: 0, byType: {}, hin: 0, hout: 0, hrun: 0, dmiss: 0 };
  rows.forEach(r => {
    if (r.st !== '완료') s.open++;
    if (r.carry) s.carry++;
    s.amount += +r.it.amount || 0; s.ot += +r.it.ot || 0; s.days += +r.it.days || 0;
    const t = s.byType[r.it.type || '기타'] = s.byType[r.it.type || '기타'] || { n: 0, amount: 0 };
    t.n++; t.amount += +r.it.amount || 0;
  });
  (hr || []).forEach(p => { if (p.isIn) s.hin++; if (p.isOut) s.hout++; if (p.state === '입사 진행') s.hrun++; if (/^미비/.test(docCheck(p.docs))) s.dmiss++; });
  return s;
}
/** 직원 명단 → 그 달 입퇴사 줄 */
export function hrRows(staff, M, note, today) {
  const a = M + '-01', b = M + '-31', td = today || b, notes = (note && note.hr) || {}, out = [];
  staff.forEach(p => {
    const isIn = !!p.hired && p.hired >= a && p.hired <= b, isOut = !!p.left && p.left >= a && p.left <= b;
    if (!isIn && !isOut) return;
    const n = notes[p.id] || {};
    const ro = resignOnly({ isIn, isOut, hired: p.hired, left: p.left, hrId: p.hrId || '' });
    out.push({ id: p.id, dept: p.job || '', name: p.name || '', hired: p.hired || '', left: p.left || '', state: p.status === '퇴사' || (p.left && p.left < td) ? '퇴사' : (p.status || '재직'), isIn, isOut, reason: n.reason || '', memo: n.memo || '', resignOnly: ro, docs: ro ? RESIGN_DOCS : docsNorm(n.docs) || docsNorm(p.docs), docsSrc: ro ? '기존 직원 퇴사' : n.docs ? '허브' : p.docs ? '입퇴사 앱' : '' });
  });
  ((note && note.hrx) || []).forEach((x, i) => {
    const isIn = !!x.hired && x.hired >= a && x.hired <= b, isOut = !!x.left && x.left >= a && x.left <= b, ro = !x.docs && resignOnly({ isIn, isOut, hired: x.hired, left: x.left });
    out.push(Object.assign({ id: 'x' + i, manual: true, docsSrc: x.docs ? '허브' : ro ? '기존 직원 퇴사' : '', isIn, isOut }, x, { resignOnly: ro, docs: ro ? RESIGN_DOCS : docsNorm(x.docs) }));
  });
  out.sort((x, y) => (x.dept || '').localeCompare(y.dept || '', 'ko') || (x.hired || x.left || '').localeCompare(y.hired || y.left || '') || (x.name || '').localeCompare(y.name || '', 'ko'));
  return out;
}
// ---------- 근속 도래 (3단계, 2026-11-19): 입사일로부터 1 · 3 · 5 · 10년 되는 분 → 급여 인상 특이사항 (예전엔 손으로 적다 누락 · 미지급이 생김)
//   입퇴사 시트 근속인상.gs 와 같은 규칙: 근속 도달일이 15일(기준일)까지면 그 달 인상, 16일부터면 다음 달 인상
//   사람 = 직원 명단 staff + 연차 명단 leave_people(입사일 · 퇴사일, 룸메이드). 같은 이름이면 한 사람 (입사일은 더 이른 쪽)
export const TENURE_YEARS = [1, 3, 5, 10], TENURE_CUT = 15, TENURE_JOBS = ['룸메이드'];   // 1·3·5·10년 구간 인상은 룸메이드만 (11/19 소장님)
const nm = s => String(s == null ? '' : s).replace(/\s+/g, '');
/** staff + leave_people → 근속 계산용 사람 목록 (staff 모양: id · name · job · hired · left · status) */
export function tenPeople(staff, lp) {
  const out = (staff || []).filter(p => p && p.name).map(p => ({ id: p.id, name: p.name, job: p.job || '', hired: p.hired || '', left: p.left || '', status: p.status || '' }));
  (lp || []).forEach(q => {
    if (!q || !q.name) return;
    const s2 = out.find(p => nm(p.name) === nm(q.name)), hire = /^\d{4}-\d{2}-\d{2}$/.test(q.hire || '') ? q.hire : '', quit = /^\d{4}-\d{2}-\d{2}$/.test(q.quit || '') ? q.quit : '';
    const job = q.grp === 'hk' ? '하우스키퍼' : '룸메이드';   // 11/21: 연차 명단에 하우스키핑(grp 'hk')도 들어옴 → 근속 인상(룸메이드만)에 안 섞이게
    if (s2) { if (hire && (!s2.hired || hire < s2.hired)) s2.hired = hire; if (quit && !s2.left) s2.left = quit; if (!s2.job) s2.job = job; }
    else if (hire) out.push({ id: q.id, name: q.name, job, hired: hire, left: quit, status: '' });
  });
  return out;
}
/** 입사일 + n년 (2월 29일 입사는 평년엔 2월 28일) */
export function annivOf(hired, n) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(hired || '')) return '';
  const y = +hired.slice(0, 4) + n, m = hired.slice(5, 7); let d = hired.slice(8, 10);
  if (m === '02' && d === '29' && !(y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0))) d = '28';
  return y + '-' + m + '-' + d;
}
export const tenId = (staffId, n) => ('ten-' + staffId + '-' + n).slice(0, 40);
/** 인상 적용 월(eff)이 그 달(M) · 다음 달인 분 + 지난 3개월 중 특이사항에 안 넣은 분(놓침). done = 이미 넣었거나 '안 함' 한 특이사항 id 모음 */
export function tenureDue(staff, M, done, cut) {
  const CUT = cut || TENURE_CUT;
  const out = [], from = ymAdd(M, -3), next = ymAdd(M, 1), has = id => !!(done && (done.has ? done.has(id) : done[id]));
  (staff || []).forEach(p => {
    if (!p || !p.hired || p.status === '퇴사' || TENURE_JOBS.indexOf(p.job) < 0) return;
    TENURE_YEARS.forEach(n => {
      const day = annivOf(p.hired, n); if (!day) return;
      const late = +day.slice(8, 10) > CUT, ym = late ? ymAdd(day.slice(0, 7), 1) : day.slice(0, 7);   // ym = 인상 적용 월
      if (ym < from || ym > next) return;
      if (p.left && p.left < day) return;                                    // 그날 전에 그만둠
      const id = tenId(p.id, n), added = has(id), skip = !!(done && !done.has && done[id] === 'skip');
      if (ym < M && added) return;                                          // 지난달 몫은 넣었으면 안 보임 (특이사항 쪽에서 이월로 챙김)
      out.push({ id, staffId: p.id, name: p.name || '', dept: p.job || '', hired: p.hired, n, day, ym, when: ym < M ? 'miss' : ym === M ? 'now' : 'next', added, skip, late });
    });
  });
  const ord = { miss: 0, now: 1, next: 2 };
  out.sort((a, b) => ord[a.when] - ord[b.when] || a.day.localeCompare(b.day) || a.name.localeCompare(b.name, 'ko'));
  return out;
}
// 서류 4종 (2단계, 2026-11-19): 입퇴사 앱 HrStaff 가 staff/{id}.docs = {c,a,i,b} (1 = 있음) 로 보냄. 허브에서 고치면 그 달 메모 hr[id].docs 가 우선
export const DOCS = [['c', '근로계약서'], ['a', '입사지원서'], ['i', '신분증 사본'], ['b', '통장 사본']];
// 값: 1 = 있음 · 0 = 없음 · 2 = 해당 없음(하도급 일용은 지원서·신분증·통장을 안 받음 — 미비로 안 셈)
const dv = v => (+v === 2 ? 2 : v ? 1 : 0);
const docsNorm = d => (d && typeof d === 'object' ? { c: dv(d.c), a: dv(d.a), i: dv(d.i), b: dv(d.b) } : null);
// 12/3 소장님: 기존 직원(앱 전 입사 · 「사직서만」 R 번호 · 입사 한 달 넘어 입사 처리 끝난 분)이 퇴사하면 사직서만 있으면 됨 → 4종 '해당 없음', 서류 확인 「사직서만」
//   신규 입사 후 한 달 안에 나간 분(같은 달 입 · 퇴사 포함)은 지금처럼 4종 확인
export const RESIGN_DOCS = { c: 2, a: 2, i: 2, b: 2, r: 1 };
export function resignOnly(p) {
  if (!p.isOut || p.isIn) return false;
  if (/^R/.test(p.hrId || '')) return true;
  if (!p.hired) return true;
  if (!p.left) return false;
  const m1 = ymAdd(p.hired.slice(0, 7), 1) + p.hired.slice(7);              // 입사 한 달 뒤
  return p.left >= m1;
}
/** 표·파일에 쓰는 표시: ○ 있음 · - 해당 없음 · 빈칸 없음 */
export const docMark = v => (+v === 2 ? '-' : v ? '○' : '');
/** 서류 확인 글 (원래 엑셀 수식과 같게): 모름 '-' · 4종 다 '완비' · 기존 직원 퇴사 '사직서만' · 아니면 '미비 : 빠진 것' */
export const docOk = ck => ck === '완비' || ck === '사직서만';
export function docCheck(d) {
  if (!d) return '-';
  if (d.r) return '사직서만';
  const miss = DOCS.filter(x => !d[x[0]]).map(x => x[1]);
  return miss.length ? '미비 : ' + miss.join(' ') : '완비';
}
const won = n => (+n ? (+n).toLocaleString('ko-KR') : '');
function md(d) { return d ? +d.slice(5, 7) + '/' + +d.slice(8, 10) : ''; }

// ---------- 🔍 검색 · 비슷한 글 (2026-11-29 소장님: 이미 쓴 특이사항을 또 쓰지 않게) — 이미 읽어 둔 특이사항 전체(지난 달 것까지)에서 찾음 → 읽기 더 안 씀
const normQ = v => String(v || '').toLowerCase().replace(/[\s.,·/()\-~:;'"!?]+/g, '');
/** 이 건이 걸친 달 글: '2026년 9월' · '9월부터 3회' · '9월부터 매월(~12월)' */
export function spanLabel(it) {
  const y = it.start || '', yl = y ? y.slice(0, 4) + '년 ' + +y.slice(5, 7) + '월' : '';
  if (it.kind === 'times') return yl + '부터 ' + Math.max(1, +it.n || 1) + '회';
  if (it.kind === 'monthly') return yl + '부터 매월' + (it.end ? ' (~' + it.end.slice(0, 4) + '년 ' + +it.end.slice(5, 7) + '월)' : '');
  return yl;
}
/** 지금까지 걸친 달이 다 완료면 '완료', 아니면 '미완료' (앞으로 올 달은 안 셈) */
export function doneAll(it, nowYm) {
  if (!it.start) return false;
  const last = nowYm > it.start ? nowYm : it.start;
  for (let y = it.start, k = 0; y <= last && k < 60; y = ymAdd(y, 1), k++) if (activeIn(it, y) && stOf(it, y) !== '완료') return false;
  return true;
}
/** 글자로 찾기: 띄어쓴 낱말이 다 들어 있는 건 (이름 · 부서 · 유형 · 내용 · 비고 · 서류 · 달). 새 달 것부터 */
export function searchItems(items, q) {
  const ws = String(q || '').trim().split(/\s+/).map(normQ).filter(Boolean);
  if (!ws.length) return [];
  return (items || []).filter(it => {
    if (!it || it.del) return false;
    const hay = normQ([it.name, it.dept, it.type, it.text, it.memo, (it.docs || []).join(' '), spanLabel(it), it.start ? ymLabel(it.start) : ''].join(' '));
    return ws.every(w => hay.indexOf(w) >= 0);
  }).sort((a, b) => String(b.start || '').localeCompare(String(a.start || '')) || (+b.at || 0) - (+a.at || 0));
}
const bigr = t => { const n = normQ(t), m = new Map(); for (let i = 0; i < n.length - 1; i++) { const g = n.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1); } return m; };
/** 두 글이 얼마나 비슷한가 0~1 (두 글자씩 겹침) */
export function textSim(a, b) {
  const A = bigr(a), B = bigr(b); let na = 0, nb = 0, x = 0;
  A.forEach(v => { na += v; }); B.forEach(v => { nb += v; });
  if (!na || !nb) return normQ(a) && normQ(a) === normQ(b) ? 1 : 0;
  A.forEach((v, g) => { x += Math.min(v, B.get(g) || 0); });
  return 2 * x / (na + nb);
}
const nameSet = v => String(v || '').split(/[\/,·\s]+/).map(x => x.trim()).filter(x => x.length > 1);
/** 쓰는 중인 건과 비슷한 기존 건 (최대 3) — 내용이 많이 겹치거나, 같은 사람 · 같은 유형에 내용도 조금 겹치면 */
export function similarItems(items, f) {
  const text = String(f.text || '').trim(), names = nameSet(f.name);
  if (normQ(text).length < 4 && !names.length) return [];
  const out = [];
  (items || []).forEach(it => {
    if (!it || it.del || it.id === f.id) return;
    const ts = normQ(text).length >= 4 ? textSim(text, it.text) : 0, inm = nameSet(it.name);
    const same = names.length && inm.some(n => names.indexOf(n) >= 0), sameT = !!f.type && f.type === it.type;
    const score = Math.min(1, ts + (same ? 0.25 : 0) + (same && sameT ? 0.15 : 0));
    if (ts >= 0.55 || (same && sameT && (ts >= 0.2 || normQ(text).length < 4)) || (same && ts >= 0.35)) out.push({ it, score, ts, same });
  });
  return out.sort((a, b) => b.score - a.score).slice(0, 3);
}

export function setupClosing(c) {
  const { S, esc, ymd, PIN } = c;
  const thisYm = () => ymd().slice(0, 7);
  const st = { ym: closeYmOf(ymd()), tenDone: {}, lp: null, items: null, staff: null, notes: {}, err: '', busy: false, form: null, hrForm: null, msg: '', filter: 'all', loadedAt: 0, q: null };   // q: 검색 글 (null = 검색 칸 닫힘)
  // 검색 칸 · 내용 칸에 쓰는 중에 화면이 다시 그려져도 커서 그대로
  const draw0 = c.draw;
  c = Object.assign({}, c, { draw() {
    const ae = document.activeElement, id = ae && ae.id, keep = /^cs-(q|ftext|fname)$/.test(id || '') ? { a: ae.selectionStart, b: ae.selectionEnd } : null;
    draw0();
    if (keep) { const el = document.getElementById(id); if (el) { el.focus(); try { el.setSelectionRange(keep.a, keep.b); } catch (e) {} } }
  } });
  if (!document.getElementById('cs-search-css')) { const css = document.createElement('style'); css.id = 'cs-search-css';
    css.textContent = '.cs-qbtn{display:block;width:100%;box-sizing:border-box;border:1.5px dashed #93C5FD;background:#EFF6FF;border-radius:12px;padding:10px 12px;margin:0 0 10px;font-size:14px;font-weight:700;font-family:inherit;color:#1D4ED8;cursor:pointer;text-align:center}.cs-qbtn small{font-weight:600;color:var(--muted)}.cs-qbtn[aria-pressed=true]{border-style:solid;background:var(--surface);color:var(--muted)}' +
      '.cs-qbox{border:1.5px solid #93C5FD;background:#EFF6FF;border-radius:14px;padding:10px 12px;margin:0 0 10px}.cs-qbox input{width:100%;box-sizing:border-box;min-height:44px;border:1.5px solid var(--line);border-radius:12px;padding:8px 12px;font-size:16px;font-family:inherit;color:var(--ink);background:var(--surface)}' +
      '.cs-qbox .cs-list{margin:8px 0 0}.cs-qn{font-size:12.5px;color:var(--muted);margin:6px 0 0}.cs-qy{background:#E0E7FF;color:#3730A3;border-radius:6px;padding:2px 7px;font-size:12px;font-weight:800}.cs-qs{margin-left:auto;font-size:12px;font-weight:800;color:#B45309}.cs-qs.ok{color:#047857}.cs-qgo{margin-top:6px}' +
      '.cs-it mark,.cs-sim mark{background:#FEF08A;color:inherit;border-radius:3px;padding:0 1px}.cs-sim{border:1.5px solid #FCD34D;background:#FFFBEB;border-radius:12px;padding:8px 12px;font-size:13.5px}.cs-sim>b{color:#92400E}.cs-sim ul{list-style:none;margin:6px 0 0;padding:0;display:grid;gap:6px}.cs-sim li{display:flex;gap:8px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap}.cs-sim li div{flex:1 1 200px;min-width:0;overflow-wrap:anywhere}.cs-sim small{color:var(--muted)}';
    document.head.appendChild(css); }
  const say = m => { st.msg = m; c.draw(); clearTimeout(say.t); say.t = setTimeout(() => { st.msg = ''; c.draw(); }, 3000); };
  const errTxt = e => String(e && (e.code || e.message) || e);

  async function load(force) {
    if (st.busy || (!force && st.items && Date.now() - st.loadedAt < 10 * 60000)) return;
    st.busy = true; st.err = ''; c.draw();
    try {
      const [xs, staff, lp] = await Promise.all([S.getQuery('close_items', []), st.staff ? Promise.resolve(null) : S.getQuery('staff', []), st.lp ? Promise.resolve(null) : S.getQuery('leave_people', []).catch(() => [])]);
      st.tenDone = {}; xs.forEach(x => { if (/^ten-/.test(x.id)) st.tenDone[x.id] = x.data && x.data.del ? 'skip' : 1; });   // 근속: 넣었거나 '안 함'(del) 한 것
      st.items = xs.map(x => Object.assign({}, x.data, { id: x.id })).filter(x => !x.del);
      if (staff) { st.staff = staff.map(x => Object.assign({}, x.data, { id: x.id }));
        for (const q of paperLost(st.staff, ymd())) { const v = { left: q.left, status: q.status }; Object.assign(st.staff.find(p => p.id === q.id), v); await S.merge('staff/' + q.id, Object.assign({ at: S.SERVER_TIME, uid: c.uid() }, v)).catch(e => console.warn('종이 퇴사일 되살리기 실패', e)); } }
      if (lp) st.lp = lp.map(x => ({ id: x.id, name: x.data.name, hire: x.data.hire, quit: x.data.quit, grp: x.data.grp || '' }));   // 연차 명단: 이름 · 입사일 · 퇴사일만
      st.loadedAt = Date.now();
      await loadNote(st.ym);
      await resignSync(xs);
    } catch (e) { st.err = '결산 자료를 못 읽었어요: ' + errTxt(e); }
    st.busy = false; c.draw();
  }
  async function resignSync(xs) {   // 사직서 접수된 분 → 특이사항 자동 (실패해도 화면은 그대로)
    try {
      const all = {}; xs.forEach(x => { all[x.id] = Object.assign({}, x.data); });
      const cur = ymd().slice(0, 7); for (const y of [ymAdd(cur, -1), cur, ymAdd(cur, 1)]) await loadNote(y);
      const due = resignDue(st.staff, all, ymd(), y => !!(st.notes[y] || {}).locked);
      let n = 0;
      for (const x of due) {
        const d = Object.assign({}, x.d, { by: x.old ? x.d.by || '' : '자동 (입퇴사 서류)', upd: S.SERVER_TIME, uid: c.uid() });
        await S.set('close_items/' + x.id, d);
        st.items = st.items.filter(it => it.id !== x.id).concat([Object.assign({}, d, { id: x.id, upd: Date.now() })]); n++;
      }
      if (n) st.msg = '사직서 접수된 ' + n + '명을 특이사항에 넣었어요.';
    } catch (e) { st.err = '퇴사자를 특이사항에 넣지 못했어요: ' + errTxt(e); }
  }
  async function loadNote(ym) { if (st.notes[ym] !== undefined) return; try { st.notes[ym] = (await S.get('close_month/' + ym)) || {}; } catch (e) { st.notes[ym] = {}; st.err = '그 달 메모를 못 읽었어요: ' + errTxt(e); } }
  const note = () => st.notes[st.ym] || {};
  const locked = () => !!note().locked;
  const newId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // ---------- 화면
  function html() {
    if (!PIN.passed('close')) return '<div class="card"><h2>📋 결산마감 특이사항</h2><p class="note" style="margin:0 0 12px">금액 · 인사 내용이 있어 화면 비밀번호를 물어요.</p><button class="big-btn" data-cs="unlock">🔒 비밀번호 넣고 열기</button></div>';
    if (!st.items && !st.busy && !st.err) setTimeout(() => load(false), 0);
    const M = st.ym;
    // 12/27 PC 배치: .cs-w 묶음 셋(왼쪽 위 숫자 · 오른쪽 목록 · 왼쪽 아래 근속/입퇴사/마감). 1000px 아래에선 display:contents 라 예전 한 줄 그대로
    let h = '<div class="card cs"><div class="cs-w cs-a"><h2>📋 결산마감 특이사항 <button class="ref" data-cs="reload">' + (st.busy ? '읽는 중…' : '↻') + '</button></h2>' +
      '<div class="cl-ym"><button class="ds-nav ref" data-cs="prev" aria-label="이전 달">‹</button><b>' + esc(M.replace('-', '년 ')) + '월' + (locked() ? ' 🔒' : '') + '</b><button class="ds-nav ref" data-cs="next" aria-label="다음 달">›</button></div>';
    if (st.err) h += '<p class="err">' + esc(st.err) + '</p>';
    if (st.msg) h += '<p class="cs-msg">' + esc(st.msg) + '</p>';
    if (!st.items) return h + '<p class="note">읽는 중…</p></div></div>';
    const today = ymd(), cy = closeYmOf(today);
    if (cy !== today.slice(0, 7) && (M === cy || M === today.slice(0, 7)))   // 1~10일: 지난달 결산 기간 알림
      h += '<p class="cs-prev">' + (M === cy ? '📌 ' + +today.slice(5, 7) + '월 ' + CLOSE_DAY + '일까지는 <b>' + esc(ymLabel(cy)) + ' 결산</b>이 먼저 열려요. ' + esc(ymLabel(today.slice(0, 7))) + ' 것은 › 를 눌러 넣어 주세요.'
        : '⚠ 지금은 <b>' + esc(ymLabel(cy)) + ' 결산</b> 정리 기간이에요. ' + esc(ymLabel(cy)) + ' 일이면 ‹ 를 눌러 ' + esc(ymLabel(cy)) + '에 넣어 주세요.') + '</p>';
    const rows = rowsFor(st.items, M), hr = hrRows(st.staff || [], M, note(), ymd()), sm = summary(rows, hr);
    h += '<div class="cs-kpi"><div><b>' + sm.hin + '</b><span>당월 입사</span></div><div><b>' + sm.hout + '</b><span>당월 퇴사</span></div><div><b>' + sm.n + '</b><span>특이사항</span></div><div class="' + (sm.open ? 'hot' : '') + '"><b>' + sm.open + '</b><span>미완료' + (sm.carry ? '<br>이월 ' + sm.carry : '') + '</span></div><div class="wide"><b>' + (sm.amount ? won(sm.amount) + '원' : '-') + '</b><span>금액 합계' + (sm.dmiss ? ' · <b style="display:inline;font-size:inherit;color:#B91C1C">서류 미비 ' + sm.dmiss + '명</b>' : '') + (sm.ot ? ' · OT ' + sm.ot + '시간' : '') + (sm.days ? ' · 특근 ' + sm.days + '일' : '') + '</span></div></div>';
    h += '<div class="cl-acts"><button class="big-btn" data-cs="xlsx">⬇ 엑셀 받기</button><button class="big-btn sec" data-cs="pdf">📄 PDF · 인쇄</button></div></div><div class="cs-w cs-b" data-keep="cs-b">';
    if (st.form) return h + formHtml() + '</div></div>';
    if (st.hrForm) return h + hrFormHtml() + '</div></div>';
    // 특이사항
    const F = st.filter, shown = rows.filter(r => F === 'all' || (F === 'open' ? r.st !== '완료' : r.st === '완료'));
    h += '<div class="cs-head"><h3>특이사항 ' + rows.length + '건</h3><div class="cs-fil">' + [['all', '전체'], ['open', '미완료'], ['done', '완료']].map(o => '<button data-cs="filter" data-v="' + o[0] + '" aria-pressed="' + (F === o[0]) + '">' + o[1] + '</button>').join('') + '</div></div>' +
      '<button class="cs-qbtn" data-cs="search" aria-pressed="' + (st.q !== null) + '">' + (st.q !== null ? '✕ 검색 닫기' : '🔍 이미 쓴 특이사항 찾기 <small>지난 달 것까지</small>') + '</button>';
    if (st.q !== null) h += '<div class="cs-qbox"><input id="cs-q" type="search" data-csq="1" maxlength="40" value="' + esc(st.q) + '" placeholder="이름 · 내용 · 유형 · 달 (예: 홍길순 인센티브, 9월 경조)" autocomplete="off"><div id="cs-sres">' + searchHtml() + '</div></div>';
    if (!locked()) h += '<button class="big-btn" data-cs="add">＋ 특이사항 추가</button>';
    const stray = locked() ? [] : strayItems(st.items, M);
    if (stray.length) h += '<div class="cs-stray"><b>🔁 ' + esc(ymLabel(ymAdd(M, 1))) + ' 1~' + CLOSE_DAY + '일에 ' + esc(ymLabel(ymAdd(M, 1))) + '로 적은 글 ' + stray.length + '건</b><small>' + esc(ymLabel(M)) + ' 일이면 「' + esc(ymLabel(M)) + '로 옮기기」를 눌러 주세요. ' + esc(ymLabel(ymAdd(M, 1))) + ' 일이 맞으면 그대로 두면 돼요.</small><ul>' +
      stray.map(x => '<li><div><span class="cs-tag" style="--tc:' + (TCOL[x.it.type] || '#4B5563') + '">' + esc(x.it.type || '기타') + '</span> <b>' + esc(x.it.name || '') + '</b> <small>' + esc(partOf(x.it)) + ' · ' + esc(md(kstDay(x.it.at))) + ' 적음</small><br>' + esc(x.it.text || '') +
        (x.dup ? '<br><em>⚠ ' + esc(ymLabel(M)) + '에 비슷한 글이 이미 있어요: ' + esc(x.dup.text || '') + ' → 같은 건이면 옮기지 말고 ' + esc(ymLabel(ymAdd(M, 1))) + ' 쪽을 지워 주세요</em>' : '') + '</div>' +
        '<button class="ref" data-cs="moveym" data-id="' + esc(x.it.id) + '">' + esc(ymLabel(M)) + '로 옮기기</button></li>').join('') + '</ul></div>';
    h += shown.length ? '<ul class="cs-list">' + shown.map((r, i) => partHead(shown, i) + rowHtml(r)).join('') + '</ul>' : '<p class="note ds-empty">' + (rows.length ? '해당하는 건이 없어요.' : '이 달 특이사항이 아직 없어요. 생길 때마다 한 건씩 넣어 두면 월말에 그대로 문서가 돼요.') + '</p>';
    h += '</div><div class="cs-w cs-c" data-keep="cs-c">';
    // 근속 도래
    const ten = tenureDue(tenPeople(st.staff, st.lp), M, st.tenDone);
    if (ten.length) {
      const lab = { miss: '놓침', now: ymLabel(M), next: '다음 달' };
      h += '<div class="cs-head"><h3>근속 도래 ' + ten.length + '명' + (ten.some(t => !t.added) ? ' · 남은 ' + ten.filter(t => !t.added).length : ' · 다 챙김') + '</h3></div><p class="note" style="margin:0 0 8px">' + TENURE_JOBS.join(' · ') + ' 중 입사일로부터 ' + TENURE_YEARS.join(' · ') + '년이 되는 분이에요. 도달일이 ' + TENURE_CUT + '일까지면 그 달, 넘으면 다음 달 인상이에요. 「특이사항에 넣기」를 누르면 임금인상 건으로 들어가요.</p><ul class="cs-list">' +
        ten.map(t => '<li class="cs-ten ' + t.when + (t.added ? ' added' : '') + '"><div><span class="cs-tag" style="--tc:' + (t.when === 'miss' ? '#B91C1C' : t.when === 'now' ? '#1D4ED8' : '#6B7280') + '">' + esc(lab[t.when]) + '</span><b>' + esc(t.name) + '</b> <small>' + esc(t.dept) + '</small>' +
          '<div class="cs-sub">근속 ' + t.n + '년 · ' + esc(md(t.day)) + ' 도달 → <b>' + esc(ymLabel(t.ym)) + ' 인상</b> (입사 ' + esc(t.hired) + ')</div></div>' +
          (t.added ? '<span class="cs-tdone' + (t.skip ? ' skip' : '') + '">' + (t.skip ? '안 함' : '넣음 ✓') + '</span>' : locked() && t.ym <= M ? '' : '<div class="cs-tbtn"><button class="ref" data-cs="tenadd" data-id="' + esc(t.id) + '">특이사항에 넣기</button><button class="ref" data-cs="tenskip" data-id="' + esc(t.id) + '">안 함</button></div>') + '</li>').join('') + '</ul>';
    }
    // 입퇴사
    h += '<div class="cs-head"><h3>입퇴사 현황 ' + hr.length + '명</h3></div><p class="note" style="margin:0 0 8px">직원 명단에서 이 달 입사일 · 퇴사일인 분을 자동으로 넣어요. 누르면 서류 4종 체크 · 퇴사사유 · 비고를 적을 수 있어요.</p>';
    h += hr.length ? '<ul class="cs-list">' + hr.map(p => '<li class="cs-hr"><button data-cs="hr" data-id="' + esc(p.id) + '"' + (locked() ? ' disabled' : '') + '><span class="cs-tag" style="--tc:' + (p.isOut ? '#B91C1C' : '#047857') + '">' + (p.isIn && p.isOut ? '입·퇴사' : p.isOut ? '퇴사' : '입사') + '</span><b>' + esc(p.name) + '</b> <small>' + esc(p.dept) + (p.manual ? ' · 직접 추가' : '') + '</small>' +
      '<div class="cs-sub">' + [p.hired ? '입사 ' + esc(md(p.hired)) : '', p.left ? '마지막 근로 ' + esc(md(p.left)) : '', esc(p.state), p.reason ? '사유: ' + esc(p.reason) : ''].filter(Boolean).join(' · ') + (p.memo ? '<br>' + esc(p.memo) : '') + '</div>' + docsLine(p) + '</button></li>').join('') + '</ul>' : '<p class="note">이 달 입사 · 퇴사한 분이 직원 명단에 없어요.</p>';
    if (!locked()) h += '<button class="big-btn sec" data-cs="hradd">＋ 명단에 없는 분 직접 추가</button>';
    // 마감
    h += '<div class="cs-lock">' + (locked() ? '<p class="note" style="margin:0 0 8px">🔒 ' + esc(ymLabel(M)) + ' 마감됨 · 내용은 고정, 처리 상태(본사 전달 · 완료)만 바꿀 수 있어요. 새로 생긴 건은 다음 달로 넣어 주세요.</p><button class="ref" data-cs="unlockm">마감 풀기</button>'
      : '<button class="big-btn sec" data-cs="lockm">🔒 ' + esc(ymLabel(M)) + ' 마감하기</button><p class="note">마감하면 이 달 내용이 고정돼요. 매월 · 회차 건은 다음 달에도 나와요.</p>') + '</div>';
    return h + '</div></div>';
  }
  /** 파트가 바뀌는 줄 위에 '룸메이드 3건' 머리 */
  function partHead(list, i) {
    const pt = partOf(list[i].it); if (i && partOf(list[i - 1].it) === pt) return '';
    const n = list.filter(r => partOf(r.it) === pt).length;
    return '<li class="cs-part"><b>' + esc(pt) + '</b><span>' + n + '건</span></li>';
  }
  function rowHtml(r) {
    const it = r.it, tc = TCOL[it.type] || '#4B5563', nums = [it.ot ? 'OT ' + it.ot + '시간' : '', it.days ? '특근 ' + it.days + '일' : '', it.amount ? won(it.amount) + '원' : ''].filter(Boolean).join(' · ');
    return '<li class="cs-it' + (r.st === '완료' ? ' done' : '') + '"><div class="cs-top"><span class="cs-tag" style="--tc:' + tc + '">' + esc(it.type || '기타') + '</span>' + (r.carry ? '<span class="cs-carry">' + esc(ymLabel(r.ym)) + ' 이월</span>' : '') + (r.round ? '<span class="cs-round">' + esc(r.round) + '</span>' : '') +
      '<select class="cs-st" data-cs="st" data-id="' + esc(it.id) + '" data-ym="' + esc(r.ym) + '" style="--sc:' + SCOL[r.st] + '">' + STATES.map(s => '<option' + (s === r.st ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></div>' +
      '<button class="cs-body" data-cs="edit" data-id="' + esc(it.id) + '"><b>' + esc(it.name || '') + '</b> <small>' + esc(it.dept || '') + '</small><div>' + esc(it.text || '') + '</div>' +
      (nums || it.memo || (it.docs && it.docs.length) ? '<div class="cs-sub">' + esc(nums) + (it.docs && it.docs.length ? (nums ? ' · ' : '') + '📎 ' + esc(it.docs.join(', ')) : '') + (it.memo ? (nums || (it.docs && it.docs.length) ? ' · ' : '') + esc(it.memo) : '') + '</div>' : '') + '</button></li>';
  }
  const mark = (txt, q) => {   // 찾은 낱말 노랗게 (띄어쓰기 그대로 맞는 것만)
    let h = esc(txt || ''); const ws = String(q || '').trim().split(/\s+/).filter(w => w.length > 0).map(w => esc(w));
    ws.sort((a, b) => b.length - a.length).forEach(w => { h = h.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), m => '\u0001' + m + '\u0002'); });
    return h.replace(/\u0001/g, '<mark>').replace(/\u0002/g, '</mark>');
  };
  function searchHtml() {
    const q = st.q || '';
    if (!q.trim()) return '<p class="cs-qn">지난 달 것까지 모두 찾아요. 이미 쓴 건이 있으면 새로 넣지 말고 그 건을 고쳐 주세요.</p>';
    const all = searchItems(st.items, q), xs = all.slice(0, 40), now = thisYm();
    if (!all.length) return '<p class="cs-qn">「' + esc(q) + '」 들어간 특이사항이 없어요. 새로 넣어도 돼요.</p>';
    return '<p class="cs-qn"><b>' + all.length + '건</b> 찾았어요' + (all.length > xs.length ? ' (새 것부터 ' + xs.length + '건만 보여요 · 낱말을 더 넣어 보세요)' : '') + '</p><ul class="cs-list">' + xs.map(it => {
      const tc = TCOL[it.type] || '#4B5563', ok = doneAll(it, now);
      return '<li class="cs-it"><div class="cs-top"><span class="cs-tag" style="--tc:' + tc + '">' + esc(it.type || '기타') + '</span><span class="cs-qy">' + esc(spanLabel(it)) + '</span><span class="cs-qs' + (ok ? ' ok' : '') + '">' + (ok ? '완료' : '미완료') + '</span></div>' +
        '<button class="cs-body" data-cs="edit" data-id="' + esc(it.id) + '"><b>' + mark(it.name, q) + '</b> <small>' + mark(it.dept, q) + '</small><div>' + mark(it.text, q) + '</div>' + (it.memo ? '<div class="cs-sub">' + mark(it.memo, q) + '</div>' : '') + '</button>' +
        (it.start && it.start !== st.ym ? '<button class="ref cs-qgo" data-cs="goym" data-v="' + esc(it.start) + '">' + esc(ymLabel(it.start)) + ' 결산 보기</button>' : '') + '</li>';
    }).join('') + '</ul>';
  }
  function simHtml() {
    const f = st.form; if (!f || !st.items) return '';
    const xs = similarItems(st.items, f); if (!xs.length) return '';
    return '<div class="cs-sim"><b>⚠ 비슷한 특이사항이 이미 있어요</b> <small>같은 건이면 새로 넣지 말고 그 건을 고쳐 주세요</small><ul>' + xs.map(x => '<li><div><span class="cs-qy">' + esc(spanLabel(x.it)) + '</span> <b>' + esc(x.it.name || '') + '</b> <small>' + esc(x.it.type || '') + '</small><br>' + esc(x.it.text || '') + '</div><button class="ref" data-cs="edit" data-id="' + esc(x.it.id) + '">그 건 열기</button></li>').join('') + '</ul></div>';
  }
  function formHtml() {
    const f = st.form, names = (st.staff || []).filter(p => p.status !== '퇴사' || (p.left && p.left >= ymAdd(st.ym, -3) + '-01')).map(p => p.name).filter(Boolean);
    const sel = (k, list) => '<select data-csf="' + k + '">' + list.map(x => '<option' + (x === f[k] ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select>';
    return '<div class="cs-form"><h3>' + (f.id ? '특이사항 고치기' : '특이사항 추가') + '</h3>' +
      '<label>대상자<input id="cs-fname" data-csf="name" list="cs-names" maxlength="40" value="' + esc(f.name) + '" placeholder="이름 (여러 명은 / 로) · 전 근무자"><datalist id="cs-names">' + Array.from(new Set(names)).sort().map(n => '<option value="' + esc(n) + '">').join('') + '</datalist></label>' +
      '<div class="cs-2"><label>부서' + sel('dept', DEPTS) + '</label><label>유형' + sel('type', TYPES) + '</label></div>' +
      '<label>내용<textarea id="cs-ftext" data-csf="text" rows="3" maxlength="400" placeholder="예: 10년 도래 임금 인상 적용 필요 (8월 누락분 지급 요망)">' + esc(f.text) + '</textarea></label>' +
      '<div id="cs-simbox">' + simHtml() + '</div>' +
      '<div class="cs-3"><label>OT(시간)<input data-csf="ot" inputmode="decimal" value="' + esc(f.ot) + '"></label><label>특근(일)<input data-csf="days" inputmode="decimal" value="' + esc(f.days) + '"></label><label>금액(원)<input data-csf="amount" inputmode="numeric" value="' + esc(f.amount) + '"></label></div>' +
      '<div class="cs-seg">' + [['once', '이번 한 번'], ['times', '회차 (나눠서)'], ['monthly', '매월 반복']].map(o => '<button data-cs="kind" data-v="' + o[0] + '" aria-pressed="' + (f.kind === o[0]) + '">' + o[1] + '</button>').join('') + '</div>' +
      '<p class="cs-khint">다음 달에도 확인해야 하는 건만 다음 달 목록에 넘어가요: 「매월 반복」(끝나는 월까지) · 「회차」. 「이번 한 번」은 그 달에만 있어요.' + (f.kind === 'once' && /^\d{4}-\d{2}$/.test(f.start) ? ' <button class="ref" data-cs="nextalso">📌 ' + esc(ymLabel(ymAdd(f.start, 1))) + '에도 보기</button>' : '') + '</p>' +
      '<div class="cs-2"><label>' + (f.kind === 'once' ? '적용 월' : '시작 월') + '<input type="month" data-csf="start" value="' + esc(f.start) + '"></label>' +
      (f.kind === 'times' ? '<label>몇 회<input data-csf="n" inputmode="numeric" value="' + esc(f.n) + '"></label>' : f.kind === 'monthly' ? '<label>끝나는 월 (비우면 계속)<input type="month" data-csf="end" value="' + esc(f.end) + '"></label>' : '') + '</div>' +
      '<label>동봉 서류 <small>(쉼표로)</small><input data-csf="docs" maxlength="120" value="' + esc(f.docs) + '" placeholder="예: 가족관계증명서, 청첩장"></label>' +
      '<label>비고<input data-csf="memo" maxlength="120" value="' + esc(f.memo) + '" placeholder="예: 상시 적용 · 2015년 8월 1일 입사"></label>' +
      (f.err ? '<p class="err">' + esc(f.err) + '</p>' : '') +
      '<div class="cl-acts"><button class="big-btn" data-cs="save"' + (f.saving ? ' disabled' : '') + '>' + (f.saving ? '저장 중…' : '저장') + '</button><button class="big-btn sec" data-cs="cancel">취소</button></div>' +
      (f.id ? '<p style="text-align:center;margin:12px 0 0">' + (f.kind === 'monthly' && !f.end0 ? '<button class="ref" data-cs="stop">이번 달까지만 (반복 끝내기)</button> ' : '') + '<button class="ref cs-del" data-cs="del">지우기</button></p>' : '') + '</div>';
  }
  function docsLine(p) {
    const ck = docCheck(p.docs);
    return '<div class="cs-docs">' + DOCS.map(x => '<i class="' + (p.docs && p.docs[x[0]] ? 'on' : '') + '"' + (p.docs && p.docs[x[0]] === 2 ? ' title="해당 없음"' : '') + '>' + (p.docs ? (p.docs[x[0]] === 2 ? '- ' : p.docs[x[0]] ? '○ ' : '× ') : '') + esc(x[1].replace(' 사본', '')) + '</i>').join('') +
      '<b class="' + (docOk(ck) ? 'ok' : ck === '-' ? 'unk' : 'bad') + '">' + (ck === '-' ? '서류 정보 없음' : esc(ck.replace(' : ', ': '))) + '</b></div>';
  }
  function hrFormHtml() {
    const f = st.hrForm;
    return '<div class="cs-form"><h3>' + (f.manual ? (f.idx >= 0 ? '직접 추가한 분 고치기' : '명단에 없는 분 직접 추가') : esc(f.name) + ' 님') + '</h3>' +
      (f.manual ? '<label>성명<input data-csh="name" maxlength="20" value="' + esc(f.name) + '"></label><div class="cs-2"><label>부서<select data-csh="dept">' + DEPTS.map(x => '<option' + (x === f.dept ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></label><label>근로 여부<select data-csh="state">' + ['재직', '퇴사', '입사 진행'].map(x => '<option' + (x === f.state ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></label></div>' +
        '<div class="cs-2"><label>입사일<input type="date" data-csh="hired" value="' + esc(f.hired) + '"></label><label>마지막 근로일<input type="date" data-csh="left" value="' + esc(f.left) + '"></label></div>'
        : '<p class="note" style="margin:0 0 8px">' + esc(f.dept) + ' · 입사 ' + esc(f.hired || '-') + (f.left ? ' · 마지막 근로 ' + esc(f.left) : '') + '<br>이름 · 날짜는 입퇴사 앱 · 직원 명단에서 고쳐요.</p>') +
      '<div class="cs-dform"><span>서류 확인' + (f.docsSrc && !f.docsTouched ? ' <small>(' + esc(f.docsSrc) + ' 기준)</small>' : '') + ' <small>누를 때마다 ○ 있음 → - 해당 없음 → 없음</small></span><div>' + DOCS.map(x => '<button data-cs="doc" data-v="' + x[0] + '" aria-pressed="' + !!(f.docs && f.docs[x[0]]) + '">' + (f.docs && f.docs[x[0]] === 2 ? '- ' : f.docs && f.docs[x[0]] ? '○ ' : '') + esc(x[1]) + (f.docs && f.docs[x[0]] === 2 ? ' <small>해당 없음</small>' : '') + '</button>').join('') + '</div></div>' +
      '<label>퇴사사유<input data-csh="reason" maxlength="60" value="' + esc(f.reason) + '" placeholder="예: 개인사유"></label>' +
      '<label>비고<input data-csh="memo" maxlength="120" value="' + esc(f.memo) + '" placeholder="예: 경력수당 적용 · 지난달 누락분 지급 필요"></label>' +
      (f.err ? '<p class="err">' + esc(f.err) + '</p>' : '') +
      '<div class="cl-acts"><button class="big-btn" data-cs="hrsave"' + (f.saving ? ' disabled' : '') + '>' + (f.saving ? '저장 중…' : '저장') + '</button><button class="big-btn sec" data-cs="cancel">취소</button></div>' +
      (f.manual && f.idx >= 0 ? '<p style="text-align:center;margin:12px 0 0"><button class="ref cs-del" data-cs="hrdel">지우기</button></p>' : '') + '</div>';
  }

  // ---------- 저장
  function openForm(it) {
    st.form = it ? { id: it.id, name: it.name || '', dept: it.dept || DEPTS[0], type: it.type || TYPES[0], text: it.text || '', ot: it.ot || '', days: it.days || '', amount: it.amount || '', kind: it.kind || 'once', start: it.start || st.ym, end: it.end || '', end0: it.end || '', n: it.n || 3, docs: (it.docs || []).join(', '), memo: it.memo || '', err: '' }
      : { id: '', name: '', dept: DEPTS[0], type: TYPES[0], text: '', ot: '', days: '', amount: '', kind: 'once', start: st.ym, end: '', n: 3, docs: '', memo: '', err: '' };
    c.draw(); window.scrollTo(0, 0);
  }
  const numOr0 = v => { const n = Number(String(v || '').replace(/[,\s원]/g, '')); return isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0; };
  async function saveForm() {
    const f = st.form; if (!f || f.saving) return;
    const name = String(f.name || '').trim(), text = String(f.text || '').trim();
    if (!name) { f.err = '대상자를 넣어 주세요. (여러 명은 / 로, 전체면 "전 근무자")'; c.draw(); return; }
    if (!text) { f.err = '내용을 넣어 주세요.'; c.draw(); return; }
    if (!/^\d{4}-\d{2}$/.test(f.start)) { f.err = '월을 골라 주세요.'; c.draw(); return; }
    if (f.kind === 'monthly' && f.end && f.end < f.start) { f.err = '끝나는 월이 시작 월보다 빨라요.'; c.draw(); return; }
    const n = Math.round(numOr0(f.n));
    if (f.kind === 'times' && (n < 2 || n > 24)) { f.err = '회차는 2~24 사이로 넣어 주세요.'; c.draw(); return; }
    if ((st.notes[f.start] || {}).locked && !f.id) { f.err = ymLabel(f.start) + '은 마감됐어요. 다음 달로 넣어 주세요.'; c.draw(); return; }
    if (!f.id && !f.simOk) {   // 거의 같은 글이 이미 있으면 한 번 물어봄
      const top = similarItems(st.items, f)[0];
      if (top && (top.ts >= 0.8 || (top.same && top.ts >= 0.5))) {
        if (!(await UI.ask('비슷한 특이사항이 이미 있어요.\n\n' + spanLabel(top.it) + ' · ' + (top.it.name || '') + ' · ' + (top.it.type || '') + '\n' + (top.it.text || '') + '\n\n그래도 새로 넣을까요?'))) return;
        f.simOk = true;
      }
    }
    const old = f.id ? st.items.find(x => x.id === f.id) : null;
    const staff = (st.staff || []).find(p => p.name === name);
    const d = { name: name.slice(0, 40), staffId: staff ? staff.id : '', dept: f.dept, type: f.type, text: text.slice(0, 400), ot: numOr0(f.ot), days: numOr0(f.days), amount: Math.round(numOr0(f.amount)),
      kind: f.kind, start: f.start, end: f.kind === 'monthly' ? (f.end || '') : '', n: f.kind === 'times' ? n : 0,
      docs: String(f.docs || '').split(/[,·]/).map(x => x.trim()).filter(Boolean).slice(0, 8), memo: String(f.memo || '').trim().slice(0, 120),
      st: old ? (old.st || {}) : {}, del: false, at: old ? old.at : Date.now(), by: c.who(), upd: S.SERVER_TIME, uid: c.uid() };
    const id = f.id || newId();
    f.saving = true; f.err = ''; c.draw();
    try { await S.set('close_items/' + id, d); } catch (e) { f.saving = false; f.err = '저장하지 못했어요: ' + errTxt(e); c.draw(); return; }
    const loc = Object.assign({}, d, { id, upd: Date.now() });
    st.items = st.items.filter(x => x.id !== id).concat([loc]);
    st.form = null; say(name + ' · ' + d.type + ' 저장했어요.');
  }
  async function patchItem(id, fn, okMsg) {
    const it = st.items.find(x => x.id === id); if (!it) return;
    const nx = JSON.parse(JSON.stringify(it)); fn(nx); delete nx.id;
    nx.upd = S.SERVER_TIME; nx.uid = c.uid();
    try { await S.set('close_items/' + id, nx); } catch (e) { say('저장하지 못했어요: ' + errTxt(e)); return false; }
    Object.assign(it, nx, { upd: Date.now() }); if (nx.del) st.items = st.items.filter(x => x.id !== id);
    if (okMsg) say(okMsg); else c.draw();
    return true;
  }
  async function saveNote(ym, fn, okMsg) {
    const nt = JSON.parse(JSON.stringify(st.notes[ym] || {})); fn(nt);
    nt.at = S.SERVER_TIME; nt.uid = c.uid(); nt.by = c.who();
    try { await S.set('close_month/' + ym, nt); } catch (e) { say('저장하지 못했어요: ' + errTxt(e)); return false; }
    st.notes[ym] = Object.assign(nt, { at: Date.now() }); if (okMsg) say(okMsg); else c.draw();
    return true;
  }
  function openHr(id) {
    const hr = hrRows(st.staff || [], st.ym, note(), ymd()), p = hr.find(x => x.id === id); if (!p) return;
    st.hrForm = Object.assign({ err: '', idx: p.manual ? +String(p.id).slice(1) : -1 }, p); c.draw(); window.scrollTo(0, 0);
  }
  async function saveHr() {
    const f = st.hrForm; if (!f || f.saving) return;
    const clean = v => String(v || '').trim();
    if (f.manual && !clean(f.name)) { f.err = '성명을 넣어 주세요.'; c.draw(); return; }
    if (f.manual && !f.hired && !f.left) { f.err = '입사일이나 마지막 근로일 중 하나는 넣어 주세요.'; c.draw(); return; }
    f.saving = true; c.draw();
    const ok = await saveNote(st.ym, nt => {
      if (f.manual) {
        nt.hrx = nt.hrx || [];
        const x = { name: clean(f.name).slice(0, 20), dept: f.dept || '', state: f.state || '재직', hired: f.hired || '', left: f.left || '', reason: clean(f.reason).slice(0, 60), memo: clean(f.memo).slice(0, 120) };
        if (f.docsTouched || f.docs) x.docs = docsNorm(f.docs);
        if (f.idx >= 0) nt.hrx[f.idx] = x; else nt.hrx.push(x);
      } else { nt.hr = nt.hr || {}; const prev = nt.hr[f.id] || {}; nt.hr[f.id] = { reason: clean(f.reason).slice(0, 60), memo: clean(f.memo).slice(0, 120) }; if (f.docsTouched) nt.hr[f.id].docs = docsNorm(f.docs); else if (prev.docs) nt.hr[f.id].docs = prev.docs; }
    }, '저장했어요.');
    if (ok) st.hrForm = null; else f.saving = false;
    c.draw();
  }

  // ---------- 내려받기
  function pack() {
    const M = st.ym, rows = rowsFor(st.items || [], M), hr = hrRows(st.staff || [], M, note(), ymd());
    return { M, rows, hr, sm: summary(rows, hr), site: '한화리조트 해운대', made: ymd(), by: c.who() };
  }
  // 엑셀 = PDF 와 같은 모양 한 장 (11/19 소장님: PDF 양식이 더 깔끔) — 14칸 격자: 제목 · 요약 5칸 · 유형 · 입퇴사 표 · 특이사항 표 · 합계 · 설명
  const PART_XS = { b: 1, sz: 10.5, c: '#0E1E36', bg: '#E8EDF5', bd: { t: ['thin', '#C7D0DD'], b: ['medium', '#0E1E36'] }, ind: 1 };   // 파트 머리 줄
  function xlsxOut() {
    const P = pack(), W = c.xlsx, N = 14, rows = [], merge = [], heights = {};
    const cw = [6, 12, 10, 9, 11, 9, 11, 7, 7, 7, 11, 16, 10, 24];
    const L = i => W.col(i);
    const put = (r, ci, v, sty) => { (rows[r] = rows[r] || [])[ci] = { v: v == null ? '' : v, s: sty }; };
    const span = (r, a, b2, v, sty, all) => { put(r, a, v, sty); if (all) for (let i = a + 1; i <= b2; i++) put(r, i, '', sty); if (b2 > a) merge.push(L(a) + (r + 1) + ':' + L(b2) + (r + 1)); };
    const box = (r1, r2, a, b2, sty) => { for (let r = r1; r <= r2; r++) for (let i = a; i <= b2; i++) if (!(rows[r] && rows[r][i])) put(r, i, '', sty); };
    const wdt = t => [...String(t || '')].reduce((n, ch) => n + (/[ᄀ-ᇿ㄰-㆏가-힯一-鿿]/.test(ch) ? 1.75 : 1), 0);
    const lines = (t, w) => String(t || '').split('\n').reduce((n, x) => n + Math.max(1, Math.ceil(wdt(x) / Math.max(4, w - 1))), 0);
    const fit = (r, pairs) => { const n = Math.max(1, ...pairs.map(x => lines(x[0], x[1]))); if (n > 1) heights[r] = Math.min(409, n * 13.5 + 5); };
    let r = 0;
    span(r, 0, 9, '결산마감 특이사항  ' + P.M.replace('-', '년 ') + '월', 'title', true);
    span(r, 10, 13, P.site + ' 객실과\n작성 ' + P.made + (P.by ? ' · ' + P.by : ''), 'subr'); for (let i = 11; i <= 13; i++) put(r, i, '', 'title');
    heights[r] = 32; r += 2;
    // 요약 5칸 (PDF 위쪽 상자)
    const kpi = [['당월 입사', P.sm.hin + '명'], ['당월 퇴사', P.sm.hout + '명' + (P.sm.dmiss ? ' · 서류 미비 ' + P.sm.dmiss : '')], ['특이사항', P.sm.n + '건'], ['미완료', P.sm.open + '건' + (P.sm.carry ? ' (이월 ' + P.sm.carry + ')' : '')], ['금액 합계', P.sm.amount ? won(P.sm.amount) + '원' : '-']];
    const kc = [[0, 2], [3, 5], [6, 8], [9, 11], [12, 13]];
    kpi.forEach((k, i) => { span(r, kc[i][0], kc[i][1], k[0], 'kpil', true); span(r + 1, kc[i][0], kc[i][1], k[1], 'kpiv', true); });
    heights[r] = 18; heights[r + 1] = 26; r += 2;
    const types = Object.keys(P.sm.byType).sort((a2, b2) => TYPES.indexOf(a2) - TYPES.indexOf(b2));
    if (types.length) { span(r, 0, N - 1, '유형별  ' + types.map(t => t + ' ' + P.sm.byType[t].n + '건' + (P.sm.byType[t].amount ? ' (' + won(P.sm.byType[t].amount) + '원)' : '')).join('   ·   '), 'sub'); r++; }
    r++;
    // 입퇴사
    span(r, 0, N - 1, '입 / 퇴사자 현황 (' + P.hr.length + '명)', 'sec'); heights[r] = 22; r++;
    ['순번', '부서', '성명', '구분', '입사일자', '근로여부', '마지막\n근로일', '근로\n계약서', '입사\n지원서', '신분증\n사본', '통장\n사본', '서류 확인', '퇴사사유', '비고'].forEach((h, i) => put(r, i, h, 'head')); heights[r] = 28; r++;
    if (P.hr.length) P.hr.forEach((p, i) => {
      [[i + 1, 'num'], [p.dept, 'cell'], [p.name, 'cellb'], [p.isIn && p.isOut ? '입·퇴사' : p.isOut ? '퇴사' : '입사', p.isOut ? 'out' : 'in'], [p.hired, 'num'], [p.state, 'num'], [p.left, 'num']]
        .concat(DOCS.map(x => [p.docs ? docMark(p.docs[x[0]]) : '', 'num']), [[docCheck(p.docs), /^미비/.test(docCheck(p.docs)) ? 'carry' : docOk(docCheck(p.docs)) ? 'done' : 'num'], [p.reason, 'wrap'], [p.memo, 'wrap']])
        .forEach((x, ci) => put(r, ci, x[0], x[1]));
      fit(r, [[docCheck(p.docs), cw[11]], [p.reason, cw[12]], [p.memo, cw[13]]]); r++;
    });
    else { span(r, 0, N - 1, '이 달 입사 · 퇴사자 없음', 'num', true); r++; }
    r++;
    // 특이사항 (내용 = E~H 네 칸 합침)
    span(r, 0, N - 1, '특이사항 (' + P.rows.length + '건)', 'sec'); heights[r] = 22; r++;
    [[0, '번호'], [1, '부서'], [2, '대상자'], [3, '유형'], [4, '내용'], [8, 'OT'], [9, '특근'], [10, '금액 (원)'], [11, '적용 월'], [12, '조치'], [13, '비고']].forEach(x => put(r, x[0], x[1], 'head'));
    for (let i = 5; i <= 7; i++) put(r, i, '', 'head'); merge.push('E' + (r + 1) + ':H' + (r + 1)); heights[r] = 22; r++;
    const textW = cw[4] + cw[5] + cw[6] + cw[7];
    if (P.rows.length) P.rows.forEach((x, i) => {
      if (!i || partOf(P.rows[i - 1].it) !== partOf(x.it)) { const pt = partOf(x.it); span(r, 0, N - 1, '■ ' + pt + '  ' + P.rows.filter(y => partOf(y.it) === pt).length + '건', PART_XS, true); heights[r] = 20; r++; }
      const txt = x.it.text + (x.it.docs && x.it.docs.length ? '\n(동봉: ' + x.it.docs.join(', ') + ')' : ''), when = (x.carry ? ymLabel(x.ym) + ' 이월' : ymLabel(x.ym)) + (x.round ? ' · ' + x.round : '');
      put(r, 0, i + 1, 'num'); put(r, 1, x.it.dept, 'cell'); put(r, 2, x.it.name, 'cellb'); put(r, 3, x.it.type, 'cellb');
      span(r, 4, 7, txt, 'wrap', true);
      put(r, 8, x.it.ot || '', 'num'); put(r, 9, x.it.days || '', 'num'); put(r, 10, x.it.amount || '', 'won');
      put(r, 11, when, x.carry ? 'carry' : 'num'); put(r, 12, x.st, x.st === '완료' ? 'done' : 'num'); put(r, 13, x.it.memo || '', 'wrap');
      fit(r, [[txt, textW], [x.it.name, cw[2]], [when, cw[11]], [x.it.memo, cw[13]]]); r++;
    });
    else { span(r, 0, N - 1, '이 달 특이사항 없음', 'num', true); r++; }
    if (P.sm.amount || P.sm.ot || P.sm.days) {
      span(r, 0, 7, '합계', 'tot', true); put(r, 8, P.sm.ot || '', 'tot'); put(r, 9, P.sm.days || '', 'tot'); put(r, 10, P.sm.amount || '', 'tot'); for (let i = 11; i <= 13; i++) put(r, i, '', 'tot'); r++;
    }
    r++;
    span(r, 0, N - 1, '매월 = 끝나는 달까지 매달 나오는 건 · 회차 = 나눠서 지급하는 건의 이번 순서 · 서류 - = 해당 없음(하도급 일용)', 'foot');
    box(0, 0, 0, N - 1, 'title');
    const blob = W.book([{ name: '결산마감 특이사항', rows, cols: cw, merge, heights }]);
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = P.M.slice(2, 4) + '년 ' + +P.M.slice(5, 7) + '월 해운대 결산마감 특이사항.xlsx';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  function pdfHtml() {
    const P = pack(), e = esc;
    const kpi = [['당월 입사', P.sm.hin + '명'], ['당월 퇴사', P.sm.hout + '명' + (P.sm.dmiss ? ' · 서류 미비 ' + P.sm.dmiss : '')], ['특이사항', P.sm.n + '건'], ['미완료', P.sm.open + '건' + (P.sm.carry ? ' (이월 ' + P.sm.carry + ')' : '')], ['금액 합계', P.sm.amount ? won(P.sm.amount) + '원' : '-']];
    const types = Object.keys(P.sm.byType).sort((a, b) => TYPES.indexOf(a) - TYPES.indexOf(b));
    return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>' + e(P.M.slice(2, 4) + '년 ' + +P.M.slice(5, 7) + '월 해운대 결산마감 특이사항') + '</title><style>' +
      '@page{size:A4 landscape;margin:11mm 10mm}*{box-sizing:border-box}body{font-family:"Pretendard","Apple SD Gothic Neo","맑은 고딕",system-ui,sans-serif;color:#111827;margin:0;font-size:10.5px;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      '.hd{display:flex;align-items:flex-end;justify-content:space-between;border-bottom:2.5px solid #0E1E36;padding-bottom:7px;margin-bottom:10px}.hd h1{font-size:20px;margin:0;letter-spacing:-.3px}.hd h1 span{color:#B08A2E}.hd p{margin:0;color:#4B5563;font-size:10.5px;text-align:right;line-height:1.5}' +
      '.kpi{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-bottom:10px}.kpi div{border:1px solid #D6DCE5;border-radius:8px;padding:7px 10px;background:#F7F9FC}.kpi b{display:block;font-size:16px}.kpi span{color:#4B5563;font-size:9.5px}' +
      '.types{display:flex;flex-wrap:wrap;gap:5px;margin:-2px 0 12px}.types i{font-style:normal;border-radius:99px;padding:2px 8px;font-size:9.5px;font-weight:700;color:#fff}' +
      'h2{font-size:13px;margin:12px 0 6px;padding-left:7px;border-left:4px solid #0E1E36}table{width:100%;border-collapse:collapse;table-layout:fixed}th{background:#0E1E36;color:#fff;font-weight:700;font-size:9.5px;padding:5px 4px}' +
      'td{border-bottom:1px solid #E1E6ED;padding:5px 4px;vertical-align:top;line-height:1.45;word-break:keep-all;overflow-wrap:anywhere}tr:nth-child(even) td{background:#F8FAFC}td.c{text-align:center}td.r{text-align:right;font-variant-numeric:tabular-nums}' +
      '.tg{display:inline-block;border-radius:4px;padding:1px 5px;font-size:9px;font-weight:700;color:#fff}.st{display:inline-block;border:1.3px solid;border-radius:99px;padding:0 6px;font-size:9px;font-weight:700}.cy{color:#B91C1C;font-weight:700}.sm{color:#6B7280;font-size:9px}' +
      'tr.pt td{background:#E8EDF5!important;font-weight:800;font-size:10.5px;color:#0E1E36;border-bottom:1.5px solid #0E1E36;padding:4px 6px}tr.pt span{font-weight:600;color:#4B5563;font-size:9.5px;margin-left:4px}tr.pt{break-after:avoid}thead{display:table-header-group}tr{break-inside:avoid}.pb{break-before:page}.ft{margin-top:8px;color:#6B7280;font-size:9px}</style></head><body>' +
      '<div class="hd"><h1>결산마감 특이사항 <span>' + e(P.M.replace('-', '년 ')) + '월</span></h1><p>' + e(P.site) + ' 객실과<br>작성 ' + e(P.made) + (P.by ? ' · ' + e(P.by) : '') + '</p></div>' +
      '<div class="kpi">' + kpi.map(k => '<div><b>' + e(k[1]) + '</b><span>' + e(k[0]) + '</span></div>').join('') + '</div>' +
      (types.length ? '<div class="types">' + types.map(t => '<i style="background:' + (TCOL[t] || '#4B5563') + '">' + e(t) + ' ' + P.sm.byType[t].n + (P.sm.byType[t].amount ? ' · ' + won(P.sm.byType[t].amount) + '원' : '') + '</i>').join('') + '</div>' : '') +
      '<h2>입 / 퇴사자 현황 (' + P.hr.length + '명)</h2><table><colgroup><col style="width:3.5%"><col style="width:8%"><col style="width:7%"><col style="width:5.5%"><col style="width:7.5%"><col style="width:6%"><col style="width:7.5%"><col style="width:4.5%"><col style="width:4.5%"><col style="width:4.5%"><col style="width:4.5%"><col style="width:13%"><col style="width:9%"><col></colgroup>' +
      '<thead><tr><th>순번</th><th>부서</th><th>성명</th><th>구분</th><th>입사일자</th><th>근로여부</th><th>마지막<br>근로일</th><th>근로<br>계약서</th><th>입사<br>지원서</th><th>신분증<br>사본</th><th>통장<br>사본</th><th>서류 확인</th><th>퇴사사유</th><th>비고</th></tr></thead><tbody>' +
      (P.hr.length ? P.hr.map((p, i) => '<tr><td class="c">' + (i + 1) + '</td><td>' + e(p.dept) + '</td><td><b>' + e(p.name) + '</b></td><td class="c"><span class="tg" style="background:' + (p.isOut ? '#B91C1C' : '#047857') + '">' + (p.isIn && p.isOut ? '입·퇴사' : p.isOut ? '퇴사' : '입사') + '</span></td><td class="c">' + e(p.hired) + '</td><td class="c">' + e(p.state) + '</td><td class="c">' + e(p.left) + '</td>' + DOCS.map(x => '<td class="c">' + (p.docs ? docMark(p.docs[x[0]]) : '') + '</td>').join('') + '<td class="' + (/^미비/.test(docCheck(p.docs)) ? 'cy' : 'c') + '">' + e(docCheck(p.docs)) + '</td><td>' + e(p.reason) + '</td><td>' + e(p.memo) + '</td></tr>').join('')
        : '<tr><td colspan="14" class="c sm">이 달 입사 · 퇴사자 없음</td></tr>') + '</tbody></table>' +
      '<h2' + (P.hr.length > 6 ? ' class="pb"' : '') + '>특이사항 (' + P.rows.length + '건)</h2><table><colgroup><col style="width:4%"><col style="width:8%"><col style="width:9%"><col style="width:8%"><col><col style="width:5%"><col style="width:5%"><col style="width:8%"><col style="width:9%"><col style="width:7%"><col style="width:12%"></colgroup>' +
      '<thead><tr><th>번호</th><th>부서</th><th>대상자</th><th>유형</th><th>내용</th><th>OT</th><th>특근</th><th>금액(원)</th><th>적용 월</th><th>조치</th><th>비고</th></tr></thead><tbody>' +
      (P.rows.length ? P.rows.map((r, i) => (!i || partOf(P.rows[i - 1].it) !== partOf(r.it) ? '<tr class="pt"><td colspan="11">' + e(partOf(r.it)) + ' <span>' + P.rows.filter(y => partOf(y.it) === partOf(r.it)).length + '건</span></td></tr>' : '') + '<tr><td class="c">' + (i + 1) + '</td><td>' + e(r.it.dept) + '</td><td><b>' + e(r.it.name) + '</b></td><td class="c"><span class="tg" style="background:' + (TCOL[r.it.type] || '#4B5563') + '">' + e(r.it.type) + '</span></td>' +
        '<td>' + e(r.it.text) + (r.it.docs && r.it.docs.length ? '<br><span class="sm">📎 동봉: ' + e(r.it.docs.join(', ')) + '</span>' : '') + '</td><td class="r">' + (r.it.ot || '') + '</td><td class="r">' + (r.it.days || '') + '</td><td class="r">' + won(r.it.amount) + '</td>' +
        '<td class="c">' + (r.carry ? '<span class="cy">' + e(ymLabel(r.ym)) + ' 이월</span>' : e(ymLabel(r.ym))) + (r.round ? '<br><span class="sm">' + e(r.round) + '</span>' : '') + '</td><td class="c"><span class="st" style="color:' + SCOL[r.st] + ';border-color:' + SCOL[r.st] + '">' + e(r.st) + '</span></td><td>' + e(r.it.memo || '') + '</td></tr>').join('')
        : '<tr><td colspan="11" class="c sm">이 달 특이사항 없음</td></tr>') + '</tbody>' +
      (P.sm.amount || P.sm.ot || P.sm.days ? '<tfoot><tr><td colspan="5" class="r"><b>합계</b></td><td class="r"><b>' + (P.sm.ot || '') + '</b></td><td class="r"><b>' + (P.sm.days || '') + '</b></td><td class="r"><b>' + won(P.sm.amount) + '</b></td><td colspan="3"></td></tr></tfoot>' : '') + '</table>' +
      '<p class="ft">매월 = 끝나는 달까지 매달 나오는 건 · 회차 = 나눠서 지급하는 건의 이번 순서</p></body></html>';
  }
  function pdfOut() {
    const w = window.open('', '_blank');
    if (!w) { UI.say('새 창이 막혔어요. 주소창 오른쪽에서 팝업을 허용해 주세요.'); return; }
    w.document.write(pdfHtml().replace('</body>', '<script>onload=function(){setTimeout(function(){print()},300)}<\/script></body>')); w.document.close();
  }

  window.addEventListener('staff-changed', () => { st.staff = null; st.lp = null; st.items = null; });   // 📄 종이 사직서 반영 뒤 새로 읽음
  // ---------- 누르기 · 입력
  document.addEventListener('click', async e => {
    const t = e.target.closest && e.target.closest('[data-cs]'); if (!t || t.tagName === 'SELECT') return;
    const k = t.getAttribute('data-cs'), id = t.getAttribute('data-id');
    if (k === 'unlock') { if (await PIN.gate('📊 결산', 'close')) c.draw(); return; }
    if (!PIN.passed('close')) { c.draw(); return; }
    if (k === 'reload') { st.notes = {}; st.staff = null; st.lp = null; load(true); }
    else if (k === 'prev' || k === 'next') { st.ym = ymAdd(st.ym, k === 'prev' ? -1 : 1); st.form = st.hrForm = null; c.draw(); await loadNote(st.ym); c.draw(); }
    else if (k === 'filter') { st.filter = t.getAttribute('data-v'); c.draw(); }
    else if (k === 'search') { st.q = st.q === null ? '' : null; c.draw(); if (st.q !== null) { const el = document.getElementById('cs-q'); if (el) el.focus(); } }
    else if (k === 'goym') { const y = t.getAttribute('data-v'); if (!/^\d{4}-\d{2}$/.test(y)) return; st.ym = y; st.q = null; st.form = st.hrForm = null; c.draw(); window.scrollTo(0, 0); await loadNote(y); c.draw(); }
    else if (k === 'add') openForm(null);
    else if (k === 'edit') { const it = st.items.find(x => x.id === id); if (!it) return; if (locked() && it.start === st.ym) { say('마감된 달이에요. 처리 상태만 바꿀 수 있어요.'); return; } openForm(it); }
    else if (k === 'kind' && st.form) { st.form.kind = t.getAttribute('data-v'); c.draw(); }
    else if (k === 'nextalso' && st.form) { st.form.kind = 'monthly'; st.form.end = ymAdd(st.form.start, 1); c.draw(); }   // 매월 반복 · 끝 = 다음 달 → 저장하면 다음 달 목록에도 나옴
    else if (k === 'moveym') {
      const M = st.ym, nx = ymAdd(M, 1), it = st.items.find(x => x.id === id); if (!it || it.start !== nx || locked()) return;
      if (!(await UI.ask((it.name || '') + ' · ' + (it.type || '') + '\n' + (it.text || '') + '\n\n이 글을 ' + ymLabel(nx) + '에서 ' + ymLabel(M) + '로 옮길까요?'))) return;
      patchItem(id, x => { x.start = M; if (x.kind === 'monthly' && x.end && x.end < M) x.end = M; if (x.st && x.st[nx] && !(x.kind === 'monthly' || x.kind === 'times')) { x.st = Object.assign({}, x.st); x.st[M] = x.st[nx]; delete x.st[nx]; } x.moved = { from: nx, at: Date.now() }; }, ymLabel(M) + '로 옮겼어요.');
    }
    else if (k === 'save') saveForm();
    else if (k === 'cancel') { st.form = st.hrForm = null; c.draw(); }
    else if (k === 'del' && st.form) { if (!(await UI.ask('이 특이사항을 지울까요? 지난달 기록에서도 빠져요.\n끝난 건은 지우지 말고 「완료」로 두는 게 좋아요.'))) return; const fid = st.form.id; if (await patchItem(fid, x => { x.del = true; }, '지웠어요.')) st.form = null; c.draw(); }
    else if (k === 'stop' && st.form) { const fid = st.form.id, ym = st.ym; if (await patchItem(fid, x => { x.end = ym; }, ymLabel(ym) + '까지만 나오게 했어요.')) st.form = null; c.draw(); }
    else if (k === 'tenadd' || k === 'tenskip') {
      const t = tenureDue(tenPeople(st.staff, st.lp), st.ym, st.tenDone).find(x => x.id === id); if (!t || t.added) return;
      const sm = t.ym < st.ym ? st.ym : t.ym;                                // 놓친 건은 이번 달에 넣음
      if (k === 'tenskip' && !(await UI.ask(t.name + ' 근속 ' + t.n + '년 인상을 「안 함」으로 둘까요?\n(대상이 아닌 분 · 이미 처리한 분) 다시 안 보여요.'))) return;
      if ((st.notes[sm] || {}).locked) { say(ymLabel(sm) + '은 마감됐어요.'); return; }
      const d = { name: t.name, staffId: t.staffId, dept: DEPTS.indexOf(t.dept) >= 0 ? t.dept : '기타', type: '임금인상',
        text: '근속 ' + t.n + '년 도래 (' + md(t.day) + ') ' + ymLabel(t.ym) + '부터 급여 인상 적용' + (t.ym < st.ym ? ' — ' + ymLabel(t.ym) + ' 누락분 지급 확인' : ''), ot: 0, days: 0, amount: 0,
        kind: 'once', start: sm, end: '', n: 0, docs: [], memo: '', tag: 'tenure', tenure: { n: t.n, day: t.day, ym: t.ym }, st: {}, del: k === 'tenskip', at: Date.now(), by: c.who(), upd: S.SERVER_TIME, uid: c.uid() };
      try { await S.set('close_items/' + id, d); } catch (x) { say('저장하지 못했어요: ' + errTxt(x)); return; }
      st.tenDone[id] = d.del ? 'skip' : 1; if (!d.del) st.items = st.items.filter(x => x.id !== id).concat([Object.assign({}, d, { id, upd: Date.now() })]);
      say(k === 'tenskip' ? t.name + ' · 안 함으로 뒀어요.' : t.name + ' · 근속 ' + t.n + '년 인상을 ' + ymLabel(sm) + ' 특이사항에 넣었어요.');
    }
    else if (k === 'hr') openHr(id);
    else if (k === 'hradd') { st.hrForm = { manual: true, idx: -1, name: '', dept: DEPTS[0], state: '재직', hired: st.ym + '-01', left: '', reason: '', memo: '', err: '' }; c.draw(); window.scrollTo(0, 0); }
    else if (k === 'doc' && st.hrForm) { const f = st.hrForm, v = t.getAttribute('data-v'); f.docs = Object.assign({ c: 0, a: 0, i: 0, b: 0 }, f.docs || {}); f.docs[v] = (f.docs[v] + 1) % 3; f.docsTouched = true; c.draw(); }
    else if (k === 'hrsave') saveHr();
    else if (k === 'hrdel' && st.hrForm) { if (!(await UI.ask('이 분을 이 달 입퇴사 현황에서 뺄까요?'))) return; const i = st.hrForm.idx; if (await saveNote(st.ym, nt => { nt.hrx = (nt.hrx || []).filter((_, j) => j !== i); }, '뺐어요.')) st.hrForm = null; c.draw(); }
    else if (k === 'lockm') { if (!(await UI.ask(ymLabel(st.ym) + ' 결산을 마감할까요?\n내용이 고정되고, 처리 상태만 바꿀 수 있어요. (나중에 풀 수 있어요)'))) return; saveNote(st.ym, nt => { nt.locked = true; nt.lockedAt = Date.now(); }, ymLabel(st.ym) + ' 마감했어요.'); }
    else if (k === 'unlockm') { if (!(await UI.ask('마감을 풀까요?'))) return; saveNote(st.ym, nt => { nt.locked = false; }, '마감을 풀었어요.'); }
    else if (k === 'xlsx') { try { xlsxOut(); } catch (x) { UI.say('엑셀을 만들지 못했어요: ' + errTxt(x)); } }
    else if (k === 'pdf') pdfOut();
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.matches && t.matches('select[data-cs="st"]')) {
      const id = t.getAttribute('data-id'), ym = t.getAttribute('data-ym'), v = t.value;
      patchItem(id, x => { x.st = Object.assign({}, x.st || {}); if (v === '요청') delete x.st[ym]; else x.st[ym] = v; }, ymLabel(ym) + ' 몫 → ' + v);
      return;
    }
    if (t.matches && t.matches('[data-csf]') && st.form) {
      const k = t.getAttribute('data-csf'); st.form[k] = t.value;
      if (k === 'name') { const p = (st.staff || []).find(x => x.name === t.value.trim()); if (p && p.job && DEPTS.indexOf(p.job) >= 0) { st.form.dept = p.job; c.draw(); } }
      if (k === 'type' || k === 'start') c.draw();
    }
    if (t.matches && t.matches('[data-csh]') && st.hrForm) st.hrForm[t.getAttribute('data-csh')] = t.value;
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.matches && t.matches('[data-csq]')) { st.q = t.value; const box = document.getElementById('cs-sres'); if (box) box.innerHTML = searchHtml(); return; }
    if (t.matches && t.matches('[data-csf="text"],[data-csf="name"]') && st.form) { st.form[t.getAttribute('data-csf')] = t.value; st.form.simOk = false; const box = document.getElementById('cs-simbox'); if (box) box.innerHTML = simHtml(); return; }
    if (t.matches && t.matches('[data-csf]') && st.form) st.form[t.getAttribute('data-csf')] = t.value;
    if (t.matches && t.matches('[data-csh]') && st.hrForm) st.hrForm[t.getAttribute('data-csh')] = t.value;
  });
  return { html, pdfHtml, st };
}
