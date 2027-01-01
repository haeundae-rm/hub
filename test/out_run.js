// 🤝 외주 근태현황 시험 (2027-01-01) — node test/out_run.js  (가명)
//   룸메이드 = 그루 인사이트 (구분 외주, 저장 글자는 예전 그대로 '유아이티'), 정비보조 = 유아이티 (정비 지원 앱 출퇴근). 엑셀 시트 2장
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const STAFF = ['가람', '나래', '다솜'], OUT = ['린다', '마이', '소피아', '안나', '제니', '쿠엔'], NAMES = STAFF.concat(OUT), HELP = ['강하늘', '고은별', '문바다', '서가을', '한여름'];
const ROOMS = []; for (let f = 12; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const day = (ds, d) => { const on = NAMES.filter((n, i) => n !== '쿠엔' && (d + i) % 7 > 1), r = {}; ROOMS.forEach((rm, i) => { r[rm] = i < on.length * 8 ? ['1', on[i % on.length], '', '', 1, 0] : ['', '', '', '', 0, 1]; });
  return { date: ds, src: 'excel', rooms: ROOMS, r, xl: {}, cards: NAMES.map(n => ({ n, u: '8', in: false })), groups: [], roster: NAMES, at: Date.now() }; };
const SEED = { 'meta/rsync': { on: true, at: 1 }, 'jbr/cfg-2026-10': { kt: { v: 2, mk: [], io: [], gb: NAMES.filter(n => n !== '제니').map(n => ({ n, g: OUT.includes(n) ? '유아이티' : '직원' })) } } };   // 예전에 저장된 달 그대로 · 제니 = 처음 온 분
NAMES.forEach((n, i) => { SEED['leave_people/p' + i] = { name: n, hire: '', target: !OUT.includes(n) }; });
let id = 0; const want = {}; let man = 0;
for (let d = 1; d <= 30; d++) { const ds = '2026-11-' + String(d).padStart(2, '0'); SEED['jbr/' + ds] = day(ds, d);
  if (d >= 5) HELP.forEach((n, i) => { if ((d + i) % 6 > 1) { const at = Date.parse(ds + 'T10:00:00+09:00'); SEED['sup/' + ds + '/rows/r' + id++] = { tab: '근태', row: [null, ds, n, '출근', '', '', '본인', '10:00'], at, clientAt: at, by: '본인' }; want[n] = (want[n] || 0) + 1; man++; } }); }
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1440, height: 950 }, timezoneId: 'Asia/Seoul', locale: 'ko-KR' });
  await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; const D = Date, off = D.UTC(2026, 11, 2, 1, 0) - D.now(); window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + off); } static now() { return D.now() + off; } }; }, SEED);
  await ctx.route('**/*', r => { const u = r.request().url(); if (!u.startsWith(BASE)) return r.fulfill({ status: 200, body: '' });
    const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.fulfill({ status: 404, body: 'nf' });
    r.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) }); });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('dialog', d => d.accept());
  const SH = process.env.SHOTS || '/tmp/out_shots'; fs.mkdirSync(SH, { recursive: true });
  const login = async (pg, who) => { await pg.waitForSelector('[data-jwho="' + who + '"]', { timeout: 8000 }); await pg.click('[data-jwho="' + who + '"]'); await pg.fill('#jpw', 'pw'); await pg.click('[data-jlogin]'); };
  await p.goto(BASE + 'hub/jbr/?close=out'); await login(p, 1); await p.waitForSelector('.outcs', { timeout: 8000 }); await sleep(900);
  const head = () => p.$$eval('table.kt thead th.ktn', L => L.map(x => x.childNodes[0].textContent)), main = () => p.innerText('#main');
  const foot = async lab => p.$$eval('table.kt tfoot tr', (L, lab) => { const r = L.find(x => x.cells[0].innerText.trim() === lab); return r ? [...r.cells].slice(1).map(c => c.innerText.trim()) : null; }, lab);
  ok(await p.$eval('[data-ctab="out"]', x => x.classList.contains('on')), '허브 결산 목록 주소(?close=out)로 바로 열림');
  ok((await head()).join() === '린다,마이,소피아,안나,제니', '외주 룸메이드만 (직원 3명 없음, 정비 없는 쿠엔 빠짐) → ' + await head());
  let t = await main(); ok(/그루 인사이트[\s\S]*룸메이드 5명/.test(t) && /유아이티[\s\S]*정비보조 5명/.test(t), '업체 칸: 그루 인사이트 룸메이드 5명, 유아이티 정비보조 5명');
  ok(/정비 기록이 없는 분: 쿠엔/.test(t) && /외주로 추정한 분이 2명|외주로 추정한 분이 1명/.test(t), '정비 없는 분, 추정 안내'); ok(!/만근 미달/.test(t), '만근, 특근은 안 보임');
  const w0 = (await foot('근무일수')).slice(0, 5).map(Number), exp = OUT.slice(0, 5).map(n => Object.keys(SEED).filter(k => /^jbr\/2026-11-/.test(k) && Object.values(SEED[k].r).some(v => v[1] === n)).length);
  ok(w0.join() === exp.join(), '근무일수 = 정비한 날 수 ' + w0);
  const shot = async nm => { for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 1000 }); await sleep(200); await p.evaluate(() => scrollTo(0, scrollY + document.querySelector('.ctabs').getBoundingClientRect().top - 120)); await p.screenshot({ path: SH + '/' + nm + '_' + w + '.png' });
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.outc,.ctabs button')].every(x => x.scrollWidth <= x.clientWidth + 1 && x.getBoundingClientRect().right <= innerWidth)), nm + ' ' + w + 'px 안 잘림'); } };
  await shot('1_룸메이드');
  const empty = await p.$$eval('table.kt td.kh', L => L[0].dataset.kc), j = +empty.split(':')[0]; await p.click('[data-kc="' + empty + '"]'); await sleep(200);
  ok((await p.$$eval('#ktpop [data-ktset]', L => L.map(x => x.textContent).join())) === '교육,TF팀,휴무,넣기', '칸 단추 = 교육, TF팀, 휴무 (연차 없음)');
  await p.click('#ktpop [data-ktset="교육"]'); await sleep(400);
  ok(+(await foot('근무일수'))[j] === w0[j] + 1, '교육 넣으면 그분 근무일수 +1'); ok(await p.evaluate(n => window.__seed['jbr/cfg-2026-11'].kt.mk.some(x => x.n === n && x.v === '교육'), OUT[j]), '저장된 이름이 맞음');
  await p.click('details.ktset summary'); await sleep(100); ok(/외주 \(그루 인사이트\)/.test(await p.innerText('details.ktset')) && !/유아이티/.test(await p.innerText('details.ktset')), '구분 글자 = 외주 (그루 인사이트)');
  await p.selectOption('[data-ktgb="안나"]', '직원'); await sleep(400); ok(!(await head()).includes('안나'), '안나 직원 → 외주 표에서 빠짐');
  await p.selectOption('[data-ktgb="안나"]', { label: '외주 (그루 인사이트)' }); await sleep(400);
  const gb = await p.evaluate(() => window.__seed['jbr/cfg-2026-11'].kt.gb); ok((await head()).includes('안나') && gb.find(x => x.n === '안나').g === '유아이티' && gb.find(x => x.n === '가람').g === '직원', '다시 외주 → 저장 글자는 예전 것 그대로');
  await p.click('[data-outco="sup"]'); await sleep(300); ok((await head()).join() === HELP.join(), '정비보조 5명 가나다 순');
  const f2 = await foot('출근일수'); ok(f2.slice(0, 5).map(Number).join() === HELP.map(n => want[n]).join() && +f2[5] === man, '출근일수 ' + f2); ok(/11\/5 전에는/.test(await main()), '앱 기록 시작 전 안내'); await shot('2_정비보조');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-xlc="out"]')]), fx = SH + '/외주근태현황_예시_가명.xlsx'; await dl.saveAs(fx);
  const X = JSON.parse(execFileSync('python3', ['-W', 'ignore', '-I', '-c', "import openpyxl,sys,json\nwb=openpyxl.load_workbook(sys.argv[1]);print(json.dumps({s.title:[[c.value for c in r] for r in s] for s in wb},ensure_ascii=False))", fx]).toString()), K = Object.keys(X), fr = (s, l) => X[s].find(r => r[0] === l);
  ok(K.join() === '그루 인사이트,유아이티', '엑셀 시트 = ' + K); ok(fr('그루 인사이트', '근무일수')[2 + j] === w0[j] + 1 && fr('유아이티', '출근일수')[7] === man, '엑셀 합계 = 화면');
  await p.click('[data-ctab="att"]'); await sleep(600); t = await main(); ok((await head()).join() === STAFF.join() && /외주\(그루 인사이트\) 6명 제외/.test(t), '근태현황 = 직원 3명, 외주 6명 제외'); await p.click('.outgo'); await sleep(300); ok(!!(await p.$('.outcs')), '「외주 근태현황 보기」로 넘어감');
  await p.evaluate(() => sessionStorage.removeItem('fu')); await p.goto(BASE + 'hub/jbr/?close=out&x=1'); await login(p, 0); await p.waitForSelector('.outcs'); await sleep(500); await p.click('[data-outco="sup"]'); await sleep(200); ok(/소장 · 부소장 계정에서만/.test(await main()), '하우스키퍼 계정: 정비보조는 안내만');
  ok(!errs.length, '화면 오류 없음 ' + errs.join(' | ')); console.log('\n' + pass + ' 통과, ' + fail + ' 실패'); await b.close(); process.exit(fail ? 1 : 0);
})();
