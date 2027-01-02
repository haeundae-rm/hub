// hub/jbr/unies.js — 📝 유니에스 일일업무보고 (오후 4시 이후) (2026-12-04 소장님)
// 허브 📱 현장관리 → 「보고서 열기」 = 정비보고서 화면을 ?view=unies 로 엶 (정비보고서 격자는 안 그림 — 같은 로그인 · 같은 자료 · 같은 계산만 씀)
// 양식 = 소장님 「유니에스 일일업무보고 리디자인.xlsx」 (01 전체 인원 · 02 인도급 · 03 유닛 · 04 주간 객실정비 · 05 서포트 · 06 특이사항)
// 자동으로 채우는 것
//   · 정비 실수 · 출근 인원 · 평균 정비 = 정비보고서 화면 위 숫자와 같은 계산 (calc: 정비수 = 금일 정비수 + 로얄 × 2 유닛, 출근 = 「정비 인원」, 평균 = 「인당」)
//     → 정비보조(더티) 등 룸메이드 명단 밖 분: 출근에서 빠지고(정비보고서와 같음), 그분이 한 방도 정비 실수에서 뺌
//   · H/K 출근 = 하우스맨 근무 스케줄 hksched/{YYYY-MM} 그날 근무(A · E · C · B · D) — 관리자 줄 포함 · H/K 현원 = 관리자 + 하우스맨 수
//   · R/M 현원 = 룸메이드 스케줄 HK 전파 사본(rmsched_hk) 그날까지 가장 최근 명단 (퇴사 표시 · 교육생 자리 뺌)
// 손으로 넣는 것 (✏ 수정): 점유율 · 15시 정비율 · 비고 · 특이사항. TO · 미화(P/A) · 사우나(S/N) · 기준유닛 · 미만 · 교육생은 한 번 넣으면 다음 날로 이어짐 (상시 인원)
// 손으로 고친 자동 칸(출근 인원 등)은 그날 값으로 저장 → 이후 자동 갱신이 덮어쓰지 않음. 칸을 비우고 저장하면 다시 자동
// 저장: jbr/cfg-{YYYY-MM}.unies.{YYYY-MM-DD} = { 키: 값 } (규칙 v32 그대로 — 관리자 · 하우스키퍼 쓰기 가능, 규칙 바꿀 것 없음)
import * as S from '../../rm/app/store.js';

const $ = s => document.querySelector(s);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const seoul = (t = Date.now()) => new Date(t + 9 * 3600e3);
let TODAY = seoul().toISOString().slice(0, 10);
const addD = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const dow = d => new Date(d + 'T00:00:00Z').getUTCDay();
const md = d => +d.slice(5, 7) + '/' + +d.slice(8);
const WORK = ['A', 'E', 'C', 'B', 'D'];

// 엑셀 리디자인본 값이 처음 기본값 (한 번 고치면 그 값이 다음 날로 이어짐)
const DEF = { paHy: 13, paIn: 10, snHy: 8, snIn: 6, std: 9, rmLo: 0, rmTr: 0 };
// TO 고정 (12/4 소장님): 사우나 8 · 미화 13 · 룸메이드 45 · 하우스맨 11 = 총 77 — 수정 칸 없음 (바뀌면 여기만 고침)
const TO = { hkTo: 11, paTo: 13, snTo: 8, rmTo: 45 };
const TO_ALL = TO.hkTo + TO.paTo + TO.snTo + TO.rmTo;
const CARRY = Object.keys(DEF);
const TEXT = ['n1', 'nHk', 'nPa', 'nSn', 'nRm', 'nSup', 'tIn', 'tCl', 'tEt'];
const PCT = ['occ', 'r15'];

let ctx = null, day = TODAY, edit = false, draft = {}, busy = false, msg = '';
const UN = {}, HKS = {}, subs = {};

export function start(c) {
  ctx = c; window.UNIES = { redraw, editing: () => edit };
  document.body.classList.add('unies-on');
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'un'; el.hidden = true; document.body.appendChild(el);
  document.title = '📝 유니에스 일일업무보고';
  el.addEventListener('click', onClick);
  el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); save(); } }, false);
  // 12/4 소장님: 출근 인원 등을 치는 순간 인당(평균 정비) · 합계가 바로 다시 계산되게 (저장 전에도). 글 칸(비고)은 그대로
  //   12/4 소장님 「출근 10 → 인당 89」: 치는 도중 화면 전체를 다시 그리면 휴대폰 · 한글 입력기에서 첫 글자 뒤 칸이 바뀌어 「1」만 들어가는 일 → 입력 칸은 그대로 두고 숫자 글자만 바꿈
  el.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.k; if (k && !TEXT.includes(k)) live(); });
  window.addEventListener('resize', fit);
  redraw();
}

