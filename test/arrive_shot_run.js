// 🖼 도착 대비 내비 누르면 공유용 네모난 이미지 (2027-01-01 소장님, 원청 공유용) — node test/arrive_shot_run.js (가명)
//   ① 내비 누름 → 창, 정사각형 2160px 그림 ② 숫자가 내비와 같음 ③ 메이드 성함, 입력자 없음 ④ 복사, 저장 ⑤ 글자판이 뒤 표를 안 건드림 ⑥ 자세히 보기 = 띠 ⑦ 4가지 폭 + 휴대폰
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const BASE = 'https://haeundae-rm.github.io/', HUB = path.resolve(__dirname, '..'), OUT = process.env.OUT || '/tmp/arrshot'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms)), TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const SHIFT = h => Date.parse(TODAY + 'T' + h + ':00+09:00') - Date.now(), PM = SHIFT('14:30');   // 시계를 오늘 14:30 으로 (VC 진단은 12시부터)
const CLK = off => { const D = Date, m = off; window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + m); } static now() { return D.now() + m; } }; };
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const NM = ['가람', '나래', '다솜', '라온', '마루', '바다', '사랑', '아라'], r = {};
ROOMS.forEach((x, i) => { const f = +x.slice(0, -2), s = +x.slice(-2), dn = (i * 7) % 20 < (s <= 4 ? 10 : s >= 12 ? 9 : 6) ? 1 : 0; r[x] = f % 5 === 0 ? ['2', '', '', '', 0, 1] : ['1', NM[(f + s) % 8], '', '', dn, 0]; });
const B0 = ROOMS.filter((x, i) => r[x][4] && i % 9).join(',');   // 도착 예정 넣을 때 이미 완료였던 방 (9칸에 하나는 그 뒤 완료)
const SEED = { ['jbr/' + TODAY]: { date: TODAY, src: 'app', rooms: ROOMS, r, xl: {}, cards: NM.map(n => ({ n, u: '9' })), groups: [], roster: NM }, 'exitw/hb': { at: Date.now() + PM, n: 417, ok: true, msg: '', ver: '0.7.0', vc: 49 },
  ['meta/vcmax_' + TODAY]: { date: TODAY, vc: 131, at: Date.now(), from: Date.parse(TODAY + 'T06:10:00+09:00'), by: '허브' },
  'meta/arrive': { d: { [TODAY]: { s: 'HTL:104/13/90,FOR:72/20/60,FAQ:41/12/30,FOB:9/4/8,HTP:6/2/5,HTJ:5/4/3,RYL:1/0/1,FAK:2/3/0', b: B0, c: '', at: Date.now() + PM - 3600e3, by: '하우스키퍼' } } } };
