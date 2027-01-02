// hub/jbr/jbr.js — 📋 정비보고서 (2026-11-26, 12/1 실무 전환 1단계)
// 화면 = 시제품(index.html 안 스크립트, 확정본 11/26). 이 파일은 로그인 · 자료 받기만
//   jbr/{YYYY-MM-DD} = 정비보고서 연결(오더테이커 PC, rm/app/rsync.js)이 엑셀을 읽을 때마다 올리는 그날 사본
//     { date, src:'excel'|'app', file, rooms:[호실 순서], r:{호실:[상태, 정비자, 메모1, 메모2, 완료 1/0, 연박 1/0]},
//       xl:{정비수 · 로얄 · 인원 · 미정비 · 재실 · 간단 · 총유닛 = 엑셀 요약 칸}, cards:[{n,u,in}], groups:[{name,time,rooms:'101,102'}], roster:[설정 시트 명단] }
//   지난 날짜는 '엑셀로 채우기'(이 화면)로 한 번에 올림 — 이 브라우저에서 파일을 열어 날짜마다 저장 (src 'app' 인 날은 안 덮음)
// 규칙 v32: 읽기 · 쓰기 관리자(소장 · 부소장 · 봇 · 하우스키퍼)
// 💾 실제 저장 (11/27): 저장 켜진 날 = src 'app' (🌙 초안 만들기로 시작한 날 · 연습 켠 날). 고칠 때마다
//   ① 바뀐 방 칸만 merge(r.{호실}) — 두 사람이 다른 방을 고쳐도 서로 안 덮음 ② jbr/{날}/log 에 전 · 후 기록 쌓기(지우기 없음)
//   ③ 저장 대기 n건 표시 (오프라인이면 브라우저에 보관했다가 연결되면 자동 전송 — store.js 오프라인 보관) ④ 대기 중엔 자동 새로고침 안 함
//   (12/4: 11/28 전 날짜 「실제 저장 연습 켜기 · 연습 끝내기」는 뺌 — 엑셀 시절 흔적 정리)
import * as S from '../../rm/app/store.js';
import { DEF_CFG } from '../assign.js';
import { setupKK } from '../kk/kk.js?v=2027.01.02-26';
import { keepVcMax } from '../vcmax.js?v=2027.01.02-26';   // 🏨 체크인 전 최대 VC (12/20, 판독 PC 숫자를 볼 때마다 더 크면 meta/vcmax_{날})
import { floorKeys } from '../floorkeys.js?v=2026.12.20-1';   // 🛏 12/20 층별 담당 현황(floors/current)이 으뜸
import { sendCheck, words as sendWords } from './sendcheck.js?v=2027.01.02-26';   // 📱 보내기 전 전체 확인 (12/31)
import * as DF from './draftfill.js?v=2027.01.02-26';   // 🪄 초안 자동 채우기 (12/30)
import { rosterOp, joinNew, joinGrid } from '../clkroster.js?v=2027.01.02-26';   // 🕘 출근 명단 (12/9)

const VER = '2027.01.02-32';
const ROSTER_FROM = '2026-12';     // 스케줄표 명단은 12월부터 — 11월은 엑셀 설정 시트 명단 그대로 (11/27 소장님 '11월 명단 유지')
const ROLES = [
  { label: '하우스키퍼', email: 'unieshaeundae+hk@gmail.com', uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2' },
  { label: '소장', email: 'unieshaeundae+admin@gmail.com', uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2' },
  { label: '부소장', email: 'unieshaeundae+sub@gmail.com', uid: 'Fz4T5ZzIxShOdVkNpF9gzMmOLED2' }
];
const $ = s => document.querySelector(s);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const seoul = (t = Date.now()) => new Date(t + 9 * 3600e3);
let TODAY = seoul().toISOString().slice(0, 10);   // 🕛 0시 넘으면 화면(index.html)이 'jbr-newday' 로 알려 줌
const addD = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const ym = (d, n) => { const y = +d.slice(0, 4), m = +d.slice(5, 7) - 1 + n; return new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 7); };
const hm = t => { if (!t) return ''; const d = seoul(Number(t)); return ('0' + d.getUTCHours()).slice(-2) + ':' + ('0' + d.getUTCMinutes()).slice(-2); };

// 🏢 담당층 (11/29 소장님): 카드 이름 아래에 「층별 담당표」(자동 배정 ⚙️ = meta/assign.cfg aKey · bKey, 없으면 엔진 기본값) — 그날 배정이 아니라 배정 때 참고하는 고정 담당
//   12/20 소장님: 허브 「층별 담당 현황」(floors/current)을 고쳐도 카드가 그대로였음 — 카드는 배정 설정(meta/assign)만 봤기 때문 → 층별 담당 현황을 먼저, 실시간으로
let FLC = null, FLR = null;
const keysOf = () => floorKeys(FLR) || FLC || {};
const floorsOf = () => { const c = keysOf(), o = {}, nm = v => String(v || '').replace(/\s+/g, '');
  [['a', c.aKey || DEF_CFG.aKey], ['b', c.bKey || DEF_CFG.bKey]].forEach(([k, M]) => Object.keys(M || {}).forEach(f => { const n = nm(M[f]); if (!n || !+f) return; const x = o[n] = o[n] || { a: [], b: [] }; if (!x[k].includes(+f)) x[k].push(+f); }));
  Object.values(o).forEach(x => { x.a.sort((p, q) => q - p); x.b.sort((p, q) => q - p); }); return o; };
// 📊 PLT · 키즈 배정 현황 (12/4 소장님): meta/kplt { plt:{months:{'YYYY-MM':{n:{이름:횟수}, ppl:[이름]}}, file, at, by}, kids:{…} } = 엑셀 관리대장 지난 기록 (KP_FROM 전 달만)
//   KP_FROM 달부터는 정비보고서 배정에서 저절로 (kplt.js). 실시간 창(지난달~) 밖 옛날 날은 한 번만 읽어 요약(KPO)
const KP_FROM = '2026-12';
let KPB = null, KPO = {}, kpOldFrom = '';
const kpRedraw = () => { if (window.JBR && window.JBR.redraw) window.JBR.redraw(); };
function kpOld(from) {
  if (kpOldFrom === from || KP_FROM + '-01' >= from || !window.KPLT) return; kpOldFrom = from;
  S.getQuery('jbr', [['date', '>=', KP_FROM + '-01'], ['date', '<', from]]).then(list => { const o = {};
    list.map(x => x.data).filter(d => d && d.r && /^\d{4}-\d{2}-\d{2}$/.test(d.date)).forEach(d => { o[d.date] = window.KPLT.day(r => (d.r[r] || [])[1] || '', d.cards || []); });
    KPO = o; kpRedraw(); }).catch(() => { kpOldFrom = ''; });
}
const kpPltOk = () => { const c = FLC || {}; return [...new Set([].concat(c.royalOk || DEF_CFG.royalOk || [], c.pltBlue || DEF_CFG.pltBlue || []).map(v => String(v || '').replace(/\s+/g, '')).filter(Boolean))]; };
let XLP = null;
const XLSXlib = () => XLP || (XLP = new Promise((ok, no) => { if (window.XLSX) return ok(window.XLSX); const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = () => ok(window.XLSX); s.onerror = () => { XLP = null; no(new Error('엑셀 읽기 도구를 불러오지 못했어요 — 인터넷 연결을 확인해 주세요')); }; document.head.appendChild(s); }));
async function kpImport(file) {
  const t = m => window.JBR && window.JBR.toast && window.JBR.toast(m);
  try {
    const X = await XLSXlib(), R = window.KPLT.readXl(X, new Uint8Array(await file.arrayBuffer()), file.name, KP_FROM);
    if (!R.kind) { t('PLT 인지 키즈인지 모르겠어요 — 「PLT 헬퍼 배정 현황」 · 「키즈 헬퍼 배정 현황」 엑셀을 골라 주세요'); return; }
    const ms = Object.keys(R.months).sort(); if (!ms.length) { t('엑셀에서 월별 기록(2026-05 같은 시트)을 찾지 못했어요'); return; }
    const tot = ms.reduce((a, m) => a + Object.values(R.months[m].n).reduce((x, y) => x + y, 0), 0), nm = R.kind === 'plt' ? 'PLT' : '키즈';
    if (!(await UI.ask('📥 ' + nm + ' 지난 기록을 넣을까요?\n\n' + file.name + '\n' + (+ms[0].slice(5)) + '월 ~ ' + (+ms[ms.length - 1].slice(5)) + '월 · ' + ms.length + '개월 · 모두 ' + tot + '회\n\n' + (+KP_FROM.slice(5)) + '월부터는 정비보고서 배정으로 저절로 세요. (이미 넣은 ' + nm + ' 기록이 있으면 새로 바꿔요)'))) return;
    await S.merge('meta/kplt', { [R.kind]: { months: R.months, file: String(file.name).slice(0, 80), at: Date.now(), by: (role && role.label) || '' } });
    t('✅ ' + nm + ' 지난 기록 ' + ms.length + '개월을 넣었어요');
  } catch (e) { t('❌ 넣지 못했어요: ' + (e && e.message || e)); }
}
document.addEventListener('change', e => { if (e.target.id !== 'kpFile' || !e.target.files[0]) return; const f = e.target.files[0]; e.target.value = ''; kpImport(f); });
let BLK = [], REC = [];   // 🚧 meta/blocks list · 📌 meta/recur list (정기 표기 11/28)
// 🏨 장기 투숙 (11/28 소장님: 1405 총지배인 객실 — 매일 투숙(연박) + 매주 화 재실 청소) — meta/recur { list:[{ id, room, dows:[0~6 일~토 = 재실 청소 요일], memo, from, to, by, at }], hist }
//   그 기간 매일: 재실 청소 요일이면 2(재실) + 연박, 아니면 연박(정비 없음). 끝 날짜가 비면 계속
let REC_HIST = [];
const recOn = ds => { const w = new Date(ds + 'T00:00:00Z').getUTCDay(), m = {}; REC.forEach(x => { if (x && x.room && (!x.from || x.from <= ds) && (!x.to || ds <= x.to)) m[String(x.room)] = Object.assign({}, x, { clean: (x.dows || []).includes(w) }); }); return m; };
// 그날 그 방이 장기 투숙 규칙과 맞는지: 재실 청소 날 = 2, 아닌 날 = 연박(1 · 3 · 4 · 공실이면 틀림)
const stayBad = (x, st, yl) => x.clean ? (st !== '2' ? '재실 청소(2)' : '') : ((st === '1' || st === '3' || st === '4' || (!st && !yl)) ? '연박' : '');
const blockOn = ds => { const m = {}; BLK.forEach(b => { if (b.from <= ds && ds <= b.to) b.rooms.forEach(r => { m[String(r)] = b; }); }); return m; };
const off = { kind: '', probeAt: 0, probing: false, wasOff: false, peak: 0, done: 0, carry: 0, hide: 0, t0: Date.now() }, OFFK = 'jbr_offpend';   // 📴 오프라인 띠 (12/19, 아래)
let hks = [], me = '', sv = { pend: 0, fail: 0, lastOk: 0, err: '' }, role = null, login = { who: 0, err: '', busy: false }, unsub = [], docs = [], hb = null, meta = { fromCache: false, pending: 0 }, fill = '';

// ---------- 사본들 → 화면 자료 (시제품 data.json 모양)
export function toP(list, sched) {
  const days = list.filter(x => x && /^\d{4}-\d{2}-\d{2}$/.test(x.date) && x.r).sort((a, b) => (a.date < b.date ? -1 : 1));
  if (!days.length) return null;
  const last = days[days.length - 1], rooms = (last.rooms && last.rooms.length ? last.rooms : Object.keys(last.r)).map(String);
  const seen = new Set(rooms); days.forEach(d => Object.keys(d.r).forEach(r => { if (!seen.has(r)) { seen.add(r); rooms.push(r); } }));
  const months = {};
  for (const d of days) {
    const m = d.date.slice(0, 7), M = months[m] = months[m] || { days: {}, roster: [], xl: { has: false, room: { per: {}, '정비수': [], '인원': [] }, bill: { '정비수': [], '인원': [], '금액': [] }, ot: {}, otT: { d: [] }, unit: {} } };
    M.days[d.date] = {
      r: rooms.map(r => { const x = d.r[r]; return x ? [x[0] || '', x[1] || '', x[2] || '', x[3] || '', x[4] ? '1' : '', x[5] ? 1 : 0] : null; }),
      cards: (d.cards || []).map(c => [c.n, c.u, c.in ? 1 : 0, undefined, c.h == null || c.h === '' ? (hkU(sched, d.date)[c.n] != null ? hkU(sched, d.date)[c.n] : null) : c.h]),   // [4] 인계 유닛: 자동 배정 넣기 때 저장한 값 → 없으면 그날 HK 전파(룸메이드 스케줄) 유닛 (11/28 박순자 9 사례 — 엑셀 카드 칸보다 HK 인계가 기준)
      groups: (d.groups || []).map(g => [g.name, g.time, String(g.rooms || '').split(',').filter(Boolean)]),
      xl: d.xl || {}, at: d.at || 0, file: d.file || '', src: d.src || '', asg: d.asg || null, dr: d.dr || null,
      cin: d.cin || {}   // 12/9 정비 들어감 표시 {이름: 'HH:MM' | ''} — 카드 배열과 따로 (배정 · 노쇼가 카드를 다시 써도 안 지워짐)
    };
    if (d.roster && d.roster.length) M.roster = d.roster;
  }
  // 👥 명단 (11/27 소장님): 12월(앱 원본)부터는 룸메이드 스케줄표의 근래 주간 명단 (HK 전파 사본 rmsched_hk 의 all). 11월까지는 엑셀 설정 시트 명단 그대로
  Object.keys(months).forEach(m => { const M = months[m]; if (m >= ROSTER_FROM) { const L = schedRoster(m, M.days, sched); if (L.length) { M.roster = L; M.rsrc = 'sched'; } } });
  // 🗓 앞날 미리 표기 (11/28 하우스키퍼 · 소장님 「엑셀처럼」): 내일 ~ 이번 달 말 (최소 14일 뒤까지) 아직 안 만든 날 = 빈 초안(전 객실 4)으로 보여 줌
  //   표기하는 순간 그날 초안이 만들어짐 (화면 · newDay(ds, r)) · virtual:true 는 저장소에 없는 날
  { const endM = (() => { const t = new Date(TODAY + 'T00:00:00Z'); return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).toISOString().slice(0, 10); })(), end2 = addD(TODAY, 14), end = endM > end2 ? endM : end2;
    for (let ds = addD(TODAY, 1); ds <= end; ds = addD(ds, 1)) { const m = ds.slice(0, 7); if (months[m] && months[m].days[ds]) continue;
      const M = months[m] = months[m] || { days: {}, roster: [], xl: { has: false, room: { per: {}, '정비수': [], '인원': [] }, bill: { '정비수': [], '인원': [], '금액': [] }, ot: {}, otT: { d: [] }, unit: {} }, virt: true };
      M.days[ds] = { r: rooms.map(() => ['4', '', '', '', '', 0]), cards: [], groups: [], xl: {}, at: 0, file: '', src: '', asg: null, virtual: true }; }
    const ks = Object.keys(months).sort(); ks.forEach((m, i) => { const M = months[m]; if (M.virt && m >= ROSTER_FROM) { const L = schedRoster(m, M.days, sched); if (L.length) { M.roster = L; M.rsrc = 'sched'; } } if (!M.roster.length && i) M.roster = months[ks[i - 1]].roster.slice(); }); }
  // 명단이 없는 달은 그 달 카드 이름으로
  Object.values(months).forEach(M => { if (!M.roster.length) { const s = new Set(); Object.values(M.days).forEach(x => x.cards.forEach(c => c[0] && s.add(c[0]))); M.roster = [...s]; } });
  return { rooms, months };
}
// 그날 HK 전파(rmsched_hk) 유닛 {이름: 유닛} — 정비보고서 카드 '인계' 기준 (11/28)
export function hkU(sched, ds) { const o = {}; const x = (sched || []).find(y => y && y.date === ds); ((x && x.rm) || []).forEach(r => { const n = String(r.n || '').replace(/\s+/g, ''); if (n && r.u != null && r.u !== '' && isFinite(+r.u)) o[n] = +r.u; }); return o; }
// 그 달 명단 = 그 달 가장 최근 HK 전파 사본의 주간 명단(순번 = 줄 순서, 퇴사 표시 빼고)
//   + 그 달 정비 기록이 있는 분은 퇴사 · 명단에서 빠져도 남김 (근태 · 급여) — 예전 주의 순번 자리에 끼워 넣음
export function schedRoster(m, days, sched) {
  const S = (sched || []).filter(x => x && x.date && x.date.slice(0, 7) === m && Array.isArray(x.all) && x.all.length).sort((a, b) => (a.date < b.date ? -1 : 1));
  if (!S.length) return [];
  const worked = new Set();
  Object.values(days || {}).forEach(d => (d.r || []).forEach(x => { if (x && x[1]) String(x[1]).split(',').forEach(n => { n = n.trim(); if (n) worked.add(n); }); }));
  const last = S[S.length - 1].all, order = last.map(x => x.n), outNow = new Set(last.filter(x => x.out).map(x => x.n));
  for (let k = S.length - 2; k >= 0; k--) S[k].all.forEach((x, i) => { if (order.includes(x.n)) return; const at = Math.max(-1, ...S[k].all.slice(0, i).map(y => order.indexOf(y.n))); order.splice(at + 1, 0, x.n); });   // 예전 주에 앞에 있던 분들 중 지금 순번이 가장 뒤인 분 바로 뒤
  const nowIn = new Set(last.filter(x => !x.out).map(x => x.n));
  return order.filter(n => nowIn.has(n) || worked.has(n));
}