// ---------- 자료
function need(m) {
  if (subs[m]) return; subs[m] = 1;
  S.listenDoc('jbr/cfg-' + m, x => { UN[m] = (x && x.unies) || {}; redraw(); }, () => {});
  S.listenDoc('hksched/' + m, x => { HKS[m] = x || null; redraw(); }, () => { HKS[m] = null; });
}
const mon = ds => addD(ds, -((dow(ds) + 6) % 7));
const recOf = ds => ((UN[ds.slice(0, 7)] || {})[ds]) || {};
const has = v => v != null && v !== '';
function raw(ds, k) { const d = draft[ds]; if (d && k in d) return d[k]; return recOf(ds)[k]; }
const num = v => (has(v) && isFinite(+v) ? +v : null);
// 이어지는 값: 그날 → 그 전 날들 중 가장 최근에 넣은 값 → 기본값
function carry(ds, k) {
  const v = raw(ds, k); if (has(v)) return +v;
  const ks = [].concat(...Object.values(UN).map(o => Object.keys(o))).filter(d => d < ds).sort().reverse();
  for (const d of ks) { const x = recOf(d)[k]; if (has(x)) return +x; }
  return DEF[k];
}
// 정비보고서 그날 숫자 (화면 위 「금일 정비수 · 로얄 · 정비 인원 · 인당」과 같은 calc)
function jb(ds) {
  const P = window.JBR && window.JBR.data && window.JBR.data(); if (!P || !P.days) return null;
  const x = P.days[ds]; if (!x || x.virtual || ds > TODAY) return null;
  try { const c = window.JBR.calc(ds); if (!c.asg) return null; const ros = window.JBR.roster(ds) || [];
    const help = Object.keys(c.per).filter(p => !ros.includes(p)).reduce((t, p) => t + c.per[p], 0);   // 정비보조(더티) 등 명단 밖 분이 한 방은 뺌 (12/4 소장님 「더티 근무자는 반영하지 말아줘」)
    return { n: c.fam + c.roy * 2 - help, ppl: c.ppl }; } catch (e) { return null; }
}
const pplOf = ds => { const o = num(raw(ds, 'ppl')); if (o != null) return o; const j = jb(ds); return j ? j.ppl : null; };
// 하우스맨 근무 스케줄: 그날 근무 코드(A · E · C · B · D)인 분 (관리자 줄 = 칸이 비면 A, 스케줄 화면과 같음)
function hk(ds) {
  const doc = HKS[ds.slice(0, 7)]; if (!doc) return null;
  const d = +ds.slice(8), staff = doc.staff || [], mgrs = doc.managers || [], mgr = doc.mgr || {}, grid = doc.grid || {}, forced = doc.forced || {}, locks = doc.locks || {};
  const code = n => (locks[n] || {})[d] || ((forced[n] || []).includes(d) ? 'O' : (grid[n] || [])[d - 1] || '');
  if (!staff.length && !mgrs.length) return null;
  const inN = staff.filter(s => WORK.includes(code(s.name))).length + mgrs.filter(n => WORK.includes((mgr[n] || {})[d] || 'A')).length;
  return { hy: staff.length + mgrs.length, in: Object.keys(grid).length ? inN : null };
}
// 룸메이드 현원: 그날까지 가장 최근 HK 전파 사본의 명단 (퇴사 표시 · 교육생 자리 뺌)
function rmHyAuto(ds) {
  const L = ((window.__jbr && window.__jbr.hks && window.__jbr.hks()) || []).filter(x => x && x.date && x.date <= ds && Array.isArray(x.all) && x.all.length).sort((a, b) => (a.date < b.date ? 1 : -1));
  return L.length ? L[0].all.filter(x => x && x.n && !x.out && !/교육생/.test(x.n)).length : null;
}
const autoOf = (ds, k) => k === 'ppl' ? (jb(ds) || {}).ppl : k === 'hkHy' ? (hk(ds) || {}).hy : k === 'hkIn' ? (hk(ds) || {}).in : k === 'rmHy' ? rmHyAuto(ds) : null;
const valA = (ds, k) => { const o = num(raw(ds, k)); if (o != null) return o; const a = autoOf(ds, k); return a == null ? null : a; };
const over = (ds, k) => has(recOf(ds)[k]);

