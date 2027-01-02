// 🛬 도착 대비 × 하비스 정비현황 자동 (2026-12-20 소장님) — node test/arrive_jh_run.js (가명)
//   판독 PC 가 exitw/{날}.jh = { at, s, ok } 를 쓰면 사람이 안 넣어도 그 숫자로 부족 계산 · 사람이 더 나중에 넣으면 사람 것 · 15분 넘으면 (오래됨)
//   ① 빈 띠 → 「도착 예정 넣기」 → 한 줄 붙여 넣기 → 저장 → 타입별 부족 수 (큰 순) ② 방 완료하면 바로 줄어듦 ③ 치는 중 다시 그려져도 안 지워짐 ④ 4가지 폭 + 휴대폰 사진
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.env.OUT || '/tmp';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const NM = ['가람', '나래', '다솜', '라온', '마루', '바다', '사랑', '아라'];
// 4~13층: FAQ(1~4호) 30 공실 + 10 완료 = 40 · FOR(12~17호) 44 완료 + 16 남음 · HTL(5~11호) 공실 70 / 나머지 층 = 4(퇴실 예정)
const r = {}; let fq = 0, fo = 0;
ROOMS.forEach(x => { const f = +x.slice(0, -2), s = +x.slice(-2), nm = NM[(f + s) % 8];
  if (f > 13) { r[x] = ['4', nm, '', '', 0, 0]; return; }
  if (s <= 4) r[x] = fq++ < 30 ? ['', '', '', '', 0, 0] : ['1', nm, '', '', 1, 0];
  else if (s >= 12) r[x] = fo++ < 44 ? ['1', nm, '', '', 1, 0] : ['4', nm, '', '', 0, 0];
  else r[x] = ['', '', '', '', 0, 0]; });
r['1501'] = ['2', '가람', '', '', 0, 1]; r['1502'] = ['', '', '', '', 0, 1];   // 재실 · 연박 = 손님 있음
ROOMS.forEach(x => { if (+x.slice(0, -2) > 13) r[x] = ['4', '', '', '', 0, 0]; });   // 12/20: 위층은 배정 없음 → 오늘 배정 = 아래층 FOR 16실만
const SEED = { ['jbr/' + TODAY]: { date: TODAY, src: 'app', rooms: ROOMS, r, xl: {}, cards: NM.map(n => ({ n, u: '9' })), groups: [], roster: NM },
  ['exitw/' + TODAY]: { date: TODAY, rooms: {}, jh: { at: Date.now() - 60e3, s: 'FAK:0/0/0,FAQ:16/28/0,FAW:1/2/0,FOB:4/5/0,FOR:63/44/5,FQJ:1/4/0,HTJ:3/5/0,HTL:52/51/5,HTP:0/4/0,HTT:0/1/0,PLT:0/1/0,RY2:0/0/8,RYH:0/1/0,RYL:1/2/0', ok: true } } };
