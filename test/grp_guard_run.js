// 🛡 단체 저장 뒤 Backspace → 단체 방 전체 배정 취소 막기 시험 (2026-12-03) — node test/grp_guard_run.js
//   가명 · 만든 자료. 12/3 실제: 단체 시간 저장 뒤 Backspace 두 번에 30실 이름 · 완료 ✓ 가 지워져 메이드 카드 −5
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.env.OUT || '/tmp/grp_guard_shots'; fs.mkdirSync(OUT, { recursive: true });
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
  const doc = () => p.evaluate(d => JSON.parse(JSON.stringify(window.__seed['jbr/' + d])), TODAY);
  const W = process.env.W || 1288;
  const names = async ks => { const d = await doc(); return ks.map(k => d.r[k][1] + (d.r[k][4] ? '✓' : '')).join(','); };
  const G = ['1201', '1202', '1203', '1204', '1205', '1206'];
  const before = await names(G), cardsB = await p.$$eval('.cards .card', x => x.map(e => e.innerText.replace(/\s+/g, ' ')).join(' | '));

  console.log('① 단체 시간 저장 → 단체 방이 골라진 채 Backspace · 숫자 · Delete · Space (12/3 실제 상황)');
  await p.click('[data-drawer="grp"]'); await sleep(200);
  await p.click('.gedb[data-gk="0"]'); await sleep(200);
  await p.fill('#gtime', '16시'); await p.click('[data-gsave]'); await sleep(250);
  ok((await doc()).groups[0].time === '16시', '단체 시간 저장됨');
  ok(await p.$$eval('.c.sel', x => x.length) === 6, '저장 뒤 단체 6실이 격자에서 골라져 보임 (그대로)');
  for (const k of ['Backspace', 'Backspace', '1', 'Delete', ' ', '5', '7']) { await p.keyboard.press(k); await sleep(120); }
  ok(await names(G) === before, '이름 · 완료 그대로: ' + await names(G));
  ok((await doc()).r['1201'][0] === '3' && (await doc()).r['1201'][5] === 0, '상태 · 연박도 그대로');
  const tt = await p.innerText('#toast'); ok(/단체 방 6실이 골라진 상태/.test(tt), '알림: ' + tt);
  await p.screenshot({ path: OUT + '/1_단체저장뒤_백스페이스_' + W + '.png' });
  const cardsA = await p.$$eval('.cards .card', x => x.map(e => e.innerText.replace(/\s+/g, ' ')).join(' | '));
  ok(cardsA === cardsB, '메이드 카드 유닛 그대로');

  console.log('② 단체 줄을 눌러 고치기 창을 연 채로 (입력 칸 밖) Backspace');
  await p.click('.gedb[data-gk="1"]'); await sleep(200); await p.click('.glist h3'); await p.keyboard.press('Backspace'); await sleep(120);
  ok(await names(['901', '902']) === '가람,나래', '901 · 902 이름 그대로: ' + await names(['901', '902']));
  await p.click('#gtime'); await p.keyboard.press('End'); await p.keyboard.press('Backspace'); await sleep(80);
  ok(await p.inputValue('#gtime') === '16', '시간 칸 안 Backspace 는 글자만 지움');
  await p.click('[data-gcancel]'); await sleep(100);

  console.log('③ 격자에서 직접 누른 방 하나 → Backspace 는 예전처럼 바로');
  const c = i => p.locator('.c[data-i="' + i + '"]');
  const ix = k => p.evaluate(k => [...document.querySelectorAll('.c[data-i]')].find(e => e.querySelector('.no').textContent.startsWith(k)).dataset.i, k);
  await c(await ix('1201')).click(); await sleep(100); await p.keyboard.press('Backspace'); await sleep(200);
  ok(await names(['1201']) === '', '1201 배정 취소 (묻지 않음)');
  ok(!(await p.$('#ask.on')), '확인 창 없음');

  console.log('④ 완료 ✓ 방 → 한 번 더 묻기');
  await c(await ix('1203')).click(); await sleep(100); await p.keyboard.press('Backspace'); await sleep(200);
  ok(!!(await p.$('#ask.on')) && /완료 ✓ 1실/.test(await p.innerText('#ask')), '확인 창: ' + (await p.innerText('#ask').catch(() => '')).replace(/\n/g, ' '));
  await p.keyboard.press('Backspace'); await sleep(100); ok(await names(['1203']) !== '', '창에서 Backspace 또 눌러도 안 지워짐');
  await p.keyboard.press('Escape'); await sleep(150); ok(await names(['1203']) === before.split(',')[2], 'Esc → 그대로 ' + await names(['1203']));

  console.log('⑤ 끌어서 5실 이상 → 묻기 → Enter 로 취소');
  await c(await ix('1202')).hover(); await p.mouse.down(); await c(await ix('1206')).hover(); await p.mouse.up(); await sleep(150);
  await p.keyboard.press('Backspace'); await sleep(200);
  ok(!!(await p.$('#ask.on')), '5실 선택 → 확인 창');
  await p.screenshot({ path: OUT + '/2_확인창_' + W + '.png' });
  await p.keyboard.press('Enter'); await sleep(250);
  ok(await names(['1202', '1203', '1204', '1205', '1206']) === ',,,,', 'Enter → 5실 취소');
  await p.keyboard.press('Control+z'); await sleep(250);
  ok(await names(['1202', '1203', '1204', '1205', '1206']) === before.split(',').slice(1).join(','), 'Ctrl+Z 로 되돌림');
  ok(!errs.length, '화면 오류 없음 ' + errs.join(' | '));
  console.log(`\n${pass} 통과 / ${fail} 실패`); await b.close(); process.exit(fail ? 1 : 0);
})();
