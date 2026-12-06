// 👥 미화 · 사우나 근무자 앱 시험 (2026-12-05) — 계정 없이 공통 4자리 · node test/crew_run.js [사진 폴더]   (가명)
// 가짜 store 는 규칙이 없어서 window.__deny 로 「4자리가 다르면 misched_crew 만들기 거절」을 흉내 냄 (진짜는 Firestore 규칙 v35)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
const OUT = process.argv[2] || '/tmp/crew_shots'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['강가을', '나봄', '도여름', '류하늘', '문새벽'];
const SEED = {
  'misched_secret/code': { code: '2468', at: 1 },
  'misched/sauna_2026-12': { part: 'sauna', ym: '2026-12', min: null, sent: null, pub: null, rows: NAMES.map((n, i) => ({ id: 's' + i, name: n, grp: ['캐셔', '남탕', '남탕', '여탕', '여탕'][i], base: '', v: Array(31).fill('') })) },
  'misched/mihwa_2026-12': { part: 'mihwa', ym: '2026-12', min: null, sent: { at: 1764900000000, by: '반장' }, pub: { at: 1764900000000, by: '반장', rows: [{ id: 'm0', name: '강가을', grp: '외부조', base: 'A', v: Array(31).fill('A') }] }, rows: [{ id: 'm0', name: '강가을', grp: '외부조', base: 'A', v: Array(31).fill('A') }] }
};
const WHO = { boss: { uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'x+admin@x' } };
async function page(b, vp, who, url, seed, ctx0) {
  const ctx = ctx0 || await b.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul' }, vp));
  if (!ctx0) {
    await ctx.addInitScript(([s, w]) => {
      if (!sessionStorage.getItem('seed')) sessionStorage.setItem('seed', JSON.stringify(s));
      window.__seed = JSON.parse(sessionStorage.getItem('seed'));
      // 다른 화면으로 가도 자료가 남게 (같은 휴대폰 흉내)
      setInterval(() => sessionStorage.setItem('seed', JSON.stringify(window.__seed)), 100);
      if (w && !sessionStorage.getItem('fu')) sessionStorage.setItem('fu', JSON.stringify(w));
      if (!w) window.__anonUid = 'anon-phone-1';
      window.__deny = (p, d) => p.startsWith('misched_crew/') && (!d || !window.__seed['misched_secret/code'] || d.code !== window.__seed['misched_secret/code'].code);
      window.confirm = () => true;
    }, [seed || SEED, WHO[who] || null]);
    await ctx.route('**/*', async route => {
      const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/') || f === '') f += 'index.html';
      if (!ROOT[app]) return route.fulfill({ status: 404, body: 'nf' });
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app], f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
      const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json';
      return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
    });
  }
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); p.on('dialog', d => d.accept());
  await p.goto(BASE + url); await sleep(700); return p;
}
const doc = (p, k) => p.evaluate(k => window.__seed[k], k);
(async () => {
  const b = await chromium.launch();
  const PH = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
  console.log('① 근무자 앱 첫 화면 · 4자리');
  let p = await page(b, PH, null, 'hub/cs/');
  ok(await p.$('#crewCode') != null && !(await p.$('.go')), '처음엔 4자리만 물음 (메뉴 안 보임)');
  const og = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('meta[property^="og:"]')].map(m => [m.getAttribute('property'), m.content])));
  ok(og['og:title'] === '미화 · 사우나 근무표' && /^https:\/\/haeundae-rm\.github\.io\/hub\/cs\/og\.jpg/.test(og['og:image']) && fs.existsSync(path.join(ROOT.hub, 'cs/og.jpg')), '카톡 미리보기 카드 (제목 · 그림 주소 · 그림 파일)');
  ok((await p.$eval('link[rel=manifest]', l => l.getAttribute('href'))).startsWith('manifest.json') && await p.$eval('link[rel=apple-touch-icon]', l => l.getAttribute('href')) === 'icon-180.png', '홈 화면 앱 (manifest · 5안 아이콘)');
  await p.screenshot({ path: path.join(OUT, '1_4자리_폰.png') });
  await p.fill('#crewCode', '1111'); await sleep(500);
  ok(/맞지 않아요/.test(await p.innerText('main')) && !(await doc(p, 'misched_crew/anon-phone-1')), '틀린 4자리 → 「맞지 않아요」 · 안 들어가짐');
  await p.fill('#crewCode', '2468'); await sleep(500);
  ok(await p.$$eval('.go', x => x.length) === 3 && (await doc(p, 'misched_crew/anon-phone-1')).code === '2468', '맞으면 메뉴 3개 (미화 · 사우나 · 캐셔)');
  await p.screenshot({ path: path.join(OUT, '2_메뉴_폰.png') });
  const ctx = p.context();
  await p.reload(); await sleep(700);
  ok(await p.$$eval('.go', x => x.length) === 3, '다시 열어도 안 물음 (이 휴대폰 기억)');
  ok(/홈 화면에 올리기/.test(await p.innerText('main')), '설치 안내 보임 (크롬 신호 전)');
  await p.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = () => { window.__prompted = 1; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); window.dispatchEvent(e); }); await sleep(200);
  ok(await p.$('#inst') != null, '크롬 설치 신호 → 「📲 홈 화면에 앱 설치」 버튼');
  await p.screenshot({ path: path.join(OUT, '2b_설치버튼_폰.png') });
  await p.click('#inst'); await sleep(200); ok(await p.evaluate(() => window.__prompted) === 1 && !(await p.$('#inst')), '누르면 설치 창 · 버튼 사라짐');
  console.log('② 사우나 스케줄 · 근무자로 적기');
  ok(JSON.parse(fs.readFileSync(path.join(ROOT.hub, 'cs/manifest.json'), 'utf8')).scope === './', '앱 범위 = cs/ 만 (허브 아이콘과 안 겹침)');
  await p.click('.go[href*="sauna"]'); await sleep(1200);
  ok(new URL(p.url()).pathname.endsWith('/hub/cs/') && !(await p.$eval('#fr', e => e.hidden)), '주소는 cs/ 그대로 · 스케줄은 앱 안에 겹쳐 열림');
  const f = p.frames().find(x => x.url().includes('/misched/'));
  ok(f && !(await f.$('#crewCode')) && !(await f.$('#pw')), '스케줄 화면도 바로 열림 (로그인 안 물음)');
  await f.click('[data-tab="edit"]'); await sleep(400);
  await f.click('[data-r="s0"][data-d="3"]'); await f.waitForSelector('.dlg .codes'); await f.click('.dlg [data-c="B"]'); await sleep(500);
  let S = await f.evaluate(() => window.__seed['misched/sauna_2026-12']); ok(S.rows[0].v[2] === 'B' && S.updBy === '근무자', '근무자가 칸 적기 · 바로 저장');
  ok(!/🔑|반장 비밀번호|하루 최소/.test(await f.innerText('main')), '근무자에겐 관리 버튼 안 보임');
  await p.screenshot({ path: path.join(OUT, '3_사우나_근무자_폰.png') });
  await f.click('.back'); await sleep(500);
  ok(await p.$eval('#fr', e => e.hidden) && await p.$$eval('.go', x => x.length) === 3, '‹ 누르면 근무자 앱 메뉴로');
  await p.click('.go[href*="cashier"]'); await sleep(900); await p.goBack(); await sleep(400);
  ok(await p.$eval('#fr', e => e.hidden) && new URL(p.url()).pathname.endsWith('/hub/cs/'), '휴대폰 뒤로가기도 메뉴로');
  console.log('③ 미화는 보기 · 편성은 반장 4자리');
  await p.goto(BASE + 'hub/misched/?p=mihwa&from=cs'); await sleep(900);
  ok(/강가을/.test(await p.innerText('main')) && !(await p.$('#crewCode')), '미화 완료본 보임');
  ok(/🔒|M8 11V8a4/.test(await p.innerHTML('[data-tab="edit"]')), '미화 편성은 자물쇠 (반장 4자리)');
  console.log('④ 캐셔 휴무');
  await p.goto(BASE + 'hub/misched/cashier.html?from=cs'); await sleep(900);
  ok(!(await p.$('#crewCode')) && !(await p.$('#pw')) && /캐셔/.test(await p.innerText('body')), '캐셔 휴무도 바로 열림');
  ok(!p.errs.length, '오류 없음 ' + p.errs.join(' | '));
  console.log('⑤ 4자리를 바꾸면 다시 물음');
  await p.evaluate(() => { window.__seed['misched_secret/code'] = { code: '9999', at: 2 }; delete window.__seed['misched_crew/anon-phone-1']; });   // 진짜: 규칙이 옛 4자리 근무자 읽기를 막음
  await sleep(300); await p.goto(BASE + 'hub/cs/'); await sleep(800);
  ok(await p.$('#crewCode') != null, '새 4자리를 다시 물음');
  await ctx.close();
  console.log('⑥ 소장: 공통 4자리 정하기 · 관리자 로그인 길');
  p = await page(b, { viewport: { width: 1288, height: 860 } }, 'boss', 'hub/misched/?p=sauna');
  await p.click('[data-crewcode]'); await p.waitForSelector('#ccIn');
  ok(/지금: 2468/.test(await p.innerText('.dlg')), '지금 4자리 보임 (소장)');
  await p.fill('#ccIn', '1357'); await p.click('.dlg [data-ok]'); await sleep(400);
  ok((await doc(p, 'misched_secret/code')).code === '1357', '새 4자리 저장');
  await p.screenshot({ path: path.join(OUT, '4_소장_4자리_1288.png') });
  ok(!p.errs.length, '오류 없음 ' + p.errs.join(' | ')); await p.context().close();
  p = await page(b, PH, null, 'hub/misched/?p=sauna');
  ok(await p.$('#crewCode') != null, '스케줄 주소로 바로 와도 4자리 칸');
  await p.click('[data-admin="1"]'); ok(await p.$('#pw') != null, '「관리자 계정으로」 → 기존 로그인');
  await p.screenshot({ path: path.join(OUT, '5_관리자길_폰.png') }); await p.context().close();
  for (const w of [1000, 1093, 1288, 1440]) {
    p = await page(b, { viewport: { width: w, height: 800 } }, 'boss', 'hub/cs/');
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    ok(ov <= 0 && await p.$$eval('.go', x => x.length) === 3 && !p.errs.length, w + 'px 근무자 앱 (소장 계정은 바로 메뉴) · 넘침 없음');
    await p.screenshot({ path: path.join(OUT, '6_PC_' + w + '.png') }); await p.context().close();
  }
  const h = await page(b, { viewport: { width: 1288, height: 860 } }, 'boss', 'hub/');
  await h.click('[data-go="cs"]').catch(() => {}); await sleep(400);
  ok(await h.$('a[href="./cs/"]') != null, '허브 「미화 / 사우나」 안에 「📲 근무자 앱」');
  await h.context().close();
  console.log(`\n${pass} 통과 · ${fail} 실패 · 사진 ${OUT}`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
