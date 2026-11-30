// 🏷 단체 고치기 · 같은 단체 합치기 시험 (2026-11-30) — node test/grp_edit_run.js
//   가명 · 만든 자료. 11/30 소장님: 단체 줄을 눌러도 안 열려 「+ 새 단체」로 같은 단체가 두 개 됨 → 고치기 단추 · 합치기
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.env.OUT || '/tmp/grp_shots'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['가람', '나래', '다솜', '라온', '마루', '바다'];
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
function dayDoc(ds) {
  const r = {}; ROOMS.forEach((rm, i) => { r[rm] = [String((i % 4) + 1), i % 3 ? NAMES[i % 6] : '', '', '', 0, 0]; });
  return { date: ds, src: 'app', file: '', rooms: ROOMS, r, xl: {}, cards: NAMES.map(n => ({ n, u: '9', in: false })),
    groups: [{ name: '시험 은행', time: '15시', rooms: '1201,1202,1203,1204' }, { name: '다른단체', time: '16시', rooms: '901,902' }, { name: '시험은행', time: '', rooms: '1204,1205,1206' }], roster: NAMES, at: Date.now() - 3600e3, by: '시험' };
}
const SEED = { 'meta/rsync': { on: true, at: Date.now() - 60000 } }; SEED['jbr/' + TODAY] = dayDoc(TODAY);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: +(process.env.W || 1288), height: 900 } });
  await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; }, SEED);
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
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('dialog', x => x.accept());
  await p.goto(BASE + 'hub/jbr/');
  await p.waitForSelector('[data-jlogin]'); await p.click('[data-jwho="0"]'); await p.fill('#jpw', 'pw'); await p.click('[data-jlogin]');
  await p.waitForSelector('.c[data-i]', { timeout: 8000 });
  const doc = () => p.evaluate(d => JSON.parse(JSON.stringify(window.__seed['jbr/' + d])), TODAY);
  const W = process.env.W || 1288;

  console.log('① 단체 서랍 · 같은 이름 알림');
  await p.click('[data-drawer="grp"]'); await sleep(200);
  ok(await p.$$eval('.gedb', x => x.length) === 3, '단체마다 「✏️ 고치기」 단추');
  const dup = await p.innerText('.gdup').catch(() => '');
  ok(/같은 단체가 2개/.test(dup) && /6실/.test(dup), '「같은 단체가 2개 → 6실」 알림: ' + dup.replace(/\n/g, ' '));
  { const bx = await p.$('.glist'); await bx.scrollIntoViewIfNeeded(); await p.screenshot({ path: OUT + '/1_같은단체_' + W + '.png' }); }

  console.log('② 단체 줄을 누르면 고치기 창 (예전엔 안 열림)');
  await p.click('.grp[data-gk="1"] b'); await sleep(200);
  ok(await p.$('#gname') && await p.inputValue('#gname') === '다른단체', '줄 눌러 「단체 고치기」 열림');
  await p.fill('#gtime', '17시'); await p.fill('#grooms', '901-903'); await p.click('[data-gsave]'); await sleep(250);
  let d = await doc(); ok(d.groups[1].time === '17시' && d.groups[1].rooms === '901,902,903', '고친 시간 · 호실 저장: ' + JSON.stringify(d.groups[1]));

  console.log('③ 하나로 합치기');
  await p.click('[data-gmerge]'); await sleep(300);
  d = await doc();
  ok(d.groups.length === 2 && d.groups[0].name === '시험 은행' && d.groups[0].time === '15시' && d.groups[0].rooms === '1201,1202,1203,1204,1205,1206', '합침: ' + JSON.stringify(d.groups[0]));
  ok(!(await p.$('.gdup')), '알림 사라짐');
  await p.click('.gedb[data-gk="0"]'); await sleep(200);
  await p.screenshot({ path: OUT + '/2_합친뒤_고치기_' + W + '.png' });
  await p.click('[data-gcancel]'); await sleep(100);

  console.log('④ 「+ 새 단체」로 같은 이름을 또 넣으면 → 그 단체에 더함');
  await p.click('[data-gnew]'); await sleep(150); await p.fill('#gname', '시험은행 '); await p.fill('#grooms', '1207'); await p.click('[data-gsave]'); await sleep(250);
  d = await doc(); ok(d.groups.length === 2 && /1207/.test(d.groups[0].rooms), '새로 안 생기고 더해짐: ' + d.groups[0].rooms);
  const L = await p.evaluate(dd => Object.keys(window.__seed).filter(k => k.startsWith('jbr/' + dd + '/log/')).map(k => window.__seed[k]).filter(x => x.k === 'groups').length, TODAY);
  ok(L >= 3, '변경 기록에 단체 저장 ' + L + '건');
  ok(!errs.length, '화면 오류 없음 ' + errs.join(' | '));
  console.log(`\n${pass} 통과 / ${fail} 실패`); await b.close(); process.exit(fail ? 1 : 0);
})();
