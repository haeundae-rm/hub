/* 📝 매일 기록 빠짐 · 🔴 생수 재고 부족 표시 (2027-01-01 부소장)
   하우스키퍼 첫 화면 '매일 기록'의 생수 칸에:
     - 어제 줄(출고 · 투입처)이 비어 있으면 빨간 '어제 미입력'
     - 맨 마지막으로 적은 날 재고가 기준(수불서 생수 서류의 '재고 부족 기준', 기본 1,500) 아래면 빨간 '재고 부족 N'
     - 서류가 지난해 것이면 '새해로 넘기기'
   수불서 첨부 서류 subul/att_water 를 읽기만 함 (하우스키퍼 규칙 v48). 계산은 수불서와 같은 subul/att.js
   폐기 체크리스트는 버릴 것이 없는 날도 있어서 '빈 날 = 빠짐'으로 볼 수 없어 표시하지 않음 */
const LOW = 1500, EVERY = 5 * 60000;
let st = null, busy = false, at = 0;
function loadAtt(v) {
  if (window.SubulAtt) return Promise.resolve(window.SubulAtt);
  return new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('./subul/att.js?v=' + v, import.meta.url).href; s.onload = () => ok(window.SubulAtt); s.onerror = no; document.head.appendChild(s); });
}
const kst = () => new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Seoul' }));
export function setupDaily({ S, draw, ver }) {
  async function load() {
    if (busy || Date.now() - at < EVERY) return; busy = true;
    try {
      const AT = await loadAtt(ver || '1');
      const [t, d] = await Promise.all([fetch(new URL('./subul/att/water.json?v=' + (ver || '1'), import.meta.url)).then(r => r.json()), S.get('subul/att_water')]);
      const sv = d && d.json ? JSON.parse(d.json) : {};
      const bk = AT.Book(t, sv.v || {}, sv.m || {}, sv.c || {});
      const low = Number(sv.x && sv.x.low) > 0 ? Number(sv.x.low) : LOW;
      let year = null; for (const a of Object.keys((t.sheets.find(x => x.name === '1월') || { cells: {} }).cells)) { const v = bk.raw('1월', a); const m = typeof v === 'string' && !v.startsWith('=') && /(20\d{2})년/.exec(v); if (m) { year = +m[1]; break; } }
      const now = kst(), y = new Date(now); y.setDate(y.getDate() - 1);
      const has = (sh, r) => ['B', 'C', 'E', 'F', 'G'].some(c => { const v = bk.raw(sh, c + r); return v !== null && v !== undefined && v !== ''; });
      const out = { low, miss: false, stock: null, newYear: !!year && year < now.getFullYear() };
      if (year === y.getFullYear()) out.miss = !has((y.getMonth() + 1) + '월', y.getDate() + 4);
      // 맨 마지막으로 적은 날의 재고 (오늘 → 거꾸로 이 서류 해 1월 1일까지)
      if (year) for (let m = 12; m >= 1 && out.stock === null; m--) { const sh = m + '월'; if (!t.sheets.some(x => x.name === sh)) continue; for (let r = 35; r >= 5; r--) if (has(sh, r)) { const v = bk.get(sh, 'D' + r); if (typeof v === 'number') { out.stock = v; out.day = m + '월 ' + (r - 4) + '일'; } break; } }
      st = out; at = Date.now();
    } catch (e) { st = { err: true }; at = Date.now() - EVERY + 60000; }
    busy = false; draw();
  }
  // 생수 칸 안에 붙일 빨간 표시
  function badge() {
    load();
    if (!st || st.err) return '';
    const b = [];
    if (st.newYear) b.push('<i class="dc-bd warn">🗓 새해로 넘기기</i>');
    if (st.miss) b.push('<i class="dc-bd bad">어제 미입력</i>');
    if (st.stock !== null && st.stock < st.low) b.push('<i class="dc-bd bad" title="' + st.day + ' 재고 · 기준 ' + st.low.toLocaleString() + '">재고 부족 ' + st.stock.toLocaleString() + '</i>');
    return b.length ? '<span class="dc-bds">' + b.join('') + '</span>' : '';
  }
  return { badge, state: () => st };
}
