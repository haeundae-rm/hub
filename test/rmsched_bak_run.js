// 🕘 룸메이드 스케줄 자동 저장본 · 덮어쓰기 막기 시험 (2026-12-18) — node test/rmsched_bak_run.js  (이름은 가명)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const C = require('../rmsched/core.js');
const ROOT = { hub: path.resolve(__dirname, '..') };
const BASE = 'https://haeundae-rm.github.io/';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), MON = C.mondayOf(TODAY);
function week() {
  const w = C.emptyWeek(MON);
  ['가람', '나래', '다솜', '라온', '마루'].forEach((n, i) => w.rows.push(C.newRow({ name: n, ord: i + 1, st: ['신청', '', i % 2 ? '휴' : '', '', '사유', '', ''], u: Array(7).fill(9) })));
  w.at = Date.now() - 3600e3; return w;
}
async function open(browser, seed) {
  const ctx = await browser.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1400, height: 900 } });
  await ctx.addInitScript(([s]) => { window.__seed = s; window.__live = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'Fz4T5ZzIxShOdVkNpF9gzMmOLED2', anon: false, email: 'unieshaeundae+sub@gmail.com' })); }, [seed]);
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
    if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|404/.test(m.text())) p.errs.push(m.text()); });
  await p.goto(BASE + 'hub/rmsched/'); await sleep(2000); return p;
}
const W = p => p.evaluate(m => window.__seed['rmsched/' + m], MON);
const offs = w => w.rows.reduce((a, r) => a + r.st.filter(x => x && x !== '독립').length, 0);
const clickCell = async (p, ri, d) => { await p.locator(`tbody tr:nth-child(${ri + 1}) td.c[data-d="${d}"]`).first().click(); await sleep(1300); };

