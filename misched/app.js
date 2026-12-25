// hub/misched/app.js — 🧹 미화 · 🧖 사우나 근무 편성 (2026-12-05 소장님 「종이 대신 앱에서 · 휴대폰으로 종이만큼 쉽게」)
// 휴대폰(반장님): 사람마다 한 줄 · 월~일 큰 칸 7개 → 쉬는 날만 톡 (미화 근무→주→연→근무 · 사우나 근무→/→근무)
//   「지난주 그대로」 · 「편성 완료」 (12/5: 종이 사진 넣기는 뺌 — 앱으로만 작성, 유사시 종이는 결산 근태현황 판독)
// PC(소장 · 부소장): 같은 자료를 한 달 표로 (종이 P/A 스케줄 · 출근부 모양), 칸 누르면 글자 고르기
// 12/5 소장님: 로그인은 기존 계정(하우스키퍼 · 파트장 · 소장 · 부소장) 그대로 → 「보기」 = 편성 완료된 스케줄(doc.pub)만,
//   「✏️ 편성」 탭 = 반장님 4자리 (pin.js 'cs' → misched/pin, 처음 값 · 바꾸기는 소장 · 부소장). 소장 · 부소장은 4자리 없이 편성
// 저장: misched/{mihwa|sauna}_{YYYY-MM} (편성 중 = rows, 완료본 = pub) · misched/pin — Firestore 규칙 덧붙임 필요
import * as LI from './icons.js?v=2026.12.06-15';
import * as DB from '../../rm/app/store.js';
import * as CR from './crew.js?v=2026.12.05-26';
import * as PIN from '../pin.js?v=2026.12.05-8';
import * as C from './core.js?v=2026.12.26-1';
import * as SH from './shot.js?v=2026.12.26-1';
{
const $ = id => document.getElementById(id);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = o => o == null ? null : JSON.parse(JSON.stringify(o));
const seoulNow = () => new Date(Date.now() + 9 * 3600e3);
const todayYmd = () => seoulNow().toISOString().slice(0, 10);
const toast = m => { const t = $('toast'), bad = !!(window.UI && UI.isBad(m)); t.textContent = m; t.classList.add('on'); t.classList.toggle('bad', bad); clearTimeout(toast.h); if (bad) t.onclick = () => t.classList.remove('on', 'bad'); else toast.h = setTimeout(() => t.classList.remove('on'), 2600); };   // 12/6 실패 알림은 빨강 · 눌러야 닫힘
const hm = t => { const d = new Date(t + 9 * 3600e3).toISOString(); return (+d.slice(5, 7)) + '/' + (+d.slice(8, 10)) + ' ' + d.slice(11, 16); };
const { PARTS, WD, nDays, wdOf, isHol } = C;

const ROLES = [   // 하우스키퍼 근무 스케줄 보기(sched/view)와 같은 계정 · 같은 순서
  { label: '하우스키퍼', email: 'unieshaeundae+hk@gmail.com', uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', ro: true },   // 12/6 소장님: 하우스키퍼는 「편성」 없이 근무표 보기만
  { label: '파트장', email: 'unieshaeundae+insp@gmail.com', uid: '4sVIUKcXtYg28Lm7Qw41UqI6hRX2' },
  { label: '소장', email: 'unieshaeundae+admin@gmail.com', uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', boss: true },
  { label: '부소장', email: 'unieshaeundae+sub@gmail.com', uid: 'Fz4T5ZzIxShOdVkNpF9gzMmOLED2', boss: true }
];
const roleOf = u => (!u || u.anon) ? null : ROLES.find(r => (r.uid && r.uid === u.uid) || r.email === u.email) || null;

const q = new URLSearchParams(location.search);
document.head.insertAdjacentHTML('beforeend', '<style>' + CR.CREW_CSS + '</style>');
const S = {
  role: null, part: PARTS[q.get('p')] ? q.get('p') : (localStorage.getItem('misched_part') || 'mihwa'),
  ym: todayYmd().slice(0, 7), wi: 0, doc: null, prev: null, loaded: false,
  mode: 'rest', brush: '주', view: '', undo: [], chg: {}, saveT: 0, tab: 'view'
};
if (!PARTS[S.part]) S.part = 'mihwa';
const P = () => PARTS[S.part];
const docPath = (part, ym) => 'misched/' + part + '_' + ym;
const isWide = () => S.view === 'month';
const editing = () => S.tab === 'edit' && !(S.role && S.role.ro);
const by = () => editing() && !S.role.boss ? (P().open ? '근무자' : '반장') : S.role.label;   // 4자리로 들어온 편성 = 반장

// ---------- 불러오기 · 저장
async function load() {
  S.loaded = false; draw();
  try {
    S.doc = clone(await DB.get(docPath(S.part, S.ym))); S.dirty = {}; S.dirtyAll = false;
    S.prev = clone(await DB.get(docPath(S.part, C.shiftYm(S.ym, -1))));
  } catch (e) { S.doc = null; S.prev = null; toast('불러오지 못했어요: ' + (e && (e.code || e.message) || e)); }
  if (S.doc && S.doc.rows) S.doc.rows.forEach(r => { const nd = nDays(S.ym); r.v = Array.from({ length: nd }, (_, i) => r.v[i] || ''); });
  S.undo = []; S.chg = {}; S.loaded = true;
  const t = todayYmd();
  S.wi = t.slice(0, 7) === S.ym ? C.weekOfDay(S.ym, +t.slice(8)) : 0;
  draw(); live();
}
// 12/5 소장님: 사우나는 근무자가 틈틈이 자기 칸을 적음 → 다른 사람이 적은 것도 새로고침 없이 바로 보이게 (실시간 듣기)
function live() {
  if (S.unl) { try { S.unl(); } catch (e) {} S.unl = null; }
  if (!DB.listenDoc) return;
  const path = docPath(S.part, S.ym), key = S.part + S.ym;
  S.unl = DB.listenDoc(path, (d, meta) => {
    if (S.part + S.ym !== key || !S.loaded || (meta && meta.pending)) return;
    if (S.saveT || S.saving || Object.keys(S.dirty).length || S.dirtyAll) return;   // 내가 적은 게 저장 중이면 저장 끝난 뒤 다음 알림에 맞춤
    const R = clone(d);
    if (R && R.rows) R.rows.forEach(r => { const nd = nDays(S.ym); r.v = Array.from({ length: nd }, (_, i) => (r.v || [])[i] || ''); });
    if (JSON.stringify(R) === JSON.stringify(S.doc)) return;
    const old = S.doc; S.doc = R; S.undo = [];   // 남이 바꾼 뒤엔 되돌리기가 남의 칸까지 덮지 않게 비움
    if (old && old.rows && R && R.rows) R.rows.forEach(r => { const o = old.rows.find(x => x.id === r.id); r.v.forEach((c, i) => { if (!o || (o.v[i] || '') !== c) S.chg[r.id + '|' + (i + 1)] = 1; }); });
    if (!$('dlg').hidden) { S.redraw = 1; return; }   // 카드가 열려 있으면 닫은 뒤 그림
    redrawKeep();
  });
}
function redrawKeep() {
  const b = document.querySelector('.board'), sl = b ? b.scrollLeft : 0, st = b ? b.scrollTop : 0;
  draw();
  const b2 = document.querySelector('.board'); if (b2) { b2.scrollLeft = sl; b2.scrollTop = st; }
}
function setSave(t) { $('saveSt').textContent = t; }
// 12/5 사우나: 여러 근무자가 동시에 자기 칸을 적음 → 저장할 때 최신본을 다시 읽어 내가 바꾼 칸만 얹음 (명단 · 인원 · 완료 등은 통째로)
async function merged() {
  const d = clone(S.doc);
  if (S.dirtyAll) return d;
  let R = null; try { R = clone(await DB.get(docPath(d.part, d.ym))); } catch (e) { return d; }
  if (!R || !R.rows) return d;
  Object.keys(S.dirty).forEach(k => { const [id, dd] = k.split('|'), r = R.rows.find(x => x.id === id), mine = d.rows.find(x => x.id === id); if (r && mine) r.v[+dd - 1] = mine.v[+dd - 1]; });
  if (R.sent && Object.keys(S.dirty).length && !R.sent.edited) R.sent.edited = true;
  return R;
}
function save(now) {
  clearTimeout(S.saveT); setSave('저장 대기…');
  return new Promise(res => { S.saveT = setTimeout(async () => {
    S.saveT = 0;
    const d = await merged(); d.upd = Date.now(); d.updBy = by();
    S.saving = 1;
    try { await DB.set(docPath(d.part, d.ym), d); S.saving = 0; S.dirty = {}; S.dirtyAll = false; S.doc = d; setSave('저장됨 ' + hm(Date.now()).slice(-5)); redrawKeep(); res(true); }
    catch (e) { S.saving = 0; setSave('저장 실패'); toast('저장하지 못했어요: ' + (e && (e.code || e.message) || e)); res(false); }
  }, now ? 0 : 600); });
}
function change(fn, quiet, cell) {
  if (cell) S.dirty[cell] = 1; else S.dirtyAll = true;
  S.undo.push(JSON.stringify(S.doc)); if (S.undo.length > 40) S.undo.shift();
  const was = S.doc.sent && S.doc.sent.at;
  fn(S.doc);
  if (was && S.doc.sent && S.doc.sent.at === was && !S.doc.sent.edited) S.doc.sent.edited = true;   // 보낸 뒤 고침
  save(!!cell); if (!quiet) draw();
}
function undo() { if (!S.undo.length) return; S.doc = JSON.parse(S.undo.pop()); S.dirtyAll = true; save(); draw(); toast('되돌렸어요'); }

// ---------- 그리기
function draw() {
  const m = $('main'), f = $('foot');
  document.body.classList.toggle('wide', isWide());
  $('ttl').innerHTML = esc(P().ic + ' ' + P().t + ' 스케줄') + '<small>' + (S.role ? esc(by()) + ' · ' : '') + (!editing() ? (P().open ? '적는 대로 바로 보여요' : '편성 완료된 근무표') : isWide() ? '한 달 표' : '칸을 눌러 고르세요') + '</small>';
  if (!S.role) { f.hidden = true; return; }
  let h = '<div class="seg">' + Object.keys(PARTS).map(k => `<button data-part="${k}" class="${k === S.part ? 'on' : ''}">${PARTS[k].ic} ${PARTS[k].t}</button>`).join('') + '</div>';
  if (!S.role.ro) h += `<div class="seg tabs2"><button data-tab="view" class="${!editing() ? 'on' : ''}">📅 근무표 보기</button><button data-tab="edit" class="${editing() ? 'on' : ''}">✏️ 편성${S.role.boss || P().open ? '' : ' 🔒'}</button></div>`;
  const nm = (+S.ym.slice(5, 7)) + '월';
  h += `<div class="mbar"><button class="ds-nav" data-mon="-1" aria-label="지난달">‹</button><div class="t">${S.ym.slice(0, 4)}년 ${nm}<small>${P().t} 근무표</small></div><button class="ds-nav" data-mon="1" aria-label="다음달">›</button></div>`;
  if (!S.loaded) { m.innerHTML = h + '<div class="empty"><b>불러오는 중…</b></div>'; f.hidden = true; return; }
  if (!editing()) { m.innerHTML = h + viewHtml(); f.hidden = true; return; }
  if (!S.doc) {
    const pv = S.prev && S.prev.rows && S.prev.rows.length;
    h += `<div class="card empty"><b>${nm} 근무표가 아직 없어요</b>
      <p class="hint" style="text-align:center">${pv ? '지난달 명단과 주휴 요일을 그대로 이어서 만들어요.' : '만든 뒤 「＋ 사람 넣기」로 이름을 넣어 주세요.'}</p>
      <button class="bigbtn" data-new="1" style="width:100%;margin-bottom:8px">📋 ${pv ? '지난달 이어서 만들기' : '빈 근무표 만들기'}</button></div>`;
    m.innerHTML = h; f.hidden = true; return;
  }
  h += stateHtml();
  if (S.role.boss) h += `<div class="pcbar">${P().open ? '' : `<button data-pinchg="1">🔒 반장 비밀번호 ${S.pinSet ? '바꾸기' : '정하기'}</button>`}<button data-view="${isWide() ? 'week' : 'month'}">${isWide() ? '📱 주별(휴대폰) 보기' : '🗓️ 한 달 표로 보기'}</button><span class="sp"></span><button data-undo="1" ${S.undo.length ? '' : 'disabled'}>↶ 되돌리기</button><button data-crewcode="1">🔑 근무자 공통 4자리</button><button data-min="1">하루 최소 인원${minLabel()}</button>${isWide() ? sendBtn() : ''}<button data-shot="1">📷 이미지</button><button data-print="1">🖨 인쇄</button></div>`;
  h += lackHtml();
  h += isWide() ? monthHtml(S.doc) : weekHtml(S.doc);
  if (S.role.boss && P().blank) h += `<button class="add" data-wipe="1" style="max-width:420px;color:#A32638;border-color:#E7B8C1">🧽 ${nm} 칸 모두 비우기 (이름 · 직무는 그대로)</button>`;
  m.innerHTML = h;
  if (S.lk) { const t = document.querySelector('.lk'); if (t) t.scrollIntoView({ block: 'center', inline: 'center' }); }
  f.hidden = isWide(); if (!isWide()) f.innerHTML = footHtml();
}
function stateHtml() {
  const s = S.doc.sent;
  const st = !s ? '<span class="pill w">아직 편성 중 · 근무자에게 안 보임</span>' : s.edited ? `<span class="pill w">완료 뒤 고침 · 근무자에겐 ${esc(hm(s.at))} 완료본이 보임</span>` : `<span class="pill ok">✓ ${esc(s.by)} ${esc(hm(s.at))} 편성 완료</span>`;
  return `<div class="state">${st}${S.doc.updBy ? `<span style="color:var(--muted);font-size:14px">마지막 고침 ${esc(S.doc.updBy)} ${S.doc.upd ? esc(hm(S.doc.upd)) : ''}</span>` : ''}</div>`;
}
function weekHtml(D, ro) {
  const W = C.weeksOf(S.ym), w = W[S.wi] || W[0];
  let h = '<div class="wchips">' + W.map((x, i) => `<button data-wi="${i}" class="${i === S.wi ? 'on' : ''}">${i + 1}주<small>${x.from}~${x.to}일</small></button>`).join('') + '</div>';
  if (ro) h += '';
  else if (!S.role.boss) h += '<div class="acts"><button data-copy="1" style="grid-column:1/-1">📋 지난주 그대로</button></div>';
  else h += '<div class="acts"><button data-copy="1">📋 지난주 그대로</button><button data-undo="1" ' + (S.undo.length ? '' : 'disabled') + '>↶ 되돌리기</button></div>';
  if (!ro) h += `<p class="hint">날짜 칸을 누르면 고르는 카드가 떠요 (${S.part === 'mihwa' ? '근무조 · 주 · 연 · 공 · 대휴 등' : '근무조 · 휴무 · 교육 등'}).</p>`;
  const cells = r => {
    let o = '';
    const lead = (wdOf(S.ym, w.from) + 6) % 7;   // 월=0
    for (let k = 0; k < lead; k++) o += '<div class="d x"></div>';
    for (let d = w.from; d <= w.to; d++) {
      const c = r.v[d - 1], wd = wdOf(S.ym, d);
      o += `<${ro ? 'div' : 'button'} class="d ${wd === 6 ? 'sat' : wd === 0 ? 'sun' : ''} ${isHol(S.ym, d) ? 'hol' : ''} ${cc(c)} ${!ro && S.chg[r.id + '|' + d] ? 'chg' : ''} ${!ro && S.lk === d ? 'lk' : ''}" data-r="${r.id}" data-d="${d}" aria-label="${esc(r.name)} ${d}일 ${esc(c)}"><i>${WD[wd]} ${d}</i><em class="${String(c).includes('+') ? 'm' : ''}">${esc(c)}</em></${ro ? 'div' : 'button'}>`;
    }
    for (let k = lead + (w.to - w.from + 1); k < 7; k++) o += '<div class="d x"></div>';
    return o;
  };
  let lastG = null;
  jobSort(D.rows).forEach(r => {
    if (S.part === 'mihwa' && r.grp !== lastG) { lastG = r.grp; if (r.grp) h += `<p class="hint" style="margin:12px 4px 6px;font-weight:800;color:var(--brand)">${esc(r.grp)}</p>`; }
    const pc = C.personCount(D, r);
    const wk = (() => { let n = 0; for (let d = w.from; d <= w.to; d++) if (C.isWork(S.part, r.v[d - 1])) n++; return n; })();
    h += `<div class="p"><button class="nm" ${ro ? 'disabled' : `data-person="${r.id}"`}>${roleTag(r)}<b>${esc(r.name || '(이름 없음)')}</b><span class="c">이번 주 ${wk}일 · 달 ${pc.work}일</span></button><div class="days">${cells(r)}</div></div>`;
  });
  if (!ro) h += addRowHtml(D);
  return h;
}
// 12/23 소장님 「사람 추가는 있는데 뺄 수가 없네」 → 넣기 옆에 빼기 단추 (전에는 이름을 눌러야만 「명단에서 빼기」가 보였음)
//   사우나는 근무자 누구나 편성을 열 수 있어 남을 잘못 빼지 않게 소장 · 부소장에게만 보임
const canCut = () => !!(S.role && S.role.boss) || !P().open;
const addRowHtml = D => `<div class="addrow"><button class="add" data-add="1">＋ 사람 넣기</button>${canCut() && D.rows.length ? '<button class="add cut" data-cut="1">－ 사람 빼기</button>' : ''}</div>`;
function footHtml() {
  const W = C.weeksOf(S.ym), w = W[S.wi] || W[0], lead = (wdOf(S.ym, w.from) + 6) % 7;
  let c = '<div class="cnt"><span class="lb">출근</span>';
  for (let k = 0; k < lead; k++) c += '<span></span>';
  for (let d = w.from; d <= w.to; d++) c += `<span class="${C.short(S.doc, d) ? 'low' : ''}">${WD[wdOf(S.ym, d)]}<b>${C.dayCount(S.doc, d)}</b></span>`;
  for (let k = lead + (w.to - w.from + 1); k < 7; k++) c += '<span></span>';
  c += '</div>';
  return `<div class="in">${c}<div class="row">${S.role.boss ? '' : `<button data-undo="1" ${S.undo.length ? '' : 'disabled'} aria-label="되돌리기">↶</button>`}${sendBtn()}</div></div>`;
}
function monthHtml(D, ro) {
  const nd = nDays(S.ym), t = todayYmd(), W = C.weeksOf(S.ym);
  const wkOf = d => W.findIndex(x => x.to === d) >= 0;
  const R = P().rest;
  let h = '<div class="board"><table class="g"><thead><tr><th class="nmc">이름</th>';
  for (let d = 1; d <= nd; d++) { const wd = wdOf(S.ym, d); h += `<th class="${wd === 6 ? 'sat' : wd === 0 ? 'sun' : ''} ${isHol(S.ym, d) ? 'hol' : ''} ${t === S.ym + '-' + String(d).padStart(2, '0') ? 'wk' : ''}">${d}<br>${WD[wd]}</th>`; }
  h += '<th>근무</th>' + R.map(k => `<th>${esc(k)}</th>`).join('') + '</tr></thead><tbody>';
  let lastG = null;
  jobSort(D.rows).forEach(r => {
    if (S.part === 'mihwa' && r.grp !== lastG) { lastG = r.grp; if (r.grp) h += `<tr class="gs"><td class="nmc" style="background:var(--tile)">${esc(r.grp)}</td><td colspan="${nd + 1 + R.length}"></td></tr>`; }
    const pc = C.personCount(D, r);
    h += `<tr><td class="nmc" ${ro ? '' : `data-person="${r.id}"`}>${roleTag(r)}${esc(r.name || '(이름 없음)')}</td>`;
    for (let d = 1; d <= nd; d++) { const c = r.v[d - 1]; h += `<td class="c ${String(c).includes('+') ? 'm' : ''} ${cc(c)} ${!ro && S.lk === d ? 'lk' : ''}" ${ro ? '' : `data-r="${r.id}" data-d="${d}"`}>${esc(c)}</td>`; }
    h += `<td class="n">${pc.work}</td>` + R.map(k => `<td class="n">${pc[k] || ''}</td>`).join('') + '</tr>';
  });
  h += '</tbody><tfoot><tr><td class="nmc" style="background:#EEF2F8">출근 인원</td>';
  for (let d = 1; d <= nd; d++) h += `<td class="${C.short(D, d) ? 'low' : ''}">${C.dayCount(D, d)}</td>`;
  h += `<td colspan="${1 + R.length}"></td></tr></tfoot></table></div>`;
  h += `<div class="lg">${R.map(k => `<span><i class="c-${esc(k)}">${esc(k)}</i>${REST_T[k] || '휴무'}</span>`).join('')}${ro ? '' : `<span>칸을 누르면 글자를 골라요 · 이름을 누르면 ${esc(P().gl)} · 할 수 있는 근무조 고치기</span>`}</div>`;
  if (!ro) h += addRowHtml(D);
  return h;
}

// 12/5 소장님: 사우나 직무는 이름 왼쪽 · 직무순(캐셔 → 남탕 → 여탕 → 없음). 완료본을 만든 뒤 직무를 골라도 보기에 바로 보이게 지금 명단의 직무를 씀
function jobSort(rows) {
  const G = P().grps; if (S.part !== 'sauna' || !G.length) return rows;
  const o = g => { const i = G.indexOf(g); return i < 0 ? 99 : i; };
  return rows.map((r, i) => [r, i]).sort((a, b) => o(a[0].grp) - o(b[0].grp) || a[1] - b[1]).map(x => x[0]);
}
// ---------- 📅 보기: 편성 완료본(pub)만 — 근무자 · 하우스키퍼 · 파트장
function viewHtml() {
  if (P().open) return liveViewHtml();
  const pub = S.doc && S.doc.pub;
  if (!pub || !pub.rows || !pub.rows.length) return `<div class="card empty"><b>${(+S.ym.slice(5, 7))}월 ${esc(P().t)} 근무표는 아직 편성 중이에요</b><p class="hint" style="text-align:center">${P().open ? '' : '반장님이 '}「편성 완료」를 누르면 여기에 보여요.</p></div>`;
  const V = { part: S.part, ym: S.ym, rows: jobSort(pub.rows.map(r => { const n = (S.doc.rows || []).find(x => x.id === r.id || (x.name && x.name === r.name)); return n ? Object.assign({}, r, { grp: n.grp || '' }) : r; })), min: S.doc.min, minJ: S.doc.minJ };
  let h = `<div class="state"><span class="pill ok">✓ ${esc(pub.by || '')} ${esc(hm(pub.at))} 편성 완료</span>${S.doc.sent && S.doc.sent.edited ? '<span class="pill w">고치는 중 (완료되면 바뀜)</span>' : ''}</div>`;
  h += shbarHtml();
  h += isWide() ? monthHtml(V, true) : weekHtml(V, true);
  if (!isWide()) { const W = C.weeksOf(S.ym), w = W[S.wi] || W[0]; h += '<div class="card"><div class="cnt" style="margin:0"><span class="lb">출근</span>' + Array.from({ length: (wdOf(S.ym, w.from) + 6) % 7 }, () => '<span></span>').join('') + Array.from({ length: w.to - w.from + 1 }, (_, k) => `<span class="${C.short(V, w.from + k) ? 'low' : ''}">${WD[wdOf(S.ym, w.from + k)]}<b>${C.dayCount(V, w.from + k)}</b></span>`).join('') + '</div></div>'; }
  return h;
}
// 12/5 사우나 보기 = 완료 안 해도 지금까지 적힌 그대로 (실시간)
function liveViewHtml() {
  const D = S.doc;
  if (!D || !D.rows || !D.rows.length) return `<div class="card empty"><b>${(+S.ym.slice(5, 7))}월 ${esc(P().t)} 근무표가 아직 없어요</b><p class="hint" style="text-align:center">「✏️ 편성」에서 자기 칸을 적으면 여기에 바로 보여요.</p></div>`;
  const V = { part: S.part, ym: S.ym, rows: jobSort(D.rows), min: D.min, minJ: D.minJ };
  let h = `<div class="state"><span class="pill live">● 실시간 · 적는 대로 바로 보여요</span>${D.sent && !D.sent.edited ? `<span class="pill ok">✓ ${esc(D.sent.by || '')} ${esc(hm(D.sent.at))} 편성 완료</span>` : ''}${D.updBy ? `<span style="color:var(--muted);font-size:14px">마지막 고침 ${esc(D.updBy)} ${D.upd ? esc(hm(D.upd)) : ''}</span>` : ''}</div>`;
  h += shbarHtml();
  h += isWide() ? monthHtml(V, true) : weekHtml(V, true);
  if (!isWide()) { const W = C.weeksOf(S.ym), w = W[S.wi] || W[0]; h += '<div class="card"><div class="cnt" style="margin:0"><span class="lb">출근</span>' + Array.from({ length: (wdOf(S.ym, w.from) + 6) % 7 }, () => '<span></span>').join('') + Array.from({ length: w.to - w.from + 1 }, (_, k) => `<span class="${C.short(V, w.from + k) ? 'low' : ''}">${WD[wdOf(S.ym, w.from + k)]}<b>${C.dayCount(V, w.from + k)}</b></span>`).join('') + '</div></div>'; }
  return h;
}
async function openEdit() {
  if (S.role && S.role.ro) { S.tab = 'view'; draw(); return; }
  if (S.role.boss || P().open || PIN.passed('cs')) { S.tab = 'edit'; draw(); return; }
  let has = false; try { has = await PIN.exists('cs'); } catch (e) { toast('인터넷을 확인해 주세요'); return; }
  if (!has) { toast('소장님이 아직 반장 비밀번호를 정하지 않았어요'); return; }
  if (await PIN.gate('✏️ ' + P().t + ' 편성', 'cs')) { S.tab = 'edit'; draw(); }
}

// ---------- 📷 이미지 · 🖨 인쇄 (12/5 소장님: 휴대폰 사진첩에 가로 그림으로 · 인쇄 버튼 · 세련되고 정갈하게) — 그리기는 shot.js
//   보기 탭 = 누구나(휴대폰 포함) 버튼 줄, 편성 탭 = 소장 · 부소장 버튼 줄. 그림은 늘 한 달 전체 (주별로 보고 있어도)
const shbarHtml = () => `<div class="shbar">${S.role.boss || innerWidth >= 900 ? `<button data-view="${isWide() ? 'week' : 'month'}">${isWide() ? '📱 주별로 보기' : '🗓️ 한 달 표로 보기'}</button>` : ''}<button data-shot="1" class="pri">📷 이미지로 저장</button><button data-print="1">🖨 인쇄</button></div>`;
function cssColor(cls) {
  const e = document.createElement('span'); e.className = cls; e.style.cssText = 'position:absolute;left:-9999px;border:1px solid transparent'; document.body.appendChild(e);
  const st = getComputedStyle(e), o = { bg: st.backgroundColor, fg: st.color }; e.remove(); return o;
}
function shotDoc() {
  const D = S.doc; if (!D) return null;
  if (editing() || P().open) return D.rows && D.rows.length ? { part: S.part, ym: S.ym, rows: jobSort(D.rows), min: D.min, minJ: D.minJ, at: D.upd, done: D.sent && !D.sent.edited ? D.sent.at : 0 } : null;
  const pub = D.pub; if (!pub || !pub.rows || !pub.rows.length) return null;
  return { part: S.part, ym: S.ym, rows: jobSort(pub.rows.map(r => { const n = (D.rows || []).find(x => x.id === r.id || (x.name && x.name === r.name)); return n ? Object.assign({}, r, { grp: n.grp || '' }) : r; })), min: D.min, minJ: D.minJ, at: pub.at, done: pub.at };
}
function shotCanvas(print) {
  const D = shotDoc(); if (!D) return null;
  const nm = (+S.ym.slice(5, 7)) + '월', memo = {};
  if (S.part === 'mihwa') return SH.drawForm({   // 12/26 소장님: 미화는 이미지 · 인쇄 모두 기존 종이 양식(P/A 스케줄) 그대로
    ym: S.ym, nd: nDays(S.ym), wdOf: d => wdOf(S.ym, d), isHol: d => isHol(S.ym, d), rows: D.rows.filter(r => r.name), count: r => C.counts('mihwa', r),
    stamp: [D.done ? '편성 완료 ' + hm(D.done) : D.at ? hm(D.at) + ' 기준' : '', '출력 ' + hm(Date.now())].filter(Boolean).join('  ·  ')
  }, print ? 0 : 24);
  const colorOf = c => memo[c] || (memo[c] = (() => {
    if (C.isWork(S.part, c) && S.part !== 'sauna') return { bg: '#E9EEF7', fg: '#1D3A6E' };
    const k = cssColor(cc(c)), clear = /rgba\(0, 0, 0, 0\)|transparent/.test(k.bg);
    return { bg: clear ? '#EEF1F5' : k.bg, fg: k.fg, hide: c === '/' };
  })());
  const R = P().rest;
  const legend = (S.part === 'sauna' ? ['A', 'B', 'C'].map(c => [c, c + ' 근무']) : []).concat(R.map(k => [k, REST_T[k] || '휴무']));
  return (print ? SH.drawPage : SH.draw)({
    title: `${S.ym.slice(0, 4)}년 ${nm} ${P().t} 근무표`, sub: `${P().t} · ${D.rows.filter(r => r.name).length}명`,
    stamp: D.done ? '편성 완료 ' + hm(D.done) : D.at ? hm(D.at) + ' 기준' : '',
    ym: S.ym, nd: nDays(S.ym), wdOf: d => wdOf(S.ym, d), isHol: d => isHol(S.ym, d), rows: D.rows,
    groupRows: S.part === 'mihwa', jobTag: S.part === 'sauna', rest: R, restT: REST_T, isWork: c => C.isWork(S.part, c),
    count: d => C.dayCount(D, d), low: d => C.short(D, d), colorOf, jobColor: g => cssColor('job j-' + g),
    legend, foot: '출력 ' + hm(Date.now())
  });
}
async function shotDlg() {
  const cv = shotCanvas(); if (!cv) { toast('저장할 근무표가 아직 없어요'); return; }
  const blob = await SH.toBlob(cv), url = URL.createObjectURL(blob), name = `${P().t}_근무표_${S.ym}.png`;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent), phone = matchMedia('(pointer:coarse)').matches;
  const tip = !phone ? '「저장」을 누르면 그림 파일(PNG)로 받아요.' : ios ? '「사진첩에 저장」 → 아래 창에서 <b>「이미지 저장」</b>을 누르면 사진 앱에 들어가요.' : '「사진첩에 저장」 → <b>「갤러리」</b>(또는 「사진」)를 고르면 사진첩에 들어가요.';
  const box = dlg(`<h3>📷 ${esc(nm2())} ${esc(P().t)} 근무표</h3><p>${tip}${phone ? ' 그림을 꾹 눌러 저장해도 돼요.' : ''}</p>
    <div class="shot"><img src="${url}" alt="${esc(P().t)} 근무표"></div>
    <div class="btns"><button data-x="1">닫기</button><button data-pr="1">🖨 인쇄</button><button data-sv="1" class="pri">📥 ${phone ? '사진첩 저장' : '저장'}</button></div>`);
  box.classList.add('wideDlg');
  box.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.x) { closeDlg(); URL.revokeObjectURL(url); return; }
    if (b.dataset.pr) { closeDlg(); URL.revokeObjectURL(url); printShot(); return; }
    if (b.dataset.sv) { const r = await SH.save(blob, name, P().t + ' 근무표'); if (r === 'download') toast('그림 파일을 받았어요'); }
  };
}
const nm2 = () => S.ym.slice(0, 4) + '년 ' + (+S.ym.slice(5, 7)) + '월';
function printShot() { const cv = shotCanvas(true); if (!cv) { toast('인쇄할 근무표가 아직 없어요'); return; } SH.printImg(cv.toDataURL('image/png')); }

