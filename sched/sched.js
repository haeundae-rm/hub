// hub/sched/sched.js — 📅 하우스맨 근무 스케줄 편성 (2026-11-22)
// 8인(오더테이커·주간전용·로테이터) 월 스케줄을 규칙 기반으로 자동 편성 → 손으로 다듬기 → 확정 → 엑셀
// 편성 엔진은 solver.js (window.HKSolver, 순수 계산·Firebase 모름). 규칙 명세는 claude 프로젝트 '하우스맨 스케줄 편성' 문서
// 저장: hksched/cfg = 명단(구분·방편성·이월·누적) · 관리자 · 필요인원 · 누적 현황(hist: E조·C조 월별, 국공휴 출근)
//       hksched/{YYYY-MM} = 그 달 휴무신청 · 직접 고정 · 관리자 칸 · 편성 결과 · 상태(작성중/확정)
// 쓰는 사람: 소장·부소장만 (허브 첫 화면 '근무 스케줄 편성' 칸). 하우스키퍼·파트장 계정이 열면 보기 화면(view.html)으로 보냄 (11/22 기능 분리)
import * as DB from '../../rm/app/store.js';
import { printSchedule, exportSchedule } from './print.js?v=2026.12.03-12';
import { snap, isMobile } from './snap.js?v=2026.11.22-15';
import { TAGS, TAG_LONG, tagOf, topHtml, lineText } from './tag.js?v=2026.12.01-13';   // 🏷️ 반차 · 연차 · 대휴 표시 · 메모 (12/1)
import { cumOf, ecMonths } from './cum.js?v=2026.12.24-4';   // 📊 누적 셈 (12/24)
const $ = id => document.getElementById(id);
const HOL = {2026:{1:[1],2:[16,17,18],3:[1],5:[1,5,24],6:[3,6],7:[17],8:[15],9:[24,25,26],10:[3,9],12:[25]},
             2027:{1:[1],2:[6,7,8,9],3:[1],5:[1,3,5,13],6:[6],7:[17,19],8:[15,16],9:[14,15,16],10:[3,4,9,11],12:[25,27]}};   // 2027부터 대체공휴일 넣음(11/29 소장님), 2026은 대체공휴일 없이 그대로
