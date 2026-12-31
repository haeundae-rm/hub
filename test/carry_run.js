// ⏩ 미정비 이월 방 → 메이드 카드 「전날 퇴실 · 미정비 이월」 시험 (2026-12-24) — RM=../rm node test/carry_run.js  (가명)
//   정비보고서 화면이 meta/xwn_{오늘} 에 쓴 것 → 그대로 메이드 앱(rm/app)에 넣어 카드 · 소리 확인
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM ? path.resolve(process.env.RM) : path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/', OUT = '/tmp/carry_shots'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const day = t => new Date(t + 9 * 3600e3).toISOString().slice(0, 10), now = Date.now(), TODAY = day(now), YD = day(now - 864e5);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const r = {}; ROOMS.forEach(k => { r[k] = ['', '', '', '', 0, 0]; });
// 1201 이월 · 1202 이월+오늘 실제 퇴실 · 1203 이월인데 어제 다시 재실 · 1204 이월 배정 없음 · 1205 이월 완료 · 1206 퇴실(1) · 1207 이월+오늘 퇴실→다시 재실
const put = (k, st, nm, done) => { r[k] = [st, nm, '', '', done || 0, 0]; };
put('1201', '3', '가람'); put('1202', '3', '가람'); put('1203', '3', '가람'); put('1204', '3', ''); put('1205', '3', '가람', 1); put('1206', '1', '가람'); put('1207', '3', '가람');
// 12/27: 1208 어제 퇴실인데 4 그대로 · 1209 어제 퇴실인데 1 · 1210 어제 퇴실 뒤 공실(정비 끝)이라 4 여도 아님 · 1211 4 인데 어제 소식 없음
put('1208', '4', '가람'); put('1209', '1', '가람'); put('1210', '4', '가람'); put('1211', '4', '가람');
// 12/31 2215호: 1212 어제 퇴실 기록만 남았는데 지금 재실(주황) · 1213 이월(3)인데 지금 재실
put('1212', '4', '가람'); put('1213', '3', '가람');
const color = {}; ROOMS.forEach(k => { color[k] = 'g'; }); color[1212] = color[1213] = 'o';
// 1214 이월(3) · 녹색인데 전날 정비완료
put('1214', '3', '가람'); const yr = {}; ROOMS.forEach(k => { yr[k] = ['1', '나래', '', '', 0, 0]; }); yr[1214][4] = 1;
const seed = { ['jbr/' + YD]: { date: YD, src: 'app', file: '', rooms: ROOMS, r: yr, xl: {}, cards: [], groups: [], roster: [], at: now - 864e5 }, 'exitw_board/now': { at: now, day: TODAY, ver: 'test', n: ROOMS.length, s: color }, 'meta/rsync': { on: true, at: now },
  ['jbr/' + TODAY]: { date: TODAY, src: 'app', file: '', rooms: ROOMS, r, xl: {}, cards: [{ n: '가람', u: '9', in: false }], groups: [], roster: ['가람'], at: now },
  ['exitw/' + YD]: { date: YD, rooms: { 1212: { hm: '11:00', at: now - 9e7, from: '재실' }, 1208: { hm: '20:00', at: now - 7e7, from: '재실' }, 1209: { hm: '20:00', at: now - 7e7, from: '재실' }, 1210: { hm: '11:00', at: now - 9e7, from: '재실', cl: { hm: '15:00', at: now - 8e7 } }, 1201: { hm: '11:00', at: now - 9e7, from: '재실' }, 1203: { hm: '11:00', at: now - 9e7, from: '재실', rv: { hm: '20:00', at: now - 6e7, to: '재실' } } } },
  ['exitw/' + TODAY]: { date: TODAY, rooms: { 1202: { hm: '09:12', at: now - 6e5, from: '재실' }, 1207: { hm: '09:00', at: now - 9e5, from: '재실', rv: { hm: '09:01', at: now - 8e5, to: '재실' } } } } };
