// hub/jbr/week.js — 📊 주간회의 보고 (2026-12-06 소장님) · 허브 → ./jbr/?view=week
//   매주 목요일 작성 · 금요일 총지배인실 TV 발표. 정비보고서 화면과 같은 로그인 · 같은 자료 · 같은 계산(JBR.calc)을 씀
//   기간: 보고일 F(금) 기준 금주 = F-7(금) ~ F-1(목). Shift Log · 스마트오더는 목~수(F-8 ~ F-2, 목요일 작성 때 다 끝난 마지막 7일 — 다른 프로젝트에서 정한 기준 그대로)
//   자동: 정비 실적 = 정비보고서 총 정비수(금일 정비수 + 로얄 × 2, PLT 는 사람 수만큼 — 정비보조 방도 그대로 셈, 12/6 소장님) · 근무 = 정비 인원
//         총원 = 룸메이드 스케줄 HK 전파 사본 명단(퇴사 · 교육생 자리 뺌) · 휴무 = 총원 − 근무 · 정비보조 = 정비 지원 앱 출근 인원(supAttDays)
//         진도율 = 정비 지원 객실 활동판(acts · marks) · 이번 주 = 그 주 체크된 방
//   반자동: 파트별 업무(금주 = 지난주 「차주」가 저절로, 항목마다 완료 · 차주 계속 · 일부 · 빼기) · 핵심 요약(뒤쪽, 12/6 소장님) · 사진
//   보고서 = 16:9 슬라이드(1280×720, 리디자인 디자인 규칙: 남색 0B2A4A · 금색 B8894A · 청록 145C72 · 맑은 고딕) → 발표 화면 · PDF(인쇄 → PDF로 저장)
//   저장: wk/{F} = 그 주 문서 하나 · wk_img/{id} = 사진 한 장(긴 변 1600px JPEG, 원본 비율) · meta/wk_kw = Shift Log 분류 단어 추가 (규칙 v38)
import * as S from '../../rm/app/store.js';
let SL = null;   // 📊 슬라이드 모양 (weekslides.js — 기존 PPT 수치 그대로, 12/6)
import('./weekslides.js' + new URL(import.meta.url).search).then(m => { SL = m; const st = document.createElement('style'); st.textContent = m.CSS; document.head.appendChild(st); if (window.WEEK) window.WEEK.redraw(); }).catch(e => console.warn(e));
let SM = null;   // ✨ 핵심 요약 「요약하기」 (12/10, weeksum.js)
import('./weeksum.js' + new URL(import.meta.url).search).then(m => { SM = m; }).catch(e => console.warn(e));
let CK = null;   // ✍ 글 점검 · Claude 검수용 글 (12/6, weekcheck.js) — 이 파일과 같은 ?v= 로 불러서 새 버전이 바로 들어가게
import('./weekcheck.js' + new URL(import.meta.url).search).then(m => { CK = m; }).catch(e => console.warn(e));

const $ = s => document.querySelector(s);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const seoul = (t = Date.now()) => new Date(t + 9 * 3600e3);
let TODAY = seoul().toISOString().slice(0, 10);
const addD = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const dow = d => new Date(d + 'T00:00:00Z').getUTCDay();
const md = d => +d.slice(5, 7) + '/' + +d.slice(8);
const mdw = d => md(d) + '(' + WD[dow(d)] + ')';
const monOf = d => addD(d, -((dow(d) + 6) % 7));
const nextFri = d => addD(d, (5 - dow(d) + 7) % 7);
const f1 = v => (v == null || !isFinite(v) ? '–' : (Math.round(v * 10) / 10).toFixed(1));
const f2 = v => (v == null || !isFinite(v) ? '–' : (Math.round(v * 100) / 100).toFixed(2));
const n0 = v => (v == null || !isFinite(v) ? '–' : Math.round(v).toLocaleString('ko-KR'));
const uid = () => Math.random().toString(36).slice(2, 9);
const clone = o => JSON.parse(JSON.stringify(o));

// 「N월 N주차」: 그 주(금 시작)의 금요일이 든 달, 그 달 1일이 든 주(월요일 시작)를 1주차로 — 11/13 → 11월 3주차 · 11/27 → 11월 5주차 · 12/4 → 12월 1주차
function wkLabel(fri) {
  const m = fri.slice(0, 7), first = monOf(m + '-01');
  return +m.slice(5) + '월 ' + (Math.round((Date.parse(monOf(fri)) - Date.parse(first)) / 6048e5) + 1) + '주차';
}
const PARTS = [['hk', 'HK', '하우스키핑'], ['rm', 'RM', '룸메이드'], ['pa', '미화', '미화'], ['sn', '사우나', '사우나']];
const PART_NM = Object.fromEntries(PARTS.map(p => [p[0], p[2]]));

// 12/4 보고서의 「차주」 칸 (원본 PPT 표 그대로, 12/6 소장님 지적으로 빠진 줄 채움) — 첫 주(12/11 보고)의 금주로 들어감. 그 뒤로는 앱에 저장된 지난주 차주가 이어짐
const FIRST_F = '2026-12-11';
const FIRST_PREV = { n: 1656, work: 190, avg: 236.6 };   // 12/4 보고(11/27~12/3) 7일 합계 · 근무 합 (인수인계: 일평균 236.6 · 인당 8.72) — 전주 대비 분모
const it = (t, sub, fix, topic) => Object.assign({ id: uid(), t, sub: sub || [], fix: !!fix, st: '', memo: '' }, topic ? { topic } : {});   // topic = 보고서 표의 「업무 · 주제」 칸 (12/6 PPT 그대로)
function seedFirst() {
  return {
    hk: [
      Object.assign(it('', ['고객 요청 오더 처리 / 객실 대여 물품 회수', '오염·훼손 린넨, VIP·특화 린넨 별도 수거', '린넨 수거 : 월·금(고층부), 수·일(저층부)', '일일 로테이션 창고 및 일상관리(야간조)'], 1, '공통 업무'), { memo: '로테이션 기반 린넨 회수 체계 상시 운영' }),
      it('12월 1주차 객실 인스펙션 활동', ['신규 룸메이드 정비 객실 전수 인스펙션', '정비 눈높이 고도화 (피드백 및 정비 기준 지속 안내)'], 1, '인스펙션'),
      it('창고 2차 정리정돈 (12월 6일까지 완료 목표)', [], 0, '활동'),
      it('객실 식탁 노후도 조사 (2차)', ['노후 수준 재선별 (훼손 범위 70% 이상 = 훼손도 높음)'], 0, '활동'),
      it('주방 수전 백화 제거 (SR100 약품 양생)', [], 0, '활동'),
      it('전 객실 에어컨 필터 청소 (재가동 전까지 상태 유지)', [], 0, '활동'),
      it('뮤직룸 갈색 소파 클리닝·코팅 (월 1회 정기 관리)', [], 0, '활동'),
      it('유실물 관리 강화', ['선제 처리 대상 확대 (브랜드 의류·외투 등)', '매주 화·금 선제적 유실물 처리 (정기 관리)'], 0, '프로세스 강화')],
    rm: [
      it('12월 1주차 테마정비', ['싱크대 배관 오염 제거 (락스) / 배수구 트렌치 물때 세척', '(신규) 천장 풀자국 제거'], 1, '테마 정비'),
      it('비데 분리 및 세척 활동 (12월)', [], 0, '활동'),
      it('룸메이드 사전 고충 청취제 시행', ['룸메이드 고충 개선 (12월 10일까지)'], 0, '활동'),
      it('외주(외국인) 정비보조 계약 종료', ['11월 30일부 전원 계약 종료', '12월 1일 이후 전원 내국인으로 전환'], 0, '운영'),
      it('룸메이드 세미나', ['겨울 성수기 대비 객실 관리 구역 안내', '시즌성 머리카락(정전기)·먼지 관리', '롤테이프 침구류 사용 영상 전파'], 0, '세미나'),
      it('동절기 룸메이드 스트레칭 강화', ['정례회의 시 상시 진행'], 1, '점검'),
      it('룸메이드 코칭 점검', ['객실 입장 프로세스 / 1분 자가 인스펙션', '룸메이드 청소 시연 및 공정 점검'], 1, '코칭 점검')],
    pa: [
      it('업무사항', ['배수로 정비', '비상계단 및 상부 창틀 방충망 정비', '공용화장실 칸막이 벽면 얼룩·먼지 제거', '고객·직원 엘리베이터 레일 틈새 이물질 제거', '32층 화장실 / 2층 블루시걸 화장실 바닥 돌돌이 작업', '3층 채광창 유리 세정'], 0),
      it('복도 정비', ['객실 복도 25층~21층 샴푸', '고객 엘리베이터 홀 배연창 정비', '고객 엘리베이터 홀 벽면 얼룩 제거', '카펫 부분 샴푸'], 0)],
    sn: [
      it('파우더 룸', ['선풍기 분리 및 날개 세척', '파우더룸 하부장 내부 먼지·머리카락 제거', '사우나 화장실 벽면 곰팡이 제거', '시스템 에어컨 필터 정비'], 0),
      it('탕', ['입식·좌식 샤워대 칸막이면 세정', '샤워기 헤드·호스 물때 제거', '침탕 벽면 물때 제거', '좌식 의자·바가지 락스 세정'], 0),
      it('기타', ['신규 캐셔 업무 모니터링 (지속)'], 0)]
  };
}
// 차주로 넘길 때 글자 바꾸기: 「11월 5주차」 → 차주 주차, 「(11월)」 · 「(11월, 완료)」 → 차주 달
function bump(t, fri) {
  const L = wkLabel(fri), mo = +fri.slice(5, 7);
  return String(t).replace(/\d{1,2}월\s?\d주차/, L).replace(/\((\d{1,2})월(?:,\s*[^)]*)?\)/, '(' + mo + '월)');
}
const fromPrev = (it2, fri) => Object.assign(clone(it2), { id: uid(), src: it2.id, st: '', memo: '', t: bump(it2.t, fri), sub: (it2.sub || []).map(s => bump(s, fri)) });

// ---------- 상태
let ctx = null, F = nextFri(TODAY), tab = 'prep', part = 'hk', doc = null, prevDoc = undefined, loaded = '', saveT = null, saving = 0, msg = '', dirty = false;
let JST = null, ACTS = null, SUP = {}, SLX = {}, KW = [], IMG = {}, present = null;
// 사진은 저장된 글자(data:)를 한 번만 그림 파일(blob)로 바꿔 짧은 주소로 씀 → 화면을 다시 그려도 사진을 다시 풀지 않음
const IMGU = {};
function imgUrl(id) {
  const x = IMG[id]; if (!x || !x.d) return '';
  const c = IMGU[id]; if (c && c[0] === x.d) return c[1] || '';
  IMGU[id] = [x.d, ''];   // 바꾸는 동안은 빈칸 → 바뀌면 한 번 다시 그림 (글자 풀기는 브라우저가 따로 해서 화면이 안 멈춤)
  fetch(x.d).then(r => r.blob()).then(b => { if (IMG[id] === x) { IMGU[id] = [x.d, URL.createObjectURL(b)]; redraw(); } }).catch(() => { IMGU[id] = [x.d, x.d]; redraw(); });
  return '';
}

export function start(c) {
  ctx = c; window.WEEK = { redraw: extDraw };
  document.body.classList.add('wk-on');
  JST = document.head.querySelector('style');   // 정비보고서 화면 글꼴 · 칸 모양(.c · .b1 · .bar …) — 이름이 겹쳐 보고서 모양을 깨므로, 주간회의 화면이 떠 있는 동안만 끔
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'wk'; el.hidden = true; document.body.appendChild(el);
  document.title = '📊 주간회의 보고';
  el.addEventListener('click', onClick);
  el.addEventListener('input', onInput);
  el.addEventListener('wheel', onScrollish, { passive: true }); el.addEventListener('touchmove', onScrollish, { passive: true });   // 손으로 굴리는 동안만 (끌어 옮기기 · 자동 스크롤은 빼고)
  el.addEventListener('change', onChange);
  dgInit(el);
  document.addEventListener('keydown', onKey);
  window.addEventListener('focus', () => { if (tab === 'view' || present != null) actsFresh(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && (tab === 'view' || present != null)) actsFresh(); });
  window.addEventListener('beforeprint', () => { const r = document.getElementById('wkPrint'); if (r) r.innerHTML = fitted(); });
  S.listenDoc('meta/wk_kw', x => { KW = (x && Array.isArray(x.list)) ? x.list : []; }, () => {});
  redraw();
}
window.addEventListener('jbr-newday', e => { TODAY = e.detail.t; if (ctx) redraw(); });

function load() {
  if (loaded === F) return; loaded = F; doc = null; prevDoc = undefined; ACTS = null; IMG = {}; BOARD = {};
  const f = F;
  Promise.all([S.get('wk/' + f).catch(() => null), S.get('wk/' + addD(f, -7)).catch(() => null)]).then(([d, p]) => {
    if (f !== F) return;
    prevDoc = p || null;
    doc = d ? wkFix(seedFix(unpack(d))) : init(p);
    if (!d) dirty = true;   // 새 주: 처음 한 번 저장
    redraw(); loadActs(); loadSup(); loadImgs();
  });
}
// Shift Log · 스마트오더 집계는 표(시간 × 날짜) · 순위 쌍이라 배열 안 배열 → Firestore 가 못 받음. 글자(JSON)로 저장하고 읽을 때 풀기
function unpack(d) { ['sl', 'so'].forEach(k => { if (typeof d[k] === 'string') { try { d[k] = JSON.parse(d[k]); } catch (e) { d[k] = null; } } }); return d; }
// 12/6 소장님: 첫 주 금주에 12/4 「차주」 줄이 일부 빠져 있었음(미화 업무사항 · HK 활동 등) → 이미 저장된 12/11 문서에도 빠진 항목 · 줄만 한 번 채움 (sum.seed = 2 표시, 지운 항목은 다시 안 넣음)
function seedFix(d) {
  if (d.F !== FIRST_F) return d;
  const lv = (d.sum && d.sum.seed) || 0; if (lv >= 3) return d;
  const S0 = seedFirst(), key = x => strip(x.t) || '#' + (x.topic || ''); d.cur = d.cur || {}; d.next = d.next || {};
  PARTS.forEach(([k]) => { const L = d.cur[k] = d.cur[k] || [];
    L.forEach(y => { if (!y.topic && strip(y.t) === '공통업무') { y.topic = '공통 업무'; y.t = ''; } });   // v3 (12/6 PPT 모양): 「공통 업무」는 표의 업무 칸으로
    S0[k].forEach(x => { const y = L.find(z => key(z) === key(x));
      if (y) { if (!y.topic && x.topic) y.topic = x.topic;
        if (lv < 2) { const have = new Set(y.sub || []); y.sub = (y.sub || []).concat(x.sub.filter(t => !have.has(t) && !String(t).split(' / ').every(q => have.has(q.trim())))); if (!y.memo && x.memo) y.memo = x.memo; } }
      else if (lv < 2) L.push(Object.assign(x, { src: x.id })); });
    (d.next[k] = d.next[k] || []).forEach(n => { if (n.topic) return; const c = L.find(z => z.id === n.src); if (c && c.topic) { n.topic = c.topic; if (c.topic === '공통 업무' && strip(n.t) === '공통업무') n.t = ''; } });
  });
  d.sum = Object.assign({ good: [], risk: [], next: [] }, d.sum || {}, { seed: 3 }); dirty = true; setTimeout(save, 500);
  return d;
}
// 12/10 소장님: 「N월 N주차 …」 항목(룸메이드 테마정비 · 하우스 인스펙션 등)은 저절로 「매주」 — 차주 칸에 다음 주차로 따라옴
//   새 주는 init 에서, 이미 저장된 주는 한 번만(sum.wk1 표시) 고침 → 그 뒤 소장님이 「매주」를 끄면 그대로 둠
const weekly = x => /\d{1,2}월\s?\d주차/.test(String((x && x.t) || ''));
function wkFix(d) {
  if (!d || (d.sum && d.sum.wk1)) return d;
  d.cur = d.cur || {}; d.next = d.next || {};
  PARTS.forEach(([k]) => { const N = d.next[k] = d.next[k] || [];
    (d.cur[k] || []).forEach(x => { if (!weekly(x) || x.fix) return; x.fix = true;
      if (!N.some(n => n.src === x.id || (weekly(n) && n.topic === x.topic && strip(n.t).replace(/\d+월\d주차/, '') === strip(x.t).replace(/\d+월\d주차/, '')))) N.push(fromPrev(x, d.F || F)); }); });
  d.sum = Object.assign({}, d.sum || {}, { wk1: 1 }); dirty = true; setTimeout(save, 600);
  return d;
}
function init(p) {
  const cur = {}, next = {};
  const base = p && p.next ? p.next : (F === FIRST_F ? seedFirst() : {});
  PARTS.forEach(([k]) => {
    cur[k] = (base[k] || []).map(x => Object.assign(clone(x), { id: x.src && p ? uid() : (x.id || uid()), src: x.id || '', st: '', memo: '' }));
    cur[k].forEach(x => { if (weekly(x)) x.fix = true; });
    next[k] = cur[k].filter(x => x.fix).map(x => fromPrev(x, F));
  });
  return { F, cur, next, note: '', sum: Object.assign({ good: [], risk: [], next: [], seed: 3, wk1: 1 }, p && p.sum && Array.isArray(p.sum.order) ? { order: p.sum.order.slice() } : {}), sl: null, so: null, photos: [], actOff: [], boardOff: [] };
}
function touch() { dirty = true; clearTimeout(saveT); saveT = setTimeout(save, 1200); tagSave(); }
async function save() {
  if (!doc || !dirty) return; dirty = false; saving++; tagSave();
  const W = week(); const out = Object.assign(clone(doc), { sl: doc.sl ? JSON.stringify(doc.sl) : null, so: doc.so ? JSON.stringify(doc.so) : null, F, fin: W.ok ? { n: W.sumN, work: W.sumW, avg: W.avgN } : (doc.fin || null), at: Date.now(), by: (ctx.by && ctx.by()) || '' });
  try { await Promise.race([S.set('wk/' + F, out), new Promise((_, no) => setTimeout(() => no(new Error('시간 초과')), 10000))]); msg = ''; }
  catch (e) { dirty = true; msg = '저장하지 못했어요 — 인터넷 연결을 확인해 주세요 (' + ((e && (e.code || e.message)) || e) + ')'; }
  saving--; tagSave(); if (msg) redraw();
}
function tagSave() { const t = document.getElementById('wkSave'); if (t) t.textContent = saving ? '저장 중…' : dirty ? '고친 내용 저장 대기' : '저장됨'; }

