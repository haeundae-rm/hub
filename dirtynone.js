// 🧹 「더티 지원 없음」 날 알아보기 (12/9 소장님): 룸메이드가 전원 기본 유닛 이하면 더티 지원 업무 자체가 없음
//   → 허브 「지금 확인할 것」에 붉은 「더티 배분이 아직」 대신 금색 안내만
// 기준은 정비 지원 앱 「📋 더티 배분 만들기」와 똑같이: 정비보고서 메이드 카드(실제 배정수, 없으면 배정수량) × 더티 기준표(sup_meta/distcfg.rule)
//   → 계산은 정비 지원 앱 distcalc.js(SupDistCalc.cardList · ruleOf)를 그대로 빌려 씀
/** rep: uploads/rep_{날} · rule: 더티 기준표(없으면 calc 기본) · calc: SupDistCalc
 *  → 전원 더티 0 이면 { n: 메이드 수, top: 기준(더티 0 인 가장 큰 유닛, 보통 9), max: 오늘 가장 많은 유닛 } · 아니면 null */
// 기준표가 서버에 없을 때 = 정비 지원 앱 기본값 (dirty/dist.js DEF_RULE 와 같음: 9개 이하 더티 0)
export const DEF_RULE = { '4': 0, '5': 0, '6': 0, '7': 0, '8': 0, '9': 0, '10': 4, '11': 6, '12': 8, '13': 10, '14': 11, '15': 11, '16': 11, '17': 11, '18': 11, '19': 11 };
export function noDirty(rep, rule, calc) {
  rule = rule && typeof rule === 'object' ? rule : DEF_RULE;
  if (!calc || !rep || !Array.isArray(rep.cards) || !Array.isArray(rep.rooms) || !rep.rooms.length) return null;
  const L = calc.cardList(rep.cards);
  if (!L.length || L.some(c => calc.ruleOf(rule, c.unit) > 0)) return null;
  let top = 3; while (top < 19 && calc.ruleOf(rule, top + 1) === 0) top++;
  return { n: L.length, top, max: Math.max(...L.map(c => Math.trunc(c.unit))) };
}
