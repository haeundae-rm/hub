// 📱 정비보고서 휴대폰 보기 시험 (12/27). 가짜 store, 실제 Firebase 안 씀
// 실행: node test/jbr_mobile_run.js   (SHOT=폴더 → 가명 화면 사진)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const BASE = 'https://haeundae-rm.github.io/', HUB = path.join(__dirname, '..'), RM = path.join(HUB, '..', 'rm'), SHOT = process.env.SHOT;
const D = '2026-12-27', at = (h, d) => Date.parse((d || D) + 'T' + h + ':00+09:00');
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const src = fs.readFileSync(path.join(__dirname, 'home_fit_run.js'), 'utf8');
const base = new Function(src.slice(src.indexOf('const D = '), src.indexOf('(async () =>')) + ';return seed')();
function seed() {   // 층마다 17실 · 네 글자 가명
  const s = base({}), N = ['가람하나', '나래두리', '다솜세나', '라온네모', '마루하나', '바다두리', '사랑세나', '아라네모'], r = {}; let i = 0;
  for (let f = 31; f >= 4; f--) for (let k = 1; k <= 17; k++, i++) { const v = i % 9; r[f * 100 + k] = v ? [String([1, 4, 3, 4, 1, 4, 2, 4][v - 1]), N[(i / 6 | 0) % 8], v === 3 && i % 4 === 0 ? '시설(에어컨)' : '', '', v === 5 ? 1 : 0, 0] : ['', '', '', '', 0, 1]; }
  s['jbr/' + D] = { date: D, src: 'app', file: '', rooms: Object.keys(r).sort((a, b) => b - a), r, xl: {}, cards: N.map(n => ({ n, u: '9', in: true })), groups: [{ name: '가명단체', time: '15:00', rooms: '2101,2102,2103' }], roster: N, at: Date.now() }; return s;
}
(async () => {
  const b = await chromium.launch(), errs = [];
  async function open(w, h, o = {}) {
    const c = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: h }, deviceScaleFactor: SHOT ? 2 : 1, isMobile: !!o.phone, hasTouch: !!o.phone });
    await c.addInitScript(([s, o]) => { window.__seed = s; window.__live = 1; window.__hubFast = 1; if (o.deny) window.__denyQ = 1; if (!o.nopin) ['hub_pin_ok', 'hub_pin_ok_close', 'hub_pin_ok_insp'].forEach(k => sessionStorage.setItem(k, '9999999999999'));
      sessionStorage.setItem('fu', JSON.stringify({ uid: o.hk ? 'nBL2QYezEmRNRmBRMXN6LNPJO2s2' : 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+' + (o.hk ? 'hk' : 'admin') + '@gmail.com' })); }, [seed(), o]);
    await c.route('**/*', r => { const x = r.request().url(); if (!x.startsWith(BASE)) return r.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const [app, ...y] = x.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = y.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(HUB, 'test/fake_store.js') : path.join(app === 'rm' ? RM : HUB, f);
      if (!fs.existsSync(file)) return r.fulfill({ status: 404, body: '' });
      const ty = { '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' }[path.extname(file)] || 'application/json';
      r.fulfill({ status: 200, contentType: ty + (ty === 'image/png' ? '' : '; charset=utf-8'), body: fs.readFileSync(file) }); });
    await c.clock.install({ time: at('10:23') }); const p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(String(e)));
    await p.goto(BASE + 'hub/jbr/' + (o.at || '')); await p.clock.runFor(3000); await p.waitForTimeout(250); await p.clock.runFor(1500); return p;
  }
  const type = async (p, t) => { await p.fill('#fdq', t); await p.clock.runFor(900); await p.waitForTimeout(80); return p.evaluate(() => document.querySelector('.fd-l').innerText); };
  const shot = (p, n) => SHOT && p.screenshot({ path: path.join(SHOT, n + '.png') });
  const go = async (p, ms = 500) => { await p.clock.runFor(ms); await p.waitForTimeout(80); }, cell = async (p, k) => { const i = await p.evaluate(k => { const e = [...document.querySelectorAll('.c[data-i]')].find(e => e.querySelector('.no').firstChild.data === k); return e.dataset.i; }, k); await p.tap('.c[data-i="' + i + '"]'); };
  await Promise.all([[360, 740], [390, 844], [412, 915]].map(async ([w, h]) => { const p = await open(w, h, { phone: 1 }); await shot(p, '정비_객실판_' + w);
    const m = await p.evaluate(() => { const L = [...document.querySelectorAll('.g .nm')]; return { x: document.documentElement.scrollWidth, top: Math.round(document.querySelector('.gridbox').getBoundingClientRect().top), n: L.length, cut: L.filter(e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().right > e.closest('.c').getBoundingClientRect().right - 1; }).length, cards: document.querySelector('.cards').offsetHeight, bar: document.querySelector('#ebar').offsetHeight }; });
    ok(m.x === w && m.top < 320 && m.n > 300 && !m.cut && !m.cards && !m.bar, w + ': 옆 넘침 없음 · 객실 판이 먼저 · 네 글자 이름 안 잘림 ' + JSON.stringify(m));
    await p.tap('[data-mf="12"]'); await go(p); const f = await p.evaluate(() => { const b = document.querySelector('button.fl[data-flp="12"]').getBoundingClientRect(), s = document.querySelector('#mfl').getBoundingClientRect(); return { gap: Math.round(b.top - s.bottom), st: Math.round(s.top), on: document.querySelector('#mfl .on').dataset.mf }; }); ok(f.gap >= 0 && f.gap < 12 && f.st === 0 && f.on === '12', w + ': 층 숫자 → 12층, 줄은 위에 붙음 ' + JSON.stringify(f));
    await p.evaluate(() => scrollTo(0, 1e6)); await go(p); ok(await p.evaluate(() => document.querySelector('#mfl .on').dataset.mf === '4'), w + ': 맨 아래 = 4층 표시');
    await cell(p, '409'); await go(p); const s = await p.evaluate(() => { const b = document.querySelector('#ebar').getBoundingClientRect(), c = document.querySelector('.c.cur').getBoundingClientRect(); return { sheet: Math.round(b.height), bot: Math.round(b.bottom), over: Math.round(c.bottom - b.top), foc: document.activeElement.tagName, x: document.documentElement.scrollWidth, cut: [...document.querySelectorAll('#ebar .eb1 button')].filter(e => e.offsetWidth && (e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth)).length }; });
    ok(s.sheet > 100 && s.sheet < h * .62 && s.bot === h && s.over <= 0 && s.foc !== 'INPUT' && s.x === w && !s.cut, w + ': 방 누르면 입력 단추가 아래에, 고른 방 안 가림 · 자판 안 뜸 ' + JSON.stringify(s)); await shot(p, '정비_입력_' + w); await p.context().close(); }));
  { const p = await open(390, 844, { phone: 1 }); await cell(p, '3103'); await go(p); await cell(p, '3103'); await go(p); ok(await p.evaluate(() => !document.querySelector('.c.sel') && !document.querySelector('#ebar').offsetHeight), '한 번 더 누르면 풀림');
    await cell(p, '3103'); await go(p); await p.tap('#ebar [data-st="1"]'); await go(p, 1500); ok(await p.evaluate(() => /s1/.test(document.querySelector('.c.cur').className)), '1 퇴실 누르면 바뀜'); ok(await p.evaluate(() => document.activeElement.tagName !== 'INPUT'), '눌러도 자판 안 뜸');
    await p.fill('#cmd', '나래두리'); await p.press('#cmd', 'Enter'); await go(p, 1000); ok(await p.evaluate(() => /나래두리/.test([...document.querySelectorAll('.c[data-i]')].find(e => /3103/.test(e.textContent)).textContent) && /3103/.test(document.querySelector('.plate').textContent) && !document.querySelector('#cmd').value), '정비자 넣기, 방은 그대로 골라 둠');
    await cell(p, '3104'); await go(p); await p.tap('#ebar [data-memo="시설"]'); await go(p); ok(await p.evaluate(() => { const b = document.querySelector('#mpop').getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight; }), '메모 창이 화면 안에'); await p.keyboard.press('Escape'); await go(p); await p.tap('[data-mclr]'); await go(p); ok(!(await p.$('.c.sel')), '✕ 로 풀림');
    await p.tap('[data-mf="20"]'); await go(p); const y1 = await p.evaluate(() => scrollY); await p.evaluate(() => scrollTo(0, scrollY)); await p.evaluate(() => document.querySelector('[data-mv=m]').click()); await go(p); await shot(p, '정비_현황'); ok(await p.evaluate(() => document.querySelector('.cards').offsetHeight > 0 && !document.querySelector('.gridbox').offsetHeight && document.documentElement.scrollWidth === 390), '메이드 · 현황 나눠 보기'); await p.evaluate(() => document.querySelector('[data-mv=g]').click()); await go(p); ok(Math.abs(await p.evaluate(() => scrollY) - y1) < 3, '객실 판으로 돌아오면 보던 층');
    await p.evaluate(() => document.querySelector('[data-mv=m]').click()); await go(p); await p.tap('[data-drawer=grp]'); await go(p); ok(await p.evaluate(() => { const r = document.querySelector('.side').getBoundingClientRect(); return r.top >= 0 && r.top < 300 && document.documentElement.scrollWidth === 390; }), '단체 목록이 바로 위에 열림'); await p.tap('[data-drawer=grp]'); await go(p);
    await p.tap('.card.cfl >> nth=0'); await go(p); ok(await p.evaluate(() => !document.body.classList.contains('mvm') && document.querySelectorAll('.c.dim').length > 0 && !!document.querySelector('.mfx')), '메이드 누르면 객실 판에서 그 방만 진하게'); await p.tap('.mfx'); await go(p); ok(!(await p.$('.c.dim')), '✕ 로 원래대로');
    await p.tap('#tabs [data-t=close]'); await go(p); ok(await p.evaluate(() => !document.querySelector('.mtop')), '결산 탭은 예전 그대로'); await p.context().close(); }
  { const p = await open(390, 844, { phone: 1, at: '?fl=12' }); ok(await p.evaluate(() => document.querySelector('#mfl .on').dataset.mf === '12' && scrollY > 500), '허브 층 칩 → 12층'); await p.context().close(); }
  await Promise.all([1000, 1440].map(async w => { const p = await open(w, 738), m = await p.evaluate(() => ({ t: getComputedStyle(document.querySelector('.mtop')).display, f: getComputedStyle(document.querySelector('.mfl')).display, c: getComputedStyle(document.querySelector('.mclr')).display })); await p.click('.c[data-i] >> nth=2'); await go(p); ok(m.t === 'none' && m.f === 'none' && m.c === 'none' && await p.evaluate(() => document.activeElement.id === 'cmd'), w + ' 노트북: 새 줄 없음 · 누르면 바로 입력 칸'); await p.context().close(); }));
  ok(!errs.length, '오류 없음 ' + errs.slice(0, 3)); await b.close();
  console.log('결과: ' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
