// 📱 휴대폰 아래 메뉴 줄 · 보던 자리 기억 시험 (12/27). 가짜 store, 실제 Firebase 안 씀
// 실행: node test/mnav_run.js   (SHOT=폴더 → 가명 화면 사진)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const BASE = 'https://haeundae-rm.github.io/', HUB = path.join(__dirname, '..'), RM = path.join(HUB, '..', 'rm'), SHOT = process.env.SHOT;
const D = '2026-12-27', at = (h, d) => Date.parse((d || D) + 'T' + h + ':00+09:00');
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const src = fs.readFileSync(path.join(__dirname, 'home_fit_run.js'), 'utf8');
const base = new Function(src.slice(src.indexOf('const D = '), src.indexOf('(async () =>')) + ';return seed')();
function seed() {
  const s = base({}), r = (s['jbr/' + D] = s['jbr/' + D] || { r: {} }).r;
  Object.assign(r, { 1205: ['1', '메이드가', '침대 가드', '', 1, 0], 1206: ['1', '메이드가', '', '', 0, 0], 1207: ['2', '메이드가,메이드나', '', '', 0, 0], 1208: ['', '', '', '', 0, 0] });
  s['days/' + D + '/recs/zz1'] = { room: '1205', maid: '메이드가', status: '정상', at: at('09:42') };
  s['days/2026-12-21/recs/z1'] = { room: '1205', maid: '메이드나', status: '이상', issues: ['샤워기 물샘'], memo: '', at: at('13:00', '2026-12-21') };
  s['days/2026-12-24/recs/z2'] = { room: '1205', maid: '메이드다', status: '정상', at: at('13:00', '2026-12-24') };
  s['days/2026-12-24/recs/z3'] = { room: '1206', maid: '메이드라', status: '정상', at: at('13:00', '2026-12-24') };
  s['lost/l1'] = { date: '2026-12-18', room: '1205', item: '휴대폰 충전기', cat: '일반', chk: true, act: '', by: '메이드가', at: 1 };
  s['insp/2026-12-15_a'] = { v: 2, date: '2026-12-15', room: '1205', maid: '메이드나', by: '점검자', photos: [{ t: '1205호', plate: true }, { t: '욕실 거울 얼룩' }], extra: [], n: 1, close: '', state: '확인' };
  s['voc/v1'] = { date: '2026-12-10', room: '1205', text: '객실이 깨끗했어요', cat: '객실', kind: '칭찬' };
  s['exitw/' + D] = { date: D, rooms: { 1205: { hm: '08:31' } }, at: at('08:31') };
  s['staff/f1'] = { name: '메이드가', job: '룸메이드', status: '재직', hired: '2024-03-02', left: '' }; s['staff/f2'] = { name: '<b>홍가명</b>', job: '사우나', status: '퇴사', hired: '2023-01-02', left: '2026-10-01' };
  s['meta/late_' + D] = { date: D, rooms: { 1205: { at: '12:00' } } };
  return s;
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
    await c.clock.install({ time: at('10:23') }); const p = await c.newPage(); p.on('pageerror', e => errs.push(String(e)));
    await p.goto(BASE + 'hub/' + (o.at || '')); await p.clock.runFor(3000); await p.waitForTimeout(250); await p.clock.runFor(1500); return p;
  }
  const type = async (p, t) => { await p.fill('#fdq', t); await p.clock.runFor(900); await p.waitForTimeout(80); return p.evaluate(() => document.querySelector('.fd-l').innerText); };
  const shot = (p, n) => SHOT && p.screenshot({ path: path.join(SHOT, n + '.png') });
  const go = async (p, ms = 600) => { await p.waitForTimeout(150); await p.clock.runFor(ms); await p.waitForTimeout(80); }, y = p => p.evaluate(() => Math.round(scrollY)), to = (p, v) => p.evaluate(v => scrollTo(0, v), v);
  for (const [w, h] of [[390, 844], [360, 740]]) { const p = await open(w, h, { phone: 1 });
    await shot(p, '줄_첫화면_' + w); const m = await p.evaluate(() => { const L = [...document.querySelectorAll('.mn>*')].map(e => { const r = e.getBoundingClientRect(), s = e.querySelector('span').getBoundingClientRect(); return { b: r.bottom, h: r.height, ok: s.left >= r.left && s.right <= r.right }; }); const f = document.querySelector('.foot'); scrollTo(0, 1e6); const fb = f.getBoundingClientRect().bottom, nt = document.querySelector('.mn').getBoundingClientRect().top; scrollTo(0, 0); return { n: L.length, fit: L.every(x => x.ok && x.h >= 44 && x.b <= innerHeight), foot: fb <= nt, x: document.documentElement.scrollWidth <= innerWidth, dup: getComputedStyle(document.querySelector('.fd-top')).display }; });
    ok(m.n === 5 && m.fit && m.foot && m.x && m.dup === 'none', w + ': 다섯 칸 글자가 다 보이고 맨 아래 글이 안 가려짐 ' + JSON.stringify(m));
    await p.tap('[data-mn=all]'); await go(p); await shot(p, '줄_전체메뉴_' + w); const s = await p.evaluate(() => { const b = document.querySelector('.mn-sh').getBoundingClientRect(), l = document.querySelector('.mn-l'); return { n: l.querySelectorAll('.hb-row').length, one: l.scrollHeight <= l.clientHeight + 1, cut: [...l.querySelectorAll('b')].filter(e => e.scrollWidth > e.parentElement.clientWidth).length, in: b.top >= 0 }; });
    ok(s.n === 15 && s.one && !s.cut && s.in, w + ': 전체 메뉴 15개가 한 화면에 ' + JSON.stringify(s));
    await p.evaluate(() => history.back()); await go(p); ok(await p.evaluate(() => !document.querySelector('.mn-sh') && !document.body.classList.contains('find-lock') && location.hash === ''), w + ': 뒤로 = 메뉴 창만 닫힘');
    await p.tap('[data-mn=todo]'); await go(p); ok(await p.evaluate(() => Math.abs(document.querySelector('.hm-todo').getBoundingClientRect().top - 12) < 3), w + ': 확인할 것 → 그 칸으로'); await p.context().close(); }
  { const p = await open(390, 844, { phone: 1 }); await to(p, 1500); await p.evaluate(() => document.querySelector('.hb-m [data-go=hk]').click()); await go(p); ok((await y(p)) === 0 && await p.evaluate(() => location.hash === '#hk' && !document.querySelector('.mn .on')), '새로 들어간 화면은 맨 위');
    await to(p, 300); await p.evaluate(() => history.back()); await go(p); ok(Math.abs(await y(p) - 1500) < 15, '뒤로 → 첫 화면 보던 자리 ' + await y(p));
    await p.evaluate(() => document.querySelector('.hb-m [data-go=hk]').click()); await go(p); ok((await y(p)) === 0, '다시 들어가도 맨 위'); await p.tap('.hm-back'); await go(p); ok(Math.abs(await y(p) - 1500) < 15, '‹ 처음으로 → 보던 자리');
    await p.evaluate(() => document.querySelector('.hb-m a[href="./keys/"]').click()); await p.waitForURL(/keys/); await go(p, 2500); await p.click('a.back'); await p.waitForURL(/hub\/$/); await go(p, 3500); ok(Math.abs(await y(p) - 1500) < 15, '플로어 키에서 ‹ 처음으로 → 보던 자리 ' + await y(p));
    await p.evaluate(() => document.querySelector('.hb-m a[href="./keys/"]').click()); await p.waitForURL(/keys/); await go(p, 2500); await p.goBack(); await go(p, 3500); ok(Math.abs(await y(p) - 1500) < 15, '휴대폰 뒤로 단추로 와도 보던 자리 ' + await y(p));
    await p.tap('[data-mn=top]'); await go(p); ok((await y(p)) === 0, '아래 「첫 화면」 = 맨 위로');
    await p.tap('[data-mn=all]'); await go(p); await p.tap('.mn-sh [data-go=close]'); await go(p); ok(await p.evaluate(() => location.hash === '#close' && !document.querySelector('.mn-sh')), '전체 메뉴 → 결산'); await p.tap('[data-mn=todo]'); await go(p); ok(await p.evaluate(() => location.hash === '' && Math.abs(document.querySelector('.hm-todo').getBoundingClientRect().top - 12) < 3), '안쪽 화면에서 확인할 것 → 첫 화면 그 칸');
    await p.tap('.mn a'); await p.waitForURL(/jbr/); ok(true, '정비보고서로 이동'); await p.context().close(); }
  { const p = await open(390, 844, { phone: 1, nopin: 1 }); await p.tap('[data-mn=all]'); await go(p); await p.tap('.mn-sh [data-go=people]'); await go(p); ok(await p.evaluate(() => !!document.querySelector('.pn-bg') && location.hash === ''), '인사는 4자리 먼저'); await p.context().close(); }
  { const p = await open(390, 844, { phone: 1, hk: 1 }); await p.tap('[data-mn=all]'); await go(p); ok(await p.evaluate(() => { const t = [...document.querySelectorAll('.mn-sh .hb-row b')].map(e => e.textContent).join(); return !/인사|결산|수불|연차/.test(t) && /정비보고서/.test(t); }), '하우스키퍼: 안 보이던 메뉴는 여기도 없음 ' + await p.evaluate(() => document.querySelector('.mn-sh').innerText.replace(/\n+/g, ' '))); await p.context().close(); }
  { const p = await open(390, 844, { phone: 1, at: '#close/notes' });   // 글 쓰다 화면 맨 아래 단추를 누르면 그 단추가 눌림 (돌아온 메뉴 줄이 가로채지 않음)
    await p.click('[data-cs="search"]'); await go(p); await p.evaluate(() => { const e = document.querySelector('[data-cs="hradd"]'); e.scrollIntoView(); scrollBy(0, e.getBoundingClientRect().bottom - innerHeight + 6); window.__hit = ''; document.addEventListener('click', x => { window.__hit += (x.target.closest('[data-cs]') || x.target).dataset.cs || x.target.tagName; }, true); });
    const g = await p.evaluate(() => { const r = document.querySelector('[data-cs="hradd"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, h: innerHeight, f: document.activeElement.id }; });
    ok(g.f === 'cs-q' && g.y > g.h - 62, '쓰는 중 · 단추가 메뉴 줄 자리에 ' + JSON.stringify(g)); await p.touchscreen.tap(g.x, g.y); const hit = await p.evaluate(() => window.__hit); ok(hit === 'hradd', '맨 아래 단추가 한 번에 눌림 (' + hit + ')'); await p.waitForTimeout(700); await go(p);
    ok(await p.evaluate(() => document.activeElement.matches('input,textarea') || getComputedStyle(document.querySelector('.mn')).visibility === 'visible'), '다 쓰면 메뉴 줄이 돌아옴'); await p.context().close(); }
  for (const w of [1000, 1440]) { const p = await open(w, 738); ok(await p.evaluate(() => getComputedStyle(document.querySelector('.mn')).display === 'none' && getComputedStyle(document.querySelector('.fd-top')).display !== 'none'), w + ' 노트북: 아래 줄 없음'); await p.context().close(); }
  { const c = await open(390, 844, { phone: 1, at: '?embed=notes' }); ok(await c.evaluate(() => getComputedStyle(document.querySelector('.mn')).display === 'none'), '정비보고서 안에서 연 허브에는 줄 없음'); await c.context().close(); }
  ok(!errs.length, '오류 없음 ' + errs.slice(0, 3)); await b.close();
  console.log('결과: ' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
