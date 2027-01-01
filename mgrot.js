// 🕗 관리자 대휴, OT (2027-01-01 소장님) — 허브 📊 결산 안. 소장님 엑셀 「현장 관리자 대휴 관리」 자리
//   관리자가 OT 를 앱에 적으면(hub/ot/ 또는 여기) → 소장님이 확인 → 8시간마다 대휴 1일 → 다음 달로 저절로 이월
//   셈 · 저장 모양 · 적는 창은 ot/core.js (휴대폰 화면과 같은 것)
import * as M from './ot/core.js?v=2027.01.01-14';

export function setupMgrOt(c) {
  const { S, XW } = c, { esc, num, sgn, ymTxt, dTxt, shiftYm } = M;
  const thisYm = () => c.ymd().slice(0, 7), me = () => ({ label: c.who(), uid: c.uid() }), sojang = () => c.who() === '소장';
  const st = { ym: thisYm(), base: undefined, E: undefined, err: '', on: false, busy: false };
  const ppl = () => (st.base && st.base.ppl) || {}, rest = () => (st.base && st.base.r) || {};
  const live = () => (st.E || []).filter(e => !e.x);
  const ord = (a, b) => M.JOBS.indexOf(a[1].job) - M.JOBS.indexOf(b[1].job) || (a[1].nm < b[1].nm ? -1 : 1);
  const people = ym => Object.entries(ppl()).filter(x => M.active(x[1], ym)).sort(ord);
  const wait = () => live().filter(e => !e.ok && ppl()[e.p]).sort((a, b) => (a.d < b.d ? -1 : 1));
  const all = () => people(st.ym).map(([id, p]) => ({ id, p, f: M.flow(id, p, rest(), live(), st.ym)[st.ym] }));
  const onErr = e => { st.err = e && e.code === 'permission-denied' ? 'rule' : String(e && (e.code || e.message) || e); st.on = false; c.draw(); };
  function start() {
    if (st.on) return; st.on = true; st.err = ''; (st.offs || []).forEach(f => f && f());
    st.offs = [S.listenDoc('mgrot/base', d => { st.base = d; c.draw(); }, onErr), S.listenQuery('mgrot_e', [], L => { st.E = L.map(x => Object.assign({ id: x.id }, x.data)); c.draw(); }, onErr)];
  }
  M.css();
  if (!document.getElementById('mg-css')) { const s = document.createElement('style'); s.id = 'mg-css'; s.textContent =
    '@media (min-width:900px){.mg-w{width:min(1240px,calc(100vw - 48px));position:relative;left:50%;transform:translateX(-50%);box-sizing:border-box}}' +
    '.mg-w{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}.mg-w>.card{margin:0}.mg-note{border-radius:14px;padding:12px 14px;margin:0;font-size:14.5px;line-height:1.55;background:#FDF3DC;color:#6B4600}.mg-note button{border:0;background:none;font-family:inherit;font-weight:800;font-size:14.5px;color:#1D3A6E;text-decoration:underline;cursor:pointer;padding:4px}' +
    '.mg-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:12px}' +
    '.mg-p{background:#fff;border:1px solid var(--line);border-radius:18px;padding:18px;box-shadow:var(--shadow);display:flex;flex-direction:column;min-width:0}.mg-p header{display:flex;align-items:center;gap:6px;font-size:15px;color:var(--muted)}.mg-p header b{font-size:19px;color:var(--ink)}.mg-p header button{margin-left:auto;border:0;background:none;color:var(--muted);font-family:inherit;font-weight:600;font-size:13.5px;cursor:pointer;min-height:36px;padding:0 4px;text-decoration:underline}' +
    '.mg-big{font-size:38px;font-weight:800;line-height:1.1;color:var(--navy);margin:10px 0 2px}.mg-big small{font-size:17px;font-weight:700;margin-left:2px}.mg-big span{font-size:14px;font-weight:600;color:var(--muted);margin-left:8px}.mg-big.neg{color:var(--warn)}' +
    '.mg-ot{margin:12px 0 0;font-size:14px;color:var(--muted)}.mg-ot b{color:var(--ink);font-size:15px}' +
    '.mg-l{list-style:none;margin:14px 0 0;padding:10px 0 0;border-top:1px solid var(--line);font-size:14.5px}.mg-l li{display:flex;align-items:center;gap:8px;min-height:32px}.mg-l li>b{margin-left:auto;white-space:nowrap;font-size:15.5px}.mg-l small{color:var(--muted);font-size:13px}.mg-l button{border:1.5px solid var(--line);background:#fff;border-radius:9px;min-height:32px;padding:2px 10px;font-family:inherit;font-weight:700;font-size:13px;color:var(--brand);cursor:pointer;white-space:nowrap}.mg-l button.need{background:#FDF3DC;border-color:#E8C76A;color:#6B4600}' +
    '.mg-b{display:grid;grid-template-columns:1.4fr 1fr;gap:8px;margin-top:auto;padding-top:14px}.mg-b button{min-height:50px;border-radius:13px;border:1.5px solid var(--line);background:#fff;font-family:inherit;font-weight:800;font-size:15.5px;color:var(--ink);cursor:pointer}.mg-b button.mo-go{background:var(--brand);border-color:var(--brand);color:#fff}' +
    '.mg-r{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line);font-size:15px;min-width:0}.mg-r:first-of-type{border-top:0}.mg-r .t{flex:1;min-width:0;line-height:1.45}.mg-r .t small{display:block;color:var(--muted);font-size:13.5px;overflow-wrap:anywhere}.mg-r button{flex:none;min-height:42px;border-radius:11px;border:1.5px solid var(--line);background:#fff;padding:4px 14px;font-family:inherit;font-weight:700;font-size:14px;cursor:pointer;color:var(--ink)}.mg-r button.ok{background:var(--ok);border-color:var(--ok);color:#fff}' +
    '.mg-h{display:flex;align-items:center;gap:10px;margin:0 0 6px}.mg-h h2{margin:0;flex:1}.mg-h button{min-height:42px;border:0;border-radius:11px;background:var(--ok);color:#fff;font-family:inherit;font-weight:800;font-size:14.5px;padding:4px 16px;cursor:pointer}' +
    '.mg-a{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px}.mg-a .big-btn{margin:0}.mg-st{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:0 12px;padding:12px 0;border-top:1px solid var(--line)}.mg-st label,.mg-from{display:block;font-size:13.5px;font-weight:700;color:var(--muted)}.mg-st input,.mg-from input{display:block;width:100%;box-sizing:border-box;min-height:46px;margin:5px 0 8px;border:1.5px solid var(--line);border-radius:12px;padding:6px 12px;font-family:inherit;font-weight:700;font-size:16px;background:#fff;color:var(--ink)}.mg-from{max-width:220px}' +
    '.mg-cv{width:100%;height:auto;display:block;border:1px solid var(--line);border-radius:12px}.mo-pop.wide{max-width:620px}';
    document.head.appendChild(s); }

  // ---------- 화면
  const S0 = { from: shiftYm(thisYm(), -1), rows: M.JOBS.map(job => ({ job, nm: '', d0: '', h0: '' })), err: '' };   // 처음 한 번 넣는 칸 (다시 그려도 적던 글자 그대로)
  function setupHtml() {
    return '<div class="card"><h2>처음 한 번만 넣어 주세요</h2><p class="note" style="margin:0 0 14px">지금 쓰시는 대휴 현황표 숫자를 옮기면 그 다음부터는 다음 달 이월까지 저절로 돼요.</p>' +
      '<label class="mg-from">어느 달부터 앱으로 할까요?<input type="month" data-ms="from" value="' + esc(S0.from) + '" max="' + thisYm() + '"></label>' +
      '<p class="note" style="margin:4px 0 10px">엑셀에서 그 달의 「전월이월 대휴」와 「전월이월 잔여시간」을 적으면 돼요. 미리 당겨 쓴 분은 앞에 − 를 붙여 주세요.</p>' +
      S0.rows.map((r, i) => '<div class="mg-st"><label>' + r.job + ' 이름<input data-ms="nm" data-i="' + i + '" maxlength="20" autocomplete="off" value="' + esc(r.nm) + '"></label><label>전월이월 대휴 (일)<input data-ms="d0" data-i="' + i + '" inputmode="text" autocomplete="off" placeholder="0" value="' + esc(r.d0) + '"></label><label>전월이월 잔여시간<input data-ms="h0" data-i="' + i + '" inputmode="decimal" autocomplete="off" placeholder="0" value="' + esc(r.h0) + '"></label></div>').join('') +
      (S0.err ? '<p class="err" role="alert">' + esc(S0.err) + '</p>' : '') + '<button class="big-btn" style="margin-top:8px" data-mg="setup">시작하기</button></div>';
  }
  function cardHtml(x) {
    const { id, p, f } = x, left = M.H8 - f.hOut, cur = st.ym === thisYm(), a = ' data-id="' + esc(id) + '"', wt = [f.wOt ? 'OT ' + num(f.wOt) + '시간' : '', f.wUse ? '쓴 대휴 ' + num(f.wUse) + '일' : ''].filter(Boolean).join(', ');
    return '<section class="mg-p" data-person="' + esc(p.nm) + '"><header><b>' + esc(p.nm) + '</b>' + esc(p.job) + '<button data-mg="person"' + a + ' aria-label="' + esc(p.nm) + ' 정보 고치기">정보</button></header>' +
      '<div class="mg-big' + (f.out < 0 ? ' neg' : '') + '">' + num(f.out) + '<small>일</small><span>' + (f.out < 0 ? '미리 쓴 대휴' : '남은 대휴') + '</span></div>' +
      '<div class="mg-ot">' + M.seg8(f.hOut) + '<b>OT ' + num(f.hOut) + '시간 모임</b>, ' + num(left) + '시간 더 모이면 대휴 1일' + (wt ? '<br>확인 기다림: ' + wt : '') + '</div>' +
      '<ul class="mg-l"><li>지난달까지<b>' + num(f.carry) + '일</b></li>' +
      '<li><span>덜 쉰 날 <small>토일 ' + f.we + '일' + (f.rest != null ? ', 쉰 날 ' + num(f.rest) + '일' : '') + '</small></span><button data-mg="rest"' + a + (f.rest == null && !cur ? ' class="need"' : '') + '>' + (f.rest == null ? '쉰 날 적기' : '고치기') + '</button><b>' + (f.rest == null ? (cur ? '월말에' : '미입력') : sgn(f.diff) + '일') + '</b></li>' +
      '<li><span>OT로 생긴 대휴 <small>' + num(f.hIn) + ' + ' + num(f.ot) + '시간</small></span><b>' + sgn(f.k) + '일</b></li><li>쓴 대휴<b>' + (f.use ? '−' : '') + num(f.use) + '일</b></li></ul>' +
      '<div class="mg-b"><button class="mo-go" data-mg="ot"' + a + '>OT 적기</button><button data-mg="use"' + a + '>대휴 썼어요</button></div></section>';
  }
  const row = (e, btn) => { const p = ppl()[e.p] || { nm: '?', job: '' }; return '<div class="mg-r"><div class="t"><b>' + esc(p.nm) + '</b> ' + dTxt(e.d) + ' <b>' + (e.k === 'ot' ? 'OT ' + num(e.v) + '시간' : '대휴 ' + num(e.v) + '일 씀') + '</b><small>' + esc(e.memo || '') + (e.by && e.by !== p.job ? (e.memo ? ', ' : '') + esc(e.by) + ' 입력' : '') + (e.ok ? '' : btn ? '' : ' (확인 전)') + '</small></div>' + btn + '<button data-mg="edit" data-id="' + esc(e.id) + '">고치기</button></div>'; };
  function html() {
    start();
    if (st.err === 'rule') return '<div class="card"><h2>아직 켜지지 않았어요</h2><p class="note" style="margin:0 0 12px">파이어베이스 규칙(v66)을 게시하면 바로 쓸 수 있어요.</p><button class="big-btn sec" data-mg="retry">다시 확인</button></div>';
    if (st.err) return '<div class="card"><p class="err" style="margin:0 0 12px">자료를 못 읽었어요: ' + esc(st.err) + '</p><button class="big-btn sec" data-mg="retry">다시 읽기</button></div>';
    if (st.base === undefined || st.E === undefined) return '<div class="card"><p class="note" style="margin:0">읽는 중…</p></div>';
    if (!Object.keys(ppl()).length) return setupHtml();
    const A = all(), W = wait(), first = Object.values(ppl()).map(p => p.from).sort()[0], prev = shiftYm(thisYm(), -1);
    const miss = people(prev).filter(([id]) => !(rest()[prev] && rest()[prev][id] != null)).map(x => x[1].nm);
    let h = '<div class="mg-w"><div class="card"><div class="cl-ym"><button class="ds-nav ref" data-mg="prev" aria-label="이전 달"' + (st.ym <= first ? ' disabled' : '') + '>‹</button><b>' + ymTxt(st.ym) + '</b><button class="ds-nav ref" data-mg="next" aria-label="다음 달"' + (st.ym >= thisYm() ? ' disabled' : '') + '>›</button></div></div>';
    if (W.length) h += '<div class="card"><div class="mg-h"><h2>확인할 기록 ' + W.length + '건</h2>' + (sojang() && W.length > 1 ? '<button data-mg="okall"' + (st.busy ? ' disabled' : '') + '>모두 확인</button>' : '') + '</div>' + (sojang() ? '' : '<p class="note" style="margin:0 0 4px">소장님이 확인하면 대휴에 반영돼요.</p>') +
      W.map(e => row(e, sojang() ? '<button class="ok" data-mg="ok" data-id="' + esc(e.id) + '"' + (st.busy ? ' disabled' : '') + '>확인</button>' : '')).join('') + '</div>';
    if (miss.length && st.ym === thisYm()) h += '<div class="mg-note">' + ymTxt(prev) + '에 쉰 날을 아직 안 적었어요: ' + esc(miss.join(', ')) + '<button data-mg="prev">' + (+prev.slice(5)) + '월로 가기</button></div>';
    h += A.length ? '<div class="mg-g">' + A.map(cardHtml).join('') + '</div>' : '<div class="card"><p class="note" style="margin:0">이 달에 해당하는 분이 없어요.</p></div>';
    const L = live().filter(e => e.d.slice(0, 7) === st.ym && ppl()[e.p]).sort((a, b) => (a.d < b.d ? 1 : -1));
    h += '<div class="card"><h2>' + (+st.ym.slice(5)) + '월 기록</h2>' + (L.length ? L.map(e => row(e, '')).join('') : '<p class="note" style="margin:0">아직 적은 OT나 대휴가 없어요.</p>') + '</div>' +
      '<div class="card"><div class="mg-a"><button class="big-btn sec" data-mg="img">현황 이미지 (단톡 전파)</button><button class="big-btn sec" data-mg="xlsx">엑셀로 받기</button><button class="big-btn sec" data-mg="person">사람 추가</button></div>' +
      '<p class="note" style="margin:12px 0 0">관리자분들은 휴대폰에서 <a href="./ot/" style="font-weight:700">OT 적기 화면</a>으로 직접 적을 수 있어요. 국공휴일 출근은 1.5배 수당으로 따로 정산해서 여기서는 안 세요.</p></div></div>';
    return h;
  }

  // ---------- 저장
  const numIn = v => { const t = String(v == null ? '' : v).replace(/[−–]/g, '-').replace(/[\s일시간]/g, '').replace(',', '.'); return t === '' ? 0 : /^-?\d+(\.\d+)?$/.test(t) ? Math.round(Number(t) * 100) / 100 : NaN; };
  const names = P => ({ ppl: Object.fromEntries(Object.entries(P).map(([k, p]) => [k, { nm: p.nm, job: p.job, from: p.from, end: p.end || '' }])) });
  const savePpl = add => S.batch([{ op: 'merge', path: 'mgrot/base', data: { ppl: add, at: S.SERVER_TIME, by: c.who() } }, { op: 'set', path: 'mgrot/names', data: names(Object.assign({}, ppl(), add)) }]);
  const newId = () => 'p' + Math.random().toString(36).slice(2, 9);
  const say = (r, m) => M.toast(r === 'wait' ? '인터넷이 느려요. 연결되면 저절로 올라가요.' : m);
  async function setup() {
    const add = {}; S0.err = '';
    if (!/^\d{4}-\d{2}$/.test(S0.from) || S0.from > thisYm()) S0.err = '시작하는 달을 골라 주세요.';
    S0.rows.forEach(r => { const nm = r.nm.trim(); if (!nm) { if ((r.d0 || r.h0) && !S0.err) S0.err = r.job + ' 이름을 적어 주세요.'; return; } const d0 = numIn(r.d0), h0 = numIn(r.h0);
      if (isNaN(d0) || isNaN(h0) || h0 < 0) S0.err = S0.err || nm + ' 님 숫자를 다시 봐 주세요.'; add[newId()] = { nm, job: r.job, from: S0.from, d0, h0, end: '' }; });
    if (!S0.err && !Object.keys(add).length) S0.err = '이름을 한 분이라도 적어 주세요.';
    if (S0.err) { c.draw(); return; }
    try { const r = await M.settled(savePpl(add)); st.ym = S0.from; c.draw(); say(r, '시작했어요. 이제 OT를 적어 주세요.'); } catch (e) { S0.err = M.errTxt(e); c.draw(); }
  }
  const okd = e => { const { id, pending, ...d } = e; void id; void pending; return Object.assign(d, { ok: true, okBy: c.who(), uid: c.uid(), at: S.SERVER_TIME }); };
  async function confirmE(L) {
    if (st.busy || !L.length) return; st.busy = true; c.draw();
    try { const r = await M.settled(S.batch(L.map(e => ({ op: 'set', path: 'mgrot_e/' + e.id, data: okd(e) })))); say(r, L.length + '건 확인했어요'); } catch (e) { M.toast(M.errTxt(e)); }
    st.busy = false; c.draw();
  }
  function openRest(id) {
    const ym = st.ym, p = ppl()[id], f = M.flow(id, p, rest(), live(), ym)[ym]; let v = f.rest != null ? f.rest : f.we;
    const P = M.popup('<h3>' + (+ym.slice(5)) + '월에 며칠 쉬었나요?</h3><p class="sub">' + esc(p.nm) + ' ' + esc(p.job) + '. 한 달 전체 쉰 날이에요.<br>대휴와 연차로 쉰 날은 빼고 적어 주세요.</p><div class="mo-step"><button type="button" data-s="-1" aria-label="하루 줄이기">−</button><input inputmode="decimal" aria-label="쉰 날" value="' + v + '"><button type="button" data-s="1" aria-label="하루 늘리기">+</button></div><div class="mo-pv" aria-live="polite"></div><p class="mo-er" role="alert"></p><div class="mo-row"><button type="button" data-x="1">닫기</button><button type="button" class="mo-go">저장</button></div>' + (f.rest != null ? '<button type="button" class="mo-del">적은 숫자 비우기</button>' : ''), '쉰 날 적기');
    const inp = P.$('input'), good = () => inp.value.trim() !== '' && v >= 0 && v <= M.nDays(ym);
    const pv = () => { v = numIn(inp.value); const d = f.we - v; P.$('.mo-pv').innerHTML = good() ? '토일 ' + f.we + '일 − 쉰 날 ' + num(v) + '일 = <b>' + (d > 0 ? '대휴 ' + num(d) + '일 생겨요' : d < 0 ? '대휴 ' + num(-d) + '일 빠져요' : '그대로예요') + '</b>' : '숫자를 적어 주세요.'; };
    const put = async x => { P.bg._busy = true; P.box.querySelectorAll('button').forEach(b => { b.disabled = true; });
      try { const r = await M.settled(S.merge('mgrot/base', { r: { [ym]: { [id]: x } }, at: S.SERVER_TIME, by: c.who() })); M.closePop(); say(r, p.nm + (x == null ? ' 쉰 날을 비웠어요' : ' 쉰 날 ' + num(x) + '일 저장했어요')); }
      catch (e) { P.bg._busy = false; P.box.querySelectorAll('button').forEach(b => { b.disabled = false; }); P.$('.mo-er').textContent = M.errTxt(e); } };
    P.box.addEventListener('input', pv); P.box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.s) { inp.value = Math.max(0, Math.min(M.nDays(ym), (numIn(inp.value) || 0) + Number(b.dataset.s))); pv(); } else if (b.classList.contains('mo-del')) put(null); else if (b.classList.contains('mo-go')) { pv(); if (good()) put(v); else P.$('.mo-er').textContent = '0일에서 ' + M.nDays(ym) + '일 사이로 적어 주세요.'; } });
    pv();
  }
  function openPerson(id) {
    const p = id ? ppl()[id] : { nm: '', job: '파트장', from: thisYm(), d0: 0, h0: 0, end: '' };
    const P = M.popup('<h3>' + (id ? esc(p.nm) + ' 정보' : '사람 추가') + '</h3><p class="sub">시작 숫자를 고치면 그 뒤 달이 모두 다시 계산돼요.</p><label class="f">이름<input id="mp-n" maxlength="20" autocomplete="off" value="' + esc(p.nm) + '"></label><label class="f">직급<select id="mp-j">' + M.JOBS.map(j => '<option' + (j === p.job ? ' selected' : '') + '>' + j + '</option>').join('') + '</select></label>' +
      '<label class="f">시작 달<input id="mp-f" type="month" max="' + thisYm() + '" value="' + esc(p.from) + '"></label><label class="f">시작할 때 남은 대휴 (일)<input id="mp-d" autocomplete="off" value="' + p.d0 + '"></label><label class="f">시작할 때 모인 OT (시간)<input id="mp-h" inputmode="decimal" autocomplete="off" value="' + p.h0 + '"></label>' +
      (id ? '<label class="f">퇴사, 이동한 분은 마지막 달 (재직 중이면 비움)<input id="mp-e" type="month" value="' + esc(p.end || '') + '"></label>' : '') + '<p class="mo-er" role="alert"></p><div class="mo-row"><button type="button" data-x="1">닫기</button><button type="button" class="mo-go">저장</button></div>', '사람 정보');
    P.$('.mo-go').addEventListener('click', async () => {
      const q = { nm: P.$('#mp-n').value.trim(), job: P.$('#mp-j').value, from: P.$('#mp-f').value, d0: numIn(P.$('#mp-d').value), h0: numIn(P.$('#mp-h').value), end: id ? P.$('#mp-e').value : '' }, err = m => { P.$('.mo-er').textContent = m; };
      if (!q.nm) return err('이름을 적어 주세요.'); if (!/^\d{4}-\d{2}$/.test(q.from) || q.from > thisYm()) return err('시작 달을 골라 주세요.'); if (isNaN(q.d0) || isNaN(q.h0) || q.h0 < 0) return err('숫자를 다시 봐 주세요.'); if (q.end && q.end < q.from) return err('마지막 달이 시작 달보다 빨라요.');
      const old = id ? live().filter(e => e.p === id && e.d.slice(0, 7) < q.from).length : 0; if (old) return err('그 전 달에 적은 기록이 ' + old + '건 있어서 시작 달을 늦출 수 없어요.');
      P.bg._busy = true; P.$('.mo-go').disabled = true;
      try { const r = await M.settled(savePpl({ [id || newId()]: q })); M.closePop(); say(r, q.nm + ' 님 저장했어요'); } catch (e) { P.bg._busy = false; P.$('.mo-go').disabled = false; err(M.errTxt(e)); }
    });
  }
  const openE = (k, id, cur) => { const p = ppl()[id]; if (p) M.openEntry({ S, me: me(), k, p: id, cur, ppl: { [id]: p }, today: c.ymd(), d: st.ym === thisYm() ? c.ymd() : st.ym + '-' + M.nDays(st.ym), calc: true, entries: live, rest }); };

  // ---------- 현황 이미지 (엑셀 「전파카드」 자리)
  function card() {
    const A = all(), W = 1080, H = 190 + A.length * 250 + 70, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), F = (w, s) => { g.font = w + ' ' + s + 'px "Noto Sans KR","Malgun Gothic",sans-serif'; };
    const T = (t, x, y, w, s, col, al) => { F(w, s); g.fillStyle = col; g.textAlign = al || 'left'; g.fillText(t, x, y); }, box = (x, y, w, h, r, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
    g.fillStyle = '#F4F6F9'; g.fillRect(0, 0, W, H); g.fillStyle = '#10233F'; g.fillRect(0, 0, W, 150);
    T('관리자 대휴 현황', 48, 72, 800, 44, '#fff'); T(ymTxt(st.ym) + (st.ym === thisYm() ? ' ' + dTxt(c.ymd()) + ' 기준' : ' 마감 기준'), 48, 118, 500, 26, '#CBD6E6');
    A.forEach(({ p, f }, i) => { const y = 180 + i * 250; box(40, y, W - 80, 230, 22, '#fff');
      T(p.nm, 76, y + 62, 800, 38, '#111827'); F(800, 38); const nw = g.measureText(p.nm).width; T(p.job, 76 + nw + 14, y + 62, 500, 26, '#4B5563');
      T(num(f.out) + '일', W - 76, y + 66, 800, 50, f.out < 0 ? '#B23A48' : '#1D3A6E', 'right'); T(f.out < 0 ? '미리 쓴 대휴' : '남은 대휴', W - 76, y + 100, 500, 22, '#4B5563', 'right');
      [['지난달까지', num(f.carry) + '일'], ['덜 쉰 날', f.rest == null ? '미입력' : sgn(f.diff) + '일'], ['OT 대휴', sgn(f.k) + '일'], ['쓴 대휴', num(f.use) + '일'], ['모인 OT', num(f.hOut) + '시간']].forEach((q, j) => { const x = 76 + j * 188; T(q[0], x, y + 150, 500, 22, '#4B5563'); T(q[1], x, y + 190, 700, 30, '#111827'); }); });
    T('OT 8시간 = 대휴 1일. 국공휴일 출근은 수당으로 따로 정산', 48, H - 34, 500, 22, '#4B5563'); return cv;
  }
  async function openImg() {
    try { await document.fonts.load('800 38px "Noto Sans KR"', '대휴'); await document.fonts.ready; } catch (e) { /* 기본 글꼴 */ }
    const cv = card(), P = M.popup('<h3>현황 이미지</h3><p class="sub">복사한 뒤 단톡방에 붙여 넣으면 돼요.</p><div class="cvb"></div><div class="mo-row"><button type="button" data-x="1">닫기</button><button type="button" data-sv="1">저장</button><button type="button" class="mo-go">복사</button></div>', '현황 이미지');
    P.box.classList.add('wide'); cv.className = 'mg-cv'; P.$('.cvb').appendChild(cv); const blob = new Promise(r => cv.toBlob(r, 'image/png'));
    const save = async () => dl(await blob, '관리자_대휴_현황_' + st.ym + '.png');
    P.$('[data-sv]').addEventListener('click', save); P.$('.mo-go').addEventListener('click', async () => { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': await blob })]); M.toast('복사했어요. 단톡방에 붙여 넣으세요.'); } catch (e) { M.toast('복사가 안 되는 기기라 파일로 저장했어요.'); save(); } });
  }
  function dl(b, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }

  // ---------- 엑셀 (소장님 「대휴관리」 시트와 같은 칸, 수식 그대로)
  function sheets() {
    const A = all(), hd = { b: 1, c: '#FFFFFF', bg: '#10233F', h: 'center', wrap: 1, bd: 'all' }, n = (v, f, o) => ({ v, f, s: Object.assign({ h: 'center', bd: 'all', nf: '0.##;-0.##;0' }, o) }), t = v => ({ v, s: { h: 'center', bd: 'all' } }), Y = { bg: '#FFF9DB' }, G = { bg: '#F2F4F7' };
    const top = ['이름', '직급', '전월이월\n대휴(일)', '휴무일수 기준 대휴', '', '', '추가근무시간 기준 대휴 (8H = 1일)', '', '', '', '', '당월 대휴\n발생 계(일)', '대휴\n사용일수', '익월이월\n대휴잔여(일)', '비고'], sub = ['', '', '', '당월\n토일수', '실제\n휴무일수', '휴무차이\n대휴(일)', '전월이월\n잔여시간', '당월\n추가근무(H)', '누적\n시간', '시간대휴\n발생(일)', '익월이월\n잔여시간', '', '', '', ''];
    const rows = [[{ v: '현장 관리자(소장/부소장/파트장) 대휴 관리', s: 'title2' }], [{ v: ymTxt(st.ym) + ' 마감 기준', s: 'sub' }], [], top.map(v => ({ v, s: hd })), sub.map(v => ({ v, s: hd }))];
    A.forEach(({ p, f }) => { const r = rows.length + 1, use = f.list.filter(e => e.k === 'use' && e.ok);
      rows.push([t(p.nm), t(p.job), n(f.carry, '', Y), n(f.we, '', G), f.rest == null ? n('', '', Y) : n(f.rest, '', Y), n(f.diff, 'IF(E' + r + '="",0,D' + r + '-E' + r + ')', G), n(f.hIn, '', Y), n(f.ot, '', Y), n(f.sum, 'ROUND(G' + r + '+H' + r + ',2)', G), n(f.k, 'INT(I' + r + '/8)', G), n(f.hOut, 'ROUND(I' + r + '-J' + r + '*8,2)', G), n(f.gen, 'F' + r + '+J' + r, G), n(f.use, '', Y), n(f.out, 'C' + r + '+L' + r + '-M' + r, Object.assign({ b: 1 }, G)),
        { v: (f.rest == null ? '실제 휴무일수 미입력. ' : '') + use.map(e => dTxt(e.d) + ' 대휴 ' + num(e.v) + '일').join(', '), s: { bd: 'all', wrap: 1, sz: 9 } }]); });
    rows.push([], [{ v: '국공휴일 출근은 1.5배 별도 수당으로 정산되며 대휴 계산과 무관함. 노란 칸 = 앱 입력값, 회색 칸 = 자동 계산', s: 'sub' }]);
    const merge = ['A1:O1', 'A2:O2', 'D4:F4', 'G4:K4'].concat(['A', 'B', 'C', 'L', 'M', 'N', 'O'].map(x => x + '4:' + x + '5')), h = { 0: 30, 3: 30, 4: 32 }; A.forEach((_, i) => { h[5 + i] = 28; });
    const L = live().filter(e => e.d.slice(0, 7) === st.ym && ppl()[e.p]).sort((a, b) => (a.d < b.d ? -1 : 1));
    const r2 = [[{ v: ymTxt(st.ym) + ' OT, 대휴 기록', s: 'title2' }], [], ['날짜', '이름', '직급', '구분', '시간/일수', '내용', '확인'].map(v => ({ v, s: hd }))].concat(L.map(e => [t(e.d), t(ppl()[e.p].nm), t(ppl()[e.p].job), t(e.k === 'ot' ? 'OT' : '대휴 사용'), n(e.v), { v: e.memo, s: { bd: 'all', wrap: 1 } }, t(e.ok ? '확인' : '확인 전')]));
    return [{ name: '대휴관리', rows, merge, heights: h, cols: [10, 9, 10, 8, 9, 10, 10, 12, 8, 10, 10, 12, 9, 13, 30] }, { name: 'OT, 대휴 기록', rows: r2, merge: ['A1:G1'], heights: { 0: 30 }, cols: [13, 11, 10, 11, 11, 46, 10], freeze: 3 }];
  }

  document.addEventListener('input', e => { const t = e.target, k = t && t.dataset && t.dataset.ms; if (!k) return; if (k === 'from') S0.from = t.value; else S0.rows[+t.dataset.i][k] = t.value; });
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-mg]'); if (!t) return; const k = t.dataset.mg, id = t.dataset.id, E = id && live().find(x => x.id === id);
    if (k === 'prev') { st.ym = shiftYm(st.ym, -1); c.draw(); } else if (k === 'next') { if (st.ym < thisYm()) st.ym = shiftYm(st.ym, 1); c.draw(); }
    else if (k === 'retry') { st.err = ''; st.on = false; c.draw(); } else if (k === 'setup') setup();
    else if (k === 'ot' || k === 'use') openE(k, id); else if (k === 'rest') openRest(id); else if (k === 'person') openPerson(id || '');
    else if (k === 'edit' && E) { if (E.ok && !sojang()) M.toast('소장님 확인이 끝난 기록이라 소장님만 고칠 수 있어요.'); else openE(E.k, E.p, E); }
    else if (k === 'ok' && E) confirmE([E]); else if (k === 'okall') confirmE(wait());
    else if (k === 'img') openImg(); else if (k === 'xlsx') dl(XW.book(sheets()), '관리자_대휴관리_' + st.ym + '.xlsx');
  });
  return { html };
}
