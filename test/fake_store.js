// 시험용 가짜 store.js — rm/app/store.js 와 같은 함수 이름. 데이터는 window.__seed (메모리), 읽기 수는 window.__reads 로 셈
// 허브 시험용 가짜 store (메모리). window.__seed = { 'path': data }
export const SERVER_TIME = { __server: 1 };
export const kind = 'fake';
const D = window.__seed || {}; window.__reads = 0; window.__counts = 0;
// 새로 열어도 남는 자료 (야간 보고서 시험): sessionStorage 'fx' = { path: data } — night/ 에 쓴 것도 여기 남김
const FX = JSON.parse(sessionStorage.getItem('fx') || '{}'); Object.assign(D, FX);
const keepFx = p => { if (!/^(night\/|hksched\/|days\/[^/]+\/(key|recs)|meta\/keys)/.test(p)) return; if (D[p]) FX[p] = D[p]; else delete FX[p]; sessionStorage.setItem('fx', JSON.stringify(FX)); };
let user = JSON.parse(sessionStorage.getItem('fu') || 'null') || (window.__anonUid ? { uid: window.__anonUid, anon: true, email: '' } : null), cbs = [];
// 실시간 흉내 (window.__live, 키 서명 시험): 쓰면 듣고 있던 화면에 다시 알려 줌
const LS = [];
const fire = () => { if (window.__live) setTimeout(() => LS.forEach(f => f()), 0); };
if (typeof window !== 'undefined') window.__fsFire = fire;   // 시험이 저장소를 직접 바꾼 뒤 듣는 화면에 알림 (exitw_run)
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
// 12/1: 진짜 Firestore 처럼 배열 안 배열은 거절 (근태현황 저장이 이걸로 몰래 실패했었음)
const noNest = (v, inArr) => { if (Array.isArray(v)) { if (inArr) throw Object.assign(new Error('Nested arrays are not supported'), { code: 'invalid-argument' }); v.forEach(x => noNest(x, true)); } else if (isObj(v) && v !== SERVER_TIME) Object.values(v).forEach(x => noNest(x, false)); };
const val0 = v => (v === SERVER_TIME ? Date.now() : v instanceof Date ? v.getTime() : Array.isArray(v) ? v.map(val0) : isObj(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, val0(x)])) : v);
const val = v => { noNest(v, false); return val0(v); };
// Firestore merge 처럼 안쪽 칸(map)까지 합침 (배열은 통째로 바꿈)
//   단 빈 map {} 은 진짜 Firestore 처럼 그 칸을 통째로 빈 것으로 바꿈 (12/6 사고: r: {} 를 합치기로 써서 격자 전체가 지워짐)
const deep = (a, b) => { const o = isObj(a) ? Object.assign({}, a) : {}; Object.keys(b).forEach(k => { o[k] = isObj(b[k]) && isObj(o[k]) && Object.keys(b[k]).length ? deep(o[k], b[k]) : b[k]; }); return o; };
export function onUser(cb) { cbs.push(cb); setTimeout(() => cb(user), 0); return () => {}; }
export async function signInEmail(e, pw) { if (pw !== 'pw') throw Object.assign(new Error('x'), { code: 'auth/wrong-password' }); user = { uid: e.includes('+hk') ? 'nBL2QYezEmRNRmBRMXN6LNPJO2s2' : e.includes('+insp') ? '4sVIUKcXtYg28Lm7Qw41UqI6hRX2' : e.includes('sub') ? 'Fz4T5ZzIxShOdVkNpF9gzMmOLED2' : 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: e }; sessionStorage.setItem('fu', JSON.stringify(user)); cbs.forEach(c => c(user)); }
export async function signOut() { user = null; sessionStorage.removeItem('fu'); cbs.forEach(c => c(null)); }
export async function signInAnon() {}
export async function idToken() { return 't'; }
const match = (d, w) => w.every(([k, op, v]) => { const x = d[k]; const n = y => (y instanceof Date ? y.getTime() : y);
  return op === '==' ? x === v : op === '>=' ? n(x) >= n(v) : op === '>' ? n(x) > n(v) : op === '<' ? n(x) < n(v) : op === '<=' ? n(x) <= n(v) : op === 'in' ? v.includes(x) : op === 'array-contains' ? (x || []).includes(v) : true; });
