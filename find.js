// 🔎 찾기 한 칸 (2026-12-27 소장님 「찾기 괜찮네 · 노트북도」): 호실 · 이름 · 메뉴 — 허브 위쪽 단추 · 노트북은 Ctrl+K 또는 /
//   호실: 오늘 상태(정비보고서 · 완료 기록 · 퇴실 감지) + 지난 14일 정비 · 이상 보고 + 습득물 · 인스펙션 · VOC. 이름: 오늘 배정, 직원 명단은 인사 4자리를 넣은 뒤에만
//   저장은 안 함 (최근 찾은 호실 · 메뉴 이름만 이 기기에, 사람 이름은 안 남김). 결과를 누르면 허브의 원래 단추와 같은 길(data-go · data-jbrwin …)이라 4자리 · 따로 창이 그대로
const PAST = 14, KEY = 'hub_find';
const M = (t, k, a, o) => Object.assign({ t, k: k || '', a }, o || {});
const BOSS = { boss: 1 };
const MENU = [
  M('오늘 정비', '상황 진행 이상 보고', { go: 'work/now' }), M('메이드별 현황', '룸메이드 완료 배정', { rm: 'today' }), M('배정 변경 · 대조', '메이드 배정', { rm: 'assign' }), M('보고서 올리기', '엑셀 배정표 서버 연동', { go: 'work/up' }), M('더티 · 활동', '정비보조 활동판 진행', { go: 'work/dirty' }),
  M('정비보고서', '객실 현황 배정 결산 엑셀', { href: './jbr/', win: 1 }), M('유니에스 일일업무보고', '오후 보고', { href: './jbr/?view=unies' }), M('주간회의 준비', '보고서 발표 PDF', { href: './jbr/?view=week' }, BOSS),
  M('하우스키퍼', '오더테이커', { go: 'hk' }), M('HK 배정 · 인계사항', '방배정 전파 정비 예상', { href: './rmsched/#hk' }), M('하우스키핑 인수인계', '난방 지시등 공지 인계', { href: './hkho/' }), M('야간 업무 보고서', '야간보고 승인', { href: './night/' }), M('근무 스케줄 편성', '하우스맨 자동 편성', { href: './sched/' }, BOSS), M('근무 스케줄', '하우스맨 휴무신청 누적', { href: './sched/view.html' }), M('연차 현황 (하우스키퍼)', '내 연차', { hkleave: 1 }),
  M('생수 입출고', '물', { href: './subul/?doc=water' }), M('폐기 체크리스트', '린넨 훼손 오염', { href: './subul/?doc=linen' }), M('냉장고 · TV 현황', '티비 기종', { href: './subul/?doc=tvfr' }), M('고객 대여물품', '대여 유모차', { href: './subul/?doc=rent' }),
  M('습득물', '분실물 관리대장 유실물', { href: './lost/' }), M('습득물 귀중품 · 처리 대기', '경찰 인계 분실물', { href: './lost/#todo' }), M('플로어 키', '열쇠 키 서명 오후 대조', { href: './keys/' }),
  M('룸메이드 스케줄', '주간 편성 휴무 게시', { href: './rmsched/' }, BOSS), M('룸메이드 연차 · 근무', '휴가신청서 승인 대장', { href: './leave/' }, BOSS), M('층별 담당 현황', 'A키 B키 린넨실', { href: './floors/' }),
  M('미화 / 사우나', '', { go: 'cs' }), M('미화 스케줄', '근무표', { href: './misched/?p=mihwa' }), M('사우나 스케줄', '근무표', { href: './misched/?p=sauna' }), M('사우나 캐셔 휴무', '', { href: './misched/cashier.html' }), M('사우나 체크리스트', '온도 점검표 출력', { href: './misched/checklist.html' }), M('사우나 결산', '재고 출고', { href: '../inventory/?go=settle' }, BOSS), M('사우나 구매신청서', '발주 구매', { href: '../inventory/?go=buy' }, BOSS), M('근무자 앱', '미화 사우나 계정 없이', { href: './cs/' }, BOSS),
  M('인사 · 직원 명단', '입사 퇴사 직원 면담', { go: 'people' }, BOSS), M('면담 기록', '면담일지 상담', { href: './talk/' }, BOSS),
  M('품질 관리', '', { go: 'quality' }), M('인스펙션', '점검 지적', { href: './insp/' }), M('고객만족도 VOC', '불만 칭찬 약점', { voc: 1 }),
  M('재고조사', '객실 사우나 재고', { href: '../inventory/' }), M('객실/사우나 수불서', '입출고 월 마감', { href: './subul/' }, BOSS),
  M('현장 관리', '공지 올리기 보고', { go: 'field' }), M('문서 양식', '경위서 시말서 출근부 앵글 라벨 린넨 재고조사표 인쇄', { href: './forms/' }), M('출퇴근', '출근 기록 지각', { href: './clock/' }), M('서명 받기', '교육 서약 동의 서명부', { href: './sign/' }, BOSS), M('공지 올리기', '안내', { go: 'field' }),
  M('결산', '마감', { go: 'close' }, BOSS), M('결산마감 특이사항', '입퇴사 근속', { go: 'close' }, BOSS), M('정비보조 근태현황', '출근부', { go: 'close' }, BOSS), M('사우나 · 미화 근태현황', '출근부', { go: 'close' }, BOSS), M('룸메이드 결산', '시상 근태 객실정비현황', { go: 'close' }, BOSS), M('초과정비수', '', { go: 'close' }, BOSS),
  M('주간 식단', '밥 점심 메뉴', { go: 'meal' }), M('퇴실 감지', '하비스 인디게이터 연결 서버', { href: './exitw/' }), M('현장 앱 열기', '정비 레포트 정비 지원', { go: 'apps' }), M('정비 레포트', '룸메이드 앱', { href: '../rm/' }), M('정비 지원', '정비보조 앱 하우스맨', { href: '../dirty/' }), M('앱 설치 주소', '설치 링크 QR', { href: './apps/' })
];
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
export const flat = s => String(s || '').toLowerCase().replace(/[\s·/()\-_.]+/g, '');
export const cho = s => Array.from(flat(s)).map(c => { const n = c.charCodeAt(0) - 0xAC00; return n >= 0 && n < 11172 ? CHO[Math.floor(n / 588)] : c; }).join('');
const hit = (s, q) => { const f = flat(s), i = f.indexOf(q); return i >= 0 ? (i ? 2 : 1) : /^[ㄱ-ㅎ]{2,}$/.test(q) && cho(s).indexOf(q) >= 0 ? 3 : 0; };
export function menus(q, hk) {
  q = flat(q); if (!q) return [];
  return MENU.filter(m => !(hk && m.boss)).map((m, i) => ({ m, i, s: hit(m.t, q) || (q.length > 1 && hit(m.k, q) ? 5 : 0) })).filter(x => x.s).sort((a, b) => a.s - b.s || a.i - b.i).map(x => x.m).slice(0, 7);
}
export function kindOf(q) {
  const m = /^\s*(\d{3,4})\s*호?\s*$/.exec(q || ''), f = /^\s*(\d{1,2})\s*(층|f)?\s*$/i.exec(q || '');
  if (m) return { room: String(+m[1]) }; if (f && +f[1]) return { floor: +f[1] };
  return { text: String(q || '').trim() };
}
const names = r => String((r && r[1]) || '').split(',').map(s => s.trim()).filter(Boolean);
const ST = { 1: '퇴실', 2: '재실', 3: '이월', 4: '퇴실 예정' };
const stOf = r => !r ? '' : /간단/.test(r[0]) ? '간단 정비' : ST[r[0]] || (r[5] ? '연박' : '공실');