// 🗄 매달 바깥 보관 (12/18 소장님): 소장 · 부소장이 열어 두면 지난달 결산 엑셀 + 원본 자료를 구글 드라이브로 (jbr/archive.js). 하루 한 번 꼴, 바뀐 때만
let archBusy = false, archLast = 0, archT = 0;
function archLater() { if (archT) return; archT = setTimeout(() => { archT = 0; archTick(); }, window.__archMs || 90e3); }   // 자료가 온 뒤 1분 반 (처음 그리기 · 저장을 방해하지 않게). 바쁜 때도 밀리지 않게 다시 맞추지 않음
async function archTick() {
  if (archBusy || !role || !/^(소장|부소장)$/.test(role.label) || meta.fromCache || sv.pend || Date.now() - archLast < 30 * 60e3) return;
  if (!(window.JBR && window.JBR.monthBook)) return;
  archBusy = true; archLast = Date.now();
  try {
    const A = await import('./archive.js?v=' + VER), m = A.prevMonth(TODAY);
    const cfg = await S.get('jbr/cfg-' + m).catch(() => null);
    const r = await A.run({ S, m, docs, cfg, by: by(), ver: VER, book: () => window.JBR.monthBook(m) });
    if (r.ok && window.JBR.toast) window.JBR.toast('🗄 ' + +m.slice(5) + '월 정비보고서를 구글 드라이브에 보관했어요 (자동)');
  } catch (e) { console.warn('자동 보관', e); if (window.JBR && window.JBR.toast) window.JBR.toast('⚠ 지난달 정비보고서 드라이브 자동 보관 실패 — 30분 뒤 다시 해요 (' + ((e && e.message) || e) + ')'); }
  archBusy = false;
}

function push() {
  const P = toP(docs, hks);
  if (!P) { $('#main').innerHTML = '<div class="box" style="max-width:640px;margin:30px auto"><h3>아직 올라온 정비보고서가 없어요</h3><p class="hint">지난달부터 저장된 정비보고서가 하나도 안 보여요. 인터넷 연결을 확인하고 새로고침해 주세요. 그래도 같으면 소장님께 알려 주세요.</p></div>'; tag(); return; }
  if (window.JBR) window.JBR.set(P); else window.__jbrQ = P;
  tag(); archLater();
}
let tagT = 0;
function tag() {
  const el = $('#liveTag'); if (!el) return;
  const t = docs.find(x => x.date === TODAY);
  let s = t ? (t.src === 'app' ? '앱 저장 ' + hm(t.at) : '엑셀 ' + hm(t.at) + ' 읽음') : '오늘 자료 아직 없음';
  // 12/20 소장님: 「연결 켜짐 · 꺼짐」(옛 오더 PC 크롬 「정비보고서 연결」 창, 12/4 서버 반영 뒤 필요 없음) 글자 뺌
  if (meta.fromCache) s += ' · 오프라인';
  // 1/1 소장님(머리줄 자리 확보): 평소엔 아래 「모두 저장됨 시각」 줄과 같은 말이라 숨김 — 저장이 3초 넘게 밀림 · 오프라인 · 엑셀 사본 · 자료 없음 · 채우는 중일 때만 보임
  const wait = sv.pend ? Date.now() - (sv.since || 0) : 0; clearTimeout(tagT); if (sv.pend && wait < 3000) tagT = setTimeout(tag, 3050 - wait);
  el.hidden = !!(t && t.src === 'app') && !meta.fromCache && !fill && wait < 3000;
  el.innerHTML = s + ' · <b>' + (sv.pend ? '⏳ 저장 대기 ' + sv.pend + '건' : (docOf(TODAY) && docOf(TODAY).src === 'app') ? '💾 앱 원본' : docOf(TODAY) ? '⚠ 엑셀 사본 (비상) · 보기' : '') + '</b>' + (fill ? ' <span>' + esc(fill) + '</span>' : '');
}

function watch() {
  unsub.forEach(f => { try { f(); } catch (e) {} }); unsub = []; Object.keys(ltSub).forEach(k => delete ltSub[k]); Object.keys(prSub).forEach(k => delete prSub[k]); bdSub = false;
  const from = ym(TODAY, -1) + '-01';
  unsub.push(S.listenQuery('jbr', [['date', '>=', from]], (list, m) => { docs = list.map(x => x.data); meta.fromCache = !!(m && m.fromCache); push(); if (!repOnce && docOf(TODAY) && !meta.fromCache) { repOnce = true; repLater(TODAY, 3000); } }, e => { $('#main').innerHTML = '<p style="padding:20px">자료를 읽지 못했어요: ' + esc(e && e.message || e) + ' (인터넷 연결을 확인하고 새로고침해 주세요)</p>'; }));
  unsub.push(S.listenDoc('meta/rsync', x => { hb = x; tag(); }, () => {}));
  unsub.push(S.listenDoc('meta/arrive', x => { ARR = (x && x.d) || {}; kpRedraw(); }, () => {}));   // 🛬 타입별 도착 예정 (12/4)
  unsub.push(S.listenDoc('meta/kplt', x => { KPB = x || null; kpRedraw(); }, () => {})); kpOldFrom = ''; kpOld(from);   // 📊 PLT · 키즈 (12/4)
  unsub.push(S.listenDoc('meta/recur', x => { REC = ((x && x.list) || []).filter(r => r && r.room); REC_HIST = (x && x.hist) || []; if (window.JBR && window.JBR.redraw) window.JBR.redraw(); }, () => {}));   // 📌 정기 표기 (11/28)
  unsub.push(S.listenDoc('meta/assign', x => { FLC = (x && x.cfg) || null; if (window.JBR && window.JBR.redraw) window.JBR.redraw(); }, () => {}));   // 🏢 층별 담당표 (11/29 카드 담당층)
  unsub.push(S.listenDoc('floors/current', x => { FLR = x || null; if (window.JBR && window.JBR.redraw) window.JBR.redraw(); }, () => {}));   // 🛏 12/20 층별 담당 현황 → 카드 담당층 바로
  unsub.push(S.listenDoc('meta/blocks', x => { BLK = ((x && x.list) || []).filter(b => b && b.from && b.to && Array.isArray(b.rooms)); if (window.JBR && window.JBR.redraw) window.JBR.redraw(); }, () => {}));   // 🚧 기간 작업 (11/28)
  // 👥 룸메이드 스케줄표 HK 전파 사본 (명단 · 앞으로 출근자 · 유닛) — 규칙 v30: 하우스키퍼 읽기 가능
  // 🏆 시상 (jbr/cfg-YYYY-MM.awards) — 이번 달 · 지난달 · 그 전 달 (이월 가져오기용)
  [ym(TODAY, 0), ym(TODAY, -1), ym(TODAY, -2)].forEach(m => unsub.push(S.listenDoc('jbr/cfg-' + m, x => { if (window.JBR && window.JBR.setCfg) window.JBR.setCfg(m, ktIn(x)); }, () => {})));
  unsub.push(S.listenQuery('rmsched_hk', [['date', '>=', from]], list => { hks = list.map(x => x.data); if (docs.length) push(); }, () => {}));
}

// 📈 초과정비수 (12/1 소장님): 정비보조 날마다 출근 인원 = 허브 📊 결산 「📅 정비보조 근태현황」과 같은 셈 (supatt.js supAttDays — 허브 검수로 넣고 고친 것 포함)
//   한 달 = 날짜 수만큼 읽음 → 달마다 한 번만 (↻ 다시 읽기 = fresh). 하우스키퍼 계정은 출퇴근 기록을 안 읽음
const SUPS = {};
function supSrc(m, fresh) {
  if (SUPS[m] && !fresh) return SUPS[m];
  if (role && role.label === '하우스키퍼') return Promise.resolve({ ok: false, err: 'hk' });
  const v = new URLSearchParams(location.search).get('v') || VER, upto = TODAY;
  return (SUPS[m] = import('../supatt.js?v=' + v).then(mod => mod.supAttDays(S, m, upto)).then(r => Object.assign({ ok: true, at: Date.now() }, r), e => ({ ok: false, err: (e && (e.code || e.message)) || String(e) })));
}

