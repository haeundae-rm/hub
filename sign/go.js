// hub/sign/go.js — ✍️ 서명하기 (근로자 화면, 2026-12-13)
// 여는 길 셋: ① 카톡 · 문자 링크 ② 교육 자리 QR ③ 정비 레포트 알림 「서명하러 가기」(?from=rm&n=내 이름)
//   + 관리자 기기에서 돌려가며 받기 (?t=1 — 서명 뒤 다음 분 이름 고르기로 돌아감)
// 계정 없는 휴대폰은 익명 로그인 (이미 로그인돼 있으면 그대로 — 12/5 교훈: 관리자 로그인을 덮지 않음)
// 저장 sign_req/{id}/by/{이름} — 규칙 v47 이 확인: 대상 명단에 있는 이름 · 진행 중 · 만들기만(두 번 못 함) · 메이드 등록 휴대폰은 본인(짝) 이름만
import * as S from '../../rm/app/store.js';
import * as C from './core.js?v=2026.12.13-2';

const VER = '2026.12.13-2';
const $ = id => document.getElementById(id);
const P = new URLSearchParams(location.search);
const ID = String(P.get('id') || '').replace(/[^A-Za-z0-9_-]/g, ''), PRE = C.cleanName(P.get('n') || ''), TAB = P.get('t') === '1', FROM = P.get('from') === 'rm' ? 'rm' : '';
let user, req = null, err = '', stage = 'load', who = '', q = '', part = '', agree = false, pd = null, busy = false, msg = '', doneAt = 0, signed = {}, backT = 0;

