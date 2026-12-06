// hub/misched/cashier.js — 💳 사우나 캐셔 월간 휴무 신청 (2026-12-05 소장님 「앱에서 · 세련되게 고급화」)
// 엑셀 '사우나 캐셔 월간 휴무 신청 현황'과 같은 흐름: 캐셔 두 분이 협의해 휴무일 표시 → 월말까지 제출 → 부소장 검토 → 소장 확정
//   숙지 사항: 주 1회 휴무 필수 (주마다 점검) · 확정 뒤 바꾸면 「변경 요청」으로 다시 확정 (확정본은 그대로 보임)
// 로그인 = 미화 · 사우나 스케줄과 같은 기존 계정. 「확정 휴무 보기」 누구나 · 「신청 · 편집」 = 캐셔 4자리 (pin.js 'cashier' → misched/pin_cashier)
// 저장: misched/cashier_{YYYY-MM} = { names, off: { 0: [일], 1: [일] }, memo, st: draft|sub|rev|ok|chg, sub, rev, conf, pub, log }
import * as LI from './icons.js?v=2026.12.06-15';
import * as CR from './crew.js?v=2026.12.05-26';
import * as DB from '../../rm/app/store.js';
import * as PIN from '../pin.js?v=2026.12.05-8';
import { nDays, wdOf, isHol } from '../handatt.js?v=2026.12.05-8';
{
const $ = id => document.getElementById(id);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = o => o == null ? null : JSON.parse(JSON.stringify(o));
const WD = '일월화수목금토';
const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const shiftYm = (ym, n) => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)).toISOString().slice(0, 7);
const hm = t => { const d = new Date(t + 9 * 3600e3).toISOString(); return (+d.slice(5, 7)) + '/' + (+d.slice(8, 10)) + ' ' + d.slice(11, 16); };
const toast = m => { const t = $('toast'), bad = !!(window.UI && UI.isBad(m)); t.textContent = m; t.classList.add('on'); t.classList.toggle('bad', bad); clearTimeout(toast.h); if (bad) t.onclick = () => t.classList.remove('on', 'bad'); else toast.h = setTimeout(() => t.classList.remove('on'), 2600); };   // 12/6 실패 알림은 빨강 · 눌러야 닫힘
const ROLES = [
  { label: '하우스키퍼', email: 'unieshaeundae+hk@gmail.com', uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', ro: true },   // 12/6 소장님: 하우스키퍼는 확정 휴무 보기만
  { label: '파트장', email: 'unieshaeundae+insp@gmail.com', uid: '4sVIUKcXtYg28Lm7Qw41UqI6hRX2' },
  { label: '소장', email: 'unieshaeundae+admin@gmail.com', uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', boss: 2 },
  { label: '부소장', email: 'unieshaeundae+sub@gmail.com', uid: 'Fz4T5ZzIxShOdVkNpF9gzMmOLED2', boss: 1 }
];
const roleOf = u => (!u || u.anon) ? null : ROLES.find(r => (r.uid && r.uid === u.uid) || r.email === u.email) || null;
// 12/5 소장님: 결재는 부소장 · 소장 중 한 분만 하면 확정
const STEPS = [['draft', '작성'], ['sub', '제출'], ['ok', '확정 (부소장 · 소장)']];

// ---------- 계산 (화면 모름)
function weeks(ym) {   // 월요일 시작, 달 안쪽만
  const nd = nDays(ym), out = []; let from = 1;
  for (let d = 1; d <= nd; d++) if (wdOf(ym, d) === 0 || d === nd) { out.push({ from, to: d, len: d - from + 1 }); from = d + 1; }
  return out;
}
function check(ym, D) {
  const W = weeks(ym), out = { weeks: [], miss: [], both: [], cnt: [0, 0] };
  [0, 1].forEach(p => { out.cnt[p] = (D.off[p] || []).length; });
  W.forEach((w, i) => {
    const per = [0, 1].map(p => (D.off[p] || []).filter(d => d >= w.from && d <= w.to).length);
    const need = false;   // 12/5 소장님: 주별 휴무 제한 풀기 (주 1회 점검 안 함)
    out.weeks.push({ i, w, per, need });
    [0, 1].forEach(p => { if (need && !per[p]) out.miss.push({ p, i, w }); });
  });
  (D.off[0] || []).forEach(d => { if ((D.off[1] || []).includes(d)) out.both.push(d); });
  return out;
}

// ---------- 상태
const S = { role: null, ym: '', doc: null, tab: 'view', me: 0, saveT: 0 };
{ const t = today(); S.ym = +t.slice(8) >= 10 ? shiftYm(t.slice(0, 7), 1) : t.slice(0, 7); }   // 10일부터는 다음 달 신청
const path = ym => 'misched/cashier_' + ym;
const editing = () => S.tab === 'edit' && !(S.role && S.role.ro);
const who = () => editing() && !S.role.boss ? '캐셔 ' + (S.doc ? S.doc.names[S.me] : '') : S.role.label;
const names = () => (S.doc && S.doc.names) || ['캐셔 1', '캐셔 2'];

async function load() {
  S.doc = null; S.loaded = false; draw();
  let prev = null;
  try { S.doc = clone(await DB.get(path(S.ym))); if (!S.doc) prev = clone(await DB.get(path(shiftYm(S.ym, -1)))); }
  catch (e) { toast('불러오지 못했어요: ' + (e && (e.code || e.message) || e)); }
  if (!S.doc) S.doc = { ym: S.ym, names: prev && prev.names ? prev.names.slice() : ['캐셔 1', '캐셔 2'], off: { 0: [], 1: [] }, memo: { 0: '', 1: '' }, st: 'draft', log: [], fresh: true };
  S.doc.off = { 0: (S.doc.off && S.doc.off[0]) || [], 1: (S.doc.off && S.doc.off[1]) || [] };
  S.doc.memo = S.doc.memo || { 0: '', 1: '' }; S.doc.log = S.doc.log || [];
  S.loaded = true; draw();
}
function setSave(t) { $('saveSt').textContent = t; }
function save() {
  clearTimeout(S.saveT); setSave('저장 대기…');
  S.saveT = setTimeout(async () => {
    S.saveT = 0; const d = clone(S.doc); delete d.fresh; d.upd = Date.now(); d.updBy = who();
    try { await DB.set(path(S.ym), d); S.doc.fresh = false; setSave('저장됨 ' + hm(Date.now()).slice(-5)); }
    catch (e) { setSave('저장 실패'); toast('저장하지 못했어요: ' + (e && (e.code || e.message) || e)); }
  }, 500);
}
const logIt = what => { S.doc.log.push({ at: Date.now(), by: who(), what }); if (S.doc.log.length > 60) S.doc.log.shift(); };

// ---------- 그리기
function stepsHtml(st) {
  const done = { draft: 0, sub: 2, rev: 2, chg: 2, ok: 3 }[st] || 0, now = done, D = S.doc;
  const when = [null, D.sub, D.conf];
  return '<div class="steps">' + STEPS.map((s, i) => `<div class="s ${i < done ? 'done' : i === now ? 'now' : ''}"><i>${i < done ? '✓' : i + 1}</i>${s[1]}${when[i] && i < done ? `<small>${esc(hm(when[i].at))}</small>` : ''}</div>`).join('') + '</div>';
}
function calHtml(off, ro) {
  const ym = S.ym, nd = nDays(ym), W = weeks(ym), t = today(), C = check(ym, { off }), N = names();
  let h = '<div class="cal">' + '월화수목금토일'.split('').map((d, i) => `<div class="h ${i === 5 ? 'sat' : i === 6 ? 'sun' : ''}">${d}</div>`).join('') + '';
  W.forEach((w, wi) => {
    const lead = (wdOf(ym, w.from) + 6) % 7;
    for (let k = 0; k < lead; k++) h += '<div class="day x"></div>';
    for (let d = w.from; d <= w.to; d++) {
      const wd = wdOf(ym, d), a = off[0].includes(d), b = off[1].includes(d);
      const cls = ['day', wd === 6 ? 'sat' : wd === 0 ? 'sun' : '', isHol(ym, d) ? 'hol' : '', a && b ? 'both' : '', !ro && (S.me === 0 ? a : b) ? 'mine' + S.me : '', t === ym + '-' + String(d).padStart(2, '0') ? 'today' : '',
        S.doc.pub && S.doc.st === 'chg' && !ro && ((S.doc.pub.off[0] || []).includes(d) !== a || (S.doc.pub.off[1] || []).includes(d) !== b) ? 'chg' : ''].filter(Boolean).join(' ');
      h += `<${ro ? 'div' : 'button'} class="${cls}" ${ro ? '' : `data-d="${d}"`} aria-label="${d}일 ${a ? esc(N[0]) + ' 휴무 ' : ''}${b ? esc(N[1]) + ' 휴무' : ''}"><span class="n">${d}</span><span class="tags">${a ? `<span class="tag p0"><b>${esc(N[0])}</b><u>${esc(N[0].slice(0, 1))}</u></span>` : ''}${b ? `<span class="tag p1"><b>${esc(N[1])}</b><u>${esc(N[1].slice(0, 1))}</u></span>` : ''}</span></${ro ? 'div' : 'button'}>`;
    }
    for (let k = lead + w.len; k < 7; k++) h += '<div class="day x"></div>';
    void C;
  });
  return h + '</div>';
}
function sumHtml(off) {
  const N = names(), md = d => (+S.ym.slice(5, 7)) + '/' + d + '(' + WD[wdOf(S.ym, d)] + ')';
  return '<div class="sum">' + [0, 1].map(p => { const ds = (off[p] || []).slice().sort((a, b) => a - b);
    return `<div class="m"><div class="nm"><span class="av p${p}" style="width:28px;height:28px;border-radius:50%;display:inline-grid;place-items:center;color:#fff;font:700 13px var(--serif)">${esc(N[p].slice(0, 1))}</span>${esc(N[p])}</div><div class="num">${ds.length}<small>일 휴무</small></div><div class="ds">${ds.map(md).join(' · ') || '아직 없음'}</div></div>`; }).join('') + '</div>';
}
function checksHtml(off) {
  const C = check(S.ym, { off }), N = names(), li = [];
  li.push(`<li><i>✓</i>${esc(N[0])} ${C.cnt[0]}일 · ${esc(N[1])} ${C.cnt[1]}일 휴무</li>`);
  li.push(C.both.length ? `<li class="bad"><i>⚠</i>두 분이 같은 날 쉼 · ${C.both.map(d => d + '일').join(', ')} (캐셔 자리 비어요)</li>` : '<li><i>✓</i>두 분이 같은 날 쉬는 날 없음</li>');
  return `<div class="card"><p class="eyebrow">Check</p><ul class="chk">${li.join('')}</ul></div>`;
}
function signHtml() {
  const D = S.doc;
  return `<div class="sign"><div><b>확정</b><span>${D.conf ? `<em>${esc(D.conf.by || '')}</em>${esc(hm(D.conf.at))}` : '부소장 · 소장 중 한 분'}</span></div></div>`;
}
const RULES = `<div class="card"><p class="eyebrow">숙지 사항</p><ol class="rules"><li><b>매월 말까지</b> 작성하여 제출하면 부소장 · 소장 중 한 분이 확정합니다.</li><li>월 휴무가 확정되면 해당 스케줄을 준수하며, 부득이한 변동은 <b>사전에</b> 알려 주세요 (앱에서 바꾸면 「변경 요청」으로 다시 확정).</li></ol></div>`;
function draw() {
  const m = $('main'), f = $('foot');
  if (!S.role) { f.hidden = true; return; }
  const ymT = S.ym.slice(0, 4) + '년 ' + (+S.ym.slice(5, 7)) + '월';
  let h = S.role.ro ? '' : `<div class="tabs"><button data-tab="view" class="${!editing() ? 'on' : ''}">확정 휴무 보기</button><button data-tab="edit" class="${editing() ? 'on' : ''}">신청 · 편집${S.role.boss ? '' : ' 🔒'}</button></div>`;
  h += `<div class="card"><p class="eyebrow" style="text-align:center">Monthly Day-off</p><div class="hero"><button class="ds-nav" data-mon="-1" aria-label="지난달">‹</button><div class="t"><b>${ymT}</b><span>사우나 캐셔 월간 휴무 신청 현황</span></div><button class="ds-nav" data-mon="1" aria-label="다음달">›</button></div>${S.loaded ? stepsHtml(S.doc.st) : ''}</div>`;
  if (!S.loaded) { m.innerHTML = h; f.hidden = true; return; }
  const D = S.doc;
  if (!editing()) {
    const P = D.pub;
    if (!P) h += `<div class="banner n">◷ ${ymT} 휴무는 아직 확정 전이에요${D.st === 'sub' || D.st === 'rev' ? ' · 제출되어 검토 중' : ''}.</div>`;
    else {
      h += `<div class="banner ok">✓ ${esc(hm(D.conf.at))} ${esc(D.conf.by || '')} 확정${D.st === 'chg' ? ' · 변경 요청이 있어 다시 확정을 기다려요 (아래는 확정본)' : ''}</div>`;
      h += `<div class="grid2"><div class="card">${calHtml(P.off, true)}</div><div>${sumHtml(P.off)}<div style="height:12px"></div><div class="card"><p class="eyebrow">결재</p>${signHtml()}</div></div></div>`;
    }
    h += RULES; m.innerHTML = h; f.hidden = true; return;
  }
  // 신청 · 편집
  const N = names();
  if (D.st === 'chg') h += '<div class="banner w">✎ 확정 뒤 바꾼 내용이 있어요 · 다시 확정 전까지 근무자에겐 확정본이 보여요 (금색 점 = 바뀐 날)</div>';
  else if (D.st === 'ok') h += '<div class="banner ok">✓ 확정되었어요 · 바꾸면 「변경 요청」이 돼요</div>';
  else if (D.st === 'sub' || D.st === 'rev') h += '<div class="banner n">◷ 제출됨 · 부소장 · 소장 확정을 기다려요</div>';
  else { const due = shiftYm(S.ym, -1), last = nDays(due); h += `<div class="banner n">✎ ${(+due.slice(5, 7))}월 ${last}일까지 두 분이 협의해서 제출해 주세요</div>`; }
  h += `<div class="card"><p class="eyebrow">누구 휴무를 넣을까요</p><div class="who">${[0, 1].map(p => `<button class="p${p} ${S.me === p ? 'on' : ''}" data-me="${p}"><span class="av p${p}">${esc(N[p].slice(0, 1))}</span><span><b>${esc(N[p])}</b><small>휴무 ${D.off[p].length}일</small></span></button>`).join('')}</div>
    <p class="hint">이름을 고른 뒤 달력에서 쉬는 날을 누르세요. 다시 누르면 지워져요. <button data-names="1" style="border:0;background:none;color:var(--gold2);font-weight:800;padding:0;text-decoration:underline">이름 바꾸기</button>${S.role.boss ? ' · <button data-pinchg="1" style="border:0;background:none;color:var(--gold2);font-weight:800;padding:0;text-decoration:underline">🔒 캐셔 비밀번호 정하기 · 바꾸기</button>' : ''}</p></div>`;
  h += `<div class="grid2"><div class="card">${calHtml(D.off, false)}</div><div>${sumHtml(D.off)}<div style="height:12px"></div>${checksHtml(D.off)}
    <div class="card memo"><p class="eyebrow">비고</p>${[0, 1].map(p => `<label>${esc(N[p])}</label><textarea data-memo="${p}" maxlength="200" placeholder="예: 둘째 주 병원 진료">${esc(D.memo[p] || '')}</textarea>`).join('')}</div>
    <div class="card"><p class="eyebrow">결재</p>${signHtml()}${D.log.length ? `<p class="eyebrow" style="margin-top:14px">기록</p><ul class="log">${D.log.slice(-8).reverse().map(x => `<li>${esc(hm(x.at))} · ${esc(x.by)} · ${esc(x.what)}</li>`).join('')}</ul>` : ''}</div></div></div>`;
  h += RULES; m.innerHTML = h;
  // 아래 단추
  const b = [];
  if (S.role.boss && (D.st === 'sub' || D.st === 'rev' || D.st === 'chg')) b.push('<button data-back="1">돌려보내기</button><button class="pri" data-conf="1">' + (D.st === 'chg' ? '변경 확정' : '확정') + '</button>');
  else if (D.st === 'draft') b.push(`<button class="pri" data-submit="1" ${D.off[0].length + D.off[1].length ? '' : 'disabled'}>제출하기 (부소장 · 소장께)</button>`);
  else b.push(`<button class="pri" disabled>${D.st === 'ok' ? '✓ 확정됨' : D.st === 'chg' ? '변경 요청 · 확정 대기' : '확정 대기'}</button>`);
  f.innerHTML = '<div class="in">' + b.join('') + '</div>'; f.hidden = false;
}

// ---------- 창
function dlg(html) { const m = $('dlg'); m.innerHTML = `<div class="dlg" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; return m.firstChild; }
function closeDlg() { $('dlg').hidden = true; $('dlg').innerHTML = ''; }
$('dlg').addEventListener('click', e => { if (e.target === $('dlg')) closeDlg(); });
function askText(title, text, ph) {
  return new Promise(res => {
    const box = dlg(`<h3>${esc(title)}</h3><p>${esc(text)}</p><input type="text" id="askIn" maxlength="80" placeholder="${esc(ph || '')}"><div class="btns"><button data-x="1">취소</button><button class="pri" data-ok="1">확인</button></div>`);
    setTimeout(() => $('askIn') && $('askIn').focus(), 50);
    box.onclick = e => { const b = e.target.closest('button'); if (!b) return; const v = $('askIn').value.trim(); closeDlg(); res(b.dataset.ok ? v : null); };
  });
}
function namesDlg() {
  const N = names();
  const box = dlg(`<h3>캐셔 두 분 이름</h3><p>다음 달에도 그대로 이어져요.</p><input type="text" id="n0" maxlength="8" value="${esc(N[0])}"><input type="text" id="n1" maxlength="8" value="${esc(N[1])}"><div class="btns"><button data-x="1">닫기</button><button class="pri" data-ok="1">저장</button></div>`);
  box.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) return closeDlg();
    const a = $('n0').value.replace(/\s+/g, ''), c = $('n1').value.replace(/\s+/g, ''); if (!a || !c || a === c) { toast('두 분 이름을 다르게 넣어 주세요'); return; }
    closeDlg(); S.doc.names = [a, c]; save(); draw(); };
}
async function openEdit() {
  if (S.role && S.role.ro) { S.tab = 'view'; draw(); return; }
  if (S.role.boss || PIN.passed('cashier')) { S.tab = 'edit'; draw(); return; }
  let has = false; try { has = await PIN.exists('cashier'); } catch (e) { toast('인터넷을 확인해 주세요'); return; }
  if (!has) { toast('소장님이 아직 캐셔 비밀번호를 정하지 않았어요'); return; }
  if (await PIN.gate('💳 캐셔 휴무 신청', 'cashier')) { S.tab = 'edit'; draw(); }
}

// ---------- 누르기
document.addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t || !S.role || t.closest('#dlg')) return;
  const ds = t.dataset, D = S.doc;
  if (ds.tab) { if (ds.tab === 'edit') openEdit(); else { S.tab = 'view'; draw(); } return; }
  if (ds.mon) { S.ym = shiftYm(S.ym, +ds.mon); load(); return; }
  if (ds.me) { S.me = +ds.me; draw(); return; }
  if (ds.names) { namesDlg(); return; }
  if (ds.pinchg) { PIN.change('cashier'); return; }
  if (ds.d && editing()) {
    if (D.st === 'ok') { const r = await askText('확정된 휴무를 바꿀까요?', '바꾸면 「변경 요청」이 되고, 부소장 · 소장이 다시 확정할 때까지 확정본이 보여요. 사유를 적어 주세요.', '예: 가족 행사로 18일 → 19일'); if (!r) return; D.st = 'chg'; logIt('변경 요청 · ' + r); }
    else if (D.st === 'sub' || D.st === 'rev') { D.st = 'draft'; D.rev = null; logIt('제출 뒤 고침 → 다시 작성'); toast('고쳤어요 · 다시 제출해 주세요'); }
    const d = +ds.d, a = D.off[S.me], i = a.indexOf(d);
    if (i >= 0) a.splice(i, 1); else { a.push(d); a.sort((x, y) => x - y); }
    save(); draw(); return;
  }
  if (ds.submit) {
    const C = check(S.ym, D);
    logIt(C.both.length ? '제출 (두 분 같은 날 ' + C.both.join(', ') + '일)' : '제출');
    D.st = 'sub'; D.sub = { at: Date.now(), by: who() }; D.rev = null; save(); draw(); toast('제출했어요 · 부소장 · 소장께 보여요'); return;
  }
  if (ds.rev) { D.st = 'rev'; D.rev = { at: Date.now(), by: S.role.label }; logIt('검토 완료'); save(); draw(); toast('검토 완료'); return; }
  if (ds.conf) { const chg = D.st === 'chg'; D.st = 'ok'; D.conf = { at: Date.now(), by: S.role.label }; if (!D.sub) D.sub = { at: D.conf.at, by: S.role.label }; D.pub = { off: clone(D.off), names: names().slice(), at: D.conf.at }; logIt(chg ? '변경 확정' : '확정'); save(); draw(); toast('확정했어요 · 모두에게 보여요'); return; }
  if (ds.back) { const r = await askText('돌려보낼까요?', '캐셔께 보일 사유를 적어 주세요.', '예: 둘째 주 두 분 겹침'); if (r == null) return; D.st = D.pub ? 'chg' : 'draft'; D.rev = null; logIt('돌려보냄' + (r ? ' · ' + r : '')); save(); draw(); return; }
});
document.addEventListener('input', e => { const p = e.target.dataset && e.target.dataset.memo; if (p == null || !S.doc) return; S.doc.memo[p] = e.target.value; save(); });

// ---------- 로그인 (미화 · 사우나 스케줄과 같은 계정)
const login = { who: 0, err: '', busy: false, admin: false };
document.head.insertAdjacentHTML('beforeend', '<style>' + CR.CREW_CSS + '</style>');
// 12/5 소장님: 근무자는 공통 4자리 (crew.js) · 관리자는 기존 계정
function drawLogin() {
  $('main').innerHTML = !login.admin
    ? `<div class="card login"><p class="eyebrow">Staff</p><h2 style="margin:0 0 12px;font:700 22px var(--serif)">근무자 공통 비밀번호</h2>${CR.codeBoxHtml(login.err ? esc(login.err) : '', login.busy)}<p style="text-align:center;margin:14px 0 0"><button data-admin="1" style="border:0;background:none;color:var(--gold2);font-weight:800;text-decoration:underline">관리자 계정으로 들어가기</button></p></div>`
    : `<div class="card login"><p class="eyebrow">Sign in</p><h2 style="margin:0;font:700 22px var(--serif)">관리자 로그인</h2><div class="seg">${ROLES.map((r, i) => `<button data-who="${i}" class="${login.who === i ? 'on' : ''}">${r.label}</button>`).join('')}</div>
    <input type="password" id="pw" autocomplete="current-password" placeholder="비밀번호">${login.err ? `<p class="err">${esc(login.err)}</p>` : ''}<button class="big" id="doLogin" ${login.busy ? 'disabled' : ''}>${login.busy ? '확인 중…' : '들어가기'}</button><p style="text-align:center;margin:12px 0 0"><button data-admin="0" style="border:0;background:none;color:var(--gold2);font-weight:800;text-decoration:underline">← 근무자 4자리로</button></p></div>`;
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
  try { await DB.signInEmail(ROLES[login.who].email, pw); } catch (e) { login.err = '비밀번호가 맞지 않아요.'; login.busy = false; drawLogin(); }
  login.busy = false;
}
$('logout').onclick = async () => { if ((await UI.ask('나갈까요?'))) await DB.signOut(); };
// 12/5: 근무자 앱(cs/) 안에 겹쳐 열렸으면 ‹ = 겹친 화면 닫기
if (window.parent !== window) document.querySelector('.back').addEventListener('click', e => { e.preventDefault(); try { parent.postMessage('cs-close', location.origin); } catch (er) { location.href = '../cs/'; } });
function enter(role) {
  S.role = role; $('logout').hidden = !!role.crew;
  if (role.crew || new URLSearchParams(location.search).get('from') === 'cs') document.querySelector('.back').href = '../cs/';
  if (S.role.boss && new URLSearchParams(location.search).get('tab') !== 'view') S.tab = 'edit';
  load();
}
DB.onUser(async u => {
  let role = roleOf(u);
  if (!role && u && u.anon && await CR.isCrew(u)) role = CR.CREW;
  if (!role) { S.role = null; if (u && !u.anon) { login.err = '이 계정은 이 화면을 쓸 수 없어요.'; login.admin = true; } drawLogin(); return; }
  enter(role);
});
window.__cashierCheck = check;
}
LI.watch();   // 12/6 이모지 → 선 아이콘 (허브와 같은 한 벌)
