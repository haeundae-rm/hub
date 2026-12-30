// 🕘 출근 명단 (2026-12-09 소장님: 출근 대상자만 [출근하기]) — 정비보고서 출근 카드(휴 · 퇴사 · 공란 빼고)를 메이드 휴대폰이 읽는 meta/clk_{날} 에 같이 씀
//   카드가 바뀌는 곳(정비보고서 저장 · 인원 추가 · 빼기 · 자동 배정 넣기 · 노쇼 · 확정 취소)마다 같은 묶음에 넣음 → 인원 추가하면 그 자리에서 출근 가능
//   메이드 앱(rm/app/clockui.js)은 이 명단 + 이미 보낸 배정 명단(days/{날}.maids)을 합쳐 봄. 둘 다 비면 막지 않음
export function rosterNames(cards) {
  const seen = {};
  return (cards || []).filter(k => k && k.n && !/휴|퇴사|공란/.test(String(k.u == null ? '' : k.u))).map(k => String(k.n).trim().slice(0, 20)).filter(n => n && !seen[n] && (seen[n] = 1));
}
export function rosterOp(S, ds, cards) { return { op: 'merge', path: 'meta/clk_' + ds, data: { names: rosterNames(cards), at: S.SERVER_TIME } }; }
// 🙋 인원 추가 = 그대로 메이드 앱에 (12/9 소장님: 「명단 추가하면 따로 뭘 눌러야 들어가는 게 아니라 그냥 들어가게」)
//   휴대폰에 이미 보낸 날(days/{날} 있음)에 출근 카드로 새로 들어온 이름 → days/{날}.maids 끝에 덧붙이고 빈 plans/{이름} 을 만듦
//   → 그분 이름을 휴대폰에서 고를 수 있고, 서버 연동(jbrSync)이 그분 방을 「추가」로 넘김 (전엔 「앱 배정에 없어요 · 다시 올려 주세요」 경고만)
//   아직 안 보낸 날은 아무것도 안 함 (보낼 때 한꺼번에 들어감). 빠진 사람은 그대로 둠 (이미 들고 있는 방은 서버 연동이 「제외」로 뺌)
export async function joinNew(S, ds, cards) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ds || '')) return [];
  const day = await S.get('days/' + ds);
  if (!day || day.__err || !Array.isArray(day.maids)) return [];
  const add = rosterNames(cards).filter(n => day.maids.indexOf(n) < 0);
  if (!add.length) return [];
  for (const n of add) { const p = await S.get('days/' + ds + '/plans/' + n); if (!p || p.__err) await S.merge('days/' + ds + '/plans/' + n, { rooms: [], by: '인원 추가', at: S.SERVER_TIME }); }
  await S.merge('days/' + ds, { maids: day.maids.concat(add) });
  await replan(S);
  return add;
}
// 서버 연동(jbrSync)은 「같은 격자」를 두 번 계산하지 않음 → 방을 먼저 주고 이름이 나중에 들어오면 그분 방이 안 넘어갔음. 새 이름이 들어가면 한 번 더 계산하게
async function replan(S) { try { await S.merge('meta/rsync_srv', { planned: '' }); } catch (e) { console.warn('서버 연동 다시 계산', e); } }
// 🙋 12/30 소장님 「배정은 되어 있는데 메이드 휴대폰엔 배정 전이라고 뜸」: 카드가 이미 있던 분(보낼 때 방이 0실)이나 카드 없이 격자에만 이름을 넣은 분은
//   출근 카드가 새로 생기는 게 아니라 joinNew 가 안 불려서 메이드 앱 명단에 없었음 → 보낸 날 격자에 이름이 있으면 명단 · 빈 방 목록을 만듦
//   d = jbr/{날}, staff = 그달 명단. 카드에도 명단에도 없는 이름(오타)은 안 넣음. seen = 이 창에서 이미 확인한 이름 (읽기 아낌)
export async function joinGrid(S, ds, d, staff, seen) {
  const ok = new Set((d.cards || []).map(c => String((c && c.n) || '').replace(/ /g, '')).concat((d.roster || []), staff || []).filter(Boolean)), names = new Set();
  Object.keys(d.r || {}).forEach(k => String((d.r[k] && d.r[k][1]) || '').replace(/ /g, '').split(',').forEach(n => { if (n && ok.has(n) && !(seen && seen.has(n))) names.add(n); }));   // 이름 나누기 = 메이드 앱 engine.js 와 같음
  if (!names.size) return [];
  const day = await S.get('days/' + ds);
  if (!day || day.__err || !Array.isArray(day.maids)) return [];
  const add = [];
  for (const n of names) {
    const p = await S.get('days/' + ds + '/plans/' + n); if (p && p.__err) continue;
    if (!p) { await S.merge('days/' + ds + '/plans/' + n, { rooms: [], by: '격자 배정', at: S.SERVER_TIME }); add.push(n); }
    if (seen) seen.add(n);
  }
  const miss = [...names].filter(n => day.maids.indexOf(n) < 0);
  if (miss.length) await S.merge('days/' + ds, { maids: day.maids.concat(miss) });
  if (add.length) await replan(S);
  return add;
}
