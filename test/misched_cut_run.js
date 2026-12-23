// － 사람 빼기 시험 (2026-12-23 소장님 「사람 추가는 있는데 뺄 수가 없네」) — node test/misched_cut_run.js [사진 폴더]   (가명)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
const OUT = process.argv[2] || '/tmp/misched_cut'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['강가을', '나봄', '도여름', '류하늘', '문새벽', '박이슬', '서다온', '안온유'], GRP = ['외부조', '외부조', '내부조', '내부조', '객실', '지원', '로비조', '공조'];
const now = new Date(Date.now() + 9 * 3600e3), Y = now.getUTCFullYear(), M = now.getUTCMonth();
const ymOf = n => new Date(Date.UTC(Y, M + n, 1)).toISOString().slice(0, 7), nd = ym => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5), 0)).getUTCDate();
const YM = ymOf(0), PREV = ymOf(-1), NEXT = ymOf(1);
const rows = (ym, sauna) => NAMES.map((n, i) => ({ id: 'm' + i, name: n, grp: sauna ? ['캐셔', '남탕', '여탕'][i % 3] : GRP[i], base: 'A', v: Array.from({ length: nd(ym) }, (_, d) => (d + i) % 7 === 0 ? (sauna ? '/' : '주') : 'A') }));
const mk = (part, ym) => { const r = rows(ym, part === 'sauna'), at = Date.now() - 864e5; return { part, ym, min: 0, sent: { at, by: '반장' }, pub: { at, by: '반장', rows: JSON.parse(JSON.stringify(r)) }, rows: r }; };
const SEED = { 'misched_crew/crewuid': { code: '0000', at: 1 }, ['misched/mihwa_' + YM]: mk('mihwa', YM), ['misched/mihwa_' + PREV]: mk('mihwa', PREV), ['misched/sauna_' + YM]: mk('sauna', YM) };
const WHO = { boss: { uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'x+admin@x' }, crew: { uid: 'crewuid', anon: true } };
async function page(b, vp, who, url) {
  const ctx = await b.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul' }, vp));
  await ctx.addInitScript(([s, w]) => { window.__seed = s; window.__dlgReal = 1; if (!sessionStorage.getItem('fu')) sessionStorage.setItem('fu', JSON.stringify(w)); }, [SEED, WHO[who]]);
  await ctx.route('**/*', async route => {
    const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/'); if (!f || f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/none', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.css$/.test(file) ? 'text/css' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e)));
  await p.goto(BASE + url); await sleep(700); return p;
}
const doc = (p, k) => p.evaluate(k => window.__seed[k], k), names = d => d.rows.map(r => r.name).join();
(async () => {
  const b = await chromium.launch(), K = 'misched/mihwa_' + YM;
  for (const w of [1000, 1093, 1288, 1440]) {
    const p = await page(b, { viewport: { width: w, height: 820 }, deviceScaleFactor: 2 }, 'boss', 'hub/misched/?p=mihwa');
    if (!(await p.$('table.g'))) { await p.click('[data-view="month"]'); await sleep(200); }
    ok(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0 && await p.isVisible('[data-cut]'), w + 'px 「사람 빼기」 보임 · 가로 넘침 없음');
    await p.$eval('[data-cut]', e => e.scrollIntoView({ block: 'center' })); await p.screenshot({ path: path.join(OUT, '1_한달표_' + w + '.png') });
    await p.click('[data-cut]'); await p.waitForSelector('.cutl');
    ok(await p.$eval('.cutgo', e => e.disabled), '아무도 안 고르면 빼기 못 누름');
    await p.click('.cutl [data-id="m1"]'); await p.click('.cutl [data-id="m4"]'); await p.click('.cutl [data-id="m5"]'); await p.click('.cutl [data-id="m5"]');
    ok(await p.innerText('.cutgo') === '2명 빼기', '고르기 · 다시 누르면 풀림');
    await p.screenshot({ path: path.join(OUT, '2_고르기_' + w + '.png') });
    await p.click('.cutgo'); await p.waitForSelector('.uid'); await p.screenshot({ path: path.join(OUT, '3_확인_' + w + '.png') });
    await p.click('.uid .bt button:not(.ok)'); await sleep(800);
    ok((await doc(p, K)).rows.length === 8 && await p.$('.cutl'), '취소하면 그대로');
    await p.click('.cutgo'); await p.click('.uid .ok'); await sleep(900);
    let D = await doc(p, K);
    ok(names(D) === '강가을,도여름,류하늘,박이슬,서다온,안온유' && D.sent.edited && D.pub.rows.length === 8 && !(await p.isVisible('#dlg')), '두 명 빠짐 · 저장 · 완료본은 다시 완료 전까지 그대로');
    ok(names(await doc(p, 'misched/mihwa_' + PREV)).split(',').length === 8, '지난달 그대로');
    if (w === 1288) {
      await p.click('[data-undo]'); await sleep(900); ok((await doc(p, K)).rows.length === 8, '되돌리기로 살아남');
      await p.click('td.nmc[data-person="m1"]'); await p.click('.dlg [data-del]'); await p.click('.uid .ok'); await sleep(900);
      ok((await doc(p, K)).rows.length === 7, '이름 눌러 「명단에서 빼기」도 됨');
      await p.click('.pcbar [data-send]'); await sleep(900); ok(!(await doc(p, K)).pub.rows.some(r => r.name === '나봄'), '다시 완료하면 근무자 화면에서도 빠짐');
      await p.click('[data-mon="1"]'); await sleep(600); await p.click('[data-new]'); await sleep(900);
      D = await doc(p, 'misched/mihwa_' + NEXT); ok(D.rows.length === 7 && !names(D).includes('나봄'), '다음 달 새로 만들면 빠진 명단으로');
    }
    ok(!p.errs.length, w + ' 오류 없음 ' + p.errs.join(' | ')); await p.context().close();
  }
  const PH = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
  const h = await page(b, PH, 'boss', 'hub/misched/?p=mihwa');
  await h.$eval('[data-cut]', e => e.scrollIntoView({ block: 'center' })); await h.screenshot({ path: path.join(OUT, '4_폰.png') });
  await h.click('[data-cut]'); await h.click('.cutl [data-id="m2"]'); await h.screenshot({ path: path.join(OUT, '5_폰_고르기.png') });
  await h.click('.cutgo'); await h.click('.uid .ok'); await sleep(900); ok((await doc(h, K)).rows.length === 7 && !h.errs.length, '휴대폰에서도 빠짐'); await h.context().close();
  const c = await page(b, PH, 'crew', 'hub/misched/?p=sauna'); await c.click('[data-tab="edit"]'); await sleep(300);
  ok(await c.$('[data-add]') && !(await c.$('[data-cut]')), '사우나 근무자에게는 빼기 단추 안 보임'); await c.context().close();
  const s = await page(b, PH, 'boss', 'hub/misched/?p=sauna'); ok(await s.$('[data-cut]'), '사우나 소장에게는 보임'); await s.context().close();
  await b.close(); console.log(`\n${pass} 통과 · ${fail} 실패 · 사진 ${OUT}`); process.exit(fail ? 1 : 0);
})();
