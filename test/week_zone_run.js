// 🚪 주간회의 진도율의 대상 = 활동판과 같게 (2026-12-27): 객실 활동은 객실만 · 4층 엘베홀(410)은 일부러 넣은 활동만 · 복도 구역 활동은 80곳 — node test/week_zone_run.js (dirty 나란히, 가명)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm'), dirty: process.env.DIRTY || path.resolve(__dirname, '../../dirty') };   // dirty 없으면 /tmp/dirty 에 clone
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.env.OUT || '/tmp/week_zone'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = '2026-12-10', NOW = Date.parse(TODAY + 'T15:00:00+09:00'), F = '2026-12-11';
const add = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const AX = (() => { const w = {}; new Function('window', fs.readFileSync(path.join(ROOT.dirty, 'act.js'), 'utf8') + '\n').call(w, w); return w.actExcl || globalThis.actExcl; })(), ROOMS = AX.rooms.slice();   // 실제 객실 417실
const MAIDS = ['가람', '나래', '다솜', '라온', '마루', '바다', '사랑', '아라', '자람', '차미', '카라', '타래', '파랑', '하늘', '한결', '보라', '새봄', '이슬', '여름', '가을', '겨울', '봄비', '단비', '구름', '노을', '미리'];
const plan = {}; for (let i = 0; i < 14; i++) { const d = add('2026-11-27', i); if (d > TODAY) break; plan[d] = 18 + (i * 5) % 8; }
const day = ds => { const k = plan[ds], set = {}; const gen = ROOMS.filter(r => !/^(3001|3002|3101|3102|2901)$/.test(r));
  for (let m = 0; m < k; m++) for (let j = 0; j < 9; j++) set[gen[m * 9 + j]] = MAIDS[m];
  set['3001'] = MAIDS[0];
  return { date: ds, src: 'app', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => [r, set[r] ? ['1', set[r], '', '', 1, 0] : ['', '', '', '', 0, 0]])), xl: {}, cards: MAIDS.map(n => ({ n, u: '9', in: false })), groups: [], roster: MAIDS, at: NOW }; };
const SEED = {};
Object.keys(plan).forEach(d => { SEED['jbr/' + d] = day(d); });
['2026-11-23', '2026-11-30', '2026-12-07'].forEach(m => { SEED['rmsched_hk/' + m] = { date: m, rm: [], all: MAIDS.map(n => ({ n, d: '', out: false })).concat([{ n: '퇴사분', out: true }, { n: '교육생1', out: false }]), mon: m, sum: {}, note: '', helpers: [] }; });
// 정비보조 근태: 날마다 2~3명 출근
{ let id = 0; Object.keys(plan).forEach((d, i) => ['보조가', '보조나', '보조다'].slice(0, 2 + i % 2).forEach(n => { const at = Date.parse(d + 'T08:30:00+09:00'); SEED['sup/' + d + '/rows/r' + (id++)] = { tab: '근태', row: [null, d, n, '출근', '더티'], at, clientAt: at, by: n }; })); }
// 객실 활동판: 진행 중 1개, 31~4층 중 앞쪽 240실 완료 (이번 주 60실)
SEED['acts/A2'] = { name: '시스템에어컨 정비 (복도)', kind: '복도', status: '진행', exclText: '' };
AX.corr.slice(0, 20).forEach((r, i) => { SEED['acts/A2/marks/' + r] = { s: '완료', at: Date.parse((i < 5 ? '2026-12-01' : '2026-12-08') + 'T10:00:00+09:00') }; });
SEED['acts/A3'] = { name: '카펫 샴푸', kind: '객실', status: '진행', exclText: '+410' };
['401', '410'].forEach(r => { SEED['acts/A3/marks/' + r] = { s: '완료', at: Date.parse('2026-12-08T10:00:00+09:00') }; });
SEED['acts/A1/marks/410'] = { s: '완료', at: Date.parse('2026-12-08T10:00:00+09:00') };   // 대상에서 뺀 칸에 남은 체크는 안 셈
SEED['acts/A1'] = { name: '비데 분리 세척', status: '진행', exclText: '' };
ROOMS.slice(0, 240).forEach((r, i) => { SEED['acts/A1/marks/' + r] = { s: i % 41 === 7 ? '이상' : '완료', at: i < 180 ? Date.parse('2026-12-01T10:00:00+09:00') : Date.parse('2026-12-08T10:00:00+09:00') }; });
const BOSS = { uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' };

// 가짜 엑셀 — Shift Log (작성일 · 작성자 · 카테고리 · 내용) · 스마트오더 V.2 (머리 줄 「상태」)

async function route(ctx) {
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (/xlsx\.full\.min\.js/.test(u)) return route.fulfill({ status: 200, contentType: 'application/javascript', body: '' });
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
    if (f.endsWith('/')) f += 'index.html';
    const file = (app === 'rm' && f === 'app/store.js') || (app === 'dirty' && f === 'store.js') ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
}
async function open(b, w, h) {
  const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: h || 900 } });
  await ctx.addInitScript(([s, u]) => { window.__seed = s; window.__live = 1; window.__hubFast = 1; sessionStorage.setItem('fu', JSON.stringify(u)); }, [SEED, BOSS]); await route(ctx);
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (/Error/.test(m.text()) && /warn|error/.test(m.type())) p.errs.push(m.text().slice(0, 160)); });   // 12/10: fit() 안 오류는 console.warn 으로만 나와서 여기서 잡음
  await p.clock.setFixedTime(new Date(NOW));
  return p;
}
const ready = async p => { await p.goto(BASE + 'hub/jbr/?view=week'); await p.waitForSelector('#wk .wk-prep', { timeout: 10000 }); await p.waitForFunction(() => document.querySelector('#wk .wk-acts, #wk .wk-note.err'), null, { timeout: 8000 }).catch(() => {}); await sleep(900); };
const txt = async (p, s) => (await p.locator(s).first().innerText()).replace(/\s+/g, ' ');