const lsGet = k => { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const isPerm = e => /permission/i.test(String(e && (e.code || e.message)));

function backHtml() {
  if (TAB) return '<a href="./#r/' + C.esc(ID) + '">‹ 관리 화면</a>';
  if (FROM === 'rm') return '<a href="/rm/">‹ 정비 레포트</a>';
  return '';
}
async function load() {
  stage = 'load'; draw();
  if (!ID) { err = '링크가 잘렸어요. 받은 링크를 다시 눌러 주세요.'; stage = 'err'; draw(); return; }
  try { req = await S.get('sign_req/' + ID); }
  catch (e) { err = isPerm(e) ? '열 수 없는 서명이에요. 관리자에게 링크를 다시 받아 주세요.' : '인터넷 연결을 확인해 주세요.'; stage = 'err'; draw(); return; }
  if (!req) { err = '서명 요청을 찾지 못했어요. 지워졌거나 링크가 잘못됐어요.'; stage = 'err'; draw(); return; }
  if (req.open === false) { stage = 'closed'; draw(); return; }
  if (TAB) await loadSigned();
  const mine = lsGet('sign_done')[ID];
  if (!TAB && mine && (!PRE || PRE === mine.n)) { who = mine.n; doneAt = mine.at; stage = 'done'; draw(); return; }
  if (PRE && (req.names || []).indexOf(PRE) >= 0) { who = PRE; stage = 'sign'; }
  else stage = 'name';
  draw();
}
// 관리자 기기(돌려가며 받기)는 누가 했는지 보임 → 한 분 이름은 ✓ 로 막음
async function loadSigned() {
  try { const xs = await S.getQuery('sign_req/' + ID + '/by', []); signed = {}; xs.forEach(x => { signed[x.id] = 1; }); } catch (e) { signed = {}; }
}

function headHtml() {
  const k = C.KINDS[req.kind] || C.KINDS.notice, info = [];
  if (req.day) info.push(C.longDate(req.day) + (req.time ? ' ' + req.time : ''));
  if (req.place) info.push('장소 ' + req.place);
  if (req.lead) info.push((req.kind === 'edu' ? '강사 ' : '') + req.lead);
  return '<span class="kind">' + C.esc(k.t) + '</span><h2>' + C.esc(req.title) + '</h2>' + (info.length ? '<p class="meta">' + info.map(C.esc).join(' · ') + '</p>' : '');
}
function nameHtml() {
  const names = req.names || [], pm = req.part || {};
  const parts = C.PARTS.filter(p => names.some(n => pm[n] === p)); if (names.some(n => !pm[n])) parts.push('');
  const qq = C.cleanName(q);
  const L = names.filter(n => (!part || (pm[n] || '') === (part === '-' ? '' : part)) && (!qq || n.indexOf(qq) >= 0));
  return '<div class="card">' + headHtml() + '</div><div class="card"><p class="step">1. 본인 이름을 눌러 주세요</p>' +
    '<input class="srch" id="q" type="search" placeholder="이름 찾기 (예: 김)" autocomplete="off" value="' + C.esc(q) + '">' +
    (parts.length > 1 ? '<div class="parts"><button data-part="" aria-pressed="' + (!part) + '">전체</button>' + parts.map(p => '<button data-part="' + C.esc(p || '-') + '" aria-pressed="' + (part === (p || '-')) + '">' + C.esc(p || '그 밖') + '</button>').join('') + '</div>' : '') +
    '<div class="names">' + (L.length ? L.map(n => '<button data-name="' + C.esc(n) + '"' + (signed[n] ? ' disabled' : '') + '>' + C.esc(n) + (signed[n] ? '<small>✓ 서명함</small>' : pm[n] ? '<small>' + C.esc(pm[n]) + '</small>' : '') + '</button>').join('') : '<p class="hint">찾는 이름이 없어요. 명단에 없으면 관리자에게 말씀해 주세요.</p>') + '</div>' +
    (TAB ? '<p class="hint">서명한 분은 ✓ 로 바뀌어요. ' + Object.keys(signed).length + ' / ' + names.length + '명</p>' : '') + '</div>';
}
function signHtml() {
  const k = C.KINDS[req.kind] || C.KINDS.notice;
  return '<div class="card">' + headHtml() + (req.body ? '<div class="body">' + C.esc(req.body) + '</div>' : '') + '</div>' +
    '<div class="card"><p class="step">' + (PRE && who === PRE ? '' : '2. ') + '확인하고 서명해 주세요</p>' +
    '<div class="me">성명 ' + C.esc(who) + (PRE && who === PRE && !TAB ? '' : '<button data-act="rename">이름 바꾸기</button>') + '</div>' +
    '<label class="agree' + (agree ? ' on' : '') + '"><input type="checkbox" id="agree"' + (agree ? ' checked' : '') + '><span>' + C.esc(k.agree) + '</span></label>' +
    '<div class="padbox"><canvas id="pad" width="600" height="240"></canvas><div class="ph" id="ph">여기에 손가락으로 서명</div></div>' +
    '<div class="padrow"><button data-act="clear">다시 쓰기</button></div>' +
    (msg ? '<p class="err">' + C.esc(msg) + '</p>' : '') +
    '<button class="go" data-act="send" id="send" disabled>' + (busy ? '보내는 중…' : '서명 제출') + '</button></div>';
}
function doneHtml() {
  return '<div class="card done"><div class="ck">✓</div><h2>서명했어요</h2><p><b>' + C.esc(who) + '</b> · ' + C.esc(req ? req.title : '') + '</p><p>' + C.stamp(doneAt) + '</p>' +
    (TAB ? '<button class="go" data-act="next">다음 분 서명 (5초 뒤 저절로)</button>'
      : FROM === 'rm' ? '<a class="go" href="/rm/">정비 레포트로 돌아가기</a>' : '<p style="margin-top:14px">이제 이 화면을 닫으셔도 돼요.</p>') + '</div>';
}
function draw() {
  $('back').innerHTML = backHtml();
  const m = $('main');
  if (stage === 'load') m.innerHTML = '<div class="card">여는 중…</div>';
  else if (stage === 'err') m.innerHTML = '<div class="card"><p class="err" style="margin:0">' + C.esc(err) + '</p></div>';
  else if (stage === 'closed') m.innerHTML = '<div class="card">' + headHtml() + '<p class="err">마감된 서명이에요. 서명이 더 필요하면 관리자에게 말씀해 주세요.</p></div>';
  else if (stage === 'name') m.innerHTML = nameHtml();
  else if (stage === 'sign') m.innerHTML = signHtml();
  else if (stage === 'done') m.innerHTML = doneHtml();
  m.insertAdjacentHTML('beforeend', '<p class="ver">' + VER + '</p>');
  if (stage === 'sign') { pd = C.pad($('pad'), sync); sync(); }
}
function sync() {
  const ph = $('ph'); if (ph) ph.hidden = !!(pd && pd.get());
  const b = $('send'); if (b) b.disabled = busy || !agree || !(pd && pd.ok());
}

async function send() {
  if (busy) return;
  let sig; try { sig = C.cleanSig(pd.get()); } catch (e) { msg = e.message; draw(); return; }
  if (!agree) { msg = '위 확인 칸을 눌러 주세요.'; draw(); return; }
  if (!user) { msg = '인터넷 연결을 확인해 주세요.'; draw(); return; }
  busy = true; msg = ''; const b = $('send'); if (b) { b.disabled = true; b.textContent = '보내는 중…'; }
  const data = { name: who, sig, at: S.SERVER_TIME, uid: user.uid, ua: navigator.userAgent.slice(0, 160), how: TAB ? 'tablet' : FROM === 'rm' ? 'maid' : 'link' };
  try {
    await Promise.race([S.set('sign_req/' + ID + '/by/' + who, data), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 20000))]);
  } catch (e) {
    busy = false;
    msg = isPerm(e) ? '저장하지 못했어요. 이미 서명했거나, 마감됐거나, 이 휴대폰에 등록된 이름과 달라요. 관리자에게 말씀해 주세요.'
      : /timeout/.test(String(e && e.message)) ? '인터넷이 느려요. 와이파이를 확인하고 다시 눌러 주세요.' : '저장하지 못했어요: ' + (e && (e.code || e.message) || e);
    draw(); const s2 = $('send'); if (s2) s2.disabled = !agree; return;
  }
  busy = false; doneAt = Date.now();
  if (!TAB) { const d = lsGet('sign_done'); d[ID] = { n: who, at: doneAt }; lsSet('sign_done', d); }
  // 정비 레포트 알림(공지 'hub-sign-{id}')은 이 휴대폰에서 확인한 것으로 → 앱을 다시 열어도 안 뜸
  if (FROM === 'rm' || PRE) { const k = 'rm2_acks_' + who, a = lsGet(k); a['hub-sign-' + ID] = doneAt; lsSet(k, a); }
  stage = 'done'; draw();
  if (TAB) { signed[who] = 1; clearTimeout(backT); backT = setTimeout(next, 5000); }
}
function next() { clearTimeout(backT); who = ''; agree = false; msg = ''; q = ''; stage = 'name'; loadSigned().then(draw); draw(); window.scrollTo(0, 0); }