// 📅 근태현황 (11/29): 입사 · 퇴사일 = 🧾 입퇴사 서류(staff, 룸메이드) → 📋 연차 관리 명단(leave_people) · 그 달 승인된 신청서(leave_apps) → 휴 칸에 미리 「연차」 — 소장 · 부소장 계정만 읽힘 (하우스키퍼는 안 읽고 손으로)
const KTS = {};
function ktSrc(m) {
  if (KTS[m]) return KTS[m];
  if (role && role.label === '하우스키퍼') return Promise.resolve({ ok: false, err: 'hk' });
  const nm = v => String(v || '').replace(/\s+/g, ''), d10 = v => { const x = /^(\d{4})\D+(\d{1,2})\D+(\d{1,2})/.exec(String(v || '')); return x ? x[1] + '-' + ('0' + x[2]).slice(-2) + '-' + ('0' + x[3]).slice(-2) : ''; };
  const from = m + '-01', to = m + '-31';
  // 🧾 입퇴사 서류 (11/29 소장님): staff (HrStaff 가 매일 보냄 — 룸메이드만) 입사일 hired · 퇴사일 left → 신입 교육 칸 · 퇴사일 점검용. 못 읽어도 연차 관리 것은 그대로
  const hrQ = S.getQuery('staff', [['job', '==', '룸메이드']]).then(xs => { const hr = {}, seen = {};
    xs.forEach(x => { const d = x.data || {}, k = nm(d.name); if (!k) return; const v = { name: String(d.name).trim(), hire: d10(d.hired), quit: d10(d.left), st: String(d.status || '') };
      if (seen[k] && (seen[k].hire !== v.hire || seen[k].quit !== v.quit)) { hr[k] = { dup: true, name: v.name }; return; } if (!hr[k] || !hr[k].dup) hr[k] = seen[k] = v; });
    return hr; }, () => null);
  return (KTS[m] = Promise.all([S.getQuery('leave_people', []), S.getQuery('leave_apps', [['end', '>=', from]]), hrQ]).then(([pp, aa, hr]) => {
    const ppl = {}, lv = {};
    pp.forEach(x => { const d = x.data || {}; if (!d.name || d.grp === 'hk') return; ppl[nm(d.name)] = { hire: d10(d.hire), quit: d10(d.quit), out: d.target === false }; });   // out = 연차 대상 아님 (외국인 · 외주)
    aa.forEach(x => { const a = x.data || {}; if (a.deleted || a.status !== '승인' || !a.name) return; const s0 = d10(a.start), e0 = d10(a.end) || s0; if (!s0 || s0 > to) return;
      // 12/3: 무급 신청서는 「무급」으로 (예전엔 연차로 보여 연차대장 반영 때 연차로 셀 뻔) · 하루짜리 0.5일 = 반차
      const k = a.kind === '무급' ? '무급' : /반/.test(a.kind || '') || (Number(a.days) === 0.5 && s0 === e0) ? '반차' : '연차', o = lv[nm(a.name)] = lv[nm(a.name)] || {};
      for (let t = new Date(s0 + 'T00:00:00Z'); t.toISOString().slice(0, 10) <= e0; t.setUTCDate(t.getUTCDate() + 1)) { const ds = t.toISOString().slice(0, 10), w = t.getUTCDay(); if (ds.slice(0, 7) === m && w > 0 && w < 6) o[ds] = k; } });
    return { ok: true, ppl, lv, hr: hr || {}, hrOk: !!hr };
  }, e => ({ ok: false, err: (e && (e.code || e.message)) || String(e) })));
}

// 📋 근태현황 → 연차대장 (12/3 소장님 「근태현황에 연차를 넣고 확정하면 연차대장 사용 연차에 자동으로 · 고치면 다시 맞게」)
//   그 달 사용 연차(leave_recs kind 연차, ym = 그 달) 를 근태현황 값으로 맞춤 — 연차 관리 「월 사용 입력」 저장과 같은 방식 (차이만큼 한 줄 더 · 덮어쓰기 · 중복 없음)
//   선지급제(leave_people.pre) = 그 달 1개 + 근태현황 연차 (반차 0.5). 무급은 안 건드림. 확정 기록 = jbr/cfg-YYYY-MM.ktc (그 뒤 고치면 자동으로 다시 맞춤)
async function ktLv(m) {
  if (role && role.label === '하우스키퍼') return { ok: false, err: 'hk' };
  try {
    const [pp, rr] = await Promise.all([S.getQuery('leave_people', []), S.getQuery('leave_recs', [['ym', '==', m]])]);
    const nm = v => String(v || '').replace(/\s+/g, ''), ppl = [], used = {};
    pp.forEach(x => { const d = x.data || {}; if (!d.name || d.grp === 'hk') return;
      ppl.push({ pid: x.id, name: nm(d.name), alias: (d.alias || []).map(nm).filter(Boolean), pre: !!d.pre, out: d.target === false, hire: String(d.hire || ''), quit: String(d.quit || '') }); });
    rr.forEach(x => { const d = x.data || {}; if (d.kind === '연차' && d.pid) used[d.pid] = Math.round(((used[d.pid] || 0) + (Number(d.days) || 0)) * 10) / 10; });
    return { ok: true, ppl, used, at: Date.now() };
  } catch (e) { return { ok: false, err: (e && (e.code || e.message)) || String(e) }; }
}
// plan: [{ pid, n(근태 이름), name(명단 이름), a(근태 연차), p(선지급 0/1), v(넣을 값) }] · why: 'ok'(확정) | 'auto'(확정 뒤 고침)
async function ktLvSave(m, plan, why) {
  const L = await ktLv(m); if (!L.ok) throw new Error(L.err === 'hk' ? '연차대장은 소장 · 부소장 계정에서만 넣을 수 있어요' : '연차 관리 자료를 못 읽었어요 (' + L.err + ')');
  const b = by(), memo = why === 'auto' ? '근태현황 고침' : '근태현황 확정', r1 = v => Math.round(v * 10) / 10, ops = [], ch = [];
  plan.forEach(x => { const d = r1((Number(x.v) || 0) - (L.used[x.pid] || 0)); if (!d) return;
    ch.push({ n: String(x.name).slice(0, 20), b: L.used[x.pid] || 0, a: r1(Number(x.v) || 0) });
    ops.push({ op: 'add', path: 'leave_recs', data: { pid: x.pid, name: String(x.name).slice(0, 20), ym: m, days: d, kind: '연차', memo, by: b || '관리자', at: S.SERVER_TIME } }); });
  const done = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
  const old = (window.JBR.cfgOf && window.JBR.cfgOf(m)) || {}, oc = old.ktc || {};
  const ktc = { done, by: b, why: why === 'auto' ? 'auto' : 'ok', rows: plan.map(x => ({ n: String(x.n).slice(0, 20), pid: x.pid, a: r1(+x.a || 0), p: x.p ? 1 : 0, v: r1(+x.v || 0) })).slice(0, 200),
    hist: (oc.hist || []).concat([{ done, by: b, why: why === 'auto' ? 'auto' : 'ok', n: ch.length, ch: ch.slice(0, 30) }]).slice(-30) };
  if (!ch.length && why === 'auto') return { n: 0, ch, ktc: old.ktc };
  if (S.batch) await S.batch(ops.concat([{ op: 'merge', path: 'jbr/cfg-' + m, data: { ktc, at: S.SERVER_TIME, by: b } }]));
  else { await Promise.all(ops.map(o => S.add(o.path, o.data).done)); await S.merge('jbr/cfg-' + m, { ktc, at: S.SERVER_TIME, by: b }); }
  return { n: ch.length, ch, ktc };
}

// 대체공휴일 유급 (1/1 소장님): 그해 대체공휴일 출근자 · 근태현황 「유급」 칸 · 고친 것을 한 번에 읽음 (셈은 subhol.js). 소장 · 부소장만
const SUBD = {};   // 지난 대체공휴일 정비보고서는 안 바뀌므로 한 번만 읽음
async function subSrc(y) {
  if (role && role.label === '하우스키퍼') return { ok: false, err: 'hk' };
  try {
    const H = window.SUBH, cm = TODAY.slice(0, 7), ms = Array.from({ length: 12 }, (_, i) => y + '-' + ('0' + (i + 1)).slice(-2)).filter(m => m <= cm && m >= '2026-10');
    const [hol, sub, pp, ...cf] = await Promise.all([S.get('rmsched/hol-' + y), S.get('rmsched/sub-' + y), S.getQuery('leave_people', [])].concat(ms.map(m => S.get('jbr/cfg-' + m))));
    const ppl = pp.filter(x => x.data && x.data.name && x.data.grp !== 'hk').map(x => ({ name: x.data.name, alias: x.data.alias || [], out: x.data.target === false, quit: String(x.data.quit || '').slice(0, 10) })), cfg = {};
    ms.forEach((m, i) => { cfg[m] = ktIn(cf[i]) || {}; });
    const all = H.daysOf(y, hol), days = [];
    for (const d of all.filter(d => d < TODAY)) { if (SUBD[d] === undefined) SUBD[d] = (await S.get('jbr/' + d)) || null; days.push(Object.assign({ d }, H.workers(d, SUBD[d], hol, cfg[d.slice(0, 7)], ppl))); }
    return { ok: true, y: String(y), today: TODAY, all, days, cfg, ppl, sub: sub || {}, hol: ((hol && hol.days) || []).map(x => x.date).concat(all), at: Date.now() };
  } catch (e) { return { ok: false, err: (e && (e.code || e.message)) || String(e) }; }
}
// 저장 직전에 새로 읽어 그 위에 고침 (다른 PC에서 고친 것을 덮지 않게). fn(지금 것) → 바꿀 칸만 돌려줌
async function subSave(y, what, fn) {
  const cur = (await S.get('rmsched/sub-' + y)) || {}, ch = fn(cur); if (!ch) return cur;
  const d = Object.assign({ y: String(y), at: S.SERVER_TIME, by: by(), hist: (cur.hist || []).concat([{ at: Date.now(), by: by(), what: String(what).slice(0, 120) }]).slice(-100) }, ch);
  await S.merge('rmsched/sub-' + y, d); return Object.assign({}, cur, ch);
}

// 📊 메이드 「내 근무」 OT = 결산 연장근로 (12/11 소장님 「결산을 따라가게 · 오해 소지」)
//   소장 · 부소장이 결산을 열면 그 달 사람별 날짜별 { u: 결산 유닛(간단 0.5 · VOC 차감 뒤), ot: 그날 연장(9.5 이상 − 9 + 시상으로 옮긴 유닛 반영분) } 을
//   leave_work/ot_{pid}_{YYYY-MM} 에 올림 (규칙 그대로: 쓰기 isBoss · 읽기 본인 휴대폰 lvMine) → rm leave_my.js 가 읽어 OT 로 보여 줌. 바뀐 사람만 씀
const OT_PUB = {};
async function otPub(m, rows, upto) {
  if (!role || !/^(소장|부소장)$/.test(role.label) || meta.fromCache) return { n: 0, skip: true };
  if (m >= '2026-12') { const sv = await S.get('meta/ot_srv').catch(() => null); if (sv && sv.on) return { n: 0, skip: true, srv: true }; }   // 1/1: 서버(otLive)가 정비보고서가 바뀔 때마다 올림 → 창은 쉼 (서버가 멈추면 예전처럼 올림)
  const L = await ktLv(m); if (!L.ok) return { n: 0, err: L.err };
  const nm = v => String(v || '').replace(/\s+/g, ''), find = n => L.ppl.find(p => p.name === nm(n) || p.alias.includes(nm(n))), ops = [], miss = [];
  rows.forEach(r => { const p = find(r.n); if (!p) { if (r.tot) miss.push(r.n); return; }
    const data = { pid: p.pid, ym: m, kind: 'ot', name: String(p.name).slice(0, 20), upto, days: r.days, tot: r.tot }, h = JSON.stringify(data), k = p.pid + '_' + m;
    if (OT_PUB[k] === h) return; ops.push({ k, h, op: 'set', path: 'leave_work/ot_' + k, data: Object.assign({}, data, { at: Date.now(), by: by() }) }); });
  if (ops.length) { await S.batch(ops.map(o => ({ op: o.op, path: o.path, data: o.data }))); ops.forEach(o => { OT_PUB[o.k] = o.h; }); }
  return { n: ops.length, miss };
}

// 12/4 소장님 「엑셀 시절 흔적 전부 제거」: 📥 엑셀로 채우기 · 📥 이 날 엑셀 → 앱 원본 · 🛟 복구(엑셀 파일 + 기록) 뺌 — 실수는 ⏪ 변경 기록 「이 전으로」