const OUTD = process.env.OUT || '/tmp/arrjh'; fs.mkdirSync(OUTD, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const open = async (W, H, mobile) => {
    const ctx = await b.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: W, height: H || 1000 } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
    await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, SEED);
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
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e)));
    await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 8000 }); await sleep(600);
    return { ctx, p };
  };
  { const { ctx, p } = await open(1440);
    console.log('① 하비스 숫자만 있을 때 (사람 입력 없음)');
    await p.click('.cards .arb'); await sleep(300);
    const chips = (await p.$$eval('.arrb .acol', L => L.map(x => x.innerText.replace(/\s+/g, ' ').trim()))).filter(x => !/(끝|-)$/.test(x)), who = await p.locator('.arrb .who').innerText();
    ok(chips.length === 2 && /FOR 19 .*더 배정 3/.test(chips[0]) && /HTL 1 .*더 배정 1/.test(chips[1]), '하비스 숫자로: FOR 63 − (공실 44 + 배정 16) = 3 · HTL 52 − 51 = 1 → ' + chips.join(' | ').replace(/\n/g, ' '));
    ok(/하비스 자동/.test(who) && /도착 예정 141실, 공실 148 \(\+늦게 오른 완료 10\), 배정 16실/.test(who), '「HH:MM 하비스 자동」 + 도착 141 · 공실 148 (+FAQ 늦게 오른 완료 10) + 배정 16 → ' + who);
    ok(/하비스/.test(await p.locator('#arrTop').getAttribute('title')), '머리줄 요약에도 「하비스」');
    await p.screenshot({ path: OUTD + '/1_하비스자동_1440.png', clip: { x: 0, y: 0, width: 1440, height: 360 } });
    for (const w of [1000, 1093, 1288]) { await p.setViewportSize({ width: w, height: 1000 }); await sleep(400); await p.screenshot({ path: OUTD + '/1_하비스자동_' + w + '.png', clip: { x: 0, y: 0, width: w, height: 380 } }); }
    await p.setViewportSize({ width: 1440, height: 1000 }); await sleep(300);
    console.log('② 하비스 숫자 본 뒤 앱에서 완료한 FOR 방 → 바로 줄어듦');
    const forTodo = ROOMS.find(x => +x.slice(0, -2) <= 13 && +x.slice(-2) >= 12 && r[x][0] === '4');
    await p.click('.c[data-i="' + ROOMS.indexOf(forTodo) + '"]'); await sleep(150); await p.keyboard.press('Space'); await sleep(500);
    ok(/FOR\s+18\s.*더 배정 3/s.test(await p.locator('.arrb .acol[data-ty=FOR]').innerText()) && /배정 16실 중 완료 1/.test(await p.locator('.arrb .who').innerText()), forTodo + ' 완료 → 부족 그대로 3 · 완료 1/16');
    console.log('③ 5분 뒤 새 숫자 (공실 늘어남) → 그 숫자로 다시 (완료 다시 안 셈)');
    await p.evaluate(d => { const x = window.__seed['exitw/' + d]; x.jh = { at: Date.now(), s: x.jh.s.replace('FOR:63/44/5', 'FOR:63/47/4'), ok: true }; window.__fsFire && window.__fsFire(); }, TODAY); await sleep(600);
    const c3x = (await p.locator('.arrb .acol').allInnerTexts()); ok(c3x.some(x => /FOR.*더 배정 1\b/s.test(x)), '새 하비스 숫자 FOR 공실 47 → 63 − (47 + 아직 안 센 배정 15) = 1 (이미 완료한 1실은 새 공실에 들어 있음)');
    console.log('④ 사람이 더 나중에 넣으면 사람 숫자 · 그다음 하비스가 새로 읽으면 다시 하비스');
    await p.click('.arrb [data-arr]'); await sleep(200);
    ok(await p.inputValue('[data-arrt="FOR"]') === '63' && await p.inputValue('[data-arrt="FOR.v"]') === '47', '✏ 입력 상자는 지금 하비스 숫자로 채워져 열림');
    await p.fill('#arrpaste', 'FOR 74 47 4'); await sleep(100); await p.click('[data-arrsave]'); await sleep(500);
    ok((await p.locator('.arrb .acol').allInnerTexts()).some(x => /FOR.*더 배정 12/s.test(x)) && !/하비스 자동/.test(await p.locator('.arrb .who').innerText()), '사람 입력 FOR 74 → 74 − (47 + 배정 15) = 12 (전산 기준)');
    await p.evaluate(d => { const x = window.__seed['exitw/' + d]; x.jh = Object.assign({}, x.jh, { at: Date.now() + 1000 }); window.__fsFire && window.__fsFire(); }, TODAY); await sleep(600);
    ok(/하비스 자동/.test(await p.locator('.arrb .who').innerText()), '하비스가 새로 읽으면 다시 하비스 숫자');
    console.log('⑤ 못 읽음(ok:false)이면 안 씀 · 15분 넘으면 (오래됨)');
    await p.evaluate(d => { const x = window.__seed['exitw/' + d]; x.jh = Object.assign({}, x.jh, { at: Date.now() + 2000, ok: false, msg: '정비현황 창이 안 보임' }); window.__fsFire && window.__fsFire(); }, TODAY); await sleep(600);
    ok(!/하비스 자동/.test(await p.locator('.arrb .who').innerText()), 'ok:false → 사람이 넣은 숫자 그대로');
    await p.evaluate(d => { const x = window.__seed['exitw/' + d]; x.jh = Object.assign({}, x.jh, { at: Date.now() - 20 * 60e3 + 3000, ok: true }); window.__seed['meta/arrive'].d[d].at = Date.now() - 30 * 60e3; window.__fsFire && window.__fsFire(); }, TODAY); await sleep(600);
    ok(/하비스 자동 \(오래됨\)/.test(await p.locator('.arrb .who').innerText()), '20분 전 숫자 → 「하비스 자동 (오래됨)」');
    await p.screenshot({ path: OUTD + '/2_오래됨_1440.png', clip: { x: 0, y: 0, width: 1440, height: 360 } });
    ok(p.errs.length === 0, '화면 오류 없음 ' + p.errs.join(' / '));
    await ctx.close(); }
  await b.close();
  console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