// 휴대폰: 뒤로 = 띄운 창만 닫힘. shut() 은 화면에서 창을 치우는 일, close(then) 은 닫은 뒤 이어서 할 일
export function backLayer(shut) {
  let on = false, pushed = false;
  addEventListener('popstate', () => { if (on) { on = pushed = false; shut(); } });
  return {
    open() { on = true; if (matchMedia('(pointer:coarse)').matches) { history.pushState({ find: 1 }, ''); pushed = true; } },
    close(then) {
      if (!on) return; on = false; shut(); if (!pushed) { if (then) then(); return; }
      pushed = false; const f = () => { removeEventListener('popstate', f); if (then) setTimeout(then, 0); }; addEventListener('popstate', f); history.back();
    }
  };
}
// 창 안의 단추를 허브의 원래 단추를 누른 것과 같게 (4자리 · 따로 창 · 화면 넘기기 모두 그대로)
export function pressAs(r) { const n = r.cloneNode(true); n.hidden = true; n.style.display = 'none'; document.body.appendChild(n); n.click(); setTimeout(() => n.remove(), 0); }

export function setupFind(c) {   // c = { S, esc, ymd, addDays, md, hm, view(), admin(), isHk(), staffOk(), floors }
  const { S, esc, md, hm } = c;
  let box = null, q = '', tok = 0, timer = 0, staff = null, staffErr = false, prev = null; const cache = {};
  const rec = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]').filter(x => typeof x === 'string').slice(0, 6); } catch (e) { return []; } };
  const keep = t => { try { localStorage.setItem(KEY, JSON.stringify([t].concat(rec().filter(x => x !== t)).slice(0, 6))); } catch (e) {} };
  const arr = v => (Array.isArray(v) ? v : []), at = v => (v && v.toMillis ? v.toMillis() : Number(v) || 0);
  const attr = a => a.href ? ' href="' + a.href + '"' + (a.win ? ' data-jbrwin="1"' : '') : a.go ? ' data-go="' + a.go + '"' : a.rm ? ' data-rm="' + a.rm + '"' : a.voc ? ' data-voc="1"' : ' data-hkleave="1"';
  const row = (a, l, t, s, k) => { const g = a && a.href ? 'a' : a ? 'button' : 'div'; return '<' + g + ' class="fd-r"' + (a ? attr(a) + ' data-fk="' + esc(k || '') + '"' : '') + '>' + (l ? '<i>' + l + '</i>' : '') + '<span><b>' + t + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</span>' + (a ? '<em aria-hidden="true">›</em>' : '') + '</' + g + '>'; };
  const menuRows = L => L.map(m => row(m.a, '', esc(m.t), '', m.t)).join('');
  const chip = t => '<button class="fd-c" data-fq="' + esc(t) + '">' + esc(t) + '</button>';
  const jr = () => { const v = c.view() || {}; return v.jd && !v.jd.__err && v.jd.r ? v.jd.r : {}; };

  const key = room => room + '|' + c.ymd() + (c.inspOk() ? '|i' : '');
  async function past(room) {   // 지난 14일 + 습득물 · 인스펙션 · VOC (10분 보관)
    const io = c.inspOk(), k = key(room); if (cache[k] && Date.now() - cache[k].t < 600000) return cache[k];
    const d0 = c.ymd(), days = Array.from({ length: PAST }, (_, i) => c.addDays(d0, -1 - i)), w = [['room', '==', room]]; let bad = 0;
    const sf = p => p.then(x => x.map(y => Object.assign({ id: y.id }, y.data)), e => { bad++; console.warn('찾기', e); return []; });
    const [recs, lost, insp, voc, xw] = await Promise.all([Promise.all(days.map(d => sf(S.getQuery('days/' + d + '/recs', w)).then(L => L.filter(x => x.status !== '취소').map(x => Object.assign({ d }, x))))).then(L => [].concat(...L)),
      sf(S.getQuery('lost', w)), io ? sf(S.getQuery('insp', w)) : [], sf(S.getQuery('voc', w)), S.get('exitw/' + d0).then(x => ((x && x.rooms) || {})[room] || null, () => null)]);
    const r = { t: Date.now(), recs, lost, insp, voc, xw, bad, io }; if (!bad) cache[k] = r; return r;
  }
  const by = f => (a, b) => (String(f(a)) < String(f(b)) ? 1 : -1);
  const more = n => (n > 1 ? ' <u>외 ' + (n - 1) + '건</u>' : '');
  function roomHtml(room, P) {
    const v = c.view() || {}, r = jr()[room], fl = Math.floor(+room / 100), today = arr(v.recs).map(x => x.data || {}).filter(x => String(x.room) === room && x.status !== '취소').sort((a, b) => at(b.at) - at(a.at))[0];
    const known = r || today || (P && (P.recs.length || P.lost.length || P.insp.length || P.voc.length));
    if (!r && !known && (fl < 4 || fl > 31 || P)) return '<p class="fd-n">' + esc(room) + '호 기록을 찾지 못했어요.</p>';
    const done = (r && r[4]) || today, late = ((v.la && v.la.rooms) || {})[room], pr = arr(v.pr && v.pr.list).find(x => arr(x.rooms).map(String).indexOf(room) >= 0);
    const xw = P && P.xw, memo = r ? [r[2], r[3]].filter(Boolean).join(' · ') : '', nm = r ? names(r).join(', ') : (today && today.maid) || '';
    let h = '<div class="fd-h"><b>' + esc(room) + '호</b><span class="' + (done ? 'ok' : '') + '">' + (done ? '정비 완료' + (today && at(today.at) ? ' ' + hm(at(today.at)) : '') : r ? stOf(r) : '오늘 정보 없음') + '</span>' + (late && !late.out ? '<span class="lt">늦은퇴실' + (late.at ? ' ' + esc(late.at) : '') + '</span>' : '') + (pr ? '<span class="pr">우선정비 ' + esc(pr.until || '') + '</span>' : '') + '</div>';
    h += row({ href: './jbr/?fl=' + fl, win: 1, fl }, '오늘', (nm ? '담당 ' + esc(nm) : r ? '배정 없음' : '정비보고서에서 보기'), [r ? stOf(r) : '', xw && xw.hm ? '퇴실 감지 ' + esc(xw.hm) : ''].filter(Boolean).join(' · '), room).replace('data-jbrwin="1"', 'data-jbrwin="1" data-fl="' + fl + '"');
    if (memo) h += row(null, '메모', esc(memo));
    if (today && today.status === '이상') h += row({ go: 'work/now' }, '이상 보고', '오늘 ' + esc(arr(today.issues).concat(today.memo || []).filter(Boolean).join(' · ') || '내용 없음'), esc(today.maid || ''), room);
    if (!P) return h + '<p class="fd-n">지난 기록을 찾는 중…</p>';
    const bad = P.recs.filter(x => x.status === '이상').sort(by(x => x.d)), rs = P.recs.slice().sort(by(x => x.d)), L = P.lost.slice().sort(by(x => x.date)), I = P.insp.slice().sort(by(x => x.date)), V = P.voc.slice().sort(by(x => x.date || x.co || x.ci || ''));
    if (bad.length) h += row(null, '이상 보고', md(bad[0].d) + ' ' + esc(arr(bad[0].issues).concat(bad[0].memo || []).filter(Boolean).join(' · ') || '내용 없음') + more(bad.length), esc(bad[0].maid || ''));
    if (rs.length) h += row(null, '지난 정비', rs.slice(0, 4).map(x => md(x.d) + ' ' + esc(x.maid || '')).join(', '), '최근 ' + PAST + '일 ' + rs.length + '번');
    if (L.length) h += row({ href: './lost/#find/' + room }, '습득물', md(L[0].date) + ' ' + esc(L[0].item || '') + more(L.length), L[0].act ? esc(L[0].act) : L[0].chk ? '보관 중' : '확인 전', room);
    if (I.length) { const t = arr(I[0].photos).filter(x => !x.plate).map(x => x.t).concat(arr(I[0].extra)).filter(x => typeof x === 'string' && x); h += row({ href: './insp/' }, '인스펙션', md(I[0].date) + ' ' + esc(t.slice(0, 2).join(' · ') || '지적 ' + (I[0].n || 0) + '건') + more(I.length), esc(I[0].maid || ''), room); }
    if (!P.io) h += row({ href: './insp/' }, '인스펙션', '비밀번호 4자리를 넣으면 지적 내용도 찾아요', '', '');
    if (V.length) h += row({ voc: 1 }, 'VOC', md(V[0].date || V[0].co || V[0].ci || '') + ' ' + esc(String(V[0].text || V[0].cat || '').slice(0, 60)) + more(V.length), '', room);
    if (!bad.length && !L.length && !I.length && !V.length) h += '<p class="fd-n">최근 ' + PAST + '일 이상 보고, 습득물 · ' + (P.io ? '인스펙션 · ' : '') + 'VOC 기록은 없어요.</p>';
    if (P.bad) h += '<p class="fd-n bad">일부 기록을 읽지 못했어요. 인터넷 연결을 확인하고 다시 찾아 주세요.</p>';
    return h;
  }
  function floorHtml(f) {
    const R = jr(), ks = Object.keys(R).filter(k => Math.floor(+k / 100) === f).sort((a, b) => a - b); if (!ks.length) return '';
    const w = ks.filter(k => names(R[k]).length), dn = w.filter(k => R[k][4]).length;
    return '<div class="fd-h"><b>' + f + '층</b><span>정비 ' + w.length + '실 중 완료 ' + dn + '</span></div>' + row({ href: './jbr/?fl=' + f, win: 1 }, '', '정비보고서에서 ' + f + '층 보기', '', '').replace('data-jbrwin="1"', 'data-jbrwin="1" data-fl="' + f + '"') + '<div class="fd-cs">' + ks.map(chip).join('') + '</div>';
  }
  function nameHtml(t) {
    const n = flat(t); if (n.length < 2 || /^[a-z0-9]+$/.test(n)) return '';
    const R = jr(), P = {}; Object.keys(R).forEach(k => names(R[k]).forEach(x => { if (flat(x).indexOf(n) >= 0) (P[x] = P[x] || []).push(k); }));
    let h = Object.keys(P).slice(0, 5).map(x => { const L = P[x].sort((a, b) => a - b), dn = L.filter(k => R[k][4]).length; return '<div class="fd-h s"><b>' + esc(x) + '</b><span>오늘 ' + L.length + '실 중 완료 ' + dn + '</span></div><div class="fd-cs">' + L.map(k => '<button class="fd-c' + (R[k][4] ? ' ok' : '') + '" data-fq="' + k + '">' + k + '</button>').join('') + '</div>'; }).join('');
    if (c.isHk()) return h;
    if (!c.staffOk()) return h + (menus(t).length ? '' : row({ go: 'people' }, '', '직원 명단에서 찾기', '비밀번호 4자리를 넣은 뒤 다시 찾으면 여기에도 나와요', ''));
    if (!staff) { loadStaff(); return h + (staffErr ? '<p class="fd-n bad">직원 명단을 읽지 못했어요.</p>' : '<p class="fd-n">직원 명단을 찾는 중…</p>'); }
    return h + staff.filter(p => flat(p.name).indexOf(n) >= 0).slice(0, 6).map(p => row({ go: 'people' }, '직원', esc(p.name), [p.job, p.left && p.left < c.ymd() ? '퇴사' : p.status, p.hired ? '입사 ' + p.hired : ''].filter(Boolean).map(esc).join(' · '), '')).join('');
  }
  function loadStaff() { if (staff || staffErr) return; staffErr = false; S.getQuery('staff', []).then(L => { staff = L.map(x => x.data || {}); paint(); }, e => { console.warn('찾기 명단', e); staffErr = true; paint(); }); }
  const busy = () => !!document.querySelector('.vp,.pn-bg,.uid-bg,.ml-box,.hkl-box,.sa-pop,[aria-modal=true]');   // 다른 창이 떠 있으면 열지 않음 (4자리 창 위에 겹치지 않게)
  const list = () => box && box.querySelector('.fd-l');
  function paint(P) {
    const el = list(); if (!el) return; const k = kindOf(q); let h = '';
    if (!flat(q)) { const R = rec(); h = (R.length ? '<p class="fd-t">최근에 찾은 것</p><div class="fd-cs">' + R.map(chip).join('') + '</div>' : '') + '<p class="fd-n">예) 1205 · 12층 · 메이드 이름 · 식단 · 경위서 · 초성 ㅅㄷㅁ</p>'; }
    else if (k.room) h = roomHtml(k.room, P); else if (k.floor) h = floorHtml(k.floor) || '<p class="fd-n">호실은 숫자 3~4자리로 적어 주세요. 예) 1205</p>';
    else { const m = menus(q, c.isHk()); h = (m.length ? '<p class="fd-t">메뉴</p>' + menuRows(m) : '') + nameHtml(q); if (!h) h = '<p class="fd-n">「' + esc(q) + '」 찾지 못했어요. 호실 숫자나 메뉴 이름으로 찾아 보세요.</p>'; }
    el.innerHTML = h;
  }
  function run(now) {
    const my = ++tok, k = kindOf(q); clearTimeout(timer);
    const c0 = k.room && cache[key(k.room)]; paint(c0 && Date.now() - c0.t < 600000 ? c0 : null);
    if (k.room && !(k.room.length === 3 && !now && +k.room < 400)) timer = setTimeout(() => past(k.room).then(P => { if (my === tok) paint(P); }), now ? 0 : k.room.length === 3 ? 700 : 250);   // 세 자리는 네 번째 숫자를 기다림
  }
  function open(t) {
    if (box || !c.admin() || busy()) return;
    prev = document.activeElement; staffErr = false; q = t || '';
    box = document.createElement('div'); box.className = 'fd';
    box.innerHTML = '<div class="fd-b" role="dialog" aria-modal="true" aria-label="찾기"><div class="fd-i">' + ICON + '<input id="fdq" type="search" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="호실 · 이름 · 메뉴" aria-label="호실, 이름, 메뉴 찾기"><button data-fx="1" aria-label="닫기">✕</button></div><div class="fd-l"></div></div>';
    document.body.appendChild(box); document.body.classList.add('find-lock');
    layer.open();   // 휴대폰: 뒤로 = 찾기만 닫힘
    const i = box.querySelector('#fdq'); i.value = q; i.focus(); i.addEventListener('input', () => { q = i.value; run(false); }); run(true);
    box.addEventListener('click', click); box.addEventListener('keydown', keys);
  }
  function shut() { if (!box) return; box.remove(); box = null; tok++; clearTimeout(timer); document.body.classList.remove('find-lock'); if (prev && prev.isConnected && prev.focus) prev.focus({ preventScroll: true }); }
  const layer = backLayer(shut), close = layer.close;
  function click(e) {
    if (e.target === box || e.target.closest('[data-fx]')) { e.stopPropagation(); close(); return; }
    const f = e.target.closest('[data-fq]'); if (f) { e.stopPropagation(); const i = box.querySelector('#fdq'); q = i.value = f.dataset.fq; run(true); box.scrollTop = 0; list().scrollTop = 0; return; }
    const r = e.target.closest('a.fd-r,button.fd-r'); if (!r) return;
    if (r.dataset.fk) keep(r.dataset.fk);
    e.preventDefault(); e.stopPropagation();
    close(() => pressAs(r));
  }
  function keys(e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.isComposing) return;
    const L = Array.from(box.querySelectorAll('.fd-i input,.fd-l a,.fd-l button')), i = L.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = L[Math.max(0, Math.min(L.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]; if (n) n.focus(); }
    else if (e.key === 'Enter' && e.target.id === 'fdq') { e.preventDefault(); const k = kindOf(q); if (k.room) { keep(k.room); run(true); } else { const n = box.querySelector('.fd-l .fd-r[data-fk],.fd-l .fd-c'); if (n && flat(q)) n.click(); } }
    else if (e.key === 'Tab') { const n = e.shiftKey ? i <= 0 : i === L.length - 1; if (n) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0].focus(); } }
  }
  document.addEventListener('keydown', e => {
    if (box || e.isComposing) return; const t = e.target, ty = t && (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.isContentEditable);
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.code === 'KeyK' || (!ty && !e.ctrlKey && !e.metaKey && !e.altKey && e.key === '/')) { if (!c.admin() || busy()) return; e.preventDefault(); open(); }
  });
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-find]')) open(); });
  return { open, close, btnHtml: () => '<button class="fd-top" data-find="1" aria-label="찾기 (Ctrl+K)">' + ICON + '<span>찾기</span><small>호실 · 이름 · 메뉴</small><kbd>Ctrl K</kbd></button>' };
}
const ICON = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
