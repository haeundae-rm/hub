// 📄 종이 사직서 반영 (2027-01-01 소장님: 「관리자들이 용지 출력해서 받은 사람들, 앱에 손쉽게 반영하는 방법 없을까? 연차대장에도 근로중으로 나와 있고」)
//   앱 사직서는 HrStaff 가 staff.left 로 보내 줘서 저절로 반영되지만, 종이로 받은 분은 아무 데도 퇴사일이 없었음
//   「이름 퇴사 26년 10월 21일」을 붙여 넣으면 한 번에:
//     · 연차 명단 leave_people.quit (quitSrc '' = 손으로 넣은 날 → 서류 자동 반영이 지우지 않음) → 연차대장 · 근태현황 · 생일
//     · 직원 명단 staff.left + status → 결산 입퇴사 현황 · 퇴사 특이사항 · 자동 배정 이름. 직원 명단에 없던 분은 퇴사자로 새로 넣음
//     · staff.pleft(종이 퇴사일) · phr(그때 입퇴사 앱 번호): HrStaff 가 그 줄을 다시 보내 퇴사일을 비우면 closing.js paperHeal 이 되살림
//   저장은 한 묶음(batch) = 다 되거나 다 안 되거나. 방금 한 것은 「되돌리기」
//   허브 인사 · 연차 관리 「명단」 두 곳에서 같은 창을 엶. 소장 · 부소장만 (규칙 staff · leave_people 쓰기 = isBoss, 규칙 변경 없음)
const key = s => String(s == null ? '' : s).replace(/\s+/g, '').trim();
const pad = n => ('0' + n).slice(-2);
const D10 = /^\d{4}-\d{2}-\d{2}$/;
const d10 = v => { const x = /^(\d{4})\D+(\d{1,2})\D+(\d{1,2})/.exec(String(v || '')); return x ? x[1] + '-' + pad(x[2]) + '-' + pad(x[3]) : ''; };
const gap = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
const mk = (y, m, d) => { const t = new Date(Date.UTC(+y, +m - 1, +d)); return t.getUTCFullYear() === +y && t.getUTCMonth() === +m - 1 && t.getUTCDate() === +d ? y + '-' + pad(m) + '-' + pad(d) : ''; };

// ---------- 글 읽기
// 날짜: 26년 10월 21일 · 2026-10-21 · 26.10.21 · 20261021 · 10월 21일 · 10/21 (연도 없으면 오늘에 가까운 지난 날, 두 달 안쪽이면 앞날)
const DATE = /(?<!\d)(?:(20\d\d)(\d\d)(\d\d)(?!\d)|(20\d\d|\d\d)\s*(?:년|[-./])\s*(\d{1,2})\s*(?:월|[-./])\s*(\d{1,2})(?!\d)\s*일?|(\d{1,2})\s*(?:월|[-./])\s*(\d{1,2})(?!\d)\s*일?)/g;
function dateOf(m, today) {
  if (m[1]) return mk(m[1], m[2], m[3]);
  if (m[4]) return mk(m[4].length === 2 ? '20' + m[4] : m[4], m[5], m[6]);
  const y = +today.slice(0, 4), c = [y + 1, y, y - 1].map(v => mk(String(v), m[7], m[8])).filter(d => d && gap(today, d) <= 62);
  return c[0] || '';
}
const WORD = /^(퇴사일?|퇴사자|퇴직일?|사직서?|사직일|마지막|근로일?|근무일?|예정|날짜|이름|성함|성명|종이|룸메이드|메이드|정비보조|하우스맨|하우스키퍼|오더테이커|미화|사우나|관리|일|월|년|부로|까지|자로)$/;
/** 글 조각에서 이름: 아는 이름이 있으면 그것(「가람퇴사」 「가람님」은 꼬리 떼고) → 없으면 남은 첫 낱말. 「이가람」 안의 「가람」은 다른 분이라 안 맞춤 */
export function nameOf(seg, known) {
  const cut = w => { let p; do { p = w; w = w.replace(/(퇴사일?|사직서?|예정|님|씨)$/, '') || w; } while (w !== p); return w; };
  const raw = String(seg || '').split(/[^가-힣A-Za-z]+/).filter(Boolean);
  for (let i = 0; i + 1 < raw.length; i++) { const two = raw[i] + cut(raw[i + 1]); if (raw[i].length === 1 && known[two]) return two; }   // 「홍 길순」
  const hit = raw.find(t => known[t]) || raw.map(cut).find(t => known[t]); if (hit) return hit;
  const t = raw.map(w => (w.length > 3 ? cut(w) : w)).filter(w => !WORD.test(w));
  return (/^[가-힣]$/.test(t[0] || '') && t[1] ? t[0] + t[1] : t[0]) || '';
}
/** 글 → [{ name, date, raw }] — 이름만 있는 줄은 date '' · 이름도 날짜도 없는 줄(설명 글)은 건너뜀 */
export function parse(text, known, today) {
  const out = [];
  String(text || '').split(/\n/).forEach(line => {
    const ms = [...line.matchAll(DATE)];
    if (!ms.length) { const w = line.trim().split(/\s+/).filter(x => !WORD.test(x)), n = nameOf(line, known); if (n && (w.length === 1 || known[n] && w.length <= 2)) out.push({ name: n, date: '', raw: line.trim() }); return; }
    let at = 0;
    ms.forEach((m, i) => {
      let n = nameOf(line.slice(at, m.index), known); at = m.index + m[0].length;
      if (!n && ms.length === 1) n = nameOf(line.slice(at), known);               // 날짜가 앞에 있는 줄
      out.push({ name: n, date: dateOf(m, today), raw: line.trim(), bad: !dateOf(m, today) ? m[0].trim() : '' });
    });
  });
  const by = {}; return out.filter(r => { const k = r.name + '|' + r.date; if (r.name && by[k]) return false; by[k] = 1; return true; });
}

