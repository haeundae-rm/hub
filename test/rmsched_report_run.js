// 📤 원청 보고 이미지 시험 (2026-12-27) — node test/rmsched_report_run.js  (이름은 가명)
//   SHOT=폴더 → 화면 · 이미지 사진 (진짜 글꼴을 받아 씀)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), crypto = require('crypto');
const C = require('../rmsched/core.js');
const HUB = path.resolve(__dirname, '..'), BASE = 'https://haeundae-rm.github.io/', SHOT = process.env.SHOT || '';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
// 룸메이드 34명 가명 · 월요일 = 사진과 같은 숫자 (출근 29 · 정비 247 · 체크아웃 273 · 정비보조 4)
const PPL = [29, 27, 28, 29, 30, 31, 24], JB = [247, 236, 245, 252, 262, 270, 205], CO = [273, 262, 270, 281, 310, 298, 200], HP = [4, 3, 4, 3, 5, 5, 2];
function week(mon) {
  const w = C.emptyWeek(mon);
  for (let i = 0; i < 34; i++) w.rows.push(C.newRow({ name: '메이드' + (i + 1), ord: i + 1, st: PPL.map(n => i < n ? '' : '휴'), u: PPL.map((n, d) => i < n ? Math.floor(JB[d] / n) + (i < JB[d] % n ? 1 : 0) : null) }));
  w.helpers = Array.from({ length: 6 }, (_, i) => ({ name: '보조' + (i + 1), can: '', d: HP.map(n => i < n) }));
  CO.forEach((v, d) => { w.sum.co[d] = v; w.sum.res[d] = 380; }); w.at = 1; w.conf = { at: 1 }; return w;
}
const seed = () => ({ 'rmsched/cfg': { roster: [], helpers: [] }, 'rmsched/2026-12-21': week('2026-12-21'), 'rmsched/2026-12-28': week('2026-12-28'),
  'rmsched/hol-2026': { year: 2026, days: [{ date: '2026-12-25', name: '성탄절' }], rows: [] } });
