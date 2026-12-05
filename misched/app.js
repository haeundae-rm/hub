// hub/misched/app.js — 🧹 미화 · 🧖 사우나 근무 편성 (2026-12-05 소장님 「종이 대신 앱에서 · 휴대폰으로 종이만큼 쉽게」)
// 휴대폰(반장님): 사람마다 한 줄 · 월~일 큰 칸 7개 → 쉬는 날만 톡 (미화 근무→주→연→근무 · 사우나 근무→/→근무)
//   「지난주 그대로」 · 「종이 사진으로 넣기」(허브 결산 사우나 · 미화 근태현황과 같은 AI 판독) · 「소장님께 보내기」
// PC(소장 · 부소장): 같은 자료를 한 달 표로 (종이 P/A 스케줄 · 출근부 모양), 칸 누르면 글자 고르기
// 12/5 소장님: 로그인은 기존 계정(하우스키퍼 · 파트장 · 소장 · 부소장) 그대로 → 「보기」 = 편성 완료된 스케줄(doc.pub)만,
//   「✏️ 편성」 탭 = 반장님 4자리 (pin.js 'cs' → misched/pin, 처음 값 · 바꾸기는 소장 · 부소장). 소장 · 부소장은 4자리 없이 편성
// 저장: misched/{mihwa|sauna}_{YYYY-MM} (편성 중 = rows, 완료본 = pub) · misched/pin — Firestore 규칙 덧붙임 필요
import * as DB from '../../rm/app/store.js';
import * as PIN from '../pin.js?v=2026.12.05-8';
import * as C from './core.js?v=2026.12.05-2';
{
const $ = id => document.getElementById(id);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = o => o == null ? null : JSON.parse(JSON.stringify(o));
const seoulNow = () => new Date(Date.now() + 9 * 3600e3);
const todayYmd = () => seoulNow().toISOString().slice(0, 10);
const toast = m => { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2600); };
const hm = t => { const d = new Date(t + 9 * 3600e3).toISOString(); return (+d.slice(5, 7)) + '/' + (+d.slice(8, 10)) + ' ' + d.slice(11, 16); };
const { PARTS, WD, nDays, wdOf, isHol } = C;

