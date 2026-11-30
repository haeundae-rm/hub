// 📅 정비보조 근태현황 (2026-12-01 소장님) — 허브 📊 결산 안. 예전 「🧾 정비보조 월 출역표」 자리
//   자료 = 정비 지원 앱 출퇴근 기록 (sup/{날짜}/rows, tab '근태') — 계산은 정비 지원 attReduce_ 와 같음 (날짜 · 사람마다 아래 줄이 위 줄을 덮음)
//   표 = 룸메이드 📅 근태현황(정비보고서 결산)과 같은 배치: 세로 = 날짜 · 가로 = 사람. 출근한 날만 칸이 차고 쉬는 날은 빈칸
//   검수 (11월 적응 기간 — 출퇴근을 빠뜨린 날이 있을 수 있음): 칸을 누르면 출근 · 퇴근 시각을 넣거나 고치거나 그날 출근을 지움
//     고친 것은 정비 지원 앱 관리자 「시각 고치기」와 같은 모양으로 '근태' 줄을 새로 쌓음 (입력 = 관리자, 지정시각) → 원래 줄은 지우지 않아 이력이 남고,
//     정비 지원 앱 「내 근무」에도 그대로 보임. 규칙 변경 없음 (sup/{날짜}/rows 는 관리자가 쓸 수 있음)
//   🔎 확인할 칸: 퇴근 기록 없음(지난 날) · 출근 기록은 없는데 그날 더티 체크를 한 분(「출근?」 — 누르기 전엔 표 · 엑셀에 안 들어감)
//   ⬇ 엑셀 = 결산 표들과 같은 틀 (xlsxw.js): 근태현황(날짜 × 사람) + 근태 요약(사람별)
export function setupSupAtt(c) {
  const { S, esc, ymd, XW } = c;
  const thisYm = () => ymd().slice(0, 7);
  const st = { ym: thisYm(), busy: false, err: '', res: null, mode: 'time', pop: null, saving: false, msg: '', add: '' };
  const shiftYm = (ym, n) => { const d = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)); return d.toISOString().slice(0, 7); };
  const nDays = ym => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate();
  const hmSeoul = t => new Date(Number(t) + 9 * 3600e3).toISOString().slice(11, 16);
  const clean = v => String(v == null ? '' : v).replace(/^'/, '').replace(/\s+/g, ' ').trim().slice(0, 20);
  const num = v => (typeof v === 'number' ? v : v instanceof Date ? v.getTime() : Date.parse(v) || 0);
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
      'table.sa-t td.sa-d,table.sa-t th.sa-d{position:sticky;left:0;z-index:1;background:#F7F9FC;font-weight:800;min-width:62px;text-align:center}table.sa-t td.sa-d.sat{color:#1D4ED8}table.sa-t td.sa-d.sun{color:#B3261E}' +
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
      '.sa-pop .er{color:var(--warn);font-weight:700;font-size:13.5px;min-height:18px;margin:0 0 6px}';
    document.head.appendChild(css); }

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
  async function readDay(d) {
    const [a, k] = await Promise.all([S.getQuery('sup/' + d + '/rows', [['tab', '==', '근태']]), S.getQuery('sup/' + d + '/rows', [['tab', '==', '체크']])]);
    const ra = prep(a), rk = prep(k);
    return { att: reduce(ra), chk: checks(rk), n: ra.length };
  }
  async function make() {
    if (st.busy) return;
    const ym = st.ym, nd = nDays(ym), last = ym === thisYm() ? +ymd().slice(8, 10) : nd;
    if (ym > thisYm()) { st.err = '아직 오지 않은 달이에요.'; c.draw(); return; }
    st.busy = true; st.err = ''; st.res = null; c.draw();
    try {
      const cal = Array.from({ length: nd }, (_, i) => ym + '-' + String(i + 1).padStart(2, '0'));
      const days = await Promise.all(cal.slice(0, last).map(readDay));
      st.res = { ym, nd, last, cal, days, added: [], at: Date.now() };
    } catch (e) { st.err = '기록을 못 읽었어요: ' + (e && (e.code || e.message) || e); }
    st.busy = false; c.draw();
  }
  // 표 모양: 사람 · 칸 · 합계
  function table(R) {
    const set = {};
    R.days.forEach(D => { Object.keys(D.att).forEach(n => { if (D.att[n].in) set[n] = 1; }); Object.keys(D.chk).forEach(n => { if (!(D.att[n] && D.att[n].in)) set[n] = 1; }); });
    R.added.forEach(n => { set[n] = 1; });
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
  const cellTxt = (x, mode) => x.k === 'w' ? (mode === 'mark' ? '출근' : x.in + '~' + (x.out || '')) : x.k === 'no' ? (mode === 'mark' ? '출근' : x.in + '~') : '';

  // ---------- 화면
  function html() {
    const R = st.res && st.res.ym === st.ym ? st.res : null, T = R ? table(R) : null;
    let h = '<div class="card sa-card' + (T && T.names.length ? ' wide' : '') + '"><h2>📅 정비보조 근태현황</h2><p class="note" style="margin:0 0 12px">정비 지원 앱 출퇴근 기록으로 한 달 표를 만들어요. 출근한 날만 칸이 차고 쉬는 날은 빈칸이에요. 칸을 누르면 시각을 넣거나 고칠 수 있어요.</p>' +
      '<div class="cl-ym"><button class="ref" data-sa="prev" aria-label="이전 달">‹</button><b>' + esc(st.ym.replace('-', '년 ')) + '월</b><button class="ref" data-sa="next" aria-label="다음 달"' + (st.ym >= thisYm() ? ' disabled' : '') + '>›</button></div>' +
      '<button class="big-btn" style="margin-top:12px" data-sa="make"' + (st.busy ? ' disabled' : '') + '>' + (st.busy ? '읽는 중…' : R ? '↻ 다시 읽기' : '근태현황 만들기') + '</button>';
    if (st.err) h += '<p class="err" style="margin:10px 0 0">' + esc(st.err) + '</p>';
    if (R) {
      if (!T.names.length) h += '<p class="note" style="margin:12px 0 0">이 달에는 앱 출근 기록이 없어요. 앱으로 옮기기 전 달이면 정비 지원 앱 관리자 화면의 「월 출역표 만들기」(구글 시트)를 써 주세요.</p>';
      else {
        const nNo = T.todo.filter(x => x.k === 'no').length, nSg = T.todo.filter(x => x.k === 'sg').length, nFx = T.per.reduce((s, p) => s + p.fx, 0), man = T.dayN.reduce((a, b) => a + b, 0);
        h += '<div class="sa-kpis"><div class="sa-kpi"><small>근무 인원</small><b>' + T.names.length + '명</b><span>기록 ' + T.rows + '줄' + (R.ym === thisYm() ? ' · 오늘까지' : '') + '</span></div>' +
          '<div class="sa-kpi"><small>근무 연인원</small><b>' + man + '</b><span>하루 평균 ' + (R.last ? (man / R.last).toFixed(1) : '-') + '명</span></div>' +
          '<div class="sa-kpi ' + (nNo + nSg ? 'warn' : 'ok') + '"><small>확인할 칸</small><b>' + (nNo + nSg ? nNo + nSg + '칸' : '없음 ✓') + '</b><span>' + (nNo + nSg ? '퇴근 없음 ' + nNo + ' · 출근? ' + nSg : '모두 확인됐어요') + '</span></div>' +
          '<div class="sa-kpi"><small>관리자가 넣거나 고친 날</small><b>' + nFx + '칸</b><span>✎ 표시</span></div></div>';
        if (T.firstRec > 0) h += '<div class="sa-warn">⚠ ' + dd(R.cal[0]) + ' ~ ' + dd(R.cal[T.firstRec - 1]) + '은 앱 출퇴근 기록이 하나도 없어요 (앱으로 옮기기 전 날일 수 있어요). 그날 일한 분이 있으면 칸을 눌러 넣어 주세요.</div>';
        if (T.todo.length) h += '<div class="sa-chk"><h3>🔎 확인할 칸 ' + T.todo.length + '개 <small>— 누르면 그 칸이 열려요</small></h3><div class="sa-chips">' +
          T.todo.map(t => '<button class="sa-chip' + (t.k === 'sg' ? ' sg' : '') + '" data-sacell="' + esc(t.n) + '|' + t.i + '"><b>' + esc(t.n) + '</b> ' + ddw(R.cal[t.i]) + ' · ' + (t.k === 'no' ? '퇴근 기록 없음' : '출근 기록 없음 (더티 ' + t.x.chk.n + '실)') + '</button>').join('') + '</div></div>';
        h += '<div class="sa-bar"><span class="sa-seg" role="group" aria-label="칸에 보일 것"><button data-samode="time" aria-pressed="' + (st.mode === 'time') + '">출근~퇴근 시각</button><button data-samode="mark" aria-pressed="' + (st.mode === 'mark') + '">「출근」 글자만</button></span>' +
          '<span class="sa-add"><input id="sa-add" placeholder="이름 추가" maxlength="20" value="' + esc(st.add) + '"><button data-sa="add">+ 칸</button></span></div>';
        h += '<div class="sa-wrap"><table class="sa-t"><thead><tr><th class="sa-d">일자</th>' + T.names.map(n => '<th>' + esc(n) + '</th>').join('') + '<th>출근 인원</th></tr></thead><tbody>' +
          R.cal.map((d, i) => { const w = wd(d), we = w === 0 || w === 6;
            return '<tr' + (we ? ' class="we"' : '') + '><td class="sa-d' + (w === 6 ? ' sat' : w === 0 ? ' sun' : '') + '">' + ddw(d) + '</td>' + T.names.map((n, j) => { const x = T.grid[j][i];
              const cls = 'c ' + x.k + (x.fx && (x.k === 'w' || x.k === 'no') ? ' fx' : ''), at = x.k === 'fu' ? '' : ' data-sacell="' + esc(n) + '|' + i + '"';
              const inner = x.k === 'w' ? (st.mode === 'mark' ? '출근<small>' + esc(x.in) + '~' + esc(x.out) + '</small>' : esc(x.in) + '<small>' + (x.out ? esc(x.out) : '근무 중') + '</small>') : x.k === 'no' ? esc(x.in) + '<small>퇴근?</small>' : x.k === 'sg' ? '출근?' : '';
              return '<td class="' + cls + '"' + at + '>' + inner + '</td>'; }).join('') + '<td>' + (R.days[i] ? T.dayN[i] || '' : '') + '</td></tr>'; }).join('') +
          '</tbody><tfoot><tr><td class="sa-d">근무일수</td>' + T.per.map(p => '<td>' + p.work + '일</td>').join('') + '<td>' + man + '</td></tr></tfoot></table></div>' +
          '<p class="sa-leg"><i style="background:#EEF6F1;color:#14532D;font-weight:700">08:00 / 17:00</i> 출근 · 퇴근 시각 &nbsp; <i style="background:#FFF0DA;color:#9C5A11;font-weight:800">퇴근?</i> 퇴근 기록 없음 &nbsp; <i style="background:#FFF8D6;color:#A57A00;outline:1px dashed #E0B93B">출근?</i> 출근 기록은 없는데 더티 체크를 함 (넣기 전엔 엑셀에 안 들어가요) &nbsp; ✎ 관리자가 넣거나 고친 날 &nbsp; 빈칸 = 휴무</p>' +
          '<div class="sa-acts"><button class="big-btn" data-sa="xlsx">⬇ 엑셀로 받기</button></div>' +
          (T.todo.length ? '<p class="note" style="margin:8px 0 0">확인할 칸이 남아 있어도 받을 수 있어요. 「퇴근?」 칸은 엑셀에 주황색으로, 「출근?」 칸은 빈칸으로 들어가요.</p>' : '');
      }
    }
    h += '</div>';
    if (st.pop && R) h += popHtml(R, T);
    if (st.msg) h += '<div class="sa-msg">' + esc(st.msg) + '</div>';
    return h;
  }
  function popHtml(R, T) {
    const P = st.pop, d = R.cal[P.i], D = R.days[P.i] || { att: {}, chk: {} }, a = D.att[P.n] || { in: '', out: '', his: [] }, k = D.chk[P.n], p = T.per.find(x => x.n === P.n) || {};
    const by = b => b === '관리자' ? '<span class="ad">관리자</span>' : '본인';
    let h = '<div class="sa-pbg" data-sa="bg"><div class="sa-pop" role="dialog" aria-label="근태 고치기"><h3>' + esc(P.n) + '</h3><p class="sub">' + esc(d.replace(/-/g, '.')) + ' (' + W[wd(d)] + ')' + (a.in ? ' · 지금 ' + esc(a.in) + '~' + esc(a.out || '') : ' · 지금 출근 기록 없음') + '</p>';
    if (k) h += '<div class="hint">이날 더티 ' + k.n + '실 체크 (' + esc(k.f) + ' ~ ' + esc(k.l) + ')' + (a.in ? '' : ' — 출근 체크를 빠뜨린 것 같아요') + '</div>';
    if (a.his.length) h += '<div class="his"><b>기록</b>' + a.his.map(x => '<div>' + esc(x.at) + ' ' + esc(x.k) + ' · ' + by(x.by) + '</div>').join('') + '</div>';
    const iv = P.inV != null ? P.inV : a.in || (k && k.f && p.inM && k.f < p.inM ? k.f : p.inM) || '', ov = P.outV != null ? P.outV : a.out || (a.in ? '' : p.outM) || '';
    h += '<div class="tm"><label>출근<input type="time" id="sa-in" value="' + esc(iv) + '"></label><label>퇴근 <small>(모르면 비움)</small><input type="time" id="sa-out" value="' + esc(ov) + '"></label></div>' +
      (!a.in && (iv || ov) ? '<p class="note" style="margin:-4px 0 8px;font-size:12px">미리 넣은 시각은 이분의 평소 출퇴근 시각이에요. 맞게 고쳐 주세요.</p>' : '') +
      '<p class="er">' + esc(P.err || '') + '</p><div class="row"><button class="no" data-sa="close">닫기</button><button class="go" data-sa="save"' + (st.saving ? ' disabled' : '') + '>' + (st.saving ? '저장 중…' : a.in ? '고치기' : '출근 넣기') + '</button></div>' +
      (a.in ? '<button class="del" data-sa="clear"' + (st.saving ? ' disabled' : '') + '>이날 출근 지우기 (휴무로)</button>' : '') + '</div></div>';
    return h;
  }
  // ---------- 저장: 정비 지원 attEdit 와 같은 줄 (입력 = 관리자 · 지정시각). 기존 줄은 그대로 두고 새 줄로 덮음
  async function save(clear) {
    const R = st.res, P = st.pop; if (!R || !P || st.saving) return;
    const d = R.cal[P.i], a = (R.days[P.i] && R.days[P.i].att[P.n]) || { in: '', out: '' }, rows = [];
    const inT = (document.getElementById('sa-in') || {}).value || '', outT = (document.getElementById('sa-out') || {}).value || '';
    P.inV = inT; P.outV = outT;
    const memo = ('허브 검수' + (c.who && c.who() ? ' ' + c.who() : '')).slice(0, 60);
    if (clear) { if (!a.in) return; rows.push([null, d, P.n, '출근취소', '', memo, '관리자', '']); }
    else {
      if (!okT(inT)) { P.err = '출근 시각을 넣어 주세요. (예: 08:00)'; c.draw(); return; }
      if (outT && !okT(outT)) { P.err = '퇴근 시각을 확인해 주세요.'; c.draw(); return; }
      if (outT && outT <= inT) { P.err = '퇴근 시각이 출근 시각보다 빨라요.'; c.draw(); return; }
      if (inT !== a.in) rows.push([null, d, P.n, '출근', '', memo, '관리자', "'" + inT]);
      if (outT && outT !== a.out) rows.push([null, d, P.n, '퇴근', '', memo, '관리자', "'" + outT]);
      if (!outT && a.out) rows.push([null, d, P.n, '퇴근취소', '', memo, '관리자', '']);
      if (!rows.length) { P.err = '바뀐 내용이 없어요.'; c.draw(); return; }
    }
    st.saving = true; P.err = ''; c.draw();
    const t0 = Date.now();
    try {
      await S.batch(rows.map((r, i) => ({ op: 'add', path: 'sup/' + d + '/rows', data: { tab: '근태', row: r, at: S.SERVER_TIME, clientAt: new Date(t0 + i), uid: c.uid ? c.uid() : '', by: '관리자' } })));
      R.days[P.i] = await readDay(d);
      st.pop = null; st.saving = false;
      say(P.n + ' ' + dd(d) + (clear ? ' 출근 지웠어요' : ' 저장했어요') + ' (정비 지원 앱 기록에도 남아요)');
    } catch (e) { st.saving = false; P.err = '저장 못 했어요: ' + (e && (e.code || e.message) || e); c.draw(); }
  }

  // ---------- ⬇ 엑셀 (결산 표들과 같은 틀)
  function sheets(R) {
    const T = table(R), mode = st.mode, ym = (+R.ym.slice(0, 4)) + '년 ' + (+R.ym.slice(5)) + '월', made = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
    const J = T.names.map((_, j) => j).filter(j => T.per[j].work > 0), L = J.map(j => T.names[j]), man = T.dayN.reduce((a, b) => a + b, 0), nNo = T.todo.filter(x => x.k === 'no').length, nSg = T.todo.filter(x => x.k === 'sg').length, nFx = T.per.reduce((s, p) => s + p.fx, 0);
    const head = (title, kp, w) => { const rows = [[{ v: ym + '  ' + title, s: 'title2' }], [{ v: '한화리조트 해운대 · 유니에스   |   ' + dd(R.cal[0]) + ' ~ ' + dd(R.cal[R.nd - 1]) + (R.last < R.nd ? ' (' + dd(R.cal[R.last - 1]) + '까지 기록)' : '') + '   |   정비 지원 앱 출퇴근 기록   |   만든 시각 ' + made, s: 'sub' }], []];
      const lab = [], val = [], merge = []; let k = 0;
      kp.forEach(([a, b]) => { lab[k] = { v: a, s: 'kl' }; val[k] = { v: b, s: 'kv' }; for (let i = 1; i < w; i++) { lab[k + i] = { v: '', s: 'kl' }; val[k + i] = { v: '', s: 'kv' }; } merge.push(XW.col(k) + '4:' + XW.col(k + w - 1) + '4', XW.col(k) + '5:' + XW.col(k + w - 1) + '5'); k += w + 1; });
      rows.push(lab, val, []); return { rows, merge, heights: { 0: 34, 1: 18, 3: 18, 4: 30 } }; };
    const KP = [['근무 인원', L.length + '명'], ['근무 연인원', man], ['관리자 입력 · 수정', nFx + '칸'], ['확인 안 된 칸', nNo + nSg ? '퇴근 없음 ' + nNo + ' · 출근? ' + nSg : '없음']];
    const H = head('정비보조 근태현황', KP, Math.max(2, Math.min(4, Math.floor((L.length + 3) / 4)))), rows = H.rows;
    rows.push([{ v: '일자', s: 'hl' }, { v: '요일', s: 'hl' }].concat(L.map(n => ({ v: n, s: 'hl' })), [{ v: '출근 인원', s: 'hl' }]));
    const hr = rows.length;
    R.cal.forEach((d, i) => { const w = wd(d), q = w === 0 || w === 6 ? 'w' : '';
      rows.push([{ v: dd(d), s: 'kd' + q }, { v: W[w], s: w === 0 ? 'kdsun' : w === 6 ? 'kdsat' : 'kd' + q }].concat(J.map(j => { const x = T.grid[j][i], t = cellTxt(x, mode);
        return { v: t, s: x.k === 'no' ? 'kt' + q : 'kn' + q }; }), [{ v: R.days[i] ? T.dayN[i] || '' : '', s: 'kn' + q }])); });
    const f0 = rows.length, foot = (lab, f) => rows.push([{ v: lab, s: 'tl' }, { v: '', s: 'tl' }].concat(L.map(p => ({ v: f(T.per.find(x => x.n === p)), s: 'tn' })), [{ v: '', s: 'tn' }]));
    foot('근무일수', p => p.work); foot('퇴근 기록 없음', p => p.no || ''); foot('관리자 입력 · 수정', p => p.fx || '');
    rows[f0][L.length + 2] = { v: man, s: 'tn' };
    const merge = H.merge.slice(); for (let k = f0; k < rows.length; k++) merge.push('A' + (k + 1) + ':B' + (k + 1));
    rows.push([], [{ v: '표기', s: 'sec' }],
      [{ v: mode === 'mark' ? '출근 = 그날 출근 (시각은 「근태 요약」 시트)   ·   빈칸 = 휴무' : '칸 = 출근~퇴근 시각   ·   빈칸 = 휴무   ·   「08:00~」처럼 뒤가 비면 퇴근 기록 없음 (주황)', s: 'sub' }],
      [{ v: '자료 = 정비 지원 앱 출퇴근 체크 · 관리자가 넣거나 고친 날은 「근태 요약」 시트에 날짜가 있어요 (원래 기록은 앱에 그대로 남아 있음)', s: 'sub' }]);
    const tw = mode === 'mark' ? 7 : 11.5;
    const sh1 = { name: '근태현황', rows, merge, heights: Object.assign(H.heights, { [hr - 1]: 30 }), cols: [7, 5].concat(L.map(() => tw), [9]), freeze: hr, freezeCol: 2, rowH: 18 };
    // 근태 요약 (사람별)
    const H2 = head('정비보조 근태 요약', KP, 2), r2 = H2.rows;
    r2.push([{ v: '인원별', s: 'sec' }]);
    r2.push(['순번', '성  명', '근무일수', '첫 출근', '마지막 출근', '보통 출근', '보통 퇴근', '퇴근 없음', '관리자 입력 · 수정한 날'].map(v => ({ v, s: 'hl' })));
    const h2 = r2.length;
    J.map(j => T.per[j]).forEach((p, i) => { const k = i % 2; r2.push([{ v: i + 1, s: 'z' + k }, { v: p.n, s: 'nm' + k }, { v: p.work, s: 'em0' }, { v: p.first ? dd(p.first) : '', s: 'z' + k }, { v: p.lastD ? dd(p.lastD) : '', s: 'z' + k },
      { v: p.inM, s: 'z' + k }, { v: p.outM, s: 'z' + k }, { v: p.no || '', s: p.no ? 'kt' : 'z' + k }, { v: p.fxL.join(' · '), s: 'nm' + k }]); });
    r2.push([{ v: '합  계', s: 'tl' }, { v: L.length + '명', s: 'tn' }, { v: man, s: 'tn' }, { v: '', s: 'tn' }, { v: '', s: 'tn' }, { v: '', s: 'tn' }, { v: '', s: 'tn' }, { v: nNo || '', s: 'tn' }, { v: nFx ? nFx + '칸' : '', s: 'tn' }]);
    r2.push([], [{ v: '보통 출근 · 퇴근 = 그 달 출퇴근 시각의 가운데 값', s: 'sub' }]);
    const sh2 = { name: '근태 요약', rows: r2, merge: H2.merge, heights: Object.assign(H2.heights, { [h2 - 1]: 24 }), cols: [6, 12, 9, 9, 10, 9, 9, 9, 44], freeze: 0 };
    return [sh1, sh2];
  }
  function download(R) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(XW.book(sheets(R))); a.download = '정비보조_근태현황_' + R.ym + '.xlsx';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }

  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-sa],[data-sacell],[data-samode]'); if (!t) return;
    if (t.hasAttribute('data-samode')) { st.mode = t.getAttribute('data-samode') === 'mark' ? 'mark' : 'time'; c.draw(); return; }
    if (t.hasAttribute('data-sacell')) { const [n, i] = t.getAttribute('data-sacell').split('|'); st.pop = { n, i: +i, err: '' }; c.draw(); setTimeout(() => { const el = document.getElementById('sa-in'); if (el && !el.value) el.focus(); }, 50); return; }
    const k = t.getAttribute('data-sa');
    if (k === 'bg') { if (e.target === t && !st.saving) { st.pop = null; c.draw(); } return; }
    if (k === 'prev') { st.ym = shiftYm(st.ym, -1); st.err = ''; st.pop = null; c.draw(); }
    else if (k === 'next') { if (st.ym < thisYm()) st.ym = shiftYm(st.ym, 1); st.err = ''; st.pop = null; c.draw(); }
    else if (k === 'make') make();
    else if (k === 'xlsx' && st.res) download(st.res);
    else if (k === 'close') { st.pop = null; c.draw(); }
    else if (k === 'save') save(false);
    else if (k === 'clear') save(true);
    else if (k === 'add' && st.res) { const el = document.getElementById('sa-add'), n = clean(el && el.value); if (!n || n === '관리자') return;
      if (!st.res.added.includes(n)) st.res.added.push(n); st.add = ''; say(n + ' 님 칸을 만들었어요. 일한 날 칸을 눌러 넣어 주세요.'); }
  });
  document.addEventListener('input', e => { const id = e.target && e.target.id; if (id === 'sa-add') st.add = e.target.value; else if (st.pop && id === 'sa-in') st.pop.inV = e.target.value; else if (st.pop && id === 'sa-out') st.pop.outV = e.target.value; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && st.pop && !st.saving) { st.pop = null; c.draw(); } });
  return { html, _sheets: sheets, _table: table, _st: st };
}
