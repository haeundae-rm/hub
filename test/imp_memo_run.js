// ❗ 중요 메모 시험 (2026-12-05 소장님): 정비보고서 메모를 「*」로 시작 → 붉은 굵은 글씨 · 완료여도 안 흐려짐 · 머리줄 「❗ 중요 n」 목록 · 인쇄 · 메이드 휴대폰
//   node test/imp_memo_run.js [사진 폴더]   (hub · rm 나란히) — 이름은 모두 가명
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.argv[2] || '/tmp/imp'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
// [상태, 이름, 메모1, 메모2, 완료]
const SET = { '401': ['1', '가람', '*손님 알레르기 — 깃털 베개 빼기', '', 0], '402': ['1', '가람', 'VIP', '*과일 바구니 확인', 0], '403': ['1', '가람', '악취(담배)', '', 0], '404': ['1', '나래', '*유아 침대 설치', '', 1],
  '405': ['2', '나래', '르씨엘', '', 1], '406': ['1', '나래', '일반 메모\n*수건 4장 추가', '', 0], '407': ['1', '다솜', '시설(전등)', '', 0], '408': ['1', '다솜', '별표*가운데는 그냥', '', 0], '409': ['4', '다솜', '', '', 0], '410': ['1', '다솜', '조기퇴실', '', 1] };