(async () => {
  const b = await chromium.launch(), rows = p => p.$$eval('#wk .wk-act', L => L.map(e => e.innerText.replace(/\s+/g, ' ')));
  for (const w of [1000, 1093, 1288, 1440]) { const p = await open(b, w); await ready(p); const R = await rows(p), f = n => R.find(x => x.includes(n)) || '';
    ok(/240 \/ 417실 · 이번 주 \+60/.test(f('비데')) && !/엘베홀/.test(f('비데')), w + ' 객실 활동 = 객실 417실만 — ' + f('비데').slice(0, 70));
    ok(/복도 구역 25\.0% 20 \/ 80곳 · 이번 주 \+15/.test(f('시스템에어컨')), w + ' 복도 구역 활동 = 80곳 — ' + f('시스템에어컨').slice(0, 70));
    ok(/4층 엘베홀 포함 0\.5% 2 \/ 418실 · 이번 주 \+2/.test(f('카펫')), w + ' 엘베홀을 일부러 넣은 활동은 표시 — ' + f('카펫').slice(0, 70));
    const o = await p.evaluate(() => ({ x: document.documentElement.scrollWidth - innerWidth, cut: [...document.querySelectorAll('#wk .wk-act *')].filter(e => e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).display !== 'inline').length })); ok(o.x <= 0 && !o.cut, w + ' 넘침 없음 ' + JSON.stringify(o));
    await p.locator('#wk .wk-acts').scrollIntoViewIfNeeded(); await p.locator('#wk .wk-card', { has: p.locator('.wk-acts') }).screenshot({ path: OUT + '/진도율_' + w + '.png' });
    if (w === 1288) { await p.click('[data-w="tab"][data-t="view"]'); await sleep(6000); const T = await p.evaluate(() => document.querySelector('#wk').innerText); ok(/시스템에어컨/.test(T) || await p.locator('.bdimg').count() >= 1, '보고서 보기 도면 장 있음'); await p.screenshot({ path: OUT + '/보고서.png', fullPage: true }); }
    ok(!p.errs.length, w + ' 오류 없음 ' + p.errs.slice(0, 2)); await p.context().close(); }
  await b.close(); console.log(pass + ' 통과 · ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