// ---------- 누구인지 찾기
const HKJOB = { 하우스: '하우스키퍼', 미화: '미화', 사우나: '사우나' };
export const lpJob = p => (p.grp === 'hk' ? HKJOB[p.part || '하우스'] || '하우스키퍼' : '룸메이드');
const out = (p, today) => p.status === '퇴사' || (D10.test(p.left || '') && p.left < today);
/** 이름 → 직종별 후보 [{ job, name, st, lp, hire, many }] (st 직원 명단 줄 · lp 연차 명단 줄) */
export function who(name, staff, lps, today) {
  const n = key(name), L = lps.filter(p => key(p.name) === n || (p.alias || []).some(a => key(a) === n));
  const names = {}; names[n] = 1; L.forEach(p => { names[key(p.name)] = 1; (p.alias || []).forEach(a => { names[key(a)] = 1; }); });
  const S = staff.filter(p => names[key(p.name)]), g = {};
  L.forEach(p => { g[lpJob(p)] = { job: lpJob(p), name: p.name, lp: p, rows: [] }; });
  S.forEach(p => { const j = p.job || (L.length === 1 ? lpJob(L[0]) : '') || '직종 미정'; (g[j] = g[j] || { job: j, name: p.name, lp: null, rows: [] }).rows.push(p); });
  return Object.values(g).map(x => {
    const on = x.rows.filter(p => !out(p, today)), old = x.rows.filter(p => out(p, today)).sort((a, b) => ((a.left || '') < (b.left || '') ? 1 : -1));
    const st = on[0] || old[0] || null;
    return { job: x.job, name: x.name, lp: x.lp, st, many: on.length > 1, hire: [d10(st && st.hired), d10(x.lp && x.lp.hire)].filter(Boolean).sort()[0] || '' };
  });
}
/** 비슷한 이름 (한 글자 차이) */
export function near(name, known) {
  const a = key(name); if (a.length < 2) return [];
  return Object.keys(known).filter(b => b !== a && b.length === a.length && [...b].filter((c, i) => c !== a[i]).length === 1).slice(0, 3);
}
/** 한 줄 → 할 일. state: ok(반영할 것 있음) · same(이미 됨) · pick(직종 고르기) · bad(못 함) */
export function plan(r, D, today, jobPick, skip) {
  const x = { name: r.name, date: r.date, note: [] };
  if (!r.name) return Object.assign(x, { state: 'bad', why: '이름을 못 읽었어요: ' + r.raw });
  if (r.bad) return Object.assign(x, { state: 'bad', why: '없는 날짜예요: ' + r.bad });
  const c = who(r.name, D.staff, D.lp, today);
  if (!c.length) return Object.assign(x, { state: 'bad', why: '직원 명단과 연차 명단에 없는 이름이에요', near: near(r.name, D.known) });
  const w = c.length === 1 ? c[0] : c.find(y => y.job === jobPick);
  if (!w) return Object.assign(x, { state: 'pick', jobs: c.map(y => y.job) });
  Object.assign(x, { w, jobs: c.length > 1 ? c.map(y => y.job) : null });
  if (!r.date) return Object.assign(x, { state: 'bad', why: '퇴사일을 같이 적어 주세요' });
  if ((skip || []).indexOf(w.job) >= 0) return Object.assign(x, { state: 'bad', why: w.job + '는 허브 「인사」에서 반영해 주세요' });
  if (w.many) return Object.assign(x, { state: 'bad', why: '직원 명단에 재직 중인 같은 이름이 둘이에요. 직원 명단에서 직접 골라 퇴사일을 넣어 주세요' });
  if (w.hire && r.date < w.hire) return Object.assign(x, { state: 'bad', why: '퇴사일이 입사일(' + w.hire.replace(/-/g, '.') + ')보다 빨라요' });
  const st = r.date < today ? '퇴사' : w.st && w.st.status && w.st.status !== '퇴사' ? w.st.status : '재직';
  x.status = st;
  x.doLp = !!w.lp && d10(w.lp.quit) !== r.date;
  x.doSt = !w.st || d10(w.st.left) !== r.date || (w.st.status || '재직') !== st;
  if (gap(today, r.date) > 92) x.note.push('석 달 넘게 남은 날짜예요. 연도를 확인해 주세요');
  if (gap(r.date, today) > 366) x.note.push('1년이 넘은 날짜예요. 연도를 확인해 주세요');
  return Object.assign(x, { state: x.doLp || x.doSt ? 'ok' : 'same' });
}
/** 할 일 → 저장 묶음 + 되돌릴 값 */
export function opsOf(list, { SERVER_TIME, uid, by, newId }) {
  const ops = [], back = [], del = [];
  list.forEach(x => {
    const w = x.w;
    if (x.doLp) {
      ops.push({ op: 'merge', path: 'leave_people/' + w.lp.id, data: { quit: x.date, quitSrc: '', upd: SERVER_TIME, by } });
      back.push({ op: 'merge', path: 'leave_people/' + w.lp.id, data: { quit: w.lp.quit || '', quitSrc: w.lp.quitSrc || '', upd: SERVER_TIME, by } });
    }
    if (x.doSt && w.st) {
      ops.push({ op: 'merge', path: 'staff/' + w.st.id, data: { left: x.date, status: x.status, pleft: x.date, phr: w.st.hrId || '', at: SERVER_TIME, uid } });
      back.push({ op: 'merge', path: 'staff/' + w.st.id, data: { left: w.st.left || '', status: w.st.status || '재직', pleft: w.st.pleft || '', phr: w.st.phr || '', at: SERVER_TIME, uid } });
    } else if (x.doSt) {
      const id = newId(); del.push('staff/' + id);
      ops.push({ op: 'set', path: 'staff/' + id, data: { name: w.name, job: w.job, grade: '', shift: '', hired: w.hire, left: x.date, status: x.status, src: '관리자', hrId: '', pleft: x.date, phr: '', at: SERVER_TIME, uid } });
    }
  });
  return { ops, back, del };
}

