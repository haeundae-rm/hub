// 🔄 룸메이드 스케줄 두 화면 실시간 반영 · 합치기 시험 (2026-12-18) — node test/rmsched_live_run.js  (이름은 가명)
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
  await ctx.addInitScript(([s]) => { window.__seed = s; window.__live = true; sessionStorage.setItem('fu', JSON.stringify({ uid: 'Fz4T5ZzIxShOdVkNpF9gzMmOLED2', anon: false, email: 'unieshaeundae+sub@gmail.com' })); }, [seed]);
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


// 두 화면은 각자 가짜 저장소를 가짐 → relay 로 진짜 Firestore 처럼 한쪽 저장을 다른 쪽에 전달하고 듣는 화면에 알림
const KEYS = ['rmsched/' + MON, 'rmsched/cfg'];
async function relay(a, b) { const d = await a.evaluate(K => K.map(k => window.__seed[k]), KEYS); await b.evaluate(([K, d]) => { K.forEach((k, i) => { if (d[i]) window.__seed[k] = d[i]; }); window.__fsFire(); }, [KEYS, d]); await sleep(700); }
const cell = (p, ri, d) => p.evaluate(([ri, d]) => { const tr = document.querySelectorAll('#view table.g tr[data-r]')[ri]; return tr.querySelector(`td.c[data-d="${d}"]`).innerText.replace(/\s+/g, ' ').trim(); }, [ri, d]);
(async () => {
  const b = await chromium.launch();
  const seed = { 'rmsched/cfg': { roster: [{ name: '가람', group: 'A', base: Array(7).fill(9), off: Array(7).fill('') }], helpers: [{ name: '보조1', can: '월' }] }, ['rmsched/' + MON]: week() };
  const A = await open(b, seed), B = await open(b, seed);

  console.log('① 서로 다른 칸을 거의 동시에 고침 → 둘 다 남음');
  await A.click('#brush [data-b="휴"]'); await B.click('#brush [data-b="사유"]'); await sleep(200);
  await clickCell(A, 0, 1);   // A 저장됨 (서버에 A 판)
  await B.evaluate(() => document.querySelectorAll('#view table.g tr[data-r]')[1].querySelector('td.c[data-d="3"]').click());   // B 고침 — 아직 저장 전
  await relay(A, B);   // 그 사이 A 판이 B 에 도착
  await sleep(1500); await relay(B, A); await sleep(500);
  let wa = await W(A), wb = await W(B);
  ok(wa.rows[0].st[1] === '휴' && wa.rows[1].st[3] === '사유', 'A 저장소에 둘 다: ' + wa.rows[0].st[1] + ' / ' + wa.rows[1].st[3]);
  ok(wb.rows[0].st[1] === '휴' && wb.rows[1].st[3] === '사유', 'B 저장소에 둘 다');
  ok(/휴/.test(await cell(A, 0, 1)) && /사유/.test(await cell(A, 1, 3)), 'A 화면에 바로 보임');
  ok(/휴/.test(await cell(B, 0, 1)) && /사유/.test(await cell(B, 1, 3)), 'B 화면에 바로 보임');

  console.log('② 한쪽만 고침 → 다른 화면에 자동 반영 (새로고침 없이)');
  await A.click('#brush [data-b="교육"]'); await sleep(100); await clickCell(A, 2, 2);
  await sleep(1500); await relay(A, B);
  ok(/교육/.test(await cell(B, 2, 2)), 'B 화면 다솜 수 = ' + await cell(B, 2, 2));
  ok(/다른 화면 반영/.test(await B.innerText('#saveSt')), 'B 상태: ' + await B.innerText('#saveSt'));

  console.log('③ 같은 칸을 동시에 → 나중 저장이 남고 오류 없음');
  await A.click('#brush [data-b="신청"]'); await B.click('#brush [data-b="휴"]'); await sleep(100);
  await clickCell(A, 3, 5); await B.evaluate(() => document.querySelectorAll('#view table.g tr[data-r]')[3].querySelector('td.c[data-d="5"]').click());
  await relay(A, B); await sleep(1500); await relay(B, A);
  wa = await W(A); wb = await W(B);
  ok(wa.rows[3].st[5] === wb.rows[3].st[5], '두 화면 같은 값: ' + wa.rows[3].st[5] + ' / ' + wb.rows[3].st[5]);

  console.log('④ B 가 직원 추가하는 동안 A 는 유닛 고침 → 사람 안 섞임');
  await A.click('#brush [data-b="휴"]'); await sleep(100);
  await A.evaluate(() => document.querySelectorAll('#view table.g tr[data-r]')[4].querySelector('td.c[data-d="6"]').click());   // 마루 일 휴 (아직 저장 전)
  await B.evaluate(m => { const w = window.__seed['rmsched/' + m]; w.rows.unshift({ id: 'new1', name: '바다', group: '', joined: '', ord: null, st: Array(7).fill(''), u: Array(7).fill(7), prev: null, memo: '' }); w.at = Date.now() + 5; }, MON);
  await relay(B, A); await sleep(1500); await relay(A, B);
  wa = await W(A); wb = await W(B);
  const ma = wa.rows.find(r => r.name === '마루'), mb = wb.rows.find(r => r.name === '마루');
  ok(ma.st[6] === '휴' && mb.st[6] === '휴', '마루 일요일 휴가 마루에게 (A ' + ma.st[6] + ' · B ' + mb.st[6] + ')');
  ok(J2(wa.rows.map(r => r.name)) === J2(wb.rows.map(r => r.name)), '명단 같음: ' + wa.rows.map(r => r.name).join(','));

  console.log('⑤ 기본값(명단 · 기본값) 동시 고침');
  await A.evaluate(() => document.querySelector('#tabs [data-tab="set"]').click()); await B.evaluate(() => document.querySelector('#tabs [data-tab="set"]').click()); await sleep(500);
  await A.fill('input[data-hl="0"][data-f="can"]', '월화'); await A.press('input[data-hl="0"][data-f="can"]', 'Tab');
  await sleep(1500);   // A 저장됨
  await B.fill('input[data-ros="0"][data-f="name"]', '가람2'); await B.press('input[data-ros="0"][data-f="name"]', 'Tab');   // B 저장 전
  await relay(A, B); await sleep(1500); await relay(B, A);
  const ca = await A.evaluate(() => window.__seed['rmsched/cfg']), cb = await B.evaluate(() => window.__seed['rmsched/cfg']);
  ok(ca.helpers[0].can === '월화' && cb.helpers[0].can === '월화', '정비보조 가능요일 남음 (A ' + ca.helpers[0].can + ' · B ' + cb.helpers[0].can + ')');
  ok(ca.roster[0].name === '가람2' && cb.roster[0].name === '가람2', '명단 이름 남음 (A ' + ca.roster[0].name + ' · B ' + cb.roster[0].name + ')');

  console.log('⑥ 입력 중에는 화면을 다시 그리지 않음');
  await A.evaluate(() => document.querySelector('#tabs [data-tab="week"]').click()); await B.evaluate(() => document.querySelector('#tabs [data-tab="week"]').click()); await sleep(500);
  await B.click('#view input[data-sum="res"][data-d="2"]'); await B.keyboard.type('12');
  await A.click('#brush [data-b="사유"]'); await clickCell(A, 1, 0); await relay(A, B);
  ok(await B.evaluate(() => document.activeElement && document.activeElement.dataset.sum === 'res' && document.activeElement.value === '12'), 'B 치던 칸 그대로 (12)');
  await B.keyboard.press('Tab'); await sleep(1800); await relay(B, A);
  wa = await W(A); ok(wa.sum.res[2] === 12 && wa.rows[1].st[0] === '사유', '손 뗀 뒤 둘 다 저장 (예약 ' + wa.sum.res[2] + ' · ' + wa.rows[1].st[0] + ')');
  ok(/사유/.test(await cell(B, 1, 0)), 'B 화면도 반영');

  ok(!A.errs.length && !B.errs.length, '오류 없음 ' + A.errs.concat(B.errs).join(' | ').slice(0, 300));
  console.log(`\n${pass} 통과 · ${fail} 실패`); await b.close(); process.exit(fail ? 1 : 0);
})();
const J2 = v => JSON.stringify(v);
