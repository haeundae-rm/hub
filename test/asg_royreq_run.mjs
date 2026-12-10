// 👑 오늘 요청 「○○ 31층 로얄」 · 「단체 분산」 · 로얄 한 층 시험 (2026-12-10 소장님) — node test/asg_royreq_run.mjs (만든 자료 · 가명)
import { runAssign } from '../assign.js';
import { clean, label, prompt } from '../asgreq.js';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const R = ['3001', '3002', '3101', '3102'];
const P = ['가람', '나래', '다솜', '라온', '마루', '바다', '사랑', '아라', '자람', '차오'];
const cfg = { aKey: {}, bKey: {}, royalOk: ['가람', '나래', '다솜'], pltBlue: [], quota: {} };
for (let f = 5; f <= 31; f++) { cfg.aKey[f] = P[(f + 3) % P.length]; cfg.bKey[f] = P[(f + 7) % P.length]; }
function day(seed, grp) { const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(seed), rooms = [];
  for (let f = 5; f <= 31; f++) for (let s = 1; s <= (f >= 30 ? 12 : 16); s++) { const r = String(f * 100 + s); if (R.includes(r) || rnd() < 0.3) rooms.push({ room: r, floor: f, st: '1', m1: '', m2: '', grp: grp && f >= 12 && f <= 14 ? '단체' : '', gh: 17 }); }
  return rooms; }
const away = [cfg.aKey[30], cfg.aKey[31]];
function run(o, grp) { const rooms = day(7, grp), ho = {}; P.filter(n => !away.includes(n)).forEach(n => { ho[n] = 0; });
  const units = rooms.reduce((s, x) => s + (R.includes(x.room) ? 2 : 1), 0), ns = Object.keys(ho); ns.forEach((n, i) => { ho[n] = Math.floor(units / ns.length) + (i < units % ns.length ? 1 : 0); });
  return runAssign(rooms, ho, cfg, [], {}, Object.assign({ seeds: [11], iter: 40000 }, o || {})); }
const roy = res => Object.fromEntries(Object.entries(res.workers).map(([n, w]) => [n, w.rooms.filter(r => R.includes(r))]).filter(([, rs]) => rs.length));
console.log('① AI 답 → 규칙 칩');
{ const c = clean({ rules: [{ t: 'royal', name: '라 온', floor: 31 }, { t: 'grpeven' }, { t: 'royal', name: '' }] }, ['라온', '가람']);
  ok(c.rules.length === 2 && c.rules[0].name === '라온' && c.rules[0].floor === 31 && c.rules[1].t === 'grpeven', 'royal · grpeven 받음, 이름 없는 royal 은 버림');
  ok(/로얄: 라온 31층/.test(label(c.rules[0])) && /단체: .*고르게/.test(label(c.rules[1])), '칩 글자: ' + c.rules.map(label).join(' / '));
  ok(/로얄 주기/.test(prompt('x', {})) && /단체 고르게/.test(prompt('x', {})), 'AI 안내문에 로얄 · 단체 분산 규칙'); }
console.log('② 「바다 31층 로얄」 → 31층 로얄 2실 그분께 (로얄 가능자가 아니어도)');
{ const r = run({ req: [{ t: 'royal', name: '바다', floor: 31 }] }), c = roy(r);
  ok((c['바다'] || []).sort().join() === '3101,3102', '바다 = ' + (c['바다'] || []).join('·') + ' · 전체 ' + JSON.stringify(c));
  ok((r.stats.req || []).some(q => q.ok && /로얄 바다/.test(q.t)), '결과 「요청 지킴」에 로얄 바다'); }
console.log('③ 로얄은 한 분 한 층');
{ const r = run({}), c = roy(r), two = Object.values(c).filter(rs => new Set(rs.map(x => x.slice(0, 2))).size > 1);
  ok(!two.length && !(r.stats.royal2f || []).length, '30·31층 나눠 받은 분 없음 — ' + JSON.stringify(c)); }
console.log('④ 「단체 분산」');
{ const a = run({}, true), b = run({ req: [{ t: 'grpeven' }] }, true);
  const spread = res => { const g = Object.values(res.workers).map(w => w.grp); return Math.max(...g); };
  ok(spread(b) <= spread(a), '한 분 최대 단체 ' + spread(a) + ' → ' + spread(b));
  ok((b.stats.req || []).some(q => /단체 분산/.test(q.t)), '결과에 「단체 분산: 많은 분 · 적은 분」'); }
console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
