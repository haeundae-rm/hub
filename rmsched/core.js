// core.js — 룸메이드 주간 스케줄: 계산 · 새 주차 · 엑셀 가져오기/내보내기 (화면·저장소를 모름)
// 엑셀 '룸메이드 스케줄표' 수식과 같은 셈. 허브(hub/rmsched/)로 옮길 때 이 파일은 그대로 씀
(function (G) {
  const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
  const STATUSES = ['신청', '사유', '휴', '독립', '교육', '캔슬'];
  const OFF = ['휴', '신청', '사유'];          // 출근일수에서 빠지는 상태
  const WORK = ['', '독립', '캔슬'];           // 정비수 · 출근인원에 드는 상태 (교육 제외)
  const GROUPS = ['A', 'B', 'C', '고정', ''];
  const isNum = v => typeof v === 'number' && isFinite(v);
  const num = v => (v === '' || v == null || isNaN(Number(v))) ? null : Number(v);
  const rid = () => 'r' + Math.random().toString(36).slice(2, 9);

  // ---------- 날짜 (문자열 'YYYY-MM-DD', 시간대 영향 없게 UTC 로만 셈)
  const toD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  const ymd = d => d.toISOString().slice(0, 10);
  const addDays = (s, n) => ymd(new Date(toD(s).getTime() + n * 864e5));
  const dowIdx = s => (toD(s).getUTCDay() + 6) % 7;            // 월=0 … 일=6
  const mondayOf = s => addDays(s, -dowIdx(s));
  const md = s => Number(s.slice(5, 7)) + '/' + Number(s.slice(8));
  const weekNoOf = mon => Math.ceil(Number(mon.slice(8)) / 7);   // 11/23(월) → 4주차 (엑셀과 같음)
  const serialToYmd = n => ymd(new Date(Date.UTC(1899, 11, 30) + Math.round(n) * 864e5));
  const weekTitle = w => `'${w.mon.slice(2, 4)}년 ${Number(w.mon.slice(5, 7))}월 ${w.no}주차`;

  function emptyWeek(mon, cfg) {
    cfg = cfg || {};
    return {
      mon, no: weekNoOf(mon), fullDays: cfg.fullDays || 21, rooms: cfg.rooms || 417,
      rows: [], work: [],
      sum: { res: Array(8).fill(null), co: Array(8).fill(null), inroom: Array(8).fill(null), stay: Array(8).fill(null),
             carry: Array(8).fill(null), spare: Array(8).fill(null), prevSunRes: null, coAdd: Array(8).fill(null) },
      helpers: (cfg.helpers || []).map(h => ({ name: h.name, can: h.can || '', d: Array(7).fill(false) })),
      daily: {}
    };
  }
  const newRow = (o = {}) => Object.assign({ id: rid(), name: '', group: '', joined: '', ord: null, st: Array(7).fill(''), u: Array(7).fill(null), prev: null, memo: '' }, o);

  // ---------- 주간 계산 (엑셀 Y·Z열, 일별 요약 78~82행, 점검 항목 AD열)
  // 누적 출근일수는 달마다 1일부터 새로 (11/25 소장님): 주 중간에 1일이 끼면 1일 앞은 지난달(전주누적에 더해 끝), 1일부터는 새 달 누적
  const monthCut = mon => { for (let d = 1; d < 7; d++) if (addDays(mon, d).slice(8) === '01') return d; return -1; };
  // 12/5: 달이 바뀌는 주는 '이번주'도 1일부터만 셈 (합계 = 이번주, 지난달 것은 prevEnd 로 따로) · all = 7일 전체 출근일수
  // 12/5 정비보고서 실제 출근 (w.act = { 'YYYY-MM-DD': { 이름: 1 출근 | 0 휴무 } } — 정비보고서가 있는 지난 날 · 오늘만)
  //   스케줄(예정)과 다르면 실제를 따라 출근일수를 셈 · 칸에는 '추가 출근' / '추가 휴무'로 표시 (정비보고서는 안 건드림)
  const planned = (r, d) => !OFF.includes(r.st[d] || '') && isNum(r.u[d]);
  // 12/15: '교육' 칸은 정비보고서와 비교하지 않음 — 신입 교육생은 객실 배정이 없어 정비보고서에 안 잡히므로 '추가 휴무'가 잘못 뜸. 출근일수는 스케줄대로
  function actOf(w, r, d) { if ((r.st[d] || '') === '교육') return null; const a = w.act && w.act[addDays(w.mon, d)]; return a && r.name && a[r.name] != null ? a[r.name] : null; }
  function worked(w, r, d) { const a = actOf(w, r, d); return a == null ? planned(r, d) : a === 1; }
  function actDiff(w, r, d) { const a = actOf(w, r, d); if (a == null) return null; const p = planned(r, d); return a === 1 && !p ? 'plus' : a === 0 && p ? 'minus' : null; }
  // 정비보고서 하루(jbr/{날}) → { 이름: 1 | 0 } (이 주 명단만). 그날 일한 사람이 아무도 안 잡히면(초안만 있는 날) null
  function actFromReport(doc, names) {
    if (!doc) return null;
    const nm = v => String(v == null ? '' : v).replace(/\s+/g, ''), on = new Set();
    Object.values(doc.r || {}).forEach(x => { if (Array.isArray(x)) String(x[1] || '').split(/[,，·]/).map(nm).filter(Boolean).forEach(n => on.add(n)); });
    // 12/21 부소장님: 객실 담당(정비자)이 한 칸이라도 잡힌 날은 그것만 봄 — 메이드 카드(유닛)만 있고 객실이 다른 사람에게 다 넘어간 사람은 안 나온 것
    //   (예: 12/21 이하늘 · 12/6 김윤경 — 카드엔 유닛이 남아 '추가 출근'이 잘못 뜸). 카드는 아직 객실 담당이 하나도 없는 날(배정 전)만 씀
    if (!on.size) (doc.cards || []).forEach(c => { const n = nm(c && c.n), u = String(c && c.u != null ? c.u : '').trim(); if (n && u && !/휴|퇴사|공란/.test(u)) on.add(n); });
    if (!on.size) return null;
    const o = {}; names.forEach(n => { o[n] = on.has(nm(n)) ? 1 : 0; }); return o;
  }
  function rowCalc(w, r) {
    let all = 0, before = 0;
    const b = monthCut(w.mon);
    for (let d = 0; d < 7; d++) if (worked(w, r, d)) { all++; if (d < b) before++; }
    const prev = isNum(r.prev) ? r.prev : 0;
    if (b < 0) { const total = prev + all; return { cnt: all, all, total, over: total > w.fullDays }; }
    const prevEnd = prev + before, cnt = all - before;   // 지난달 최종 · 이번 달(1일부터) 출근일수 = 합계
    return { cnt, all, before, total: cnt, prevEnd, cut: b, pm: Number(w.mon.slice(5, 7)), over: cnt > w.fullDays || prevEnd > w.fullDays };
  }
  // 12/5: 지난 주차(7일 전) 합계로 이번 주 '지난주 누적'을 다시 맞춤 — 월요일이 1일이면 0. 이름이 같은 줄만, 바뀐 줄 수를 돌려줌
  function syncPrev(w, P) {
    if (!w || !P || addDays(P.mon, 7) !== w.mon) return 0;
    const by = {}; P.rows.forEach(r => { if (r.name) by[r.name] = r; });
    let n = 0;
    w.rows.forEach(r => {
      if (!r.name || r.prevHand) return;   // 12/5: 수기로 고친 칸은 자동 맞춤 안 함
      const want = w.mon.slice(8) === '01' ? 0 : by[r.name] ? rowCalc(P, by[r.name]).total : null;
      if (want == null || r.prev === want) return;
      r.prev = want; n++;
    });
    return n;
  }
  // 12/19 부소장님: 체크아웃 '초안 → 확정' — 초안일 땐 체크아웃(원래) + 미정비 추가(직접 입력)를 두 칸으로, 확정하면 한 숫자로 합침
  //   계산(C/O - 필요재입 · HK 전파 · 엑셀)은 늘 합계로 · w.conf = { at, by, add } (확정 풀기 때 add 로 다시 나눔)
  const coEff = (w, d) => { const a = w.sum.co[d], b = w.sum.coAdd ? w.sum.coAdd[d] : null; return isNum(a) || isNum(b) ? (isNum(a) ? a : 0) + (isNum(b) ? b : 0) : null; };
  function confirmWeek(w, by) {
    const add = (w.sum.coAdd || Array(8).fill(null)).slice();
    for (let d = 0; d < 8; d++) if (isNum(add[d])) w.sum.co[d] = (isNum(w.sum.co[d]) ? w.sum.co[d] : 0) + add[d];
    w.sum.coAdd = Array(8).fill(null);
    w.conf = { at: Date.now(), by: by || '', add };
  }
  function unconfirmWeek(w) {
    const add = (w.conf && w.conf.add) || [];
    w.sum.coAdd = Array(8).fill(null);
    for (let d = 0; d < 8; d++) if (isNum(add[d]) && isNum(w.sum.co[d])) { w.sum.co[d] -= add[d]; w.sum.coAdd[d] = add[d]; }
    w.conf = null;
  }
  // 확정 기록이 없는 옛 주차: 이번 주(thisMon)까지는 확정으로 · 다음 주부터는 초안으로
  const isDraft = (w, thisMon) => w.conf === undefined ? w.mon > thisMon : !w.conf;
  function dayCalc(w, d) {
    let jb = 0, ppl = 0;
    w.rows.forEach(r => { if (r.name && WORK.includes(r.st[d] || '') && isNum(r.u[d])) { jb += r.u[d]; ppl++; } });
    const S = w.sum, res = S.res[d], co = coEff(w, d), spare = S.spare[d];
    const avail = isNum(res) ? w.rooms - res - (isNum(spare) ? spare : 0) : null;
    const prevRes = d === 0 ? S.prevSunRes : S.res[d - 1];
    return {
      jb, ppl, avail,
      coRe: isNum(co) ? co - jb : null,
      per: ppl ? jb / ppl : null,
      ob: isNum(prevRes) && isNum(S.stay[d]) ? prevRes - S.stay[d] : null,   // 오버부킹 정비수 = 전일 예약 − 당일 유숙
      work: w.work.reduce((a, x) => a + (isNum(x.d[d]) ? x.d[d] : 0), 0),
      helpers: w.helpers.filter(h => h.d[d]).length
    };
  }
  function issues(w) {
    const out = { unit: [], ord: [], name: [], over: [], noOrd: [], gap: [] };
    const named = w.rows.filter(r => r.name);
    named.forEach(r => { for (let d = 0; d < 7; d++) if (WORK.includes(r.st[d] || '') && !isNum(r.u[d])) out.unit.push({ id: r.id, name: r.name, d }); });
    const oc = {}, nc = {};
    named.forEach(r => { if (isNum(r.ord)) oc[r.ord] = (oc[r.ord] || 0) + 1; nc[r.name] = (nc[r.name] || 0) + 1; });
    named.forEach(r => { if (isNum(r.ord) && oc[r.ord] > 1) out.ord.push({ id: r.id, name: r.name, ord: r.ord }); if (nc[r.name] > 1) out.name.push({ id: r.id, name: r.name }); if (rowCalc(w, r).over) out.over.push({ id: r.id, name: r.name }); });
    // 12/21 부소장님: 신청 휴무가 있는데 신청순이 없는 분(고정 근무 제외) · 신청순 빈 번호 (지운 직원 자리 등)
    named.forEach(r => { if (r.group !== '고정' && !isNum(r.ord) && r.st.includes('신청')) out.noOrd.push({ id: r.id, name: r.name }); });
    const os = named.filter(r => isNum(r.ord)).map(r => r.ord), mx = os.length ? Math.max(...os) : 0;
    for (let n = 1; n <= mx; n++) if (!os.includes(n)) out.gap.push(n);
    out.total = out.unit.length + out.ord.length + out.name.length + out.over.length + out.noOrd.length + (out.gap.length ? 1 : 0);
    return out;
  }

  // ---------- 일일 스케줄 (그 날 하루: 유닛 수정 · 더티수량 · 배정순번)
  function dayData(w, date) { return (w.daily && w.daily[date]) || { edit: {}, dirty: {}, stayTot: null, sale: null, look: null, note: '' }; }
  function dailyView(w, di) {
    const date = addDays(w.mon, di), D = dayData(w, date);
    let k = 0;
    const rows = w.rows.filter(r => r.name).map((r, i) => {
      const st = r.st[di] || '', base = r.u[di], edit = D.edit && isNum(D.edit[r.id]) ? D.edit[r.id] : null;
      const u = edit != null ? edit : base;
      const working = WORK.includes(st) && isNum(u);
      return { r, no: i + 1, st, base, edit, u, working, order: working && u > 0 ? ++k : null, dirty: D.dirty && isNum(D.dirty[r.id]) ? D.dirty[r.id] : null, up: edit != null && isNum(base) ? edit > base : edit != null };
    });
    const work = rows.filter(x => x.working);
    const jb = work.reduce((a, x) => a + x.u, 0), ppl = work.length;
    const S = w.sum, co = coEff(w, di), res = S.res[di];
    const spare = S.spare[di];
    return {
      date, D, rows,
      rm: rows.filter(x => x.order).sort((a, b) => a.order - b.order),
      helpers: w.helpers.filter(h => h.d[di]),
      sum: { res, co, jb, ppl, coRe: isNum(co) ? co - jb : null, per: ppl ? jb / ppl : null, carry: S.carry[di], stay: S.stay[di],
             avail: isNum(res) ? w.rooms - res - (isNum(spare) ? spare : 0) : null,
             reent: isNum(D.stayTot) && D.stayTot && isNum(D.sale) && isNum(D.look) ? D.sale * D.look / D.stayTot : null },
      dirtyTot: rows.reduce((a, x) => a + (isNum(x.dirty) ? x.dirty : 0), 0),
      edits: rows.filter(x => x.edit != null).length
    };
  }

  // ---------- 새 주차 (사용방법 '새 주차 시작 순서' + 정한 규칙)
  //  · 기준일 +7일, 신청순 · 캔슬 · 신청휴무 등 지움 (고정 그룹은 기본휴무 그대로)
  //  · 명단 · 유닛은 지난 주차 그대로 (8유닛 미만인 날은 +1, 최대 8 · 6유닛 이하 = 독립), 지난주 누적 = 지난 합계, 메모에 '퇴사' + 7일 모두 휴무인 직원은 뺌
  //  · 예약 · 체크아웃 · 유숙 · 재실 · 이월 · 정비보조 출근 · 작업객실은 비움 (다음 월 예약 · 체크아웃은 이번 주 월요일로)
  function newWeekFrom(prev, cfg, opt = {}) {
    cfg = cfg || {};
    const mon = addDays(prev.mon, 7), w = emptyWeek(mon, { fullDays: prev.fullDays, rooms: prev.rooms, helpers: cfg.helpers && cfg.helpers.length ? cfg.helpers : prev.helpers });
    const roster = {}; (cfg.roster || []).forEach(b => { roster[b.name] = b; });
    const removed = [], ups = [], memoCut = [];   // 12/19 memoCut: 날짜가 지나 지운 메모 조각
    prev.rows.forEach(r => {
      if (r.name && /퇴사/.test(r.memo || '') && r.st.every(s => OFF.includes(s))) { removed.push(r.name); return; }
      const b = roster[r.name];
      const st = b && Array.isArray(b.off) ? b.off.map(s => s || '') : (r.group === '고정' ? r.st.map(s => s === '신청' ? '신청' : '') : r.st.map(s => s === '독립' ? '독립' : ''));
      // 12/7: 유닛은 지난 주차 그대로 (빈 칸만 기본유닛으로) · 6유닛 이하인 날은 늘 '독립' (휴무 칸은 그대로)
      const u = r.u.map((v, d) => isNum(v) ? v : (b && Array.isArray(b.base) ? num(b.base[d]) : null));
      // 12/14: 8유닛 미만인 날은 새 주차에서 1유닛씩 올림 (최대 8) — opt.upUnits === false 면 끔
      //   12/21 증량 요일(r.upDay)이 있으면: 지난주 끝 유닛을 이번 주 시작으로, 그 요일부터 +1 (최대 8)
      let upDay = isNum(r.upDay) ? r.upDay : null;
      if (opt.upUnits !== false && r.name && u.some(v => isNum(v) && v > 0 && v < 8)) {
        const was = u.slice();
        if (upDay != null) { const last = [6, 5, 4, 3, 2, 1, 0].map(d => r.u[d]).find(v => isNum(v) && v > 0); for (let d = 0; d < 7; d++) if (isNum(u[d]) && u[d] > 0 && isNum(last)) u[d] = Math.min(8, last + (d >= upDay ? 1 : 0)); }
        else for (let d = 0; d < 7; d++) if (isNum(u[d]) && u[d] > 0 && u[d] < 8) u[d] += 1;
        ups.push({ name: r.name, was, now: u.slice(), done: u.every(v => !isNum(v) || v <= 0 || v >= 8) });
      }
      if (u.every(v => !isNum(v) || v <= 0 || v >= 8)) upDay = null;   // 8유닛이 되면 증량 끝
      for (let d = 0; d < 7; d++) { const six = isNum(u[d]) && u[d] > 0 && u[d] <= 6; if (!st[d] && six) st[d] = '독립'; else if (st[d] === '독립' && !six) st[d] = ''; }   // 독립은 6유닛 이하만
      const mp = opt.keepMemo ? { memo: r.memo, cut: [] } : memoPrune(r.memo, mon, prev.mon);   // 12/19: 지난 날짜 메모 조각 지움
      if (mp.cut.length) memoCut.push({ name: r.name, cut: mp.cut, left: mp.memo });
      w.rows.push(newRow({ name: r.name, group: b && b.group != null ? b.group : r.group, joined: r.joined, ord: null, st, u,
        prev: r.name ? (opt.resetCum || mon.slice(8) === '01' ? 0 : rowCalc(prev, r).total) : null, memo: mp.memo,
        upDay, can: r.can && r.can.to >= mon ? r.can : null }));   // 12/21 증량 요일 · 근무 가능 기간 이어받음   // 월요일이 1일이면 0부터
    });
    const S = prev.sum;
    w.sum.res[0] = S.res[7]; w.sum.co[0] = S.co[7]; w.sum.spare[0] = S.spare[7];
    if (S.coAdd && isNum(S.coAdd[7])) w.sum.coAdd[0] = S.coAdd[7];   // 12/19: 다음 월 미정비 추가도 같이
    w.conf = null;   // 12/19: 새 주차는 초안
    for (let d = 1; d < 8; d++) w.sum.spare[d] = S.spare[d];
    w.sum.prevSunRes = S.res[6];
    return { week: w, removed, ups, memoCut, monthChange: mon.slice(0, 7) !== prev.mon.slice(0, 7) || addDays(mon, 6).slice(0, 7) !== mon.slice(0, 7) };
  }

  // ---------- 엑셀 가져오기 (지금 쓰는 '룸메이드 스케줄표' 파일 그대로)
  function importXlsx(XLSX, buf) {
    const wb = XLSX.read(buf, { type: 'array', cellFormula: true });
    const ws = wb.Sheets['주간 스케줄'];
    if (!ws) throw new Error("'주간 스케줄' 시트를 찾지 못했어요");
    const c = a => ws[a] ? ws[a].v : null;
    const s = a => { const v = c(a); return v == null ? '' : String(v).trim(); };
    const n = a => { const v = c(a); return typeof v === 'number' ? v : num(typeof v === 'string' ? v.trim() : v); };
    const dv = a => { const v = c(a); return typeof v === 'number' ? serialToYmd(v) : (typeof v === 'string' && /^\d{4}-\d\d-\d\d/.test(v) ? v.slice(0, 10) : ''); };
    const mon0 = dv('C4'); if (!mon0) throw new Error('기준일(C4)을 읽지 못했어요');
    const mon = mondayOf(mon0);
    const w = emptyWeek(mon, { fullDays: n('I4') || 21, rooms: n('M4') || 417 });
    const f = ws.C2 && (ws.C2.f || ''), m1 = /&\s*(\d+)\s*&\s*"주차/.exec(f) || /(\d+)\s*주차/.exec(s('C2'));
    if (m1) w.no = Number(m1[1]);
    const SC = ['G', 'I', 'K', 'M', 'O', 'Q', 'S'], UC = ['H', 'J', 'L', 'N', 'P', 'R', 'T'];
    for (let r = 9; r <= 59; r++) {
      const name = s('E' + r); if (!name) continue;
      w.rows.push(newRow({ name, group: s('A' + r), joined: dv('B' + r), ord: n('D' + r),
        st: SC.map(x => { const v = s(x + r); return STATUSES.includes(v) ? v : ''; }), u: UC.map(x => n(x + r)), prev: n('X' + r), memo: s('AA' + r) }));
    }
    // 작업객실 미판매 현황 (63~67행) — 항목 이름은 B, 판매 재개는 X
    for (let r = 63; r <= 67; r++) { const name = s('B' + r); if (name) w.work.push({ name, d: SC.map(x => n(x + r)), resume: s('X' + r) }); }
    // 일별 요약 72~77행 (V열 = 다음 월)
    const SV = SC.concat('V');
    [['res', 72], ['co', 73], ['inroom', 74], ['stay', 75], ['carry', 76], ['spare', 77]].forEach(([k, r]) => { w.sum[k] = SV.map(x => { const v = n(x + r); return k === 'carry' && v == null && s(x + r) ? s(x + r) : v; }); });   // 미정비 이월은 글자도
    // 정비보조 출근 86~98행
    w.helpers = [];
    for (let r = 86; r <= 98; r++) { const name = s('B' + r); if (name) w.helpers.push({ name, can: s('D' + r) === 'x' ? '' : s('D' + r), d: SC.map(x => s(x + r) === '출근') }); }
    // 일일 스케줄 시트: 그 날 유닛 수정 · 더티 · 재입실 · 인계사항
    const ds = wb.Sheets['일일 스케줄'], info = { day: null };
    if (ds) {
      const g = a => ds[a] ? ds[a].v : null;
      const dd = typeof g('D4') === 'number' ? serialToYmd(g('D4')) : '';
      if (dd && dd >= mon && dd <= addDays(mon, 6)) {
        const D = { edit: {}, dirty: {}, stayTot: num(g('I19')), sale: num(g('J19')), look: num(g('K19')), note: g('I22') == null ? '' : String(g('I22')) };
        const byName = {}; w.rows.forEach(x => { byName[x.name] = x.id; });
        for (let r = 7; r <= 56; r++) {
          const nm = g('C' + r); if (!nm || !byName[nm]) continue;
          const e = num(g('G' + r)), di = num(g('H' + r));
          if (e != null) D.edit[byName[nm]] = e; if (di != null) D.dirty[byName[nm]] = di;
        }
        w.daily[dd] = D; info.day = dd;
      }
    }
    info.rows = w.rows.length; info.helpers = w.helpers.length; info.work = w.work.length;
    return { week: w, info };
  }

  // ---------- 엑셀 내보내기 (값만 — 주간 스케줄 · 일일 · HK 전파 · 공지용)
  function exportXlsx(XLSX, w, di) {
    const wb = XLSX.utils.book_new(), dates = DAYS.map((_, d) => addDays(w.mon, d));
    const head = ['그룹', '입사일', '순번', '신청순', '직원성명'];
    DAYS.forEach((x, d) => head.push(x + ' ' + md(dates[d]) + ' 상태', '유닛'));
    head.push('지난주 누적', '이번주', '합계', '특이사항 메모');
    const A = [[weekTitle(w) + '  룸메이드 스케줄'], ['기준일', w.mon, '월 만근일수', w.fullDays, '총 객실수', w.rooms], [], head];
    w.rows.filter(r => r.name).forEach((r, i) => {
      const k = rowCalc(w, r), line = [r.group, r.joined, i + 1, r.ord == null ? '' : r.ord, r.name];
      for (let d = 0; d < 7; d++) line.push(r.st[d] || '', isNum(r.u[d]) ? r.u[d] : '');
      line.push(isNum(r.prev) ? r.prev : '', k.cnt, k.total, r.memo || ''); A.push(line);
    });
    A.push([], ['일별 요약'].concat(DAYS.map((x, d) => x + ' ' + md(dates[d])), ['다음 월']));
    const L = { res: '예약', co: '체크아웃', inroom: '재실정비', stay: '유숙', carry: '미정비 이월', spare: '여유공실' };
    Object.keys(L).forEach(k => A.push([L[k]].concat((k === 'co' ? w.sum.co.map((_, d) => coEff(w, d)) : w.sum[k]).map(v => isNum(v) ? v : ''))));   // 체크아웃은 합계로
    const C = DAYS.map((_, d) => dayCalc(w, d));
    A.push(['미정비 가능수'].concat(C.map(x => x.avail == null ? '' : x.avail)), ['정비수'].concat(C.map(x => x.jb)), ['출근인원'].concat(C.map(x => x.ppl)),
      ['C/O - 필요재입'].concat(C.map(x => x.coRe == null ? '' : x.coRe)), ['인당정비수'].concat(C.map(x => x.per == null ? '' : Math.round(x.per * 10) / 10)));
    if (w.work.length) { A.push([], ['작업객실 미판매 현황'].concat(DAYS, ['계', '판매 재개'])); w.work.forEach(x => A.push([x.name].concat(x.d.map(v => isNum(v) ? v : ''), [x.d.reduce((a, v) => a + (isNum(v) ? v : 0), 0), x.resume || '']))); }
    A.push([], ['정비보조 출근', '가능요일'].concat(DAYS)); w.helpers.forEach(h => A.push([h.name, h.can].concat(h.d.map(v => v ? '출근' : ''))));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(A), '주간 스케줄');
    // 일일 · HK 전파 (고른 날)
    const V = dailyView(w, di), t = md(V.date) + ' (' + DAYS[di] + ')';
    const B = [[t + ' 일일 스케줄'], [], ['순번', '직원성명', '상태', '유닛', '배정순번', '유닛 수정', '더티수량']];
    V.rows.forEach(x => B.push([x.no, x.r.name, x.st, isNum(x.u) ? x.u : '', x.order || '', x.edit == null ? '' : x.edit, x.dirty == null ? '' : x.dirty]));
    B.push(['', '더티 합계', '', '', '', '', V.dirtyTot]);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(B), '일일 스케줄');
    const S = V.sum, H = [[t + ' RM 방배정표', '', '', '', '정비 예상 요약', '', '', t + ' 정비보조 출근자 명단'], ['순번', '성함', '정비유닛', '', '항목', '값', '', '순번', '성함', '비고']];
    const sumL = [['예약', S.res], ['체크아웃', S.co], ['정비수', S.jb], ['출근인원', S.ppl], ['C/O - 필요재입', S.coRe], ['인당정비수', S.per == null ? null : Math.round(S.per * 10) / 10], ['재입 예상', S.reent == null ? null : Math.round(S.reent * 10) / 10]];
    const n2 = Math.max(V.rm.length, sumL.length, V.helpers.length);
    for (let i = 0; i < n2; i++) {
      const a = V.rm[i], b = sumL[i], h = V.helpers[i];
      H.push([a ? i + 1 : '', a ? a.r.name : '', a ? a.u : '', '', b ? b[0] : '', b && b[1] != null ? b[1] : '', '', h ? i + 1 : '', h ? h.name : '', h ? 'HK지원' : '']);
    }
    H.push([], ['■ 야간조 인계사항'], [V.D.note || '']);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(H), 'HK 전파');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(noticeText(w).split('\n').map(x => [x])), '공지용');
    return XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  }

  // ---------- 카톡 공지 글 (요일별 휴무 명단)
  function noticeDays(w) {   // 요일별 휴무 · 취소 명단 (고정 근무자 제외)
    return DAYS.map((d, i) => ({ d, date: addDays(w.mon, i),
      off: w.rows.filter(r => r.name && r.group !== '고정' && OFF.includes(r.st[i] || '')).map(r => r.name),
      back: w.rows.filter(r => r.name && r.st[i] === '캔슬').map(r => r.name) }));
  }
  // 12/19 부소장님: 메이드님 공지글 (차주 휴무 · 변경 사항 · 출근일수 평균 · 국가공휴일 · 요일별 휴무) — 화면에서 고쳐 쓸 수 있음
  //   holDays = 이 주의 공휴일 [{ date, name }]
  function noticeMsg(w, holDays) {   // 틀: 예전 '9월 1주차 스케줄 공지' 글귀 그대로 (1~5번 · 맺음말), 위 요약 줄만 그 주 내용으로
    const dl = i => `${md(addDays(w.mon, i))}(${DAYS[i]})`, by = st => w.rows.filter(r => r.name && r.st.includes(st)).map(r => `${r.name} ${r.st.map((x, i) => x === st ? dl(i) : '').filter(Boolean).join('·')}`);
    const L = [`${weekTitle(w).replace(/^'\d+년\s*/, '')} 스케줄 공지`, '', '- 신청순으로 휴무 변경'];
    if (w.rows.some(r => r.name && r.st.includes('사유'))) L.push('- 사유 휴무(확인완료)');
    const T = w.rows.filter(r => r.name && r.group !== '고정').map(r => rowCalc(w, r).total).filter(n => n > 0);
    if (T.length) { const avg = Math.round(T.reduce((x, y) => x + y, 0) / T.length * 10) / 10; L.push(`- 출근일수 가능한 균등화 (${Number(addDays(w.mon, 6).slice(5, 7))}월 출근일수 평균 ${avg}일 · ${md(addDays(w.mon, 6))}까지)`); }
    else L.push('- 출근일수 가능한 균등화');
    (holDays || []).forEach(h => L.push(`- ${md(h.date)}(${DAYS[dowIdx(h.date)]}) ${h.name}: 8유닛 미만 근무자는 휴무 적용`));
    const c = by('캔슬'); if (c.length) L.push(`- 휴무 취소(출근): ${c.join(', ')}`);
    L.push('', '1. 개별 휴무 변경은 근무자간 변경후 전달부탁드립니다.', '',
      '2. 개인(구두신청) 휴무는 받지않습니다.', '예) 몇일날 꼭 쉬어야한다.XX', '- 카톡신청만 받습니다.', '',
      '3. 전 근무자 출근 일수는 최대한 균등하게 맞출 예정', '',
      '4. 휴무 신청은 매주 월요일 9시 카톡 신청만 받습니다.', '',
      '5. 점유율 변동으로 스케줄이 소폭 변경될수도 있는점 참고바랍니다.', '',
      '차주도 컨디션 조절 잘부탁드립니다');
    return L.join('\n');
  }
  function noticeText(w) {
    const L = [`📢 ${weekTitle(w)} 휴무 (${md(w.mon)}~${md(addDays(w.mon, 6))})`, ''];
    noticeDays(w).forEach(x => {
      L.push(`▪ ${x.d} ${md(x.date)} (${x.off.length}명) ${x.off.join(' ') || '없음'}`);
      if (x.back.length) L.push(`   ↩ 취소(출근) ${x.back.join(' ')}`);
    });
    L.push('', '※ 고정 근무자 제외 · 문의 051-749-5210');
    return L.join('\n');
  }


  // ---------- 카톡 사진으로 휴무 넣기 (사진 → AI 가 읽은 목록 → 주간 스케줄에 '신청' · 신청순)
  // AI 에게 보낼 글: 이번 주 날짜 · 직원 명단 · 돌려줄 모양(JSON)
  function offPrompt(w) {
    const names = w.rows.filter(r => r.name).map(r => r.name).join(', ');
    const days = DAYS.map((d, i) => d + ' ' + addDays(w.mon, i)).join(', ');
    return [
      '이 사진들은 리조트 룸메이드 카카오톡 단체방에서 휴무 신청 메시지를 캡처한 것입니다. 사진은 보낸 순서대로 이어지는 대화이고, 각 사진은 위에서 아래로 읽습니다.',
      `스케줄을 짜는 주: ${addDays(w.mon, 0)}(월) ~ ${addDays(w.mon, 6)}(일). 요일별 날짜: ${days}.`,
      `직원 명단: ${names}`,
      '할 일: 휴무를 신청(또는 신청 취소)한 메시지를 대화에 나온 순서 그대로 뽑으세요. 인사 · 공지 · 관리자 답장 · 잡담은 빼세요.',
      '항목마다: name = 보낸 사람을 직원 명단의 이름으로 (카톡 이름에 호칭·이모티콘·숫자가 붙어 있거나 성이 빠져도 가장 가까운 명단 이름, 못 찾으면 보이는 그대로), raw = 카톡에 보이는 이름,',
      ' time = 메시지 옆 시각을 24시간 "HH:MM" 으로 (오전/오후 바꾸기, 안 보이면 null), dates = 쉬고 싶다고 한 날짜들 "YYYY-MM-DD" (요일·"25일"·"다음주 화요일" 같은 말은 위 주의 날짜로 바꾸기, 이번 주 밖이면 그 날짜 그대로),',
      ' reason = 사유가 적혀 있으면 10자 안쪽으로 (없으면 ""), cancel = 이미 신청한 휴무를 취소하는 메시지면 true, text = 메시지 내용 30자 안쪽.',
      ' with = 보낸 사람이 다른 직원 휴무까지 함께 신청했으면 (예: "1/3 휴무 신청합니다 성락욱과 같이", "저랑 이영희님 둘 다 화요일이요") 그 직원들의 명단 이름 배열, 없으면 []. "○○과 같이"는 reason 에 넣지 마세요. 가족 · 친구 등 직원이 아닌 사람은 with 에 넣지 마세요.',
      '두 사람의 쉬는 날짜가 서로 다르면 with 를 쓰지 말고, 사람마다 항목을 따로 만들어 name 에 쉬는 사람 이름을 적으세요. 관리자나 다른 직원에게 말만 거는 이름(부르는 말, 대신 근무할 사람)은 신청자가 아닙니다.',
      '한 사람이 여러 번 보냈으면 메시지마다 따로 적으세요. 같은 메시지가 두 사진에 겹쳐 보이면 한 번만 적으세요.',
      '다른 말 없이 JSON 만: {"items":[{"name":"","raw":"","time":"08:55","dates":["2026-11-24"],"with":[],"reason":"","cancel":false,"text":""}]}'
    ].join('\n');
  }
  // 명단 이름 찾기: 같은 이름 → 공백·기호 뺀 이름 → 이름이 들어 있거나 끝 두 글자가 같은 사람이 한 명뿐일 때
  function findRow(w, nm) {
    const R = w.rows.filter(r => r.name), k = x => String(x || '').replace(/[^가-힣A-Za-z]/g, '');
    if (!nm) return null;
    let r = R.find(x => x.name === nm) || R.find(x => k(x.name) === k(nm)); if (r) return r;
    const c = R.filter(x => k(nm).includes(k(x.name)) || (k(nm).length >= 2 && k(x.name).endsWith(k(nm).slice(-2))));
    return c.length === 1 ? c[0] : null;
  }
  // 신청순 매기기 (12/7 소장님: 9시 이전 신청자는 맨 마지막 번호)
  //   r.early = 9시 이전 신청자 → 새 번호는 늘 그분들 앞에 끼우고, 9시 이전 신청자는 한 칸씩 뒤로 밀림
  //   list: [{ r, early }] — 번호가 이미 있는 사람은 건드리지 않음. list 를 비워 부르면 9시 이전 신청자만 맨 뒤로 다시 정리
  function ordAdd(w, list) {
    const has = w.rows.filter(r => isNum(r.ord));
    let n = Math.max(0, ...has.filter(r => !r.early).map(r => r.ord));
    const late = has.filter(r => r.early).sort((a, b) => a.ord - b.ord);
    (list || []).forEach(x => { if (isNum(x.r.ord)) return; if (x.early) { x.r.early = true; late.push(x.r); } else x.r.ord = ++n; });
    late.forEach(r => { r.ord = ++n; });
  }
  const nextOrd = w => Math.max(0, ...w.rows.filter(r => isNum(r.ord) && !r.early).map(r => r.ord)) + 1;
  // 같이 신청 (12/26 부소장님): "1/3 휴무 · 성락욱과 같이" 처럼 한 메시지에 다른 직원도 있으면 그분 것도 따로 한 건 — 보낸 분 바로 다음 신청순
  //   AI 가 with 를 빠뜨려도 사유 · 메시지에 '명단 이름 + 같이 / 함께'가 있으면 찾음. '○○과 같이'는 사유에서 뺌 (사유가 아니라 신청)
  function splitWith(w, items) {
    const out = [], esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pat = n => new RegExp(esc(n) + '\\s*(?:메이드)?\\s*(?:님|씨|언니|이모)?\\s*(?:이랑|하고|과|와|랑|도)?\\s*(?:같이|함께)(?!\\s*(?:근무|출근|일(?:하|할|해|합)))');
    (items || []).forEach(it => {
      const me = findRow(w, String(it.name || '').trim()) || findRow(w, String(it.raw || '').trim());
      const mates = [], miss = []; let rs = String(it.reason || '').trim();
      const add = r => { if (r && r !== me && !mates.includes(r)) mates.push(r); };
      (Array.isArray(it.with) ? it.with : []).forEach(n => { const s = String(n || '').trim(); if (!s) return; const r = findRow(w, s); if (r) add(r); else miss.push(s); });
      w.rows.forEach(r => { if (r.name && r !== me && (pat(r.name).test(rs) || pat(r.name).test(String(it.text || '')))) add(r); });
      mates.forEach(r => { rs = rs.replace(pat(r.name), ' '); });
      rs = rs.replace(/\s+/g, ' ').replace(/^[\s,·\/]+|[\s,·\/]+$/g, '');
      out.push(Object.assign({}, it, { reason: rs }));
      // AI 가 그분 것을 이미 따로 뽑았으면(같은 시각 · 같은 날짜) 두 번 넣지 않음
      const dup = r => items.some(o => o !== it && findRow(w, String(o.name || '').trim()) === r && String(o.time || '') === String(it.time || '') && String(o.dates || '') === String(it.dates || ''));
      mates.filter(r => !dup(r)).forEach(r => out.push(Object.assign({}, it, { name: r.name, raw: '', reason: rs, by: me ? me.name : String(it.raw || it.name || '') })));
      miss.forEach(s => out.push(Object.assign({}, it, { name: '', raw: s, lost: true })));
    });
    return out;
  }
  // 적용: 처음 나온 순서대로 신청순 (9시 이전 메시지만 있는 사람은 뒤로), 빈 칸 · 캔슬 칸만 '신청'으로 (휴 · 사유 · 독립 · 교육은 그대로)
  //   12/7: 사유가 적힌 신청은 '사유'로 칠함 (빈 칸 · 캔슬 · 신청 칸 → 사유), 취소 메시지는 신청 · 사유 칸을 비움
  function applyOff(w, items) {
    const out = { done: [], skip: [] }, seen = {}, order = [];
    const end = addDays(w.mon, 6);
    splitWith(w, items).forEach(it => {
      const r = it.lost ? null : findRow(w, String(it.name || '').trim()) || findRow(w, String(it.raw || '').trim());
      const dates = (Array.isArray(it.dates) ? it.dates : []).map(String);
      const inWk = dates.filter(d => d >= w.mon && d <= end).map(d => dowIdx(d));
      const time = /^\d{1,2}:\d\d$/.test(String(it.time || '')) ? String(it.time).padStart(5, '0') : '';
      if (!r) { out.skip.push({ who: it.raw || it.name || '?', why: (it.lost ? '같이 신청한 분인데 ' : '') + '명단에서 이름을 못 찾음', text: it.text || '' }); return; }
      if (!inWk.length) { out.skip.push({ who: r.name, why: dates.length ? '이번 주 날짜가 아님 (' + dates.map(md).join(', ') + ')' : '날짜를 못 읽음', text: it.text || '' }); return; }
      const ch = [], kept = [], rs = String(it.reason || '').trim(), tag = rs ? '사유' : '신청';
      inWk.forEach(d => {
        const s0 = r.st[d] || '';
        if (it.cancel) { if (s0 === '신청' || s0 === '사유') { r.st[d] = ''; ch.push(d); } else kept.push(d); return; }
        if (s0 === '' || s0 === '캔슬' || (tag === '사유' && s0 === '신청')) { r.st[d] = tag; ch.push(d); } else if (s0 !== tag) kept.push(d); else ch.push(d);
      });
      if (rs && !it.cancel) { const note = inWk.map(d => md(addDays(w.mon, d))).join(',') + ' ' + rs; if (!(r.memo || '').includes(rs)) r.memo = (r.memo ? r.memo + ' / ' : '') + note; }
      if (!it.cancel && !seen[r.id]) { seen[r.id] = 1; order.push({ r, early: !!time && time < '09:00' }); }
      out.done.push({ id: r.id, who: r.name, raw: it.raw || '', by: it.by || '', time, early: !!time && time < '09:00', cancel: !!it.cancel, days: ch, kept, reason: rs, tag: it.cancel ? '' : tag });
    });
    // 신청순: 9시 이전은 맨 뒤 (사진을 나눠 넣어도 9시 이전 신청자는 늘 마지막), 이미 번호가 있는 사람은 그대로
    ordAdd(w, order);
    out.done.forEach(d => { const r = w.rows.find(x => x.id === d.id); d.ord = r && isNum(r.ord) ? r.ord : null; });
    return out;
  }

  // ---------- 국공휴 출근 현황 (엑셀 '26년 국공휴데이터'와 같은 셈)
  // hol = { year, days: [{ date:'YYYY-MM-DD', name }], rows: [{ name, v: { 'YYYY-MM-DD': '출근'|'휴무'|… } }] }
  const HOL_ST = ['출근', '휴무', '개인사유', '미입사', '수습', '퇴사'];
  const HOL_NAMES = { '01-01': '신정', '03-01': '삼일절', '05-01': '근로자의날', '05-05': '어린이날', '06-06': '현충일', '07-17': '제헌절', '08-15': '광복절', '10-03': '개천절', '10-09': '한글날', '12-25': '성탄절',
    '2026-02-16': '설날', '2026-02-17': '설날', '2026-02-18': '설날', '2026-05-24': '부처님오신날', '2026-06-03': '지방선거', '2026-09-24': '추석', '2026-09-25': '추석', '2026-09-26': '추석', '2026-10-05': '대체공휴일' };
  const holName = d => HOL_NAMES[d] || HOL_NAMES[d.slice(5)] || '공휴일';
  function importHolXlsx(XLSX, buf, year0) {
    const wb = XLSX.read(buf, { type: 'array' }), ws = wb.Sheets[wb.SheetNames[0]];
    const year = Number((/(\d{2,4})\s*년/.exec(wb.SheetNames[0]) || [])[1]) || year0 || 2026, Y = year < 100 ? 2000 + year : year;
    const cv = (c, r) => { const x = ws[XLSX.utils.encode_cell({ c, r: r - 1 })]; return x ? x.v : null; };
    const days = [], cols = []; let mon = 0;
    for (let c = 2; c < 60; c++) {
      const h = cv(c, 3), dd = cv(c, 4);
      if (typeof h === 'string' && /^(\d{1,2})월/.test(h)) mon = Number(/^(\d{1,2})월/.exec(h)[1]);
      if (typeof h === 'string' && !/월/.test(h) && h.trim()) break;   // '국공휴 개수' 부터는 통계 칸
      const m = /(\d{1,2})\s*일/.exec(String(dd == null ? '' : dd));
      if (mon && m) { const date = Y + '-' + String(mon).padStart(2, '0') + '-' + m[1].padStart(2, '0'); days.push({ date, name: holName(date) }); cols.push([c, date]); }
    }
    if (!days.length) throw new Error('공휴일 날짜(3~4행)를 찾지 못했어요');
    const rows = [];
    for (let r = 6; r <= 200; r++) {
      const name = String(cv(1, r) == null ? '' : cv(1, r)).trim();
      if (!name) { if (rows.length && !cv(0, r)) break; continue; }
      if (/범례|순위 색상|계산 기준/.test(name)) break;
      const v = {}; cols.forEach(([c, d]) => { const x = String(cv(c, r) == null ? '' : cv(c, r)).trim(); if (HOL_ST.includes(x)) v[d] = x; });
      rows.push({ name, v });
    }
    return { year: Y, days, rows };
  }
  // 주간 스케줄에서 그 날 상태 → 국공휴 표기 (휴 · 신청 · 사유 = 휴무, 유닛 있는 출근 = 출근, 교육 = 수습)
  function holAuto(hol, weeks) {
    const out = {};
    hol.days.forEach(({ date }) => {
      const w = weeks[mondayOf(date)]; if (!w) return;
      const di = dowIdx(date);
      w.rows.forEach(r => {
        if (!r.name) return;
        const st = r.st[di] || '';
        const v = OFF.includes(st) ? '휴무' : st === '교육' ? '수습' : (WORK.includes(st) && isNum(r.u[di]) ? '출근' : '');
        if (v) (out[r.name] = out[r.name] || {})[date] = v;
      });
    });
    return out;
  }
  // 줄마다 셈 + 순위 (출근율 = 출근 ÷ (출근 + 휴무) × 100, 같은 율은 같은 순위)
  function holCalc(hol, auto) {
    auto = auto || {};
    const rows = hol.rows.map(r => {
      const cell = {}, c = {}; HOL_ST.forEach(k => { c[k] = 0; });
      hol.days.forEach(({ date }) => { const m = r.v && r.v[date], a = (auto[r.name] || {})[date], v = m || a || ''; cell[date] = { v, auto: !m && !!a }; if (v) c[v]++; });
      const base = c['출근'] + c['휴무'];
      return { r, cell, c, base, rate: base ? c['출근'] / base * 100 : null };
    });
    const rates = rows.filter(x => x.rate != null).map(x => x.rate);
    rows.forEach(x => { x.rank = x.rate == null ? null : 1 + rates.filter(v => v > x.rate + 1e-9).length; });
    return rows;
  }

  // 해마다 기본 공휴일 (허브 '근무 스케줄 편성' sched.js HOL 과 같은 날짜) — 대체 · 임시공휴일은 화면에서 '＋ 공휴일 추가'
  const HOL_BASE = {
    2026: { '01-01': '신정', '02-16': '설날', '02-17': '설날', '02-18': '설날', '03-01': '삼일절', '05-01': '근로자의날', '05-05': '어린이날', '05-24': '부처님오신날', '06-03': '지방선거', '06-06': '현충일', '07-17': '제헌절', '08-15': '광복절', '09-24': '추석', '09-25': '추석', '09-26': '추석', '10-03': '개천절', '10-09': '한글날', '12-25': '성탄절' },
    2027: { '01-01': '신정', '02-06': '설날', '02-07': '설날', '02-08': '설날', '03-01': '삼일절', '05-01': '근로자의날', '05-05': '어린이날', '05-13': '부처님오신날', '06-06': '현충일', '07-17': '제헌절', '08-15': '광복절', '09-14': '추석', '09-15': '추석', '09-16': '추석', '10-03': '개천절', '10-09': '한글날', '12-25': '성탄절' }
  };
  function holNewYear(y, prev, roster) {
    const days = Object.keys(HOL_BASE[y] || {}).sort().map(k => ({ date: y + '-' + k, name: HOL_BASE[y][k] }));
    const names = [];
    (prev ? prev.rows : []).forEach(r => { const vs = Object.values(r.v || {}); if (!(vs.length && vs.every(v => v === '퇴사'))) names.push(r.name); });
    (roster || []).forEach(r => { if (r.name && r.group !== '고정' && !/교육생/.test(r.name) && !names.includes(r.name)) names.push(r.name); });
    return { year: y, days, rows: names.map(name => ({ name, v: {} })) };
  }

  // ---------- 12/19 부소장님: 특이사항 메모 속 날짜
  //   ① 근무표: 그 주 날짜가 적힌 칸에 '메모 확인' 표시만 (휴무는 자동으로 넣지 않음 — 병원 · 모임 · 근무요청 등 뜻이 제각각이라)
  //   ② 새 주차: 날짜가 모두 지난 메모 조각은 지움 (조각 = ' / ' · 줄바꿈 · ' | ' 로 나뉜 부분)
  //   읽는 것: 12/25 · 12/21,12/24 · 12/14일 · 12월7일 · 12월12,13,19일 · 기간 12/7~20일 · 12/7~12/20 · 12월23일~3월1일
  //   안 읽는 것: '12월8유닛'(일 없음) · 요일 반복(매주 화요일 등 — 기본유닛 · 기본휴무로) · 시작 없는 '~까지'
  //   연도는 기준 주와 가까운 쪽으로 (12월 주에 '1/3' = 다음 해)
  function memoSegs(memo) {   // [{ t: 조각 글, a: 시작 위치 }] — 날짜의 '/'와 헷갈리지 않게 앞이나 뒤에 빈칸이 있는 '/'만 나눔
    const out = [], re = /\s+[\/|]\s*|\s*[\/|]\s+|\n/g; let a = 0, x;
    while ((x = re.exec(memo))) { out.push({ t: memo.slice(a, x.index), a }); a = x.index + x[0].length; }
    out.push({ t: memo.slice(a), a });
    return out.filter(s => s.t.trim());
  }
  function segDates(t, ref) {   // 조각 속 날짜들 (YYYY-MM-DD) · open = '12월14일부터'처럼 끝이 없는 것
    const Y = Number(ref.slice(0, 4)), MM = Number(ref.slice(5, 7)), dates = [];
    const mk = (m, d) => {
      if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
      let y = Y; if (m - MM > 6) y--; else if (MM - m > 6) y++;
      const s = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      return addDays(s, 0) === s ? s : null;   // 2/30 같은 없는 날짜는 버림
    };
    let rest = t, x, open = false;
    const blank = (i, n) => { rest = rest.slice(0, i) + ' '.repeat(n) + rest.slice(i + n); };
    // 1) 기간: 시작 ~ 끝 · '12월14일부터 20일' (끝은 '12/20' · '12월20일' · '20일' · '20')
    const reR = /(\d{1,2})\s*(?:\/|월\s*)(\d{1,2})\s*일?\s*(?:[~∼〜\-]|부터)\s*(?:(\d{1,2})\s*(?:\/|월\s*)(\d{1,2})|(\d{1,2}))\s*일?/g;
    while ((x = reR.exec(t))) {
      const m1 = +x[1], m2 = x[3] ? +x[3] : m1, d2 = x[3] ? +x[4] : +x[5];
      const a = mk(m1, +x[2]); let b = a && mk(m2, d2);
      if (a && b && b < a) b = (Number(b.slice(0, 4)) + 1) + b.slice(4);   // 12월23일~3월1일 → 다음 해 3/1
      if (!a || !b) continue;
      const n = Math.round((toD(b) - toD(a)) / 864e5);
      if (n < 0 || n > 200) continue;
      for (let d = 0; d <= n; d++) dates.push(addDays(a, d));
      blank(x.index, x[0].length);
    }
    // 2) 'M월 D,D,D일' (끝에 '일' 있어야 — '12월8유닛'은 날짜 아님)
    const reK = /(\d{1,2})월\s*(\d{1,2}(?:\s*[,.·]\s*\d{1,2})*)\s*일(\s*(?:부터|이후))?/g;
    while ((x = reK.exec(rest))) { x[2].split(/[,.·]/).forEach(d => dates.push(mk(+x[1], +d.trim()))); if (x[3]) open = true; blank(x.index, x[0].length); }
    // 3) 'M/D' · 'M/D,D' (뒤에 '/숫자'가 붙은 건 다음 날짜로)
    const reS = /(\d{1,2})\/(\d{1,2})((?:\s*,\s*\d{1,2}(?!\d)(?!\s*\/))*)\s*일?(\s*(?:부터|이후))?/g;
    while ((x = reS.exec(rest))) {
      dates.push(mk(+x[1], +x[2]));
      (x[3] || '').split(',').map(s => s.trim()).filter(Boolean).forEach(d => dates.push(mk(+x[1], +d)));
      if (x[4]) open = true;
    }
    // 4) 12/21: 같은 조각에 날짜가 있을 때만 '22일'처럼 달 없는 날도 읽음 ('12/19 가족일정, 22일 휴무' → 12/22) — 그 앞 날짜의 달, 앞 날짜보다 이르면 다음 달
    const got = dates.filter(Boolean);
    if (got.length) {
      const r2 = rest.replace(/(\d{1,2})\/(\d{1,2})((?:\s*,\s*\d{1,2})*)\s*일?/g, m => ' '.repeat(m.length));
      const reD = /(^|[^\d\/월~∼〜\-주매])(\d{1,2})\s*일(?!\s*(?:간|째|치|동안))/g; let last = got.slice().sort().pop();
      while ((x = reD.exec(r2))) {
        let s1 = mk(Number(last.slice(5, 7)), +x[2]); if (!s1) continue;
        if (s1 < last) { const nm = Number(last.slice(5, 7)) % 12 + 1; s1 = mk(nm, +x[2]); if (!s1) continue; }
        dates.push(s1);
      }
    }
    return { dates: dates.filter(Boolean), open };
  }
  // ① 근무표 표시: 요일 칸(0~6) → [메모 조각]
  function memoDates(memo, mon) {
    const out = {};
    if (!memo || !mon) return out;
    const sun = addDays(mon, 6);
    memoSegs(memo).forEach(s => {
      const t = s.t.trim();
      segDates(t, mon).dates.forEach(ds => { if (ds < mon || ds > sun) return; const k = dowIdx(ds); (out[k] = out[k] || []).includes(t) || out[k].push(t); });
    });
    return out;
  }
  // ② 새 주차: 날짜가 있고 그 날짜가 모두 새 주 월요일 전이면 그 조각을 지움 ('~부터'는 계속되는 일이라 그대로 · 날짜 없는 조각 · '퇴사' 조각도 그대로)
  //   ref = 날짜를 읽을 기준(지난 주차 월요일) · mon = 새 주차 월요일 → { memo: 남은 메모, cut: [지운 조각] }
  function memoPrune(memo, mon, ref) {
    if (!memo) return { memo: memo || '', cut: [] };
    const keep = [], cut = [];
    const past = r => r.dates.length && !r.open && r.dates.every(d => d < mon);
    memoSegs(memo).forEach(s => {
      let t = s.t.trim();
      // 괄호 안 날짜만 지났으면 괄호만 지움 — '금토일 근무(12월7일 근무요청)' → '금토일 근무'
      if (!/퇴사/.test(t)) t = t.replace(/\s*\(([^()]*)\)/g, (all, inner) => { if (past(segDates(inner, ref || mon))) { cut.push(inner.trim()); return ''; } return all; }).trim();
      if (!t) return;
      const r = segDates(t, ref || mon);
      if (r.dates.length && !r.open && !/퇴사/.test(t) && r.dates.every(d => d < mon)) cut.push(t); else keep.push(t);   // '퇴사' 조각은 늘 남김 (퇴사 자동 제외에 씀)
    });
    return cut.length ? { memo: keep.join(' / '), cut } : { memo, cut };
  }

  // 12/21 신청순 당기기: 번호 순서는 그대로 1부터 빈칸 없이
  function ordCompact(w) {
    const L = w.rows.filter(r => r.name && isNum(r.ord)).sort((a, b) => a.ord - b.ord); let ch = 0;
    L.forEach((r, i) => { if (r.ord !== i + 1) { r.ord = i + 1; ch++; } });
    return ch;
  }
  // 12/21 메모 조각 + 지났는지 (날짜가 모두 mon 전이면 past · '~부터' · 날짜 없는 조각 · '퇴사'는 지나지 않음)
  function memoParts(memo, mon) {
    if (!memo) return [];
    const past = t => { const r = segDates(t, mon); return !!(r.dates.length && !r.open && !/퇴사/.test(t) && r.dates.every(d => d < mon)); };
    const out = [];
    memoSegs(memo).forEach(s => {
      const t = s.t.trim(), ins = [];   // 괄호 안 날짜만 지났으면 괄호만 흐리게 (새 주차 정리와 같음) — inl = 앞 조각에 붙여 씀
      const main = /퇴사/.test(t) ? t : t.replace(/\s*\(([^()]*)\)/g, (all, inner) => { if (past(inner)) { ins.push(all.trim()); return ''; } return all; }).trim();
      if (main) out.push({ t: main, past: past(main) }); else if (!ins.length) out.push({ t, past: past(t) });
      ins.forEach(x => out.push({ t: x, past: true, inl: !!main }));
    });
    return out;
  }
  // 12/21 그날 정비 여유 · 부족: 필요재입(C/O − 정비수)이 미정비 가능수를 넘으면 부족
  // 12/26 부소장님: '20실 부족'(재입)이 헷갈림 → 1명 9실로 나눠 '3명 부족 · 31명 필요' (올림). 실 수는 작게 같이
  const PER_ONE = 9;
  function dayGap(w, d) {
    const x = dayCalc(w, d);
    if (x.coRe == null) return { k: '', t: '' };
    if (x.coRe <= 0) return { k: 'ok', t: (-x.coRe) + '실 여유', n: -x.coRe };
    const room = isNum(x.avail) && x.avail > 0 ? x.avail : 0, short = x.coRe - room;
    const ppl = Math.ceil(short / PER_ONE);
    return short > 0 ? { k: 'bad', t: ppl + '명 부족', n: short, ppl, need: x.ppl + ppl } : { k: 'ok', t: '미정비 ' + x.coRe + '실', n: 0 };
  }
  const API = { ordCompact, memoParts, dayGap, noticeMsg, coEff, confirmWeek, unconfirmWeek, isDraft, memoDates, memoPrune, DAYS, STATUSES, OFF, WORK, GROUPS, isNum, num, rid, addDays, dowIdx, mondayOf, md, weekNoOf, weekTitle, emptyWeek, newRow, rowCalc, syncPrev, monthCut, planned, worked, actDiff, actFromReport, dayCalc, issues, dayData, dailyView, newWeekFrom, importXlsx, exportXlsx, noticeText, noticeDays, offPrompt, findRow, applyOff, ordAdd, nextOrd, HOL_ST, holName, importHolXlsx, holAuto, holCalc, HOL_BASE, holNewYear };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else G.RMCore = API;
})(typeof window !== 'undefined' ? window : globalThis);
