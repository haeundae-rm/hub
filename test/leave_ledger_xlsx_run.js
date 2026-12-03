// ⬇ 연차관리대장 엑셀 + 하우스 · 미화 · 사우나 한 대장 (2026-12-03)   node test/leave_ledger_xlsx_run.js [사진 폴더]   (가명)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
const OUT = process.argv[2] || '/tmp/leave_ledger_xlsx_shots'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const YM = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 7), Y = YM.slice(0, 4);
const SEED = () => ({
  'leave_people/p1': { name: '가람', hire: '2022-03-02', pre: true, target: true, alias: [], minus: 0 },
  'leave_people/p2': { name: '다솜', hire: '2019-05-01', pre: false, target: true, alias: [], minus: 0 },
  'leave_people/h1': { name: '사랑', hire: '2021-04-01', pre: true, target: true, alias: [], minus: 0, grp: 'hk', hkPin: '1234' },   // 파트 없음 = 하우스
  'leave_people/h2': { name: '미르', hire: '2023-02-01', pre: true, target: true, alias: [], minus: 0, grp: 'hk', part: '사우나' },
  'leave_people/h3': { name: '보람', hire: '2020-07-01', pre: false, target: true, alias: [], minus: 0, grp: 'hk', part: '미화' },
  'leave_people/h4': { name: '하늘', hire: '2024-01-02', pre: true, target: true, alias: [], minus: 0, grp: 'hk', part: '하우스' },
  'leave_recs/r1': { pid: 'p1', name: '가람', ym: Y + '-01', days: 1.5, kind: '연차', memo: '월 입력', by: '관리자', at: 1 },
  'leave_recs/r2': { pid: 'h3', name: '보람', ym: Y + '-02', days: 2, kind: '연차', memo: '월 입력', by: '관리자', at: 2 }
});
async function page(b, vp, seed, g) {
  const ctx = await b.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', deviceScaleFactor: 1, acceptDownloads: true }, vp));
  await ctx.addInitScript(([s, g]) => { window.__seed = s; window.__hubFast = 1; localStorage.clear(); localStorage.setItem('lv_grp', g); if (!sessionStorage.getItem('fu')) sessionStorage.setItem('fu', JSON.stringify({ uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'x+admin@x' })); sessionStorage.setItem('hub_pin_ok', String(Date.now() + 9e5)); }, [seed, g || '']);
  await ctx.route('**/*', async route => {
    const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    if (!ROOT[app]) return route.fulfill({ status: 404, body: 'nf' });
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app], f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); p.on('dialog', d => d.accept());
  await p.goto(BASE + 'hub/leave/'); await p.waitForSelector('#tabs', { state: 'visible' }); await sleep(300); return p;
}
// 묶음(압축 없음) 안 파일 읽기
function unzip(buf) { const o = {}; let i = 0; while (buf.readUInt32LE(i) === 0x04034b50) { const m = buf.readUInt16LE(i + 8), n = buf.readUInt32LE(i + 18), nl = buf.readUInt16LE(i + 26), el = buf.readUInt16LE(i + 28); const name = buf.slice(i + 30, i + 30 + nl).toString(); const d = buf.slice(i + 30 + nl + el, i + 30 + nl + el + n); o[name] = (m ? zlib.inflateRawSync(d) : d).toString(); i += 30 + nl + el + n; } return o; }
const texts = x => [...x.matchAll(/<t xml:space="preserve">([^<]*)<\/t>/g)].map(m => m[1]);
// Playwright 는 blob 이름을 download 로 보여 줌 → 단추가 정한 파일 이름(a.download)을 따로 읽음
async function xlsx(p, sel) { await p.evaluate(() => { const c = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function(){ window.__dl = this.download; return c.call(this); }; });
  const [d] = await Promise.all([p.waitForEvent('download'), p.click(sel)]); const f = await d.path(), name = await p.evaluate(() => window.__dl); fs.copyFileSync(f, path.join(OUT, name)); return { name, z: unzip(fs.readFileSync(f)) }; }
