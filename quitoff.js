// 🔌 퇴사하면 휴대폰 연결 끊기 (2026-12-27 소장님 「1번만 적용」)
//   마지막 근로일 다음 날부터, 소장 · 부소장이 허브를 열 때: 그분 휴대폰 등록(devices) · 「내 근무」 승인(leave_dev) · 알림 받기(push_rm · push) · 2인 1조(meta/teams)를 풀음
//   퇴사 = 직원 명단 staff 의 퇴사일 지남(또는 상태 퇴사) · 명단에 없으면 연차 명단 leave_people 의 퇴사일
//   저절로 안 끊고 물어보는 것: 재직 중인 같은 이름이 있음(재입사 · 동명이인) · 오늘 배정에 이름이 있음 · 퇴사일 뒤에 등록한 휴대폰 · 한꺼번에 너무 많음
//   공용 비밀번호 바꾸기 알림: 하우스키퍼 · 하우스맨 · 오더테이커 · 관리 → 공용 계정, 미화 · 사우나 → 근무자 공통 4자리 (4자리는 바꾸면 저절로 사라짐)
//   기록 = uploads/quitoff { csv:'', log[], keep{}, pw{} } (관리자용)
//   읽기 아끼기: 날 · 퇴사자가 바뀌었거나 6시간이 지났을 때만 명단을 읽음
const DOC = 'uploads/quitoff', LS = 'hub_quitoff', FRESH = 6 * 3600e3, PW_DAYS = 30, MANY = 6;
export const nk = s => String(s == null ? '' : s).replace(/\s+/g, '');
const d10 = v => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '');
const addD = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const dayOf = ms => new Date(Number(ms) + 9 * 3600e3).toISOString().slice(0, 10);
const uniq = a => a.filter((x, i) => x && a.indexOf(x) === i);

