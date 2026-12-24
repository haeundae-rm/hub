// 근무 스케줄 누적 현황: 26년 → 27년 이어 셈 · 표 = 자동 편성이 쓰는 숫자 (2026-12-24) — node test/sched_cum_run.js (가명)
//   SHOT=폴더 를 주면 네 폭 화면 사진 저장
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const HUB = path.resolve(__dirname, '..'), BASE = 'https://haeundae-rm.github.io/', SHOT = process.env.SHOT || '';
let pass = 0, fail = 0; const ok = (c, l, x) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l + (c || x == null ? '' : ' → ' + JSON.stringify(x))); };
const NAMES = ['가람', '나래', '다솜', '라온', '마루', '바다', '사랑', '아라'], KINDS = ['ot', 'rot', 'rot', 'rot', 'rot', 'rot', 'rot', 'day'];
// 명단에 따로 적힌 옛 누적(cum)은 일부러 엉뚱하게 — 표(hist)와 다르면 표를 써야 함
const staff = NAMES.map((n, i) => ({ name: n, kind: KINDS[i], nightKey: i >= 1 && i <= 4, carry: { type: 'O', n: 1 }, cum: { m: 8, C: 3, E: 3, work: .77, holW: 1, holT: 9 } }));
const need = { A: 2, E: 2, C: 2, O: 2 }, mgr = ['하늘', '구름'];
const ec = {}; ['10', '11'].forEach((m, k) => { ec['2026-' + m] = {}; NAMES.slice(1).forEach((n, i) => { ec['2026-' + m][n] = i === 6 ? [15, 0] : [7 + (i + k) % 2, 9 + i % 3]; }); });
const att = f => Object.fromEntries(NAMES.concat(mgr).map((n, i) => [n, f(i) ? '출' : '휴']));
const hol = [{ date: '2026-10-03', name: '개천절', att: att(i => i > 1) }, { date: '2026-10-09', name: '한글날', att: att(i => i !== 2 && i !== 3) }];
// 12월: 나래 야간 12일 · E조 6일 (이 시험은 규칙 검사가 아니라 셈만 봄)
const dec = Object.fromEntries(NAMES.map((n, i) => [n, Array.from({ length: 31 }, (_, d) => i === 1 ? (d < 12 ? 'C' : d < 18 ? 'E' : d < 24 ? 'A' : 'O') : d === 24 && i === 2 ? 'O' : 'A')]));
const doc = (y, m, o) => Object.assign({ year: y, month: m, staff, managers: mgr, forced: {}, locks: {}, mgr: {}, holidays: [], extra: [], notes: {}, tags: {}, autoOff: {}, grid: null, leaveMode: 'inO', seed: 1, need, state: '작성중' }, o);
const SEED = { 'hksched/cfg': { staff, managers: mgr, need, eDay: 15, hist: { ec, hol }, cur: '2026-12', pastImported: true }, 'hksched/2026-12': doc(2026, 12, { grid: dec, holidays: [25] }) };
const BOSS = { uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1440, height: 900 }, deviceScaleFactor: SHOT ? 2 : 1 });
  await ctx.addInitScript(([s, u]) => { window.__seed = s; sessionStorage.setItem('fu', JSON.stringify(u)); }, [SEED, BOSS]);
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(app === 'hub' ? HUB : '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    return route.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('dialog', d => d.accept());
  const row = n => p.evaluate(n => { const tr = [...document.querySelectorAll('#histT tr')].find(r => r.cells[0].textContent.startsWith(n)); return tr ? [...tr.cells].slice(1).map(c => c.textContent.trim()) : null; }, n);
  const head = () => p.evaluate(() => document.querySelector('#histT tr').innerText.replace(/\s+/g, ' '));
  const goto = async m => { await p.evaluate(m => { location.hash = m; }, m); await p.waitForFunction(m => document.getElementById('ttl').textContent.startsWith(+m.slice(0, 4) + '년 ' + (+m.slice(5)) + '월') && document.querySelector('#grid td.c'), m); await p.waitForTimeout(300); };
  // 자동 편성에 들어가는 숫자 엿보기 (계산은 하지 않고 멈춤)
  const solverIn = () => p.evaluate(async () => { const H = window.HKSolver, o = H.chooseMode; let got; H.chooseMode = i => { got = i; throw new Error('stop'); }; document.getElementById('gen').click(); await new Promise(r => setTimeout(r, 300)); H.chooseMode = o; document.getElementById('toast').click(); return got.staff.map(s => s.cum); });
  const near = (a, x) => Math.abs(a - x) < .006;

  await p.goto(BASE + 'hub/sched/#2026-12'); await p.waitForSelector('#grid td.c');
  console.log('26년 (첫 해)'); ok(!/누적/.test(await head()) && /월평균/.test(await head()), '첫 해 표는 지금 모양 그대로');
  await p.click('#conf'); await p.waitForTimeout(1200);

  console.log('12월은 「확정하기」만 누르고 27년 1월로');
  await goto('2027-01');
  ok(await p.inputValue('#hY') === '2027', '누적 현황 연도가 보는 달(2027)을 따라감');
  ok(/2026년까지 월평균/.test(await head()) && /누적 월평균/.test(await head()), '26년까지 · 누적 월평균 칸', await head());
  let r = await row('나래'); const E = (7 + 8 + 6) / 3, C = (9 + 9 + 12) / 3;
  ok(r[0] === E.toFixed(1) && r[1] === C.toFixed(1) && r[r.length - 2] === E.toFixed(1) && r[r.length - 1] === C.toFixed(1), '나래 26년까지 = 10 · 11 · 12월 평균, 누적으로 이어짐', r);
  let c = await solverIn();
  ok(near(c[1].E, E) && near(c[1].C, C), '자동 편성이 쓰는 E · C = 표 (명단의 옛 숫자 아님)', c[1]);
  await p.click('#hHol'); r = await row('나래');
  ok(/2026년까지 출근\/대상/.test(await head()) && r[0] === '1/3', '국공휴도 26년까지 이어짐 (나래 1/3)', r);
  ok(c[1].holW === 1 && c[1].holT === 3 && c[4].holW === 3, '자동 편성이 쓰는 국공휴 = 표', [c[1], c[4]]);
  ok(c[1].workRate > .77 && c[1].workRate < .78, '출근율에도 「확정하기」만 누른 12월이 들어감', c[1].workRate);
  await p.evaluate(() => { document.getElementById('setBox').open = true; });
  ok(/7.0[\s\S]*1 \/ 3/.test(await p.innerText('#staffT tr:nth-child(3)')), '설정 표 누적도 같은 숫자', await p.innerText('#staffT tr:nth-child(3)'));
  await p.evaluate(() => { document.getElementById('setBox').open = false; });

  if (SHOT) {
    for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await p.click('#hEC'); await p.waitForTimeout(200); await (await p.$('#histT >> xpath=ancestor::div[contains(@class,"card")]')).screenshot({ path: path.join(SHOT, `cum_ec_${w}.png`) }); await p.click('#hHol'); await p.waitForTimeout(200); await (await p.$('#histT >> xpath=ancestor::div[contains(@class,"card")]')).screenshot({ path: path.join(SHOT, `cum_hol_${w}.png`) }); ok(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, w + 'px 옆으로 안 넘침'); }
    await p.setViewportSize({ width: 1440, height: 900 });
  }

  console.log('같은 달을 「확정하고 다음 달로」 또 눌러도 두 번 안 더해짐');
  await goto('2026-12'); await p.click('#next');
  await p.waitForFunction(() => document.getElementById('ttl').textContent.startsWith('2027년 1월'), null, { timeout: 5000 }); await p.waitForTimeout(500);
  c = await solverIn(); ok(near(c[1].C, C) && c[1].holT === 3 && c[1].workRate < .78, '그대로', c[1]);

  console.log('보기 화면 (하우스키퍼 쪽)');
  const v = await ctx.newPage(); v.on('pageerror', e => errs.push(String(e)));
  await v.addInitScript(x => sessionStorage.setItem('fx', x), await p.evaluate(() => sessionStorage.getItem('fx')));
  await v.goto(BASE + 'hub/sched/view.html#2027-01'); await v.click('[data-tab="hist"]'); await v.waitForSelector('#histT');
  let t = await v.innerText('#histT'); ok(/2026년까지/.test(t) && /누적/.test(t), '보기 화면에도 26년까지 · 누적', t.slice(0, 80));
  ok((await v.evaluate(() => { const tr = [...document.querySelectorAll('#histT tr')].find(r => r.cells[0].textContent === '나래'); return tr.cells[tr.cells.length - 1].textContent; })) === C.toFixed(1), '보기 화면 누적 C = 편성 화면');
  await v.click('[data-hv="hol"]'); ok(/1\/3/.test(await v.innerText('#histT')), '보기 화면 국공휴 26년까지 1/3');

  console.log('확정을 풀면 새로 열어도 빠져 있음');
  await goto('2026-12'); await p.click('#conf'); await p.waitForTimeout(300); await p.waitForTimeout(1200);
  await p.reload(); await p.waitForSelector('#grid td.c'); await goto('2027-01');
  c = await solverIn(); ok(near(c[1].C, 9) && c[1].holT === 2 && near(c[1].workRate, .77), '12월 몫이 빠짐', c[1]);
  ok(!errs.length, '화면 오류 없음', errs);
  await b.close(); console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
