// 📅 정비보조 근태현황 (2026-12-01 소장님) — 허브 📊 결산 안. 예전 「🧾 정비보조 월 출역표」 자리
//   자료 = 정비 지원 앱 출퇴근 기록 (sup/{날짜}/rows, tab '근태') — 계산은 정비 지원 attReduce_ 와 같음 (날짜 · 사람마다 아래 줄이 위 줄을 덮음)
//   표 = 룸메이드 📅 근태현황(정비보고서 결산)과 같은 배치: 세로 = 날짜 · 가로 = 사람. 출근한 날만 칸이 차고 쉬는 날은 빈칸
//   검수 (11월 적응 기간 — 출퇴근을 빠뜨린 날이 있을 수 있음): 칸을 누르면 출근 · 퇴근 시각을 넣거나 고치거나 그날 출근을 지움
//     고친 것은 정비 지원 앱 관리자 「시각 고치기」와 같은 모양으로 '근태' 줄을 새로 쌓음 (입력 = 관리자, 지정시각) → 원래 줄은 지우지 않아 이력이 남고,
//     정비 지원 앱 「내 근무」에도 그대로 보임. 규칙 변경 없음 (sup/{날짜}/rows 는 관리자가 쓸 수 있음)
//   🔎 확인할 칸: 퇴근 기록 없음(지난 날) · 출근 기록은 없는데 그날 더티 체크를 한 분(「출근?」 — 누르기 전엔 표 · 엑셀에 안 들어감)
//   ⬇ 엑셀 = 결산 표들과 같은 틀 (xlsxw.js): 근태현황(날짜 × 사람) + 근태 요약(사람별)
const hmSeoul = t => new Date(Number(t) + 9 * 3600e3).toISOString().slice(11, 16);
const clean = v => String(v == null ? '' : v).replace(/^'/, '').replace(/\s+/g, ' ').trim().slice(0, 20);
const num = v => (typeof v === 'number' ? v : v instanceof Date ? v.getTime() : Date.parse(v) || 0);
// ---------- 계산 (정비 지원 attReduce_ 와 같은 규칙) + 이력
function reduce(rows) {
  const out = {};
  rows.forEach(r => {
    const nm = clean(r[2]), kind = String(r[3] || '').trim(), by = String(r[6] || '').trim();
    if (!nm || nm === '관리자') return;
    const at = String(r[7] || '').replace(/^'/, '').trim() || r.__hm;
    const a = out[nm] = out[nm] || { in: '', out: '', fixed: 0, his: [] };
    if (by === '관리자') a.fixed++;
    if (['출근', '퇴근', '퇴근취소', '출근취소'].includes(kind)) a.his.push({ k: kind, at, by, t: r.__t });
    if (kind === '출근') a.in = at;
    else if (kind === '퇴근') a.out = at;
    else if (kind === '퇴근취소') a.out = '';
    else if (kind === '출근취소') { a.in = ''; a.out = ''; }
  });
  return out;
}
const prep = docs => docs.map(x => x.data || {}).filter(x => Array.isArray(x.row))
  .map(x => { const r = x.row.slice(); r.__t = num(x.at) || num(x.clientAt); r.__c = num(x.clientAt); r.__hm = r.__t ? hmSeoul(r.__t) : ''; return r; })
  .sort((a, b) => (a.__t - b.__t) || (a.__c - b.__c));
// 더티 체크 (출근 기록이 없는 날 「출근?」 알림용): 객실마다 마지막 줄이 완료면 그 사람 몫
function checks(rows) {
  const last = {}, out = {};
  rows.forEach(r => { last[clean(r[2])] = r; });
  Object.values(last).forEach(r => { if (String(r[5]) !== '완료') return; const w = clean(r[4]); if (!w) return;
    const o = out[w] = out[w] || { n: 0, f: '', l: '' }; o.n++; if (!o.f || r.__hm < o.f) o.f = r.__hm; if (r.__hm > o.l) o.l = r.__hm; });
  return out;
}
async function readDayOf(S, d) {
  const [a, k] = await Promise.all([S.getQuery('sup/' + d + '/rows', [['tab', '==', '근태']]), S.getQuery('sup/' + d + '/rows', [['tab', '==', '체크']])]);
  const ra = prep(a), rk = prep(k);
  return { att: reduce(ra), chk: checks(rk), n: ra.length };
}
// 📈 초과정비수 (12/1 소장님): 정비보조 날마다 출근 인원 = 이 화면 표 아래 「출근 인원」과 같은 셈 (출근 기록이 있는 분 · 허브 검수로 넣고 고친 것 포함 · 「출근?」은 눌러 넣기 전엔 안 셈)
//   → { ym, cal:[날짜], dayN:[인원], names:{날짜:[이름]}, rows } — 정비보고서 결산 「📈 초과정비수」 탭이 읽음
export async function supAttDays(S, ym, upto) {
  const nd = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate();
  const cal = Array.from({ length: nd }, (_, i) => ym + '-' + String(i + 1).padStart(2, '0')).filter(d => !upto || d <= upto);
  const days = await Promise.all(cal.map(d => readDayOf(S, d)));
  const names = {}, dayN = days.map((D, i) => { const L = Object.keys(D.att).filter(n => n && n !== '관리자' && D.att[n].in).sort((x, y) => x.localeCompare(y, 'ko')); names[cal[i]] = L; return L.length; });
  return { ym, cal, dayN, names, rows: days.reduce((s, D) => s + D.n, 0) };
}

export function setupSupAtt(c) {
  const { S, esc, ymd, XW } = c;
  const thisYm = () => ymd().slice(0, 7);
  const shiftYm = (ym, n) => { const d = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)); return d.toISOString().slice(0, 7); };
  const st = { ym: shiftYm(thisYm(), -1),   // 결산은 보통 지난달 (사우나·미화와 같게)
    busy: false, err: '', res: null, mode: 'time', pop: null, saving: false, msg: '', add: '' };
  const nDays = ym => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate();
  const wd = d => new Date(d + 'T00:00:00Z').getUTCDay();
  const W = '일월화수목금토', dd = d => (+d.slice(5, 7)) + '/' + (+d.slice(8, 10)), ddw = d => dd(d) + '(' + W[wd(d)] + ')';
  const okT = t => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(t || ''));
  const say = m => { st.msg = m; c.draw(); clearTimeout(say.t); say.t = setTimeout(() => { st.msg = ''; c.draw(); }, 3500); };

  if (!document.getElementById('sa-css')) { const css = document.createElement('style'); css.id = 'sa-css';
    css.textContent =
      '.sa-card{position:relative}' +
      // PC 에서는 표가 넓게 (main 760px 밖으로)
      '@media (min-width:900px){.sa-card.wide{width:min(1360px,calc(100vw - 48px));left:50%;transform:translateX(-50%);box-sizing:border-box}}' +
      '.sa-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:12px 0}.sa-kpi{border:1px solid var(--line);border-radius:14px;padding:10px 12px;background:#fff}.sa-kpi small{display:block;font-size:12px;color:var(--muted)}.sa-kpi b{font-size:22px;color:var(--navy)}.sa-kpi span{display:block;font-size:12px;color:var(--muted)}.sa-kpi.warn b{color:#B07A00}.sa-kpi.ok b{color:var(--ok)}' +
      '.sa-chk{border:1.5px solid #F1D48A;background:#FFFBEB;border-radius:14px;padding:10px 12px;margin:0 0 12px}.sa-chk h3{margin:0 0 6px;font-size:15px}.sa-chk h3 small{font-weight:500;color:var(--muted)}.sa-chk .sa-chips{display:flex;flex-wrap:wrap;gap:6px}' +
      '.sa-chip{border:1px solid #E8C76A;background:#fff;border-radius:10px;padding:5px 10px;font:600 13px inherit;font-family:inherit;cursor:pointer;color:#7A5300}.sa-chip.sg{border-style:dashed}.sa-chip b{color:#111827}' +
      '.sa-warn{border:1px solid #F4C7C3;background:#FFF7F6;border-radius:12px;padding:8px 12px;font-size:13px;margin:0 0 10px;color:#8A2A21}' +
      '.sa-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 8px}.sa-bar .sa-seg{display:inline-flex;border:1.5px solid var(--line);border-radius:99px;overflow:hidden}.sa-bar .sa-seg button{border:0;background:#fff;padding:6px 12px;font:700 13px inherit;font-family:inherit;cursor:pointer;color:var(--ink)}.sa-bar .sa-seg button[aria-pressed="true"]{background:var(--navy);color:#fff}' +
      '.sa-bar .sa-add{display:inline-flex;gap:4px;margin-left:auto}.sa-bar .sa-add input{width:110px;border:1.5px solid var(--line);border-radius:10px;padding:5px 8px;font:14px inherit;font-family:inherit}.sa-bar .sa-add button{border:1.5px solid var(--line);background:#fff;border-radius:10px;padding:5px 10px;font:700 13px inherit;font-family:inherit;cursor:pointer}' +
      '.sa-wrap{overflow:auto;max-height:72vh;border:1px solid var(--line);border-radius:12px;background:#fff}' +
      'table.sa-t{border-collapse:separate;border-spacing:0;font-size:12.5px;min-width:100%}table.sa-t th,table.sa-t td{border-right:1px solid #E5E9F0;border-bottom:1px solid #E5E9F0;padding:3px 4px;text-align:center;white-space:nowrap}' +
      'table.sa-t thead th{position:sticky;top:0;z-index:2;background:var(--navy);color:#fff;font-size:12px;padding:6px 4px;min-width:58px}table.sa-t thead th.sa-d{z-index:3;left:0;background:var(--navy);color:#fff}' +
      'table.sa-t td.sa-d,table.sa-t th.sa-d{position:sticky;left:0;z-index:1;background:#F7F9FC;font-weight:800;min-width:62px;text-align:center}table.sa-t td.sa-d.sat{color:#2F6FD0}table.sa-t td.sa-d.sun{color:#D03B3B}' +
      'table.sa-t tr.we td{background:#FDF2F2}table.sa-t tr.we td.sa-d{background:#FBE7E7}' +
      'table.sa-t td.c{cursor:pointer;height:34px;line-height:1.15;position:relative}table.sa-t td.c:hover{box-shadow:inset 0 0 0 2px var(--navy)}table.sa-t td.c.fu{cursor:default}table.sa-t td.c.fu:hover{box-shadow:none}' +
      'table.sa-t td.w{background:#EEF6F1;color:#14532D;font-weight:700}table.sa-t tr.we td.w{background:#E6F1EA}table.sa-t td.w small{display:block;font-weight:500;color:#3F6B52;font-size:11px}' +
      'table.sa-t td.no{background:#FFF0DA;color:#9C5A11;font-weight:800}table.sa-t td.no small{display:block;font-size:10.5px}' +
      'table.sa-t td.sg{background:#FFF8D6;color:#A57A00;font-weight:700;font-size:11.5px;outline:1px dashed #E0B93B;outline-offset:-3px}' +
      'table.sa-t td.fx::after{content:"✎";position:absolute;top:0;right:2px;font-size:9px;color:#6B4FB0}' +
      'table.sa-t tfoot td{position:sticky;bottom:0;background:#EAF0F6;font-weight:800;z-index:1}table.sa-t tfoot tr:nth-child(2) td{bottom:0}table.sa-t tfoot td.sa-d{z-index:2;background:#DCE5F0}' +
      '.sa-leg{font-size:12px;color:var(--muted);margin:8px 0 0;line-height:1.7}.sa-leg i{font-style:normal;display:inline-block;padding:0 6px;border-radius:4px;margin-right:2px}' +
      '.sa-acts{display:grid;grid-template-columns:1fr;gap:8px;margin-top:12px}' +
      '.sa-msg{position:fixed;left:50%;bottom:calc(20px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:95;background:var(--navy);color:#fff;border-radius:12px;padding:10px 16px;font-weight:700;font-size:14px;max-width:90vw}' +
      '.sa-pbg{position:fixed;inset:0;z-index:90;background:rgba(14,30,54,.45);display:flex;align-items:center;justify-content:center;padding:16px}' +
      '.sa-pop{width:100%;max-width:360px;background:#fff;border-radius:18px;padding:16px;box-shadow:0 12px 40px rgba(0,0,0,.25)}.sa-pop h3{margin:0 0 2px;font-size:18px}.sa-pop .sub{font-size:13px;color:var(--muted);margin:0 0 10px}' +
      '.sa-pop .hint{font-size:13px;background:#FFF8D6;border-radius:10px;padding:8px 10px;margin:0 0 10px;color:#7A5300}' +
      '.sa-pop .tm{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 10px}.sa-pop label{font-size:12.5px;font-weight:700;color:var(--muted)}.sa-pop input[type=time]{display:block;width:100%;box-sizing:border-box;min-height:46px;border:1.5px solid var(--line);border-radius:12px;padding:6px 10px;font:700 18px inherit;font-family:inherit;margin-top:3px}' +
      '.sa-pop .his{font-size:12.5px;color:#374151;background:#F7F9FC;border-radius:10px;padding:6px 10px;margin:0 0 10px;max-height:120px;overflow:auto}.sa-pop .his div{padding:1px 0}.sa-pop .his .ad{color:#6B4FB0}' +
      '.sa-pop .row{display:flex;gap:8px}.sa-pop .row button{flex:1;min-height:48px;border-radius:12px;border:0;font:800 15px inherit;font-family:inherit;cursor:pointer}.sa-pop .go{background:var(--brand);color:#fff}.sa-pop .no{background:#F2F5FA;color:#111827}.sa-pop .del{margin-top:8px;width:100%;min-height:42px;border-radius:12px;border:1.5px solid #F4A3A3;background:#FDECEC;color:#B3261E;font:800 14px inherit;font-family:inherit;cursor:pointer}' +
      // 12/1 출역현황 (사람 × 날짜 · 금액)
      '.sa-kpi.pay b{color:#0E5A36}' +
      '.sa-gear{border:1.5px solid var(--line);background:#fff;border-radius:99px;padding:4px 11px;font:700 12.5px inherit;font-family:inherit;color:var(--muted);cursor:pointer}.sa-gear:hover{color:var(--ink,#10233F);border-color:#9BB0CC}td.c small.ot{display:block;font-size:9.5px;line-height:1;color:#B4540A;font-weight:800}.sa-pop .dly{margin:10px 0 0;font-size:14px}.sa-rate{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;border:1px solid var(--line);border-radius:12px;padding:8px 12px;margin:0 0 10px;font-size:13.5px;background:#FAFBFD}.sa-rate input{width:76px;border:1.5px solid var(--line);border-radius:8px;padding:4px 6px;font:700 14px inherit;font-family:inherit;margin:0 3px;text-align:right}.sa-rate .sa-rbtn{margin-left:auto;border:1.5px solid var(--line);background:#fff;border-radius:10px;padding:5px 12px;font:700 13px inherit;font-family:inherit;cursor:pointer}' +
      'table.sa-p th,table.sa-p td{padding:2px 1px;min-width:0}table.sa-p thead th.dy{min-width:30px;width:30px;padding:4px 0;font-size:12px;line-height:1.1}table.sa-p thead th.dy small{display:block;font-size:10px;font-weight:500;opacity:.85}table.sa-p thead th.dy.sat{background:#1D4ED8}table.sa-p thead th.dy.sun{background:#B3261E}' +
      'table.sa-p .sa-n{position:sticky;left:0;z-index:1;background:#F7F9FC;text-align:left;padding:3px 8px;min-width:86px;cursor:pointer}table.sa-p thead th.sa-n{z-index:3;background:var(--navy);color:#fff;cursor:default}table.sa-p td.sa-n b{display:block;font-size:13px}table.sa-p td.sa-n small{display:block;font-size:10.5px;color:var(--muted);white-space:nowrap}table.sa-p tbody td.sa-n:hover{background:#EEF2F8}' +
      'table.sa-p td.c{height:30px;font-size:11px;letter-spacing:-.5px}table.sa-p td.we{background:#FDF2F2}table.sa-p td.w{background:#DCEBFA;color:#10233F;font-weight:800}table.sa-p td.no{background:#FFF0DA;color:#9C5A11}table.sa-p td.vr{background:#FFF4C2;color:#5B4500;font-weight:800;font-size:11px}' +
      'table.sa-p td.amt,table.sa-p th.amt{min-width:84px;text-align:right;padding:2px 8px;font-weight:800;color:#0E5A36;position:sticky;right:0;z-index:1;background:#F3FAF6;box-shadow:-2px 0 0 #E5E9F0}table.sa-p thead th.amt{z-index:3;background:var(--navy);color:#fff}table.sa-p tfoot td.amt{z-index:2;background:#DCEFE3}table.sa-p td.b{font-weight:800}table.sa-p tfoot td{font-size:11.5px}table.sa-p tfoot td.sa-n small{font-size:10px;font-weight:500;color:var(--muted)}table.sa-p tfoot tr:first-child td{bottom:22px}' +
      '.sa-pop .pay{border-top:1px dashed var(--line);padding:8px 0 4px;margin:0 0 6px}.sa-pop .pay>b{display:block;font-size:13px;margin:0 0 6px}.sa-pop .seg{display:flex;gap:4px;flex-wrap:wrap}.sa-pop .seg button{flex:1;min-height:38px;border:1.5px solid var(--line);background:#fff;border-radius:10px;font:700 13px inherit;font-family:inherit;cursor:pointer;padding:0 6px}.sa-pop .seg button[aria-pressed="true"]{background:var(--navy);border-color:var(--navy);color:#fff}' +
      '.sa-pop .pvl{display:flex;align-items:center;gap:6px;margin:8px 0 0;font-size:13px;font-weight:700;color:var(--muted)}.sa-pop .pvl input{flex:1;min-width:0;min-height:40px;border:1.5px solid var(--line);border-radius:10px;padding:4px 10px;font:700 16px inherit;font-family:inherit;color:var(--ink)}' +
      '.sa-pop .er{color:var(--warn);font-weight:700;font-size:13.5px;min-height:18px;margin:0 0 6px}';
    document.head.appendChild(css); }

  const readDay = d => readDayOf(S, d);
  async function make() {
    if (st.busy) return;
    const ym = st.ym, nd = nDays(ym), last = ym === thisYm() ? +ymd().slice(8, 10) : nd;
    if (ym > thisYm()) { st.err = '아직 오지 않은 달이에요.'; c.draw(); return; }
    st.busy = true; st.err = ''; st.res = null; c.draw();
    try {
      const cal = Array.from({ length: nd }, (_, i) => ym + '-' + String(i + 1).padStart(2, '0'));
      const [days, pay] = await Promise.all([Promise.all(cal.slice(0, last).map(readDay)), loadPay(ym)]);
      st.res = { ym, nd, last, cal, days, added: [], pay, at: Date.now() }; st.rateV = st.hrsV = null;
    } catch (e) { st.err = '기록을 못 읽었어요: ' + (e && (e.code || e.message) || e); }
    st.busy = false; c.draw();
  }
  // 표 모양: 사람 · 칸 · 합계
  function table(R) {
    const set = {};
    R.days.forEach(D => { Object.keys(D.att).forEach(n => { if (D.att[n].in) set[n] = 1; }); Object.keys(D.chk).forEach(n => { if (!(D.att[n] && D.att[n].in)) set[n] = 1; }); });
    R.added.forEach(n => { set[n] = 1; }); if (R.pay) Object.keys(R.pay.ppl).concat(Object.keys(R.pay.add)).forEach(n => { set[n] = 1; });
    const names = Object.keys(set).filter(n => n && n !== '관리자').sort((x, y) => x.localeCompare(y, 'ko'));
    const today = ymd();
    const cell = (n, i) => {
      const d = R.cal[i], D = R.days[i];
      if (!D) return { k: 'fu' };   // 아직 안 온 날
      const a = D.att[n], k = D.chk[n];
      if (a && a.in) return { k: a.out || d === today ? 'w' : 'no', in: a.in, out: a.out, fx: a.fixed > 0, chk: k };
      if (k) return { k: 'sg', chk: k, fx: !!(a && a.fixed) };
      return { k: 'e', fx: !!(a && a.fixed) };
    };
    const grid = names.map(n => R.cal.map((_, i) => cell(n, i)));
    // 사람마다 보통 출근 · 퇴근 시각 (빈칸 채울 때 미리 넣어 둘 값) = 가운데 값
    const mid = A => { const s = A.filter(Boolean).sort(); return s.length ? s[Math.floor((s.length - 1) / 2)] : ''; };
    const per = names.map((n, j) => { const C = grid[j], W2 = C.filter(x => x.k === 'w' || x.k === 'no');
      return { n, work: W2.length, no: C.filter(x => x.k === 'no').length, sg: C.filter(x => x.k === 'sg').length, fx: C.filter(x => (x.k === 'w' || x.k === 'no') && x.fx).length,
        inM: mid(W2.map(x => x.in)), outM: mid(W2.map(x => x.out)), first: R.cal[C.findIndex(x => x.k === 'w' || x.k === 'no')] || '', lastD: R.cal[C.length - 1 - C.slice().reverse().findIndex(x => x.k === 'w' || x.k === 'no')] || '',
        fxL: C.map((x, i) => (x.k === 'w' || x.k === 'no') && x.fx ? dd(R.cal[i]) : '').filter(Boolean) }; });
    const dayN = R.cal.map((_, i) => grid.filter(C => C[i].k === 'w' || C[i].k === 'no').length);
    const todo = [];
    names.forEach((n, j) => grid[j].forEach((x, i) => { if (x.k === 'no' || x.k === 'sg') todo.push({ n, i, k: x.k, x }); }));
    todo.sort((a, b) => a.i - b.i || a.n.localeCompare(b.n, 'ko'));
    const firstRec = R.days.findIndex(D => D.n > 0);
    return { names, grid, per, dayN, todo, firstRec, rows: R.days.reduce((s, D) => s + D.n, 0) };
  }
  // ---------- 💰 금액 (12/1 소장님: 10월 「정비보조 출역현황」 양식 — 출근 1 = 정시 일급 · 숫자 = 그날 근무시간 × 시급 · 100 이상 = 그 금액)
  //   저장 uploads/suppay_YYYY-MM = { csv:'', kind:'suppay', rate, hrs, cell:{이름:{일:값}}, ot:{이름:{일:초과시간}} (12/1 출근한 날 정시 넘긴 시간 × 시급), add:{이름:[금액, 사유]}, ppl:{이름:[성별, 구분]} } — 관리자만 읽고 씀 (규칙 그대로)
  const PAY0 = { rate: 12384, hrs: 4.5 };
  const daily = P => Math.round(P.rate * P.hrs);
  const money = (P, v) => v == null ? 0 : v === 1 ? daily(P) : v < 100 ? Math.round(v * P.rate) : v;
  const won = v => Math.round(v || 0).toLocaleString('ko-KR');
  const vTxt = v => v === 1 ? '출근' : v < 100 ? (+v.toFixed(2)) + 'h' : (v % 10000 === 0 ? v / 10000 + '만' : (Math.round(v / 1000) + '천'));
  async function loadPay(ym) {
    const [cur, prev] = await Promise.all([S.get('uploads/suppay_' + ym).catch(() => null), S.get('uploads/suppay_' + shiftYm(ym, -1)).catch(() => null)]);
    const b = cur || prev || {};
    return { rate: Number(b.rate) || PAY0.rate, hrs: Number(b.hrs) || PAY0.hrs, cell: (cur && cur.cell) || {}, ot: (cur && cur.ot) || {}, add: (cur && cur.add) || {}, ppl: (cur && cur.ppl) || {}, prevPpl: (prev && prev.ppl) || {}, saved: !!cur };
  }
  async function savePay(R, what) {
    const P = R.pay;
    await S.set('uploads/suppay_' + R.ym, { csv: '', kind: 'suppay', ym: R.ym, rate: P.rate, hrs: P.hrs, cell: P.cell, ot: P.ot, add: P.add, ppl: P.ppl, at: S.SERVER_TIME, by: c.who ? c.who() : '', what: String(what || '').slice(0, 60) });
    P.saved = true;
  }
  const pplOf = (P, n) => P.ppl[n] || P.prevPpl[n] || ['', '재직'];
  // 사람 × 날짜 값 · 금액
  function pay(R, T) {
    const P = R.pay, cellV = (n, j, i) => { const x = T.grid[j][i]; if (x.k !== 'w' && x.k !== 'no') return null; const o = P.cell[n] && P.cell[n][i + 1]; return o != null && o > 0 ? Number(o) : 1; };
    const V = T.names.map((n, j) => R.cal.map((_, i) => cellV(n, j, i)));
    // 초과 시간: 정시(출근)로 일한 날만
    const O = T.names.map((n, j) => R.cal.map((_, i) => { const h = Number(P.ot[n] && P.ot[n][i + 1]) || 0; return V[j][i] === 1 && h > 0 ? h : 0; }));
    const per = T.names.map((n, j) => { const v = V[j].filter(x => x != null), fix = v.filter(x => x === 1).length, a = P.add[n] || [];
      const fixAmt = fix * daily(P), varAmt = v.filter(x => x !== 1).reduce((s, x) => s + money(P, x), 0), add = Number(a[0]) || 0;
      const otH = Math.round(O[j].reduce((s, x) => s + x, 0) * 100) / 100, otAmt = Math.round(otH * P.rate);
      return { n, att: v.length, fix, vr: v.length - fix, fixAmt, varAmt, otH, otAmt, add, why: a[1] || '', total: fixAmt + varAmt + otAmt + add, ppl: pplOf(P, n) }; });
    const dayAmt = R.cal.map((_, i) => V.reduce((s, row) => s + money(P, row[i]), 0) + Math.round(O.reduce((s, row) => s + row[i], 0) * P.rate));
    return { V, O, per, dayAmt, total: per.reduce((s, p) => s + p.total, 0) };
  }

  // ---------- 화면
  function html() {
    // 12/1 소장님: 들어오면 바로 표 (「만들기」 안 눌러도) — 달을 바꿔도 바로 읽음
    if (!(st.res && st.res.ym === st.ym) && !st.busy && !st.err) setTimeout(make, 0);
    const R = st.res && st.res.ym === st.ym ? st.res : null, T = R ? table(R) : null, M = T ? pay(R, T) : null;
    let h = '<div class="card sa-card' + (T && T.names.length ? ' wide' : '') + '"><h2>📅 정비보조 근태현황 · 출역</h2><p class="note sa-intro" style="margin:0 0 12px">정비 지원 앱 출퇴근 기록으로 한 달 출역표와 지급 금액을 만들어요. 출근한 날만 칸이 차고 쉬는 날은 빈칸이에요. 날짜 칸을 누르면 출퇴근 · 시간제 · 금액을, 이름을 누르면 성별 · 구분 · 추가 지급을 고칠 수 있어요.</p>' +
      '<div class="cl-ym"><button class="ds-nav ref" data-sa="prev" aria-label="이전 달">‹</button><b>' + esc(st.ym.replace('-', '년 ')) + '월</b><button class="ds-nav ref" data-sa="next" aria-label="다음 달"' + (st.ym >= thisYm() ? ' disabled' : '') + '>›</button></div>' +
      '<button class="big-btn" style="margin-top:12px" data-sa="make"' + (st.busy ? ' disabled' : '') + '>' + (st.busy || !R && !st.err ? '출퇴근 기록 읽는 중…' : '↻ 다시 읽기') + '</button>';
    if (st.err) h += '<p class="err" style="margin:10px 0 0">' + esc(st.err) + '</p>';
    if (R) {
      if (!T.names.length) h += '<p class="note" style="margin:12px 0 0">이 달에는 앱 출근 기록이 없어요. 앱으로 옮기기 전 달이면 정비 지원 앱 관리자 화면의 「월 출역표 만들기」(구글 시트)를 써 주세요.</p>';
      else {
        const P = R.pay, nNo = T.todo.filter(x => x.k === 'no').length, nSg = T.todo.filter(x => x.k === 'sg').length, man = T.dayN.reduce((a, b) => a + b, 0);
        h += '<div class="sa-kpis"><div class="sa-kpi pay"><small>총 지급 금액</small><b>' + won(M.total) + '원</b><span>정시 ' + won(M.per.reduce((s, p) => s + p.fixAmt, 0)) + ' · 변동 ' + won(M.per.reduce((s, p) => s + p.varAmt, 0)) + (M.per.some(p => p.otAmt) ? ' · 초과 ' + won(M.per.reduce((s, p) => s + p.otAmt, 0)) : '') + ' · 추가 ' + won(M.per.reduce((s, p) => s + p.add, 0)) + '</span></div>' +
          '<div class="sa-kpi"><small>근무 인원 · 연인원</small><b>' + T.names.length + '명 · ' + man + '</b><span>하루 평균 ' + (R.last ? (man / R.last).toFixed(1) : '-') + '명' + (R.ym === thisYm() ? ' · 오늘까지' : '') + '</span></div>' +
          '<div class="sa-kpi ' + (nNo + nSg ? 'warn' : 'ok') + '"><small>확인할 칸</small><b>' + (nNo + nSg ? nNo + nSg + '칸' : '없음 ✓') + '</b><span>' + (nNo + nSg ? '퇴근 없음 ' + nNo + ' · 출근? ' + nSg : '모두 확인됐어요') + '</span></div></div>';
        if (T.firstRec > 0) h += '<div class="sa-warn">⚠ ' + dd(R.cal[0]) + ' ~ ' + dd(R.cal[T.firstRec - 1]) + '은 앱 출퇴근 기록이 하나도 없어요 (앱으로 옮기기 전 날일 수 있어요). 그날 일한 분이 있으면 칸을 눌러 넣어 주세요.</div>';
        if (T.todo.length) h += '<div class="sa-chk"><h3>🔎 확인할 칸 ' + T.todo.length + '개 <small>— 누르면 그 칸이 열려요</small></h3><div class="sa-chips">' +
          T.todo.map(t => '<button class="sa-chip' + (t.k === 'sg' ? ' sg' : '') + '" data-sacell="' + esc(t.n) + '|' + t.i + '"><b>' + esc(t.n) + '</b> ' + ddw(R.cal[t.i]) + ' · ' + (t.k === 'no' ? '퇴근 기록 없음' : '출근 기록 없음 (더티 ' + t.x.chk.n + '실)') + '</button>').join('') + '</div></div>';
        h += '<div class="sa-bar"><button class="sa-gear" data-sa="rateopen" title="시급 설정">⚙ 시급 ' + won(P.rate) + '원</button><span class="note" style="margin:0">칸에 마우스를 올리면 출퇴근 시각이 보여요 · 엑셀엔 「출근」과 금액만 들어가요</span>' +
          '<span class="sa-add"><input id="sa-add" placeholder="이름 추가" maxlength="20" value="' + esc(st.add) + '"><button data-sa="add">+ 줄</button></span></div>';
        const dcls = d => { const w = wd(d); return w === 6 ? ' sat' : w === 0 ? ' sun' : ''; };
        h += '<div class="sa-wrap" data-keep="sa"><table class="sa-t sa-p"><thead><tr><th class="sa-n">성 명</th>' + R.cal.map(d => '<th class="dy' + dcls(d) + '">' + (+d.slice(8)) + '<small>' + W[wd(d)] + '</small></th>').join('') + '<th>출근<br>일수</th><th class="amt">지급 금액</th></tr></thead><tbody>' +
          T.names.map((n, j) => { const p = M.per[j];
            return '<tr><td class="sa-n" data-saper="' + esc(n) + '" title="누르면 성별 · 구분 · 추가 지급"><b>' + esc(n) + '</b><small>' + esc([p.ppl[0], p.ppl[1]].filter(Boolean).join(' · ')) + (p.add ? ' · +' + won(p.add) : '') + '</small></td>' +
              R.cal.map((d, i) => { const x = T.grid[j][i], v = M.V[j][i], we = dcls(d) ? ' we' : '';
                const oh = M.O[j][i], cls = 'c ' + x.k + we + (v != null && v !== 1 || oh ? ' vr' : '') + (x.fx && (x.k === 'w' || x.k === 'no') ? ' fx' : ''), at = x.k === 'fu' ? '' : ' data-sacell="' + esc(n) + '|' + i + '"';
                const tip = x.k === 'w' || x.k === 'no' ? ' title="' + esc(dd(d) + ' ' + x.in + '~' + (x.out || '퇴근 없음') + (v !== 1 ? ' · ' + vTxt(v) + ' ' + won(money(R.pay, v)) + '원' : '') + (oh ? ' · 초과 ' + oh + '시간 ' + won(Math.round(oh * R.pay.rate)) + '원' : '')) + '"' : x.k === 'sg' ? ' title="출근 기록 없음 · 더티 ' + x.chk.n + '실"' : '';
                return '<td class="' + cls + '"' + at + tip + '>' + (v != null ? vTxt(v) : x.k === 'sg' ? '?' : '') + (oh ? '<small class="ot">+' + oh + 'h</small>' : '') + '</td>'; }).join('') +
              '<td class="b">' + p.att + '</td><td class="amt">' + won(p.total) + '</td></tr>'; }).join('') +
          '</tbody><tfoot><tr><td class="sa-n">출근 인원</td>' + R.cal.map((_, i) => '<td>' + (R.days[i] ? T.dayN[i] || '' : '') + '</td>').join('') + '<td class="b">' + man + '</td><td></td></tr>' +
          '<tr><td class="sa-n">일자별 금액<small>단위 천원</small></td>' + R.cal.map((_, i) => '<td title="' + won(M.dayAmt[i]) + '원">' + (M.dayAmt[i] ? Math.round(M.dayAmt[i] / 1000) : '') + '</td>').join('') + '<td></td><td class="amt">' + won(M.total) + '</td></tr></tfoot></table></div>' +
          '<p class="sa-leg"><i style="background:#DCEBFA;color:#10233F;font-weight:800">출근</i> 정시 근로 (일급 ' + won(daily(P)) + '원) &nbsp; <i style="background:#FFF4C2;font-weight:800">출근 <span style="color:#B4540A">+1h</span></i> 정시 + 초과 근로 (초과 시간 × 시급) &nbsp; <i style="background:#FFF4C2;font-weight:800">5.5h · 7만</i> 시간제 · 금액 직접 &nbsp; <i style="background:#FFF0DA;color:#9C5A11;font-weight:800">출근</i> 퇴근 기록 없음 (그래도 출근으로 셈) &nbsp; <i style="background:#FFF8D6;color:#A57A00;outline:1px dashed #E0B93B">?</i> 출근 기록은 없는데 더티 체크를 함 (넣기 전엔 안 셈) &nbsp; ✎ 관리자가 넣거나 고친 날 &nbsp; 빈칸 = 휴무</p>' +
          '<div class="sa-acts"><button class="big-btn" data-sa="xlsx">⬇ 엑셀로 받기 (출역현황)</button></div>' +
          (T.todo.length ? '<p class="note" style="margin:8px 0 0">확인할 칸이 남아 있어도 받을 수 있어요. 「퇴근 없음」 칸은 출근으로, 「?」 칸은 빈칸으로 들어가요.</p>' : '');
      }
    }
    h += '</div>';
    if (st.pop && R) h += popHtml(R, T, M);
    if (st.per && R) h += perHtml(R, T, M);
    if (st.rp && R) h += rateHtml(R);
    if (st.msg) h += '<div class="sa-msg">' + esc(st.msg) + '</div>';
    return h;
  }
  function popHtml(R, T, M) {
    const P = st.pop, d = R.cal[P.i], D = R.days[P.i] || { att: {}, chk: {} }, a = D.att[P.n] || { in: '', out: '', his: [] }, k = D.chk[P.n], p = T.per.find(x => x.n === P.n) || {};
    const by = b => b === '관리자' ? '<span class="ad">관리자</span>' : '본인';
    let h = '<div class="sa-pbg" data-sa="bg"><div class="sa-pop" role="dialog" aria-label="근태 고치기"><h3>' + esc(P.n) + '</h3><p class="sub">' + esc(d.replace(/-/g, '.')) + ' (' + W[wd(d)] + ')' + (a.in ? ' · 지금 ' + esc(a.in) + '~' + esc(a.out || '') : ' · 지금 출근 기록 없음') + '</p>';
    if (k) h += '<div class="hint">이날 더티 ' + k.n + '실 체크 (' + esc(k.f) + ' ~ ' + esc(k.l) + ')' + (a.in ? '' : ' — 출근 체크를 빠뜨린 것 같아요') + '</div>';
    if (a.his.length) h += '<div class="his"><b>기록</b>' + a.his.map(x => '<div>' + esc(x.at) + ' ' + esc(x.k) + ' · ' + by(x.by) + '</div>').join('') + '</div>';
    const iv = P.inV != null ? P.inV : a.in || (k && k.f && p.inM && k.f < p.inM ? k.f : p.inM) || '', ov = P.outV != null ? P.outV : a.out || (a.in ? '' : p.outM) || '';
    h += '<div class="tm"><label>출근<input type="time" id="sa-in" value="' + esc(iv) + '"></label><label>퇴근 <small>(모르면 비움)</small><input type="time" id="sa-out" value="' + esc(ov) + '"></label></div>' +
      (!a.in && (iv || ov) ? '<p class="note" style="margin:-4px 0 8px;font-size:12px">미리 넣은 시각은 이분의 평소 출퇴근 시각이에요. 맞게 고쳐 주세요.</p>' : '');
    // 💰 이날 지급 (정시 · 시간제 · 금액 직접)
    const o = R.pay.cell[P.n] && R.pay.cell[P.n][P.i + 1], cur = o > 1 ? (o < 100 ? 'h' : 'a') : '1';
    const pk = P.pk || cur, pv = P.pv != null ? P.pv : (o > 1 ? String(o) : ''), o0 = R.pay.ot[P.n] && R.pay.ot[P.n][P.i + 1], otv = P.otV != null ? P.otV : (o0 ? String(o0) : '');
    h += '<div class="pay"><b>💰 이날 지급</b><div class="seg">' + [['1', '정시 (' + won(daily(R.pay)) + ')'], ['h', '시간제'], ['a', '금액 직접']].map(([kk, t]) => '<button data-sapk="' + kk + '" aria-pressed="' + (pk === kk) + '">' + t + '</button>').join('') + '</div>' +
      (pk !== '1' ? '<label class="pvl">' + (pk === 'h' ? '근무 시간' : '지급 금액') + '<input id="sa-pv" inputmode="decimal" value="' + esc(pv) + '" placeholder="' + (pk === 'h' ? '예: 5.5' : '예: 70000') + '">' + (pk === 'h' ? '시간 × ' + won(R.pay.rate) + '원' : '원') + '</label>' :
        '<label class="pvl">초과 근로<input id="sa-ot" inputmode="decimal" value="' + esc(otv) + '" placeholder="없으면 비움 · 예: 1">시간 × ' + won(R.pay.rate) + '원</label>') + '</div>';
    h += '<p class="er">' + esc(P.err || '') + '</p><div class="row"><button class="no" data-sa="close">닫기</button><button class="go" data-sa="save"' + (st.saving ? ' disabled' : '') + '>' + (st.saving ? '저장 중…' : a.in ? '저장' : '출근 넣기') + '</button></div>' +
      (a.in ? '<button class="del" data-sa="clear"' + (st.saving ? ' disabled' : '') + '>이날 출근 지우기 (휴무로)</button>' : '') + '</div></div>';
    return h;
  }
  // ⚙ 시급 설정 (작은 창) — 시급을 바꾸면 정시 일급 · 시간제 · 초과 근로 금액이 모두 다시 계산됨
  function rateHtml(R) {
    const P = R.pay, rv = st.rateV != null ? st.rateV : String(P.rate), hv = st.hrsV != null ? st.hrsV : String(P.hrs);
    return '<div class="sa-pbg" data-sa="bg"><div class="sa-pop" role="dialog" aria-label="시급 설정"><h3>⚙ 시급 설정</h3><p class="sub">' + esc(R.ym.replace('-', '년 ')) + '월부터 적용 · 다음 달로 이어져요</p>' +
      '<div class="pay"><label class="pvl">시급<input id="sa-rate" inputmode="numeric" value="' + esc(rv) + '">원</label><label class="pvl">정시 근로<input id="sa-hrs" inputmode="decimal" value="' + esc(hv) + '">시간</label>' +
      '<p class="dly">정시 일급 <b id="sa-dly">' + esc(dlyTxt(rv, hv)) + '</b></p></div>' +
      '<p class="er">' + esc(st.rpErr || '') + '</p><div class="row"><button class="no" data-sa="close">닫기</button><button class="go" data-sa="rate"' + (st.saving ? ' disabled' : '') + '>' + (st.saving ? '저장 중…' : '저장') + '</button></div></div></div>';
  }
  const dlyTxt = (rv, hv) => { const r = Number(String(rv).replace(/[,\s원]/g, '')), hh = Number(String(hv).replace(/[\s시간]/g, '')); return r > 0 && hh > 0 ? won(Math.round(r * hh)) + '원 (' + won(r) + ' × ' + hh + '시간)' : '-'; };
  function perHtml(R, T, M) {
    const Q = st.per, p = M.per.find(x => x.n === Q.n) || { ppl: pplOf(R.pay, Q.n), add: 0, why: '', att: 0, total: 0 };
    const sx = Q.sx != null ? Q.sx : p.ppl[0], gb = Q.gb != null ? Q.gb : p.ppl[1], ad = Q.ad != null ? Q.ad : (p.add ? String(p.add) : ''), wy = Q.wy != null ? Q.wy : p.why;
    return '<div class="sa-pbg" data-sa="bg"><div class="sa-pop" role="dialog" aria-label="사람 설정"><h3>' + esc(Q.n) + '</h3><p class="sub">' + esc(R.ym.replace('-', '년 ')) + '월 · 출근 ' + p.att + '일 · 지급 ' + won(p.total) + '원</p>' +
      '<div class="pay"><b>성별</b><div class="seg">' + ['남', '여', ''].map(v => '<button data-sasx="' + v + '" aria-pressed="' + (sx === v) + '">' + (v || '비움') + '</button>').join('') + '</div></div>' +
      '<div class="pay"><b>구분</b><div class="seg">' + ['재직', '퇴사'].map(v => '<button data-sagb="' + v + '" aria-pressed="' + (gb === v) + '">' + v + '</button>').join('') + '</div></div>' +
      '<div class="pay"><label class="pvl">추가 지급<input id="sa-ad" inputmode="numeric" value="' + esc(ad) + '" placeholder="예: 27864">원</label><label class="pvl wide">사유<input id="sa-wy" maxlength="40" value="' + esc(wy) + '" placeholder="예: 1.5배 수당 적용"></label></div>' +
      '<p class="er">' + esc(Q.err || '') + '</p><div class="row"><button class="no" data-sa="close">닫기</button><button class="go" data-sa="persave"' + (st.saving ? ' disabled' : '') + '>' + (st.saving ? '저장 중…' : '저장') + '</button></div></div></div>';
  }
  // ---------- 저장: 출퇴근 = 정비 지원 attEdit 와 같은 줄 (입력 = 관리자 · 지정시각, 기존 줄은 그대로) · 지급 = uploads/suppay_YYYY-MM
  async function save(clear) {
    const R = st.res, P = st.pop; if (!R || !P || st.saving) return;
    const d = R.cal[P.i], a = (R.days[P.i] && R.days[P.i].att[P.n]) || { in: '', out: '' }, rows = [];
    const inT = (document.getElementById('sa-in') || {}).value || '', outT = (document.getElementById('sa-out') || {}).value || '';
    P.inV = inT; P.outV = outT;
    const memo = ('허브 검수' + (c.who && c.who() ? ' ' + c.who() : '')).slice(0, 60);
    let payCh = false, nv = null, otCh = false, otNew = 0;
    if (clear) { if (!a.in) return; rows.push([null, d, P.n, '출근취소', '', memo, '관리자', '']); if (R.pay.ot[P.n] && R.pay.ot[P.n][P.i + 1]) { otCh = true; otNew = 0; payCh = true; } }
    else {
      if (!okT(inT)) { P.err = '출근 시각을 넣어 주세요. (예: 08:00)'; c.draw(); return; }
      if (outT && !okT(outT)) { P.err = '퇴근 시각을 확인해 주세요.'; c.draw(); return; }
      if (outT && outT <= inT) { P.err = '퇴근 시각이 출근 시각보다 빨라요.'; c.draw(); return; }
      if (inT !== a.in) rows.push([null, d, P.n, '출근', '', memo, '관리자', "'" + inT]);
      if (outT && outT !== a.out) rows.push([null, d, P.n, '퇴근', '', memo, '관리자', "'" + outT]);
      if (!outT && a.out) rows.push([null, d, P.n, '퇴근취소', '', memo, '관리자', '']);
      const o = R.pay.cell[P.n] && R.pay.cell[P.n][P.i + 1], cur = o > 1 ? (o < 100 ? 'h' : 'a') : '1', pk = P.pk || cur;
      const raw = (document.getElementById('sa-pv') || {}).value; if (raw != null) P.pv = raw;
      const otRaw = (document.getElementById('sa-ot') || {}).value; if (otRaw != null) P.otV = otRaw;
      const o0 = Number(R.pay.ot[P.n] && R.pay.ot[P.n][P.i + 1]) || 0; let ot = 0;
      if (pk === '1') { nv = null; const y = String(P.otV != null ? P.otV : o0 || '').replace(/[,\s시간h]/g, '');
        if (y) { ot = Number(y); if (!(ot > 0 && ot < 12)) { P.err = '초과 근로 시간을 확인해 주세요. (예: 1 · 0.5)'; c.draw(); return; } ot = Math.round(ot * 100) / 100; } }
      else { const x = Number(String(P.pv || '').replace(/[,\s원시간h]/g, ''));
        if (pk === 'h' && !(x > 0 && x < 24)) { P.err = '근무 시간을 넣어 주세요. (예: 5.5)'; c.draw(); return; }
        if (pk === 'h' && x === 1) { P.err = '1시간은 정시와 헷갈려요. 금액 직접으로 넣어 주세요.'; c.draw(); return; }
        if (pk === 'a' && !(x >= 100)) { P.err = '지급 금액을 원 단위로 넣어 주세요. (예: 70000)'; c.draw(); return; }
        nv = Math.round(x * 100) / 100; }
      otCh = ot !== o0; if (otCh) otNew = ot;
      payCh = (nv || null) !== (o > 1 ? o : null) || otCh;
      if (!rows.length && !payCh) { P.err = '바뀐 내용이 없어요.'; c.draw(); return; }
    }
    st.saving = true; P.err = ''; c.draw();
    const t0 = Date.now();
    try {
      if (rows.length) await S.batch(rows.map((r, i) => ({ op: 'add', path: 'sup/' + d + '/rows', data: { tab: '근태', row: r, at: S.SERVER_TIME, clientAt: new Date(t0 + i), uid: c.uid ? c.uid() : '', by: '관리자' } })));
      if (payCh) { const C = R.pay.cell[P.n] = Object.assign({}, R.pay.cell[P.n]); if (nv) C[P.i + 1] = nv; else delete C[P.i + 1]; if (!Object.keys(C).length) delete R.pay.cell[P.n];
        if (otCh) { const X = R.pay.ot[P.n] = Object.assign({}, R.pay.ot[P.n]); if (otNew) X[P.i + 1] = otNew; else delete X[P.i + 1]; if (!Object.keys(X).length) delete R.pay.ot[P.n]; }
        if (!R.pay.ppl[P.n]) R.pay.ppl[P.n] = pplOf(R.pay, P.n).slice(); await savePay(R, P.n + ' ' + dd(d) + ' 지급'); }
      if (rows.length) R.days[P.i] = await readDay(d);
      st.pop = null; st.saving = false;
      say(P.n + ' ' + dd(d) + (clear ? ' 출근 지웠어요' : ' 저장했어요') + (rows.length ? ' (정비 지원 앱 기록에도 남아요)' : ''));
    } catch (e) { st.saving = false; P.err = '저장 못 했어요: ' + (e && (e.code || e.message) || e); c.draw(); }
  }
  async function savePer() {
    const R = st.res, Q = st.per; if (!R || !Q || st.saving) return;
    const cur = pplOf(R.pay, Q.n), a0 = R.pay.add[Q.n] || [];
    const sx = Q.sx != null ? Q.sx : cur[0], gb = Q.gb != null ? Q.gb : cur[1];
    const adRaw = String((document.getElementById('sa-ad') || {}).value || '').replace(/[,\s원]/g, ''), wy = String((document.getElementById('sa-wy') || {}).value || '').trim().slice(0, 40);
    const ad = adRaw ? Number(adRaw) : 0;
    if (adRaw && !isFinite(ad)) { Q.err = '추가 지급은 숫자로 넣어 주세요.'; c.draw(); return; }
    if (ad && !wy) { Q.err = '추가 지급 사유를 적어 주세요.'; c.draw(); return; }
    st.saving = true; Q.err = ''; c.draw();
    try {
      R.pay.ppl[Q.n] = [sx, gb];
      if (ad || wy) R.pay.add[Q.n] = [ad, wy]; else delete R.pay.add[Q.n];
      if (!a0.length && !ad && !wy && cur[0] === sx && cur[1] === gb && R.pay.saved) { /* 그대로 */ }
      await savePay(R, Q.n + ' 설정');
      st.per = null; st.saving = false; say(Q.n + ' 님 저장했어요');
    } catch (e) { st.saving = false; Q.err = '저장 못 했어요: ' + (e && (e.code || e.message) || e); c.draw(); }
  }
  async function saveRate() {
    const R = st.res; if (!R || st.saving) return;
    const r = Number(String(st.rateV != null ? st.rateV : R.pay.rate).replace(/[,\s원]/g, '')), hh = Number(String(st.hrsV != null ? st.hrsV : R.pay.hrs).replace(/[\s시간]/g, ''));
    if (!(r >= 1000 && r < 100000)) { st.rpErr = '시급을 확인해 주세요. (예: 12384)'; c.draw(); return; }
    if (!(hh > 0 && hh <= 12)) { st.rpErr = '정시 근로시간을 확인해 주세요. (예: 4.5)'; c.draw(); return; }
    st.saving = true;
    try { R.pay.rate = r; R.pay.hrs = hh; T_names(R).forEach(n => { if (!R.pay.ppl[n]) R.pay.ppl[n] = pplOf(R.pay, n).slice(); }); await savePay(R, '단가 ' + r + '×' + hh); st.rateV = st.hrsV = null; st.rp = false; st.rpErr = ''; st.saving = false; say('단가 저장했어요 · 정시 일급 ' + won(daily(R.pay)) + '원'); }
    catch (e) { st.saving = false; st.rpErr = '저장 못 했어요: ' + (e && (e.code || e.message) || e); c.draw(); }
  }
  const T_names = R => table(R).names;

  // ---------- ⬇ 엑셀 = 10월 「정비보조 출역현황」 배치 (가로 날짜 · 세로 사람 · 금액 · 일자별 인원 · 일자별 금액 · 총 지급 금액). 합계 칸은 엑셀 수식 (설정 시트의 시급 · 정시 시간)
  function sheets(R) {
    const T = table(R), M = pay(R, T), P = R.pay, ym = (+R.ym.slice(0, 4)) + '년 ' + (+R.ym.slice(5)) + '월', made = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
    const J = T.names.map((_, j) => j).filter(j => M.per[j].att > 0 || M.per[j].add), nd = R.nd, C = XW.col;
    const D0 = 4, DL = D0 + nd - 1, cA = DL + 1;   // E… = 날짜 · 그 뒤 10칸
    const cc = k => C(cA + k);   // 0 출근일수 · 1 정시일수 · 2 변동일수 · 3 정시 근로액 · 4 변동 근로액 · 5 초과 시간 · 6 초과 근로액 · 7 추가 지급 · 8 사유 · 9 지급 금액
    const RATE = "'설정'!$B$4", DAILY = "'설정'!$B$6", OT = "'초과근로'!";
    const rows = [], merge = [], heights = {};
    const lastC = cc(9);
    rows.push([{ v: ym + '  정비보조 출역 현황', s: 'title2' }]); merge.push('A1:' + C(cA - 1) + '1'); heights[0] = 34;
    const top = rows[0]; top[cA] = { v: '총 지급 금액', s: 'kl' }; for (let k = 1; k < 5; k++) top[cA + k] = { v: '', s: 'kl' }; top[cA + 5] = { v: M.total, f: '', s: 'tw' }; for (let k = 6; k < 10; k++) top[cA + k] = { v: '', s: 'tw' };
    merge.push(cc(0) + '1:' + cc(4) + '1', cc(5) + '1:' + cc(9) + '1');
    rows.push([{ v: '한화리조트 해운대 · 유니에스   |   일자 칸 :  출근 = 정시 근로 (' + won(daily(P)) + '원 = 시급 ' + won(P.rate) + ' × ' + P.hrs + '시간)   ·   숫자h = 그날 근무시간 × 시급   ·   금액 = 그대로 지급   ·   노란 출근 = 초과 근로 있음 (초과근로 시트)   ·   빈칸 = 휴무   |   정비 지원 앱 출퇴근 기록   |   만든 시각 ' + made, s: 'sub' }]); merge.push('A2:' + lastC + '2');
    const h1 = [{ v: '순번', s: 'hl' }, { v: '성    명', s: 'hl' }, { v: '성별', s: 'hl' }, { v: '구분', s: 'hl' }], h2 = [{ v: '', s: 'hl' }, { v: '', s: 'hl' }, { v: '', s: 'hl' }, { v: '', s: 'hl' }];
    R.cal.forEach((d, i) => { const w = wd(d), s = w === 6 ? 'hsat' : w === 0 ? 'hsun' : 'hl'; h1[D0 + i] = { v: i + 1, s }; h2[D0 + i] = { v: W[w], s }; });
    ['출근\n일수', '정시\n일수', '변동\n일수', '정시 근로액', '변동 근로액', '초과\n시간', '초과 근로액', '추가 지급', '추가 지급 사유', '지 급 금 액'].forEach((t, k) => { h1[cA + k] = { v: t, s: 'hl' }; h2[cA + k] = { v: '', s: 'hl' }; });
    rows.push(h1, h2); const hr1 = rows.length - 1;   // 3 · 4 행 (1부터)
    ['A', 'B', 'C', 'D'].concat(Array.from({ length: 10 }, (_, k) => cc(k))).forEach(x => merge.push(x + hr1 + ':' + x + (hr1 + 1)));
    heights[hr1 - 1] = 22; heights[hr1] = 18;
    const r0 = rows.length + 1;
    J.forEach((j, q) => { const p = M.per[j], r = rows.length + 1, z = q % 2, rg = C(D0) + r + ':' + C(DL) + r;
      const row = [{ v: q + 1, s: 'z' + z }, { v: p.n, s: 'nm' + z }, { v: p.ppl[0] || '', s: 'z' + z }, { v: p.ppl[1] || '', s: 'z' + z }];
      R.cal.forEach((d, i) => { const v = M.V[j][i], w = wd(d), we = w === 0 || w === 6; row[D0 + i] = v == null ? { v: '', s: we ? 'knw' : 'kn' } : { v, s: v === 1 && !M.O[j][i] ? 'pd' : 'pv' }; });
      row[cA] = { v: p.att, f: 'COUNT(' + rg + ')', s: 'z' + z }; row[cA + 1] = { v: p.fix, f: 'COUNTIF(' + rg + ',1)', s: 'z' + z }; row[cA + 2] = { v: p.vr, f: cc(0) + r + '-' + cc(1) + r, s: 'z' + z };
      row[cA + 3] = { v: p.fixAmt, f: cc(1) + r + '*' + DAILY, s: 'w' + z };
      row[cA + 4] = { v: p.varAmt, f: 'ROUND(SUMPRODUCT((' + rg + '>1)*(' + rg + '<100)*' + rg + ')*' + RATE + ',0)+SUMPRODUCT((' + rg + '>=100)*' + rg + ')', s: 'w' + z };
      row[cA + 5] = { v: p.otH, f: 'SUM(' + OT + C(D0) + r + ':' + C(DL) + r + ')', s: 'z' + z }; row[cA + 6] = { v: p.otAmt, f: 'ROUND(' + cc(5) + r + '*' + RATE + ',0)', s: 'w' + z };
      row[cA + 7] = p.add ? { v: p.add, s: 'w' + z } : { v: '', s: 'w' + z }; row[cA + 8] = { v: p.why, s: 'nm' + z };
      row[cA + 9] = { v: p.total, f: cc(3) + r + '+' + cc(4) + r + '+' + cc(6) + r + '+N(' + cc(7) + r + ')', s: 'w' + z };
      rows.push(row); });
    const rL = rows.length, rT = rL + 1;
    const tot = [{ v: '합 계   /   일자별 출근 인원', s: 'tl' }, { v: '', s: 'tl' }, { v: '', s: 'tl' }, { v: '', s: 'tl' }];
    R.cal.forEach((_, i) => { const cl = C(D0 + i); tot[D0 + i] = { v: R.days[i] ? T.dayN[i] : '', f: J.length ? 'COUNT(' + cl + r0 + ':' + cl + rL + ')' : '', s: 'tn' }; });
    const KS = ['att', 'fix', 'vr', 'fixAmt', 'varAmt', 'otH', 'otAmt', 'add'];
    KS.forEach((key, k) => { const sum = Math.round(M.per.reduce((s, p) => s + p[key], 0) * 100) / 100;
      tot[cA + k] = { v: sum, f: J.length ? 'SUM(' + cc(k) + r0 + ':' + cc(k) + rL + ')' : '', s: k >= 3 && k !== 5 ? 'tw' : 'tn' }; });
    tot[cA + 8] = { v: '', s: 'tn' }; tot[cA + 9] = { v: M.total, f: J.length ? 'SUM(' + cc(9) + r0 + ':' + cc(9) + rL + ')' : '', s: 'tw' };
    rows.push(tot); merge.push('A' + rT + ':D' + rT);
    rows[0][cA + 5].f = cc(9) + rT;
    const amt = [{ v: '일자별 지급 금액', s: 'tl' }, { v: '', s: 'tl' }, { v: '', s: 'tl' }, { v: '', s: 'tl' }];
    R.cal.forEach((_, i) => { const cl = C(D0 + i), rg = cl + r0 + ':' + cl + rL; amt[D0 + i] = { v: M.dayAmt[i] ? Math.round(M.dayAmt[i] / 100) / 10 : '', f: J.length ? 'ROUND((COUNTIF(' + rg + ',1)*' + DAILY + '+SUMPRODUCT((' + rg + '>1)*(' + rg + '<100)*' + rg + ')*' + RATE + '+SUMPRODUCT((' + rg + '>=100)*' + rg + ')+ROUND(SUM(' + OT + rg + ')*' + RATE + ',0))/1000,1)' : '', s: 'tn' }; });
    amt[cA] = { v: '단위 : 천원', s: 'tn' }; for (let k = 1; k < 10; k++) amt[cA + k] = { v: '', s: 'tn' };
    rows.push(amt); merge.push('A' + (rT + 1) + ':D' + (rT + 1), cc(0) + (rT + 1) + ':' + cc(9) + (rT + 1));
    rows.push([], [{ v: '표기', s: 'sec' }],
      [{ v: '출근 = 정시 근로 (정시 일급)   ·   5.5h 처럼 숫자 = 그날 근무시간 × 시급   ·   금액 = 그 금액 그대로 지급   ·   노란 출근 = 정시 + 초과 근로 (시간은 「초과근로」 시트, × 시급)   ·   빈칸 = 휴무   (칸 값 1 = 출근 · 엑셀에서 숫자를 바꾸면 합계가 다시 계산돼요)', s: 'sub' }],
      [{ v: '자료 = 정비 지원 앱 출퇴근 체크 (허브에서 검수 · 고침)   ·   단가는 「설정」 시트', s: 'sub' }]);
    const sh1 = { name: '출역현황', rows, merge, heights, cols: [5, 10, 5, 6].concat(R.cal.map(() => 4.6), [6, 6, 6, 11, 11, 6, 10, 10, 16, 12]), freeze: hr1 + 1, freezeCol: 4, rowH: 18 };
    const S2 = [[{ v: '정비보조 출역 · 임금 설정', s: 'title2' }], [{ v: ym + ' · 이 값을 바꾸면 출역현황 시트 금액이 다시 계산돼요', s: 'sub' }], [],
      [{ v: '시    급', s: 'nm0' }, { v: P.rate, s: 'w0' }, { v: '적용 시급', s: 'sub' }],
      [{ v: '정시 근로시간', s: 'nm1' }, { v: P.hrs, s: 'z1' }, { v: '하루 정시 근로시간', s: 'sub' }],
      [{ v: '정시 일급', s: 'nm0' }, { v: daily(P), f: 'ROUND(B4*B5,0)', s: 'em0' }, { v: '시급 × 정시 근로시간 (자동)', s: 'sub' }]];
    // 초과근로 시트: 출역현황과 같은 행 · 같은 날짜 열 (칸 = 그날 정시를 넘긴 시간)
    const oRows = rows.slice(0, J.length + r0 - 1).map((row, ri) => {
      if (ri === 0) return [{ v: ym + '  정비보조 초과 근로 (시간)', s: 'title2' }];
      if (ri === 1) return [{ v: '출근(정시)한 날 정시 근로시간을 넘겨 일한 시간 · 초과 근로액 = 시간 × 시급 (설정 시트) · 출역현황 시트 「초과 시간」 칸이 이 시트를 더해요', s: 'sub' }];
      if (ri < r0 - 1) return row.slice(0, cA);
      const j = J[ri - r0 + 1]; return row.slice(0, 4).concat(R.cal.map((d, i) => { const h = M.O[j][i], w = wd(d); return h ? { v: h, s: 'pv' } : { v: '', s: w === 0 || w === 6 ? 'knw' : 'kn' }; })); });
    const shO = { name: '초과근로', rows: oRows, merge: ['A1:' + C(cA - 1) + '1', 'A2:' + C(cA - 1) + '2'].concat(['A', 'B', 'C', 'D'].map(x => x + hr1 + ':' + x + (hr1 + 1))), heights: { 0: 30 }, cols: [5, 10, 5, 6].concat(R.cal.map(() => 4.6)), freeze: hr1 + 1, freezeCol: 4, rowH: 18 };
    return [sh1, shO, { name: '설정', rows: S2, merge: ['A1:C1'], heights: { 0: 30 }, cols: [16, 14, 30], freeze: 0 }];
  }
  function download(R) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(XW.book(sheets(R))); a.download = '정비보조_출역현황_' + R.ym + '.xlsx';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }

  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-sa],[data-sacell],[data-saper],[data-sapk],[data-sasx],[data-sagb]'); if (!t) return;
    if (t.hasAttribute('data-sapk') && st.pop) { const pv = document.getElementById('sa-pv'); if (pv) st.pop.pv = pv.value; const ov = document.getElementById('sa-ot'); if (ov) st.pop.otV = ov.value; keepT(); st.pop.pk = t.getAttribute('data-sapk'); if (st.pop.pk === '1') st.pop.pv = ''; c.draw(); return; }
    if (t.hasAttribute('data-sasx') && st.per) { keepP(); st.per.sx = t.getAttribute('data-sasx'); c.draw(); return; }
    if (t.hasAttribute('data-sagb') && st.per) { keepP(); st.per.gb = t.getAttribute('data-sagb'); c.draw(); return; }
    if (t.hasAttribute('data-saper')) { st.per = { n: t.getAttribute('data-saper'), err: '' }; st.pop = null; c.draw(); return; }
    if (t.hasAttribute('data-sacell')) { const [n, i] = t.getAttribute('data-sacell').split('|'); st.pop = { n, i: +i, err: '' }; st.per = null; c.draw(); setTimeout(() => { const el = document.getElementById('sa-in'); if (el && !el.value) el.focus(); }, 50); return; }
    const k = t.getAttribute('data-sa');
    if (k === 'bg') { if (e.target === t && !st.saving) { st.pop = null; st.per = null; st.rp = false; c.draw(); } return; }
    if (k === 'prev') { st.ym = shiftYm(st.ym, -1); st.err = ''; st.pop = null; c.draw(); }
    else if (k === 'next') { if (st.ym < thisYm()) st.ym = shiftYm(st.ym, 1); st.err = ''; st.pop = null; c.draw(); }
    else if (k === 'make') make();
    else if (k === 'xlsx' && st.res) download(st.res);
    else if (k === 'close') { st.pop = null; st.per = null; st.rp = false; c.draw(); }
    else if (k === 'persave') savePer();
    else if (k === 'rate') saveRate();
    else if (k === 'rateopen') { st.rp = true; st.rpErr = ''; st.rateV = st.hrsV = null; st.pop = null; st.per = null; c.draw(); }
    else if (k === 'save') save(false);
    else if (k === 'clear') save(true);
    else if (k === 'add' && st.res) { const el = document.getElementById('sa-add'), n = clean(el && el.value); if (!n || n === '관리자') return;
      if (!st.res.added.includes(n)) st.res.added.push(n); st.add = ''; say(n + ' 님 줄을 만들었어요. 일한 날 칸을 눌러 넣어 주세요.'); }
  });
  const keepT = () => { if (!st.pop) return; const a = document.getElementById('sa-in'), b = document.getElementById('sa-out'); if (a) st.pop.inV = a.value; if (b) st.pop.outV = b.value; };
  const keepP = () => { if (!st.per) return; const a = document.getElementById('sa-ad'), b = document.getElementById('sa-wy'); if (a) st.per.ad = a.value; if (b) st.per.wy = b.value; };
  document.addEventListener('input', e => { const id = e.target && e.target.id; if (id === 'sa-add') st.add = e.target.value; else if (st.pop && id === 'sa-in') st.pop.inV = e.target.value; else if (st.pop && id === 'sa-out') st.pop.outV = e.target.value; else if (st.pop && id === 'sa-pv') st.pop.pv = e.target.value; else if (st.per && id === 'sa-ad') st.per.ad = e.target.value; else if (st.per && id === 'sa-wy') st.per.wy = e.target.value;
    else if (st.pop && id === 'sa-ot') st.pop.otV = e.target.value;
    else if (id === 'sa-rate' || id === 'sa-hrs') { if (id === 'sa-rate') st.rateV = e.target.value; else st.hrsV = e.target.value; const el = document.getElementById('sa-dly'); if (el && st.res) el.textContent = dlyTxt(st.rateV != null ? st.rateV : st.res.pay.rate, st.hrsV != null ? st.hrsV : st.res.pay.hrs); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && (st.pop || st.per || st.rp) && !st.saving) { st.pop = null; st.per = null; st.rp = false; c.draw(); } });
  return { html, _sheets: sheets, _table: table, _pay: pay, _st: st };
}