/** 이름마다 퇴사했는지: { 이름: { left, ask } } — ask 가 있으면 저절로 안 끊음 */
export function quitters(staff, people, today) {
  const by = {}, at = k => (by[k] = by[k] || { s: [], p: [] });
  (staff || []).forEach(p => { const k = nk(p.name); if (k) at(k).s.push(p); });
  (people || []).forEach(p => uniq([p.name].concat(p.alias || []).map(nk)).forEach(k => at(k).p.push(p)));
  const sGone = p => { const l = d10(p.left); return l ? l < today : p.status === '퇴사'; };
  const pGone = p => { const l = d10(p.quit); return !!l && l < today; };
  const last = (a, f) => a.map(x => d10(x[f])).sort().pop() || '';
  const out = {};
  Object.keys(by).forEach(k => {
    const { s, p } = by[k], sq = s.filter(sGone), sa = s.filter(x => !sGone(x)), pq = p.filter(pGone), pa = p.filter(x => !pGone(x));
    if (s.length) {
      if (sq.length) { const left = last(sq, 'left'); out[k] = { left, ask: sa.length || (left && pa.some(x => d10(x.hire) > left)) ? 'same' : '' }; }
      else if (pq.length && !pa.length) { const left = last(pq, 'quit'); if (!sa.some(x => d10(x.hired) > left)) out[k] = { left, ask: 'diff' }; }
    } else if (pq.length) out[k] = { left: last(pq, 'quit'), ask: pa.length ? 'same' : '' };
  });
  return out;
}
/** 끊을 것 · 물어볼 것 계산 (화면 없이). a = { staff, people, devices, leaveDev, pushRm, push, teams, maids(오늘 배정), today, keep } — 문서는 { id, data } */
export function plan(a) {
  const Q = quitters(a.staff, a.people, a.today), keep = a.keep || {}, maids = (a.maids || []).map(nk);
  const pairs = ((a.teams && a.teams.pairs) || []).map(x => String(x).split(',').map(s => s.trim()));
  const of = (L, k) => (L || []).filter(x => nk(x.data && x.data.name) === k);
  const cut = [], ask = [];
  Object.keys(Q).sort().forEach(k => {
    const q = Q[k], pids = (a.people || []).filter(p => [p.name].concat(p.alias || []).map(nk).indexOf(k) >= 0).map(p => p.pid);
    const dev = of(a.devices, k), lv = of(a.leaveDev, k), rm = of(a.pushRm, k), pu = of(a.push, k), pr = pairs.filter(p => p.map(nk).indexOf(k) >= 0);
    // 짝 휴대폰에 같이 묶인 이 사람 연차 보기만 뺌
    const mate = (a.leaveDev || []).filter(x => nk(x.data.name) !== k && (x.data.pids || []).some(i => pids.indexOf(i) >= 0));
    if (!dev.length && !lv.length && !rm.length && !pu.length && !pr.length && !mate.length) return;
    const x = { k, name: k, left: q.left, nDev: dev.length, nLv: lv.length, del: [].concat(dev.map(d => 'devices/' + d.id), lv.map(d => 'leave_dev/' + d.id), rm.map(d => 'push_rm/' + d.id), pu.map(d => 'push/' + d.id)),
      pids, mates: mate.map(d => ({ id: d.id, pids: (d.data.pids || []).filter(i => pids.indexOf(i) < 0) })), pair: uniq([].concat(...pr).filter(n => nk(n) !== k)) };
    const why = q.ask || (maids.indexOf(k) >= 0 ? 'work' : q.left && dev.some(d => d10(d.data.date) > q.left) ? 'late' : '');
    if (!why) { cut.push(x); return; }
    if (keep[k + '|' + q.left]) return;
    ask.push(Object.assign(x, { why }));
  });
  // 한꺼번에 너무 많으면(명단이 잘못 들어온 것일 수 있음) 저절로 안 끊고 물어봄
  const all = uniq((a.devices || []).map(d => nk(d.data.name))).length, n = cut.filter(x => x.nDev).length;
  if (n >= MANY && n > all * 0.3) return { cut: [], ask: ask.concat(cut.map(x => Object.assign(x, { why: 'many' }))) };
  return { cut, ask };
}
const ACCT = ['하우스키퍼', '하우스맨', '오더테이커', '관리'], CREW = ['미화', '사우나'];
/** 공용 비밀번호를 바꿔야 하는지: 최근 30일 안에 그만둔 분 중, 마지막으로 바꾼 날 뒤까지 일한 분 */
export function pwNeed(staff, today, pw, codeAt) {
  pw = pw || {}; const from = addD(today, -PW_DAYS), out = { acct: [], crew: [] };
  const done = { acct: pw.acct || '', crew: [pw.crew || '', codeAt ? dayOf(codeAt) : ''].sort().pop() };
  (staff || []).forEach(p => {
    const l = d10(p.left); if (!l || l >= today || l < from || !p.name) return;
    const both = ACCT.indexOf(p.job) < 0 && CREW.indexOf(p.job) < 0 && p.job !== '룸메이드' && p.job !== '정비보조';
    [['acct', ACCT], ['crew', CREW]].forEach(([t, J]) => { if ((both || J.indexOf(p.job) >= 0) && !(done[t] > l)) out[t].push({ name: nk(p.name), job: p.job || '직종 미정', left: l }); });
  });
  return out;
}

// ---------- 실제로 읽고 끊기
const one = x => Object.assign({}, x.data);
async function readAll(S, today) {
  const [st, pp, devices, leaveDev, pushRm, push, teams, day, doc, code] = await Promise.all([S.getQuery('staff', []), S.getQuery('leave_people', []), S.getQuery('devices', []), S.getQuery('leave_dev', []),
    S.getQuery('push_rm', []), S.getQuery('push', []), S.get('meta/teams'), S.get('days/' + today), S.get(DOC), S.get('misched_secret/code')]);
  return { staff: st.map(one), people: pp.map(x => Object.assign({ pid: x.id }, x.data)), devices, leaveDev, pushRm, push, teams, maids: (day && day.maids) || [], today, doc: doc || {}, keep: (doc && doc.keep) || {}, codeAt: code && code.at };
}
async function cutOne(S, x) {
  for (const m of x.mates) { if (m.pids.length) await S.merge('leave_dev/' + m.id, { pids: m.pids }); else await S.del('leave_dev/' + m.id); }
  if (x.pair.length) {   // 2인 1조 풀기 — 방금 값으로 다시 읽어서 다른 조는 그대로
    const t = await S.get('meta/teams') || {}, pairs = (t.pairs || []).filter(p => String(p).split(',').map(nk).indexOf(x.k) < 0), mate = {};
    pairs.forEach(p => { const [m, n] = String(p).split(',').map(s => s.trim()); if (m && n) { mate[m] = n; mate[n] = m; } });
    await S.set('meta/teams', Object.assign({}, t, { pairs, mate, at: S.SERVER_TIME }));
  }
  for (const p of x.del) await S.del(p);   // 등록은 맨 나중에 지움 → 중간에 끊겨도 다음에 다시 찾아냄
}
const save = async (S, f) => { const d = (await S.get(DOC)) || {}; f(d); d.csv = ''; d.at = S.SERVER_TIME; await S.set(DOC, d); return d; };
const logRow = (x, by, auto) => ({ at: Date.now(), name: x.name, left: x.left || '', dev: x.nDev, lv: x.nLv, pair: x.pair.join(' · '), by, auto: !!auto });
const addLog = (S, rows) => save(S, d => { d.log = rows.concat(d.log || []).slice(0, 60); });
const slim = x => ({ k: x.k, name: x.name, left: x.left, why: x.why, nDev: x.nDev, nLv: x.nLv });