// ---------- 그리기
const f1 = v => (v == null || !isFinite(v) ? '–' : Math.round(v * 10) / 10 + '');
const f0 = v => (v == null || !isFinite(v) ? '–' : Math.round(v) + '');
const pc = v => (v == null || !isFinite(v) ? '–' : Math.round(v) + '%');
// 보기 칸 / 수정 칸
function cell(ds, k, shown, o) {
  o = o || {};
  if (!edit || o.ro) return '<span class="v' + (o.cls ? ' ' + o.cls : '') + '">' + shown + '</span>';
  const r = raw(ds, k), isAuto = !CARRY.includes(k) && !PCT.includes(k) && !TEXT.includes(k) && k !== 'supB' && k !== 'supD' && k !== 'supE';
  const ph = isAuto ? (autoOf(ds, k) == null ? '' : autoOf(ds, k)) : CARRY.includes(k) ? carry(ds, k) : '';
  const val = has(r) ? r : (CARRY.includes(k) ? '' : '');
  const pct = PCT.includes(k);   // 12/4 소장님: 점유율 · 15시 정비율은 숫자만 쳐도 % (칸 옆에 % 늘 보임, 「96%」로 쳐도 됨)
  return (pct ? '<span class="upw">' : '') + '<input class="ui' + (isAuto && has(recOf(ds)[k]) ? ' ov' : '') + (CARRY.includes(k) && has(r) ? ' set' : '') + '" data-ds="' + ds + '" data-k="' + k + '" inputmode="decimal" value="' + esc(val) + '" placeholder="' + esc(ph) + '" aria-label="' + esc(o.lbl || k) + '">' + (pct ? '<i>%</i></span>' : '');
}
function tcell(ds, k, ph) {
  const v = raw(ds, k) || '';
  if (edit) return '<textarea class="ut" data-ds="' + ds + '" data-k="' + k + '" rows="' + Math.max(1, Math.min(4, String(v).split('\n').length)) + '" placeholder="' + esc(ph || '') + '">' + esc(v) + '</textarea>';
  return esc(v).replace(/\n/g, '<br>');
}
function paper(ds) {
  const hkHy = valA(ds, 'hkHy'), hkIn = valA(ds, 'hkIn'), rmHy = valA(ds, 'rmHy'), rmIn = pplOf(ds);
  const C = k => carry(ds, k);
  const n0 = v => (v == null ? 0 : v);
  const hyAll = n0(hkHy) + C('paHy') + C('snHy') + n0(rmHy), inAll = n0(hkIn) + C('paIn') + C('snIn') + n0(rmIn);
  const inTo = TO.hkTo + TO.paTo + TO.snTo;
  const w = dow(ds);
  let h = '<div class="un-hd"><div><small>HANWHA RESORT HAEUNDAE · 객실과</small><h1>일일 업무 보고</h1><p>인원 및 객실정비 현황</p></div>' +
    '<div class="un-dt"><b class="num">' + ds.slice(5).replace('-', '.') + '</b><span>' + ds.slice(0, 4) + ' · ' + WD[w] + '요일</span></div></div>';
  // 01
  const n1 = raw(ds, 'n1');
  h += sec('01', '전체 인원 현황') + '<div class="un-kpi">' +
    [['TO', '<span class="v">' + TO_ALL + '</span>'], ['현원', '<span class="v">' + hyAll + '</span>'], ['출근', '<span class="v">' + inAll + '</span>'], ['휴무 · 연차', '<span class="v">' + (hyAll - inAll) + '</span>'],
      ['출근율', '<span class="v gd">' + (hyAll ? Math.round(inAll / hyAll * 1000) / 10 : 0) + '<i>%</i></span>']].map(x => '<div><small>' + x[0] + '</small>' + x[1] + '</div>').join('') + '</div>' +
    '<p class="un-sub">TO 구성 &nbsp;인도급 <b>' + inTo + '</b>명 · 유닛 <b>' + TO.rmTo + '</b>명</p>' +
    (edit || has(n1) ? '<div class="un-note"><span>비고</span><div>' + tcell(ds, 'n1', '전체 인원 비고') + '</div></div>' : '');
  // 02 인도급
  const rows = [['H/K', 'hk', 'hkTo', 'hkHy', 'hkIn', 'nHk'], ['P/A', 'pa', 'paTo', 'paHy', 'paIn', 'nPa'], ['S/N', 'sn', 'snTo', 'snHy', 'snIn', 'nSn']];
  const vHy = r => (r[1] === 'hk' ? hkHy : C(r[3])), vIn = r => (r[1] === 'hk' ? hkIn : C(r[4]));
  const showN2 = edit || rows.some(r => has(raw(ds, r[5])));
  h += sec('02', '인도급') + '<table class="un-t"><thead><tr><th class="l">구분</th><th>TO</th><th>현원</th><th>출근</th><th>휴무 · 연차</th>' + (showN2 ? '<th class="nt">비고</th>' : '') + '</tr></thead><tbody>' +
    rows.map(r => '<tr><th class="l"><i class="dot ' + r[1] + '"></i>' + r[0] + '</th><td>' + '<span class="v">' + TO[r[2]] + '</span>' + '</td><td>' + cell(ds, r[3], f0(vHy(r)), { lbl: r[0] + ' 현원' }) + '</td><td>' + cell(ds, r[4], f0(vIn(r)), { lbl: r[0] + ' 출근' }) + '</td><td><span class="v">' + (vHy(r) == null || vIn(r) == null ? '–' : vHy(r) - vIn(r)) + '</span></td>' + (showN2 ? '<td class="nt">' + tcell(ds, r[5]) + '</td>' : '') + '</tr>').join('') +
    '<tr class="un-tot"><th class="l">소계</th><td>' + inTo + '</td><td>' + rows.reduce((a, r) => a + n0(vHy(r)), 0) + '</td><td>' + rows.reduce((a, r) => a + n0(vIn(r)), 0) + '</td><td>' + rows.reduce((a, r) => a + n0(vHy(r)) - n0(vIn(r)), 0) + '</td>' + (showN2 ? '<td class="nt"></td>' : '') + '</tr></tbody></table>';
  // 03 유닛
  const std = C('std'), lo = C('rmLo'), tr = C('rmTr'), showN3 = edit || has(raw(ds, 'nRm'));
  h += sec('03', '유닛 (객실정비)') + '<table class="un-t"><thead><tr><th class="l">구분</th><th>현원</th><th>기준유닛 이상<small>(' + (edit ? cell(ds, 'std', std, { lbl: '기준유닛' }) : std) + ')</small></th><th>기준유닛 미만</th><th>교육생<small>(정비 X)</small></th>' + (showN3 ? '<th class="nt">비고</th>' : '') + '</tr></thead><tbody>' +
    '<tr><th class="l"><i class="dot rm"></i>R/M</th><td>' + cell(ds, 'rmHy', f0(rmHy), { lbl: 'R/M 현원' }) + '</td><td><span class="v">' + (rmHy == null ? '–' : rmHy - lo - tr) + '</span></td><td>' + cell(ds, 'rmLo', lo, { lbl: '기준유닛 미만' }) + '</td><td>' + cell(ds, 'rmTr', tr, { lbl: '교육생' }) + '</td>' + (showN3 ? '<td class="nt">' + tcell(ds, 'nRm') + '</td>' : '') + '</tr></tbody></table>';
  // 04 주간
  const m0 = mon(ds), wk = Array.from({ length: 7 }, (_, i) => addD(m0, i));
  const R = wk.map(d => { const j = jb(d), p = pplOf(d); return { d, fut: d > TODAY, occ: num(raw(d, 'occ')), r15: num(raw(d, 'r15')), n: j ? j.n : null, ppl: p, avg: j && p ? j.n / p : null }; });
  const avg = k => { const L = R.map(r => r[k]).filter(v => v != null && isFinite(v)); return L.length ? L.reduce((a, b) => a + b, 0) / L.length : null; };
  const wc = (r, k, show) => (r.fut ? '<span class="v mu">–</span>' : k ? cell(r.d, k, show, { lbl: md(r.d) + ' ' + k }) : '<span class="v">' + show + '</span>');
  const line = (t, fn, af) => '<tr><th class="l">' + t + '</th>' + R.map(r => '<td class="' + (r.d === ds ? 'on' : '') + '">' + fn(r) + '</td>').join('') + '<td class="av">' + af + '</td></tr>';
  h += sec('04', '유닛 · 주간 객실정비 현황') + '<div class="un-wkw"><table class="un-t wk"><thead><tr><th class="l">구분</th>' +
    R.map(r => { const w2 = dow(r.d); return '<th class="' + (r.d === ds ? 'on ' : '') + (w2 === 0 ? 'sun' : w2 === 6 ? 'sat' : '') + '"><b>' + WD[w2] + '</b><small>' + md(r.d) + '</small></th>'; }).join('') + '<th class="av">주간<br>평균</th></tr></thead><tbody>' +
    line('일 점유율', r => wc(r, 'occ', pc(r.occ)), pc(avg('occ'))) +
    line('정비 실수', r => wc(r, null, f0(r.n)), f0(avg('n'))) +
    line('15시 기준<br>정비율', r => wc(r, 'r15', pc(r.r15)), pc(avg('r15'))) +
    line('출근 인원', r => wc(r, 'ppl', f0(r.ppl)), f1(avg('ppl'))) +
    line('평균 정비', r => wc(r, null, f1(r.avg)), f1(avg('avg'))) + '</tbody></table></div>';
  // 05 서포트
  const sB = num(raw(ds, 'supB')) || 0, sD = num(raw(ds, 'supD')) || 0, sE = num(raw(ds, 'supE')) || 0, showN5 = edit || has(raw(ds, 'nSup'));
  h += sec('05', '유닛 · 서포트 일용직') + '<table class="un-t"><thead><tr><th class="l">구분</th><th>총 투입</th><th>배딩</th><th>더스팅</th><th>기타</th>' + (showN5 ? '<th class="nt">비고</th>' : '') + '</tr></thead><tbody>' +
    '<tr><th class="l"><i class="dot rm"></i>서포트</th><td><span class="v">' + (sB + sD + sE) + '</span></td><td>' + cell(ds, 'supB', sB, { lbl: '배딩' }) + '</td><td>' + cell(ds, 'supD', sD, { lbl: '더스팅' }) + '</td><td>' + cell(ds, 'supE', sE, { lbl: '기타' }) + '</td>' + (showN5 ? '<td class="nt">' + tcell(ds, 'nSup') + '</td>' : '') + '</tr></tbody></table>';
  // 06 특이사항
  const T6 = [['tIn', '내부 진행'], ['tCl', '고객사 요청'], ['tEt', '비고']];
  h += sec('06', '기타 · 업무 특이사항') + (edit || T6.some(t => has(raw(ds, t[0])))
    ? '<div class="un-six">' + T6.map(t => '<div><b>' + t[1] + '</b><div class="tx">' + (tcell(ds, t[0], t[1]) || '<span class="mu">–</span>') + '</div></div>').join('') + '</div>'
    : '<p class="un-none">특이사항 없음</p>');
  const t = seoul();
  h += '<p class="un-ft">' + (ds === TODAY ? ('0' + t.getUTCHours()).slice(-2) + ':' + ('0' + t.getUTCMinutes()).slice(-2) + ' 기준 · ' : '') + '한화리조트 해운대 객실과</p>';
  return h;
}
const sec = (n, t) => '<h2 class="un-s"><i>' + n + '</i>' + t + '</h2>';

