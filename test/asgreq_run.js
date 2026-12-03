// 📣 오늘 요청 시험 (2026-11-29) — node test/asgreq_run.js  (가명 · 만든 자료 · AI 는 window.__fakeAsgAI)
//   글 적기 → 🤖 규칙으로 바꾸기 → 칩(⬜) · 출근자 아닌 이름 경고 · 못 읽은 줄 → ✅ 누른 것만 엔진에 → 결과 '📣 오늘 요청' 줄 → 넣기 → asg_days 에 규칙·글 남음
// (준비는 asg_embed_run.js 와 같음)
//   📑 정비보고서 → 🌙 초안 → 「🧩 자동 배정」(허브 ?embed=asg 겹창) → 불러오기 → 미정비 남기기 → 자동 배정 → 확정 → 닫기 → 정비보고서에 이름
// (아래 준비는 nightflow_run.js 와 같음)
//   정비보고서 「🌙 초안 만들기」(전 객실 4) → 연박 · 공실 표시 → 🧩 자동 배정 「📋 정비보고서 앱에서 불러오기」(출근자 = HK 전파)
//   → 차이 표시 · 자동 배정 꺼짐 → 📦 미정비 남기기(유닛 기준, 엔진이 고릅니다 / 층 누르기) → 차이 0 → 확인 창(초안 숫자) → 엔진 → ✅ 확정 → 정비보고서에 이름 · 미정비 · 카드 · 기록
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const SHOT = process.env.SHOT || '/tmp/jbr_shots'; require('fs').mkdirSync(SHOT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const T1 = new Date(Date.parse(TODAY + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10);
const Y1 = new Date(Date.parse(TODAY + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const MAIDS = ['가람', '나래', '다솜', '라온'];
const SEED = {
  'meta/rsync': { on: true, at: Date.now() },
  ['jbr/' + Y1]: { date: Y1, src: 'excel', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => [r, ['1', '가람', '', '', 1, 0]])), xl: {}, cards: [], groups: [], roster: MAIDS, at: Date.now() },
  ['meta/late_' + T1]: { date: T1, rooms: { '403': { at: '13:00', out: false } } },   // 🟣 늦은퇴실 · 🟠 우선정비 → 미정비로 못 남김 (11/29)
  ['meta/prio_' + T1]: { date: T1, list: [{ id: 'p1', name: '시험', rooms: ['404'], until: '14:00', rank: 1 }] },
  ['rmsched_hk/' + T1]: { date: T1, rm: MAIDS.map(n => ({ n, u: 9, up: false })), all: MAIDS.map(n => ({ n, d: '', out: false })), mon: T1, sum: {}, note: '', helpers: [] }
};
async function open(browser) {
  const ctx = await browser.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: +(process.env.W || 1500), height: 950 } });
  await ctx.addInitScript(s => { let ps = null; try { if (window.parent !== window) ps = window.parent.__seed; } catch (e) {} window.__seed = ps || (sessionStorage.getItem('__seedKeep') ? JSON.parse(sessionStorage.getItem('__seedKeep')) : s);   // 겹창(iframe)은 정비보고서 창과 같은 가짜 저장소
 window.__live = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, SEED);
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
  if (new Date(Date.now() + 9 * 3600e3).getUTCHours() < 9) await ctx.clock.setFixedTime(Date.parse(TODAY + 'T10:00:00+09:00'));   // 09시 전엔 🌙 초안이 오늘 날짜라 시험 날짜(내일)에 맞춰 10시로
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|404/.test(m.text())) p.errs.push(m.text()); });
  p.on('dialog', x => x.accept());
  await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 8000 });
  return p;
}
const doc = (p, k) => p.evaluate(k => JSON.parse(JSON.stringify(window.__seed[k] || null)), k);
(async () => {
  const b = await chromium.launch(); const p = await open(b);
  await p.click('[data-jnew="' + T1 + '"]'); await sleep(400);
  await p.evaluate(async ([T1, ROOMS]) => { const S = await import('../../rm/app/store.js'); const r = {};
    ROOMS.forEach(k => { const f = Math.floor(k / 100); if (f >= 8 && f <= 29 && k % 100 <= 4) r[k] = ['4', '', '', '', 0, 0]; else if (f >= 8) r[k] = ['', '', '', '', 0, 1]; });
    r['2003'] = ['4', '', 'VIP', '', 0, 0];
    await S.merge('jbr/' + T1, { r }); }, [T1, ROOMS]);
  await sleep(300);
  await p.click('#tabs [data-asgo="asg"]'); await p.waitForSelector('#asgx iframe'); const fr = p.frameLocator('#asgx iframe');
  await fr.locator('#asp [data-as="app"]').waitFor({ timeout: 10000 });
  await fr.locator('#asp [data-as="date"][data-v="' + T1 + '"]').click(); await fr.locator('#asp [data-as="app"]').click(); await sleep(600);
  const F = () => p.frames()[1];
  console.log('① 📣 오늘 요청 칸');
  ok(await fr.locator('#asrqtext').count() === 1 && /오늘 요청/.test(await fr.locator('#asp').innerText()), '출근자 칸 아래 「📣 오늘 요청」 글 칸');
  await F().evaluate(() => { window.__fakeAsgAI = async p => { window.__rqPrompt = p; return { rules: [
    { t: 'floor', floor: 20, parts: [{ name: '가람', n: 3 }, { name: '정미감', n: 2 }] },
    { t: 'no', names: ['나래'], what: ['vip', 'theme', 'zzz'] },
    { t: 'grp', uMin: 9, max: 4 }, { t: 'cook', max: 3 }, { t: 'floors', name: '다솜', max: 9 }, { t: 'xx' } ], unknown: ['독립 메이드 000 빼기'] }; }; });
  await fr.locator('#asrqtext').fill('20층은 가람 3개, 정미감 2개\n나래 VIP 테마 빼기\n단체는 9유닛 이상 최대 4개\n독립 메이드 000 빼기');
  await fr.locator('#asp [data-as="rqai"]').click(); await sleep(400);
  const t1 = await fr.locator('#asp').innerText();
  ok(/가람 · 나래 · 다솜 · 라온|가람 9/.test(await F().evaluate(() => window.__rqPrompt)) && /20층은 가람/.test(await F().evaluate(() => window.__rqPrompt)), 'AI 에 출근자 · 요청 글이 같이 감');
  const chips = await fr.locator('#asp .asg-rq').allInnerTexts();
  ok(chips.length === 4, '규칙 칩 4개 (모양 틀린 2개는 버림) — ' + chips.map(c => c.replace(/\s+/g, ' ')).join(' / '));
  ok(/20층: 가람 3실, 정미감 2실 먼저/.test(chips[0]) && /정미감 님은 오늘 출근자에 없어요/.test(chips[0]), '층 나누기 칩 + 출근 안 한 이름 경고');
  ok(/나래: VIP·테마 빼기/.test(chips[1]) && /인계 9유닛 이상 분은 단체 4실까지/.test(chips[2]), '빼기 · 단체 상한 칩 (없는 종류 zzz 는 뺌)');
  ok(/오륙도\(취사 FOR\): 한 분 3실까지/.test(chips[3]), '오륙도(취사) 상한 칩 (12/3)');
  ok(/못 바꾼 줄[\s\S]*독립 메이드 000 빼기/.test(t1) && /규칙 2개는 뜻이 분명하지 않아 뺐어요/.test(t1), '못 알아들은 줄 따로 보여 줌');
  ok(/아직 들어간 규칙 없어요/.test(t1) && await fr.locator('#asp .asg-rq.on').count() === 0, '처음엔 모두 ⬜ (확인 전엔 안 들어감)');
  await p.screenshot({ path: SHOT + '/rq_1_칩_' + (process.env.W || 1500) + '.png' });
  console.log('② ✅ 고르기 → 자동 배정');
  await fr.locator('#asp [data-as="rqon"][data-v="0"]').click(); await fr.locator('#asp [data-as="rqon"][data-v="1"]').click(); await sleep(100);
  ok(await fr.locator('#asp .asg-rq.on').count() === 2 && /✅ 2개 들어가요/.test(await fr.locator('#asp').innerText()), '두 개 ✅');
  await fr.locator('#asp [data-as="rqdel"][data-v="2"]').click(); await sleep(100);
  ok(await fr.locator('#asp .asg-rq').count() === 3, '✕ 로 칩 지우기');
  const rq = await F().evaluate(() => JSON.parse(localStorage.getItem('asg_req')));
  ok(rq && rq.date && rq.rules.length === 3 && rq.rules.filter(r => r.on).length === 2 && /가람 3개/.test(rq.text), '이 휴대폰에 날짜별로 기억');
  const force = fr.locator('#asp [data-as="force"]'); if (await force.count()) await force.click();
  await fr.locator('#asp [data-as="run"]').click(); await sleep(200); const ay = fr.locator('#asp [data-as="askyes"]'); if (await ay.count()) await ay.click();
  await fr.locator('#asp [data-as="note"]').waitFor({ timeout: 180000 });
  const t2 = await fr.locator('#asp').innerText();
  ok(/📣 오늘 요청: [^\n]*✗ 20F 정미감 — 출근 안 함[^\n]*✓ 20F 가람 3실[^\n]*✓ 나래 제외 지킴/.test(t2), '결과에 「📣 오늘 요청」 지켰는지 줄 — ' + ((t2.match(/📣 오늘 요청:[^\n]*/) || [''])[0]));
  await p.screenshot({ path: SHOT + '/rq_2_결과_' + (process.env.W || 1500) + '.png' });
  console.log('③ 넣기 → 기록');
  const sd = fr.locator('#asp [data-as="send"]'); await sd.click(); await sleep(1500);
  const d = await doc(p, 'jbr/' + T1);
  const ga = Object.keys(d.r).filter(k => Math.floor(k / 100) === 20 && d.r[k][1] === '가람');
  ok(ga.length === 3, '정비보고서: 20층 가람 3실 (' + ga.join('·') + ')');
  ok(d.r['2003'] && d.r['2003'][1] && d.r['2003'][1] !== '나래', 'VIP 2003 은 나래 아님 (' + (d.r['2003'] || [])[1] + ')');
  const ad = await doc(p, 'asg_days/' + T1);
  ok(ad && ad.input && ad.input.opts.req.length === 2 && !('on' in ad.input.opts.req[0]) && /나래 VIP/.test(ad.input.reqText), 'asg_days 에 확인한 규칙 2개 · 요청 글 (on·warn 칸 없이)');
  ok(!p.errs.length, '오류 없음 ' + p.errs.slice(0, 3).join(' | '));
  await b.close(); console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
