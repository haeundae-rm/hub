// hub/hand/view.js — 🗓️ 사우나 · 미화 확정 스케줄 보기 · 고치기 (2026-12-01 소장님 「하우스키퍼 스케줄처럼 어느 기기에서든 암호 치면 보이게 · 수정도」)
// 하우스키퍼 근무 스케줄 보기(sched/view.html)와 같은 틀: 로그인(소장 · 부소장) → 📊 결산 4자리 → 달 넘기기 · 🧖 사우나 / 🧹 미화 탭 → 확정한 표
// 읽고 쓰는 곳: close_rec/hand_{sauna|mihwa}_{YYYY-MM} (허브 📊 결산 → 사우나 · 미화 근태현황에서 「✅ 확정」하면 생김 · 규칙 v33, isBoss)
// 칸을 누르면 글자 고르기 → 바로 앱 기록에 저장 (upd · updBy · hist 에 「고침」 남김). 사진 판독 · 다시 검수는 허브 결산 화면(사진 있는 컴퓨터)에서
// 허브 결산 화면은 열 때 이 기록이 더 새것이면 받아 옴 (handatt.js open)
import * as DB from '../../rm/app/store.js';
import { KINDS, nDays, wdOf, isHol, counts, sumDiff, sheets } from '../handatt.js?v=2026.12.01-11';

const $ = id => document.getElementById(id);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const WD = '일월화수목금토';
const ROLES = [
  { label: '소장', email: 'unieshaeundae+admin@gmail.com', uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2' },
  { label: '부소장', email: 'unieshaeundae+sub@gmail.com', uid: 'Fz4T5ZzIxShOdVkNpF9gzMmOLED2' }
];
const roleOf = u => (!u || u.anon) ? null : ROLES.filter(r => r.uid === u.uid || r.email === u.email)[0] || null;
const seoulIso = () => new Date(Date.now() + 9 * 3600e3).toISOString();
const ymOf = d => d.toISOString().slice(0, 7);
const shiftYm = (ym, n) => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)).toISOString().slice(0, 7);
const when = s => String(s || '').slice(5, 16).replace('T', ' ').replace('-', '/');
const ls = { get: k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };

let role = null, login = { who: 0, err: '', busy: false }, passed = false;
let ym = '', kind = ls.get('handv_kind') === 'mihwa' ? 'mihwa' : 'sauna', rec = {}, err = '', sel = null, saving = 0;
const REC = (k, m) => 'close_rec/hand_' + k + '_' + m;

function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), 2600); }

// ---------- 불러오기 (두 종류 한 번에 — 탭 바꿀 때 다시 안 읽음)
async function open() {
  const h = /^#(\d{4}-\d{2})$/.exec(location.hash);
  ym = h ? h[1] : shiftYm(ymOf(new Date(Date.now() + 9 * 3600e3)), -1);   // 결산은 보통 지난달
  rec = {}; err = ''; sel = null;
  $('main').innerHTML = '<div class="card"><p class="note" style="margin:0">불러오는 중…</p></div>';
  try { const [a, b] = await Promise.all([DB.get(REC('sauna', ym)), DB.get(REC('mihwa', ym))]); rec = { sauna: a, mihwa: b }; }
  catch (e) { err = (e && (e.code || e.message)) || String(e); }
  draw();
}
function go(dm) { location.hash = shiftYm(ym, dm); }
window.addEventListener('hashchange', () => { if (role && passed) open(); });