// 🕛 0시 넘김 (12/5): 오늘을 새 날로 — 쓰는 중이 아니고 옛 오늘을 보던 중이면 새 오늘로
window.addEventListener('jbr-newday', e => { const o = e.detail.old; TODAY = e.detail.t; if (!edit && day === o) day = TODAY; if (ctx) redraw(); });
let rdT = 0;
function redraw() {
  const el = document.getElementById('un'); if (!el || !ctx) return;
  const KI = window.KEEPIN;   // ✍ 12/25 한글 조합 중엔 잠깐 미룸 · 쓰던 칸은 그대로 다시 끼움
  if (edit && !busy && KI && KI.hold()) { if (!rdT) rdT = setTimeout(() => { rdT = 0; redraw(); }, 200); return; }
  if (edit && KI) KI.run(el, redrawIn, true); else redrawIn();
}
function redrawIn() {
  const el = document.getElementById('un');
  if (edit && !busy) collect();   // 실시간 갱신으로 다시 그려도 쓰던 칸이 안 지워지게
  const P = window.JBR && window.JBR.data && window.JBR.data(), role = window.__jbr && window.__jbr.role && window.__jbr.role();
  if (!P || !role) { el.hidden = true; return; }
  el.hidden = false;
  [mon(day), addD(mon(day), 6), addD(day.slice(0, 7) + '-01', -1)].forEach(d => need(d.slice(0, 7)));
  const ae = document.activeElement, keep = ae && ae.dataset && ae.dataset.k ? { ds: ae.dataset.ds, k: ae.dataset.k, s: ae.selectionStart } : null;
  const isT = day === TODAY;
  el.innerHTML = '<div class="un-bar"><a class="ub" data-back="1" href="../#field">‹ 뒤로</a>' +
    '<div class="un-nav"><button class="ds-nav ub" data-un="prev" aria-label="전날">‹</button><b>' + md(day) + ' (' + WD[dow(day)] + ')</b><button class="ds-nav ub" data-un="next" aria-label="다음 날"' + (day >= TODAY ? ' disabled' : '') + '>›</button>' + (isT ? '' : '<button class="ub" data-un="today">오늘</button>') + '</div>' +
    '<span class="sp"></span>' + (edit ? '<button class="ub" data-un="cancel">취소</button><button class="ub pri" data-un="save"' + (busy ? ' disabled' : '') + '>' + (busy ? '저장 중…' : '💾 저장') + '</button>'
      : '<button class="ub" data-un="edit">✏ 수정</button><button class="ub pri" data-un="img">🖼 이미지로 저장</button>') + '</div>' +
    (edit ? '<div class="un-help"><b>흰 칸을 눌러 고친 뒤 💾 저장.</b> 칸을 <b>비우면 자동 값</b>(흐린 숫자)으로 돌아가요. <span class="k ov">주황</span> = 손으로 고친 자동 칸 (이후 자동 갱신이 덮어쓰지 않아요) · <span class="k set">파랑</span> = 이날 넣은 상시 인원 (다음 날로 이어져요)</div>' : '') +
    (msg ? '<div class="un-msg">' + esc(msg) + '</div>' : '') +
    '<div class="un-wrap"><div id="unPaper" class="un-p' + (edit ? ' edit' : '') + '">' + paper(day) + '</div></div>';
  fit();
  if (keep) { const x = el.querySelector('[data-ds="' + keep.ds + '"][data-k="' + keep.k + '"]'); if (x) { x.focus(); try { x.setSelectionRange(keep.s, keep.s); } catch (e) {} } }
}
// 입력 칸 · 글 칸은 건드리지 않고, 계산된 숫자 글자만 새 값으로 (같은 틀이라 순서대로 맞춰 봄)
function live() {
  collect();
  const p = document.getElementById('unPaper'); if (!p) return;
  const t = document.createElement('div'); t.innerHTML = paper(day);
  const texts = root => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => (n.parentNode.closest('textarea') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) }), L = []; let n; while ((n = w.nextNode())) L.push(n); return L; };
  const A = texts(p), B = texts(t);
  if (A.length !== B.length) { redraw(); return; }
  A.forEach((n, i) => { if (n.nodeValue !== B[i].nodeValue) n.nodeValue = B[i].nodeValue; });
}
function fit() { const p = document.getElementById('unPaper'); if (p) p.classList.toggle('narrow', p.clientWidth < 600); }

