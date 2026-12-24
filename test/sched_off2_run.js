// 하우스맨 자동 편성 「가급적 2일 연달아 휴무 · 형평성」 시험 (2026-12-23) — node test/sched_off2_run.js (가명)
//   SHOT=폴더 를 주면 네 폭 화면 사진 저장
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const H = require('../sched/solver.js');
const HUB = path.resolve(__dirname, '..'), BASE = 'https://haeundae-rm.github.io/', SHOT = process.env.SHOT || '';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const eq = (a, b, l) => ok(JSON.stringify(a) === JSON.stringify(b), l + (JSON.stringify(a) === JSON.stringify(b) ? '' : ' → ' + JSON.stringify(a)));
const row = t => [...t];

console.log('하루짜리 휴무 세기');
eq(H.singleOffs(row('AAOAAOOA'), { type: 'A', n: 1 }), [2], '가운데 하루만 쉼 = 1번 · 이틀 연달아는 안 셈');
eq(H.singleOffs(row('CCCCOAAA'), { type: 'C', n: 1 }), [4], '야간 끝나고 하루만 쉬는 것도 셈');
eq(H.singleOffs(row('AAAAAAAO'), { type: 'A', n: 1 }), [], '말일 하루는 다음 달로 이어질 수 있어 안 셈');
eq(H.singleOffs(row('AAAAA'), { type: 'O', n: 1 }), [-1], '지난달 말일 하루 쉬고 1일 바로 근무 = 1번');
eq(H.singleOffs(row('OAAAA'), { type: 'O', n: 1 }), [], '지난달 말일 + 1일 = 2일 연달아');
eq(H.singleOffs(row('OAAAA'), { type: 'A', n: 3 }), [0], '1일 하루만 쉼 = 1번');
const wd = H.wkDev([{ year: 2027, month: 1, rows: { 가: row('AOOAAAA'), 나: row('AAAAAAA') } }]);   // 1/2 토 · 1/3 일
eq(wd, { 가: .5, 나: -.5 }, '지난 달 주말에 더 쉰 사람 +, 덜 쉰 사람 −');

