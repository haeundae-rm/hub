// 🧖 사우나 직무 이름 왼쪽 · 「칸 모두 비우기」 시험 (2026-12-05) — node test/misched_wipe_run.js [사진 폴더]   (가명)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const PINDOC = { kind: 'hubpin', csv: '', salt: 'abc123', h: crypto.createHash('sha256').update('abc123:1234').digest('hex') };
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
const OUT = process.argv[2] || '/tmp/misched_wipe_shots'; fs.mkdirSync(OUT, { recursive: true });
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
  for (const w of [1000, 1093, 1288, 1440]) {
    const q = await page(b, { viewport: { width: w, height: 820 } }, 'boss', 'hub/misched/?p=sauna', seed());
    // 보기 탭: 완료본에 직무가 없어도 지금 명단의 직무가 이름 왼쪽에, 직무순
    if (!/month/.test(await q.evaluate(() => document.body.className))) { const v = await q.$('[data-view="month"]'); if (v) { await v.click(); await sleep(300); } }
    const names = await q.$$eval('td.nmc[class]', x => x.map(e => e.innerText.replace(/\s+/g, ' ').trim()).filter(t => !/이름|출근/.test(t)));
    ok(names[0].startsWith('캐셔') && names.slice(0, 2).every(t => /^캐셔/.test(t)) && names.slice(2, 4).every(t => /^남탕/.test(t)) && names.slice(4, 6).every(t => /^여탕/.test(t)), w + 'px 보기: 직무 이름 왼쪽 · 캐셔→남탕→여탕 (' + names.join(', ') + ')');
    await q.screenshot({ path: path.join(OUT, '1_보기_직무_' + w + '.png') });
    await q.click('[data-tab="edit"]'); await sleep(400);
    if (!/wide/.test(await q.evaluate(() => document.body.className))) { await q.click('[data-view="month"]'); await sleep(300); }
    ok(await q.$('[data-wipe]'), w + 'px 편성: 「칸 모두 비우기」 버튼 (소장)');
    await q.$eval('[data-wipe]', e => e.scrollIntoView({ block: 'center' })); await q.screenshot({ path: path.join(OUT, '2_비우기전_' + w + '.png') });
    if (w === 1288) {
      await q.click('[data-wipe]'); await sleep(900);
      const D = await doc(q, 'misched/sauna_2026-12');
      ok(D.rows.length === 7 && D.rows.every(r => r.v.length === 31 && r.v.every(c => c === '')), '비운 뒤 칸 모두 빈칸 · 7명 그대로');
      ok(D.rows.map(r => r.grp).join() === SG.join() && D.rows.map(r => r.name).join() === SN.join(), '이름 · 직무 그대로');
      ok(!D.sent && !D.pub, '편성 완료본도 지워짐');
      await q.evaluate(() => scrollTo(0, 0)); await q.screenshot({ path: path.join(OUT, '3_비운뒤_' + w + '.png') });
      await q.click('[data-undo]'); await sleep(900);
      ok((await doc(q, 'misched/sauna_2026-12')).rows[0].v[1] === 'A', '되돌리기로 살아남');
    }
    ok(!q.errs.length, w + 'px 오류 없음 ' + q.errs.join(' '));
    await q.context().close();
  }
  // 하우스키퍼 계정(근무자)에는 비우기 버튼 없음
  const PH = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
  const h = await page(b, PH, 'crew', 'hub/misched/?p=sauna', seed());
  await h.screenshot({ path: path.join(OUT, '4_휴대폰_보기.png') });
  await h.click('[data-tab="edit"]'); await sleep(400);
  ok(!(await h.$('[data-wipe]')), '근무자(근무자 앱)에겐 비우기 버튼 없음');
  ok(/^캐셔/.test((await h.innerText('.p .nm')).trim()), '휴대폰: 직무가 이름 왼쪽');
  const gb = await h.$$eval('.d.c-\\/', x => x.map(e => getComputedStyle(e).backgroundColor));
  ok(gb.length && gb.every(c => c === 'rgb(166, 166, 166)'), '휴무 칸 = 진한 회색 (하우스키퍼 근무표와 같은 색) ' + gb.length + '칸');
  await h.screenshot({ path: path.join(OUT, '5_휴대폰_편성.png') });
  // 12/5 소장님: 캐셔 빈칸 누르면 A · B 맨 위, 쉬는 날 · 기타 맨 아래
  await h.evaluate(() => scrollTo(0, 0));
  await h.click('[data-r="s1"][data-d="2"]'); await h.waitForSelector('.dlg .codes');
  const heads = await h.$$eval('.dlg .pkh', x => x.map(e => e.innerText)), firstRow = await h.$$eval('.dlg .codes.mine button', x => x.map(e => e.dataset.c));
  ok(firstRow[0] === 'A' && firstRow[1] === 'B' && /캐셔/.test(heads[0]) && /쉬는 날/.test(heads[heads.length - 1]), '캐셔 카드: A · B 맨 위, 쉬는 날 · 기타 맨 아래 (' + heads.join(' / ') + ')');
  await h.screenshot({ path: path.join(OUT, '7_캐셔_카드_폰.png') }); await h.click('.dlg [data-x]');
  await h.click('[data-r="s2"][data-d="2"]'); await h.waitForSelector('.dlg .codes');
  { const hh = await h.$$eval('.dlg .pkh', x => x.map(e => e.innerText)); ok(/쉬는 날/.test(hh[hh.length - 1]) && !/쉬는 날/.test(hh[0]), '남탕 카드도 근무조 위 · 쉬는 날 맨 아래 (' + hh.join(' / ') + ')'); }
  await h.screenshot({ path: path.join(OUT, '8_남탕_카드_폰.png') });
  await h.click('.dlg [data-x]');
  await h.context().close();
  const pb = await page(b, PH, 'boss', 'hub/misched/?p=sauna', seed());
  await pb.click('[data-tab="edit"]'); await sleep(400);
  ok(await pb.$('[data-wipe]'), '휴대폰 소장: 비우기 버튼');
  await pb.$eval('[data-wipe]', e => e.scrollIntoView({ block: 'center' })); await pb.screenshot({ path: path.join(OUT, '6_휴대폰_소장_비우기.png') });
  await pb.context().close();
  await b.close();
  console.log('\n' + pass + ' 통과 · ' + fail + ' 실패 · 사진 ' + OUT); process.exit(fail ? 1 : 0);
})();
