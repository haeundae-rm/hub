// 📅 정비보고서 월 고르기 접기 시험 (2026-12-05) — node test/month_fold_run.js : 머리줄 달 단추 없앰 → 날짜 줄 맨 앞 「12월 ▾」 · 4폭 한 줄 · 펼치기/고르기/닫기
// (아래 준비는 head_run.js 와 같음) — node test/head_run.js : 31일 달 + 🌙 초안이 여러 모니터 폭에서 한 줄 · 좌우 스크롤 없음
//   정비보고서 「🌙 초안 만들기」(전 객실 4) → 연박 · 공실 표시 → 🧩 자동 배정 「📋 정비보고서 앱에서 불러오기」(출근자 = HK 전파)
//   → 차이 표시 · 자동 배정 꺼짐 → 📦 미정비 남기기(유닛 기준, 엔진이 고릅니다 / 층 누르기) → 차이 0 → 확인 창(초안 숫자) → 엔진 → ✅ 확정 → 정비보고서에 이름 · 미정비 · 카드 · 기록
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const T1 = new Date(Date.parse(TODAY + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10);
const Y1 = new Date(Date.parse(TODAY + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const MAIDS = ['가람', '나래', '다솜', '라온'];
const SEED = {
  'meta/rsync': { on: true, at: Date.now() },
  ['jbr/' + Y1]: { date: Y1, src: 'excel', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => [r, ['1', '가람', '', '', 1, 0]])), xl: {}, cards: [], groups: [], roster: MAIDS, at: Date.now() },
  ...Object.fromEntries([].concat(Array.from({ length: 31 }, (_, i) => '2026-10-' + ('0' + (i + 1)).slice(-2)), Array.from({ length: +TODAY.slice(8) }, (_, i) => TODAY.slice(0, 8) + ('0' + (i + 1)).slice(-2))).map(ds => ['jbr/' + ds, { date: ds, src: 'excel', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => [r, ['1', '가람', '', '', 1, 0]])), xl: {}, cards: [{ n: '가람', u: 9 }], groups: [], roster: MAIDS, at: Date.now() }])),
  ['rmsched_hk/' + T1]: { date: T1, rm: MAIDS.map(n => ({ n, u: 9, up: false })), all: MAIDS.map(n => ({ n, d: '', out: false })), mon: T1, sum: {}, note: '', helpers: [] }
};
const ENGINE_STUB = `export async function readRoster() { return ['가람', '나래', '다솜', '라온']; }
export async function buildFromXlsx(buf, ds) { const rooms = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) { const k = String(f * 100 + s); rooms.push({ room: k, st: f <= 7 ? '4' : '', name: f <= 7 ? ['가람', '나래', '다솜', '라온'][s % 4] : '', m1: '', m2: k === '401' ? '미정비' : '', done: '', st_fill: f >= 8 && s % 2 ? 'FFFFFF00' : '' }); }
  return { summary: { ok: true, checks: [] }, data: { rooms, cards: ['가람', '나래', '다솜', '라온'].map(n => ({ name: n, unit: 17, in: '' })), groups: [{ name: '시험단체', time: '15:00', rooms: ['501', '502'] }], xl: { '정비수': 68 } }, sheet: ds.slice(8) }; }
export const _test = {};`;
async function open(browser) {
  const ctx = await browser.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1500, height: 950 } });
  await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, SEED);
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
    if (f.endsWith('/')) f += 'index.html';
    if (app === 'rm' && f === 'app/engine.js') return route.fulfill({ status: 200, contentType: 'application/javascript', body: ENGINE_STUB });
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|404/.test(m.text())) p.errs.push(m.text()); });
  p.on('dialog', x => x.accept());
  await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 8000 });
  return p;
}
const doc = (p, k) => p.evaluate(k => JSON.parse(JSON.stringify(window.__seed[k] || null)), k);
const asp = p => p.innerText('#asp');

