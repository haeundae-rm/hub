// 하우스맨 스케줄 출력물 이름 밑 구분 글자 시험 (2026-12-03) — node test/sched_print_kind.js (가명)
//   주간전용(day) 인원도 출력물엔 「로테이션」 · 「주간 전담」 글자 없음 · 오더테이커는 그대로
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..') };
const BASE = 'https://haeundae-rm.github.io/';
const SHOT = process.env.SHOT || '';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const NAMES = ['가람', '나래', '다솜', '라온', '마루', '바다', '사랑', '아라'];
const KINDS = ['ot', 'rot', 'rot', 'rot', 'rot', 'rot', 'rot', 'day'];
const staff = NAMES.map((n, i) => ({ name: n, kind: KINDS[i], nightKey: i >= 1 && i <= 4, carry: { type: 'A', n: 1 }, cum: { m: 8, C: 10, E: 7.4, work: .77, holW: 10, holT: 14 } }));
const SEED = {
  'hksched/cfg': { staff, managers: ['하늘', '구름'], need: { A: 2, E: 2, C: 2, O: 2 }, eDay: 15, hist: { ec: {}, hol: [] }, cur: '2026-12', pastImported: true },
  'hksched/2026-12': { year: 2026, month: 12, staff, managers: ['하늘', '구름'], forced: {}, locks: {}, mgr: {}, holidays: [25], extra: [], notes: {}, autoOff: {}, grid: null, leaveMode: 'inO', seed: 1, need: { A: 2, E: 2, C: 2, O: 2 }, state: '작성중' }
};
const BOSS = { uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(([s, u]) => { window.__seed = s; sessionStorage.setItem('fu', JSON.stringify(u)); window.print = () => {}; }, [SEED, BOSS]);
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
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(BASE + 'hub/sched/#2026-12'); await p.waitForSelector('#grid td.c', { timeout: 8000 }).catch(async e => { console.log(errs, (await p.innerText('body')).slice(0, 300)); throw e; });
  await p.click('#gen'); await p.waitForFunction(() => document.getElementById('gen').textContent === '자동 편성', null, { timeout: 120000 });
  await p.click('#prt'); await p.waitForSelector('#schPrint', { state: 'attached' }); await p.waitForTimeout(300);
  const t = await p.evaluate(() => document.getElementById('schPrint').innerText);
  ok(!/주간 전담/.test(t), '출력물에 「주간 전담」 글자 없음');
  const rowOf = n => p.evaluate(n => { const tr = [...document.querySelectorAll('#schPrint tr')].find(r => r.innerText.includes(n)); return tr ? tr.innerText : ''; }, n);
  ok(/로테이션/.test(await rowOf('아라')), '주간전용 인원(아라) 이름 밑 「로테이션」');
  ok(/로테이션/.test(await rowOf('나래')), '로테이터 인원(나래) 「로테이션」 그대로');
  ok(/오더테이커/.test(await rowOf('가람')), '오더테이커(가람) 그대로');
  ok(!errs.length, '화면 오류 없음 ' + errs.join(' | '));
  if (SHOT) {
    await p.emulateMedia({ media: 'print' }); await p.setViewportSize({ width: 1440, height: 1000 });
    await p.locator('#schPrint').screenshot({ path: path.join(SHOT, '출력물_로테이션.png') });
  }
  await b.close(); console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