async function page(b, url, sd, vp, wrap) {
  const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: vp, deviceScaleFactor: 2, serviceWorkers: 'block' });
  await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; window.__hubFast = 1; }, sd);
  await ctx.route('**/*', async route => {
    const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    let file = ROOT[app] && path.join(ROOT[app], f); if (app === 'rm' && f === 'app/store.js') file = wrap || path.join(__dirname, 'fake_store.js');
    if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.json$/.test(file) ? 'application/json' : /\.css$/.test(file) ? 'text/css' : 'application/octet-stream';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); p.on('dialog', x => x.accept());
  await p.goto(BASE + url); return p;
}
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  console.log('① 정비보고서 → meta/xwn');
  const p = await page(b, 'hub/jbr/', seed, { width: 1440, height: 900 });
  await p.waitForSelector('[data-jlogin]'); await p.click('[data-jwho="0"]'); await p.fill('#jpw', 'pw'); await p.click('[data-jlogin]');
  await p.waitForSelector('.c[data-i]'); await sleep(8000);
  const X = () => p.evaluate(d => JSON.parse(JSON.stringify((window.__seed['meta/xwn_' + d] || {}).rooms || {})), TODAY);
  let x = await X();
  ok(x[1201] && x[1201].carry === true && !x[1201].hm && x[1201].first === true, '1201 이월 + 배정 → carry (hm 없음 = 푸시 안 감)');
  ok(!x[1203], '1203 어제 퇴실 뒤 다시 재실 → 표시 안 함'); ok(!x[1207], '1207 오늘 다시 재실 → 표시 안 함');
  ok(!x[1204], '1204 배정 없음 → 안 함'); ok(!x[1205], '1205 완료 → 안 함'); ok(!(x[1206] && x[1206].carry), '1206 「1 퇴실」 → 이월 표시 아님');
  ok(x[1208] && x[1208].carry && x[1209] && x[1209].carry && !x[1208].hm, '1208(4) · 1209(1) 어제 퇴실한 채 → 이월로'); ok(!x[1210] && !x[1211], '1210 정비 끝난 방 · 1211 그냥 퇴실 예정 → 안 함');
  ok(!x[1212] && !x[1213], '1212 · 1213 지금 손님이 계신 방(하비스 주황) → 안 함 (2215호)'); ok(!x[1214], '1214 전날 정비완료 → 녹색이어도 안 함');
  await sleep(20000); x = await X();
  ok(x[1202] && x[1202].hm === '09:12' && !x[1202].carry, '1202 이월이어도 오늘 진짜 퇴실 → 시각 카드가 먼저');
  const at0 = x[1201].at; await sleep(4000); ok((await X())[1201].at === at0, '같은 방 다시 안 씀 (쓰기 반복 없음)');
  const phone = await X();
  await p.evaluate(() => { const b = window.__seed['exitw_board/now']; b.s['1208'] = 'o'; b.at = Date.now(); window.__fsFire && window.__fsFire(); }); await sleep(5000);
  ok((await X())[1208] === null, '1208 하비스가 재실로 바뀌면 표시 지움');
  await p.evaluate(d => { const j = window.__seed['jbr/' + d]; j.r['1201'][0] = '2'; window.__fsFire && window.__fsFire(); }, TODAY); await sleep(5000);
  ok((await X())[1201] === null, '1201 이월 → 재실로 고치면 지움');
  ok(!p.errs.length, '정비보고서 오류 없음 ' + p.errs.join(' '));
  console.log('② 메이드 레포트 카드 (rm 체험 저장소에 ①의 결과를 넣음)');
  const demo = fs.readFileSync(path.join(ROOT.rm, 'demo/store.js'), 'utf8'), fk = path.join(OUT, 'demo_store.js');
  fs.writeFileSync(fk, demo.replace(/  return s;\n\}/, "  s['days/' + DAY + '/plans/체험 메이드'] = { rooms: [1201, 1202, 1203, 1206, 1208].map(room) };\n  s['meta/xwn_' + DAY] = " + JSON.stringify({ date: TODAY, rooms: phone }) + ';\n  return s;\n}'));
  const m = await page(b, 'rm/app/', {}, { width: 390, height: 844 }, fk);
  await m.waitForSelector('[data-room]', { timeout: 15000 }); await sleep(1500);
  const card = k => m.evaluate(k => { const c = document.querySelector('.room[data-room="' + k + '"]'); return c ? { t: c.innerText, cls: c.className } : null; }, k);
  const c1 = await card('1201'), c2 = await card('1202'), c3 = await card('1203');
  ok(c1 && /전날 퇴실\s*미정비 이월/.test(c1.t), '1201 카드 「전날 퇴실 · 미정비 이월」'); ok(c2 && /09:12 퇴실/.test(c2.t) && !/이월/.test(c2.t), '1202 카드 「09:12 퇴실」');
  ok(/전날 퇴실/.test((await card('1208') || {}).t), '1208 카드도 「전날 퇴실」');
  ok(c3 && !/퇴실/.test(c3.t), '1203 카드 표시 없음');
  const band = await m.evaluate(() => (document.querySelector('.xwnb') || {}).innerText || ''); ok(!/1201/.test(band), '1201 은 위 초록 띠(소리 알림)에 없음 「' + band.replace(/\n/g, ' ').slice(0, 40) + '」');
  const keys = await m.evaluate(() => Object.keys(localStorage).filter(k => /rm_xw_.*_1201_/.test(k))); ok(!keys.length, '1201 소리 · 휴대폰 알림 안 울림');
  ok(!m.errs.length, '메이드 화면 오류 없음 ' + m.errs.join(' '));
  await m.evaluate(() => document.querySelector('.room[data-room="1201"]').scrollIntoView({ block: 'center' })); await sleep(300);
  await m.screenshot({ path: OUT + '/메이드_카드.png' });
  await b.close(); console.log('\n' + pass + ' 통과 · ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