// ---------- 창
const CSS = '.pq-bg{position:fixed;inset:0;z-index:2000;background:rgba(16,35,63,.45);display:flex;align-items:center;justify-content:center;padding:16px;font-family:inherit}' +
  '.pq{background:#fff;color:#111827;border-radius:18px;width:100%;max-width:620px;max-height:calc(100dvh - 32px);display:flex;flex-direction:column;box-shadow:0 18px 50px rgba(16,35,63,.28);text-align:left;word-break:keep-all}' +
  '.pq-h{display:flex;align-items:center;gap:12px;padding:16px 20px 8px}.pq-h h2{margin:0;font-size:19px;font-weight:800}.pq-x{flex:none;min-height:36px;padding:2px 14px 2px 10px;border:1px solid #D5DDE8;border-radius:99px;background:#fff;font:700 14px/1 inherit;font-family:inherit;cursor:pointer;color:#1D3A6E}' +
  '.pq-b{padding:0 20px 12px;overflow:auto}.pq-b p{margin:0 0 10px;font-size:14px;line-height:1.55;color:#4B5563}' +
  '.pq textarea{display:block;width:100%;box-sizing:border-box;min-height:104px;border:1.5px solid #D9DFE7;border-radius:12px;padding:12px;font-size:16px;line-height:1.6;font-family:inherit;color:#111827;background:#fff;resize:vertical}' +
  '.pq-l{display:grid;gap:8px;margin-top:12px}.pq-c{border:1.5px solid #D9DFE7;border-radius:12px;padding:11px 14px;font-size:14px;line-height:1.6}.pq-c.ok{border-color:#9DB8DF;background:#F6F9FE}.pq-c.same{background:#F4F6F9;color:#4B5563}.pq-c.bad,.pq-c.pick{border-color:#E8C26A;background:#FFF8E6}' +
  '.pq-t{display:flex;gap:4px 10px;align-items:baseline;flex-wrap:wrap;font-size:16px}.pq-t b{font-weight:800}.pq-t span{font-size:13px;color:#5E6B7A}.pq-t em{margin-left:auto;font-style:normal;font-weight:700;font-size:14.5px;color:#B23A48;font-variant-numeric:tabular-nums}' +
  '.pq-c ul{list-style:none;margin:4px 0 0;padding:0}.pq-c li{display:flex;gap:10px}.pq-c li i{font-style:normal;color:#5E6B7A;flex:0 0 66px}.pq-w{color:#92400E;font-weight:600}' +
  '.pq-k{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.pq-k button{min-height:38px;padding:0 14px;border:1.5px solid #D9DFE7;border-radius:99px;background:#fff;font-family:inherit;font-weight:700;font-size:14px;color:#111827;cursor:pointer}.pq-k button[aria-pressed=true]{background:#1D3A6E;border-color:#1D3A6E;color:#fff}' +
  '.pq-f{display:flex;gap:8px;padding:12px 20px 18px;border-top:1px solid #E5E9EF}.pq-f button{flex:1;min-height:50px;border-radius:13px;font-family:inherit;font-weight:800;font-size:16px;cursor:pointer;border:1.5px solid #D9DFE7;background:#fff;color:#111827}.pq-f .pq-go{flex:2;background:#1D3A6E;border-color:#1D3A6E;color:#fff}.pq-f button:disabled{opacity:.45;cursor:default}' +
  '.pq-e{color:#B23A48!important;font-weight:700}.pq button:focus-visible,.pq textarea:focus-visible{outline:3px solid #C8A96A;outline-offset:1px}@media(max-width:600px){.pq-bg{padding:0;align-items:flex-end}.pq{border-radius:18px 18px 0 0;max-height:94dvh}}';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dot = d => d.replace(/-/g, '.') + ' (' + '일월화수목금토'[new Date(d + 'T00:00:00Z').getUTCDay()] + ')';