// ---------- 화면
function draw() {
  const r = rec[kind], K = KINDS[kind], m = +ym.slice(5);
  let h = '<div class="card"><div class="mbar"><button data-m="-1" aria-label="이전 달">‹</button><div class="d"><b>' + (+ym.slice(0, 4)) + '년 ' + m + '월</b>' +
    '<span class="stc ' + (r ? 'ok' : '') + '">' + (r ? '확정' : '아직 없음') + '</span></div><button data-m="1" aria-label="다음 달">›</button></div>' +
    '<div class="seg">' + Object.keys(KINDS).map(k => '<button data-k="' + k + '" aria-pressed="' + (kind === k) + '">' + KINDS[k].ic + ' ' + KINDS[k].t.replace(' 근태현황', '') + (rec[k] ? '' : ' <small>(없음)</small>') + '</button>').join('') + '</div></div>';
  if (err) h += '<div class="card"><p class="err" style="margin:0">불러오지 못했어요 (' + esc(err) + ')' + (/permission/.test(err) ? ' — 소장 · 부소장 계정만 볼 수 있어요' : ' — 인터넷 연결을 확인해 주세요') + '</p></div>';
  else if (!r || !r.D || !(r.D.rows || []).length) {
    h += '<div class="card"><p class="note" style="margin:0">' + m + '월 ' + esc(K.t.replace(' 근태현황', '')) + ' 스케줄은 아직 앱에 확정본이 없어요.<br>' +
      '허브 📊 결산 → <b>사우나 · 미화 근태현황</b>에서 사진을 판독하고 <b>✅ 확정</b>을 누르면 여기에 보여요.<br>' +
      '<b>12/1 전에 확정한 달</b>은 그때 쓴 휴대폰(컴퓨터)에만 있어요 — 그 기기에서 한 번 열고 <b>✅ 확정</b>을 다시 누르면 올라와요.</p></div>';
  } else {
    const D = r.D, nd = nDays(ym);
    h += '<div class="card"><div class="prow" style="gap:8px"><button class="big sec" id="xl">⬇ 엑셀</button><button class="big sec" id="prt">🖨️ 인쇄 · PDF</button></div>' +
      '<div class="info"><span>확정 <b>' + esc(when(r.done)) + '</b>' + (r.by ? ' · ' + esc(r.by) : '') + '</span>' + (r.upd ? '<span>마지막 고침 <b>' + esc(when(r.upd)) + '</b>' + (r.updBy ? ' · ' + esc(r.updBy) : '') + '</span>' : '') +
      '<span>' + (kind === 'sauna' ? D.rows.filter(x => x.sub === '출근').length : D.rows.length) + '명</span>' + (saving ? '<span>⏳ 저장 중…</span>' : '') + '</div>' +
      '<div class="board"><table class="g"><thead><tr><th class="nm">' + (kind === 'sauna' ? '성명' : '조 · 성명') + '</th>';
    for (let d = 1; d <= nd; d++) { const w = wdOf(ym, d); h += '<th class="' + (w === 6 ? 'sat' : w === 0 || isHol(ym, d) ? 'sun' : '') + '">' + d + '<br>' + WD[w] + '</th>'; }
    const tail = kind === 'sauna' ? ['근무', '휴무'] : ['근무', D.xname || '병가', '주휴', '연차', '공휴', '계'];
    h += tail.map(t => '<th class="s">' + esc(t) + '</th>').join('') + '</tr></thead><tbody>';
    D.rows.forEach((x, ri) => {
      const cn = counts(kind, x), sd = kind === 'mihwa' ? sumDiff(x) : [];
      h += '<tr class="' + (kind === 'sauna' && x.sub !== '출근' ? 'sub2' : '') + '"><td class="nm">' + (kind === 'sauna' ? (x.sub === '출근' ? esc(x.name) : '') + '<small>' + esc(x.sub || '') + '</small>' : esc(x.name) + '<small>' + esc(x.grp || '') + '</small>') + '</td>';
      (x.v || []).forEach((v, i) => {
        const f = (D.flag || {})[x.id + '|' + i], w = wdOf(ym, i + 1);
        const cl = ['c', v && !K.rest.includes(v) ? 'k-' + v : '', K.rest.includes(v) && v ? (v === '연' || v === '대휴' || v === '병가' ? 'lv' : 'rs') : (!v && (w === 0 || w === 6 || isHol(ym, i + 1)) ? 'we' : ''), f ? (f.t === 'rv' ? 'r' : 'y') : '', (D.ch || {})[x.id + '|' + i] ? 'ch' : '', sel && sel.r === ri && sel.i === i ? 'on' : ''].filter(Boolean).join(' ');
        h += '<td class="' + cl + '" data-r="' + ri + '" data-i="' + i + '"' + (f ? ' title="' + esc(f.why) + '"' : '') + '>' + esc(v) + '</td>';
      });
      if (kind === 'sauna') h += '<td class="s"><b>' + cn.work + '</b></td><td class="s">' + (x.sub === '출근' ? cn.off : '') + '</td>';
      else h += '<td class="s"><b>' + cn.work + '</b></td>' + ['x', '주', '연', '공', '계'].map(q => '<td class="s"' + (sd.includes(q) ? ' style="color:#B23A48;font-weight:800" title="종이 ' + esc(x.paper[q]) + '"' : '') + '>' + cn[q] + '</td>').join('');
      h += '</tr>';
    });
    const ppl = kind === 'sauna' ? D.rows.filter(x => x.sub === '출근') : D.rows;
    h += '</tbody><tfoot><tr><td class="nm">근무 인원</td>' + Array.from({ length: nd }, (_, i) => '<td>' + (ppl.filter(x => x.v[i] && !K.rest.includes(x.v[i])).length || '') + '</td>').join('') +
      '<td class="s">' + ppl.reduce((s, x) => s + counts(kind, x).work, 0) + '</td>' + tail.slice(1).map(() => '<td></td>').join('') + '</tr></tfoot></table></div>' +
      '<p class="note">칸을 누르면 글자를 바꿀 수 있어요 — 바꾸면 바로 앱 기록에 저장되고, 어느 기기에서 열어도 같은 표가 보여요. 바꾼 칸은 파란 테두리로 보여요.' +
      (Object.keys(D.flag || {}).length ? ' 노란 · 빨간 칸 = 확정할 때 확인이 안 끝났던 칸이에요.' : '') + '</p>' +
      ((r.hist || []).length ? '<ul class="hist">' + r.hist.slice(-6).reverse().map(x => '<li>' + esc(when(x.done || x.at)) + ' · ' + esc(x.by || '') + ' · ' + esc(x.what || ('확정 ' + (x.n || '') + '줄')) + '</li>').join('') + '</ul>' : '') + '</div>';
  }
  $('main').innerHTML = h;
  pickDraw();
}

