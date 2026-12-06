#!/usr/bin/env node
// 🔒 저장 규칙 자동 검사 (2026-12-06) — node tools/rules_check.mjs [저장소 폴더 ...]
//   12/5 사고 재발 방지: 습득물 분류(#196)가 새 칸 'call' 을 저장했는데 Firestore 규칙 lost 의 keys().hasOnly 목록에 없어
//   약 5시간 동안 메이드 · 허브 습득물 저장이 조용히 막혔음.
//   이 검사는 코드에서 Firestore 에 쓰는 곳(S.set · merge · add · batch)을 모두 찾아
//     ① 경로가 규칙에 있는지(쓰기 허용 블록이 있는지)
//     ② 저장하는 칸 이름이 규칙의 keys().hasOnly([...]) 목록 안에 있는지
//   를 대조함. 어긋나면 ❌ 와 함께 끝 코드 1 (GitHub PR 검사가 빨간불).
//   기준 규칙 = cloud/firestore.rules (콘솔에 게시한 것과 한 글자도 같게 유지). 다른 파일: --rules 파일
//   코드만 보고 칸을 알 수 없는 곳(다른 함수에서 받은 값 등)은 「확인 못 함」으로 세기만 함 (--all 이면 목록)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as acorn from './vendor/acorn.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf(k); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const flag = k => { const i = args.indexOf(k); if (i < 0) return false; args.splice(i, 1); return true; };
const RULES = opt('--rules') || path.join(HERE, '..', 'cloud', 'firestore.rules');
const SHOW_ALL = flag('--all'), JSON_OUT = flag('--json');
const ROOTS = args.length ? args : [path.join(HERE, '..')];

import { parseRules, rulesFor } from './rules_parse.js';
export { parseRules, rulesFor };

// ============================================================ 2. 코드 읽기
const SKIP_DIR = /(^|\/)(node_modules|test|tests|demo|vendor|\.git|shots|functions)(\/|$)/;
function* files(dir, base = dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name), rel = path.relative(base, p);
    if (e.isDirectory()) { if (!SKIP_DIR.test(rel) && rel !== 'tools') yield* files(p, base); }
    else if (/\.m?js$/.test(e.name) && !/\.min\.js$/.test(e.name)) yield p;
  }
}
const isFn = n => n && /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type);
const isScope = n => n && (n.type === 'Program' || isFn(n));
function kids(n) { const out = []; for (const k in n) { if (k === 'parent') continue; const v = n[k]; if (Array.isArray(v)) v.forEach(x => x && typeof x.type === 'string' && out.push(x)); else if (v && typeof v.type === 'string') out.push(v); } return out; }
function each(n, f, intoFns = true, top = true) { if (!top && !intoFns && isFn(n)) return; f(n); kids(n).forEach(k => each(k, f, intoFns, false)); }
const UNK = '\u0000';   // 경로에서 알 수 없는 부분

