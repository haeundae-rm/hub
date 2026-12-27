// 🎍 PLT · 키즈 누적이 새해에도 이어지는지 (2026-12-27 소장님 「올해 것에 이어서 세어주세요」) — node test/kplt_year_run.js (가명 · 만든 자료)
//   12/31 밤 → 1/1 밤 → 2/3 밤으로 시계를 맞추고: 자동 배정이 엔진에 넘기는 숫자 · 정비보고서 📊 창 숫자가 작년 것에 이어지는지, 둘이 같은지
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/', OUT = process.env.OUT || '/tmp';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const add = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const PLT = ['가람', '나래', '다솜', '라온'], ETC = ['사랑', '아라', '자람', '차미'], ALL = PLT.concat(ETC);
const day = (ds, set, off, dn) => ({ date: ds, src: 'app', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => [r, set[r] ? ['1', set[r], '', '', dn ? 0 : 1, 0] : ['', '', '', '', 0, 0]])), xl: {}, cards: ALL.map(n => ({ n, u: (off || []).includes(n) ? '휴' : '9', in: false })), groups: [], roster: ALL, at: 1 });
// 있는 그대로 다시 셈 (시험용 정답): 날짜 < 끝
const SETS = {};   // {날: {방: 이름}}
for (let d = '2026-12-01'; d <= '2027-02-03'; d = add(d, 1)) { const i = Math.round((Date.parse(d) - Date.parse('2026-12-01')) / 864e5);
  SETS[d] = { 2901: PLT[i % 4] + ', ' + PLT[(i + 1) % 4], 1807: d <= '2026-12-31' ? '아라' : ETC[i % 4 === 1 ? 0 : i % 4], 1808: ETC[(i * 3 + 2) % 4] }; }
SETS['2027-01-01'] = { 2901: '가람, 나래', 1807: '사랑', 1808: '자람' };
const OFF = { '2027-01-01': ['아라', '차미', '라온'] };   // 1/1 에 쉰 분 — 예전엔 1/2 배정 때 키즈 0회로 잡힘
const BASEX = { plt: { months: { '2026-11': { n: { 가람: 3, 나래: 2, 다솜: 4, 라온: 1 }, ppl: PLT } } }, kids: { months: { '2026-11': { n: { 사랑: 3, 아라: 1, 자람: 2 }, ppl: ETC } } } };
const want = (until, kids) => { const o = {}; if (!kids) Object.assign(o, BASEX.plt.months['2026-11'].n);
  Object.keys(SETS).filter(d => d <= until && (!kids || d >= '2026-12-05')).forEach(d => (kids ? [SETS[d][1807], SETS[d][1808]] : SETS[d][2901].split(', ')).filter(Boolean).forEach(n => { o[n] = (o[n] || 0) + 1; })); return o; };