// ---------- 누르기 · 저장
function collect() {
  document.querySelectorAll('#un [data-k]').forEach(x => { const ds = x.dataset.ds, k = x.dataset.k, v = PCT.includes(k) ? x.value.replace(/[%\s]/g, '') : x.value.trim(); const cur = recOf(ds)[k];
    if ((has(cur) ? String(cur) : '') === v) { if (draft[ds]) delete draft[ds][k]; return; }
    (draft[ds] = draft[ds] || {})[k] = v; });
}
async function save() {
  collect();
  const bad = [];
  Object.keys(draft).forEach(ds => Object.keys(draft[ds]).forEach(k => { const v = draft[ds][k]; if (TEXT.includes(k) || v === '') return; const n = +v;
    if (!isFinite(n) || n < 0 || (PCT.includes(k) ? n > 200 : n > 999)) bad.push(md(ds) + ' 「' + v + '」'); }));
  if (bad.length) { msg = '숫자로 넣어 주세요: ' + bad.slice(0, 3).join(', '); redraw(); return; }
  const by = (ctx.by && ctx.by()) || '';
  const byM = {}; Object.keys(draft).forEach(ds => { const ch = draft[ds]; if (!Object.keys(ch).length) return; const o = {};
    Object.keys(ch).forEach(k => { o[k] = ch[k] === '' ? null : TEXT.includes(k) ? ch[k].slice(0, 500) : +ch[k]; });
    o.at = Date.now(); o.by = by; (byM[ds.slice(0, 7)] = byM[ds.slice(0, 7)] || {})[ds] = o; });
  if (!Object.keys(byM).length) { edit = false; draft = {}; msg = ''; redraw(); return; }
  busy = true; msg = ''; redraw();
  try {
    await Promise.race([Promise.all(Object.keys(byM).map(m => S.merge('jbr/cfg-' + m, { unies: byM[m] }))), new Promise(r => setTimeout(r, 8000))]);
    Object.keys(byM).forEach(m => { UN[m] = UN[m] || {}; Object.keys(byM[m]).forEach(ds => { UN[m][ds] = Object.assign({}, UN[m][ds] || {}, byM[m][ds]); }); });
    edit = false; draft = {}; toast('저장했어요');
  } catch (e) { msg = '저장하지 못했어요 — 인터넷 연결을 확인하고 다시 눌러 주세요 (' + ((e && (e.code || e.message)) || e) + ')'; }
  busy = false; redraw();
}
function onClick(e) {
  const b = e.target.closest('[data-un]'); if (!b) return;
  const a = b.dataset.un;
  if (a === 'prev' || a === 'next' || a === 'today') { if (edit) collect(); day = a === 'today' ? TODAY : addD(day, a === 'prev' ? -1 : 1); if (day > TODAY) day = TODAY; msg = ''; redraw(); }
  else if (a === 'edit') { edit = true; draft = {}; msg = ''; redraw(); }
  else if (a === 'cancel') { edit = false; draft = {}; msg = ''; redraw(); }
  else if (a === 'save') save();
  else if (a === 'img') shot();
}
function toast(t) { if (window.JBR && window.JBR.toast) window.JBR.toast(t); }