const KIND = {ot:'오더테이커(A만)', day:'주간전용(A·E)', rot:'로테이터(A·E·C)'};
const CODES = ['A','E','C','O','B','연'];
const HIST0 = {"ec": {"2026-02": {"박성현": [7, 9], "이진재": [8, 9], "김종민": [8, 9]}, "2026-03": {"박성현": [8, 8], "이진재": [6, 9], "김종민": [7, 8], "김요셉": [8, 7]}, "2026-04": {"박성현": [6, 10], "이진재": [7, 11], "김종민": [8, 10], "김요셉": [7, 10], "이교근": [7, 10], "박동욱": [8, 9]}, "2026-05": {"박성현": [8, 11], "이진재": [7, 11], "김종민": [6, 10], "김요셉": [8, 10], "이교근": [7, 10], "박동욱": [7, 10]}, "2026-06": {"박성현": [6, 10], "이진재": [5, 8], "김종민": [6, 12], "김요셉": [7, 10], "이교근": [7, 11], "박동욱": [7, 9]}, "2026-07": {"박성현": [7, 10], "이진재": [6, 10], "김종민": [8, 11], "김요셉": [7, 10], "이교근": [8, 11], "박동욱": [8, 10]}, "2026-08": {"박성현": [8, 11], "이진재": [8, 10], "김종민": [8, 10], "김요셉": [8, 10], "이교근": [9, 11], "박동욱": [7, 10], "황준호": [13, 0]}, "2026-09": {"박성현": [8, 11], "이진재": [8, 10], "김종민": [8, 10], "김요셉": [8, 10], "이교근": [7, 11], "박동욱": [7, 10], "황준호": [14, 0]}, "2026-10": {"박성현": [8, 12], "이진재": [8, 10], "김종민": [8, 10], "김요셉": [8, 10], "이교근": [7, 10], "박동욱": [7, 10], "황준호": [16, 0]}, "2026-11": {"박성현": [7, 10], "이진재": [9, 10], "김종민": [7, 10], "김요셉": [7, 10], "이교근": [7, 10], "박동욱": [8, 10], "황준호": [15, 0]}}, "hol": [{"date": "2026-01-01", "name": "신정", "att": {"박성현": "휴", "이진재": "출", "장혜지": "출", "한수영": "출", "김현우": "출", "이원향": "출"}}, {"date": "2026-02-16", "name": "설 날", "att": {"박성현": "출", "이진재": "휴", "김종민": "출", "장혜지": "출", "한수영": "휴", "김현우": "출", "이원향": "출"}}, {"date": "2026-02-17", "name": "설 날", "att": {"박성현": "출", "이진재": "출", "김종민": "출", "장혜지": "휴", "한수영": "출", "김현우": "휴", "이원향": "출"}}, {"date": "2026-02-18", "name": "설 날", "att": {"박성현": "출", "이진재": "출", "김종민": "휴", "장혜지": "출", "한수영": "출", "김현우": "출", "이원향": "휴"}}, {"date": "2026-03-01", "name": "삼일절", "att": {"박성현": "출", "이진재": "출", "김종민": "출", "김요셉": "휴", "장혜지": "휴", "한수영": "출", "김현우": "출", "이원향": "출"}}, {"date": "2026-05-01", "name": "근로자의날", "att": {"박성현": "출", "이진재": "출", "김종민": "출", "김요셉": "출", "이교근": "출", "박동욱": "휴", "장혜지": "출", "한수영": "출", "김현우": "출", "이원향": "휴"}}, {"date": "2026-05-05", "name": "어린이날", "att": {"박성현": "출", "이진재": "출", "김종민": "휴", "김요셉": "출", "이교근": "휴", "박동욱": "출", "장혜지": "출", "한수영": "휴", "김현우": "출", "이원향": "출"}}, {"date": "2026-05-24", "name": "부처님오신날", "att": {"박성현": "출", "이진재": "출", "김종민": "출", "김요셉": "휴", "이교근": "출", "박동욱": "출", "장혜지": "휴", "한수영": "출", "김현우": "휴", "이원향": "출"}}, {"date": "2026-06-03", "name": "지방선거", "att": {"박성현": "출", "이진재": "휴", "김종민": "출", "김요셉": "출", "이교근": "휴", "박동욱": "출", "장혜지": "휴", "한수영": "출", "김현우": "출", "이원향": "출"}}, {"date": "2026-06-06", "name": "현충일", "att": {"박성현": "출", "이진재": "출", "김종민": "휴", "김요셉": "출", "이교근": "출", "박동욱": "출", "장혜지": "휴", "한수영": "출", "김현우": "출", "이원향": "출"}}, {"date": "2026-07-17", "name": "제헌절", "att": {"박성현": "출", "이진재": "휴", "김종민": "출", "김요셉": "출", "이교근": "출", "박동욱": "출", "장혜지": "출", "한수영": "출", "김현우": "휴", "이원향": "출"}}, {"date": "2026-08-15", "name": "광복절", "att": {"박성현": "출", "이진재": "출", "김종민": "출", "김요셉": "출", "이교근": "출", "박동욱": "출", "장혜지": "출", "한수영": "출", "김현우": "출", "이원향": "출"}}, {"date": "2026-09-24", "name": "추석", "att": {"박성현": "휴", "이진재": "출", "김종민": "휴", "김요셉": "출", "이교근": "출", "박동욱": "출", "장혜지": "출", "황준호": "출", "한수영": "출", "김현우": "출", "이원향": "휴"}}, {"date": "2026-09-25", "name": "추석", "att": {"박성현": "휴", "이진재": "출", "김종민": "출", "김요셉": "출", "이교근": "휴", "박동욱": "출", "장혜지": "출", "황준호": "출", "한수영": "출", "김현우": "출", "이원향": "출"}}, {"date": "2026-09-26", "name": "추석", "att": {"박성현": "출", "이진재": "출", "김종민": "출", "김요셉": "휴", "이교근": "출", "박동욱": "출", "장혜지": "출", "황준호": "출", "한수영": "출", "김현우": "출", "이원향": "출"}}, {"date": "2026-10-03", "name": "개천절", "att": {"박성현": "휴", "이진재": "휴", "김종민": "출", "김요셉": "출", "이교근": "출", "박동욱": "출", "장혜지": "출", "황준호": "출", "한수영": "출", "김현우": "출", "이원향": "출"}}, {"date": "2026-10-09", "name": "한글날", "att": {"박성현": "출", "이진재": "휴", "김종민": "출", "김요셉": "휴", "이교근": "출", "박동욱": "출", "장혜지": "출", "황준호": "출", "한수영": "출", "김현우": "출", "이원향": "출"}}]};
const defaults = () => ({
  year:2026, month:12, need:{A:2,E:2,C:2,O:2}, eDay:15, leaveMode:'inO',
  staff:[
    {name:'장혜지',kind:'ot',nightKey:false,carry:{type:'O',n:1},cum:{m:4,C:0,E:0,work:.730,holW:12,holT:17}},
    {name:'박성현',kind:'rot',nightKey:true,carry:{type:'O',n:1},cum:{m:10,C:10.2,E:7.3,work:.787,holW:13,holT:17}},
    {name:'이진재',kind:'rot',nightKey:true,carry:{type:'C',n:4},cum:{m:10,C:9.8,E:7.2,work:.779,holW:12,holT:17}},
    {name:'김종민',kind:'rot',nightKey:true,carry:{type:'A',n:1},cum:{m:10,C:10.0,E:7.4,work:.762,holW:12,holT:16}},
    {name:'김요셉',kind:'rot',nightKey:true,carry:{type:'C',n:3},cum:{m:9,C:9.67,E:7.56,work:.770,holW:9,holT:13}},
    {name:'이교근',kind:'rot',nightKey:false,carry:{type:'A',n:5},cum:{m:8,C:10.5,E:7.38,work:.770,holW:9,holT:12}},
    {name:'박동욱',kind:'rot',nightKey:false,carry:{type:'A',n:3},cum:{m:8,C:9.75,E:7.38,work:.750,holW:11,holT:12}},
    {name:'황준호',kind:'day',nightKey:false,carry:{type:'A',n:1},cum:{m:4,C:0,E:14.5,work:.759,holW:5,holT:5}}],
  managers:['한수영','김현우','이원향'], mgr:{}, hist:JSON.parse(JSON.stringify(HIST0)),
  forced:{}, locks:{}, holidays:[25], extra:[], grid:null, seed:1
});
let S = defaults();
// ---------- 저장: Firestore hksched/cfg (명단·누적·관리자) + hksched/{YYYY-MM} (그 달 편성) — 고친 뒤 0.8초 모아서 한 번에
let user = null, role = null, login = { who: 1, err: '', busy: false }, latestKey = '', saveT = 0, saving = false, savedAt = 0, saveErr = '';
const ymKey = (y, m) => y + '-' + String(m).padStart(2, '0');
const canEdit = () => !!(role && role.k === 'boss');
const save = () => { if (!canEdit()) return; clearTimeout(saveT); setSave('저장 대기…'); saveT = setTimeout(saveNow, 800); };
function setSave(t){ const el = $('saveSt'); if (el) el.textContent = t; }
// 확정 버튼을 누른 달 → cfg.lastConf (허브 하우스키퍼 칸 '근무 스케줄' NEW 표시용). 한 번 보내면 지움
let confPending = '';
const newConf = key => { if (confPending !== key) return {}; confPending = ''; return { lastConf: { ym: key, at: DB.SERVER_TIME } }; };
async function saveNow(){
  clearTimeout(saveT); if (!canEdit()) return;
  const key = ymKey(S.year, S.month); saving = true; setSave('저장 중…');
  try {
    const month = { year:S.year, month:S.month, staff:S.staff, managers:S.managers, forced:S.forced, locks:S.locks, mgr:S.mgr, holidays:S.holidays, extra:S.extra, notes:S.notes || {}, tags:S.tags || {}, autoOff:S.autoOff || {}, src:S.src || '',
      grid:S.grid || null, leaveMode:S.leaveMode, seed:S.seed, need:S.need, state:S.state || '작성중', by:role.label, at:DB.SERVER_TIME };
    await DB.set('hksched/' + key, month);
    if (key >= latestKey) {   // 지난 달을 고칠 때는 명단 원본(이월·누적)을 건드리지 않음
      latestKey = key;
      await DB.merge('hksched/cfg', Object.assign({ staff:S.staff, managers:S.managers, need:S.need, eDay:S.eDay, hist:S.hist, cur:key, by:role.label, at:DB.SERVER_TIME }, newConf(key)));
    } else await DB.merge('hksched/cfg', Object.assign({ managers:S.managers, eDay:S.eDay, hist:S.hist }, newConf(key)));
    savedAt = Date.now(); saveErr = ''; setSave('저장됨 ' + new Date().toTimeString().slice(0,5));
  } catch (e) { saveErr = String(e && (e.code || e.message) || e); setSave('저장 실패: ' + saveErr); toast('저장하지 못했어요 — 인터넷 연결이나 권한(규칙)을 확인해 주세요'); }
  saving = false;
}
async function loadMonth(y, m){
  let cfg = null, md = null;
  try { [cfg, md] = await Promise.all([DB.get('hksched/cfg'), DB.get('hksched/' + ymKey(y, m))]); }
  catch (e) { toast('불러오지 못했어요: ' + (e.code || e.message)); }
  const b = defaults(); b.year = y; b.month = m;
  b.holidays = ((HOL[y]||{})[m]||[]).slice(); b.extra = []; b.forced = {}; b.locks = {}; b.mgr = {}; b.grid = null; b.state = '작성중'; b.notes = {}; b.tags = {}; b.autoOff = {}; b.src = '';
  if (cfg) { ['staff','managers','need','eDay','hist'].forEach(k => { if (cfg[k] != null) b[k] = cfg[k]; }); latestKey = cfg.cur || ''; }
  if (md) ['staff','managers','forced','locks','mgr','holidays','extra','grid','leaveMode','seed','need','state','notes','tags','autoOff','src'].forEach(k => { if (md[k] != null) b[k] = md[k]; });
  // 지난 달(엑셀에서 가져온 달)의 명단에는 누적값이 없음 → 지금 명단(cfg)의 값, 없으면 기본값
  const cfgCum = {}; ((cfg && cfg.staff) || defaults().staff).forEach(s => { cfgCum[s.name] = s.cum; });
  b.staff = b.staff.map(s => s.cum ? s : Object.assign({}, s, { cum: cfgCum[s.name] || { m:0, C:10, E:7.5, work:.77, holW:0, holT:0 } }));
  b.notes = b.notes || {}; b.tags = b.tags || {}; b.autoOff = b.autoOff || {};
  b.hist = b.hist || JSON.parse(JSON.stringify(HIST0)); b.hist.ec = b.hist.ec || {}; b.hist.hol = b.hist.hol || []; b.hist.work = b.hist.work || {};
  Object.keys(b.hist.ec).forEach(k => { if (!b.hist.ec[k]) delete b.hist.ec[k]; });
  if (!md) b.staff.forEach(s => { delete s.offO; });   // 오더테이커 휴무 고르기는 그 달만
  const prev = canEdit() ? await loadPrev(y, m) : null;
  b._wkDev = prev ? wkDevOf(prev) : {}; b._carry = prev ? carryFrom(prev[0]) : {}; b._prevState = prev && prev[0].doc ? prev[0].doc.state || '작성중' : '';
  b._carryFix = [];
  b.staff.forEach(s => { const c = b._carry[s.name], o = s.carry || { type:'O', n:0 }; if (!c) { s.carry = o; return; }
    if (carryLbl(c) !== carryLbl(o)) b._carryFix.push(s.name + ' ' + carryLbl(o) + '→' + carryLbl(c)); s.carry = c; });
  S = b; S._exists = !!md; S._cfg = !!cfg; S._pastDone = !!(cfg && cfg.pastImported);
  if (!cfg && canEdit()) { latestKey = ymKey(y, m); saveNow(); }
  if (b.src) b._carryFix = [];   // 엑셀에서 가져온 지난 기록은 그대로
  if (md && b._carryFix.length) save();   // 보기 · 인쇄 화면의 「전월」 글자도 맞게
}
// 12/23 형평성: 앞선 석 달의 주말(토·일) 휴무를 읽어, 많이 쉰 사람은 이번 달 조금 적게 · 적게 쉰 사람은 조금 많게. 못 읽으면 이번 달 안에서만 고르게
const wkDevOf = prev => HKSolver.wkDev(prev.map(({ year, month, rows }) => ({ year, month, rows })));
// 앞선 석 달의 실제 표 (고정 칸 · 휴무신청까지 반영). [0] = 바로 전달, 해가 바뀌어도 이어짐. 못 읽으면 null
async function loadPrev(y, m){
  const ms = [1,2,3].map(k => { const t = new Date(y, m - 1 - k, 1); return { year:t.getFullYear(), month:t.getMonth() + 1 }; });
  try {
    const docs = await Promise.all(ms.map(q => DB.get('hksched/' + ymKey(q.year, q.month))));
    return ms.map((q, i) => { const d = docs[i], rows = {}, N = new Date(q.year, q.month, 0).getDate();
      if (d && d.grid) (d.staff || []).forEach(s => { const r = d.grid[s.name]; if (!r) return; const L = (d.locks||{})[s.name] || {}, F = (d.forced||{})[s.name] || [];
        rows[s.name] = Array.from({length:N}, (_,i) => L[i+1] || (F.includes(i+1) ? 'O' : r[i])); });
      return Object.assign({ rows, doc:d }, q); });
  } catch (e) { console.warn('지난 달 표를 못 읽음', e); return null; }
}
// 12/24 전월 마감은 언제나 지난달 표에서 바로 셈 (예전엔 「확정하고 다음 달로」를 눌러야만 넘어와서, 그냥 1월을 열면 11월 말 값이 남아 있었음). 지난달 줄이 다 안 채워진 사람은 명단에 적힌 값 그대로
function carryFrom(p){
  const o = {}; Object.keys(p.rows).forEach(n => { if (p.rows[n].every(c => c)) o[n] = HKSolver.nextCarry(p.rows[n]); }); return o;
}
let mode = 'off', issues = [];
const nd = () => new Date(S.year, S.month, 0).getDate();
const dow = d => new Date(S.year, S.month - 1, d).getDay();
const WD = ['일','월','화','수','목','금','토'];
const toast = m => { const t = $('toast'), bad = !!(window.UI && UI.isBad(m)); t.textContent = m; t.classList.add('on'); t.classList.toggle('bad', bad); clearTimeout(toast.h); if (bad) t.onclick = () => t.classList.remove('on', 'bad'); else toast.h = setTimeout(() => t.classList.remove('on'), 2400); };   // 12/6 실패 알림은 빨강 · 눌러야 닫힘
const carryLbl = c => c && c.n ? ({A:'주',C:'야',O:'휴'}[c.type] + c.n) : '휴0';

// 자동 편성이 쓰는 누적 = 아래 누적 현황에서 이 달 앞까지, 해를 넘겨 이어서 셈 (12/24). 기록이 없는 새 인원만 명단에 적힌 시작값
function cumNow(s){
  const c = cumOf(S.hist, s.name, ymKey(S.year, S.month)), b = s.cum || {}, m = b.m || 0, n = c.work.length;
  return { has:c.m > 0 || c.holT > 0, C:c.m ? c.C : b.C, E:c.m ? c.E : b.E, holW:c.holT ? c.holW : b.holW || 0, holT:c.holT ? c.holT : b.holT || 0,
    work:n ? ((b.work || 0) * m + c.work.reduce((a,x)=>a+x,0)) / (m + n) : b.work };
}
function buildInput(){
  return { year:S.year, month:S.month, nd:nd(), need:S.need, eDayTarget:S.eDay, leaveMode:S.leaveMode,
    extraDays:S.extra.slice(), holidays:S.holidays.slice(),
    staff:S.staff.map(s => ({ name:s.name, kind:s.kind, nightKey:s.nightKey, carry:s.carry,
      forced:(S.forced[s.name]||[]).slice(), locks:Object.assign({}, S.locks[s.name]||{}),
      minO:s.minO != null ? s.minO : s.kind==='ot' ? (s.offO || 8) : 0, maxO:s.kind==='ot' ? (s.offO || 9) : null,   // offO = 이번 달 오더테이커 휴무를 8 · 9 로 고른 값 (없으면 8~9 중 알아서)
      cum:(c => ({ C:s.kind==='rot'?c.C:null, E:s.kind!=='ot'?c.E:null, workRate:c.work, holRate:(c.holW + 1.5) / (c.holT + 2), holW:c.holW, holT:c.holT, wkDev:(S._wkDev||{})[s.name]||0 }))(cumNow(s)) })) };
}
function gridArr(){ if(!S.grid) return null; return S.staff.map(s => (S.grid[s.name] || []).slice(0, nd())); }
// 관리자 3인 (11/22): 휴무 등 적은 날 말고는 모두 A(일근)
const mgrCode = (m, d) => (S.mgr[m]||{})[d+1] || 'A';
function cellCode(p, d){
  const s = S.staff[p], L = (S.locks[s.name]||{})[d+1];
  if (L) return L;
  if ((S.forced[s.name]||[]).includes(d+1)) return 'O';
  return S.grid && S.grid[s.name] ? S.grid[s.name][d] : '';
}

