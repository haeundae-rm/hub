// 📊 메이드 「내 근무」 OT 실시간 (2027-01-01 소장님 「이거 정확해야돼, 실시간으로 안돼?」) — 계산만 (Firebase 없음)
//   정비보고서 · 시상 · VOC 차감이 바뀌면 서버(index.js otLive)가 그 달을 다시 셈 → leave_work/ot_{pid}_{달}. 결산 창을 안 열어도 됨
//   아래 「그대로」 부분은 jbr/index.html(dedApply · awSplit) · jbr/jbr.js(schedRoster) 와 한 글자도 같아야 함 — 결산을 고치면 같이 복사 (test/otcalc_test.js 가 확인)
const FROM = '2026-12';   // 앱 원본 · 새 시상 규칙이 시작된 달. 그 전 달은 이미 낸 결산이라 안 건드림
const ROY = ['3001', '3002', '3101', '3102'], TRAINEE = '교육생', OPT = { otMin: 9.5, otBase: 9, trainee: true };
const unitOf = (room, x) => { const s = /간단/.test(x.st); return ROY.includes(room) ? (s ? 1 : 2) : (s ? 0.5 : 1); };
const people = (room, x) => room === '2901' ? x.nm.split(',').map(s => s.trim()).filter(Boolean) : [x.nm];
const awPay = a => a.st === '당월 지급 대상' || a.st === '시상 완료';
const isDay = id => /^\d{4}-\d{2}-\d{2}$/.test(id), monthOf = id => (isDay(id) ? id.slice(0, 7) : /^cfg-\d{4}-\d{2}$/.test(id) ? id.slice(4) : '');
const nm = v => String(v || '').replace(/\s+/g, '');

// 유닛에 상관있는 것만 뽑음 (방마다 이름 · 간단 여부 / 시상 · 차감). 앞뒤가 같으면 메모 · 완료만 바뀐 것 → 다시 안 셈 (읽기 0)
function slice(id, d) {
  if (!d) return '';
  if (!isDay(id)) return JSON.stringify([d.awards || [], d.deduct || []]);
  const r = d.r || {}; return JSON.stringify(Object.keys(r).sort().filter(k => r[k] && r[k][1]).map(k => [k, r[k][1], /간단/.test(r[k][0]) ? 1 : 0]));
}