// ---------- 자동 숫자
function rmTotal(ds) {
  const L = ((window.__jbr && window.__jbr.hks && window.__jbr.hks()) || []).filter(x => x && x.date && x.date <= ds && Array.isArray(x.all) && x.all.length).sort((a, b) => (a.date < b.date ? 1 : -1));
  return L.length ? L[0].all.filter(x => x && x.n && !x.out && !/교육생/.test(x.n)).length : null;
}
function dayNum(ds) {
  const P = window.JBR && window.JBR.data && window.JBR.data(); if (!P || !P.days) return null;
  const x = P.days[ds]; if (!x || x.virtual || ds > TODAY) return null;
  try { const c = window.JBR.calc(ds); if (!c.asg) return null; return { n: c.fam + c.roy * 2, work: c.ppl }; } catch (e) { return null; }
}
function loadSup() {
  const ms = [...new Set(days(F).map(d => d.slice(0, 7)))];
  ms.forEach(m => { if (SUP[m] || !(window.JBR && window.JBR.supSrc)) return; SUP[m] = { busy: true }; window.JBR.supSrc(m).then(r => { SUP[m] = r || { ok: false }; redraw(); }); });
}
function supOf(ds) { const r = SUP[ds.slice(0, 7)]; if (!r || !r.ok) return null; const i = r.cal.indexOf(ds); return i < 0 ? null : r.dayN[i]; }
const days = f => Array.from({ length: 7 }, (_, i) => addD(f, i - 7));
function week(f = F) {
  // 자동 숫자(a) 위에 소장님이 고친 숫자(doc.ov[날짜]) — 고친 칸만 바뀌고, 비우면 다시 자동 (12/6 소장님 「그대로도 가능 / 수정도 가능」)
  const ovAll = (f === F && doc && doc.ov) || {};
  const R = days(f).map(d => {
    const j = dayNum(d), a = { n: j ? j.n : null, work: j ? j.work : null, tot: j ? rmTotal(d) : null, sup: j ? supOf(d) : null }, o = ovAll[d] || {}, v = k => (o[k] != null && o[k] !== '' ? +o[k] : a[k]);
    const n = v('n'), work = v('work'), tot = v('tot'), sup = v('sup'), has = n != null;
    return { d, a, o, n, work: has ? work : null, tot: has ? tot : null, off: has && tot != null && work != null ? tot - work : null, sup: has ? sup : null };
  });
  const H = R.filter(r => r.n != null), sum = k => H.reduce((a, r) => a + (r[k] || 0), 0), avg = k => { const L = H.map(r => r[k]).filter(v => v != null); return L.length ? L.reduce((a, b) => a + b, 0) / L.length : null; };
  const sumN = sum('n'), sumW = sum('work');
  return { R, ok: H.length === 7, have: H.length, sumN, sumW, avgN: H.length ? sumN / H.length : null, per: sumW ? sumN / sumW : null, avgW: avg('work'), avgOff: avg('off'), avgTot: avg('tot'), avgSup: avg('sup') };
}
function prevWeek() {
  if (prevDoc && prevDoc.fin && prevDoc.fin.n) return prevDoc.fin;
  if (F === FIRST_F) return FIRST_PREV;
  const W = week(addD(F, -7)); return W.ok ? { n: W.sumN, work: W.sumW, avg: W.avgN } : null;
}

// ---------- 진도율 (정비 지원 객실 활동판)
let exP = null;
function actExcl() {
  if (window.actExcl) return Promise.resolve(window.actExcl);
  if (!exP) exP = new Promise(res => { const sc = document.createElement('script'); sc.src = '../../dirty/act.js'; sc.onload = () => res(window.actExcl || null); sc.onerror = () => { exP = null; res(null); }; document.head.appendChild(sc); });
  return exP;
}
// 12/10 소장님 「비데 세척 활동판 80% 인데 주간회의는 25%」: 화면을 연 뒤 활동판에 들어온 체크(12/8 관리자 대신 227실)가 안 보였음
//   → 보고서 보기로 갈 때 · 창으로 돌아올 때 1분 지났으면 활동 진도를 다시 읽음
let actsAt = 0;
function actsFresh() { if (Date.now() - actsAt > 60000 && ACTS) loadActs(); }
async function loadActs() {
  const f = F; actsAt = Date.now();
  try {
    const [L, ex] = await Promise.all([S.getQuery('acts', [['status', '==', '진행']]), actExcl()]);
    const P = window.JBR.data(), rooms = (P && P.rooms) || [];
    const t0 = Date.parse(addD(f, -7) + 'T00:00:00+09:00'), t1 = Date.parse(f + 'T00:00:00+09:00');
    const out = await Promise.all(L.filter(a => String(a.id).indexOf('CHECK-') !== 0).map(async a => {
      const x = a.data || {}, marks = await S.getQuery('acts/' + a.id + '/marks', []).catch(() => []);
      // 12/27 대상 칸은 활동판과 같게: 객실 활동 = 객실만(4층 엘베홀 410 은 일부러 넣은 활동만), 복도 구역 활동 = 층마다 8호 앞 · 엘베홀 · 12호 앞
      const co = !!ex && x.kind === '복도', off = new Set(ex ? ex.parse(x.exclText || '', x.kind).map(String) : []), xtra = ex ? ex.extra.map(String) : [];
      const all = co ? ex.corr.map(String) : rooms.map(String).filter(r => !xtra.includes(r)).concat(xtra.filter(r => !off.has(r)));
      const tg = all.filter(r => !off.has(r)), has = new Set(tg);
      const M = {}; let wk = 0;
      marks.forEach(m => { const d = m.data || {}; if (d.s !== '완료' && d.s !== '이상') return; const at = tsOf(d.at); if (at >= t1 || !has.has(String(m.id))) return; M[m.id] = d.s; if (at >= t0) wk++; });
      const proc = tg.filter(r => M[r]).length;
      return { id: a.id, name: x.name || a.id, due: x.due || '', from: x.from || x.start || '', proc, target: tg.length, wk, M, rooms: tg, off: [...off], all, u: co ? '곳' : '실', co, hall: !co && xtra.some(r => has.has(r)), lb: r => ex && (co || xtra.includes(r)) ? ex.label(r, x.kind) : r };
    }));
    if (f === F) { ACTS = out; redraw(); loadBoards(f); }   // 12/11 다시 읽으면 도면 그림도 새로 받음 (12/24 앞 그림은 새 그림이 올 때까지 둠)
  } catch (e) { if (f === F) { ACTS = { err: (e && (e.code || e.message)) || String(e) }; redraw(); } }
}
// 도면 장 = 정비 지원 앱 「🖨 도면 출력 → ▭ 슬라이드 16:9」 그림 그대로 (12/6 소장님). 같은 사이트라 숨은 창으로 열어 그림만 받음
// 12/24 소장님 「보고서 보기에서 간소화 도면이 먼저 떴다가 바뀜」: 다시 읽을 때 그림을 비우고(BOARD = {}) 간단 도면을 먼저 그렸었음
//   → ① 받는 동안엔 간단 도면 대신 「받는 중」 액자(인쇄 · PDF 때만 간단 도면) ② 다시 읽어도 앞 그림은 새 그림이 올 때까지 그대로
//     ③ 받은 그림은 이 컴퓨터에 보관(같은 활동 · 같은 처리 수면 다음에 바로) — 그리는 데 메인 화면이 1초 넘게 멈추던 것도 줄임
let BOARD = {}, bGen = 0;   // 활동 id → 그림 주소(blob:) · 'err' · 'diff' · 'wait'
const BKEY = (a, f) => '/hub/__wkboard/' + encodeURIComponent(a.id) + '/' + f + '/' + a.proc + '-' + a.target + '-' + Object.keys(a.M || {}).length;
async function boardCached(key) { try { if (!window.caches) return null; const c = await caches.open('wk-board'), r = await c.match(key); return r ? URL.createObjectURL(await r.blob()) : null; } catch (e) { return null; } }
async function boardKeep(key, blob) { try { if (!window.caches) return; const c = await caches.open('wk-board'); const same = new URL(key, location.href).href.replace(/[^/]*$/, ''), old = addD(F, -28);
    for (const k of await c.keys()) { const m = /\/__wkboard\/[^/]+\/(\d{4}-\d\d-\d\d)\//.exec(k.url); if (k.url.indexOf(same) === 0 || !m || m[1] < old) await c.delete(k); } await c.put(key, new Response(blob, { headers: { 'content-type': 'image/png' } })); } catch (e) {} }
async function loadBoards(f) {
  const g = ++bGen;   // 다시 읽어 새로 시작하면 앞 차례는 그만
  for (const a of ACTS || []) {
    if (f !== F || g !== bGen) return;
    const key = BKEY(a, f); if (BOARD[a.id] && BOARD[a.id].key === key && BOARD[a.id].u) continue;
    const old = BOARD[a.id]; if (!old || !old.u) BOARD[a.id] = { st: 'wait' };
    let u = await boardCached(key), st = u ? 'ok' : '';
    if (!u) {
      const v = await new Promise(res => {
        const fr = document.createElement('iframe'); let n = 0;
        fr.style.cssText = 'position:fixed;left:-20000px;top:0;width:1400px;height:800px;border:0;visibility:hidden';
        fr.src = '../../dirty/print.html?id=' + encodeURIComponent(a.id) + '&r=169&fresh=1';
        const done = v => { clearInterval(t); fr.remove(); res(v); };
        const t = setInterval(() => { n++;
          try { const w = fr.contentWindow; if (w && w.__printed && w.cv) { if (!sameNum(w.D, a, f)) { done('diff'); return; } const c = document.createElement('canvas'), k = 2400 / w.cv.width; c.width = 2400; c.height = Math.round(w.cv.height * k); c.getContext('2d').drawImage(w.cv, 0, 0, c.width, c.height); c.toBlob(b => done(b || 'err'), 'image/png'); clearInterval(t); return; } } catch (e) { done('err'); return; }
          if (n > 120) done('err'); }, 250);
        document.body.appendChild(fr);
      });
      if (v instanceof Blob) { u = URL.createObjectURL(v); st = 'ok'; boardKeep(key, v); } else st = v;
    }
    if (g !== bGen) return;
    if (old && old.u && old.u !== u) try { URL.revokeObjectURL(old.u); } catch (e) {}
    BOARD[a.id] = u ? { st, u, key } : { st };
    if (f === F) redraw();
  }
}
// 12/11 소장님 「작성 창은 80% 인데 보고서 보기는 옛 값」: 도면 그림(정비 지원 앱 출력)이 그 컴퓨터에 남은 옛 기록(캐시)으로 그려졌었음
//   → 그림 숫자(처리·대상)가 작성 창 진도와 다르면 그림 대신 작성 창 숫자로 그린 도면을 씀 (목요일 기준도 그대로)
//   (그림 쪽 기록을 이 보고서 대상 방 · 목요일까지로 세어 작성 창 처리 수와 맞는지 봄)
function sameNum(D, a, f) {
  const M = D && D.marks; if (!M || !Array.isArray(D.rooms)) return false;
  const t1 = Date.parse(f + 'T00:00:00+09:00'), both = a.rooms.filter(r => D.rooms.map(String).includes(String(r)));   // 두 앱 다 아는 방만
  return both.filter(r => { const m = M[r]; return m && (m.s === '완료' || m.s === '이상') && !(Date.parse(m.at) >= t1); }).length === both.filter(r => a.M[r]).length;
}
const tsOf = v => Number(v && v.toMillis ? v.toMillis() : v && v.seconds ? v.seconds * 1000 : v instanceof Date ? v.getTime() : v) || 0;

// ---------- 사진 (wk_img)
function loadImgs() { (doc.photos || []).forEach(s => (s.items || []).forEach(p => { if (p.img && !IMG[p.img]) { IMG[p.img] = { busy: 1 }; S.get('wk_img/' + p.img).then(x => { IMG[p.img] = x || { gone: 1 }; redraw(); }).catch(() => { IMG[p.img] = { gone: 1 }; }); } })); }
function shrink(file) {
  return new Promise((ok, no) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(im, 0, 0, w, h); URL.revokeObjectURL(u);
      let q = 0.82, d = cv.toDataURL('image/jpeg', q); while (d.length > 900000 && q > 0.4) { q -= 0.1; d = cv.toDataURL('image/jpeg', q); }
      ok({ d, w, h }); };
    im.onerror = () => { URL.revokeObjectURL(u); no(new Error('사진을 읽지 못했어요')); };
    im.src = u;   // 브라우저가 휴대폰 사진 회전값(EXIF)을 저절로 바로잡음
  });
}
async function addPhotos(si, files) {
  const s = doc.photos[si]; if (!s) return;
  for (const f of files) {
    try { const r = await shrink(f), id = F + '_' + uid(); await S.set('wk_img/' + id, { d: r.d, w: r.w, h: r.h, at: Date.now() }); IMG[id] = r; s.items.push({ img: id, tag: '', cap: '', w: r.w, h: r.h }); touch(); redraw(); }
    catch (e) { msg = '사진을 올리지 못했어요: ' + ((e && (e.code || e.message)) || e); redraw(); }
  }
}

// ---------- Shift Log · 스마트오더 (다른 프로젝트 report.py 를 그대로 옮김 — 집계 기준 바꾸지 말 것)
// 📋 12/18 소장님 새 규칙: 분류는 shiftlog_rules.json + shiftlog.js (고객 / 룸메이드 / 사우나 구분 · 세부 내역) — 여기엔 단어를 넣지 않음
//   보고서 = 고객 요청 장 · 룸메이드 요청 장 두 장(통합 1장 뺌) · 사우나 · 시설하자 건수 제외 · 저장은 집계 숫자만(원문 · 줄마다 결과 저장 안 함) · 날짜 · 시각 = 한국 시간
let SLC = null, SLR = null;
const SLREADY = Promise.all([import('./shiftlog.js' + new URL(import.meta.url).search), fetch(new URL('./shiftlog_rules.json' + new URL(import.meta.url).search, import.meta.url)).then(r => { if (!r.ok) throw new Error('분류 규칙 파일 ' + r.status); return r.json(); })])
  .then(([m, r]) => { SLC = m; SLR = r; }).catch(e => { console.warn(e); throw e; });
SLREADY.catch(() => {});
const OLD_LABELS = ['수건', '생수', '에어컨 리모컨', '도어오픈', '유아용품', '침구·린넨', '악취·탈취', '정비·재실청소', '객실확인', '룸체인지', 'TV·태블릿·전자기기', '시설 하자', '소모품·어메니티', '비품 대여', '모기·해충', '소음·흡연 민원', '분실물', '쓰레기 회수', '운영 인계'];
const slLabelList = () => (SLR ? [...new Set(SLR.categories.map(c => c.name))] : OLD_LABELS).concat(['기타']);   // 「단어 추가」 고르는 유형
const EXC_SL = () => new Set(SLR ? SLR.report.excludeFromRanking : ['기타', '정비·재실청소', '운영 인계', '시설 하자']);
const kwExtra = () => KW.filter(k => k && k.l && k.w).map(k => ({ name: k.l, pattern: String(k.w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags: '' }));
const SLG = [['cust', '고객 요청', 'slc'], ['maid', '룸메이드 요청', 'slm']];
const EQ_L = '비품 대여', eqLab = (l, names) => l === EQ_L && names && names.length ? l + ' (' + names.join('·') + ')' : l;
function soName(x) {
  x = String(x).replace(/^\d+\s*x\s*/, '').trim();
  if (x.includes('퇴실')) return '퇴실 시간 연장';
  return { '타올(장)_교환': '타올 교환', '발타월(교환)': '발타월 교환', '침구류 (1SET)': '침구류 추가', '주방세제(리필)': '주방세제', '객실 재정비 (패밀리/디럭스)': '객실 재정비' }[x] || x;
}
const slRange = f => [addD(f, -8), addD(f, -2)];   // 목 ~ 수
function toTime(dv, tv) {   // → 서울 시각 { ds, h } (엑셀 날짜 · 시각 칸이 글 · 날짜 · 숫자 어느 것이든)
  const two = n => String(n).padStart(2, '0');
  const dPart = v => v instanceof Date ? v.getFullYear() + '-' + two(v.getMonth() + 1) + '-' + two(v.getDate()) : typeof v === 'number' ? new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10) : String(v || '').trim().slice(0, 10).replace(/[./]/g, '-');
  if (tv === undefined) {   // 한 칸에 날짜 + 시각
    if (dv instanceof Date) return { ds: dPart(dv), h: dv.getHours() };
    if (typeof dv === 'number') { const t = new Date(Math.round((dv - 25569) * 864e5)); return { ds: t.toISOString().slice(0, 10), h: t.getUTCHours() }; }
    const m = String(dv || '').match(/(\d{4})[-./](\d{1,2})[-./](\d{1,2})\D+(\d{1,2}):(\d{2})/); if (!m) return null;
    let h = +m[4]; if (/오후|pm/i.test(dv) && h < 12) h += 12; if (/오전|am/i.test(dv) && h === 12) h = 0;
    return { ds: m[1] + '-' + two(m[2]) + '-' + two(m[3]), h };
  }
  const ds = dPart(dv); if (!/^\d{4}-\d{2}-\d{2}$/.test(ds)) return null;
  let h;
  if (tv instanceof Date) h = tv.getHours();
  else if (typeof tv === 'number') h = Math.floor(((tv % 1) + 1e-9) * 24);
  else { const m = String(tv || '').match(/(\d{1,2}):(\d{2})/); if (!m) return null; h = +m[1]; if (/pm|오후/i.test(tv) && h < 12) h += 12; if (/am|오전/i.test(tv) && h === 12) h = 0; }
  return { ds, h };
}
async function readXl(file) {
  const X = await new Promise((ok, no) => { if (window.XLSX) return ok(window.XLSX); const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = () => ok(window.XLSX); s.onerror = () => no(new Error('엑셀 읽기 도구를 불러오지 못했어요 — 인터넷 연결을 확인해 주세요')); document.head.appendChild(s); });
  const wb = X.read(new Uint8Array(await file.arrayBuffer()), { type: 'array', cellDates: true });
  return X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
}
// rows → 집계 (report.py 와 같은 숫자). kind 'sl' | 'so'
function tally(kind, rows, f, file) {
  const [d0, d1] = slRange(f), recs = []; let raw = 0, fac = 0, cancel = 0, sauna = 0, form = '';
  if (kind === 'sl') {
    const hd = rows[0] || [], ci = n => hd.findIndex(h => String(h).replace(/\s/g, '') === n);
    const iT = ci('작성일') >= 0 ? ci('작성일') : 0, iC = ci('카테고리') >= 0 ? ci('카테고리') : 2, iX = ci('내용') >= 0 ? ci('내용') : 3, xr = kwExtra();
    rows.slice(1).forEach(r => { const t = toTime(r[iT]); if (!t || t.ds < d0 || t.ds > d1) return; raw++; const cat = String(r[iC] || '').trim();
      if (cat === SLR.report.excludeFromCountCategory) { fac++; return; } const txt = String(r[iX] || ''); const c = SLC.classifyEntry(SLR, { text: txt, category: cat }, xr);
      if (SLR.report.excludeRequesterFromPages.includes(c.requester)) { sauna++; return; }
      recs.push({ ds: t.ds, h: t.h, lab: c.labels, who: c.requester, subs: c.subs, txt }); });
  } else {
    const h = rows.findIndex(r => String(r[0] || '').trim() === '상태'); if (h < 0) throw new Error('「상태」로 시작하는 머리 줄을 못 찾았어요 — 스마트오더 주문 내역 엑셀이 맞나요?');
    const hd = rows[h].map(x => String(x).trim()), ci = n => hd.indexOf(n);
    const iS = 0, iD = ci('요청일'), iTm = ci('요청시간'), iI = ci('아이템');
    if (iD < 0 || iTm < 0 || iI < 0) throw new Error('요청일 · 요청시간 · 아이템 칸을 못 찾았어요');
    form = hd.includes('개수') ? 'V.2' : 'V.1';
    rows.slice(h + 1).forEach(r => { if (!String(r[iS] || '').trim() && !String(r[iI] || '').trim()) return; const t = toTime(r[iD], r[iTm]); if (!t || t.ds < d0 || t.ds > d1) return; raw++;
      if (String(r[iS]).includes('취소')) { cancel++; return; } recs.push({ ds: t.ds, h: t.h, lab: [soName(r[iI])] }); });
  }
  const exc = kind === 'sl' ? EXC_SL() : new Set();
  const all = Array.from({ length: 7 }, (_, i) => addD(d0, i)), dsL = all.filter(d => recs.some(x => x.ds === d)), missing = all.filter(d => !dsL.includes(d));
  // 시간 × 날짜 표 · 시간대별 1~3위 · 기간 TOP 5 (동률이면 기간 전체 많은 순) — L = 그 장에 들어가는 글
  const stat = L => {
    const grid = Array.from({ length: 24 }, (_, h) => dsL.map(d => L.filter(x => x.h === h && x.ds === d).length));
    const allc = {}; L.forEach(x => x.lab.forEach(l => { allc[l] = (allc[l] || 0) + 1; }));
    const rank = c => Object.entries(c).sort((a, b) => b[1] - a[1] || (allc[b[0]] || 0) - (allc[a[0]] || 0));
    const top3 = Array.from({ length: 24 }, (_, h) => { const c = {}; L.filter(x => x.h === h).forEach(x => x.lab.forEach(l => { if (!exc.has(l)) c[l] = (c[l] || 0) + 1; })); return rank(c).slice(0, 3); });
    const top5 = rank(Object.fromEntries(Object.entries(allc).filter(([l]) => !exc.has(l)))).slice(0, 5);
    return { total: L.length, grid, top3, top5 };
  };
  if (kind === 'sl') {
    const G = {};
    SLG.forEach(([g]) => { const L = recs.filter(x => x.who === g), r = stat(L);
      // TOP 5 카드 세 줄: 세부 내역이 있는 유형 = 세부 상위 3 (「기타」는 맨 뒤) · 없는 유형(수건 · 생수 · 에어컨 리모컨 …) = 피크 시간 · 최다 날 · 함께 요청 (12/18 시범 보고서 모양)
      r.top5 = r.top5.map(([l, n]) => { const M = L.filter(x => x.lab.includes(l)), cnt = f => { const c = {}; M.forEach(x => [].concat(f(x)).forEach(v => { if (v != null) c[v] = (c[v] || 0) + 1; })); return Object.entries(c); };
        if ((SLR.subItems[l] || []).length > 1) return [l, n, cnt(x => x.subs && x.subs[l]).sort((a, b) => (a[0] === '기타') - (b[0] === '기타') || b[1] - a[1]).slice(0, 3)];
        const big = E => E.sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0], hh = big(cnt(x => x.h)), dd = big(cnt(x => x.ds)), co = big(cnt(x => x.lab.filter(y => y !== l && y !== '기타')));
        const p2 = v => String(v).padStart(2, '0');
        return [l, n, [hh && ['피크 ' + p2(hh[0]) + '–' + p2(+hh[0] + 1) + '시', hh[1]], dd && ['최다 ' + dd[0].slice(5).replace('-', '/') + '(' + WD[dow(dd[0])] + ')', dd[1]], co && ['함께 요청: ' + co[0], co[1]]].filter(Boolean)]; });
      G[g] = r; });
    const un = recs.filter(x => x.lab.length === 1 && x.lab[0] === '기타').map(x => x.txt);
    return { kind, v: 2, rv: SLR.version || '', from: d0, to: d1, days: dsL, missing, total: recs.length, raw, fac, sauna, cust: G.cust, maid: G.maid, file: String(file || '').slice(0, 80), at: Date.now(), unN: un.length, _un: un };
  }
  const r = stat(recs);
  return Object.assign(r, { kind, from: d0, to: d1, days: dsL, missing, raw, fac, cancel, form, file: String(file || '').slice(0, 80), at: Date.now() });
}
async function upload(kind, file) {
  try {
    msg = ''; if (kind === 'sl') await SLREADY.catch(() => { throw new Error('분류 규칙을 불러오지 못했어요 — 새로고침해 주세요'); });
    const rows = await readXl(file); SLX[kind] = { rows, file: file.name };
    const r = tally(kind, rows, F, file.name);
    if (!r.total) { msg = (kind === 'sl' ? 'Shift Log' : '스마트오더') + ' 엑셀에서 ' + md(r.from) + '~' + md(r.to) + ' 기간 줄을 못 찾았어요. 파일과 기간을 확인해 주세요.'; redraw(); return; }
    const keep = Object.assign({}, r); delete keep._un; doc[kind] = keep; SLX[kind].un = r._un; touch(); redraw();
  } catch (e) { msg = '엑셀을 읽지 못했어요: ' + ((e && e.message) || e); redraw(); }
}
async function addKw(word, label) {
  word = String(word || '').trim(); if (!word || !slLabelList().includes(label)) return;
  const list = KW.concat([{ l: label, w: word }]).slice(-200);   // Firestore 는 배열 안 배열을 못 저장 → { l, w }
  try { await S.set('meta/wk_kw', { list, at: Date.now(), by: (ctx.by && ctx.by()) || '' }); KW = list; } catch (e) { msg = '단어를 저장하지 못했어요'; }
  if (SLX.sl && SLX.sl.rows) { const r = tally('sl', SLX.sl.rows, F, SLX.sl.file); const keep = Object.assign({}, r); delete keep._un; doc.sl = keep; SLX.sl.un = r._un; touch(); }
  redraw();
}

