// hub/rmsched/pub.js — 📢 휴무 게시 · 휴무 미확인자 · 메이드 화면 미리보기 (2026-12-25 부소장님)
// ★ 지금은 시험 중(TEST): 게시한 내용은 rmsched/pub-{월요일} 에만 저장 — 소장 · 부소장만 읽는 곳이라 메이드 앱에는 안 보임 (규칙 추가 없음)
//   { mon, title, at, by, test, rows: [{ id, n, o 신청순, fx 고정, st[7] }], seen: { 줄 id: { at, h } } }
//   h = 확인했을 때의 휴무. 다시 게시해서 휴무가 달라지면 h 가 안 맞아 저절로 미확인으로 돌아옴
// 메이드 앱에 열 때: 메이드가 읽을 수 있는 자리 + 규칙이 따로 필요 (여기 시험 기록은 안 넘어감)
export function setupPub({ DB, C, S, esc, toast, ask, today, copy, isPh, draftOf }) {
  const { DAYS, isNum, addDays, md } = C, $ = id => document.getElementById(id);
  const HID = ['독립', '캔슬'];                       // 공지용과 같음: 빈칸 = 출근
  const OFFS = ['신청', '사유', '휴'];
  const FROM = '2026-12-28';                          // 12/25 부소장님: 12월 5주차(12/28 ~ 1/3)부터 — 그 전 주차엔 버튼 · 칸 모두 안 나옴
  // 12/25 부소장님: 게시한 뒤 고치면 자동 반영 (저장되고 AUTO_MS 뒤 · 개인 · 전체 같이). 초안으로 돌린 동안은 멈춤
  //   한꺼번에 MANY 명 이상 바뀌면(12/18 휴무 통째로 지워진 일 같은 것) 자동으로 안 보내고 「다시 게시」 단추로 확인받음
  const AUTO_MS = 3000, MANY = 15;
  const path = mon => 'rmsched/pub-' + mon;
  const cut = r => ({ id: r.id, n: r.name, o: isNum(r.ord) ? r.ord : null, fx: r.group === '고정', st: r.st.map(s => (HID.includes(s) ? '' : s || '')) });
  const sig = x => x.st.join('|');
  const rowsOf = w => w.rows.filter(r => r.name).map(cut);
  const hm = t => { const d = new Date(t + 9 * 3600e3).toISOString(); return md(d.slice(0, 10)) + ' ' + d.slice(11, 16); };
  const seenOk = (p, x) => { const s = p.seen && p.seen[x.id]; return !!s && s.h === sig(x); };
  const unseen = p => p.rows.filter(x => !seenOk(p, x));
  const clean = s => String(s || '').replace(/\s+/g, '');
  const errMsg = e => String(e && (e.code || e.message) || e);
  // 게시한 뒤 달라진 사람 (휴무 · 신청순 · 이름 · 명단 추가 / 빠짐)
  function changed(p, w) {
    const old = new Map(p.rows.map(x => [x.id, JSON.stringify(x)])), out = [];
    rowsOf(w).forEach(x => { if (old.get(x.id) !== JSON.stringify(x)) out.push(x.n); old.delete(x.id); });
    p.rows.forEach(x => { if (old.has(x.id)) out.push(x.n); });
    return out;
  }

  let V = null;   // 미리보기 상태
  // ---------- 지켜보기 (컴퓨터 두 대에서 같이 봐도 바로 따라옴)
  let unsub = null, busy = false, at = null; const pend = new Map();
  function watch() {
    if (unsub) { try { unsub(); } catch (e) {} unsub = null; }
    S.pub = null; at = S.w ? S.w.mon : null; if (!S.w || S.w.mon < FROM) return;
    const mon = S.w.mon;
    try { unsub = DB.listenDoc(path(mon), d => { if (!S.w || S.w.mon !== mon) return; S.pub = d && Array.isArray(d.rows) ? d : null; if (S.pub) loadOk(); paint(); if (V && S.pub && mon in V.pubs) { V.pubs[mon] = S.pub; drawView(); } }, () => {}); } catch (e) { unsub = null; }
  }
  // 휴대폰 승인(내 근무)된 사람 이름 — 승인 전이면 메이드 앱에서 못 보므로 이름 옆에 표시. 못 읽으면 표시 안 함
  let okAsked = false;
  async function loadOk() {
    if (okAsked) return; okAsked = true;
    try {
      const [dv, pp] = await Promise.all([DB.getQuery('leave_dev', []), DB.getQuery('leave_people', [])]);
      const pids = new Set(), set = new Set();
      dv.forEach(d => { const L = d.data.pids || []; if (!L.length) return; L.forEach(p => pids.add(p)); set.add(clean(d.data.name)); });
      pp.forEach(p => { if (pids.has(p.id)) [p.data.name].concat(p.data.alias || []).forEach(n => set.add(clean(n))); });
      S.okNames = set; paint();
    } catch (e) { okAsked = false; }
  }

  // ---------- 위 띠 버튼 · 미확인자 칸
  function barHtml() {
    const w = S.w, p = S.pub; if (!w || w.mon < FROM) return '';
    const pv = p ? '<button class="sm" data-pub="view" title="메이드 휴대폰에 나올 화면을 미리 봐요">📱 메이드 화면</button>' : '';
    if (!p) return draftOf(w) ? '' : '<button class="pubgo" data-pub="go" title="지금은 시험 중 — 메이드 앱에는 보이지 않아요">📢 게시하기</button><span class="pubt">테스트</span>';
    const ch = changed(p, w);
    const wait = ch.length && !draftOf(w) && ch.length < MANY && pend.has(w.mon);
    return (wait ? `<span class="wst pubok" title="${esc(ch.join(', '))}">바뀐 분 ${ch.length}명 반영 중…</span>`
      : ch.length ? `<span class="wst pubch" title="${esc(ch.join(', '))}">${draftOf(w) ? '초안이라 반영 멈춤 · ' : ''}바뀐 분 ${ch.length}명</span>${draftOf(w) ? '' : '<button class="pubre" data-pub="go" title="한꺼번에 많이 바뀌었거나 아직 반영되지 않은 내용이에요. 확인하고 눌러 주세요">📢 다시 게시</button>'}`
      : `<span class="wst pubok" title="고치면 자동으로 반영돼요">게시됨 ${hm(p.at)} · 자동 반영</span>`) +
      '<span class="pubt">테스트</span>' + pv;
  }
  function boxHtml() {
    const p = S.pub; if (!S.w || S.w.mon < FROM) return '';
    if (!p) return '<div class="card unsb"><h3>휴무 미확인자 <small>확정한 뒤 게시하면 아직 안 본 분이 여기에 나와요 · 지금은 테스트 중이라 메이드 앱에는 보이지 않아요</small></h3></div>';
    const U = unseen(p), n = p.rows.length;
    return `<div class="card unsb${U.length ? ' on' : ''}"><h3>휴무 미확인자 <span class="cnt">${U.length ? U.length + '명' : '전원 확인'}</span><small>${n}명 중 ${n - U.length}명 확인 · ${hm(p.at)} 게시 · 테스트 중 (메이드 앱에는 안 보임)</small><span class="sp"></span>
      ${U.length ? '<button data-pub="copy">명단 복사</button>' : ''}<button data-pub="reset" title="시험하면서 남은 확인 기록을 지워요">확인 기록 지우기</button><button data-pub="off">게시 내리기</button></h3>
      ${U.length ? '<div class="unl">' + U.map(x => `<span class="uns">${esc(x.n)}${S.okNames && !S.okNames.has(clean(x.n)) ? '<small>휴대폰 승인 전</small>' : ''}</span>`).join('') + '</div>' : ''}</div>`;
  }
  function paint() { if ((S.w ? S.w.mon : null) !== at) watch();   // 새 주차 만들기 등 openWeek 를 안 거친 경우
    const a = $('pubBar'), b = $('unsBox'); if (a) a.innerHTML = barHtml(); if (b) b.innerHTML = boxHtml(); }

  // ---------- 게시 · 내리기
  async function publish() {
    const w = S.w; if (!w || busy || w.mon < FROM) return;
    if (draftOf(w)) return toast('먼저 확정해 주세요');
    const p0 = S.pub, ch = p0 ? changed(p0, w) : [];
    if (!await ask(`${C.weekTitle(w)} 휴무를 ${p0 ? '다시 ' : ''}게시할까요? ${ch.length ? '바뀐 분: ' + ch.join(', ') + '. ' : ''}게시한 뒤 고치면 자동으로 반영돼요. 지금은 테스트 중이라 메이드 앱에는 보이지 않아요.`, p0 ? '다시 게시' : '게시하기')) return;
    if (S.w !== w && (!S.w || S.w.mon !== w.mon)) return;
    busy = true; stopAuto(w.mon);
    try {
      const cur = await DB.get(path(w.mon)), rows = rowsOf(S.w), ids = new Set(rows.map(x => x.id)), seen = {};
      Object.entries((cur && cur.seen) || {}).forEach(([k, v]) => { if (ids.has(k)) seen[k] = v; });
      const d = { mon: w.mon, title: C.weekTitle(S.w), at: Date.now(), by: S.by || '', test: true, rows, seen };
      await DB.set(path(w.mon), d); if (S.w && S.w.mon === w.mon) { S.pub = d; loadOk(); paint(); }
      toast('게시했어요 (테스트) · 메이드 화면으로 확인해 보세요');
    } catch (e) { toast('게시하지 못했어요: ' + errMsg(e)); }
    busy = false;
  }
  // 자동 반영: 주차가 저장될 때마다 불림 (고친 컴퓨터에서만). 확인 기록(seen)은 안 건드리게 합치기로 씀
  function auto(w) {
    if (!w || w.mon < FROM) return; const mon = w.mon;
    if (!(S.pub && S.pub.mon === mon) || !changed(S.pub, w).length || draftOf(w)) { stopAuto(mon); return; }
    clearTimeout(pend.get(mon));
    pend.set(mon, setTimeout(async () => {
      try {
        const cur = await DB.get(path(mon)); if (!cur || !Array.isArray(cur.rows)) return;
        const w2 = S.w && S.w.mon === mon ? S.w : w, ch = changed(cur, w2);
        if (!ch.length || ch.length >= MANY || draftOf(w2)) return;
        const d = { title: C.weekTitle(w2), at: Date.now(), by: S.by || '', rows: rowsOf(w2) };
        await DB.merge(path(mon), d);
        if (S.pub && S.pub.mon === mon) { S.pub = Object.assign({}, S.pub, d); if (V && mon in V.pubs) { V.pubs[mon] = S.pub; drawView(); } }
        toast(`바뀐 ${ch.length}명을 메이드 화면에 반영했어요 (테스트)`);
      } catch (e) { toast('자동 반영을 못 했어요. 「다시 게시」를 눌러 주세요: ' + errMsg(e)); }
      finally { pend.delete(mon); paint(); }
    }, AUTO_MS)); paint();
  }
  function stopAuto(mon) { if (pend.has(mon)) { clearTimeout(pend.get(mon)); pend.delete(mon); paint(); } }

  async function takeDown() {
    if (!S.pub) return; const mon = S.pub.mon;
    if (!await ask('게시를 내릴까요? 확인 기록도 같이 지워져요. 근무표는 그대로예요.', '내리기')) return;
    stopAuto(mon);
    try { await DB.del(path(mon)); if (S.w && S.w.mon === mon) { S.pub = null; paint(); } toast('게시를 내렸어요'); } catch (e) { toast('내리지 못했어요: ' + errMsg(e)); }
  }
  async function resetSeen() {
    if (!S.pub) return; const mon = S.pub.mon;
    if (!await ask('확인 기록을 모두 지울까요? 전원이 다시 미확인으로 나와요.', '지우기')) return;
    try { const d = await DB.get(path(mon)); if (!d) return; d.seen = {}; await DB.set(path(mon), d); if (S.w && S.w.mon === mon) { S.pub = d; paint(); } } catch (e) { toast('지우지 못했어요: ' + errMsg(e)); }
  }
  async function drop(mon) { stopAuto(mon); try { await DB.del(path(mon)); } catch (e) {} }   // 주차를 지울 때

  // ---------- 📱 메이드 화면 미리보기
  async function openView() {
    if (!S.w || !S.pub) return;
    const t = C.mondayOf(today()), mon = S.w.mon;
    const wks = mon === t || mon === addDays(t, 7) ? [[t, '이번 주'], [addDays(t, 7), '다음 주']] : [[mon, '보고 있는 주차']];
    const pubs = {};
    for (const [m] of wks) { try { pubs[m] = m === mon ? S.pub : m < FROM ? null : await DB.get(path(m)); } catch (e) { pubs[m] = null; } }
    V = { wks, pubs, mon, page: 'home', big: false, who: S.pub.rows[0] && S.pub.rows[0].n };
    let el = $('mpv'); if (!el) { el = document.createElement('div'); el.id = 'mpv'; document.body.appendChild(el); el.addEventListener('click', onClick); el.addEventListener('change', e => { if (e.target.id === 'mpvWho') { V.who = e.target.value; V.page = 'home'; V.big = false; e.target.blur(); drawView(); } }); }
    const ts = $('toast'); if (ts) ts.classList.remove('on');
    document.body.style.overflow = 'hidden'; drawView();
  }
  function closeView() { const el = $('mpv'); if (el) el.remove(); V = null; document.body.style.overflow = ''; }
  const mine = m => { const p = V.pubs[m]; return p && Array.isArray(p.rows) ? p.rows.find(x => x.n === V.who) : null; };
  async function markSeen(m) {
    const p = V.pubs[m], x = mine(m); if (!p || !x || seenOk(p, x)) return;
    const s = { at: Date.now(), h: sig(x) };
    p.seen = Object.assign({}, p.seen, { [x.id]: s }); if (S.pub && S.pub.mon === m) { S.pub = p; paint(); }
    try { await DB.merge(path(m), { seen: { [x.id]: s } }); } catch (e) { toast('확인 기록을 저장하지 못했어요: ' + errMsg(e)); }
  }
  function onClick(e) {
    const b = e.target.closest('[data-mp]'); if (!b || !V) return; const k = b.dataset.mp;
    if (k === 'x') return closeView();
    if (k === 'my') { V.page = 'my'; markSeen(V.mon); }
    else if (k === 'home') V.page = 'home';
    else if (k === 'wk') { V.mon = b.dataset.m; markSeen(V.mon); }
    else if (k === 'all') { V.page = 'all'; V.big = false; }
    else if (k === 'big') V.big = !V.big;
    drawView();
  }
  function homeHtml() {
    const dot = V.wks.some(([m]) => { const x = mine(m); return x && !seenOk(V.pubs[m], x); });
    return `<div class="mp-hd"><b>룸메이드 정비 레포트</b><div class="mp-chips"><span class="me">${esc(V.who)} 님</span><span>🍚 점심 메뉴</span><button data-mp="my">📅 내 휴무${dot ? '<i aria-label="새로 나옴"></i>' : ''}</button><span>내 근무</span></div></div>
      <div class="mp-ghost">오늘 정비 화면<br><small>실제 앱에서는 원래 내용이 그대로 나와요</small></div>`;
  }
  function myHtml() {
    const p = V.pubs[V.mon], x = mine(V.mon), i = V.wks.findIndex(k => k[0] === V.mon), lab = V.wks[i][1];
    const tabs = `<div class="mp-wk" style="grid-template-columns:repeat(${V.wks.length},1fr)">${V.wks.map(([m, l]) => `<button data-mp="wk" data-m="${m}" class="${m === V.mon ? 'on' : ''}">${l}<small>${md(m)} ~ ${md(addDays(m, 6))}</small></button>`).join('')}</div>`;
    let h;
    if (!p) h = `<div class="mp-card mp-none"><b>${lab} 스케줄은<br>아직 나오지 않았어요</b><small>게시되면 여기에 바로 보여요.</small></div>`;
    else if (!x) h = '<div class="mp-card mp-none"><b>이 주 명단에 이름이 없어요</b><small>객실팀 사무실에 문의해 주세요.</small></div>';
    else {
      const off = x.st.map((s, d) => (OFFS.includes(s) ? DAYS[d] + '요일' : '')).filter(Boolean), sm = off.length > 3;
      h = `<div class="mp-card"><div class="mp-t"><span>${lab} 내 휴무</span><button data-mp="all">전체 휴무 보기</button></div><div class="mp-big">${off.length === 7 ? '일주일 모두 휴무' : off.length ? (sm ? off.map(s => s[0]).join(' · ') : off.join(' · ')) : '휴무 없음'}</div>
        ${x.st.map((s, d) => { const o = OFFS.includes(s); return `<div class="mp-d${o ? ' o' : ''}"><span>${DAYS[d]}요일 ${md(addDays(V.mon, d))}</span><em>${o ? '휴무' : s === '교육' ? '교육' : '출근'}</em></div>`; }).join('')}<small class="mp-at">${hm(p.at)} 게시</small></div>`;
    }
    return `<div class="mp-top"><b>${esc(V.who)} 님 휴무</b><button data-mp="home">← 오늘 정비</button></div><div class="mp-body">${tabs}${h}</div>`;
  }
  // 전체 휴무 = 공지용 표와 같은 내용 · 색. 처음엔 전원이 한 화면에 들어오게 줄 높이를 맞춤, '크게' = 넘겨 보기
  function allHtml(H) {
    const p = V.pubs[V.mon]; if (!p) return myHtml();
    const rh = V.big ? 30 : Math.max(9, (H - 42 - 24 - 28 - 6) / p.rows.length), fs = V.big ? 15 : Math.min(15, rh * .8);
    const oc = o => (o == null ? 'nd' : o < 10 ? 'o1' : o < 20 ? 'o2' : o < 30 ? 'o3' : 'o4');
    return `<div class="mp-top s"><b>전체 휴무</b><button data-mp="big">${V.big ? '한눈에' : '크게'}</button><button data-mp="my">← 내 휴무</button></div>
      <div class="mp-all${V.big ? ' bg' : ''}" style="--rh:${rh.toFixed(2)}px;--fs:${fs.toFixed(1)}px"><div class="mp-ti"><b>${esc(p.title)} 룸메이드 휴무</b><span>${md(p.mon)} ~ ${md(addDays(p.mon, 6))} · 빈칸 = 출근</span></div>
      <table><colgroup><col style="width:44px"><col style="width:58px">${'<col>'.repeat(7)}</colgroup><thead><tr><th>신청순</th><th>직원성명</th>${DAYS.map((d, i) => `<th>${d}<br>${md(addDays(p.mon, i))}</th>`).join('')}</tr></thead><tbody>
      ${p.rows.map(x => `<tr class="${x.fx ? 'fx' : ''}${x.n === V.who ? ' me' : ''}"><td class="${oc(x.o)}">${x.o == null ? '미신청' : x.o}</td><td class="nm">${esc(x.n)}</td>${x.st.map(s => `<td class="${s ? 'st-' + s : ''}">${esc(s)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function drawView() {
    const el = $('mpv'); if (!el || !V) return;
    const ph = isPh(), w = ph ? window.innerWidth : 390, h = ph ? window.innerHeight - 92 : 760, z = ph ? 1 : Math.min(1, (window.innerHeight - 116) / 776);
    const names = [...new Set([].concat(...V.wks.map(([m]) => ((V.pubs[m] && V.pubs[m].rows) || []).map(x => x.n))))];
    el.className = ph ? 'ph' : '';
    el.innerHTML = `<div class="mp-bar"><b>메이드 화면 미리보기</b><select id="mpvWho" aria-label="근무자">${names.map(n => `<option ${n === V.who ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select><button data-mp="x">닫기</button><small>테스트 · '내 휴무'를 누르면 이 분이 확인한 것으로 기록돼요</small></div>
      <div class="mp-ph" style="width:${w}px;height:${h}px;${z < 1 ? 'zoom:' + z.toFixed(3) : ''}">${V.page === 'home' ? homeHtml() : V.page === 'my' ? myHtml() : allHtml(h)}</div>`;
  }
  window.addEventListener('resize', () => { if (V) drawView(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && V) closeView(); });

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-pub]'); if (!b) return; const k = b.dataset.pub;
    if (k === 'go') publish(); else if (k === 'off') takeDown(); else if (k === 'view') openView(); else if (k === 'reset') resetSeen();
    else if (k === 'copy' && S.pub) copy(`[휴무 미확인] ${S.pub.title}\n${unseen(S.pub).map(x => x.n).join(', ')}`);
  });
  return { watch, paint, drop, auto };
}