// ---------- 칸 고치기
function pickDraw() {
  let el = $('pick'); const r = rec[kind];
  if (!sel || !r || !r.D) { if (el) el.remove(); return; }
  const x = r.D.rows[sel.r], K = KINDS[kind], v = x && x.v[sel.i]; if (!x) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'pick'; document.body.appendChild(el); }
  const w = wdOf(ym, sel.i + 1);
  el.innerHTML = '<div class="ph"><b>' + esc(x.name) + (kind === 'sauna' && x.sub ? ' <small>' + esc(x.sub) + '</small>' : '') + '</b><span>' + (+ym.slice(5)) + '/' + (sel.i + 1) + '(' + WD[w] + ')</span><button data-px="1" aria-label="닫기">✕</button></div>' +
    '<div class="opts">' + K.codes.map(c => '<button data-pv="' + esc(c) + '" class="' + (c === v ? 'cur' : '') + '">' + (c ? esc(c) : '지움') + '</button>').join('') + '</div>' +
    '<div class="row"><input id="pin2" maxlength="4" placeholder="다른 글자"><button class="big" style="width:auto;min-height:40px;padding:0 12px" data-pv="?">넣기</button></div>';
  const td = document.querySelector('td.c[data-r="' + sel.r + '"][data-i="' + sel.i + '"]');
  if (td) { const b = td.getBoundingClientRect(); el.style.left = Math.max(8, Math.min(b.left, innerWidth - 296)) + 'px'; el.style.top = Math.max(8, Math.min(b.bottom + 6, innerHeight - el.offsetHeight - 8)) + 'px'; }
}
async function setCell(v) {
  const r = rec[kind]; if (!sel || !r) return;
  const x = r.D.rows[sel.r], i = sel.i, old = x.v[i] || ''; v = String(v || '').replace(/\s+/g, '').slice(0, 4);
  if (old === v) { sel = null; draw(); return; }
  const k = x.id + '|' + i, upd = seoulIso(), by = role ? role.label : '', what = '칸 고침 ' + (x.name || '') + (kind === 'sauna' && x.sub && x.sub !== '출근' ? '(' + x.sub + ')' : '') + ' ' + (+ym.slice(5)) + '/' + (i + 1) + ' ' + (old || '빈칸') + '→' + (v || '빈칸');
  const prev = JSON.parse(JSON.stringify(r));
  x.v[i] = v; if (r.D.flag) delete r.D.flag[k]; r.D.ch = Object.assign({}, r.D.ch || {}, { [k]: 1 });
  r.upd = upd; r.updBy = by; r.hist = (r.hist || []).concat([{ at: upd, by, what }]).slice(-40);
  sel = null; saving++; draw();
  try { await DB.set(REC(kind, ym), Object.assign({}, r, { at: DB.SERVER_TIME })); toast('✅ ' + what.replace('칸 고침 ', '') + ' — 저장했어요'); }
  catch (e) { rec[kind] = prev; toast('❌ 저장 못 했어요: ' + ((e && (e.code || e.message)) || e)); }
  saving--; draw();
}