const kids = c => Object.keys(D).filter(p => p.startsWith(c + '/') && p.split('/').length === c.split('/').length + 1);
export async function get(p) { window.__reads++; return D[p] ? JSON.parse(JSON.stringify(D[p])) : null; }
export async function getQuery(c, w) { const r = kids(c).filter(p => match(D[p], w || [])).map(p => ({ id: p.split('/').pop(), data: JSON.parse(JSON.stringify(D[p])) })); window.__reads += Math.max(1, r.length); return r; }
export async function count(c, w) { window.__counts++; window.__reads++; return kids(c).filter(p => match(D[p], w || [])).length; }
// window.__hold (Promise): 화면엔 바로 반영되지만 서버 확인은 늦게 — 오프라인 · 저장 대기 흉내 (정비보고서 11/27)
// window.__deny (함수 p => true): 규칙 거부 흉내 — 저장 안 되고 약속이 실패
// 12/6 🔒 진짜 규칙 흉내: hub/cloud/firestore.rules 의 경로 · 칸 목록(hasOnly)에 어긋나는 저장은 진짜 Firestore 처럼 permission-denied 로 거절
//   (12/5 습득물 'call' 칸 사고 — 시험에선 저장이 되고 진짜에선 막혔음). 규칙 파일을 못 받으면(경로 안 맞는 시험) 검사 없이 그대로. 끄기: window.__noRules
let RW = null, CW = null;
try { const [m, t] = await Promise.all([import(new URL('../../hub/tools/rules_parse.js', import.meta.url).href), fetch(new URL('../../hub/cloud/firestore.rules', import.meta.url).href).then(r => (r.ok ? r.text() : ''))]);
  if (t && /service cloud\.firestore/.test(t)) { RW = m.parseRules(t); CW = m.checkWrite; } } catch (e) { /* 규칙 없이 */ }
const ruleNo = (p, d) => { if (!RW || window.__noRules) return null; const why = CW(RW, p, d); if (why) console.error('🔒 규칙 거절 흉내: ' + why); return why; };
const denied = () => Promise.reject(Object.assign(new Error('permission-denied'), { code: 'permission-denied' }));
const ack = (p, d) => { if (window.__deny && window.__deny(p, d)) return Promise.reject(Object.assign(new Error('permission-denied'), { code: 'permission-denied' })); return window.__hold || Promise.resolve(); };
export function set(p, d) { if (window.__deny && window.__deny(p, d)) return ack(p, d); if (ruleNo(p, d)) return denied(); D[p] = val(d); keepFx(p); fire(); return ack(p, d); }
export function merge(p, d) { if (window.__deny && window.__deny(p)) return ack(p); if (ruleNo(p, d)) return denied(); D[p] = deep(D[p], val(d)); keepFx(p); fire(); return ack(p); }
export function add(c, d) { const id = 'a' + Math.random().toString(36).slice(2); return { id, done: set(c + '/' + id, d) }; }
export function batch(ops) {   // 묶음: 하나라도 거부면 아무것도 안 씀
  if (window.__boom) return Promise.reject(new Error(window.__boom));   // 12/12: Firestore 안쪽 오류 흉내 (INTERNAL ASSERTION FAILED)
  if (window.__deny && ops.some(o => window.__deny(o.path))) return Promise.reject(Object.assign(new Error('permission-denied'), { code: 'permission-denied' }));
  ops.forEach(o => noNest(o.data, false));
  if (ops.some(o => ruleNo(o.op === 'add' ? o.path + '/new' : o.path, o.data))) return denied();
  ops.forEach(o => { const p = o.op === 'add' ? o.path + '/a' + Math.random().toString(36).slice(2) : o.path; D[p] = o.op === 'merge' ? deep(D[p], val(o.data)) : val(o.data); keepFx(p); });
  fire(); return window.__hold || Promise.resolve();
}
export async function del(p) { delete D[p]; keepFx(p); }
export function listenDoc(p, cb) { const f = () => cb(D[p] ? JSON.parse(JSON.stringify(D[p])) : null, { fromCache: false }); setTimeout(f, 0); if (window.__live) LS.push(f); return () => { const i = LS.indexOf(f); if (i >= 0) LS.splice(i, 1); }; }
export function listenQuery(c, w, cb) { const f = () => getQuery(c, w).then(r => cb(r, { fromCache: false, pending: 0 })); f(); if (window.__live) LS.push(f); return () => { const i = LS.indexOf(f); if (i >= 0) LS.splice(i, 1); }; }
// 📴 오프라인 띠 시험 (12/19): keep.on = 이 창이 PC 보관하는 창인지 (window.__keepOn === false 면 임시 보관 창 흉내) · waitPending = 대기분 다 올라가면 끝 (window.__hold)
export const keep = { on: window.__keepOn === false ? false : true };
export function waitPending() { return window.__hold || Promise.resolve(); }
