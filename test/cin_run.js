// 🟢 정비 들어감 표시 (2026-12-09) — node test/cin_run.js (가명)
//   옛 엑셀: 메이드 카드에 아무 글자나 치면 「IN」 → 앱: 카드 오른쪽 위 점을 누르면 초록 점 + 옅은 초록 바탕(시안 C). jbr/{날}.cin = {이름: 'HH:MM' | ''}
//   VARIANTS=1 이면 시안 4가지 사진도 (A 점만 · B 점+왼쪽 띠 · C 점+옅은 초록 바탕 · D 점+초록 테두리)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.env.OUT || '/tmp';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const NM = ['가람', '나래', '다솜', '마루', '바다', '사랑', '아라', '자람', '하늘', '별빛'];
const r = {}; ROOMS.forEach(x => { const f = Math.floor(+x / 100), s = +x % 100, n = NM[(f + s) % 9]; r[x] = s <= 9 ? ['1', n, '', '', (f + s) % 4 === 0 ? 1 : 0, 0] : ['', '', '', '', 0, s % 3 === 0 ? 1 : 0]; });
const cards = NM.map((n, i) => ({ n, u: i === 9 ? '휴' : '12', in: i === 4 }));   // 바다 = 엑셀 IN, 별빛 = 휴무
const SEED = { 'meta/rsync': { on: true, at: Date.now() },
  ['jbr/' + TODAY]: { date: TODAY, src: 'app', rooms: ROOMS, r, xl: {}, cards, groups: [], roster: NM, cin: { '가람': '08:52', '나래': '09:05', '마루': '' }, at: Date.now() } };
const VAR = { A: '.card.in{box-shadow:none}', B: '.x{}', C: '.card.in{box-shadow:none;background:#EFF8F2;border-color:#BFE3CC}', D: '.card.in{box-shadow:none;border-color:#1E9E5A}' };
(async () => {
  const b = await chromium.launch();
  for (const w of [1000, 1093, 1288, 1440, 390]) {
    const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: w < 500 ? 844 : 900 }, deviceScaleFactor: 2 });
    await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, JSON.parse(JSON.stringify(SEED)));
    await ctx.route('**/*', async route => {
      const u = route.request().url();
      if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
      if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
      const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json';
      return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
    });
    const p = await ctx.newPage(); p.on('pageerror', e => { fail++; console.log('  ❌ ERR', String(e)); }); p.on('dialog', x => x.accept());
    await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.cards .card.cfl', { state: 'attached', timeout: 8000 }); if (w <= 760) await p.click('[data-mv="m"]');   // 휴대폰은 「메이드 · 현황」 쪽에 카드가 있음 (12/27)
    await p.waitForSelector('.cards .card.cfl', { timeout: 8000 }); await sleep(300);
    const st = () => p.$$eval('.cards .card.cfl', L => L.map(e => e.dataset.n + (e.classList.contains('in') ? '●' : e.querySelector('.cin') ? '○' : '-')).join(' '));
    const s0 = await st();
    ok(s0 === '가람● 나래● 다솜○ 마루○ 바다● 사랑○ 아라○ 자람○ 하늘○ 별빛-', w + 'px 처음: ' + s0 + ' (마루 = 껐던 기록, 바다 = 엑셀 IN, 별빛 휴무 = 점 없음)');
    ok(!/\bIN\b/.test(await p.innerText('.cards')), '「IN」 글자 없음');
    const box = await p.locator('.cards').boundingBox();
    await p.screenshot({ path: OUT + '/1_카드_' + (w < 500 ? '휴대폰' : w + 'px') + '.png', clip: { x: 0, y: Math.max(0, box.y - 70), width: w, height: Math.min(box.height + 150, 400) } });
    if (w === 1288) {
      await p.locator('.card[data-n="다솜"] .cin').click(); await sleep(200);
      const d = await p.evaluate(ds => window.__seed['jbr/' + ds], TODAY);
      ok(/^\d\d:\d\d$/.test(d.cin['다솜']) && d.cin['가람'] === '08:52', '다솜 점 누르면 저장: ' + JSON.stringify(d.cin));
      ok((await st()).startsWith('가람● 나래● 다솜●'), '다솜 초록 점');
      ok(!(await p.$('.gridbox.focusing')), '점 누르기는 카드 고르기(그 메이드 방 보기)와 따로');
      const lg = await p.evaluate(ds => Object.keys(window.__seed).filter(k => k.startsWith('jbr/' + ds + '/log/')).map(k => window.__seed[k]).filter(x => x.k === 'cin'), TODAY);
      ok(lg.length === 1 && lg[0].who === '다솜' && lg[0].on === true, '변경 기록 남음');
      ok(/정비 들어감 \d\d:\d\d/.test(await p.getAttribute('.card[data-n="다솜"] .cin', 'title')), '점에 마우스 = 들어간 시각');
      await p.locator('.card[data-n="바다"] .cin').click(); await sleep(200);
      ok((await st()).includes('바다○') && (await p.evaluate(ds => window.__seed['jbr/' + ds].cin['바다'], TODAY)) === '', '엑셀 IN 이었던 바다도 끌 수 있음');
      await p.locator('.card[data-n="사랑"]').click({ position: { x: 20, y: 25 } }); await sleep(200);
      ok(!!(await p.$('.gridbox.focusing')) && (await st()).includes('사랑○'), '카드 이름 쪽 누르면 예전처럼 그 메이드 방 보기 (점은 안 켜짐)');
      await p.locator('.card[data-n="사랑"]').click({ position: { x: 20, y: 25 } }); await sleep(200);
      await p.evaluate(async ds => { const S = await import('../../rm/app/store.js'); await S.merge('jbr/' + ds, { cin: { '아라': '09:30' } }); }, TODAY); await sleep(400);
      ok((await st()).includes('아라●') && (await st()).includes('다솜●'), '다른 PC 에서 켠 것도 바로 보임 · 내 것 그대로');
      await p.evaluate(async ds => { const S = await import('../../rm/app/store.js'); const d = await S.get('jbr/' + ds); await S.merge('jbr/' + ds, { cards: d.cards.filter(c => c.n !== '하늘') }); }, TODAY); await sleep(400);
      ok((await st()).includes('다솜●') && (await st()).includes('아라●'), '카드 배열을 다시 써도(배정 · 노쇼) 표시 그대로');
      await p.screenshot({ path: OUT + '/2_켜고끈뒤_1288px.png', clip: { x: 0, y: Math.max(0, box.y - 70), width: 1288, height: box.height + 150 } });
      if (process.env.VARIANTS) for (const k of Object.keys(VAR)) {
        const h = await p.addStyleTag({ content: VAR[k] }); await sleep(100);
        const bb = await p.locator('.cards').boundingBox();
        await p.screenshot({ path: OUT + '/v_' + k + '.png', clip: { x: bb.x - 4, y: bb.y - 4, width: Math.min(bb.width + 8, 720), height: 62 } });
        await h.evaluate(e => e.remove());
      }
    }
    if (w < 500) { const bb = await p.locator('.card[data-n="다솜"] .cin').boundingBox(); ok(bb && bb.width >= 22 && bb.height >= 20, '휴대폰: 누르는 자리 ' + Math.round(bb.width) + '×' + Math.round(bb.height)); }
    const over = await p.$$eval('.cards .card', L => Math.max(...L.map(e => Math.round(e.getBoundingClientRect().right))) - innerWidth); ok(over <= 0, '카드가 화면 밖으로 안 나감 (' + over + ')');
    await ctx.close();
  }
  await b.close(); console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
