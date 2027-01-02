// hub/talk/talk.js — 면담 기록 (2026-12-26 소장님: 2027년부터 근로자 면담을 습관처럼 남겨 노무 문제 · 계약 만료 판단의 근거로)
// 흐름: 새 면담 기록(누구 · 종류 · 확인된 사실 · 근로자가 한 말 · 회사 안내 · 함께 정한 것) → 그 자리에서 손가락 서명(안 하면 이유 + 함께 있던 사람)
//       → 내용 잠김 → A4 인쇄 · PDF, 사람별 이력 한 장. 잠긴 뒤 바로잡을 것은 정정 기록으로 덧붙이기만
// 저장 (규칙 v60, 소장 · 부소장만): talks/{id} · talks/{id}/fix/{id}(정정, 만들기만) · talk_sig/{내 uid}(면담한 사람 서명, 한 번 등록)
//   잠금은 화면이 아니라 규칙이 막음: st 가 'wait' 일 때만 고치기 · 지우기, 그 뒤엔 memo · done 만
import * as S from '../../rm/app/store.js';
import * as C from '../sign/core.js?v=2026.12.13-6';
import * as PIN from '../pin.js?v=2026.12.26-4';

const VER = '2026.12.26-1';
const ROLES = [
  { label: '소장', email: 'unieshaeundae+admin@gmail.com', uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2' },
  { label: '부소장', email: 'unieshaeundae+sub@gmail.com', uid: 'Fz4T5ZzIxShOdVkNpF9gzMmOLED2' }
];
const { esc, ymd } = C;
const $ = s => document.querySelector(s);
const DAY = '일월화수목금토', wd = d => DAY[new Date(d + 'T00:00:00Z').getUTCDay()], md = d => Number(d.slice(5, 7)) + '/' + Number(d.slice(8));
const isDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '');
const gap = d => Math.round((Date.parse(d) - Date.parse(ymd())) / 864e5);
const at = t => (t ? ymd(Number(t)) + ' ' + C.hm(t) : '');
const errOf = e => /permission/i.test(String(e && (e.code || e.message))) ? '권한이 없어요 (저장 규칙 v60 게시 전이거나, 이미 잠긴 기록이에요).' : String(e && (e.code || e.message) || e);
function toast(t, bad) { document.querySelectorAll('body>.toast').forEach(x => x.remove()); const el = document.createElement('div'); el.className = 'toast' + (bad ? ' bad' : ''); el.setAttribute('role', 'status'); el.textContent = t; document.body.appendChild(el); if (bad) el.onclick = () => el.remove(); else setTimeout(() => el.remove(), 3000); }
const ask = (t, o) => (window.UI && UI.ask ? UI.ask(t, o) : Promise.resolve(confirm(t)));

// 종류마다 첫 칸 이름과 보기 글이 다름
const KIND = {
  '정기 면담': { fact: '요즘 근무에서 확인한 내용', ph: '예) 최근 3개월 결근 없음. 2월 인스펙션 지적 1건.' },
  '근무 개선': { fact: '확인된 사실', ph: '예) 3월 4일, 9일 두 차례 9시 20분 출근. 사전 연락 없었음.' },
  '고충 · 건의': { fact: '근로자가 말한 어려움', ph: '예) 린넨 카트 바퀴가 뻑뻑해 밀기 어렵다고 함.' },
  '계약 만료 · 갱신': { fact: '판단의 바탕이 된 사실', ph: '예) 평가 결과, 이전 면담 날짜, 개선 여부' },
  '사직 · 퇴직': { fact: '본인이 밝힌 사직 뜻과 이유', ph: '예) 이사로 출퇴근이 어려워 3월 말까지만 일하고 싶다고 함.' },
  '사고 · 기타': { fact: '일어난 일', ph: '예) 언제, 어디서, 무엇을 하다가, 본 사람' }
};
const K_END = '계약 만료 · 갱신', K_OUT = '사직 · 퇴직';
const kindOf = r => KIND[r.kind] || KIND['사고 · 기타'];
const ST = { ok: ['ok', '서명 완료'], wait: ['wait', '서명 대기'], no: ['no', '서명 거부 기록'] };
const stHtml = r => '<span class="st ' + ST[r.st][0] + '">' + ST[r.st][1] + '</span>';
// 느낌 말 · 민감정보 · 사직 권유로 읽힐 말 (저장은 막지 않고 알려만 줌)
const RX = [
  [/불성실|게으|무능|성격|항상|맨날|매번 늦|태도가 (나쁘|안 좋)|문제가 많/, '느낌으로 읽힐 수 있는 말이 있어요. 날짜와 횟수로 바꾸면 훨씬 힘이 있어요.'],
  [/진단|질환|질병|우울|임신|노조|노동조합|종교|정신과/, '건강 · 노조 · 종교 같은 내용은 민감한 개인정보예요. 꼭 필요할 때만, 본인 동의를 받고 적어 주세요.'],
  [/그만두(라|시)|나가(라|시)|사직서(를)? ?(쓰라|내라|쓰시)/, '사직을 권한 것으로 읽힐 수 있어요. 실제로 한 말이 맞는지 한 번 더 봐 주세요.']
];
const CONFIRM = '위 내용으로 면담했음을 확인합니다. 서명은 면담 사실의 확인이며, 모든 내용에 동의한다는 뜻은 아닙니다.';
const TEXTS = ['fact', 'say', 'guide', 'plan'];

let user = null, role = null, login = { who: 0, err: '', busy: false }, unlocked = false;
let list = null, pool = null, fixes = {}, F = null, busy = false, msg = '', tab = 'date', q = '', kf = '', peek = false, signNext = '';   // signNext = 저장 직후 그 기록 화면이 뜨면 바로 서명 화면을 엶

