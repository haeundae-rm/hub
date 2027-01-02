// ‹ 뒤로 = 언제나 한 칸 시험 (1/2) — node test/back_run.js   (SHOT=폴더 → 가명 화면 사진). hub · rm · dirty · inventory 저장소 나란히. 가짜 store, 실제 Firebase 안 씀
//   화면마다: 허브에서 눌러 들어감 → 왼쪽 위 「‹ 뒤로」 한 번 · 휴대폰 뒤로 한 번 = 둘 다 들어오기 전 그 화면. 덮이는 창은 그 창만 닫힘
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const BASE = 'https://haeundae-rm.github.io/', UP = path.join(__dirname, '../..'), SHOT = process.env.SHOT, D = '2026-12-27';
const at = h => Date.parse(D + 'T' + h + ':00+09:00'), sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const src = fs.readFileSync(path.join(__dirname, 'home_fit_run.js'), 'utf8');
const seed0 = new Function(src.slice(src.indexOf('const D = '), src.indexOf('(async () =>')) + ';return seed')()({});
{ const t = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10); seed0['jbr/' + t] = { date: t, r: { 1205: ['1', '메이드가', '', '', 1, 0], 1206: ['1', '메이드가', '', '', 0, 0] }, cards: [] }; }
seed0['staff/f1'] = { name: '메이드가', job: '룸메이드', status: '재직', hired: '2024-03-02', left: '' };
seed0['talks/t1'] = { name: '메이드가', part: '룸메이드', kind: '정기', day: '2026-12-20', t1: '10:00', t2: '10:30', no: '2026-001', fact: '예시', place: '사무실', by: '소장' };
seed0['sign_req/s1'] = { title: '예시 교육', kind: 'sign', day: '2026-12-20', names: ['메이드가'], open: true, at: 1, body: '예시' };
const MT = { '.js': 'application/javascript', '.mjs': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
(async () => {
  const b = await chromium.launch(), errs = [];
  async function open(w, h, o = {}) {
    const c = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: h }, isMobile: !!o.phone, hasTouch: !!o.phone });
    await c.addInitScript(s => { if (location.protocol === 'about:') return; window.__seed = s; window.__live = 1; window.__hubFast = 1; ['hub_pin_ok', 'hub_pin_ok_close', 'hub_pin_ok_insp', 'hub_pin_ok_cs', 'hub_pin_ok_cashier'].forEach(k => sessionStorage.setItem(k, '9999999999999'));
      sessionStorage.setItem('fu', JSON.stringify({ uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' })); }, seed0);
    await c.route('**/*', r => { const x = r.request().url(); if (!x.startsWith(BASE)) return r.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const [app, ...y] = x.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = y.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = /^(rm\/app|dirty|inventory)\/store\.js$/.test(app + '/' + f) ? path.join(__dirname, 'fake_store.js') : path.join(UP, app, f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.fulfill({ status: 404, body: '' });
      const ty = MT[path.extname(file)] || 'application/json'; r.fulfill({ status: 200, contentType: ty + '; charset=utf-8', body: fs.readFileSync(file) }); });
    const p = await c.newPage(); p.on('pageerror', e => errs.push(p.url().replace(BASE, '') + ' ' + e)); p.on('dialog', d => d.accept());
    await p.goto(BASE + 'hub/' + (o.at || '')); await p.waitForSelector(o.at ? '.hm-back' : '.hb-row'); await sleep(900); return p;
  }
  const where = p => p.evaluate(() => location.pathname.replace(/^\//, '') + location.search + location.hash);
  const shot = (p, n) => SHOT && p.screenshot({ path: path.join(SHOT, n + '.png') });
  const settle = async (p, want) => { for (let i = 0; i < 25; i++) { await sleep(100); if (await where(p).catch(() => '') === want) break; } await sleep(250); return where(p).catch(e => String(e)); };
  const press = async (p, sel) => { await p.waitForSelector(sel, { state: 'attached', timeout: 15000 }).catch(() => {}); return press0(p, sel); };
  const press0 = (p, sel) => p.evaluate(s => { const e = [...document.querySelectorAll(s)].find(x => x.getClientRects().length) || document.querySelector(s); if (!e) throw new Error('없음 ' + s); e.click(); }, sel);
  // [허브 어느 화면, 누를 것, 도착, 뒤로 단추]
  const P = [['', 'a.hb-row[href="./leave/"]', 'hub/leave/'], ['', 'a.hb-row[href="./rmsched/"]', 'hub/rmsched/'], ['', 'a.hb-row[href="./floors/"]', 'hub/floors/'], ['', 'a.hb-row[href="./keys/"]', 'hub/keys/'],
    ['#hk', 'a[href="./rmsched/#hk"]', 'hub/rmsched/'], ['#hk', 'a[href="./night/"]', 'hub/night/'], ['#hk', 'a[href="./sched/"]', 'hub/sched/'], ['#hk', 'a[href^="./sched/view.html"]', 'hub/sched/view.html'], ['#hk', 'a[href="./subul/?doc=water"]', 'hub/subul/'],
    ['#field', 'a[href="./forms/"]', 'hub/forms/'], ['#field', 'a[href="./ot/"]', 'hub/ot/'], ['#field', 'a[href="./sign/"]', 'hub/sign/'], ['#field', 'a[href="./clock/"]', 'hub/clock/'], ['#field', 'a[href="./jbr/?view=unies"]', 'hub/jbr/'], ['#field', 'a[href="./jbr/?view=week"]', 'hub/jbr/'],
    ['#people', 'a[href="./talk/"]', 'hub/talk/'], ['#quality', 'a[href="./insp/"]', 'hub/insp/'], ['#close', 'a[href="./leave/"]', 'hub/leave/'], ['#stock', 'a[href="./subul/"]', 'hub/subul/'], ['#stock', 'a[href="../inventory/"]', 'inventory/'],
    ['#cs', 'a[href="./misched/?p=mihwa"]', 'hub/misched/'], ['#cs', 'a[href="./misched/cashier.html"]', 'hub/misched/cashier.html'], ['#cs', 'a[href="./misched/checklist.html"]', 'hub/misched/checklist.html'], ['#cs', 'a[href="../inventory/?go=settle"]', 'inventory/'], ['#cs', 'a[href="./cs/"]', 'hub/cs/'],
    ['#apps', 'a[href="./exitw/"]', 'hub/exitw/'], ['#apps', 'a[href="../rm/"]', 'rm/'], ['#apps', 'a[href="../dirty/"]', 'dirty/']];
  const BTN = 'a.back,a[data-back],#back,#top .back,[data-go=hub],button.hubin:not([title]),#hubBtn';
  const only = process.env.ONLY, pool = async (L, f) => { const q = L.slice(); await Promise.all([1, 2, 3, 4, 5].map(async () => { while (q.length) await f(q.shift()); })); };
  for (const [nm, w, h, o] of [['노트북', 1288, 800, {}], ['휴대폰', 390, 844, { phone: 1 }]]) {
    console.log('① ' + nm + ': 들어갔다가 ‹ 뒤로 · 기기 뒤로 → 들어오기 전 화면');
    await pool(P, async ([sec, sel, to]) => {
      if (only && !(sec + sel).includes(only)) return;
      const p = await open(w, h, o), home = 'hub/' + sec; if (sec) { await p.evaluate(s => { location.hash = s; }, sec); await sleep(300); }
      const r = [];
      try { for (const how of ['단추', '기기']) {
        await press(p, sel); for (let i = 0; i < 40 && !(await where(p).catch(() => '')).startsWith(to); i++) await sleep(100); await sleep(1100);
        if (!(await where(p)).startsWith(to)) { r.push('못 들어감 ' + await where(p)); break; }
        if (how === '단추') {
          const t = await p.evaluate(s => { const e = [...document.querySelectorAll(s)].filter(x => x.getClientRects().length); const a = e[0]; if (!a) return null; const R = a.getBoundingClientRect(); return { n: e.length, x: Math.round(R.left), y: Math.round(R.top), w: Math.round(R.width), t: a.innerText.trim() + getComputedStyle(a, ':after').content }; }, BTN);
          await shot(p, nm + '_' + to.replace(/\W/g, '_') + sec.slice(1));
          if (!t || !/뒤로/.test(t.t) || t.n !== 1 || t.y > 90 || t.w < 50) r.push('단추 ' + JSON.stringify(t));
          await press(p, BTN);
        } else await p.evaluate(() => history.back());
        const x = await settle(p, home); if (x !== home) r.push(how + ' → ' + x);
      }
      if (!r.length) { const n0 = await p.evaluate(() => history.length); await press(p, sel); for (let i = 0; i < 40 && !(await where(p).catch(() => '')).startsWith(to); i++) await sleep(100); await sleep(1100);   // 🏠 = 두 칸 들어온 화면에만, 누르면 첫 화면. 거기가 진짜 첫 칸
        const H = '.bk-home,button.hubin[title]', h = await p.evaluate(s => { const e = [...document.querySelectorAll(s)].filter(x => x.getClientRects().length); return e.length + ' ' + (e[0] ? [e[0].getBoundingClientRect().left < 220, document.documentElement.scrollWidth <= innerWidth].join() : ''); }, H);
        if (h !== (sec ? '1 true,true' : '0 ')) r.push('🏠 ' + h); await shot(p, nm + '_' + to.replace(/\W/g, '_') + sec.slice(1));
        if (sec) { await press(p, H); const x = await settle(p, 'hub/'); if (x !== 'hub/') r.push('🏠 → ' + x); const tr = await p.evaluate(() => (history.state || {}).ix); if (tr !== 0) r.push('🏠 칸 ' + tr); await p.evaluate(s => { location.hash = s; }, sec); await sleep(400); } }
      if (sec && !r.length) { await p.evaluate(() => history.back()); const x = await settle(p, 'hub/'); if (x !== 'hub/') r.push('한 번 더 → ' + x); } } catch (e) { r.push(String(e).slice(0, 160)); }
      ok(!r.length, (sec || '첫 화면') + ' → ' + sel + (r.length ? ' : ' + r.join(' / ') : '')); await p.context().close();
    });
  }
  if (!only || only === 'L') for (const [nm, w, h, o] of [['노트북', 1440, 900, {}], ['휴대폰', 390, 844, { phone: 1 }]]) {
    console.log('② ' + nm + ': 덮이는 창 = 그 창만 닫힘');
    await pool([['#quality', '[data-voc]', '#vp', '[data-vclose]'], ['#work', '[data-rm=today]', '#rmp', '[data-rmclose]'], ['#field', '[data-rm=set]', '#rmp', '[data-rmclose]'], ['#people', '[data-staff]', '#sb', '.sb-x'], ['#people', '[data-paperq]', '#pq', '.pq-x'], ['#hk', '[data-hkleave]', '.hkl-bg', '.hkl-no'], ['#work/dirty', '[data-act]', '#actp', '[data-actclose]'], ['#work/dirty', '[data-hdist]', '#dz', '.dz-x']], async ([sec, sel, lay, x]) => {
      const p = await open(w, h, o), home = 'hub/' + sec, r = []; await p.evaluate(s => { location.hash = s; }, sec); await sleep(500);
      try {
        for (const how of ['기기', '단추', '기기']) {
          await press(p, sel); await p.waitForSelector(lay, { timeout: 4000 }); await sleep(500); if (how === '단추') await shot(p, nm + '_창_' + lay.slice(1) + '_' + sec.slice(1).replace('/', ''));
          if (how === '기기') await p.evaluate(() => history.back()); else await press(p, x);
          await sleep(450); if (await p.$(lay)) r.push(how + ': 안 닫힘'); if (await where(p) !== home) r.push(how + ' → ' + await where(p));
        }
        await press(p, sel); await p.waitForSelector(lay); await sleep(300); await press(p, x); await sleep(300);   // 단추로 닫은 뒤의 뒤로 = 허브 첫 화면 한 번에
        await p.evaluate(() => history.back()); const y = await settle(p, 'hub/'); if (y !== 'hub/') r.push('닫은 뒤 뒤로 → ' + y);
      } catch (e) { r.push(String(e).slice(0, 200)); }
      ok(!r.length, sec + ' ' + sel + (r.length ? ' : ' + r.join(' / ') : '')); await p.context().close();
    });
    { const p = await open(w, h, o), back = () => p.evaluate(() => history.back()); await p.evaluate(() => { location.hash = '#close'; }); await sleep(300); await press(p, '[data-cmenu=notes]'); await sleep(500); ok(await where(p) === 'hub/#close/notes', '결산 → 특이사항'); await press(p, '.hm-back'); ok(await settle(p, 'hub/#close') === 'hub/#close', '‹ 뒤로 = 결산 목록'); await press(p, '.hm-back'); ok(await settle(p, 'hub/') === 'hub/', '‹ 뒤로 = 첫 화면');
      await p.evaluate(() => { location.hash = '#work'; }); await sleep(300); await press(p, '[data-tab=dirty]'); await sleep(200); await press(p, '[data-tab=up]'); await sleep(300); await p.reload(); await sleep(1200); await back(); ok(await settle(p, 'hub/') === 'hub/', '탭을 옮기고 새로 고쳐도 뒤로 한 번 = 첫 화면'); await p.context().close(); }
    { const p = await open(w, h, o), back = () => p.evaluate(() => history.back()); await p.evaluate(() => { location.hash = '#stock'; }); await sleep(300); await press(p, 'a[href="./subul/"]'); await p.waitForURL(/subul/); await sleep(1800);
      const S = () => p.evaluate(() => (document.querySelector('.view.on') ? '서류' : document.querySelector('#menu.big') && !document.querySelector('#roomBox').hidden ? '메뉴' : '고르기')), seq = [];
      for (const how of ['단추', '기기']) { await press(p, '#pRoom'); await sleep(300); await press(p, '#menu [data-m=subul]'); await sleep(600); for (let i = 0; i < 3; i++) { seq.push(await S()); if (i < 2) { if (how === '단추') await press(p, 'a.back'); else await back(); await sleep(400); } } }
      ok(seq.join() === '서류,메뉴,고르기,서류,메뉴,고르기', '수불서 안: ' + seq.join(' → ')); await back(); ok(await settle(p, 'hub/#stock') === 'hub/#stock', '수불서 → 재고 · 수불'); await p.context().close(); }
    { const p = await open(w, h, o), back = () => p.evaluate(() => history.back()); await press(p, 'a.hb-row[href="./keys/"]'); await p.waitForURL(/keys/); await sleep(1000); for (let i = 0; i < 3; i++) { await press(p, '[data-day="-1"]'); await sleep(350); } const d = await where(p); await back(); ok(/#2/.test(d) && await settle(p, 'hub/') === 'hub/', '플로어 키에서 날짜를 세 번 넘겨도(' + d + ') 뒤로 한 번 = 허브'); await p.context().close(); }
    { const p = await open(w, h, o); await p.evaluate(() => { location.hash = '#people'; }); await sleep(300); await press(p, 'a[href="./talk/"]'); await p.waitForURL(/talk/); await sleep(1200); await p.evaluate(() => { location.hash = '#r/t1'; }); await sleep(400); await press(p, 'a.back'); ok(await settle(p, 'hub/talk/') === 'hub/talk/', '면담 기록 하나 → ‹ 뒤로 = 목록'); await press(p, 'a.back'); ok(await settle(p, 'hub/#people') === 'hub/#people', '목록 → ‹ 뒤로 = 인사'); await p.context().close(); }
    { const p = await open(w, h, o); await p.evaluate(() => { location.hash = '#field'; }); await sleep(300); await press(p, 'a[href="./sign/"]'); await p.waitForURL(/sign/); await sleep(1000); await p.evaluate(() => { location.hash = '#new'; }); await sleep(500); await press(p, 'a.back'); const a = await settle(p, 'hub/sign/'); await press(p, 'a.back'); ok(a === 'hub/sign/' && await settle(p, 'hub/#field') === 'hub/#field', '서명 만들기 → 목록 → 현장 관리'); await p.context().close(); }
  }
  if (!only || only === 'F') { console.log('② 끼운 화면(활동판) 안에서도 한 칸씩');
    for (const how of ['단추', '기기']) { const p = await open(1288, 800), seq = [], home = 'hub/#work'; await p.evaluate(() => { location.hash = '#work'; }); await sleep(400);
      const step = async sel => { if (how === '단추') await p.click(sel); else await p.goBack().catch(() => {}); await sleep(600); };
      const S = async id => !await p.$('#' + id) ? '허브' : p.frameLocator('#actf').locator('.ac-top b').innerText();   // 메이드별 현황은 test/run.js 에서
      await p.evaluate(() => { const x = document.createElement('button'); x.dataset.act = '1'; x.id = 'tact'; document.querySelector('main').appendChild(x); x.click(); }); const af = p.frameLocator('#actf');
      await af.locator('[data-ac=new]').click({ timeout: 20000 }); await sleep(600); await shot(p, '활동판_' + how); for (let i = 0; i < 3; i++) { seq.push(await S('actp')); if (i < 2) await step('[data-actclose]'); }
      ok(/새 활동.*활동판,허브$/.test(seq.join()) && await where(p) === home, '활동판 ' + how + ': ' + seq.join(' → ')); await p.context().close(); } }
  if (!only || only === 'F') { const p = await open(1288, 800, { at: '#work' }); await press(p, '[data-rm=today]'); await p.waitForSelector('#rmp'); await sleep(400); await press(p, '[data-rmclose]'); await sleep(300);
    await press(p, '.hm-back'); await sleep(500); const a = await where(p); await p.evaluate(() => { location.hash = '#field'; }); await sleep(400); await press(p, '.hm-back'); const z = await settle(p, 'hub/'); ok(a === 'hub/' && z === 'hub/', '#work 로 바로 열어 창을 닫고 처음으로 갔다가 다른 화면 → ‹ 뒤로 = 첫 화면 : ' + z); await p.context().close(); }
  if (!only || only === 'H') { console.log('🏠 깊은 곳에서 첫 화면으로 한 번에');
    await pool([['#work', '[data-rm=today]'], ['#people', '[data-staff]'], ['#people', '[data-paperq]'], ['#quality', '[data-voc]'], ['#work/dirty', '[data-act]'], ['#work/dirty', '[data-hdist]'], ['#close', '[data-cmenu=notes]'], ['talk', ''], ['subul', '']], async ([sec, sel]) => {
      for (const [w, h, o] of [[1288, 800, {}], [390, 844, { phone: 1 }]]) { const p = await open(w, h, o); let x = '';
        try { if (sel) { await p.evaluate(s => { location.hash = s; }, sec); await sleep(400); await press(p, sel); await sleep(900); }
          else { await p.evaluate(s => { location.hash = s; }, sec === 'talk' ? '#people' : '#stock'); await sleep(300); await press(p, 'a[href="./' + sec + '/"]'); await p.waitForURL(new RegExp(sec)); await sleep(1800);
            if (sec === 'talk') await p.evaluate(() => { location.hash = '#r/t1'; }); else { await press(p, '#pRoom'); await sleep(300); await press(p, '#menu [data-m=subul]'); } await sleep(700); }
          await shot(p, '집_' + w + '_' + sec.replace(/\W/g, '') + sel.replace(/\W/g, '')); const n = await p.evaluate(() => { const v = [...document.querySelectorAll('.bk-home')].filter(e => { const r = e.getBoundingClientRect(); return r.width && e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }); if (v[0]) v[0].click(); return v.length; });
          x = n + ' ' + await settle(p, 'hub/') + ' ' + await p.evaluate(() => history.state.ix); } catch (e) { x = String(e).slice(0, 150); }
        ok(x === '1 hub/ 0', w + ' ' + sec + ' ' + sel + ' → ' + x); await p.context().close(); } }); }
  if (!only) { console.log('③ 허브를 안 거치고 바로 열면'); const c = await open(1288, 800), p = c; await p.goto('about:blank'); await p.goto(BASE + 'hub/forms/'); await sleep(900); await press(p, 'a.back'); ok(await settle(p, 'hub/#field') === 'hub/#field', '문서 양식 바로 열기 → ‹ 뒤로 = 현장 관리'); await p.goto(BASE + 'inventory/'); await sleep(800); ok(!(await p.$('[data-go=hub]')), '재고조사 앱을 바로 열면 허브 단추 없음'); await p.goto(BASE + 'rm/'); await sleep(800); ok(!(await p.$('.hubin')), '정비 레포트를 바로 열면 허브 단추 없음'); await p.goto(BASE + 'hub/cs/'); await sleep(500); ok(await p.evaluate(() => document.querySelector('[data-backinn]').hidden), '근무자 앱을 바로 열면 허브 단추 없음'); await c.context().close(); }
  const E = [...new Set(errs)]; ok(!E.length, '화면 오류 없음 ' + E.slice(0, 6).join(' | '));
  console.log('\n' + pass + ' 통과 · ' + fail + ' 실패'); await b.close(); process.exit(fail ? 1 : 0);
})();
