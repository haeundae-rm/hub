// 🛏 직원 투숙 방(당직 · 하우스유즈) 시험 (2026-12-31 401호) — CHROME=… RM=../rm node test/duty_run.js [사진 폴더]  (가명)
//   정비보고서: 하비스 녹색 · 흰색이 와도 퇴실 · 완료 · 이월 · 알림 안 함 → 「퇴실했어요」 → 메이드 앱에 그대로 넣어 카드 확인
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), PU = require('../cloud/functions/rmpush'), X = require('../cloud/functions/exitsrv');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM ? path.resolve(process.env.RM) : path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/', OUT = process.argv[2] || '/tmp/duty_shots'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l, x) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l + (c || x === undefined ? '' : ' → ' + JSON.stringify(x))); }, sleep = ms => new Promise(r => setTimeout(r, ms));
const day = t => new Date(t + 9 * 3600e3).toISOString().slice(0, 10), now = Date.now(), TODAY = day(now), YD = day(now - 864e5);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= (f === 4 ? 9 : 17); s++) ROOMS.push(String(f * 100 + s));
const r = {}, y = {}, s = {}; ROOMS.forEach(k => { r[k] = ['', '', '', '', 0, 0]; y[k] = ['1', '나래', '', '', 1, 0]; s[k] = 'w'; });
// 401 당직 · 402 h/u(소문자, 둘째 칸) · 403 일반 퇴실 · 404 당직인데 전날 미정비(이월) · 405 하우스 유즈 배정 없음 · 406 당직인데 완료 · 407 공실에 메모만 · 408 시설(HUB) 오인 없음 · 409 메모보다 퇴실 알림이 먼저 나간 방
r[401] = ['4', '가람', '당직', '', 0, 0]; r[402] = ['4', '가람', '악취(담배)', 'h/u 사용', 0, 0]; r[403] = ['4', '가람', '', '', 0, 0]; r[404] = ['3', '가람', '당직', '', 0, 0]; y[404] = ['1', '나래', '', '', 0, 0]; r[405] = ['4', '', '하우스 유즈', '', 0, 0]; r[406] = ['1', '가람', '당직', '', 1, 0]; r[407] = ['', '', '당직', '', 0, 0]; r[408] = ['4', '가람', 'HUB 점검', '', 0, 0]; r[409] = ['1', '가람', '당직', '', 0, 0];
['401', '402', '403', '404', '405', '409'].forEach(k => { s[k] = 'g'; });
const E = o => Object.assign({ hm: '09:10', at: now - 6e4, from: '재실' }, o);
const seed = { 'meta/rsync': { on: true, at: now }, 'exitw_board/now': { at: now, day: TODAY, ver: 't', n: ROOMS.length, s }, ['jbr/' + YD]: { date: YD, src: 'app', file: '', rooms: ROOMS, r: y, xl: {}, cards: [], groups: [], roster: [], at: now - 864e5 },
  ['jbr/' + TODAY]: { date: TODAY, src: 'app', file: '', rooms: ROOMS, r, xl: {}, cards: [{ n: '가람', u: 9, in: false }], groups: [], roster: ['가람'], at: now }, ['exitw/' + YD]: { date: YD, rooms: { 404: E({ at: now - 9e7 }) } },
  ['exitw/' + TODAY]: { date: TODAY, rooms: { 401: E(), 402: E({ cl: { hm: '09:11', at: now - 3e4 } }), 403: E(), 405: E(), 409: E({ ap: '1', pst: '4', an: '1', anAt: now - 6e4 }) } }, ['meta/xwn_' + TODAY]: { date: TODAY, rooms: { 409: { hm: '09:10', at: now - 6e4, first: false } } } };
