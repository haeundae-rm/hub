// 🚧 기간 작업 겹창 시험 (2026-12-9) — node test/blocks_embed_run.js  (가명 · 만든 자료)
//   ① 12/9 시설팀 글 붙여 넣기 → 17·16호 라인 같은 기간  ② 겹창이 열린 채 새 버전이 나와도 정비보고서가 새로 고쳐지지 않음(창 안 꺼짐)  ③ 닫으면 그때 새로 고침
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
  ['jbr/' + Y1]: { date: Y1, src: 'excel', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => [r, ['1', '가람', '', '', 1, 0]])), xl: {}, cards: [], groups: [], roster: MAIDS, at: Date.now() },
  'meta/blocks': { list: [{ id: 'b1', name: '타일교체', from: T1, to: T1, rooms: ['408'] }] },   // 🚧 기간 작업 = 미정비 숫자에 들어감 (11/29)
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
  await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 8000 }).catch(e => { console.log(p.errs); throw e; });
  return p;
}
const doc = (p, k) => p.evaluate(k => JSON.parse(JSON.stringify(window.__seed[k] || null)), k);
const MSG = `-17호라인 침대증설작업(거울이동 및 벽체공사)

-일자: 12/13(일)~12/17(목) _ 미판매

-호실: 17호 라인 전체(23,24층 제외) 

>16호 라인도 동일하게 컴플예방 블럭처리

정비시 참고 부탁드립니다`;
(async () => {
  const b = await chromium.launch(); const p = await open(b), W = +(process.env.W || 1500);
  await p.click('[data-blocks="1"]');
  await p.waitForSelector('#asgx iframe'); const fr = p.frameLocator('#asgx iframe');
  await fr.locator('#bkmsg').waitFor({ timeout: 10000 });
  await fr.locator('#bkmsg').fill(MSG);
  await fr.locator('#asp [data-as="bkparse"]').click(); await sleep(600);
  console.log('① 메시지 읽기');
  const names = await fr.locator('#asp [data-bk^="name:"]').evaluateAll(L => L.map(x => x.value));
  const froms = await fr.locator('#asp [data-bk^="from:"]').evaluateAll(L => L.map(x => x.value)), tos = await fr.locator('#asp [data-bk^="to:"]').evaluateAll(L => L.map(x => x.value));
  ok(names.length === 2 && /거울이동/.test(names[0]) && names[1] === '16호 라인 컴플예방 블럭', '작업 2건: ' + names.join(' / '));
  ok(froms.every(x => /-12-13$/.test(x)) && tos.every(x => /-12-17$/.test(x)), '두 건 모두 12/13~12/17');
  ok((await fr.locator('#asp .asg-chip[data-as="bkdr"]').count()) === 40, '17호 20실 + 16호 20실');
  await fr.locator('#bkdraft').scrollIntoViewIfNeeded(); await sleep(200);
  await p.screenshot({ path: SHOT + '/기간작업_읽기_' + W + '.png' });
  console.log('② 겹창이 열린 채 새 버전');
  await p.context().route('**/hub/version.json*', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"v":"2099.01.01-1"}' }));
  await p.evaluate(() => { const n0 = Date.now; window.__n0 = n0; Date.now = () => n0() + 180000; });   // 정비보고서 창을 3분 안 만진 셈
  await fr.locator('#asp .asg-chip[data-as="bkdr"]').first().click(); await sleep(200);
  await p.evaluate(() => window.AutoReload.check()); await sleep(800);
  await p.evaluate(() => window.AutoReload.check()); await sleep(1200);
  ok(await p.locator('#asgx').count() === 1 && !/r=2099/.test(p.url()), '겹창 그대로 (정비보고서 새로 고침 안 함)');
  ok((await fr.locator('#asp .asg-chip[data-as="bkdr"]').count()) === 39, '고르던 내용도 그대로 (39실)');
  console.log('③ 닫으면 새 버전으로');
  await p.click('#asgx [data-asgx="1"]'); await sleep(300);
  await p.evaluate(() => { Date.now = () => window.__n0() + 400000; });   // 닫고 2분 넘게 안 만짐
  await p.evaluate(() => window.AutoReload.check()); await sleep(1500);
  ok(/r=2099/.test(p.url()), '겹창을 닫은 뒤에는 쉬는 순간 새로 고침 (' + p.url().split('/').pop() + ')');
  ok(!p.errs.length, '오류 없음 ' + p.errs.join(' | '));
  console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); await b.close(); process.exit(fail ? 1 : 0);
})();