// ---------- 그리기
let dgWait = 0;
// 12/24 소장님 「스크롤이 버벅임」: 잰 결과 화면 전체를 다시 그리는 일이 열고 20초 안에 37번(사진 · 근태 · 도면이 올 때마다, 정비보고서 실시간 변경마다),
//   한 번에 사진 글자(수 MB)까지 다시 넣어 0.15~0.6초씩 멈췄음 → ① 한 프레임에 한 번만 ② 스크롤 중엔 멈춘 뒤에 ③ 정비보고서 변경은 숫자가 바뀔 때만 ④ 사진 · 도면은 주소(blob)로
let rdQ = 0, scrolling = 0, scrollT = null, rdWait = 0, extSig = '';
function onScrollish() { scrolling = 1; clearTimeout(scrollT); scrollT = setTimeout(() => { scrolling = 0; }, 180); }
function redraw() {
  if (rdQ) return;
  rdQ = requestAnimationFrame(() => { rdQ = 0; if (window.KEEPIN && window.KEEPIN.hold()) { rdQ = setTimeout(() => { rdQ = 0; redraw(); }, 200); return; } if (scrolling && rdWait < 8) { rdWait++; rdQ = setTimeout(() => { rdQ = 0; redraw(); }, 150); return; } rdWait = 0; redrawNow(); });
}
function extDraw() {   // 정비보고서(jbr) 화면이 다시 그려질 때 — 주간회의 숫자가 그대로면 건너뜀
  const P = window.JBR && window.JBR.data && window.JBR.data(), role = window.__jbr && window.__jbr.role && window.__jbr.role();
  let sig = String(!!P) + '|' + role + '|' + loaded;
  if (P && role && doc) { try { const W = week(); sig += '|' + JSON.stringify(W.R.map(r => [r.d, r.a, r.n, r.work, r.tot, r.sup])) + '|' + ((P.rooms || []).length); } catch (e) { sig += Math.random(); } }
  if (sig === extSig) return; extSig = sig; redraw();
}
function redrawNow() {
  if (DG) { dgWait = 1; return; }   // 끄는 중엔 화면을 다시 그리지 않음 (사진 · 도면이 늦게 와도 끌던 칸이 안 사라지게) → 놓은 뒤 한 번
  const el = document.getElementById('wk'); if (!el || !ctx) return;
  if (window.KEEPIN) window.KEEPIN.run(el, () => redrawIn(el), true); else redrawIn(el);   // ✍ 12/25 쓰던 칸 그대로
}
function redrawIn(el) {
  const P = window.JBR && window.JBR.data && window.JBR.data(), role = window.__jbr && window.__jbr.role && window.__jbr.role();
  if (!P || !role) { el.hidden = true; if (JST) JST.disabled = false; return; }
  el.hidden = false; if (JST) JST.disabled = true; load();
  const ae = document.activeElement, keep = ae && ae.dataset && ae.dataset.f ? { f: ae.dataset.f, s: ae.selectionStart } : null;
  const sc = document.getElementById('wkBody'), y = sc ? sc.scrollTop : 0;
  el.innerHTML = bar() + (msg ? '<div class="wk-msg">' + esc(msg) + '</div>' : '') + '<div id="wkBody" class="wk-body">' + (!doc ? '<p class="wk-empty">불러오는 중…</p>' : tab === 'prep' ? prep() : '<div class="wk-deck">' + (SL ? slidesHtml() : '<p class="wk-empty">보고서 모양을 불러오는 중…</p>') + '</div>') + '</div>' +
    '<div id="wkPrint" class="wk-print"></div>' + (present != null ? presentHtml() : '');
  const sc2 = document.getElementById('wkBody'); if (sc2) sc2.scrollTop = y;
  if (keep) { const x = el.querySelector('[data-f="' + keep.f + '"]'); if (x) { x.focus(); try { x.setSelectionRange(keep.s, keep.s); } catch (e) {} } }
  fitDeck(); if (tab === 'view') ordBars(); else ordFlash = '';   // 맞추기(계속 장 나눔) 뒤에 순서 줄
  tagSave();
}
function bar() {
  const isNext = F === nextFri(TODAY);
  return '<div class="wk-bar"><a class="wb" href="../">‹ 처음으로</a><b class="wk-tt">주간회의 보고</b>' +
    '<div class="wk-nav"><button class="ds-nav wb" data-w="prev" aria-label="지난주">‹</button><span><b>' + mdw(F) + '</b> 보고 <small>' + md(addD(F, -7)) + '~' + md(addD(F, -1)) + '</small></span><button class="ds-nav wb" data-w="next" aria-label="다음 주"' + (isNext ? ' disabled' : '') + '>›</button>' + (isNext ? '' : '<button class="wb" data-w="now">이번 주</button>') + '</div>' +
    '<span class="sp"></span><small id="wkSave" class="wk-sv"></small>' +
    '<div class="wk-tabs"><button class="wb' + (tab === 'prep' ? ' on' : '') + '" data-w="tab" data-t="prep">준비</button><button class="wb' + (tab === 'view' ? ' on' : '') + '" data-w="tab" data-t="view">보고서 보기</button></div>' +
    '<button class="wb" data-w="show">▶ 발표</button><button class="wb pri" data-w="pdf">PDF 저장</button></div>';
}
// 준비 화면
function prep() {
  const W = week(), pv = prevWeek(), ch = pv && W.avgN != null && pv.n ? ((W.sumN / W.have) * 7 - pv.n) / pv.n * 100 : null;
  let h = '<div class="wk-prep">';
  // ① 숫자
  h += '<section class="wk-card"><h2><i>1</i>숫자 확인 <span class="tag ' + (W.ok ? 'ok' : 'wait') + '">' + (W.ok ? '7일 자동' : W.have + '/7일 · 목요일 끝나면 다 채워져요') + '</span></h2>' +
    '<p class="wk-note">정비보고서 총 정비수(로얄 2 · PLT 3) · 정비 인원, 룸메이드 스케줄 명단(총원), 정비 지원 앱 출근(정비보조)에서 저절로 들어와요. 숫자 칸을 눌러 직접 고칠 수 있고, 고친 칸은 노란색 · 지우면 다시 자동이에요.' + (doc.ov && Object.keys(doc.ov).length ? ' <button class="chip" data-w="ovClear">고친 숫자 모두 자동으로</button>' : '') + '</p>' +
    '<div class="wk-kpi"><div><b>' + f1(W.avgN) + '<small>실</small></b><span>일 평균 정비</span></div><div><b class="' + (ch == null ? '' : ch >= 0 ? 'up' : 'dn') + '">' + (ch == null ? '–' : (ch >= 0 ? '+' : '') + ch.toFixed(1) + '%') + '</b><span>전주 대비' + (pv ? ' (' + f1(pv.n / 7) + '실)' : '') + '</span></div><div><b>' + f2(W.per) + '<small>실</small></b><span>인당 평균</span></div><div><b>' + n0(lastTot(W)) + '<small>명</small></b><span>룸메이드 총원</span></div>' +
    '<div><b>' + (ACTS && !ACTS.err ? ACTS.length : '…') + '<small>개</small></b><span>진행 중 활동</span></div></div>' +
    perfTable(W, false) +
    '<label class="wk-lbl">정비 실적 아래 한 줄 <small>입사 대기 · 면접 · 인원 변동</small></label><textarea class="wk-in" data-f="note" rows="2" placeholder="예) 11월 5주차 룸메이드 인원은 46명입니다. 차주 입사 대기자는 3명입니다.">' + esc(doc.note) + '</textarea></section>';
  // ② 파트별 업무
  const P = PARTS.find(p => p[0] === part);
  h += '<section class="wk-card"><h2><i>2</i>파트별 업무 <small>금주 = 지난주 「차주」가 저절로 들어와요. 결과만 고르고, 차주에 새 일만 더하세요</small></h2><div class="wk-ptabs">' +
    PARTS.map(([k, , nm]) => { const c = doc.cur[k] || [], left = c.filter(x => !x.st).length; return '<button class="' + (part === k ? 'on' : '') + '" data-w="part" data-p="' + k + '">' + nm + (c.length ? left ? ' <em>' + left + '개 남음</em>' : ' <em class="ok">✓</em>' : '') + '</button>'; }).join('') + '</div>' +
    '<div class="wk-two"><div><div class="wk-colh cur">금주 한 일 · ' + md(addD(F, -7)) + ' ~ ' + md(addD(F, -1)) + '</div>' + list('cur', part) + '</div>' +
    '<div><div class="wk-colh nxt">차주 할 일 · ' + md(F) + ' ~ ' + md(addD(F, 6)) + '</div>' + list('next', part) + '</div></div></section>';
  // ③ 진도율
  h += '<section class="wk-card"><h2><i>3</i>진도율 <small>정비 지원 객실 활동판에서 저절로 · ' + md(addD(F, -1)) + '(목)까지 체크 기준</small></h2>';
  if (!ACTS) h += '<p class="wk-note">불러오는 중…</p>';
  else if (ACTS.err) h += '<p class="wk-note err">활동판을 못 읽었어요: ' + esc(ACTS.err) + '</p>';
  else if (!ACTS.length) h += '<p class="wk-note">진행 중인 활동이 없어요.</p>';
  else h += '<div class="wk-acts">' + ACTS.map(a => { const on = !(doc.actOff || []).includes(a.id), bd = !(doc.boardOff || []).includes(a.id), p = a.target ? a.proc / a.target * 100 : 0;
    return '<div class="wk-act"><label><input type="checkbox" data-w="actOn" data-a="' + esc(a.id) + '"' + (on ? ' checked' : '') + '> <b>' + esc(a.name) + '</b>' + (a.co ? ' <span class="mu">복도 구역</span>' : a.hall ? ' <span class="mu">4층 엘베홀 포함</span>' : '') + '</label><span class="pc">' + f1(p) + '%</span><span class="mu">' + a.proc + ' / ' + a.target + a.u + ' · 이번 주 +' + a.wk + '</span>' +
      '<label class="mu"><input type="checkbox" data-w="board" data-a="' + esc(a.id) + '"' + (bd ? ' checked' : '') + (on ? '' : ' disabled') + '> 층별 도면 한 장</label></div>'; }).join('') + '</div>';
  h += '</section>';
  // ④ Shift Log · 스마트오더
  const [d0, d1] = slRange(F);
  h += '<section class="wk-card"><h2><i>4</i>Shift Log · 스마트오더 <small>한화 시스템에서 내려받은 엑셀을 올려 주세요 · 집계 ' + mdw(d0) + ' ~ ' + mdw(d1) + '</small></h2><div class="wk-two">' +
    [['sl', 'Shift Log', 'ShiftLog_*.xlsx'], ['so', '스마트오더', '스마트오더 주문 내역 V.1 / V.2']].map(([k, nm, hint]) => { const r = doc[k];
      return '<div class="wk-up"><b>' + nm + '</b> <small class="mu">' + hint + '</small>' +
        (r ? '<p>✓ <b>' + n0(r.total) + '건</b> · ' + r.days.length + '일' + (k === 'sl' ? (r.v === 2 ? ' · 고객 ' + n0(r.cust.total) + ' · 룸메이드 ' + n0(r.maid.total) + ' · 사우나 ' + r.sauna + '건 뺌' : '') + ' · 시설하자 ' + r.fac + '건 뺌' : ' · 취소 ' + r.cancel + '건 뺌 · ' + r.form) + ' <small class="mu">' + esc(r.file) + '</small></p>' +
          (r.missing && r.missing.length ? '<p class="warn">원본에 없는 날: ' + r.missing.map(md).join(', ') + ' — 있는 날만으로 만들었어요</p>' : '') +
          (r.v === 2 ? SLG.map(([g, nm]) => '<p class="mu">' + nm + ' TOP 5 · ' + r[g].top5.map((x, i) => (i + 1) + ' ' + esc(x[0]) + ' ' + x[1]).join(' · ') + '</p>').join('') :
          '<p class="mu">TOP 5 · ' + r.top5.map((x, i) => (i + 1) + ' ' + esc(eqLab(x[0], (r.eq || []).slice(0, 3).map(y => y[0]))) + ' ' + x[1]).join(' · ') + '</p>' +
          (r.eq && r.eq.length ? '<p class="mu">비품 대여 순위 · ' + r.eq.slice(0, 8).map((x, i) => (i + 1) + ' ' + esc(x[0]) + ' ' + x[1]).join(' · ') + '</p>' : '')) : '<p class="mu">아직 안 올렸어요</p>') +
        '<label class="wb2">엑셀 ' + (r ? '다시 ' : '') + '올리기<input type="file" accept=".xlsx,.xls" data-w="xl" data-k="' + k + '" hidden></label>' +
        (r ? ' <button class="wb2 sec" data-w="xlOff" data-k="' + k + '">빼기</button>' : '') +
        (k === 'sl' && r ? unmatched(r) : '') + '</div>'; }).join('') + '</div></section>';
  // ⑤ 사진
  // 12/10 소장님: 사진 · 내용 「페이지」를 「＋ 페이지 추가하기」로 계속 더 넣기 · 페이지마다 내용 글 칸
  // 12/10 소장님: 「사진 · 내용 페이지」 칸 자체도 더 만들기 (5 · 5-2 · 5-3 …) — 칸 목록 = sum.phg [{id, name}], 페이지마다 g = 칸 id (첫 칸 '0')
  phGroups().forEach((G, gi, GA) => { const PG = (doc.photos || []).map((s, si) => ({ s, si })).filter(x => (x.s.g || '0') === G.id);
  h += '<section class="wk-card wk-phg" data-g="' + esc(G.id) + '"><h2><i>' + (gi ? '5-' + (gi + 1) : '5') + '</i>사진 · 내용 페이지' + (gi ? '' : ' <small>페이지 하나 = 보고서 한 장 · ⠿ 를 끌어 순서 바꾸기(다른 칸으로도) · 사진 1~4장(원본 비율) · 내용은 사진 오른쪽에 · 전/후는 빨강 · 초록 표시</small>') + '</h2>' +
    '<div class="row phg-h"><input class="wk-in" data-f="phg.' + gi + '" value="' + esc(G.name || '') + '" placeholder="칸 이름 (없어도 됨) 예) 하우스키핑 사진 · 미화 사진">' + (gi ? '<button class="wb2 sec" data-w="phgDel" data-i="' + gi + '"' + (PG.length ? ' disabled title="페이지를 먼저 빼거나 다른 칸으로 끌어 옮겨 주세요"' : '') + '>이 칸 빼기</button>' : '') + '</div>' +
    (PG.length ? '' : '<p class="wk-note">아직 페이지가 없어요 — 아래 「＋ 페이지 추가하기」를 누르세요</p>') +
    PG.map(({ s, si }, pn) => '<div class="wk-ph" data-dgk="ph" data-di="' + si + '"><div class="pgn dgh" draggable="true" title="끌어서 옮기기"><i class="grip" draggable="true" title="끌어서 옮기기">⠿</i>페이지 ' + (pn + 1) + ' <small>/ ' + PG.length + '</small></div><div class="row"><select data-w="phPart" data-i="' + si + '">' + ['HOUSEKEEPING', 'ROOM MAID', 'FACILITY · 미화', 'FACILITY · 사우나', 'FACILITY · 조경'].map(o => '<option' + (s.kick === o ? ' selected' : '') + '>' + o + '</option>').join('') + '</select>' +
      '<input class="wk-in" data-f="ph.' + si + '.title" value="' + esc(s.title) + '" placeholder="제목 예) 지하층 고객 엘리베이터 홀 전기마루 세척 (완료)">' +
      '<button class="wb2 sec" data-w="phDel" data-i="' + si + '">페이지 빼기</button></div>' +
      '<textarea class="wk-in sub" data-f="phb.' + si + '" rows="3" placeholder="내용 (없어도 됨) — 줄마다 한 가지. 예) 작업 기간 12/2 ~ 12/5 · 범위 지하 1층 ~ 3층">' + esc(s.body || '') + '</textarea>' +
      '<div class="thumbs">' + s.items.map((p, pi) => '<div class="th"><div class="im" style="aspect-ratio:' + (p.w || 4) + '/' + (p.h || 3) + '">' + (IMG[p.img] && IMG[p.img].d ? '<img src="' + imgUrl(p.img) + '" alt="">' : '') + '</div>' +
        '<select data-w="phTag" data-i="' + si + '" data-j="' + pi + '">' + [['', '표시 없음'], ['전', '작업 전'], ['후', '작업 후'], ['중', '작업 중']].map(o => '<option value="' + o[0] + '"' + (p.tag === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>' +
        '<input class="wk-in sm" data-f="ph.' + si + '.' + pi + '.cap" value="' + esc(p.cap) + '" placeholder="아래 글 (없어도 됨)"><button class="wb2 sec" data-w="phRm" data-i="' + si + '" data-j="' + pi + '">빼기</button></div>').join('') +
      (s.items.length < 4 ? '<label class="th add">＋ 사진<input type="file" accept="image/*" multiple data-w="phFile" data-i="' + si + '" hidden></label>' : '') + '</div></div>').join('') +

    '<button class="wb2 pgadd" data-w="phAdd" data-g="' + esc(G.id) + '">＋ 페이지 추가하기</button></section>' + (gi === GA.length - 1 ? '<button class="wb2 phgadd" data-w="phgAdd">＋ 사진 · 내용 페이지 칸 하나 더 만들기</button>' : ''); });

  // ⑥ 요약
  h += '<section class="wk-card' + ((doc.sum || {}).off ? ' off' : '') + '" id="wkSum"><h2><i>6</i>이번 주 핵심 요약 <label class="wk-inc"><input type="checkbox" data-w="sumInc"' + ((doc.sum || {}).off ? '' : ' checked') + '> 보고서에 넣기</label> <small>' + ((doc.sum || {}).off ? '지금은 보고서에서 빠져 있어요. 다시 넣으려면 체크 · ' : '') + '보고서 뒤쪽 한 장 · 숫자 4개는 자동 · 1~5번을 다 쓴 뒤 「✨ 요약하기」 → 앱이 채운 글을 고치면 돼요</small></h2>' +
    '<div class="row sm-do"><button class="wb2" data-w="sumAi"' + (SUMBUSY ? ' disabled' : '') + '>' + (SUMBUSY ? '요약하는 중… (10~30초)' : SUMASK ? '한 번 더 누르면 지금 글을 바꿔요' : '✨ 요약하기') + '</button>' +
    (SUMPREV ? '<button class="wb2 sec" data-w="sumUndo">⏪ 요약 전으로</button>' : '') + (SUMMSG ? '<span class="mu">' + esc(SUMMSG) + '</span>' : '') + '</div><div class="wk-sum">' +
    [['good', '핵심 성과', 'nv'], ['risk', '이슈 · 리스크', 'rd'], ['next', '차주 중점 사항', 'tl']].map(([k, nm, c]) => { const L = (doc.sum && doc.sum[k]) || [];
      return '<div><div class="wk-colh ' + c + '">' + nm + '</div>' + [0, 1, 2].map(i => '<div class="sm-it"><b>' + (i + 1) + '</b><div><input class="wk-in" data-f="sum.' + k + '.' + i + '.t" value="' + esc((L[i] || {}).t) + '" placeholder="굵은 제목"><input class="wk-in sm" data-f="sum.' + k + '.' + i + '.s" value="' + esc((L[i] || {}).s) + '" placeholder="한 줄 설명 (수치)"></div></div>').join('') + '</div>'; }).join('') + '</div>' +
    '<p class="wk-note">후보: ' + cands().map((c, i) => '<button class="chip" data-w="cand" data-c="' + i + '">' + esc(c.t) + '</button>').join('') + '</p></section>';
  // ⑦ 글 점검 (12/6 소장님 선택: 앱 점검 + Claude 검수 복사)
  h += '<section class="wk-card" id="wkChk"><h2><i>7</i>글 점검 <small>다 쓴 뒤 한 번 · 맞춤법 · 기호 · 주차 글자 · 빠진 칸을 찾아요. 문맥까지 고치려면 아래 「✨ 문장 다듬기」</small></h2>' +
    '<div class="row"><button class="wb2" data-w="chk">글 점검하기</button>' + (CHK && CHK.some(x => x.fix != null) ? '<button class="wb2" data-w="chkAll">고칠 수 있는 것 모두 고치기 (' + CHK.filter(x => x.fix != null).length + ')</button>' : '') + '</div>' +
    (CHK ? (CHK.length ? '<ul class="wk-chk">' + CHK.map((x, i) => '<li class="' + (x.fix != null ? 'fx' : 'ck') + '"><b>' + esc(x.where) + '</b><span>' + esc(x.why) + '</span>' +
      (x.fix != null ? '<div class="df"><del>' + esc(x.text) + '</del><ins>' + esc(x.fix) + '</ins></div><button class="wb2 sec" data-w="chkOne" data-i="' + i + '">고치기</button>' : x.text ? '<div class="df"><q>' + esc(x.text) + '</q></div>' : '') + '</li>').join('') + '</ul>'
      : '<p class="wk-note ok">고칠 곳을 못 찾았어요 ✓</p>') : '') +
    '<div class="wk-pol"><b>✨ 문장 다듬기</b> <small class="mu">앱 AI 가 문맥, 어색한 말, 띄어쓰기를 보고서체로 고쳐요. 숫자, 날짜, 호실, 이름은 그대로. 바뀔 줄을 보고 체크한 것만 반영</small>' +
    '<div class="row"><button class="wb2" data-w="polGo"' + (POLBUSY ? ' disabled' : '') + '>' + (POLBUSY ? '다듬는 중… (20~60초)' : '✨ 문장 다듬기') + '</button>' +
    (POL && POL.length ? '<button class="wb2" data-w="polApply">체크한 ' + POL.filter((x, i) => POLON[i]).length + '곳 반영</button><button class="wb2 sec" data-w="polAll">' + (POL.every((x, i) => POLON[i]) ? '모두 빼기' : '모두 체크') + '</button>' : '') +
    (POLPREV ? '<button class="wb2 sec" data-w="polUndo">⏪ 다듬기 전으로</button>' : '') + (POLMSG ? '<span class="mu">' + esc(POLMSG) + '</span>' : '') + '</div>' +
    (POL && POL.length ? '<ul class="wk-chk">' + POL.map((x, i) => '<li class="fx"><label class="pk"><input type="checkbox" data-w="polOn" data-i="' + i + '"' + (POLON[i] ? ' checked' : '') + '> <b>' + esc(x.where) + '</b></label>' + (x.why ? '<span>' + esc(x.why) + '</span>' : '') + '<div class="df"><del>' + esc(x.from) + '</del><ins>' + esc(x.to) + '</ins></div></li>').join('') + '</ul>' : '') + '</div>' +
    '<div class="wk-cl"><b>Claude 검수</b> <small class="mu">① 「검수용 글 복사」 → ② Claude 대화(이 프로젝트)에 붙여 넣기 → ③ Claude 가 준 답을 아래 칸에 붙여 넣고 「바뀔 곳 보기」 → 「반영」</small>' +
    '<div class="row"><button class="wb2" data-w="clCopy">검수용 글 복사</button>' + (CLMSG ? '<span class="mu">' + esc(CLMSG) + '</span>' : '') + '</div>' +
    '<textarea class="wk-in" data-w="clBack" id="wkClBack" rows="3" placeholder="Claude 답을 여기에 붙여 넣으세요 (#c.hk.0.t 처럼 #표시가 붙은 줄만 바뀌어요)"></textarea>' +
    '<div class="row"><button class="wb2 sec" data-w="clParse">바뀔 곳 보기</button>' + (BACK && BACK.length ? '<button class="wb2" data-w="clApply">' + BACK.length + '곳 반영</button>' : '') + '</div>' +
    (BACK ? (BACK.length ? '<ul class="wk-chk">' + BACK.map(x => '<li class="fx"><b>' + esc(x.where) + '</b><div class="df"><del>' + esc(x.from) + '</del><ins>' + esc(x.to) + '</ins></div></li>').join('') + '</ul>' : '<p class="wk-note">바뀔 줄을 못 찾았어요 — Claude 답에 #표시가 붙어 있는지 확인해 주세요.</p>') : '') + '</div></section>';
  h += ordSection();   // ⑧ 페이지 순서 (맨 아래)
  return h + '</div>';
}
let CHK = null, BACK = null, CLMSG = '', CLV = '';
let POL = null, POLON = {}, POLBUSY = false, POLMSG = '', POLPREV = null;   // ✨ 문장 다듬기 (12/10)
async function polRun() {
  POLBUSY = true; POLMSG = ''; POL = null; redraw();
  try { if (!SM || !SM.ask) throw new Error('AI 도구를 불러오는 중'); const j = await SM.ask(S, CK.polishPrompt(doc, mdw(F) + ' 보고 · ' + wkLabel(addD(F, -7)))); POL = CK.polishParse(doc, j); POLON = {}; POL.forEach((x, i) => { POLON[i] = true; }); POLMSG = POL.length ? '' : '고칠 곳이 없대요 ✓'; }
  catch (e) { console.warn(e); POL = null; POLMSG = 'AI 가 답을 못 했어요 (' + ((e && e.message) || e) + ') — 잠시 뒤 다시 눌러 주세요'; }
  POLBUSY = false; redraw();
}

// ✨ 요약하기: 이번 주 자료 → AI 요약 → 핵심 요약 칸. 이미 적힌 글이 있으면 한 번 더 눌러야 바꿈 · 「요약 전으로」 되돌리기
let SUMBUSY = 0, SUMASK = 0, SUMPREV = null, SUMMSG = '';
function sumFacts() {
  const W = week(), pv = prevWeek(), ch = pv && W.have && pv.n ? ((W.sumN / W.have) * 7 - pv.n) / pv.n * 100 : null;
  const nums = ['일 평균 정비 ' + f1(W.avgN) + '실' + (ch == null ? '' : ' (전주 대비 ' + (ch >= 0 ? '+' : '') + ch.toFixed(1) + '%)'), '인당 평균 정비 ' + f2(W.per) + '실', '룸메이드 총원 ' + n0(lastTot(W)) + '명 · 일 평균 근무 ' + f1(W.avgW) + '명 · 정비보조 일 평균 ' + f1(W.avgSup) + '명'];
  const pick = x => ({ topic: x.topic || '', t: x.t || '', sub: (x.sub || []).slice(0, 6), memo: x.memo || '' });
  const t5 = L => L.map(x => x[0] + ' ' + x[1]).join(', '), top = r => !r ? '' : r.v === 2 ? r.total + '건 · ' + SLG.map(([g, nm]) => nm + ' ' + r[g].total + '건 TOP 5 ' + t5(r[g].top5)).join(' · ') : r.total + '건 · TOP 5 ' + t5(r.top5);
  return { per: wkLabel(addD(F, -7)) + ' (' + md(addD(F, -7)) + ' ~ ' + md(addD(F, -1)) + ')', nums,
    parts: PARTS.map(([k, , nm]) => [nm, (doc.cur[k] || []).filter(x => x.st !== 'drop').map(x => Object.assign(pick(x), { st: x.st || '' }))]),
    next: PARTS.map(([k, , nm]) => [nm, (doc.next[k] || []).map(pick)]),
    acts: (ACTS && !ACTS.err ? ACTS : []).filter(a => !(doc.actOff || []).includes(a.id)).map(a => a.name + ' ' + f1(a.target ? a.proc / a.target * 100 : 0) + '% (' + a.proc + ' / ' + a.target + a.u + ', 이번 주 +' + a.wk + a.u + ')'),
    sl: doc.sl ? 'Shift Log ' + top(doc.sl) : '', so: doc.so ? '스마트오더 ' + top(doc.so) : '', note: doc.note || '' };
}
function sumFallback() {   // AI 가 안 될 때: 앱 규칙 후보로
  const C = cands(), out = { good: [], risk: [], next: [] }; C.forEach(c => { if (out[c.k].length < 3) out[c.k].push({ t: c.t, s: c.s }); }); return out;
}
async function sumRun() {
  const had = ['good', 'risk', 'next'].some(k => ((doc.sum || {})[k] || []).some(x => x && (x.t || x.s)));
  if (had && !SUMASK) { SUMASK = 1; SUMMSG = ''; redraw(); setTimeout(() => { if (SUMASK) { SUMASK = 0; redraw(); } }, 6000); return; }
  SUMASK = 0; SUMBUSY = 1; SUMMSG = ''; redraw();
  const f = F, before = clone(doc.sum || {});
  let r = null, why = '';
  try { if (!SM) throw new Error('요약 도구를 불러오는 중'); r = await SM.summarize(S, sumFacts()); if (!['good', 'risk', 'next'].some(k => r[k].length)) throw new Error('빈 답'); }
  catch (e) { why = (e && (e.code || e.message)) || String(e); r = sumFallback(); }
  SUMBUSY = 0; if (f !== F || !doc) { redraw(); return; }
  SUMPREV = before; doc.sum = Object.assign({}, doc.sum || {}, { good: r.good, risk: r.risk, next: r.next });
  SUMMSG = why ? 'AI 요약이 안 돼서(' + why + ') 앱이 고른 후보로 채웠어요 — 고쳐 주세요' : '채웠어요 — 칸을 눌러 고치면 돼요';
  touch(); redraw();
}
const ckOpt = () => ({ wkCur: wkLabel(addD(F, -7)), wkNext: wkLabel(F), moCur: +addD(F, -7).slice(5, 7), moNext: +F.slice(5, 7) });
function lastTot(W) { const L = W.R.filter(r => r.tot != null); return L.length ? L[L.length - 1].tot : null; }
function cands() {
  const L = [];
  PARTS.forEach(([k]) => (doc.cur[k] || []).forEach(x => { if (x.st === 'done') L.push({ k: 'good', t: x.t.replace(/\s*\(.*?\)\s*$/, '') + ' 완료', s: x.memo || (x.sub || [])[0] || '' }); }));
  (ACTS && !ACTS.err ? ACTS : []).forEach(a => { if (a.target) L.push({ k: a.proc >= a.target ? 'good' : 'risk', t: a.name + ' ' + f1(a.proc / a.target * 100) + '%', s: a.proc + ' / ' + a.target + a.u + (a.wk ? ', 이번 주 +' + a.wk + a.u : '') }); });
  PARTS.forEach(([k]) => (doc.next[k] || []).forEach(x => { if (!x.fix) L.push({ k: 'next', t: x.t, s: (x.sub || []).slice(0, 2).join(', ') }); }));
  return L.slice(0, 24);
}
function unmatched(r) {
  const un = (SLX.sl && SLX.sl.un) || [];
  const pct = r.total ? r.unN / r.total * 100 : 0;
  return '<div class="wk-un"><p class="' + (pct > 3 ? 'warn' : 'mu') + '">분류 안 된 글 ' + r.unN + '건 (' + pct.toFixed(1) + '%)' + (pct > 3 ? ' — 3% 넘어요. 아래 글에서 단어를 골라 유형을 정해 주세요' : '') + '</p>' +
    (un.length ? '<details' + (pct > 3 ? ' open' : '') + '><summary>글 보기</summary><ul>' + un.slice(0, 40).map(t => '<li>' + esc(t.slice(0, 80)) + '</li>').join('') + '</ul>' +
      '<div class="row"><input class="wk-in sm" id="kwWord" placeholder="단어 예) 넷플릭스"><select id="kwLab">' + slLabelList().map(l => '<option>' + l + '</option>').join('') + '</select><button class="wb2" data-w="kw">이 단어를 이 유형으로</button></div></details>' : '') + '</div>';
}
function list(which, k) {
  const L = doc[which][k] || [];
  const btn = (x, i) => which === 'cur' ? '<div class="seg">' + [['done', '✓ 완료'], ['cont', '↻ 차주 계속'], ['part', '일부 · 메모'], ['drop', '빼기']].map(([s, t]) => '<button class="' + (x.st === s ? 'on ' + s : '') + '" data-w="st" data-k="' + k + '" data-i="' + i + '" data-s="' + s + '">' + t + '</button>').join('') + '</div>' +
    (x.st === 'part' || x.memo ? '<input class="wk-in sm" data-f="memo.' + k + '.' + i + '" value="' + esc(x.memo) + '" placeholder="결과 한 줄 예) 212 / 221실, 12/6까지">' : '') : '';
  return '<div class="wk-list">' + L.map((x, i) => '<div class="wk-it' + (x.st === 'drop' ? ' drop' : '') + '" data-dgk="it.' + which + '.' + k + '" data-di="' + i + '"><div class="h"><i class="grip" draggable="true" title="끌어서 옮기기">⠿</i>' + (k === 'hk' || k === 'rm' ? '<input class="wk-in tp" data-f="tp.' + which + '.' + k + '.' + i + '" value="' + esc(x.topic || '') + '" placeholder="주제" title="표 왼쪽 「업무」 칸 (같은 주제는 한 칸으로 묶여요)">' : '') + '<input class="wk-in t" data-f="t.' + which + '.' + k + '.' + i + '" value="' + esc(x.t) + '" placeholder="' + (x.topic ? '제목 (없어도 돼요)' : '항목 제목') + '">' +
    '<button class="tg' + (x.fix ? ' on' : '') + '" data-w="fix" data-wh="' + which + '" data-k="' + k + '" data-i="' + i + '" title="매주 고정: 금주 · 차주에 늘 나와요">매주</button>' +
    '<button class="ic" data-w="del" data-wh="' + which + '" data-k="' + k + '" data-i="' + i + '" aria-label="지우기">✕</button></div>' +
    '<textarea class="wk-in sub" data-f="sub.' + which + '.' + k + '.' + i + '" rows="' + Math.max(1, (x.sub || []).length) + '" placeholder="세부 내용 (한 줄에 하나)">' + esc((x.sub || []).join('\n')) + '</textarea>' + btn(x, i) + '</div>').join('') +
    '<div class="add"><button data-w="add" data-wh="' + which + '" data-k="' + k + '">＋ 새 항목</button>' + (which === 'next' ? '<button data-w="pick" data-k="' + k + '">지난 기록에서 고르기</button>' : '') + '</div>' +
    (which === 'next' && pickOpen === k ? pickHtml(k) : '') + '</div>';
}
let pickOpen = '', pickList = null, ovT = null;
function pickHtml(k) {
  if (!pickList) { pickList = []; S.getQuery('wk', []).then(L => { const seen = new Set(); pickList = []; L.map(x => x.data).filter(Boolean).sort((a, b) => (a.F < b.F ? 1 : -1)).forEach(d => ['cur', 'next'].forEach(w => ((d[w] || {})[k] || []).forEach(x => { const key = ((x.topic || '') + '|' + x.t).replace(/\d{1,2}월\s?\d주차|\(\d{1,2}월.*?\)/g, '').trim(); if (!seen.has(key)) { seen.add(key); pickList.push(x); } }))); redraw(); }).catch(() => { pickList = []; }); }
  if (!pickList.length) return '<p class="wk-note">지난 기록이 아직 없어요 (다음 주부터 쌓여요).</p>';
  return '<div class="wk-pick">' + pickList.slice(0, 40).map((x, i) => '<button data-w="pickOne" data-k="' + k + '" data-i="' + i + '">' + esc([x.topic, x.t].filter(Boolean).join(' · ')) + '</button>').join('') + '</div>';
}

// ---------- 슬라이드
const FOOT = () => F.replace(/-/g, '.') + ' (' + WD[dow(F)] + ') · 주간회의 보고 · 한화리조트 해운대 객실관리';
function slidesHtml() {
  if (!doc || !SL) return '';
  return SL.deck(deckArgs());
}
function deckArgs() { const W = week(), P0 = window.JBR && window.JBR.data && window.JBR.data();
  return { F, doc, W, pv: prevWeek(), acts: ACTS && !ACTS.err ? ACTS : [], board: id => { const b = BOARD[id]; return !b ? (FINAL ? null : 'wait') : b.u ? b.u : b.st === 'wait' && !FINAL ? 'wait' : null; }, rooms: (P0 && P0.rooms) || [], img: id => imgUrl(id), tot: lastTot(W),
    shift: k => { const x = shiftSlide(k); return x ? x.h : ''; }, esc, md, addD, WD, dow, f1, f2, n0, wkLabel }; }
// ⑧ 페이지 순서 (12/10 소장님) — 보고서 전체 장 순서를 ▲▼ 로. 「보고서 보기」에서도 장마다 ▲▼ · 저장은 sum.order (규칙 그대로) · 다음 주로 이어짐
function phGroups() { return (doc.sum && Array.isArray(doc.sum.phg) && doc.sum.phg.length) ? doc.sum.phg : [{ id: '0', name: '' }]; }
function ordSection() {
  const OL = orderList();
  return '<section class="wk-card" id="wkOrd"><h2><i>8</i>페이지 순서 <small>⠿ 를 마우스로 끌어 옮기거나 ▲▼ 로 보고서 장 순서를 바꿔요 · 발표 · PDF 도 이 순서 · 「보고서 보기」에서 그림을 보며 바꿀 수도 있어요</small></h2>' +
    (OL ? '<ol class="wk-ord">' + OL.map((x, i) => '<li class="dgh" draggable="true" data-dgk="ord" data-di="' + esc(x.k) + '"><i class="grip" draggable="true" title="끌어서 옮기기">⠿</i><b>' + (i + 1) + '</b><span>' + esc(x.lab) + '</span>' + ordBtns(x.k, i, OL.length) + '</li>').join('') + '</ol>' +
      (doc.sum && doc.sum.order && doc.sum.order.length ? '<button class="wb2 sec" data-w="ordReset">처음 순서로 되돌리기</button>' : '') : '<p class="wk-note">보고서 모양을 불러오는 중…</p>') + '</section>';
}
let ordT = null;   // 사진 페이지 제목 · 내용을 쓰는 동안 8번 목록만 고쳐 그림 (화면 전체를 다시 그리지 않아 쓰던 칸 그대로)
function ordRefresh() { clearTimeout(ordT); ordT = setTimeout(() => { const el = document.getElementById('wkOrd'); if (el && tab === 'prep') el.outerHTML = ordSection(); }, 400); }
// 🔀 페이지 순서: 지금 보고서 장 목록 [{k, lab}] (doc.order 반영)
function orderList() { if (!doc || !SL) return null; try { return SL.deck(Object.assign(deckArgs(), { list: 1 })); } catch (e) { console.warn(e); return null; } }
const ordBtns = (k, i, n) => '<span class="ob"><button class="wb2 sec" data-w="ordUp" data-k="' + esc(k) + '"' + (i ? '' : ' disabled') + ' title="앞으로">▲</button><button class="wb2 sec" data-w="ordDn" data-k="' + esc(k) + '"' + (i < n - 1 ? '' : ' disabled') + ' title="뒤로">▼</button></span>';
function moveKey(k, to, after) {   // 끌어 놓기: k 를 to 장 앞(뒤)으로
  const L = (orderList() || []).map(x => x.k), i = L.indexOf(k); if (i < 0 || k === to) return;
  L.splice(i, 1); let j = L.indexOf(to); if (j < 0) return; L.splice(j + (after ? 1 : 0), 0, k);
  doc.sum = Object.assign({}, doc.sum || {}, { order: L }); touch(); ordFlash = k; redraw();
}
// 🖱 끌어 옮기기 (12/10 소장님: ↑ 화살표보다 마우스 끌기 — 노트북 전용). ⠿ 를 눌러 잡은 칸만 끌 수 있음 (글 칸 안 글자 고르기는 그대로)
let DG = null;
function dgInit(el) {
  // 잡는 곳(⠿ · 페이지 머리줄 · 순서 칸) 자체가 draggable — 글 칸은 끌리지 않음
  el.addEventListener('dragstart', e => { const g = e.target.closest && e.target.closest('.grip, .dgh'), c = g && g.closest('[data-dgk]'); if (!c) return; DG = { g: c.dataset.dgk, i: c.dataset.di }; c.classList.add('dg-src');
    try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'wk'); if (g !== c) { const r = c.getBoundingClientRect(); e.dataTransfer.setDragImage(c, Math.min(40, r.width / 2), Math.min(20, r.height / 2)); } } catch (x) {} });
  const side = (c, e) => { const r = c.getBoundingClientRect(); return c.matches('.wk-ord li') ? e.clientX > r.left + r.width / 2 : e.clientY > r.top + r.height / 2; };
  const clr = () => el.querySelectorAll('.dg-a,.dg-b').forEach(x => x.classList.remove('dg-a', 'dg-b'));
  el.addEventListener('dragover', e => { if (DG) { const b = document.getElementById('wkBody'); if (b) { const r = b.getBoundingClientRect(); if (e.clientY < r.top + 40) b.scrollTop -= 16; else if (e.clientY > r.bottom - 40) b.scrollTop += 16; } } });   // 끌면서 화면 위 · 아래 끝에 가면 저절로 넘어감
  el.addEventListener('dragover', e => { if (!DG) return; const c = e.target.closest('[data-dgk]'); if (!c || c.dataset.dgk !== DG.g) return; e.preventDefault(); clr(); if (c.dataset.di !== DG.i) c.classList.add(side(c, e) ? 'dg-a' : 'dg-b'); });
  el.addEventListener('drop', e => { if (!DG) return; const c = e.target.closest('[data-dgk]'); const d = DG; DG = null; dgWait = 0; clr(); if (!c || c.dataset.dgk !== d.g || c.dataset.di === d.i) return; e.preventDefault(); dgMove(d.g, d.i, c.dataset.di, side(c, e)); });
  el.addEventListener('dragend', () => { DG = null; clr(); if (dgWait) { dgWait = 0; setTimeout(redraw, 0); } el.querySelectorAll('.dg-src').forEach(x => x.classList.remove('dg-src')); });
}
function dgMove(g, from, to, after) {
  if (!doc) return;
  if (g === 'ord') return moveKey(from, to, after);
  const L = g === 'ph' ? doc.photos : (p => doc[p[1]] && doc[p[1]][p[2]])(g.split('.')); if (!L) return;
  const i = +from; let j = +to; const tg = g === 'ph' && L[j] ? (L[j].g || '0') : null; const x = L.splice(i, 1)[0]; if (tg != null) { if (tg === '0') delete x.g; else x.g = tg; } if (j > i) j--; L.splice(j + (after ? 1 : 0), 0, x); touch(); redraw();
}
function moveSlide(k, d) {
  const L = (orderList() || []).map(x => x.k), i = L.indexOf(k), j = i + d; if (i < 0 || j < 0 || j >= L.length) return;
  [L[i], L[j]] = [L[j], L[i]]; doc.sum = Object.assign({}, doc.sum || {}, { order: L }); touch(); ordFlash = k; redraw();
}
let ordFlash = '';
// 보고서 보기: 장마다 위에 「n / N · 이름 · ▲▼」 줄
function ordBars() {
  const d = document.querySelector('#wk .wk-deck'); if (!d) return; const L = d.querySelectorAll(':scope > .sl:not(.cont)');   // 「계속」 장은 앞 장과 같이 움직임
  L.forEach((sl, i) => { const b = document.createElement('div'); b.draggable = true; b.className = 'wk-obar dgh' + (sl.dataset.k === ordFlash ? ' fl' : ''); b.dataset.dgk = 'ord'; b.dataset.di = sl.dataset.k; b.innerHTML = '<i class="grip" draggable="true" title="끌어서 옮기기">⠿</i><b>' + (i + 1) + ' / ' + L.length + '</b><span>' + esc(sl.dataset.lab || '') + '</span>' + ordBtns(sl.dataset.k, i, L.length); sl.before(b); });
  const f = ordFlash && d.querySelector('.wk-obar.fl'); if (f) f.scrollIntoView({ block: 'center' }); ordFlash = '';
}
// 화면 밖에서 한 번 그려 크기를 맞춘 뒤의 글 (PDF · 발표용) — 업무 표 한 장 맞춤 · Shift Log 카드 꽉 차게
let FINAL = false;   // PDF · 발표용으로 그릴 때 — 도면을 아직 못 받았으면 「받는 중」 대신 간단 도면
function fitted() {
  FINAL = true; try { return fitted0(); } finally { FINAL = false; }
}
function fitted0() {
  const host = document.getElementById('wk') || document.body, d = document.createElement('div'); d.className = 'wk-off'; d.innerHTML = slidesHtml(); host.appendChild(d);
  try { SL && SL.fit(d); } catch (e) { console.warn(e); } const h = d.innerHTML; d.remove(); return h;
}
function cover() {
  return { dark: 1, h: '<div class="cv"><div class="kk">UNIES · HANWHA RESORT HAEUNDAE</div><div class="cd">' + F.slice(2, 4) + '년 ' + +F.slice(5, 7) + '월 ' + +F.slice(8) + '일 (' + WD[dow(F)] + ')</div><div class="ct">주간 회의 보고</div><div class="co">한화리조트 해운대 객실 관리</div>' +
    '<div class="ag">' + [['01', '인당 정비 객실 수'], ['02', '파트별 주요 추진 업무'], ['03', '기타사항']].map(a => '<div><b>' + a[0] + '</b><span>' + a[1] + '</span></div>').join('') + '</div></div>' };
}
function ending() { return { dark: 1, h: '<div class="cv end"><div class="kk">UNIES · HANWHA RESORT HAEUNDAE</div><div class="ct">감사합니다</div><div class="co">한화리조트 해운대 객실 관리 · 주간 회의 보고</div></div>' }; }
function perfTable(W, big) {
  const cl = r => { const w = dow(r.d); return w === 6 ? ' class="sat"' : w === 0 ? ' class="sun"' : ''; };
  const row = (t, fn, av, sub, key) => '<tr><th class="l">' + t + (sub ? '<small>' + sub + '</small>' : '') + '</th>' + W.R.map(r => {
    if (!big && key && (r.a.n != null || key === 'n' || r.n != null)) {   // 준비 화면: 칸을 눌러 고치기 · 비우면 자동
      const ov = r.o[key] != null && r.o[key] !== '', av2 = r.a[key];
      return '<td class="ed' + (ov ? ' ov' : '') + '"><input inputmode="numeric" data-f="ov.' + r.d + '.' + key + '" value="' + (ov ? esc(r.o[key]) : '') + '" placeholder="' + (av2 == null ? '–' : av2) + '" title="' + (ov ? '고친 숫자 · 자동 ' + (av2 == null ? '없음' : av2) + ' · 지우면 자동으로' : '자동 숫자 · 눌러서 고칠 수 있어요') + '"></td>';
    }
    return '<td>' + (r.n == null ? '<span class="mu">–</span>' : fn(r)) + '</td>'; }).join('') + '<td class="av">' + av + '</td></tr>';
  return '<table class="wk-t' + (big ? ' big' : '') + '"><thead><tr><th class="l">구분</th>' + W.R.map(r => '<th' + cl(r) + '>' + md(r.d) + '<small>(' + WD[dow(r.d)] + ')</small></th>').join('') + '<th class="av">평균</th></tr></thead><tbody>' +
    row('정비 실적', r => n0(r.n), f1(W.avgN), '', 'n') + row('인당 정비 수', r => f2(r.work ? r.n / r.work : null), f2(W.per)) +
    row('근무', r => n0(r.work), f1(W.avgW), 'R/M', 'work') + row('휴무', r => n0(r.off), f1(W.avgOff)) + row('총원', r => n0(r.tot), f1(W.avgTot), '', 'tot') + row('정비보조', r => r.sup == null ? '<span class="mu">–</span>' : n0(r.sup), f1(W.avgSup), '지원', 'sup') + '</tbody></table>';
}
function perf() {
  const W = week(), pv = prevWeek(), ch = pv && W.have && pv.n ? ((W.sumN / W.have) * 7 - pv.n) / pv.n * 100 : null;
  const low = W.R.filter(r => r.n != null).sort((a, b) => a.n - b.n)[0];
  return { h: head('정비 실적 · ' + per(), wkLabel(addD(F, -7)) + ' 정비 실적') +
    '<div class="pf"><div class="ch"><div class="cht">일자별 정비 실적 <small>막대 = 그날 정비 실적 · 점선 = 일 평균' + (W.avgN != null ? ' ' + f1(W.avgN) + '실' : '') + '</small></div>' + chart(W) + (low ? '<div class="mu">가장 낮은 날 ' + mdw(low.d) + ' ' + low.n + '실 · 근무 ' + low.work + '명</div>' : '') + '</div>' +
    '<div><div class="kpis3"><div><b>' + f1(W.avgN) + '<small>실</small></b><span>주간 평균 정비 실적 (일)</span></div><div><b class="' + (ch == null ? '' : ch >= 0 ? 'up' : 'dn') + '">' + (ch == null ? '–' : (ch >= 0 ? '+' : '') + ch.toFixed(1) + '%') + '</b><span>' + (pv ? '전주(' + f1(pv.n / 7) + '실) 대비 ' + (ch >= 0 ? '증가' : '감소') : '전주 대비') + '</span></div><div><b>' + f2(W.per) + '<small>실</small></b><span>인당 평균 정비 수</span></div></div>' +
    perfTable(W, true) + (doc.note ? '<div class="call">' + esc(doc.note).replace(/\n/g, '<br>') + '</div>' : '') + '</div></div>' };
}
function chart(W) {
  const R2 = W.R, mx = Math.ceil(Math.max(300, ...R2.map(r => r.n || 0)) * 1.12 / 50) * 50, Y = v => 300 - v / mx * 270, bw = 50, gx = 74;
  const avg = W.avgN, low = Math.min(...R2.filter(r => r.n != null).map(r => r.n));
  return '<svg viewBox="0 0 560 350" class="cv2">' + [0, mx / 2, mx].map(v => '<line x1="34" x2="556" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#DCE4EC"/><text x="28" y="' + (Y(v) + 4) + '" text-anchor="end" class="ax">' + Math.round(v) + '</text>').join('') +
    R2.map((r, i) => { const x = 52 + i * gx, w = dow(r.d); return (r.n == null ? '' : '<rect x="' + x + '" y="' + Y(r.n) + '" width="' + bw + '" height="' + (300 - Y(r.n)) + '" rx="3" fill="' + (r.n === low && R2.filter(q => q.n != null).length > 1 ? '#9B3B3B' : '#145C72') + '"/><text x="' + (x + bw / 2) + '" y="' + (Y(r.n) - 6) + '" text-anchor="middle" class="bv">' + r.n + '</text>') +
      '<text x="' + (x + bw / 2) + '" y="320" text-anchor="middle" class="dw' + (w === 6 ? ' sat' : w === 0 ? ' sun' : '') + '">' + WD[w] + '</text><text x="' + (x + bw / 2) + '" y="338" text-anchor="middle" class="ax">' + md(r.d) + '</text>'; }).join('') +
    (avg != null ? '<line x1="34" x2="556" y1="' + Y(avg) + '" y2="' + Y(avg) + '" stroke="#B8894A" stroke-dasharray="3 3"/>' : '') + '</svg>';
}
// 비교표: 금주 항목 ↔ 그 항목에서 이어진 차주 항목을 한 줄에. 길면 다음 장으로 (머리 줄 다시)
function rowsOf(k) {
  const cur = (doc.cur[k] || []).filter(x => x.st !== 'drop' && (x.t || (x.sub || []).length)), nx = (doc.next[k] || []).filter(x => x.t || (x.sub || []).length), used = new Set(), rows = [];
  cur.forEach(c => { let j = nx.findIndex((n, i) => !used.has(i) && n.src === c.id); if (j < 0) j = nx.findIndex((n, i) => !used.has(i) && (n.fix && c.fix && strip(n.t) === strip(c.t))); if (j >= 0) used.add(j); rows.push([c, j >= 0 ? nx[j] : null]); });
  nx.forEach((n, i) => { if (!used.has(i)) rows.push([null, n]); });
  return rows;
}
const strip = t => String(t || '').replace(/\d{1,2}월\s?\d주차|\(\d{1,2}월.*?\)/g, '').trim();
function cellH(x, plain) {
  if (!x) return '';
  const ttl = x.t ? '<div class="m">' + (plain ? '<i class="b2">–</i>' : '<i class="b1">✓</i>') + esc(x.t) + (x.st === 'done' ? ' <em class="pl ok">완료</em>' : x.st === 'cont' ? ' <em class="pl go">진행 중</em>' : '') + '</div>' : '';
  return ttl + (x.sub || []).filter(Boolean).map(s => '<div class="s"><i class="b2">–</i>' + esc(s.replace(/^[-•·]\s*/, '')) + '</div>').join('') + (x.memo ? '<div class="s memo"><i class="b3">◆</i>' + esc(x.memo) + '</div>' : '');
}
function tblSlides(kick, title, groups, plain) {
  const rows = []; groups.forEach(([k, lab]) => rowsOf(k).forEach((r, i, a) => rows.push({ k, lab, r, first: i === 0, n: a.length })));
  if (!rows.length) return [];
  const pages = paginate(rows, plain);
  return pages.map((pg, pi) => ({ h: head(kick + '  ·  ' + per(), title + (pages.length > 1 ? ' (' + (pi + 1) + '/' + pages.length + ')' : '')) +
    '<table class="cmp"><colgroup><col style="width:64px"><col><col></colgroup><thead><tr><th>' + (plain ? '구분' : '파트') + '</th><th>금주 한 일 <small>' + per() + '</small></th><th class="nx">차주 할 일 <small>' + md(F) + '(금) ~ ' + md(addD(F, 6)) + '(목)</small></th></tr></thead><tbody>' +
    pg.map((x, i) => { const lb = i === 0 || pg[i - 1].k !== x.k; const span = pg.filter(y => y.k === x.k).length;
      return '<tr>' + (lb ? '<td class="pt" rowspan="' + span + '">' + esc(x.lab) + '</td>' : '') + '<td class="c' + (i % 2 ? ' z' : '') + '">' + cellH(x.r[0], plain) + '</td><td class="c nx">' + cellH(x.r[1], plain) + '</td></tr>'; }).join('') + '</tbody></table>' }));
}
const topic = x => x ? (x.topic || '') : '';
// 줄 높이 어림: 머리 + 항목 줄 수 × 줄 높이 → 540px 넘으면 다음 장 (글자 크기는 줄이지 않음 — 리디자인 규칙)
function paginate(rows) {
  const lines = x => !x ? 0 : (x.t ? Math.ceil(x.t.length / 52) : 0) + (x.sub || []).filter(Boolean).reduce((a, s) => a + Math.ceil(s.length / 58), 0) + (x.memo ? 1 : 0);
  const hOf = r => Math.max(1, lines(r.r[0]), lines(r.r[1])) * 20.5 + 9, MAX = 548;
  const pages = [[]]; let acc = 0;
  rows.forEach(r => { const h = hOf(r); if (acc + h > MAX && pages[pages.length - 1].length) { pages.push([]); acc = 0; } pages[pages.length - 1].push(r); acc += h; });
  return pages;
}
function actSlides() {
  if (!ACTS || ACTS.err || !ACTS.length) return [];
  const on = ACTS.filter(a => !(doc.actOff || []).includes(a.id)); if (!on.length) return [];
  const sum = { h: head('객실 청결 활동 · ' + md(addD(F, -1)) + '(목) 기준', '진행 중 활동 진도율') + '<div class="acts">' +
    '<div class="ar hd"><span>활동</span><span>진도</span><span class="r">진도율</span><span class="r">처리 / 대상 · 이번 주</span></div>' +
    on.map(a => { const p = a.target ? a.proc / a.target * 100 : 0, dn = a.target && a.proc >= a.target;
      return '<div class="ar"><span><b>' + esc(a.name) + '</b><em class="pl ' + (dn ? 'ok' : 'gd') + '">' + (dn ? '완료' : '진행 중') + '</em></span><span><i class="bar"><i style="width:' + Math.min(100, p) + '%' + (dn ? ';background:#1E7A55' : '') + '"></i></i></span><span class="r pc">' + f1(p) + '%</span><span class="r mu">' + a.proc + ' / ' + a.target + a.u + (a.wk ? '<br><b class="up">+' + a.wk + a.u + '</b>' : '') + '</span></div>'; }).join('') + '</div>' };
  const boards = on.filter(a => !(doc.boardOff || []).includes(a.id)).map(a => {
    const fl = {}; a.all.forEach(r => { const f = Math.floor(+r / 100); (fl[f] = fl[f] || []).push(String(r)); });
    const fs = Object.keys(fl).map(Number).sort((x, y) => y - x), off = new Set(a.off), p = a.target ? a.proc / a.target * 100 : 0;
    const maxN = Math.max(...fs.map(f => fl[f].length));
    return { h: head('객실 청결 활동 진도 현황', a.name) + '<div class="bd"><div class="bg" style="grid-template-columns:34px repeat(' + maxN + ',1fr) 44px">' +
      fs.map(f => { const L = fl[f].sort(), tg = L.filter(r => !off.has(r)), dn = tg.filter(r => a.M[r]).length;
        return '<span class="fl">' + f + '층</span>' + L.map(r => '<span class="rc ' + (off.has(r) ? 'x' : a.M[r] === '이상' ? 'bad' : a.M[r] ? 'on' : '') + '">' + esc(a.lb(r)) + '</span>').join('') + (maxN > L.length ? '<span class="fill" style="grid-column:span ' + (maxN - L.length) + '"></span>' : '') + '<span class="fp">' + (tg.length ? Math.round(dn / tg.length * 100) + '%' : '') + '</span>'; }).join('') +
      '</div><div class="bs"><div class="big">' + f1(p) + '<small>%</small></div><div class="mu">처리 ' + a.proc + ' / ' + a.target + a.u + '</div>' + (a.wk ? '<div class="up">이번 주 +' + a.wk + a.u + '</div>' : '') +
      '<div class="lg"><i class="on"></i>완료 <i class="bad"></i>이상 있음 <i></i>미완료 <i class="x"></i>대상 제외</div><div class="mu sm">정비 지원 앱 객실 활동판 기록 기준</div></div></div>' };
  });
  return [sum].concat(boards);
}
function shiftSlide(k) {
  const G = SLG.find(x => x[2] === k);   // 12/18: slc = 고객 요청 장 · slm = 룸메이드 요청 장 (예전 주 문서는 sl 한 장 그대로)
  const r = G ? (doc.sl && doc.sl.v === 2 && doc.sl[G[0]] ? Object.assign({}, doc.sl, doc.sl[G[0]]) : null) : doc[k]; if (!r || !r.total) return null;
  const sl = k === 'sl' || !!G, mx = Math.max(1, ...r.grid.flat()), rt = r.grid.map(x => x.reduce((a, b) => a + b, 0)), ct = r.days.map((_, i) => r.grid.reduce((a, x) => a + x[i], 0)), mxr = Math.max(1, ...rt);
  const bands = [[0, 7, '심야·새벽'], [7, 12, '오전'], [12, 18, '오후'], [18, 24, '저녁·야간']], bt = bands.map(([a, b]) => rt.slice(a, b).reduce((x, y) => x + y, 0)), bi = bt.indexOf(Math.max(...bt));
  const peak = rt.indexOf(Math.max(...rt)), pd = ct.indexOf(Math.max(...ct));
  const cell = v => v ? '<td class="nz" style="background:rgba(214,98,36,' + (0.08 + 0.55 * v / mx).toFixed(2) + ')">' + v + '</td>' : '<td class="z">0</td>';
  const eqT = (r.eq || []).slice(0, 3).map(x => x[0]), rk = (t, i, h) => t[i] ? '<td class="rk r' + (i + 1) + '">' + esc(eqLab(t[i][0], (r.eqh || [])[h])) + '<b>' + t[i][1] + '</b></td>' : '<td class="rk e">–</td>';
  let body = '';
  bands.forEach(([a, b, nm], bI) => { for (let h = a; h < b; h++) body += '<tr class="' + (h === a && bI ? 'bs' : '') + '">' + (h === a ? '<td class="band" rowspan="' + (b - a) + '">' + nm + '<em>' + bt[bI] + '건</em></td>' : '') + '<td class="tm">' + String(h).padStart(2, '0') + '–' + String(h + 1).padStart(2, '0') + '시</td>' + r.grid[h].map(cell).join('') +
    '<td class="tot"><i class="br"><i style="width:' + Math.round(rt[h] / mxr * 100) + '%"></i></i>' + rt[h] + '</td>' + rk(r.top3[h], 0, h) + rk(r.top3[h], 1, h) + rk(r.top3[h], 2, h) + '</tr>'; });
  return { h: '<div class="kk">HANWHA RESORT HAEUNDAE · 객실과 운영 보고</div><h1 class="sm">' + (G ? 'Shift Log ' + G[1] + ' 시간대별 분석' : sl ? 'Shift Log 시간대별 접수 현황 및 요청 내용 분석' : '스마트오더 시간대별 고객 요청 분석') + '</h1>' +
    '<div class="slb">집계 기간 <b>' + r.from.replace(/-/g, '. ').slice(0) + '.(' + WD[dow(r.from)] + ') ~ ' + md(r.to).replace('/', '. ') + '.(' + WD[dow(r.to)] + ')</b><br>' + (G ? 'Shift Log ' + G[1] + ' 기준 (객실오더·이슈)' : sl ? 'Shift Log 전체 접수 기준 (객실오더·이슈)' : '하우스맨 태블릿 접수 기준') + '</div>' +
    '<div class="slk">' + [['총 접수', n0(r.total), '건'], ['일평균', f1(r.total / (r.days.length || 1)), '건 / 일'], ['최다 시간대', String(peak).padStart(2, '0') + '–' + String(peak + 1).padStart(2, '0') + '시', rt[peak] + '건', 1], ['최다 일자', mdw(r.days[pd]), ct[pd] + '건', 1], [['심야·새벽 (00–07시)', '오전 (07–12시)', '오후 (12–18시)', '저녁·야간 (18–24시)'][bi] + ' 비중', Math.round(bt[bi] / r.total * 100), '% · ' + bt[bi] + '건', 1]]
      .map(x => '<div' + (x[3] ? ' class="acc"' : '') + '><small>' + x[0] + '</small><b>' + x[1] + '<em>' + x[2] + '</em></b></div>').join('') + '</div>' +
    (G ? '<div class="slt5"><p>기간 전체 ' + G[1] + ' TOP 5 <small>· 세부 내역 상위 3</small></p>' + r.top5.map((x, i) => '<div><b><i>' + (i + 1) + '</i>' + esc(x[0]) + '<em>' + x[1] + '</em></b>' +
      [0, 1, 2].map(j => { const d = (x[2] || [])[j]; return '<span>' + (d ? esc(d[0]) + '<u>' + d[1] + '</u>' : '&nbsp;') + '</span>'; }).join('') + '</div>').join('') + '</div>' :
    '<div class="slt">' + (sl ? '기간 전체 요청 TOP 5' : '기간 전체 요청 아이템 TOP 5') + ' ' + r.top5.map((x, i) => '<span class="chip2"><i>' + (i + 1) + '</i>' + esc(eqLab(x[0], eqT)) + ' <b>' + x[1] + '</b></span>').join('') + '</div>') +
    (sl && r.eq && r.eq.length ? '<div class="slt eqr">비품 대여 요청 순위 ' + r.eq.slice(0, 8).map((x, i) => '<span class="chip2"><i>' + (i + 1) + '</i>' + esc(x[0]) + ' <b>' + x[1] + '</b></span>').join('') + '</div>' : '') +
    '<table class="slg"><colgroup><col style="width:62px"><col style="width:62px">' + r.days.map(() => '<col style="width:44px">').join('') + '<col style="width:92px"><col><col><col></colgroup><thead><tr><th>구분</th><th>시간대</th>' + r.days.map(d => '<th>' + md(d) + '<small>(' + WD[dow(d)] + ')</small></th>').join('') + '<th>합계</th><th class="rh">1위</th><th class="rh">2위</th><th class="rh">3위</th></tr></thead><tbody>' + body + '</tbody>' +
    '<tfoot><tr><td colspan="2">일자별 합계</td>' + ct.map(c => '<td>' + c + '</td>').join('') + '<td>' + n0(r.total) + '건</td><td colspan="3"></td></tr></tfoot></table>', slg: 1 };
}
function photoSlides() {
  return (doc.photos || []).filter(s => s.items.length).map(s => {
    const n = s.items.length, ar = s.items.map(p => (p.w || 4) / (p.h || 3)), gap = 22, W2 = 1184, maxH = s.items.some(p => p.cap) ? 470 : 500;
    const H = Math.min(maxH, (W2 - gap * (n - 1) - n * 18) / ar.reduce((a, b) => a + b, 0));
    return { h: head(s.kick || 'HOUSEKEEPING', s.title || '') + '<div class="phr">' + s.items.map((p, i) => '<figure style="width:' + Math.round(H * ar[i] + 18) + 'px"><div class="pim" style="height:' + Math.round(H) + 'px">' + (IMG[p.img] && IMG[p.img].d ? '<img src="' + imgUrl(p.img) + '" alt="">' : '') +
      (p.tag ? '<em class="pl ' + (p.tag === '전' ? 'rd' : p.tag === '후' ? 'ok' : 'nv') + '">작업 ' + p.tag + '</em>' : '') + '</div>' + (p.cap ? '<figcaption>' + esc(p.cap) + '</figcaption>' : '') + '</figure>').join('') + '</div>' };
  });
}
function summary() {
  const W = week(), pv = prevWeek(), ch = pv && W.have && pv.n ? ((W.sumN / W.have) * 7 - pv.n) / pv.n * 100 : null, sl = doc.sl;
  const K = [[f1(W.avgN), '실', '일 평균 정비 실적' + (ch == null ? '' : ' (전주 대비 ' + (ch >= 0 ? '+' : '') + ch.toFixed(1) + '%)')], [f2(W.per), '실', '인당 평균 정비 수'], [n0(lastTot(W)), '명', '룸메이드 총원'],
    sl ? [n0(sl.total), '건', 'Shift Log 접수 (일 평균 ' + f1(sl.total / (sl.days.length || 1)) + '건)'] : doc.so ? [n0(doc.so.total), '건', '스마트오더 접수 (일 평균 ' + f1(doc.so.total / (doc.so.days.length || 1)) + '건)'] : [f1(W.avgSup), '명', '정비보조 일 평균 출근']];   // 엑셀을 안 올린 주는 「–건」 대신 정비보조
  const col = (k, nm, c) => { const L = ((doc.sum || {})[k] || []).filter(x => x && (x.t || x.s)); return '<div class="sc"><div class="sh ' + c + '">' + nm + '</div><ol>' + L.map(x => '<li><b>' + esc(x.t) + '</b><span>' + esc(x.s) + '</span></li>').join('') + '</ol></div>'; };
  return { h: head('EXECUTIVE SUMMARY  ·  ' + per(), '이번 주 핵심 요약') + '<div class="sk">' + K.map(x => '<div><b>' + x[0] + '<small>' + x[1] + '</small></b><span>' + esc(x[2]) + '</span></div>').join('') + '</div>' +
    '<div class="scs">' + col('good', '핵심 성과', 'nv') + col('risk', '이슈 · 리스크', 'rd') + col('next', '차주 중점 사항', 'tl') + '</div>' };
}
function fitDeck() {
  const d = document.querySelector('#wk .wk-deck'); if (!d) return;
  const k = Math.min(1, (d.clientWidth - 24) / 1280); d.style.setProperty('--k', k); if (SL && !d.dataset.fit) { d.dataset.fit = 1; try { SL.fit(d); } catch (e) { console.warn(e); } }
}
let PRES_N = 0;   // 발표 장 수 (맞춘 뒤 — 「계속」 장 포함)
function presentHtml() {
  const all = document.createElement('div'); all.innerHTML = fitted();
  const L = all.querySelectorAll('.sl'); PRES_N = L.length; if (present >= L.length) present = L.length - 1; if (present < 0) present = 0;
  const k = Math.min(innerWidth / 1280, innerHeight / 720);
  return '<div class="wk-show" data-w="showNext"><div class="stage" style="transform:translate(-50%,-50%) scale(' + k + ')">' + L[present].outerHTML + '</div><div class="hint">← → 넘기기 · Esc 닫기 · ' + (present + 1) + ' / ' + L.length + '</div></div>';
}

