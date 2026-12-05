// 결산 「날마다 엑셀 요약 칸과 대조」 — 앱 원본 날(11/28~) 빼기 시험 (2026-12-04) — node test/close_appday_run.js [사진 폴더]   (가명 · 만든 자료)
//   11/25~27 = 엑셀 사본(대조함) · 11/28~30 = 앱 원본(「엑셀 → 앱 원본」 때 옛 엑셀 숫자가 xl 에 남아도 대조 안 함)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.argv[2] || path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const seoul = t => new Date(t + 9 * 3600e3).toISOString();
const NOW = Date.now(), THIS = seoul(NOW).slice(0, 7);
const PREV = '2026-11';
const ND = new Date(Date.UTC(+PREV.slice(0, 4), +PREV.slice(5, 7), 0)).getUTCDate();
const D = i => PREV + '-' + String(i).padStart(2, '0');
const T = (d, hm) => Date.parse(d + 'T' + hm + ':00+09:00');
const MAIDS = '가람 나래 다솜 라온 마루 바다 사랑 아라 자두 차미 하나 누리 도담 보라 새봄 소리 솔빛 슬기 예솔 온새 윤슬 은별 이슬 초롱 한별 해솔 햇살 미리 가온 단비'.split(' ');
const SUPS = ['하늘', '구름', '별님', '노을'];
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const DAYS = [25, 26, 27, 28, 29, 30];
function dayDoc(ds, k) {
  const r = {};
  ROOMS.forEach((rm, i) => { const v = (i + k) % 5;
    if (v === 0 || (v === 1 && (i + k) % 3)) { r[rm] = ['', '', '', '', 0, 0]; return; }
    const who = MAIDS[(i * 11 + k) % (MAIDS.length - (k % 3) * 2 - 3)];   // 날마다 출근 인원이 다름
    r[rm] = [v === 4 && i % 3 === 0 ? '2(간단)' : String((v % 3) + 1), rm === '2901' ? who + ',' + MAIDS[0] : who, '', '', 1, 0]; });
  return { date: ds, src: ds >= '2026-11-28' ? 'app' : '', rooms: ROOMS, r, xl: {}, cards: MAIDS.map(n => ({ n, u: '9', in: false })), groups: [], roster: MAIDS, at: NOW - 864e5 };
}
function seed() {
  const s = { 'meta/rsync': { on: true, at: NOW }, 'meta/relay': { ok: true, at: NOW }, 'sup_meta/relay': { ok: true, at: NOW } };
  s['uploads/hubpin_close'] = { csv: '', kind: 'hubpin', salt: 'tst0', h: 'a79afebc0f318cc6bcd1bd6d3ab1acc57eefefd9cb8cda02e8f9030f757d2c92' };   // 1234
  DAYS.forEach((i, k) => { s['jbr/' + D(i)] = dayDoc(D(i), k); });
  if (global.__XL) global.__XL(s);
  let id = 0; const add = (d, tab, row, at, by) => { s['sup/' + d + '/rows/r' + (id++)] = { tab, row: [null, d].concat(row), at, clientAt: at, by: by || '본인' }; };
  DAYS.forEach(i => { const d = D(i);
    SUPS.forEach((n, k) => { if ((i + k) % 3 === 0) return;   // 쉬는 날
      add(d, '근태', [n, '출근', '더티', '', '본인', ''], T(d, '07:55')); add(d, '근태', [n, '퇴근', '', '', '본인', ''], T(d, '16:55')); }); });
  // 11월 적응 기간: 관리자가 허브 검수로 넣은 출근 (앱 기록이 없던 날) · 출근 취소(잘못 누름)
  add(D(9), '근태', ['하늘', '출근', '', '', '관리자', "'08:00"], T(D(9), '20:00'), '관리자');
  add(D(9), '근태', ['하늘', '퇴근', '', '', '관리자', "'17:00"], T(D(9), '20:00'), '관리자');
  add(D(7), '근태', ['하늘', '출근취소', '', '', '관리자', ''], T(D(7), '20:00'), '관리자');
  return s;
}
async function ctxOf(b, opt) {
  const ctx = await b.newContext(Object.assign({ acceptDownloads: true, timezoneId: 'Asia/Seoul', locale: 'ko-KR' }, opt));
  await ctx.addInitScript(s => { window.__seed = s; window.__hubFast = 1; window.__live = 1; }, seed());
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    if (!ROOT[app]) return route.fulfill({ status: 404, body: 'nf' });
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app], f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.json$/.test(file) ? 'application/json' : 'application/octet-stream';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  return ctx;
}
const pageOf = async ctx => { const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|404/.test(m.text())) p.errs.push(m.text()); }); return p; };
async function jbrOpen(ctx, who = 1) {
  const p = await pageOf(ctx);
  await p.goto(BASE + 'hub/jbr/?close=room'); await p.click('[data-jwho="' + who + '"]'); await p.fill('#jpw', 'pw'); await p.click('[data-jlogin]');
  await p.waitForSelector('.ctabs', { timeout: 10000 }); await p.waitForFunction(() => !/읽는 중/.test(document.querySelector('#main').innerText), null, { timeout: 8000 }); await sleep(200);
  return p;
}
// 엑셀 요약 칸(xl) 넣기: 화면 계산값을 먼저 읽어 같게 넣고, 앱 원본 날(28일)만 일부러 다르게 (옛 엑셀 숫자)
(async () => {
  const b = await chromium.launch();
  // 1) xl 없이 열어 날마다 계산값 읽기
  let ctx = await ctxOf(b, { viewport: { width: 1288, height: 900 } }), p = await jbrOpen(ctx);
  const C = await p.evaluate(ds => { const o = {}; ds.forEach(x => { const c = calc(x); o[x] = { '정비수': c.fam, '로얄': c.roy, '인원': c.ppl, '미정비': c.mij, '재실': c.jae, '간단': c.gan * 0.5 }; }); return o; }, DAYS.map(D));
  await ctx.close();
  global.__XL = s => DAYS.forEach(i => { const x = Object.assign({}, C[D(i)]); if (i === 28) { x['정비수'] += 7; x['미정비'] = 99; } if (i === 26) x['인원'] += 1; s['jbr/' + D(i)].xl = x; });
  console.log('① 11월 결산 — 엑셀 날(25~27)만 대조 · 앱 원본(28~30) 뺌');
  ctx = await ctxOf(b, { viewport: { width: 1288, height: 900 } }); p = await jbrOpen(ctx);
  const kpi = async () => p.evaluate(() => { const k = [...document.querySelectorAll('.kpi')].find(x => /엑셀 요약 칸과 대조/.test(x.innerText)); return k ? k.innerText.replace(/\s+/g, ' ') : ''; });
  let t = await kpi(); console.log('   ' + t);
  ok(/다른 날 1/.test(t), '엑셀 날 26일(인원 다름) 1일만 「다른 날」 — 28일(옛 엑셀 숫자)은 안 잡힘');
  ok(/3일 대조/.test(t) && /앱 원본 3일은 대조 안 함/.test(t), '「3일 대조 · 앱 원본 3일은 대조 안 함」');
  for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await sleep(250);
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(over <= 1, w + 'px 화면 밖 안 넘침');
    await p.screenshot({ path: path.join(OUT, '1_11월_' + w + 'px.png') }); }
  ok(!p.errs.length, '오류 없음 ' + p.errs.join(' | ')); await ctx.close();
  console.log('② 26일도 엑셀과 같으면 → 「모두 같음」');
  global.__XL = s => DAYS.forEach(i => { const x = Object.assign({}, C[D(i)]); if (i === 28) { x['정비수'] += 7; x['미정비'] = 99; } s['jbr/' + D(i)].xl = x; });
  ctx = await ctxOf(b, { viewport: { width: 1288, height: 900 } }); p = await jbrOpen(ctx);
  t = await kpi(); console.log('   ' + t); ok(/모두 같음/.test(t) && !/다른 날/.test(t), '앱 원본 28일이 엑셀과 달라도 「모두 같음」');
  await p.screenshot({ path: path.join(OUT, '2_모두같음.png') }); await ctx.close();
  console.log('③ 날 화면 아래 줄 — 앱 원본 날은 「엑셀 계산값」 비교 없음 (12/4 엑셀 흔적 정리)');
  global.__XL = s => DAYS.forEach(i => { const x = Object.assign({}, C[D(i)]); if (i === 28) { x['정비수'] += 7; x['미정비'] = 99; } if (i === 26) x['인원'] += 1; s['jbr/' + D(i)].xl = x; });
  ctx = await ctxOf(b, { viewport: { width: 1288, height: 900 } }); p = await pageOf(ctx);
  await p.goto(BASE + 'hub/jbr/'); await p.click('[data-jwho="1"]'); await p.fill('#jpw', 'pw'); await p.click('[data-jlogin]'); await p.waitForSelector('#days', { timeout: 10000 }); await sleep(400);
  const go = async ds => { if (!(await p.$('#days [data-d="' + ds + '"]'))) { await p.click('[data-mtog]'); await p.click('[data-mon=\"2026-11\"]'); await sleep(250); } await p.click('#days [data-d="' + ds + '"]'); await sleep(300); };
  const body = async () => p.evaluate(() => document.querySelector('#main').innerText);
  await go(D(28)); let tx = await body();
  ok(!/엑셀 계산값|엑셀과 다른 칸/.test(tx) && !(await p.$('.sum .x, .sum .bad')), '11/28(앱 원본) — 엑셀 비교 줄 · 빨간 칸 없음');
  ok(!/엑셀 → 앱 원본|🛟 복구|연습 켜기|연습 끝내기|엑셀로 채우기/.test(await p.innerText('body')), '엑셀 → 앱 원본 · 복구 · 연습 · 엑셀로 채우기 단추 없음');
  ok(/비상: 엑셀로 돌아가기/.test(await p.innerText('body')), '⚠ 비상: 엑셀로 돌아가기는 남김');
  for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await sleep(250);
    ok(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, w + 'px 날 화면 안 넘침'); await p.screenshot({ path: path.join(OUT, '3_앱날_' + w + 'px.png') }); }
  await go(D(26)); tx = await body();
  ok(/엑셀과 다른 칸 1개/.test(tx), '11/26(엑셀 사본) — 비교는 그대로 「엑셀과 다른 칸 1개」');
  ok(!p.errs.length, '오류 없음 ' + p.errs.join(' | ')); await ctx.close();
  await b.close();
  console.log('\n' + (fail ? '❌' : '✅') + ' 통과 ' + pass + ' · 실패 ' + fail); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