// ---- 그대로 (jbr/jbr.js)
function schedRoster(m, days, sched) {
  const S = (sched || []).filter(x => x && x.date && x.date.slice(0, 7) === m && Array.isArray(x.all) && x.all.length).sort((a, b) => (a.date < b.date ? -1 : 1));
  if (!S.length) return [];
  const worked = new Set();
  Object.values(days || {}).forEach(d => (d.r || []).forEach(x => { if (x && x[1]) String(x[1]).split(',').forEach(n => { n = n.trim(); if (n) worked.add(n); }); }));
  const last = S[S.length - 1].all, order = last.map(x => x.n), outNow = new Set(last.filter(x => x.out).map(x => x.n));
  for (let k = S.length - 2; k >= 0; k--) S[k].all.forEach((x, i) => { if (order.includes(x.n)) return; const at = Math.max(-1, ...S[k].all.slice(0, i).map(y => order.indexOf(y.n))); order.splice(at + 1, 0, x.n); });   // 예전 주에 앞에 있던 분들 중 지금 순번이 가장 뒤인 분 바로 뒤
  const nowIn = new Set(last.filter(x => !x.out).map(x => x.n));
  return order.filter(n => nowIn.has(n) || worked.has(n));
}
// ---- 그대로 (jbr/index.html)
function core({ P, dayData, awList, dedList }) {
function dedApply(m, ds, C0) {   // 차감 = 그날 그분 유닛 − (교육생 줄은 따로: C.dedT)
  const C = C0.map(c => Object.assign({}, c, { per: Object.assign({}, c.per) })); C.ded = {}; C.dedT = ds.map(() => 0); C.dedL = [];
  dedList(m).forEach(a => { const k = ds.indexOf(a.d), u = Number(a.u) || 0, n = String(a.n || '').trim(); if (k < 0 || !u || !n) return;
    C[k].per[n] = (C[k].per[n] || 0) - u; (C.ded[n] = C.ded[n] || ds.map(() => 0))[k] += u; C.dedT[k] += u; C.dedL.push({ k, d: a.d, room: a.room || '', u, n, why: a.why || '' }); });
  C.dedS = C.dedT.reduce((a, b) => a + b, 0); return C;
}
function awSplit(m, ds, C) {
  const want = {}, order = [], got = {}, mv = {}, mvT = ds.map(() => 0), rows = [], temps = [];
  awList(m).filter(awPay).forEach(a => { const n = String(a.n || '').trim(), u = Number(a.u) || 0; if (!n || n === TRAINEE || u <= 0) return; if (!(n in want)) { want[n] = 0; order.push(n); } want[n] += u; });
  order.forEach(n => { got[n] = 0; mv[n] = ds.map(() => 0); });
  const byDay = ds.map((x, k) => { const d = dayData(x), L = []; d.rooms.forEach((y, i) => { if (!y || !y.nm) return; const room = P.rooms[i]; if (people(room, y).includes(TRAINEE)) L.push({ k, d: x, room, u: unitOf(room, y) }); });
    (C.dedL || []).filter(z => z.k === k).forEach(z => L.push({ k, d: x, room: z.room, u: z.u, ded: z.n })); return L; });   // ➖ VOC 차감 유닛도 재원
  const items = []; for (let j = 0; byDay.some(L => L[j]); j++) byDay.forEach(L => { if (L[j]) items.push(L[j]); });
  const total = items.reduce((a, it) => a + it.u, 0), dedS = items.filter(it => it.ded).reduce((a, it) => a + it.u, 0);
  const E = 1e-9, otv = u => u >= OPT.otMin ? u - OPT.otBase : 0, base = (n, k) => C[k].per[n] || 0, now = (n, k) => base(n, k) + (mv[n] ? mv[n][k] : 0), needy = () => order.filter(n => want[n] - got[n] > E);
  const fair = k => (a, b) => got[a] / want[a] - got[b] / want[b] || mv[a][k] - mv[b][k] || order.indexOf(a) - order.indexOf(b);
  if (OPT.trainee && m < '2026-12') {   // 11월까지는 이미 낸 결산 그대로 (옛 규칙: 모자라면 쉬는 날에도)
    items.forEach(it => { it.r = it.u; });
    [false, true].forEach(any => items.forEach(it => { while (it.r > E) { const open = needy(), wk = open.filter(n => base(n, it.k) > 0), n = (wk.length ? wk : any ? open : []).sort(fair(it.k))[0]; if (!n) break;
      const g = Math.min(it.r, want[n] - got[n]); got[n] += g; mv[n][it.k] += g; mvT[it.k] += g; rows.push({ k: it.k, d: it.d, room: it.room, u: g, of: it.u, to: n, off: !wk.length, ded: it.ded || '' }); it.r -= g; } }));
  } else if (OPT.trainee) {
    items.forEach(it => { it.r = it.u; });
    // ① 그날 출근한 대상자에게 (자기 VOC 차감 유닛은 자기에게 안 돌아감)
    items.forEach(it => { while (it.r > E) { const n = needy().filter(x => base(x, it.k) > 0 && x !== it.ded).sort(fair(it.k))[0]; if (!n) break;
      const g = Math.min(it.r, want[n] - got[n]); got[n] += g; mv[n][it.k] += g; mvT[it.k] += g; rows.push({ k: it.k, d: it.d, room: it.room, u: g, of: it.u, to: n, ded: it.ded || '' }); it.r -= g; } });
    // ② 다 받은 대상자가 그날 출근했으면 → 그분이 받고, 그분이 다른 날 받은 방을 덜 받은 분께 (임시로 맡길 일 없음)
    items.forEach(it => { while (it.r > E) { let hit = null;
      for (const n of needy().sort(fair(it.k))) { for (const w of order) { if (w === n || w === it.ded || !(base(w, it.k) > 0) || want[w] - got[w] > E) continue;
        const q = rows.find(x => x.to === w && x.k !== it.k && base(n, x.k) > 0 && x.ded !== n); if (q) { hit = { n, w, q }; break; } } if (hit) break; }
      if (!hit) break; const { n, w, q } = hit, g = Math.min(it.r, want[n] - got[n], q.u);
      q.u -= g; if (q.u <= E) rows.splice(rows.indexOf(q), 1); mv[w][q.k] -= g; mv[w][it.k] += g; mv[n][q.k] += g; got[n] += g; mvT[it.k] += g; it.r -= g;
      rows.push(Object.assign({}, q, { u: g, to: n }), { k: it.k, d: it.d, room: it.room, u: g, of: it.u, to: w, ded: it.ded || '' }); } });
    // ③ 🔁 그날 출근한 다른 메이드가 임시로 맡고, 같이 출근한 다른 날에 맞바꿈
    const cand = [...new Set(P.months[m].roster)].filter(t => t && t !== TRAINEE && !order.includes(t) && !(C.ded || {})[t]);
    const pick = (it, n, g) => { let best = null; const k = it.k; if (n && !ds.some((x, j) => j !== k && base(n, j) > 0)) return null;
      cand.forEach((t, ti) => { if (!(base(t, k) > 0)) return; const tk = now(t, k);
        ds.forEach((x, j) => { if (j === k || !(base(t, j) > 0) || !(base(n, j) > 0) || (C.ded && C.ded[n] && C.ded[n][j])) return; const tj = now(t, j), nj = now(n, j); if (tj - g <= E) return;
          if (Math.abs(otv(tk + g) - otv(tk) + otv(tj - g) - otv(tj)) > E) return;   // 맡은 분 연장근로 월 합계가 달라지면 안 됨
          const s = [(tk < 9 ? 1 : 0) + (tj - g < 9 ? 1 : 0), Math.abs(otv(nj + g) - otv(nj) - g) > E ? 1 : 0, Math.max(0, tk + g - 12) + Math.max(0, nj + g - 13), mv[t] ? 1 : 0, Math.abs(j - k), ti, j];
          if (!best || s.reduce((r, v, i) => r || v - best.s[i], 0) < 0) best = { t, j, s }; }); }); return best; };
    items.forEach(it => { while (it.r > E) { let hit = null, n = '', g = 0;
      for (n of needy().sort(fair(it.k))) { g = Math.min(it.r, want[n] - got[n], 1); hit = pick(it, n, g); if (hit) break; }
      if (!hit) break; const { t, j } = hit; if (!mv[t]) { mv[t] = ds.map(() => 0); temps.push(t); }
      mv[t][it.k] += g; mv[t][j] -= g; mv[n][j] += g; got[n] += g; mvT[it.k] += g; it.r -= g;
      rows.push({ k: j, d: it.d, room: it.room, u: g, of: it.u, to: n, ded: it.ded || '', via: t, sw: ds[j] }); } });
  }
  const moved = mvT.reduce((a, b) => a + b, 0), need = order.reduce((a, n) => a + want[n], 0);
  return { ds, want, got, order, temps, mv, mvT, rows, total, dedS, trS0: total - dedS, moved, need, lack: Math.max(0, need - moved), left: total - moved, noSw: OPT.trainee && total - moved > E && need - moved > E, on: OPT.trainee };
}
return { dedApply, awSplit };
}
// ---- 그대로 끝

