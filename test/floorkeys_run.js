// 🛏 층별 담당 한 곳 시험 (2026-12-20) — node test/floorkeys_run.js  (가명)
//   허브 「층별 담당 현황」(floors/current)이 있으면 자동 배정 ⚙️ 담당표는 그 표를 보기만 · 고치는 곳 안내 · 엔진 A키 · B키도 그 표
// (준비는 asgreq_run.js 그대로)
// 원래 설명: 📣 오늘 요청 시험 (2026-11-29)  (가명 · 만든 자료 · AI 는 window.__fakeAsgAI)
//   글 적기 → 🤖 규칙으로 바꾸기 → 칩(⬜) · 출근자 아닌 이름 경고 · 못 읽은 줄 → ✅ 누른 것만 엔진에 → 결과 '📣 오늘 요청' 줄 → 넣기 → asg_days 에 규칙·글 남음
// (준비는 asg_embed_run.js 와 같음)
//   📑 정비보고서 → 🌙 초안 → 「🧩 자동 배정」(허브 ?embed=asg 겹창) → 불러오기 → 미정비 남기기 → 자동 배정 → 확정 → 닫기 → 정비보고서에 이름
// (아래 준비는 nightflow_run.js 와 같음)
//   정비보고서 「🌙 초안 만들기」(전 객실 4) → 연박 · 공실 표시 → 🧩 자동 배정 「📋 정비보고서 앱에서 불러오기」(출근자 = HK 전파)
//   → 차이 표시 · 자동 배정 꺼짐 → 📦 미정비 남기기(유닛 기준, 엔진이 고릅니다 / 층 누르기) → 차이 0 → 확인 창(초안 숫자) → 엔진 → ✅ 확정 → 정비보고서에 이름 · 미정비 · 카드 · 기록
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const SHOT = process.env.SHOT || '/tmp/jbr_shots'; require('fs').mkdirSync(SHOT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const T1 = new Date(Date.parse(TODAY + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10);
const Y1 = new Date(Date.parse(TODAY + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const MAIDS = ['가람', '나래', '다솜', '라온'];
const SEED = {
  'meta/rsync': { on: true, at: Date.now() },
  'meta/assign': { cfg: { aKey: { 31: '옛사람' }, bKey: { 26: '옛사람' } } },
  'floors/current': { noB: [31, 30, 29, 28, 27], rows: [{ f: 31, a: '가람', b: '' }, { f: 26, a: '나래', b: '다솜' }, { f: 25, a: '라온', b: '' }] },
  ['jbr/' + Y1]: { date: Y1, src: 'excel', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => [r, ['1', '가람', '', '', 1, 0]])), xl: {}, cards: [], groups: [], roster: MAIDS, at: Date.now() },
  ['meta/late_' + T1]: { date: T1, rooms: { '403': { at: '13:00', out: false } } },   // 🟣 늦은퇴실 · 🟠 우선정비 → 미정비로 못 남김 (11/29)
  ['meta/prio_' + T1]: { date: T1, list: [{ id: 'p1', name: '시험', rooms: ['404'], until: '14:00', rank: 1 }] },
  ['rmsched_hk/' + T1]: { date: T1, rm: MAIDS.map(n => ({ n, u: 9, up: false })), all: MAIDS.map(n => ({ n, d: '', out: false })), mon: T1, sum: {}, note: '', helpers: [] }
};
async function open(browser) {
  const ctx = await browser.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: +(process.env.W || 1500), height: 950 } });
  await ctx.addInitScript(s => { let ps = null; try { if (window.parent !== window) ps = window.parent.__seed; } catch (e) {} window.__seed = ps || (sessionStorage.getItem('__seedKeep') ? JSON.parse(sessionStorage.getItem('__seedKeep')) : s);   // 겹창(iframe)은 정비보고서 창과 같은 가짜 저장소
 window.__live = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, SEED);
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
  if (new Date(Date.now() + 9 * 3600e3).getUTCHours() < 9) await ctx.clock.setFixedTime(Date.parse(TODAY + 'T10:00:00+09:00'));   // 09시 전엔 🌙 초안이 오늘 날짜라 시험 날짜(내일)에 맞춰 10시로
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|404/.test(m.text())) p.errs.push(m.text()); });
  p.on('dialog', x => x.accept());
  await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 8000 });
  return p;
}
const doc = (p, k) => p.evaluate(k => JSON.parse(JSON.stringify(window.__seed[k] || null)), k);
(async () => {
  const b = await chromium.launch(); const p = await open(b);
  await p.click('#tabs [data-asgo="asg"]'); await p.waitForSelector('#asgx iframe'); const fr = p.frameLocator('#asgx iframe');
  await fr.locator('#asp [data-as="cfg"]').waitFor({ timeout: 10000 }); await fr.locator('#asp [data-as="cfg"]').click(); await sleep(400);
  const t = await fr.locator('#asp').innerText();
  ok(/층별 담당 현황」 표를 그대로 따라요/.test(t), '담당표에 「층별 담당 현황을 따라요」 안내');
  ok(await fr.locator('#asp a[href$="/hub/floors/"]').count() === 1, '층별 담당 현황 열기 링크');
  ok(await fr.locator('#asp [data-ck^="a:"], #asp [data-ck^="b:"]').count() === 0, 'A키 · B키 칸은 보기만 (입력칸 없음)');
  ok(/26F\s*나래\s*다솜/.test(t) && !/옛사람/.test(t), '26층 A 나래 · B 다솜 (배정 설정의 옛 이름 안 보임)');
  ok(await fr.locator('#asp [data-ck^="qn:"]').count() > 0, '정량 칸은 그대로 고칠 수 있음');
  await p.screenshot({ path: SHOT + '/floorkeys_cfg.png' });
  ok(!p.errs.length, '화면 오류 없음 ' + p.errs.join(' | '));
  await b.close();
  console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