document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.hasAttribute('data-name')) { who = t.getAttribute('data-name'); agree = false; msg = ''; stage = 'sign'; draw(); window.scrollTo(0, 0); return; }
  if (t.hasAttribute('data-part')) { part = t.getAttribute('data-part'); draw(); return; }
  const a = t.getAttribute('data-act');
  if (a === 'rename') { who = ''; stage = 'name'; draw(); return; }
  if (a === 'clear' && pd) { pd.clear(); return; }
  if (a === 'send') { send(); return; }
  if (a === 'next') { next(); return; }
});
document.addEventListener('change', e => { if (e.target.id === 'agree') { agree = e.target.checked; const l = e.target.closest('.agree'); if (l) l.classList.toggle('on', agree); msg = ''; sync(); } });
document.addEventListener('input', e => {
  if (e.target.id === 'q') { q = e.target.value; const pos = e.target.selectionStart; draw(); const i = $('q'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (x) {} } }
});

S.onUser(async u => {
  if (!u) {   // 계정 없는 휴대폰 → 익명으로 (규칙: 로그인한 휴대폰만 읽고 씀)
    if (user === undefined) { user = null; try { await S.signInAnon(); } catch (e) { err = '인터넷 연결을 확인해 주세요.'; stage = 'err'; draw(); } }
    return;
  }
  const first = !user; user = u;
  if (first) load();
});
window.__sign = { ver: VER };
