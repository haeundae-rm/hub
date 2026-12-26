// 👤 정비자를 바꾸면 기존 정비자 이름이 메모에 남는지 (2026-12-26 소장님)   node test/prev_maid_run.js [사진 폴더]   — 이름은 모두 가명
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: process.env.HUB || path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/', OUT = process.argv[2] || '/tmp/prev_maid'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const SET = { 1512: ['1', '가람', '', ''], 1511: ['1', '가람', 'VIP', ''], 1510: ['1', '가람', 'VIP', '악취(담배)'], 1509: ['1', '', '', ''], 1508: ['1', '가람', '키 반납 확인', ''], 1507: ['1', '나래', '가람', ''],
  1506: ['1', '가람', '', ''], 1505: ['1', '가람', '', ''], 1504: ['1', '가람', '', ''], 2901: ['1', '가람, 나래', '', ''] };
const seed = sent => ({ ['jbr/' + TODAY]: { date: TODAY, src: 'app', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => { const v = SET[r]; return [r, v ? [...v, 0, 0] : ['1', '', '', '', 0, 0]]; })), xl: {},
  cards: ['가람', '나래', '다솜'].map(n => ({ n, u: '10' })), groups: [], roster: ['가람', '나래', '다솜'], asg: Object.assign({ at: Date.now() - 9e6, put: {} }, sent ? { sentAt: Date.now() - 8e6 } : {}) } });
async function open(b, w, sent) {
  const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; window.__hubFast = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, seed(sent));
  await ctx.route('**/*', async route => {
    const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.m?js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.css$/.test(file) ? 'text/css' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e)));
  await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 9000 }); await sleep(500);
  p.cell = r => p.locator('.c[data-i="' + ROOMS.indexOf(String(r)) + '"]');
  p.put = async (r, n) => { await p.cell(r).click(); await sleep(120); await p.fill('#cmd', n); await p.press('#cmd', 'Enter'); await sleep(250); };
  p.look = r => p.cell(r).evaluate(c => [c.querySelector('.nm').textContent.trim(), ...[...c.querySelectorAll('.mm span')].map(s => s.textContent.trim())].join('|'));
  return p;
}
(async () => {
  const b = await chromium.launch();
  let p = await open(b, 1440, true);
  const t = async (r, n, want, l) => { await p.put(r, n); const g = await p.look(r); ok(g === want, l + ' (' + g.replace(/\n/g, '⏎') + ')'); };
  await t(1512, '나래', '나래|가람', '가람 → 나래: 메모에 가람');
  await p.keyboard.press('Control+z'); await sleep(250); ok(await p.look(1512) === '가람', 'Ctrl+Z = 이름 · 메모 같이 되돌림');
  await t(1512, '나래', '나래|가람', '다시 바꿈');
  await t(1512, '다솜', '다솜|가람', '한 번 더 바꿔도 맨 처음 정비자만');
  await t(1512, '가람', '가람', '원래 분으로 되돌리면 메모에서 빠짐');
  await t(1511, '나래', '나래|VIP|가람', '단추 메모 있는 방: 둘째 칸에');
  await t(1511, '가람', '가람|VIP', '되돌리면 VIP 만 남음');
  await t(1510, '나래', '나래|VIP|악취(담배)|가람', '메모 두 칸이 다 찬 방: 아래 줄에 (다른 메모 그대로)');
  await t(1510, '가람', '가람|VIP|악취(담배)', '되돌리면 두 메모 그대로');
  await t(1508, '나래', '나래|키 반납 확인|가람', '직접 쓴 메모 그대로');
  await t(1509, '나래', '나래', '빈 방 첫 배정은 메모 없음');
  await t(1506, '가람', '가람', '같은 분을 다시 넣으면 메모 없음');
  await t(1507, '다솜', '다솜|가람', '이미 직접 적어 둔 이름은 그대로 (겹쳐 안 적음)');
  await t(2901, '가람, 다솜', '가람다솜|나래', '2901 여러 명: 빠진 분만');
  await p.cell(1505).click(); await p.cell(1504).click({ modifiers: ['Control'] }); await sleep(150); await p.fill('#cmd', '나래'); await p.press('#cmd', 'Enter'); await sleep(300);
  ok(/가람/.test(await p.look(1504)) && await p.look(1504) === '나래|가람' && await p.look(1505) === '나래|가람', '여러 방 한꺼번에: 방마다 남음 (' + await p.look(1505) + ' / ' + await p.look(1504) + ')');
  const sv = await p.evaluate(async d => (await (await import('/rm/app/store.js')).get('jbr/' + d)).r, TODAY).catch(e => String(e));
  ok(JSON.stringify(sv[1504]) === JSON.stringify(['1', '나래', '가람', '', 0, 0]), '저장된 값도 같음 ' + JSON.stringify(sv[1504]));
  ok(!p.errs.length, '오류 없음 ' + (p.errs[0] || '')); await p.context().close();
  p = await open(b, 1440, false); await t(1512, '나래', '나래', '휴대폰으로 보내기 전 초안: 메모 안 남김'); await p.context().close();
  for (const W of [1000, 1093, 1288, 1440]) { p = await open(b, W, true); await p.put(1512, '나래'); await p.put(1510, '나래'); await p.cell(1512).click(); await sleep(300);
    await p.cell(1512).evaluate(c => c.scrollIntoView({ block: 'center', inline: 'center' })); await sleep(200); const q = await p.cell(1512).boundingBox();
    const over = await p.cell(1512).evaluate(c => c.scrollHeight > c.clientHeight + 1);
    await p.screenshot({ path: OUT + '/prev_' + W + '.png', clip: { x: 0, y: Math.max(0, q.y - 170), width: W, height: 380 } }); ok(!p.errs.length && !over, W + 'px 오류 · 넘침 없음'); await p.context().close(); }
  await b.close(); console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