/** 허브가 열릴 때. sig = 퇴사자가 바뀌었는지 보는 글자. 돌려줌: { ask, pw, log, err } */
export async function run(S, o) {
  const key = o.today + '|' + (o.sig || '');
  if (!o.force) { try { const c = JSON.parse(localStorage.getItem(LS) || 'null');
    if (c && c.key === key && c.uid === o.uid && Date.now() - c.at < FRESH) {
      if (c.r.pw.crew.length) { const code = await S.get('misched_secret/code'); if (code && code.at) c.r.pw.crew = c.r.pw.crew.filter(p => !(dayOf(code.at) > p.left)); }
      return c.r;
    } } catch (e) {} }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
  const a = await readAll(S, o.today), p = plan(a), rows = []; let err = '', doc = a.doc;
  for (const x of p.cut) { try { await cutOne(S, x); rows.push(logRow(x, o.by, true)); } catch (e) { err = x.name + ': ' + String(e && (e.code || e.message) || e); } }
  if (rows.length) { try { doc = await addLog(S, rows); } catch (e) { err = '기록 저장: ' + String(e && (e.code || e.message) || e); doc = Object.assign({}, doc, { log: rows.concat(doc.log || []) }); } }
  const r = { ask: p.ask.map(slim), pw: pwNeed(a.staff, o.today, doc.pw, a.codeAt), log: (doc.log || []).slice(0, 20), err };
  try { if (err) localStorage.removeItem(LS); else localStorage.setItem(LS, JSON.stringify({ key, uid: o.uid, at: Date.now(), r })); } catch (e) {}
  return r;
}
/** 물어본 분을 지금 끊기 (names = 이름 목록) */
export async function cutNow(S, o, names) {
  const a = await readAll(S, o.today); a.keep = {};
  const L = plan(a), T = L.cut.concat(L.ask).filter(x => names.indexOf(x.k) >= 0), rows = [];
  try { for (const x of T) { await cutOne(S, x); rows.push(logRow(x, o.by, false)); } } finally { if (rows.length) await addLog(S, rows); }
}
export const keepIt = (S, x, by) => save(S, d => { d.keep = Object.assign({}, d.keep, { [x.k + '|' + x.left]: by + ' ' + dayOf(Date.now()) }); });
export const pwDone = (S, t, today) => save(S, d => { d.pw = Object.assign({}, d.pw, { [t]: today }); });

// ---------- 화면
const md = d => (d10(d) ? Number(d.slice(5, 7)) + '/' + Number(d.slice(8)) : '');
const names = L => { const n = uniq(L.map(x => x.name)); return n.slice(0, 2).join(' · ') + (n.length > 2 ? ' 외 ' + (n.length - 2) + '명' : ''); };
/** 첫 화면 「지금 확인할 것」 줄 */
export function todo(r) {
  if (!r) return [];
  const L = [], fresh = (r.log || []).filter(x => x.auto && Date.now() - x.at < 864e5);
  if (r.err) L.push({ lv: 'bad', title: '퇴사자 휴대폰 연결을 못 끊었어요', sub: '눌러서 다시 해 주세요', quit: 1 });
  if (r.ask.length) L.push({ lv: 'wait', title: '퇴사자 휴대폰 확인 · ' + names(r.ask), sub: '저절로 끊지 않았어요 · 눌러서 정해 주세요', quit: 1 });
  if (r.pw.acct.length) L.push({ lv: 'wait', title: '공용 계정 비밀번호 바꾸기', sub: '퇴사 ' + names(r.pw.acct) + ' · 방법은 눌러서 보기', quit: 1 });
  if (r.pw.crew.length) L.push({ lv: 'wait', title: '근무자 공통 4자리 바꾸기', sub: '퇴사 ' + names(r.pw.crew) + ' · 미화 · 사우나 앱', quit: 1 });
  if (fresh.length) L.push({ lv: 'info', title: '퇴사자 휴대폰 연결 끊음', sub: names(fresh) + ' · 앱 등록과 승인 해제', quit: 1 });
  return L;
}
const WHY = { same: '같은 이름으로 재직 중인 분이 있어요 (재입사 또는 동명이인).', diff: '연차 명단은 퇴사, 직원 명단은 재직으로 되어 있어요.', work: '퇴사일이 지났는데 오늘 배정에 이름이 있어요.',
  late: '퇴사일 뒤에 등록한 휴대폰이 있어요.', many: '한꺼번에 여러 분이라 먼저 여쭤봐요.' };
