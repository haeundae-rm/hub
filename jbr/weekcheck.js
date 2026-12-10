// hub/jbr/weekcheck.js — 📊 주간회의 보고 「글 점검」 · 「Claude 검수용 글」 (2026-12-06 소장님 선택: 앱 글 점검 + Claude 검수 복사)
//   ① 점검(앱 안, 인터넷 · 비용 없음): 자주 틀리는 맞춤법 · 기호 통일 · 주차/달 글자 · 같은 줄 두 번 · 빈 항목 · 결과 안 고른 항목 · 긴 줄 · 요약 빈칸
//      고칠 수 있는 것은 「고치기」 / 「모두 고치기」 (숫자 · 날짜 · 고유 이름은 안 건드림)
//   ② Claude 검수용 글: 줄마다 #표시(#c.hk.1.t 처럼)를 붙여 복사 → Claude 에 붙여 넣으면 같은 #표시로 고친 줄을 돌려줌
//      → 「검수 결과 붙여 넣기」 칸에 넣으면 #표시가 같은 줄만 바뀜 (바뀔 줄을 먼저 보여 주고 「반영」)

// 자주 틀리는 말 → 바른 말 (확실한 것만. 띄어쓰기 · 문체는 Claude 검수에 맡김)
export const SPELL = [
  [/몇\s?일(?=[^\d])/g, '며칠'], [/되요/g, '돼요'], [/됬/g, '됐'], [/할께/g, '할게'], [/(?<![가-힣])않되(?=[요서면어])/g, '안 돼'], [/뵈요/g, '봬요'],
  [/금새/g, '금세'], [/일일히/g, '일일이'], [/틈틈히/g, '틈틈이'], [/깨끗히/g, '깨끗이'], [/곰곰히/g, '곰곰이'], [/꼼꼼이/g, '꼼꼼히'], [/솔직이/g, '솔직히'],
  [/오랫만/g, '오랜만'], [/역활/g, '역할'], [/희안/g, '희한'], [/설겆이/g, '설거지'], [/웬지/g, '왠지'], [/왠만/g, '웬만'], [/어떻해/g, '어떡해'],
  [/내노라/g, '내로라'], [/셋팅/g, '세팅'], [/메뉴얼/g, '매뉴얼'], [/리모콘/g, '리모컨'], [/악세사리/g, '액세서리'], [/워크샵/g, '워크숍'], [/화이팅/g, '파이팅'],
  [/인스팩션/g, '인스펙션'], [/인스펙숀/g, '인스펙션'], [/스케쥴/g, '스케줄'], [/캐비넷/g, '캐비닛'], [/렌탈/g, '렌털'],
  [/곰팡위/g, '곰팡이'], [/얼룩제거/g, '얼룩 제거'], [/먼지제거/g, '먼지 제거'], [/물때제거/g, '물때 제거'], [/백화제거/g, '백화 제거'],
  [/정리 정돈/g, '정리정돈'], [/모니터링강화/g, '모니터링 강화'], [/결제(?=\s?(올림|받|요청|라인))/g, '결재']
];
// 기호 통일 (보고서 안에서 한 가지 모양으로)
export const SYM = [
  [/[ㆍ•∙・]/g, '·', '가운뎃점은 · 하나로'], [/[∼〜～]/g, '~', '물결표는 ~ 하나로'], [/ {2,}/g, ' ', '빈칸 두 개 → 한 개'],
  [/\s+([,)])/g, '$1', '쉼표 · 닫는 괄호 앞 빈칸 빼기'], [/\(\s+/g, '(', '여는 괄호 뒤 빈칸 빼기'], [/[.。]\s*$/g, '', '목록 줄 끝 마침표 빼기 (보고서 줄은 마침표 없이 통일)']
];
const PART_NM = { hk: '하우스키핑', rm: '룸메이드', pa: '미화', sn: '사우나' };
const WH_NM = { c: '금주', n: '차주' };