// ---------- 쓰던 글 (이 창에만): 새로고침 · 실수로 뒤로 가도 이어 쓰기. 저장하면 지움
const DK = 'talk_draft';
const draft = { get() { try { return JSON.parse(sessionStorage.getItem(DK) || 'null'); } catch (e) { return null; } }, set() { try { sessionStorage.setItem(DK, JSON.stringify(F)); } catch (e) {} }, del() { try { sessionStorage.removeItem(DK); } catch (e) {} } };

// ---------- 읽기
async function loadList() {
  try { list = (await S.getQuery('talks', [])).map(x => Object.assign({}, x.data, { id: x.id, st: ST[x.data.st] ? x.data.st : 'wait' })); msg = ''; }
  catch (e) { msg = '읽지 못했어요: ' + errOf(e); }
}
async function loadFix(id) { try { fixes[id] = (await S.getQuery('talks/' + id + '/fix', [])).map(x => x.data).sort((a, b) => Number(a.at || 0) - Number(b.at || 0)); } catch (e) { fixes[id] = null; } }
// 명단 = 서명 받기와 같은 곳(직원 명단 · 연차 명단 · 등록 휴대폰 · 이번 달 미화 · 사우나) + 입사일
async function loadPool() {
  const ym = ymd().slice(0, 7), today = ymd(), p = {}, gone = {}, no = () => [];
  const [staff, lp, dv, mh, sa] = await Promise.all([S.getQuery('staff', []).catch(no), S.getQuery('leave_people', []).catch(no), S.getQuery('devices', []).catch(no),
    S.get('misched/mihwa_' + ym).catch(() => null), S.get('misched/sauna_' + ym).catch(() => null)]);
  const put = (n, part, hire) => { if (!n || gone[n]) return; if (!p[n]) p[n] = { part, hire: '' }; if (isDay(hire) && !p[n].hire) p[n].hire = hire; };
  staff.forEach(x => { const d = x.data || {}, n = C.cleanName(d.name); if (n && (d.status === '퇴사' || (isDay(d.left) && d.left < today))) gone[n] = 1; });
  lp.forEach(x => { const d = x.data || {}, n = C.cleanName(d.name); if (n && isDay(d.quit) && d.quit < today) gone[n] = 1; });
  staff.forEach(x => { const d = x.data || {}; put(C.cleanName(d.name), C.PARTS.indexOf(d.job) >= 0 ? d.job : '기타', d.hired); });
  lp.forEach(x => { const d = x.data || {}; put(C.cleanName(d.name), d.grp === 'hk' ? '하우스키퍼' : '룸메이드', d.hire); });
  dv.forEach(x => { const nm = String((x.data || {}).name || ''); if (nm.indexOf('/') < 0) put(C.cleanName(nm), '룸메이드'); });
  [[mh, '미화'], [sa, '사우나']].forEach(([d, part]) => ((d && d.rows) || []).forEach(r => put(C.cleanName(r && r.name), part)));
  pool = p;
}

// ---------- 종이 (여백형) — 화면 보기 · 쓰는 동안 미리 보기 · 인쇄가 같은 것
const sig = s => (s ? C.sigSvg(s, 46).replace('class="sigimg"', 'class="sig sigimg"') : '');
const sep = '·';
const txt = t => (t ? '<p>' + esc(t) + '</p>' : '<p class="none">없음</p>');
const secs = r => [[kindOf(r).fact, '', r.fact], ['근로자가 한 말', '본인 말 그대로', r.say], ['회사가 안내한 내용', '', r.guide], ['함께 정한 것', '', [r.plan, r.next ? '다음 면담 ' + C.longDate(r.next) : ''].filter(Boolean).join('\n')]];
const foot = l => '<div class="ft"><span>' + l + '</span><span>한화리조트 해운대 객실관리 ' + sep + ' 대외비</span></div>';
function paper(r, fx) {
  const m = [['이름', r.name], ['소속', r.part], ['입사일', r.hire], ['면담한 사람', r.by], ['면담 날짜', C.longDate(r.day)], ['시간', r.t1 && r.t2 ? r.t1 + ' ~ ' + r.t2 : r.t1], ['장소', r.place], ['함께한 사람', r.att || '없음']];
  if (r.kind === K_END) m.push(['계약 기간', r.c1], ['안내한 결과', r.c2]);
  if (r.kind === K_OUT) m.push(['희망 퇴직일', C.longDate(r.d1)], ['먼저 말한 사람', r.d2]);
  const L = secs(r);
  if (r.op) L.push(['근로자 의견', '', r.op]);
  if (r.st === 'no') L.push(['서명하지 않은 이유', '', (r.why || '') + '\n함께 있던 사람: ' + (r.wit || '')]);
  if (fx && fx.length) L.push(['정정 기록', '원래 내용은 그대로 둠', fx.map(f => at(f.at) + ' ' + f.by + ': ' + f.t).join('\n')]);
  return '<article class="pp b"><div class="hd"><div><p class="kd">' + esc(r.kind) + '</p><h2>면담 기록</h2></div><small>' + (r.no ? '기록번호 ' + esc(r.no) + '<br>' : '') + esc(C.longDate(r.day)) + '</small></div>' +
    '<dl class="mt">' + m.map(x => '<div><dt>' + x[0] + '</dt><dd>' + (esc(x[1]) || '-') + '</dd></div>').join('') + '</dl>' +
    L.map(x => '<section class="s"><h3>' + esc(x[0]) + (x[1] ? '<small>' + x[1] + '</small>' : '') + '</h3>' + txt(x[2]) + '</section>').join('') +
    '<p class="cf">' + CONFIRM + '</p><div class="sg"><div><span><small>근로자</small><b>' + esc(r.name) + '</b></span>' + (r.st === 'ok' ? sig(r.sig) : r.st === 'no' ? '<b style="font-size:14px">서명 거부</b>' : '<span class="none">서명 전</span>') + '</div>' +
    '<div><span><small>면담한 사람</small><b>' + esc(r.by) + '</b></span>' + sig(r.msig) + '</div></div>' +
    foot((r.no ? '기록번호 ' + esc(r.no) : '') + (r.sat ? ' ' + sep + (r.st === 'ok' ? ' 서명 ' : ' 잠김 ') + at(r.sat) : r.at ? ' ' + sep + ' 저장 ' + at(r.at) : '')) + '</article>';
}
const of = n => (list || []).filter(r => r.name === n).sort((a, b) => (a.day + a.t1).localeCompare(b.day + b.t1));
function history(n) {
  const x = of(n), l = x[x.length - 1] || {};
  return '<article class="pp b"><div class="hd"><div><p class="kd">' + esc(l.part) + '</p><h2>' + esc(n) + ' 면담 이력</h2></div><small>면담 ' + x.length + '회<br>뽑은 날 ' + C.longDate(ymd()) + '</small></div>' +
    '<dl class="mt">' + [['입사일', l.hire || '-'], ['첫 면담', C.longDate(x[0] && x[0].day)], ['마지막 면담', C.longDate(l.day)]].map(y => '<div><dt>' + y[0] + '</dt><dd>' + esc(y[1]) + '</dd></div>').join('') + '</dl>' +
    '<table class="hs"><thead><tr><th style="width:104px">날짜</th><th>확인한 사실</th><th>함께 정한 것</th><th style="width:96px">서명</th></tr></thead><tbody>' +
    x.map(r => '<tr><td><b>' + r.day + '</b><br><span class="hk">' + esc(r.kind) + '</span><br><small>' + esc(r.no) + '</small></td><td><p>' + esc(r.fact) + '</p>' + ((fixes[r.id] || []).length ? '<small>정정 기록 ' + fixes[r.id].length + '건 (원본 참고)</small>' : '') + '</td><td><p>' + esc(r.plan) + '</p></td><td>' + (r.st === 'ok' ? sig(r.sig) : ST[r.st][1]) + '</td></tr>').join('') + '</tbody></table>' +
    foot('원본은 기록번호별로 보관') + '</article>';
}
const zro = new ResizeObserver(es => es.forEach(e => zoom(e.target)));
const zoom = s => { if (s.firstElementChild && s.clientWidth) s.firstElementChild.style.zoom = s.clientWidth / 794; };
function fit() { zro.disconnect(); document.querySelectorAll('.sheet').forEach(s => { zoom(s); zro.observe(s); }); }

