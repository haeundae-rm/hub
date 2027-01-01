// 당월 연차 사용 안내문 시험 (2027-01-01) — node test/leave_note_run.js  (가명)
//   근태현황 「연차」 단추 → 사용 개수만 적은 A4 한 장. 날짜, 누적, 잔여 없음. 저장하는 것 없음
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['가람', '나래', '다솜', '라온', '마루'];
const ROOMS = []; for (let f = 10; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
function day(ds, offs) { const on = NAMES.filter(n => !offs.includes(n)), r = {}; ROOMS.forEach((rm, i) => { r[rm] = i < 40 ? ['1', on[i % on.length], '', '', 1, 0] : ['', '', '', '', 0, 1]; });
  return { date: ds, src: 'excel', rooms: ROOMS, r, xl: {}, cards: NAMES.map(n => ({ n, u: '8', in: false })), groups: [], roster: NAMES, at: Date.now() }; }
const OFF = { 2: ['나래', '다솜'], 3: ['나래', '다솜', '마루'], 4: ['가람'], 5: [], 6: ['라온'] };
const SEED = { 'meta/rsync': { on: true, at: Date.now() },
  'leave_people/p1': { name: '가람', hire: '2019-05-01', pre: true, target: true },
  'leave_people/p2': { name: '나래', hire: '2021-03-01', pre: true, target: true, alias: [] },
  'leave_people/p3': { name: '다솜', hire: '2020-01-01', pre: false, target: true },
  'leave_people/p4': { name: '라온', hire: '', target: false },
  'leave_people/p6': { name: '사랑', hire: '2022-01-01', pre: true, target: true },          // 선지급인데 이번 달 근태현황에 없음
  'leave_people/p7': { name: '하늘', hire: '2022-01-01', pre: true, target: true, grp: 'hk' }, // 하우스키핑 = 안 건드림
  'leave_recs/r1': { pid: 'p1', name: '가람', ym: '2026-11', days: 1, kind: '연차', memo: '월 입력', by: '소장', at: 1 },      // 선지급 1 미리 넣어 둠
  'leave_recs/r2': { pid: 'p3', name: '다솜', ym: '2026-11', days: 2, kind: '무급', memo: '월 입력', by: '소장', at: 1 },      // 무급은 그대로
  'leave_recs/r3': { pid: 'p3', name: '다솜', ym: '2026-10', days: 3, kind: '연차', memo: '월 입력', by: '소장', at: 1 },      // 다른 달 그대로
  'leave_apps/a1': { id: 'a1', pid: 'p3', name: '다솜', status: '승인', kind: '연차', start: '2026-11-02', end: '2026-11-02', days: 1, asked: 1 },
  'leave_apps/a2': { id: 'a2', pid: 'p3', name: '다솜', status: '승인', kind: '무급', start: '2026-11-03', end: '2026-11-03', days: 1, asked: 1 } };
for (const d in OFF) { const ds = '2026-11-' + String(d).padStart(2, '0'); SEED['jbr/' + ds] = day(ds, OFF[d]); }
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1500, height: 950 }, timezoneId: 'Asia/Seoul', locale: 'ko-KR' });
  await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; const D = Date, off = D.UTC(2026, 11, 2, 1, 0) - D.now(); window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + off); } static now() { return D.now() + off; } }; }, SEED);
  await ctx.route('**/*', r => { const u = r.request().url(); if (!u.startsWith(BASE)) return r.fulfill({ status: 200, body: '' });
    const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.fulfill({ status: 404, body: 'nf' });
    r.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) }); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e))); let dlg = 0; p.on('dialog', d => { dlg++; d.accept(); });
  const SH = process.env.SHOTS || '/tmp/leave_note_shots'; fs.mkdirSync(SH, { recursive: true });
  // 연차대장 그 달 사용 연차 (leave_recs 합) · 줄 수
  const LED = (m) => p.evaluate(m => { const s = window.__seed, o = {}, n = {}; Object.keys(s).filter(k => k.startsWith('leave_recs/')).forEach(k => { const x = s[k]; if (x.ym !== m || x.kind !== '연차') return; o[x.name] = Math.round(((o[x.name] || 0) + x.days) * 10) / 10; n[x.name] = (n[x.name] || 0) + 1; }); return { o, n }; }, m);
  const box = () => p.$eval('.ktlv', x => x.innerText).catch(() => '');
  await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('[data-jwho="1"]', { timeout: 8000 });
  await p.click('[data-jwho="1"]'); await p.fill('#jpw', 'pw'); await p.click('[data-jlogin]');
  await p.waitForSelector('.c[data-i]', { timeout: 8000 }); await p.click('#days [data-d="2026-11-06"]'); await p.click('[data-t="close"]'); await sleep(300);
  await p.click('[data-ctab="att"]'); await sleep(800);
  const cell = async (n, d) => { const j = await p.$$eval('table.kt', (t, n) => [...t[0].tHead.rows[0].cells].map(c => c.childNodes[0].textContent.trim()).indexOf(n), n); await p.click('table.kt tbody tr:nth-child(' + d + ') td:nth-child(' + (j + 1) + ')'); await sleep(200); };
  await p.evaluate(() => { const W = HTMLIFrameElement.prototype, g = Object.getOwnPropertyDescriptor(W, 'contentWindow').get; window.__pr = []; Object.defineProperty(W, 'contentWindow', { get() { const w = g.call(this); if (this.id === 'lvnpr' && w) w.print = () => window.__pr.push(document.title); return w; } }); });
  ok(await p.$$eval('.subb', L => L.map(x => x.childNodes[0].textContent).join()) === '대체공휴일,연차', '「대체공휴일」 바로 옆에 「연차」');
  for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 950 }); await sleep(250); await p.evaluate(() => scrollTo(0, scrollY + document.querySelector('[data-lvnote]').getBoundingClientRect().top - 200)); await p.screenshot({ path: SH + '/단추_' + w + '.png', clip: { x: 0, y: 0, width: w, height: 420 } });
    ok(await p.evaluate(() => { const r = document.querySelector('[data-lvnote]').getBoundingClientRect(); return r.right <= innerWidth && r.height < 50 && document.documentElement.scrollWidth <= innerWidth; }), w + 'px 단추 안 잘림'); }
  await cell('나래', 2); await p.click('#ktpop [data-ktset="연차"]'); await sleep(250); await cell('나래', 3); await p.click('#ktpop [data-ktset="반차"]'); await sleep(250); await cell('마루', 3); await p.click('#ktpop [data-ktset="연차"]'); await sleep(250);
  const led = () => p.evaluate(() => JSON.stringify(Object.entries(window.__seed).filter(x => /^(leave_|jbr\/cfg)/.test(x[0])))), L0 = await led();
  await p.click('[data-lvnote]'); await sleep(900);
  ok(dlg === 1, '달이 안 끝났으면 먼저 물음'); ok((await p.evaluate(() => window.__pr.join())) === '2026년_11월_연차_사용_안내', '인쇄 창 한 번, PDF 이름');
  const doc = await p.$eval('#lvnpr', f => f.srcdoc), q = await ctx.newPage(); await q.setContent(doc);
  const rows = () => q.$$eval('.r', L => L.map(x => x.innerText.replace(/\s+/g, ' ')).join(', ')), R = await rows(); ok(R === '가람 1일, 나래 2.5일, 다솜 1일, 마루 1일', '쓴 분만, 가나다 순, 선지급 1 포함, 무급 뺌 → ' + R);
  ok(!/누적|잔여|11\/\d|·/.test(doc), '날짜, 누적, 잔여 없음'); ok(await led() === L0, '저장하는 것 없음');
  for (const n of [1, 12, 30, 50, 66, 80, 110]) { const A = Array.from({ length: n }, (_, i) => ({ n: '가나다라마바사아자차카타파하'[i % 14] + '길순', v: i % 9 === 4 ? 1.5 : i % 5 === 2 ? 2 : 1 })).sort((a, b) => a.n.localeCompare(b.n, 'ko'));
    await q.setContent(await p.evaluate(a => window.LVNOTE.html('2026-12', a), A)); await q.emulateMedia({ media: 'print' });
    const fit = await q.evaluate(() => { const z = document.querySelector('.z').getBoundingClientRect(), g = document.querySelector('.g').getBoundingClientRect(), P = document.querySelector('.pg'); return g.bottom <= z.top && P.scrollHeight <= P.clientHeight && [...document.querySelectorAll('.n')].every(x => x.scrollWidth <= x.clientWidth); });
    const buf = await q.pdf({ path: SH + '/안내문_' + n + '명.pdf', preferCSSPageSize: true, printBackground: true }); ok(fit && (buf.toString('latin1').match(/\/Type \/Page\b/g) || []).length === 1, n + '명도 A4 한 장'); }
  ok(!errs.length, '화면 오류 없음 ' + errs.join(' | ')); console.log('\n' + pass + ' 통과, ' + fail + ' 실패'); await b.close(); process.exit(fail ? 1 : 0);
})();
