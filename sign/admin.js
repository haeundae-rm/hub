// hub/sign/admin.js — ✍️ 서명 받기 · 관리 (2026-12-13 소장님: 모든 근로자 서명을 가장 빠르게 전자로 받아 보관)
// 한 틀로 세 가지: 교육 참석 확인 · 공지 · 규정 확인 · 서약 · 동의서
// 흐름: 「새 서명 받기」(종류 · 제목 · 내용 · 대상 파트) → 링크 · QR · 카톡 공유 / 메이드는 정비 레포트에 알림(공지 'hub-sign-{id}', sign 칸)
//       → 서명 현황(한 분 · 안 한 분) → 서명부 인쇄 · PDF (서약서는 1인 1장)
// 저장: sign_req/{id} · sign_req/{id}/by/{이름} (규칙 v47 — 소장 · 부소장만 만들고 고침 · 지움)
import * as S from '../../rm/app/store.js';
import * as C from './core.js?v=2026.12.13-3';

const VER = '2026.12.13-3';
const ROLES = [
  { label: '소장', email: 'unieshaeundae+admin@gmail.com', uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2' },
  { label: '부소장', email: 'unieshaeundae+sub@gmail.com', uid: 'Fz4T5ZzIxShOdVkNpF9gzMmOLED2' }
];
const HOW = { link: '링크', maid: '정비 레포트', tablet: '관리자 기기' };
const { esc } = C;
const $ = s => document.querySelector(s);
const errOf = e => /permission/i.test(String(e && (e.code || e.message))) ? '권한이 없어요 (저장 규칙 v47 게시 전이면 아직 저장이 안 돼요).' : String(e && (e.code || e.message) || e);
function toast(t) { document.querySelectorAll('body>.toast').forEach(x => x.remove()); const el = document.createElement('div'), bad = !!(window.UI && UI.isBad && UI.isBad(t)); el.className = 'toast' + (bad ? ' bad' : ''); el.textContent = t; document.body.appendChild(el); if (bad) el.onclick = () => el.remove(); else setTimeout(() => el.remove(), 2600); }
const ask = (t, o) => (window.UI && UI.ask ? UI.ask(t, o) : Promise.resolve(confirm(t)));

let user = null, role = null, login = { who: 0, err: '', busy: false };
let route = { v: 'list', id: '' }, list = null, cur = null, form = null, pool = null, busy = false, msg = '', filt = 'un', qrBig = false, printMode = '';

function roleOf(u) { if (!u || u.anon) return null; return ROLES.filter(r => r.uid === u.uid || r.email === u.email)[0] || null; }
function qrSvg(text) { try { const q = window.qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) { return '<p class="note">QR을 못 만들었어요.</p>'; } }

// ---------- 읽기
async function loadList() {
  busy = true; draw();
  try {
    const xs = await S.getQuery('sign_req', []);
    const ns = await Promise.all(xs.map(x => S.count('sign_req/' + x.id + '/by', []).catch(() => null)));
    list = xs.map((x, i) => Object.assign({ id: x.id, n: ns[i] }, x.data)).sort((a, b) => String(b.day || '').localeCompare(String(a.day || '')) || (Number(b.at || 0) - Number(a.at || 0)));
    msg = '';
  } catch (e) { msg = '읽지 못했어요: ' + errOf(e); }
  busy = false; draw();
}
async function loadOne(id) {
  busy = true; draw();
  try {
    const [req, by] = await Promise.all([S.get('sign_req/' + id), S.getQuery('sign_req/' + id + '/by', [])]);
    if (!req) { cur = null; msg = '이 서명 요청은 지워졌어요.'; }
    else { const m = {}; by.forEach(x => { m[x.id] = x.data; }); cur = { id, req, by: m }; msg = ''; }
  } catch (e) { msg = '읽지 못했어요: ' + errOf(e); }
  busy = false; draw();
}
// 대상 명단: 허브 직원 명단(staff, 퇴사 뺌) + 연차 명단 + 정비 레포트 등록 휴대폰 + 이번 달 미화 · 사우나 근무표 이름 (명단에 아직 안 올린 분도 나오게)
async function loadPool() {
  if (pool) return pool;
  const ym = C.ymd().slice(0, 7), p = {};
  const today = C.ymd(), gone = {};
  const [staff, mh, sa, lp, dv] = await Promise.all([S.getQuery('staff', []).catch(() => []), S.get('misched/mihwa_' + ym).catch(() => null), S.get('misched/sauna_' + ym).catch(() => null),
    S.getQuery('leave_people', []).catch(() => []), S.getQuery('devices', []).catch(() => [])]);
  staff.forEach(x => { const d = x.data || {}, n = C.cleanName(d.name); if (!n) return; if (d.status === '퇴사') { gone[n] = 1; return; } if (!p[n]) p[n] = C.PARTS.indexOf(d.job) >= 0 ? d.job : '기타'; });
  // 12/13 소장님 「룸메이드 인원이 적다」: 직원 명단에 안 올린 분이 많음 → 연차 명단(leave_people, 퇴사일 지난 분 뺌) + 정비 레포트 등록 휴대폰 이름도 합침
  lp.forEach(x => { const d = x.data || {}, n = C.cleanName(d.name); if (!n) return; if (/^\d{4}-\d{2}-\d{2}$/.test(d.quit || '') && d.quit < today) { gone[n] = 1; return; } if (gone[n] || p[n]) return; p[n] = d.grp === 'hk' ? '하우스키퍼' : '룸메이드'; });
  dv.forEach(x => { const n = C.cleanName((x.data || {}).name); if (n && !gone[n] && !p[n] && n.indexOf('/') < 0) p[n] = '룸메이드'; });
  [[mh, '미화'], [sa, '사우나']].forEach(([doc, part]) => ((doc && doc.rows) || []).forEach(r => { const n = C.cleanName(r && r.name); if (n && !p[n]) p[n] = part; }));
  pool = p; return p;
}

// ---------- 화면
function loginHtml() {
  return '<div class="card" style="max-width:440px;margin:30px auto;width:100%"><h2>관리자 로그인</h2>' +
    '<div class="seg">' + ROLES.map((a, i) => '<button data-who="' + i + '" aria-pressed="' + (login.who === i) + '">' + a.label + '</button>').join('') + '</div>' +
    '<input class="t" id="pw" type="password" autocomplete="current-password" placeholder="비밀번호">' +
    (login.err ? '<p class="err">' + esc(login.err) + '</p>' : '') +
    '<button class="big" style="margin-top:10px" data-login="1"' + (login.busy ? ' disabled' : '') + '>' + (login.busy ? '확인 중…' : '들어가기') + '</button>' +
    '<p class="note">허브와 같은 소장 · 부소장 비밀번호예요.</p></div>';
}
function listHtml() {
  const L = list || [], today = C.ymd();
  return '<div class="card"><h2>✍️ 서명 받기 <small>교육 · 공지 · 서약</small></h2>' +
    '<p class="note" style="margin:0 0 12px">근로자는 링크 · QR을 눌러 이름을 고르고 손가락으로 서명해요. 룸메이드는 정비 레포트를 켜면 서명 알림이 떠요. 받은 서명은 서명부로 인쇄하거나 PDF로 저장해요.</p>' +
    '<a class="big" href="#new">＋ 새 서명 받기</a></div>' +
    '<div class="card"><h2>서명 목록 <small><button class="chip" data-ref="1">↻ 새로 고침</button></small></h2>' +
    (busy && !list ? '<p class="note">읽는 중…</p>' : !L.length ? '<p class="ds-empty">아직 만든 서명 요청이 없어요. 위 「＋ 새 서명 받기」로 시작하세요.</p>' :
      '<div style="display:flex;flex-direction:column;gap:8px">' + L.map(r => {
        const N = (r.names || []).length, n = r.n == null ? '?' : r.n, s = C.reqState(r, today), pct = N && r.n != null ? Math.round(r.n / N * 100) : 0;
        return '<a class="rq" href="#r/' + esc(r.id) + '"><div><span class="k">' + esc((C.KINDS[r.kind] || C.KINDS.notice).t) + '</span><b>' + esc(r.title) + '</b></div>' +
          '<div class="n"><b>' + n + ' / ' + N + '</b>서명 · ' + pct + '%<div class="prog"><i style="width:' + pct + '%"></i></div></div>' +
          '<div class="m">' + C.md(r.day) + (r.due ? ' · 마감 ' + C.md(r.due) : '') + ' · <span class="st ' + s + '">' + ({ open: '받는 중', late: '마감일 지남 · 받는 중', closed: '마감' }[s]) + '</span></div></a>';
      }).join('') + '</div>') + '</div>';
}
function formNames(f, P) {
  const names = [], part = {};
  C.PARTS.forEach(pt => { if (!f.parts[pt]) return; Object.keys(P).filter(n => P[n] === pt).sort((a, b) => a.localeCompare(b, 'ko')).forEach(n => { if (!f.off[n]) { names.push(n); part[n] = pt; } }); });
  C.nameList(f.extra).forEach(n => { if (names.indexOf(n) < 0) { names.push(n); part[n] = P[n] || '기타'; } });
  (f.keep || []).forEach(n => { if (names.indexOf(n) < 0) { names.push(n); part[n] = (f.part0 && f.part0[n]) || P[n] || '기타'; } });   // 이미 서명한 분은 명단에서 안 빠짐
  return { names, part };
}
function formHtml() {
  const f = form, P = pool || {}, K = C.KINDS[f.kind], cnt = pt => Object.keys(P).filter(n => P[n] === pt).length;
  const { names, part } = formNames(f, P), maids = names.filter(n => part[n] === '룸메이드').length;
  const lk = f.lock ? ' disabled' : '';
  return '<div class="card"><h2>' + (f.id ? '서명 요청 고치기' : '＋ 새 서명 받기') + '</h2>' +
    '<p class="note" style="margin:0 0 6px">1. 무엇에 대한 서명인가요?</p>' +
    '<div class="seg">' + C.KIND_KEYS.map(k => '<button data-kind="' + k + '" aria-pressed="' + (f.kind === k) + '"' + lk + '>' + esc(C.KINDS[k].t) + '<small>' + esc(C.KINDS[k].s) + '</small></button>').join('') + '</div>' +
    (f.lock ? '<p class="note" style="color:var(--wait)">서명한 분이 있어서 종류 · 제목 · 내용은 못 고쳐요 (서명한 내용이 바뀌지 않게). 대상 · 마감만 고칠 수 있어요.</p>' : '') +
    '<label class="f"><span>제목</span><input class="t" id="f-title" maxlength="80" placeholder="' + esc(f.kind === 'edu' ? '예: 12월 산업안전 보건교육' : f.kind === 'pledge' ? '예: 고객 정보 보호 서약서' : '예: 객실 출입 규정 변경 안내') + '" value="' + esc(f.title) + '"' + lk + '></label>' +
    '<div class="g4"><label class="f"><span>' + esc(K.day) + '</span><input class="t" type="date" id="f-day" value="' + esc(f.day) + '"' + lk + '></label>' +
    (f.kind === 'edu' ? '<label class="f"><span>시간</span><input class="t" id="f-time" maxlength="30" placeholder="14:00~15:00" value="' + esc(f.time) + '"' + lk + '></label>' +
      '<label class="f"><span>장소</span><input class="t" id="f-place" maxlength="40" placeholder="지하 교육장" value="' + esc(f.place) + '"' + lk + '></label>' +
      '<label class="f"><span>강사</span><input class="t" id="f-lead" maxlength="40" placeholder="소장" value="' + esc(f.lead) + '"' + lk + '></label>' : '') + '</div>' +
    '<label class="f"><span>' + (f.kind === 'pledge' ? '서약서 · 동의서 전문 (근로자 화면과 1인 1장 인쇄에 그대로 나와요)' : f.kind === 'edu' ? '교육 내용 (짧게 — 서명부 위쪽에 들어가요)' : '공지 · 규정 내용') + '</span><textarea class="t" id="f-body" maxlength="8000"' + (f.kind === 'pledge' ? ' style="min-height:220px"' : '') + lk + '>' + esc(f.body) + '</textarea></label>' +
    '<p class="note">근로자 화면 맨 아래 확인 칸 글: 「' + esc(K.agree) + '」</p></div>' +
    '<div class="card"><h2>2. 누구에게 받을까요? <small>' + names.length + '명</small></h2>' +
    '<div class="bar">' + C.PARTS.map(pt => { const c = cnt(pt); return c ? '<button class="chip" data-part="' + esc(pt) + '" aria-pressed="' + !!f.parts[pt] + '">' + esc(pt) + ' ' + c + '</button>' : ''; }).join('') + '</div>' +
    (pool ? '' : '<p class="note">명단 읽는 중…</p>') +
    C.PARTS.filter(pt => f.parts[pt] && cnt(pt)).map(pt => '<p class="pg-h">' + esc(pt) + ' — 누르면 빼기 · 다시 넣기</p><div class="pp">' + Object.keys(P).filter(n => P[n] === pt).sort((a, b) => a.localeCompare(b, 'ko')).map(n => '<button data-off="' + esc(n) + '" class="' + (f.off[n] ? 'off' : '') + '">' + esc(n) + '</button>').join('') + '</div>').join('') +
    '<label class="f"><span>명단에 없는 분 (이름을 쉼표로)</span><input class="t" id="f-extra" placeholder="예: 홍길순, 김하나" value="' + esc(f.extra) + '"></label>' +
    ((f.keep || []).length ? '<p class="note">이미 서명한 ' + f.keep.length + '명은 명단에서 빠지지 않아요.</p>' : '') + '</div>' +
    '<div class="card"><h2>3. 마감 · 알림</h2><div class="g2"><label class="f"><span>마감 날짜 (지나도 서명은 받아요 · 알림만 멈춤)</span><input class="t" type="date" id="f-due" value="' + esc(f.due) + '"></label><div></div></div>' +
    '<label class="f" style="display:flex;gap:10px;align-items:center;font-size:15px;color:var(--ink);margin-top:12px"><input type="checkbox" id="f-popup"' + (f.popup ? ' checked' : '') + ' style="width:22px;height:22px"><span style="margin:0">룸메이드는 정비 레포트를 켜면 서명 알림 띄우기' + (maids ? ' (' + maids + '명)' : ' (대상에 룸메이드 없음)') + '</span></label>' +
    (f.err ? '<p class="err">' + esc(f.err) + '</p>' : '') +
    '<div class="g2" style="margin-top:14px"><a class="big sec" href="' + (f.id ? '#r/' + esc(f.id) : '#') + '">취소</a><button class="big" data-save="1"' + (busy ? ' disabled' : '') + '>' + (busy ? '저장 중…' : f.id ? '고친 것 저장' : '만들고 링크 받기') + '</button></div></div>';
}
function oneHtml() {
  if (!cur) return '<div class="card"><p class="note" style="margin:0">' + esc(busy ? '읽는 중…' : msg || '없어요') + '</p><a class="big sec" href="#" style="margin-top:10px">목록으로</a></div>';
  const r = cur.req, K = C.KINDS[r.kind] || C.KINDS.notice, names = r.names || [], pm = r.part || {}, by = cur.by, url = C.goUrl(cur.id), s = C.reqState(r);
  const done = names.filter(n => by[n]), un = names.filter(n => !by[n]);
  const rows = filt === 'un' ? un : filt === 'done' ? done.slice().sort((a, b) => Number(by[b].at || 0) - Number(by[a].at || 0)) : names;
  const info = [C.longDate(r.day) + (r.time ? ' ' + r.time : '')]; if (r.place) info.push('장소 ' + r.place); if (r.lead) info.push('강사 ' + r.lead);
  return '<div class="card"><div class="bar"><a class="chip" href="#" style="display:inline-flex;align-items:center;text-decoration:none;color:inherit">‹ 목록</a><span class="sp"></span><span class="st ' + s + '">' + ({ open: '받는 중', late: '마감일 지남 · 받는 중', closed: '마감' }[s]) + '</span></div>' +
    '<h2 style="margin-top:10px"><span class="st" style="background:#EAF0F8;color:var(--brand)">' + esc(K.t) + '</span>' + esc(r.title) + '</h2>' +
    '<p class="note" style="margin:0">' + info.map(esc).join(' · ') + (r.due ? ' · 마감 ' + C.md(r.due) : '') + ' · 만든 분 ' + esc(r.by || '') + '</p>' +
    (r.body ? '<div class="body">' + esc(r.body) + '</div>' : '') +
    '<div class="g4" style="margin-top:12px"><a class="big sec" href="#e/' + esc(cur.id) + '">고치기</a>' +
    '<button class="big sec" data-open="' + (r.open === false ? '1' : '0') + '">' + (r.open === false ? '다시 받기' : '마감하기') + '</button>' +
    '<button class="big sec" data-print="all">서명부 인쇄 · PDF</button>' +
    (r.kind === 'pledge' ? '<button class="big sec" data-print="one"' + (done.length ? '' : ' disabled') + '>1인 1장 인쇄 · PDF</button>' : '<button class="big red" data-delreq="1">지우기</button>') + '</div>' +
    (r.kind === 'pledge' ? '<div class="g4" style="margin-top:8px"><span></span><span></span><span></span><button class="big red" data-delreq="1">지우기</button></div>' : '') +
    '<p class="note">인쇄 창에서 「대상」을 「PDF로 저장」으로 바꾸면 PDF 파일이 돼요.</p></div>' +
    '<div class="card"><h2>서명 받는 길</h2><div class="share"><div>' +
    '<p class="note" style="margin:0 0 6px">이 링크를 단체 카톡방에 올리거나, 오른쪽 QR을 교육 자리 화면에 띄우세요. 누르면 이름 고르기 → 서명이에요.</p>' +
    '<div class="url"><input id="url" readonly value="' + esc(url) + '"><button class="chip" data-copy="1">복사</button></div>' +
    '<div class="g2" style="margin-top:8px"><button class="big" data-share="1">카톡 · 문자로 보내기</button><a class="big sec" href="go.html?id=' + esc(cur.id) + '&t=1">이 기기에서 돌려가며 받기</a></div>' +
    '<p class="note">「돌려가며 받기」 = 태블릿 · 휴대폰 한 대로 한 분씩 이름 누르고 서명 (서명하면 다음 분 화면으로 돌아가요).' + (r.popup && names.some(n => pm[n] === '룸메이드') && r.open !== false ? '<br>룸메이드는 정비 레포트를 켜면 서명 알림이 떠요 (마감 ' + C.md(r.due) + '까지).' : '') + '</p></div>' +
    '<div class="qr" data-qr="1">' + qrSvg(url) + '<small>눌러서 크게</small></div></div></div>' +
    '<div class="card"><div class="sum4"><div><b>' + names.length + '</b><span>대상</span></div><div class="ok"><b>' + done.length + '</b><span>서명함</span></div><div class="w"><b>' + un.length + '</b><span>아직</span></div></div>' +
    '<div class="bar" style="margin:12px 0 8px">' + [['un', '아직 ' + un.length], ['done', '서명함 ' + done.length], ['all', '전체 ' + names.length]].map(x => '<button class="chip" data-filt="' + x[0] + '" aria-pressed="' + (filt === x[0]) + '">' + x[1] + '</button>').join('') + '<span class="sp"></span><button class="chip" data-ref="1">↻ 새로 고침</button></div>' +
    (rows.length ? '<table class="ls"><thead><tr><th>이름</th><th>파트</th><th>서명</th><th>서명 시각</th><th>방법</th><th></th></tr></thead><tbody>' + rows.map(n => {
      const b = by[n];
      return '<tr class="' + (b ? '' : 'un') + '"><td class="nm">' + esc(n) + '</td><td>' + esc(pm[n] || '') + '</td><td>' + (b ? C.sigSvg(b.sig, 38) : '<span class="no">—</span>') + '</td><td>' + (b ? esc(C.stamp(b.at)) : '') + '</td><td>' + (b ? esc(HOW[b.how] || b.how || '') : '') + '</td><td>' + (b ? '<button data-delsig="' + esc(n) + '">지우기</button>' : '') + '</td></tr>';
    }).join('') + '</tbody></table>' : '<p class="ds-empty">' + (filt === 'un' ? '모두 서명했어요 🎉' : '아직 서명한 분이 없어요.') + '</p>') + '</div>';
}
// ---------- 인쇄: 서명부 (전원 · 빈칸은 손 서명용) / 서약서 1인 1장
const DOC_T = { edu: '교육 참석 서명부', notice: '공지 확인 서명부', pledge: '서약서 서명부' };
function printHtml() {
  if (!cur || !printMode) return '';
  const r = cur.req, K = C.KINDS[r.kind] || C.KINDS.notice, by = cur.by, pm = r.part || {}, names = r.names || [];
  const foot = '<div class="pf">전자 서명 · 한화리조트 해운대 객실팀 서명 받기 기록 (서명 시각 · 기기 기록 보관) · 출력 ' + esc(C.stamp(Date.now())) + '</div>';
  if (printMode === 'one') return names.filter(n => by[n]).map(n => '<div class="pg one"><h1>' + esc(r.title) + '</h1><div class="txt">' + esc(r.body) + '</div><div class="ag">' + esc(K.agree) + '</div>' +
    '<div class="who"><div><span>날짜</span>' + esc(C.longDate(C.ymd(Number(by[n].at) || Date.now()))) + '</div><div><span>소속</span>' + esc(pm[n] || '') + '</div><div><span>성명</span>' + esc(n) + '</div><div><span>서명</span>' + C.sigSvg(by[n].sig, 53) + '</div></div>' +
    '<div class="ft">유니에스 한화리조트 해운대 객실관리</div>' + foot + '</div>').join('');
  const info = [['제목', r.title], [K.day.replace(' 날짜', '일시'), C.longDate(r.day) + (r.time ? ' ' + r.time : '')]];
  if (r.place) info.push(['장소', r.place]); if (r.lead) info.push(['강사', r.lead]);
  return '<div class="pg"><h1>' + esc(DOC_T[r.kind] || '서명부') + '</h1><table class="info">' + info.map(x => '<tr><th>' + esc(x[0]) + '</th><td>' + esc(x[1]) + '</td></tr>').join('') +
    (r.body && r.kind !== 'pledge' ? '<tr><th>내용</th><td class="bd">' + esc(r.body) + '</td></tr>' : '') + '<tr><th>확인</th><td>' + esc(K.agree) + ' (대상 ' + names.length + '명 · 서명 ' + names.filter(n => by[n]).length + '명)</td></tr></table>' +
    '<table class="sg"><colgroup><col style="width:9%"><col style="width:17%"><col style="width:20%"><col style="width:32%"><col style="width:22%"></colgroup><thead><tr><th>번호</th><th>파트</th><th>성명</th><th>서명</th><th>서명 일시</th></tr></thead><tbody>' +
    names.map((n, i) => { const b = by[n]; return '<tr><td>' + (i + 1) + '</td><td>' + esc(pm[n] || '') + '</td><td>' + esc(n) + '</td><td>' + (b ? C.sigSvg(b.sig, 38) : '') + '</td><td>' + (b ? esc(C.stamp(b.at)) : '') + '</td></tr>'; }).join('') +
    '</tbody></table>' + foot + '</div>';
}
function sheetHtml() {
  if (!qrBig || !cur) return '';
  return '<div class="qrbig" data-qrx="1"><h2>' + esc(cur.req.title) + '</h2><p>휴대폰 카메라로 찍고 → 이름 고르고 → 서명</p><div class="q">' + qrSvg(C.goUrl(cur.id)) + '</div><p style="font-size:15px">화면을 누르면 닫혀요</p></div>';
}
function draw() {
  $('#who').textContent = (role ? role.label + ' · ' : '') + VER;
  if (user === null) return;
  if (!role) { $('#main').innerHTML = loginHtml(); $('#print').innerHTML = ''; $('#sheet').innerHTML = ''; return; }
  const y = window.scrollY;
  $('#main').innerHTML = (route.v === 'list' ? listHtml() : route.v === 'form' ? (form ? formHtml() : '<div class="card"><p class="note" style="margin:0">읽는 중…</p></div>') : oneHtml()) +
    (msg && route.v !== 'one' ? '<div class="card"><p class="err" style="margin:0">' + esc(msg) + '</p></div>' : msg && cur ? '<div class="card"><p class="err" style="margin:0">' + esc(msg) + '</p></div>' : '');
  $('#sheet').innerHTML = sheetHtml();
  $('#print').innerHTML = printHtml();
  window.scrollTo(0, y);
}

// ---------- 쓰기
function readForm() {
  if (!form) return;
  const v = id => { const el = $('#' + id); return el ? el.value : null; };
  [['title', 'f-title'], ['day', 'f-day'], ['time', 'f-time'], ['place', 'f-place'], ['lead', 'f-lead'], ['body', 'f-body'], ['extra', 'f-extra'], ['due', 'f-due']].forEach(([k, id]) => { const x = v(id); if (x != null) form[k] = x; });
  const p = $('#f-popup'); if (p) form.popup = p.checked;
}
function noticeOf(id, r) {
  const maids = (r.names || []).filter(n => (r.part || {})[n] === '룸메이드');
  if (!r.popup || r.open === false || !maids.length) return null;
  const K = C.KINDS[r.kind] || C.KINDS.notice;
  return { id: 'hub-sign-' + id, src: 'hub', sign: id, title: '✍️ 서명 요청 · ' + r.title, body: K.t + ' 서명이에요. 아래 「서명하러 가기」를 눌러 내용을 보고 손가락으로 서명해 주세요.',
    from: C.ymd(), to: r.due || C.addDays(C.ymd(), 7), target: maids.join('/'), targets: maids, popup: true, daily: false, img: '', imgName: '', imgs: [], imgNames: [], by: role.label, at: S.SERVER_TIME };
}
async function syncNotice(id, r) {
  const n = noticeOf(id, r);
  try { if (n) await S.set('notices/' + n.id, n); else await S.del('notices/hub-sign-' + id); }
  catch (e) { toast('정비 레포트 알림을 못 바꿨어요: ' + errOf(e)); }
}
async function save() {
  readForm(); const f = form, P = pool || {};
  const { names, part } = formNames(f, P);
  const title = String(f.title || '').trim(), body = String(f.body || '').trim();
  f.err = !title ? '제목을 적어 주세요.' : !/^\d{4}-\d{2}-\d{2}$/.test(f.day) ? '날짜를 골라 주세요.' : f.kind === 'pledge' && body.length < 10 ? '서약서 · 동의서 전문을 넣어 주세요.' : !names.length ? '서명받을 분을 골라 주세요 (파트 단추 · 이름 쓰기).' : !/^\d{4}-\d{2}-\d{2}$/.test(f.due) ? '마감 날짜를 골라 주세요.' : names.length > 400 ? '한 번에 400명까지예요.' : '';
  if (f.err) { draw(); return; }
  busy = true; draw();
  const data = { kind: f.kind, title, body, day: f.day, time: f.kind === 'edu' ? String(f.time || '').trim() : '', place: f.kind === 'edu' ? String(f.place || '').trim() : '', lead: f.kind === 'edu' ? String(f.lead || '').trim() : '',
    due: f.due, names, part, parts: C.PARTS.filter(p => f.parts[p]), off: Object.keys(f.off).filter(n => f.off[n]), extra: String(f.extra || '').trim(), popup: !!f.popup, upd: S.SERVER_TIME };
  try {
    let id = f.id;
    if (id) {
      const keep = f.lock ? { kind: f.kind0, title: f.title0, body: f.body0, day: f.day0 } : {};
      await S.merge('sign_req/' + id, Object.assign(data, keep));
    } else {
      id = 's' + C.ymd().replace(/-/g, '').slice(2) + Array.from(crypto.getRandomValues(new Uint8Array(8)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
      await S.set('sign_req/' + id, Object.assign(data, { open: true, by: role.label, at: S.SERVER_TIME }));
    }
    const r = await S.get('sign_req/' + id); await syncNotice(id, r || data);
    busy = false; form = null; toast(f.id ? '고쳤어요.' : '만들었어요. 링크 · QR로 서명을 받으세요.'); location.hash = 'r/' + id;
  } catch (e) { busy = false; f.err = '저장하지 못했어요: ' + errOf(e); draw(); }
}
async function setOpen(open) {
  if (!open && !(await ask('이 서명을 마감할까요?\n근로자가 더 서명할 수 없고, 정비 레포트 알림도 내려가요. 「다시 받기」로 되돌릴 수 있어요.'))) return;
  busy = true; draw();
  try { await S.merge('sign_req/' + cur.id, { open, upd: S.SERVER_TIME }); cur.req.open = open; await syncNotice(cur.id, cur.req); toast(open ? '다시 받기 시작했어요.' : '마감했어요.'); }
  catch (e) { toast('못 했어요: ' + errOf(e)); }
  busy = false; loadOne(cur.id);
}
async function delReq() {
  const n = Object.keys(cur.by).length;
  if (!(await ask('「' + cur.req.title + '」을 지울까요?\n' + (n ? '받은 서명 ' + n + '명도 같이 지워지고 되돌릴 수 없어요. 먼저 서명부를 PDF로 저장해 두세요.' : '아직 받은 서명은 없어요.'), { danger: true }))) return;
  busy = true; draw();
  try { for (const k of Object.keys(cur.by)) await S.del('sign_req/' + cur.id + '/by/' + k); await S.del('notices/hub-sign-' + cur.id).catch(() => {}); await S.del('sign_req/' + cur.id); busy = false; cur = null; toast('지웠어요.'); location.hash = ''; }
  catch (e) { busy = false; toast('지우지 못했어요: ' + errOf(e)); draw(); }
}
async function delSig(n) {
  if (!(await ask(n + '님 서명을 지울까요?\n잘못 서명했을 때만 지우세요. 지우면 다시 서명할 수 있어요.', { danger: true }))) return;
  try { await S.del('sign_req/' + cur.id + '/by/' + n); toast('지웠어요.'); } catch (e) { toast('지우지 못했어요: ' + errOf(e)); }
  loadOne(cur.id);
}
async function share() {
  const url = C.goUrl(cur.id), K = C.KINDS[cur.req.kind] || C.KINDS.notice;
  const text = '[' + K.t + '] ' + cur.req.title + '\n아래 주소를 눌러 이름을 고르고 손가락으로 서명해 주세요.' + (cur.req.due ? ' (' + C.md(cur.req.due) + '까지)' : '');
  if (navigator.share) { try { await navigator.share({ title: cur.req.title, text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  copy(text + '\n' + url, '보낼 글과 링크를 복사했어요. 카톡방에 붙여 넣으세요.');
}
async function copy(t, ok) {
  try { await navigator.clipboard.writeText(t); toast(ok || '복사했어요.'); }
  catch (e) { const i = $('#url'); if (i) { i.select(); try { document.execCommand('copy'); toast(ok || '복사했어요.'); } catch (x) { toast('복사가 안 돼요. 주소를 길게 눌러 복사하세요.'); } } }
}

// ---------- 길 (주소 끝 #)
async function go() {
  const h = location.hash.replace(/^#/, ''), m = h.split('/');
  qrBig = false; printMode = ''; msg = '';
  if (h === 'new') {
    route = { v: 'form', id: '' }; form = null; draw();
    await loadPool();
    form = { id: '', kind: 'edu', title: '', day: C.ymd(), time: '', place: '', lead: '', body: '', parts: {}, off: {}, extra: '', due: C.addDays(C.ymd(), 7), popup: true, err: '' };
    draw(); return;
  }
  if (m[0] === 'e' && m[1]) {
    route = { v: 'form', id: m[1] }; form = null; draw();
    await loadPool(); if (!cur || cur.id !== m[1]) await loadOne(m[1]);
    if (!cur) { route = { v: 'one', id: m[1] }; draw(); return; }
    const r = cur.req, keep = Object.keys(cur.by), parts = {}, off = {};
    (r.parts || []).forEach(p => { parts[p] = true; }); (r.off || []).forEach(n => { off[n] = true; });
    form = { id: cur.id, kind: r.kind, title: r.title, day: r.day, time: r.time || '', place: r.place || '', lead: r.lead || '', body: r.body || '', parts, off, extra: r.extra || '', due: r.due || '', popup: r.popup !== false, keep, part0: r.part || {},
      lock: keep.length > 0, kind0: r.kind, title0: r.title, body0: r.body || '', day0: r.day, err: '' };
    // 예전 명단에 있었지만 지금 파트 · 쓰기로 안 나오는 분은 쓰기 칸으로 살림 (고치기만 해도 사람이 빠지지 않게)
    const now = formNames(form, pool).names; const lost = (r.names || []).filter(n => now.indexOf(n) < 0);
    if (lost.length) form.extra = C.nameList((form.extra ? form.extra + ', ' : '') + lost.join(', ')).join(', ');
    draw(); return;
  }
  if (m[0] === 'r' && m[1]) { route = { v: 'one', id: m[1] }; if (!cur || cur.id !== m[1]) cur = null; filt = 'un'; await loadOne(m[1]); return; }
  route = { v: 'list', id: '' }; cur = null; loadList();
}

// ---------- 누르기
document.addEventListener('click', e => {
  const t = e.target.closest('button,a,[data-qr],[data-qrx]'); if (!t) return;
  if (t.hasAttribute('data-who')) { login.who = Number(t.getAttribute('data-who')); login.err = ''; draw(); return; }
  if (t.hasAttribute('data-login')) { doLogin(); return; }
  if (t.hasAttribute('data-qrx')) { qrBig = false; draw(); return; }
  if (t.hasAttribute('data-qr')) { qrBig = true; draw(); return; }
  if (busy) return;
  if (t.hasAttribute('data-ref')) { if (route.v === 'one' && cur) loadOne(cur.id); else loadList(); return; }
  if (form) {
    if (t.hasAttribute('data-kind')) { readForm(); form.kind = t.getAttribute('data-kind'); draw(); return; }
    if (t.hasAttribute('data-part')) { readForm(); const p = t.getAttribute('data-part'); form.parts[p] = !form.parts[p]; if (p === '룸메이드' && form.parts[p]) form.popup = true; draw(); return; }
    if (t.hasAttribute('data-off')) { readForm(); const n = t.getAttribute('data-off'); form.off[n] = !form.off[n]; draw(); return; }
    if (t.hasAttribute('data-save')) { save(); return; }
  }
  if (!cur) return;
  if (t.hasAttribute('data-filt')) { filt = t.getAttribute('data-filt'); draw(); return; }
  if (t.hasAttribute('data-copy')) { copy(C.goUrl(cur.id)); return; }
  if (t.hasAttribute('data-share')) { share(); return; }
  if (t.hasAttribute('data-print')) { printMode = t.getAttribute('data-print'); draw(); setTimeout(() => { window.print(); }, 60); return; }
  if (t.hasAttribute('data-open')) { setOpen(t.getAttribute('data-open') === '1'); return; }
  if (t.hasAttribute('data-delreq')) { delReq(); return; }
  if (t.hasAttribute('data-delsig')) { delSig(t.getAttribute('data-delsig')); return; }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'pw') doLogin(); if (e.key === 'Escape' && qrBig) { qrBig = false; draw(); } });
async function doLogin() {
  const pw = ($('#pw') || {}).value || '';
  if (!pw) { login.err = '비밀번호를 적어 주세요.'; draw(); return; }
  login.busy = true; login.err = ''; draw();
  try { await S.signInEmail(ROLES[login.who].email, pw); }
  catch (e) { login.err = /network|offline/i.test(String(e && (e.code || e.message))) ? '인터넷 연결을 확인해 주세요.' : '비밀번호가 맞지 않아요.'; }
  login.busy = false; draw();
}
window.addEventListener('hashchange', () => { if (role) go(); });
S.onUser(u => {
  user = u || false; role = roleOf(u);
  if (u && !u.anon && !role) login.err = '지금 로그인된 계정은 서명 관리를 볼 수 없어요 (소장 · 부소장만). 아래에서 다시 들어가 주세요.';
  if (role) go(); else draw();
});
window.__signAdmin = { ver: VER };
