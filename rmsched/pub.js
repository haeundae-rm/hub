// hub/rmsched/pub.js — 📢 휴무 게시 · 휴무 미확인자 · 메이드 화면 미리보기 (2026-12-25 부소장님, 소장님 확인)
// 게시본: rmsched_pub/{월요일} = { mon, title, at, by, rows: [{ id, n 이름, o 신청순, fx 고정, st[7] }] } (규칙 v58)
//   → 룸메이드 정비 레포트 앱 「내 휴무 · 전체 휴무」(rm/app/myoff.js)가 승인된 휴대폰에서 읽음. 메모 · 유닛 · 출근일수는 넣지 않음
// 확인: rmsched_pub/{월요일}/seen/{uid}_{pid} = { uid, pid, h 본 휴무, at } — 메이드 앱이 씀. 휴무가 달라지면 h 가 안 맞아 저절로 미확인으로 돌아옴
export function setupPub({ DB, C, S, esc, toast, ask, today, copy, isPh, draftOf }) {
  const { DAYS, isNum, addDays, md } = C, $ = id => document.getElementById(id);
  const HID = ['독립', '캔슬'];                       // 공지용과 같음: 빈칸 = 출근
  const OFFS = ['신청', '사유', '휴'];
  const FROM = '2026-12-21';                          // 12/25 부소장님: 12월 4주차(12/21 ~ 12/27)부터 — 그 전 주차엔 버튼 · 칸 모두 안 나옴
  // 12/25 부소장님: 게시한 뒤 고치면 자동 반영 (저장되고 AUTO_MS 뒤 · 개인 · 전체 같이). 초안으로 돌린 동안은 멈춤
  //   한꺼번에 MANY 명 이상 바뀌면(12/18 휴무 통째로 지워진 일 같은 것) 자동으로 안 보내고 「다시 게시」 단추로 확인받음
  const AUTO_MS = 3000, MANY = 15;
  const path = mon => 'rmsched_pub/' + mon;
  // 12/26 부소장님: 쉬는 날인데 나온 '추가 출근'(정비보고서 실제, 근무표의 추가 출근 표시와 같은 것)도 게시본에 — 칸 값 '추가출근'
  //   '추가 휴무'(나올 날인데 정비보고서에 없음)는 안 보냄: 아침에 배정을 넣는 중이면 나온 분도 잠깐 그렇게 떠서, 메이드님이 오늘 휴무로 잘못 볼 수 있음
  const PLUS = '추가출근', isPlus = (w, r, d) => C.actDiff(w, r, d) === 'plus';
  // 12/26 부소장님: 「오늘까지 출근 ○일」 — c = 지난 누적(이 주 앞까지), k = 요일별 출근 1 · 쉼 0. 근무표 '합계'와 같은 셈
  //   지난 날은 정비보고서 실제대로, 오늘은 예정(추가 출근은 포함) — 아침 배정 중에 안 나온 것으로 잘못 세지 않게
  const cntOf = (w, r) => ({ c: isNum(r.prev) ? r.prev : 0, k: r.st.map((s, d) => ((addDays(w.mon, d) < today() ? C.worked(w, r, d) : C.planned(r, d) || isPlus(w, r, d)) ? 1 : 0)).join('') });
  const cntDiff = (p, w) => { const m = new Map(p.rows.map(x => [x.id, x.c + '/' + x.k])); return rowsOf(w).some(x => m.has(x.id) && m.get(x.id) !== x.c + '/' + x.k); };
  const cut = (w, r) => ({ ...cntOf(w, r), id: r.id, n: r.name, o: isNum(r.ord) ? r.ord : null, fx: r.group === '고정', st: r.st.map((s, d) => (isPlus(w, r, d) ? PLUS : HID.includes(s) ? '' : s || '')) });
  const sig = x => x.st.join('|');
  const rowsOf = w => w.rows.filter(r => r.name).map(r => cut(w, r));
  const hm = t => { const d = new Date(t + 9 * 3600e3).toISOString(); return md(d.slice(0, 10)) + ' ' + d.slice(11, 16); };
  const unseen = p => p.rows.filter(x => !seenOk(p, x));
  // 본 사람: 확인 표시의 pid → 연차 명단 이름(다른 표기 포함)으로 근무표 줄과 맞춤 · 그때 본 휴무가 지금 게시본과 같아야 확인
  //   비교는 오늘부터 남은 날만 — 지난 날이 나중에 바뀐 것(추가 출근 등)으로 다시 미확인이 되지 않게
  //   12/26 부소장님: '휴' → '신청'처럼 쉬는 날이 그대로면 확인 유지 (신청 · 사유 · 휴 = 같은 휴무) — 메이드 앱 myoff.js 의 same 과 같게
  const kind = s => (OFFS.includes(s) ? '휴' : s || '');
  const sameLeft = (mon, h, x) => { const a = String(h || '').split('|'); return a.length === 7 && x.st.every((s, i) => addDays(mon, i) < today() || kind(a[i]) === kind(s)); };
  const seenOf = (p, x) => (S.pubSeen && S.pubSeen.mon === p.mon ? S.pubSeen.list : []).filter(d => ((S.pidNames || {})[d.pid] || []).includes(clean(x.n)));
  const seenOk = (p, x) => seenOf(p, x).some(d => sameLeft(p.mon, d.h, x));
  const seenOld = (p, x) => !seenOk(p, x) && seenOf(p, x).length > 0;   // 봤는데 그 뒤 휴무가 바뀜 → 이름 옆 「확인 후 변경」 (12/26 부소장님)
  const clean = s => String(s || '').replace(/\s+/g, '');
  const errMsg = e => String(e && (e.code || e.message) || e);
  // 게시한 뒤 달라진 사람 (휴무 · 신청순 · 이름 · 명단 추가 / 빠짐)
  //   ★ Firestore 는 칸 순서를 바꿔(가나다순) 돌려줌 → 통째로 글자 비교하면 늘 '전원 바뀜'이 됨. 칸을 정해진 순서로 이어서 비교
  const same = x => [x.n, x.o == null ? '' : x.o, x.fx ? 1 : 0, sig(x)].join('/');
  function changed(p, w) {
    const old = new Map(p.rows.map(x => [x.id, same(x)])), out = [];
    rowsOf(w).forEach(x => { if (old.get(x.id) !== same(x)) out.push(x.n); old.delete(x.id); });
    p.rows.forEach(x => { if (old.has(x.id)) out.push(x.n); });
    return out;
  }

  let V = null;   // 미리보기 상태
  // 한꺼번에 바뀜(MANY) 셀 때는 추가 출근만 달라진 사람은 뺌 — 정비보고서에서 온 것이라 휴무가 지워진 사고와 다름
  function manyN(p, w) {
    const old = new Map(p.rows.map(x => [x.id, x])), R = rowsOf(w); let n = p.rows.filter(x => !R.some(y => y.id === x.id)).length;
    R.forEach(x => { const o = old.get(x.id); if (!o || o.n !== x.n || (o.o == null ? '' : o.o) !== (x.o == null ? '' : x.o) || x.st.some((s, i) => s !== o.st[i] && s !== PLUS && o.st[i] !== PLUS)) n++; });
    return n;
  }
  // ---------- 지켜보기 (컴퓨터 두 대에서 같이 봐도 바로 따라옴)
  let unsub = null, unseenSub = null, busy = false, at = null; const pend = new Map();
  function watch() {
    [unsub, unseenSub].forEach(f => { if (f) try { f(); } catch (e) {} }); unsub = unseenSub = null;
    S.pub = null; S.pubSeen = null; at = S.w ? S.w.mon : null; if (!S.w || S.w.mon < FROM) return;
    const mon = S.w.mon; let first = true;
    try { unsub = DB.listenDoc(path(mon), d => { if (!S.w || S.w.mon !== mon) return; S.pub = d && Array.isArray(d.rows) ? d : null; if (S.pub) loadOk(); if (S.pub && first) { first = false; auto(S.w); } /* 창을 일찍 닫아 못 보낸 것은 다시 열 때 보냄 */ paint(); if (V && S.pub && mon in V.pubs) { V.pubs[mon] = S.pub; drawView(); } }, () => {}); } catch (e) { unsub = null; }
    try { unseenSub = DB.listenQuery(path(mon) + '/seen', [], L => { if (!S.w || S.w.mon !== mon) return; S.pubSeen = { mon, list: L.map(d => d.data) }; paint(); }, () => {}); } catch (e) { unseenSub = null; }
  }
  // 휴대폰 승인(내 근무)된 사람 이름 — 승인 전이면 메이드 앱에서 못 보므로 이름 옆에 표시. 못 읽으면 표시 안 함
  let okAsked = false;
  async function loadOk() {
    if (okAsked) return; okAsked = true;
    try {
      const [dv, pp] = await Promise.all([DB.getQuery('leave_dev', []), DB.getQuery('leave_people', [])]);
      const pids = new Set(), set = new Set(), nm = {};
      pp.forEach(p => { nm[p.id] = [p.data.name].concat(p.data.alias || []).map(clean); }); S.pidNames = nm;
      dv.forEach(d => { const L = d.data.pids || []; if (!L.length) return; L.forEach(p => pids.add(p)); set.add(clean(d.data.name)); });
      pp.forEach(p => { if (pids.has(p.id)) [p.data.name].concat(p.data.alias || []).forEach(n => set.add(clean(n))); });
      S.okNames = set; paint();
    } catch (e) { okAsked = false; }
  }

  // ---------- 위 띠 버튼 · 미확인자 칸
  function barHtml() {
    const w = S.w, p = S.pub; if (!w || w.mon < FROM) return '';
    const pv = p ? '<button class="sm" data-pub="view" title="메이드 휴대폰에 나올 화면을 미리 봐요">📱 메이드 화면</button>' : '';
    if (!p) return draftOf(w) ? '' : '<button class="pubgo" data-pub="go" title="메이드님 정비 레포트 앱 「내 휴무」에 보여 줘요">📢 게시하기</button>';
    const ch = changed(p, w);
    const wait = ch.length && !draftOf(w) && manyN(p, w) < MANY && pend.has(w.mon);
    return (wait ? `<span class="wst pubok" title="${esc(ch.join(', '))}">바뀐 분 ${ch.length}명 반영 중…</span>`
      : ch.length ? `<span class="wst pubch" title="${esc(ch.join(', '))}">${draftOf(w) ? '초안이라 반영 멈춤 · ' : ''}바뀐 분 ${ch.length}명</span>${draftOf(w) ? '' : '<button class="pubre" data-pub="go" title="한꺼번에 많이 바뀌었거나 아직 반영되지 않은 내용이에요. 확인하고 눌러 주세요">📢 다시 게시</button>'}`
      : `<span class="wst pubok" title="고치면 자동으로 반영돼요">게시됨 ${hm(p.at)} · 자동 반영</span>`) +
      pv;
  }
  function boxHtml() {
    const p = S.pub; if (!S.w || S.w.mon < FROM) return '';
    if (!p) return '<div class="card unsb"><h3>휴무 미확인자 <small>확정한 뒤 게시하면 아직 안 본 분이 여기에 나와요</small></h3></div>';
    if (!S.pidNames || !S.pubSeen) return '<div class="card unsb"><h3>휴무 미확인자 <small>불러오는 중…</small></h3></div>';
    const U0 = unseen(p), U = U0.filter(x => seenOld(p, x)).concat(U0.filter(x => !seenOld(p, x))), K = p.rows.filter(x => seenOk(p, x)), n = p.rows.length; // 붉은색 = 미확인, 초록색 = 확인 (12/26 부소장님)
    return `<div class="card unsb${U.length ? ' on' : ''}"><h3>휴무 미확인자 <span class="cnt">${U.length ? U.length + '명' : '전원 확인'}</span><small>${n}명 중 ${n - U.length}명 확인 · ${hm(p.at)} 기준</small><span class="sp"></span>
      ${U.length ? '<button data-pub="copy">명단 복사</button>' : ''}<button data-pub="off">게시 내리기</button></h3>
      ${U.length ? '<div class="unl">' + U.map(x => `<span class="uns"${seenOld(p, x) ? ' title="휴무를 확인한 뒤 쉬는 날이 바뀌었어요. 다시 보시면 확인으로 바뀌어요"' : ''}>${esc(x.n)}${seenOld(p, x) ? '<small class="chg">확인 후 변경</small>' : ''}${S.okNames && !S.okNames.has(clean(x.n)) ? '<small>휴대폰 승인 전</small>' : ''}</span>`).join('') + '</div>' : ''}
      ${K.length ? '<div class="unl"><b class="okh">✓ 확인 ' + K.length + '명</b>' + K.map(x => `<span class="uns ok">${esc(x.n)}</span>`).join('') + '</div>' : ''}</div>`;
  }
  function paint() { if ((S.w ? S.w.mon : null) !== at) watch();   // 새 주차 만들기 등 openWeek 를 안 거친 경우
    const a = $('pubBar'), b = $('unsBox'); if (a) a.innerHTML = barHtml(); if (b) b.innerHTML = boxHtml(); }

  // ---------- 게시 · 내리기
  async function publish() {
    const w = S.w; if (!w || busy || w.mon < FROM) return;
    if (draftOf(w)) return toast('먼저 확정해 주세요');
    const p0 = S.pub, ch = p0 ? changed(p0, w) : [];
    if (!await ask(`${C.weekTitle(w)} 휴무를 ${p0 ? '다시 ' : ''}게시할까요? ${ch.length ? '바뀐 분: ' + ch.join(', ') + '. ' : ''}게시한 뒤 고치면 메이드님 휴대폰에 자동으로 반영돼요.`, p0 ? '다시 게시' : '게시하기')) return;
    if (S.w !== w && (!S.w || S.w.mon !== w.mon)) return;
    busy = true; stopAuto(w.mon);
    try {
      const d = { mon: w.mon, title: C.weekTitle(S.w), at: Date.now(), by: S.by || '', rows: rowsOf(S.w) };
      await DB.set(path(w.mon), d); if (S.w && S.w.mon === w.mon) { S.pub = d; loadOk(); paint(); }
      toast('게시했어요 · 메이드님 휴대폰 「내 휴무」에 보여요');
    } catch (e) { toast('게시하지 못했어요: ' + errMsg(e)); }
    busy = false;
  }
  // 자동 반영: 주차가 저장될 때마다 불림 (고친 컴퓨터에서만). 확인 기록(seen)은 안 건드리게 합치기로 씀
  function auto(w) {
    if (!w || w.mon < FROM) return; const mon = w.mon;
    if (!(S.pub && S.pub.mon === mon) || !(changed(S.pub, w).length || cntDiff(S.pub, w)) || draftOf(w)) { stopAuto(mon); return; }
    clearTimeout(pend.get(mon));
    pend.set(mon, setTimeout(async () => {
      try {
        const cur = await DB.get(path(mon)); if (!cur || !Array.isArray(cur.rows)) return;
        const w2 = S.w && S.w.mon === mon ? S.w : w, ch = changed(cur, w2);
        if (!(ch.length || cntDiff(cur, w2)) || manyN(cur, w2) >= MANY || draftOf(w2)) return;
        const d = { title: C.weekTitle(w2), at: Date.now(), by: S.by || '', rows: rowsOf(w2) };
        await DB.merge(path(mon), d);
        if (S.pub && S.pub.mon === mon) { S.pub = Object.assign({}, S.pub, d); if (V && mon in V.pubs) { V.pubs[mon] = S.pub; drawView(); } }
        if (ch.length) toast(`바뀐 ${ch.length}명을 메이드님 휴대폰에 반영했어요`);
      } catch (e) { toast('자동 반영을 못 했어요. 「다시 게시」를 눌러 주세요: ' + errMsg(e)); }
      finally { pend.delete(mon); paint(); }
    }, AUTO_MS)); paint();
  }
  function stopAuto(mon) { if (pend.has(mon)) { clearTimeout(pend.get(mon)); pend.delete(mon); paint(); } }

  async function takeDown() {
    if (!S.pub) return; const mon = S.pub.mon;
    if (!await ask('게시를 내릴까요? 메이드님 휴대폰에서 이 주 휴무가 사라지고 확인 기록도 지워져요. 근무표는 그대로예요.', '내리기')) return;
    stopAuto(mon);
    try { await wipe(mon); if (S.w && S.w.mon === mon) { S.pub = null; paint(); } toast('게시를 내렸어요'); } catch (e) { toast('내리지 못했어요: ' + errMsg(e)); }
  }
  async function wipe(mon) { await DB.del(path(mon)); const L = await DB.getQuery(path(mon) + '/seen', []); await Promise.all(L.map(d => DB.del(path(mon) + '/seen/' + d.id))); }
  async function drop(mon) { stopAuto(mon); try { await wipe(mon); } catch (e) {} }   // 주차를 지울 때

  // ---------- 📱 메이드 화면 미리보기
  async function openView() {
    if (!S.w || !S.pub) return;
    const t = C.mondayOf(today()), mon = S.w.mon;
    const wks = mon === t || mon === addDays(t, 7) ? [[t, '이번 주'], [addDays(t, 7), '다음 주']] : [[mon, '보고 있는 주차']];
    const pubs = {};
    for (const [m] of wks) { try { pubs[m] = m === mon ? S.pub : m < FROM ? null : await DB.get(path(m)); } catch (e) { pubs[m] = null; } }
    // 응원 한마디용 지난주 일요일 (월요일만). 못 읽으면 없는 것으로
    if (today() === t && t in pubs) { const m = addDays(t, -7); try { pubs[m] = m < FROM ? null : await DB.get(path(m)); } catch (e) { pubs[m] = null; } }
    V = { wks, pubs, mon, page: 'home', big: false, who: S.pub.rows[0] && S.pub.rows[0].n };
    let el = $('mpv'); if (!el) { el = document.createElement('div'); el.id = 'mpv'; document.body.appendChild(el); el.addEventListener('click', onClick); el.addEventListener('change', e => { if (e.target.id === 'mpvWho') { V.who = e.target.value; V.bloom = null; V.page = 'home'; V.big = false; e.target.blur(); drawView(); } }); }
    const ts = $('toast'); if (ts) ts.classList.remove('on');
    document.body.style.overflow = 'hidden'; drawView();
  }
  function closeView() { const el = $('mpv'); if (el) el.remove(); V = null; document.body.style.overflow = ''; }
  // 월 만근일수 = 그 달 날수 − 토 · 일 (공휴일 안 뺌) — 메이드 앱 myoff.js 의 manTxt 와 같게 (12/26 부소장님)
  const manOf = ym => { const y = +ym.slice(0, 4), m = +ym.slice(5, 7), n = new Date(Date.UTC(y, m, 0)).getUTCDate(); let c = 0; for (let d = 1; d <= n; d++) if (new Date(Date.UTC(y, m - 1, d)).getUTCDay() % 6) c++; return c; };
  // 오늘까지 출근일수: 이번 주 게시본의 누적 + 월요일(이번 주에 1일이 끼어 지났으면 1일)부터 오늘까지. 옛 게시본(c · k 없음)이면 안 보임
  const workTo = (p, x, t) => { if (!p || !x || !isNum(x.c) || typeof x.k !== 'string') return null; const n = Math.min(6, Math.round((Date.parse(t) - Date.parse(p.mon)) / 864e5)); if (n < 0) return null; const same = p.mon.slice(0, 7) === t.slice(0, 7); let v = same ? x.c : 0; for (let d = 0; d <= n; d++) if (addDays(p.mon, d).slice(0, 7) === t.slice(0, 7) && x.k[d] === '1') v++; return v; };
  const manTxt = mon => { const t = today(), m0 = C.mondayOf(t), n = workTo(V.pubs[m0], mine(m0), t);
    return [...new Set([mon.slice(0, 7), addDays(mon, 6).slice(0, 7)])].map(v => `<span>${+v.slice(5)}월 만근 <b>${manOf(v)}일</b></span>` + (n != null && v === t.slice(0, 7) ? `<span>오늘까지 출근 <b>${n}일</b></span>` : '')).join(''); };
  const mine = m => { const p = V.pubs[m]; return p && Array.isArray(p.rows) ? p.rows.find(x => x.n === V.who) : null; };
  // 🌸 응원 한마디 (12/28 부소장님) — 메이드 앱 rm/app/myoff.js 의 cheer 와 같게 (문구 · 순서 · BLUE 명단). '만근' · 출근일수는 일부러 안 씀
  //   미리보기는 꽃 피는 모습을 볼 수 있게 화면을 열거나 이름을 바꿀 때마다 핌 (메이드 앱은 하루 한 번)
  const BLUE = ['성락욱', '전영신', '김태성'];
  // 평소 문구 30가지 (12/29 부소장님) — 하루 하나씩 차례로, 2026-12-28 이 첫째. rm app/myoff.js 와 hub rmsched/pub.js 를 늘 같게
  const CHEER = ['오늘도 참 고마워요', '오늘도 좋은 하루 되세요', '당신 덕분에 방이 빛나요', '천천히, 다치지 않게 하세요', '오늘도 함께해서 든든해요',
    '오늘도 웃을 일이 많기를 바라요', '늘 애써 주셔서 고마워요', '잠깐 쉬어 가도 괜찮아요', '당신의 손길이 참 따뜻해요', '건강이 언제나 제일 먼저예요',
    '물 한 잔 마시고 천천히 해요', '정성스러운 손길, 늘 고마워요', '함께라서 오늘도 힘이 나요', '허리 한 번 쭉 펴고 가요', '당신은 우리 팀의 자랑이에요',
    '오늘은 좋은 일이 생길 거예요', '수고한 나에게도 칭찬 한마디', '따뜻한 차 한 잔 어떠세요', '손님의 미소는 당신 덕분이에요', '오늘도 안전하게, 건강하게',
    '있어 주셔서 참 든든해요', '혼자 말고 같이 해요, 우리', '작은 정성이 큰 기쁨이 돼요', '오늘 하루도 응원할게요', '어깨 힘 빼고, 천천히 가요',
    '밥은 꼭 챙겨 드세요', '당신의 하루가 늘 빛나길 바라요', '서로 웃으며 인사해요', '오늘도 무사히, 함께 퇴근해요', '고마운 마음, 오늘도 전해요'];
  const stOn = ds => { const m = C.mondayOf(ds), x = mine(m); return x ? x.st[Math.round((Date.parse(ds) - Date.parse(m)) / 864e5)] || '' : ''; };
  function cheerTxt() {
    const t = today(), s = stOn(t), nx = stOn(addDays(t, 1));
    if (s === '사유') return '편안한 하루 보내세요';
    if (t.slice(5) === '12-31') return '올 한 해 정말 고마웠어요';
    if (t.slice(5) === '01-01') return '새해 복 많이 받으세요';
    if (s === PLUS) return '나와 주셔서 정말 고마워요';
    if (OFFS.includes(s)) return '오늘은 나를 위한 하루';
    if (OFFS.includes(nx) && nx !== '사유') return '내일은 쉬는 날이에요';
    if (OFFS.includes(stOn(addDays(t, -1)))) return '다시 만나 반가워요';
    return CHEER[Math.max(0, Math.round((Date.parse(t) - Date.parse('2026-12-28')) / 864e5)) % CHEER.length];
  }
  const svg = p => '<svg width="20" height="20" viewBox="-20 -20 40 40" aria-hidden="true">' + p + '</svg>';
  const FLOWER = svg([0, 72, 144, 216, 288].map(a => '<ellipse cy="-10" rx="7" ry="9" fill="#ED93B1" transform="rotate(' + a + ')"/>').join('') + '<circle r="4.5" fill="#FAC775"/>');
  const CLOVER = svg([45, 135, 225, 315].map(a => '<path d="M0 0C-13 -7 -10 -19 -4 -18C-1.5 -18 0 -16 0 -14C0 -16 1.5 -18 4 -18C10 -19 13 -7 0 0Z" fill="#378ADD" transform="rotate(' + a + ') translate(0 -1.5) scale(.8 .95)"/>').join(''));
  function cheer() {
    if (V.mon !== C.mondayOf(today())) return '';   // 이번 주에서만
    const blue = BLUE.includes(clean(V.who)), go = V.bloom !== V.who; V.bloom = V.who;
    return `<div class="mp-ch${blue ? ' b' : ''}${go ? ' go' : ''}">${blue ? CLOVER : FLOWER}<span>${cheerTxt()}</span></div>`;
  }
  function onClick(e) {
    const b = e.target.closest('[data-mp]'); if (!b || !V) return; const k = b.dataset.mp;
    if (k === 'x') return closeView();
    if (k === 'my') V.page = 'my';
    else if (k === 'home') { V.page = 'home'; V.bloom = null; }
    else if (k === 'wk') V.mon = b.dataset.m;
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
      h = `<div class="mp-card">${cheer()}<div class="mp-t"><span>${lab} 내 휴무</span><button data-mp="all">전체 휴무 보기</button></div><div class="mp-big">${off.length === 7 ? '일주일 모두 휴무' : off.length ? (sm ? off.map(s => s[0]).join(' · ') : off.join(' · ')) : '휴무 없음'}</div><div class="mp-man">${manTxt(V.mon)}</div>
        ${x.st.map((s, d) => { const o = OFFS.includes(s); return `<div class="mp-d${o ? ' o' : s === PLUS ? ' p' : ''}"><span>${DAYS[d]}요일 ${md(addDays(V.mon, d))}</span><em>${o ? '휴무' : s === '교육' ? '교육' : s === PLUS ? '추가 출근' : '출근'}</em></div>`; }).join('')}<small class="mp-at">${hm(p.at)} 게시</small></div>`;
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
      ${p.rows.map(x => `<tr class="${x.fx ? 'fx' : ''}${x.n === V.who ? ' me' : ''}"><td class="${oc(x.o)}">${x.o == null ? '미신청' : x.o}</td><td class="nm">${esc(x.n)}</td>${x.st.map(s => `<td class="${s ? 'st-' + s : ''}">${esc(s === PLUS ? '추가' : s)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function drawView() {
    const el = $('mpv'); if (!el || !V) return;
    const ph = isPh(), w = ph ? window.innerWidth : 390, h = ph ? window.innerHeight - 92 : 760, z = ph ? 1 : Math.min(1, (window.innerHeight - 116) / 776);
    const names = [...new Set([].concat(...V.wks.map(([m]) => ((V.pubs[m] && V.pubs[m].rows) || []).map(x => x.n))))];
    el.className = ph ? 'ph' : '';
    el.innerHTML = `<div class="mp-bar"><button data-mp="x">‹ 뒤로</button><b>메이드 화면 미리보기</b><select id="mpvWho" aria-label="근무자">${names.map(n => `<option ${n === V.who ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select><small>메이드님 휴대폰과 같은 화면이에요 · 여기서 봐도 확인 기록에는 안 남아요</small></div>
      <div class="mp-ph" style="width:${w}px;height:${h}px;${z < 1 ? 'zoom:' + z.toFixed(3) : ''}">${V.page === 'home' ? homeHtml() : V.page === 'my' ? myHtml() : allHtml(h)}</div>`;
  }
  window.addEventListener('resize', () => { if (V) drawView(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && V) closeView(); });

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-pub]'); if (!b) return; const k = b.dataset.pub;
    if (k === 'go') publish(); else if (k === 'off') takeDown(); else if (k === 'view') openView();
    else if (k === 'copy' && S.pub) copy(`[휴무 미확인] ${S.pub.title}\n${unseen(S.pub).map(x => x.n).join(', ')}`);
  });
  return { watch, paint, drop, auto, busy: () => busy || pend.size > 0 || !!V };
}