const CSS = '.qo-bg{position:fixed;inset:0;z-index:95;background:rgba(16,35,63,.42);display:flex;align-items:center;justify-content:center;padding:16px}' +
  '.qo{background:#fff;color:#111827;border-radius:16px;box-shadow:0 18px 50px rgba(16,35,63,.28);width:100%;max-width:560px;max-height:calc(100vh - 32px);overflow:auto;padding:20px;font-family:"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif;word-break:keep-all}' +
  '.qo h3{margin:0;font-size:18px;display:flex;justify-content:space-between;align-items:center}.qo h4{margin:18px 0 6px;font-size:15.5px}.qo p,.qo ol{margin:0 0 8px;font-size:14px;line-height:1.6;color:#4B5563}.qo ol{padding-left:20px}.qo a{color:#1D3A6E;font-weight:700}' +
  '.qo .it{border:1px solid #E0E5EC;border-radius:12px;padding:10px 12px;margin-bottom:8px}.qo .it b{font-size:15px}.qo .it p{margin:2px 0 8px}.qo .bt{display:flex;gap:8px;flex-wrap:wrap}' +
  '.qo button{min-height:44px;border-radius:12px;border:1.5px solid #E0E5EC;background:#fff;color:#111827;font-family:inherit;font-size:14.5px;font-weight:700;padding:0 14px;cursor:pointer}.qo button.p{background:#1D3A6E;border-color:#1D3A6E;color:#fff}.qo button:disabled{opacity:.5}' +
  '.qo ul{list-style:none;margin:0;padding:0;font-size:14px}.qo ul li{padding:7px 0;border-top:1px solid #EEF1F5;display:flex;justify-content:space-between;gap:10px}.qo ul li span{color:#4B5563;text-align:right}';
