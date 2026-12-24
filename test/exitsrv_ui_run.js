// ☁ 퇴실 감지 서버 처리: 정비보고서 창이 쉬고 다시 맡는지 + 허브 퇴실 감지 화면 (2026-12-24) — node test/exitsrv_ui_run.js (가명 · 시계 흉내)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/', OUT = '/tmp/exitsrv'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const D = '2026-12-24', T0 = Date.parse(D + 'T11:00:00+09:00');
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const r = {}; ROOMS.forEach((k, i) => { r[k] = ['4', ['가람', '나래', '다솜', '라온'][i % 4], '', '', 0, 0]; });
const seed = o => Object.assign({ ['jbr/' + D]: { date: D, src: 'app', rooms: ROOMS, r, xl: {}, cards: [], groups: [], roster: ['가람', '나래', '다솜', '라온'], at: T0 }, ['exitw/' + D]: { date: D, rooms: {} }, 'exitw/2026-12-23': { rooms: {} }, 'exitw/hb': { at: T0, ok: true, n: 476, ver: '0.6.1' } }, o || {});
(async () => {
  const b = await chromium.launch();
  const open = async (url, sd, vp, who) => {
    const c = await b.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul' }, vp || { viewport: { width: 1288, height: 900 } }));
    const u = [{ uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', email: 'unieshaeundae+admin@gmail.com' }, { uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', email: 'unieshaeundae+hk@gmail.com' }][who || 0];
    await c.addInitScript(([s, u]) => { window.__seed = s; window.__live = 1; window.__hubFast = 1; sessionStorage.setItem('fu', JSON.stringify(Object.assign({ anon: false }, u))); }, [sd, u]);
    await c.route('**/*', route => {
      const q = route.request().url(); if (!q.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const [app, ...x] = q.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = x.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) });
    });
    await c.clock.install({ time: T0 });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); p.on('dialog', x => { p.dlg = x.message(); x.accept(); }); await p.goto(BASE + url); await p.clock.runFor(4000); return p;
  };
  const set = (p, k, v) => p.evaluate(([k, v]) => { window.__seed[k] = Object.assign({}, window.__seed[k], v); window.__fsFire && window.__fsFire(); }, [k, v]);
  const det = (p, k) => p.evaluate(([d, k]) => { window.__seed['exitw/' + d].rooms[k] = { hm: '11:00', at: Date.now(), from: '재실' }; window.__fsFire && window.__fsFire(); }, [D, k]);
  const st = (p, k) => p.evaluate(([d, k]) => window.__seed['jbr/' + d].r[k][0], [D, k]);
  console.log('① 정비보고서 창');
  let p = await open('hub/jbr/', seed()); await p.waitForSelector('.c[data-i]', { timeout: 15000 }); await p.clock.runFor(12000);
  await det(p, '1205'); await p.clock.runFor(8000); ok(await st(p, '1205') === '1', '서버를 아직 안 올렸으면 예전 그대로 창이 처리');
  await set(p, 'meta/exit_srv', { runMode: 'shadow', t: await p.evaluate(() => Date.now()) }); await det(p, '1206'); await p.clock.runFor(8000); ok(await st(p, '1206') === '1', '계산만: 창이 처리');
  await set(p, 'meta/exit_srv', { mode: 'live' }); await det(p, '1207'); await p.clock.runFor(8000); ok(await st(p, '1207') === '1', '켰지만 서버가 아직 안 받았으면(runMode) 창이 계속');
  await set(p, 'meta/exit_srv', { runMode: 'live', t: await p.evaluate(() => Date.now()) }); await det(p, '1208'); await p.clock.runFor(60000); ok(await st(p, '1208') === '4', '실제 처리: 창은 쉼');
  const toastT = () => p.evaluate(() => window.__toasts.splice(0).join(' | ')); await p.evaluate(() => { window.__toasts = []; new MutationObserver(L => L.forEach(x => { const t = x.target.nodeType === 3 ? x.target.parentElement : x.target; if (t && /하비스|메이드 알림|늦은퇴실 퇴실/.test(t.textContent) && t.textContent.length < 200) window.__toasts.push(t.textContent); })).observe(document.body, { childList: true, subtree: true, characterData: true }); });
  const mark = (k, v) => p.evaluate(([d, k, v]) => { Object.assign(window.__seed['exitw/' + d].rooms[k], v); window.__seed['meta/exit_srv'].t = Date.now(); window.__fsFire && window.__fsFire(); }, [D, k, v]);
  await mark('1208', { ap: '1', pst: '4' }); await p.clock.runFor(4000); let tt = await toastT(); ok(/하비스 퇴실 → 1208호 「1 퇴실」/.test(tt) && !/1205|1206/.test(tt), '서버가 처리해도 같은 팝업: ' + tt.split(' | ')[0]);
  await mark('1208', { an: '1', anAt: 1 }); await p.clock.runFor(4000); tt = await toastT(); ok(/메이드 알림 → 1208호/.test(tt) && !/하비스 퇴실/.test(tt), '메이드 알림 팝업 (앞의 것은 다시 안 뜸): ' + tt.split(' | ')[0]);
  await p.clock.runFor(20000); ok(!(await toastT()), '같은 팝업이 되풀이되지 않음');
  await p.evaluate(d => { const e = window.__seed['exitw/' + d].rooms['1208']; delete e.ap; delete e.an; delete e.anAt; window.__fsFire(); }, D);
  await p.clock.runFor(185000); ok(await st(p, '1208') === '1', '서버 소식이 3분 넘게 끊기면 창이 다시 맡아 놓친 것도 처리');
  await set(p, 'meta/exit_srv', { mode: 'shadow', t: await p.evaluate(() => Date.now()) }); await det(p, '1209'); await p.clock.runFor(8000); ok(await st(p, '1209') === '1', '계산만으로 되돌리면 바로 창이 처리'); ok(!p.errs.length, '오류 없음 ' + p.errs.join()); await p.context().close();
  p = await open('hub/jbr/', seed({ 'meta/exit_srv': { mode: 'live', runMode: 'live', t: T0 }, ['exitw/' + D]: { date: D, rooms: { 1205: { hm: '10:59', at: T0 - 6e4, from: '재실' } } } })); await p.waitForSelector('.c[data-i]', { timeout: 15000 }); await p.clock.runFor(30000);
  ok(await st(p, '1205') === '4', '서버가 처리 중일 때 창을 새로 열어도 끼어들지 않음'); await p.context().close();
  console.log('② 퇴실 감지 화면');
  p = await open('hub/exitw/', seed()); ok(await p.isHidden('#srvBox'), '서버를 안 올렸으면 칸이 안 보임'); await p.context().close();
  const S = { 'meta/exit_srv': { runMode: 'shadow', t: T0 }, 'meta/exit_state': { day: D, days: { '2026-12-23': { same: 214, diff: 0, only: 3, more: 2 }, [D]: { same: 96, diff: 1, only: 0, more: 1 } }, sum: { list: [{ r: '1205', s: 'an', v: '1', w: 'done', t: T0 - 6e5, k: 'diff' }] } } };
  p = await open('hub/exitw/', seed(S)); let t = (await p.innerText('#srvBox')).replace(/\s+/g, ' ');
  ok(/계산만 하는 중/.test(t) && /12\/24 96 1 0 1 12\/23 214 0 3 2/.test(t) && /1205호 메이드 알림 10:50 \(서버 함, 창 안 함\)/.test(t), t);
  for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + 'px 안 넘침'); await p.screenshot({ path: OUT + '/' + w + '.png', fullPage: true }); }
  await p.click('[data-exm="live"]'); await p.clock.runFor(500); ok(/실제로 처리할까요/.test(p.dlg) && await p.evaluate(() => window.__seed['meta/exit_srv'].mode === 'live'), '「실제 처리」는 물어본 뒤 켜짐');
  await p.clock.runFor(4 * 60e3); ok(/서버 소식이 끊김/.test(await p.innerText('#srvBox')), '서버가 멈추면 알려 줌'); ok(!p.errs.length, '오류 없음 ' + p.errs.join()); await p.context().close();
  p = await open('hub/exitw/', seed(S), null, 1); ok(await p.isVisible('#srvBox') && !(await p.$('[data-exm]')), '하우스키퍼는 상태만 보이고 단추 없음'); await p.context().close();
  p = await open('hub/exitw/', seed(S), { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '휴대폰 안 넘침'); await p.screenshot({ path: OUT + '/phone.png', fullPage: true });
  await b.close(); console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
