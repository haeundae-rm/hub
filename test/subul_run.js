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
    if (u.hostname !== 't.local') return r.abort();
    if (u.pathname === '/rm/app/store.js') return r.fulfill({ status: 200, contentType: 'text/javascript', body: FAKE });
    let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html';
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: T[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  if (opt.init) await p.addInitScript(opt.init);
  await p.goto('http://t.local/hub/subul/' + (opt.hash ?? '#s1'));
  return { p, ctx, errs };
}

(async () => {
  const browser = await chromium.launch();
  console.log('1) 부소장 로그인 → 처음 자료(11월 마감)');
  let { p, errs } = await page(browser);
  await p.waitForSelector('#sheetwrap tr[data-id]', { timeout: 15000 });
  ok((await p.textContent('#month')).includes('11월 마감본'), '달 표시: ' + await p.textContent('#month'));
  ok(await p.locator('#sheetwrap tr[data-id]').count() > 100, '소모품 표 줄 ' + await p.locator('#sheetwrap tr[data-id]').count());
  const tot = async () => p.evaluate(() => { const S = window.Subul; return null; });
  // 소모품 TOTAL 행
  const totalText = async () => p.locator('#sheetwrap tr', { hasText: '소모품TOTAL' }).innerText();
  ok((await totalText()).includes('33,582,852'), '소모품 TOTAL 당월재고 33,582,852');

  ok((await p.textContent('.top h1')).includes('객실/사우나 수불서') && (await p.textContent('.ttl h1')) === '객실/사우나 수불서', '허브 모양 머리 · 이름 「객실/사우나 수불서」');
  await p.click('#pSauna'); ok(await p.locator('#menu button[data-m="sso"]').isVisible() && await p.locator('#tabs').isHidden(), '사우나 고르면 소모품 · 저장품 메뉴');
  await p.click('#pRoom'); ok(await p.locator('#roomBox').isVisible() && await p.locator('#menu.big').count() === 1, '객실로 돌아옴 (메뉴)'); await p.click('#menu button[data-m="subul"]'); await p.waitForSelector('#sheetwrap tr[data-id]');
  await p.screenshot({ path: '/tmp/subul_desktop.png' });
  console.log('2) 입고 입력 → 금액 · TOTAL 다시 계산 · 저장');
  const cell = p.locator('#sheetwrap tr[data-id]', { hasText: '헤어캡' }).locator('td.e[data-k="2"]');
  await cell.click(); await p.keyboard.type('10'); await p.keyboard.press('Enter');
  await p.waitForTimeout(1800);
  ok((await totalText()).includes('33,584,852'), '헤어캡 입고 10 × 200 → TOTAL 33,584,852');
  const db = await p.evaluate(() => Object.keys(window.__DB));
  ok(db.includes('subul/s1') && db.includes('subul/meta'), '저장: ' + db.join(', '));
  const meta = await p.evaluate(() => window.__DB['subul/meta']);
  ok(meta && meta.month === '2026-11' && meta.by === '부소장' && Object.keys(meta).every(k => ['month', 'open', 'nextId', 'erp', 'log', 'flags', 'by', 'at'].includes(k)), 'meta 칸이 규칙 목록 안 (v41)');
  const s1 = await p.evaluate(() => window.__DB['subul/s1']);
  ok(s1 && typeof s1.json === 'string' && s1.json.length < 1000000 && Object.keys(s1).every(k => ['json', 'by', 'at'].includes(k)), '시트 문서 칸 · 크기 규칙 안');
  await p.keyboard.press('Escape'); await p.keyboard.press('Control+z'); await p.waitForTimeout(400);
  ok((await totalText()).includes('33,582,852'), '수불서도 Ctrl+Z 로 되돌리기 (TOTAL 33,582,852)');
  await cell.click(); await p.keyboard.type('10'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); await p.waitForTimeout(1800);

  console.log('3) 다시 열면 저장된 것으로');
  const saved = await p.evaluate(() => JSON.stringify(window.__DB));
  await p.context().close();
  ({ p, errs: e2 } = await page(browser, { init: `window.__DB = ${saved};` }));
  await p.waitForSelector('#sheetwrap tr[data-id]', { timeout: 15000 });
  ok((await p.locator('#sheetwrap tr', { hasText: '소모품TOTAL' }).innerText()).includes('33,584,852'), '저장된 입고 그대로');

  console.log('4) 검수 탭');
  await p.click('#tabs button[data-k="sum"]');
  ok(await p.locator('#checks tr').count() === 8, '검수 7줄');

  console.log('4-1) 자료 백업 받기 → 빈 저장소에서 불러오기');
  const [bk] = await Promise.all([p.waitForEvent('download', { timeout: 10000 }), p.click('#bkSave')]);
  await bk.saveAs('/tmp/subul_backup.json');
  const bj = JSON.parse(fs.readFileSync('/tmp/subul_backup.json', 'utf8'));
  ok(bj.app === 'subul' && bj.book && bj.book.sheets.length === 5, '백업 파일 형식 (시트 5개)');
  {
    const q = await page(browser, { init: `window.__DB = {};` });
    await q.p.waitForSelector('#sheetwrap tr[data-id]', { timeout: 15000 });
    await q.p.click('#tabs button[data-k="sum"]');
    await q.p.setInputFiles('#bkIn', '/tmp/subul_backup.json');
    await q.p.click('#dlgA button:has-text("불러오기")'); await q.p.waitForTimeout(1600);
    await q.p.click('#tabs button[data-k="s1"]');
    ok((await q.p.locator('#sheetwrap tr', { hasText: '소모품TOTAL' }).innerText()).includes('33,584,852'), '불러온 뒤 TOTAL 33,584,852 (헤어캡 입고 포함)');
    ok(await q.p.evaluate(() => !!(window.__DB['subul/s1'] && window.__DB['subul/meta'])), '불러온 자료 저장됨');
    ok(!q.errs.length, '백업 화면 오류 없음' + (q.errs.length ? ': ' + q.errs.join(' | ') : ''));
    await q.ctx.close();
  }
  console.log('5) 엑셀 받기');
  if (fs.existsSync(EXCELJS)) {
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), p.click('#dl')]);
    const f = '/tmp/subul_test.xlsx'; await dl.saveAs(f);
    ok(/^(2026년 11월 객실 수불마감서\.xlsx|download)$/.test(dl.suggestedFilename()) && fs.statSync(f).size > 50000, '파일 ' + fs.statSync(f).size + 'B (Playwright 는 한글 blob 이름을 download 로 보여 줌 — 실제 크롬은 2026년 11월 객실 수불마감서.xlsx)');
  } else console.log('  (ExcelJS 없음 — 건너뜀)');

  console.log('6) 월 마감 이월');
  await p.click('#roll'); await p.click('#dlgA button:has-text("이월하기")'); await p.waitForTimeout(1600);
  ok((await p.textContent('#month')).includes('12월 작성 중'), '달: ' + await p.textContent('#month'));
  await p.click('#tabs button[data-k="s1"]');
  const tr = await p.locator('#sheetwrap tr', { hasText: '소모품TOTAL' }).innerText();
  ok(tr.includes('33,584,852'), '전월이월 = 지난달 당월재고');
  const memo = await p.evaluate(() => JSON.parse(window.__DB['subul/s1'].json).memos);
  ok(Object.values(memo).some(m => m.O && m.O.v === 33584852), '변경 전 금액 메모 자동 기록');

  console.log('7) 휴대폰 — 카드 보기');
  const st = await p.evaluate(() => JSON.stringify(window.__DB)); await p.context().close();
  ({ p, errs: e3 } = await page(browser, { vp: { width: 390, height: 844 }, init: `window.__DB = ${st}; localStorage.removeItem('subul-view');` }));
  await p.waitForSelector('#cardwrap .ic', { timeout: 15000 });
  ok(await p.locator('#cardwrap .ic').count() > 100, '카드 ' + await p.locator('#cardwrap .ic').count() + '장');
  const w = await p.evaluate(() => document.documentElement.scrollWidth);
  ok(w <= 392, '가로 넘침 없음 (' + w + 'px)');
  const inp = p.locator('#cardwrap .ic', { hasText: '헤어캡' }).locator('input[data-f="in"]');
  await inp.fill('5'); await inp.press('Enter'); await p.waitForTimeout(1500);
  const s1b = await p.evaluate(() => JSON.parse(window.__DB['subul/s1'].json));
  const hc = s1b.sections[0].rows.find(r => r.name === '헤어캡');
  ok(hc && hc.v[2] === 5, '카드에서 입고 5 저장');
  await p.screenshot({ path: '/tmp/subul_mobile.png' });

  console.log('7-0) 첫 화면: 객실 · 사우나 → 객실 메뉴 6가지');
  await p.context().close();
  ({ p, errs: e5 } = await page(browser, { hash: '' }));
  await p.waitForSelector('#pRoom', { timeout: 15000 });
  await p.waitForFunction(() => document.querySelector('#month').textContent.includes('11월'));
  ok(await p.locator('#place.big').count() === 1 && await p.locator('#roomBox').isHidden(), '처음엔 객실 · 사우나 큰 버튼만');
  await p.click('#pRoom');
  ok(await p.locator('#menu.big button[data-m]').count() === 6 && await p.locator('#tabs').isHidden(), '객실 → 수불서 · 어메니티 · 구매신청서 · 생수 · 냉장고TV · 폐기린넨');
  await p.click('#menu button[data-m="water"]'); await p.waitForSelector('#attWrap table.att');
  ok((await p.locator('#attWrap').innerText()).includes('생수 일일 재고관리 기록부'), '생수 누르면 생수 기록부');
  await p.click('#menu button[data-m="subul"]'); await p.waitForSelector('#sheetwrap tr[data-id]');
  ok(await p.locator('#tabs').isVisible() && await p.locator('.bar').isVisible(), '수불서 누르면 시트 탭 · 엑셀 받기');
  await p.click('#pSauna');
  ok(await p.locator('#menu.big button[data-m]').count() === 2, '사우나 → 소모품 · 저장품');
  await p.click('#menu button[data-m="sso"]'); await p.waitForSelector('#attWrap table.att');
  const sc = a => p.locator(`#attWrap td[data-a="${a}"]`).innerText();
  ok(await sc('E52') === '4,986,660' && await sc('K52') === '3,848,130' && await sc('J52') === '1,370', '사우나 소모품 합계 = PDF (전월 4,986,660 · 재고 3,848,130)');
  await p.click('#attRoll'); await p.click('#dlgA button:has-text("이월하기")'); await p.waitForTimeout(1400);
  ok((await sc('A1')).startsWith('26년 12월') && await sc('E52') === '3,848,130' && await sc('L52') === '3,848,130' && await sc('F52') === '-' && await sc('H52') === '-', '사우나 소모품 월 마감 이월: 12월 · 재고→전월 · 메모 3,848,130 · 입출고 비움');
  const sso = await p.evaluate(() => window.__DB['subul/att_sso']);
  ok(sso && JSON.parse(sso.json).v['소모품'].D4 === 1, 'subul/att_sso 저장');
  await p.click('#menu button[data-m="sst"]'); await p.waitForSelector('#attWrap td[data-a="G24"]');
  ok(await sc('G24') === '5,204,550' && await sc('F27') === '3,329', '사우나 저장품: 타올 5,204,550 · 운영수량 3,329');
  await p.screenshot({ path: '/tmp/subul_home.png' });

  console.log('7-1) 첨부 서류 — 고치기 · 계산 · 저장 · 엑셀 받기/올리기');
  await p.context().close();
  ({ p, errs: e4 } = await page(browser, { hash: '#att' }));
  await p.waitForSelector('#menu button', { timeout: 15000 });
  ok(await p.locator('#menu button[data-m]').count() === 7, '객실 메뉴: 목록 + 수불서 · 서류 5가지');
  await p.waitForSelector('#attWrap table.att', { timeout: 15000 });
  ok(await p.locator('#attTabs button[aria-selected=true]').innerText() === '11월', '어메니티: 마감 달(11월) 시트가 먼저');
  const cellTxt = a => p.locator(`#attWrap td[data-a="${a}"]`).innerText();
  ok(await cellTxt('L33') === '74' && await cellTxt('I35') === '9', '11월 30일 재고 74 · 샴푸 출고 합계 9 (PDF 와 같음)');
  await p.click('#attWrap td[data-a="I24"]'); await p.keyboard.type('2'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape');
  await p.waitForTimeout(1500);
  ok(await cellTxt('I35') === '11' && await cellTxt('L33') === '72', '출고 2 넣으면 합계 11 · 재고 72');
  await p.keyboard.press('Control+z'); await p.waitForTimeout(300);
  ok(await cellTxt('I35') === '9', 'Ctrl+Z 로 되돌리기 (합계 11 → 9)');
  await p.click('#attWrap td[data-a="I24"]'); await p.keyboard.type('2'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); await p.waitForTimeout(1500);
  await p.click('#attWrap td[data-a="L33"]'); await p.keyboard.press('Control+a'); await p.keyboard.type('70'); await p.keyboard.press('Escape');
  await p.click('#attWrap td[data-a="L33"]'); await p.keyboard.press('Control+a'); await p.keyboard.type('70'); await p.keyboard.press('Tab'); await p.waitForTimeout(300);
  ok(await cellTxt('L33') === '70' && await p.locator('#attWrap td[data-a="L33"].ov').count() === 1 && await cellTxt('C34') === '70', '계산 칸(재고)도 직접 고침 → 70 고정 · 주황 표시 · 다음 줄 전월 70');
  await p.click('#attWrap td[data-a="L33"]'); await p.keyboard.press('Control+a'); await p.keyboard.press('Delete'); await p.keyboard.press('Tab'); await p.waitForTimeout(300);
  ok(await cellTxt('L33') === '72' && await p.locator('#attWrap td.ov').count() === 0, '비우면 다시 자동 계산 (72)');
  await p.click('#attWrap td[data-a="B5"]'); await p.keyboard.press('Control+a'); await p.keyboard.type('11/02 수정'); await p.keyboard.press('Tab'); await p.waitForTimeout(300);
  ok(await cellTxt('B5') === '11/02 수정', '날짜 같은 글자 칸도 직접 고침');
  const sv = await p.evaluate(() => window.__DB['subul/att_amen']);
  ok(sv && Object.keys(sv).every(k => ['json', 'by', 'at'].includes(k)) && JSON.parse(sv.json).v['11월'].I24 === 2, 'subul/att_amen 저장 (json · by · at 만 — 규칙 v43)');
  await p.click('#attTabs button:has-text("총괄")');
  ok((await cellTxt('H18')) === '48' && (await cellTxt('I18')) === '3,336,000', '총괄: 출고 합계 48 · 3,336,000');
  await p.click('#menu button[data-m="tvfr"]'); await p.waitForSelector('#attTabs button:has-text("냉장고")');
  ok(await cellTxt('X21') === '417' && await cellTxt('X19') === '370', 'TV 요약 417대 · 65_LG 370');
  await p.click('#attTabs button:has-text("냉장고")');
  const tdfr = p.locator('#attWrap td.e', { hasText: '하이얼 대' }).first(); await tdfr.click();
  await p.click('#dlgB .attopt button[data-o="대우 대"]'); await p.click('#attMk'); await p.click('#dlgA button:has-text("적용")');
  await p.waitForTimeout(1300);
  const fr = JSON.parse((await p.evaluate(() => window.__DB['subul/att_tvfr'])).json);
  ok(Object.values(fr.v['냉장고 현황'] || {}).includes('대우 대') && Object.values(fr.m['냉장고 현황'] || {}).includes(true), '냉장고: 기종 고르기 + 교체완료 표시 저장');
  if (fs.existsSync(EXCELJS)) {
    await p.click('#menu button[data-m="linen"]'); await p.waitForSelector('#attTabs button:has-text("통합")');
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#attDl')]);
    const f = '/tmp/subul_att_linen.xlsx'; await dl.saveAs(f);
    ok(fs.statSync(f).size > 30000, '폐기 린넨 엑셀 받기 ' + fs.statSync(f).size + 'B');
    // 받은 파일의 11월 1일 스프레드 훼손 칸을 7 로 고쳐서 다시 올림
    const ExcelJS = require(path.dirname(EXCELJS) + '/../');
    const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(f); wb.getWorksheet('11월').getCell('B5').value = 7; await wb.xlsx.writeFile('/tmp/subul_att_linen2.xlsx');
    await p.setInputFiles('#attIn', '/tmp/subul_att_linen2.xlsx'); await p.waitForSelector('#dlg[open]');
    ok((await p.textContent('#dlgB')).includes('1칸'), '엑셀 올리기: 1칸 바뀜');
    await p.click('#dlgA button'); await p.click('#attTabs button:has-text("11월")');
    ok(await cellTxt('B37') === '20', '11월 스프레드 훼손 합계 13 → 20');
  } else ok(true, '(ExcelJS 없음 — 엑셀 시험 건너뜀)');
  await p.screenshot({ path: '/tmp/subul_att.png', fullPage: false });

  console.log('7-2) 휴대폰: 눌러서 고치는 중 글자판이 올라와도(화면 높이 줄어듦) 입력 유지');
  await p.context().close();
  ({ p, errs: e6 } = await page(browser, { vp: { width: 390, height: 844 }, touch: true, hash: '#att-water' }));
  await p.waitForSelector('#attWrap table.att');
  await p.locator('#attTabs button:has-text("11월")').tap();
  const wc = p.locator('#attWrap td[data-a="C6"]'); await wc.scrollIntoViewIfNeeded(); await wc.tap(); await p.waitForTimeout(100);
  await p.setViewportSize({ width: 390, height: 480 }); await p.waitForTimeout(500);
  ok(await p.locator('#attWrap td input').count() === 1, '글자판이 올라와도 입력 칸 그대로');
  await p.keyboard.press('Control+a'); await p.keyboard.type('555'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  ok(await p.locator('#attWrap td[data-a="C6"]').innerText() === '555', '휴대폰에서 생수 출고 555 로 고침');
  const fc = p.locator('#attWrap td[data-a="D6"]'); await fc.tap(); await p.waitForTimeout(100); await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(400);
  await p.keyboard.press('Control+a'); await p.keyboard.type('1234'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  ok(await fc.innerText() === '1234', '휴대폰에서 계산 칸(재고량)도 고침');

  console.log('7-3) 📷 사진 읽기 (Claude API 흉내) — 서류 · 수불서 · 구매 입고');
  await p.context().close();
  ({ p, errs: e7 } = await page(browser, { hash: '#att-water' }));
  let apiCalls = [];
  const reply = { now: null };
  await p.route('https://api.anthropic.com/**', async r => {
    const body = JSON.parse(r.request().postData()); apiCalls.push({ h: r.request().headers(), body });
    await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ content: [{ type: 'text', text: '```json\n' + JSON.stringify(reply.now) + '\n```' }] }) });
  });
  await p.waitForSelector('#attWrap table.att'); await p.click('#attTabs button:has-text("11월")');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  fs.writeFileSync('/tmp/subul_photo.png', png);
  reply.now = { changes: [{ a: 'C6', v: 650 }, { a: 'D6', v: 999 }, { a: 'H6', v: '사진 메모' }, { a: 'C7', v: 300 }], notes: ['D6: 사진 2950, 앱 3100'] };
  await p.setInputFiles('#attIn', '/tmp/subul_photo.png');
  await p.waitForSelector('#vk'); await p.fill('#vk', 'sk-ant-test-abcdefghijklmnopqrstuvwxyz'); await p.click('#dlgA button:has-text("저장")');
  await p.waitForSelector('#dlgB input[data-pv]', { timeout: 15000 });
  const pv = await p.textContent('#dlgB');
  ok(pv.includes('2칸') && pv.includes('사진 2950'), '미리보기: 바뀐 입력 칸 2개 (계산 칸 D6 · 같은 값 C7 빼고) + 메모 ⚠');
  const cfg = await p.evaluate(() => window.__DB['subul/cfg']);
  ok(cfg && Object.keys(cfg).every(k => ['key', 'by', 'at'].includes(k)) && cfg.key.startsWith('sk-ant-'), 'API 키 저장 subul/cfg (key · by · at — 규칙 v45)');
  const h = apiCalls[0].h; const bd = apiCalls[0].body;
  ok(h['x-api-key'].startsWith('sk-ant-') && h['anthropic-version'] && h['anthropic-dangerous-direct-browser-access'] === 'true' && bd.messages[0].content[0].type === 'image' && bd.messages[0].content[0].source.media_type === 'image/jpeg' && bd.messages[0].content[1].text.includes('C6*='), 'Claude API 요청 (사진 JPEG + 시트 칸 목록)');
  await p.click('#dlgA button:has-text("반영")'); await p.waitForTimeout(1400);
  ok(await p.locator('#attWrap td[data-a="C6"]').innerText() === '650' && await p.locator('#attWrap td[data-a="H6"]').innerText() === '사진 메모', '반영: 출고 650 · 비고');
  const wsv = JSON.parse((await p.evaluate(() => window.__DB['subul/att_water'])).json);
  ok(wsv.v['11월'].C6 === 650, '사진 값 저장됨');
  await p.keyboard.press('Control+z'); await p.waitForTimeout(300);
  ok(await p.locator('#attWrap td[data-a="C6"]').innerText() === '500', 'Ctrl+Z 로 사진 반영 취소');
  // 수불서 소모품 시트
  await p.click('#menu button[data-m="subul"]'); await p.click('#tabs button:has-text("소모품")'); await p.waitForSelector('#sheetwrap tr[data-id]');
  const hid = await p.evaluate(() => { const tr = [...document.querySelectorAll('#sheetwrap tr[data-id]')].find(t => t.textContent.includes('헤어캡')); return +tr.dataset.id; });
  reply.now = { changes: [{ id: hid, k: 4, v: 5 }, { id: hid, k: 7, v: 1 }], notes: [] };
  await p.setInputFiles('#shPhotoIn', '/tmp/subul_photo.png');
  await p.waitForSelector('#dlgB input[data-pv]', { timeout: 15000 });
  ok((await p.textContent('#dlgB')).includes('헤어캡 · 출고수량'), '수불서: 헤어캡 출고수량만 (계산 칸 재고금액은 뺌)');
  await p.click('#dlgA button:has-text("반영")'); await p.waitForTimeout(600);
  ok((await p.locator('#sheetwrap tr[data-id]', { hasText: '헤어캡' }).locator('td.e[data-k="4"]').innerText()) === '5', '수불서 헤어캡 출고 5 반영');
  // 구매 입고
  await p.click('#tabs button:has-text("구매 입고 반영")');
  reply.now = { lines: [{ wh: '소모품', name: '헤어캡', spec: '', unit: 'EA', qty: 100, price: 200, amount: 20000 }, { wh: '저장품', name: '빨래건조대', qty: 2, price: 15500, amount: 31000 }], notes: [] };
  await p.setInputFiles('#photoIn', '/tmp/subul_photo.png'); await p.waitForSelector('#lines tr:nth-child(3)', { timeout: 15000 });
  ok((await p.textContent('#lines')).includes('헤어캡') && (await p.textContent('#lines')).includes('사진') && (await p.textContent('#readStat')).includes('2줄'), '구매 입고: 사진에서 2줄 → 확인표');
  reply.now = null; await p.unroute('https://api.anthropic.com/**');
  await p.route('https://api.anthropic.com/**', r => r.fulfill({ status: 401, contentType: 'application/json', body: '{"error":{"message":"invalid x-api-key"}}' }));
  await p.click('#menu button[data-m="amen"]'); await p.waitForSelector('#attWrap table.att');
  await p.setInputFiles('#attIn', '/tmp/subul_photo.png'); await p.waitForTimeout(1500);
  ok((await p.textContent('body')).includes('API 키가 맞지 않아요'), '키가 틀리면 안내');

  console.log('8) 하우스키퍼 계정은 못 들어감');
  await p.context().close();
  ({ p } = await page(browser, { init: `window.__USER = { uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', email: 'unieshaeundae+hk@gmail.com', anon: false };` }));
  await p.waitForSelector('#loginBox:not([hidden])', { timeout: 10000 });
  ok((await p.textContent('#loginBox')).includes('소장 · 부소장만'), '로그인 화면 + 안내');
  ok(await p.locator('#appBox').isHidden(), '수불서 화면 안 보임');

  const allErr = [...errs, ...(typeof e2 !== 'undefined' ? e2 : []), ...(typeof e3 !== 'undefined' ? e3 : []), ...(e4 || []), ...(e5 || []), ...(e6 || []), ...(e7 || [])];
  ok(!allErr.length, '화면 오류 없음' + (allErr.length ? ': ' + allErr.join(' | ') : ''));
  await browser.close();
  console.log(`결과: ${pass} 통과 / ${fail} 실패`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
var e2, e3, e4, e5, e6, e7;
