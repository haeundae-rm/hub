// 📴 정비보고서 오프라인 띠 시험 (2026-12-19) — node test/offline_band_run.js
//   가명 · 만든 자료. 가짜 store 위에서: 인터넷 끊김 띠(핫스팟 단추 · 방법 창) → 대기 n건 → 복구 초록 띠 /
//   서버 문제 띠(인터넷 정상 · 핫스팟 단추 없음) / 새로고침 전 대기분 이어 받기 / 임시 보관 창 경고 / 4폭 사진
//   진짜 Firebase 로 끊고 · 창 닫고 · 복구하는 시험은 test/offline_real_run.js (에뮬레이터)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.env.OUT || '/tmp/offband_shots'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['가람', '나래', '다솜', '라온', '마루', '바다'];
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
function dayDoc(ds) { const r = {}; ROOMS.forEach((rm, i) => { const v = i % 7; r[rm] = v === 0 ? ['', '', '', '', 0, 1] : v === 1 ? ['', '', '', '', 0, 0] : [String((v % 4) + 1), NAMES[i % 6], '', '', v === 6 ? 1 : 0, 0]; }); return { date: ds, src: 'app', rooms: ROOMS, r, xl: {}, cards: NAMES.map(n => ({ n, u: '9', in: false })), groups: [], roster: NAMES, at: Date.now() - 3600e3, by: '시험' }; }
const SEED = { 'meta/rsync': { on: true, at: Date.now() - 60000 }, ['jbr/' + TODAY]: dayDoc(TODAY) };
let net = true;   // 깃허브(version.json)가 열리나 = 인터넷 정상
async function open(browser, opt = {}) {
  const ctx = opt.ctx || await browser.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: opt.w || 1440, height: 900 } });
  if (!opt.ctx) {
    await ctx.addInitScript(([s, k]) => { window.__seed = s; window.__live = 1; if (k === false) window.__keepOn = false; }, [SEED, opt.keep]);
    await ctx.route('**/*', async route => {
      const u = route.request().url();
      if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      if (/version\.json\?probe=/.test(u)) return net ? route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }) : route.abort('internetdisconnected');
      const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
      if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
      const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json';
      return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
    });
  }
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e)));
  p.on('dialog', x => x.accept());
  await p.goto(BASE + 'hub/jbr/');
  await p.waitForSelector('[data-jlogin],.c[data-i]', { timeout: 8000 });
  if (await p.$('[data-jlogin]')) { await p.click('[data-jwho="0"]'); await p.fill('#jpw', 'pw'); await p.click('[data-jlogin]'); }
  await p.waitForSelector('.c[data-i]', { timeout: 8000 }).catch(e => { console.log('ERRS', p.errs, p.url()); throw e; });
  return p;
}
const band = p => p.evaluate(() => { const b = document.getElementById('offBand'); return b && !b.hidden ? { cls: b.className, t: b.innerText } : null; });
let kk = 0;
async function editOne(p) {   // 아무 방 하나 상태 바꾸기
  const i = await p.evaluate(() => { const c = [...document.querySelectorAll('.c[data-i]')].find(x => /1203/.test(x.innerText)); return c ? c.dataset.i : null; });
  await p.click('.c[data-i="' + i + '"]'); await sleep(80); await p.keyboard.press(['2', '3'][kk++ % 2]); await sleep(200);
}
(async () => {
  const b = await chromium.launch();
  console.log('① 평소: 띠 없음');
  let p = await open(b);
  ok(!(await band(p)), '연결 정상이면 띠 안 보임');
  console.log('② 인터넷 끊김 → 띠 + 핫스팟 단추');
  await p.evaluate(() => { window.__hold = new Promise(r => { window.__release = r; }); });
  net = false; await p.context().setOffline(true); await sleep(300);
  await editOne(p); await sleep(3500);
  let bd = await band(p);
  ok(bd && bd.cls === 'net' && /인터넷이 끊겼어요/.test(bd.t), '「인터넷이 끊겼어요」 노란 띠');
  ok(bd && /입력 1건이 이 PC에 보관 중/.test(bd.t), '대기 1건 표시');
  ok(bd && /핫스팟/.test(bd.t), '핫스팟 단추');
  ok(bd && /닫거나 새로고침해도 보관분은 남아요/.test(bd.t), 'PC 보관 창 안내');
  for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await sleep(250); await p.screenshot({ path: OUT + '/1_인터넷끊김_' + w + '.png', clip: { x: 0, y: 0, width: w, height: 260 } }); }
  const h = await p.evaluate(() => { const b = document.getElementById('offBand'), hr = document.querySelector('.hrow'); return [b.getBoundingClientRect().width, hr.getBoundingClientRect().width, document.documentElement.scrollWidth, innerWidth]; });
  ok(h[2] <= h[3], '1440: 가로 넘침 없음');
  await p.setViewportSize({ width: 1000, height: 900 }); await sleep(200);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '1000: 가로 넘침 없음');
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.click('[data-hotspot]'); await sleep(200);
  ok(!!(await p.$('#hsDlg')) && /갤럭시/.test(await p.innerText('#hsDlg')) && /아이폰/.test(await p.innerText('#hsDlg')) && /USB 테더링/.test(await p.innerText('#hsDlg')), '방법 보기 창 (갤럭시 · 아이폰 · 선 연결)');
  await p.screenshot({ path: OUT + '/2_핫스팟_방법.png' });
  await p.setViewportSize({ width: 1000, height: 900 }); await sleep(200); await p.screenshot({ path: OUT + '/2_핫스팟_방법_1000.png' }); await p.setViewportSize({ width: 1440, height: 900 });
  await p.keyboard.press('Escape'); await sleep(100); ok(!(await p.$('#hsDlg')), 'Esc 로 닫힘');
  console.log('③ 복구 → 초록 띠');
  net = true; await p.context().setOffline(false); await p.evaluate(() => { window.__release(); window.__hold = null; }); await sleep(3500);
  bd = await band(p);
  ok(bd && bd.cls === 'ok' && /다시 연결됐어요/.test(bd.t) && /1건/.test(bd.t), '「다시 연결됐어요 · 1건 올라감」 초록 띠 ' + JSON.stringify(bd));
  await p.screenshot({ path: OUT + '/3_복구.png', clip: { x: 0, y: 0, width: 1440, height: 220 } });
  await p.click('[data-offx]'); await sleep(100); ok(!(await band(p)), '✕ 로 닫힘');
  console.log('④ 서버(구글) 문제: 인터넷 정상, 저장이 15초 넘게 안 감');
  await p.evaluate(() => { window.__hold = new Promise(r => { window.__release = r; }); });
  await editOne(p); await sleep(16500);
  bd = await band(p);
  ok(bd && bd.cls === 'srv' && /서버\(구글\)와 연결이 안 돼요/.test(bd.t) && /인터넷은 정상/.test(bd.t), '「서버와 연결이 안 돼요 · 인터넷은 정상」 빨간 띠');
  ok(bd && !/방법 보기/.test(bd.t) && /결산 확정은 복구 뒤에/.test(bd.t), '핫스팟 단추 없음 · 결산 확정은 복구 뒤');
  await p.screenshot({ path: OUT + '/4_서버문제.png', clip: { x: 0, y: 0, width: 1440, height: 240 } });
  console.log('⑤ 창 닫았다 다시 열기 (대기 남은 채) → 「지난번 보관분 올리는 중」 → 올라감');
  const ctx = p.context(); await p.close();
  await ctx.addInitScript(() => { window.__hold = new Promise(r => { window.__release = r; }); });
  p = await open(b, { ctx }); await sleep(500);
  bd = await band(p);
  ok(bd && /1건/.test(bd.t), '다시 연 창도 대기 1건으로 셈 (' + (bd && bd.cls) + ')');
  ok(/저장 대기 1건/.test(await p.innerText('.svb').catch(() => '')), '저장 줄도 「저장 대기 1건」 (모두 저장됨 아님)');
  await p.evaluate(() => { window.__release(); window.__hold = null; }); await sleep(800);
  bd = await band(p);
  ok(bd && bd.cls === 'ok', '올라가면 초록 띠');
  ok(await p.evaluate(() => !localStorage.getItem('jbr_offpend')), '대기 숫자 지워짐');
  console.log('⑥ 임시 보관 창(같은 보관함을 먼저 연 창이 있을 때) 경고');
  const p2 = await open(b, { keep: false });
  await p2.evaluate(() => { window.__hold = new Promise(() => {}); }); await p2.context().setOffline(true); net = false;
  await editOne(p2); await sleep(3500);
  bd = await band(p2);
  ok(bd && /임시 보관/.test(bd.t), '「이 창은 임시 보관이에요」 경고');
  net = true;
  ok(!p.errs.length && !p2.errs.length, '화면 오류 없음 ' + p.errs.concat(p2.errs).join(' | ').slice(0, 200));
  console.log(`\n${pass} 통과 · ${fail} 실패 · 사진 ${OUT}`); await b.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
