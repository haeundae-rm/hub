// 🌙 야간 보고서 ⑦ 특이사항 이월 시험 (2026-12-03) — node test/night_carry_run.js (가명 · 가짜 자료)
//   지난 보고서 줄이 새 보고서에 그대로(상태 포함) 넘어옴 · 조치완료 · 빈 줄은 안 넘어옴 · 고치기 · ✕ 지우기 · 저장 · 그 다음 날 또 넘어감(처음 날짜 유지)
//   SHOT=폴더 → 1000 · 1093 · 1288 · 1440 · 휴대폰 사진
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..') };
const BASE = 'https://haeundae-rm.github.io/';
const SHOT = process.env.SHOT || '';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fmt = t => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
const ND = (() => { const t = new Date(Date.now() + 9 * 3600e3); return t.getUTCHours() < 15 ? fmt(Date.now() - 864e5) : fmt(Date.now()); })();
const addD = (d, n) => fmt(Date.parse(d + 'T12:00:00+09:00') + n * 864e5);
const P1 = addD(ND, -1), P2 = addD(ND, -2);
const SEED = {
  ['night/' + P1]: { date: P1, rdate: ND, main: '하키A', sub: '하키B', state: '제출', ok: {}, sup: { names: '' },
    notes: [{ t: '금일 VIP, 특화린넨 입고 x', st: '' }, { t: '금일 VIP 린넨 분배: 3001, 3002, 3101', st: '확인요망' }, { t: '솜류 및 패드 6, 8, 10층 분배완료', st: '조치완료' },
      { t: '신품수건 7단 29층 공조실에 적재', st: '인계', c: P2 }, { t: '   ', st: '' }] }
};
const HK = { uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' };
async function page(browser, opt, fx, seed) {
  const ctx = await browser.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1440, height: 900 } }, opt || {}));
  await ctx.addInitScript(([s, u, fx]) => { window.__seed = s; sessionStorage.setItem('fu', JSON.stringify(u)); if (fx && !sessionStorage.getItem('fx')) sessionStorage.setItem('fx', JSON.stringify(fx)); }, [seed || SEED, HK, fx || null]);
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
    if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.png$/.test(file) ? 'image/png' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|404/.test(m.text())) p.errs.push(m.text()); });
  p.on('dialog', d => d.accept());
  return p;
}
const vals = p => p.$$eval('.nt', rs => rs.map(r => [r.querySelector('input').value, r.querySelector('select').value, (r.querySelector('.cf') || {}).textContent || '']));
async function shotNotes(p, file) {
  const card = p.locator('.card', { hasText: '⑦ 기타 업무' });
  await card.scrollIntoViewIfNeeded(); await sleep(150);
  await card.screenshot({ path: path.join(SHOT, file) });
}
(async () => {
  const b = await chromium.launch();
  console.log('① 새 보고서에 지난 줄 이어받기');
  let p = await page(b);
  await p.goto(BASE + 'hub/night/#' + ND); await p.waitForSelector('.nt', { timeout: 8000 });
  let v = await vals(p);
  ok(v.length === 3, '줄 3개 넘어옴 (조치완료 · 빈 줄 빼고): ' + v.length);
  ok(v[0][0] === '금일 VIP, 특화린넨 입고 x' && v[1][1] === '확인요망' && v[2][1] === '인계', '글 · 상태 그대로');
  ok(/밤부터 이어짐/.test(v[0][2]) && v[2][2].includes(String(Number(P2.slice(8))) + '('), '「○일 밤부터 이어짐」 (계속 남은 줄은 처음 날짜)');
  ok(/끝나지 않은 줄을 이어받았어요/.test(await p.innerText('main')), '안내 한 줄');
  if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await shotNotes(p, '1_이어받음_1440.png'); }
  console.log('② 고치기 · 지우기 · 저장');
  await p.fill('[data-f="notes.0.t"]', '금일 VIP, 특화린넨 입고 o (오전 확인)');
  await p.click('[data-del="notes:1"]'); await sleep(200);
  await p.selectOption('[data-f="notes.1.st"]', '조치완료'); await sleep(600);
  await p.click('[data-add="notes"]'); await p.fill('[data-f="notes.2.t"]', '오늘 새로 쓴 줄');
  v = await vals(p);
  ok(v.length === 3 && v[0][0].includes('오전 확인') && v[1][1] === '조치완료' && v[2][2] === '', '고친 글 · ✕로 한 줄 지움 · 새 줄엔 표시 없음');
  if (SHOT) await shotNotes(p, '2_고치고_지운뒤_1440.png');
  await p.click('[data-save]'); await p.waitForFunction(d => window.__seed['night/' + d], ND, { timeout: 5000 }).catch(() => {});
  const saved = await p.evaluate(d => window.__seed['night/' + d], ND);
  ok(saved && saved.notes.length === 3 && saved.notes[0].c === P1 && saved.notes[1].c === P2 && !saved.notes[2].c, '저장: 3줄 · 처음 날짜 같이 저장');
  ok(p.errs.length === 0, '화면 오류 없음 ' + p.errs.join(' | '));
  console.log('③ 다음 날 (조치완료는 안 넘어감)');
  // 다음 날 흉내: 방금 저장한 보고서를 '어제(P1) 보고서'로 놓고 오늘(ND)을 새로 엶
  const S2 = { ['night/' + P1]: Object.assign({}, saved, { date: P1, notes: saved.notes.map(n => Object.assign({}, n, { c: n.c ? addD(n.c, -1) : undefined })) }) };
  let q = await page(b, null, null, S2);
  await q.goto(BASE + 'hub/night/#' + ND); await q.waitForSelector('.nt', { timeout: 8000 });
  v = await vals(q);
  ok(v.length === 2 && !v.some(x => x[1] === '조치완료') && v[1][0] === '오늘 새로 쓴 줄', '조치완료 줄 빠지고 2줄만 넘어감: ' + v.map(x => x[0]).join(' / '));
  ok(q.errs.length === 0, '화면 오류 없음 ' + q.errs.join(' | '));
  console.log('④ 폭별 · 휴대폰 사진');
  if (SHOT) {
    for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await p.goto(BASE + 'hub/night/#' + P1); await p.goto(BASE + 'hub/night/#' + ND); await p.waitForSelector('.nt'); await sleep(300); await shotNotes(p, '3_' + w + '.png'); }
    const m = await page(b, devices['Galaxy S9+']);
    await m.goto(BASE + 'hub/night/#' + ND); await m.waitForSelector('.nt'); await sleep(300);
    const over = await m.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    ok(over <= 1, '휴대폰: 옆으로 안 넘침 (' + over + ')');
    await shotNotes(m, '4_휴대폰.png');
  }
  await b.close();
  console.log('\n통과 ' + pass + ' · 실패 ' + fail); process.exit(fail ? 1 : 0);
})();
