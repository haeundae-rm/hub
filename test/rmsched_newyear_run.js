// 🎍 해를 넘기는 주(12/28~1/3)에 1/1 신정이 보이는지 시험 (2026-12-27) — node test/rmsched_newyear_run.js  (이름은 가명)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const C = require('../rmsched/core.js');
const HUB = path.resolve(__dirname, '..'), BASE = 'https://haeundae-rm.github.io/', MON = '2026-12-28', SHOT = process.env.SHOT || '';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const N = ['가람', '나래', '다솜', '라온', '마루', '바다', '사랑', '아라', '자람', '차오름'];
const week = mon => { const w = C.emptyWeek(mon); N.forEach((n, i) => w.rows.push(C.newRow({ name: n, ord: i + 1, st: Array.from({ length: 7 }, (_, d) => (d + i) % 5 ? '' : '휴'), u: Array(7).fill(9) }))); w.at = 1; return w; };
const seed = (o = {}) => Object.assign({
  'rmsched/cfg': { roster: N.map(n => ({ name: n, group: 'A', off: [] })), helpers: [] },
  'rmsched/2026-12-21': week('2026-12-21'), ['rmsched/' + MON]: week(MON), 'rmsched/2027-01-04': week('2027-01-04'),
  'rmsched/hol-2026': { year: 2026, days: [{ date: '2026-10-09', name: '한글날' }, { date: '2026-12-25', name: '성탄절' }], rows: N.map((n, i) => ({ name: n, v: { '2026-10-09': i % 3 ? '출근' : '휴무', '2026-12-25': '출근' } })) }
}, o);
async function open(b, s, width = 1440, day = '2026-12-29') {
  const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width, height: 900 }, deviceScaleFactor: SHOT ? 2 : 1 });
  await ctx.addInitScript(([s]) => { window.__seed = s; sessionStorage.setItem('fu', JSON.stringify({ uid: 'Fz4T5ZzIxShOdVkNpF9gzMmOLED2', anon: false, email: 'unieshaeundae+sub@gmail.com' })); }, [s]);
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(app === 'hub' ? HUB : '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    return route.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  await ctx.clock.install({ time: Date.parse(day + 'T10:00:00+09:00') });
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e)));
  await p.goto(BASE + 'hub/rmsched/'); await sleep(1500); return p;
}
const go = async (p, mon) => { if (await p.inputValue('#weekSel') !== mon) { await p.selectOption('#weekSel', mon); await sleep(900); } };
const heads = p => p.$$eval('table thead th', a => a.filter(x => /신정|성탄절/.test(x.textContent)).map(x => x.className.trim() + '|' + x.innerText.replace(/\s+/g, ' ')));

(async () => {
  const b = await chromium.launch();
  let p = await open(b, seed());
  await go(p, MON);
  console.log('① 다음 해 표가 아직 없을 때 (기본 공휴일)');
  let h = await heads(p); ok(h.length === 1 && /sun/.test(h[0]) && /1\/1.*신정/.test(h[0]), '근무표 머리 1/1 빨간 날: ' + h);
  ok(/1\/1 · 신정/.test(await p.innerText('.wcard')), '한눈에 카드에 신정');
  ok(/1\/1\(금\) 신정 · 국공휴 출근율 높은 분 [1-9]/.test(await p.innerText('#holChip')), '출근율 단추: ' + await p.innerText('#holChip'));
  ok(!await p.evaluate(() => window.__seed['rmsched/hol-2027']), '새해 표는 미리 만들지 않음');
  await p.click('#tabs button[data-tab="notice"]').catch(() => {}); await sleep(400);
  const msg = await p.inputValue('#ntMsg').catch(() => ''); ok(/1\/1\(금\) 신정/.test(msg), '메이드님 공지글에 신정 줄: ' + (msg.split('\n').find(x => /신정/.test(x)) || '없음'));
  await p.click('#tabs button[data-tab="week"]'); await sleep(300);

  console.log('② 주차를 오가도 맞게');
  await go(p, '2026-12-21'); h = await heads(p); ok(h.length === 1 && /성탄절/.test(h[0]), '12/21 주 = 성탄절만: ' + h);
  await go(p, '2027-01-04'); h = await heads(p); ok(h.length === 0, '1/4 주 = 공휴일 없음');
  const H27 = await p.evaluate(() => window.__seed['rmsched/hol-2027']); ok(H27 && H27.days[0].date === '2027-01-01' && H27.rows.length === N.length, '1/4 주를 열면 27년 표가 만들어짐 (지금처럼)');
  await go(p, MON); h = await heads(p); ok(h.length === 1 && /신정/.test(h[0]), '다시 12/28 주 = 신정: ' + h);
  ok(p.errs.length === 0, '화면 오류 없음 ' + p.errs.slice(0, 2)); await p.context().close();

  console.log('③ 27년 표를 직접 고쳤으면 그 표대로');
  p = await open(b, seed({ 'rmsched/hol-2027': { year: 2027, days: [{ date: '2027-01-01', name: '신정' }, { date: '2027-01-02', name: '임시공휴일' }], rows: [] } })); await go(p, MON);
  ok(/1\/2 · 임시공휴일/.test(await p.innerText('.wcard')), '1/2 임시공휴일도 보임'); await p.context().close();

  console.log('④ 네 폭');
  for (const w of [1000, 1093, 1288, 1440]) {
    p = await open(b, seed(), w); await go(p, MON);
    ok((await heads(p)).length === 1 && p.errs.length === 0 && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + 'px 신정 · 옆 넘침 없음');
    if (SHOT) await p.screenshot({ path: path.join(SHOT, `newyear_${w}.png`) });
    await p.context().close();
  }
  await b.close(); console.log(`\n통과 ${pass} · 실패 ${fail}`); process.exit(fail ? 1 : 0);
})();
