// 🧖 사우나 아르바이트 기본 휴무 시험 (2026-12-05) — node test/misched_alba_run.js [사진 폴더]   (가명)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const PINDOC = { kind: 'hubpin', csv: '', salt: 'abc123', h: crypto.createHash('sha256').update('abc123:1234').digest('hex') };
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
const OUT = process.argv[2] || '/tmp/misched_alba_shots'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['강가을', '나봄', '도여름', '류하늘', '문새벽', '박이슬'], GRP = ['외부조', '외부조', '내부조', '내부조', '로비조', '공조'], BASES = ['A', 'A1', 'C', 'E', 'A', 'D'];
// 11월(30일): 사람마다 주휴 요일 하나 · 가끔 연차
const nov = i => Array.from({ length: 30 }, (_, d) => { const wd = new Date(Date.UTC(2026, 10, d + 1)).getUTCDay(); return wd === (i % 6) + 1 ? '주' : d === 10 + i ? '연' : BASES[i]; });
const SEED = {
  'misched_crew/crewuid': { code: '0000', at: 1 },
  'misched/pin': PINDOC,
  'misched/mihwa_2026-11': { part: 'mihwa', ym: '2026-11', min: 4, sent: { at: 1764000000000, by: '반장' }, rows: NAMES.map((n, i) => ({ id: 'm' + i, name: n, grp: GRP[i], base: BASES[i], v: nov(i) })) },
  'misched/sauna_2026-12': { part: 'sauna', ym: '2026-12', min: 5, sent: null, pub: null, rows: NAMES.slice(0, 5).map((n, i) => ({ id: 's' + i, name: n, grp: '', base: ['A', 'B', 'C'][i % 3], v: Array.from({ length: 31 }, (_, d) => (d + i) % 7 === 0 ? '/' : ['A', 'B', 'C'][i % 3]) })) }
};
const WHO = { cs: { uid: 'csuid', anon: false, email: 'unieshaeundae+cs@gmail.com' }, boss: { uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'x+admin@x' }, hk: { uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'x+hk@x' }, crew: { uid: 'crewuid', anon: true } };   // 12/6: 하우스키퍼 = 보기만 → 편성 시험은 근무자 앱(crew)으로
async function page(b, vp, who, url, seed) {
  const ctx = await b.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul' }, vp));
  await ctx.addInitScript(([s, w]) => { window.__seed = s; if (w && !sessionStorage.getItem('fu')) sessionStorage.setItem('fu', JSON.stringify(w)); window.confirm = () => true; }, [seed || SEED, WHO[who] || null]);
  await ctx.route('**/*', async route => {
    const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/') || f === '') f += 'index.html';
    if (!ROOT[app]) return route.fulfill({ status: 404, body: 'nf' });
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app], f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); p.on('dialog', d => d.accept());
  await p.goto(BASE + url); await sleep(700); return p;
}
const doc = (p, k) => p.evaluate(k => window.__seed[k], k);
// 예전(빈칸 시작 전)에 만들어져 글자가 채워진 사우나 12월 · 완료본에는 직무 없음 · 지금 명단에 직무 고름
const SN = ['가람', '나래', '다솜', '라온', '마루', '바다', '새봄'], SG = ['여탕', '캐셔', '남탕', '캐셔', '남탕', '여탕', ''];
const rows = SN.map((n, i) => ({ id: 's' + i, name: n, grp: SG[i], base: 'A', v: Array.from({ length: 31 }, (_, d) => (d + i) % 7 === 0 ? '/' : ['A', 'B', 'C'][i % 3]) }));
const OLD = { part: 'sauna', ym: '2026-12', min: 0, sent: { at: 1764900000000, by: '근무자' }, pub: { at: 1764900000000, by: '근무자', rows: rows.map(r => Object.assign({}, r, { grp: '' })) }, rows };
const seed = () => Object.assign({}, SEED, { 'misched/sauna_2026-12': JSON.parse(JSON.stringify(OLD)) });
(async () => {
  const b = await chromium.launch();
  // 빈칸 달(이미 몇 칸 적힘) · 소장 · 1288px
  const BL = JSON.parse(JSON.stringify(OLD)); BL.sent = null; BL.pub = null; BL.rows.forEach(r => { r.v = r.v.map(() => ''); }); BL.rows[6].v[2] = 'A'; BL.rows[6].v[9] = 'B';
  for (const w of [1000, 1093, 1288, 1440]) {
    const q = await page(b, { viewport: { width: w, height: 820 } }, 'boss', 'hub/misched/?p=sauna', Object.assign(seed(), { 'misched/sauna_2026-12': JSON.parse(JSON.stringify(BL)) }));
    if (!/wide/.test(await q.evaluate(() => document.body.className))) { await q.click('[data-view="month"]'); await sleep(300); }
    await q.click('td.nmc[data-person="s6"]'); await q.waitForSelector('#pAlba');
    if (w === 1288) await q.screenshot({ path: path.join(OUT, '1_사람카드_알바_' + w + '.png') });
    await q.check('#pAlba'); await q.click('.dlg [data-ok]'); await sleep(900);
    const D = await doc(q, 'misched/sauna_2026-12'), r = D.rows.find(x => x.id === 's6');
    ok(r.alba === true && r.v[2] === 'A' && r.v[9] === 'B' && r.v.filter(c => c === '/').length === 29, w + 'px 켜면 빈칸만 휴무 · 적힌 칸 그대로');
    ok(D.rows.filter(x => x.id !== 's6').every(x => x.v.every(c => c === '')), w + 'px 다른 분은 그대로 빈칸');
    ok(/단기/.test(await q.innerText('td.nmc[data-person="s6"]')), w + 'px 이름 옆 「단기」');
    await q.evaluate(() => scrollTo(0, 0)); await q.screenshot({ path: path.join(OUT, '2_한달표_' + w + '.png') });
    ok(!q.errs.length, w + 'px 오류 없음 ' + q.errs.join(' '));
    await q.context().close();
  }
  // 휴대폰: 알바 칸 누르면 근무조가 위, 출근 넣기
  const PH = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
  const A = JSON.parse(JSON.stringify(BL)); A.rows[6].alba = true; A.rows[6].v = A.rows[6].v.map(c => c || '/');
  const h = await page(b, PH, 'crew', 'hub/misched/?p=sauna', Object.assign(seed(), { 'misched/sauna_2026-12': A }));
  await h.click('[data-tab="edit"]'); await sleep(400);
  await h.$eval('[data-r="s6"][data-d="4"]', e => e.scrollIntoView({ block: 'center' })); await h.screenshot({ path: path.join(OUT, '3_휴대폰_알바줄.png') });
  await h.click('[data-r="s6"][data-d="4"]'); await h.waitForSelector('.dlg .codes'); await h.click('.dlg [data-c="A"]'); await sleep(500);
  ok((await doc(h, 'misched/sauna_2026-12')).rows[6].v[3] === 'A', '휴대폰: 출근 날만 A 넣기');
  ok(!h.errs.length, '휴대폰 오류 없음 ' + h.errs.join(' '));
  await h.context().close();
  // 새 달: 알바는 휴무를 깔고 시작
  const s11 = Object.assign(JSON.parse(JSON.stringify(A)), { ym: '2026-11' }); s11.rows.forEach(r => { r.v = r.v.slice(0, 30); });
  const n = await page(b, PH, 'crew', 'hub/misched/?p=sauna', Object.assign(seed(), { 'misched/sauna_2026-12': null, 'misched/sauna_2026-11': s11 }));
  await n.click('[data-tab="edit"]'); await sleep(400); await n.click('[data-new]'); await sleep(900);
  const ND = await doc(n, 'misched/sauna_2026-12');
  ok(ND.rows[6].alba && ND.rows[6].v.every(c => c === '/') && ND.rows.slice(0, 6).every(r => r.v.every(c => c === '')), '새 달: 알바 = 모두 휴무, 다른 분 = 빈칸');
  await n.context().close();
  await b.close();
  console.log('\n' + pass + ' 통과 · ' + fail + ' 실패 · 사진 ' + OUT); process.exit(fail ? 1 : 0);
})();