(() => { const PMx = new Date(Date.UTC(+TODAY.slice(0, 4), +TODAY.slice(5, 7) - 2, 1)).toISOString().slice(0, 7), base = SEED['jbr/' + Y1];
  for (let i = 1; i <= 30; i++) { const ds = PMx + '-' + ('0' + i).slice(-2); if (!SEED['jbr/' + ds]) SEED['jbr/' + ds] = Object.assign({}, base, { date: ds }); } })();   // 지난달 날들 (달이 둘이어야 고를 게 있음)
(async () => {
  const b = await chromium.launch();
  const p = await open(b), OUT = process.env.OUT || '/tmp/mfold';
  fs.mkdirSync(OUT, { recursive: true });
  const M = TODAY.slice(0, 7), PM = new Date(Date.UTC(+TODAY.slice(0, 4), +TODAY.slice(5, 7) - 2, 1)).toISOString().slice(0, 7);
  ok(!(await p.$('#mons')), '머리줄 달 단추 없음');
  ok((await p.innerText('#days [data-mtog]')).replace(/\s/g, '') === (+M.slice(5)) + '월▾', '날짜 줄 맨 앞 「' + (+M.slice(5)) + '월 ▾」');
  ok(await p.locator('#days [data-mon]').count() === 0, '평소엔 달 단추 숨김');
  for (const w of [1000, 1093, 1288, 1440]) {
    await p.setViewportSize({ width: w, height: 900 }); await sleep(250);
    const r = await p.evaluate(() => { const D = document.getElementById('days'), H = document.querySelector('.hrow'), ks = [...D.children].map(e => e.getBoundingClientRect()), hs = [...H.children].filter(e => !e.hidden && e.offsetWidth).map(e => e.getBoundingClientRect());
      return { page: document.documentElement.scrollWidth <= innerWidth, days: D.scrollWidth <= D.clientWidth + 1, one: ks.every(k => Math.abs(k.top - ks[0].top) < 3), hrow: hs.every(k => k.right <= innerWidth + 1), h: document.querySelector('header').offsetHeight, last: [...D.querySelectorAll('[data-d]')].pop().textContent };
    });
    ok(r.page && r.days && r.one && r.hrow, w + 'px: 날짜 줄 한 줄 · 넘침 없음 (끝 ' + r.last + ')');
    await p.screenshot({ path: OUT + '/1_접힘_' + w + 'px.png', clip: { x: 0, y: 0, width: w, height: r.h + 8 } });
    await p.click('#days [data-mtog]'); await sleep(300);
    ok(await p.locator('#days [data-mon]').count() >= 2 && await p.locator('#days [data-d]').count() === 0, w + 'px: 누르면 달 단추 펼침 (날짜 자리)');
    await p.screenshot({ path: OUT + '/2_펼침_' + w + 'px.png', clip: { x: 0, y: 0, width: w, height: r.h + 8 } });
    await p.mouse.click(w / 2, 600); await sleep(200);
    ok(await p.locator('#days [data-mon]').count() === 0, w + 'px: 바깥 누르면 접힘');
  }
  await p.setViewportSize({ width: 1440, height: 900 }); await sleep(200);
  await p.click('#days [data-mtog]'); await p.click('#days [data-mon="' + PM + '"]'); await sleep(300);
  const ds = await p.$$eval('#days [data-d]', x => x.map(e => e.dataset.d));
  ok(ds.length && ds.every(d => d.slice(0, 7) === PM) && (await p.innerText('#days [data-mtog]')).includes((+PM.slice(5)) + '월'), '지난달 고르면 그 달 날짜 · 단추 글자 「' + (+PM.slice(5)) + '월」');
  await p.screenshot({ path: OUT + '/3_지난달_1440px.png', clip: { x: 0, y: 0, width: 1440, height: await p.evaluate(() => document.querySelector('header').offsetHeight + 8) } });
  await p.click('#days [data-mtog]'); await p.click('#days [data-mon="' + M + '"]'); await sleep(300);
  ok(await p.getAttribute('#days [data-d].on', 'data-d') === TODAY, '이번 달 고르면 오늘로');
  ok(!p.errs.length, '오류 없음' + (p.errs.length ? ': ' + p.errs.join(' | ') : ''));
  await b.close();
  console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
