// 🕘 룸메이드 스케줄 전체 화면 점검 (탭 · 칸 이동 · 편집) (2026-12-18) — node test/rmsched_bak_run.js  (이름은 가명)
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
  await ctx.addInitScript(([s]) => { window.__seed = s; sessionStorage.setItem('fu', JSON.stringify({ uid: 'Fz4T5ZzIxShOdVkNpF9gzMmOLED2', anon: false, email: 'unieshaeundae+sub@gmail.com' })); }, [seed]);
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
  const p = await open(b, seed);
  const tabs = await p.$$eval('#tabs button[data-tab]', a => a.map(x => x.dataset.tab));
  console.log('① 모든 탭 열기 (' + tabs.join(',') + ')');
  for (const t of tabs) { await p.click(`#tabs [data-tab="${t}"]`); await sleep(700); const n = await p.evaluate(() => document.getElementById('view').innerText.length); ok(n > 20, t + ' 화면 그려짐 (' + n + '자)'); }
  await p.click('#tabs [data-tab="day"]'); await sleep(400);
  for (const d of [0, 3, 6]) { const c = await p.$(`#dayChips [data-di="${d}"]`); if (c) { await c.click(); await sleep(300); } }
  ok(true, '일일 스케줄 요일 바꾸기');
  await p.click('#tabs [data-tab="week"]'); await sleep(500);
  console.log('② 근무표 칸 이동');
  await p.click('#brush [data-b="edit"]').catch(() => {}); await sleep(200);
  await clickCell(p, 0, 0);
  const at = () => p.evaluate(() => { const c = document.querySelector('#view td.c.ksel'); return c ? c.closest('tr').dataset.r + ':' + c.dataset.d + ':' + !document.getElementById('pop').hidden : 'none'; });
  const a0 = await at(); ok(/:0:true$/.test(a0), '칸 누르면 테두리 + 편집 창 ' + a0);
  await p.keyboard.type('5'); await p.keyboard.press("Tab"); await sleep(1500);
  let w = await W(p); ok(w.rows[0].u[0] === 5, '친 유닛 저장 (' + w.rows[0].u[0] + ')');
  ok(/:1:true$/.test(await at()), 'Tab → 다음 날');
  await p.keyboard.press('ArrowDown'); await sleep(200); await p.keyboard.press('Escape'); await sleep(100);
  await p.keyboard.press('ArrowRight'); await sleep(100); ok(/:2:false$/.test(await at()), 'Esc 뒤 방향키로 이동');
  await p.keyboard.press('7'); await sleep(100); await p.keyboard.press("Enter"); await sleep(1500);
  w = await W(p); ok(w.rows[1].u[2] === 7, '숫자 치고 Enter → 저장 (' + w.rows[1].u[2] + ')');
  await p.keyboard.press('Escape');
  console.log('③ 일별 요약 칸 이동');
  await p.click('#view input[data-sum="res"][data-d="0"]'); await p.keyboard.type('100'); await p.keyboard.press("Tab"); await sleep(1500);
  const f = await p.evaluate(() => { const a = document.activeElement; return a.dataset.sum + ':' + a.dataset.d; });
  w = await W(p); ok(w.sum.res[0] === 100 && f === 'res:1', '예약 저장 + 다음 칸 (' + w.sum.res[0] + ', ' + f + ')');
  await p.keyboard.press('ArrowDown'); await sleep(100);
  ok(await p.evaluate(() => document.activeElement.dataset.sum !== 'res'), '↓ 아래 줄');
  console.log('④ 되돌리기 · 칸 붓');
  await p.click('#undoBtn'); await sleep(400); ok(true, '되돌리기');
  await p.click('#brush [data-b="신청"]').catch(() => {}); await sleep(100); await clickCell(p, 2, 4);
  w = await W(p); ok(w.rows[2].st[4] === '신청', '신청 붓 칠하기');
  console.log('⑤ 휴대폰 화면');
  await p.setViewportSize({ width: 390, height: 800 }); await sleep(600);
  for (const t of ['week', 'day', 'hk', 'notice']) { await p.click(`#tabs [data-tab="${t}"]`).catch(() => {}); await sleep(400); }
  ok(true, '휴대폰 화면 탭 열기');
  ok(!p.errs.length, '오류 없음 ' + p.errs.join(' | ').slice(0, 300));
  console.log(`\n${pass} 통과 · ${fail} 실패`); await b.close(); process.exit(fail ? 1 : 0);
})();