function font(u) {
  const f = path.join(require('os').tmpdir(), 'rpf_' + crypto.createHash('md5').update(u).digest('hex'));
  if (!fs.existsSync(f)) execFileSync('curl', ['-sfL', '-A', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36', '-o', f, u]);
  return fs.readFileSync(f);
}
async function open(b, width = 1440, height = 900) {
  const ph = width < 600, ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width, height }, isMobile: ph, hasTouch: ph, deviceScaleFactor: SHOT ? 2 : 1, permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.addInitScript(([s]) => { window.__seed = s; sessionStorage.setItem('fu', JSON.stringify({ uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' })); }, [seed()]);
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (SHOT && /^https:\/\/fonts\.(googleapis|gstatic)\.com/.test(u)) { try { return route.fulfill({ status: 200, contentType: /googleapis/.test(u) ? 'text/css' : 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: font(u) }); } catch (e) {} }
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(app === 'hub' ? HUB : '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    return route.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.css$/.test(file) ? 'text/css' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  await ctx.clock.install({ time: Date.parse('2026-12-27T16:50:00+09:00') });
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e)));
  await p.goto(BASE + 'hub/rmsched/'); await sleep(1500); return p;
}
const openRep = async p => { await p.click('#repImg'); await p.clock.runFor(3000); await p.waitForSelector('.rp img[src^=data]'); await sleep(SHOT ? 900 : 100); };
const row = (p, i = 0) => p.$eval(`.rp tr[data-r="${i}"]`, t => { const v = k => t.querySelector(`[data-k="${k}"]`).value; return { d: t.querySelector('.d').innerText.replace(/\s+/g, ' ').trim(), ppl: v('ppl'), help: v('help'), co: t.querySelector('.lk').innerText.trim(), reent: v('reent'), jobs: v('jobs'), per: t.querySelector('.per').innerText.trim(), show: t.querySelector('[data-show]').value }; });
const J = JSON.stringify, img = async (p, n) => { if (SHOT) fs.writeFileSync(path.join(SHOT, n + '.png'), Buffer.from((await p.getAttribute('.rp img', 'src')).split(',')[1], 'base64')); };
const shot = (p, n) => SHOT ? p.screenshot({ path: path.join(SHOT, n + '.png') }) : 0;

(async () => {
  const b = await chromium.launch({ env: { ...process.env, LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8' } });   // 한글 파일 이름
  let p = await open(b);
  const before = await p.evaluate(() => JSON.stringify(window.__seed));
  console.log('① 일요일에 열면 내일(다음 주차 월요일) 값');
  await openRep(p); let r = await row(p);
  ok(J(r) === J({ d: '12/28 (월)', ppl: '29', help: '4', co: '273', reent: '26', jobs: '247', per: '8.5', show: 'num' }), J(r));
  await img(p, '1_내일'); await shot(p, '창_내일_1440');
  console.log('② 글 · 이미지 복사');
  await p.click('.rp [data-a="t"]'); await sleep(200); const tx = await p.evaluate(() => navigator.clipboard.readText());
  ok(/내일 \(월\) 출근 인원 보고/.test(tx) && /룸메이드 인원 : 29명/.test(tx) && /필요한 재입실 수 \(인당 9유닛 이하 기준\) : 26실/.test(tx) && /정비수 예상 : 247실/.test(tx) && /모니터링 예정/.test(tx), '글: ' + tx.replace(/\n/g, ' | '));
  await p.click('.rp [data-a="c"]'); await sleep(400);
  ok(await p.evaluate(async () => { const [x] = await navigator.clipboard.read(); return x.types.includes('image/png') && (await x.getType('image/png')).size > 5000; }), '이미지가 클립보드에');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('.rp [data-a="s"]')]); ok(dl.suggestedFilename() === '출근인원보고_2026-12-28.png', '저장: ' + dl.suggestedFilename());
  console.log('③ 고치면 같이 바뀜');
  const src0 = await p.getAttribute('.rp img', 'src');
  await p.fill('.rp [data-k="ppl"]', '31'); r = await row(p); ok(r.per === '8.0' && r.jobs === '247', '인원 31 → 인당 ' + r.per);
  ok(await p.getAttribute('.rp img', 'src') !== src0, '미리보기도 바뀜');
  await p.fill('.rp [data-k="reent"]', '40'); r = await row(p); ok(r.jobs === '233' && r.per === '7.5' && r.show === 'num', '재입 40 → 정비수 ' + r.jobs + ' · 인당 ' + r.per);
  await p.fill('.rp [data-k="jobs"]', '250'); r = await row(p); ok(r.reent === '23' && r.per === '8.1', '정비수 250 → 재입 ' + r.reent + ' · 인당 ' + r.per);
  await p.fill('.rp [data-k="help"]', '6'); r = await row(p); ok(r.help === '6' && r.per === '8.1', '정비보조 6');
  await p.fill('.rp [data-k="ppl"]', '0'); r = await row(p); ok(r.per === '-', '인원 0 → 인당 -');
  await p.fill('.rp [data-k="ppl"]', ''); await p.press('.rp [data-k="ppl"]', 'Tab'); r = await row(p); ok(r.ppl === '29', '비우면 스케줄 값');
  ok(await p.locator('.rp .lk input').count() === 0, '체크아웃은 고치는 칸 없음');
  await p.click('.rp [data-rst]'); r = await row(p); ok(r.reent === '26' && r.help === '4' && r.per === '8.5', '되돌리기');
  console.log('④ 며칠 · 일주일');
  await p.click('.rp [data-q]:nth-child(2)'); await sleep(300); ok(await p.locator('.rp tr[data-r]').count() === 3, '3일');
  r = await row(p, 1); ok(r.show === 'num' && r.jobs === '236', '모레도 숫자 ' + J(r)); await img(p, '2_3일');
  await p.click('.rp [data-q]:nth-child(3)'); await sleep(300); ok(await p.locator('.rp tr[data-r]').count() === 7, '일주일');
  ok(/1\/1 \(금\) 신정/.test((await row(p, 4)).d), '1/1 신정'); r = await row(p, 6); ok(r.reent === '0' && r.jobs === '200', '배정이 체크아웃보다 많은 날: 재입 0 · 정비수 = 체크아웃'); await img(p, '3_일주일'); await shot(p, '창_일주일_1440');
  await p.fill('.rp tr[data-r="1"] [data-k="reent"]', '30'); ok((await row(p, 1)).jobs === '232', '다른 날 재입 30 → 정비수 232');
  await p.fill('.rp tr[data-r="1"] [data-k="reent"]', '10'); ok(await p.locator('.rp td.per.hi').count() === 1 && await p.isVisible('.rp-hi'), '재입 10 → 인당 9.3: 9유닛 넘음 표시');
  await p.selectOption('.rp [data-all]', 'tbd'); r = await row(p, 5); ok(r.show === 'tbd', '한꺼번에 바꾸기'); await img(p, '4_일주일_미확정');
  await p.fill('.rp tr[data-r="1"] [data-k="reent"]', '20'); ok((await row(p, 1)).show === 'num' && !/추정/.test(await p.innerText('.rp')), '숫자를 넣으면 숫자로 · 추정치 글자 없음');
  await p.fill('.rp [data-dt="to"]', '2027-01-06'); await sleep(300); ok(await p.locator('.rp tr[data-r]').count() === 7 && /1\/4, 1\/5, 1\/6/.test(await p.innerText('.rp-warn')), '없는 주차는 빼고 알림');
  await p.click('.rp [data-a="x"]');
  ok(await p.evaluate(() => JSON.stringify(window.__seed)) === before, '스케줄 자료는 그대로'); ok(!p.errs.length, '화면 오류 없음 ' + p.errs); await p.context().close();
  console.log('⑤ 폭마다');
  await Promise.all([1000, 1093, 1288, 1440, 390].map(async w => {
    const p = await open(b, w, w < 600 ? 844 : 800); await shot(p, '단추_' + w); await openRep(p); await p.click('.rp [data-q]:nth-child(3)'); await sleep(300);
    const o = await p.evaluate(() => { const d = document.querySelector('.dlg'); return { over: document.documentElement.scrollWidth - innerWidth, in: d.scrollWidth - d.clientWidth, sel: Math.min(...[...d.querySelectorAll('td select')].map(e => e.offsetWidth)), cut: [...d.querySelectorAll('td,th,button,td input')].filter(e => e.checkVisibility() && e.scrollWidth > e.clientWidth + 1).map(e => e.innerText.slice(0, 12)), tools: document.querySelector('.wtools').offsetHeight, before: (document.querySelector('#repImg').style.display = 'none', document.querySelector('.wtools').offsetHeight) }; });
    await shot(p, '창_일주일_' + w); ok(o.over <= 0 && o.in <= 0 && !o.cut.length && o.sel >= 90 && (w === 390 || o.tools === o.before) && !p.errs.length, w + 'px ' + J(o)); await p.context().close();
  }));
  await b.close(); console.log(`${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
