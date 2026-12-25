// 📷 근무표 이미지(가로) · 🖨 인쇄 시험 (2026-12-05) — node test/misched_shot_run.js [사진 폴더]   (가명)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const PINDOC = { kind: 'hubpin', csv: '', salt: 'abc123', h: crypto.createHash('sha256').update('abc123:1234').digest('hex') };
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
const OUT = process.argv[2] || '/tmp/misched_shot_shots'; fs.mkdirSync(OUT, { recursive: true });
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
  await ctx.addInitScript(([s, w]) => { window.__seed = s; if (w && !sessionStorage.getItem('fu')) sessionStorage.setItem('fu', JSON.stringify(w)); window.confirm = () => true; window.print = () => { window.__printed = (window.__printed || 0) + 1; }; }, [seed || SEED, WHO[who] || null]);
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

const MN = ['강가을', '나봄', '도여름', '류하늘', '문새벽', '박이슬', '서하람', '윤다온'], MG = ['외부조', '외부조', '내부조', '내부조', '객실', '로비조', '로비조', '공조'];
const MI = { part: 'mihwa', ym: '2026-12', min: 0, sent: { at: 1764900000000, by: '반장' }, rows: MN.map((n, i) => ({ id: 'm' + i, name: n, grp: MG[i], base: ['A', 'C', 'A1', 'E', 'A', 'D', 'A', 'C'][i], v: Array.from({ length: 31 }, (_, d) => (d + i) % 7 === 0 ? '주' : d === 9 + i ? '연' : d === 24 ? '공' : ['A', 'C', 'A1', 'E', 'A', 'D', 'A', 'C'][i]) })) };
MI.pub = { at: MI.sent.at, by: '반장', rows: MI.rows };
const seed2 = () => Object.assign(seed(), { 'misched/mihwa_2026-12': JSON.parse(JSON.stringify(MI)) });
// 종이와 같은 조 구성 12명 (가명): 외부조 3 · 내부조 3 · 객실 1 · 지원 1 · 로비조 4, 숫자 붙은 근무조 · 대휴 섞음
function paper12() {
  const N = ['강가을', '나봄', '도여름', '류하늘', '문새벽', '박이슬', '서하람', '윤다온', '장노을', '조은별', '한바다', '홍달님'];
  const G = ['외부조', '외부조', '외부조', '내부조', '내부조', '내부조', '객실', '지원', '로비조', '로비조', '로비조', '로비조'], B = ['A', 'A', 'E', 'C', 'C', 'C', 'B1', 'A', 'A2', 'A1', 'A1', 'E'];
  return N.map((name, i) => ({ id: 'q' + i, name, grp: G[i], base: B[i], v: Array.from({ length: 31 }, (_, d) => (d + i * 3) % 7 === 0 ? '주' : d === (i * 5) % 28 + 2 ? '연' : d === (i * 4) % 25 + 3 ? '공' : i === 7 && (d === 21 || d === 26) ? '대휴' : i === 1 && d % 5 === 0 ? 'E' : i === 9 && d % 6 === 2 ? 'A2' : B[i]) }));
}
async function grab(p, file) {   // 대화 창의 그림을 파일로
  const b64 = await p.$eval('.shot img', async im => { const r = await fetch(im.src); const b = await r.blob(); return await new Promise(res => { const f = new FileReader(); f.onload = () => res(f.result.split(',')[1]); f.readAsDataURL(b); }); });
  fs.writeFileSync(path.join(OUT, file), Buffer.from(b64, 'base64'));
  return p.$eval('.shot img', im => [im.naturalWidth, im.naturalHeight]);
}
(async () => {
  const b = await chromium.launch();
  for (const w of [1000, 1093, 1288, 1440]) {
    for (const part of ['sauna', 'mihwa']) {
      const q = await page(b, { viewport: { width: w, height: 820 } }, 'boss', 'hub/misched/?p=' + part, seed2());
      ok(await q.$('.pcbar [data-shot]') && await q.$('.pcbar [data-print]'), `${w}px ${part} 편성(소장): 이미지 · 인쇄 버튼`);
      await q.click('[data-tab="view"]'); await sleep(400);
      ok(await q.$('.shbar [data-shot]') && await q.$('.shbar [data-print]'), `${w}px ${part} 보기: 이미지 · 인쇄 버튼`);
      if (part === 'sauna' || w === 1288) await q.screenshot({ path: path.join(OUT, `1_${part}_보기_${w}.png`) });
      await q.click('.shbar [data-shot]'); await q.waitForSelector('.shot img'); await sleep(300);
      const [iw, ih] = await grab(q, `그림_${part}.png`);
      ok(iw > ih * 1.4, `${w}px ${part} 그림 가로 (${iw}×${ih})`);
      if (w === 1288) await q.screenshot({ path: path.join(OUT, `2_${part}_대화창_${w}.png`) });
      await q.click('.dlg [data-x]');
      await q.click('.shbar [data-print]'); await sleep(400);
      ok(await q.evaluate(() => window.__printed) === 1 && await q.$('#prImg img'), `${w}px ${part} 인쇄 = 그림 한 장`);
      if (w === 1288) { await q.emulateMedia({ media: 'print' }); await q.screenshot({ path: path.join(OUT, `3_${part}_인쇄_${w}.png`) }); ok(await q.$eval('#main', e => getComputedStyle(e).display) === 'none' && await q.$eval('#prImg', e => getComputedStyle(e).display) === 'block', '인쇄 때 그림만'); }
      ok(!q.errs.length, `${w}px ${part} 오류 없음 ` + q.errs.join(' '));
      await q.context().close();
    }
  }
  // 12/23 인쇄 = A4 가로에 꽉 차게 (늘 한 장) · 12/26 미화 = 기존 종이 양식(P/A 스케줄). 12명은 종이와 같은 조 구성
  for (const [part, n] of [['mihwa', 1], ['mihwa', 12], ['mihwa', 16], ['mihwa', 30], ['sauna', 7]]) {
    const sd = seed2();
    if (part === 'mihwa') { const D = sd['misched/mihwa_2026-12']; D.rows = Array.from({ length: n }, (_, i) => Object.assign({}, MI.rows[Math.floor(i * 8 / n)], { id: 'm' + i })); if (n === 12) D.rows = paper12(); D.pub.rows = D.rows; }
    const q = await page(b, { viewport: { width: 1288, height: 820 } }, 'boss', 'hub/misched/?p=' + part, sd);
    await q.click('[data-tab="view"]'); await sleep(300); await q.click('.shbar [data-print]'); await sleep(500);
    const [iw, ih] = await q.$eval('#prImg img', im => [im.naturalWidth, im.naturalHeight]);
    ok(Math.abs(iw / ih - 287 / 200) < .003, `인쇄 ${part} ${n}명: A4 가로 비율 (${iw}×${ih})`);
    const pdf = await q.pdf({ path: path.join(OUT, `6_인쇄_${part}_${n}명.pdf`), preferCSSPageSize: true, printBackground: true });
    ok((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length === 1, `인쇄 ${part} ${n}명: 한 장`);
    await q.context().close();
  }
  // 휴대폰(근무자 · 하우스키퍼 계정): 보기에서 저장 · 공유 창
  const PH = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
  const h = await page(b, PH, 'hk', 'hub/misched/?p=sauna', seed2());
  await h.evaluate(() => { navigator.canShare = () => true; navigator.share = async o => { window.__shared = o.files.map(f => f.name + ':' + f.type + ':' + f.size); }; });
  ok(await h.$('.shbar [data-shot]') && await h.$('.shbar [data-print]'), '휴대폰 보기: 이미지 · 인쇄 버튼');
  await h.screenshot({ path: path.join(OUT, '4_휴대폰_보기.png') });
  await h.click('.shbar [data-shot]'); await h.waitForSelector('.shot img'); await sleep(300);
  await h.screenshot({ path: path.join(OUT, '5_휴대폰_대화창.png') });
  ok(/사진첩 저장/.test(await h.innerText('.dlg [data-sv]')), '휴대폰: 「사진첩 저장」 버튼');
  await h.click('.dlg [data-sv]'); await sleep(400);
  const sh = await h.evaluate(() => window.__shared);
  ok(sh && /^사우나_근무표_2026-12\.png:image\/png:\d+/.test(sh[0]), '공유 창에 PNG 한 장 (' + sh + ')');
  ok(!h.errs.length, '휴대폰 오류 없음 ' + h.errs.join(' '));
  await h.context().close();
  await b.close();
  console.log('\n' + pass + ' 통과 · ' + fail + ' 실패 · 사진 ' + OUT); process.exit(fail ? 1 : 0);
})();