const ROLES = [   // 하우스키퍼 근무 스케줄 보기(sched/view)와 같은 계정 · 같은 순서
  { label: '하우스키퍼', email: 'unieshaeundae+hk@gmail.com', uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2' },
  { label: '파트장', email: 'unieshaeundae+insp@gmail.com', uid: '4sVIUKcXtYg28Lm7Qw41UqI6hRX2' },
  { label: '소장', email: 'unieshaeundae+admin@gmail.com', uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', boss: true },
  { label: '부소장', email: 'unieshaeundae+sub@gmail.com', uid: 'Fz4T5ZzIxShOdVkNpF9gzMmOLED2', boss: true }
];
const roleOf = u => (!u || u.anon) ? null : ROLES.find(r => (r.uid && r.uid === u.uid) || r.email === u.email) || null;

const q = new URLSearchParams(location.search);
const S = {
  role: null, part: PARTS[q.get('p')] ? q.get('p') : (localStorage.getItem('misched_part') || 'mihwa'),
  ym: todayYmd().slice(0, 7), wi: 0, doc: null, prev: null, loaded: false,
  mode: 'rest', view: '', undo: [], chg: {}, saveT: 0, tab: 'view'
};
if (!PARTS[S.part]) S.part = 'mihwa';
const P = () => PARTS[S.part];
const docPath = (part, ym) => 'misched/' + part + '_' + ym;
const isWide = () => S.view === 'month';
const editing = () => S.tab === 'edit';
const by = () => editing() && !S.role.boss ? '반장' : S.role.label;   // 4자리로 들어온 편성 = 반장

// ---------- 불러오기 · 저장
async function load() {
  S.loaded = false; draw();
  try {
    S.doc = clone(await DB.get(docPath(S.part, S.ym)));
    S.prev = clone(await DB.get(docPath(S.part, C.shiftYm(S.ym, -1))));
  } catch (e) { S.doc = null; S.prev = null; toast('불러오지 못했어요: ' + (e && (e.code || e.message) || e)); }
  if (S.doc && S.doc.rows) S.doc.rows.forEach(r => { const nd = nDays(S.ym); r.v = Array.from({ length: nd }, (_, i) => r.v[i] || ''); });
  S.undo = []; S.chg = {}; S.loaded = true;
  const t = todayYmd();
  S.wi = t.slice(0, 7) === S.ym ? C.weekOfDay(S.ym, +t.slice(8)) : 0;
  draw();
}
function setSave(t) { $('saveSt').textContent = t; }
function save() {
  clearTimeout(S.saveT); setSave('저장 대기…');
  S.saveT = setTimeout(async () => {
    S.saveT = 0;
    const d = clone(S.doc); d.upd = Date.now(); d.updBy = by();
    try { await DB.set(docPath(d.part, d.ym), d); setSave('저장됨 ' + hm(Date.now()).slice(-5)); }
    catch (e) { setSave('저장 실패'); toast('저장하지 못했어요: ' + (e && (e.code || e.message) || e)); }
  }, 600);
}
function change(fn, quiet) {
  S.undo.push(JSON.stringify(S.doc)); if (S.undo.length > 40) S.undo.shift();
  const was = S.doc.sent && S.doc.sent.at;
  fn(S.doc);
  if (was && S.doc.sent && S.doc.sent.at === was && !S.doc.sent.edited) S.doc.sent.edited = true;   // 보낸 뒤 고침
  save(); if (!quiet) draw();
}
function undo() { if (!S.undo.length) return; S.doc = JSON.parse(S.undo.pop()); save(); draw(); toast('되돌렸어요'); }

// ---------- 그리기
function draw() {
  const m = $('main'), f = $('foot');
  document.body.classList.toggle('wide', isWide());
  $('ttl').innerHTML = esc(P().ic + ' ' + P().t + ' 스케줄') + '<small>' + (S.role ? esc(by()) + ' · ' : '') + (!editing() ? '편성 완료된 근무표' : isWide() ? '한 달 표' : '쉬는 날만 누르세요') + '</small>';
  if (!S.role) { f.hidden = true; return; }
  let h = '<div class="seg">' + Object.keys(PARTS).map(k => `<button data-part="${k}" class="${k === S.part ? 'on' : ''}">${PARTS[k].ic} ${PARTS[k].t}</button>`).join('') + '</div>';
  h += `<div class="seg tabs2"><button data-tab="view" class="${!editing() ? 'on' : ''}">📅 근무표 보기</button><button data-tab="edit" class="${editing() ? 'on' : ''}">✏️ 편성${S.role.boss ? '' : ' 🔒'}</button></div>`;
  const nm = (+S.ym.slice(5, 7)) + '월';
  h += `<div class="mbar"><button data-mon="-1" aria-label="지난달">‹</button><div class="t">${S.ym.slice(0, 4)}년 ${nm}<small>${P().t} 근무표</small></div><button data-mon="1" aria-label="다음달">›</button></div>`;
  if (!S.loaded) { m.innerHTML = h + '<div class="empty"><b>불러오는 중…</b></div>'; f.hidden = true; return; }
  if (!editing()) { m.innerHTML = h + viewHtml(); f.hidden = true; return; }
  if (!S.doc) {
    const pv = S.prev && S.prev.rows && S.prev.rows.length;
    h += `<div class="card empty"><b>${nm} 근무표가 아직 없어요</b>
      <p class="hint" style="text-align:center">${pv ? '지난달 명단과 주휴 요일을 그대로 이어서 만들어요.' : '사람 이름을 넣거나 종이 사진으로 시작하세요.'}</p>
      <button class="bigbtn" data-new="1" style="width:100%;margin-bottom:8px">📋 ${pv ? '지난달 이어서 만들기' : '빈 근무표 만들기'}</button>
      <button class="bigbtn" data-photo="1" style="width:100%">📷 종이 사진으로 만들기</button></div>`;
    m.innerHTML = h; f.hidden = true; return;
  }
  h += stateHtml();
  if (S.role.boss) h += `<div class="pcbar"><button data-pinchg="1">🔒 반장 비밀번호 ${S.pinSet ? '바꾸기' : '정하기'}</button><button data-view="${isWide() ? 'week' : 'month'}">${isWide() ? '📱 주별(휴대폰) 보기' : '🗓️ 한 달 표로 보기'}</button><button data-photo="1">📷 종이 사진으로 넣기</button><span class="sp"></span><button data-undo="1" ${S.undo.length ? '' : 'disabled'}>↶ 되돌리기</button><button data-min="1">하루 최소 인원${S.doc.min ? ' ' + S.doc.min + '명' : ''}</button><button data-print="1">🖨 인쇄</button></div>`;
  h += isWide() ? monthHtml(S.doc) : weekHtml(S.doc);
  m.innerHTML = h;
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
  else if (!S.role.boss) h += '<div class="acts"><button data-copy="1">📋 지난주 그대로</button><button data-photo="1">📷 종이 사진으로</button></div>';
  else h += '<div class="acts"><button data-copy="1">📋 지난주 그대로</button><button data-undo="1" ' + (S.undo.length ? '' : 'disabled') + '>↶ 되돌리기</button></div>';
  if (!ro) h += `<div class="mode"><button data-mode="rest" class="${S.mode === 'rest' ? 'on' : ''}">쉬는 날 넣기</button><button data-mode="pick" class="${S.mode === 'pick' ? 'on' : ''}">다른 글자 고르기</button></div>`;
  if (!ro) h += S.mode === 'rest'
    ? `<p class="hint">쉬는 날만 누르세요. ${S.part === 'mihwa' ? '한 번 = <b class="r">주</b>(주휴) · 두 번 = <b class="y">연</b>(연차) · 세 번 = 다시 근무' : '한 번 = <b class="r">/</b>(휴무) · 두 번 = 다시 근무'}</p>`
    : '<p class="hint">칸을 누르면 글자를 고를 수 있어요 (근무조 · 공휴 · 대휴 · 병가 · 교육 등).</p>';
  const cells = r => {
    let o = '';
    const lead = (wdOf(S.ym, w.from) + 6) % 7;   // 월=0
    for (let k = 0; k < lead; k++) o += '<div class="d x"></div>';
    for (let d = w.from; d <= w.to; d++) {
      const c = r.v[d - 1], wd = wdOf(S.ym, d);
      o += `<${ro ? 'div' : 'button'} class="d ${wd === 6 ? 'sat' : wd === 0 ? 'sun' : ''} ${isHol(S.ym, d) ? 'hol' : ''} ${C.isWork(S.part, c) ? '' : 'c-' + esc(c)} ${!ro && S.chg[r.id + '|' + d] ? 'chg' : ''}" data-r="${r.id}" data-d="${d}" aria-label="${esc(r.name)} ${d}일 ${esc(c)}"><i>${WD[wd]} ${d}</i><em>${esc(c)}</em></${ro ? 'div' : 'button'}>`;
    }
    for (let k = lead + (w.to - w.from + 1); k < 7; k++) o += '<div class="d x"></div>';
    return o;
  };
  let lastG = null;
  D.rows.forEach(r => {
    if (S.part === 'mihwa' && r.grp !== lastG) { lastG = r.grp; if (r.grp) h += `<p class="hint" style="margin:12px 4px 6px;font-weight:800;color:var(--brand)">${esc(r.grp)}</p>`; }
    const pc = C.personCount(D, r);
    const wk = (() => { let n = 0; for (let d = w.from; d <= w.to; d++) if (C.isWork(S.part, r.v[d - 1])) n++; return n; })();
    h += `<div class="p"><button class="nm" ${ro ? 'disabled' : `data-person="${r.id}"`}><b>${esc(r.name || '(이름 없음)')}</b><span class="bs">${esc(r.base)}</span><span class="c">이번 주 ${wk}일 · 달 ${pc.work}일</span></button><div class="days">${cells(r)}</div></div>`;
  });
  if (!ro) h += '<button class="add" data-add="1">＋ 사람 넣기</button>';
  return h;
}
function footHtml() {
  const W = C.weeksOf(S.ym), w = W[S.wi] || W[0], lead = (wdOf(S.ym, w.from) + 6) % 7;
  let c = '<div class="cnt"><span class="lb">출근</span>';
  for (let k = 0; k < lead; k++) c += '<span></span>';
  for (let d = w.from; d <= w.to; d++) c += `<span class="${C.short(S.doc, d) ? 'low' : ''}">${WD[wdOf(S.ym, d)]}<b>${C.dayCount(S.doc, d)}</b></span>`;
  for (let k = lead + (w.to - w.from + 1); k < 7; k++) c += '<span></span>';
  c += '</div>';
  const s = S.doc.sent, done = s && !s.edited;
  return `<div class="in">${c}<div class="row">${S.role.boss ? '' : `<button data-undo="1" ${S.undo.length ? '' : 'disabled'} aria-label="되돌리기">↶</button>`}<button class="send ${done ? 'done' : ''}" data-send="1">${done ? '✓ 편성 완료 (근무자에게 보임)' : s ? '고친 것 다시 완료하기' : '편성 완료 · 근무자에게 보이기'}</button></div></div>`;
}
function monthHtml(D, ro) {
  const nd = nDays(S.ym), t = todayYmd(), W = C.weeksOf(S.ym);
  const wkOf = d => W.findIndex(x => x.to === d) >= 0;
  const R = P().rest;
  let h = '<div class="board"><table class="g"><thead><tr><th class="nmc">이름</th>';
  for (let d = 1; d <= nd; d++) { const wd = wdOf(S.ym, d); h += `<th class="${wd === 6 ? 'sat' : wd === 0 ? 'sun' : ''} ${isHol(S.ym, d) ? 'hol' : ''} ${t === S.ym + '-' + String(d).padStart(2, '0') ? 'wk' : ''}">${d}<br>${WD[wd]}</th>`; }
  h += '<th>근무</th>' + R.map(k => `<th>${esc(k)}</th>`).join('') + '</tr></thead><tbody>';
  let lastG = null;
  D.rows.forEach(r => {
    if (S.part === 'mihwa' && r.grp !== lastG) { lastG = r.grp; if (r.grp) h += `<tr class="gs"><td class="nmc" style="background:var(--tile)">${esc(r.grp)}</td><td colspan="${nd + 1 + R.length}"></td></tr>`; }
    const pc = C.personCount(D, r);
    h += `<tr><td class="nmc" ${ro ? '' : `data-person="${r.id}"`}>${esc(r.name || '(이름 없음)')}<small>${esc(r.base)}</small></td>`;
    for (let d = 1; d <= nd; d++) { const c = r.v[d - 1]; h += `<td class="c ${C.isWork(S.part, c) ? '' : 'c-' + esc(c)}" ${ro ? '' : `data-r="${r.id}" data-d="${d}"`}>${esc(c)}</td>`; }
    h += `<td class="n">${pc.work}</td>` + R.map(k => `<td class="n">${pc[k] || ''}</td>`).join('') + '</tr>';
  });
  h += '</tbody><tfoot><tr><td class="nmc" style="background:#EEF2F8">출근 인원</td>';
  for (let d = 1; d <= nd; d++) h += `<td class="${C.short(D, d) ? 'low' : ''}">${C.dayCount(D, d)}</td>`;
  h += `<td colspan="${1 + R.length}"></td></tr></tfoot></table></div>`;
  h += `<div class="lg">${R.map(k => `<span><i class="c-${esc(k)}">${esc(k)}</i>${k === '주' ? '주휴' : k === '연' ? '연차' : '휴무'}</span>`).join('')}${ro ? '' : '<span>칸을 누르면 글자를 골라요 · 이름을 누르면 조 · 기본 근무 고치기</span>'}</div>`;
  if (!ro) h += '<button class="add" data-add="1" style="max-width:320px">＋ 사람 넣기</button>';
  return h;
}

// ---------- 📅 보기: 편성 완료본(pub)만 — 근무자 · 하우스키퍼 · 파트장
function viewHtml() {
  const pub = S.doc && S.doc.pub;
  if (!pub || !pub.rows || !pub.rows.length) return `<div class="card empty"><b>${(+S.ym.slice(5, 7))}월 ${esc(P().t)} 근무표는 아직 편성 중이에요</b><p class="hint" style="text-align:center">반장님이 「편성 완료」를 누르면 여기에 보여요.</p></div>`;
  const V = { part: S.part, ym: S.ym, rows: pub.rows, min: S.doc.min };
  let h = `<div class="state"><span class="pill ok">✓ ${esc(pub.by || '')} ${esc(hm(pub.at))} 편성 완료</span>${S.doc.sent && S.doc.sent.edited ? '<span class="pill w">반장님이 고치는 중 (완료되면 바뀜)</span>' : ''}</div>`;
  if (S.role.boss || innerWidth >= 900) h += `<div class="pcbar"><button data-view="${isWide() ? 'week' : 'month'}">${isWide() ? '📱 주별로 보기' : '🗓️ 한 달 표로 보기'}</button><span class="sp"></span><button data-print="1">🖨 인쇄</button></div>`;
  h += isWide() ? monthHtml(V, true) : weekHtml(V, true);
  if (!isWide()) { const W = C.weeksOf(S.ym), w = W[S.wi] || W[0]; h += '<div class="card"><div class="cnt" style="margin:0"><span class="lb">출근</span>' + Array.from({ length: (wdOf(S.ym, w.from) + 6) % 7 }, () => '<span></span>').join('') + Array.from({ length: w.to - w.from + 1 }, (_, k) => `<span class="${C.short(V, w.from + k) ? 'low' : ''}">${WD[wdOf(S.ym, w.from + k)]}<b>${C.dayCount(V, w.from + k)}</b></span>`).join('') + '</div></div>'; }
  return h;
}
async function openEdit() {
  if (S.role.boss || PIN.passed('cs')) { S.tab = 'edit'; draw(); return; }
  let has = false; try { has = await PIN.exists('cs'); } catch (e) { toast('인터넷을 확인해 주세요'); return; }
  if (!has) { toast('소장님이 아직 반장 비밀번호를 정하지 않았어요'); return; }
  if (await PIN.gate('✏️ ' + P().t + ' 편성', 'cs')) { S.tab = 'edit'; draw(); }
}

// ---------- 창
function dlg(html) { const m = $('dlg'); m.innerHTML = `<div class="dlg" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; return m.firstChild; }
function closeDlg() { $('dlg').hidden = true; $('dlg').innerHTML = ''; }
$('dlg').addEventListener('click', e => { if (e.target === $('dlg')) closeDlg(); });
function pickDlg(r, d) {
  const cur = r.v[d - 1], codes = C.KINDS[S.part].codes.filter(Boolean);
  const box = dlg(`<h3>${esc(r.name)} · ${(+S.ym.slice(5, 7))}/${d} (${WD[wdOf(S.ym, d)]})</h3><p>글자를 고르세요</p>
    <div class="codes">${codes.map(c => `<button data-c="${esc(c)}" class="${C.isWork(S.part, c) ? '' : 'c-' + esc(c)} ${c === cur ? 'on' : ''}">${esc(c)}</button>`).join('')}</div>
    <div class="btns"><button data-x="1">닫기</button></div>`);
  box.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.x) return closeDlg();
    const c = b.dataset.c; closeDlg();
    change(D => { D.rows.find(x => x.id === r.id).v[d - 1] = c; }); S.chg[r.id + '|' + d] = 1; draw();
  };
}
function personDlg(r) {
  const isNew = !r, P0 = P();
  r = r || { name: '', grp: '', base: P0.base };
  const box = dlg(`<h3>${isNew ? '사람 넣기' : esc(r.name) + ' 고치기'}</h3>
    <label>이름</label><input type="text" id="pName" value="${esc(r.name)}" maxlength="12" autocomplete="off">
    ${P0.grps.length ? `<label>조</label><select id="pGrp"><option value="">(없음)</option>${P0.grps.concat(r.grp && !P0.grps.includes(r.grp) ? [r.grp] : []).map(g => `<option ${g === r.grp ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select>` : ''}
    <label>기본 근무조 (쉬지 않는 날 글자)</label><select id="pBase">${C.workCodes(S.part).map(c => `<option ${c === r.base ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
    <div class="btns">${isNew ? '' : '<button class="dan" data-del="1">명단에서 빼기</button>'}<button data-x="1">닫기</button><button class="pri" data-ok="1">${isNew ? '넣기' : '저장'}</button></div>`);
  setTimeout(() => { const i = $('pName'); if (i && isNew) i.focus(); }, 50);
  box.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.x) return closeDlg();
    if (b.dataset.del) { if (!confirm(r.name + ' 님을 이 달 명단에서 뺄까요?')) return; closeDlg(); change(D => { D.rows = D.rows.filter(x => x.id !== r.id); }); return; }
    if (!b.dataset.ok) return;
    const name = $('pName').value.replace(/\s+/g, ''), grp = $('pGrp') ? $('pGrp').value : '', base = $('pBase').value;
    if (!name) { toast('이름을 넣어 주세요'); return; }
    if (S.doc.rows.some(x => x.name === name && x.id !== r.id)) { toast('같은 이름이 이미 있어요'); return; }
    closeDlg();
    change(D => {
      if (isNew) { D.rows.push(C.newRow(S.part, S.ym, { name, grp, base })); }
      else { const x = D.rows.find(y => y.id === r.id), ob = x.base; x.name = name; x.grp = grp; x.base = base; if (ob !== base) x.v = x.v.map(c => c === ob ? base : c); }
      if (P0.grps.length) { const o = g => { const i = P0.grps.indexOf(g); return i < 0 ? 99 : i; }; D.rows.sort((a, b) => o(a.grp) - o(b.grp)); }
    });
  };
}
function minDlg() {
  const box = dlg(`<h3>하루 최소 출근 인원</h3><p>이보다 적은 날은 빨간색으로 알려 드려요. 비우면 알림 없음.</p>
    <input type="number" id="minN" min="0" max="40" inputmode="numeric" value="${S.doc.min || ''}"><div class="btns"><button data-x="1">닫기</button><button class="pri" data-ok="1">저장</button></div>`);
  box.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) return closeDlg();
    const v = $('minN').value === '' ? null : Math.max(0, Math.round(+$('minN').value)); closeDlg(); change(D => { D.min = v; }); };
}

// ---------- 📷 종이 사진 → AI 판독 (허브 결산 근태현황과 같은 글자 · 같은 프롬프트)
const FB = 'https://www.gstatic.com/firebasejs/12.19.0/', MODELS = ['gemini-3.5-flash', 'gemini-2.5-flash'], SITE_KEY = '6LfI2yAuAAAAAEj0vYWJZS1XP7bhatqp7XudI08E';
let modelP = null;
async function getModel(cfg, name) {
  const [A, AI, AC] = await Promise.all([import(FB + 'firebase-app.js'), import(FB + 'firebase-ai.js'), import(FB + 'firebase-app-check.js')]);
  const app = A.getApp(), key = cfg.siteKey || SITE_KEY;
  if (key && !window.__inspAppCheck) { const Pv = cfg.acType === 'v3' ? AC.ReCaptchaV3Provider : AC.ReCaptchaEnterpriseProvider; try { AC.initializeAppCheck(app, { provider: new Pv(key), isTokenAutoRefreshEnabled: true }); } catch (e) { console.warn('App Check', e); } window.__inspAppCheck = 1; }
  const ai = AI.getAI(app, { backend: cfg.backend === 'dev' ? new AI.GoogleAIBackend() : new AI.VertexAIBackend(cfg.location || 'global') });
  return AI.getGenerativeModel(ai, { model: name, generationConfig: { responseMimeType: 'application/json', temperature: 0 } });
}
async function callAI(b64, text) {
  if (window.__fakeAI) return window.__fakeAI(b64, text);
  let cfg = {}; try { cfg = (await DB.get('meta/insp_ai')) || {}; } catch (e) {}   // 반장 계정은 못 읽음 → 기본값
  let err = null;
  for (const n of cfg.handModel ? [cfg.handModel] : cfg.model ? [cfg.model] : MODELS) {
    try {
      if (!modelP || modelP.name !== n) modelP = { name: n, m: getModel(cfg, n) };
      const r = await (await modelP.m).generateContent([text, { inlineData: { data: b64, mimeType: 'image/jpeg' } }]);
      return JSON.parse(String(r.response.text()).replace(/^```(json)?|```$/g, '').trim());
    } catch (e) { err = e; modelP = null; if (!/not found|404|unsupported|is not supported|requires the Firebase AI API/i.test(String(e && e.message))) break; }
  }
  throw err;
}
async function toJpegB64(file, edge = 2400) {
  let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { throw new Error('사진을 못 읽었어요. 휴대폰 카메라로 다시 찍어 주세요.'); }
  const s = Math.min(1, edge / Math.max(bmp.width, bmp.height)), cv = document.createElement('canvas');
  cv.width = Math.round(bmp.width * s); cv.height = Math.round(bmp.height * s); cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
  const u = cv.toDataURL('image/jpeg', 0.88); return u.slice(u.indexOf(',') + 1);
}
function photoDlg() {
  const box = dlg(`<h3>📷 종이 사진으로 넣기</h3>
    <p>${esc((+S.ym.slice(5, 7)) + '월 ' + P().t)} 근무표 종이를 반듯하게 놓고 한 장에 다 나오게 찍어 주세요. 읽는 데 30초 ~ 1분 걸려요.</p>
    <div class="btns" style="margin-top:0"><button class="pri" data-pick="1">📷 사진 찍기 · 고르기</button></div>
    <p id="phSt" style="margin:12px 0 0"></p><div class="btns"><button data-x="1">닫기</button></div>`);
  box.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) return closeDlg(); if (b.dataset.pick) { $('picIn').value = ''; $('picIn').click(); } };
}
$('picIn').addEventListener('change', async e => {
  const f = e.target.files && e.target.files[0]; if (!f) return;
  const st = $('phSt'); if (st) st.textContent = '읽는 중이에요… 화면을 닫지 마세요.';
  let j; try { j = await callAI(await toJpegB64(f), C.prompt1(S.part, S.ym, 1)); }
  catch (err) { if (st) st.textContent = '읽지 못했어요: ' + (err && (err.message || err.code) || err); return; }
  const D = S.doc ? clone(S.doc) : C.emptyDoc(S.part, S.ym);
  const res = C.applyPhoto(D, j);
  if (!res.changed && !res.added.length) { if (st) st.textContent = '표를 찾지 못했어요. 종이 전체가 보이게 다시 찍어 주세요.'; return; }
  const box = dlg(`<h3>이렇게 읽었어요 — 맞나요?</h3>
    <p>${res.added.length ? '새 이름 ' + res.added.length + '명 · ' : ''}바뀐 칸 ${res.changed}개${res.unsure ? ' · <b style="color:#92400E">흐린 칸 ' + res.unsure + '개는 꼭 확인해 주세요</b>' : ''}</p>
    <div style="overflow:auto;max-height:46vh"><table><tr><th style="text-align:left">이름</th><th>근무</th>${P().rest.map(k => `<th>${esc(k)}</th>`).join('')}</tr>
    ${D.rows.map(r => { const pc = C.personCount(D, r); return `<tr><td style="text-align:left;font-weight:800">${esc(r.name)}${res.added.includes(r.name) ? ' <small style="color:var(--ok)">새</small>' : ''}</td><td>${pc.work}</td>${P().rest.map(k => `<td>${pc[k] || ''}</td>`).join('')}</tr>`; }).join('')}</table></div>
    ${res.notes.length ? `<p style="margin-top:10px">종이 메모: ${res.notes.map(esc).join(' · ')}</p>` : ''}
    <div class="btns"><button data-x="1">넣지 않기</button><button class="pri" data-ok="1">맞아요, 넣기</button></div>`);
  box.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; closeDlg(); if (!b.dataset.ok) return;
    if (!S.doc) { S.doc = D; S.undo = []; save(); draw(); } else change(() => { S.doc = D; });
    toast('넣었어요 · 칸을 한 번 확인해 주세요'); };
});

// ---------- 누르기
document.addEventListener('click', e => {
  const t = e.target.closest('button,td'); if (!t || !S.role || t.closest('#dlg')) return;
  const ds = t.dataset;
  if (ds.part) { S.part = ds.part; localStorage.setItem('misched_part', S.part); history.replaceState(null, '', '?p=' + S.part); load(); return; }
  if (ds.tab) { if (ds.tab === 'edit') openEdit(); else { S.tab = 'view'; draw(); } return; }
  if (ds.pinchg) { PIN.change('cs').then(okk => { if (okk) { S.pinSet = true; draw(); } }); return; }
  if (ds.mon) { S.ym = C.shiftYm(S.ym, +ds.mon); load(); return; }
  if (ds.wi) { S.wi = +ds.wi; S.chg = {}; draw(); return; }
  if (ds.mode) { S.mode = ds.mode; draw(); return; }
  if (ds.view) { S.view = ds.view; localStorage.setItem('misched_view', S.view); draw(); return; }
  if (ds.new) { S.doc = C.newMonth(S.part, S.ym, S.prev); S.undo = []; save(); draw(); toast(S.doc.rows.length ? '지난달 명단으로 만들었어요' : '빈 근무표를 만들었어요 · 사람을 넣어 주세요'); if (!S.doc.rows.length) personDlg(null); return; }
  if (ds.photo) { photoDlg(); return; }
  if (ds.undo) { undo(); return; }
  if (ds.min) { minDlg(); return; }
  if (ds.print) { print(); return; }
  if (ds.add) { personDlg(null); return; }
  if (ds.person) { personDlg(S.doc.rows.find(r => r.id === ds.person)); return; }
  if (ds.copy) {
    let n = 0; change(D => { n = C.copyPrevWeek(D, S.wi, S.prev); }, true);
    if (!n) { S.undo.pop(); toast('지난주와 같아요 (바꿀 칸 없음)'); }
    else { const W = C.weeksOf(S.ym)[S.wi]; S.doc.rows.forEach(r => { for (let d = W.from; d <= W.to; d++) S.chg[r.id + '|' + d] = 1; }); toast('지난주 그대로 ' + n + '칸 바꿨어요'); }
    draw(); return;
  }
  if (ds.send) {
    const at = Date.now();
    change(D => { D.sent = { at, by: by() }; D.pub = { at, by: by(), rows: clone(D.rows) }; });
    toast('편성 완료 · 근무자 화면에 바로 보여요'); return;
  }
  if (ds.r && ds.d && editing()) {
    const r = S.doc.rows.find(x => x.id === ds.r), d = +ds.d; if (!r) return;
    if (S.mode === 'pick' || isWide()) { pickDlg(r, d); return; }
    const nx = C.cycle(S.part, r.base, r.v[d - 1]);
    change(D => { D.rows.find(x => x.id === r.id).v[d - 1] = nx; }, true); S.chg[r.id + '|' + d] = 1; draw();
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDlg(); });

// ---------- 로그인 (rmsched 와 같은 방식: 이 기기에서 한 번 들어가면 계속)
const login = { who: 0, err: '', busy: false };
function drawLogin() {
  $('main').innerHTML = `<div class="card login"><h2>로그인</h2><div class="seg">${ROLES.map((r, i) => `<button data-who="${i}" class="${login.who === i ? 'on' : ''}">${r.label}</button>`).join('')}</div>
    <input type="password" id="pw" autocomplete="current-password" placeholder="비밀번호">${login.err ? `<p class="err">${esc(login.err)}</p>` : ''}
    <button class="bigbtn" id="doLogin" style="width:100%;border-style:solid;background:var(--navy);color:#fff" ${login.busy ? 'disabled' : ''}>${login.busy ? '확인 중…' : '들어가기'}</button>
    <p class="hint" style="margin-top:12px">하우스키퍼 근무 스케줄과 같은 계정이에요. 한 번 들어가면 이 휴대폰에서는 다시 묻지 않아요.</p></div>`;
  $('foot').hidden = true; $('logout').hidden = true;
}
$('main').addEventListener('click', e => { const w = e.target.closest('[data-who]'); if (w && !S.role) { login.who = +w.dataset.who; drawLogin(); } if (e.target.id === 'doLogin') doLogin(); });
$('main').addEventListener('keydown', e => { if (e.target.id === 'pw' && e.key === 'Enter') doLogin(); });
async function doLogin() {
  const pw = ($('pw') || {}).value || ''; if (!pw) { login.err = '비밀번호를 적어 주세요.'; drawLogin(); return; }
  login.busy = true; login.err = ''; drawLogin();
  try { await DB.signInEmail(ROLES[login.who].email, pw); } catch (e) { login.err = /network|offline/i.test(String(e && (e.code || e.message))) ? '인터넷 연결을 확인해 주세요.' : '비밀번호가 맞지 않아요.'; login.busy = false; drawLogin(); }
  login.busy = false;
}
$('logout').onclick = async () => { if (!confirm('이 휴대폰에서 나갈까요? 다시 들어오려면 비밀번호가 필요해요.')) return; await DB.signOut(); };
DB.onUser(u => {
  const role = roleOf(u);
  if (u && !u.anon && !role) login.err = '이 계정은 이 화면을 쓸 수 없어요.';
  S.role = role;
  if (!role) { drawLogin(); return; }
  $('logout').hidden = false;
  if (!S.view) S.view = innerWidth >= 900 ? (localStorage.getItem('misched_view') || 'month') : 'week';
  if (role.boss) PIN.exists('cs').then(x => { S.pinSet = x; if (S.loaded) draw(); }).catch(() => {});
  if (role.boss && q.get('tab') !== 'view') S.tab = 'edit';
  load();
});
window.addEventListener('beforeunload', e => { if (S.saveT) { e.preventDefault(); e.returnValue = ''; } });
}
