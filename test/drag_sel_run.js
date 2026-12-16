// 🖱 정비보고서 드래그 선택 시험 (2026-12-16) — W=1288 node test/drag_sel_run.js
//   ① 화면 밖으로 끌면 자동 스크롤하며 범위 넓히기 ② Ctrl(Cmd) 누른 채 드래그 = 더하기. 가명 · 만든 자료
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.env.OUT || '/tmp/drag_sel_shots'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['가람', '나래', '다솜', '라온', '마루', '바다'];
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
function dayDoc(ds) {
  const r = {}; ROOMS.forEach((rm, i) => { r[rm] = [String((i % 4) + 1), i % 3 ? NAMES[i % 6] : '', '', '', 0, 0]; }); ['1201', '1202', '1203', '1204', '1205', '1206', '901', '902'].forEach((k, j) => { r[k] = ['3', NAMES[j % 6], '', '', k === '1203' ? 1 : 0, 0]; });
  return { date: ds, src: 'app', file: '', rooms: ROOMS, r, xl: {}, cards: NAMES.map(n => ({ n, u: '9', in: false })),
    groups: [{ name: '시험 은행', time: '', rooms: '1201,1202,1203,1204,1205,1206' }, { name: '다른단체', time: '16시', rooms: '901,902' }], roster: NAMES, at: Date.now() - 3600e3, by: '시험' };
}
const SEED = { 'meta/rsync': { on: true, at: Date.now() - 60000 } }; SEED['jbr/' + TODAY] = dayDoc(TODAY);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: +(process.env.W || 1288), height: 900 } });
  await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; }, SEED);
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
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('dialog', x => x.accept());
  await p.goto(BASE + 'hub/jbr/');
  await p.waitForSelector('[data-jlogin]'); await p.click('[data-jwho="0"]'); await p.fill('#jpw', 'pw'); await p.click('[data-jlogin]');
  await p.waitForSelector('.c[data-i]', { timeout: 8000 });
  const W = +(process.env.W || 1288), H = 900;
  const S = async () => (await p.$$eval('#gridbox .c.sel[data-i] .no', x => x.map(e => e.textContent.match(/\d{3,4}/)[0]))).sort();
  const box = async k => { await p.$eval('#gridbox .c[data-i="' + k + '"]', e => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(250); return p.$eval('#gridbox .c[data-i="' + k + '"]', e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }); };
  const idx = r => p.$$eval('#gridbox .c[data-i]', (x, r) => { const c = x.find(e => (e.querySelector('.no').textContent.match(/\d{3,4}/) || [])[0] === r); return c ? c.dataset.i : null; }, r);
  const at = async r => box(await idx(r));
  const pos = async r => p.$eval('#gridbox .c[data-i="' + (await idx(r)) + '"]', e => { const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; });   // 스크롤 안 함
  const scrollY = () => p.evaluate(() => { const L = document.getElementById('left'); return (L && L.scrollHeight > L.clientHeight + 1 && getComputedStyle(L).overflowY === 'auto') ? L.scrollTop : scrollY; });
  const top = () => p.evaluate(() => { const L = document.getElementById('left'); if (L && L.scrollHeight > L.clientHeight + 1 && getComputedStyle(L).overflowY === 'auto') L.scrollTop = 0; scrollTo(0, 0); });

  console.log('① 위층(31층)에서 아래로 끌어 화면 밖까지 → 자동 스크롤로 범위 넓어짐 [' + W + ']');
  await top(); await sleep(100);
  let a = await at('3103'); const y0 = await scrollY();
  await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(a.x + 5, a.y + 30, { steps: 3 });
  await p.mouse.move(a.x + 60, H + 40, { steps: 8 }); await sleep(1500);   // 창 아래 밖에서 손 멈춤
  const y1 = await scrollY(), s1 = await S();
  ok(y1 > y0 + 200, '저절로 아래로 스크롤됨: ' + y0 + ' → ' + y1);
  const floors = [...new Set(s1.map(r => r.slice(0, -2)))];
  ok(floors.length >= 8 && s1.includes('3103'), '끌면서 범위 넓어짐: ' + s1.length + '실, ' + floors.length + '개 층 (' + s1[0] + '…' + s1[s1.length - 1] + ')');
  await p.mouse.move(a.x + 60, H / 2, { steps: 4 }); await sleep(300);
  const y2 = await scrollY(); await sleep(400); ok(await scrollY() === y2, '가운데로 돌아오면 스크롤 멈춤');
  await p.mouse.up(); await sleep(150);
  ok((await S()).length > 0 && await p.$$eval('.c.sel', x => x.length) > 0, '손 떼도 고른 범위 그대로 (' + (await S()).length + '실)');

  console.log('② 아래에서 위로 끌어 화면 위 밖까지 → 위로 스크롤');
  a = await at('505'); await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(a.x, a.y - 30, { steps: 3 });
  const yu = await scrollY(); await p.mouse.move(a.x, -30, { steps: 8 }); await sleep(1500);
  ok(await scrollY() < yu - 200, '위로 스크롤됨: ' + yu + ' → ' + await scrollY());
  const s2 = await S(); ok(s2.includes('505') && s2.some(r => +r.slice(0, -2) >= 12), '위층까지 넓어짐: ' + s2.length + '실 (' + s2[0] + '…' + s2[s2.length - 1] + ')');
  await p.mouse.up(); await sleep(150);

  console.log('③ Ctrl+클릭 한 칸씩은 그대로');
  a = await at('2001'); await p.mouse.click(a.x, a.y); a = await at('1810');
  await p.keyboard.down('Control'); await p.mouse.click(a.x, a.y); a = await at('1605'); await p.mouse.click(a.x, a.y); await p.keyboard.up('Control');
  ok(JSON.stringify(await S()) === JSON.stringify(['1605', '1810', '2001']), 'Ctrl+클릭 3실: ' + await S());
  a = await at('1810'); await p.keyboard.down('Control'); await p.mouse.click(a.x, a.y); await p.keyboard.up('Control');
  ok(JSON.stringify(await S()) === JSON.stringify(['1605', '2001']), 'Ctrl+클릭 한 번 더 = 빼기: ' + await S());

  console.log('④ Ctrl 누른 채 드래그 → 고른 방에 더하기');
  await at('1305'); a = await pos('1402'); const bb = await pos('1305');
  await p.keyboard.down('Control'); await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(bb.x, bb.y, { steps: 8 }); await p.mouse.up(); await p.keyboard.up('Control'); await sleep(150);   // 위 막대가 늘어도 처음 본 자리 그대로
  let want = ['1605', '2001', '1402', '1403', '1404', '1405', '1302', '1303', '1304', '1305'].sort();
  ok(JSON.stringify(await S()) === JSON.stringify(want), 'Ctrl+드래그: 앞 2실 + 2×4 = ' + (await S()).length + '실 ' + await S());
  await p.screenshot({ path: OUT + '/2_컨트롤드래그_' + W + '.png' });
  console.log('⑤ Ctrl 드래그 하나 더 (떨어진 곳) + 끌던 중 줄이면 줄어듦');
  await at('1010'); a = await pos('1010'); let c2 = await pos('912'), c1 = await pos('1011');
  await p.keyboard.down('Control'); await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(c2.x, c2.y, { steps: 6 }); await p.mouse.move(c1.x, c1.y, { steps: 4 }); await p.mouse.up(); await p.keyboard.up('Control'); await sleep(150);
  want = want.concat(['1010', '1011']).sort();
  ok(JSON.stringify(await S()) === JSON.stringify(want), '더한 뒤 줄이기 → 1010·1011 만 더해짐, 앞 선택 그대로 (' + (await S()).length + '실)');
  console.log('⑥ Ctrl 없이 드래그하면 새로 고르기 (예전 그대로)');
  await at('802'); a = await pos('802'); c1 = await pos('703');
  await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(c1.x, c1.y, { steps: 6 }); await p.mouse.up(); await sleep(150);
  ok(JSON.stringify(await S()) === JSON.stringify(['702', '703', '802', '803']), '새 범위 4실: ' + await S());
  console.log('⑦ Shift+클릭 범위도 그대로');
  a = await at('604'); await p.keyboard.down('Shift'); await p.mouse.click(a.x, a.y); await p.keyboard.up('Shift');
  ok((await S()).length === 9 && (await S()).includes('604'), 'Shift+클릭 802→604 (3층×3칸): ' + await S());
  console.log('⑧ Ctrl 드래그로 화면 밖까지 + 자동 스크롤 (둘 함께) → 사진');
  await top(); await sleep(100);
  a = await at('3001'); await p.mouse.click(a.x, a.y);
  a = await at('2810'); await p.keyboard.down('Control'); await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(a.x + 40, a.y + 30, { steps: 3 });
  await p.mouse.move(a.x + 40, H + 30, { steps: 8 }); await sleep(900); await p.mouse.move(a.x + 40, H - 120, { steps: 3 }); await sleep(200);
  const s8 = await S(); ok(s8.includes('3001') && s8.includes('2810') && s8.length > 12, '3001 + 2810부터 아래로 넓어짐: ' + s8.length + '실');
  await p.screenshot({ path: OUT + '/1_끌어서_자동스크롤_' + W + '.png' });
  await p.mouse.up(); await p.keyboard.up('Control'); await sleep(150);
  console.log('⑨ 고른 뒤 Backspace(배정 취소) 확인 창은 예전처럼 (5실 이상)');
  await at('2201'); a = await pos('2201'); c1 = await pos('2108');
  await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(c1.x, c1.y, { steps: 5 }); await p.mouse.up(); await sleep(150);
  await p.keyboard.press('Backspace'); await sleep(200);
  ok(!!(await p.$('#ask.on')), '16실 → 확인 창 뜸'); await p.keyboard.press('Escape'); await sleep(150);
  ok(errs.length === 0, '화면 오류 없음 ' + errs.join(' | '));
  console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); await b.close(); process.exit(fail ? 1 : 0);
})();
