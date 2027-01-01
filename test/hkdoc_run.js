// 📦 객실 수불서 (hub/subul/) 시험 (2026-12-09) — 가짜 저장소(메모리)로 실제 화면을 열어 봄
// 준비: hub · rm 저장소를 같은 폴더에 나란히 (/home/claude/hub, /home/claude/rm). ExcelJS 는 EXCELJS=경로 (없으면 엑셀 받기 시험 건너뜀)
// 실행: node test/subul_run.js
const { chromium } = require('playwright');
const MON = (+new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Seoul' }).slice(5, 7)) + '월';   // 오늘 달 (하우스키퍼는 이번 달 시트가 먼저)
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const T = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };
const FAKE = `export const SERVER_TIME = { __server: 1 }; export const kind = 'fake';
const D = window.__DB = window.__DB || {};
const cp = x => x == null ? null : JSON.parse(JSON.stringify(x));
export function onUser(cb) { setTimeout(() => cb(window.__USER === undefined ? { uid: 'Fz4T5ZzIxShOdVkNpF9gzMmOLED2', email: 'unieshaeundae+sub@gmail.com', anon: false } : window.__USER), 0); return () => {}; }
export async function signInAnon() {} export async function signInEmail() {} export async function signOut() {} export async function idToken() { return ''; }
export async function get(p) { return cp(D[p]); }
export async function set(p, d) { window.__writes = (window.__writes || 0) + 1; D[p] = cp(d); }
export async function getQuery(c, w) { return Object.keys(D).filter(k => k.startsWith(c + '/') && k.split('/').length === 2 && (w || []).every(([f, , v]) => D[k][f] === v)).map(k => ({ id: k.split('/')[1], data: cp(D[k]) })); }
`;
const EXCELJS = process.env.EXCELJS || '/home/claude/work/nodetest/node_modules/exceljs/dist/exceljs.min.js';

async function page(browser, opt = {}) {
  const ctx = await browser.newContext({ viewport: opt.vp || { width: 1280, height: 900 }, hasTouch: !!opt.touch, isMobile: !!opt.touch, timezoneId: 'Asia/Seoul', acceptDownloads: true });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(String(e)));
  await p.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') return r.fulfill({ status: 200, body: '' });
    if (u.hostname === 'cdn.jsdelivr.net' && u.pathname.includes('exceljs')) return fs.existsSync(EXCELJS) ? r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(EXCELJS) }) : r.abort();
    if (u.hostname === 'cdn.jsdelivr.net' && /tesseract/.test(u.pathname)) {   // 무료 글자인식: 이 컴퓨터에 받아 둔 파일로 (없으면 막힘)
      const base = path.basename(u.pathname); const OCR = process.env.OCR_DIR || '/home/claude/ocr/node_modules';
      const f = u.pathname.includes('@tesseract.js-data/') ? path.join(OCR, '@tesseract.js-data', u.pathname.split('@tesseract.js-data/')[1].split('/')[0], '4.0.0_best_int', base)
        : u.pathname.includes('tesseract.js-core') ? path.join(OCR, 'tesseract.js-core', base) : path.join(OCR, 'tesseract.js/dist', base);
      return fs.existsSync(f) ? r.fulfill({ status: 200, contentType: base.endsWith('.wasm') ? 'application/wasm' : base.endsWith('.js') ? 'text/javascript' : 'application/octet-stream', body: fs.readFileSync(f) }) : r.abort();
    }
    if (u.hostname !== 't.local') return r.abort();
    if (u.pathname === '/rm/app/store.js') return r.fulfill({ status: 200, contentType: 'text/javascript', body: FAKE });
    let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html';
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: T[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  if (opt.init) await p.addInitScript(opt.init);
  await p.goto('http://t.local/hub/subul/' + (opt.url ?? (opt.hash ?? '#s1')));
  return { p, ctx, errs };
}