// 🖼 이미지로 저장: 보고서 한 장을 PC 폭(760px) 그대로 2배 해상도 PNG → 휴대폰은 공유창(카톡), PC 는 내려받기
async function shot() {
  const p = document.getElementById('unPaper'); if (!p) return;
  toast('이미지 만드는 중…');
  let SN; try { SN = await import('../sched/snap.js?v=' + ctx.ver); var h2c = await SN.load(); } catch (e) { toast('이미지 도구를 불러오지 못했어요 (인터넷 연결 확인)'); return; }
  const wrap = document.createElement('div'); wrap.className = 'un-shot';
  const cl = p.cloneNode(true); cl.classList.remove('narrow', 'edit'); cl.removeAttribute('id'); wrap.appendChild(cl); document.body.appendChild(wrap);
  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const cv = await h2c(wrap, { scale: 2, backgroundColor: '#EEF1F4', logging: false });
    const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
    await SN.deliver(blob, '유니에스_일일업무보고_' + day + '.png', '유니에스 일일업무보고 ' + md(day));
  } catch (e) { toast('이미지를 만들지 못했어요: ' + ((e && e.message) || e)); }
  finally { wrap.remove(); }
}

const CSS = `
body.unies-on{overflow:hidden}body.unies-on header{display:none}
#un{position:fixed;inset:0;z-index:60;overflow:auto;background:#EEF1F4;color:#14213A;font:14px/1.45 'Noto Sans KR',system-ui,sans-serif;-webkit-overflow-scrolling:touch}
#un .num,#un .v,#un td,#un .un-kpi{font-variant-numeric:tabular-nums}
.un-bar{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px max(2vw,12px);background:#0B2A4A;color:#fff}
.un-bar .sp{flex:1}
.un-nav{display:flex;align-items:center;gap:6px}.un-nav b{min-width:74px;text-align:center;font-size:15px}
.ub{border:1px solid #ffffff55;background:#ffffff1a;color:#fff;border-radius:9px;padding:6px 12px;font:700 14px inherit;cursor:pointer;text-decoration:none;white-space:nowrap}
.ub[data-back]{border:1px solid #D5DDE8;border-radius:99px;background:#fff;color:#1D3A6E;padding:8px 15px 9px 11px;line-height:1}
.ub:disabled{opacity:.35;cursor:default}.ub.pri{background:#B8894A;border-color:#B8894A}
.un-help{max-width:760px;margin:12px auto 0;padding:10px 14px;border-radius:10px;background:#FFF8EC;border:1px solid #F0D3A6;color:#6B4A12;font-size:13px}
.un-help .k{display:inline-block;padding:0 6px;border-radius:5px;border:2px solid}.un-help .k.ov{border-color:#E8730C}.un-help .k.set{border-color:#5B8DEF}
.un-msg{max-width:760px;margin:12px auto 0;padding:10px 14px;border-radius:10px;background:#FDE2E2;color:#8B1C1C;font-weight:700}
.un-wrap{padding:16px 12px 40px}
.un-p{max-width:760px;margin:0 auto;background:#fff;border-radius:18px;box-shadow:0 1px 2px #0B2A4A14,0 8px 28px #0B2A4A12;padding:30px 32px 18px}
.un-hd{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;padding-bottom:16px;border-bottom:2px solid #0B2A4A}
.un-hd small{display:block;font-size:10.5px;letter-spacing:.12em;color:#B8894A;font-weight:800}
.un-hd h1{margin:4px 0 2px;font-size:26px;font-weight:900;color:#0B2A4A;letter-spacing:-.5px}
.un-hd p{margin:0;color:#64748B;font-size:13px}
.un-dt{text-align:right}.un-dt b{display:block;font:800 28px/1 Inter,'Noto Sans KR',sans-serif;color:#0B2A4A;letter-spacing:-.5px}.un-dt span{font-size:12.5px;color:#64748B}
.un-s{display:flex;align-items:center;gap:8px;margin:22px 0 9px;font-size:15px;font-weight:800;color:#0B2A4A}
.un-s i{font:800 12px Inter,sans-serif;font-style:normal;color:#B8894A;border:1.5px solid #E3CFA9;border-radius:6px;padding:1px 6px}
.un-kpi{display:grid;grid-template-columns:repeat(5,1fr);border:1px solid #E2E8F0;border-radius:12px;overflow:hidden}
.un-kpi>div{padding:10px 8px 11px;text-align:center;border-left:1px solid #E2E8F0}.un-kpi>div:first-child{border-left:0}
.un-kpi small{display:block;font-size:12px;color:#64748B;font-weight:600}
.un-kpi .v{display:block;font:800 24px/1.25 Inter,'Noto Sans KR',sans-serif;color:#0B2A4A}.un-kpi .v.gd{color:#B8894A}.un-kpi .v i{font-style:normal;font-size:15px;margin-left:1px}
.un-sub{margin:8px 2px 0;font-size:12.5px;color:#64748B}.un-sub b{color:#0B2A4A}
.un-note{display:flex;gap:10px;margin-top:8px;padding:8px 12px;background:#F7F9FB;border-radius:9px;font-size:13px}.un-note>span{color:#64748B;font-weight:700;flex:none}.un-note>div{flex:1}
.un-t{width:100%;border-collapse:collapse;table-layout:fixed}
.un-p .un-t th,.un-p .un-t td{padding:8px 4px;text-align:center;border:0;border-bottom:1px solid #EDF1F5;font-size:14px;white-space:normal;background:none}
.un-p .un-t thead th{font-size:12px;color:#64748B;font-weight:700;background:#F5F7FA;border-bottom:1.5px solid #0B2A4A;line-height:1.3}
.un-t thead th small{display:block;font-size:10.5px;font-weight:600}
.un-t th.l{text-align:left;padding-left:10px;width:84px;color:#0B2A4A;font-weight:800}
.un-t tbody th.l{font-size:13.5px}
.un-t th.nt,.un-t td.nt{width:30%;text-align:left;font-size:12.5px;color:#334155}
.un-t tr.un-tot th,.un-t tr.un-tot td{font-weight:800;color:#0B2A4A;border-bottom:0;border-top:1.5px solid #CBD5E1;background:#FAFBFC}
.un-t td .v{font-weight:600}
.dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;vertical-align:1px}.dot.hk{background:#F2A65A}.dot.pa{background:#E57C8A}.dot.sn{background:#6FA3D6}.dot.rm{background:#9C88C8}
.un-t.wk th.l{width:78px;font-size:12.5px;line-height:1.25}
.un-t.wk thead th b{display:block;font-size:12.5px;color:#0B2A4A}.un-t.wk thead th small{font:600 11px Inter,sans-serif;color:#64748B}
.un-t.wk thead th.sat b{color:#2F6FD0}.un-t.wk thead th.sun b{color:#D03B3B}
.un-t.wk .on{background:#FFF6E6}.un-p .un-t.wk thead th.on{background:#FCE7C2;border-bottom:3px solid #B8894A}
.un-t.wk .av{background:#F6EEDF;font-weight:800;color:#7A5A22;width:64px}.un-t.wk thead th.av{background:#EAD9B9;color:#6B4A12;font-size:11.5px}
.un-t .mu,.un-p .mu{color:#B6BFCB}
.un-six{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px}.un-six>div{border:1px solid #E2E8F0;border-radius:10px;padding:9px 11px;min-height:64px}
.un-six b{display:block;font-size:12px;color:#B8894A;margin-bottom:4px}.un-six .tx{font-size:13px;color:#334155}
.un-none{margin:0;padding:12px;border:1px dashed #D5DCE4;border-radius:10px;text-align:center;color:#94A3B8;font-size:13px}
.un-ft{margin:20px 0 0;text-align:right;font-size:11px;color:#A0AAB6}
/* 수정 */
.un-p .ui{width:100%;max-width:70px;font:700 15px Inter,'Noto Sans KR',sans-serif;text-align:center;border:1.5px dashed #9FB3C8;border-radius:7px;padding:4px 2px;background:#fff;color:#0B2A4A}
.un-p .upw{display:inline-flex;align-items:center;gap:1px;max-width:100%}.un-p .upw i{font-style:normal;font-weight:700;font-size:12px;color:#64748B}.un-p .upw .ui{min-width:0}
.un-p .ui::placeholder{color:#9AA6B4;font-weight:600}
.un-p .ui.ov{border:2px solid #E8730C;background:#FFF4E8}.un-p .ui.set{border:2px solid #5B8DEF;background:#EFF4FF}
.un-p .ui:focus,.un-p .ut:focus{outline:3px solid #B8894A55}
.un-p .ut{width:100%;font:13px inherit;border:1.5px dashed #9FB3C8;border-radius:7px;padding:4px 6px;resize:vertical;background:#fff}
.un-kpi .ui{max-width:84px;font-size:20px}
.un-t thead .ui{max-width:42px;font-size:12px;padding:1px}
.un-wkw{overflow-x:auto}
.un-p.edit .un-t.wk{min-width:620px}
/* 휴대폰 (종이 폭 600 아래) */
.un-p.narrow{padding:20px 14px 14px;border-radius:14px}
.un-p.narrow .un-hd h1{font-size:21px}.un-p.narrow .un-dt b{font-size:22px}.un-p.narrow .un-hd p{font-size:12px}
.un-p.narrow .un-kpi .v{font-size:19px}.un-p.narrow .un-kpi small{font-size:11px}.un-p.narrow .un-kpi>div{padding:8px 2px}
.un-p.narrow .un-t th,.un-p.narrow .un-t td{font-size:12.5px;padding:7px 2px}
.un-p.narrow .un-t thead th{font-size:11px}
.un-p.narrow .un-t th.l{width:58px;padding-left:4px}
.un-p.narrow .un-t.wk th.l{width:56px;font-size:11px}
.un-p.narrow .un-t.wk td{font-size:11.5px;padding:6px 0}
.un-p.narrow .un-t.wk thead th b{font-size:11.5px}.un-p.narrow .un-t.wk thead th small{font-size:9.5px}
.un-p.narrow .un-t.wk .av{width:40px}
.un-p.narrow .un-t th.nt,.un-p.narrow .un-t td.nt{width:26%}
.un-p.narrow .un-six{grid-template-columns:1fr}
@media (max-width:600px){.un-wrap{padding:10px 6px 30px}.un-bar{gap:6px;padding:8px}.ub{padding:6px 9px;font-size:13px}.un-nav b{min-width:60px}}
/* 이미지 저장용 (화면 밖) */
.un-shot{position:fixed;left:-10000px;top:0;width:760px;padding:18px;background:#EEF1F4;font:14px/1.45 'Noto Sans KR','Malgun Gothic',sans-serif;color:#14213A}
.un-shot .un-p{box-shadow:none}
`;
