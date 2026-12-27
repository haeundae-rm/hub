// hub/clock/clock.js — 🕘 룸메이드 출퇴근 이력 (2026-12-09 소장님: 가치업 대신 정비 레포트로 출퇴근 · 이력은 허브 「현장 관리」 안에서 따로 확인)
// 메이드는 정비 레포트에서 [출근하기] · [퇴근] (rm/app/clockui.js). 셈은 rm/app/clock.js 를 같이 씀 → 두 곳의 셈이 늘 같음
// 여기서: ① 날짜별 · 사람별 출퇴근 시각 ② 누르면 그날 기록 전부(처음 · 고친 기록) ③ (소장 · 부소장) 고치기 · 본인 나중 입력 확인 — 줄을 더 쌓음, 지우지 않음
//         ④ 엑셀 · A4 인쇄(PDF) ⑤ (소장 · 부소장) 켜기 · 시작 날짜 · 출근 전 레포트 잠금 · 승인 휴대폰만 · 정해진 퇴근 시각
// 룸메이드 📅 근태현황(정비보고서 결산)은 그대로 — 급여는 근태현황으로 (12/9 소장님). 출퇴근 시각은 확인용 · 엄격하게 안 봄 (지각 · 조퇴 표시 없음)
// 쓰는 사람: 소장 · 부소장 (고치기 · 설정) · 하우스키퍼 공용 계정 (보기만) — 규칙 v42
import * as S from '../../rm/app/store.js';
import * as C from '../../rm/app/clock.js?v=2026.12.09-8';
import * as XW from '../xlsxw.js?v=2026.12.09-5';

const VER = '2026.12.27-10';
const ROLES = [
  { k: 'boss', label: '소장', email: 'unieshaeundae+admin@gmail.com', uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2' },
  { k: 'boss', label: '부소장', email: 'unieshaeundae+sub@gmail.com', uid: 'Fz4T5ZzIxShOdVkNpF9gzMmOLED2' },
  { k: 'hk', label: '하우스키퍼', email: 'unieshaeundae+hk@gmail.com', uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2' }
];
const $ = s => document.querySelector(s);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ymd = (t = Date.now()) => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
const dow = d => DAYS[new Date(d + 'T00:00:00Z').getUTCDay()];
const md = d => Number(d.slice(5, 7)) + '/' + Number(d.slice(8)) + '(' + dow(d) + ')';
const ymK = m => m.slice(0, 4) + '년 ' + Number(m.slice(5)) + '월';
const addMonth = (m, n) => { const d = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5) - 1 + n, 1)); return d.toISOString().slice(0, 7); };
const daysOf = m => { const out = [], last = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).getUTCDate(), t = ymd(); for (let i = 1; i <= last; i++) { const d = m + '-' + ('0' + i).slice(-2); if (d <= t) out.push(d); } return out; };
function toast(t) { document.querySelectorAll('body>.toast').forEach(x => x.remove()); const el = document.createElement('div'), bad = !!(window.UI && UI.isBad(t)); el.className = 'toast' + (bad ? ' bad' : ''); el.textContent = t; document.body.appendChild(el); if (bad) el.onclick = () => el.remove(); else setTimeout(() => el.remove(), 2600); }
const errOf = e => /permission/i.test(String(e && (e.code || e.message))) ? '권한이 없어요 (규칙 v42 게시 전이면 아직 안 돼요).' : String(e && (e.code || e.message) || e);
const FLAGC = { '퇴근 없음': 'bad', '출근 없음': 'bad', '본인 나중 입력': 'wait', '관리자 고침': '', '미승인 휴대폰': 'wait', '명단 밖': 'wait' };

let user = null, role = null, login = { who: 0, err: '', busy: false };
let ym = ymd().slice(0, 7), mode = 'day', day = ymd(), who = '', st = null, busy = false, msg = '', open = null, cfgEdit = null;

function roleOf(u) { if (!u || u.anon) return null; return ROLES.filter(r => r.uid === u.uid || r.email === u.email)[0] || null; }