// ---------- 💾 실제 저장
const docOf = ds => docs.find(x => x.date === ds);
const FLD = ['상태', '정비자', '메모1', '메모2', '완료', '연박'];
const clip = a => a.map((v, i) => (i < 4 ? String(v == null ? '' : v).slice(0, 200) : v ? 1 : 0));
function svStatus() {
  const isOff = !navigator.onLine || meta.fromCache, n = pendN();
  if (n) return '<b style="color:#B26A00">⏳ 저장 대기 ' + n + '건</b>' + (isOff ? ' — 연결이 끊겨 있어요. 이 PC에 보관했다가 연결되면 저절로 저장돼요' + (S.keep && S.keep.on === false ? ' (이 창은 임시 보관 — 닫지 마세요)' : '') : ' — 보내는 중');
  if (sv.broken) return '<b style="color:#B23A48">⚠ 연결이 꼬였어요 — F5(새로고침)를 눌러 주세요</b> · 새로고침 뒤 방금 바꾼 방이 그대로인지 확인해 주세요 <button type="button" onclick="location.reload()" style="margin-left:6px">🔄 새로고침</button>';
  if (sv.fail) return '<b style="color:#B23A48">❌ 저장 실패 ' + sv.fail + '건</b> (' + esc(sv.err) + ') — 화면은 저장소 값으로 돌아가요. 다시 로그인 후 고쳐 주세요';
  return '<b class="good">✅ 모두 저장됨</b>' + (sv.lastOk ? ' ' + hm(sv.lastOk) : '') + (isOff ? ' · 오프라인' : '');
}
function svPaint() { const el = document.getElementById('svst'); if (el) el.innerHTML = svStatus(); tag(); offPaint(); }
function track(p) {
  if (!sv.pend) sv.since = Date.now();
  sv.pend++; offNote(); svPaint();
  return Promise.resolve(p).then(() => { sv.lastOk = Date.now(); }, e => {
    sv.fail++; sv.err = (e && (e.code || e.message)) || String(e); console.warn('정비보고서 저장 실패', e);
    // 12/12: Firestore 안쪽이 꼬인 오류(INTERNAL ASSERTION FAILED · b815) = 이 창은 새로고침 전까지 저장이 다 막힘 → 긴 영어 대신 새로고침 안내
    if (/INTERNAL ASSERTION FAILED/i.test(sv.err)) {
      if (window.JBR && window.JBR.toast) window.JBR.toast('⚠ 저장 연결이 꼬였어요. F5(새로고침)를 눌러 주세요 — 새로고침 뒤 방금 바꾼 방을 한 번 확인해 주세요');
      if (!sv.broken) { sv.broken = true; setTimeout(() => { if (confirm('⚠ 저장 연결이 꼬였어요 (파이어베이스 내부 오류)\n\n이 창은 새로고침하기 전까지 저장이 안 돼요.\n지금 새로고침할까요?\n\n새로고침 뒤 방금 바꾼 방이 그대로인지 한 번 확인해 주세요. 원래대로 돌아가 있으면 다시 바꿔 주세요.')) location.reload(); }, 50); }
      return;
    }
    if (window.JBR && window.JBR.toast) window.JBR.toast('❌ 저장 실패: ' + sv.err);
  }).finally(() => { sv.pend--; offNote(); svPaint(); });
}
const logOf = o => Object.assign({ at: S.SERVER_TIME, uid: me, by: (role && role.label) || '' }, o);   // 규칙: at = 서버 시각, uid = 로그인한 계정
// 저장 + 기록을 한 묶음으로 (같이 되거나 같이 안 됨). store.batch 가 없는 옛 store 면 따로따로
// 🧹 더티 배분 자료 따라가기 (11/29): 📱 보낸 날을 고치면 20초 뒤 uploads/rep_{날} 을 지금 격자 그대로 (메이드별 실제 배정수 포함) — 정비 지원 「더티 배분 만들기」가 늘 최신을 읽음
const repT = {}, joinT = {}, joinSeen = {}; let repOnce = false;   // 창을 열 때 오늘 것도 한 번 (보낸 날이면)
// 🙋 보낸 날 격자에 이름이 있는데 메이드 앱 명단에 없는 분 넣기 (12/30) — 저장 3초 뒤 · 창을 열 때
function joinLater(ds) {
  clearTimeout(joinT[ds]); joinT[ds] = setTimeout(async () => {
    try { const cur = await S.get('jbr/' + ds); if (!cur || cur.__err || !cur.r || !cur.asg || !cur.asg.sentAt) return;
      let staff = []; try { staff = window.JBR.roster(ds) || []; } catch (e) {}
      const add = await joinGrid(S, ds, cur, staff, joinSeen[ds] = joinSeen[ds] || new Set());
      if (add.length) window.JBR.toast('📱 ' + add.join(', ') + ' 님을 메이드 앱 명단에 넣었어요 — 1~2분 안에 휴대폰에 방이 나와요');
    } catch (e) { console.warn('격자 이름 → 메이드 앱', e); }
  }, 3000);
}
function repLater(ds, ms) {
  const d = docOf(ds); if (!d || !d.asg || !d.asg.sentAt || ds < TODAY) return;
  joinLater(ds);
  clearTimeout(repT[ds]); repT[ds] = setTimeout(async () => {
    try { const v = new URLSearchParams(location.search).get('v') || VER;
      const [E, A, cur] = await Promise.all([import('../../rm/app/engine.js?v=' + v), import('../assignui.js?v=' + v), S.get('jbr/' + ds)]);
      if (!cur || !cur.r || !cur.asg || !cur.asg.sentAt) return;
      await S.set('uploads/rep_' + ds, Object.assign(A.repDocOf(cur, E, by(), me), { at: S.SERVER_TIME }));
    } catch (e) { console.warn('더티 배분 자료', e); }
  }, ms == null ? 20000 : ms);
}
// 📅 근태현황 저장본 {n,d,v} → 화면용 배열 [이름, 일, 글자] (12/1)
function ktIn(x) {
  const k = x && x.kt; if (!k) return x;
  const A = (L, f) => (L || []).map(a => Array.isArray(a) ? a : f(a || {}));
  return Object.assign({}, x, { kt: { mk: A(k.mk, a => [a.n, a.d, a.v]), gb: A(k.gb, a => [a.n, a.g]), io: A(k.io, a => [a.n, a.h || '', a.q || '']) } });
}
// 12/9 (12/6 아침 사고): 합치기(merge)로 빈 r {} 를 쓰면 저장소가 r 통째를 빈 것으로 바꿈 → 격자 전체가 흰 칸(공실). 빈 r 은 아예 안 씀
function noEmptyR(op, data) { if (op === 'merge' && data && data.r && typeof data.r === 'object' && !Array.isArray(data.r) && !Object.keys(data.r).length) { data = Object.assign({}, data); delete data.r; } return data; }
function save(ds, op, data, log) {
  repLater(ds); data = noEmptyR(op, data);
  const path = 'jbr/' + ds;
  // 12/1: 저장소가 값 자체를 거절하면(바로 오류) 지금까지는 알림 없이 사라졌음 → 「❌ 저장 실패」로 보이게
  const ro = data && Array.isArray(data.cards) && /^\d{4}-\d{2}-\d{2}$/.test(ds) ? [rosterOp(S, ds, data.cards)] : [];   // 🕘 출근 카드가 바뀌면 출근 명단도 (12/9)
  const jn = p => (ro.length && p.then(() => joinNew(S, ds, data.cards)).catch(e => console.warn('인원 추가 → 메이드 앱', e)), p);   // 🙋 새 출근 카드 = 메이드 앱에도 (12/9)
  if (S.batch) return track(jn(Promise.resolve().then(() => S.batch([{ op, path, data }, { op: 'add', path: path + '/log', data: logOf(log) }].concat(ro)))));
  ro.forEach(o => track(S.merge(o.path, o.data)));
  track(op === 'merge' ? S.merge(path, data) : S.set(path, data)); return track(jn(S.add(path + '/log', logOf(log)).done));
}
const by = () => (role && role.label) || '';
const SV = {
  live: ds => !!(docOf(ds) && docOf(ds).src === 'app'),   // 11/27: 앱 원본인 날만 (엑셀 사본인 날은 키를 잘못 눌러도 원본이 안 바뀜 → 엑셀 연결이 계속)
  status: svStatus,
  pending: () => pendN() > 0,
  // 🌙 새 날짜 초안 (11/27 소장님): 기존 엑셀처럼 전 객실 '4 금일 퇴실 예정'만 — 전날 연박 · 미정비는 안 넘김. 연박 · 공실은 하우스맨이 전산 보고 표시
  //   오늘 · 내일 중 아직 없거나 엑셀 사본인 날. 11/28 전엔 연습(연습 끝내기로 되돌림), 메이드 휴대폰엔 안 감
  //   (11/27 15:00 소장님) 버튼은 한 날짜만 = 다음 근무일. 09시 전(새벽 · 아침)엔 오늘, 09시부터는 내일 — 키퍼가 새벽에 초안을 짜므로
  draftDay: () => { const h = new Date(Date.now() + 9 * 3600e3).getUTCHours(), t = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); return h < 9 ? t : addD(t, 1); },
  newOk: ds => { const d = docOf(ds); return ds === SV.draftDay() && (!d || d.src !== 'app'); },
  // ↺ 초안 처음으로 (11/28 소장님: 초안에서 눌러 보다가 처음으로 못 돌아감) — 앱 원본 · 오늘이나 앞날 · 자동 배정을 아직 안 넣은 날 (넣었으면 자동 배정 창 「확정 취소」 먼저)
  canReset: ds => { const d = docOf(ds); return !!d && d.src === 'app' && ds > TODAY && !d.asg && !d.r0; },   // 11/28 11:31 사고: 오늘(작업 중) 보고서를 되돌림 → 오늘은 아예 안 됨, 앞날만
  // 🪄 이 날 초안을 하비스로 채울 수 있는지 (12/30): 지금 초안 짜는 날 · 앱 원본 · 자동 배정 넣기 전
  //   → null(대상 아님) | { on: 하비스 소식이 살아 있음, dr: 지난번 채움, ch: 지금 맞추면 바뀔 방 {호실: 새 상태}, f }
  fillSt(ds) {
    if (!role || ds !== SV.draftDay()) return null; bdWatch(); xwWatch(ds); xwWatch(addD(ds, -1));
    const d = docOf(ds); if (!d || d.src !== 'app') return { on: DF.boardOk(BD, Date.now()), dr: null, ch: {}, fresh: true };
    if (d.asg || d.r0) return null;
    const rooms = (d.rooms || Object.keys(d.r)).map(String), f = fillPlan(ds, d.r, d.dr, rooms); if (!f) return { on: false, dr: d.dr || null, ch: {} };
    const ch = {}; Object.keys(f.r).forEach(k => { if (String(d.r[k][0] || '') !== f.r[k]) ch[k] = f.r[k]; });
    return { on: true, dr: d.dr || null, ch, f };
  },
  early: (ds, dr) => DF.early(dr, ds),
  // 🌙 메모 · 시설을 미리 적어 초안이 이미 생긴 날도 「초안」 단추를 남김 (12/30 소장님: 「당직」을 미리 적었더니 단추가 사라짐)
  //   아직 하비스로 채운 적 없거나, 0시 전에 채웠는데 이제 그날이 됐을 때. 누르면 fill (메모 · 손으로 표시한 방은 그대로)
  needFill(ds) {
    const d = docOf(ds); if (!role || ds !== SV.draftDay() || !d || d.src !== 'app' || d.asg || d.r0) return false;
    if (d.dr && !(DF.early(d.dr, ds) && ds <= TODAY)) return false;
    bdWatch(); return DF.boardOk(BD, Date.now());
  },
  roomIx: (ds, r) => ((docOf(ds) || {}).rooms || []).map(String).indexOf(String(r)),
  fill(ds) {   // 지금 하비스에 맞추기: 사람이 손댄 방은 그대로, 상태 칸만 바꿈 (메모 유지). 변경 기록 → ⏪ 되돌리기 가능
    const q = SV.fillSt(ds), d = docOf(ds); if (!q || !q.on || !q.f || !d) { window.JBR.toast('하비스 판독 소식이 없어 못 맞췄어요'); return 0; }
    const r = {}, ch = {}; Object.keys(q.ch).forEach(k => { const b = clip(d.r[k]), a = b.slice(); a[0] = q.ch[k]; r[k] = a; ch[k] = { b, a }; });
    const n = Object.keys(ch).length;
    fillMark(ds, Object.keys(q.ch).filter(k => q.ch[k] === '1'));
    save(ds, 'merge', { date: ds, r, dr: drOf(q.f), src: 'app', at: S.SERVER_TIME, by: by() }, { k: 'room', n, ch, dr: 1 });
    window.JBR.toast('🪄 하비스에 맞췄어요. ' + (n ? '방 ' + n + '실 바뀜' : '바뀐 방 없음') + ' (손으로 표시한 방은 그대로)');
    return n;
  },
  newDay(ds, pre, preG) {   // pre = 앞날 미리 표기로 만들 때 화면에서 고친 방들 {호실: [6칸]} (11/28)
    const base = docs.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).find(x => x.rooms && x.rooms.length);
    if (!base) { window.JBR.toast('호실 목록을 찾지 못했어요 — 엑셀 사본이 하루라도 있어야 해요'); return; }
    const r = {}; base.rooms.forEach(k => { r[k] = ['4', '', '', '', 0, 0]; });
    // 🚧 기간 작업(meta/blocks): 그날 걸린 방에 「시설(작업명)」 메모 (11/28 소장님 「둘 다」)
    const bon = blockOn(ds); Object.keys(bon).forEach(k => { if (r[k]) r[k][2] = '시설(' + String(bon[k].name || '작업').slice(0, 20) + ')'; });
    const ron = recOn(ds); Object.keys(ron).forEach(k => { const x = ron[k], a = r[k]; if (!a) return; a[0] = x.clean ? '2' : ''; a[5] = 1; const mm = '🏨 ' + String(x.memo || '장기 투숙').slice(0, 30); if (!a[2]) a[2] = mm; else a[3] = mm; });   // 🏨 장기 투숙
    if (pre) Object.keys(pre).forEach(k => { if (r[k]) r[k] = clip(pre[k]); });
    // 🪄 12/30 소장님: 지금 초안 짜는 날이면 하비스 색 × 전날 정비보고서로 채움 (소식이 없으면 예전처럼 전 객실 4). 미리 표기한 방은 그대로
    const f = ds === SV.draftDay() ? fillPlan(ds, r, null, base.rooms.map(String)) : null;
    if (f) Object.keys(f.r).forEach(k => { if (r[k]) r[k][0] = f.r[k]; });
    const d = { date: ds, src: 'app', file: '', rooms: base.rooms.slice(), r, xl: {}, cards: [], groups: preG || [], at: S.SERVER_TIME, by: by(), made: S.SERVER_TIME };
    if (f) { d.dr = drOf(f); fillMark(ds, Object.keys(f.r).filter(k => f.r[k] === '1')); }
    save(ds, 'set', d, { k: 'new', dr: f ? f.n : null, pre: pre ? Object.keys(pre).length : 0, blk: Object.keys(bon).length, rec: Object.keys(ron).length });
    if (pre) { window.JBR.toast('🗓 ' + +ds.slice(5, 7) + '/' + +ds.slice(8) + ' 초안을 만들고 미리 표기를 저장했어요' + (Object.keys(bon).length ? ' · 🚧 기간 작업 ' + Object.keys(bon).length + '실 시설 메모' : '')); return; }
    if (f) { window.JBR.toast('🪄 ' + +ds.slice(5, 7) + '/' + +ds.slice(8) + ' 초안을 하비스로 채웠어요. 공실 ' + f.n.g + ', 이월 ' + f.n.c + ', 금일 퇴실 ' + f.n.o + ', 퇴실 예정 ' + f.n.e + '실. 이제 연박과 재입만 표시해 주세요'); return; }
    window.JBR.toast((docOf(ds) && docOf(ds).src === 'app' ? '↺ ' : '🌙 ') + +ds.slice(5, 7) + '/' + +ds.slice(8) + ' 초안을 ' + (docOf(ds) && docOf(ds).src === 'app' ? '처음으로 되돌렸어요' : '만들었어요') + ' — 전 객실 4(퇴실 예정). 연박 · 공실 · 재실을 표시한 뒤 위 「🧩 자동 배정」에서 「📋 정비보고서 앱에서 불러오기」');
  },
  rooms(ds, ch) {
    const r = {}; Object.keys(ch).forEach(k => { r[k] = clip(ch[k].a); ch[k] = { b: clip(ch[k].b), a: r[k] }; });
    save(ds, 'merge', { date: ds, r, src: 'app', at: S.SERVER_TIME, by: by() }, { k: 'room', n: Object.keys(ch).length, ch });
  },
  // 👥 인원 추가 · 빼기 (12/9 소장님): 출근 카드 통째 저장 — [{n, u, in, h}] (h = 인계 유닛)
  //   12/19 (소장님): o = {out: 뺀 이름} | {back: 다시 넣은 이름} → 문서 out[] (자동 배정 「불러오기」가 HK 전파에서도 그분을 뺌)
  cards(ds, cs, what, o) {
    const c = cs.map(k => { const o = { n: String(k.n || '').trim().slice(0, 20), u: k.u == null ? '' : k.u, in: !!k.in }; if (k.h != null && k.h !== '') o.h = Number(k.h); return o; }).filter(k => k.n);
    const d = { date: ds, cards: c, src: 'app', at: S.SERVER_TIME, by: by() };
    if (o) { const cur = new Set(((docOf(ds) || {}).out) || []); if (o.out) cur.add(o.out); if (o.back) cur.delete(o.back); d.out = [...cur]; const x = docOf(ds); if (x) x.out = d.out; }
    save(ds, 'merge', d, { k: 'cards', what: String(what || '').slice(0, 80), n: c.length });
  },
  // 🟢 정비 들어감 (12/9 소장님 · 옛 엑셀 카드 「IN」): 메이드 카드 오른쪽 위 점을 누르면 켜고 끄기. 값 = 켠 시각 'HH:MM', 끄면 ''
  cin(ds, n, on) {
    const t = on ? hm(Date.now()) : '';
    save(ds, 'merge', { date: ds, cin: { [n]: t }, src: 'app', at: S.SERVER_TIME, by: by() }, { k: 'cin', who: n, on: !!on });
  },
  groups(ds, gs) {
    const g = gs.map(x => ({ name: x.name || '', time: x.time || '', rooms: (x.rooms || []).join(',') }));
    save(ds, 'merge', { date: ds, groups: g, src: 'app', at: S.SERVER_TIME, by: by() }, { k: 'groups', g });
  },
  // ⚠ 비상: 엑셀로 돌아가기 (11/27) — 앱 원본인 날을 엑셀 사본으로 되돌림 → 오더테이커 PC 정비보고서 연결이 그날 엑셀을 다시 읽어 메이드 휴대폰에 넘김. 앱 기록은 그대로 남음
  awards(m, list) { save('cfg-' + m, 'merge', { awards: list.map(a => ({ id: a.id, k: a.k || '', n: String(a.n || '').trim().slice(0, 20), why: String(a.why || '').slice(0, 80), c: Number(a.c) || 0, u: Number(a.u) || 0, x: Number(a.x) || 0, st: a.st || '당월 지급 대상', from: a.from || '', moved: a.moved || '' })), at: S.SERVER_TIME, by: by() }, { k: 'awards', n: list.length }); },
  // ➖ VOC 차감 (11/29 소장님): 심각한 위생·청결 VOC → 그 메이드 유닛 −1 (그달 한 날짜) → 그 유닛은 교육생처럼 시상 재원
  deduct(m, list) { save('cfg-' + m, 'merge', { deduct: list.map(a => ({ id: a.id, n: String(a.n || '').trim().slice(0, 20), why: String(a.why || '').slice(0, 80), u: Number(a.u) || 0, d: a.d || '', room: a.room || '' })), at: S.SERVER_TIME, by: by() }, { k: 'deduct', n: list.length }); },
  // 📈 초과정비수 보조 인원 직접 고친 값 (1/1 소장님): 날짜별로 합침 (다른 PC에서 고친 날은 안 건드림), null = 자동 값으로
  exsup(m, ch) { const o = {}; Object.keys(ch).forEach(d => { if (/^\d{4}-\d{2}-\d{2}$/.test(d)) o[d] = typeof ch[d] === 'number' ? ch[d] : null; }); if (Object.keys(o).length) save('cfg-' + m, 'merge', { exsup: o, at: S.SERVER_TIME, by: by() }, { k: 'exsup', ch: o }); },
  // 📅 근태현황 (11/29 소장님): 연차 · 교육 등 손으로 넣은 글자 · 직원/외주 구분 (외주 룸메이드의 저장 글자 = '유아이티' 그대로, 화면엔 그루 인사이트) · 입사 · 퇴사일 — 배열로 통째 저장 (지운 것도 사라짐)
  //   12/1 고침: Firestore 는 배열 안 배열을 못 받음 → 줄마다 {n,d,v} 묶음으로 저장 (ktIn 이 화면용 배열로 되돌림). 예전엔 저장이 안 되고 화면에만 남았다가 창을 닫으면 사라졌음
  kt(m, k, what) { const t = v => String(v == null ? '' : v).trim(), d10 = v => (/^\d{4}-\d{2}-\d{2}$/.test(t(v)) ? t(v) : '');
    save('cfg-' + m, 'merge', { kt: { v: 2, mk: (k.mk || []).filter(a => a && t(a[0]) && +a[1] >= 1 && +a[1] <= 31 && t(a[2])).map(a => ({ n: t(a[0]).slice(0, 20), d: +a[1], v: t(a[2]).slice(0, 12) })).slice(0, 2000),
      gb: (k.gb || []).filter(a => a && t(a[0])).map(a => ({ n: t(a[0]).slice(0, 20), g: a[1] === '유아이티' ? '유아이티' : '직원' })).slice(0, 200), io: (k.io || []).filter(a => a && t(a[0])).map(a => ({ n: t(a[0]).slice(0, 20), h: d10(a[1]), q: d10(a[2]) })).slice(0, 200) }, at: S.SERVER_TIME, by: by() }, { k: 'kt', what: String(what || '').slice(0, 80) }); },
  canBack: ds => !!(docOf(ds) && docOf(ds).src === 'app') && !docOf(ds).r0,
  back(ds) { save(ds, 'merge', { src: 'excel', at: S.SERVER_TIME, by: by(), backAt: S.SERVER_TIME }, { k: 'back' }); window.JBR.toast('⚠ ' + ds + ' 엑셀로 돌아갔어요 — 정비보고서 연결 PC가 1~2분 안에 그날 엑셀을 다시 읽어요'); },
  // ⏪ 이 시각으로 되돌리기 (12/4 소장님: 실수로 많은 방을 지웠을 때 「1시간 전으로」) — 변경 기록의 전(b) 값으로
  //   고른 기록 시각(T) 이후에 바뀐 방마다 T 뒤 첫 기록의 「전」 값을 넣음. 되돌린 것도 기록(k:'room', rw:T)이라 다시 되돌릴 수 있음 · 🛟 복구도 이어서 적용
  //   통째로 바뀐 기록(초안·엑셀→앱·복구·엑셀로 돌아감)이 사이에 있으면 안 함. 메이드 휴대폰은 서버 연동이 1~2분 안에 따라감
  async rewind(ds, T) {
    const d = docOf(ds); if (!d || d.src !== 'app') { UI.say('앱 원본인 날만 되돌릴 수 있어요'); return false; }
    const L = (await S.getQuery('jbr/' + ds + '/log', [])).map(x => x.data).filter(x => x && x.at).sort((a, b) => Number(a.at) - Number(b.at));
    const win = L.filter(x => Number(x.at) >= T), big = win.filter(x => ['new', 'take', 'restore', 'back', 'on', 'off'].indexOf(x.k) >= 0);
    if (big.length) { UI.say('이 시각 뒤에 보고서가 통째로 바뀐 기록이 있어 되돌릴 수 없어요 (' + big.map(x => hm(x.at) + ' ' + x.k).join(', ') + ').\n🛟 복구를 써 주세요.'); return false; }
    const want = {};
    // 12/9: 자동 배정 넣기 · 다시 넣기 · 확정 취소 · 노쇼 기록엔 그 직전 격자 전체(snap)가 있음 → 그 기록 「이 전으로」 = 격자 통째로 그때로
    win.forEach(x => { const c = x.ch || {}; Object.keys(c).forEach(k => { if (!(k in want) && Array.isArray(c[k] && c[k].b)) want[k] = clip(c[k].b); });
      const sn = x.snap && typeof x.snap === 'object' ? x.snap : null; if (sn) Object.keys(sn).forEach(k => { if (!(k in want) && Array.isArray(sn[k])) want[k] = clip(sn[k]); }); });
    const cur = d.r || {}, ch = {};
    Object.keys(want).forEach(k => { const b = clip(cur[k] || []); if (JSON.stringify(b) !== JSON.stringify(want[k])) ch[k] = { b, a: want[k] }; });
    const gw = win.some(x => x.k === 'groups'), gPrev = L.filter(x => Number(x.at) < T && x.k === 'groups').pop();
    const n = Object.keys(ch).length;
    if (!n && !(gw && gPrev)) { UI.say(hm(T) + ' 뒤로 바뀐 방이 없어요 (이미 그때와 같아요).'); return false; }
    const named = k => (ch[k].a[1] ? 1 : 0) - (ch[k].b[1] ? 1 : 0), plus = Object.keys(ch).reduce((s, k) => s + named(k), 0);
    if (!(await UI.ask('⏪ ' + ds + ' 을 ' + hm(T) + ' 바로 전으로 되돌릴까요?\n\n· 방 ' + n + '칸이 그때 값으로 돌아가요 (정비자 ' + (plus >= 0 ? '+' : '') + plus + '실)' + (gw && gPrev ? '\n· 단체도 그때 것으로' : '') + '\n· 그 뒤 고친 다른 일(시상·근태 등)은 그대로\n· 메이드 휴대폰엔 1~2분 안에 들어가요\n· 이 되돌리기도 기록에 남아서 다시 되돌릴 수 있어요\n\n' + Object.keys(ch).sort().slice(0, 12).join(', ') + (n > 12 ? ' …' : '')))) return false;
    const r = {}; Object.keys(ch).forEach(k => { r[k] = ch[k].a; });
    const data = { date: ds, r, src: 'app', at: S.SERVER_TIME, by: by() };
    if (gw && gPrev && Array.isArray(gPrev.g)) data.groups = gPrev.g;
    await save(ds, 'merge', data, { k: 'room', n, ch, rw: T });
    if (window.JBR) window.JBR.toast('⏪ ' + hm(T) + ' 전으로 되돌렸어요 — 방 ' + n + '칸');
    return true;
  },
  async showLog(ds) {
    let m = document.getElementById('jlogm');
    if (!m) { m = document.createElement('div'); m.id = 'jlogm'; m.style.cssText = 'position:fixed;inset:0;background:rgba(10,20,40,.35);z-index:90;display:flex;align-items:center;justify-content:center'; document.body.appendChild(m);
      m.addEventListener('click', async e => { if (e.target === m || e.target.closest('[data-jlogx]')) { m.remove(); return; }
        const b = e.target.closest('[data-jrw]'); if (b) { b.disabled = true; try { if (await SV.rewind(m.dataset.ds, Number(b.dataset.jrw))) SV.showLog(m.dataset.ds); else b.disabled = false; } catch (er) { UI.say('되돌리기 실패: ' + (er && er.message || er)); b.disabled = false; } } }); }
    m.dataset.ds = ds;
    const box = h => { m.innerHTML = '<div style="background:#fff;border-radius:12px;width:min(760px,94vw);max-height:84vh;overflow:auto;padding:16px 18px;box-shadow:0 10px 40px rgba(0,0,0,.25)"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b>📜 ' + ds + ' 변경 기록</b><button data-jlogx="1">닫기</button></div>' + h + '</div>'; };
    box('<p class="hint">불러오는 중…</p>');
    try {
      const L = (await S.getQuery('jbr/' + ds + '/log', [])).map(x => x.data).sort((a, b) => (b.at || 0) - (a.at || 0));
      const fmt = c => Object.keys(c).sort().map(k => { const b = c[k].b || [], a = c[k].a || [];
        const d = FLD.map((f, i) => (String(b[i] || '') === String(a[i] || '') ? '' : i >= 4 ? f + (a[i] ? ' ✓' : ' 풀림') : f + ' 「' + esc(b[i] || '') + '」→「' + esc(a[i] || '') + '」')).filter(Boolean);
        return '<b>' + k + '</b> ' + d.join(', '); }).join('<br>');
      const what = x => x.k === 'room' ? (x.rw ? '<b>⏪ ' + hm(x.rw) + ' 전으로 되돌림</b><br>' : x.dr ? '<b>🪄 하비스에 맞춤</b><br>' : '') + fmt(x.ch || {}) : x.k === 'cin' ? (x.on ? '● 정비 들어감 ' : '○ 들어감 표시 끔 ') + esc(x.who || '') : x.k === 'groups' ? '단체 ' + (x.g || []).map(g => esc(g.name) + ' ' + String(g.rooms || '').split(',').filter(Boolean).length + '실').join(' · ') : x.k === 'new' ? (x.dr ? '🪄 초안 만듦 (하비스로 채움: 공실 ' + x.dr.g + ' · 이월 ' + x.dr.c + ' · 금일 퇴실 ' + x.dr.o + ' · 퇴실 예정 ' + x.dr.e + ')' : '🌙 초안 만듦 (전 객실 4)') : x.k === 'awards' ? '🏆 시상 명단 저장 (' + (x.n || 0) + '줄)' : x.k === 'deduct' ? '➖ VOC 차감 저장 (' + (x.n || 0) + '줄)' : x.k === 'kt' ? '📅 근태현황 ' + esc(x.what || '') : x.k === 'restore' ? '🛟 복구 (' + esc(x.file || '') + ' + 기록 ' + (x.n || 0) + '칸 · 정비자 ' + (x.named || 0) + '실)' : x.k === 'take' ? '📥 엑셀 → 앱 원본 (' + esc(x.file || '') + ' · ' + (x.n || 0) + '실)' : x.k === 'back' ? '⚠ 엑셀로 돌아감 (비상)' : x.k === 'unassign' ? '↩ 확정 취소 · ' + (x.n || 0) + '실 지움 · ' + esc(x.why || '') : x.k === 'noshow' ? '🚫 노쇼 ' + esc(x.who || '') + ' → ' + esc(x.got || '') : x.k === 'assign' ? '🧩 자동 배정 → 정비보고서에 넣음 · ' + (x.n || 0) + '실 · 카드 ' + esc(x.cards || '') + '<br>' + fmt(x.ch || {}) : x.k === 'reassign' ? '🔁 자동 배정 다시 넣음 · 바뀐 방 ' + (x.n || 0) + '실' + (x.snap ? ' <small style="color:#6B7A90">(⏪ = 넣기 직전 격자 통째로)</small>' : '') + '<br>' + fmt(x.ch || {}) : x.k === 'send' ? '📱 메이드 휴대폰 ' + (x.again ? '다시 ' : '') + '보냄 · ' + (x.n || 0) + '실 · 카드 ' + esc(x.cards || '') : x.k === 'on' ? '💾 실제 저장 켬' : x.k === 'off' ? '연습 끝냄 (켜기 전 자료로)' : esc(x.k);
      const rw = !!(docOf(ds) && docOf(ds).src === 'app' && role);   // 하우스키퍼도 (현장에서 바로 되돌리게 · 확인 창 있음)
      const t = x => { const d = seoul(Number(x.at || 0)); return hm(x.at) + ':' + ('0' + d.getUTCSeconds()).slice(-2); };
      box(L.length ? '<table style="width:100%;border-collapse:collapse;font-size:13px">' + L.slice(0, 300).map(x => '<tr style="border-top:1px solid #eee;text-align:left"><td style="padding:5px 8px;white-space:nowrap;vertical-align:top;text-align:left">' + t(x) + '</td><td style="padding:5px 8px;white-space:nowrap;vertical-align:top;text-align:left">' + esc(x.by) + '</td><td style="padding:5px 8px;text-align:left">' + what(x) + '</td><td style="padding:5px 4px;vertical-align:top;white-space:nowrap">' + (((x.ch && Object.keys(x.ch).length) || x.snap) && rw ? '<button data-jrw="' + Number(x.at) + '" title="이 기록 바로 전 상태로 되돌리기">⏪ 이 전으로</button>' : '') + '</td></tr>').join('') + '</table>' + (L.length > 300 ? '<p class="hint">최근 300건만 보여요 (전체 ' + L.length + '건)</p>' : '') : '<p class="hint">아직 기록이 없어요</p>');
    } catch (e) { box('<p style="color:#B23A48">기록을 읽지 못했어요: ' + esc(e && e.message || e) + '</p>'); }
  }
};
// 🟣 늦은 퇴실 (11/27): meta/late_{YYYY-MM-DD} = { rooms: { 호실: { at:'13:00', out:bool, outAt(ms), outHm, by } }, at, by }
//   meta 는 로그인한 누구나 읽기 · 관리자 쓰기(규칙 그대로) → 메이드 레포트 앱이 그날 문서를 들어 보라 빛 · 퇴실 알림
//   한 칸씩 merge (rooms.{호실}) — 두 사람이 다른 방을 고쳐도 안 덮음. 빼기는 그 방만 지움(deleteField 대신 null → 화면에서 null 은 없음으로)
const LT = {}, ltSub = {}, ltOk = {};   // ltOk = 서버에서 받은 적 있음 (휴대폰 · PC 보관본만 보고 쓰지 않게)
function ltWatch(ds) {
  if (ltSub[ds] || !role) return; ltSub[ds] = 1;
  unsub.push(S.listenDoc('meta/late_' + ds, (x, m) => { const r = (x && x.rooms) || {}; if (!(m && m.fromCache)) ltOk[ds] = 1; LT[ds] = {}; Object.keys(r).forEach(k => { if (r[k]) LT[ds][k] = r[k]; }); if (window.JBR && window.JBR.redraw) window.JBR.redraw(); }, () => {}));
}
const LATE = {
  map(ds) { ltWatch(ds); return LT[ds] || {}; },
  add(ds, rooms, at) { const r = {}; rooms.forEach(k => { r[k] = { at: at || '', out: false, outAt: 0, outHm: '', by: by(), set: Date.now() }; LT[ds] = LT[ds] || {}; LT[ds][k] = r[k]; });
    track(S.merge('meta/late_' + ds, { date: ds, rooms: r, at: S.SERVER_TIME, by: by() })); if (window.JBR) window.JBR.redraw(); },
  // 🛏 직원 투숙 방(당직 · 하우스유즈, 12/31 401호): 메모를 보고 저절로 올림. out 은 안 적음 (다른 창에서 방금 「퇴실했어요」를 눌렀어도 안 덮게)
  ready: ds => { ltWatch(ds); return !!ltOk[ds]; },
  duty(ds, m) { const r = {}; Object.keys(m).forEach(k => { r[k] = { duty: m[k], at: '', set: Date.now(), by: '정비보고서' }; LT[ds] = LT[ds] || {}; LT[ds][k] = Object.assign({}, LT[ds][k], r[k]); });
    track(S.merge('meta/late_' + ds, { date: ds, rooms: r, at: S.SERVER_TIME, by: by() })); },
  // au = { at, hm } 하비스 자동 (12/24): 시각을 감지 시각으로 → 정비보고서 창이 여러 개여도 같은 값 = 휴대폰이 두 번 안 울림. xa = 처리한 감지 (되돌리면 같은 감지로 다시 안 누름)
  out(ds, k, on, au) { const c = (LT[ds] || {})[k] || {}, e = (XW[ds] || {})[k];
    const l = Object.assign({}, c, { out: !!on, outAt: on ? (au ? au.at : Date.now()) : 0, outHm: on ? (au ? au.hm : hm(Date.now())) : '', outBy: au ? '하비스 자동' : by(), auto: !!(on && au), xa: au ? au.at : (e && e.at) || c.xa || 0 });
    (LT[ds] = LT[ds] || {})[k] = l; track(S.merge('meta/late_' + ds, { date: ds, rooms: { [k]: l }, at: S.SERVER_TIME, by: by() })); if (window.JBR) window.JBR.redraw(); },
  del(ds, k) { if (LT[ds]) delete LT[ds][k]; track(S.merge('meta/late_' + ds, { date: ds, rooms: { [k]: null }, at: S.SERVER_TIME, by: by() })); if (window.JBR) window.JBR.redraw(); }
};
// 🟢 퇴실 감지 (12/17): exitw/{YYYY-MM-DD} = { rooms: { 호실: { hm, at, from } } } — 회사 PC 하비스 인디게이터 판독 프로그램이 씀 (규칙 v53, 읽기 관리자)
//   시험 기간: 정비보고서 값은 안 바꾸고 방 칸에 감지 시각만 작게 (오더테이커가 넣은 「1 퇴실」과 비교용)
// 12/20 소장님: 지금 VC(전체 공실) 실시간 — 판독 PC 가 인디게이터 흰색 칸 수를 exitw/hb.vc 로 (규칙 v57). 숫자가 바뀔 때만 다시 그림
let HB = null, hbSub = false; const hbWatch = () => { if (hbSub) return; hbSub = true; unsub.push(S.listenDoc('exitw/hb', x => { const o = HB ? HB.vc + '|' + HB.ok : ''; HB = x || null; keepVcMax(S, x, '정비보고서'); if ((HB ? HB.vc + '|' + HB.ok : '') !== o && window.JBR && window.JBR.redraw) window.JBR.redraw(); }, () => {})); };
const XW = {}, xwSub = {}, JH = {};   // JH = 하비스 「정비현황」 표 (12/20, exitw/{날}.jh — 판독 PC 가 5분마다)
function xwWatch(ds) {
  if (xwSub[ds] || !role) return; xwSub[ds] = 1;
  unsub.push(S.listenDoc('exitw/' + ds, x => { const r = (x && x.rooms) || {}; XW[ds] = {}; Object.keys(r).forEach(k => { if (r[k]) XW[ds][k] = r[k]; }); JH[ds] = (x && x.jh) || null; if (window.JBR && window.JBR.redraw) window.JBR.redraw(); }, () => {}));
}
// 🧹 「청소중」 (12/27 소장님): 하비스 인디게이터의 흰 빗자루가 켜진 방 → 판독 PC 가 maidpos/now 에 씀 (규칙 v62, 오늘 것 하나만). 방 칸 오른쪽 아래 참고 표시
//   판독 PC 소식이 8분 넘게 끊기거나 오늘이 아니면 안 보임. 방이 바뀔 때만 다시 그림 (3분마다 오는 「살아있음」 으로는 안 그림)
let MK = null, mkSub = false, mkGot = false, mkWas = '';
const mkLive = () => MK && MK.rooms && Math.abs(Date.now() - Number(MK.at || 0)) < 8 * 60e3 ? MK : null;
const mkPaint = () => { const m = mkLive(), k = m ? m.day + JSON.stringify(m.rooms) : ''; if (k === mkWas) return; mkWas = k; if (window.JBR && window.JBR.redraw) window.JBR.redraw(); };
function mkMap(ds) {
  if (!role) return null;
  if (!mkSub) { mkSub = true; unsub.push(S.listenDoc('maidpos/now', x => { MK = x || null; mkGot = true; mkPaint(); }, () => { MK = null; mkGot = true; })); }
  const m = mkLive(); return m && m.day === ds ? m.rooms : null;
}
setInterval(() => { if (mkSub) mkPaint(); }, 30e3);
// 1/1 미정비 입실 판단용: 그날 빗자루 기록 (꺼진 것도, 소식이 묵었어도). undefined = 아직 못 받음, null = 없음
const mkRooms = ds => { if (!role) return undefined; mkMap(ds); return !mkGot ? undefined : MK && MK.day === ds ? MK.rooms || null : null; };
// ☁ 퇴실 감지 서버 처리 상태 meta/exit_srv { mode, runMode, t } (12/24). true = 이 창은 쉼. 아직 못 읽었으면 10초까지 기다렸다 예전대로
let EXS, exT = 0;
function exSrv() {
  if (!role) return false;
  if (!exT) { exT = Date.now(); unsub.push(S.listenDoc('meta/exit_srv', x => { const f = EXS === undefined; EXS = x || null; if (f && window.JBR.redraw) window.JBR.redraw(); }, () => { EXS = null; })); }
  if (EXS === undefined) return Date.now() - exT < 10e3;
  return !!(EXS && EXS.mode === 'live' && EXS.runMode === 'live' && Math.abs(Date.now() - Number(EXS.t || 0)) < 3 * 60e3);
}
// 🪄 초안 자동 채우기 (12/30 소장님): 판독 PC 가 보는 방별 색 exitw_board/now (이름 없음, 규칙 v65) — 초안 날짜를 볼 때만 들음
let BD = null, bdGot = false, bdSub = false, bdWas = '', bdRe = 0;
const bdPaint = () => { const k = BD ? (DF.boardOk(BD, Date.now()) ? 1 : 0) + JSON.stringify(BD.s || {}) : ''; if (k === bdWas) return; bdWas = k; if (window.JBR && window.JBR.redraw) window.JBR.redraw(); };
function bdWatch() { if (bdSub || !role) return; bdSub = true; unsub.push(S.listenDoc('exitw_board/now', x => { BD = x || null; bdGot = true; bdPaint(); }, () => { BD = null; bdGot = true; })); }
setInterval(() => { if (bdSub) bdPaint(); }, 30e3);
// 지금 하비스 색으로 채우면 어떻게 되는지 (저장 안 함). cur = 지금 방 {호실:[6칸]} (없으면 새 초안), dr = 지난번 자동 채움
function fillPlan(ds, cur, dr, rooms) {
  bdWatch(); xwWatch(ds); xwWatch(addD(ds, -1)); ltWatch(addD(ds, -1)); if (!DF.boardOk(BD, Date.now())) return null;
  const y = docOf(addD(ds, -1)) || {}, bon = blockOn(ds), ron = recOn(ds), was = {}; if (dr && dr.v) rooms.forEach((k, i) => { was[k] = dr.v[i]; });
  const xt = XW[ds] || {};
  const yl = LT[addD(ds, -1)] || {}, memo = a => (a ? (a[2] || '') + '\n' + (a[3] || '') : '');
  return DF.fillAll({ duty: k => !!cur && !!DF.dutyOf(memo(cur[k])), dutyY: k => !!DF.dutyOf(memo((y.r || {})[k])) && !(yl[k] && yl[k].duty && yl[k].out), rooms, s: BD.s, at: BD.at, prev: y.r, xt, xy: XW[addD(ds, -1)] || {}, occ: k => was[k] === '4' || (was[k] === '1' && !((dr && dr.chk) || []).some(c => String(c.r) === k)), keep: k => bon[k] || ron[k] ? '-' : cur && DF.touched(cur[k], was[k], xt[k] && xt[k].ap === '1') ? 'x' : '' });
}
// ⚡ 오늘 초안에서 그날 하비스 감지가 있는 방을 「1」로 채웠으면 「자동으로 4 → 1」 표시(ap · pst)를 남김
//   → 하비스가 다시 재실로 바뀌면 실시간 자동 반영(xwAuto · 서버 exitsrv)이 예전처럼 「4」로 되돌릴 수 있음. 초안보다 먼저 씀 (서버가 먼저 보고 「이미 1」로 적지 않게)
function fillMark(ds, L) {
  if (ds !== TODAY || !window.JBR.xwMark) return; const xt = XW[ds] || {}, m = {};
  L.forEach(k => { if (DF.seen(xt[k]) && xt[k].ap !== '1') m[k] = { ap: '1', pst: '4' }; });
  if (Object.keys(m).length) window.JBR.xwMark(ds, m);
}
const drOf = f => ({ at: Date.now(), hb: Number(BD.at) || 0, v: f.v, n: f.n, chk: f.chk.slice(0, 80) });
const XWN = {}, xwnSub = {};
function xwnWatch(ds) {
  if (xwnSub[ds] || !role) return; xwnSub[ds] = 1;
  unsub.push(S.listenDoc('meta/xwn_' + ds, x => { XWN[ds] = (x && x.rooms) || {}; }, () => {}));
}
// 🟠 우선정비 (11/27 15:34): meta/prio_{YYYY-MM-DD} = { date, list: [{ id, name, rooms[], until 'HH:MM', rank, note, at, upd }], at, by }
//   메이드 레포트 앱이 읽어 주황 표시 + 지정 · 시간 바뀜 알림. 목록을 통째로 씀 (몇 줄뿐)
const PRL = {}, prSub = {};
function prWatch(ds) {
  if (prSub[ds] || !role) return; prSub[ds] = 1; PRL[ds] = PRL[ds] || [];
  unsub.push(S.listenDoc('meta/prio_' + ds, x => { PRL[ds] = ((x && x.list) || []).map(p => Object.assign({}, p, { rooms: (p.rooms || []).slice() })); if (window.JBR && window.JBR.redraw) window.JBR.redraw(); }, () => {}));
}
const PRIOS = {
  save(ds, list) { const L = list.map(p => ({ id: p.id || 'p' + Math.random().toString(36).slice(2, 8), name: String(p.name || '우선정비').slice(0, 40), rooms: (p.rooms || []).map(String), until: p.until || '', rank: +p.rank || 1, note: String(p.note || '').slice(0, 60), at: p.at || Date.now(), upd: p.upd || 0 }));
    PRL[ds] = L.map(p => Object.assign({}, p, { rooms: p.rooms.slice() }));
    track(S.set('meta/prio_' + ds, { date: ds, list: L, at: S.SERVER_TIME, by: by() })); if (window.JBR) window.JBR.redraw(); }
};
if (window.JBR) { window.JBR.floorsOf = floorsOf; window.JBR.kp = { from: KP_FROM, base: () => KPB, old: () => KPO, pltOk: kpPltOk, kidsEx: () => { const c = keysOf(), a = c.aKey || DEF_CFG.aKey || {}, n = String(a[18] || a['18'] || '').replace(/\s+/g, ''); return n ? [n] : []; } };   // 12/4 소장님: 키즈 18층 담당(층별 담당표 A키)은 키즈 횟수에서 뺌 — 따로 수당 · 매일 최대 3실
  // ⚠ 12/22: 아래 줄이 위 설명글(//) 뒤에 붙어 꺼져 있었음 → 초안 출근 예정 카드 · 🚧 기간 작업 수 · 🏨 장기 투숙 표시가 안 나옴
  window.JBR.blocks = () => BLK; window.JBR.recOn = recOn; window.JBR.hkDay = ds => hkU(hks, ds);   // 📣 그날 HK 전파 출근 예정 {이름: 유닛} (초안 미리 보기 카드)
  window.JBR.stayBad = stayBad; window.JBR.recur = () => REC;
  window.JBR.mk = mkMap;   // 🧹 청소중 (12/27)
window.JBR.saveStay = async (list, what) => { const b = by(); await S.set('meta/recur', { list, hist: REC_HIST.concat([{ at: Date.now(), by: b, what: String(what).slice(0, 120) }]).slice(-50), at: S.SERVER_TIME, by: b }); REC = list; }; window.JBR.blockOn = blockOn; window.JBR.ktSrc = ktSrc; window.JBR.ktLv = ktLv; window.JBR.ktLvSave = ktLvSave; window.JBR.subSrc = subSrc; window.JBR.subSave = subSave; window.JBR.who = by; window.JBR.otPub = otPub; window.JBR.supSrc = supSrc; window.JBR.sv = SV; window.JBR.late = Object.assign(ds => (role ? LATE.map(ds) : null), LATE); window.JBR.xw = ds => { if (!role) return {}; xwWatch(ds); return XW[ds] || {}; }; window.JBR.exSrv = exSrv; window.JBR.hb = () => { if (!role) return null; hbWatch(); return HB; }; window.JBR.jh = ds => { if (!role) return null; xwWatch(ds); return JH[ds] || null; }; window.JBR.xwMark = (ds, m) => { Object.keys(m).forEach(k => { if (XW[ds] && XW[ds][k]) XW[ds][k] = Object.assign({}, XW[ds][k], m[k]); }); track(S.merge('exitw/' + ds, { rooms: m })); }; window.JBR.prio = Object.assign(ds => { if (!role) return null; prWatch(ds); return PRL[ds]; }, PRIOS);
  // 🟢 하비스 퇴실 → 메이드 알림 (12/17 소장님): meta/xwn_{날} = { date, rooms: { 호실: { hm, at, first } } } — 메이드 레포트 앱이 읽어 그 방 담당 휴대폰만 울림 (규칙 그대로: meta 쓰기 관리자)
  //   지우기 = 그 방 null (다시 재실로 바뀐 방)
  //   12/24: 이월 방은 { carry: true, first: true, at } (hm 없음 → 알림 · 서버 푸시 안 감). map(ds) = 지금 적힌 것 (아직 못 받았으면 null)
  // 12/31 2215호: 이월 카드를 띄우기 전에 지금 하비스 색 확인. undefined = 아직 못 받음, null = 소식 없음 · 묵음, 아니면 { 호실: 색 }
  window.JBR.mkRooms = mkRooms;
  window.JBR.boardNow = () => { if (!role) return undefined; bdWatch(); return !bdGot ? undefined : DF.boardOk(BD, Date.now()) ? BD.s : null; };
  window.JBR.sendChk = async ds => sendWords(await sendCheck(S, ds));
  window.JBR.rawRooms = ds => (docOf(ds) || {}).r || null;   // 그날 저장된 방들 (이월 = 전날 미정비인지 볼 때)
  window.JBR.xwn = { map: ds => { if (!role) return null; xwnWatch(ds); return XWN[ds] || null; }, xwOn: ds => { if (!role) return false; xwWatch(ds); return !!XW[ds]; }, put: (ds, rooms) => track(S.merge('meta/xwn_' + ds, { date: ds, rooms, at: S.SERVER_TIME, by: by() })) }; }