function render(){
  $('ttl').textContent = `${S.year}년 ${S.month}월 근무 스케줄`;
  const ots = S.staff.filter(s => s.kind==='ot'); $('otOff').hidden = !ots.length || !canEdit(); $('otOff').value = String((ots[0]||{}).offO || '');
  $('pastBox').hidden = !canEdit() || !!S._pastDone;
  $('conf').textContent = S.state === '확정' ? '✓ 확정됨 (풀기)' : '확정하기'; $('conf').classList.toggle('done', S.state === '확정');
  $('stChip').textContent = S.state === '확정' ? '확정' : (S._exists ? '작성 중' : '새 달'); $('stChip').className = 'stc ' + (S.state === '확정' ? 'ok' : '');
  if (!canEdit() && S.state !== '확정') {
    $('grid').innerHTML = `<tr><td style="padding:24px;text-align:left">${S.month}월 스케줄은 아직 확정 전이에요. 소장님이 확정하면 여기에 보여요.</td></tr>`;
    $('chips').innerHTML = ''; $('iss').innerHTML = ''; $('fair').innerHTML = '<h2>형평성</h2>'; renderHist(); return;
  }
  const N = nd(), G = S.staff.map((s,p) => Array.from({length:N}, (_,d) => cellCode(p,d)));
  const full = G.every(r => r.every(c => c));
  const inp = buildInput();
  issues = full ? HKSolver.validate(inp, G) : [];
  const badCells = new Set(issues.filter(i => i.lv !== 'info' && i.p != null && i.d).map(i => i.p + '_' + i.d));
  const wkEnd = Array.from({length:N}, (_,d) => [0,6].includes(dow(d+1))).filter(Boolean).length;
  let h = '<thead><tr><th class="nm">이름<br><small style="font-weight:400">전월 마감</small></th>';
  for (let d = 1; d <= N; d++) {
    const w = dow(d), hol = S.holidays.includes(d), ex = S.extra.includes(d);
    h += `<th class="day ${w===6?'sat':''} ${w===0?'sun':''} ${hol?'hol':''} ${ex?'ext':''}" data-day="${d}" title="${hol?'국공휴일':''}${ex?' 인원추가':''}">${d}<br>${hol?'공':ex?'+1':WD[w]}</th>`;
  }
  h += '<th class="first">A</th><th>E</th><th>C</th><th>O</th><th>근무</th><th>특근</th><th>공휴<br>출근</th><th>이월</th></tr></thead><tbody>';
  const stats = [];
  const W = c => ['A','E','C','B'].includes(c);
  if (S.managers.length) {
    h += `<tr class="sep"><td class="nm" colspan="${N+9}">관리자 · 휴무만 표시 (나머지는 자동 A · 하우스맨 인원 집계 제외)</td></tr>`;
    S.managers.forEach((m,i) => {
      const r = Array.from({length:N}, (_,d) => mgrCode(m, d)), cnt = k => r.filter(c => c===k).length;
      h += `<tr class="mg"><td class="nm">${esc(m)}<small>관리자</small></td>` + r.map((c,d) => { const tg = tagOf(S.tags, m, d+1), nt = ((S.notes||{})[m]||{})[d+1], tl = lineText(tg, nt);
        return `<td class="c m ${c==='연'||c==='대'?'L':c} ${tg||nt?'tg':''} ${nt?'nt':''}" data-m="${i}" data-d="${d}"${tl?` title="${esc(tl)}"`:''}>${topHtml(tg, nt)}${c==='대'?'대휴':c}</td>`; }).join('') +
        `<td class="s first"><b>${cnt('A')+cnt('B')}</b></td><td class="s"><b>${cnt('E')}</b></td><td class="s"><b>${cnt('C')}</b></td><td class="s"><b>${cnt('O')}</b></td><td class="s">${r.filter(W).length}</td><td class="s">${r.some(c=>c)?wkEnd-cnt('O'):''}</td><td class="s">${S.holidays.length&&r.some(c=>c)?S.holidays.filter(d=>W(r[d-1])).length+'/'+S.holidays.length:'–'}</td><td class="s"></td></tr>`;
    });
    h += `<tr class="sep"><td class="nm" colspan="${N+9}">하우스맨 · 자동 편성</td></tr>`;
  }
  S.staff.forEach((s,p) => {
    const r = G[p], cnt = k => r.filter(c => c === k).length;
    const work = r.filter(c => ['A','E','C','B'].includes(c)).length;
    const holW = S.holidays.filter(d => ['A','E','C','B'].includes(r[d-1])).length;
    const nc = full ? HKSolver.nextCarry(r) : null;
    const wkO = r.filter((c,d) => c && !W(c) && [0,6].includes(dow(d+1))).length, one = full ? HKSolver.singleOffs(r, s.carry).length : 0;
    stats.push({ s, wkO, one, A:cnt('A')+cnt('B'), E:cnt('E'), C:cnt('C'), O:cnt('O'), work, holW, nc });
    h += `<tr><td class="nm">${esc(s.name)}<small>${carryLbl(s.carry)}${s.nightKey?' · 방편성':''}</small></td>`;
    for (let d = 0; d < N; d++) {
      const c = r[d], f = (S.forced[s.name]||[]).includes(d+1), lk = !!(S.locks[s.name]||{})[d+1];
      const nt = ((S.notes||{})[s.name]||{})[d+1], ho = ((S.autoOff||{})[s.name]||[]).includes(d+1) && c === 'O', tg = tagOf(S.tags, s.name, d+1), tl = lineText(tg, nt);
      h += `<td class="c ${c==='연'?'L':c} ${f?'f':''} ${lk?'lk':''} ${ho?'ho':''} ${nt?'nt':''} ${tg||nt?'tg':''} ${badCells.has(p+'_'+(d+1))?'bad':''}" data-p="${p}" data-d="${d}"${tl||ho?` title="${esc((ho?'국공휴 휴무 (누적 출근율 순) ':'')+tl)}"`:''}>${topHtml(tg, nt)}${c||''}</td>`;
    }
    h += `<td class="s first"><b>${cnt('A')+cnt('B')}</b></td><td class="s"><b>${cnt('E')}</b></td><td class="s"><b>${cnt('C')}</b></td><td class="s"><b>${cnt('O')}</b></td><td class="s">${work}</td><td class="s">${wkEnd-cnt('O')}</td><td class="s">${S.holidays.length?holW+'/'+S.holidays.length:'–'}</td><td class="s">${nc?carryLbl(nc):''}</td></tr>`;
  });
  const X = HKSolver.prep(inp);
  ['A','E','C','O'].forEach(k => {
    h += `<tr class="cnt"><td class="nm">${k} 인원</td>`;
    for (let d = 0; d < N; d++) {
      let n = 0; G.forEach(r => { let c = r[d]; if (c==='B') c='E'; if (c==='연') { if (S.leaveMode==='reduceA') return; c='O'; } if (c===k) n++; });
      const t = X.need[d][k];
      h += `<td class="${full && n!==t?'x':''}" title="필요 ${t}">${G.some(r=>r[d])?n:''}</td>`;
    }
    h += '<td colspan="8"></td></tr>';
  });
  $('grid').innerHTML = h + '</tbody>';
  renderMemo();
  renderSide(stats, full, X);
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

let hView = 'ec';
function curGrid(){ if (!canEdit() && S.state !== '확정') return null; const N = nd(); const G = S.staff.map((s,p) => Array.from({length:N}, (_,d) => cellCode(p,d))); return G.every(r => r.every(c => c)) ? G : null; }
function renderHist(){
  const yrs = [...new Set(ecMonths(S.hist).map(k => +k.slice(0,4)).concat(S.hist.hol.map(h => +h.date.slice(0,4)), [S.year]))].sort();
  const hy = +($('hY').value || S.year);
  $('hY').innerHTML = yrs.map(y => `<option ${y===hy?'selected':''}>${y}</option>`).join('');
  const G = curGrid(), curKey = `${S.year}-${String(S.month).padStart(2,'0')}`;
  const ext = (v,a,b) => { if (!v.length) return () => ''; const mx = Math.max(...v), mn = Math.min(...v); return x => mx-mn < .05 ? '' : x===mx ? a : x===mn ? b : ''; };
  let h = '';
  if (hView === 'ec') {
    const months = ecMonths(S.hist).filter(k => +k.slice(0,4)===hy), y0 = hy + '-01', old = ecMonths(S.hist).some(k => k < y0);   // old = 지난해까지의 기록이 있음 → 이어서 셈
    const pv = G && S.year===hy && !months.includes(curKey);
    const cols = months.concat(pv ? [curKey] : []);
    const people = S.staff.filter(s => s.kind!=='ot').map(s => s.name);
    const val = (k, n) => { if (k===curKey && pv) { const p = S.staff.findIndex(s => s.name===n); return [G[p].filter(c=>c==='E').length, G[p].filter(c=>c==='C').length]; } return (S.hist.ec[k]||{})[n]; };
    const rows = people.map(n => { const v = cols.map(k => val(k,n)).filter(Boolean); const sE = v.reduce((a,x)=>a+x[0],0), sC = v.reduce((a,x)=>a+x[1],0);
      return { n, v, sE, sC, aE: v.length ? sE/v.length : 0, aC: v.length ? sC/v.length : 0 };
    }).map(r => { const p = cumOf(S.hist, r.n, y0), m = p.m + r.v.length; return Object.assign(r, { p, tE: m ? (p.sE + r.sE)/m : 0, tC: m ? (p.sC + r.sC)/m : 0 }); });
    const rot = rows.filter(r => (S.staff.find(s=>s.name===r.n)||{}).kind==='rot');
    const fE = ext(rot.map(r => +r.tE.toFixed(2)), 'hi', 'lo'), fC = ext(rot.map(r => +r.tC.toFixed(2)), 'hi', 'lo');
    const pre = old ? `<th colspan="2" class="grp">${hy-1}년까지<br>월평균</th>` : '', two = '<th class="grp">E</th><th>C</th>', av = (r, E, C, on) => `<td class="grp ${on&&rot.includes(r)?fE(+E.toFixed(2)):''}">${E.toFixed(1)}</td><td class="${on&&rot.includes(r)?fC(+C.toFixed(2)):''}">${rot.includes(r)?C.toFixed(1):'–'}</td>`;
    h = '<tr><th class="nm">이름</th>' + pre + cols.map(k => `<th colspan="2" class="grp ${k===curKey&&pv?'pv':''}">${+k.slice(5)}월${k===curKey&&pv?'(안)':''}</th>`).join('') + (old ? `<th colspan="2" class="grp">${hy}년<br>합계</th><th colspan="2" class="grp">${hy}년<br>월평균</th><th colspan="2" class="grp">누적 월평균<br>(이어서)</th></tr>` : '<th colspan="2" class="grp">합계</th><th colspan="2" class="grp">월평균</th></tr>');
    h += '<tr><th class="nm"></th>' + (old ? two : '') + cols.map(k => `<th class="grp ${k===curKey&&pv?'pv':''}">E</th><th class="${k===curKey&&pv?'pv':''}">C</th>`).join('') + two + two + (old ? two : '') + '</tr>';
    h += rows.map(r => { const isRot = rot.includes(r); return `<tr><td class="nm">${esc(r.n)}</td>` + (old ? (r.p.m ? av(r, r.p.E, r.p.C) : '<td class="grp">–</td><td>–</td>') : '') + cols.map(k => { const v = val(k, r.n), c = k===curKey&&pv?'pv':''; return v ? `<td class="grp E ${c}">${v[0]}</td><td class="C ${c}">${v[1]||(isRot?0:'–')}</td>` : `<td class="grp ${c}">–</td><td class="${c}">–</td>`; }).join('') +
      (r.v.length || !old ? `<td class="grp">${r.sE}</td><td>${isRot?r.sC:'–'}</td>` + av(r, r.aE, r.aC, !old) : '<td class="grp">–</td><td>–</td>'.repeat(2)) + (old ? av(r, r.tE, r.tC, true) : '') + '</tr>'; }).join('');
    h += `<tr><td class="nm" colspan="${cols.length*2+(old?9:5)}" style="font-weight:400;color:var(--mut);font-size:12px">${old?hy+'년에도 지난해 기록을 이어서 셈 · ':''}자동 편성은 이 누적(편성하는 달 앞까지)으로 고르게 맞춤<br>로테이터 ${old?'누적 ':''}월평균 중 가장 많은 사람은 붉게, 가장 적은 사람은 초록으로 표시 · 오더테이커는 E·C 대상이 아니라 제외</td></tr>`;
  } else {
    let hols = S.hist.hol.filter(x => +x.date.slice(0,4)===hy).slice();
    const pv = G && S.year===hy ? S.holidays.map(d => `${S.year}-${String(S.month).padStart(2,'0')}-${String(d).padStart(2,'0')}`).filter(dt => !hols.some(x => x.date===dt)) : [];
    const y0 = hy + '-01', old = S.hist.hol.some(x => x.date < y0);   // 지난해까지의 기록이 있으면 이어서 셈
    const people = S.staff.map(s => s.name).concat(S.managers);
    const att = (dt, n) => { const rec = hols.find(x => x.date===dt); if (rec) return rec.att[n] || '';
      const d = +dt.slice(8), p = S.staff.findIndex(s => s.name===n); const c = p>=0 ? G[p][d-1] : mgrCode(n, d-1);
      return !c ? '' : ['A','E','C','B'].includes(c) ? '출' : '휴'; };
    const dates = hols.map(x => x.date).concat(pv);
    const nameOf = dt => (hols.find(x => x.date===dt)||{}).name || '공휴';
    const rows = people.map(n => { const v = dates.map(dt => att(dt,n)); const w = v.filter(x=>x==='출').length, t = v.filter(Boolean).length; const p = cumOf(S.hist, n, y0), W = w + p.holW, T = t + p.holT; return { n, v, w, t, p, W, T, r: T ? W/T : null }; });
    const hs = rows.filter(r => r.r!=null && S.staff.some(s=>s.name===r.n)), f = ext(hs.map(r => +r.r.toFixed(3)), 'hi', 'lo');
    h = '<tr><th class="nm">이름</th>' + (old ? `<th class="grp">${hy-1}년까지<br>출근/대상</th>` : '') + dates.map(dt => `<th class="${pv.includes(dt)?'pv':''}">${+dt.slice(5,7)}/${+dt.slice(8)}<br>${esc(nameOf(dt).replace(/\s/g,''))}${pv.includes(dt)?'(안)':''}</th>`).join('') + (old ? `<th class="grp">${hy}년<br>출근/대상</th><th class="grp">누적<br>출근</th><th>누적<br>대상</th><th>누적<br>출근율</th></tr>` : '<th class="grp">출근</th><th>대상</th><th>출근율</th></tr>');
    h += rows.map((r,i) => `<tr ${i===S.staff.length?'style="border-top:2px solid var(--line)"':''}><td class="nm">${esc(r.n)}${i>=S.staff.length?' <small style="font-weight:400;color:var(--mut)">관리자</small>':''}</td>` + (old ? `<td class="grp">${r.p.holT?r.p.holW+'/'+r.p.holT:'–'}</td>` : '') +
      r.v.map((x,j) => `<td class="${x==='출'?'on':x==='휴'?'off':''} ${pv.includes(dates[j])?'pv':''}">${x||'–'}</td>`).join('') +
      (old ? `<td class="grp">${r.t?r.w+'/'+r.t:'–'}</td>` : '') + `<td class="grp">${r.W}</td><td>${r.T}</td><td class="${i<S.staff.length&&r.r!=null?f(+r.r.toFixed(3)):''}"><b>${r.r==null?'–':Math.round(r.r*100)+'%'}</b></td></tr>`).join('');
    h += `<tr><td class="nm" colspan="${dates.length+(old?6:4)}" style="font-weight:400;color:var(--mut);font-size:12px">${old?hy+'년에도 지난해 기록을 이어서 셈 · ':''}${hy===2026?'대체공휴일은 수당 대상이 아니라 집계하지 않음 · ':''}하우스맨 중 ${old?'누적 ':''}출근율 최고는 붉게, 최저는 초록<br>자동 편성은 출근율이 높은 사람을 공휴일 휴무에 우선 배정</td></tr>`;
  }
  $('histT').innerHTML = h;
  const sc = $('histT').parentElement; if (sc) sc.scrollLeft = sc.scrollWidth;   // 최근 달이 먼저 보이게
}
function renderSide(stats, full, X){
  renderHist();
  const hard = issues.filter(i => i.lv==='hard'), soft = issues.filter(i => i.lv==='soft'), info = issues.filter(i => i.lv==='info');
  const rot = stats.filter(x => x.s.kind==='rot'), rng = (a,k) => a.length ? `${Math.min(...a.map(x=>x[k]))}~${Math.max(...a.map(x=>x[k]))}` : '–';
  const spread = (a,k) => a.length ? Math.max(...a.map(x=>x[k])) - Math.min(...a.map(x=>x[k])) : 0;
  const chips = [];
  if (!full) chips.push(`<span class="chip">아직 편성 전 — 휴무신청을 표시한 뒤 <b>자동 편성</b>을 누르세요</span>`);
  else {
    chips.push(`<span class="chip ${hard.length?'bad':'ok'}">필수 규칙 위반 <b>${hard.length}</b></span>`);
    chips.push(`<span class="chip">권장 규칙 <b>${soft.length}</b></span>`);
    const rest = stats.filter(x => x.s.kind!=='ot'), hasOt = rest.length < stats.length;   // 오더테이커는 8~9일로 따로 봄 (아래 알약)
    chips.push(`<span class="chip ${spread(rest,'O')>1?'bad':''}">휴무 <b>${rng(rest,'O')}</b>일${hasOt?' (오더테이커 빼고)':''}</span>`);
    chips.push(`<span class="chip">주말 휴무 <b>${rng(stats,'wkO')}</b>일</span>`);
    chips.push(`<span class="chip" title="나머지 휴무는 모두 2일 이상 연달아">하루짜리 휴무 <b>${stats.reduce((a,x)=>a+x.one,0)}</b>번 (한 사람 ${rng(stats,'one')}번)</span>`);
    chips.push(`<span class="chip ${spread(rot,'C')>1?'bad':''}">야간(로테이터) <b>${rng(rot,'C')}</b>일</span>`);
    chips.push(`<span class="chip">E조 로테이터 <b>${rng(rot,'E')}</b> · 주간전용 <b>${stats.filter(x=>x.s.kind==='day').map(x=>x.E).join('/')||'–'}</b></span>`);
    if (S.src) chips.unshift(`<span class="chip">📂 ${esc(S.src)}에서 가져온 지난 기록 (그때 실제 근무 — 규칙 검사는 참고용)</span>`);
    if (S.leaveMode==='reduceA') chips.push(`<span class="chip">연차일은 근무 인원에서 차감해 편성</span>`);
    const ao = S.autoOff || {}, hd = {}; Object.keys(ao).forEach(n => ao[n].forEach(d => (hd[d] = hd[d] || []).push(n)));
    Object.keys(hd).sort((a,b)=>a-b).forEach(d => chips.push(`<span class="chip">${S.month}/${d} 국공휴 휴무 <b>${hd[d].map(esc).join('·')}</b> (누적 출근율 순)</span>`));
    const ot = stats.filter(x => x.s.kind==='ot'); if (ot.length) chips.push(`<span class="chip ${ot.some(x=>x.O<(x.s.offO||8)||x.O>(x.s.offO||9))?'bad':''}">오더테이커 휴무 <b>${ot.map(x=>x.O).join('/')}</b>일 (${ot[0].s.offO ? ot[0].s.offO + '일로 고름' : '8일 또는 9일'})</span>`);
  }
  const pm = S.month === 1 ? 12 : S.month - 1, miss = S.staff.filter(s => !(S._carry||{})[s.name]);
  if ((S._carryFix||[]).length) chips.unshift(`<span class="chip bad long">전월 마감을 ${pm}월 표대로 바로잡음: <b>${S._carryFix.map(esc).join(' · ')}</b>${S.grid ? ' — 자동 편성을 다시 눌러 주세요' : ''}</span>`);
  if (!S.src && miss.length) chips.unshift(`<span class="chip bad long">${pm}월 표에서 못 읽은 전월 마감: <b>${miss.map(s => esc(s.name)).join(' · ')}</b> — 아래 설정에서 직접 확인해 주세요</span>`);
  if (!S.src && S._prevState && S._prevState !== '확정') chips.unshift(`<span class="chip bad long">${pm}월이 아직 확정 전 — 야간·E조·국공휴 누적에 ${pm}월이 빠져 있어요</span>`);
  $('chips').innerHTML = chips.join('');
  $('issT').textContent = full ? `규칙 검사 — 필수 ${hard.length} · 권장 ${soft.length} · 참고 ${info.length}` : '규칙 검사';
  $('iss').innerHTML = full ? ([...hard, ...soft, ...info].map((i,k) => `<li class="${i.lv}" data-k="${k}">${esc(i.msg)}</li>`).join('') || '<li class="info">위반 없음</li>') : '<li class="info">편성 후 표시됩니다</li>';
  issues = [...hard, ...soft, ...info];
  // 형평성 막대
  const bar = (title, rows, k, tgt, max, col) => `<h3>${title}</h3>` + rows.map(x => `<div class="r"><span>${esc(x.s.name)}</span><div class="tr"><div class="fl" style="width:${Math.min(100, x[k]/max*100)}%;background:${col}"></div>${tgt!=null?`<div class="tg" style="left:${Math.min(100,tgt(x)/max*100)}%"></div>`:''}</div><b>${x[k]}</b></div>`).join('');
  const idx = x => S.staff.indexOf(x.s);
  $('fair').innerHTML = '<h2>형평성</h2>' + (full ?
    bar('휴무일수 (세로선 = 목표)', stats, 'O', x => X.tO[idx(x)], 12, 'var(--Of)') +
    bar('주말(토·일) 휴무 (세로선 = 목표)', stats, 'wkO', x => X.tW[idx(x)], 6, 'var(--Of)') +
    bar('하루짜리 휴무 횟수 (적을수록 좋음)', stats, 'one', null, 6, 'var(--Of)') +
    bar('야간 일수', rot, 'C', x => X.tC[idx(x)], 14, 'var(--Cf)') +
    bar('E조 일수', stats.filter(x=>x.s.kind!=='ot'), 'E', x => X.tE[idx(x)], 18, 'var(--Ef)') +
    '<p class="note">목표에는 누적 야간·E조·출근율과 앞선 석 달 주말 휴무에 따른 1일 안팎의 조정이 들어가 있습니다.</p>' : '<p class="note">편성 후 표시됩니다</p>');
}

// ---- 상호작용
const pop = $('pop');
function openPop(x, y, html){ pop.innerHTML = html; pop.style.display = 'block'; const r = pop.getBoundingClientRect();
  pop.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, x - r.width/2)) + 'px'; pop.style.top = Math.min(innerHeight - r.height - 8, y + 12) + 'px'; }