// ---------- 엑셀 · 인쇄
async function xlsx() {
  const r = rec[kind]; if (!r) return;
  const XW = await import('../xlsxw.js?v=2026.12.01-11'), blob = XW.book(sheets(kind, ym, r.D));
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = KINDS[kind].t.replace(/\s/g, '') + '_' + ym + '.xlsx';
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-m],[data-k],td.c[data-r],[data-pv],[data-px],[data-who],#doLogin,#prt,#xl');
  if (!t) { if (sel && !e.target.closest('#pick')) { sel = null; draw(); } return; }
  if (t.id === 'doLogin') { doLogin(); return; }
  if (t.dataset.who) { login.who = +t.dataset.who; drawLogin(); return; }
  if (t.id === 'prt') { window.print(); return; }
  if (t.id === 'xl') { xlsx(); return; }
  if (t.dataset.m) { go(+t.dataset.m); return; }
  if (t.dataset.k) { kind = t.dataset.k; ls.set('handv_kind', kind); sel = null; draw(); return; }
  if (t.dataset.px) { sel = null; draw(); return; }
  if (t.dataset.pv != null) { let v = t.dataset.pv; if (v === '?') { v = ($('pin2') || {}).value || ''; if (!v.trim()) { toast('넣을 글자를 적어 주세요'); return; } } setCell(v); return; }
  if (t.matches('td.c[data-r]')) { if (saving) return; sel = { r: +t.dataset.r, i: +t.dataset.i }; draw(); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'pw') doLogin();
  if (e.key === 'Enter' && e.target.id === 'pin2' && e.target.value.trim()) setCell(e.target.value);
  if (e.key === 'Escape' && sel) { sel = null; draw(); }
});

// ---------- 로그인 (허브와 같은 계정) → 📊 결산 4자리
function drawLogin() {
  $('main').innerHTML = '<div class="card"><h2>로그인</h2><div class="seg">' + ROLES.map((r, i) => '<button data-who="' + i + '" aria-pressed="' + (login.who === i) + '">' + r.label + '</button>').join('') + '</div>' +
    '<input class="t" id="pw" type="password" autocomplete="current-password" placeholder="비밀번호">' + (login.err ? '<p class="err">' + esc(login.err) + '</p>' : '') +
    '<button class="big" id="doLogin"' + (login.busy ? ' disabled' : '') + '>' + (login.busy ? '확인 중…' : '들어가기') + '</button>' +
    '<p class="note">허브와 같은 계정이에요. 허브에서 로그인했으면 이 화면은 안 나와요. 들어간 뒤 📊 결산 4자리를 한 번 더 물어요.</p></div>';
}
async function doLogin() {
  const pw = ($('pw') || {}).value || '';
  if (!pw) { login.err = '비밀번호를 적어 주세요.'; drawLogin(); return; }
  login.busy = true; login.err = ''; drawLogin();
  try { await DB.signInEmail(ROLES[login.who].email, pw); } catch (e) { login.err = /network|offline/i.test(String(e && (e.code || e.message))) ? '인터넷 연결을 확인해 주세요.' : '비밀번호가 맞지 않아요.'; }
  login.busy = false; if (!role) drawLogin();
}
DB.onUser(async u => {
  role = roleOf(u);
  $('who').textContent = role ? role.label : '';
  if (u && !u.anon && !role) login.err = '지금 로그인된 계정은 이 화면을 볼 수 없어요 (소장 · 부소장만). 아래에서 다시 들어가 주세요.';
  if (!role) { passed = false; drawLogin(); return; }
  if (!passed) {
    $('main').innerHTML = '<div class="card"><p class="note" style="margin:0">📊 결산 비밀번호를 확인해요…</p></div>';
    const P = await import('../pin.js?v=2026.12.01-11');
    passed = await P.gate('사우나 · 미화 스케줄', 'close').catch(() => false);
    if (!passed) { location.replace('../'); return; }
  }
  open();
});
window.__handv = { get rec() { return rec; }, get ym() { return ym; } };