const NAMES = ['가람', '나래', '다솜', '라온', '마루', '바다', '사랑', '아라'], KINDS = ['ot', 'rot', 'rot', 'rot', 'rot', 'rot', 'rot', 'day'];
const CARRY = [['O', 1], ['O', 1], ['C', 4], ['A', 1], ['C', 3], ['A', 5], ['A', 3], ['A', 1]];
const staff = NAMES.map((n, i) => ({ name: n, kind: KINDS[i], nightKey: i >= 1 && i <= 4, carry: { type: CARRY[i][0], n: CARRY[i][1] }, cum: { m: 8, C: 10, E: 7.4, work: .77, holW: 10, holT: 14 } }));
const need = { A: 2, E: 2, C: 2, O: 2 };
// 지난달: 가람만 주말마다 쉬고 아라는 주말에 한 번도 못 쉰 것으로
const past = Object.fromEntries(NAMES.map(n => [n, Array.from({ length: 31 }, (_, i) => { const w = new Date(2026, 11, i + 1).getDay(); return n === '가람' && (w === 0 || w === 6) ? 'O' : 'A'; })]));
// 12/24 전월 마감을 지난달 표에서 바로 세므로 말일을 CARRY 와 같게 맞춤
NAMES.forEach((n, i) => { const [t, k] = CARRY[i]; for (let q = 0; q < k; q++) past[n][30 - q] = t; past[n][30 - k] = t === 'O' ? 'A' : 'O'; });
const doc = (m, o) => Object.assign({ year: m[0], month: m[1], staff, managers: ['하늘', '구름'], forced: {}, locks: {}, mgr: {}, holidays: [], extra: [], notes: {}, autoOff: {}, grid: null, leaveMode: 'inO', seed: 1, need, state: '작성중' }, o);
const SEED = {
  'hksched/cfg': { staff, managers: ['하늘', '구름'], need, eDay: 15, hist: { ec: {}, hol: [] }, cur: '2027-01', pastImported: true },
  'hksched/2026-12': doc([2026, 12], { grid: past, state: '확정' }),
  'hksched/2027-01': doc([2027, 1], { holidays: [1], forced: { 다솜: [14, 15], 바다: [20] } })
};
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
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(BASE + 'hub/sched/#2027-01'); await p.waitForSelector('#grid td.c', { timeout: 8000 });
  console.log('화면에서 자동 편성');
  const t0 = Date.now(); await p.click('#gen');
  await p.waitForFunction(() => document.getElementById('gen').textContent === '자동 편성', null, { timeout: 120000 });
  console.log('  편성 ' + ((Date.now() - t0) / 1000).toFixed(1) + '초');
  const g = await p.evaluate(n => n.map((_, i) => [...document.querySelectorAll(`#grid td.c[data-p="${i}"]`)].map(td => td.textContent.trim())), NAMES);
  const one = g.map((r, i) => H.singleOffs(r, staff[i].carry).length), wk = g.map(r => r.filter((c, d) => c === 'O' && [0, 6].includes(new Date(2027, 0, d + 1).getDay())).length);
  const sum = one.reduce((a, x) => a + x, 0), rg = a => Math.max(...a) - Math.min(...a);
  console.log('  하루짜리 휴무', one.join(), '· 주말 휴무', wk.join());
  const chips = await p.innerText('#chips');
  ok(/필수 규칙 위반 0/.test(chips), '필수 규칙 위반 0');
  ok(sum <= 20 && Math.max(...one) <= 4, `하루짜리 휴무 ${sum}번 (예전 엔진 평균 25번) · 한 사람 최대 ${Math.max(...one)}번`);
  ok(rg(wk) <= 3, '주말 휴무 차이 3일 안');
  ok(wk[0] <= wk[7], '지난달 주말에 많이 쉰 가람 ≤ 못 쉰 아라');
  ok(g[2][13] === 'O' && g[2][14] === 'O' && g[5][19] === 'O', '휴무신청은 그대로');
  ok(rg(g.slice(1, 7).map(r => r.filter(c => c === 'C').length)) <= 3, '로테이터 야간 차이 3일 안');
  ok(new RegExp('하루짜리 휴무 ' + sum + '번').test(chips) && /주말 휴무/.test(chips), '위쪽 알약에 하루짜리 휴무 · 주말 휴무');
  ok(/주말\(토·일\) 휴무/.test(await p.innerText('#fair')), '형평성 칸에 주말 휴무 막대');
  ok(!errs.length, '화면 오류 없음' + (errs[0] ? ' ' + errs[0] : ''));
  console.log('오더테이커 휴무 8일 · 9일 고르기 (12/24)');
  const gen = async () => { await p.click('#gen'); await p.waitForFunction(() => document.getElementById('gen').textContent === '자동 편성', null, { timeout: 120000 }); return { o: await p.evaluate(() => [...document.querySelectorAll('#grid td.c[data-p="0"]')].filter(td => td.textContent.trim() === 'O').length), chips: await p.innerText('#chips') }; };
  const first = g[0].filter(c => c === 'O').length; ok(first === 8 || first === 9, '고르지 않으면 8일 또는 9일 (' + first + '일)');
  for (const v of ['8', '9']) { await p.selectOption('#otOff', v); const x = await gen(); ok(x.o === +v && /필수 규칙 위반 0/.test(x.chips), v + '일로 고르면 ' + v + '일 (' + x.o + '일) · 필수 위반 0'); }
  if (SHOT) for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(3000); const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(over <= 0, w + 'px 옆으로 안 넘침'); await p.screenshot({ path: path.join(SHOT, `sched_${w}.png`), fullPage: true }); }
  await b.close(); console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