const closePop = () => pop.style.display = 'none';
document.addEventListener('click', e => { if (!pop.contains(e.target) && !e.target.closest('td.c,th.day')) closePop(); });
$('grid').addEventListener('click', e => {
  if (!canEdit()) return;
  if (lpDone) { lpDone = false; return; }   // 꾹 누르기로 이미 표시 창을 열었으면 보통 누르기는 건너뜀
  const td = e.target.closest('td.c'), th = e.target.closest('th.day');
  if (td && mode === 'tag') { tagPop(td, e.clientX, e.clientY); return; }
  if (th) { const d = +th.dataset.day;
    openPop(e.clientX, e.clientY, `<div class="t">${S.month}월 ${d}일</div><div class="row"><button data-dt="n">일반</button><button data-dt="h">국공휴일</button><button data-dt="x">인원 추가(+1 주간)</button></div>`);
    pop.onclick = ev => { const b = ev.target.closest('[data-dt]'); if (!b) return; const t = b.dataset.dt;
      S.holidays = S.holidays.filter(x => x!==d); S.extra = S.extra.filter(x => x!==d);
      if (t==='h') S.holidays.push(d); if (t==='x') S.extra.push(d); closePop(); save(); render(); };
    return; }
  if (!td) return;
  if (td.classList.contains('m')) { const m = S.managers[+td.dataset.m], d = +td.dataset.d;
    if (mode === 'off') { const o = S.mgr[m] = S.mgr[m] || {}; if (o[d+1] === 'O') delete o[d+1]; else o[d+1] = 'O'; save(); render(); return; }   // 휴무신청 표시 상태: 누르면 휴무 ↔ A
    openPop(e.clientX, e.clientY, `<div class="t">${esc(m)} · ${d+1}일</div><div class="row">${['A','E','C','B','O','연','대'].map(c => `<button data-c="${c}">${c==='대'?'대휴':c}</button>`).join('')}<button data-c="">지우기(A)</button></div>`);
    pop.onclick = ev => { const b = ev.target.closest('[data-c]'); if (!b) return; const o = S.mgr[m] = S.mgr[m] || {};
      if (b.dataset.c) o[d+1] = b.dataset.c; else delete o[d+1]; closePop(); save(); render(); };
    return; }
  const p = +td.dataset.p, d = +td.dataset.d, s = S.staff[p];
  if (mode === 'off') {
    const a = S.forced[s.name] = S.forced[s.name] || [];
    const i = a.indexOf(d+1); if (i >= 0) a.splice(i,1); else { a.push(d+1); if (S.locks[s.name]) delete S.locks[s.name][d+1]; }
    save(); render(); return;
  }
  const al = HKSolver.allowedFor(s).concat(['B','연']);
  openPop(e.clientX, e.clientY, `<div class="t">${esc(s.name)} · ${d+1}일</div><div class="row">${al.map(c => `<button data-c="${c}" class="${c===td.textContent?'pri':''}">${c}</button>`).join('')}<button data-c="">고정 해제</button></div>`);
  pop.onclick = ev => { const b = ev.target.closest('[data-c]'); if (!b) return; const c = b.dataset.c;
    const L = S.locks[s.name] = S.locks[s.name] || {};
    if (c) { L[d+1] = c; S.forced[s.name] = (S.forced[s.name]||[]).filter(x => x!==d+1); } else delete L[d+1];
    if (c && S.grid && S.grid[s.name]) S.grid[s.name][d] = c;
    closePop(); save(); render(); };
});
// ---------- 🏷️ 반차 · 연차 · 대휴(절반) · 대휴 표시 + 메모 (12/1) — 칸을 꾹 누르기(PC 는 오른쪽 클릭) 또는 '반차·연차·메모' 상태에서 누르기
//   근무 글자는 안 바뀌고 칸 위쪽에 작은 글씨로만 붙음. 휴무(O) 칸에도 됨. 편성 계산 · 인원 집계에는 안 들어감
let lpT = 0, lpDone = false, lpXY = null;
const cellWho = td => td.classList.contains('m') ? S.managers[+td.dataset.m] : (S.staff[+td.dataset.p] || {}).name;
function tagPop(td, x, y){
  const n = cellWho(td), d = +td.dataset.d + 1; if (!n) return;
  const cur = tagOf(S.tags, n, d), memo = ((S.notes||{})[n]||{})[d] || '';
  openPop(x, y, `<div class="t">${esc(n)} · ${S.month}/${d} 표시 · 메모</div><div class="row">${TAGS.map(t => `<button data-tg="${t}" class="${t===cur?'pri':''}" aria-pressed="${t===cur}">${TAG_LONG[t]}</button>`).join('')}</div>` +
    `<input type="text" id="tgMemo" maxlength="30" placeholder="메모 (예: 병원 · 오후 반차)" value="${esc(memo)}" style="width:100%;margin-top:8px">` +
    `<div class="row" style="margin-top:8px;justify-content:space-between"><button data-tgx="clr">모두 지우기</button><button data-tgx="ok" class="pri">저장</button></div>`);
  const inp = $('tgMemo');
  const put = tag => {
    const T = S.tags[n] = S.tags[n] || {}; if (tag) T[d] = tag; else delete T[d]; if (!Object.keys(T).length) delete S.tags[n];
    const v = inp.value.trim(), N = S.notes[n] = S.notes[n] || {}; if (v) N[d] = v; else delete N[d]; if (!Object.keys(N).length) delete S.notes[n];
    closePop(); save(); render();
  };
  inp.onkeydown = ev => { if (ev.key === 'Enter') put(cur); };
  pop.onclick = ev => { const b = ev.target.closest('[data-tg],[data-tgx]'); if (!b) return;
    if (b.dataset.tg) return put(b.dataset.tg === cur ? '' : b.dataset.tg);   // 같은 표시를 다시 누르면 빼기
    if (b.dataset.tgx === 'ok') return put(cur);
    inp.value = ''; put(''); };
}
$('grid').addEventListener('pointerdown', e => {
  lpDone = false;
  const td = e.target.closest('td.c'); if (!td || !canEdit() || e.button > 0) return;
  clearTimeout(lpT); lpXY = [e.clientX, e.clientY];
  lpT = setTimeout(() => { lpT = 0; lpDone = true; if (navigator.vibrate) try { navigator.vibrate(15); } catch (_) {} tagPop(td, lpXY[0], lpXY[1]); }, 450);
});
const lpStop = () => { clearTimeout(lpT); lpT = 0; };
$('grid').addEventListener('pointermove', e => { if (lpT && lpXY && Math.hypot(e.clientX - lpXY[0], e.clientY - lpXY[1]) > 10) lpStop(); });
['pointerup','pointercancel','pointerleave'].forEach(k => $('grid').addEventListener(k, lpStop));
$('grid').addEventListener('contextmenu', e => {   // PC 오른쪽 클릭 · 휴대폰 꾹 누르기 메뉴 막기
  const td = e.target.closest('td.c'); if (!td || !canEdit()) return; e.preventDefault();
  if (lpDone) return;   // 꾹 누르기로 이미 열림
  lpStop(); tagPop(td, e.clientX, e.clientY);
});
function renderMemo(){
  const el = $('memoL'); if (!el) return;
  const L = [], who = S.managers.concat(S.staff.map(s => s.name));
  who.forEach(n => { const ds = new Set(Object.keys((S.tags||{})[n]||{}).concat(Object.keys((S.notes||{})[n]||{}))); ds.forEach(d => { if (+d <= nd()) L.push([+d, n, lineText(tagOf(S.tags, n, d), ((S.notes||{})[n]||{})[d])]); }); });
  el.hidden = !L.length;
  el.innerHTML = L.length ? '<b>표시 · 메모</b> ' + L.sort((a,b) => a[0]-b[0]).map(x => `<span>${S.month}/${x[0]}(${WD[dow(x[0])]}) <b>${esc(x[1])}</b> ${esc(x[2])}</span>`).join('') : '';
}
$('iss').addEventListener('click', e => { const li = e.target.closest('li[data-k]'); if (!li) return; const i = issues[+li.dataset.k]; if (!i || !i.d) return;
  const sel = i.p != null ? `td.c[data-p="${i.p}"][data-d="${i.d-1}"]` : `td.c[data-d="${i.d-1}"]`;
  document.querySelectorAll(sel).forEach(td => { td.classList.remove('flash'); void td.offsetWidth; td.classList.add('flash'); td.scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'}); }); });
const setMode = m => { mode = m; $('mOff').classList.toggle('on', m==='off'); $('mEdit').classList.toggle('on', m==='edit'); $('mTag').classList.toggle('on', m==='tag'); };
$('hEC').onclick = () => { hView='ec'; $('hEC').classList.add('on'); $('hHol').classList.remove('on'); renderHist(); };
$('hHol').onclick = () => { hView='hol'; $('hHol').classList.add('on'); $('hEC').classList.remove('on'); renderHist(); };
$('hY').onchange = renderHist;
$('hSnap').onclick = () => snap($('histT'), `${$('hY').value || S.year}년 ${hView==='ec'?'E조·C조 월별':'국공휴 출근'} 현황`, hView==='ec' ? 'E조·C조 월별 현황 (로테이터 월평균: 붉은색 최다 · 초록 최소)' : '국공휴 출근 현황 (출근율: 붉은색 최고 · 초록 최저)');
$('mOff').onclick = () => setMode('off'); $('mEdit').onclick = () => setMode('edit'); $('mTag').onclick = () => setMode('tag');
$('otOff').onchange = () => { const v = +$('otOff').value; S.staff.forEach(s => { if (s.kind!=='ot') return; if (v) s.offO = v; else delete s.offO; }); save(); render(); toast('자동 편성을 누르면 오더테이커 휴무를 ' + (v ? v + '일로' : '8일 또는 9일로') + ' 짭니다'); };
$('unlock').onclick = () => { S.locks = {}; save(); render(); toast('직접 고정한 칸을 모두 풀었습니다 (휴무신청은 유지)'); };

// ---- 자동 편성 (화면이 멈추지 않도록 나눠서 실행)
const tick = () => new Promise(r => setTimeout(r, 0));
$('gen').onclick = async () => {
  if (!canEdit()) return;
  const btn = $('gen'); btn.disabled = true; btn.textContent = '편성 중…'; const pg = $('prog'); pg.style.width = '2%'; await tick();
  try {
    S.seed = (S.seed || 1) + 1;
    let inp = HKSolver.chooseMode(buildInput(), S.seed * 101);
    S.leaveMode = inp.leaveMode; S.autoOff = inp.autoOff || {};
    const RUNS = HKSolver.RUNS, IT = HKSolver.ITERS, all = [];
    for (let k = 0; k < RUNS; k++) {
      const run = HKSolver.createRun(inp, S.seed * 7919 + k * 104729, IT);
      while (!run.step(15000)) { pg.style.width = (5 + 80 * (k + run.progress) / RUNS) + '%'; await tick(); }
      all.push({ best: run.best, grid: run.grid });
    }
    all.sort((a, b) => a.best - b.best);
    const nHard = q => HKSolver.validate(inp, q).filter(i => i.lv === 'hard').length;
    let g = null, gh = 1e9;
    for (let t = 0; t < 3 && gh > 0; t++) {   // 가장 좋은 안을 마무리 — 필수 규칙이 남으면 다음으로 좋은 안도 (12/23)
      let q = all[t].grid;
      for (let k = 0; k < 2; k++) { pg.style.width = (86 + t*4 + k*2) + '%'; await tick(); q = HKSolver.pairLNS(inp, q, 9); q = HKSolver.polish(inp, q).grid; }
      const h = nHard(q); if (h < gh) { g = q; gh = h; }
    }
    S.grid = {}; S.staff.forEach((s,p) => S.grid[s.name] = g[p]);
    S._carryFix = []; save(); render();
    const hard = issues.filter(i => i.lv==='hard').length;
    toast(hard ? `필수 규칙 ${hard}건을 못 맞췄습니다 — 휴무신청·이월값을 확인하거나 다시 눌러 보세요` : '편성 완료 — 다시 누르면 다른 안이 나옵니다');
  } catch (err) { console.error(err); toast('편성 중 오류가 났습니다: ' + err.message); }
  btn.disabled = false; btn.textContent = '자동 편성'; pg.style.width = '0';
};

// ---- 연·월
function fillYM(){
  $('yy').innerHTML = [2026,2027,2028].map(y => `<option ${y===S.year?'selected':''}>${y}</option>`).join('');
  $('mm').innerHTML = Array.from({length:12}, (_,i) => `<option value="${i+1}" ${i+1===S.month?'selected':''}>${i+1}월</option>`).join('');
}
function resetMonth(){ S.state = '작성중'; S.notes = {}; S.tags = {}; S.autoOff = {}; S.mgr = {}; S.forced = {}; S.locks = {}; S.grid = null; S.extra = []; S.leaveMode = 'inO'; S.holidays = ((HOL[S.year]||{})[S.month]||[]).slice(); }
$('yy').onchange = () => goMonth(+$('yy').value, S.month);
$('mm').onchange = () => goMonth(S.year, +$('mm').value);
async function goMonth(y, m){ await saveNow(); Back.swap('#' + ymKey(y, m)); }
window.addEventListener('hashchange', () => { if (role) open(); });
async function open(){
  const h = /^#(\d{4})-(\d{2})$/.exec(location.hash);
  let y, m;
  if (h) { y = +h[1]; m = +h[2]; }
  else { let cfg = null; try { cfg = await DB.get('hksched/cfg'); } catch (e) {}
    if (cfg && cfg.cur) { y = +cfg.cur.slice(0,4); m = +cfg.cur.slice(5); }
    else { const t = new Date(Date.now() + 9*3600e3); y = t.getUTCFullYear(); m = t.getUTCMonth() + 2; if (m > 12) { m = 1; y++; } } }
  $('app').hidden = false; $('loginBox').hidden = true; $('grid').innerHTML = '<tr><td style="padding:20px">불러오는 중…</td></tr>';
  await loadMonth(y, m); $('hY').innerHTML = ''; fillYM();   // 누적 현황 연도도 보는 달을 따라감
  renderSet(); render();
}
$('next').onclick = async () => {
  if (!canEdit()) return;
  const G = gridArr(); if (!G || !G.every(r => r.length === nd() && r.every(c => c))) { toast('먼저 이번 달 편성을 완성해 주세요'); return; }
  if (issues.some(i => i.lv === 'hard') && !(await UI.ask('필수 규칙 위반이 남아 있어요. 그래도 확정하고 다음 달로 넘길까요?'))) return;
  const ny = S.month === 12 ? S.year + 1 : S.year, nm = S.month === 12 ? 1 : S.month + 1, nk = ymKey(ny, nm);
  let nx = null; try { nx = await DB.get('hksched/' + nk); } catch (e) { toast('다음 달을 확인하지 못했어요 — 인터넷 연결을 확인하고 다시 눌러 주세요'); return; }
  const full = o => Object.values(o || {}).some(x => x && (Array.isArray(x) ? x.length : typeof x !== 'object' || Object.keys(x).length));
  const keep = !!nx && (!!nx.grid || nx.state === '확정' || (nx.extra || []).length > 0 || ['forced','locks','mgr','notes','tags'].some(k => full(nx[k])));   // 12/24 이미 시작한 다음 달은 지우지 않음
  if (!(await UI.ask(S.month + '월 스케줄을 확정하고, 이월값·누적 현황을 기록한 뒤 다음 달로 넘어갈까요?' + (keep ? ' (이미 넣어 둔 ' + nm + '월 휴무신청과 편성은 그대로 둬요)' : '')))) return;
  const N = nd();
  const nc = S.staff.map((s,p) => HKSolver.nextCarry(Array.from({length:N}, (_,d) => cellCode(p,d))));
  recordHist();
  S.state = '확정'; confPending = ymKey(S.year, S.month);
  if (keep) { await saveNow(); if (saveErr) return; if (latestKey < nk) await DB.merge('hksched/cfg', { cur:nk }).catch(() => {}); Back.swap('#' + nk); toast('확정했어요 — 넣어 둔 ' + nm + '월은 그대로 두고, 전월 마감과 누적만 새로 맞췄어요'); return; }
  latestKey = confPending; await saveNow(); if (saveErr) return;
  latestKey = ymKey(ny, nm); S.year = ny; S.month = nm; resetMonth(); S.staff.forEach((s,p) => { delete s.offO; s.carry = nc[p]; });   // 이월은 이번 달을 저장한 뒤에 (먼저 바꾸면 이번 달 표의 「전월」 글자가 틀어졌음)
  S.state = '작성중'; await saveNow();
  Back.swap('#' + ymKey(ny, nm)); toast('확정했어요 — 이월값과 누적 현황을 기록하고 다음 달로 넘어왔어요');
};

// ---- 설정
function renderSet(){
  ['A','E','C','O'].forEach(k => $('n'+k).value = S.need[k]); $('eDay').value = S.eDay; $('mgrs').value = S.managers.join(', ');
  $('staffT').innerHTML = '<tr><th>이름</th><th>구분</th><th>야간 방편성</th><th>전월 마감</th><th>누적 야간/월</th><th>누적 E조/월</th><th>누적 출근율</th><th>국공휴 출근/대상</th><th></th></tr>' +
    S.staff.map((s,p) => `<tr data-p="${p}"><td><input type="text" data-k="name" value="${esc(s.name)}"></td>
    <td><select data-k="kind">${Object.entries(KIND).map(([k,v]) => `<option value="${k}" ${k===s.kind?'selected':''}>${v}</option>`).join('')}</select></td>
    <td><input type="checkbox" data-k="nightKey" ${s.nightKey?'checked':''}></td>
    <td style="white-space:nowrap">${(S._carry||{})[s.name] ? `<b title="지난달 표에서 자동으로 셈">${carryLbl(s.carry)}</b>` : `<select data-k="ct" style="width:64px">${[['A','주'],['C','야'],['O','휴']].map(([k,v]) => `<option value="${k}" ${s.carry.type===k?'selected':''}>${v}</option>`).join('')}</select> <input type="number" data-k="cn" min="0" max="6" value="${s.carry.n}">`}</td>
    ${(c => c.has ? `<td>${s.kind==='rot'?c.C.toFixed(1):'–'}</td><td>${s.kind!=='ot'?c.E.toFixed(1):'–'}</td><td>${Math.round(c.work*100)}%</td><td style="white-space:nowrap">${c.holW} / ${c.holT}</td>` :
      `<td><input type="number" step=".1" data-k="cC" value="${s.cum.C}"></td><td><input type="number" step=".1" data-k="cE" value="${s.cum.E}"></td><td><input type="number" step=".01" data-k="cW" value="${s.cum.work}"></td><td style="white-space:nowrap"><input type="number" data-k="hW" value="${s.cum.holW}"> / <input type="number" data-k="hT" value="${s.cum.holT}"></td>`)(cumNow(s))}
    <td><button data-del="${p}" aria-label="삭제">삭제</button></td></tr>`).join('');
}
$('staffT').addEventListener('change', e => {
  const tr = e.target.closest('tr[data-p]'); if (!tr) return; const s = S.staff[+tr.dataset.p], k = e.target.dataset.k, v = e.target.value;
  if (k==='name') { const old = s.name; s.name = v.trim() || old; ['forced','locks','grid','_carry'].forEach(o => { if (S[o] && S[o][old]) { S[o][s.name] = S[o][old]; delete S[o][old]; } });
    if (s.name !== old) { ['ec','work'].forEach(o => Object.values(S.hist[o]||{}).forEach(x => { if (x && x[old] != null) { x[s.name] = x[old]; delete x[old]; } })); S.hist.hol.forEach(x => { if (x.att[old]) { x.att[s.name] = x.att[old]; delete x.att[old]; } }); } }   // 이름을 고쳐도 누적은 이어짐
  if (k==='kind') s.kind = v; if (k==='nightKey') s.nightKey = e.target.checked;
  if (k==='ct') { s.carry.type = v; delete s.carry.e; } if (k==='cn') { s.carry.n = +v||0; delete s.carry.e; }
  if (k==='cC') s.cum.C = +v; if (k==='cE') s.cum.E = +v; if (k==='cW') s.cum.work = +v; if (k==='hW') s.cum.holW = +v; if (k==='hT') s.cum.holT = +v;
  save(); render();
});
$('staffT').addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (!b) return; S.staff.splice(+b.dataset.del, 1); S.grid = null; save(); renderSet(); render(); });
$('addP').onclick = () => { S.staff.push({name:'새 인원'+(S.staff.length+1),kind:'rot',nightKey:false,carry:{type:'O',n:0},cum:{m:0,C:10,E:7.5,work:.77,holW:0,holT:0}}); S.grid = null; save(); renderSet(); render(); };
['A','E','C','O'].forEach(k => $('n'+k).onchange = () => { S.need[k] = +$('n'+k).value; save(); render(); });
$('eDay').onchange = () => { S.eDay = +$('eDay').value; save(); };
$('mgrs').onchange = () => { S.managers = $('mgrs').value.split(/[,，]/).map(x => x.trim()).filter(Boolean); save(); render(); };

// ---- 저장·내보내기
function offer(filename, data){
  const url = URL.createObjectURL(new Blob([data], { type: /\.xlsx$/.test(filename) ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
$('bk').onclick = () => offer(`하우스맨스케줄_설정_${S.year}-${S.month}.json`, JSON.stringify(S, null, 1));
$('imp').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const o = JSON.parse(await f.text()); if (!o.staff) throw 0; if (!canEdit()) return; const keep = { year:S.year, month:S.month, _carry:S._carry, _wkDev:S._wkDev, _prevState:S._prevState, _exists:S._exists, _cfg:S._cfg, _pastDone:S._pastDone, _carryFix:[] }; S = Object.assign(defaults(), o, keep); S.staff.forEach(s => { s.carry = (S._carry||{})[s.name] || s.carry || { type:'O', n:0 }; }); if (!S.hist) S.hist = JSON.parse(JSON.stringify(HIST0)); save(); fillYM(); renderSet(); render(); toast('불러왔어요 — 명단·누적·이번 달 편성을 백업 내용으로 바꿨어요'); } catch (_) { toast('올바른 백업 파일이 아닙니다'); } };
$('xls').onclick = () => {
  if (typeof XLSX === 'undefined') { toast('엑셀 모듈을 불러오지 못했습니다'); return; }
  const N = nd(), G = S.staff.map((s,p) => Array.from({length:N}, (_,d) => cellCode(p,d)));
  if (!G.every(r => r.every(c => c))) { toast('먼저 편성을 완성해 주세요'); return; }
  const FILL = {A:['DCE9FB','1B4F91'],E:['FDEAD2','B4650B'],C:['E7E1F6','5B3E96'],B:['FBE1E8','B23A5C'],O:['A6A6A6','A6A6A6'],'연':['ECECEC','555555']};
  const thin = {style:'thin',color:{rgb:'C5CEDB'}}, red = {style:'thick',color:{rgb:'E02020'}};
  const B = (b) => ({top:b,bottom:b,left:b,right:b});
  const ctr = {horizontal:'center',vertical:'center',wrapText:true};
  const font = (o) => Object.assign({name:'맑은 고딕',sz:10}, o||{});
  const rows = [], merges = [];
  const wkEnd = Array.from({length:N}, (_,d) => [0,6].includes(dow(d+1))).filter(Boolean).length;
  const cell = (v, s) => ({ v, t: typeof v === 'number' ? 'n' : 's', s });
  const head = {fill:{fgColor:{rgb:'1F3864'}},font:font({bold:true,color:{rgb:'FFFFFF'}}),alignment:ctr,border:B(thin)};
  rows.push([cell(`${S.year}년 ${S.month}월 근무스케줄`, {font:font({sz:16,bold:true,color:{rgb:'FFFFFF'}}),fill:{fgColor:{rgb:'10233F'}},alignment:{vertical:'center'},border:{bottom:{style:'medium',color:{rgb:'C8A96A'}}}})]);
  merges.push({s:{r:0,c:0},e:{r:0,c:N+9}});
  rows.push([]);
  const tail = ['A','E','C','O','근무','특근','공휴출근','이월'];
  rows.push([cell('이름',head), cell('전월',head), ...Array.from({length:N}, (_,d) => cell(d+1, Object.assign({}, head, S.holidays.includes(d+1)?{fill:{fgColor:{rgb:'8B2E3F'}}}:{}))), ...tail.map(t => cell(t, head))]);
  rows.push([cell('',head), cell('',head), ...Array.from({length:N}, (_,d) => { const w = dow(d+1), hol = S.holidays.includes(d+1), ex = S.extra.includes(d+1);
    return cell(hol ? '공휴' : ex ? '+1' : WD[w], {fill:{fgColor:{rgb: w===6 ? 'EAF1FA' : w===0 || hol ? 'FCEEEE' : 'F3F5F8'}},font:font({bold:true,color:{rgb: w===6 ? '1F4E79' : (w===0||hol) ? '8B2E3F' : '333333'}}),alignment:ctr,border:B(thin)}); }), ...tail.map(() => cell('',head))]);
  const FILLX = Object.assign({}, FILL, {'대':['ECECEC','555555']});
  S.managers.forEach(m => {
    const r = Array.from({length:N}, (_,d) => mgrCode(m, d)), cnt = k => r.filter(c => c===k).length;
    const base = {font:font({bold:true}),alignment:ctr,border:B(thin),fill:{fgColor:{rgb:'F3F5F8'}}};
    rows.push([cell(m, base), cell('관리자', {font:font({color:{rgb:'888888'}}),alignment:ctr,border:B(thin)}),
      ...r.map(c => { const [bg, fg] = FILLX[c] || ['FFFFFF','000000']; return cell(c==='대'?'대휴':c, {fill:{fgColor:{rgb:bg}},font:font({bold:c!=='O',sz:c==='대'?8:10,color:{rgb:fg}}),alignment:ctr,border:B(thin)}); }),
      ...[cnt('A')+cnt('B'), cnt('E'), cnt('C'), cnt('O'), r.filter(c => ['A','E','C','B'].includes(c)).length, r.some(c=>c)?wkEnd-cnt('O'):'', '', ''].map(v => cell(v, {font:font(),alignment:ctr,border:B(thin)}))]);
  });
  S.staff.forEach((s,p) => {
    const r = G[p], cnt = k => r.filter(c => c===k).length, work = r.filter(c => ['A','E','C','B'].includes(c)).length;
    const nc = HKSolver.nextCarry(r), holW = S.holidays.filter(d => ['A','E','C','B'].includes(r[d-1])).length;
    const base = {font:font({bold:true}),alignment:ctr,border:B(thin)};
    rows.push([cell(s.name, base), cell(carryLbl(s.carry), {font:font({color:{rgb:'666666'}}),alignment:ctr,border:B(thin)}),
      ...r.map((c,d) => { const f = (S.forced[s.name]||[]).includes(d+1); const [bg, fg] = FILL[c] || ['FFFFFF','000000'];
        return cell(c, {fill:{fgColor:{rgb:bg}},font:font({bold:true,color:{rgb: fg}}),alignment:ctr,border:B(f ? red : thin)}); }),
      ...[cnt('A')+cnt('B'), cnt('E'), cnt('C'), cnt('O'), work, wkEnd - cnt('O'), S.holidays.length ? `${holW}/${S.holidays.length}` : '-', carryLbl(nc)].map(v => cell(v, base))]);
  });
  rows.push([]);
  ['A','E','C','O'].forEach(k => {
    rows.push([cell(k+' 인원',{font:font({bold:true}),alignment:ctr,border:B(thin),fill:{fgColor:{rgb:'F3F5F8'}}}), cell('',{border:B(thin)}), ...Array.from({length:N}, (_,d) => {
      let n = 0; G.forEach(r => { let c = r[d]; if (c==='B') c='E'; if (c==='연') { if (S.leaveMode==='reduceA') return; c='O'; } if (c===k) n++; });
      return cell(n, {alignment:ctr,border:B(thin),font:font()}); })]);
  });
  rows.push([]);
  [['A','09:00 ~ 18:00'],['E','11:30 ~ 22:00'],['C','22:00 ~ 09:00 (휴게 2시간)'],['B','09:00 ~ 22:00'],['O','휴무 (회색)'],['연','연차'],['빨간 테두리','신청 휴무']].forEach(([a,b]) => rows.push([cell(a,{font:font({bold:true})}), cell(b,{font:font()})]));
  const ML = []; S.managers.concat(S.staff.map(s => s.name)).forEach(n => new Set(Object.keys((S.tags||{})[n]||{}).concat(Object.keys((S.notes||{})[n]||{}))).forEach(d => { if (+d <= N) ML.push([+d, n, lineText(tagOf(S.tags, n, d), ((S.notes||{})[n]||{})[d])]); }));
  if (ML.length) { rows.push([]); rows.push([cell('표시 · 메모',{font:font({bold:true})})]); ML.sort((a,b) => a[0]-b[0]).forEach(x => rows.push([cell(`${S.month}/${x[0]}(${WD[dow(x[0])]})`,{font:font()}), cell(x[1],{font:font({bold:true})}), cell(x[2],{font:font()})])); }   // 🏷️ 12/1
  const ws = XLSX.utils.aoa_to_sheet(rows.map(r => r.map(c => c && c.v !== undefined ? c.v : (c && c.v === undefined ? '' : null))));
  rows.forEach((r,ri) => r.forEach((c,ci) => { if (!c) return; const a = XLSX.utils.encode_cell({r:ri,c:ci}); if (!ws[a]) ws[a] = {t:'s',v:''}; ws[a].s = c.s; }));
  ws['!merges'] = merges;
  ws['!cols'] = [{wch:9},{wch:6}, ...Array.from({length:N}, () => ({wch:3.6})), ...tail.map(() => ({wch:6}))];
  ws['!rows'] = [{hpt:30}];
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, `${S.month}월`);
  const out = XLSX.write(wb, {bookType:'xlsx', type:'array'});
  offer(`${S.year}년 ${S.month}월 근무스케줄.xlsx`, new Uint8Array(out));
};

$('setBox').addEventListener('toggle', renderSet);
async function printOrExport(kind){
  if (saveT) await saveNow();   // 바뀐 게 있으면 먼저 저장 (인쇄물 확정 표시 = 저장된 상태와 같게)
  const N = nd(), G = S.staff.map((s,p) => Array.from({length:N}, (_,d) => cellCode(p,d)));
  if (!G.every(r => r.every(c => c))) { toast('먼저 편성을 완성해 주세요'); return; }
  (kind ? o => exportSchedule(o, kind) : printSchedule)({ year:S.year, month:S.month, staff:S.staff, managers:S.managers, mgr:S.mgr, mgrDefault:'A', autoOff:S.autoOff, forced:S.forced, notes:S.notes, tags:S.tags, holidays:S.holidays, extra:S.extra, state:S.state, leaveMode:S.leaveMode,
    codeOf:(n,d) => G[S.staff.findIndex(s => s.name===n)][d] });
}
// 휴대폰: 인쇄 창이 안 뜨므로 인쇄 버튼 대신 PDF · 이미지 내려받기
if (isMobile()) { $('prt').hidden = true; $('pdfDl').hidden = false; $('imgDl').hidden = false; }
$('prt').onclick = () => printOrExport();
$('pdfDl').onclick = () => printOrExport('pdf');
$('imgDl').onclick = () => printOrExport('png');
// ---------- 2026년 2~11월 지난 스케줄 넣기 (엑셀 '26년 근무스케줄'에서 옮긴 past2026.json) — 이미 있는 달은 건드리지 않음
async function importPast(){
  if (!canEdit()) return;
  const btn = $('pastBtn'); if (btn) { btn.disabled = true; btn.textContent = '넣는 중…'; }
  try {
    const P = await (await fetch('./past2026.json?v=2026.11.22-5')).json();
    let added = 0;
    for (const k of Object.keys(P).sort()) {
      const ex = await DB.get('hksched/' + k);
      if (!ex) { await DB.set('hksched/' + k, Object.assign({}, P[k], { by: role.label, at: DB.SERVER_TIME })); added++; }
      const ec = {}; P[k].staff.forEach(s => { if (s.kind !== 'ot') { const g = P[k].grid[s.name]; ec[s.name] = [g.filter(c=>c==='E').length, g.filter(c=>c==='C').length]; } });
      S.hist.ec[k] = ec;   // E조·C조 월별도 실제 스케줄 기준으로 맞춤
    }
    await DB.merge('hksched/cfg', { hist:S.hist, pastImported:'2026-02~11', by:role.label, at:DB.SERVER_TIME });
    S._pastDone = true; render(); toast(`지난 스케줄 ${added}달을 넣었어요 (이미 있던 달은 그대로) — 연·월을 바꿔 볼 수 있어요`);
  } catch (e) { toast('넣지 못했어요: ' + (e.code || e.message)); }
  if (btn) { btn.disabled = false; btn.textContent = '지난 스케줄 넣기'; }
}
$('pastBtn').onclick = importPast;
// 누적 현황 기록 (11/22): 확정하는 순간 그 달 E조·C조 일수와 국공휴 출근을 hist 에 적음 (다시 확정하면 그 달 것만 덮어씀)
const HOLDAY = {'2027-02-09':'대체공휴일','2027-05-03':'대체공휴일','2027-07-19':'대체공휴일','2027-08-16':'대체공휴일','2027-10-04':'대체공휴일','2027-10-11':'대체공휴일','2027-12-27':'대체공휴일'};   // 해마다 다른 날 이름
const HOLNAME = {'01-01':'신정','03-01':'삼일절','05-01':'근로자의날','05-05':'어린이날','06-06':'현충일','07-17':'제헌절','08-15':'광복절','10-03':'개천절','10-09':'한글날','12-25':'성탄절'};
function recordHist(){
  const Gc = curGrid(); if (!Gc) return;
  const key = ymKey(S.year, S.month);
  (S.hist.work = S.hist.work || {})[key] = {}; S.staff.forEach((s,p) => { S.hist.work[key][s.name] = +(1 - Gc[p].filter(c=>c==='O').length / nd()).toFixed(3); });
  S.hist.ec[key] = {}; S.staff.forEach((s,p) => { if (s.kind!=='ot') S.hist.ec[key][s.name] = [Gc[p].filter(c=>c==='E').length, Gc[p].filter(c=>c==='C').length]; });
  S.hist.hol = S.hist.hol.filter(x => x.date.slice(0,7) !== key);
  S.holidays.slice().sort((a,b)=>a-b).forEach(d => { const dt = `${key}-${String(d).padStart(2,'0')}`; const att = {};
    S.staff.forEach((s,p) => att[s.name] = ['A','E','C','B','D'].includes(Gc[p][d-1]) ? '출' : '휴');
    S.managers.forEach(m => { const c = mgrCode(m, d-1); att[m] = ['A','E','C','B','D'].includes(c) ? '출' : '휴'; });
    S.hist.hol.push({date:dt, name:HOLDAY[dt] || HOLNAME[dt.slice(5)] || '공휴일', att}); });
  S.hist.hol.sort((a,b)=>a.date<b.date?-1:1);
}
$('conf').onclick = async () => {
  if (!canEdit()) return;
  if (S.state === '확정') {   // 실수로 두 번 눌러 풀리는 일 막기 — 풀 때만 한 번 더 물음
    if (!(await UI.ask(S.month + '월 스케줄 확정을 풀까요? 하우스키퍼 화면에서 이 달이 다시 안 보여요.'))) return;
    S.state = '작성중'; const k0 = ymKey(S.year, S.month); S.hist.ec[k0] = null; (S.hist.work = S.hist.work || {})[k0] = null;   // delete 는 저장(merge) 때 안 지워져서 null (12/24)
    S.hist.hol = S.hist.hol.filter(x => x.date.slice(0,7) !== k0);
    await saveNow(); render(); toast('작성 중으로 되돌렸어요 (누적 현황에서도 이 달을 뺐어요)'); return;
  }
  S.state = '확정'; confPending = ymKey(S.year, S.month); recordHist(); render(); await saveNow();
  toast(saveErr ? '확정을 저장하지 못했어요 — 화면 위 저장 상태를 확인해 주세요' : '확정했어요 — 하우스키퍼 화면에도 보여요 (NEW)');
};
// ---------- 로그인 (야간 보고서와 같은 계정)
const ROLES = [
  { k: 'hk', label: '하우스키퍼', email: 'unieshaeundae+hk@gmail.com', uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2' },
  { k: 'boss', label: '소장', email: 'unieshaeundae+admin@gmail.com', uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2' },
  { k: 'boss', label: '부소장', email: 'unieshaeundae+sub@gmail.com', uid: 'Fz4T5ZzIxShOdVkNpF9gzMmOLED2' },
  { k: 'insp', label: '파트장', email: 'unieshaeundae+insp@gmail.com', uid: '4sVIUKcXtYg28Lm7Qw41UqI6hRX2' }
];
const roleOf = u => (!u || u.anon) ? null : ROLES.filter(r => r.uid === u.uid || r.email === u.email)[0] || null;
function drawLogin(){
  $('app').hidden = true; $('loginBox').hidden = false;
  $('loginBox').innerHTML = '<h2>로그인</h2><div class="seg" role="group">' + ROLES.map((r,i) => `<button data-who="${i}" class="${login.who===i?'on':''}">${r.label}</button>`).join('') + '</div>' +
    '<input type="password" id="pw" autocomplete="current-password" placeholder="비밀번호" style="display:block;width:100%;margin:10px 0">' +
    (login.err ? `<p style="color:var(--red);font-weight:700;margin:0 0 8px">${esc(login.err)}</p>` : '') +
    `<button class="pri" id="doLogin" style="width:100%" ${login.busy?'disabled':''}>${login.busy?'확인 중…':'들어가기'}</button>` +
    '<p class="note">소장·부소장 전용 편성 화면이에요. 하우스키퍼·파트장 계정은 스케줄 보기 화면으로 넘어가요.</p>';
}
$('loginBox').addEventListener('click', e => { const w = e.target.closest('[data-who]'); if (w) { login.who = +w.dataset.who; drawLogin(); } if (e.target.id === 'doLogin') doLogin(); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'pw') doLogin(); });
async function doLogin(){
  const pw = ($('pw') || {}).value || ''; if (!pw) { login.err = '비밀번호를 적어 주세요.'; drawLogin(); return; }
  login.busy = true; login.err = ''; drawLogin();
  try { await DB.signInEmail(ROLES[login.who].email, pw); } catch (e) { login.err = /network|offline/i.test(String(e && (e.code || e.message))) ? '인터넷 연결을 확인해 주세요.' : '비밀번호가 맞지 않아요.'; }
  login.busy = false; if (!role) drawLogin();
}
$('logout').onclick = async () => { await saveNow(); await DB.signOut(); };
window.addEventListener('beforeunload', e => { if (saveT) { saveNow(); e.preventDefault(); e.returnValue = ''; } });
DB.onUser(u => {
  user = u || null; role = roleOf(u);
  document.body.classList.toggle('ro', !canEdit());
  $('who').textContent = role ? role.label + (canEdit() ? '' : ' · 보기 전용') : '';
  if (role && !canEdit()) { location.replace('./view.html' + location.hash); return; }   // 11/22: 편성은 소장 · 부소장만 — 하우스키퍼 · 파트장은 보기 화면으로
  if (u && !u.anon && !role) login.err = '지금 로그인된 계정은 이 화면을 쓸 수 없어요. 아래에서 다시 들어가 주세요.';
  if (role) open(); else drawLogin();
});