/** 자세히 창. o = { S, UI, esc, today, by, get(), redo() } — redo 는 다시 계산해서 돌려줌 */
export function openDlg(o) {
  const { S, UI, esc } = o;
  if (!document.getElementById('qocss')) { const s = document.createElement('style'); s.id = 'qocss'; s.textContent = CSS; document.head.appendChild(s); }
  const bg = document.createElement('div'); bg.className = 'qo-bg'; let busy = false;
  const close = () => { document.removeEventListener('keydown', key); bg.remove(); };
  const key = e => { if (e.key === 'Escape' && !busy && !document.querySelector('.uid-bg')) close(); };
  const draw = () => {
    const r = o.get() || { ask: [], pw: { acct: [], crew: [] }, log: [] }, dis = busy ? ' disabled' : '';
    let h = '<div class="qo" role="dialog" aria-modal="true" aria-label="퇴사자 휴대폰 연결"><h3>퇴사자 휴대폰 연결<button data-qo="x"' + dis + '>닫기</button></h3>' +
      '<p style="margin-top:6px">마지막 근로일 다음 날부터 룸메이드 앱 등록과 「내 근무」 승인이 저절로 풀려요. 정비 기록과 연차 기록은 그대로 남아요.</p>';
    if (r.err) h += '<div class="it"><b>못 끊은 분이 있어요</b><p>' + esc(r.err) + '</p><div class="bt"><button class="p" data-qo="retry"' + dis + '>다시 하기</button></div></div>';
    if (r.ask.length) {
      const many = r.ask.filter(x => x.why === 'many');
      h += '<h4>확인이 필요한 분</h4>' + (many.length > 1 ? '<div class="bt" style="margin-bottom:8px"><button class="p" data-qo="all"' + dis + '>아래 ' + many.length + '명 모두 끊기</button></div>' : '') +
        r.ask.map(x => '<div class="it"><b>' + esc(x.name) + '</b><p>' + (x.left ? '마지막 근로일 ' + md(x.left) + ' · ' : '') + '휴대폰 ' + x.nDev + '대<br>' + esc(WHY[x.why] || '') + '</p><div class="bt"><button class="p" data-qo="cut" data-k="' + esc(x.k) + '"' + dis + '>연결 끊기</button><button data-qo="keep" data-k="' + esc(x.k) + '"' + dis + '>그대로 두기</button></div></div>').join('');
    }
    const who = L => L.map(x => esc(x.name) + ' (' + esc(x.job) + ', ' + md(x.left) + ')').join(', ');
    if (r.pw.acct.length) h += '<h4>공용 계정 비밀번호 바꾸기</h4><div class="it"><p>퇴사: ' + who(r.pw.acct) + '<br>하우스키퍼 · 파트장 공용 계정은 비밀번호를 아는 분이면 계속 들어올 수 있어요. 그분이 알던 계정만 바꾸면 돼요.</p>' +
      '<ol><li><a href="https://console.firebase.google.com/project/haeundae-rm/authentication/users" target="_blank" rel="noopener">파이어베이스 사용자 목록 열기</a></li><li>주소에 <b>+hk</b>(하우스키퍼) 또는 <b>+insp</b>(파트장)가 있는 줄 오른쪽 끝 점 세 개 → <b>비밀번호 재설정</b></li><li>회사 메일함에 온 메일의 링크에서 새 비밀번호 정하기</li><li>오더테이커 PC 등 그 계정을 쓰는 기기에서 새 비밀번호로 다시 로그인</li></ol>' +
      '<div class="bt"><button class="p" data-qo="pw" data-t="acct"' + dis + '>바꿨어요</button><button data-qo="pw" data-t="acct" data-no="1"' + dis + '>몰랐던 분이라 안 바꿔도 돼요</button></div></div>';
    if (r.pw.crew.length) h += '<h4>근무자 공통 4자리 바꾸기</h4><div class="it"><p>퇴사: ' + who(r.pw.crew) + '<br>미화 / 사우나 → 편성 화면의 <b>🔑 근무자 공통 4자리</b>에서 바꿔 주세요. 다음 번 확인 때 이 알림이 저절로 사라져요. 남은 분들은 새 숫자를 한 번 넣어야 해요.</p>' +
      '<div class="bt"><a href="./misched/?p=mihwa"><button class="p" type="button">근무 편성 열기</button></a><button data-qo="pw" data-t="crew"' + dis + '>바꿨어요</button></div></div>';
    h += '<h4>끊은 기록</h4>' + (r.log.length ? '<ul>' + r.log.map(x => '<li><b>' + esc(x.name) + '</b><span>' + md(dayOf(x.at)) + ' · 휴대폰 ' + x.dev + '대' + (x.auto ? ' · 자동' : ' · ' + esc(x.by)) + (x.pair ? '<br>짝 ' + esc(x.pair) + ' 님은 이름을 다시 고르고 승인을 받아야 할 수 있어요' : '') + '</span></li>').join('') + '</ul>' : '<p>아직 없어요.</p>');
    bg.innerHTML = h + '</div>';
  };
  bg.addEventListener('click', async e => {
    if (e.target === bg && !busy) { close(); return; }
    const b = e.target.closest('[data-qo]'); if (!b || busy) return;
    const a = b.dataset.qo, r = o.get(), x = r && r.ask.filter(y => y.k === b.dataset.k)[0]; let job = null;
    if (a === 'x') { close(); return; }
    if (a === 'retry') job = async () => {};
    else if (a === 'cut' && x) { if (!(await UI.ask(x.name + ' 님 휴대폰 연결을 끊을까요?\n룸메이드 앱은 이름 고르기 화면으로 돌아가고, 「내 근무」는 다시 승인해야 열려요.', { ok: '연결 끊기' }))) return; job = () => cutNow(S, o, [x.k]); }
    else if (a === 'all') { const L = r.ask.filter(y => y.why === 'many'); if (!(await UI.ask(L.length + '명의 휴대폰 연결을 모두 끊을까요?\n' + L.map(y => y.name).join(', '), { ok: '모두 끊기' }))) return; job = () => cutNow(S, o, L.map(y => y.k)); }
    else if (a === 'keep' && x) job = () => keepIt(S, x, o.by);
    else if (a === 'pw') job = () => pwDone(S, b.dataset.t, o.today);
    if (!job) return;
    busy = true; draw();
    try { await job(); await o.redo(); } catch (er) { UI.say('저장하지 못했어요: ' + (er && (er.code || er.message) || er)); }
    busy = false; draw();
  });
  document.addEventListener('keydown', key); draw(); document.body.appendChild(bg);
}