// ---------- 누르기 · 입력
function setF(f, v) {
  const p = f.split('.');
  if (p[0] === 'note') doc.note = v;
  else if (p[0] === 't') doc[p[1]][p[2]][+p[3]].t = v;
  else if (p[0] === 'tp') { const x = doc[p[1]][p[2]][+p[3]]; if (v.trim()) x.topic = v.trim(); else delete x.topic; }
  else if (p[0] === 'sub') doc[p[1]][p[2]][+p[3]].sub = v.split('\n').map(s => s.trim()).filter(Boolean);
  else if (p[0] === 'memo') doc.cur[p[1]][+p[2]].memo = v;
  else if (p[0] === 'sum') { doc.sum = doc.sum || {}; const L = doc.sum[p[1]] = doc.sum[p[1]] || []; L[+p[2]] = Object.assign({ t: '', s: '' }, L[+p[2]] || {}, { [p[3]]: v }); }
  else if (p[0] === 'ov') { const x = String(v).replace(/[^\d.]/g, ''); doc.ov = doc.ov || {}; const o = doc.ov[p[1]] = doc.ov[p[1]] || {}; if (x === '') delete o[p[2]]; else o[p[2]] = +x; if (!Object.keys(o).length) delete doc.ov[p[1]]; touch(); ovT = setTimeout(redraw, 0); return; }
  else if (p[0] === 'phg') { const L = phGroups().map(x => Object.assign({}, x)); L[+p[1]].name = v; doc.sum = Object.assign({}, doc.sum || {}, { phg: L }); }
  else if (p[0] === 'phb') { doc.photos[+p[1]].body = v; ordRefresh(); }
  else if (p[0] === 'ph') { const s = doc.photos[+p[1]]; if (p.length === 3) { s.title = v; ordRefresh(); } else s.items[+p[2]].cap = v; }
  touch();
}
function onInput(e) { const f = e.target.dataset && e.target.dataset.f; if (f && doc) setF(f, e.target.value); }
function onChange(e) {
  const t = e.target, w = t.dataset && t.dataset.w; if (!w || !doc) return;
  if (w === 'xl' && t.files[0]) upload(t.dataset.k, t.files[0]);
  else if (w === 'phFile' && t.files.length) addPhotos(+t.dataset.i, [...t.files]);
  else if (w === 'phTag') { doc.photos[+t.dataset.i].items[+t.dataset.j].tag = t.value; touch(); }
  else if (w === 'phPart') { doc.photos[+t.dataset.i].kick = t.value; touch(); }
  else if (w === 'sumInc') { doc.sum = Object.assign({}, doc.sum || {}); if (t.checked) delete doc.sum.off; else doc.sum.off = true; touch(); redraw(); }
  else if (w === 'polOn') { POLON[+t.dataset.i] = t.checked; redraw(); }
  else if (w === 'actOn' || w === 'board') { const key = w === 'actOn' ? 'actOff' : 'boardOff', s = new Set(doc[key] || []); t.checked ? s.delete(t.dataset.a) : s.add(t.dataset.a); doc[key] = [...s]; touch(); redraw(); }
}
function onClick(e) {
  const b = e.target.closest('[data-w]'); if (!b || b.tagName === 'INPUT' || b.tagName === 'SELECT') return;
  const a = b.dataset.w, k = b.dataset.k, i = +b.dataset.i, wh = b.dataset.wh;
  if (a === 'prev' || a === 'next' || a === 'now') { if (dirty) save(); F = a === 'now' ? nextFri(TODAY) : addD(F, a === 'prev' ? -7 : 7); if (F > nextFri(TODAY)) F = nextFri(TODAY); msg = ''; pickList = null; CHK = null; BACK = null; CLMSG = ''; POL = null; POLPREV = null; POLMSG = ''; SUMPREV = null; SUMMSG = ''; SUMASK = 0; redraw(); return; }
  if (a === 'tab') { tab = b.dataset.t; redraw(); if (tab === 'view') actsFresh(); return; }
  if (a === 'pdf') { if (dirty) save(); const r = document.getElementById('wkPrint'); if (r) r.innerHTML = fitted(); setTimeout(() => window.print(), 50); return; }
  if (a === 'show') { present = 0; redraw(); try { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); } catch (x) {} return; }
  if (a === 'showNext') { present++; if (present >= PRES_N) closeShow(); else redraw(); return; }
  if (!doc) return;
  if (a === 'ovClear') { delete doc.ov; touch(); redraw(); return; }
  if (a === 'part') { part = b.dataset.p; pickOpen = ''; redraw(); return; }
  if (a === 'st') {
    const x = doc.cur[k][i], s = b.dataset.s; x.st = x.st === s ? '' : s;
    const N = doc.next[k], has = N.findIndex(n => n.src === x.id);
    if (x.st === 'cont' && has < 0 && !x.fix) N.push(fromPrev(x, F));
    if (x.st !== 'cont' && has >= 0 && !x.fix) N.splice(has, 1);
    touch(); redraw(); return;
  }
  if (a === 'fix') { const x = doc[wh][k][i]; x.fix = !x.fix; if (wh === 'cur' && x.fix && !doc.next[k].some(n => n.src === x.id)) doc.next[k].push(fromPrev(x, F)); touch(); redraw(); return; }
  if (a === 'up' && i > 0) { const L = doc[wh][k]; [L[i - 1], L[i]] = [L[i], L[i - 1]]; touch(); redraw(); return; }
  if (a === 'del') { doc[wh][k].splice(i, 1); touch(); redraw(); return; }
  if (a === 'add') { doc[wh][k].push(it('', [])); touch(); redrawNow(); const L = document.querySelectorAll('[data-f^="t.' + wh + '.' + k + '."]'); if (L.length) L[L.length - 1].focus(); return; }
  if (a === 'pick') { pickOpen = pickOpen === k ? '' : k; redraw(); return; }
  if (a === 'pickOne') { const x = pickList[i]; if (x) doc.next[k].push(fromPrev(x, F)); touch(); redraw(); return; }
  if (a === 'xlOff') { doc[k] = null; delete SLX[k]; touch(); redraw(); return; }
  if (a === 'kw') { const w = $('#kwWord'), v = w ? w.value : ''; if (w) w.value = ''; addKw(v, ($('#kwLab') || {}).value); return; }
  if (a === 'phAdd') { const g = b.dataset.g || '0', inG = doc.photos.filter(x => (x.g || '0') === g), last = inG[inG.length - 1] || doc.photos[doc.photos.length - 1]; doc.photos.push(Object.assign({ id: uid(), kick: last ? last.kick : 'HOUSEKEEPING', title: '', body: '', items: [] }, g !== '0' ? { g } : {})); touch(); redraw();
    const L = document.querySelectorAll('#wk .wk-phg[data-g="' + g + '"] .wk-ph'); if (L.length) { L[L.length - 1].scrollIntoView({ block: 'center' }); const t = L[L.length - 1].querySelector('[data-f$=".title"]'); if (t) t.focus({ preventScroll: true }); } return; }
  if (a === 'phgAdd') { const L = phGroups().map(x => Object.assign({}, x)); L.push({ id: uid(), name: '' }); doc.sum = Object.assign({}, doc.sum || {}, { phg: L }); touch(); redraw();
    const C = document.querySelectorAll('#wk .wk-phg'); if (C.length) { C[C.length - 1].scrollIntoView({ block: 'center' }); const t = C[C.length - 1].querySelector('[data-f^="phg."]'); if (t) t.focus({ preventScroll: true }); } return; }
  if (a === 'phgDel') { const L = phGroups().slice(), G = L[i]; if (!G || !i || doc.photos.some(x => (x.g || '0') === G.id)) return; L.splice(i, 1); doc.sum = Object.assign({}, doc.sum || {}, { phg: L }); touch(); redraw(); return; }
  if (a === 'phDel') { doc.photos.splice(i, 1); touch(); redraw(); return; }
  if (a === 'phDn' && i < doc.photos.length - 1) { const L = doc.photos; [L[i + 1], L[i]] = [L[i], L[i + 1]]; touch(); redraw(); return; }
  if (a === 'ordUp' || a === 'ordDn') { moveSlide(k, a === 'ordUp' ? -1 : 1); return; }
  if (a === 'ordReset') { if (doc.sum) delete doc.sum.order; touch(); redraw(); return; }
  if (a === 'phUp' && i > 0) { const L = doc.photos; [L[i - 1], L[i]] = [L[i], L[i - 1]]; touch(); redraw(); return; }
  if (a === 'phRm') { doc.photos[i].items.splice(+b.dataset.j, 1); touch(); redraw(); return; }
  if (/^(chk|cl)/.test(a) && !CK) { msg = '글 점검 도구를 아직 불러오는 중이에요 — 잠시 뒤 다시 눌러 주세요'; redraw(); return; }
  if (a === 'chk') { CHK = CK.check(doc, ckOpt()); redraw(); return; }
  if (a === 'chkOne') { const x = CHK && CHK[i]; if (x && CK.fixAll(doc, [x])) touch(); CHK = CK.check(doc, ckOpt()); redraw(); return; }
  if (a === 'chkAll') { const n2 = CK.fixAll(doc, CHK || []); if (n2) touch(); CHK = CK.check(doc, ckOpt()); msg = ''; redraw(); return; }
  if (a === 'clCopy') { const t = CK.forClaude(doc, mdw(F) + ' 보고 · ' + wkLabel(addD(F, -7)));
    const done = ok2 => { CLMSG = ok2 ? '복사했어요 — Claude 대화에 붙여 넣으세요 (' + t.split('\n').length + '줄)' : '자동 복사가 막혀서 아래 칸에 글을 넣었어요 — 모두 선택해 복사해 주세요'; if (!ok2) { const ta = document.getElementById('wkClBack'); redrawNow(); const t2 = document.getElementById('wkClBack'); if (t2) { t2.value = t; t2.select(); } return; } redraw(); };
    (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t).then(() => done(true), () => done(false)) : done(false)); return; }
  if (a === 'clParse') { const ta = document.getElementById('wkClBack'); BACK = CK.parseBack(doc, ta ? ta.value : ''); CLV = ta ? ta.value : ''; redrawNow(); const t2 = document.getElementById('wkClBack'); if (t2) t2.value = CLV; return; }
  if (a === 'clApply') { let n2 = 0; (BACK || []).forEach(x => { if (CK.put(doc, x.key, x.to)) n2++; }); BACK = null; CLV = ''; { const ta = document.getElementById('wkClBack'); if (ta) ta.value = ''; } CLMSG = n2 + '곳을 반영했어요'; if (n2) touch(); CHK = null; redraw(); return; }
  if (a === 'sumAi') { if (!SUMBUSY) sumRun(); return; }
  if (a === 'polGo') { if (!POLBUSY) polRun(); return; }
  if (a === 'polAll') { const all = (POL || []).every((x, k) => POLON[k]); (POL || []).forEach((x, k) => { POLON[k] = !all; }); redraw(); return; }
  if (a === 'polApply') { const prev = []; let n2 = 0; (POL || []).forEach((x, k) => { if (!POLON[k]) return; const cur = CK.lines(doc).find(y => y.key === x.key); if (!cur || cur.text !== x.from) return; if (CK.put(doc, x.key, x.to)) { prev.push({ key: x.key, from: x.from, to: x.to }); n2++; } });
    POL = null; POLPREV = prev.length ? prev : POLPREV; POLMSG = n2 + '곳을 반영했어요'; if (n2) touch(); CHK = null; redraw(); return; }
  if (a === 'polUndo') { let n2 = 0; (POLPREV || []).forEach(x => { const cur = CK.lines(doc).find(y => y.key === x.key); if (cur && cur.text === x.to && CK.put(doc, x.key, x.from)) n2++; }); POLPREV = null; POLMSG = n2 + '곳을 다듬기 전으로 돌렸어요'; if (n2) touch(); redraw(); return; }
  if (a === 'sumUndo') { if (SUMPREV) { doc.sum = Object.assign({}, doc.sum || {}, { good: SUMPREV.good || [], risk: SUMPREV.risk || [], next: SUMPREV.next || [] }); SUMPREV = null; SUMMSG = '요약 전으로 되돌렸어요'; touch(); redraw(); } return; }
  if (a === 'cand') { const c = cands()[+b.dataset.c]; if (!c) return; doc.sum = doc.sum || {}; const L = doc.sum[c.k] = (doc.sum[c.k] || []).slice(0, 3); const j = [0, 1, 2].find(q => !L[q] || !(L[q].t || L[q].s)); if (j == null) { msg = '그 칸은 이미 3개가 찼어요 — 하나를 지우고 눌러 주세요'; redraw(); return; } L[j] = { t: c.t, s: c.s }; msg = ''; touch(); redraw(); }
}
function closeShow() { present = null; try { document.fullscreenElement && document.exitFullscreen(); } catch (x) {} redraw(); }
function onKey(e) {
  if (present == null) return;
  if (e.key === 'Escape') { e.preventDefault(); closeShow(); }
  else if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); present = Math.min(present + 1, Math.max(0, PRES_N - 1)); redraw(); }
  else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); present = Math.max(0, present - 1); redraw(); }
}
window.addEventListener('resize', () => { fitDeck(); if (present != null) redraw(); });
window.addEventListener('beforeunload', () => { if (dirty) save(); });