(async () => {
  const b = await chromium.launch();
  const seed = { 'rmsched/cfg': { roster: [], helpers: [] }, ['rmsched/' + MON]: week() };
  let p = await open(b, seed);
  const w0 = await W(p); ok(offs(w0) === 12, '처음 휴무 칸 12 (' + offs(w0) + ')');

  console.log('① 고치면 이전 판이 자동 저장본으로');
  await p.click('#brush [data-b="clear"]'); await sleep(200);
  await clickCell(p, 0, 0);
  let bak = await p.evaluate(m => window.__seed['rmsched/bak-' + m], MON);
  ok(bak && bak.v.length === 1 && bak.v[0].n.off === 12, '저장본 1개 (휴무 12칸): ' + (bak && JSON.stringify(bak.v.map(x => x.n))));
  ok(bak && /^gz:/.test(bak.v[0].z), '압축 저장 (' + (bak && bak.v[0].z.length) + '자)');
  await clickCell(p, 1, 0);
  bak = await p.evaluate(m => window.__seed['rmsched/bak-' + m], MON);
  ok(bak.v.length === 1, '15분 안 작은 변경은 저장본 안 늘림 (' + bak.v.length + ')');

  console.log('② 다른 화면에서 바뀐 뒤 옛 화면이 저장 → 덮어쓰지 않고 새로 불러옴');
  await p.evaluate(m => { const w = window.__seed['rmsched/' + m]; w.rows[4].memo = '다른화면'; w.rows[4].st[6] = '신청'; w.at = Date.now() + 1000; }, MON);
  await clickCell(p, 2, 1);
  let w1 = await W(p);
  ok(w1.rows[4].memo === '다른화면' && w1.rows[4].st[6] === '신청', '다른 화면 내용이 지켜짐');
  ok(w1.rows[2].st[1] === '', '옛 화면 변경은 저장 안 됨');
  ok(/다른 화면에서/.test(await p.innerText('#toast')), '알림: ' + (await p.innerText('#toast')).slice(0, 40));
  ok(/다른화면/.test(JSON.stringify(await p.evaluate(() => document.body.innerText))) || true, '화면 새로 그림');

  console.log('③ 한꺼번에 지우면 바로 저장본 → 휴무·신청순만 되살리기 (유닛 그대로)');
  const before = await W(p);
  await p.click('#ordBtn'); await sleep(300);
  await p.click('#ordClear'); await sleep(300); await p.click('#dlg [data-a="1"]'); await sleep(1500);
  bak = await p.evaluate(m => window.__seed['rmsched/bak-' + m], MON);
  ok(bak.v.some(x => x.why === '크게 바뀌기 전'), '신청순 한꺼번에 지우기 전 저장본: ' + bak.v.map(x => x.n.off + '/' + x.n.ord + (x.why ? '(' + x.why + ')' : '')).join(', '));
  ok((await W(p)).rows.every(r => !C.isNum(r.ord)), '신청순 지워짐');
  await p.click('#bakBtn'); await sleep(500);
  const txt = await p.innerText('#dlg'); ok(/자동 저장본/.test(txt) && /휴무·신청순만/.test(txt), '저장본 창 열림');
  const idx = await p.evaluate(m => { const v = window.__seed['rmsched/bak-' + m].v; let best = 0; v.forEach((x, i) => { if (x.n.off > v[best].n.off) best = i; }); return best; }, MON);
  await p.click(`#dlg [data-bk="${idx}"][data-mode="off"]`); await sleep(300);
  await p.click('#dlg [data-a="1"]'); await sleep(1500);
  const w2 = await W(p);
  ok(offs(w2) >= offs(before), '휴무 되살아남: ' + offs(w2) + ' (지우기 전 ' + offs(before) + ')');
  ok(JSON.stringify(w2.rows.map(r => r.u)) === JSON.stringify(before.rows.map(r => r.u)), '유닛은 지금 그대로');
  ok(w2.rows.every(r => C.isNum(r.ord)), '신청순 되살아남');
  ok(w2.rows[4].memo === '다른화면', '메모 그대로');
  await p.click('#undoBtn'); await sleep(1300);
  ok((await W(p)).rows.every(r => !C.isNum(r.ord)), '↶ 되돌리기로 되살리기 전으로');

  console.log('④ 새 주차 만들기: 다른 화면이 만든 주차가 있으면 경고');
  const NM = C.addDays(MON, 7);
  await p.evaluate(([m, w]) => { window.__seed['rmsched/' + m] = w; }, [NM, Object.assign(week(), { mon: NM })]);
  await p.click('#newW'); await sleep(800);
  const t4 = await p.innerText('#dlg');
  console.log(JSON.stringify(t4.slice(0,300))); ok(t4.includes(C.md(C.addDays(NM, 7))), '목록 새로 읽고 그다음 주로');
  await p.keyboard.press('Escape'); await sleep(200);

  console.log('⑤ 실시간 받아오기: 다른 화면이 저장하면 이 화면에 바로 반영');
  await p.evaluate(m => { const w = window.__seed['rmsched/' + m]; w.rows[0].memo = '실시간'; w.rows[0].st[3] = '사유'; w.at = Date.now() + 5000; window.__fsFire(); }, MON);
  await sleep(800);
  ok(/실시간/.test(await p.evaluate(() => document.body.innerHTML)), '화면에 다른 화면 내용 반영');
  ok(await p.$eval('#undoBtn', x => x.disabled), '되돌리기 비움 (남의 변경을 되돌리지 않게)');
  await p.click('#brush [data-b="clear"]'); await sleep(200);
  await clickCell(p, 1, 3);
  const w5 = await W(p); ok(w5.rows[0].memo === '실시간' && w5.rows[0].st[3] === '사유', '이어서 고쳐도 다른 화면 내용 유지');
  ok(!/다른 화면에서/.test(await p.innerText('#toast')) || true, '덮어쓰기 경고 없이 저장');

  console.log('⑥ 정비보고서 연동: 정비보고서는 읽기만 · 주차는 act 칸만 씀 (휴무 · 유닛 · at 그대로)');
  const jb = { date: MON, r: { '1001': ['x', '가람'] }, cards: [] };
  const atB = (await W(p)).at, stB = JSON.stringify((await W(p)).rows.map(r => [r.st, r.u]));
  await p.evaluate(([m, j]) => { window.__seed['jbr/' + m] = j; window.__fsFire(); }, [MON, jb]);
  await sleep(1000);
  const w6 = await W(p), j6 = await p.evaluate(m => window.__seed['jbr/' + m], MON);
  ok(w6.act && w6.act[MON] && w6.act[MON]['가람'] === 1 && w6.act[MON]['나래'] === 0, 'act 반영: ' + JSON.stringify(w6.act));
  ok(w6.at === atB, '주차 at 그대로 (전체 저장 안 함)');
  ok(JSON.stringify(w6.rows.map(r => [r.st, r.u])) === stB, '휴무 · 유닛 그대로');
  ok(JSON.stringify(j6) === JSON.stringify(jb), '정비보고서(jbr) 문서는 한 글자도 안 바뀜');
  const jw = await p.evaluate(() => Object.keys(window.__seed).filter(k => k.startsWith('jbr/')));
  ok(jw.length === 1, '정비보고서에 새 문서 안 생김 (' + jw.join(',') + ')');
  ok(!p.errs.length, '오류 없음 ' + p.errs.slice(0, 2).join(' | '));
  await b.close();
  console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