// ---------- 창
function dlg(html) { const m = $('dlg'); m.innerHTML = `<div class="dlg" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; return m.firstChild; }
function closeDlg() { $('dlg').hidden = true; $('dlg').innerHTML = ''; if (S.redraw) { S.redraw = 0; redrawKeep(); } }
$('dlg').addEventListener('click', e => { if (e.target === $('dlg')) closeDlg(); });
// 12/5 소장님: 한 사람이 하루에 근무조 두 가지를 같이 하는 날 → 여러 개 골라 「A+C」 (쉬는 글자는 하나만)
// 이름 옆: 사우나는 직무(캐셔 · 남탕 · 여탕), 미화는 조 제목줄이 있어 이름만
const roleTag = r => (S.part === 'sauna' && r.grp ? `<span class="job j-${esc(r.grp)}">${esc(r.grp)}</span>` : '') + (r.alba ? '<span class="job j-alba">단기</span>' : '');
// 12/5 소장님: 사우나 A · B · C 색 따로 (미화는 그대로)
const cc = c => !c ? 'e' : C.isWork(S.part, c) ? (S.part === 'sauna' ? 'k-' + esc(c) : '') : 'c-' + esc(c);
const REST_T = { 주: '주휴', 연: '연차', 공: '공휴', 대휴: '대체휴무', '/': '휴무' };
function chipsHtml(sel, withRest) {
  const codes = C.KINDS[S.part].codes.filter(c => c && (withRest || C.isWork(S.part, c)) && (withRest || !/^교|교육|퇴사/.test(c)));
  return `<div class="codes">${codes.map(c => `<button data-c="${esc(c)}" class="${cc(c)} ${sel.includes(c) ? 'on' : ''}">${esc(c)}</button>`).join('')}</div>`;
}
// 12/5 소장님: 휴대폰도 칸을 누르면 카드 → 위 = 쉬는 날 · 기타(누르면 바로), 아래 = 근무조(여러 개 → 「넣기」)
// 12/5 소장님: 사우나는 칸을 누르면 근무조가 위, 쉬는 날 · 기타는 맨 아래 (모든 분). 캐셔는 A · B 가 맨 위
const JOB_TOP = { 캐셔: ['A', 'B'] };
function pickHtml(r, cur) {
  const all = C.KINDS[S.part].codes.filter(Boolean), work = all.filter(c => C.isWork(S.part, c) && !/^교|교육/.test(c)), rest = all.filter(c => !work.includes(c));
  const top = S.part === 'sauna' && JOB_TOP[r.grp] ? JOB_TOP[r.grp].filter(c => work.includes(c)) : null;
  const mine = top ? top.concat(C.canDo(r.base).filter(c => work.includes(c) && !top.includes(c))) : C.canDo(r.base).filter(c => work.includes(c)), other = work.filter(c => !mine.includes(c));
  const btn = c => `<button data-c="${esc(c)}" class="${cc(c)} ${cur === c ? 'on' : ''}">${esc(c)}${REST_T[c] ? `<small>${REST_T[c]}</small>` : ''}</button>`;
  const restH = `<p class="pkh">쉬는 날 · 기타</p><div class="codes">${rest.map(btn).join('')}</div>`, otherH = `<p class="pkh">${mine.length ? '다른 근무조' : '근무조'}</p><div class="codes">${other.map(btn).join('')}</div>`;
  return (mine.length ? `<p class="pkh">${esc(r.name)} 님 ${top ? '(' + esc(r.grp) + ') ' : ''}근무조</p><div class="codes mine">${mine.map(btn).join('')}</div>` : '')
    + (S.part === 'sauna' ? otherH + restH : restH + otherH)
    + (P().blank ? `<div class="codes"><button data-c="" data-clr="1" class="e">지우기 (빈칸)</button></div>` : '');
}
// 12/5 소장님: 칸 하나 = 근무 하나 (A 또는 C 중 그날 하는 것). 누르면 바로 들어감
function pickDlg(r, d) {
  const box = dlg(`<h3>${esc(r.name)} · ${(+S.ym.slice(5, 7))}/${d} (${WD[wdOf(S.ym, d)]})</h3><p>누르면 바로 들어가요.</p>
    ${pickHtml(r, r.v[d - 1])}<div class="btns"><button data-x="1">닫기</button></div>`);
  box.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.x) return closeDlg();
    const c = b.dataset.c; if (c == null || (!c && !b.dataset.clr)) return;
    closeDlg(); change(D => { D.rows.find(x => x.id === r.id).v[d - 1] = c; }, false, r.id + '|' + d); S.chg[r.id + '|' + d] = 1; draw();
  };
}
const baseWord = a => !a.length ? '' : a.length === 1 ? '평소 ' + a[0] : '평소 ' + a[0] + ' · 필요하면 ' + a.slice(1).join(' · ');
function personDlg(r) {
  const isNew = !r, P0 = P();
  r = r || { name: '', grp: '', base: P0.base };
  const box = dlg(`<h3>${isNew ? '사람 넣기' : esc(r.name) + ' 고치기'}</h3>
    <label>이름</label><input type="text" id="pName" value="${esc(r.name)}" maxlength="12" autocomplete="off">
    ${P0.grps.length ? `<label>${P0.gl}</label><select id="pGrp"><option value="">(없음)</option>${P0.grps.concat(r.grp && !P0.grps.includes(r.grp) ? [r.grp] : []).map(g => `<option ${g === r.grp ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select>` : ''}
    <label>할 수 있는 근무조 (여러 개 가능 · 처음 고른 것 = 평소 근무)</label><div id="pBase">${chipsHtml(C.canDo(r.base), false)}</div><p id="pBaseNow" style="margin:6px 0 0;font-weight:800;color:var(--ink)">${baseWord(C.canDo(r.base))}</p>
    ${P0.blank ? `<label class="chk"><input type="checkbox" id="pAlba" ${r.alba ? 'checked' : ''}><span><b>단기 근무 · 기본 휴무</b><small>켜면 이 달 빈칸이 모두 휴무(회색)로 깔려요. 출근하는 날만 눌러 근무조를 넣으면 돼요. 이미 적힌 칸은 그대로예요.</small></span></label>` : ''}
    <div class="btns">${isNew ? '' : '<button class="dan" data-del="1">명단에서 빼기</button>'}<button data-x="1">닫기</button><button class="pri" data-ok="1">${isNew ? '넣기' : '저장'}</button></div>`);
  setTimeout(() => { const i = $('pName'); if (i && isNew) i.focus(); }, 50);
  let bsel = String(r.base || P0.base).split('+').filter(Boolean);
  box.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.x) return closeDlg();
    if (b.dataset.c) { bsel = bsel.includes(b.dataset.c) ? bsel.filter(x => x !== b.dataset.c) : bsel.concat(b.dataset.c); $('pBase').innerHTML = chipsHtml(bsel, false); $('pBaseNow').textContent = baseWord(bsel); return; }
    if (b.dataset.del) { if (await askCut([r.id])) closeDlg(); return; }
    if (!b.dataset.ok) return;
    const name = $('pName').value.replace(/\s+/g, ''), grp = $('pGrp') ? $('pGrp').value : '', base = bsel.join('+'), alba = !!($('pAlba') && $('pAlba').checked);
    if (!base && !P0.blank) { toast('할 수 있는 근무조를 하나 이상 골라 주세요'); return; }
    if (!name) { toast('이름을 넣어 주세요'); return; }
    if (S.doc.rows.some(x => x.name === name && x.id !== r.id)) { toast('같은 이름이 이미 있어요'); return; }
    closeDlg();
    change(D => {
      // 12/5 소장님: 사우나 아르바이트(한 달 4~5일 출근)는 빈칸 대신 휴무를 깔고 출근만 표시 — 켜는 순간 이 달 빈칸만 휴무로
      if (isNew) { const nr = C.newRow(S.part, S.ym, { name, grp, base }); if (alba) { nr.alba = true; nr.v = nr.v.map(c => c || C.PARTS[S.part].rest[0]); } D.rows.push(nr); }
      else { const x = D.rows.find(y => y.id === r.id), ob = x.base; x.name = name; x.grp = grp; x.base = base; if (alba && !x.alba) x.v = x.v.map(c => c || C.PARTS[S.part].rest[0]); if (alba) x.alba = true; else delete x.alba; const om = C.mainOf(S.part, ob), nm = C.mainOf(S.part, base); if (om !== nm && !P0.blank) x.v = x.v.map(c => c === om || c === ob ? nm : c); }
      if (P0.grps.length) { const o = g => { const i = P0.grps.indexOf(g); return i < 0 ? 99 : i; }; D.rows.sort((a, b) => o(a.grp) - o(b.grp)); }
    });
  };
}
// 명단에서 빼기: 이 달 근무표에서만 빠짐 (지난달 그대로 · 다음 달은 이 달 명단을 이어받아 저절로 빠짐)
async function askCut(ids) {
  const out = S.doc.rows.filter(x => ids.includes(x.id)); if (!out.length) return false;
  const nm = (+S.ym.slice(5, 7)) + '월', who = out.length === 1 ? (out[0].name || '(이름 없음)') + ' 님을' : out.length + '명을';
  const msg = `${who} ${nm} 명단에서 뺄까요?\n\n${out.length > 1 ? '· ' + out.map(x => x.name || '(이름 없음)').join(', ') + '\n' : ''}· ${nm}에 적힌 근무 · 휴무도 함께 없어져요 (지난달 근무표는 그대로)`
    + `\n· 이 달에 일한 기록을 남기려면 빼지 말고, 그만둔 날 칸부터 「퇴사」를 넣으세요. 다음 달을 새로 만들 때 빠져요`
    + (S.doc.pub && !P().open ? '\n· 근무자 화면에서도 빼려면 「고친 것 다시 완료하기」까지 누르세요' : '')
    + '\n· 잘못 뺐으면 바로 「되돌리기」를 누르세요';
  if (!(await UI.ask(msg, { ok: '빼기', danger: true }))) return false;
  change(D => { D.rows = D.rows.filter(x => !ids.includes(x.id)); });
  toast(who + ' 명단에서 뺐어요');
  return true;
}
function cutDlg() {
  const sel = new Set(), G = P().grps.length > 0;
  const box = dlg(`<h3>사람 빼기</h3><p>뺄 분 이름을 누르고 아래 「빼기」를 누르세요. 여러 명도 돼요.</p>
    <div class="cutl">${jobSort(S.doc.rows).map(r => `<button data-id="${esc(r.id)}" aria-pressed="false"><b>${esc(r.name || '(이름 없음)')}</b>${G && r.grp ? `<small>${esc(r.grp)}</small>` : ''}</button>`).join('')}</div>
    <div class="btns stick"><button data-x="1">닫기</button><button class="cutgo" data-ok="1" disabled>빼기</button></div>`);
  box.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.x) return closeDlg();
    if (b.dataset.id) {
      const id = b.dataset.id, on = !sel.has(id); on ? sel.add(id) : sel.delete(id);
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
      const g = box.querySelector('.cutgo'); g.disabled = !sel.size; g.textContent = sel.size ? sel.size + '명 빼기' : '빼기'; return;
    }
    if (b.dataset.ok && await askCut([...sel])) closeDlg();
  };
}
function sendBtn() {
  const s = S.doc.sent, done = s && !s.edited, L = S.part === 'sauna' ? C.lackDays(S.doc) : [];
  if (L.length) return `<button class="send no" data-send="1">⚠ 인원 부족 ${L.length}일 · 확정 못 해요</button>`;
  return `<button class="send ${done ? 'done' : ''}" data-send="1">${done ? '✓ 편성 완료 (근무자에게 보임)' : s ? '고친 것 다시 완료하기' : '편성 완료 · 근무자에게 보이기'}</button>`;
}
const minLabel = () => { const D = S.doc, J = D.minJ || {}, a = Object.keys(J).filter(k => J[k] > 0).map(k => k + ' ' + J[k]); if (D.min > 0) a.unshift(D.min + '명'); return a.length ? ' ' + a.join(' · ') : ''; };
// 모자란 날 알림 (편성 화면 위) — 누르면 그 날로
function lackHtml() {
  if (!C.hasMin(S.doc)) return '';
  const L = C.lackDays(S.doc);
  if (!L.length) return `<div class="lack ok">✓ 날마다 최소 인원이 다 찼어요${S.part === 'sauna' ? ' · 확정할 수 있어요' : ''}</div>`;
  return `<div class="lack"><b>⚠ 근무 인원이 모자란 날 ${L.length}일</b><div class="ld">${L.slice(0, isWide() ? 12 : 4).map(o => `<button data-lk="${o.d}" class="${S.lk === o.d ? 'on' : ''}">${(+S.ym.slice(5, 7))}/${o.d}(${WD[wdOf(S.ym, o.d)]}) <small>${esc(C.lackWord(o.x))} 부족</small></button>`).join('')}${L.length > (isWide() ? 12 : 4) ? `<button data-send="1">… ${L.length - (isWide() ? 12 : 4)}일 더 보기</button>` : ''}</div></div>`;
}
function goLack(d) { S.lk = d; if (!isWide()) S.wi = C.weekOfDay(S.ym, d); draw(); }
function lackDlg(L) {
  const box = dlg(`<h3>⚠ 근무 인원이 부족해요</h3><p>아래 날은 하루 최소 인원이 안 돼서 <b>확정할 수 없어요</b>. 날짜를 누르면 그 자리로 가요. 다 채우면 확정 버튼이 열려요.</p>
    <div class="ld big">${L.map(o => `<button data-lk="${o.d}">${(+S.ym.slice(5, 7))}/${o.d}(${WD[wdOf(S.ym, o.d)]}) <small>${esc(C.lackWord(o.x))} 부족</small></button>`).join('')}</div>
    <div class="btns"><button data-x="1">닫기</button><button class="pri" data-lk="${L[0].d}">첫 날로 가기</button></div>`);
  box.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) return closeDlg(); if (b.dataset.lk) { closeDlg(); goLack(+b.dataset.lk); } };
}
async function crewCodeDlg() {
  const cur = await CR.getCode();
  const box = dlg(`<h3>🔑 근무자 공통 비밀번호</h3><p>미화 · 사우나 근무자 앱(<b>허브 주소/cs/</b>)에 들어갈 때 쓰는 숫자 4자리예요. ${cur ? `지금: <b style="font-size:20px;letter-spacing:3px">${esc(cur)}</b> · ` : '아직 안 정했어요 · '}바꾸면 모든 근무자 휴대폰이 새 4자리를 다시 물어요.</p>
    <input type="tel" inputmode="numeric" maxlength="4" id="ccIn" placeholder="새 숫자 4자리" style="width:100%;font-size:26px;letter-spacing:10px;text-align:center;padding:12px;border:1.5px solid var(--line);border-radius:12px">
    <div class="btns"><button data-x="1">닫기</button><button class="pri" data-ok="1">저장</button></div>`);
  box.onclick = async e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) return closeDlg(); if (!b.dataset.ok) return;
    const v = $('ccIn').value.replace(/\D/g, ''); if (!/^\d{4}$/.test(v)) { toast('숫자 4자리를 넣어 주세요'); return; }
    try { await CR.setCode(v); closeDlg(); toast('근무자 공통 4자리를 정했어요'); } catch (err) { toast('저장하지 못했어요: ' + (err && (err.code || err.message) || err)); } };
}
function minDlg() {
  const J = S.doc.minJ || {}, G = S.part === 'sauna' ? P().grps : [];
  const box = dlg(`<h3>하루 최소 근무 인원</h3><p>모자란 날은 빨간색으로 알려 드려요.${S.part === 'sauna' ? ' 사우나는 모자라면 <b>확정이 안 돼요</b>.' : ''} 비우면 확인 안 함.</p>
    <label>전체</label><input type="number" id="minN" min="0" max="40" inputmode="numeric" value="${S.doc.min || ''}">
    ${G.map((g, i) => `<label>${esc(g)}</label><input type="number" id="minJ${i}" min="0" max="20" inputmode="numeric" value="${J[g] || ''}">`).join('')}
    <div class="btns"><button data-x="1">닫기</button><button class="pri" data-ok="1">저장</button></div>`);
  const num = id => $(id).value === '' ? null : Math.max(0, Math.round(+$(id).value));
  box.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) return closeDlg(); if (!b.dataset.ok) return;
    const v = num('minN'), mj = {}; G.forEach((g, i) => { const x = num('minJ' + i); if (x) mj[g] = x; });
    closeDlg(); change(D => { D.min = v; if (G.length) D.minJ = mj; }); };
}