const same = (a, b) => ALL.every(n => (a[n] || 0) === (b[n] || 0));
const show = o => ALL.filter(n => o[n]).map(n => n + ' ' + o[n]).join(' · ');
(async () => {
  const b = await chromium.launch();
  for (const TODAY of ['2026-12-31', '2027-01-01', '2027-02-03']) {
    const T1 = add(TODAY, 1); console.log('■ ' + TODAY + ' 밤 10시 (배정 날짜 ' + T1 + ')');
    const s = { 'meta/rsync': { on: true, at: 0 }, 'meta/kplt': BASEX, 'meta/assign': { cfg: { royalOk: ['가람', '나래'], pltBlue: ['다솜', '라온'], aKey: { 18: '홍보' } } } };
    Object.keys(SETS).filter(d => d <= TODAY).forEach(d => { s['jbr/' + d] = day(d, SETS[d], OFF[d]); });
    s['jbr/' + T1] = day(T1, Object.fromEntries(ROOMS.filter(r => /^(18|19|20)/.test(r)).concat('2901').map(r => [r, ' '])), [], true);
    ROOMS.forEach(r => { if (s['jbr/' + T1].r[r][1] === ' ') s['jbr/' + T1].r[r][1] = ''; });
    s['jbr/' + add(TODAY, 9)] = day(add(TODAY, 9), {}, [], true);   // 앞날 미리 표기 초안 — 이게 있어도 그 사이 날을 빠뜨리지 않아야
    s['rmsched_hk/' + T1] = { date: T1, rm: ALL.map(n => ({ n, u: 7 })), all: ALL.map(n => ({ n, d: '', out: false })), mon: T1, sum: {}, note: '', helpers: [] };
    const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1440, height: 1000 } });
    const old = {}; Object.keys(SETS).filter(d => d <= add(TODAY, -5)).forEach(d => { old[d] = { plt: SETS[d][2901].split(', '), kids: [SETS[d][1807], SETS[d][1808]], ppl: ALL.filter(n => !(OFF[d] || []).includes(n)) }; });
    old[add(TODAY, 9)] = { plt: [], kids: [], ppl: [] };
    await ctx.addInitScript(([s, old]) => { window.__seed = s; window.__live = 1; if (!localStorage.kp_days) localStorage.setItem('kp_days', JSON.stringify(old)); localStorage.setItem('jbr_kpk', 'kids'); sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' }));
      window.Worker = class { constructor() { window.__in = null; } postMessage(x) { window.__in = JSON.parse(JSON.stringify(x)); } terminate() {} }; }, [s, old]);
    await ctx.route('**/*', async route => {
      const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
      return route.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) }); });
    await ctx.clock.setFixedTime(Date.parse(TODAY + 'T22:00:00+09:00'));
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('dialog', x => x.accept());
    await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 8000 }); await sleep(500);
    // ① 정비보고서 📊 창
    await p.click('.kpb[data-kp]'); await sleep(300); if (await p.locator('.kpp .wk.on').count()) { await p.click('[data-kpw]'); await sleep(200); }
    const rows = () => p.$$eval('.kpc', es => Object.fromEntries(es.map(e => [e.dataset.kpn, { cum: +e.querySelector('.a b').textContent.replace(/\D/g, ''), rot: +((e.querySelector('.rt') || {}).textContent || '').replace(/^.*~\s*/, '').replace(/\D/g, '') }])));
    const kr = await rows(), wk = want(TODAY, true), scr = Object.fromEntries(Object.keys(kr).map(n => [n, kr[n].rot]));
    ok(same(scr, wk), '📊 창 키즈 순번 횟수가 12/5부터 이어짐: ' + show(scr));
    ok(ETC.every(n => kr[n]), '「모두」에 그날 쉰 분도 있음');
    const lg = (await p.innerText('.kpp .lg')).replace(/\s+/g, ' '); ok(TODAY < '2027' ? /큰 숫자 = 11월부터/.test(lg) : /큰 숫자 = 26년 11월부터/.test(lg) && /26년 11월까지 엑셀 기록 \+ 26년 12월부터/.test(lg), '설명 글: ' + (/큰 숫자[^·]*/.exec(lg) || [''])[0]);
    if (process.env.OUT) await p.screenshot({ path: OUT + '/kids_' + TODAY + '.png', clip: await p.locator('#kpp').boundingBox() });
    await p.click('[data-kpt="plt"]'); await sleep(200);
    const pr = await rows(), pc = Object.fromEntries(Object.keys(pr).map(n => [n, pr[n].cum])); ok(same(pc, want(TODAY, false)), '📊 창 PLT 누적 = 엑셀 + 12/1부터: ' + show(pc));
    if (process.env.OUT) await p.screenshot({ path: OUT + '/plt_' + TODAY + '.png', clip: await p.locator('#kpp').boundingBox() });
    // ② 자동 배정이 엔진에 넘기는 숫자
    await p.evaluate(async () => { const S = await import('../../rm/app/store.js'), m = await import('../assignui.js');
      const esc = v => String(v == null ? '' : v), ymd = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
      m.openAssign({ S, esc, ymd, addDays, md: d => +d.slice(5, 7) + '/' + +d.slice(8), logErr: () => {}, admin: () => ({ label: '하우스키퍼' }), user: () => ({ uid: 'x' }), upload: () => {} }); });
    await p.waitForSelector('#asp [data-as="app"]'); await p.click('#asp [data-as="date"][data-v="' + T1 + '"]'); await p.click('#asp [data-as="app"]'); await sleep(600);
    if (await p.locator('#asp [data-as="force"]').count()) { await p.click('#asp [data-as="force"]'); await sleep(200); }
    await p.click('#asp [data-as="run"]'); await sleep(200); if (await p.locator('#asp [data-as="askyes"]').count()) await p.click('#asp [data-as="askyes"]');
    await p.waitForFunction(() => window.__in, null, { timeout: 9000 }).catch(() => {});
    const o = await p.evaluate(() => window.__in && window.__in.opts), ek = {}; if (o && o.kids) Object.keys(o.kids).forEach(n => { ek[n] = o.kids[n][0]; });
    ok(o && o.kids && same(ek, wk), '자동 배정 키즈 횟수 = 📊 창과 같음: ' + show(ek));
    const exp = await p.evaluate(([days, base, up]) => { const r = window.KPLT.calc({ kind: 'plt', base, from: '2026-12', days, pltOk: ['가람', '나래', '다솜', '라온'], upTo: up, onDay: up }).rows; return Object.fromEntries(r.map(x => [x.n, Math.round((x.cum - x.fair) * 100) / 100])); },
      [Object.fromEntries(Object.keys(SETS).filter(d => d <= TODAY).map(d => [d, { plt: SETS[d][2901].split(', '), kids: [], ppl: ALL.filter(n => !(OFF[d] || []).includes(n)) }])), BASEX.plt, TODAY]);
    ok(o && o.plt && PLT.every(n => o.plt[n] === exp[n]), '자동 배정 PLT 많고 적음 = 작년 것까지: ' + JSON.stringify(o && o.plt));
    ok(!errs.length, '오류 없음 ' + errs.join(' | ')); await ctx.close();
  }
  await b.close(); console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