// 🛬 타입별 도착 예정 (12/4 소장님): 오전 오더테이커가 한화 전산 보고 타입별 도착 예정 수를 넣음 → 정비보고서 위 띠에 타입별 부족 수
//   meta/arrive { d:{ 'YYYY-MM-DD': { s:'FAQ:64/4/11,FOR:83/29/10' (도착/공실/지시, 12/5), b:'넣을 때 이미 완료였던 방들', at, by } } } (규칙 meta/* 관리자 쓰기 그대로 · jbr/ 날 문서는 안 건드림 → 서버 연동 영향 없음)
let ARR = {};
if (window.JBR) { window.JBR.arr = ds => ARR[ds] || null; window.JBR.vmax = ds => S.get('meta/vcmax_' + ds);
  window.JBR.arrSave = (ds, s, b, c) => { const v = { s: String(s).slice(0, 600), b: String(b || '').slice(0, 4000), c: String(c || '').slice(0, 600), at: Date.now(), by: by() }; ARR = Object.assign({}, ARR, { [ds]: v }); track(S.merge('meta/arrive', { d: { [ds]: v } })); if (window.JBR.redraw) window.JBR.redraw(); }; }
window.addEventListener('online', () => { off.probeAt = 0; svPaint(); }); window.addEventListener('offline', svPaint);
// ---------- 📴 오프라인 띠 (12/19 소장님 「오프라인 모드로 업무 지속, 복구되면 올라가게」)
//   끊겨도 고친 칸은 이 PC(브라우저 보관함)에 쌓였다가 연결되면 저절로 올라감 — store.js (정비보고서 창 = 자기 보관함, 창 닫았다 열어도 남음)
//   여기서는 ① 끊긴 걸 머리줄 띠로 크게 알림 ② 인터넷 끊김 / 서버(구글) 문제 구분 (깃허브 version.json 이 열리면 인터넷은 정상)
//   ③ 대기 n건 (새로고침 전에 쌓인 건 이 PC 에 숫자만 적어 둠 → 다시 열면 S.waitPending 이 끝날 때까지 대기로 셈) ④ 다 올라가면 초록 「올라감」
function pendN() { return (sv.pend || 0) + off.carry; }
function offNote() { try { const n = sv.pend + off.carry; if (n) localStorage.setItem(OFFK, String(n)); else localStorage.removeItem(OFFK); } catch (e) {} }
function offNow() {   // 지금 서버와 끊겼나
  if (navigator.onLine === false) return true;
  if (meta.fromCache && Date.now() - off.t0 > 8000) return true;   // 처음 열 때 잠깐 보관함 값인 건 빼고
  return !!(pendN() && Date.now() - (sv.since || Date.now()) > 15000);   // 15초 넘게 못 보냄
}
async function offProbe() {
  if (off.probing || Date.now() - off.probeAt < 15000) return; off.probing = true; off.probeAt = Date.now();
  let net = false;
  if (navigator.onLine === false) net = true;
  else { try { const c = new AbortController(), t = setTimeout(() => c.abort(), 5000); const r = await fetch('../version.json?probe=' + Date.now(), { cache: 'no-store', signal: c.signal }); clearTimeout(t); net = !r.ok; } catch (e) { net = true; } }
  off.kind = net ? 'net' : 'srv'; off.probing = false; offPaint();
}
function offPaint() {
  let el = document.getElementById('offBand');
  if (!el) { const h = document.querySelector('header'); if (!h) return; el = document.createElement('div'); el.id = 'offBand'; el.setAttribute('role', 'status'); h.insertBefore(el, document.getElementById('days')); }
  const isOff = offNow(), n = pendN(), memo = S.keep && S.keep.on === false;
  if (isOff) { if (!off.wasOff) { off.wasOff = true; off.kind = navigator.onLine === false ? 'net' : off.kind; off.done = 0; } off.peak = Math.max(off.peak, n); offProbe(); }
  else if (off.wasOff && !n) { off.wasOff = false; off.done = Date.now(); clearTimeout(off.hide); off.hide = setTimeout(offPaint, 60000); }
  let h = '', cls = '';
  if (isOff) {
    cls = off.kind === 'srv' ? 'srv' : 'net';
    const keepTxt = n ? '<b>입력 ' + n + '건이 이 PC에 보관 중</b>이에요' : '지금 입력해도 <b>이 PC에 보관</b>돼요';
    h = off.kind === 'srv'
      ? '<span class="oi">⚠</span><span class="ot"><b>서버(구글)와 연결이 안 돼요</b> · 인터넷은 정상이에요 (핫스팟은 소용없어요) · ' + keepTxt + ' · 복구되면 저절로 올라가요 · 메이드 휴대폰엔 아직 안 보여요 · <b>결산 확정은 복구 뒤에</b></span>'
      : '<span class="oi">⚠</span><span class="ot"><b>인터넷이 끊겼어요</b> · ' + keepTxt + ' · 연결되면 저절로 올라가요 · 메이드 휴대폰엔 아직 안 보여요</span><button type="button" class="ob" data-hotspot="1">📱 휴대폰 핫스팟으로 연결하기 (방법 보기)</button>';
    if (memo) h += '<span class="om">이 창은 임시 보관이에요. 닫거나 새로고침하면 대기분이 사라져요 → 먼저 연 정비보고서 창에서 입력해 주세요</span>';
    else h += '<span class="om">이 창을 닫거나 새로고침해도 보관분은 남아요. 다만 <b>입력은 이 PC 한 대에서만</b> 해 주세요</span>';
  } else if (n && off.carry) {
    cls = 'up'; h = '<span class="oi">⏳</span><span class="ot">지난번에 보관해 둔 입력 ' + n + '건을 올리는 중이에요…</span>';
  } else if (off.done && Date.now() - off.done < 60000) {
    cls = 'ok'; h = '<span class="oi">✅</span><span class="ot"><b>다시 연결됐어요</b> · 보관했던 입력' + (off.peak ? ' ' + off.peak + '건' : '') + '이 서버에 다 올라갔어요 (' + hm(off.done) + ') · 메이드 휴대폰에도 곧 보여요</span><button type="button" class="ob x" data-offx="1" aria-label="닫기">✕</button>';
  } else if (!off.wasOff) off.peak = 0;
  el.className = cls; el.innerHTML = h; el.hidden = !h;
}
function hotspotOpen() {
  if (document.getElementById('hsDlg')) return;
  const d = document.createElement('div'); d.id = 'hsDlg'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
  const st = (n, t, b) => '<div class="hs"><i>' + n + '</i><div><b>' + t + '</b><p>' + b + '</p></div></div>';
  d.innerHTML = '<div class="hsb"><h3>📱 휴대폰 핫스팟으로 이 PC 연결하기 <small>(약 1분)</small></h3>' +
    '<div class="hsc"><div class="hcol"><h4>① 휴대폰에서 핫스팟 켜기</h4>' +
    st('갤럭시', '설정 → 연결 → 모바일 핫스팟 및 테더링 → <u>모바일 핫스팟</u> 켜기', '「모바일 핫스팟」 글자를 누르면 <b>이름</b>과 <b>비밀번호</b>가 보여요') +
    st('아이폰', '설정 → <u>개인용 핫스팟</u> → 「다른 사람의 연결 허용」 켜기', '이름 = 설정 → 일반 → 정보 → 이름 · 비밀번호는 같은 화면에') +
    '</div><div class="hcol"><h4>② PC에서 그 이름 고르기</h4>' +
    st('1', '화면 <u>오른쪽 아래 와이파이 그림</u>(📶) 누르기', '와이파이 그림이 없고 선만 꽂힌 PC면 아래 「선으로 연결」') +
    st('2', '목록에서 <u>휴대폰 이름</u> 고르기 → 연결 → 비밀번호 넣기', '') +
    st('3', '이 띠가 초록 「다시 연결됐어요」로 바뀌면 끝', '보관해 둔 입력이 저절로 올라가요. 누를 단추는 없어요') +
    '<p class="hsn"><b>선으로 연결 (와이파이 없는 PC):</b> 휴대폰 충전선을 PC에 꽂고 → 갤럭시 「모바일 핫스팟 및 테더링 → <u>USB 테더링</u>」 켜기 (아이폰은 개인용 핫스팟 켠 채 꽂으면 저절로)</p>' +
    '</div></div><p class="hsn">💡 정비보고서는 데이터를 아주 조금 써요. 호텔 인터넷이 돌아오면 휴대폰 핫스팟은 꺼 주세요.<br>⚠ 띠에 「서버(구글)와 연결이 안 돼요」라고 나오면 인터넷 문제가 아니라서 핫스팟으로도 안 돼요. 그대로 입력하면 이 PC에 보관돼요.</p>' +
    '<div class="hsf"><button type="button" class="pri" data-hsx="1">닫기</button></div></div>';
  document.body.appendChild(d); const b = d.querySelector('[data-hsx]'); if (b) b.focus();
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-hotspot]')) { hotspotOpen(); return; }
  if (e.target.closest('[data-hsx]') || e.target.id === 'hsDlg') { const d = document.getElementById('hsDlg'); if (d) d.remove(); return; }
  if (e.target.closest('[data-offx]')) { off.done = 0; offPaint(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const d = document.getElementById('hsDlg'); if (d) d.remove(); } });
