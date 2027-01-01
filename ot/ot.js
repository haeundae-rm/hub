// hub/ot/ — 🕗 관리자 OT 적기 (2027-01-01 소장님: 게시판에 적던 OT 를 관리자가 앱으로). 소장 · 부소장 · 파트장 계정
//   적으면 「확인 전」 → 소장님이 허브 결산 「관리자 대휴, OT」에서 확인 → 대휴에 반영. 확인 전까지는 본인이 고치고 지울 수 있음
//   파트장 계정은 다른 분도 같이 쓰는 점검자 계정이라 남은 대휴는 안 보여 줌 (규칙도 막음)
import * as S from '../../rm/app/store.js';
import * as M from './core.js?v=2027.01.01-14';
const { esc, num, ymTxt, dTxt, shiftYm } = M, $ = id => document.getElementById(id);
const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), thisYm = () => today().slice(0, 7);
const st = { role: null, uid: '', base: undefined, names: undefined, E: undefined, err: '', ym: thisYm(), pick: '', who: 1, lerr: '', busy: false, offs: [] };
const ppl = () => (st.role.boss ? st.base && st.base.ppl : st.names && st.names.ppl) || {}, rest = () => (st.base && st.base.r) || {}, live = () => (st.E || []).filter(e => !e.x);
const mine = () => Object.fromEntries(Object.entries(ppl()).filter(x => x[1].job === st.role.label && M.active(x[1], thisYm())));
const pid = () => { const k = Object.keys(mine()); return k.length === 1 ? k[0] : k.includes(st.pick) ? st.pick : ''; };
function loginHtml() {
  return '<form class="card login" id="lf"><h2>들어가기</h2><div class="seg">' + M.ROLES.map((r, i) => '<button type="button" data-who="' + i + '" aria-pressed="' + (st.who === i) + '">' + r.label + '</button>').join('') + '</div><input type="password" id="pw" autocomplete="current-password" placeholder="비밀번호" aria-label="비밀번호">' + (st.lerr ? '<p class="err" role="alert">' + esc(st.lerr) + '</p>' : '') + '<button class="b"' + (st.busy ? ' disabled' : '') + '>' + (st.busy ? '확인 중…' : '들어가기') + '</button></form>';
}
function draw() {
  $('out').hidden = !st.role; $('back').hidden = !!st.role && !st.role.boss;
  const m = $('main'); if (!st.role) { m.innerHTML = loginHtml(); return; }
  const ready = st.E !== undefined && (st.role.boss ? st.base : st.names) !== undefined, P = ready && !st.err ? mine() : {}, ids = Object.keys(P), id = ready && !st.err ? pid() : '', p = P[id];
  if (st.err) { m.innerHTML = '<div class="card"><h2>' + (st.err === 'rule' ? '아직 켜지지 않았어요' : '자료를 못 읽었어요') + '</h2><p class="note">' + (st.err === 'rule' ? '소장님께 말씀해 주세요.' : esc(st.err)) + '</p></div>'; return; }
  if (!ready) { m.innerHTML = '<div class="card"><p class="note">불러오는 중…</p></div>'; return; }
  if (!ids.length) { m.innerHTML = '<div class="card"><h2>이름이 아직 없어요</h2><p class="note">소장님이 허브 결산의 「관리자 대휴, OT」에 ' + esc(st.role.label) + ' 이름을 넣으면 바로 적을 수 있어요.</p></div>'; return; }
  let h = ''; if (ids.length > 1) h += '<div class="card"><h2>누구세요?</h2><div class="seg" style="margin:0">' + ids.map(i => '<button data-pick="' + esc(i) + '" aria-pressed="' + (i === id) + '">' + esc(P[i].nm) + '</button>').join('') + '</div></div>';
  if (p) {
    h += '<div class="card"><div class="who"><b>' + esc(p.nm) + '</b>' + esc(p.job) + '</div>';
    if (st.role.boss) { const f = M.flow(id, p, rest(), live(), thisYm())[thisYm()]; h += '<div class="big' + (f.out < 0 ? ' neg' : '') + '">' + num(f.out) + '<small>일</small><span>' + (f.out < 0 ? '미리 쓴 대휴' : '남은 대휴') + '</span></div>' + M.seg8(f.hOut) + '<p class="note">OT ' + num(f.hOut) + '시간 모임. ' + num(M.H8 - f.hOut) + '시간 더 모이면 대휴 1일' + (f.wOt ? '<br>확인 기다림 ' + num(f.wOt) + '시간' : '') + '</p>'; }
    else h += '<p class="note">OT를 한 날 바로 적어 주세요. 소장님이 확인하면 대휴로 모여요.</p>';
    h += '<div style="margin-top:16px"><button class="b" data-new="ot">OT 적기</button><button class="b s" data-new="use">대휴 쓴 날 적기</button></div></div>';
    const L = live().filter(e => e.p === id && e.d.slice(0, 7) === st.ym).sort((a, b) => (a.d < b.d ? 1 : -1)), sum = L.filter(e => e.k === 'ot').reduce((s, e) => s + e.v, 0);
    h += '<div class="card"><div class="mh"><button data-ym="-1" aria-label="이전 달"' + (st.ym <= p.from ? ' disabled' : '') + '>‹</button><h2>' + ymTxt(st.ym) + '</h2><button data-ym="1" aria-label="다음 달"' + (st.ym >= thisYm() ? ' disabled' : '') + '>›</button></div><p class="note" style="text-align:center;margin:0 0 10px">적은 OT ' + num(sum) + '시간</p>' +
      (L.length ? L.map(e => '<div class="r"><div class="t"><b>' + dTxt(e.d) + ' ' + (e.k === 'ot' ? 'OT ' + num(e.v) + '시간' : '대휴 ' + num(e.v) + '일 씀') + '</b><small>' + esc(e.memo) + '</small></div><em' + (e.ok ? '' : ' class="w"') + '>' + (e.ok ? '확인됨' : '확인 전') + '</em>' + (!e.ok || st.role.label === '소장' ? '<button data-ed="' + esc(e.id) + '">고치기</button>' : '') + '</div>').join('') : '<p class="note" style="text-align:center;padding:8px 0">이 달에 적은 기록이 없어요.</p>') + '</div>';
  }
  m.innerHTML = h;
}
const open = (k, cur) => { const id = pid(), p = mine()[id]; if (!p) return; M.openEntry({ S, me: { label: st.role.label, uid: st.uid }, k, p: id, cur, ppl: { [id]: p }, today: today(), calc: !!st.role.boss, entries: live, rest, done: x => { st.ym = x.data.d.slice(0, 7) > thisYm() ? thisYm() : x.data.d.slice(0, 7); draw(); } }); };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const D = b.dataset;
  if (b.id === 'out') { S.signOut(); return; }
  if (D.who) { const v = $('pw').value; st.who = +D.who; draw(); $('pw').value = v; $('pw').focus(); } else if (D.pick) { st.pick = D.pick; try { localStorage.setItem('mgrot_me', st.pick); } catch (x) { /* 없어도 됨 */ } draw(); }
  else if (D.new) open(D.new); else if (D.ym) { st.ym = shiftYm(st.ym, +D.ym); draw(); } else if (D.ed) { const c = live().find(x => x.id === D.ed); if (c) open(c.k, c); }
});
document.addEventListener('submit', async e => {
  e.preventDefault(); if (st.busy) return; const pw = $('pw').value; if (!pw) { st.lerr = '비밀번호를 적어 주세요.'; draw(); return; }
  st.busy = true; st.lerr = ''; draw(); try { await S.signInEmail(M.ROLES[st.who].email, pw); } catch (x) { st.lerr = /network/.test(x && x.code || '') ? '인터넷 연결을 확인해 주세요.' : '비밀번호가 맞지 않아요.'; } st.busy = false; if (!st.role) draw();
});
M.css(); try { st.pick = localStorage.getItem('mgrot_me') || ''; } catch (e) { /* 없어도 됨 */ }
const onErr = e => { st.err = e && e.code === 'permission-denied' ? 'rule' : String(e && (e.code || e.message) || e); draw(); };
S.onUser(u => {
  st.offs.forEach(f => f && f()); M.closePop(); Object.assign(st, { base: undefined, names: undefined, E: undefined, err: '', offs: [] });
  st.role = u && !u.anon && M.ROLES.find(r => r.uid === u.uid) || null; st.uid = u ? u.uid : '';
  if (!st.role) { if (u && !u.anon) st.lerr = '이 계정은 이 화면을 쓸 수 없어요. 소장, 부소장, 파트장 계정으로 들어와 주세요.'; draw(); return; }
  st.lerr = ''; draw();
  st.offs = [st.role.boss ? S.listenDoc('mgrot/base', d => { st.base = d; draw(); }, onErr) : S.listenDoc('mgrot/names', d => { st.names = d; draw(); }, onErr),
    S.listenQuery('mgrot_e', st.role.boss ? [] : [['role', '==', '파트장']], L => { st.E = L.map(x => Object.assign({ id: x.id }, x.data)); draw(); }, onErr)];
});
