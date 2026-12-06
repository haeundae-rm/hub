// 🔒 Firestore 규칙 글자 → 경로별 「쓰기 허용 · 저장할 수 있는 칸 목록」 (2026-12-06)
//   tools/rules_check.mjs(코드 대조)와 test/fake_store.js(시험 중 저장 거절 흉내)가 같이 씀. 다른 파일을 부르지 않음 (브라우저에서도 돎)
//   parseRules(글자) → [{ pat:['lost','{id}'], line, writes, keys:Set|null }]   keys null = 칸 제한 없음
//   checkWrite(rules, 'lost/2026-12-05_1305_a', {…}) → null(통과) | '거절 이유'
function stripComments(s) {   // // 주석 지우기 (따옴표 안은 그대로)
  let o = '', q = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { o += c; if (c === '\\') { o += s[++i] || ''; continue; } if (c === q) q = null; continue; }
    if (c === "'" || c === '"') { q = c; o += c; continue; }
    if (c === '/' && s[i + 1] === '/') { while (i < s.length && s[i] !== '\n') i++; o += '\n'; continue; }
    if (c === '/' && s[i + 1] === '*') { const j = s.indexOf('*/', i + 2); i = j < 0 ? s.length : j + 1; continue; }
    o += c;
  }
  return o;
}
function closeBrace(s, open) { let d = 0; for (let i = open; i < s.length; i++) { if (s[i] === '{') d++; else if (s[i] === '}' && --d === 0) return i; } return s.length; }
const lineAt = (s, i) => s.slice(0, i).split('\n').length;

export function parseRules(text) {
  const s = stripComments(text);
  const root = { segs: [], body: '', kids: [], fns: {}, parent: null, line: 1 };
  // 블록 나무: match /a/{b} { ... } · function f(x) { ... }
  function build(node, from, to) {
    const re = /\b(match\s+(\/[^\s{]*(?:\{[^}]*\}[^\s{]*)*)|function\s+(\w+)\s*\([^)]*\))\s*\{/g;
    re.lastIndex = from; let m, own = '', last = from;
    while ((m = re.exec(s)) && m.index < to) {
      const open = m.index + m[0].length - 1, close = closeBrace(s, open);
      own += s.slice(last, m.index); last = close + 1;
      if (m[2]) {
        const segs = m[2].split('/').filter(Boolean);
        const kid = { segs: node.segs.concat(segs), body: '', kids: [], fns: {}, parent: node, line: lineAt(s, m.index) };
        node.kids.push(kid); build(kid, open + 1, close);
      } else node.fns[m[3]] = s.slice(open + 1, close);
      re.lastIndex = close + 1;
    }
    own += s.slice(last, to); node.body = own;
  }
  build(root, 0, s.length);
  const findFn = (node, name) => { for (let n = node; n; n = n.parent) if (n.fns[name] != null) return n.fns[name]; return null; };
  const lists = (txt, re) => { const out = []; let m; re.lastIndex = 0; while ((m = re.exec(txt))) out.push([...m[1].matchAll(/'([^']*)'|"([^"]*)"/g)].map(x => x[1] ?? x[2])); return out; };
  const RE_FULL = /(?:request\.resource\.data|\bd)\s*\.\s*keys\(\)\s*\.\s*hasOnly\(\s*\[([^\]]*)\]/g;
  const RE_AFF = /(?:request\.resource\.data|\bd)\s*\.\s*diff\(\s*resource\.data\s*\)\s*\.\s*affectedKeys\(\)\s*\.\s*hasOnly\(\s*\[([^\]]*)\]/g;
  const out = [];
  (function walk(node) {
    if (node !== root && node.segs[0] !== 'databases') return;
    // 규칙 함수 펼치기 (부르는 함수의 몸통까지 — 여러 겹)
    const expand = t0 => { let txt = t0; const seen = new Set();
      for (let k = 0; k < 6; k++) {
        let add = '';
        for (const m of txt.matchAll(/\b(\w+)\s*\(/g)) { if (seen.has(m[1])) continue; const b = findFn(node, m[1]); if (b != null) { seen.add(m[1]); add += '\n' + b; } }
        if (!add) break; txt += add;
      }
      return txt; };
    // allow 한 줄마다: 쓰기 허용인지, 그 조건에 칸 목록(keys().hasOnly)이 있는지
    //   한 줄이라도 목록 없이 쓰기를 허용하면(예: allow write: if isBoss()) 그 경로는 칸 제한 없음으로 봄
    const allows = [...node.body.matchAll(/allow\s+([\w\s,]+?)\s*(?::\s*if\s+([\s\S]*?))?;/g)].map(m => ({ ops: m[1].split(/[\s,]+/).filter(Boolean), cond: (m[2] || 'true').trim() }))
      .filter(a => a.cond !== 'false' && a.ops.some(o => /^(write|create|update)$/.test(o)));
    if (node.segs.length > 3) {
      let keys = new Set();
      for (const a of allows) {
        const t = expand(a.cond), full = lists(t, RE_FULL), aff = lists(t, RE_AFF);
        if (!full.length) { keys = null; break; }
        full.flat().concat(aff.flat()).forEach(k => keys.add(k));
      }
      out.push({ pat: node.segs.slice(3), line: node.line, writes: allows.length > 0, keys: allows.length ? keys : null });   // keys null = 칸 제한 없음
    }
    node.kids.forEach(walk);
  })(root);
  return out.filter(r => r.pat.length);
}

// 코드 경로 'days/*/recs/*' ↔ 규칙 ['days','{date}','recs','{id}']
function segMatch(rule, code) {
  if (/^\{.*\}$/.test(rule)) return true;
  if (!code.includes('*')) return rule === code;
  return new RegExp('^' + code.split('*').map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$').test(rule);
}
export function rulesFor(rules, p) {
  const segs = p.split('/');
  return rules.filter(r => {
    const rec = r.pat.length && /=\*\*\}$/.test(r.pat[r.pat.length - 1]);
    if (rec ? segs.length < r.pat.length : segs.length !== r.pat.length) return false;
    return r.pat.every((x, i) => (rec && i === r.pat.length - 1) || segMatch(x, segs[i]));
  });
}


// 한 번 저장(경로 · 칸 이름들)이 규칙에 막히는지 — 시험용 가짜 저장소가 씀
export function checkWrite(rules, p, data) {
  const w = rulesFor(rules, p).filter(r => r.writes);
  if (!w.length) return '규칙에 쓰기 허용 경로 없음: ' + p;
  if (w.some(r => r.keys === null) || !data || typeof data !== 'object') return null;
  const allow = new Set(w.flatMap(r => [...r.keys])), bad = Object.keys(data).filter(k => !allow.has(k));
  return bad.length ? '규칙 hasOnly 목록에 없는 칸 (' + p + '): ' + bad.join(', ') : null;
}