const SEED = { ['jbr/' + TODAY]: { date: TODAY, src: 'app', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => { const v = SET[r]; return [r, v ? [v[0], v[1], v[2], v[3], v[4], 0] : ['1', '', '', '', 0, 0]]; })), xl: {}, cards: [{ n: '가람', u: '10' }, { n: '나래', u: '9' }, { n: '다솜', u: '11' }], groups: [], roster: ['가람', '나래', '다솜'], at: Date.now() } };
async function ctxOf(b, vp, seed, anon) {
  const ctx = await b.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul' }, vp));
  await ctx.addInitScript(([s, a]) => { window.__seed = s; window.__live = 1; window.__hubFast = 1; if (a) window.__anonUid = a; else sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, [seed, anon || '']);
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
    if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$|\.mjs$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.css$/.test(file) ? 'text/css' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); p.on('dialog', d => d.accept());
  return p;
}
(async () => {
  const b = await chromium.launch();
  for (const W of [1000, 1093, 1288, 1440]) {
    const p = await ctxOf(b, { viewport: { width: W, height: 900 } }, SEED);
    await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 8000 }); await sleep(500);
    const cell = r => p.locator('.c[data-i]').filter({ has: p.locator('.no', { hasText: new RegExp('^' + r) }) }).first();
    const look = r => cell(r).evaluate(c => [...c.querySelectorAll('.mm span')].map(s => { let o = 1; for (let e = s; e && e !== document.body; e = e.parentElement) o *= +getComputedStyle(e).opacity; return { imp: s.classList.contains('imp'), o: Math.round(o * 100) / 100, col: getComputedStyle(s).color, fw: getComputedStyle(s).fontWeight, t: s.textContent }; }));
    if (W === 1440) {
      const L = {}; for (const r of Object.keys(SET)) L[r] = await look(r);
      ok(L['401'][0].imp && L['401'][0].col === 'rgb(198, 40, 40)' && +L['401'][0].fw >= 800 && /^❗손님 알레르기/.test(L['401'][0].t), '401 「*」 메모 = 붉은 굵은 ❗ (' + L['401'][0].t + ')');
      ok(!L['402'][0].imp && L['402'][1].imp, '402 VIP 칩은 그대로 · 두 번째 칸 「*」만 빨강');
      ok(L['404'][0].imp && L['404'][0].o === 1, '404 완료 방도 중요 메모는 안 흐려짐');
      ok(L['406'][0].imp && /일반 메모 ❗수건/.test(L['406'][0].t), '406 둘째 줄이 「*」여도 빨강');
      ok(!L['408'][0].imp, '408 가운데 「*」는 일반 메모');
      ok(L['403'][0].bg !== 'x' && !L['403'][0].imp, '403 악취 등 기존 색 그대로');
      const top = await p.textContent('#impTop'); ok(/❗ 중요 3/.test(top), '머리줄 「' + top + '」 (완료 1 빼고 3)');
      await p.click('#impTop'); await sleep(300);
      const rows = await p.$$eval('.ipop tbody tr', T => T.map(t => t.textContent));
      ok(rows.length === 4 && /^401/.test(rows[0]) && /^404/.test(rows[3]), '목록 4실 · 완료(404)는 맨 아래: ' + rows.map(x => x.slice(0, 3)).join(','));
      await p.screenshot({ path: OUT + '/2_목록_1440.png', clip: { x: 0, y: 0, width: W, height: 520 } });
      await p.click('.ipop tr[data-impgo]:nth-child(3)'); await sleep(400);
      ok(/406/.test(await p.textContent('.plate')), '목록 줄 누르면 그 방(406) 골라짐');
      await p.click('#impTop'); await sleep(200);
      ok(await p.locator('.ipop').count() === 0, '다시 누르면 닫힘');
      // 메모 칸에 * 로 써 보기
      await cell('409').click(); await sleep(150); await p.fill('#fmemo', '*늦게 도착 — 웰컴 카드'); await p.press('#fmemo', 'Enter'); await sleep(400);
      const L9 = await look('409'); ok(L9[0] && L9[0].imp && /❗늦게 도착/.test(L9[0].t), '메모 칸에 「*…」 Enter → 바로 빨강');
      ok(/❗ 중요 4/.test(await p.textContent('#impTop')), '머리줄 숫자 4로');
      // 인쇄 미리 보기
      const pv = await p.evaluate(() => { const f = [...document.querySelectorAll('[data-prt]')][0]; return !!f; });
      if (pv) { await p.evaluate(() => { window.print = () => {}; }); await p.click('[data-exp]').then(() => p.click('[data-prt]')); await sleep(800);
        const q = await p.$$eval('#pv .qo b.qimp', B => B.map(x => [x.textContent, getComputedStyle(x).color]));
        ok(q.length >= 4 && q.every(x => x[1] === 'rgb(198, 40, 40)') && q.some(x => /^❗손님 알레르기/.test(x[0])), '🖨 인쇄 칸도 붉은 굵은 ❗ ' + q.length + '곳');
        const el = await p.$('#pv .qo b.qimp'); if (el) { const bb = await el.evaluate(x => { const t = x.closest('table.qg'); const r = t.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: Math.min(r.height, 260) }; }); await p.evaluate(() => document.getElementById('pv').classList.add('cap')); }
      }
    }
    await p.evaluate(() => { const pv = document.getElementById('pv'); if (pv) pv.classList.remove('cap'); });
    await cell('401').scrollIntoViewIfNeeded(); await sleep(200);
    const box = await cell('410').boundingBox(), b0 = await cell('401').boundingBox();
    await p.screenshot({ path: OUT + '/1_격자_' + W + '.png', clip: { x: 0, y: 0, width: W, height: Math.min(900, b0.y + b0.height + 10) } });
    ok(!p.errs.length, W + 'px 오류 없음' + (p.errs.length ? ' ' + p.errs[0] : ''));
    await p.context().close();
  }
  // 📱 메이드 휴대폰: 안내 줄 맨 앞 ❗ (서버가 engine 으로 만든 note 그대로)
  const { appData } = await import(path.join(ROOT.rm, 'app/rsync.js'));
  const { _test } = await import(path.join(ROOT.rm, 'app/engine.js'));
  const rows = _test.makeRows(appData(SEED['jbr/' + TODAY]), TODAY).rows.filter(x => x[1] === '가람');
  const s = { ['days/' + TODAY]: { maids: ['가람'] }, ['days/' + TODAY + '/plans/가람']: { rooms: rows.map(x => ({ room: x[2], tags: String(x[3]).split('|').filter(Boolean), note: x[4], due: x[5], after: x[6], memo: '' })) }, 'devices/dvA': { name: '가람', date: TODAY } };
  const m = await ctxOf(b, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }, s, 'dvA');
  await m.goto(BASE + 'rm/app/'); await m.waitForSelector('[data-room="401"]', { timeout: 8000 }); await sleep(400);
  const im = await m.$$eval('.room .nt .imp', B => B.map(x => [x.closest('.room').dataset.room, x.textContent, getComputedStyle(x).color]));
  ok(im.length === 2 && im[0][0] === '401' && /❗ 손님 알레르기/.test(im[0][1]) && im[0][2] === 'rgb(198, 40, 40)' && im[1][0] === '402', '메이드 카드 401 · 402 맨 앞 붉은 ❗: ' + im.map(x => x[0] + ' ' + x[1]).join(' / '));
  await m.screenshot({ path: OUT + '/3_휴대폰.png' });
  ok(!m.errs.length, '휴대폰 오류 없음' + (m.errs.length ? ' ' + m.errs[0] : ''));
  await b.close(); console.log('통과 ' + pass + ' · 실패 ' + fail); process.exit(fail ? 1 : 0);
})();