// ---------- 읽기: 그 달 날짜마다 days/{날}/clock (오늘까지) + 그날 배정 명단(days/{날}.maids)
async function load(quiet) {
  if (!quiet) { busy = true; draw(); }
  const safe = p => p.then(x => x, () => null), ds = daysOf(ym);
  try {
    const [cfg, rows, dd, cl] = await Promise.all([safe(S.get('meta/clock')), Promise.all(ds.map(d => S.getQuery('days/' + d + '/clock', []))), Promise.all(ds.map(d => safe(S.get('days/' + d)))), Promise.all(ds.map(d => safe(S.get('meta/clk_' + d))))]);
    const by = {}, maids = {}, names = {}, ros = {};
    ds.forEach((d, i) => { by[d] = C.reduce(rows[i]); maids[d] = ((dd[i] && dd[i].maids) || []).slice(); ros[d] = ((cl[i] && cl[i].names) || []).slice(); ros[d].forEach(n => { if (maids[d].indexOf(n) < 0) maids[d].push(n); }); Object.keys(by[d]).forEach(n => { names[n] = 1; }); });
    st = { cfg: cfg || {}, ds, ros, raw: Object.fromEntries(ds.map((d, i) => [d, rows[i]])), by, maids, names: Object.keys(names).sort((a, b) => a.localeCompare(b, 'ko')), at: Date.now() };
    if (!who || !names[who]) who = st.names[0] || '';
    if (ds.indexOf(day) < 0) day = ds[ds.length - 1] || day;
    msg = '';
  } catch (e) { msg = '읽지 못했어요: ' + errOf(e); }
  busy = false; draw();
}
const today = () => ymd();
// 명단 밖 (12/9): 그날 출근 카드 · 보낸 배정 명단 어디에도 없는데 출근을 누름 (명단이 생기기 전에 누른 경우)
const flagsOf = (d, s, n) => { const f = C.flags(s, st.cfg, d, today()); if (n && s && s.in && !C.onRoster(n, st.ros[d], (st.maids[d] || []))) f.push('명단 밖'); return f; };
const flagHtml = f => '<span class="flg">' + f.map(x => '<i class="tag ' + (FLAGC[x] || '') + '">' + esc(x) + '</i>').join('') + '</span>';

// ---------- 쓰기 (소장 · 부소장): 줄을 더 쌓음
async function addRow(d, maid, kind, extra) {
  return S.add('days/' + d + '/clock', Object.assign({ maid, kind, set: '', by: '관리자', who: role.label, reason: '', apv: false, at: S.SERVER_TIME, clientAt: new Date(), uid: user.uid }, extra || {})).done;
}
async function saveFix() {
  const o = open, s = st.by[o.d][o.n] || {}, inV = ($('#fx-in') || {}).value || '', outV = ($('#fx-out') || {}).value || '', why = String(($('#fx-why') || {}).value || '').trim();
  o.inV = inV; o.outV = outV; o.why = why;
  const ops = [];
  if (inV && inV !== s.in) { if (!C.isHM(inV)) { o.err = '출근 시각을 확인해 주세요.'; draw(); return; } ops.push(['in', { set: inV }]); }
  if (outV && outV !== s.out) { if (!C.isHM(outV)) { o.err = '퇴근 시각을 확인해 주세요.'; draw(); return; } ops.push(['out', { set: outV }]); }
  if (!ops.length) { o.err = '바뀐 시각이 없어요.'; draw(); return; }
  if ((inV || s.in) && outV && C.mins(outV) <= C.mins(inV || s.in)) { o.err = '퇴근이 출근보다 늦어야 해요.'; draw(); return; }
  if (!why) { o.err = '고친 이유를 짧게 적어 주세요 (예: 깜빡함 · 휴대폰 꺼짐).'; draw(); return; }
  busy = true; draw();
  try { for (const [k, ex] of ops) await addRow(o.d, o.n, k, Object.assign(ex, { reason: why.slice(0, 60) })); toast(o.n + ' 님 ' + md(o.d) + ' 고쳤어요'); open = null; }
  catch (e) { o.err = '저장하지 못했어요: ' + errOf(e); }
  await load(true);
}
async function quick(kind, label) {
  const o = open; if (!(await UI.ask(o.n + ' 님 ' + md(o.d) + ' ' + label + '\n(기록은 지워지지 않고 줄이 하나 더 남아요)'))) return;
  busy = true; draw();
  try { await addRow(o.d, o.n, kind, { reason: label.slice(0, 60) }); toast(label + ' 했어요'); open = null; } catch (e) { toast('저장하지 못했어요: ' + errOf(e)); }
  await load(true);
}
async function saveCfg() {
  const c = cfgEdit;
  if (c.on && !/^\d{4}-\d{2}-\d{2}$/.test(c.from || '')) { c.err = '시작 날짜를 골라 주세요.'; draw(); return; }
  if (!C.isHM(c.outT)) { c.err = '정해진 퇴근 시각을 확인해 주세요.'; draw(); return; }
  busy = true; draw();
  try { await S.set('meta/clock', { on: !!c.on, from: c.from || '', lock: !!c.lock, strict: !!c.strict, outT: c.outT, by: role.label, at: S.SERVER_TIME }); cfgEdit = null; toast('저장했어요. 메이드 휴대폰에 바로 반영돼요.'); }
  catch (e) { c.err = '저장하지 못했어요: ' + errOf(e); }
  await load(true);
}
async function quickOff() {
  if (!(await UI.ask('출퇴근을 지금 끌까요?\n메이드 휴대폰에서 출근 · 퇴근 칸이 바로 사라지고, 객실 완료가 출근과 상관없이 돼요. (기록은 남아요)'))) return;
  busy = true; draw();
  try { await S.merge('meta/clock', { on: false, by: role.label, at: S.SERVER_TIME }); toast('껐어요. 다시 켜려면 아래 설정에서 켜기.'); } catch (e) { toast('하지 못했어요: ' + errOf(e)); }
  await load(true);
}