(() => {   // 지난번(새로고침 · 창 닫기 전)에 못 보낸 게 있었으면: 다 올라갈 때까지 대기로 셈
  let n = 0; try { n = +(localStorage.getItem(OFFK) || 0); } catch (e) {}
  if (!n || !S.waitPending) return;
  off.carry = n; off.peak = n; off.wasOff = true; svPaint();
  S.waitPending().then(() => { off.carry = 0; offNote(); svPaint(); }, () => { off.carry = 0; offNote(); svPaint(); });
})();
setInterval(() => { if (off.wasOff || pendN() || navigator.onLine === false || meta.fromCache) offPaint(); }, 3000);
window.addEventListener('beforeunload', e => { if (sv.pend && !(S.keep && S.keep.on)) { e.preventDefault(); e.returnValue = ''; } });   // 12/19: PC 에 보관하는 창이면 닫아도 남으니 묻지 않음 (오프라인 때 창이 막히지 않게)

// ---------- 로그인
function drawLogin() {
  $('#main').innerHTML = '<div class="box" style="max-width:380px;margin:40px auto"><h3 style="margin:0 0 10px">로그인</h3><div class="btns">' +
    ROLES.map((r, i) => '<button data-jwho="' + i + '"' + (login.who === i ? ' class="pri"' : '') + '>' + r.label + '</button>').join('') + '</div>' +
    '<input id="jpw" class="inp" type="password" autocomplete="current-password" placeholder="비밀번호" style="width:100%;margin-top:10px">' +
    (login.err ? '<p style="color:#B23A48">' + esc(login.err) + '</p>' : '') +
    '<button class="pri" data-jlogin="1" style="margin-top:10px;width:100%"' + (login.busy ? ' disabled' : '') + '>' + (login.busy ? '확인 중…' : '들어가기') + '</button>' +
    '<p class="hint">허브에서 들어오면 같은 로그인으로 바로 열려요.</p></div>';
}
async function doLogin() {
  const pw = ($('#jpw') || {}).value || ''; if (!pw) { login.err = '비밀번호를 적어 주세요.'; drawLogin(); return; }
  login.busy = true; login.err = ''; drawLogin();
  try { await S.signInEmail(ROLES[login.who].email, pw); } catch (e) { login.err = '비밀번호가 맞지 않아요.'; }
  login.busy = false; if (!role) drawLogin();
}
document.addEventListener('click', e => {
  const w = e.target.closest('[data-jwho]'); if (w) { e.stopPropagation(); login.who = +w.dataset.jwho; login.err = ''; drawLogin(); return; }
  if (e.target.closest('[data-jlogin]')) { e.stopPropagation(); doLogin(); return; }
}, true);
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'jpw') { e.stopPropagation(); doLogin(); } }, true);
S.onUser(u => {
  const r = u && !u.anon ? ROLES.find(x => x.uid === u.uid || x.email === u.email) : null;
  if (u && !u.anon && !r) login.err = '지금 로그인된 계정은 정비보고서를 열 수 없어요. 아래에서 다시 들어가 주세요.';
  const was = role; role = r || null; me = (u && u.uid) || '';
  if (role && !was) watch();
  if (!role) { unsub.forEach(f => { try { f(); } catch (e) {} }); unsub = []; drawLogin(); }
});
// 🧰 메모 → 정비보조 작업 (12/15 소장님 「비품교체 객실을 정비보조 앱 작업으로」): 고른 방으로 정비 지원 앱 활동판 작업 acts/A{yymmdd}-n 을 만듦
//   제외 객실 글 = 정비 지원 dirty/act.js 의 compact (활동판이 읽는 방식 그대로) · 규칙: acts 쓰기는 관리자(소장 · 부소장 · 하우스키퍼) — 새 칸 없음
let AXP = null;
const actLib = () => window.actExcl ? Promise.resolve(window.actExcl) : (AXP = AXP || new Promise((res, rej) => {
  const sc = document.createElement('script'); sc.src = new URL('../../dirty/act.js?v=' + VER, import.meta.url).href;
  sc.onload = () => window.actExcl ? res(window.actExcl) : rej(new Error('작업 계산 파일을 못 읽었어요'));
  sc.onerror = () => { AXP = null; rej(new Error('작업 계산 파일을 못 읽었어요 — 인터넷 연결을 확인해 주세요')); }; document.head.appendChild(sc); }));
