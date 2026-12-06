// 🔒 저장 규칙 자동 검사 시험 (2026-12-06) — node test/rules_check_run.js   (rm 저장소가 ../rm 에 있어야 함, 다르면 RM=경로)
//   ① 지금 코드 + cloud/firestore.rules → 막힐 저장 없음
//   ② 12/5 사고 재현: 규칙 lost 목록에서 'call' 을 빼면 → rm/app/lost.js 저장을 ❌ 로 잡아야 함
//   ③ 규칙에 없는 경로 · 쓰기 막힌 경로도 잡음
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const HUB = path.resolve(__dirname, '..'), RM = process.env.RM || path.resolve(HUB, '../rm');
const RULES = path.join(HUB, 'cloud/firestore.rules'), CHK = path.join(HUB, 'tools/rules_check.mjs');
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const run = (rules, roots) => { try { return { code: 0, out: execFileSync('node', [CHK, '--json', '--rules', rules].concat(roots), { encoding: 'utf8' }) }; } catch (e) { return { code: e.status, out: e.stdout }; } };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rc-')), roots = [HUB].concat(fs.existsSync(RM) ? [RM] : []);
console.log('① 지금 코드 (' + roots.map(r => path.basename(r)).join(' · ') + ')');
let r = run(RULES, roots), j = JSON.parse(r.out);
ok(r.code === 0 && j.errors.length === 0, '막힐 저장 없음 (맞음 ' + j.ok + '곳)' + (j.errors.length ? ' — ' + j.errors.map(e => e.where + ' ' + e.msg).join(' / ') : ''));
ok(j.ok > 80, '저장하는 곳을 충분히 찾음 (' + j.ok + ' > 80)');

console.log('② 12/5 사고 재현 — lost 목록에서 call 뺌');
const txt = fs.readFileSync(RULES, 'utf8'), v36 = txt.replace(/,\s*'call'\]/, ']');
ok(v36 !== txt, '규칙에서 call 뺌');
fs.writeFileSync(path.join(tmp, 'v36.rules'), v36);
if (fs.existsSync(RM)) {
  r = run(path.join(tmp, 'v36.rules'), roots); j = JSON.parse(r.out);
  ok(r.code === 1, '끝 코드 1 (PR 빨간불)');
  ok(j.errors.some(e => /rm\/app\/lost\.js/.test(e.where) && (e.bad || []).includes('call')), 'rm/app/lost.js 의 call 칸을 잡음');
} else console.log('  (rm 저장소가 없어 건너뜀)');

console.log('③ 경로 검사 — 가짜 코드');
const dir = path.join(tmp, 'app'); fs.mkdirSync(dir);
fs.writeFileSync(path.join(dir, 'a.js'), [
  "import * as S from './store.js';",
  "export function f(id, x) {",
  "  S.set('nope/' + id, { a: 1 });",                                        // 규칙에 없는 경로
  "  const d = { v: 1, date: x, room: '1', item: 'a', cat: '기타', police: false, note: '', by: '', src: 'hub' }; d.zzz = 1;",
  "  S.set('lost/' + id, d);",                                                // 나중에 붙인 칸 zzz
  "  S.batch([{ op: 'set', path: 'lost_img/' + id, data: { p: [], at: 1, uid: '', extra: 1 } }]);",   // 묶음 안
  "  S.add('days/' + x + '/keyret', { floor: 1, maid: '', on: true, at: 1, clientAt: 1, uid: '' });", // 맞음
  "}"].join('\n'));
r = run(RULES, [dir]); j = JSON.parse(r.out);
ok(j.errors.some(e => /a\.js:3$/.test(e.where) && /경로가 없어요/.test(e.msg)), '규칙에 없는 경로');
ok(j.errors.some(e => /a\.js:5$/.test(e.where) && (e.bad || []).join() === 'zzz'), '나중에 붙인 칸 (d.zzz = 1)');
ok(j.errors.some(e => /a\.js:6$/.test(e.where) && (e.bad || []).join() === 'extra'), 'batch 묶음 안의 칸');
ok(!j.errors.some(e => /a\.js:7$/.test(e.where)) && j.ok === 1, '맞는 저장은 통과');
fs.rmSync(tmp, { recursive: true, force: true });
console.log('결과: ' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