// 보고서의 모든 글 줄 → [{ key, where, text }]  (key = 되돌려 넣을 자리)
export function lines(doc) {
  const out = [], add = (key, where, text) => { if (text != null && String(text).trim()) out.push({ key, where, text: String(text) }); };
  ['cur', 'next'].forEach(w => Object.keys(PART_NM).forEach(k => ((doc[w] || {})[k] || []).forEach((x, i) => {
    const wk = w === 'cur' ? 'c' : 'n', base = wk + '.' + k + '.' + i, at = PART_NM[k] + ' ' + WH_NM[wk] + ' ' + (i + 1) + '번';
    add(base + '.t', at + ' 제목', x.t); (x.sub || []).forEach((s, j) => add(base + '.s' + j, at + ' 세부 ' + (j + 1), s)); add(base + '.m', at + ' 메모', x.memo);
  })));
  add('note', '정비 실적 아래 한 줄', doc.note);
  ['good', 'risk', 'next'].forEach(k => (((doc.sum || {})[k]) || []).forEach((x, i) => { if (!x) return; const nm = { good: '핵심 성과', risk: '이슈 · 리스크', next: '차주 중점' }[k] + ' ' + (i + 1);
    add('sum.' + k + '.' + i + '.t', nm + ' 제목', x.t); add('sum.' + k + '.' + i + '.s', nm + ' 설명', x.s); }));
  (doc.photos || []).forEach((s, i) => { add('ph.' + i + '.t', '사진 ' + (i + 1) + '장 제목', s.title); (s.items || []).forEach((p, j) => add('ph.' + i + '.' + j + '.c', '사진 ' + (i + 1) + '장 ' + (j + 1) + '번 글', p.cap)); });
  return out;
}
// key 자리에 글 넣기 (없는 자리면 false)
export function put(doc, key, v) {
  const p = key.split('.');
  if (p[0] === 'c' || p[0] === 'n') {
    const x = ((doc[p[0] === 'c' ? 'cur' : 'next'] || {})[p[1]] || [])[+p[2]]; if (!x) return false;
    if (p[3] === 't') x.t = v; else if (p[3] === 'm') x.memo = v; else if (/^s\d+$/.test(p[3])) { const j = +p[3].slice(1); if (!x.sub || j >= x.sub.length) return false; x.sub[j] = v; } else return false;
    return true;
  }
  if (key === 'note') { doc.note = v; return true; }
  if (p[0] === 'sum') { const x = ((doc.sum || {})[p[1]] || [])[+p[2]]; if (!x || !(p[3] in { t: 1, s: 1 })) return false; x[p[3]] = v; return true; }
  if (p[0] === 'ph') { const s = (doc.photos || [])[+p[1]]; if (!s) return false; if (p[2] === 't') { s.title = v; return true; } const it = (s.items || [])[+p[2]]; if (!it || p[3] !== 'c') return false; it.cap = v; return true; }
  return false;
}
const get = (doc, key) => { const L = lines(doc).find(x => x.key === key); return L ? L.text : null; };

