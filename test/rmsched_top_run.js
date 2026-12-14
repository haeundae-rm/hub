// 📦 객실 수불서 (hub/subul/) 시험 (2026-12-09) — 가짜 저장소(메모리)로 실제 화면을 열어 봄
// 준비: hub · rm 저장소를 같은 폴더에 나란히 (/home/claude/hub, /home/claude/rm). ExcelJS 는 EXCELJS=경로 (없으면 엑셀 받기 시험 건너뜀)
// 실행: node test/subul_run.js
const { chromium } = require('playwright');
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
export async function del(p) { delete D[p]; }
export function listenQuery(c, w, cb) { setTimeout(() => cb(Object.keys(D).filter(k => k.startsWith(c + '/') && k.split('/').length === 2).map(k => ({ id: k.split('/')[1], data: cp(D[k]) }))), 0); return () => {}; }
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
  await p.goto('http://t.local/hub/rmsched/');
  return { p, ctx, errs };
}


(async () => {
  const browser = await chromium.launch();
  for (const vp of [{ width: 1400, height: 900 }, { width: 412, height: 860 }]) {
    const { p, errs, ctx } = await page(browser, { vp, touch: vp.width < 500 });
    await p.waitForTimeout(1500);
    const b = p.locator('#blankW'); if (await b.count()) { await b.click(); await p.waitForTimeout(800); }
    const dl = p.locator('#dlg button.pri'); if (await dl.count() && await dl.first().isVisible()) { await dl.first().click(); await p.waitForTimeout(800); }
    await p.waitForTimeout(800);
    ok(await p.locator('#chkSlot #chkBtn').count() === 1, vp.width + ' 점검 띠가 탭 줄에');
    ok(await p.locator('.wtools #wsub').count() === 1 && await p.locator('.wtools #brush').count() === 1, vp.width + ' 한 줄 도구');
    const tb = await p.locator('#tabs').boundingBox(), cb = await p.locator('#chkBtn').boundingBox();
    console.log('  tabs', JSON.stringify(tb), 'chk', JSON.stringify(cb));
    await p.locator('#chkBtn').click(); await p.waitForTimeout(300);
    ok(errs.length === 0, '오류 없음 ' + errs.join(' | '));
    await p.screenshot({ path: `/tmp/rms_${vp.width}.png` });
    await ctx.close();
  }
  await browser.close(); console.log(`${pass} 통과 · ${fail} 실패`);
})();