(async () => {
  const b = await chromium.launch({ env: { ...process.env, LC_ALL: 'C.UTF-8' } });
  const open = async (W, H, mobile) => {
    const ctx = await b.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: W, height: H }, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] }, mobile ? { isMobile: true, hasTouch: true } : {}));
    await ctx.addInitScript(CLK, PM);
    await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' }));
      window.__txt = []; const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, x, y) { window.__txt.push({ t: String(t), w: this.measureText(t).width, x, y, al: this.textAlign }); return f.apply(this, arguments); }; }, SEED);
    await ctx.route('**/*', async route => { const u = route.request().url(); if (!u.startsWith(BASE)) return u.startsWith('blob:') ? route.continue() : route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const [app, ...rest] = u.slice(BASE.length).split(/[?#]/)[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(app === 'hub' ? HUB : '/nope', f); if (!fs.existsSync(file)) return route.fulfill({ status: 404, body: 'nf' });
      return route.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) }); });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 8000 }); await sleep(700); return { ctx, p };
  };
  const run = async (W, H, mobile) => { const { ctx, p } = await open(W, H, mobile), tag = mobile ? '휴대폰' : W + 'px';
    await p.evaluate(() => { window.__txt = []; }); await p.click('#arrTop'); await p.waitForSelector('#arrShare img'); await p.waitForFunction(() => document.querySelector('#arrShare img').naturalWidth);
    ok(await p.evaluate(() => { const i = document.querySelector('#arrShare img'); return i.naturalWidth === 2160 && i.naturalHeight === 2160; }), tag + ' 내비 누르면 정사각형 2160 이미지 창');
    const q = await p.locator('#arrShare .bx').boundingBox(); ok(q.x >= 0 && q.y >= 0 && q.x + q.width <= W && q.y + q.height <= H, tag + ' 창이 화면 안 (' + [q.x, q.y, q.width, q.height].map(Math.round) + ')');
    await p.screenshot({ path: OUT + '/창_' + tag + '.png' });
    if (W === 1440) {
      const T = await p.evaluate(() => window.__txt), all = T.map(t => t.t).join(' '), nav = await p.evaluate(() => { const e = document.querySelector('#arrTop'); return { L: [...e.title.matchAll(/([A-Z]{3}) (\d+)실/g)].map(m => [m[1], +m[2]]), pct: e.querySelector('.al i').textContent.replace('%', '') }; });
      ok(nav.L.length > 4 && nav.L.every(y => T.some(t => t.t === y[0]) && T.some(t => t.t === String(y[1]))) && T.some(t => t.t === String(nav.pct)) && /\(진단 : 부족\)/.test(all) && !/위험|주의/.test(all) && T.some(t => t.t === '도착 대비 객실 정비 실시간 현황'), '제목 「실시간」, 타입, 남은 정비, 정비율, VC 가 내비와 같음: ' + JSON.stringify(nav));
      const KP = ['체크인 전 최대 VC', '현재 VC', '도착 예정', '정비완료', '정비율'].map(k => T.find(t => t.t === k)), dn = Object.values(r).filter(x => x[1] && x[4]).length, ag = Object.values(r).filter(x => x[1]).length;
      ok(KP.every(Boolean) && KP.every((k, i) => !i || k.x > KP[i - 1].x) && KP.every(k => k.w <= 174) && T.some(t => t.t === '131') && T.some(t => t.t === String(dn)) && all.includes('배정된 ' + ag + '실') && Math.round(dn / ag * 100) === +nav.pct, '위쪽 칸 5개 순서, 칸 안에 들어감, 최대 VC 131, 정비완료 ' + dn + ' / 배정 ' + ag);
      ok(!NM.some(n => all.includes(n)) && !/하우스키퍼|·/.test(all), '메이드 성함, 입력자, 가운뎃점 없음');
      const B = T.map(t => ({ t: t.t, y: t.y, a: t.al === 'right' ? t.x - t.w : t.al === 'center' ? t.x - t.w / 2 : t.x, z: t.al === 'right' ? t.x : t.al === 'center' ? t.x + t.w / 2 : t.x + t.w }));
      const hit = B.flatMap((u, i) => B.slice(i + 1).filter(v => Math.abs(u.y - v.y) < 12 && u.a < v.z - 1 && v.a < u.z - 1).map(v => u.t + '|' + v.t)); ok(!hit.length && B.every(u => u.a >= 40 && u.z <= 1040), '글자끼리 안 겹치고 그림 밖으로 안 나감 ' + hit.join(', '));
      const data = await p.evaluate(async () => { const a = await (await fetch(document.querySelector('#arrShare img').src)).arrayBuffer(); return [...new Uint8Array(a)]; }); fs.writeFileSync(OUT + '/공유이미지.png', Buffer.from(data));
      await p.click('[data-as=copy]'); await sleep(400); ok(/복사했어요/.test(await p.locator('#arrShare .ms').innerText()) && await p.evaluate(async () => (await navigator.clipboard.read())[0].types.includes('image/png')), '복사하기 → 그림이 복사됨');
      const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-as=save]')]); ok(/^도착대비_정비현황_\d{4}-\d\d-\d\d_\d{4}\.png$/.test(dl.suggestedFilename()), '파일로 저장: ' + dl.suggestedFilename());
      await p.keyboard.press('Escape'); ok(await p.locator('#arrShare').count() === 0, 'Esc = 닫기');
      await p.locator('.c[data-i]').nth(5).click(); const g = () => p.evaluate(() => [...document.querySelectorAll('.c[data-i]')].map(x => x.innerText + x.className).join('|')); const g0 = await g();
      await p.click('#arrTop'); await p.waitForSelector('#arrShare img'); for (const k of ['Backspace', 'Delete', '1', '4', ' ']) await p.keyboard.press(k); await sleep(200);
      ok(await g() === g0, '창이 떠 있을 때 글자판을 눌러도 뒤 표가 안 바뀜'); await p.evaluate(() => window.ARRSHOT.close());
      // 타입이 많거나 하나뿐이거나 VC 가 없어도 안 겹침
      for (const [nm, n, vc] of [['14타입', 14, { v: 120, lv: 0 }], ['1타입', 1, null], ['오전', 12, { v: 9, lv: null }]]) { const o = await p.evaluate(([n, vc]) => { window.__txt = []; const c = window.ARRSHOT.paint({ day: '2027-01-01', now: '09:51', at: '09:51', src: '전산', vc, today: true, vm: vc ? { vc: 188, from: Date.parse('2027-01-01T09:40:00+09:00') } : null, want: 417, dn: 388, ag: 388, pct: 100, rows: Array.from({ length: n }, (_, i) => ({ t: i % 2 ? 'FAW' : 'HTL', want: 188, ok: 188, need: i % 3 ? 188 : 0, pct: i % 4 ? 100 : null })) });
          return { u: c.toDataURL(), B: window.__txt.map(t => ({ t: t.t, y: t.y, a: t.al === 'right' ? t.x - t.w : t.al === 'center' ? t.x - t.w / 2 : t.x, z: t.al === 'right' ? t.x : t.al === 'center' ? t.x + t.w / 2 : t.x + t.w })) }; }, [n, vc]);
        if (nm === '오전') ok(!o.B.some(t => /진단/.test(t.t)), '오전 이미지에는 진단 없음');
        ok(!o.B.some((u, i) => o.B.slice(i + 1).some(v => Math.abs(u.y - v.y) < 12 && u.a < v.z - 1 && v.a < u.z - 1)), nm + ' 글자 안 겹침'); fs.writeFileSync(OUT + '/' + nm + '.png', Buffer.from(o.u.split(',')[1], 'base64')); }
      await p.click('#arrTop'); await p.waitForSelector('#arrShare img');
    }
    await p.click('[data-as=more]'); await sleep(250); ok(await p.locator('#arrShare').count() === 0 && await p.locator('.arrb').count() === 1, tag + ' 자세히 보기 → 창 닫히고 띠 열림');
    ok(!p.errs.length, tag + ' 오류 없음 ' + (p.errs[0] || '')); await ctx.close(); };
  await Promise.all([[1000, 700], [1093, 614], [1288, 720], [1440, 900], [390, 844, true]].map(a => run(...a)));
  await b.close(); console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