// ---------- 화면
function loginHtml() {
  return '<div class="card"><h2>로그인</h2><div class="seg">' + ROLES.map((r, i) => '<button data-who="' + i + '" aria-pressed="' + (login.who === i) + '">' + r.label + '</button>').join('') + '</div>' +
    '<input class="t" id="pw" type="password" autocomplete="current-password" placeholder="비밀번호" style="background:#fff">' + (login.err ? '<p class="err">' + esc(login.err) + '</p>' : '') +
    '<button class="big" data-login="1" style="margin-top:10px"' + (login.busy ? ' disabled' : '') + '>' + (login.busy ? '확인 중…' : '들어가기') + '</button></div>';
}
function cfgState(c) {
  if (!c || !c.from) return { on: false, t: '아직 안 켬', s: '시작 날짜를 정하면 그날부터 메이드 정비 레포트에 [출근하기] · [퇴근]이 나와요.' };
  if (c.on === false) return { on: false, t: '꺼짐', s: '메이드 화면에 출근 · 퇴근 칸이 안 나와요. (시작 날짜 ' + md(c.from) + ')' };
  if (c.from > ymd()) return { on: false, wait: true, t: md(c.from) + '부터 켜짐', s: '그 전까지 메이드 화면은 지금과 같아요.' };
  return { on: true, t: '켜짐 · ' + md(c.from) + '부터', s: (C.locks(c) ? '출근을 눌러야 객실 완료가 돼요.' : '출근 없이도 객실 완료가 돼요 (잠금 끔).') + (c.strict ? ' 승인 휴대폰에서만 출근.' : '') };
}
function monthBar() {
  return '<div class="card"><div class="datebar"><button class="ds-nav" data-mon="-1" aria-label="전달">‹</button><div class="d"><b>' + ymK(ym) + '</b><small>' + (st ? '읽은 시각 ' + C.hmOf(st.at) : '') + '</small></div>' +
    '<button class="ds-nav" data-mon="1" aria-label="다음 달"' + (ym >= ymd().slice(0, 7) ? ' disabled' : '') + '>›</button><button class="ref" data-ref="1">' + (busy ? '…' : '↻') + '</button></div>' +
    '<div class="seg" style="margin:10px 0 0"><button data-mode="day" aria-pressed="' + (mode === 'day') + '">날짜별</button><button data-mode="who" aria-pressed="' + (mode === 'who') + '">사람별</button><button data-mode="all" aria-pressed="' + (mode === 'all') + '">한 달 전체</button></div></div>';
}
function rowHtml(d, n, s, showDate) {
  const has = s && (s.in || s.out), f = has ? flagsOf(d, s, n) : [];
  return '<tr class="row' + (has ? '' : ' none') + '" data-open="' + esc(d + '|' + n) + '">' + (showDate ? '<td>' + esc(md(d)) + '</td>' : '') + (mode !== 'who' ? '<td><b>' + esc(n) + '</b></td>' : '') +
    '<td class="t">' + esc(has ? s.in || '—' : '기록 없음') + '</td><td class="t">' + esc(has ? s.out || '—' : '') + '</td><td class="mut">' + esc(has ? C.durText(C.workMin(s)) : '') + '</td><td>' + flagHtml(f) + '</td></tr>';
}
// PC: 표를 여러 줄로 나눠 놓을 때 줄마다 붙는 머리글 (휴대폰은 숨김 — ui/wide.css)
const colHead = first => '<div class="tbh" aria-hidden="true">' + ('<div><span>' + first + '</span><span>출근</span><span>퇴근</span><span>근무</span><span>표시</span></div>').repeat(4) + '</div>';
function dayHtml() {
  const by = st.by[day] || {}, names = Object.keys(by), list = names.slice(); (st.maids[day] || []).forEach(n => { if (list.indexOf(n) < 0) list.push(n); });
  list.sort((a, b) => (by[a] && by[a].in || '99') < (by[b] && by[b].in || '99') ? -1 : (by[a] && by[a].in || '99') > (by[b] && by[b].in || '99') ? 1 : a.localeCompare(b, 'ko'));
  const ins = names.filter(n => by[n].in), outs = names.filter(n => by[n].out), noOut = ins.filter(n => !by[n].out), chk = names.filter(n => flagsOf(day, by[n], n).indexOf('본인 나중 입력') >= 0);
  const opts = st.ds.slice().reverse().map(d => '<option value="' + d + '"' + (d === day ? ' selected' : '') + '>' + md(d) + (d === ymd() ? ' 오늘' : '') + '</option>').join('');
  return '<div class="card c-day wmain"><h2>날짜별 <small>줄을 누르면 그날 기록 전부</small></h2><div class="inl" style="margin-bottom:10px"><select class="t" id="pick-day">' + opts + '</select></div>' +
    '<div class="sum4" style="margin-bottom:10px"><div class="ok"><b>' + ins.length + '</b><span>출근</span></div><div><b>' + outs.length + '</b><span>퇴근</span></div>' +
    '<div class="' + (noOut.length && day < ymd() ? 'bad' : '') + '"><b>' + noOut.length + '</b><span>' + (day < ymd() ? '퇴근 없음' : '아직 근무 중') + '</span></div><div class="' + (chk.length ? 'w' : '') + '"><b>' + chk.length + '</b><span>확인 필요</span></div></div>' +
    (list.length ? '<div class="tbw" data-keep="tb">' + colHead('이름') + '<table class="tb"><thead><tr><th>이름</th><th>출근</th><th>퇴근</th><th>근무</th><th>표시</th></tr></thead><tbody>' + list.map(n => rowHtml(day, n, by[n], false)).join('') + '</tbody></table></div>'
      : '<p class="note ds-empty" style="margin:0">이날 기록이 없어요.</p>') +
    '<p class="note">「기록 없음」 = 그날 출근 카드(정비보고서) · 배정 명단에는 있는데 출근을 안 누른 분이에요 (휴무 · 노쇼 포함). 출퇴근 시각은 확인용이에요 — 급여는 룸메이드 근태현황으로 해요.</p></div>';
}
function whoHtml() {
  if (!st.names.length) return '<div class="card"><p class="note ds-empty" style="margin:0">' + esc(ymK(ym)) + ' 기록이 없어요.</p></div>';
  const ds = st.ds.filter(d => st.by[d][who]), n = ds.length, noOut = ds.filter(d => flagsOf(d, st.by[d][who], who).indexOf('퇴근 없음') >= 0).length;
  const avg = k => { const v = ds.map(d => C.mins(st.by[d][who][k])).filter(x => !isNaN(x)); if (!v.length) return '—'; const a = Math.round(v.reduce((s, x) => s + x, 0) / v.length); return ('0' + Math.floor(a / 60)).slice(-2) + ':' + ('0' + a % 60).slice(-2); };
  return '<div class="card c-who wmain"><h2>사람별 <small>' + esc(ymK(ym)) + '</small></h2><div class="inl" style="margin-bottom:10px"><select class="t" id="pick-who">' + st.names.map(x => '<option' + (x === who ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></div>' +
    '<div class="sum4" style="margin-bottom:10px"><div class="ok"><b>' + n + '</b><span>출근한 날</span></div><div><b>' + avg('in') + '</b><span>평균 출근</span></div><div><b>' + avg('out') + '</b><span>평균 퇴근</span></div><div class="' + (noOut ? 'bad' : '') + '"><b>' + noOut + '</b><span>퇴근 없음</span></div></div>' +
    '<div class="tbw" data-keep="tb">' + colHead('날짜') + '<table class="tb"><thead><tr><th>날짜</th><th>출근</th><th>퇴근</th><th>근무</th><th>표시</th></tr></thead><tbody>' + ds.map(d => rowHtml(d, who, st.by[d][who], true)).join('') + '</tbody></table></div></div>';
}
function allRows() { const out = []; st.ds.forEach(d => Object.keys(st.by[d]).sort((a, b) => a.localeCompare(b, 'ko')).forEach(n => out.push([d, n, st.by[d][n]]))); return out; }
function allHtml() {
  const L = allRows();
  return '<div class="card c-all wmain"><h2>한 달 전체 <small>' + esc(ymK(ym)) + ' · ' + L.length + '줄</small></h2>' + (L.length ? '<div class="tbw" data-keep="tb"><table class="tb"><thead><tr><th>날짜</th><th>이름</th><th>출근</th><th>퇴근</th><th>근무</th><th>표시</th></tr></thead><tbody>' +
    L.map(([d, n, s]) => rowHtml(d, n, s, true)).join('') + '</tbody></table></div>' : '<p class="note ds-empty" style="margin:0">기록이 없어요.</p>') + '</div>';
}
function mainHtml() {
  const c = cfgState(st.cfg);
  let h = '<div class="card cfgline ' + (c.on ? 'on' : c.wait ? 'wait' : 'off') + '"><div><b>🕘 출퇴근 ' + esc(c.t) + '</b><small>' + esc(c.s) + '</small></div>' +
    (role.k === 'boss' && st.cfg.from && st.cfg.on !== false ? '<button class="off" data-quickoff="1">바로 끄기</button>' : '') + '</div>';
  h += mode === 'day' ? dayHtml() : mode === 'who' ? whoHtml() : allHtml();
  h += '<div class="card w-foot" style="text-align:center"><button class="chip" data-xlsx="1">⬇ 엑셀 (' + esc(ymK(ym)) + ')</button> <button class="chip" data-print="1">🖨 인쇄 · PDF (지금 보는 표)</button></div>';
  if (role.k === 'boss') h += cfgEdit ? cfgHtml() : '<div class="card w-set"><h2>설정 <small>소장 · 부소장</small></h2><p class="note" style="margin:0 0 10px">켜기 · 시작 날짜 · 출근 전 레포트 잠금 · 승인 휴대폰만 · 정해진 퇴근 시각</p><button class="big sec" data-cfg="1">설정 열기</button></div>';
  h += '<div class="card" style="text-align:center"><button class="chip" data-logout="1">로그아웃</button></div>';
  return h;
}
function cfgHtml() {
  const c = cfgEdit, sw = (k, a, b) => '<div class="seg"><button data-cf="' + k + ':1" aria-pressed="' + !!c[k] + '">' + a + '</button><button data-cf="' + k + ':0" aria-pressed="' + !c[k] + '">' + b + '</button></div>';
  return '<div class="card"><h2>설정</h2>' +
    '<label class="f"><span>시작 날짜 — 이 날 아침부터 메이드 정비 레포트에 [출근하기]가 나와요</span><input class="t" type="date" id="cf-from" value="' + esc(c.from || '') + '"></label>' +
    '<p class="note" style="margin:10px 0 4px"><b>출퇴근</b></p>' + sw('on', '켜기', '끄기') +
    '<p class="note" style="margin:0 0 4px"><b>출근 전 레포트</b> — 잠그면 출근을 눌러야 객실 완료가 돼요</p>' + sw('lock', '잠금 (출근 먼저)', '안 잠금') +
    '<p class="note" style="margin:0 0 4px"><b>출근하는 휴대폰</b> — 「승인 휴대폰만」이면 연차 관리 → 휴대폰 승인에서 승인한 휴대폰만 출근돼요 (대리 출근 막기)</p>' + sw('strict', '승인 휴대폰만', '아무 등록 휴대폰') +
    '<label class="f"><span>정해진 퇴근 시각 — 이 시각 30분 뒤에도 퇴근을 안 누르면 메이드 화면에 「깜빡하기 쉬워요」 안내만 (막지 않음)</span><input class="t" type="time" id="cf-out" value="' + esc(c.outT || '') + '"></label>' +
    '<p class="note">일찍 · 늦게 찍어도 괜찮아요 — 지각 · 조퇴 표시는 하지 않아요.</p>' +
    (c.err ? '<p class="err">' + esc(c.err) + '</p>' : '') +
    '<div class="g2" style="margin-top:10px"><button class="big sec" data-cfgx="1">취소</button><button class="big" data-cfgs="1"' + (busy ? ' disabled' : '') + '>저장</button></div></div>';
}
function openHtml() {
  const o = open, s = st.by[o.d][o.n] || { his: [] }, f = s.in || s.out ? flagsOf(o.d, s, o.n) : [], boss = role.k === 'boss';
  const his = (s.his || []).map(r => '<div><b>' + esc(C.hmOf(C.tOf(r))) + ' · ' + esc(C.KIND_LABEL[r.kind] || r.kind) + (C.isHM(r.set) ? ' ' + esc(r.set) : '') + '</b><span>' +
    esc(r.by === '관리자' ? (r.who || '관리자') + ' 고침' : '본인') + (r.by === '본인' && r.apv === false ? ' · 미승인 휴대폰' : '') + (r.reason ? ' · ' + esc(r.reason) : '') + '</span></div>').join('');
  return '<div class="scrim"><div class="panel"><h2>' + esc(o.n) + ' 님 · ' + esc(md(o.d)) + '</h2>' +
    '<p class="note" style="margin:0">출근 <b>' + esc(s.in || '—') + '</b> · 퇴근 <b>' + esc(s.out || '—') + '</b>' + (C.workMin(s) != null ? ' · ' + esc(C.durText(C.workMin(s))) : '') + '</p>' + (f.length ? flagHtml(f) : '') +
    '<div class="hist" style="margin-top:6px">' + (his || '<div><span>기록 없음</span></div>') + '</div>' +
    (boss ? '<p class="note" style="margin:6px 0 0">고치면 「' + esc(role.label) + ' 고침」으로 줄이 하나 더 쌓여요 (처음 기록은 남아요).</p><div class="g2"><label class="f"><span>출근</span><input class="t" type="time" id="fx-in" value="' + esc(o.inV != null ? o.inV : s.in || '') + '"></label>' +
      '<label class="f"><span>퇴근</span><input class="t" type="time" id="fx-out" value="' + esc(o.outV != null ? o.outV : s.out || '') + '"></label></div>' +
      '<label class="f"><span>고친 이유</span><input class="t" id="fx-why" maxlength="60" placeholder="예: 깜빡함 · 휴대폰 꺼짐" value="' + esc(o.why || '') + '"></label>' +
      (o.err ? '<p class="err">' + esc(o.err) + '</p>' : '') +
      '<div class="inl">' + (s.later && !s.ok ? '<button class="chip" data-q="ok">✔ 본인 입력 시각 확인</button>' : '') + (s.out ? '<button class="chip" data-q="outx">퇴근 취소</button>' : '') + (s.in ? '<button class="chip" data-q="inx">이날 출근 지우기</button>' : '') + '</div>' +
      '<div class="g2"><button class="big sec" data-openx="1">닫기</button><button class="big" data-fixs="1"' + (busy ? ' disabled' : '') + '>고친 시각 저장</button></div>'
      : '<button class="big sec" data-openx="1">닫기</button>') + '</div></div>';
}
// ---------- 인쇄 · 엑셀
function printHtml() {
  if (!st) return '';
  let title, head, body;
  if (mode === 'day') { const by = st.by[day] || {}; title = md(day) + ' 출퇴근'; head = '<th>이름</th><th>출근</th><th>퇴근</th><th>근무</th><th>표시</th>';
    body = Object.keys(by).sort((a, b) => (by[a].in || '99') < (by[b].in || '99') ? -1 : 1).map(n => '<tr><th>' + esc(n) + '</th><td>' + esc(by[n].in) + '</td><td>' + esc(by[n].out) + '</td><td>' + esc(C.durText(C.workMin(by[n]))) + '</td><td class="sm">' + esc(flagsOf(day, by[n], n).join(' · ')) + '</td></tr>').join(''); }
  else if (mode === 'who') { title = who + ' 님 ' + ymK(ym) + ' 출퇴근'; head = '<th>날짜</th><th>출근</th><th>퇴근</th><th>근무</th><th>표시</th>';
    body = st.ds.filter(d => st.by[d][who]).map(d => { const s = st.by[d][who]; return '<tr><th>' + esc(md(d)) + '</th><td>' + esc(s.in) + '</td><td>' + esc(s.out) + '</td><td>' + esc(C.durText(C.workMin(s))) + '</td><td class="sm">' + esc(flagsOf(d, s, who).join(' · ')) + '</td></tr>'; }).join(''); }
  else { title = ymK(ym) + ' 출퇴근 (전체)'; head = '<th>날짜</th><th>이름</th><th>출근</th><th>퇴근</th><th>근무</th><th>표시</th>';
    body = allRows().map(([d, n, s]) => '<tr><th>' + esc(md(d)) + '</th><td>' + esc(n) + '</td><td>' + esc(s.in) + '</td><td>' + esc(s.out) + '</td><td>' + esc(C.durText(C.workMin(s))) + '</td><td class="sm">' + esc(flagsOf(d, s, n).join(' · ')) + '</td></tr>').join(''); }
  return '<div class="pg"><h1>룸메이드 출퇴근 기록 <small>' + esc(title) + '</small></h1><div class="pd">해운대 객실과</div><table><thead><tr>' + head + '</tr></thead><tbody>' + (body || '<tr><td colspan="6">기록 없음</td></tr>') + '</tbody></table>' +
    '<div class="pf">정비 레포트 앱 출퇴근 기록 (서버 시각) · 고친 기록은 허브 출퇴근 이력에 모두 남아요 · 출력 ' + esc(ymd()) + ' ' + esc(C.hmOf(Date.now())) + '</div></div>';
}
function xlsx() {
  const c = (v, s) => ({ v: v == null ? '' : v, s: s || 'cell' }), H = t => c(t, 'head');
  const L = allRows(), made = ymd() + ' ' + C.hmOf(Date.now());
  const r1 = [[c(ymK(ym) + '  룸메이드 출퇴근 기록', 'title')], [c('정비 레포트 앱 (서버 시각) · 만든 때 ' + made, 'sub')], [H('날짜'), H('요일'), H('이름'), H('출근'), H('퇴근'), H('근무 시간'), H('표시'), H('고친 기록')]];
  L.forEach(([d, n, s]) => r1.push([c(d), c(dow(d)), c(n, 'cellb'), c(s.in), c(s.out), c(C.durText(C.workMin(s))), c(flagsOf(d, s, n).join(' · ')),
    c(s.his.filter(r => r.by === '관리자' || C.isHM(r.set)).map(r => (r.by === '관리자' ? (r.who || '관리자') : '본인') + ' ' + (C.KIND_LABEL[r.kind] || r.kind) + (C.isHM(r.set) ? ' ' + r.set : '') + (r.reason ? ' (' + r.reason + ')' : '')).join(' / '), 'wrap')]));
  const r2 = [[c(ymK(ym) + '  사람별 요약', 'title')], [c('출근한 날 = 출근 기록이 있는 날', 'sub')], [H('이름'), H('출근한 날'), H('퇴근 없음'), H('본인 나중 입력'), H('관리자 고침'), H('미승인 휴대폰'), H('명단 밖')]];
  st.names.forEach(n => { const ds = st.ds.filter(d => st.by[d][n] && st.by[d][n].in), cnt = k => ds.filter(d => flagsOf(d, st.by[d][n], n).indexOf(k) >= 0).length;
    r2.push([c(n, 'cellb'), c(ds.length, 'num'), c(cnt('퇴근 없음'), 'num'), c(cnt('본인 나중 입력'), 'num'), c(cnt('관리자 고침'), 'num'), c(cnt('미승인 휴대폰'), 'num'), c(cnt('명단 밖'), 'num')]); });
  const blob = XW.book([{ name: '출퇴근 기록', rows: r1, cols: [12, 6, 10, 8, 8, 12, 22, 40], merge: ['A1:H1', 'A2:H2'], freeze: 3 }, { name: '사람별 요약', rows: r2, cols: [12, 11, 11, 14, 12, 14, 10], merge: ['A1:G1', 'A2:G2'], freeze: 3 }]);
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = '룸메이드_출퇴근_' + ym + '.xlsx'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function draw() {
  $('#who').textContent = role ? role.label + ' · ' + VER : VER;
  if (user === null) return;
  document.body.classList.toggle('in', !!role);
  if (!role) { $('#main').innerHTML = loginHtml(); $('#print').innerHTML = ''; $('#sheet').innerHTML = ''; return; }
  const y = window.scrollY;
  const wk = window.WideKeep && window.WideKeep();   // 다시 그려도 칸 안 스크롤 자리 그대로 (ui/wide.js)
  $('#main').innerHTML = monthBar() + (st ? mainHtml() : '<div class="card"><p class="note" style="margin:0">' + esc(busy ? '읽는 중…' : msg) + '</p></div>') + (msg && st ? '<div class="card"><p class="err" style="margin:0">' + esc(msg) + '</p></div>' : '');
  $('#sheet').innerHTML = open && st ? openHtml() : '';
  $('#print').innerHTML = printHtml();
  window.scrollTo(0, y); if (wk) wk();
}

// ---------- 누르기
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'pick-day') { day = t.value; draw(); }
  if (t.id === 'pick-who') { who = t.value; draw(); }
  if (cfgEdit && t.id === 'cf-from') cfgEdit.from = t.value;
  if (cfgEdit && t.id === 'cf-out') cfgEdit.outT = t.value;
});
document.addEventListener('input', e => { if (cfgEdit && e.target.id === 'cf-from') cfgEdit.from = e.target.value; if (cfgEdit && e.target.id === 'cf-out') cfgEdit.outT = e.target.value; });
document.addEventListener('click', e => {
  const t = e.target.closest('button,a,tr[data-open]'); if (!t) return;
  if (t.hasAttribute('data-who')) { login.who = Number(t.getAttribute('data-who')); login.err = ''; draw(); return; }
  if (t.hasAttribute('data-login')) { doLogin(); return; }
  if (t.hasAttribute('data-logout')) { S.signOut(); return; }
  if (t.hasAttribute('data-print')) { draw(); window.print(); return; }
  if (busy) return;
  if (t.hasAttribute('data-ref')) { load(); return; }
  if (t.hasAttribute('data-mon')) { ym = addMonth(ym, Number(t.getAttribute('data-mon'))); open = null; load(); return; }
  if (t.hasAttribute('data-mode')) { mode = t.getAttribute('data-mode'); draw(); return; }
  if (!st) return;
  if (t.hasAttribute('data-xlsx')) { xlsx(); return; }
  if (t.hasAttribute('data-open')) { const [d, n] = t.getAttribute('data-open').split('|'); open = { d, n }; draw(); return; }
  if (open) {
    if (t.hasAttribute('data-openx')) { open = null; draw(); return; }
    if (role.k !== 'boss') return;
    if (t.hasAttribute('data-fixs')) { saveFix(); return; }
    const q = t.getAttribute('data-q'); if (q) { quick(q, q === 'ok' ? '본인 입력 시각 확인' : q === 'outx' ? '퇴근 취소' : '출근 지우기'); return; }
  }
  if (role.k !== 'boss') return;
  if (t.hasAttribute('data-quickoff')) { quickOff(); return; }
  if (t.hasAttribute('data-cfg')) { const c = st.cfg || {}; const tm = new Date(Date.now() + 9 * 3600e3 + 864e5).toISOString().slice(0, 10); cfgEdit = { from: c.from || tm, on: c.from ? c.on !== false : true, lock: c.lock !== false, strict: !!c.strict, outT: C.isHM(c.outT) ? c.outT : C.OUT_DEFAULT }; draw(); return; }
  if (cfgEdit) {
    const cf = t.getAttribute('data-cf'); if (cf) { const [k, v] = cf.split(':'); cfgEdit[k] = v === '1'; draw(); return; }
    if (t.hasAttribute('data-cfgx')) { cfgEdit = null; draw(); return; }
    if (t.hasAttribute('data-cfgs')) { saveCfg(); return; }
  }
});
async function doLogin() {
  const pw = ($('#pw') || {}).value || '';
  if (!pw) { login.err = '비밀번호를 적어 주세요.'; draw(); return; }
  login.busy = true; login.err = ''; draw();
  try { await S.signInEmail(ROLES[login.who].email, pw); }
  catch (e) { login.err = /network|offline/i.test(String(e && (e.code || e.message))) ? '인터넷 연결을 확인해 주세요.' : '비밀번호가 맞지 않아요.'; }
  login.busy = false; draw();
}
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'pw') doLogin(); });
S.onUser(u => {
  user = u || false; role = roleOf(u);
  if (u && !u.anon && !role) login.err = '지금 로그인된 계정은 출퇴근 이력을 볼 수 없어요. 아래에서 다시 들어가 주세요.';
  if (role) load(); else draw();
});
window.__clock = { ver: VER };
