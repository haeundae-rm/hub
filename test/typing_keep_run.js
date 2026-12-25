// ✍ 쓰는 중 지키기 시험 (12/25 소장님: 단체 고치는 중에 자동 퇴실 · 완료가 들어오면 쓰던 글이 처음으로 돌아감) — node test/typing_keep_run.js
//   가명 · 만든 자료. 다른 PC · 판독이 정비보고서를 바꾼 것처럼 저장소를 직접 바꾸고(window.__fsFire) 쓰던 칸이 그대로인지 봄
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: process.env.HUB || path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/', W = +(process.env.W || 1288);
const OUT = process.env.OUT || '/tmp/typing_shots'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['가람', '나래', '다솜', '라온', '마루', '바다'];
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const r = {}; ROOMS.forEach((rm, i) => { r[rm] = ['4', i % 3 ? NAMES[i % 6] : '', '', '', 0, 0]; });
const SEED = { 'meta/rsync': { on: true, at: Date.now() - 60000 },
  ['meta/prio_' + TODAY]: { date: TODAY, list: [{ name: '우선', rooms: ['1001', '1002'], until: '16:00', rank: 1 }] },
  ['jbr/' + TODAY]: { date: TODAY, src: 'app', file: '', rooms: ROOMS, r, xl: {}, cards: NAMES.map(n => ({ n, u: '9', in: false })),
    groups: [{ name: '시험은행', time: '15시', rooms: '1201,1202,1203,1204' }, { name: '다른단체', time: '16시', rooms: '901,902' }], roster: NAMES, at: Date.now() - 3600e3, by: '시험' } };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: W, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; }, SEED);
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p), errs = [];
  p.on('pageerror', e => errs.push(String(e.stack || e))); p.on('dialog', x => x.accept());
  await p.goto(BASE + 'hub/jbr/');
  await p.waitForSelector('[data-jlogin]'); await p.click('[data-jwho="0"]'); await p.fill('#jpw', 'pw'); await p.click('[data-jlogin]');
  await p.waitForSelector('.c[data-i]', { timeout: 8000 });
  let nth = 40;   // 다른 곳에서 방 하나가 완료됨 → 이 화면도 다시 그려짐
  const other = async (wait = 150) => { const room = ROOMS[nth++]; await p.evaluate(([d, k]) => { window.__seed['jbr/' + d].r[k][5] = 1; window.__seed['jbr/' + d].r[k][0] = '1'; window.__seed['jbr/' + d].at = Date.now(); window.__fsFire(); }, [TODAY, room]); await sleep(wait); return room; };
  const shown = room => p.evaluate(i => document.querySelector('.c[data-i="' + i + '"]').outerHTML, ROOMS.indexOf(room));
  const at = () => p.evaluate(() => { const a = document.activeElement; return { id: a.id, s: a.selectionStart, t: a.selectionEnd }; });
  const G = () => p.evaluate(() => ['gname', 'gtime', 'grooms'].map(i => document.getElementById(i).value).join('|'));

  console.log('① 단체 고치기 — 쓰는 중에 완료 · 퇴실이 들어와도 그대로');
  await p.click('[data-drawer="grp"]'); await p.click('.gedb[data-gk="0"]');
  await p.fill('#gname', '시험은행 본점'); await p.fill('#gtime', '17시 30분'); await p.fill('#grooms', '1201-1210\n명단 두 번째 줄');
  await p.evaluate(() => { const t = document.getElementById('grooms'); t.focus(); t.setSelectionRange(3, 7); });
  const was = await shown(ROOMS[nth]); let room = await other();
  ok(await G() === '시험은행 본점|17시 30분|1201-1210\n명단 두 번째 줄', '세 칸 모두 쓰던 글 그대로: ' + JSON.stringify(await G()));
  let a = await at(); ok(a.id === 'grooms' && a.s === 3 && a.t === 7, '커서 · 고른 글자 그대로 ' + JSON.stringify(a));
  ok(await shown(room) !== was, '그동안 격자는 새 값으로 바뀜 (' + room + '호)');
  for (let i = 0; i < 5; i++) { await p.keyboard.press('End'); await p.keyboard.type(String(i)); await other(60); }
  ok(/01234/.test((await G())), '치는 사이사이 다섯 번 들어와도 이어서 써짐');
  await p.evaluate(() => { document.activeElement.blur(); }); await other();
  ok(/^시험은행 본점\|17시 30분\|/.test(await G()), '칸 밖을 누른 뒤에도 그대로');
  { const bx = await p.$('.gf'); await bx.scrollIntoViewIfNeeded(); await p.screenshot({ path: OUT + '/단체_' + W + '.png' }); }

  console.log('② 한글 조합 중 · 격자에서 방 고르기 · 저장');
  await p.fill('#gname', ''); await p.focus('#gname');
  await cdp.send('Input.imeSetComposition', { text: '하', selectionStart: 1, selectionEnd: 1 }); await other(100);
  await cdp.send('Input.imeSetComposition', { text: '한', selectionStart: 1, selectionEnd: 1 }); await cdp.send('Input.insertText', { text: '한' }); await sleep(350);
  await cdp.send('Input.imeSetComposition', { text: '빛', selectionStart: 1, selectionEnd: 1 }); const was2 = await shown(ROOMS[nth]); room = await other(100); await cdp.send('Input.insertText', { text: '빛' }); await sleep(350);
  ok(await p.inputValue('#gname') === '한빛', '조합이 안 깨짐: ' + await p.inputValue('#gname'));
  ok(await shown(room) !== was2, '조합이 끝나면 미룬 갱신이 들어옴');
  await p.fill('#grooms', '1201-1203'); await p.evaluate(() => document.querySelector('.c[data-i="0"]').scrollIntoView({ block: 'center' })); await p.click('.c[data-i="0"]'); await sleep(100);
  ok(/^한빛\|17시 30분\|1201-1203$/.test(await G()), '격자에서 방을 눌러도 쓰던 글 그대로');
  await p.click('[data-gsave]'); await sleep(250);
  const g = await p.evaluate(d => window.__seed['jbr/' + d].groups[0], TODAY);
  ok(g.name === '한빛' && g.time === '17시 30분' && g.rooms === '1201,1202,1203', '저장: ' + JSON.stringify(g)); await other();
  ok(!(await p.$('#gname')), '저장 뒤엔 창이 닫힌 채');
  await p.click('.gedb[data-gk="1"]'); ok(await G() === '다른단체|16시|901-902' || /^다른단체\|16시\|901/.test(await G()), '다른 단체를 열면 그 단체 값'); await p.click('[data-gcancel]');

  console.log('③ 우선정비 시간 칸 — 쓰는 중 유지 · Enter 로 저장');
  await p.keyboard.press('Escape'); await p.evaluate(() => { const b = document.createElement('button'); b.dataset.drawer = 'prio'; document.body.appendChild(b); b.click(); b.remove(); }); await p.waitForSelector('[data-ptime="0"]');
  await p.click('[data-ptime="0"]', { clickCount: 3 }); await p.keyboard.type('17:3'); await other();
  ok(await p.inputValue('[data-ptime="0"]') === '17:3', '쓰던 시간 그대로');
  const pr = () => p.evaluate(d => window.__seed['meta/prio_' + d].list[0].until, TODAY);
  ok(await pr() === '16:00', '덜 쓴 시간이 먼저 저장되지 않음');
  await p.keyboard.type('0'); await other(); ok(await pr() === '16:00', '다 쓴 시간도 Enter 전에는 저장 안 됨'); await p.keyboard.press('Enter'); await sleep(250);
  ok(await pr() === '17:30' && await p.inputValue('[data-ptime="0"]') === '17:30', '저장된 시간 ' + await pr());
  await p.evaluate(d => { window.__seed['meta/prio_' + d].list[0].until = '18:00'; window.__fsFire(); }, TODAY); await sleep(200);
  ok(await p.inputValue('[data-ptime="0"]') === '18:00', '다른 PC 가 바꾼 시간은 새 값으로');

  console.log('④ 메모 · 인원 추가 · 도착 예정');
  await p.evaluate(() => document.querySelector('.c[data-i="5"]').scrollIntoView({ block: 'center' })); await p.click('.c[data-i="5"]'); await p.click('#fmemo'); await p.keyboard.type('쓰던 메모'); await p.keyboard.press('Home'); await other();
  a = await at(); ok(await p.inputValue('#fmemo') === '쓰던 메모' && a.id === 'fmemo' && a.s === 0, '메모 글 · 커서 그대로');
  await p.evaluate(() => document.activeElement.blur()); await other(); ok(await p.inputValue('#fmemo') === '쓰던 메모', '메모 칸 밖을 눌러도 그대로');
  if (await p.$('[data-pplo]')) { await p.click('[data-pplo]'); await p.fill('#pplname', '하늘'); await p.fill('#pplu', '7'); await other(); ok(await p.inputValue('#pplname') === '하늘' && await p.inputValue('#pplu') === '7', '인원 추가 이름 · 유닛 그대로'); await p.click('[data-pplo]'); } else ok(false, '인원 단추 없음');
  await p.click('.cards .arb'); await sleep(200); const ar = await p.$('.arrb [data-arr]'); if (ar) { await ar.click(); await p.fill('#arrpaste', '아직 덜 쓴 줄'); await other(); ok(await p.inputValue('#arrpaste') === '아직 덜 쓴 줄', '도착 예정 붙여 넣기 칸 그대로');
    const c = await p.$('[data-arrt]'); await c.fill('123'); await p.keyboard.press('ArrowLeft'); await other(); a = await at(); ok(a.s === 2, '도착 예정 숫자 칸 커서 그대로'); await p.click('[data-arrx]'); } else ok(false, '도착 예정 단추 없음');

  console.log('⑤ 결산 — 고르는 목록이 안 닫힘 · 고른 뒤 갱신');
  await p.click('[data-t="close"]'); await sleep(200); const aw = await p.$('[data-ctab="award"]'); if (aw) { await aw.click(); await sleep(150); const add = await p.$('[data-awadd]'); if (add) { await add.click(); await sleep(150); } }
  const sel = await p.$('#main select'), inp = await p.$('#main input[data-aw]');
  if (inp) { const k = await inp.getAttribute('data-aw'); const q = '[data-aw="' + k + '"]'; await p.click(q); await p.keyboard.press('Control+A'); await p.keyboard.type('쓰는중'); await other(); ok(await p.inputValue(q) === '쓰는중', '시상 칸 쓰던 글 그대로'); } else console.log('  · 시상 칸 없음 (건너뜀)');
  if (sel) { await p.evaluate(() => document.activeElement.blur()); await sleep(300); await p.focus('#main select'); await p.evaluate(() => { const s = document.querySelector('#main select'); s.__mark = 1; s.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); await other(400); ok(await p.evaluate(() => !!document.querySelector('#main select').__mark), '목록 고르는 동안은 안 다시 그림');
    await p.evaluate(() => document.activeElement.blur()); await sleep(350); ok(await p.evaluate(() => !document.querySelector('#main select').__mark), '놓으면 바로 갱신'); } else console.log('  · 고르는 칸 없음 (건너뜀)');
  console.log('⑥ 유니에스 일일업무보고 — 쓰는 중 유지');
  await p.goto(BASE + 'hub/jbr/?view=unies'); await p.waitForSelector('[data-un="edit"]', { timeout: 8000 }); await p.click('[data-un="edit"]'); await sleep(200);
  { const q = '#unPaper textarea[data-k]'; await p.click(q); await p.keyboard.type('첫 줄'); await p.keyboard.press('Enter'); await p.keyboard.type('둘째'); await p.keyboard.press('ArrowLeft'); await other(300);
    ok(await p.inputValue(q) === '첫 줄\n둘째' && await p.evaluate(() => document.activeElement.selectionStart) === 5, '글 · 커서 그대로 ' + JSON.stringify(await p.inputValue(q)));
    await p.keyboard.press('End'); await cdp.send('Input.imeSetComposition', { text: '하', selectionStart: 1, selectionEnd: 1 }); await other(100); await cdp.send('Input.insertText', { text: '한' }); await sleep(300);
    ok(await p.inputValue(q) === '첫 줄\n둘째한', '한글 조합 안 깨짐'); }
  ok(!errs.length, '화면 오류 없음 ' + errs.join(' | '));
  console.log(`\n${pass} 통과 / ${fail} 실패`); await b.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