// ① 점검 → [{ key, where, kind, text, fix (고친 글, 없으면 고칠 수 없음 — 안내만), why }]
export function check(doc, o) {   // o = { wkCur: '12월 1주차', wkNext: '12월 2주차', moCur: 12, moNext: 12 }
  const out = [], L = lines(doc);
  L.forEach(({ key, where, text }) => {
    const isList = /^[cn]\./.test(key) && !/\.m$/.test(key);
    let t = text; const why = [];
    SPELL.forEach(([re, to]) => { const n = t.replace(re, to); if (n !== t) { why.push('맞춤법 「' + (text.match(re) || [''])[0] + '」 → 「' + to + '」'); t = n; } });
    SYM.forEach(([re, to, w]) => { if (!isList && /마침표/.test(w)) return; const n = t.replace(re, to); if (n !== t) { why.push(w); t = n; } });
    t = t.trim();
    // 주차 · 달 글자: 금주 칸은 금주 주차, 차주 칸은 차주 주차
    if (/^[cn]\./.test(key) && o) {
      const want = key[0] === 'c' ? o.wkCur : o.wkNext, wm = key[0] === 'c' ? o.moCur : o.moNext;
      const m = t.match(/\d{1,2}월\s?\d주차/); if (m && m[0].replace(/\s/g, '') !== want.replace(/\s/g, '')) { why.push((key[0] === 'c' ? '금주' : '차주') + '는 ' + want + ' (지금 「' + m[0] + '」)'); t = t.replace(m[0], want); }
      const mm = t.match(/\((\d{1,2})월\)/); if (mm && +mm[1] !== wm) { why.push('(' + mm[1] + '월) → (' + wm + '월)'); t = t.replace(mm[0], '(' + wm + '월)'); }
    }
    if (t !== text) out.push({ key, where, kind: '고침', text, fix: t, why: why.join(' · ') });
    // 괄호 짝
    const op = (text.match(/\(/g) || []).length, cl = (text.match(/\)/g) || []).length;
    if (op !== cl) out.push({ key, where, kind: '확인', text, why: '괄호 ( ) 짝이 안 맞아요' });
    if (isList && text.length > 62) out.push({ key, where, kind: '확인', text, why: '줄이 길어요 (' + text.length + '자) — 보고서에서 두 줄로 넘어가요. 나눠 적으면 읽기 쉬워요' });
  });
  // 같은 파트 · 같은 칸 안에서 같은 줄 두 번
  ['cur', 'next'].forEach(w => Object.keys(PART_NM).forEach(k => { const seen = {}; ((doc[w] || {})[k] || []).forEach((x, i) => [x.t].concat(x.sub || []).forEach((s, j) => {
    const n = String(s || '').replace(/\s/g, ''); if (!n) return; if (seen[n]) out.push({ key: (w === 'cur' ? 'c' : 'n') + '.' + k + '.' + i + (j ? '.s' + (j - 1) : '.t'), where: PART_NM[k] + ' ' + (w === 'cur' ? '금주' : '차주') + ' ' + (i + 1) + '번', kind: '확인', text: s, why: '같은 줄이 ' + seen[n] + '에도 있어요' }); else seen[n] = (i + 1) + '번 항목'; })); }));
  // 빈 항목 · 결과 안 고른 금주 항목
  Object.keys(PART_NM).forEach(k => {
    ((doc.cur || {})[k] || []).forEach((x, i) => { if (!x.t && !(x.sub || []).length) out.push({ key: 'c.' + k + '.' + i + '.t', where: PART_NM[k] + ' 금주 ' + (i + 1) + '번', kind: '확인', text: '', why: '빈 항목이에요 — 지우거나 내용을 적어 주세요' });
      });
    const no = ((doc.cur || {})[k] || []).map((x, i) => (x.t || (x.sub || []).length) && !x.st ? i + 1 : 0).filter(Boolean);
    if (no.length) out.push({ key: '', where: PART_NM[k] + ' 금주', kind: '확인', text: '', why: no.map(n => n + '번').join(' · ') + ' 항목의 결과(완료 · 차주 계속 · 일부 · 빼기)를 아직 안 골랐어요' });
    ((doc.next || {})[k] || []).forEach((x, i) => { if (!x.t && !(x.sub || []).length) out.push({ key: 'n.' + k + '.' + i + '.t', where: PART_NM[k] + ' 차주 ' + (i + 1) + '번', kind: '확인', text: '', why: '빈 항목이에요 — 지우거나 내용을 적어 주세요' }); });
    if (!((doc.next || {})[k] || []).length) out.push({ key: '', where: PART_NM[k] + ' 차주', kind: '확인', text: '', why: '차주 할 일이 비어 있어요' });
  });
  if (!(doc.sum || {}).off) ['good', 'risk', 'next'].forEach(k => { const n = (((doc.sum || {})[k]) || []).filter(x => x && x.t).length; if (n < 3) out.push({ key: '', where: '핵심 요약 · ' + { good: '핵심 성과', risk: '이슈 · 리스크', next: '차주 중점' }[k], kind: '확인', text: '', why: '3개 중 ' + n + '개만 적혀 있어요' }); });
  return out;
}
export function fixAll(doc, list) { let n = 0; list.forEach(x => { if (x.fix != null && get(doc, x.key) === x.text && put(doc, x.key, x.fix)) n++; }); return n; }

