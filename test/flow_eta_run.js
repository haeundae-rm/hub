// ⏱ 예상 정비 종료시각: 메이드 완료 + 하비스 공실 (2027-01-01) — node test/flow_eta_run.js  (가명 · 만든 자료, 시계 흉내)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm'), dirty: process.env.DIRTY || path.resolve(__dirname, '../../dirty') };
const BASE = 'https://haeundae-rm.github.io/', OUT = '/tmp/flow_eta'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const D = '2027-01-01', at = h => Date.parse(D + 'T' + h + ':00+09:00'), M = 60e3;
(async () => {
  console.log('① 계산');
  const C = await import('file://' + path.resolve(__dirname, '../flowcalc.js')), nm = 15 * 60;
  ok(C.clAt({ at: 5, cl: { at: 10 } }, 20) === 10 && !C.clAt({ at: 15, cl: { at: 10 } }, 20) && !C.clAt({ at: 5, cl: { at: 30 } }, 20), '공실 시각: 퇴실보다 앞선 것 · 앞날 것은 안 씀');
  ok(!C.clAt({ at: 1, cl: { at: 10 }, uc: { at: 10 + 5 * M } }, 9e9) && C.clAt({ at: 1, cl: { at: 10 }, uc: { at: 10 + 50 * M } }, 9e9) === 10 && !C.clAt({ cap: 'duty', cl: { at: 10 } }, 20), '10분 안에 다시 녹색 · 직원 방은 안 씀, 한참 뒤 퇴실(새 손님)은 그대로 씀');
  const ev = C.maidPlan([11, 12, 13, 14, 15].map(h => h * 60), 3, nm), bu = C.maidPlan([14.9, 14.95, 15, 15, 15].map(h => h * 60), 3, nm);
  ok(ev.length === 3 && ev[0] < ev[1] && ev[2] > nm + 90 && ev[2] < nm + 180, '한 시간에 한 방 하던 메이드 3실 남음 → ' + Math.round(ev[2] - nm) + '분 뒤');
  ok(bu[2] > nm + 60, '5실을 한꺼번에 눌러도 남은 3실이 금방 끝난다고 안 봄 → ' + Math.round(bu[2] - nm) + '분 뒤');
  const z = C.etaOf([{ n: '가람', all: 50, dn: 50, ts: [] }, { n: '나래', all: 50, dn: 44, ts: [nm - 30] }], nm);
  ok(z.late.length === 1 && z.most != null && z.last > z.most, '95% 시각 < 마지막 방 시각, 끝난 메이드는 빠짐');
  ok(C.etaOf([{ n: '가람', all: 100, dn: 97, ts: [nm] }], nm).most === null, '95% 넘으면 마지막 방만');

  const names = ['가람', '나래', '다솜', '라온', '마루', '바다', '사랑', '아름'], rooms = names.flatMap((n, k) => Array.from({ length: 9 }, (_, i) => ({ room: String((5 + k) * 100 + 1 + i), name: n })));
  const seed = o => { o = o || {}; const s = { 'meta/relay': { ok: true, at: at('15:00') }, 'sup_meta/relay': { ok: true, at: at('15:00') }, 'meta/rsync_srv': { mode: 'live', runMode: 'live', state: 'ok', at: at('15:00') }, 'uploads/latest': { date: D, state: 'done', doneAt: at('08:20'), rooms: 72, maids: 8 },
      ['days/' + D]: { maids: names }, ['uploads/rep_' + D]: { rooms: o.noName ? rooms.map(x => ({ room: x.room, name: 'x' })) : rooms }, 'exitw/hb': { at: at('15:00'), n: 417, ok: true, vc: 120 } }, r = {}, X = {};
    names.forEach((n, k) => { for (let i = 0; i < 5; i++) { const rm = String((5 + k) * 100 + 1 + i), t = at('10:40') + i * 50 * M + k * 3 * M; X[rm] = { hm: '09:30', at: at('09:30'), from: '재실', cl: { at: t, hm: '' }, cap: '1' }; r[rm] = ['1', n, '', '', 1, 0];
      if (k !== 0) s['days/' + D + '/recs/' + rm] = { room: rm, maid: n, status: '완료', at: k === 1 ? at('14:58') + i * 1000 : t + 2 * M }; } });   // 가람 = 하나도 안 누름, 나래 = 2시 58분에 몰아서
    s['jbr/' + D] = { date: D, r }; if (!o.noX) s['exitw/' + D] = { date: D, rooms: X }; return s; };
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const open = async (w, h, s) => {
    const c = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: h } });
    await c.addInitScript(s => { window.__seed = s; window.__live = 1; window.__hubFast = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' })); }, s);
    await c.route('**/*', route => {
      const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const [app, ...x] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = x.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.css$/.test(file) ? 'text/css' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) });
    });
    await c.clock.install({ time: at('15:00') });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); await p.goto(BASE + 'hub/'); await p.clock.runFor(4000); await p.waitForSelector('.hb-pf', { timeout: 15000 }); await p.clock.runFor(2000); return p;
  };
  const look = p => p.evaluate(() => ({ s1: document.querySelector('.hb-pf .s1').innerText.replace(/\s+/g, ' '), late: Array.from(document.querySelectorAll('.fl-lt li'), x => x.innerText.replace(/\s+/g, ' ')), meta: document.querySelector('.hb7-hero .meta').innerText.replace(/\s+/g, ' ') }));
  console.log('② 허브 첫 화면 15:00 (72실 중 40실 끝, 한 분은 하나도 안 누르고 한 분은 몰아 누름)');
  let p = await open(1440, 900, seed()), a = await look(p); console.log('    ', JSON.stringify(a));
  const tm = s => { const m = /(\d+):(\d\d)/.exec(s); return m ? +m[1] * 60 + +m[2] : null; };
  ok(/95% 완료 예상/.test(a.s1) && /마지막 방은 \d+:\d\d쯤/.test(a.s1), '95% 시각과 마지막 방 시각이 같이 보임');
  ok(a.late.length === 3 && a.late.every(x => tm(x) > 17 * 60 && tm(x) < 19 * 60 + 30), '완료를 안 누른 분 · 몰아 누른 분도 「자정 넘음」 없이 비슷한 시각');
  ok(/완료 예상/.test(a.meta), '위쪽 「완료 예상」도 같은 시각');
  await p.screenshot({ path: OUT + '/1440.png' }); await (await p.$('.hb-pf')).screenshot({ path: OUT + '/칸_1440.png' });
  console.log('③ 하비스 공실이 새로 들어오면 1분 안에 남은 방이 줄어듦 (메이드가 안 눌러도)');
  const left0 = +/(\d+) ?남은 객실/.exec(a.meta)[1];
  await p.evaluate(([d, t]) => { const R = window.__seed['exitw/' + d].rooms; R['506'] = { hm: '11:00', at: t - 9e6, cl: { at: Date.now(), hm: '' }, cap: '1' }; R['507'] = { hm: '11:00', at: t - 9e6, cl: { at: Date.now(), hm: '' }, cap: 'nomaid' }; window.__fsFire(); }, [D, at('15:00')]);
  await p.clock.runFor(70e3); const a2 = await look(p);
  ok(+/(\d+) ?남은 객실/.exec(a2.meta)[1] === left0 - 1, '남은 객실 ' + left0 + ' → ' + (left0 - 1) + ' (정비보고서가 완료로 안 친 방은 안 셈)');
  ok(!p.errs.length, '오류 없음 ' + p.errs.join()); await p.context().close();
  console.log('④ 판독 PC 가 꺼진 날 · 이름 없는 배정');
  p = await open(1440, 900, seed({ noX: 1 })); a = await look(p); ok(/95% 완료 예상/.test(a.s1) && !p.errs.length, '누른 완료만으로도 계산'); await p.context().close();
  p = await open(1440, 900, seed({ noName: 1 })); a = await look(p); ok(!/95%/.test(a.s1) && !p.errs.length, '이름이 없으면 예상 안 함 (엉뚱한 시각 X)'); await p.context().close();
  console.log('⑤ 화면 폭');
  for (const [w, h] of [[1000, 800], [1093, 614], [1288, 800], [390, 844]]) { p = await open(w, h, seed());
    const o = await p.evaluate(() => ({ x: document.documentElement.scrollWidth <= innerWidth, c: Array.from(document.querySelectorAll('.hb-pf .fl-s')).every(e => e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1), y: (q => q.scrollHeight <= q.clientHeight + 2)(document.querySelector('.hb-pf')) }));
    ok(o.x && o.c && o.y, w + 'px 넘침 · 잘림 없음 ' + JSON.stringify(o)); await (await p.$('.hb-pf')).screenshot({ path: OUT + '/칸_' + w + '.png' }); await p.context().close(); }
  await b.close(); console.log('통과 ' + pass + ' · 실패 ' + fail); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