async function actMake(ds, rooms, name, memo) {
  if (!role) throw new Error('로그인이 필요해요');
  const X = await actLib(), want = new Set((rooms || []).map(String).filter(r => X.rooms.includes(r)));
  if (!want.size) throw new Error('작업할 방이 없어요');
  name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 40); if (!name) throw new Error('작업 이름을 적어 주세요');
  const all = X.roomsX || X.rooms;   // 12/22 덤 칸(410 = 4층 엘베홀)도 제외에 넣어야 함 — 빼먹으면 '+410' 이 붙어 활동판이 한 곳 더 셈 (30실 → 31실)
  const exclText = X.compact(all.filter(r => !want.has(r)));
  if (exclText.length > 3000 || X.bad(exclText).length) throw new Error('제외 객실 글을 만들지 못했어요');
  const back = new Set(all.filter(r => !X.parse(exclText).includes(r)));
  if (back.size !== want.size || [...want].some(r => !back.has(r))) throw new Error('방 목록 확인이 맞지 않아요 — 다시 해 주세요');
  const acts = await S.getQuery('acts', []);
  const same = acts.find(a => a.data && a.data.status === '진행' && a.data.name === name);
  if (same) throw new Error('「' + name + '」 작업이 이미 진행 중이에요 (' + same.id + ') — 이름을 바꿔 주세요');
  const base = 'A' + TODAY.slice(2).replace(/-/g, ''); let k = 1; while (acts.some(a => a.id === base + '-' + k)) k++;
  const id = base + '-' + k;
  await S.set('acts/' + id, { name, color: '민트', start: ds, due: ds, exclText, memo: String(memo || '').replace(/\s+/g, ' ').trim().slice(0, 100), items: [], doneName: '', status: '진행', made: new Date(), ended: null, at: S.SERVER_TIME, uid: me });
  return { id, n: want.size };
}
async function actOpen() { const L = await S.getQuery('acts', []); return L.filter(a => a.data && a.data.status === '진행' && String(a.id).indexOf('CHECK-') !== 0).map(a => ({ id: a.id, name: a.data.name || '' })); }
if (window.JBR) { window.JBR.actMake = actMake; window.JBR.actOpen = actOpen; }
window.__jbr = { ver: VER, toP, SV, sv, schedRoster, hks: () => hks, role: () => role };
// 📝 유니에스 일일업무보고 (12/4 소장님): 허브 📱 현장관리 → ./jbr/?view=unies — 같은 로그인 · 같은 자료로 보고서 한 장만 (unies.js)
if (new URLSearchParams(location.search).get('view') === 'unies') import('./unies.js?v=' + VER).then(m => m.start({ ver: VER, by })).catch(e => { console.warn(e); UI.say('보고서 화면을 열지 못했어요. 새로 고침 후 다시 해 주세요.'); });
// 📊 주간회의 보고 (12/6 소장님): 허브 → ./jbr/?view=week — 목요일 작성 · 금요일 TV 발표 (week.js)
if (new URLSearchParams(location.search).get('view') === 'week') import('./week.js?v=' + VER).then(m => m.start({ ver: VER, by })).catch(e => { console.warn(e); UI.say('주간회의 화면을 열지 못했어요. 새로 고침 후 다시 열어 주세요.'); });
// 12/4 소장님 문구: 저장 중에 나가려 하면 구체적으로. (크롬 탭 ✕ · 새로 고침은 브라우저가 정한 문구만 나와서 못 바꿈 → 이 화면의 ‹ 허브 · ✕ 창 닫기 단추만)
function leaveOk(q) {
  if (!sv.pend) return true;
  return confirm('⏳ 지금 저장 중이에요 (' + sv.pend + '건 남음)\n\n지금 나가면 방금 고친 내용 일부가 저장되지 않을 수 있어요.\n저장 안 된 칸은 메이드 휴대폰에도 들어가지 않아요.\n' + (navigator.onLine === false ? '\n※ 지금 인터넷이 끊겨 있어요. 이 창을 닫지 말고 연결될 때까지 기다려 주세요.\n' : '') + '\n화면 위쪽에 「✅ 모두 저장됨」이 보인 뒤 나가 주세요 (보통 1~2초).\n\n그래도 지금 ' + q + '?');
}
{ const hb0 = document.getElementById('hubBtn'); if (hb0 && window.name !== 'jbr_window') hb0.addEventListener('click', e => { if (!leaveOk('나갈까요')) { e.preventDefault(); e.stopPropagation(); } }, true); }
// 🪟 따로 창 (11/27): 허브에서 새 창으로 열렸으면 「‹ 허브」 대신 「✕ 창 닫기」 — 이 창에선 다른 메뉴로 못 넘어가게
if (window.name === 'jbr_window') {
  const hb = document.getElementById('hubBtn');
  if (hb) { hb.textContent = '✕ 창 닫기'; hb.title = '허브는 원래 창에 그대로 있어요'; hb.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if (!leaveOk('닫을까요')) return; try { if (window.opener && !window.opener.closed) window.opener.focus(); } catch (er) {} window.close(); }, true); }
  document.title = '📋 정비보고서';
}
// 🔄 쉬는 순간 자동 새로고침 — 연습으로 고친 날이 있으면 안 바꿈
// 🕛 자정 넘김 (12/5): 날만 바뀌면 그 자리에서 다시 그림 · 달이 바뀌면(실시간으로 읽는 범위 · 결산 설정 달) 만지지 않는 순간 새로 고침
let monReload = false;
const rlSafe = () => !sv.pend && !(window.JBR && window.JBR.edited()) && !(window.UNIES && window.UNIES.editing()) && !/읽는 중/.test(fill) && !document.querySelector('input:focus,textarea:focus,select:focus');
window.addEventListener('jbr-newday', e => { const o = e.detail.old; TODAY = e.detail.t; if (o.slice(0, 7) !== TODAY.slice(0, 7)) monReload = true; if (docs.length) push(); });
setInterval(() => { if (monReload && rlSafe()) location.reload(); }, 20e3);
// 12/9: 겹창(🚧 기간 작업 · 🧩 자동 배정 · 📱 보내기 · 📦 미정비 고르기)이 열려 있으면 새로 고치지 않음 — 겹창 안 클릭은 이 창의 「만짐」으로 안 잡혀 2분 뒤 '쉬는 중'으로 보고 창을 닫아 버렸음
const KK = setupKK(document.getElementById('kkBtn'), S);   // 💬 카톡 신고 정리창
if (window.AutoReload) window.AutoReload.start({ key: 'jbr', url: '../version.json', safe: () => !KK.busy() && !document.getElementById('asgx') && !document.getElementById('arrShare') && !document.getElementById('cpbar') && !sv.pend && !(window.JBR && window.JBR.edited()) && !(window.UNIES && window.UNIES.editing()) && !/읽는 중/.test(fill) });