export const __t = { CK: () => CK, wkLabel, bump, tally, slReady: () => SLREADY, soName, toTime, nextFri, seedFirst };

const CSS = `
body.wk-on{overflow:hidden;margin:0}body.wk-on header,body.wk-on #main{display:none}
#wk{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;background:#F4F6F9;color:#111827;font:14px/1.45 'Noto Sans KR','Malgun Gothic',system-ui,sans-serif;font-variant-numeric:tabular-nums}
.wk-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px max(2vw,12px);background:#10233F;color:#fff;border-bottom:3px solid #C8A96A}
.wk-bar .sp{flex:1}.wk-tt{font-size:17px;margin-right:4px}
.wk-nav{display:flex;align-items:center;gap:6px}.wk-nav span{min-width:150px;text-align:center}.wk-nav small{opacity:.75;margin-left:4px}
.wb{border:1px solid #ffffff55;background:#ffffff1a;color:#fff;border-radius:10px;padding:7px 12px;font:700 14px inherit;font-family:inherit;cursor:pointer;text-decoration:none;white-space:nowrap}
.wb:disabled{opacity:.35;cursor:default}.wb.pri{background:#C8A96A;border-color:#C8A96A;color:#10233F}.wb.on{background:#fff;color:#10233F}
.wk-tabs{display:flex;gap:4px}.wk-sv{opacity:.8;min-width:90px;text-align:right}
.wk-msg{margin:10px auto 0;max-width:1240px;padding:10px 14px;border-radius:10px;background:#FDE2E2;color:#8B1C1C;font-weight:700}
.wk-body{flex:1;overflow:auto;padding:16px max(2vw,12px) 60px}
.wk-empty{text-align:center;color:#4B5563;padding:40px}
.wk-prep{max-width:1240px;margin:0 auto;display:flex;flex-direction:column;gap:14px}
.wk-card{background:#fff;border:1px solid #E0E5EC;border-radius:16px;padding:16px 18px}
.wk-card h2{margin:0 0 6px;font-size:16px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}.wk-card h2 i{font-style:normal;width:24px;height:24px;border-radius:50%;background:#10233F;color:#fff;font-size:12px;display:inline-flex;align-items:center;justify-content:center}
.wk-card h2 small{font-weight:400;color:#4B5563;font-size:12.5px}
.tag{font-size:11.5px;font-weight:700;border-radius:99px;padding:2px 9px}.tag.ok{background:#E6F4EA;color:#1E8E3E}.tag.wait{background:#FFF4DA;color:#8A5A00}
.wk-note{margin:4px 0 8px;font-size:13px;color:#4B5563}.wk-note.err,.err{color:#B23A48}.warn{color:#8A5A00;font-weight:700}.mu{color:#6B7A8C}
.wk-kpi{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:8px 0 12px}.wk-kpi div{background:#F2F5FA;border-radius:12px;padding:10px 12px}.wk-kpi b{display:block;font-size:22px}.wk-kpi b small{font-size:13px;margin-left:2px}.wk-kpi span{font-size:12px;color:#4B5563}
.up{color:#1E7A55}.dn{color:#9B3B3B}
.wk-t{width:100%;border-collapse:collapse;font-size:13.5px}.wk-t th,.wk-t td{padding:7px 4px;text-align:center;border-bottom:1px solid #E0E5EC}
.wk-t thead th{background:#0B2A4A;color:#fff;font-weight:700}.wk-t thead th small{display:block;font-weight:400;font-size:11px;opacity:.8}
.wk-t thead th.sat{color:#9CC3FF}.wk-t thead th.sun{color:#FFB3B3}
.wk-t th.l{text-align:left;padding-left:10px;color:#0B2A4A;background:#EEF3F7;width:120px}.wk-t thead th.l{background:#0B2A4A;color:#fff}.wk-t th.l small{margin-left:6px;font-weight:400;color:#6B7A8C;font-size:11px}
.wk-t .av{background:#F6EFE3;font-weight:800}.wk-t thead .av{background:#B8894A}
.wk-t td.ed{padding:3px 2px}.wk-t td.ed input{width:100%;max-width:72px;box-sizing:border-box;border:1px solid transparent;border-radius:6px;background:transparent;text-align:center;font:inherit;font-variant-numeric:tabular-nums;padding:5px 2px;color:#111827}
.wk-t td.ed input::placeholder{color:#111827;opacity:1}.wk-t td.ed input:hover{border-color:#C9D3DF;background:#fff}.wk-t td.ed input:focus{outline:none;border-color:#1D3A6E;background:#fff}.wk-t td.ed input:focus::placeholder{color:#9AA6B4}
.wk-t td.ed.ov input{background:#FFF4CC;border-color:#E8C65A;font-weight:800;color:#7A4E00}
.wk-lbl{display:block;margin:12px 0 4px;font-weight:700;font-size:13px}.wk-lbl small{font-weight:400;color:#6B7A8C}
.wk-in{width:100%;box-sizing:border-box;font:14px inherit;font-family:inherit;border:1.5px solid #E0E5EC;border-radius:10px;padding:7px 10px;background:#fff;color:#111827}
.wk-in:focus{outline:3px solid #2F6FD033;border-color:#2F6FD0}.wk-in.sm{font-size:13px;padding:5px 8px}.wk-in.t{font-weight:700}.wk-in.tp{flex:0 0 118px;font-weight:700;color:#0B2A4A;background:#F4F6F9}.wk-in.sub{font-size:13px;color:#374151;resize:vertical;margin-top:4px}
.wk-ptabs{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 12px}.wk-ptabs button{border:0;border-radius:99px;padding:7px 14px;background:#F2F5FA;font:700 13px inherit;font-family:inherit;color:#4B5563;cursor:pointer}
.wk-ptabs button.on{background:#10233F;color:#fff}.wk-ptabs em{font-style:normal;font-weight:400;font-size:11.5px;margin-left:4px}.wk-ptabs em.ok{color:#1E8E3E;font-weight:800}
.wk-two{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.wk-colh{font-size:13px;font-weight:800;padding:8px 10px;border-radius:10px 10px 0 0;color:#fff;background:#0B2A4A}.wk-colh.nxt,.wk-colh.tl{background:#145C72}.wk-colh.rd{background:#9B3B3B}
.wk-list{border:1px solid #E0E5EC;border-top:0;border-radius:0 0 10px 10px}
.wk-it{padding:10px 12px;border-bottom:1px solid #E0E5EC}.wk-it.drop{opacity:.45}
.wk-it .h{display:flex;gap:6px;align-items:center}
.wk-it .tg{border:1px solid #E0E5EC;background:#fff;border-radius:99px;font:700 11.5px inherit;font-family:inherit;padding:4px 9px;color:#6B7A8C;cursor:pointer;white-space:nowrap}.wk-it .tg.on{background:#F2F5FA;color:#10233F;border-color:#10233F}
.wk-it .ic{border:0;background:none;font-size:15px;color:#6B7A8C;cursor:pointer;padding:4px}
.seg{display:flex;gap:4px;margin-top:8px}.seg button{flex:1;border:1px solid #E0E5EC;background:#fff;border-radius:8px;padding:6px 0;font:700 12.5px inherit;font-family:inherit;color:#4B5563;cursor:pointer}
.seg button.on.done{border-color:#1E8E3E;background:#E6F4EA;color:#1E8E3E}.seg button.on.cont{border-color:#2F6FD0;background:#E8F0FC;color:#2F6FD0}.seg button.on.part{border-color:#8A5A00;background:#FFF4DA;color:#8A5A00}.seg button.on.drop{border-color:#B23A48;background:#FBEAEC;color:#B23A48}
.wk-it .seg+.wk-in{margin-top:6px}
.wk-list .add{display:flex;gap:14px;padding:10px 12px}.wk-list .add button{border:0;background:none;color:#1D3A6E;font:700 13px inherit;font-family:inherit;cursor:pointer}
.wk-pick{display:flex;flex-wrap:wrap;gap:6px;padding:0 12px 12px}.wk-pick button,.chip{border:1px solid #E0E5EC;background:#F2F5FA;border-radius:99px;padding:4px 10px;font:600 12.5px inherit;font-family:inherit;cursor:pointer;margin:2px}
.wk-acts{display:flex;flex-direction:column}.wk-act{display:grid;grid-template-columns:1fr 70px 220px 140px;gap:10px;align-items:center;padding:8px 0;border-top:1px solid #E0E5EC}.wk-act .pc{font-weight:800;font-size:16px;text-align:right}
.wk-up{border:1px solid #E0E5EC;border-radius:12px;padding:12px}.wk-up p{margin:6px 0;font-size:13px}
.wb2{display:inline-block;border:1px solid #1D3A6E;background:#1D3A6E;color:#fff;border-radius:10px;padding:7px 12px;font:700 13px inherit;font-family:inherit;cursor:pointer}.wb2.sec{background:#fff;color:#111827;border-color:#E0E5EC}
.wk-un ul{max-height:200px;overflow:auto;font-size:12.5px;color:#374151;padding-left:18px}.wk-un .row,.wk-ph .row{display:flex;gap:6px;align-items:center;margin-top:6px}.wk-un select,.wk-ph select{border:1.5px solid #E0E5EC;border-radius:10px;padding:6px;font:13px inherit;font-family:inherit}
.wk-ph{border:1px solid #E0E5EC;border-radius:12px;padding:10px;margin-bottom:10px}.dgh{cursor:grab}.dgh:active{cursor:grabbing}.wk-ph .pgn.dgh{display:flex;align-items:center;gap:6px;margin:-10px -10px 6px;padding:8px 10px;border-radius:12px 12px 0 0;background:#F4F6F9;border-bottom:1px solid #E0E5EC}.wk-ph .pgn.dgh:hover{background:#E8EDF4}
.grip{font-style:normal;cursor:grab;color:#6B7A8C;font-size:20px;line-height:1;padding:2px 4px;user-select:none;border-radius:6px}.grip:hover{background:#E8EDF4;color:#10233F}.grip:active{cursor:grabbing}
.dg-src{opacity:.4}.dg-b{box-shadow:inset 0 3px 0 #C8A96A}.dg-a{box-shadow:inset 0 -3px 0 #C8A96A}.wk-ord li.dg-b{box-shadow:inset 3px 0 0 #C8A96A}.wk-ord li.dg-a{box-shadow:inset -3px 0 0 #C8A96A}.wk-obar.dg-b,.wk-obar.dg-a{outline:3px solid #C8A96A}
.wk-it .h .grip{align-self:center}.wk-ph .pgn{font-weight:800;color:#10233F;font-size:13.5px}.wk-ph .pgn small{color:#6B7A8C;font-weight:600}.wk-ph textarea{margin-top:6px}
.wk-phg h2 i{width:auto!important;min-width:24px;padding:0 7px;border-radius:99px!important;box-sizing:border-box}.wb2.phgadd{display:block;width:100%;padding:14px;font-size:15px;background:#F4F6F9;color:#10233F;border:2px dashed #C8A96A}.phg-h{margin:4px 0 10px}.phg-h .wk-in{max-width:420px}
.wb2.pgadd{display:block;width:100%;padding:12px;font-size:14.5px;background:#fff;color:#1D3A6E;border:2px dashed #1D3A6E}.wb2:disabled{opacity:.35;cursor:default}
.wk-ord{list-style:none;margin:8px 0 10px;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:6px 10px}.wk-ord li{display:flex;align-items:center;gap:8px;border:1px solid #E0E5EC;border-radius:10px;padding:5px 6px 5px 10px;background:#fff}
.wk-ord li b{min-width:22px;color:#6B7A8C;font-size:12.5px}.wk-ord li span:not(.ob){flex:1;min-width:0;font-size:13.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ob{display:flex;gap:4px}.ob .wb2{padding:4px 10px}
.wk-obar{width:calc(1280px * var(--k));box-sizing:border-box;display:flex;align-items:center;gap:10px;margin-bottom:-10px;padding:6px 10px;background:#fff;border:1px solid #E0E5EC;border-radius:10px;font-size:13.5px}.wk-obar span:not(.ob){flex:1;font-weight:700;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wk-obar b{color:#6B7A8C;font-size:12.5px}.wk-obar.fl{outline:3px solid #C8A96A}.wk-ph .thumbs{display:flex;gap:10px;flex-wrap:wrap;margin-top:10px}
.wk-ph .th{width:200px;display:flex;flex-direction:column;gap:4px}.wk-ph .th .im{background:#F2F5FA;border-radius:8px;overflow:hidden;max-height:200px}.wk-ph .th img{width:100%;height:100%;object-fit:contain;display:block}
.wk-ph .th.add{height:140px;border:2px dashed #C9D2DE;border-radius:10px;align-items:center;justify-content:center;color:#1D3A6E;font-weight:700;cursor:pointer}
.wk-chk{list-style:none;margin:10px 0;padding:0;display:flex;flex-direction:column;gap:6px;max-height:420px;overflow:auto}.wk-chk li{border:1px solid #E0E5EC;border-left:4px solid #8A5A00;border-radius:8px;padding:7px 10px;display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center;background:#fff}
.wk-chk li.fx{border-left-color:#2F6FD0}.wk-chk li b{font-size:12.5px;color:#4B5563;font-weight:700}.wk-chk li span{grid-column:1;font-size:13.5px}.wk-chk li .df{grid-column:1;font-size:13.5px;display:flex;flex-wrap:wrap;gap:4px 10px}.wk-chk li button{grid-column:2;grid-row:1/span 3}
.wk-chk del{color:#B23A48;text-decoration:line-through}.wk-chk ins{color:#1E8E3E;text-decoration:none;font-weight:700}.wk-chk q{color:#4B5563}.wk-card .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.wk-inc{display:inline-flex;align-items:center;gap:5px;font-size:13px;font-weight:600;color:#1B2A40;margin:0 6px;cursor:pointer;padding:3px 10px;border:1px solid #D5DCE5;border-radius:999px;background:#F6F8FB}#wkSum.off>*:not(h2){opacity:.45}.wk-cl,.wk-pol{margin-top:14px;padding-top:12px;border-top:1px dashed #D5DCE5;display:flex;flex-direction:column;gap:8px}.wk-pol .pk{display:flex;align-items:center;gap:6px;cursor:pointer}.wk-note.ok{color:#1E8E3E;font-weight:700}
.sm-do{margin:4px 0 10px}.sm-do .wb2{font-size:14px;padding:9px 16px}
.wk-sum{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.sm-it{display:flex;gap:8px;padding:8px;border:1px solid #E0E5EC;border-top:0}.sm-it>b{width:20px;height:20px;border-radius:50%;background:#10233F;color:#fff;font-size:11px;display:flex;align-items:center;justify-content:center;flex:none;margin-top:6px}.sm-it>div{flex:1;display:flex;flex-direction:column;gap:4px}
@media (max-width:1150px){.wk-act{grid-template-columns:1fr 60px}.wk-act .mu{grid-column:1/-1}}
@media (max-width:820px){.wk-kpi{grid-template-columns:repeat(3,1fr)}.wk-two,.wk-sum{grid-template-columns:1fr}.wk-t{font-size:12px}.wk-tt{display:none}}
/* ---------- 슬라이드 (1280×720, 리디자인 규칙) */
.zin{position:relative}
.wk-deck{--k:1;display:flex;flex-direction:column;align-items:center;gap:calc(18px)}
.wk-deck .sl{zoom:var(--k)}
.zin .kk{font-size:12px;font-weight:700;letter-spacing:2px;color:#96702F}
.zin h1{margin:6px 0 4px;font-size:29px;color:#0B2A4A;font-weight:800}.zin h1.sm{font-size:24px}
.zin .mu{color:#6B7A8C}.sl .up{color:#1E7A55}.sl .dn{color:#9B3B3B}
.slb{position:absolute;right:0;top:14px;text-align:right;font-size:12.5px;color:#5d6676;line-height:1.5}.slb b{color:#14233f}
.slk{display:flex;gap:8px;margin:8px 0 6px;padding-top:6px;border-top:2px solid #14233f}.slk div{flex:1;border:1px solid #dfe3ea;border-top:3px solid #14233f;padding:3px 10px;background:#fafbfd}.slk div.acc{border-top-color:#d66224}
.slk small{display:block;font-size:11px;color:#6b7383}.slk b{font-size:20px;color:#14233f}.slk b em{font-style:normal;font-size:11.5px;color:#6b7383;font-weight:400;margin-left:4px}
.slt5{display:grid;grid-template-columns:repeat(5,1fr);gap:4px 6px;margin-bottom:6px}.slt5 p{grid-column:1/-1;margin:0;font-size:12.5px;color:#5d6676}.slt5 p small{font-size:11.5px}
.slt5 p{font-weight:700;color:#14233f}.slt5 p small{font-weight:400;color:#6b7383}
.slt5 div{border:1px solid #dfe3ea;border-radius:4px;min-width:0;overflow:hidden}.slt5 b{display:flex;align-items:center;gap:4px;font-size:12.5px;color:#14233f;white-space:nowrap;background:#f3f5f9;border-bottom:1px solid #dfe3ea;padding:3px 7px}
.slt5 b i{font-style:normal;flex:none;width:15px;height:15px;line-height:15px;text-align:center;border-radius:50%;background:#14233f;color:#fff;font-size:10px}.slt5 b em{font-style:normal;margin-left:auto;color:#d66224}
.slt5 span{display:flex;gap:6px;padding:0 7px;font-size:11.5px;line-height:17px;color:#3a4252;white-space:nowrap}.slt5 span:nth-of-type(1){padding-top:2px}.slt5 span:last-child{padding-bottom:3px}.slt5 u{text-decoration:none;margin-left:auto;font-weight:700;color:#14233f}
.slt{font-size:12.5px;color:#5d6676;margin-bottom:5px}.chip2{display:inline-block;border:1px solid #dfe3ea;border-radius:10px;padding:0 8px 0 2px;margin-left:4px;color:#1d2433}.chip2 i{font-style:normal;display:inline-block;width:15px;height:15px;line-height:15px;text-align:center;border-radius:50%;background:#14233f;color:#fff;font-size:10px;margin-right:3px}.chip2 b{color:#d66224}
table.slg{width:100%;border-collapse:collapse;table-layout:fixed;font-size:11.5px}table.slg th{background:#14233f;color:#fff;font-weight:600;padding:1px 2px;font-size:11px}table.slg th small{display:block;font-weight:400;font-size:9px;color:#c9d2e3;line-height:1}table.slg th.rh{background:#b8862b}
table.slg td{text-align:center;padding:0 3px;border-bottom:1px solid #edf0f4;height:16.4px;line-height:16px;white-space:nowrap;overflow:hidden}
table.slg td.z{color:#c3c8d1}table.slg td.nz{color:#7a2e08;font-weight:700}table.slg td.tm{text-align:left;color:#3a4252}
table.slg td.band{background:#f3f5f9;border-right:1px solid #dfe3ea;color:#14233f;font-weight:700;font-size:11px;white-space:normal;line-height:1.3}table.slg td.band em{display:block;font-style:normal;font-weight:400;color:#6b7383;font-size:10px}
table.slg tr.bs td{border-top:1.5px solid #14233f}table.slg td.tot{text-align:left;font-weight:700;color:#14233f}
.br{display:inline-block;width:44px;height:6px;background:#eef1f5;vertical-align:middle;margin-right:4px}.br>i{display:block;height:6px;background:#14233f}
table.slg td.rk{text-align:left;padding:0 7px;text-overflow:ellipsis;border-left:1px solid #edf0f4}table.slg td.rk b{float:right;color:#6b7383;font-size:10.5px}table.slg td.r1{font-weight:700;color:#14233f;background:#fbf6ec}table.slg td.r1 b{color:#b8862b}table.slg td.r3{color:#5d6676}table.slg td.e{color:#c3c8d1;text-align:center}
table.slg tfoot td{background:#14233f;color:#fff;font-weight:700;height:16px}
.wk-show{position:fixed;inset:0;z-index:90;background:#000;cursor:pointer}.wk-show .stage{position:absolute;left:50%;top:50%;transform-origin:center}.wk-show .sl{box-shadow:none}
.wk-show .hint{position:absolute;right:14px;bottom:10px;color:#ffffff55;font-size:12px}
.wk-print{display:none}.wk-off{position:fixed;left:-30000px;top:0;visibility:hidden;display:block}.wk-off .sl{margin-bottom:10px}
@media print{
  @page{size:1280px 720px;margin:0}
  html,body{background:#fff!important;overflow:visible!important}
  body.wk-on>*:not(#wk){display:none!important}
  body.wk-on{margin:0!important;padding:0!important}body.wk-on>#wk{position:static!important;display:block!important;background:#fff}#wk>*:not(.wk-print):not(.wk-off){display:none!important}   /* 정비보고서 인쇄 규칙(body>*:not(#pv) 숨김)보다 앞서게 */
  .wk-print{display:block!important}.wk-print .sl:last-child{page-break-after:auto!important;break-after:auto!important}.wk-print .sl{box-shadow:none;contain:strict;break-inside:avoid;page-break-after:always;break-after:page;-webkit-print-color-adjust:exact;print-color-adjust:exact}
}
`;