function analyzeFile(file, rel) {
  const src = fs.readFileSync(file, 'utf8');
  let ast;
  try { ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true, locations: true }); }
  catch (e) { try { ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', allowHashBang: true, locations: true }); } catch (e2) { return { err: e.message, sites: [] }; } }
  (function setParent(n, p) { n.parent = p; kids(n).forEach(k => setParent(k, n)); })(ast, null);

  // store 이름: import * as S from '.../store.js' + ctx 에서 꺼낸 { S }
  const store = new Set();
  each(ast, n => {
    if (n.type === 'ImportDeclaration' && /store\.js/.test(n.source.value)) n.specifiers.forEach(sp => sp.type === 'ImportNamespaceSpecifier' && store.add(sp.local.name));
    if (n.type === 'VariableDeclarator' && n.id.type === 'ObjectPattern') n.id.properties.forEach(p => p.type === 'Property' && p.key.name === 'S' && p.value.type === 'Identifier' && store.add(p.value.name));
  });
  if (!store.size) return { sites: [] };

  // ---- 이름 찾기 (가장 안쪽 범위부터)
  function binding(name, at) {
    for (let s = at; s; s = s.parent) {
      if (!isScope(s)) continue;
      if (isFn(s)) for (const p of s.params) { let hit = false; each(p, x => { if (x.type === 'Identifier' && x.name === name) hit = true; }); if (hit) return { scope: s, param: true }; }
      if (s.type === 'FunctionDeclaration' && s.id && s.id.name === name && s.parent) { /* 이름이 자기 자신 — 바깥에서 찾기 */ }
      let decl = null;
      each(s.type === 'Program' ? s : s.body, x => {
        if (decl) return;
        if (x.type === 'VariableDeclarator' && x.id.type === 'Identifier' && x.id.name === name) decl = x;
        else if (x.type === 'FunctionDeclaration' && x.id && x.id.name === name) decl = x;
        else if (x.type === 'VariableDeclarator' && x.id.type !== 'Identifier') each(x.id, y => { if (y.type === 'Identifier' && y.name === name && y.parent && y.parent.type !== 'MemberExpression') decl = decl || { destruct: true }; });
      }, false);
      if (decl) return { scope: s, decl };
    }
    return null;
  }
  // 그 이름에 넣는 값들 (선언 · 다시 넣기) + 나중에 붙이는 칸 (x.k = · Object.assign(x, …) · delete x.k)
  function valuesOf(name, at) {
    const b = binding(name, at); if (!b || b.param || b.decl.destruct) return null;
    if (b.decl.type === 'FunctionDeclaration') return { fn: b.decl };
    const vals = b.decl.init ? [b.decl.init] : [], add = [], del = new Set(); let dyn = false;
    each(b.scope, x => {
      if (x.type === 'AssignmentExpression' && x.left.type === 'Identifier' && x.left.name === name) vals.push(x.right);
      if (x.type === 'AssignmentExpression' && x.left.type === 'MemberExpression' && x.left.object.type === 'Identifier' && x.left.object.name === name) {
        const k = propName(x.left); if (k == null) dyn = true; else add.push(k);
      }
      if (x.type === 'CallExpression' && isObjAssign(x.callee) && x.arguments[0] && x.arguments[0].type === 'Identifier' && x.arguments[0].name === name) x.arguments.slice(1).forEach(a => add.push({ expr: a }));
      if (x.type === 'UnaryExpression' && x.operator === 'delete' && x.argument.type === 'MemberExpression' && x.argument.object.type === 'Identifier' && x.argument.object.name === name) { const k = propName(x.argument); if (k != null) del.add(k); }
    });
    return { vals, add, del, dyn };
  }
  const propName = m => (!m.computed && m.property.type === 'Identifier') ? m.property.name : (m.property.type === 'Literal' ? String(m.property.value) : null);
  const isObjAssign = c => c.type === 'MemberExpression' && c.object.type === 'Identifier' && c.object.name === 'Object' && propName(c) === 'assign';
  const returnsOf = fn => { if (fn.expression) return [fn.body]; const r = []; each(fn.body, x => { if (x.type === 'ReturnStatement' && x.argument) r.push(x.argument); }, false); return r; };
  function calleeFn(c) {
    if (isFn(c)) return c;
    if (c.type !== 'Identifier') return null;
    const v = valuesOf(c.name, c); if (!v) return null;
    if (v.fn) return v.fn; const f = v.vals.find(isFn); return f || null;
  }

  // ---- 칸 이름 모으기 → { keys:Set, ok:bool(전부 앎) }
  function keysOf(e, seen = new Set()) {
    const R = { keys: new Set(), ok: true }; const mergeIn = r => { r.keys.forEach(k => R.keys.add(k)); if (!r.ok) R.ok = false; };
    if (!e || seen.has(e)) { R.ok = false; return R; }
    seen = new Set(seen); seen.add(e);
    switch (e.type) {
      case 'ObjectExpression':
        e.properties.forEach(p => {
          if (p.type === 'SpreadElement') return mergeIn(keysOf(p.argument, seen));
          if (!p.computed) return R.keys.add(p.key.type === 'Identifier' ? p.key.name : String(p.key.value));
          const k = strOf(p.key); if (k.length === 1 && !k[0].includes(UNK)) R.keys.add(k[0]); else R.ok = false;
        });
        return R;
      case 'Identifier': {
        const v = valuesOf(e.name, e); if (!v || v.fn || !v.vals.length) { R.ok = false; return R; }
        v.vals.forEach(x => mergeIn(keysOf(x, seen)));
        v.add.forEach(a => typeof a === 'string' ? R.keys.add(a) : mergeIn(keysOf(a.expr, seen)));
        v.del.forEach(k => R.keys.delete(k)); if (v.dyn) R.ok = false;
        return R;
      }
      case 'CallExpression': {
        if (isObjAssign(e.callee)) { e.arguments.forEach(a => mergeIn(keysOf(a, seen))); return R; }
        // JSON.parse(JSON.stringify(x))
        if (e.callee.type === 'MemberExpression' && e.callee.object.name === 'JSON' && propName(e.callee) === 'parse' && e.arguments[0] && e.arguments[0].type === 'CallExpression') return keysOf(e.arguments[0].arguments[0], seen);
        const fn = calleeFn(e.callee); if (!fn) { R.ok = false; return R; }
        const rs = returnsOf(fn); if (!rs.length) R.ok = false; rs.forEach(x => mergeIn(keysOf(x, seen)));
        return R;
      }
      case 'ConditionalExpression': mergeIn(keysOf(e.consequent, seen)); mergeIn(keysOf(e.alternate, seen)); return R;
      case 'LogicalExpression': mergeIn(keysOf(e.left, seen)); mergeIn(keysOf(e.right, seen)); return R;
      case 'SequenceExpression': return keysOf(e.expressions[e.expressions.length - 1], seen);
      case 'AssignmentExpression': return keysOf(e.right, seen);
      case 'AwaitExpression': return keysOf(e.argument, seen);
      default: R.ok = false; return R;
    }
  }
  // ---- 경로 글자 → 가능한 글자들 (모르는 부분은 UNK)
  function strOf(e, seen = new Set()) {
    if (!e || seen.has(e)) return [UNK];
    seen = new Set(seen); seen.add(e);
    const cross = (A, B) => { const o = []; A.forEach(a => B.forEach(b => o.push(a + b))); return o.slice(0, 16); };
    switch (e.type) {
      case 'Literal': return [typeof e.value === 'string' ? e.value : (e.value == null ? UNK : String(e.value))];
      case 'TemplateLiteral': { let o = ['']; e.quasis.forEach((q, i) => { o = cross(o, [q.value.cooked]); if (e.expressions[i]) o = cross(o, strOf(e.expressions[i], seen)); }); return o; }
      case 'BinaryExpression': return e.operator === '+' ? cross(strOf(e.left, seen), strOf(e.right, seen)) : [UNK];
      case 'ConditionalExpression': return strOf(e.consequent, seen).concat(strOf(e.alternate, seen));
      case 'Identifier': {
        const v = valuesOf(e.name, e); if (!v || v.fn || v.vals.length !== 1) return [UNK];
        const s = strOf(v.vals[0], seen); return s.every(x => x === UNK) ? [UNK] : s;
      }
      case 'CallExpression': {
        const fn = calleeFn(e.callee); if (!fn) return [UNK];
        const rs = returnsOf(fn); return rs.length ? rs.flatMap(x => strOf(x, seen)) : [UNK];
      }
      default: return [UNK];
    }
  }
  // ---- batch 묶음 → [{op, path, data}]
  function opsOf(e, seen = new Set()) {
    if (!e || seen.has(e)) return { ops: [], ok: false };
    seen = new Set(seen); seen.add(e);
    const R = { ops: [], ok: true }; const mergeIn = r => { R.ops.push(...r.ops); if (!r.ok) R.ok = false; };
    const one = o => {
      if (o.type !== 'ObjectExpression') { const f = isFn(o) ? o : null; if (f) returnsOf(f).forEach(x => one(x)); else R.ok = false; return; }
      const get = k => { const p = o.properties.find(p => p.type === 'Property' && !p.computed && (p.key.name === k || p.key.value === k)); return p ? p.value : null; };
      if (!get('path')) { R.ok = false; return; }
      R.ops.push({ op: get('op'), path: get('path'), data: get('data'), at: o });
    };
    switch (e.type) {
      case 'ArrayExpression': e.elements.forEach(x => x && (x.type === 'SpreadElement' ? mergeIn(opsOf(x.argument, seen)) : one(x))); return R;
      case 'CallExpression': {
        const m = e.callee.type === 'MemberExpression' ? propName(e.callee) : null;
        if (m === 'map' || m === 'flatMap') { const f = e.arguments[0]; if (isFn(f)) returnsOf(f).forEach(x => x.type === 'ArrayExpression' ? mergeIn(opsOf(x, seen)) : one(x)); else R.ok = false; mergeIn({ ops: [], ok: true }); return R; }
        if (m === 'concat') { mergeIn(opsOf(e.callee.object, seen)); e.arguments.forEach(a => mergeIn(opsOf(a, seen))); return R; }
        if (m === 'filter' || m === 'slice') return opsOf(e.callee.object, seen);
        R.ok = false; return R;
      }
      case 'Identifier': {
        const v = valuesOf(e.name, e); if (!v || v.fn) { R.ok = false; return R; }
        v.vals.forEach(x => mergeIn(opsOf(x, seen)));
        const b = binding(e.name, e);
        each(b.scope, x => { if (x.type === 'CallExpression' && x.callee.type === 'MemberExpression' && x.callee.object.type === 'Identifier' && x.callee.object.name === e.name && propName(x.callee) === 'push') x.arguments.forEach(a => a.type === 'SpreadElement' ? mergeIn(opsOf(a.argument, seen)) : one(a)); });
        return R;
      }
      case 'ConditionalExpression': mergeIn(opsOf(e.consequent, seen)); mergeIn(opsOf(e.alternate, seen)); return R;
      default: R.ok = false; return R;
    }
  }
  // op 값 'add' 이면 경로 + '/{새 id}'
  const opKinds = o => !o ? ['set'] : o.type === 'Literal' ? [String(o.value)] : o.type === 'ConditionalExpression' ? opKinds(o.consequent).concat(opKinds(o.alternate)) : o.type === 'Identifier' ? (strOf(o).every(x => !x.includes(UNK)) ? strOf(o) : ['?']) : ['?'];

  const sites = [];
  const push = (node, op, pathE, dataE, isAdd) => {
    const paths = strOf(pathE).map(p => (isAdd ? p + '/' + UNK : p));
    const k = dataE ? keysOf(dataE) : { keys: new Set(), ok: false };
    sites.push({ file: rel, line: node.loc.start.line, op, paths, keys: [...k.keys], keysOk: k.ok, src: src.slice(node.start, Math.min(node.end, node.start + 90)).replace(/\s+/g, ' ') });
  };
  each(ast, n => {
    if (n.type !== 'CallExpression' || n.callee.type !== 'MemberExpression') return;
    const obj = n.callee.object, m = propName(n.callee);
    const isStore = (obj.type === 'Identifier' && store.has(obj.name)) || (obj.type === 'MemberExpression' && propName(obj) === 'S');
    if (!isStore) return;
    if (m === 'set' || m === 'merge') { if (n.arguments.length >= 2) push(n, m, n.arguments[0], n.arguments[1], false); }
    else if (m === 'add') { if (n.arguments.length >= 2) push(n, 'add', n.arguments[0], n.arguments[1], true); }
    else if (m === 'batch') {
      const r = opsOf(n.arguments[0]);
      r.ops.forEach(o => opKinds(o.op).forEach(k => push(n, 'batch:' + k, o.path, o.data, k === 'add' || k === '?' && false)));
      if (!r.ok) sites.push({ file: rel, line: n.loc.start.line, op: 'batch', paths: [UNK], keys: [], keysOk: false, src: src.slice(n.start, Math.min(n.end, n.start + 90)).replace(/\s+/g, ' ') });
    }
  });
  return { sites };
}

// ============================================================ 3. 대조
export function check(rules, roots) {
  const errors = [], unknown = [], okSites = [];
  for (const root of roots) {
    const name = path.basename(path.resolve(root));
    for (const f of files(root)) {
      const rel = name + '/' + path.relative(root, f).split(path.sep).join('/');
      const { sites, err } = analyzeFile(f, rel);
      if (err) { unknown.push({ file: rel, line: 0, why: '코드를 읽지 못함: ' + err }); continue; }
      for (const s of sites) {
        const where = s.file + ':' + s.line;
        const known = s.paths.filter(p => !p.split('/')[0].includes(UNK) && p.split('/')[0] !== '');
        if (!known.length) { unknown.push({ where, why: '경로를 모름', src: s.src }); continue; }
        let siteOk = true;
        for (const p0 of known) {
          const p = p0.split(UNK).join('*').replace(/\*+/g, '*');
          const rs = rulesFor(rules, p), w = rs.filter(r => r.writes);
          if (!rs.length) { errors.push({ where, path: p, msg: '규칙에 이 경로가 없어요 (저장이 모두 거절됨)', src: s.src }); siteOk = false; continue; }
          if (!w.length) { errors.push({ where, path: p, msg: '규칙이 이 경로 쓰기를 허용하지 않아요', src: s.src }); siteOk = false; continue; }
          if (w.some(r => r.keys === null)) continue;   // 칸 제한 없는 블록이 있음
          const allow = new Set(w.flatMap(r => [...r.keys]));
          const bad = s.keys.filter(k => !allow.has(k));
          if (bad.length && errors.some(e => e.where === where && e.bad && e.bad.join() === bad.join())) { siteOk = false; continue; }
          if (bad.length) { errors.push({ where, path: p, msg: '규칙 목록(hasOnly)에 없는 칸: ' + bad.join(', '), bad, rule: w.map(r => 'firestore.rules:' + r.line).join(' '), src: s.src }); siteOk = false; }
          else if (!s.keysOk) unknown.push({ where, why: '칸 일부를 코드만으로 모름 (' + p + ')', src: s.src });
        }
        if (siteOk) okSites.push(where);
      }
    }
  }
  return { errors, unknown, ok: okSites.length };
}

// ============================================================ 4. 실행
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rules = parseRules(fs.readFileSync(RULES, 'utf8'));
  const r = check(rules, ROOTS);
  if (JSON_OUT) { console.log(JSON.stringify(r, null, 1)); process.exit(r.errors.length ? 1 : 0); }
  console.log('🔒 저장 규칙 검사 — 규칙 ' + path.relative(process.cwd(), RULES) + ' (' + rules.length + '개 경로) · 코드 ' + ROOTS.map(x => path.basename(path.resolve(x))).join(', '));
  r.errors.forEach(e => console.log('  ❌ ' + e.where + '  ' + e.path + '\n     ' + e.msg + (e.rule ? '  [' + e.rule + ']' : '') + '\n     ' + e.src));
  if (SHOW_ALL) r.unknown.forEach(u => console.log('  ·  ' + (u.where || u.file) + '  ' + u.why + (u.src ? '\n     ' + u.src : '')));
  console.log((r.errors.length ? '❌ 규칙에 막힐 저장 ' + r.errors.length + '곳' : '✅ 규칙에 막힐 저장 없음') + ' · 맞음 ' + r.ok + '곳 · 코드만으론 확인 못 함 ' + r.unknown.length + '곳' + (SHOW_ALL ? '' : ' (--all 로 목록)'));
  if (r.errors.length) console.log('   → 새 칸을 저장한다면 cloud/firestore.rules 의 hasOnly 목록에도 넣고, 고친 규칙 전문을 Firebase 콘솔에 게시해야 해요.');
  process.exit(r.errors.length ? 1 : 0);
}