// ② Claude 검수용 글
export function forClaude(doc, title) {
  const L = lines(doc);
  return '아래는 호텔 객실관리 「' + title + '」 주간회의 보고 글이에요. 검수해 주세요.\n' +
    '- 맞춤법 · 띄어쓰기 · 어색한 말 · 앞뒤 문맥 · 같은 뜻 다른 말(용어) 통일을 봐 주세요.\n' +
    '- 숫자 · 날짜 · 층 · 호실 · 사람 이름 · 장소 이름은 바꾸지 마세요. 내용을 새로 지어내지 마세요.\n' +
    '- 보고서 목록 줄은 짧은 명사형으로(「~함」「~했습니다」 대신 「~ 제거」「~ 점검」), 줄 끝 마침표 없이.\n' +
    '- 답은 고친 줄만, 맨 앞 #표시를 그대로 붙여 한 줄에 하나씩 「#표시 고친 글」 모양으로 주세요. 안 고친 줄은 빼고, 맨 끝에 무엇을 왜 고쳤는지 짧게 적어 주세요.\n\n' +
    L.map(x => '#' + x.key + ' ' + x.text.replace(/\n/g, ' ')).join('\n');
}
// Claude 답 → 바뀔 줄 [{ key, where, from, to }]
export function parseBack(doc, txt) {
  const L = lines(doc), by = Object.fromEntries(L.map(x => [x.key, x])), out = [];
  String(txt || '').split('\n').forEach(s => { const m = s.trim().replace(/^[-*•]\s*/, '').replace(/^`|`$/g, '').match(/^\[?#([a-z][\w.]*)\]?\s*[:：]?\s+(.+)$/); if (!m) return;
    const x = by[m[1]], to = m[2].trim(); if (!x || !to || to === x.text) return; out.push({ key: m[1], where: x.where, from: x.text, to }); });
  return out;
}

// ③ ✨ 문장 다듬기 (12/10 소장님 「수정까지 해 줘」): 앱 AI(Gemini)가 문맥 · 어색한 말 · 띄어쓰기를 고친 줄만 돌려줌 → 줄마다 전/후 보고 체크한 것만 반영
//   지킬 것: 숫자 · 날짜 · 층 · 호실 · 이름 그대로(숫자가 달라지면 그 줄은 버림), 내용 지어내지 않기, 「·」 대신 「,」(또는 「및」) — 소장님 문서 규칙
export function polishPrompt(doc, title) {
  const L = lines(doc);
  return '호텔 객실관리 「' + title + '」 주간회의 보고서 글을 다듬어 주세요. 읽는 사람은 총지배인입니다.\n' +
    '규칙:\n' +
    '- 맞춤법, 띄어쓰기, 어색한 말, 앞뒤 문맥, 같은 뜻 다른 말(용어) 통일을 고치기\n' +
    '- 보고서체: 목록 줄(#c. #n. 으로 시작)은 짧은 개조식 명사형(「~ 점검」「~ 제거」「~ 완료」), 설명 · 메모 줄은 「~함」「~임」 체. 「~했습니다」「~해요」 같은 말투는 쓰지 않기\n' +
    '- 가운뎃점 「·」은 쓰지 말고 「,」 또는 「및」으로 바꾸기\n' +
    '- 숫자, 날짜, 층, 호실, 사람 이름, 장소 이름, 제품 이름은 그대로. 내용을 새로 지어내거나 빼지 않기\n' +
    '- 줄 끝 마침표 없이. 고칠 필요 없는 줄은 답에 넣지 않기\n' +
    'JSON 하나만 답하세요: {"fix":[{"k":"#표시(# 빼고)","t":"고친 글","why":"무엇을 왜 (15자 안쪽)"}]}\n\n' +
    L.map(x => '#' + x.key + ' ' + x.text.replace(/\n/g, ' ')).join('\n');
}
const nums = t => (String(t).match(/\d+/g) || []).join(',');
// AI 답 → 바뀔 줄 [{ key, where, from, to, why }] (숫자가 달라진 줄 · 없는 자리 · 같은 글은 뺌)
export function polishParse(doc, j) {
  const by = Object.fromEntries(lines(doc).map(x => [x.key, x])), out = [], seen = {};
  ((j && Array.isArray(j.fix)) ? j.fix : []).forEach(f => {
    const k = String((f && f.k) || '').replace(/^#/, '').trim(), x = by[k], to = String((f && f.t) || '').replace(/\s+/g, ' ').trim();
    if (!x || !to || seen[k] || to === x.text.trim() || nums(to) !== nums(x.text)) return;
    seen[k] = 1; out.push({ key: k, where: x.where, from: x.text, to, why: String((f && f.why) || '').slice(0, 40) });
  });
  return out;
}
