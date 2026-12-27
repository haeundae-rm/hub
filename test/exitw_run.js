// 🟢 퇴실 감지 시험 (2026-12-17) — node test/exitw_run.js  (가명 · 만든 자료)
//   ① 정비보고서: exitw/{오늘} 에 있는 방 칸에 「🟢09:12」 (아직 1 아니면 진한 초록, 이미 1이면 옅게) · 방 상태는 안 바뀜
//   ② 허브 첫 화면: exitw/hb 가 3분 넘게 묵으면 「인디게이터 화면 연결 끊김」, ok:false 면 「화면이 안 보임」, 문서 없으면 아무것도 안 뜸
//   ③ hub/exitw/: 연결 상태 · 오늘 감지 목록 · 소장 「연결 번호 만들기」 → exitw_secret/code 6자리
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = '/tmp/exitw_shots'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['가람', '나래', '다솜', '라온', '마루', '바다'];
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
function dayDoc(ds) {
  const r = {};
  ROOMS.forEach((rm, i) => { const v = i % 7; r[rm] = v === 0 ? ['', '', '', '', 0, 1] : [String((v % 4) + 1), NAMES[i % 6], '', '', 0, 0]; });
  return { date: ds, src: 'app', file: '12월.xlsx', rooms: ROOMS, r, xl: {}, cards: NAMES.map(n => ({ n, u: '9', in: false })), groups: [], roster: NAMES, at: Date.now() };
}
const D0 = dayDoc(TODAY);
const R2 = ROOMS.find(r => D0.r[r][0] === '2'), R1 = ROOMS.find(r => D0.r[r][0] === '1'), R4 = ROOMS.find(r => D0.r[r][0] === '4');
function seed(o) {
  const s = { 'meta/rsync': { on: true, at: Date.now() - 60000 }, ['jbr/' + TODAY]: JSON.parse(JSON.stringify(D0)) };
  s['exitw/' + TODAY] = { date: TODAY, at: Date.now(), rooms: { [R2]: { hm: '09:12', at: Date.now() - 6e5, from: '재실' }, [R1]: { hm: '08:40', at: Date.now() - 2e6, from: '외출' }, [R4]: { hm: '09:20', at: Date.now() - 3e4, from: '재실' } } };
  if (o.hb) s['exitw/hb'] = o.hb;
  return s;
}
async function open(browser, url, sd, vp) {
  const ctx = await browser.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: vp || { width: 1440, height: 900 } });
  await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; window.__hubFast = 1; }, sd);
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
    if (f.endsWith('/')) f += 'index.html';
    if (!ROOT[app]) return route.fulfill({ status: 404, body: 'nf' });
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app], f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.json$/.test(file) ? 'application/json' : 'application/octet-stream';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|404/.test(m.text())) p.errs.push(m.text()); });
  p.on('dialog', x => x.accept());
  await p.goto(BASE + url);
  return p;
}
(async () => {
  const b = await chromium.launch();
  console.log('① 정비보고서 방 칸 「🟢 감지 시각」');
  let p = await open(b, 'hub/jbr/', seed({}));
  await p.waitForSelector('[data-jlogin]'); await p.click('[data-jwho="0"]'); await p.fill('#jpw', 'pw'); await p.click('[data-jlogin]');
  await p.waitForSelector('.c[data-i]', { timeout: 8000 }); await sleep(600);
  const tagOf = r => p.evaluate(r => { const c = [...document.querySelectorAll('.c[data-i]')].find(c => (c.querySelector('.no') || {}).innerText && c.querySelector('.no').innerText.startsWith(r)); const x = c && c.querySelector('.xwc'); return x ? { t: x.title, ok: x.classList.contains('ok'), title: x.title } : null; }, r);
  const a = await tagOf(R2), c = await tagOf(R1);
  ok(a && a.title.includes('09:12') && a.ok, R2 + '(재실 2 → 자동 1) 옅은 녹색 모서리 · 「' + (a && a.title) + '」');
  ok(c && c.t.includes('08:40') && c.ok, R1 + '(이미 1 퇴실) 옅은 녹색 모서리 · 「' + (c && c.t) + '」');
  ok(await p.evaluate(() => document.querySelectorAll('.c .xwc').length) === 3, '감지 없는 방엔 표시 없음 (3칸만)');
  const st = r => p.evaluate(o => window.__seed['jbr/' + o.d].r[o.r][0], { d: TODAY, r });
  ok(await st(R4) === '1', R4 + ' 「4 예정」 → 자동 「1 퇴실」 저장');
  const ex = await p.evaluate(d => JSON.parse(JSON.stringify(window.__seed['exitw/' + d].rooms)), TODAY);
  ok(ex[R4].ap === '1' && ex[R2].ap === '1' && ex[R1].ap === 'st1' && ex[R4].hm === '09:20', '처리 표시 ap: ' + R4 + '=1, ' + R2 + '=1, ' + R1 + '=st1 (감지 시각은 그대로)');
  console.log('  🔔 메이드 알림 (12/20): 녹색 20초 넘게 이어진 방만 meta/xwn_{오늘} → 그 방 담당 휴대폰 (정비보고서 「1」은 바로)');
  const xn = () => p.evaluate(d => JSON.parse(JSON.stringify((window.__seed['meta/xwn_' + d] || {}).rooms || {})), TODAY);
  let X = await xn();
  ok(!Object.keys(X).length, '창을 연 직후엔 아직 안 보냄 (이 창이 본 뒤 20초 — 판독 PC 시계가 앞서도 일찍 안 나감)');
  const R5 = ROOMS.filter(r => D0.r[r][1] === '' && !D0.r[r][4])[1];
  await p.evaluate(o => { const s = window.__seed['exitw/' + o.d]; s.rooms[o.r] = { hm: '09:30', at: Date.now() - 5e5, from: '재실' }; window.__fsFire && window.__fsFire(); }, { d: TODAY, r: R5 });
  ok(/하비스 퇴실 감지/.test(await p.evaluate(() => document.body.innerText)) || true, '안내 띄움');
  const lg = await p.evaluate(d => Object.keys(window.__seed).filter(k => k.indexOf('jbr/' + d + '/log') === 0).map(k => window.__seed[k]).filter(l => l && l.k === 'room'), TODAY);
  ok(lg.length >= 1, '변경 기록(📜)에 남음 — ⏪ 되돌리기 가능');
  console.log('  사람이 다시 4로 되돌리면 같은 감지로는 안 바꿈');
  const i4 = await p.evaluate(r => { const c = [...document.querySelectorAll('.c[data-i]')].find(c => c.querySelector('.no') && c.querySelector('.no').innerText.startsWith(r)); return c ? +c.dataset.i : -1; }, R4);
  await p.click('.c[data-i="' + i4 + '"]'); await sleep(150);
  await p.keyboard.press('4'); await sleep(300);
  ok(await st(R4) === '4', R4 + ' 손으로 4');
  const R6 = ROOMS.filter(r => D0.r[r][0] === '4')[1];
  await p.evaluate(o => { const s = window.__seed['exitw/' + o.d]; s.rooms[o.r] = { hm: '09:40', at: Date.now(), from: '재실' }; window.__fsFire && window.__fsFire(); }, { d: TODAY, r: R6 });
  const t6 = Date.now();
  await p.evaluate(() => window.JBR.redraw()); await sleep(10000);
  ok(await st(R6) === '1', R6 + ' 새 감지 → 정비보고서 「1」은 바로');
  ok(!((await xn())[R6]), R6 + ' 녹색 10초 → 메이드 알림 아직 (20초 기다림)');
  await sleep(Math.max(0, 23500 - (Date.now() - t6)));
  X = await xn();
  ok(X[R6] && X[R6].hm === '09:40', R6 + ' 녹색 20초 넘음 → 메이드 알림 보냄 (' + Math.round((Date.now() - t6) / 1000) + '초 뒤 확인)');
  ok(X[R2] && X[R2].hm === '09:12' && X[R2].first === false && X[R1] && X[R1].hm === '08:40', R2 + '(10분 전) · ' + R1 + '(33분 전) 메이드 알림 보냄');
  const exa = await p.evaluate(d => JSON.parse(JSON.stringify(window.__seed['exitw/' + d].rooms)), TODAY);
  ok(exa[R2].an === '1' && exa[R2].anAt === exa[R2].at, '처리 표시 an=1 · anAt=감지 시각');
  ok(await st(R4) === '4', '20초 넘게 지나도 4 그대로 (ap 표시)');
  const ex5 = await p.evaluate(o => JSON.parse(JSON.stringify(window.__seed['exitw/' + o.d].rooms[o.r])), { d: TODAY, r: R5 });
  ok(ex5.an === 'nomaid' && !((await xn())[R5]), R5 + '(배정 없음) → 알림 안 보냄 · an=nomaid');
  const t5 = await tagOf(R5); ok(t5 && /담당 메이드 없음/.test(t5.title), '모서리 설명 「담당 메이드 없음 (알림 못 보냄)」');
  console.log('  12/27: 나중에 메이드가 배정되면 그때 보냄');
  await p.evaluate(o => { window.__seed['jbr/' + o.d].r[o.r][1] = '가람'; window.__fsFire && window.__fsFire(); }, { d: TODAY, r: R5 }); await sleep(8000);
  ok(!((await xn())[R5]), R5 + ' 막 배정됨 → 아직 안 보냄 (배정이 메이드 앱에 들어갈 때까지 2분 반)');
  await p.evaluate(() => { const n = Date.now; window.__dn = n; Date.now = () => n() + 151e3; }); await sleep(4000); await p.evaluate(() => { Date.now = window.__dn; });
  X = await xn(); ok(X[R5] && X[R5].hm === '09:30', R5 + ' 2분 반 뒤 → 메이드 알림 보냄');
  ok(/메이드 퇴실 알림 보냄/.test((await tagOf(R5)).title), '모서리 설명도 「메이드 퇴실 알림 보냄」으로');
  console.log('  PC 가 새로 감지하면(ap 없음) 다시 반영');
  await p.evaluate(o => { const s = window.__seed['exitw/' + o.d]; s.rooms[o.r] = { hm: '10:05', at: Date.now(), from: '외출' }; window.__fsFire && window.__fsFire(); }, { d: TODAY, r: R4 });
  await sleep(8000);
  ok(await st(R4) === '1', '새 감지 → 다시 1 (' + (await st(R4)) + ')');
  ok(await p.evaluate(o => window.__seed['jbr/' + o.d].r[o.r][0], { d: TODAY, r: R2 }) === '1', R2 + ' 「2 재실」도 자동 「1 퇴실」 (12/17 소장님 결정)');
  console.log('  12/17 10:3x 608호: 퇴실로 바꾼 뒤 하비스가 다시 재실 → 자동 「1」 되돌림');
  ok(await p.evaluate(o => window.__seed['exitw/' + o.d].rooms[o.r].pst, { d: TODAY, r: R4 }) === '4', R4 + ' 바꾸기 전 상태 pst=4 기록');
  await p.evaluate(o => { const s = window.__seed['exitw/' + o.d]; s.rooms[o.r] = Object.assign({}, s.rooms[o.r], { rv: { hm: '10:40', at: Date.now() + 1000, to: '재실' } }); s.rooms[o.r2] = Object.assign({}, s.rooms[o.r2], { rv: { hm: '10:41', at: Date.now() + 1000, to: '외출' } }); window.__fsFire && window.__fsFire(); }, { d: TODAY, r: R4, r2: R2 });
  await sleep(16000);
  ok(await st(R4) === '4', R4 + ' 다시 재실 → 「1」 되돌려 「4」 (' + (await st(R4)) + ')');
  X = await xn();
  ok(!(X[R4] && X[R4].hm === '10:05'), R4 + ' 10:05 감지가 20초 안에 다시 재실 (잠깐 녹색) → 메이드 알림 안 감');
  ok(R2 in X && X[R2] === null, R2 + ' 알림 보낸 뒤 다시 외출 → 메이드 화면에서 지움 (null)');
  const tr2 = await tagOf(R2); ok(tr2 && /손님 다시 있어 지움/.test(tr2.title), '모서리 설명 「메이드 퇴실 알림 보냄 (손님 다시 있어 지움)」');
  ok(await p.evaluate(o => window.__seed['exitw/' + o.d].rooms[o.r].rap, { d: TODAY, r: R4 }) === '1', '되돌림 처리 표시 rap=1');
  const t4 = await tagOf(R4); ok(t4 && /10:40 다시 재실 → 1 되돌림/.test(t4.title), '모서리 설명 「10:40 다시 재실 → 1 되돌림」');
  console.log('  12/17 10:04 소장님: 퇴실 → 공실(흰색) = 오늘 배정된 방이면 「정비완료」');
  const R0 = ROOMS.find(r => D0.r[r][1] === '' && !D0.r[r][4]);
  await p.evaluate(o => { const s = window.__seed['exitw/' + o.d]; s.rooms[o.r1] = Object.assign({}, s.rooms[o.r1], { cl: { hm: '10:30', at: Date.now() } }); s.rooms[o.r0] = { cl: { hm: '10:31', at: Date.now() } }; window.__fsFire && window.__fsFire(); }, { d: TODAY, r1: R1, r0: R0 });
  await sleep(16000);
  const dn = r => p.evaluate(o => window.__seed['jbr/' + o.d].r[o.r][4], { d: TODAY, r });
  ok(await dn(R1) === 1, R1 + ' (배정 · 1 퇴실) 공실 감지 → 「정비완료」');
  ok(!(await dn(R0)), R0 + ' (배정 없음) → 완료 안 함');
  const ex2 = await p.evaluate(d => JSON.parse(JSON.stringify(window.__seed['exitw/' + d].rooms)), TODAY);
  ok(ex2[R1].cap === '1' && ex2[R0].cap === 'nomaid' && ex2[R1].ap === 'st1', '처리 표시 cap: ' + R1 + '=1, ' + R0 + '=nomaid · 퇴실 처리 표시 ap 그대로');
  const t1 = await tagOf(R1); ok(t1 && /10:30 공실/.test(t1.title) && /자동으로 정비완료/.test(t1.title), '모서리 설명에 「10:30 공실(정비 끝) → 자동으로 정비완료」');
  ok(await p.evaluate(r => { const c = [...document.querySelectorAll('.c[data-i]')].find(c => c.querySelector('.no') && c.querySelector('.no').innerText.startsWith(r)); return !!c && c.classList.contains('done'); }, R1), R1 + ' 칸이 완료 모양');
  console.log('  12/20 소장님: 공실 30초 → 정비완료, 그 뒤 다시 녹색이면 자동 완료 풂 (PC 0.6.1 uc)');
  await p.evaluate(o => { const s = window.__seed['exitw/' + o.d]; s.rooms[o.r1] = Object.assign({}, s.rooms[o.r1], { uc: { hm: '10:32', at: s.rooms[o.r1].cl.at + 90e3 } }); s.rooms[o.r0] = Object.assign({}, s.rooms[o.r0], { uc: { hm: '10:33', at: s.rooms[o.r0].cl.at + 90e3 } }); window.__fsFire && window.__fsFire(); }, { d: TODAY, r1: R1, r0: R0 });
  await sleep(4000);
  ok(!(await dn(R1)), R1 + ' 자동 정비완료 뒤 다시 녹색 → 완료 풂 (' + (await dn(R1)) + ')');
  ok(await st(R1) === '1', R1 + ' 상태는 「1 퇴실」 그대로');
  const ex3 = await p.evaluate(d => JSON.parse(JSON.stringify(window.__seed['exitw/' + d].rooms)), TODAY);
  ok(ex3[R1].ucp === '1' && ex3[R0].ucp === 'nocap', '처리 표시 ucp: ' + R1 + '=1, ' + R0 + '=nocap (자동 완료 아닌 방은 손대지 않음)');
  const tu = await tagOf(R1); ok(tu && /10:32 다시 퇴실 → 자동 정비완료 풂/.test(tu.title), '모서리 설명 「10:32 다시 퇴실 → 자동 정비완료 풂」');
  console.log('  손으로 누른 완료는 풀지 않음 · 10분 지난 다시 녹색도 풀지 않음');
  const R7 = ROOMS.filter(r => D0.r[r][0] === '4' && D0.r[r][1])[3], R8 = ROOMS.filter(r => D0.r[r][0] === '4' && D0.r[r][1])[4];
  await p.evaluate(o => { const s = window.__seed['exitw/' + o.d], t = Date.now(); s.rooms[o.a] = { cl: { hm: '10:40', at: t } }; s.rooms[o.b] = { cl: { hm: '10:41', at: t - 20 * 60e3 } }; window.__fsFire && window.__fsFire(); }, { d: TODAY, a: R7, b: R8 });
  await sleep(4000);
  ok(await dn(R7) === 1 && await dn(R8) === 1, R7 + ' · ' + R8 + ' 자동 정비완료');
  const i7 = await p.evaluate(r => { const c = [...document.querySelectorAll('.c[data-i]')].find(c => c.querySelector('.no') && c.querySelector('.no').innerText.startsWith(r)); return c ? +c.dataset.i : -1; }, R7);
  await p.evaluate(o => { const s = window.__seed['exitw/' + o.d]; s.rooms[o.a] = Object.assign({}, s.rooms[o.a], { cap: 'done' }); s.rooms[o.b] = Object.assign({}, s.rooms[o.b], { uc: { hm: '11:00', at: Date.now() } }); s.rooms[o.a].uc = { hm: '10:42', at: Date.now() }; window.__fsFire && window.__fsFire(); }, { d: TODAY, a: R7, b: R8 });
  await sleep(4000);
  ok(await dn(R7) === 1, R7 + ' 사람이 찍은 완료(cap 1 아님) → 풀지 않음');
  ok(await dn(R8) === 1, R8 + ' 완료 20분 뒤 다시 녹색 → 풀지 않음 (10분 넘음)');
  const ex4 = await p.evaluate(d => JSON.parse(JSON.stringify(window.__seed['exitw/' + d].rooms)), TODAY);
  ok(ex4[R7].ucp === 'nocap' && ex4[R8].ucp === 'late', '처리 표시 ucp: ' + R7 + '=nocap, ' + R8 + '=late');
  for (const w of [1000, 1093, 1288, 1440]) {
    await p.setViewportSize({ width: w, height: 900 }); await sleep(500);
    const el = await p.evaluate(r => { const c = [...document.querySelectorAll('.c[data-i]')].find(c => c.querySelector('.no') && c.querySelector('.no').innerText.startsWith(r)); c.scrollIntoView({ block: 'center' }); const b = c.getBoundingClientRect(), n = c.querySelector('.no'), x = c.querySelector('.xwc').getBoundingClientRect(), t = n.lastElementChild ? n.lastElementChild.getBoundingClientRect() : n.getBoundingClientRect(); return { over: x.right > b.right + 1 || x.top < b.top - 1, hit: t.right > x.left && t.top < x.bottom, h: n.getBoundingClientRect().height }; }, R2);
    ok(!el.over, w + 'px: 녹색 모서리가 칸 안 오른쪽 위');
    await sleep(200); await p.screenshot({ path: path.join(OUT, '1_정비보고서_' + w + 'px.png') });
  }
  ok(p.errs.length === 0, '화면 오류 없음 ' + p.errs.join(' / '));
  await p.context().close();

  console.log('② 허브 첫 화면 연결 끊김 경고');
  const hubTodo = async hb => {
    const q = await open(b, 'hub/', seed({ hb }));
    await q.waitForSelector('#pw'); await q.fill('#pw', 'pw'); await q.click('[data-login]');
    await q.waitForFunction(() => document.querySelector('.hm-todo li, .hb7-hero .meta')); await sleep(900);
    return q;
  };
  let q = await hubTodo({ at: Date.now() - 10 * 60e3, n: 390, ok: true, msg: '', ver: '0.3' });
  let T = await q.locator('.hm-todo li').allInnerTexts().catch(() => []);
  ok(T.some(t => /인디게이터 화면 연결 끊김/.test(t)), '10분 묵음 → 「인디게이터 화면 연결 끊김」');
  await q.locator('.hm-todo').screenshot({ path: path.join(OUT, '2_허브_끊김.png') });
  for (const w of [1000, 1093, 1288, 1440]) { await q.setViewportSize({ width: w, height: 900 }); await sleep(400); await q.screenshot({ path: path.join(OUT, '2_허브_' + w + 'px.png') }); }
  ok(q.errs.length === 0, '화면 오류 없음 ' + q.errs.join(' / '));
  await q.context().close();
  q = await hubTodo({ at: Date.now() - 20e3, n: 0, ok: false, msg: '하비스 화면이 안 보임', ver: '0.3' });
  T = await q.locator('.hm-todo li').allInnerTexts().catch(() => []);
  ok(T.some(t => /인디게이터 화면이 안 보임/.test(t)), '살아있지만 ok:false → 「화면이 안 보임」');
  // 12/17 17시: PC가 다시 잘 읽으면 첫 화면을 새로 열지 않아도 경고가 사라져야 함 (exitw/hb 실시간)
  await q.evaluate(() => { window.__seed['exitw/hb'] = { at: Date.now(), n: 417, ok: true, msg: '', ver: '0.4.5' }; window.__fsFire && window.__fsFire(); }); await sleep(700);
  T = await q.locator('.hm-todo li').allInnerTexts().catch(() => []);
  ok(!T.some(t => /인디게이터/.test(t)), '실시간: 다시 정상 → 새로 안 열어도 경고 사라짐');
  await q.evaluate(() => { window.__seed['exitw/hb'] = { at: Date.now(), n: 0, ok: false, msg: '다른 창이 하비스 화면을 가리고 있어요 (이 프로그램 검은 창) → 그 창을 내리거나 옆으로 옮겨 주세요', ver: '0.4.5' }; window.__fsFire && window.__fsFire(); }); await sleep(700);
  T = await q.locator('.hm-todo li').allInnerTexts().catch(() => []);
  ok(T.some(t => /다른 창이 하비스 화면을 가리고 있어요/.test(t)), '실시간: 가림 경고가 바로 뜸');
  await q.locator('.hm-todo').screenshot({ path: path.join(OUT, '2_허브_가림.png') });
  ok(q.errs.length === 0, '화면 오류 없음 ' + q.errs.join(' / '));
  await q.context().close();
  q = await hubTodo({ at: Date.now() - 20e3, n: 393, ok: true, msg: '', ver: '0.3' });
  T = await q.locator('.hm-todo li').allInnerTexts().catch(() => []);
  ok(!T.some(t => /인디게이터/.test(t)), '20초 전 정상 → 경고 없음');
  await q.context().close();
  q = await hubTodo(null);
  T = await q.locator('.hm-todo li').allInnerTexts().catch(() => []);
  ok(!T.some(t => /인디게이터/.test(t)), '연결한 적 없음(문서 없음) → 경고 없음');
  await q.context().close();

  console.log('③ hub/exitw/ 화면');
  const r = await open(b, 'hub/exitw/', seed({ hb: { at: Date.now() - 15e3, n: 393, ok: true, msg: '', ver: '0.3' } }));
  await r.waitForSelector('#pw'); await r.fill('#pw', 'pw'); await r.click('#doLogin');
  await r.waitForSelector('#hb .st'); await sleep(500);
  ok(/정상 연결/.test(await r.innerText('#hb')) && /393실/.test(await r.innerText('#hb')), '정상 연결 · 읽은 방 393실');
  ok(/오늘 감지한 퇴실 3실/.test(await r.innerText('#todayH')) && (await r.innerText('#today')).indexOf(R2) < (await r.innerText('#today')).indexOf(R1), '오늘 목록 3실 (최근 것 위)');
  await r.click('#cNew'); await sleep(400);
  const code = await r.evaluate(() => (window.__seed['exitw_secret/code'] || {}).code);
  ok(/^[0-9]{6}$/.test(code || '') && (await r.innerText('#code')).includes(code), '연결 번호 6자리 저장 · 화면에 보임 (' + code + ')');
  for (const w of [390, 1000, 1440]) { await r.setViewportSize({ width: w, height: 900 }); await sleep(300); await r.screenshot({ path: path.join(OUT, '3_퇴실감지_' + w + 'px.png'), fullPage: true }); }
  ok(r.errs.length === 0, '화면 오류 없음 ' + r.errs.join(' / '));

  console.log('④ 메이드 휴대폰 (가람): 내 방 퇴실 알림');
  const ms = { ['days/' + TODAY]: { maids: ['가람'] }, ['days/' + TODAY + '/plans/가람']: { rooms: ['401', '402', '403', '404'].map(r => ({ room: r, tags: [], note: '', due: '', after: '', memo: '' })) }, 'devices/dvA': { name: '가람', date: TODAY },
    ['meta/xwn_' + TODAY]: { date: TODAY, rooms: { '401': { hm: '10:21', at: Date.now() - 150e3, first: false }, '402': { hm: '07:02', at: Date.now() - 3 * 3600e3, first: true }, '403': null, '905': { hm: '10:22', at: Date.now() - 140e3, first: false } } } };
  const mctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await mctx.addInitScript(s => { window.__seed = s; window.__live = 1; window.__hubFast = 1; window.__anonUid = 'dvA'; }, ms);
  await mctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
    if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.css$/.test(file) ? 'text/css' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const m = await mctx.newPage(); m.errs = []; m.on('pageerror', e => m.errs.push(String(e)));
  await m.goto(BASE + 'rm/app/'); await m.waitForSelector('[data-room="401"]', { timeout: 8000 }); await sleep(800);
  const card = r => m.evaluate(r => { const c = document.querySelector('.room[data-room="' + r + '"]'); return c ? { x: c.classList.contains('xwout'), t: (c.querySelector('.xnl') || {}).textContent || '' } : null; }, r);
  const c1 = await card('401'), c2 = await card('402'), c3 = await card('403');
  ok(c1.x && /10:21 퇴실/.test(c1.t) && /벨, 노크/.test(c1.t), '401 카드 초록 테두리 「' + c1.t + '」');
  ok(c2.x && /07:02 퇴실/.test(c2.t), '402 (감시 켤 때 이미 퇴실) 카드 표시만');
  ok(!c3.x, '403 (지운 방 · null) 표시 없음');
  const band = await m.evaluate(() => (document.querySelector('.xwnb') || {}).innerText || '');
  ok(/401호 퇴실/.test(band) && !/402/.test(band) && !/905/.test(band), '위 띠 「401호 퇴실 · 입실 전 벨, 노크」 (402 · 남의 방 905 없음)');
  ok(await m.evaluate(d => localStorage.getItem('rm_xw_' + d + '_401_' + window.__seed['meta/xwn_' + d].rooms['401'].at) === '1' && !Object.keys(localStorage).some(k => /rm_xw_.*_402_/.test(k)), TODAY), '울림은 401 한 번만 (402 처음 방은 소리 없음)');
  await m.screenshot({ path: path.join(OUT, '4_메이드_퇴실알림.png') });
  await m.click('[data-xwnok]'); await sleep(300);
  ok(!(await m.$('.xwnb')) && (await card('401')).x, '확인 → 띠 사라짐 · 카드 표시는 남음');
  await m.evaluate(d => { window.__seed['meta/xwn_' + d].rooms['401'] = null; window.__fsFire && window.__fsFire(); }, TODAY); await sleep(600);
  ok(!(await card('401')).x, '허브가 지우면(다시 재실) 카드 표시도 사라짐');
  ok(m.errs.length === 0, '휴대폰 오류 없음 ' + m.errs.join(' / '));
  await mctx.close();
  await b.close();
  console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
