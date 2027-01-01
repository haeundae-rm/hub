// 📈 초과정비수 시험 (2026-12-01) — node test/exc_run.js [사진 폴더]   (가명 · 만든 자료 · 가짜 store)
//   허브 📊 결산 목록 → 「초과정비수」 타일 · 정비보고서 ?close=exc → 결산 「📈 초과정비수」 탭
//   정비수 = 유닛누계 정비수 · 룸메이드 = 객실정비현황 인원 · 보조 = 정비보조 근태현황 출근 인원(허브 검수 줄 포함) · 적정 · 초과 · 엑셀(수식) · 4가지 폭
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.argv[2] || path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const seoul = t => new Date(t + 9 * 3600e3).toISOString();
const NOW = Date.now(), THIS = seoul(NOW).slice(0, 7);
const PREV = (() => { const d = new Date(Date.UTC(+THIS.slice(0, 4), +THIS.slice(5, 7) - 2, 1)); return d.toISOString().slice(0, 7); })();
const ND = new Date(Date.UTC(+PREV.slice(0, 4), +PREV.slice(5, 7), 0)).getUTCDate();
const D = i => PREV + '-' + String(i).padStart(2, '0');
const T = (d, hm) => Date.parse(d + 'T' + hm + ':00+09:00');
const MAIDS = '가람 나래 다솜 라온 마루 바다 사랑 아라 자두 차미 하나 누리 도담 보라 새봄 소리 솔빛 슬기 예솔 온새 윤슬 은별 이슬 초롱 한별 해솔 햇살 미리 가온 단비'.split(' ');
const SUPS = ['하늘', '구름', '별님', '노을'];
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const DAYS = [5, 6, 7, 8, 9];   // 정비보고서 자료가 있는 날 (나머지 날은 빈 칸)
function dayDoc(ds, k) {
  const r = {};
  ROOMS.forEach((rm, i) => { const v = (i + k) % 5;
    if (v === 0 || (v === 1 && (i + k) % 3)) { r[rm] = ['', '', '', '', 0, 0]; return; }
    const who = MAIDS[(i * 11 + k) % (MAIDS.length - (k % 3) * 2 - 3)];   // 날마다 출근 인원이 다름
    r[rm] = [v === 4 && i % 3 === 0 ? '2(간단)' : String((v % 3) + 1), rm === '2901' ? who + ',' + MAIDS[0] : who, '', '', 1, 0]; });
  return { date: ds, src: 'app', rooms: ROOMS, r, xl: {}, cards: MAIDS.map(n => ({ n, u: '9', in: false })), groups: [], roster: MAIDS, at: NOW - 864e5 };
}
function seed() {
  const s = { 'meta/rsync': { on: true, at: NOW }, 'meta/relay': { ok: true, at: NOW }, 'sup_meta/relay': { ok: true, at: NOW } };
  s['uploads/hubpin_close'] = { csv: '', kind: 'hubpin', salt: 'tst0', h: 'a79afebc0f318cc6bcd1bd6d3ab1acc57eefefd9cb8cda02e8f9030f757d2c92' };   // 1234
  DAYS.forEach((i, k) => { s['jbr/' + D(i)] = dayDoc(D(i), k); });
  let id = 0; const add = (d, tab, row, at, by) => { s['sup/' + d + '/rows/r' + (id++)] = { tab, row: [null, d].concat(row), at, clientAt: at, by: by || '본인' }; };
  DAYS.forEach(i => { const d = D(i);
    SUPS.forEach((n, k) => { if ((i + k) % 3 === 0) return;   // 쉬는 날
      add(d, '근태', [n, '출근', '더티', '', '본인', ''], T(d, '07:55')); add(d, '근태', [n, '퇴근', '', '', '본인', ''], T(d, '16:55')); }); });
  // 11월 적응 기간: 관리자가 허브 검수로 넣은 출근 (앱 기록이 없던 날) · 출근 취소(잘못 누름)
  add(D(9), '근태', ['하늘', '출근', '', '', '관리자', "'08:00"], T(D(9), '20:00'), '관리자');
  add(D(9), '근태', ['하늘', '퇴근', '', '', '관리자', "'17:00"], T(D(9), '20:00'), '관리자');
  add(D(7), '근태', ['하늘', '출근취소', '', '', '관리자', ''], T(D(7), '20:00'), '관리자');
  return s;
}
async function ctxOf(b, opt) {
  const ctx = await b.newContext(Object.assign({ acceptDownloads: true, timezoneId: 'Asia/Seoul', locale: 'ko-KR' }, opt));
  await ctx.addInitScript(s => { window.__seed = s; window.__hubFast = 1; window.__live = 1; }, seed());
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    if (!ROOT[app]) return route.fulfill({ status: 404, body: 'nf' });
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app], f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.json$/.test(file) ? 'application/json' : 'application/octet-stream';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  return ctx;
}
const pageOf = async ctx => { const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|404/.test(m.text())) p.errs.push(m.text()); }); return p; };
async function jbrOpen(ctx, who = 1) {
  const p = await pageOf(ctx);
  await p.goto(BASE + 'hub/jbr/?close=exc'); await p.click('[data-jwho="' + who + '"]'); await p.fill('#jpw', 'pw'); await p.click('[data-jlogin]');
  await p.waitForSelector('table.ex', { timeout: 10000 }); await p.waitForFunction(() => !/읽는 중/.test(document.querySelector('#main').innerText), null, { timeout: 8000 }); await sleep(200);
  return p;
}
// 기대값 (화면과 같은 규칙으로 따로 셈)
function expect() {
  const S = seed(), ROY = ['3001', '3002', '3101', '3102'], out = {};
  DAYS.forEach(i => { const d = D(i), r = S['jbr/' + d].r, u = [0, 0, 0], un = [0, 0, 0], ppl = new Set();
    Object.keys(r).forEach(k => { const x = r[k]; if (!x[1]) return; const g = ROY.includes(k) ? 1 : k === '2901' ? 2 : 0, gan = /간단/.test(x[0]); u[g] += gan ? 0.5 : 1; if (!gan) un[g]++; x[1].split(',').forEach(n => ppl.add(n.trim())); });
    const sup = new Set(); Object.keys(S).filter(k => k.startsWith('sup/' + d + '/rows/')).map(k => S[k]).sort((a, b) => a.at - b.at).forEach(x => { const n = x.row[2], kd = x.row[3]; if (kd === '출근') sup.add(n); if (kd === '출근취소') sup.delete(n); });
    out[i] = { u, un, tot: u[0] + u[1] + u[2], maid: ppl.size, sup: sup.size }; });
  return out;
}
(async () => {
  const b = await chromium.launch(), E = expect();
  console.log('① 허브 📊 결산 목록 → 「📈 초과정비수」 타일');
  { const ctx = await ctxOf(b, { viewport: { width: 1288, height: 900 } }), p = await pageOf(ctx);
    await p.goto(BASE + 'hub/'); await p.waitForSelector('#pw'); await p.fill('#pw', 'pw'); await p.click('[data-login]');
    await p.waitForFunction(() => document.querySelector('.hb-row, .hm-tile, .hm-sec')); await sleep(300);
    await p.click('[data-go="close"]'); await p.waitForSelector('.pn-in'); await p.type('.pn-in', '1234'); await sleep(500);
    const a = await p.$('a.hm-tile[href="./jbr/?close=exc"]');
    ok(!!a && /초과정비수/.test(await a.innerText()), '결산 목록에 「📈 초과정비수」 (정비보고서 결산 탭으로 바로)');
    ok(await p.$$eval('.hm-grid a[href*="close=out"] .hm-ic', L => L.length === 1 && L[0].classList.contains('ln') && !!L[0].querySelector('svg')), '「외주 룸메이드 근태현황」 칸 아이콘도 같은 선 그림');
    ok(!!(await p.$('a.hm-tile[href="./jbr/?close=exc"][data-jbrwin]')), 'PC = 정비보고서 따로 창 (룸메이드 결산과 같은 창)');
    await p.screenshot({ path: path.join(OUT, '1_결산목록_타일.png') });
    ok(!p.errs.length, '허브 오류 없음 ' + p.errs.join(' | ')); await ctx.close(); }

  console.log('② 정비보고서 ?close=exc → 결산 「📈 초과정비수」 (지난달)');
  const ctx = await ctxOf(b, { viewport: { width: 1440, height: 950 } }), p = await jbrOpen(ctx);
  ok(await p.$eval('[data-ctab="exc"]', x => x.classList.contains('on')), '「📈 초과정비수」 탭이 열린 채로 시작');
  const tb = await p.evaluate(() => [...document.querySelectorAll('table.ex tbody tr')].map(tr => [...tr.querySelectorAll('td')].map(td => { const i = td.querySelector('input'); return i ? i.value : td.innerText.trim(); })));
  ok(tb.length === 10, '줄 10개 (FAM · RYL · PSR · 계 · 룸메이드 · 보조 · 계 · 일평균 · 적정 · 초과): ' + tb.map(r => r[0]).join(' / '));
  const hd = await p.$$eval('table.ex thead th.exd', x => x.length); ok(hd === ND, '가로 = 그달 ' + ND + '일 (엑셀 양식처럼 1일~말일)');
  const colOf = i => i + 1;   // 첫 줄은 구분 2칸(rowspan) → 날짜 i 의 칸 = i + 1 (rowspan 없는 줄은 별도)
  const v = (row, i) => { const r = tb[row], off = r.length - ND - 1; return r[off + i - 1]; };
  DAYS.forEach(i => { const e = E[i];
    ok(+v(0, i) === e.u[0] && +v(1, i) === e.u[1] && +v(2, i) === e.u[2] && +v(3, i) === e.tot, D(i).slice(5) + ' 정비 객실수 FAM ' + v(0, i) + ' · RYL ' + v(1, i) + ' · PSR ' + v(2, i) + ' · 계 ' + v(3, i) + ' (기대 ' + e.u.join('/') + ')');
    ok(+v(4, i) === e.maid && +v(5, i) === e.sup && +v(6, i) === e.maid + e.sup, '   룸메이드 ' + v(4, i) + ' · 보조 ' + v(5, i) + ' (기대 ' + e.maid + ' · ' + e.sup + ') · 계 ' + v(6, i));
    const fit = (e.maid + e.sup) * 9, over = e.tot - fit;
    ok(+v(8, i).replace(/,/g, '') === fit && v(9, i) === (over > 0 ? '+' + over : over < 0 ? '−' + (-over) : '0'), '   적정 ' + v(8, i) + ' · 초과 ' + v(9, i) + ' (기대 ' + fit + ' · ' + over + ')'); });
  ok(v(0, 1) === '' && v(9, 1) === '', '자료 없는 날 = 빈칸');
  ok(+v(5, 9) === E[9].sup && E[9].sup === 3, '허브 검수로 넣은 출근(하늘 ' + D(9).slice(5) + ') 들어감');
  ok(+v(5, 7) === E[7].sup, '출근 취소(검수) = 빠짐 → ' + v(5, 7) + '명');
  const tot = (row) => tb[row][tb[row].length - 1];
  const TT = DAYS.reduce((a, i) => a + E[i].tot, 0), TP = DAYS.reduce((a, i) => a + E[i].maid + E[i].sup, 0);
  ok(+tot(3).replace(/,/g, '') === TT && +tot(6) === TP && tot(9) === (TT - TP * 9 > 0 ? '+' : TT - TP * 9 < 0 ? '−' : '') + Math.abs(TT - TP * 9).toLocaleString(), '합계 정비수 ' + tot(3) + ' · 인원 ' + tot(6) + ' · 초과 ' + tot(9));
  await p.screenshot({ path: path.join(OUT, '2_초과정비수_1440.png') });

  console.log('②-2 보조 인원 직접 고치기 (1/1)');
  { const cell = i => p.$eval('[data-exs="' + D(i) + '"]', x => ({ v: x.value, ed: x.closest('td').classList.contains('exed'), sm: (x.closest('td').querySelector('small') || {}).innerText || '' }));
    const nums = () => p.evaluate(() => [...document.querySelectorAll('table.ex tbody tr')].map(tr => { const t = [...tr.querySelectorAll('td')]; return t.slice(-ND_ - 1).map(x => { const i = x.querySelector('input'); return i ? i.value : x.innerText.trim(); }); }));
    await p.evaluate(n => { window.ND_ = n; }, ND); const cfg = () => p.evaluate(m => (window.__seed['jbr/cfg-' + m] || {}).exsup || {}, PREV);
    ok((await p.$$('[data-exs]')).length === DAYS.length, '자료 있는 날만 적는 칸 ' + DAYS.length + '개');
    await p.click('[data-exs="' + D(5) + '"]'); await sleep(50); await p.keyboard.type('7'); await p.keyboard.press('Enter'); await sleep(250);
    let c = await cell(5), n = await nums(), pp = E[5].maid + 7;
    ok(c.v === '7' && c.ed && c.sm === '자동 ' + E[5].sup, '7 + Enter → 파란 칸, 자동 값 남음 ' + JSON.stringify(c));
    ok(+n[6][4] === pp && +n[8][4] === pp * 9 && n[9][4].replace('−', '-').replace('+', '') === String(E[5].tot - pp * 9), '계 ' + n[6][4] + ', 적정 ' + n[8][4] + ', 초과 ' + n[9][4] + ' 바로 다시 셈');
    ok((await cfg())[D(5)] === 7, '저장됨 (그달 설정 문서)');
    ok(await p.evaluate(d => document.activeElement.dataset.exs === d && document.activeElement.selectionEnd > 0, D(6)), 'Enter → 다음 날 칸으로, 글자 골라진 채');
    await p.keyboard.type('0'); await p.keyboard.press('Tab'); await sleep(250); ok((await cfg())[D(6)] === 0 && (await cell(6)).ed, '0명도 넣을 수 있음');
    await p.keyboard.type('4'); await p.evaluate(a => { const k = 'jbr/cfg-' + a[0]; window.__seed[k].exsup[a[1]] = 9; window.__fsFire(); }, [PREV, D(9)]); await sleep(250);
    ok((await cell(9)).v === '9' && (await cell(7)).v === '4' && !('4' === String((await cfg())[D(7)])), '쓰는 중에 다른 PC 값이 들어와도 쓰던 글 그대로'); await p.keyboard.press('Enter'); await sleep(250);
    c = await cfg(); ok(c[D(7)] === 4 && c[D(9)] === 9 && c[D(5)] === 7, '다른 PC 값 안 덮음 ' + JSON.stringify(c));
    await p.screenshot({ path: path.join(OUT, '7_보조인원_고치기_1440.png') });
    for (const w of [1000, 1093, 1288]) { await p.setViewportSize({ width: w, height: 900 }); await sleep(200); ok(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth <= 1), w + 'px 안 넘침'); await p.screenshot({ path: path.join(OUT, '7_보조인원_고치기_' + w + '.png') }); }
    await p.setViewportSize({ width: 1440, height: 950 });
    // 적고 나서 바로 엑셀 단추 한 번 → 고친 값으로 받아짐
    await p.click('[data-exs="' + D(8) + '"]'); await sleep(50); await p.keyboard.type('6');
    const [dx] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }), p.click('[data-xlc="exc"]', { delay: 120 })]); await dx.saveAs('/tmp/exc_ed.xlsx');
    const rx = JSON.parse(execFileSync('python3', ['-W', 'ignore', '-c', 'import openpyxl,json,sys\nws=openpyxl.load_workbook(sys.argv[1]).active\nprint(json.dumps([[c.value for c in r] for r in ws.iter_rows()],default=str))', '/tmp/exc_ed.xlsx']).toString()).find(r => r[1] === '보조 인원');
    ok(rx[1 + 5] === 7 && rx[1 + 6] === 0 && rx[1 + 8] === 6, '적자마자 엑셀 한 번 눌러도 고친 값 ' + [5, 6, 7, 8, 9].map(i => rx[1 + i]).join('/'));
    await p.fill('[data-exs="' + D(5) + '"]', '많이'); await p.keyboard.press('Enter'); await sleep(200); ok((await cell(5)).v === '7', '글자는 안 받음');
    await p.fill('[data-exs="' + D(5) + '"]', ''); await p.keyboard.press('Enter'); await sleep(250); c = await cell(5); ok(c.v === String(E[5].sup) && !c.ed && (await cfg())[D(5)] === null, '비우면 자동 값으로 ' + JSON.stringify(c));
    p.once('dialog', d => d.accept()); await p.click('[data-exz]'); await sleep(300);
    ok(!(await p.$('td.exed')) && !(await p.$('[data-exz]')) && (await cell(9)).v === String(E[9].sup), '모두 자동 값으로'); }

  console.log('③ 1인 기준 유닛 · 유닛누계 (간단 뺌)');
  await p.fill('#o_exb', '10'); await p.dispatchEvent('#o_exb', 'change'); await sleep(200);
  let fit5 = await p.evaluate(() => { const tr = document.querySelectorAll('table.ex tbody tr')[8]; return tr.innerText; });
  ok(new RegExp('\\b' + ((E[5].maid + E[5].sup) * 10) + '\\b').test(fit5), '기준 10유닛 → 적정 = 인원 × 10');
  await p.fill('#o_exb', '9'); await p.dispatchEvent('#o_exb', 'change'); await sleep(200);
  ok(!(await p.$('#o_exh')), '간단 0.5 = 고정 (체크 없음)');
  ok(E[5].u[0] % 1 === 0.5 || E[5].u[0] !== E[5].un[0], '시험 자료에 간단 방 있음 (FAM ' + E[5].un[0] + ' + 간단 ' + (E[5].u[0] - E[5].un[0]) + ')');
  const kept = await p.evaluate(() => localStorage.getItem('jbr_exc')); ok(/"base":9/.test(kept), '기준 유닛은 이 PC에 기억 ' + kept);
  await p.click('[data-ctab="unit"]'); await sleep(200);
  const un = await p.evaluate(() => { const rs = [...document.querySelectorAll('#main table tbody tr')].slice(0, 3); return rs.map(tr => [...tr.querySelectorAll('td')].map(t => t.innerText.trim())); });
  const di = DAYS.indexOf(5) + 2;
  ok(un.every((r, j) => +r[di] === E[5].un[j] || (r[di] === '' && E[5].un[j] === 0)), '유닛누계 정비수 ' + D(5).slice(5) + ' = 간단 뺀 배정 방 (' + un.map(r => r[di]).join('/') + ' · 기대 ' + E[5].un.join('/') + ')');
  const ganRow = await p.evaluate(() => [...document.querySelectorAll('#main table tbody tr')].slice(9, 12).map(tr => [...tr.querySelectorAll('td')].map(t => t.innerText.trim())));
  const g5 = ganRow.map((r, j) => +r[r.length - (un[j].length - di)] || 0), want = E[5].u.map((x, j) => (x - E[5].un[j]) * 2);
  ok(g5.join() === want.join(), '간단재실 ' + D(5).slice(5) + ' = 실 수 (' + g5.join('/') + ' · 0.5 아님) → 정비수 ' + E[5].un.join('/') + ' + 간단 × 0.5 = 초과정비수 ' + E[5].u.join('/'));
  await p.screenshot({ path: path.join(OUT, '5_유닛누계_간단뺌.png') });
  await p.click('[data-ctab="exc"]'); await sleep(200);

  console.log('④ ⬇ 이 표 엑셀 (10월 양식 배치 + 수식)');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-xlc="exc"]')]);
  const f = '/tmp/exc.xlsx'; await dl.saveAs(f);
  const py = code => JSON.parse(execFileSync('python3', ['-c', 'import openpyxl,json,sys\nwb=openpyxl.load_workbook(sys.argv[1])\n' + code, f]).toString());
  const o = py("ws=wb.active\nrows=[[c.value for c in r] for r in ws.iter_rows()]\nprint(json.dumps({'name':ws.title,'rows':rows,'mg':[str(m) for m in ws.merged_cells.ranges],'fr':ws.freeze_panes,'or':ws.page_setup.orientation}, default=str))");
  ok(o.name === '초과정비수' && o.or === 'landscape', '시트 「초과정비수」 · A4 가로');
  const R = o.rows, hi = R.findIndex(r => r[0] === '구    분'), find = (a, b2) => R.findIndex((r, k) => k > hi && (r[0] === a || (a == null && r[0] == null)) && r[1] === b2);
  ok(hi > 0 && /객실 초과 정비수/.test(R[0][0]), '제목 「' + R[0][0] + '」 · 머리줄 ' + (hi + 1) + '행');
  const rf = R[hi + 1], rs = R[hi + 2 + 3], rc = R[hi + 1 + 9];
  ok(rf[1] === 'FAM (15평)' && rf[1 + 5] === E[5].u[0], 'FAM ' + D(5).slice(5) + ' = ' + rf[1 + 5]);
  ok(R[hi + 1 + 5][1] === '보조 인원' && R[hi + 1 + 5][1 + 9] === E[9].sup, '보조 인원 ' + D(9).slice(5) + ' = ' + R[hi + 1 + 5][1 + 9]);
  ok(/^=SUM\(/.test(String(R[hi + 1 + 3][1 + 5])) && /\$B\$\d+/.test(String(R[hi + 1 + 8][1 + 5])) && /^=[A-Z]+\d+-[A-Z]+\d+$/.test(String(rc[1 + 5])), '계 · 적정 · 초과 = 수식 (' + R[hi + 1 + 8][1 + 5] + ' · ' + rc[1 + 5] + ')');
  const bi = R.findIndex(r => r[0] === '1인 기준 유닛'); ok(bi > 0 && R[bi][1] === 9 && String(R[hi + 1 + 8][1 + 5]).includes('$B$' + (bi + 1)), '1인 기준 유닛 칸 B' + (bi + 1) + ' = 9 (적정 수식이 읽음)');
  ok(o.mg.some(m => m === 'A' + (hi + 2) + ':A' + (hi + 5)), '「정비 객실수」 4줄 합친 칸 (10월 양식처럼)');
  // LibreOffice 로 다시 계산 → 수식 값이 화면과 같은지
  try { execFileSync('soffice', ['--headless', '--convert-to', 'xlsx', '--outdir', '/tmp/excre', f], { stdio: 'ignore', timeout: 60000 });
    const o2 = JSON.parse(execFileSync('python3', ['-c', 'import openpyxl,json,sys\nwb=openpyxl.load_workbook(sys.argv[1],data_only=True)\nws=wb.active\nprint(json.dumps([[c.value for c in r] for r in ws.iter_rows()], default=str))', '/tmp/excre/exc.xlsx']).toString());
    const e5 = E[5]; ok(o2[hi + 1 + 9][1 + 5] === e5.tot - (e5.maid + e5.sup) * 9, '엑셀이 다시 셈해도 초과 ' + D(5).slice(5) + ' = ' + o2[hi + 1 + 9][1 + 5]);
  } catch (e) { console.log('  (LibreOffice 없음 — 다시 셈 확인 건너뜀)'); }

  console.log('⑤ 4가지 폭 (테트리스)');
  for (const w of [1000, 1093, 1288, 1440]) {
    await p.setViewportSize({ width: w, height: 900 }); await sleep(250);
    const m = await p.evaluate(() => { const t = document.querySelector('table.ex'), sc = t.closest('.scroll'), r = sc.getBoundingClientRect(); return { over: document.documentElement.scrollWidth - innerWidth, sc: sc.scrollWidth > sc.clientWidth, w: r.width, kp: [...document.querySelectorAll('.exk .kpi')].map(k => Math.round(k.getBoundingClientRect().height)) }; });
    ok(m.over <= 1 && Math.max(...m.kp) < 140, w + 'px: 화면 밖으로 안 넘침 · 표는 안에서 옆으로 (' + (m.sc ? '넘김' : '다 보임') + ') · 카드 높이 ' + m.kp.join('/'));
    await p.screenshot({ path: path.join(OUT, '3_폭_' + w + '.png') });
  }
  ok(!p.errs.length, '정비보고서 오류 없음 ' + p.errs.join(' | '));
  await ctx.close();

  console.log('⑥ 하우스키퍼 계정 = 정비보조 인원 안 읽음 (안내)');
  { const c2 = await ctxOf(b, { viewport: { width: 1288, height: 900 } }), q = await jbrOpen(c2, 0);
    ok(/소장 · 부소장 계정에서 보여요/.test(await q.innerText('#main')), '하우스키퍼 → 「정비보조 인원은 소장 · 부소장 계정에서」'); ok(!(await q.$('[data-exs]')), '하우스키퍼는 고치는 칸 없음'); await c2.close(); }
  await b.close();
  console.log('\n' + (fail ? '❌' : '✅') + ' 통과 ' + pass + ' · 실패 ' + fail); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