// ---------- 화면
function loginHtml() {
  return '<div class="card login"><h2>관리자 로그인</h2><div class="seg">' + ROLES.map((a, i) => '<button data-who="' + i + '" aria-pressed="' + (login.who === i) + '">' + a.label + '</button>').join('') + '</div>' +
    '<input id="pw" type="password" autocomplete="current-password" placeholder="비밀번호" aria-label="비밀번호">' + (login.err ? '<p class="err">' + esc(login.err) + '</p>' : '') +
    '<button class="big" data-login="1"' + (login.busy ? ' disabled' : '') + '>' + (login.busy ? '확인 중…' : '들어가기') + '</button><p class="note" style="margin-top:8px">소장 · 부소장만 들어올 수 있어요. 허브와 같은 비밀번호예요.</p></div>';
}
// 다시 만나기로 한 날: 그 뒤에 그분과 면담했거나 「챙김 끝」을 눌렀으면 뺌
const due = () => list.filter(r => isDay(r.next) && !r.done && !list.some(x => x.name === r.name && x.day > r.day)).sort((a, b) => a.next.localeCompare(b.next));
const ddt = d => { const n = gap(d); return n === 0 ? '오늘' : n > 0 ? n + '일 뒤' : -n + '일 지남'; };
const go = h => { if (location.hash === h || (h === '#' && !location.hash)) draw(); else location.hash = h; };
const done = h => { if (location.hash === h) draw(); else Back.to(h); };   // 저장 · 지우기 뒤: 쓰던 화면을 기록에 안 남김 (뒤로 = 목록)
const recH = r => '#r/' + encodeURIComponent(r.id), perH = n => '#p/' + encodeURIComponent(n);
function rowsHtml() {
  const f = list.filter(r => (!kf || r.kind === kf) && (!q || [r.name, r.part, r.kind, r.no].concat(TEXTS.map(k => r[k])).join(' ').includes(q))).sort((a, b) => (b.day + b.t1).localeCompare(a.day + a.t1));
  if (!f.length) return '<p class="empty">' + (list.length ? '찾는 기록이 없어요.' : '아직 면담 기록이 없어요. 오른쪽 위 「새 면담 기록」으로 시작하세요.') + '</p>';
  if (tab === 'who') return '<div class="ppl">' + Array.from(new Set(f.map(r => r.name))).sort((a, b) => a.localeCompare(b, 'ko')).map(n => { const x = of(n), l = x[x.length - 1]; return '<button data-go="' + esc(perH(n)) + '"><span class="c">' + x.length + '<small>회</small></span><b>' + esc(n) + '</b><p>' + esc(l.part) + '</p><p>마지막 ' + C.longDate(l.day) + '</p></button>'; }).join('') + '</div>';
  const y = ymd().slice(0, 4);
  return f.map(r => '<button class="row" data-go="' + esc(recH(r)) + '"><span class="dt">' + md(r.day) + '<small>' + (r.day.slice(0, 4) === y ? wd(r.day) + '요일' : r.day.slice(0, 4) + '년') + '</small></span><span class="nm"><b>' + esc(r.name) + '</b><small>' + esc(r.part) + '</small></span><span class="tx"><em>' + esc(r.kind) + '</em><span>' + esc(String(r.fact || '').split('\n')[0]) + '</span></span>' + stHtml(r) + '</button>').join('');
}
function homeHtml() {
  const t = ymd(), w = list.filter(r => r.st === 'wait'), nx = due();
  const li = (r, d, s, late) => '<li><button data-go="' + esc(recH(r)) + '"><span class="d' + (late ? ' late' : '') + '">' + d + '</span><b>' + esc(r.name) + '</b><span>' + s + '</span></button></li>';
  return '<div class="home"><div class="side"><section class="card hero"><p>이번 달 면담</p><div class="n">' + list.filter(r => r.day.slice(0, 7) === t.slice(0, 7)).length + '<small>건</small></div><dl><div><dt>올해</dt><dd>' + list.filter(r => r.day.slice(0, 4) === t.slice(0, 4)).length + '건</dd></div><div><dt>서명 대기</dt><dd>' + w.length + '건</dd></div></dl></section>' +
    '<section class="card"><h2>챙길 일</h2>' + (w.length + nx.length ? '<ul class="todo">' + w.map(r => li(r, '서명', md(r.day) + ' 면담, 아직 서명 전')).join('') + nx.map(r => li(r, ddt(r.next), md(r.next) + ' 다시 만나기로 함', gap(r.next) < 0)).join('') + '</ul>' : '<p class="note">지금 챙길 면담이 없어요.</p>') + '</section></div>' +
    '<section class="card"><div class="tools"><div class="seg"><button data-tab="date" aria-pressed="' + (tab === 'date') + '">날짜순</button><button data-tab="who" aria-pressed="' + (tab === 'who') + '">사람별</button></div><input id="q" type="search" placeholder="이름이나 내용으로 찾기" aria-label="찾기" value="' + esc(q) + '"></div>' +
    '<div class="chips">' + [''].concat(Object.keys(KIND)).map(k => '<button class="chip" data-kf="' + esc(k) + '" aria-pressed="' + (kf === k) + '">' + (k || '전체') + '</button>').join('') + '</div><div id="rows">' + rowsHtml() + '</div></section></div>';
}
// ---------- 쓰기
function blank(name) {
  const last = (list || []).slice().sort((a, b) => Number(b.at || 0) - Number(a.at || 0))[0] || {}, now = C.hm(Date.now());
  const o = { id: '', no: '', name: '', part: '', hire: '', kind: '정기 면담', day: ymd(), t1: now, t2: '', place: last.place || '', by: role.label, att: '', fact: '', say: '', guide: '', plan: '', next: '', c1: '', c2: '아직 정하지 않음', d1: '', d2: '근로자 본인', memo: '' };
  if (name) setName(o, name);
  return o;
}
function setName(o, n) { const last = of(n).pop() || {}, p = (pool || {})[n] || {}; o.name = n; o.part = p.part || last.part || ''; o.hire = p.hire || last.hire || ''; }
const opt = (a, v) => a.map(x => '<option' + (x === v ? ' selected' : '') + '>' + esc(x) + '</option>').join('');
const inp = (k, l, type, o) => '<label>' + l + '<input id="f-' + k + '" data-f="' + k + '"' + (type ? ' type="' + type + '"' : ' maxlength="100"') + ' value="' + esc(F[k]) + '"' + (o || '') + '></label>';
const area = (k, l, h, ph) => '<div><label>' + l + '<span class="h">' + h + '</span><textarea id="f-' + k + '" data-f="' + k + '" maxlength="4000" placeholder="' + esc(ph) + '">' + esc(F[k]) + '</textarea></label><div data-tip="' + k + '"></div></div>';
function pastHtml() {
  if (!F.name) return '';
  const x = of(F.name).filter(r => r.id !== F.id), s = x.filter(r => r.kind === F.kind);
  return '<div class="past"><b>' + esc(F.name) + '</b> 님 ' + (x.length ? '앞선 면담 ' + x.length + '회' + (s.length ? ', 그중 같은 종류 ' + s.length + '회 (' + s.map(r => md(r.day)).join(', ') + ')' : '') : '첫 면담이에요.') + '</div>';
}
function namesHtml() {
  const g = {}; Object.keys(pool || {}).forEach(n => { (g[pool[n].part] = g[pool[n].part] || []).push(n); });
  const known = pool && pool[F.name];
  return '<option value="">고르기</option>' + (F.name && !known ? '<option selected>' + esc(F.name) + '</option>' : '') +
    C.PARTS.filter(p => g[p]).map(p => '<optgroup label="' + p + '">' + g[p].sort((a, b) => a.localeCompare(b, 'ko')).map(n => '<option' + (n === F.name ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</optgroup>').join('') + '<option value="*">명단에 없는 분 직접 쓰기…</option>';
}
function exHtml() {
  if (F.kind === K_END) return '<div class="g g2">' + inp('c1', '계약 기간', '', ' placeholder="예) 2026-04-14 ~ 2027-04-13"') + '<label>안내한 결과<select id="f-c2" data-f="c2">' + opt(['아직 정하지 않음', '계약 갱신', '계약 만료로 종료'], F.c2) + '</select></label></div><p class="tip">재계약을 안 할 때는 이유와 근거를 회사가 설명해야 할 수 있어요. 평가 결과와 앞선 면담 날짜를 사실로 적고, 근로자가 의견을 낼 기회를 주세요.</p>';
  if (F.kind === K_OUT) return '<div class="g g2">' + inp('d1', '희망 퇴직일', 'date') + '<label>먼저 말한 사람<select id="f-d2" data-f="d2">' + opt(['근로자 본인', '회사'], F.d2) + '</select></label></div><p class="tip">누가 먼저 말했는지, 본인 뜻인지가 나중에 가장 중요해요. 사직서는 본인이 직접 쓰게 해 주세요.</p>';
  return '';
}
function writeHtml() {
  return '<div class="write"><form class="form" id="form" autocomplete="off"><fieldset class="card"><legend>누구와, 어떤 면담인가요</legend><div><div class="chips">' + Object.keys(KIND).map(k => '<button type="button" class="chip" data-kind="' + esc(k) + '" aria-pressed="' + (F.kind === k) + '">' + k + '</button>').join('') + '</div>' +
    '<div class="g g3"><label>이름<select id="f-name">' + namesHtml() + '</select></label>' + inp('day', '날짜', 'date') + inp('place', '장소', '', ' placeholder="예) 관리사무실"') + inp('t1', '시작', 'time') + inp('t2', '끝', 'time') + inp('att', '함께한 사람', '', ' placeholder="없으면 비워 두기"') + '</div><div id="past">' + pastHtml() + '</div></div></fieldset>' +
    '<fieldset class="card"><legend>면담 내용</legend><div class="g">' + exHtml() + area('fact', KIND[F.kind].fact, '언제, 어디서, 무엇을, 몇 번. 느낌보다 숫자와 날짜로', KIND[F.kind].ph) + area('say', '근로자가 한 말', '본인 말을 되도록 그대로', '예) “버스가 자주 늦어서 그랬습니다.”') + area('guide', '회사가 안내한 내용', '부탁하거나 설명한 것', '예) 늦을 때는 근무 시작 전에 전화하도록 안내함.') + '</div></fieldset>' +
    '<fieldset class="card"><legend>함께 정한 것</legend><div class="g">' + area('plan', '약속한 내용', '누가, 무엇을, 언제까지', '예) 3월 말까지 출근 시각을 함께 확인하기로 함.') + '<div class="g g2"><label>다음 면담 날짜<span class="h">정하면 「챙길 일」에 떠요</span><input id="f-next" type="date" data-f="next" value="' + esc(F.next) + '"></label><label>관리자 메모<span class="h">종이와 서명 화면에는 안 나와요</span><input id="f-memo" data-f="memo" maxlength="1000" value="' + esc(F.memo) + '"></label></div></div></fieldset>' +
    '<div class="end card"><button type="button" class="big sec" data-clear="1">' + (F.id ? '고치기 취소' : '비우기') + '</button><button type="button" class="big sec only-s" data-peek="1">종이 보기</button><button class="big" id="save"' + (busy ? ' disabled' : '') + '>' + (busy ? '저장 중…' : '저장하고 서명 받기') + '</button></div></form>' +
    '<aside class="live' + (peek ? ' on' : '') + '" id="live"><p>뽑으면 이렇게 나와요</p><div class="sheet" id="lp">' + paper(F) + '</div></aside></div>';
}
function tips() { document.querySelectorAll('[data-tip]').forEach(e => { const k = e.dataset.tip; e.innerHTML = (k === 'say' ? RX.slice(1, 2) : RX).filter(x => x[0].test(F[k])).map(x => '<p class="tip">' + x[1] + '</p>').join(''); }); }
function live() { const l = $('#lp'); if (l) { l.innerHTML = paper(F); zoom(l); } }
// ---------- 한 건 · 한 사람
function recHtml(r) {
  const fx = fixes[r.id], pend = due().includes(r);
  return '<div class="view"><div class="sheet">' + paper(r, fx) + '</div><div class="side"><section class="card"><h2>' + esc(r.name) + ' ' + sep + ' ' + esc(r.kind) + '</h2><p style="margin-bottom:12px">' + stHtml(r) + '</p>' + (fx === null ? '<p class="err" style="margin:0 0 10px">정정 기록을 못 읽었어요. 새로 고친 뒤 인쇄해 주세요.</p>' : '') + '<div class="acts">' +
    (r.st === 'wait' ? '<button class="big" data-sign="1">서명 받기</button>' : '') + '<button class="big' + (r.st === 'wait' ? ' sec' : '') + '" data-print="1">인쇄 ' + sep + ' PDF 저장</button>' +
    (r.st === 'wait' ? '<button class="big sec" data-edit="1">내용 고치기</button>' : '<button class="big sec" data-fix="1">정정 기록 남기기</button>') +
    (pend ? '<button class="big sec" data-done="1">다음 면담 챙김 끝</button>' : '') +
    '<button class="big sec" data-go="' + esc(perH(r.name)) + '">' + esc(r.name) + ' 님 이력 모아 보기</button>' + (r.st === 'wait' ? '<button class="big red" data-del="1">지우기</button>' : '') + '</div></section>' +
    '<section class="card"><h2>관리자 메모</h2>' + (r.memo ? '<p class="memo">' + esc(r.memo) + '</p>' : '') + '<p class="note" style="margin:4px 0 8px">종이와 서명 화면에는 안 나와요.</p><button class="chip" data-memo="1">' + (r.memo ? '메모 고치기' : '메모 쓰기') + '</button></section>' +
    '<section class="card"><h2>보관 기록</h2><ul class="log"><li>' + esc(r.by) + ' 저장<small>' + at(r.at) + '</small></li>' + (r.sat ? '<li>' + (r.st === 'ok' ? '근로자 서명' : '서명 거부 기록') + ', 내용 잠김<small>' + at(r.sat) + '</small></li>' : '') + (fx || []).map(f => '<li>' + esc(f.by) + ' 정정<small>' + at(f.at) + '</small></li>').join('') + '</ul>' +
    '<p class="note" style="margin-top:8px">' + (r.st === 'wait' ? '서명을 받으면 내용이 잠겨요. 그 전까지는 고치거나 지울 수 있어요.' : '내용을 고치거나 지울 수 없어요. 바로잡을 것은 정정 기록으로 종이 아래에 덧붙어요.') + '</p></section></div></div>';
}
function perHtml(n) {
  const x = of(n).reverse();
  return '<div class="view"><div class="sheet">' + history(n) + '</div><div class="side"><section class="card"><h2>' + esc(n) + ' 님 이력</h2><p class="note" style="margin-bottom:12px">계약 갱신을 정하기 전에 이 한 장으로 흐름을 볼 수 있어요.</p><div class="acts"><button class="big" data-print="1">인쇄 ' + sep + ' PDF 저장</button><button class="big sec" data-newfor="' + esc(n) + '">이 분과 새 면담</button></div></section>' +
    '<section class="card"><h2>기록 원본</h2><ul class="todo">' + x.map(r => '<li><button data-go="' + esc(recH(r)) + '"><b>' + esc(r.kind) + '</b><span>' + C.longDate(r.day) + '</span></button></li>').join('') + '</ul></section></div></div>';
}
function route() { const h = location.hash.replace(/^#/, ''), i = h.indexOf('/'); let id = ''; try { id = i < 0 ? '' : decodeURIComponent(h.slice(i + 1)); } catch (e) {} return { v: i < 0 ? h : h.slice(0, i), id }; }
const curRec = () => { const r = route(); return r.v === 'r' && list ? list.find(x => x.id === r.id) : null; };
function draw(keep) {
  const r = route(), y = scrollY, m = $('#main'); let print = '';
  $('#who').textContent = role ? '소장, 부소장만 볼 수 있음' : '';
  $('#add').hidden = !role || !unlocked || !list || r.v === 'new';
  $('#ttl').textContent = r.v === 'new' ? (F && F.id ? '면담 기록 고치기' : '새 면담 기록') : '면담 기록';
  $('#back').href = r.v ? '#' : '../#people';
  if (user === null) return;
  if (!role) { m.innerHTML = loginHtml(); $('#print').innerHTML = ''; return; }
  if (!unlocked) { m.innerHTML = '<div class="card login"><h2>비밀번호가 필요해요</h2><p class="note" style="margin-bottom:12px">인사 화면과 같은 4자리예요.</p><button class="big" data-pin="1">비밀번호 넣고 보기</button></div>'; return; }
  if (!list) { m.innerHTML = '<div class="card">' + (msg ? '<p class="err">' + esc(msg) + '</p><button class="chip" data-reload="1" style="margin-top:10px">다시 읽기</button>' : '<p class="note">읽는 중…</p>') + '</div>'; return; }
  if (r.v === 'new') { if (!F) F = draft.get() || blank(); m.innerHTML = writeHtml(); tips(); }
  else if (r.v === 'r') {
    const x = curRec();
    if (!x) m.innerHTML = '<p class="empty">이 기록을 찾지 못했어요.</p>';
    else { if (fixes[x.id] === undefined) { fixes[x.id] = []; loadFix(x.id).then(() => { if (curRec() === x) draw(true); }); } m.innerHTML = recHtml(x); print = paper(x, fixes[x.id]); }
  } else if (r.v === 'p' && of(r.id).length) {
    const need = of(r.id).filter(x => fixes[x.id] === undefined);
    if (need.length) { need.forEach(x => { fixes[x.id] = []; }); Promise.all(need.map(x => loadFix(x.id))).then(() => { if (route().id === r.id) draw(true); }); }
    m.innerHTML = perHtml(r.id); print = history(r.id);
  } else m.innerHTML = homeHtml();
  $('#print').innerHTML = print; fit(); scrollTo(0, keep ? y : 0);
  if (signNext && curRec() && curRec().id === signNext) { const id = signNext; signNext = ''; signOpen(id); }
}

// ---------- 저장
// 인터넷이 약하면 저장 약속이 안 끝남 → 8초 뒤 알려 주고 계속 기다림 (연결되면 저절로 올라감)
async function wait(p) { const t = setTimeout(() => toast('인터넷이 약해 아직 저장 중이에요. 창을 닫지 말고 기다려 주세요.', true), 8000); try { return await p; } finally { clearTimeout(t); } }
const nextNo = day => { const y = day.slice(0, 4); return y + '-' + String(1 + Math.max(0, ...list.filter(r => String(r.no).slice(0, 4) === y).map(r => Number(String(r.no).slice(5)) || 0))).padStart(3, '0'); };
async function save() {
  if (busy) return;
  const bad = !F.name ? '이름을 골라 주세요.' : !isDay(F.day) ? '날짜를 골라 주세요.' : F.t1 && F.t2 && F.t2 < F.t1 ? '끝난 시간이 시작보다 빨라요.' : !F.fact.trim() ? '「' + KIND[F.kind].fact + '」 칸을 적어 주세요.' : F.next && F.next <= F.day ? '다음 면담 날짜는 면담한 날보다 뒤로 골라 주세요.' : '';
  if (bad) { toast(bad, true); return; }
  if (!F.id && !F.msig) { F.msig = await mySig(); if (!F.msig) return; }
  busy = true; $('#save').disabled = true; $('#save').textContent = '저장 중…';
  const d = {}; ['name', 'part', 'hire', 'kind', 'day', 't1', 't2', 'place', 'att', 'next', 'memo'].concat(TEXTS).forEach(k => { d[k] = String(F[k] || '').trim(); });
  const E = F.kind === K_END, O = F.kind === K_OUT; d.c1 = E ? F.c1.trim() : ''; d.c2 = E ? F.c2 : ''; d.d1 = O ? F.d1 : ''; d.d2 = O ? F.d2 : '';
  try {
    let id = F.id;
    if (id) await wait(S.merge('talks/' + id, d));
    else { await loadList(); const a = S.add('talks', Object.assign(d, { no: nextNo(F.day), by: role.label, uid: user.uid, msig: F.msig, st: 'wait', at: S.SERVER_TIME })); id = a.id; await wait(a.done); }
    draft.del(); F = null; busy = false; await loadList(); signNext = id; done('#r/' + id);
  } catch (e) { busy = false; const b = $('#save'); if (b) { b.disabled = false; b.textContent = '저장하고 서명 받기'; } toast('저장하지 못했어요. 쓴 글은 그대로 있어요. ' + errOf(e), true); }
}
async function patch(r, d, okMsg) { try { await wait(S.merge('talks/' + r.id, d)); await loadList(); draw(true); if (okMsg) toast(okMsg); return true; } catch (e) { toast('저장하지 못했어요. ' + errOf(e), true); return false; } }

// ---------- 화면을 덮는 창 (서명 · 거부 · 정정 · 메모)
const over = h => { const o = $('#over'); o.innerHTML = '<div role="dialog" aria-modal="true">' + h + '</div>'; o.hidden = false; o.scrollTop = 0; document.body.style.overflow = 'hidden'; $('#main').inert = true; };
const shut = () => { $('#over').hidden = true; $('#over').innerHTML = ''; document.body.style.overflow = ''; $('#main').inert = false; };
// 면담한 사람 서명: 처음 한 번만 받아 두고 다음부터 저절로 (그때 서명을 기록에 같이 넣어 둠)
async function mySig() {
  try { const d = await S.get('talk_sig/' + user.uid); if (d && d.sig) return d.sig; } catch (e) { toast('내 서명을 못 읽었어요. ' + errOf(e), true); return ''; }
  return new Promise(res => {
    over('<h2>' + role.label + '님 서명을 한 번 등록해 주세요</h2><p class="note">다음부터는 「면담한 사람」 칸에 저절로 들어가요.</p><canvas class="pad" id="pad" width="600" height="240"></canvas><div class="two"><button class="big sec" id="no">취소</button><button class="big sec" id="clr">다시 쓰기</button><button class="big" id="ok">등록</button></div>');
    const p = C.pad($('#pad')); $('#clr').onclick = p.clear; $('#no').onclick = () => { shut(); res(''); };
    $('#ok').onclick = async () => { let s; try { s = C.cleanSig(p.get()); } catch (e) { return toast(e.message, true); } $('#ok').disabled = true; try { await wait(S.set('talk_sig/' + user.uid, { sig: s, at: S.SERVER_TIME })); shut(); res(s); } catch (e) { $('#ok').disabled = false; toast('저장하지 못했어요. ' + errOf(e), true); } };
  });
}
const fin = t => over('<div class="fin"><h2>' + t + '</h2><p class="note" style="margin:8px 0 24px">기기를 ' + role.label + '님께 돌려주세요.</p><button class="big" id="fin" style="width:100%">기록 보기</button></div>');
function signOpen(id) {
  const r = list.find(x => x.id === id); if (!r || r.st !== 'wait') return;
  over('<h2>' + esc(r.name) + ' 님, 내용을 읽고 서명해 주세요</h2><p class="note">' + esc(r.kind) + ' ' + sep + ' ' + C.longDate(r.day) + '</p><div class="sumy" tabindex="0">' +
    (r.kind === K_END ? [['계약 기간', '', r.c1], ['안내한 결과', '', r.c2]] : r.kind === K_OUT ? [['희망 퇴직일', '', C.longDate(r.d1)], ['먼저 말한 사람', '', r.d2]] : []).concat(secs(r)).map(x => '<b>' + esc(x[0]) + '</b>\n' + esc(x[2] || '없음')).join('\n\n') + '</div>' +
    '<label>덧붙이고 싶은 말 (없으면 비워 두세요)<input id="op" maxlength="1000"></label><canvas class="pad" id="pad" width="600" height="240" aria-label="서명하는 칸"></canvas><p class="note">' + CONFIRM + '</p>' +
    '<div class="two"><button class="big sec" id="no">서명하지 않음</button><button class="big sec" id="clr">다시 쓰기</button><button class="big" id="ok">서명 완료</button></div><button class="chip" id="later" style="margin-top:12px">나중에 받기</button>');
  const p = C.pad($('#pad')); $('#clr').onclick = p.clear; $('#later').onclick = shut; $('#no').onclick = () => refuseOpen(r);
  $('#ok').onclick = async () => {
    let s; try { s = C.cleanSig(p.get()); } catch (e) { return toast(e.message, true); }
    $('#ok').disabled = true;
    if (await patch(r, { st: 'ok', sig: s, op: $('#op').value.trim(), sat: S.SERVER_TIME })) fin('서명을 마쳤어요. 고맙습니다.'); else if ($('#ok')) $('#ok').disabled = false;
  };
}
function refuseOpen(r) {
  over('<h2>서명하지 않은 것도 기록으로 남겨요</h2><p class="note">억지로 받지 않아도 괜찮아요. 이유와 함께 있던 사람을 적어 두세요. 남기면 내용이 잠겨요.</p><div class="g" style="margin-top:12px"><label>서명하지 않은 이유<textarea id="why" maxlength="1000" placeholder="본인 말 그대로"></textarea></label><label>함께 있던 사람<input id="wit" maxlength="100" value="' + esc(r.att) + '"></label></div><div class="two"><button class="big sec" id="no">뒤로</button><button class="big" id="ok">기록하기</button></div>');
  $('#no').onclick = () => signOpen(r.id);
  $('#ok').onclick = async () => { const why = $('#why').value.trim(), wit = $('#wit').value.trim(); if (!why || !wit) return toast('이유와 함께 있던 사람을 모두 적어 주세요.', true); $('#ok').disabled = true; if (await patch(r, { st: 'no', why, wit, sat: S.SERVER_TIME }, '서명 거부로 보관했어요.')) shut(); else $('#ok').disabled = false; };
}
function textOpen(title, note, label, val, max, cb) {
  over('<h2>' + title + '</h2><p class="note">' + note + '</p><label style="margin-top:12px">' + label + '<textarea id="tx" maxlength="' + max + '">' + esc(val) + '</textarea></label><div class="two"><button class="big sec" id="no">취소</button><button class="big" id="ok">저장</button></div>');
  $('#no').onclick = shut; $('#ok').onclick = async () => { $('#ok').disabled = true; if (await cb($('#tx').value.trim())) shut(); else if ($('#ok')) $('#ok').disabled = false; };
}
const fixOpen = r => textOpen('정정 기록 남기기', '원래 내용은 그대로 두고, 날짜와 함께 종이 아래에 덧붙어요. 한 번 남기면 지울 수 없어요.', '바로잡을 내용', '', 1000, async t => {
  if (!t) { toast('바로잡을 내용을 적어 주세요.', true); return false; }
  try { await wait(S.add('talks/' + r.id + '/fix', { t, by: role.label, uid: user.uid, at: S.SERVER_TIME }).done); await loadFix(r.id); draw(true); toast('정정 기록을 덧붙였어요.'); return true; } catch (e) { toast('저장하지 못했어요. ' + errOf(e), true); return false; }
});
function print() {
  const r = curRec(), t = document.title; document.title = r ? '면담기록_' + r.no + '_' + r.name : '면담이력_' + route().id;
  window.print(); setTimeout(() => { document.title = t; }, 500);
}

// ---------- 누르기 · 쓰기
document.addEventListener('click', async e => {
  if (e.target.id === 'fin') { shut(); return; }
  const t = e.target.closest('button'); if (!t) return; const d = t.dataset, r = curRec();
  if (d.who) { login.who = Number(d.who); draw(); }
  else if (d.login) doLogin();
  else if (d.pin) start();
  else if (d.reload) { msg = ''; list = null; start(); }
  else if (d.go) go(d.go);
  else if (d.tab) { tab = d.tab; draw(true); }
  else if (d.kf != null) { kf = d.kf; draw(true); }
  else if (d.kind) { F.kind = d.kind; draft.set(); draw(true); }
  else if (d.peek) { peek = !peek; $('#live').classList.toggle('on', peek); fit(); if (peek) $('#live').scrollIntoView(); }
  else if (d.clear) { if (F.id) { const id = F.id; F = null; draft.del(); done('#r/' + id); } else if (await ask('쓰던 글을 모두 비울까요?', { ok: '비우기', danger: true })) { F = blank(); draft.del(); draw(); } }
  else if (t.id === 'add' || d.newfor) { const old = draft.get(); if (old && !old.id && !d.newfor) { F = old; toast('쓰던 글을 이어서 열었어요.'); } else if (old && d.newfor && !await ask('쓰던 면담 기록이 있어요. 비우고 새로 쓸까요?', { ok: '새로 쓰기', danger: true })) F = old; else { F = blank(d.newfor); draft.del(); } go('#new'); }
  else if (!r && d.print) print();
  else if (!r) return;
  else if (d.print) print();
  else if (d.sign) signOpen(r.id);
  else if (d.edit) { F = Object.assign(blank(), r, { c2: r.c2 || '아직 정하지 않음', d2: r.d2 || '근로자 본인' }); draft.set(); go('#new'); }
  else if (d.fix) fixOpen(r);
  else if (d.memo) textOpen('관리자 메모', '종이와 서명 화면에는 안 나와요.', '메모', r.memo, 1000, t2 => patch(r, { memo: t2 }));
  else if (d.done) patch(r, { done: true }, '챙길 일에서 뺐어요.');
  else if (d.del) { if (await ask('이 면담 기록을 지울까요?\n서명 전이라 지울 수 있어요. 되돌릴 수 없어요.', { ok: '지우기', danger: true })) { try { await wait(S.del('talks/' + r.id)); await loadList(); done('#'); toast('지웠어요.'); } catch (x) { toast('지우지 못했어요. ' + errOf(x), true); } } }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') { q = t.value.trim(); $('#rows').innerHTML = rowsHtml(); }
  else if (F && t.dataset.f) { F[t.dataset.f] = t.value; draft.set(); tips(); live(); }
});
document.addEventListener('change', async e => {
  const t = e.target; if (t.id !== 'f-name' || !F) return;
  let n = t.value;
  if (n === '*') { n = C.cleanName(window.UI && UI.input ? await UI.input('이름을 적어 주세요', '') : prompt('이름을 적어 주세요')); if (n) setName(F, n); }
  else if (n) setName(F, n); else Object.assign(F, { name: '', part: '', hire: '' });
  t.innerHTML = namesHtml(); $('#past').innerHTML = pastHtml(); draft.set(); live();
});
document.addEventListener('submit', e => { e.preventDefault(); save(); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'pw') doLogin(); });
async function doLogin() {
  const pw = ($('#pw') || {}).value || ''; if (!pw) { login.err = '비밀번호를 적어 주세요.'; draw(); return; }
  login.busy = true; login.err = ''; draw();
  try { await S.signInEmail(ROLES[login.who].email, pw); } catch (e) { login.err = /network|offline/i.test(String(e && (e.code || e.message))) ? '인터넷 연결을 확인해 주세요.' : '비밀번호가 맞지 않아요.'; }
  login.busy = false; draw();
}
async function start() {
  unlocked = PIN.passed(); draw();
  if (!unlocked) { unlocked = await PIN.gate('면담 기록'); draw(); if (!unlocked) return; }
  await Promise.all([loadList(), loadPool()]); draw();
}
window.addEventListener('hashchange', () => { shut(); if (role) { if (route().v !== 'new' && !busy) F = null; draw(); } });
S.onUser(u => {
  user = u || false; const was = role; role = !u || u.anon ? null : ROLES.find(r => r.uid === u.uid) || null;
  if (u && !u.anon && !role) login.err = '지금 로그인된 계정은 면담 기록을 볼 수 없어요 (소장 · 부소장만).';
  if (!role) { list = null; fixes = {}; F = null; unlocked = false; shut(); draw(); } else if (role !== was) { list = null; start(); }
});
window.__talk = { ver: VER };