/** 한 달 다시 세기. list = jbr/{날} 문서들, cfg = jbr/cfg-{달}, sched = rmsched_hk 문서들(명단 순서)
 *  → { upto, rows: [{ n, days: { 날짜: { u 결산 유닛, ot 그날 연장, a 달력에 보일 배정 실, r ot 중 시상으로 늘어난 몫 } }, tot, aw 그 달 지급 시상 유닛 }] } — jbr/index.html drawClose · otPubLater 와 같은 셈 */
function month(m, list, cfg, sched) {
  const docs = list.filter(x => x && isDay(x.date) && x.r && x.date.slice(0, 7) === m).sort((a, b) => (a.date < b.date ? -1 : 1));
  if (!docs.length) return null;
  const last = docs[docs.length - 1], rooms = (last.rooms && last.rooms.length ? last.rooms : Object.keys(last.r)).map(String), seen = new Set(rooms);
  docs.forEach(d => Object.keys(d.r).forEach(r => { if (!seen.has(r)) { seen.add(r); rooms.push(r); } }));
  const M = { days: {}, roster: [] }, P = { rooms, days: M.days, months: { [m]: M } };
  docs.forEach(d => { M.days[d.date] = { r: rooms.map(r => { const x = d.r[r]; return x ? [x[0] || '', x[1] || ''] : null; }) }; if (d.roster && d.roster.length) M.roster = d.roster; });
  const L = schedRoster(m, M.days, sched || []); if (L.length) M.roster = L;
  if (!M.roster.length) M.roster = [...new Set([].concat(...docs.map(d => (d.cards || []).map(c => c.n))).filter(Boolean))];
  const ED = {}, dayData = x => ED[x] || (ED[x] = { rooms: M.days[x].r.map(y => (y ? { st: y[0], nm: y[1] } : null)) });
  const awList = () => ((cfg && cfg.awards) || []).map(a => Object.assign({}, a)), dedList = () => ((cfg && cfg.deduct) || []).map(a => Object.assign({}, a));
  const { dedApply, awSplit } = core({ P, dayData, awList, dedList });
  const ds = docs.map(d => d.date), raw = ds.map(() => ({}));
  const C = dedApply(m, ds, ds.map((x, k) => { const per = {}; dayData(x).rooms.forEach((y, i) => { if (!y || !y.nm) return; const w = unitOf(rooms[i], y), rm = ROY.includes(rooms[i]) ? 2 : 1;
    people(rooms[i], y).forEach(p => { per[p] = (per[p] || 0) + w; raw[k][p] = (raw[k][p] || 0) + rm; }); }); return { per }; }));
  const AS = awSplit(m, ds, C), otv = u => (u >= OPT.otMin ? u - OPT.otBase : 0), r2 = v => Math.round(v * 100) / 100, names = new Set(M.roster.concat(AS.order)); C.forEach(c => Object.keys(c.per).forEach(n => names.add(n)));
  const rows = [...names].filter(n => n && n !== TRAINEE).map(n => { const days = {}, mv = AS.mv[n], temp = AS.temps.includes(n); let tot = 0;
    ds.forEach((x, k) => { const v = C[k].per[n] || 0, w = mv ? v + mv[k] : v, u = r2(temp ? v : w), ot = r2(temp ? otv(v) : otv(w)), a = raw[k][n] || 0; r = mv && !temp ? r2(otv(w) - otv(v)) : 0; if (u || ot || a) { days[x] = { u, ot, a }; if (r) days[x].r = r; } tot += ot; });   // 임시로 맡은 분 휴대폰 = 실제 정비한 날짜 그대로
    return Object.assign({ n, days, tot: r2(tot) }, AS.want[n] ? { aw: AS.want[n] } : {}); });
  return { upto: ds[ds.length - 1], rows };
}
// 이름 → 연차 명단 번호 (결산 otPub 과 같음). ppl = [{ pid, name, alias }]. 한 사람이 두 이름으로 적힌 달은 합침
function docsOf(m, R, ppl) {
  const out = {}, miss = [];
  R.rows.forEach(r => { const p = ppl.find(x => x.name === nm(r.n)) || ppl.find(x => x.alias.includes(nm(r.n))); if (!p) { if (r.tot) miss.push(r.n); return; }
    const o = out[p.pid];
    if (!o) { out[p.pid] = { pid: p.pid, ym: m, kind: 'ot', v: 2, name: String(p.name).slice(0, 20), upto: R.upto, days: r.days, tot: r.tot }; if (r.aw) out[p.pid].aw = r.aw; return; }
    if (r.aw) o.aw = (o.aw || 0) + r.aw;
    if (!Object.keys(r.days).length) return;
    Object.keys(r.days).forEach(d => { const q = o.days[d], z = r.days[d]; o.days[d] = q ? Object.assign({ u: q.u + z.u, ot: 0, a: q.a + z.a }, q.r || z.r ? { r: (q.r || 0) + (z.r || 0) } : {}) : z; if (q) o.days[d].ot = o.days[d].u >= OPT.otMin ? o.days[d].u - OPT.otBase : 0; });
    o.tot = Math.round(Object.values(o.days).reduce((a, x) => a + x.ot, 0) * 100) / 100; });
  return { out, miss };
}
module.exports = { FROM, monthOf, isDay, slice, month, docsOf, nm };
