// 🗂 문서 양식 (2026-12-26) — node test/forms_run.js  (가명)  · 화면 사진 · 인쇄 PDF 는 /tmp/forms
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/', OUT = '/tmp/forms'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const HK = { uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' }, BOSS = { uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' };
const YM = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 7);
const seed = { ['misched/sauna_' + YM]: { rows: ['가람', '나래', '다솜', '마루', '바다', '사랑', '아라', '자람', '하늘', '별빛', '노을'].map((name, i) => ({ id: 'r' + i, name, v: [] })) } };
(async () => {
  const b = await chromium.launch();
  const open = async (u, w, url, h = 900) => {
    const c = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await c.addInitScript(([s, u]) => { window.__seed = s; window.__hubFast = 1; if (u) sessionStorage.setItem('fu', JSON.stringify(u)); window.__pr = 0; window.print = () => { window.__pr++; window.__ti = document.title; window.top.__fr = (window.top.__fr || 0) + (window !== window.top ? 1 : 0); }; }, [seed, u]);
    await c.route('**/*', async r => {
      const u = r.request().url();
      if (/fonts\.g/.test(u)) { try { return await r.continue(); } catch (e) { return; } }
      if (!u.startsWith(BASE)) return r.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const [app, ...x] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = x.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.fulfill({ status: 404, body: '' });
      return r.fulfill({ contentType: (/\.m?js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.css$/.test(file) ? 'text/css' : /\.png$/.test(file) ? 'image/png' : 'application/json') + (/png$/.test(file) ? '' : '; charset=utf-8'), body: fs.readFileSync(file) });
    });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); p.on('dialog', d => d.accept()); await p.goto(BASE + url); return p;
  };
  const nPages = f => (fs.readFileSync(f, 'latin1').match(/\/Type\s*\/Page\b/g) || []).length;

  console.log('① 하우스키퍼 — 첫 화면 칸 · 보기 · 출력');
  let p = await open(HK, 1288, 'hub/'); await p.waitForSelector('.hb-row');
  ok(await p.evaluate(() => [...document.querySelectorAll('.hb-list')].every(l => l.children.length <= 5)) && !(await p.locator('a.hb-row[href="./forms/"]').count()), '첫 화면 묶음마다 5칸까지');
  await p.click('.hb-row[data-go="field"]'); await p.waitForSelector('a.big-btn[href="./forms/"]'); ok(/문서 양식/.test(await p.innerText('.card >> nth=0')), '하우스키퍼 · 현장 관리 맨 위에 「문서 양식」'); await p.click('a.big-btn[href="./forms/"]'); await p.waitForSelector('.pg'); await p.click('.top a'); await p.waitForSelector('a.big-btn[href="./forms/"]'); ok(true, '뒤로 = 현장 관리');
  p = await open(HK, 1288, 'hub/forms/'); await p.waitForSelector('.pg');
  ok(await p.locator('.it').count() === 13, '기본 양식 13가지'); ok(!(await p.locator('#add').count()), '하우스키퍼는 파일 넣기 없음');
  for (const [k, n] of [['gyeongwi', 1], ['simal', 1], ['att_sauna', 2], ['att_mihwa_m', 1], ['att_mihwa_f', 1], ['att_day', 1], ['att_sup', 1], ['label_store', 2], ['label_big', 1], ['linen', 1]]) {
    await p.click(`[data-p="${k}"]`); await p.waitForTimeout(500); await p.evaluate(() => document.fonts.ready);
    const f = `${OUT}/${k}.pdf`; await p.pdf({ path: f, preferCSSPageSize: true, printBackground: true }); ok(nPages(f) === n, k + ' 인쇄 ' + n + '장');
    ok(await p.evaluate(() => [...document.querySelectorAll('.pg')].every(x => x.scrollHeight <= x.clientHeight + 1 && x.scrollWidth <= x.clientWidth + 1)), k + ' 종이 밖으로 안 넘침');
  }
  ok(await p.evaluate(() => window.__pr) === 10, '누르면 바로 인쇄 창 10번');
  await p.click('[data-k="att_sauna"]'); await p.waitForTimeout(200);
  ok(/가람/.test(await p.innerText('.pg')), '사우나 명단 이름 채움'); await p.uncheck('#nm'); await p.waitForTimeout(200); ok(!/가람/.test(await p.innerText('.pg')) && await p.locator('.pg').count() === 1, '끄면 빈 이름칸');
  await p.selectOption('#yy', '2027'); await p.selectOption('#mm', '2'); await p.waitForTimeout(200); ok(await p.locator('.pg thead tr:first-child th.x').count() === 3 && /2027년 2월/.test(await p.innerText('.pg')), '년도 · 월 고르기, 2월 = 28일까지');
  await p.click('[data-k="att_day"]'); await p.fill('#co', '가나다'); await p.press('#co', 'Tab'); await p.selectOption('#pn', '2'); await p.waitForTimeout(200); ok(/2027년 2월 일용직 출근부 \(가나다\)/.test(await p.innerText('.pg')) && await p.locator('.pg').count() === 2, '일용직 업체 · 장수');
  ok(await p.evaluate(() => { const k = [...document.querySelectorAll('.it .nm')].map(x => x.dataset.k); return k.indexOf('att_sup') === k.indexOf('att_day') + 1; }), '정비보조 출근부 = 외주 일용직 바로 밑');
  await p.selectOption('#pn', '1'); await p.click('[data-k="att_sup"]'); await p.waitForTimeout(200); ok(/2027년 2월 정비보조 일용직 출근부 \(유아이티\)/.test(await p.innerText('.pg')) && await p.inputValue('#co') === '유아이티' && await p.locator('.pg.sup tbody tr').count() === 10, '정비보조 = 유아이티, 10줄 (외주 업체 칸을 고쳐도 안 섞임)');
  await p.click('[data-k="att_day"]'); await p.waitForTimeout(200); ok(!(await p.locator('.pg.sup').count()) && /\(가나다\)/.test(await p.innerText('.pg')), '외주 일용직은 그대로');
  await p.click('[data-k="simal"]'); await p.waitForTimeout(100); const sm = await p.innerText('.pg'); ok(/시말서/.test(sm) && !/경위서/.test(sm), '시말서에 경위서 글자 없음'); await p.click('[data-ck] >> nth=1'); ok(/☑ 규정위반/.test(await p.innerText('.pg')), '사건유형 누르면 체크');
  for (const k of ['p1', 'p3', 'p2']) { await p.click(`[data-p="chk_${k}"]`); await p.waitForTimeout(700); const v = await p.frames()[1].evaluate(() => [[...document.querySelectorAll('.page')].filter(x => x.offsetHeight).map(x => x.id).join(), window.__pr, document.querySelector('.top').offsetHeight].join('|')); ok(v === k + '|1|0', '체크리스트 ' + k + ' 한 장만 · 인쇄'); }
  ok(!p.errs.length, '오류 없음 ' + p.errs.join());

  await p.click('[data-k="linen"]'); await p.waitForTimeout(300); ok(await p.evaluate(() => { const L = [...document.querySelectorAll('.ln section')]; return L.length === 4 && L.every(x => x.querySelectorAll('tbody tr').length === 7 && /층작성자/.test(x.textContent) && x.scrollHeight <= x.clientHeight + 1 && x.scrollWidth <= x.clientWidth + 1); }), '린넨 재고조사표 한 장에 4개 · 7품목');
  await p.click('[data-k="label_store"]'); await p.waitForTimeout(300);
  ok(await p.locator('.pg').first().locator('.lbl').count() === 8, '창고 라벨 A4 한 장에 8개');
  ok(await p.evaluate(() => { const z = +document.querySelector('.pg').style.zoom || 1, r = document.querySelector('.lbl').getBoundingClientRect(), k = 25.4 / 96 / z; return Math.abs(r.width * k - 93) < .5 && Math.abs(r.height * k - 62) < .5; }), '라벨 크기 93×62mm');
  ok(!(await p.locator('[data-l=save]').count()), '하우스키퍼는 목록 저장 없음 (적고 인쇄만)');
  await p.click('[data-l=none]'); ok(/인쇄할 라벨이 없어요/.test(await p.innerText('#paper')), '모두 0장');
  await p.click('[data-l=add]'); await p.keyboard.type('아주 길고 긴 자재 이름 시험용 글자 라벨'); await p.selectOption('.lr:last-child [data-f=q]', '8'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => document.querySelectorAll('.lbl').length === 8 && [...document.querySelectorAll('.lb8 span')].every(s => s.offsetWidth <= s.parentNode.clientWidth)), '같은 라벨 8장 · 긴 이름은 줄어서 칸 안에');
  await p.click('[data-k="label_big"]'); await p.waitForTimeout(300); await p.click('[data-l=one]'); await p.waitForTimeout(400);
  const inside = () => p.evaluate(() => [...document.querySelectorAll('.lb1 .bg')].every(b => b.scrollHeight <= b.clientHeight + 1 && b.scrollWidth <= b.clientWidth + 1));
  ok(await p.locator('.pg.h').count() === 12 && await inside(), '품명 라벨 한 장에 하나씩 12장 · 글자가 칸 안에'); await p.pdf({ path: OUT + '/big12.pdf', preferCSSPageSize: true, printBackground: true }); ok(nPages(OUT + '/big12.pdf') === 12, '품명 라벨 인쇄 12장');
  await p.selectOption('[data-per]', '2'); await p.waitForTimeout(400); ok(await p.locator('.pg.v').count() === 6 && await inside(), '한 장에 2개 → 6장'); await p.pdf({ path: OUT + '/big2.pdf', preferCSSPageSize: true, printBackground: true });
  ok(!p.errs.length, '오류 없음 ' + p.errs.join());

  console.log('② 소장 — 파일 넣기 · 대신하기 · 지우기');
  p = await open(BOSS, 1288, 'hub/forms/'); await p.waitForSelector('#add');
  await p.click('[data-k="att_mihwa_m"]'); await p.click('[data-b=names]'); await p.fill('#nT', '가람\n나래'); await p.click('#nOk'); await p.waitForTimeout(400); ok(/나래/.test(await p.innerText('.pg')), '미화(남) 명단 저장'); await p.reload(); await p.waitForSelector('.pg'); await p.click('[data-k="att_mihwa_m"]');
  await p.click('[data-k="label_store"]'); await p.waitForSelector('[data-l=save]'); await p.fill('[data-i="0"] [data-f=s]', '100g'); await p.click('[data-l=save]'); await p.waitForTimeout(400); ok(await p.evaluate(() => { const d = window.__seed['form_set/label_store']; return d && d.rows.length === 11 && d.rows[0].s === '100g' && !('q' in d.rows[0]); }) && /100g/.test(await p.innerText('.lbl')) && await p.locator('[data-l=save]').isDisabled(), '창고 라벨 목록 저장 (매수는 빼고)');
  const put = async (file, name, to) => { await p.click('#add'); await p.setInputFiles('#fFile', file); if (name) await p.fill('#fName', name); await p.selectOption('#fTo', to); await p.click('#fOk'); await p.waitForFunction(() => !document.querySelector('#dlg').open); await p.waitForTimeout(500); };
  await put(path.join(ROOT.hub, 'og.png'), '우리 시말서', 'simal');
  ok(!(await p.locator('[data-k="simal"]').count()) && await p.locator('.pg.im img').count() === 1, '기본 시말서 대신 넣은 사진이 보임');
  const big = Buffer.from(Uint8Array.from({ length: 2500000 }, (_, i) => i % 251)); await put({ name: '점검표.xlsx', mimeType: 'application/vnd.ms-excel', buffer: big }, '', 'c3');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#bar [data-b=go]')]);
  ok(fs.readFileSync(await dl.path()).equals(big), '엑셀 2.5MB 조각 저장 → 그대로 내려받음');
  await put(`${OUT}/gyeongwi.pdf`, '우리 경위서', 'c0'); ok(await p.locator('#paper iframe').count() === 1, 'PDF 미리보기');
  await p.click('.it:has-text("우리 시말서") .nm'); await p.click('#bar [data-b=del]'); await p.waitForTimeout(500);
  ok(await p.locator('[data-k="simal"]').count() === 1 && !(await p.locator('.it:has-text("우리 시말서")').count()), '지우면 기본 시말서로'); ok(!p.errs.length, '오류 없음 ' + p.errs.join());

  console.log('③ 네 폭 · 휴대폰');
  await Promise.all([1000, 1093, 1288, 1440, 390].map(async w => {
    const u = w === 390 ? HK : BOSS; let p = await open(u, w, 'hub/forms/'); await p.waitForSelector('.pg'); await p.click('[data-k="att_sauna"]'); await p.waitForTimeout(1200);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' 가로 넘침 없음'); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(200); await p.screenshot({ path: `${OUT}/forms_${w}.png` });
    for (const k of ['att_sup', 'label_store', 'label_big', 'linen']) { await p.click(`[data-k="${k}"]`); await p.waitForTimeout(700); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' ' + k + ' 가로 넘침 없음'); if (w >= 900) await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/${k}_${w}.png` }); }
    p = await open(u, w, 'hub/', w === 1093 ? 720 : 900); await p.waitForSelector('.hb-row'); await p.waitForTimeout(1500);
    if (w >= 1100) ok(await p.evaluate(() => { const l = [...document.querySelectorAll('.hb-list')]; return l.every(x => x.scrollHeight <= x.clientHeight + 1) && l.every(x => x.children.length <= 5) && document.documentElement.scrollHeight <= innerHeight + 1; }), w + ' 첫 화면 한 화면에 맞음 ');
    await p.screenshot({ path: `${OUT}/home_${w}.png` });
    await p.click('.hb-row[data-go="field"]'); await p.waitForSelector('a.big-btn[href="./forms/"]'); await p.waitForTimeout(500); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' 현장 관리 가로 넘침 없음'); await p.screenshot({ path: `${OUT}/field_${w}.png` });
  }));
  const c = await b.newContext(), q = await c.newPage(); await q.goto('file://' + path.join(ROOT.hub, 'misched/checklist.html')); await q.pdf({ path: `${OUT}/chk.pdf`, preferCSSPageSize: true, printBackground: true }); ok(nPages(`${OUT}/chk.pdf`) === 3, '체크리스트 3장 그대로');
  await b.close(); console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