const PH = '홍길순 퇴사 26년 12월 25일\n김예시 12/6';

/** c: { S, today, uid, by, skip: [직종], onSaved(직원 명단 전체) } */
export function openPaper(c) {
  const { S, today } = c, F = { D: null, text: '', jobs: {}, rows: [], rec: {}, busy: false, err: '', done: null };
  if (!document.getElementById('pq-css')) { const s = document.createElement('style'); s.id = 'pq-css'; s.textContent = CSS; document.head.appendChild(s); }
  const prev = document.activeElement, box = document.createElement('div'); box.className = 'pq-bg'; box.id = 'pq';
  box.innerHTML = '<div class="pq" role="dialog" aria-modal="true" aria-label="종이 사직서 반영"><div class="pq-h"><button class="pq-x" data-pq="x">‹ 뒤로</button><h2>📄 종이 사직서 반영</h2></div><div class="pq-b"></div><div class="pq-f"></div></div>';
  document.body.appendChild(box);
  const B = box.querySelector('.pq-b'), FT = box.querySelector('.pq-f');
  const esckey = e => { if (e.key === 'Escape' && !F.busy) close(); };
  function close() { box.remove(); document.removeEventListener('keydown', esckey); if (prev && prev.focus) prev.focus(); }
  document.addEventListener('keydown', esckey);

  async function read() {
    const [st, lp] = await Promise.all([S.getQuery('staff', []), S.getQuery('leave_people', [])]);
    const D = { staff: st.map(x => Object.assign({}, x.data, { id: x.id })), lp: lp.map(x => Object.assign({}, x.data, { id: x.id })), known: {} };
    D.staff.concat(D.lp).forEach(p => { if (p.name) D.known[key(p.name)] = 1; (p.alias || []).forEach(a => { if (a) D.known[key(a)] = 1; }); });
    F.D = D;
  }
  const calc = () => { F.rows = parse(F.text, F.D.known, today).map(r => plan(r, F.D, today, F.jobs[r.name], c.skip));
    const n = {}; F.rows.forEach(x => { if (x.w) { const k = x.w.job + '|' + x.w.name; if (n[k]) { x.state = 'bad'; x.why = '같은 분이 두 번 있어요. 한 줄만 남겨 주세요'; } n[k] = 1; } });
    F.rows.forEach(x => { const p = x.w && x.w.lp; if (!p || F.rec[p.id]) return; F.rec[p.id] = []; S.getQuery('leave_recs', [['pid', '==', p.id]]).then(a => { F.rec[p.id] = a.map(y => y.data); list(); }, () => {}); }); };
  // 퇴사한 달 뒤에 적힌 사용 연차 (선지급 1개가 매달 들어가던 분) → 알려만 줌
  function after(x) { const m = {}; ((x.w.lp && F.rec[x.w.lp.id]) || []).forEach(r => { if (r.kind === '연차' && r.ym > x.date.slice(0, 7)) m[r.ym] = Math.round(((m[r.ym] || 0) + r.days) * 10) / 10; });
    return Object.keys(m).filter(k => m[k]).sort().map(k => +k.slice(5) + '월 ' + m[k] + '개'); }
  function card(x, i) {
    const w = x.w, h = '<div class="pq-t"><b>' + esc(w ? w.name : x.name || '?') + '</b>' + (w ? '<span>' + esc(w.job) + '</span>' : '') + (x.date ? '<em>' + dot(x.date) + ' 퇴사</em>' : '') + '</div>';
    const jobs = x.jobs ? '<div class="pq-k">' + x.jobs.map(j => '<button data-pq="job" data-i="' + i + '" data-v="' + esc(j) + '" aria-pressed="' + !!(w && w.job === j) + '">' + esc(j) + '</button>').join('') + '</div>' : '';
    if (x.state === 'pick') return '<div class="pq-c pick">' + h + '같은 이름이 둘이에요. 어느 분인가요?' + jobs + '</div>';
    if (x.state === 'bad') return '<div class="pq-c bad">' + h + esc(x.why) + (x.near && x.near.length ? '<div class="pq-k">' + x.near.map(n => '<button data-pq="near" data-i="' + i + '" data-v="' + esc(n) + '">혹시 ' + esc(n) + '?</button>').join('') + '</div>' : '') + jobs + '</div>';
    const was = (d, on) => (d10(d) ? dot(d10(d)) + ' 퇴사' : on), to = x.date < today ? '퇴사' : '퇴사 예정', L = [];
    if (w.lp) L.push(['연차 대장', x.doLp ? was(w.lp.quit, '근로중') + ' → <b>' + to + '</b>' : '이미 들어 있어요']);
    L.push(['직원 명단', !x.doSt ? '이미 들어 있어요' : !w.st ? '없던 분 → <b>' + to + '</b>로 새로 넣음' : was(w.st.left, esc(w.st.status || '재직')) + ' → <b>' + to + '</b>']);
    const af = after(x), nt = x.note.concat(af.length ? ['퇴사한 달 뒤에 사용 연차가 적혀 있어요 (' + af.join(', ') + '). 연차 관리에서 확인해 주세요'] : []);
    return '<div class="pq-c ' + x.state + '">' + h + (x.state === 'same' ? '이미 모두 반영돼 있어요' : '<ul>' + L.map(l => '<li><i>' + l[0] + '</i><span>' + l[1] + '</span></li>').join('') + '</ul>') + nt.map(t => '<div class="pq-w">⚠️ ' + esc(t) + '</div>').join('') + jobs + '</div>';
  }
  const grow = () => { const t = B.querySelector('textarea'); if (t) { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 4, 210) + 'px'; } };
  function list() {   // 글 칸은 그대로 두고 아래 확인 칸만 다시
    if (F.done) return; const l = B.querySelector('.pq-l'); if (!l) return;
    l.innerHTML = F.rows.map(card).join('');
    const n = F.rows.filter(x => x.state === 'ok').length, q = F.rows.filter(x => x.state === 'bad' || x.state === 'pick').length;
    FT.innerHTML = '<button data-pq="x"' + (F.busy ? ' disabled' : '') + '>닫기</button><button class="pq-go" data-pq="go"' + (n && !F.busy ? '' : ' disabled') + '>' + (F.busy ? '반영하는 중…' : n ? n + '명 한 번에 반영' + (q ? ' (' + q + '명은 빼고)' : '') : '반영') + '</button>';
    B.querySelector('.pq-e').textContent = F.err;
  }
  function draw() {
    if (F.done) {
      B.innerHTML = '<p style="font-size:16px;color:#111827;font-weight:700">' + (F.done.undone ? '되돌렸어요. 반영하기 전 그대로예요.' : '✅ ' + F.done.list.length + '명 반영했어요') + '</p>' +
        (F.done.undone ? '' : '<div class="pq-l" style="margin:0 0 12px">' + F.done.list.map(x => '<div class="pq-c ok"><div class="pq-t"><b>' + esc(x.w.name) + '</b><span>' + esc(x.w.job) + '</span><em>' + dot(x.date) + ' 퇴사</em></div></div>').join('') + '</div><p>연차 대장, 직원 명단, 근태현황, 결산의 입퇴사 현황에 같은 날짜로 나와요. 이미 열어 둔 화면은 새로 고침하면 보여요.</p>') + '<p class="pq-e">' + esc(F.err) + '</p>';
      FT.innerHTML = (F.done.undone ? '' : '<button data-pq="undo"' + (F.busy ? ' disabled' : '') + '>되돌리기</button>') + '<button class="pq-go" data-pq="x"' + (F.busy ? ' disabled' : '') + '>닫기</button>'; return;
    }
    B.innerHTML = '<p>이름과 퇴사일(마지막 근로일)을 적거나 카톡에서 복사해 붙여 넣으세요. 여러 명은 한 줄에 한 분씩이에요.</p><textarea id="pq-ta" placeholder="' + esc(PH) + '" aria-label="이름과 퇴사일"' + (F.D ? '' : ' disabled') + '></textarea><div class="pq-l"></div><p class="pq-e" style="margin-top:10px"></p>';
    const ta = B.querySelector('textarea'); ta.value = F.text; if (F.D) ta.focus(); list(); grow();
  }
  async function go() {
    if (F.busy) return; F.busy = true; F.err = ''; list(); B.querySelector('textarea').disabled = true;
    try {
      const seen = JSON.stringify(F.rows); await read(); calc();      // 저장 직전에 다시 읽음 (다른 화면에서 먼저 고쳤을 수 있음)
      if (JSON.stringify(F.rows) !== seen) { F.busy = false; F.err = '그사이 명단이 바뀌어 다시 읽었어요. 확인하고 한 번 더 눌러 주세요.'; draw(); return; }
      const ls = F.rows.filter(x => x.state === 'ok'), o = opsOf(ls, { SERVER_TIME: S.SERVER_TIME, uid: c.uid, by: c.by, newId: () => 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) });
      await S.batch(o.ops); F.done = Object.assign({ list: ls }, o);
      await told();
    } catch (e) { F.err = '반영하지 못했어요. 아무것도 바뀌지 않았어요: ' + (e && (e.code || e.message) || e); }
    F.busy = false; draw();
  }
  async function undo() {
    if (F.busy) return; F.busy = true; F.err = ''; draw();
    try { if (F.done.back.length) await S.batch(F.done.back); for (const p of F.done.del) await S.del(p); F.done.undone = true; await told(); }
    catch (e) { F.err = '되돌리지 못했어요. 다시 눌러 주세요: ' + (e && (e.code || e.message) || e); }
    F.busy = false; draw();
  }
  async function told() { try { await read(); window.dispatchEvent(new Event('staff-changed')); if (c.onSaved) await c.onSaved(F.D.staff); } catch (e) { console.warn('반영 뒤 새로 읽기 실패', e); } }
  box.addEventListener('input', e => { if (e.target.id === 'pq-ta') { F.text = e.target.value; F.err = ''; calc(); list(); grow(); } });
  box.addEventListener('click', e => {
    const t = e.target.closest('[data-pq]'); if (!t || t.disabled) return;
    const k = t.dataset.pq, x = F.rows[+t.dataset.i];
    if (k === 'x') close(); else if (k === 'go') go(); else if (k === 'undo') undo();
    else if (k === 'job') { F.jobs[x.name] = t.dataset.v; calc(); list(); }
    else if (k === 'near') { F.text = F.text.split(x.name).join(t.dataset.v); calc(); draw(); }
  });
  draw();
  return read().then(draw, e => { F.err = '명단을 못 읽었어요: ' + (e && (e.code || e.message) || e); draw(); });
}
