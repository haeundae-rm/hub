// 📋 Shift Log 분류 시험 — node test/shiftlog_run.js · 소장님이 준 실제 문장 76개(test/shiftlog_test_cases.json)가 정답과 같아야 함
const fs = require('fs'), path = require('path');
(async () => {
  const { classifyEntry } = await import(path.resolve(__dirname, '../jbr/shiftlog.js'));
  const R = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../jbr/shiftlog_rules.json'), 'utf8'));
  const C = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'shiftlog_test_cases.json'), 'utf8'));
  let pass = 0, fail = 0;
  for (const c of C) { const r = classifyEntry(R, c); const ok = JSON.stringify(r) === JSON.stringify(c.expect); ok ? pass++ : fail++; if (!ok) console.log('  ❌ ' + c.text + '\n     받음 ' + JSON.stringify(r) + '\n     정답 ' + JSON.stringify(c.expect)); }
  // 역슬래시 두 번 오류(요\\s) 고친 것 확인: 「요피」 「추가요1」 가 세부 내역 요·패드 로
  const sub = (t, l) => classifyEntry(R, { text: t, category: '객실오더' }).subs[l];
  const ex = [['1203호 요피 2장', '린넨 요청', '요피·패드'], ['1203호 요피1 메', '린넨 요청', '요피·패드'], ['1203호 추가요1', '침구·린넨', '요·패드']];
  ex.forEach(([t, l, want]) => { const g = sub(t, l); g === want ? pass++ : (fail++, console.log('  ❌ ' + t + ' → ' + g + ' (정답 ' + want + ')')); });
  // 규칙 JSON 에 역슬래시 네 개(\\\\) 가 다시 들어가면 안 됨
  const raw = fs.readFileSync(path.resolve(__dirname, '../jbr/shiftlog_rules.json'), 'utf8'); !/\\\\\\\\/.test(raw) ? pass++ : (fail++, console.log('  ❌ 규칙에 \\\\\\\\ 남음'));
  console.log(pass + ' 통과 · ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
