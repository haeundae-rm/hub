// 👩 고객만족도 「룸메이드별 약점」 화면 시험 (2026-12-24) — node test/voc_maid_run.js [사진 폴더] · 이름은 모두 가명
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: process.env.HUB || path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/', OUT = process.argv[2] || '/tmp/voc_maid'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const day = n => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const SEED = {}; let id = 0;
const v = (maid, room, ago, nights, text, o) => { SEED['voc/v' + (++id)] = Object.assign({ date: day(-ago + nights), kind: '개선', cat: '객실', text, raw: text, room, ci: day(-ago), co: day(-ago + nights), resp: ['정비'], types: [], maid, maidDay: day(-ago), maidAt: 0, maidHow: maid ? '입실일 완료' : '기록 없음', trial: true, by: '소장', at: 1 }, o || {}); };
v('가람', '1201', 40, 1, '욕실 바닥에 머리카락이 여러 개 있었어요'); v('가람', '1405', 31, 1, '침대 시트에 머리카락이 붙어 있어요'); v('가람', '1712', 22, 1, '세면대 배수구에 머리카락'); v('가람', '1010', 12, 1, '거울에 얼룩이 있었어요');
v('나래', '1302', 35, 1, '창틀에 먼지가 쌓여 있어요'); v('나래', '1603', 18, 1, '침대 밑 먼지'); v('나래', '1604', 15, 1, '객실이 깨끗하고 좋았어요', { kind: '칭찬' });
v('다솜', '1507', 20, 1, '수건이 부족했어요'); v('라온', '1808', 25, 3, '화장실 냄새가 나요');   // 연박 — 중간에 가람이 정비
v('라온', '1809', 10, 1, '정돈이 잘 되어 있어요', { kind: '칭찬' }); v('마루', '2003', 9, 1, '아주 깨끗해요', { kind: '칭찬' }); v('', '2105', 8, 1, '식탁 위 얼룩');
v('', '2106', 200, 1, '오래된 먼지'); v('마루', '2107', 7, 1, '에어컨 고장', { resp: ['시설'], maid: '' });
SEED['days/' + day(-24) + '/recs/1808_가람'] = { room: '1808', maid: '가람', status: '완료', clientAt: 1 };
(async () => {
  const b = await chromium.launch();
  for (const W of [390, 1000, 1093, 1288, 1440]) {
    const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: W, height: 900 }, deviceScaleFactor: 2 });
    await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; window.__hubFast = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' })); }, SEED);
    await ctx.route('**/*', async route => {
      const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const [app, ...rest] = decodeURIComponent(u.slice(BASE.length)).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
      const ct = /\.m?js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.css$/.test(file) ? 'text/css' : /\.png$/.test(file) ? 'image/png' : 'application/json';
      return route.fulfill({ status: 200, contentType: /png/.test(ct) ? ct : ct + '; charset=utf-8', body: fs.readFileSync(file) });
    });
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto(BASE + 'hub/#quality'); await p.waitForSelector('[data-voc]', { timeout: 10000 }); await sleep(600);
    await p.locator('[data-voc]').first().click(); await p.waitForSelector('[data-vtab="maid"]'); await p.click('[data-vtab="maid"]'); await sleep(500);
    const row = n => p.locator('tr[data-vwho="' + n + '"]');
    await row('가람').click(); await sleep(150);
    if (W === 1440) {
      ok(/반복 약점/.test(await row('가람').innerText()), '가람 = 반복 약점'); ok(/지켜보기/.test(await row('나래').innerText()), '나래 = 지켜보기');
      ok(/판단 보류/.test(await row('다솜').innerText()), '다솜 = 판단 보류'); ok(/참고 1/.test(await row('라온').innerText()), '라온 연박(중간에 다른 분 정비) = 참고');
      const d = await p.locator('.vm-d').innerText(); ok(/머리카락 3건/.test(d) && /욕실 2/.test(d) && /확인할 점/.test(d), '펼치면 약점 · 나온 곳 · 확인할 점');
      ok(/못 찾은 정비 불만 1건/.test(await p.locator('#vocin').innerText()), '못 찾은 건 따로 (6개월 안 1건)');
      await p.click('[data-vper="all"]'); await sleep(200); ok(/못 찾은 정비 불만 2건/.test(await p.locator('#vocin').innerText()), '「전체」로 바꾸면 오래된 건도');
      await p.click('[data-vper="6"]'); await sleep(200);
      await row('라온').click(); await sleep(150); ok(/연박 중 가람 님도 정비/.test(await p.locator('.vm-d').innerText()), '참고 까닭 보임');
      await p.evaluate(() => document.addEventListener('click', e => { if (e.target.download) window.__dl = e.target.download; }, true)); const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-vcsv]')]); const csv = fs.readFileSync(await dl.path(), 'utf8');
      ok(/^VOC_룸메이드별_최근6개월_/.test(await p.evaluate(() => window.__dl)) && /머리카락,욕실,/.test(csv) && /연박 중 가람/.test(csv), '엑셀에 약점 · 나온 곳 · 참고');
      await row('가람').click(); await sleep(150);
      await p.click('[data-vtab="year"]'); await sleep(150); ok(/메이드별 \(정비 책임 건\)/.test(await p.locator('#vocin').innerText()), '연간 누계 그대로'); await p.click('[data-vtab="list"]'); await sleep(150); await p.click('[data-vtab="maid"]'); await sleep(200);
    }
    ok(await p.evaluate(() => { const e = document.getElementById('vp'); return e.scrollWidth <= e.clientWidth + 1; }) && !errs.length, W + 'px 옆으로 안 넘침 · 오류 없음 ' + errs.join(' '));
    await p.evaluate(() => { document.getElementById('vp').scrollTop = document.querySelector('.vtabs').offsetTop - 10; }); await sleep(100);
    await p.screenshot({ path: OUT + '/voc_maid_' + W + '.png' }); await ctx.close();
  }
  await b.close(); console.log(pass + '개 통과 · ' + fail + '개 실패'); process.exit(fail ? 1 : 0);
})();