async function page(b, url, sd, vp, wrap) {
  const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: vp, deviceScaleFactor: vp.width < 500 ? 2 : 1, serviceWorkers: 'block' });
  await ctx.addInitScript(q => { window.__seed = q; window.__live = 1; window.__hubFast = 1; window.__dlgReal = 1; }, sd);
  await ctx.route('**/*', async route => { const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? wrap || path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f); if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    return route.fulfill({ status: 200, contentType: ({ '.js': 'application/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css' }[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8', body: fs.readFileSync(file) }); });
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); await p.goto(BASE + url); return p;
}
module.exports = { page, OUT, ROOT };
if (require.main === module) (async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const p = await page(b, 'hub/jbr/', seed, { width: 1440, height: 900 });
  await p.waitForSelector('[data-jlogin]'); await p.click('[data-jwho="0"]'); await p.fill('#jpw', 'pw'); await p.click('[data-jlogin]'); await p.waitForSelector('.c[data-i]');
  const G = k => p.evaluate(q => JSON.parse(JSON.stringify(window.__seed[q] || {})), k), L = async () => (await G('meta/late_' + TODAY)).rooms || {}, N = async () => (await G('meta/xwn_' + TODAY)).rooms || {}, J = async () => (await G('jbr/' + TODAY)).r;
  await sleep(27000); let l = await L(), n = await N(), j = await J();
  console.log('① 정비보고서: 하비스를 안 믿음');
  ok(l[401] && l[401].duty === '당직' && !l[401].out && l[402].duty === '하우스유즈' && l[404].duty === '당직' && l[405].duty === '하우스유즈' && l[409].duty === '당직', '당직 · h/u · 하우스 유즈 → 직원 방으로 올림', l);
  ok(!l[403] && !l[406] && !l[407] && !l[408], '일반 방 · 완료한 방 · 공실 메모 · 「HUB」는 아님', Object.keys(l));
  ok(j[401][0] === '4' && j[402][0] === '4' && !j[402][4] && j[405][0] === '4', '녹색이 와도 「1」로 안 바뀌고, 흰색이 와도 정비완료 안 됨', [j[401], j[402]]);
  ok(j[403][0] === '1' && n[403] && n[403].hm === '09:10', '일반 방 403 은 예전처럼 「1」 + 메이드 알림', [j[403], n[403]]); ok(!n[401] && !n[402] && !n[404], '직원 방은 퇴실 알림 · 이월 카드 없음', n); ok(n[409] === null, '메모보다 먼저 나간 퇴실 표시는 지움', n[409]);
  ok(/^퇴실 확인\s+5실$/.test(await p.innerText('#dutyTop')) && !/직원|당직|하우스/.test(await p.getAttribute('#dutyTop', 'title')), '머리줄 「퇴실 확인 5실」, 설명에도 「직원」 없음', await p.innerText('#dutyTop'));
  const b4 = await G('meta/late_' + TODAY); await sleep(4000); ok(JSON.stringify((await L())[401]) === JSON.stringify(b4.rooms[401]), '같은 방을 되풀이해 쓰지 않음');
  const phone0 = [await L(), await N()];
  console.log('② 화면'); await p.click('#dutyTop'); for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await sleep(400); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('header .hrow').getBoundingClientRect().height < 90), w + 'px 넘침 없음'); await p.screenshot({ path: OUT + '/정비보고서_목록_' + w + '.png' }); }
  await p.click('[data-dutgo="401"]'); await sleep(900); ok(await p.locator('.eb2 .mlt').count() === 1, '목록에서 401 로'); await p.screenshot({ path: OUT + '/정비보고서_방선택_1440.png' });
  await p.click('#dutyTop'); await p.keyboard.press('1'); await p.waitForSelector('#ask.on'); ok(/401호는 당직 객실이에요. 퇴실로 확정하시겠어요\?/.test(await p.innerText('#ask')), '「1」 → 확인 창', await p.innerText('#ask')); await p.screenshot({ path: OUT + '/정비보고서_확인창_1440.png' }); await p.click('[data-ask="no"]'); await sleep(300); ok(!(await L())[401].out && (await J())[401][0] === '4', '「아직이에요」 = 그대로');
  await p.click('.c[data-i="' + ROOMS.indexOf('401') + '"]'); await p.click('.c[data-i="' + ROOMS.indexOf('408') + '"]', { modifiers: ['Control'] }); await p.keyboard.press('1'); await sleep(300); ok((await J())[408][0] === '1' && (await J())[401][0] === '4', '같이 고른 일반 방은 바로 「1」, 당직 방만 물음'); await p.click('#askYes'); await sleep(500); l = await L(); j = await J(); ok(l[401].out && !l[401].auto && l[401].duty === '당직' && j[401][0] === '1', '확정 → 「1」 + 퇴실 확인', l[401]); ok(/4실/.test(await p.innerText('#dutyTop')), '머리줄 4 로 줄어듦');
  const ev = PU.fresh('late', b4, await G('meta/late_' + TODAY), Date.now()), tx = PU.text(ev[0]); ok(ev.length === 1 && ev[0].room === '401' && /정비 가능/.test(tx.title) && /직원/.test(tx.body), '서버 푸시는 401 한 건 「정비 가능」', ev);
  const phone1 = [await L(), await N()];
  await p.evaluate(([d, t]) => { window.__seed['exitw/' + d].rooms['401'] = Object.assign({}, window.__seed['exitw/' + d].rooms['401'], { cl: { hm: '11:00', at: t } }); window.__fsFire(); }, [TODAY, Date.now() + 1000]); await sleep(4000); ok((await J())[401][4] === 1, '퇴실 확인 뒤 하비스 흰색 → 자동 정비완료는 됨');
  await p.click('#dutyTop'); await p.click('[data-dutout="402"]'); await p.click('#askYes'); await sleep(400); ok((await L())[402].out, '목록의 「퇴실 확정」도 같음'); await p.click('[data-dutgo="402"]'); await sleep(300); await p.keyboard.press('4'); await sleep(4000); ok(!(await L())[402].out && (await J())[402][0] === '4', '「4」로 되돌리면 다시 막음 (저절로 안 풀림)');
  await p.keyboard.press('1'); await p.click('#askYes'); await sleep(300); await p.keyboard.press('Control+z'); await sleep(20000); ok(!(await L())[402].out && (await J())[402][0] === '4', 'Ctrl+Z 로 되돌려도 다시 막음');
  await p.evaluate(d => { const q = window.__seed['jbr/' + d]; q.r['402'][3] = ''; window.__fsFire(); }, TODAY); await sleep(27000); l = await L(); ok(!l[402] && (await N())[402] === undefined && (await J())[402][4] === 1, '메모를 지우면 직원 방에서 빠지고, 건너뛰었던 하비스 기록을 그때 처리(흰색 = 완료)', [l[402], (await N())[402], (await J())[402]]); ok(!p.errs.length, '오류 없음', p.errs);
  console.log('③ 서버 쪽 계산(지금은 안 씀)도 같게'); const S = X.step({ now, r, xw: seed['exitw/' + TODAY].rooms, late: {}, seen: { 401: { at: now - 6e4, t: now - 6e4, nm: '가람', n: 0 } } }); ok(!S.ch[401] && !S.nt[401] && S.mark[401].ap === 'duty' && S.ch[403], 'exitsrv');
  console.log('④ 메이드 휴대폰'); const R = (room, o) => Object.assign({ room: String(room), tags: [], note: '', due: '', after: '', memo: '' }, o), plan = [R(401, { tags: ['VIP', '14시까지', '당직'], note: '14시까지 우선 정비 · 퇴실 유무 문의 요망', due: '14:00', memo: '당직' }), R(402, { memo: 'h/u 사용', tags: ['주의'], note: '악취 담배' }), R(403), R(501, { tags: ['VIP'], note: '14시까지 우선 정비', due: '14:00' })];
  const demo = fs.readFileSync(path.join(ROOT.rm, 'demo/store.js'), 'utf8');   // rm 체험 저장소에 ②의 결과를 넣음
  const maid = async (name, late, xwn, w) => { const fk = OUT + '/_store.js', m = { 'meta/keys': { from: '2026-12-01', on: false }, ['days/' + TODAY + '/plans/체험 메이드']: { rooms: plan }, ['meta/late_' + TODAY]: { date: TODAY, rooms: late }, ['meta/xwn_' + TODAY]: { date: TODAY, rooms: xwn } };
    fs.writeFileSync(fk, demo.replace(/  return s;\n\}/, '  Object.assign(s, ' + JSON.stringify(m) + ');\n  return s;\n}')); const q = await page(b, 'rm/app/', {}, { width: w || 390, height: 844 }, fk); await q.waitForSelector('[data-room]', { timeout: 15000 }); await sleep(1500);
    await q.evaluate(() => document.querySelectorAll('#sheet').forEach(x => { x.innerHTML = ''; })); await q.screenshot({ path: OUT + '/메이드_' + name + '.png', fullPage: true }); fs.unlinkSync(fk); return q; };
  let q = await maid('확인전', phone0[0], phone0[1]); const card = async k => (await q.innerText('[data-room="' + k + '"]')).replace(/\s+/g, ' '); let t = await card(401);
  ok(/들어가지 마세요/.test(t) && !/퇴실|VIP|문의|우선/.test(t), '401 카드: 「들어가지 마세요」 하나만', t); ok(/들어가지 마세요/.test(await card(402)) && /하우스유즈/.test(await card(402)), '402 하우스유즈도'); ok(/09:10 퇴실/.test(await card(403)), '403 일반 퇴실 카드 그대로');
  ok(!/늦은 퇴실/.test(await q.innerText('#main')) && /401호, 402호 직원 투숙 중/.test(await q.innerText('.dutyb')), '위 붉은 띠', await q.innerText('.dutyb')); await q.click('[data-room="401"]'); await sleep(300); ok(!(await q.locator('[data-act="allok"]').count()), '눌러도 완료 단추가 바로 안 나옴'); await q.screenshot({ path: OUT + '/메이드_눌렀을때.png' }); await q.click('[data-act="dutyok"]'); ok(await q.locator('[data-act="allok"]').count() === 1, '사무실 확인받음 → 완료 단추'); ok(!q.errs.length, '오류 없음', q.errs); await q.context().close();
  q = await maid('확인뒤', phone1[0], phone1[1]); t = await card(401); ok(/퇴실 확인/.test(t) && /정비 가능/.test(t) && /VIP/.test(t) && !/문의|들어가지/.test(t), '401 풀림: 「퇴실 확인, 정비 가능」 + 원래 표시', t); ok(/401호 정비 가능/.test(await q.innerText('.xwnb')), '정비 가능 띠'); await q.context().close();
  q = await maid('소식없음', {}, { 401: { hm: '09:10', at: now } }); ok(/들어가지 마세요/.test(await card(401)) && !/401호 퇴실/.test(await q.innerText('#main')), '정비보고서 소식이 없어도 표시만으로 막음'); await q.context().close();
  q = await maid('확인전_360', phone0[0], phone0[1], 360); ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '360px 넘침 없음');
  await b.close(); console.log('\n' + pass + ' 통과 · ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
