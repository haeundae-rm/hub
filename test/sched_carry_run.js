// 근무 스케줄 전월 마감 = 지난달 표에서 바로 셈 · 다음 달 지우지 않기 · 월을 넘는 규칙 (2026-12-24) — node test/sched_carry_run.js (가명)
//   SHOT=폴더 를 주면 네 폭 화면 사진 저장
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const HUB = path.resolve(__dirname, '..'), BASE = 'https://haeundae-rm.github.io/', SHOT = process.env.SHOT || '';
const S = require('../sched/solver.js');
let pass = 0, fail = 0; const ok = (c, l, x) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l + (c || x == null ? '' : ' → ' + JSON.stringify(x))); };
const NAMES = ['가람', '나래', '다솜', '라온', '마루', '바다', '사랑', '아라'], KINDS = ['ot', 'rot', 'rot', 'rot', 'rot', 'rot', 'rot', 'day'];
const need = { A: 2, E: 2, C: 2, O: 2 }, mgr = ['하늘', '구름'];
// 11월 말 값이 그대로 남은 명단 (바다 = 주5 — 제보와 같은 모양)
const OLD = [['O', 1], ['O', 1], ['C', 4], ['A', 1], ['C', 3], ['A', 5], ['A', 3], ['A', 1]];
const staff = NAMES.map((n, i) => ({ name: n, kind: KINDS[i], nightKey: i >= 1 && i <= 4, carry: { type: OLD[i][0], n: OLD[i][1] }, cum: { m: 8, C: 10, E: 7, work: .77, holW: 5, holT: 9 } }));
const END = ['OAAAAO', 'AOEEEE', 'CCCCOO', 'AAOAAE', 'OAOEEA', 'AAOCCC', 'EEOCCC', 'EOEAOO'];   // 12월 마지막 엿새
const WANT = ['휴1', '주4', '휴2', '주3', '주3', '야3', '야3', '휴2'];
const dec = Object.fromEntries(NAMES.map((n, i) => [n, ('OAEAO'.repeat(5) + END[i]).split('')]));
const doc = (y, m, o) => Object.assign({ year: y, month: m, staff, managers: mgr, forced: {}, locks: {}, mgr: {}, holidays: [], extra: [], notes: {}, tags: {}, autoOff: {}, grid: null, leaveMode: 'inO', seed: 1, need, state: '작성중' }, o);
const jan = doc(2027, 1, { forced: { 나래: [10, 11] }, locks: { 다솜: { 20: 'E' } }, holidays: [1], grid: Object.fromEntries(NAMES.map(n => [n, 'AAAAO'.repeat(6).split('').concat('A')])) });
const seed = o => Object.assign({ 'hksched/cfg': { staff, managers: mgr, need, eDay: 15, hist: { ec: { '2026-11': { 나래: [7, 10] } }, hol: [] }, cur: '2026-12', pastImported: true }, 'hksched/2026-12': doc(2026, 12, { grid: dec, holidays: [25] }) }, o);
const BOSS = { uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' };

console.log('계산');
ok(JSON.stringify(S.nextCarry([...'OAEE'])) === '{"type":"A","n":3,"e":2}' && JSON.stringify(S.nextCarry([...'OECC'])) === '{"type":"C","n":2}', '이월에 끝에서 이어진 E조 일수도 셈');
{ const inp = { year: 2027, month: 1, nd: 31, need, eDayTarget: 15, leaveMode: 'inO', extraDays: [], holidays: [], staff: staff.map((s, i) => Object.assign({}, s, { carry: i === 1 ? { type: 'A', n: 4, e: 3 } : { type: 'O', n: 2 }, forced: [], locks: {}, cum: { C: 10, E: 7, workRate: .77, holRate: .7, holW: 7, holT: 10, wkDev: 0 } })) };
  const G = NAMES.map(() => 'O'.repeat(31).split('')); G[1][0] = G[1][1] = 'E';
  ok(S.validate(inp, G).some(i => i.lv === 'hard' && i.p === 1 && /E조 5일 연속 \(지난달 3일 이어서\)/.test(i.msg)), '지난달 E조 3일 + 1월 E조 2일 = 5일 연속을 잡음');
  G[1][1] = 'O'; ok(!S.validate(inp, G).some(i => i.p === 1 && /E조/.test(i.msg)), '3일 + 1일은 괜찮음'); }

(async () => {
  const b = await chromium.launch(); const errs = [];
  const start = async (o, hash) => {
    const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1440, height: 900 }, deviceScaleFactor: SHOT ? 2 : 1 });
    await ctx.addInitScript(([s, u]) => { window.__seed = s; sessionStorage.setItem('fu', JSON.stringify(u)); }, [seed(o), BOSS]);
    await ctx.route('**/*', async route => {
      const u = route.request().url();
      if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(app === 'hub' ? HUB : '/nope', f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
      return route.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) });
    });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); p.asked = []; p.on('dialog', d => { p.asked.push(d.message()); d.accept(); });
    await p.goto(BASE + 'hub/sched/#' + hash); await p.waitForSelector('#grid td.c'); return p;
  };
  const goto = async (p, m) => { await p.evaluate(m => { location.hash = m; }, m); await at(p, m); };
  const at = async (p, m) => { await p.waitForFunction(m => document.getElementById('ttl').textContent.startsWith(+m.slice(0, 4) + '년 ' + (+m.slice(5)) + '월') && document.querySelector('#grid td.c'), m); await p.waitForTimeout(300); };
  const lbl = p => p.evaluate(ns => ns.map(n => { const td = [...document.querySelectorAll('#grid td.nm')].find(t => t.textContent.startsWith(n)); return td.querySelector('small').textContent.split(' ')[0]; }), NAMES);
  const db = (p, k) => p.evaluate(k => JSON.parse(sessionStorage.getItem('fx') || '{}')[k] || window.__seed[k], k);
  const same = (a, x) => JSON.stringify(a) === JSON.stringify(x);

  console.log('1월에 이미 휴무신청 · 편성이 있고 전월 마감이 11월 말 값');
  let p = await start({ 'hksched/2027-01': jan }, '2027-01');
  ok(same(await lbl(p), WANT), '여덟 명 모두 12월 말과 같음 (해가 바뀌어도)', await lbl(p));
  let t = await p.innerText('#chips'); ok(/바다 주5→야3/.test(t) && /자동 편성을 다시/.test(t), '무엇이 바뀌었는지 알림', t); ok(/12월이 아직 확정 전/.test(t), '12월 확정 전이면 누적에서 빠짐을 알림');
  await p.waitForTimeout(1300); let j = await db(p, 'hksched/2027-01');
  ok(j.staff[5].carry.type === 'C' && j.staff[5].carry.n === 3 && same(j.forced, jan.forced) && same(j.locks, jan.locks) && same(j.grid, jan.grid), '바로잡은 값이 저장되고 휴무신청 · 고정 · 편성은 그대로');
  if (SHOT) for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(200); await p.screenshot({ path: path.join(SHOT, `carry_${w}.png`) }); ok(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, w + 'px 옆으로 안 넘침'); }
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.evaluate(() => { document.getElementById('setBox').open = true; }); await p.waitForTimeout(100);
  ok(await p.locator('#staffT [data-k="ct"]').count() === 0 && /야3/.test(await p.innerText('#staffT tr:nth-child(7)')), '설정 칸도 자동 값 (직접 적는 칸 없음)');
  await p.click('#gen'); await p.waitForFunction(() => /편성 완료|못 맞췄/.test(document.getElementById('toast').textContent), null, { timeout: 180000 });
  const G = (await p.evaluate(ns => ns.map((n, i) => [...document.querySelectorAll(`#grid td.c[data-p="${i}"]`)].map(x => x.textContent.slice(-1))), NAMES));
  const cross = NAMES.map((n, i) => dec[n].concat(G[i]).join(''));
  ok(G.every(r => r.length === 31) && !cross.some(r => /C[AEB]|[AEB]C/.test(r.slice(28, 36)) ), '다시 편성: 야간 앞뒤 휴무가 12월→1월에도 지켜짐', cross.map(r => r.slice(25, 38)));
  ok(!cross.some(r => /[AEBC]{7}|E{5}/.test(r.slice(25))), '월을 넘겨 연속근무 6일 · E조 4일 안', cross.map(r => r.slice(25, 45)));
  ok(G[1][9] === 'O' && G[1][10] === 'O', '휴무신청 지켜짐'); ok(/필수 규칙 위반 0/.test(await p.innerText('#chips')) && !/바로잡음/.test(await p.innerText('#chips')), '필수 위반 0 · 알림 사라짐', await p.innerText('#chips'));

  console.log('12월을 나중에 고침');
  await goto(p, '2026-12'); await p.click('#mEdit'); await p.click('#grid td.c[data-p="5"][data-d="30"]'); await p.click('#pop [data-c="O"]'); await p.waitForTimeout(1100);
  await goto(p, '2027-01'); ok((await lbl(p))[5] === '휴1' && /야3→휴1/.test(await p.innerText('#chips')), '1월을 열면 새 값으로 따라옴', await lbl(p));

  console.log('[확정하고 다음 달로] — 이미 시작한 1월');
  await p.waitForTimeout(1100); const before = await db(p, 'hksched/2027-01');
  await goto(p, '2026-12'); const decLbl = await lbl(p); await p.click('#next'); await at(p, '2027-01');
  j = await db(p, 'hksched/2027-01'); ok(same(j.forced, before.forced) && same(j.locks, before.locks) && same(j.grid, before.grid), '1월 휴무신청 · 고정 · 편성이 안 지워짐');
  ok(p.asked.some(x => /1월 휴무신청과 편성은 그대로/.test(x)), '묻는 글에도 안내', p.asked);
  ok((await db(p, 'hksched/2026-12')).state === '확정' && (await db(p, 'hksched/cfg')).cur === '2027-01' && !/확정 전/.test(await p.innerText('#chips')), '12월 확정 · 다음에 열면 1월');
  await goto(p, '2026-12'); ok(same(await lbl(p), decLbl), '12월 표의 전월 글자는 그대로 (11월 말)');
  await p.context().close();

  console.log('[확정하고 다음 달로] — 1월이 아직 없음');
  p = await start({}, '2026-12'); await p.click('#next'); await at(p, '2027-01'); ok(same(await lbl(p), WANT), '새 1월도 12월 말 값', await lbl(p));
  ok((await db(p, 'hksched/2026-12')).staff[5].carry.n === 5, '12월 저장본의 전월 값은 안 바뀜'); await p.context().close();

  console.log('지난달 표에 없는 새 인원');
  p = await start({ 'hksched/2027-01': doc(2027, 1, { staff: staff.concat({ name: '보라', kind: 'rot', nightKey: false, carry: { type: 'O', n: 0 }, cum: { m: 0, C: 10, E: 7, work: .77, holW: 0, holT: 0 } }) }) }, '2027-01');
  await p.evaluate(() => { document.getElementById('setBox').open = true; }); await p.waitForTimeout(100);
  ok(await p.locator('#staffT [data-k="ct"]').count() === 1 && /못 읽은 전월 마감: 보라/.test(await p.innerText('#chips')), '그 사람만 직접 적는 칸 · 알림', await p.innerText('#chips'));
  ok(!errs.length, '화면 오류 없음', errs);
  await b.close(); console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