// 12/5 소장님: 편성은 앱으로만 (종이 사진 넣기 뺌). 유사시 종이는 허브 📊 결산 → 사우나 · 미화 근태현황 사진 판독으로

// ---------- 누르기
document.addEventListener('click', async e => {
  const t = e.target.closest('button,td'); if (!t || !S.role || t.closest('#dlg')) return;
  const ds = t.dataset;
  if (ds.part) { S.part = ds.part; localStorage.setItem('misched_part', S.part); history.replaceState(null, '', '?p=' + S.part); load(); return; }
  if (ds.tab) { if (ds.tab === 'edit') openEdit(); else { S.tab = 'view'; draw(); } return; }
  if (ds.pinchg) { PIN.change('cs').then(okk => { if (okk) { S.pinSet = true; draw(); } }); return; }
  if (ds.mon) { S.ym = C.shiftYm(S.ym, +ds.mon); load(); return; }
  if (ds.wi) { S.wi = +ds.wi; S.chg = {}; draw(); return; }
  if (ds.mode) { S.mode = ds.mode; draw(); return; }
  if (ds.view) { S.view = ds.view; localStorage.setItem('misched_view', S.view); draw(); return; }
  if (ds.new) { S.doc = C.newMonth(S.part, S.ym, S.prev); S.undo = []; S.dirty = {}; S.dirtyAll = true; save(); draw(); toast(S.doc.rows.length ? '지난달 명단으로 만들었어요' : '빈 근무표를 만들었어요 · 사람을 넣어 주세요'); if (!S.doc.rows.length) personDlg(null); return; }
  if (ds.undo) { undo(); return; }
  if (ds.min) { minDlg(); return; }
  if (ds.crewcode) { crewCodeDlg(); return; }
  if (ds.lk) { goLack(+ds.lk); return; }
  if (ds.print) { printShot(); return; }
  if (ds.shot) { shotDlg(); return; }
  if (ds.add) { personDlg(null); return; }
  if (ds.cut) { cutDlg(); return; }
  // 12/5 소장님: 빈칸 시작 전에 만들어진 사우나 달은 글자가 채워져 있음 → 소장 · 부소장이 직접 비움 (이름 · 직무 · 근무조 · 최소 인원은 그대로, 편성 완료본도 지움)
  if (ds.wipe) {
    const nm = (+S.ym.slice(5, 7)) + '월', n = S.doc.rows.reduce((a, r) => a + r.v.filter(Boolean).length, 0);
    if (!(await UI.ask(`${nm} ${P().t} 근무표의 날짜 칸 ${n}개를 모두 빈칸으로 만들까요?\n\n· 이름 · 직무는 그대로 남아요\n· 「편성 완료」된 것도 지워져, 근무표 보기에는 다시 「편성 중」으로 보여요\n· 바로 뒤라면 「되돌리기」로 살릴 수 있어요`))) return;
    change(D => { D.rows.forEach(r => { r.v = r.v.map(() => ''); }); D.sent = null; D.pub = null; });
    S.chg = {}; toast(nm + ' 칸을 모두 비웠어요'); return;
  }
  if (ds.person) { personDlg(S.doc.rows.find(r => r.id === ds.person)); return; }
  if (ds.copy) {
    let n = 0; change(D => { n = C.copyPrevWeek(D, S.wi, S.prev); }, true);
    if (!n) { S.undo.pop(); toast('지난주와 같아요 (바꿀 칸 없음)'); }
    else { const W = C.weeksOf(S.ym)[S.wi]; S.doc.rows.forEach(r => { for (let d = W.from; d <= W.to; d++) S.chg[r.id + '|' + d] = 1; }); toast('지난주 그대로 ' + n + '칸 바꿨어요'); }
    draw(); return;
  }
  if (ds.send) {
    const L = S.part === 'sauna' ? C.lackDays(S.doc) : [];
    if (L.length) { lackDlg(L); return; }
    const at = Date.now();
    change(D => { D.sent = { at, by: by() }; D.pub = { at, by: by(), rows: clone(D.rows) }; });
    toast('편성 완료 · 근무자 화면에 바로 보여요'); return;
  }
  if (ds.r && ds.d && editing()) {
    const r = S.doc.rows.find(x => x.id === ds.r), d = +ds.d; if (!r) return;
    pickDlg(r, d); return;
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDlg(); });

// ---------- 로그인 (rmsched 와 같은 방식: 이 기기에서 한 번 들어가면 계속)
const login = { who: 0, err: '', busy: false, admin: false };
// 12/5 소장님: 근무자는 계정 없이 공통 4자리 (crew.js) · 관리자는 기존 계정
function drawLogin() {
  if (!login.admin) {
    $('main').innerHTML = `<div class="card login"><h2>🔒 근무자 공통 비밀번호</h2>${CR.codeBoxHtml(login.err, login.busy)}
      <p class="hint" style="margin-top:14px;text-align:center"><button data-admin="1" style="border:0;background:none;color:var(--brand);font-weight:800;text-decoration:underline;font-size:15px">관리자 계정으로 들어가기</button></p></div>`;
    $('foot').hidden = true; $('logout').hidden = true; return;
  }
  $('main').innerHTML = `<div class="card login"><h2>관리자 로그인</h2><div class="seg">${ROLES.map((r, i) => `<button data-who="${i}" class="${login.who === i ? 'on' : ''}">${r.label}</button>`).join('')}</div>
    <input type="password" id="pw" autocomplete="current-password" placeholder="비밀번호">${login.err ? `<p class="err">${esc(login.err)}</p>` : ''}
    <button class="bigbtn" id="doLogin" style="width:100%;border-style:solid;background:var(--navy);color:#fff" ${login.busy ? 'disabled' : ''}>${login.busy ? '확인 중…' : '들어가기'}</button>
    <p class="hint" style="margin-top:12px">하우스키퍼 근무 스케줄과 같은 계정이에요. <button data-admin="0" style="border:0;background:none;color:var(--brand);font-weight:800;text-decoration:underline;padding:0">← 근무자 4자리로</button></p></div>`;
  $('foot').hidden = true; $('logout').hidden = true;
}
$('main').addEventListener('click', e => {
  if (S.role) return;
  const a = e.target.closest('[data-admin]'); if (a) { login.admin = a.dataset.admin === '1'; login.err = ''; drawLogin(); return; }
  const w = e.target.closest('[data-who]'); if (w) { login.who = +w.dataset.who; drawLogin(); }
  if (e.target.id === 'doLogin') doLogin();
  if (e.target.id === 'crewGo') crewGo();
});
$('main').addEventListener('input', e => { if (!S.role && e.target.id === 'crewCode' && e.target.value.replace(/\D/g, '').length === 4) crewGo(); });
$('main').addEventListener('keydown', e => { if (e.target.id === 'pw' && e.key === 'Enter') doLogin(); });
async function crewGo() {
  if (login.busy) return;
  const v = ($('crewCode') || {}).value || ''; login.busy = true; login.err = ''; drawLogin();
  const r = await CR.join(v); login.busy = false;
  if (r === true) { enter(CR.CREW); return; }
  login.err = r === '관리자' ? '이 기기는 관리자 계정으로 들어와 있어요. 새로 고침하면 그대로 열려요.' : r === '인터넷' ? '인터넷 연결을 확인해 주세요.' : '숫자 4자리가 맞지 않아요. 관리자에게 문의해 주세요.'; drawLogin();
}
async function doLogin() {
  const pw = ($('pw') || {}).value || ''; if (!pw) { login.err = '비밀번호를 적어 주세요.'; drawLogin(); return; }
  login.busy = true; login.err = ''; drawLogin();
  try { await DB.signInEmail(ROLES[login.who].email, pw); } catch (e) { login.err = /network|offline/i.test(String(e && (e.code || e.message))) ? '인터넷 연결을 확인해 주세요.' : '비밀번호가 맞지 않아요.'; login.busy = false; drawLogin(); }
  login.busy = false;
}
$('logout').onclick = async () => { if (!(await UI.ask('이 휴대폰에서 나갈까요? 다시 들어오려면 비밀번호가 필요해요.'))) return; await DB.signOut(); };
// 12/5: 근무자 앱(cs/) 안에 겹쳐 열렸으면 ‹ = 겹친 화면 닫기
if (window.parent !== window) document.querySelector('.back').addEventListener('click', e => { e.preventDefault(); try { parent.postMessage('cs-close', location.origin); } catch (er) { location.href = '../cs/'; } });
function enter(role) {
  S.role = role;
  $('logout').hidden = !!role.crew;
  if (role.crew || q.get('from') === 'cs') document.querySelector('.back').href = '../cs/';
  if (!S.view) S.view = innerWidth >= 900 ? (localStorage.getItem('misched_view') || 'month') : 'week';
  if (role.boss) PIN.exists('cs').then(x => { S.pinSet = x; if (S.loaded) draw(); }).catch(() => {});
  if (role.boss && q.get('tab') !== 'view') S.tab = 'edit';
  load();
}
DB.onUser(async u => {
  let role = roleOf(u);
  if (!role && u && u.anon && await CR.isCrew(u)) role = CR.CREW;
  if (u && !u.anon && !role) { login.err = '이 계정은 이 화면을 쓸 수 없어요.'; login.admin = true; }
  if (!role) { S.role = null; drawLogin(); return; }
  enter(role);
});
window.addEventListener('beforeunload', e => { if (S.saveT) { e.preventDefault(); e.returnValue = ''; } });
}
LI.watch();   // 12/6 이모지 → 선 아이콘 (허브와 같은 한 벌)
