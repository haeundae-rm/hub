// 🔁 냉장고 · TV 교체 이력 시험 (2026-12-28) — 실행: node test/tvfr_log_run.js (EXCELJS=경로 있으면 엑셀에 안 나가는지도 봄)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), EX = process.env.EXCELJS || '';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const T = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png' };
const FAKE = `export const SERVER_TIME = 1; export const kind = 'fake'; const D = window.__DB = window.__DB || {}; const cp = x => x == null ? null : JSON.parse(JSON.stringify(x));
export function onUser(cb) { setTimeout(() => cb({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', email: 'unieshaeundae+hk@gmail.com', anon: false }), 0); return () => {}; }
export async function signInAnon() {} export async function signInEmail() {} export async function signOut() {} export async function idToken() { return ''; }
export async function get(p) { return cp(D[p]); } export async function set(p, d) { D[p] = cp(d); } export async function getQuery() { return []; }`;
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1600, height: 1200 }, timezoneId: 'Asia/Seoul', acceptDownloads: true }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e)));
  await p.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.pathname.includes('exceljs') && EX) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(EX) });
    if (u.hostname !== 't.local') return r.abort();
    if (u.pathname === '/rm/app/store.js') return r.fulfill({ contentType: 'text/javascript', body: FAKE });
    let f = path.join(ROOT, u.pathname); if (f.endsWith('/')) f += 'index.html';
    return fs.existsSync(f) ? r.fulfill({ contentType: T[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' });
  });
  await p.goto('http://t.local/hub/subul/?doc=tvfr'); await p.waitForSelector('.rlog');
  const log = async () => { await p.waitForTimeout(1300); const d = await p.evaluate(() => window.__DB['subul/att_tvfr']); return (d && JSON.parse(d.json).l) || []; };
  const pick = async (room, v) => {
    const a = await p.evaluate(r => { const td = [...document.querySelectorAll('#attWrap td[data-a]')].find(x => x.textContent === r); const m = /([A-Z]+)(\d+)/.exec(td.dataset.a); return m[1] + (+m[2] + 1); }, room);
    await p.click(`#attWrap td[data-a="${a}"]`); await p.click(`#dlgB .attopt button[data-o="${v}"]`); return a;
  };
  ok((await p.textContent('.rlog')).includes('아직 이력이 없어요'), '처음엔 빈 이력');
  await pick('2607', '65_LG'); let l = await log();
  ok(l.length === 1 && l[0].r === '2607' && l[0].o === '50_삼성' && l[0].n === '65_LG' && /^\d{4}-\d\d-\d\d$/.test(l[0].d) && /^\d\d:\d\d$/.test(l[0].t) && l[0].by === '하우스키퍼', '기종 바꾸면 자동 기록 ' + JSON.stringify(l[0]));
  await pick('2607', '43_삼성'); l = await log(); ok(l.length === 1 && l[0].n === '43_삼성' && l[0].o === '50_삼성', '10분 안에 다시 고르면 같은 줄을 고침');
  await pick('2607', '50_삼성'); ok((await log()).length === 0, '원래대로 돌리면 줄이 지워짐');
  await pick('2607', '65_LG'); await pick('2901 (PS)', '65_삼성'); l = await log(); ok(l.length === 2 && l[1].r === '2901', '다른 호실은 새 줄');
  await p.click('#attUndo'); ok((await log()).length === 1, '되돌리기 → 이력도 같이 되돌아감');
  await p.click('.rlog tr[data-rl]'); await p.fill('#rl_m', '전원 불량'); await p.click('#dlgA .pri'); l = await log(); ok(l[0].m === '전원 불량', '비고 적기');
  await p.click('[data-rladd]'); await p.fill('#rl_d', '2026-11-03'); await p.fill('#rl_r', '1513호'); await p.fill('#rl_o', '43_LG'); await p.fill('#rl_n', '43_삼성'); await p.click('#dlgA .pri');
  l = await log(); ok(l.length === 2 && l[1].r === '1513' && (await p.locator('.rlog tr[data-rl]').last().innerText()).includes('1513'), '지난 이력 직접 추가 · 날짜순');
  await p.evaluate(() => document.querySelector('.rlog').scrollIntoView({ block: 'center' })); await p.screenshot({ path: '/tmp/tv.png' });
  if (EX) {
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#attDl')]); await dl.saveAs('/tmp/tvfr.xlsx');
    const wb = new (require(EX.replace(/dist.*$/, '')).Workbook)(); await wb.xlsx.readFile('/tmp/tvfr.xlsx'); let t = ''; wb.eachSheet(w => w.eachRow(r => r.eachCell(c => { t += c.text + '|'; })));
    ok(t.includes('요약') && !/교체 이력|전원 불량|기록자/.test(t), '엑셀 파일에는 교체 이력이 없음');
  }
  await p.emulateMedia({ media: 'print' }); ok(!(await p.locator('.rlog').isVisible()), '인쇄 · PDF 에도 안 나옴'); await p.emulateMedia({ media: 'screen' });
  await p.click('#attTabs button:has-text("냉장고")'); await p.waitForSelector('.rlog'); ok((await p.textContent('.rlog')).includes('이력이 없어요'), '냉장고 이력은 따로');
  const a = await p.evaluate(() => [...document.querySelectorAll('#attWrap td.e')].find(x => x.textContent === '하이얼 대').dataset.a);
  await p.click(`#attWrap td[data-a="${a}"]`); await p.check('#attMk').catch(() => {}); await p.click('#dlgB .attopt button[data-o="대우 대"]'); await p.click('#dlgA .pri');
  l = await log(); ok(l.length === 3 && l[2].s === '냉장고 현황' && l[2].n === '대우 대', '냉장고 자동 기록');
  await p.evaluate(() => document.querySelector('.rlog').scrollIntoView({ block: 'center', inline: 'end' })); await p.screenshot({ path: '/tmp/fr.png' });
  await p.reload(); await p.waitForSelector('#attWrap table');
  ok(!errs.length, '오류 없음 ' + errs.join(' | '));
  await b.close(); console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