(async () => {
  const browser = await chromium.launch();
  const HK = "window.__USER = { uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', email: 'unieshaeundae+hk@gmail.com', anon: false };";
  console.log('1) 하우스키퍼 ?doc=water');
  let { p, errs, ctx } = await page(browser, { url: '?doc=water', init: HK, vp: { width: 412, height: 860 }, touch: true });
  await p.waitForSelector('#attWrap table', { timeout: 15000 });
  ok(await p.locator('#v-att').isVisible() && await p.locator('#place').isHidden() && await p.locator('#menu button[data-m]').count() === 4 && await p.locator('#menu button[data-m="water"][aria-pressed=true]').count() === 1, '생수 서류 + 위쪽 서류 버튼 4개 (생수 · 냉장고TV · 폐기 체크리스트 · 고객 대여물품)');
  ok(await p.locator('#attUp').isVisible() && await p.locator('#attPaint').isVisible() && await p.locator('#attMg').isVisible() && await p.locator('#attDl').isVisible(), '도구 줄: 엑셀 받기 · 사진 · 색칠 · 합치기 (소장 화면과 같음)');
  await p.click('#menu button[data-m="rent"]'); await p.waitForSelector('#attWrap td[data-a="Q16"]');
  ok((await p.textContent('.top h1')).includes('고객 대여물품') && /doc=rent/.test(await p.evaluate(() => location.search)), '버튼으로 고객 대여물품으로 옮김 (주소도 ?doc=rent)');
  await p.screenshot({ path: '/tmp/hk_tools.png' });
  await p.click('#menu button[data-m="water"]'); await p.waitForSelector('#attWrap table');
  ok((await p.textContent('.top h1')).includes('생수'), '제목 ' + await p.textContent('.top h1'));
  ok(await p.locator('#attTabs button[aria-selected=true]').innerText() === MON, '이번 달 시트: ' + await p.locator('#attTabs button[aria-selected=true]').innerText());
  ok(await p.getAttribute('.top a.back', 'href') === '../#hk', '뒤로 = 허브 하우스키퍼');
  // 1일 입고 칸 B5 에 값 넣기
  await p.evaluate(() => { const td = document.querySelector('#attWrap td[data-a="B5"]'); td.click(); });
  await p.waitForTimeout(300);
  const inp = p.locator('#attWrap input'); 
  if (await inp.count()) { await inp.fill('24'); await inp.press('Enter'); } else console.log('   (입력칸 못 찾음)');
  await p.waitForTimeout(1600);
  const db = await p.evaluate(() => window.__DB['subul/att_water']);
  ok(db && db.by === '하우스키퍼' && JSON.parse(db.json).v[MON] && JSON.parse(db.json).v[MON].B5 == 24, '저장: ' + (db && db.json.slice(0, 80)));
  ok(!(await p.evaluate(() => Object.keys(window.__DB).some(k => k === 'subul/meta'))), '수불서 본문은 안 건드림');
  await p.screenshot({ path: '/tmp/hk_water.png', fullPage: false });
  const saved = db;
  ok(!errs.length, '오류 없음 ' + errs.join(' | '));
  await ctx.close();

  console.log('2) 부소장 수불서에서 같은 자료 보임');
  ({ p, errs, ctx } = await page(browser, { hash: '#att-water', init: 'window.__DB = ' + JSON.stringify({ 'subul/att_water': saved }) + ';' }));
  await p.waitForSelector('#attWrap table', { timeout: 15000 });
  await p.click('#attTabs button[data-s="'+MON+'"]').catch(() => {});
  const v = await p.locator('#attWrap td[data-a="B5"]').innerText();
  ok(v.trim() === '24', MON + ' 1일 입고 = ' + v);
  // 다른 사람이 고친 값 → 다시 열 때 반영
  await p.evaluate(M => { const d = JSON.parse(window.__DB['subul/att_water'].json); d.v[M].B6 = 10; window.__DB['subul/att_water'] = { json: JSON.stringify(d), by: '하우스키퍼' }; }, MON);
  await p.click('#menu button[data-m="amen"]'); await p.waitForTimeout(400); await p.click('#menu button[data-m="water"]'); await p.waitForTimeout(600);
  await p.click('#attTabs button[data-s="'+MON+'"]').catch(() => {});
  ok((await p.locator('#attWrap td[data-a="B6"]').innerText()).trim() === '10', '하우스키퍼가 새로 적은 값도 다시 열면 보임');
  ok(!errs.length, '오류 없음 ' + errs.join(' | '));
  await ctx.close();

  console.log('3) 하우스키퍼 tvfr · 일반 수불서는 막힘');
  ({ p, errs, ctx } = await page(browser, { url: '?doc=tvfr', init: HK }));
  await p.waitForSelector('#attWrap table', { timeout: 15000 });
  ok((await p.textContent('.top h1')).includes('냉장고'), '냉장고 · TV 화면');
  await p.screenshot({ path: '/tmp/hk_tvfr.png' });
  await ctx.close();
  ({ p, errs, ctx } = await page(browser, { url: '?doc=linen', init: HK }));
  await p.waitForSelector('#attWrap table', { timeout: 15000 });
  ok((await p.textContent('.top h1')).includes('폐기 체크리스트') && (await p.textContent('.ttl h1')) === '폐기 체크리스트', '폐기 체크리스트 화면');
  await p.screenshot({ path: '/tmp/hk_linen.png' });
  ok((await p.locator('#attWrap td[data-a="AD3"]').innerText()).includes('비고'), '비고 칸 머리');
  await p.evaluate(() => document.querySelector('#attWrap td[data-a="AD5"]').click()); await p.waitForTimeout(300);
  { const i = p.locator('#attWrap input, #attWrap textarea'); await i.fill('베개커버 2장 오염 (항목 없음)'); await i.press('Enter'); }
  await p.waitForTimeout(1600);
  { const d = await p.evaluate(() => window.__DB['subul/att_linen']); ok(d && JSON.parse(d.json).v[MON].AD5 === '베개커버 2장 오염 (항목 없음)', '비고 저장: ' + (d && d.json.slice(0, 90))); }
  ok((await p.locator('#attWrap td[data-a="AD5"]').innerText()).includes('베개커버'), '비고 보임');
  await p.evaluate(() => document.querySelector('#attWrap td[data-a="AD5"]').scrollIntoView({ inline: 'center' }));
  await p.screenshot({ path: '/tmp/hk_linen_remark.png' });
  ok(!errs.length, '오류 없음 ' + errs.join(' | '));
  await ctx.close();
  // 12/16: 🧳 고객 대여물품 (매일 기록) — 전수조사에서 보관 장소 고르면 종합 수가 바뀜
  ({ p, errs, ctx } = await page(browser, { url: '?doc=rent', init: HK }));
  await p.waitForSelector('#attWrap table', { timeout: 15000 });
  ok((await p.textContent('.top h1')).includes('고객 대여물품'), '고객 대여물품 화면');
  await p.click('#attTabs button:has-text("전수 조사")'); await p.waitForSelector('#attWrap td[data-a="H57"]');
  await p.click('#attWrap td[data-a="H57"]'); await p.click('#dlgB .attopt button[data-o="15F"]'); await p.waitForTimeout(1600);
  { const d = await p.evaluate(() => window.__DB['subul/att_rent']); ok(d && JSON.parse(d.json).v['전수조사'].H57 === '15F', '하우스키퍼: 범보의자 5번 15F 저장'); }
  await p.click('#attTabs button:has-text("종합")'); await p.waitForSelector('#attWrap td[data-a="E22"]');
  ok((await p.locator('#attWrap td[data-a="E22"]').innerText()).trim() === '3', '종합 범보의자 15F 3 (저절로)');
  await p.setViewportSize({ width: 390, height: 844 }); await p.click('#attTabs button:has-text("전수 조사")'); await p.waitForTimeout(500);
  await p.screenshot({ path: '/tmp/hk_rent.png' });
  ok(!errs.length, '오류 없음 ' + errs.join(' | '));
  await ctx.close();
  ({ p, errs, ctx } = await page(browser, { hash: '#s1', init: HK }));
  await p.waitForTimeout(800);
  ok(await p.locator('#loginBox').isVisible() && await p.locator('#appBox').isHidden(), '하우스키퍼가 그냥 수불서 열면 로그인 화면');
  await ctx.close();
  await browser.close();
  console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