(async () => {
  const b = await chromium.launch();
  for (const w of [1000, 1093, 1288, 1440]) {
    const p = await page(b, { viewport: { width: w, height: 900 } }, SEED(), 'hk');
    await p.click('[data-tab="print"]'); await sleep(300);
    await p.screenshot({ path: path.join(OUT, '1_대장출력_엑셀단추_' + w + '.png') });
    if (w === 1288) {
      ok(!!(await p.$('#plx')) && /엑셀 받기/.test(await p.innerText('#plx')), '대장 출력 탭에 「⬇ 엑셀 받기」');
      ok(/하우스·미화·사우나/.test(await p.innerText('#grpsw')), '맨 위 고르기 = 룸메이드 / 하우스·미화·사우나');
      const X = await xlsx(p, '#plx'), sh = X.z['xl/worksheets/sheet1.xml'], t = texts(sh);
      ok(/연차관리대장_하우스·미화·사우나_\d{4}년_\d{8}\.xlsx/.test(X.name), '파일 이름 ' + X.name);
      ok(t.includes('하우스·미화·사우나 연차관리대장 · ' + Y + '년') && t.includes('파트'), '엑셀 제목 · 파트 칸');
      const order = ['사랑', '하늘', '보람', '미르'].map(n => t.indexOf(n));
      ok(order.every((v, i) => v > 0 && (!i || v > order[i - 1])), '줄 순서 = 하우스(사랑 · 하늘) → 미화(보람) → 사우나(미르)');
      ok(!t.includes('가람') && !t.includes('다솜'), '룸메이드는 안 들어감');
      ok(/<v>2<\/v>/.test(sh), '미화 보람 2월 사용 2 들어감');
      ok(/FFFCE7F3/.test(X.z['xl/styles.xml']), '선지급제 분홍 칸');
      await p.click('#pl'); await sleep(300);
      const pv = await p.innerText('.pv');
      ok(/하우스·미화·사우나 연차관리대장/.test(pv) && /파트/.test(pv) && pv.indexOf('사랑') < pv.indexOf('보람') && pv.indexOf('보람') < pv.indexOf('미르'), 'PDF 미리보기도 파트 칸 · 같은 순서');
      ok(!!(await p.$('#lxls')), '미리보기 위에도 「⬇ 엑셀」');
      await p.screenshot({ path: path.join(OUT, '2_미리보기_하우스미화사우나.png') });
      await p.click('#pvx');
      // 명단: 파트 배지 + 사람 창 파트 고르기 → 저장
      await p.click('[data-tab="people"]'); await sleep(300);
      ok(/사우나/.test(await p.innerText('#main')), '명단에 파트 배지');
      await p.click('tr[data-p="보람"]'); await sleep(200);
      ok(await p.$eval('#f-grp', e => e.value) === 'hk:미화', '사람 창 파트 = 미화');
      await p.selectOption('#f-grp', 'hk:사우나'); await sleep(100); await p.click('#dok'); await sleep(600);
      ok((await p.evaluate(() => window.__seed['leave_people/h3'])).part === '사우나', '파트 바꿔 저장 → 사우나');
      ok((await p.evaluate(() => window.__seed['meta/hk_leave'] || {})).names.map(x => x.name).join(',') === '사랑,하늘', '하우스키퍼 「연차 현황」 이름엔 하우스만 (미화 · 사우나 안 보임)');
      // 대장 엑셀 파트 읽기
      const K = await p.evaluate(async v => { const X = await import('./hkimp.js?v=' + v); return ['하우스', '환경', '미화', '사우나', '객실 하우스'].map(X.partKind); }, await p.evaluate(() => window.__lv.ver));
      ok(K.join(',') === '하우스,미화,미화,사우나,하우스', '대장 파트 글자 → 하우스 · 미화(환경) · 사우나');
      const M = await p.evaluate(async v => { const X = await import('./hkimp.js?v=' + v); const R = { people: [{ name: '사랑', pick: true }, { name: '새봄', pick: true }] }; X.markHave(R, [{ name: '사랑', grp: 'hk', alias: [] }]); return R.people.map(x => x.pick + ':' + !!x.have); }, await p.evaluate(() => window.__lv.ver));
      ok(M.join(',') === 'false:true,true:false', '대장 가져오기: 이미 앱에 있는 분은 기본 체크 빼기');
      ok(!p.errs.length, '화면 오류 없음 ' + p.errs.join(' | '));
    }
    await p.context().close();
  }
  const r = await page(b, { viewport: { width: 1288, height: 900 } }, SEED(), '');
  await r.click('[data-tab="print"]'); await sleep(300);
  const X = await xlsx(r, '#plx'), t = texts(X.z['xl/worksheets/sheet1.xml']);
  ok(/연차관리대장_룸메이드_/.test(X.name) && t.includes('룸메이드 연차관리대장 · ' + Y + '년') && !t.includes('파트') && t.includes('가람') && !t.includes('사랑'), '룸메이드 엑셀 = 룸메이드만 · 파트 칸 없음');
  await r.click('#pl'); await sleep(300); await r.screenshot({ path: path.join(OUT, '3_미리보기_룸메이드.png') });
  ok(!r.errs.length, '룸메이드 화면 오류 없음');
  await b.close();
  console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
