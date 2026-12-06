// hub/misched/icons.js — 미화 · 사우나 · 캐셔 · 근무자 앱 선 아이콘 (12/6 소장님: 허브 첫 화면과 같은 한 벌)
// lineEmoji(html): 글자 사이(>…<)에 있는 아는 이모지만 같은 크기 선 아이콘으로 바꿈 (속성 · 모르는 이모지는 그대로)
const P = {
  clean: '<path d="M4 20h16M6 20l2-8h8l2 8M12 12V3"/>', drop: '<path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z"/>',
  card: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>', cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  pen: '<path d="M4 20l1-5L15.5 4.5a2.1 2.1 0 013 3L8 18l-4 2zM13.5 6.5l4 4"/>', list: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h4"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>', key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l2 2M14 9l2 2"/>',
  site: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>', cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  print: '<path d="M7 9V3h10v6M7 17H4v-8h16v8h-3M7 14h10v7H7z"/>', down: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>', sum: '<path d="M5 20V10M10 20V5M15 20v-7M20 20V8M3 20h18"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5a3 3 0 010 6M21 20c0-2.6-1.6-4.8-4-5.6"/>'
};
export const svg = (k, sz) => '<svg class="li" viewBox="0 0 24 24" width="' + (sz || '1.15em') + '" height="' + (sz || '1.15em') + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[k] || P.list) + '</svg>';
const EM = { '🧹': 'clean', '🧖': 'drop', '🧽': 'drop', '💳': 'card', '📅': 'cal', '🗓️': 'cal', '🗓': 'cal', '✏️': 'pen', '✏': 'pen', '📋': 'list', '🔒': 'lock', '🔑': 'key', '📱': 'site', '📲': 'site',
  '📷': 'cam', '🖨': 'print', '🖨️': 'print', '📥': 'down', '📊': 'sum', '👥': 'people' };
const RE = new RegExp('(' + Object.keys(EM).sort((a, b) => b.length - a.length).join('|') + ')\\uFE0F?', 'g');
export const lineEmoji = html => String(html).replace(/>([^<]+)</g, (m, t) => '>' + t.replace(RE, e => svg(EM[e] || EM[e.replace('️', '')])) + '<');
export const CSS = '.li{vertical-align:-.18em;flex:none}';
// watch(): 화면이 그려질 때마다(글자 노드) 아는 이모지를 선 아이콘으로 — 각 화면의 그리기 코드는 그대로 둠
function fix(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), L = [];
  for (let n = w.nextNode(); n; n = w.nextNode()) { RE.lastIndex = 0; if (RE.test(n.nodeValue) && !(n.parentNode && /^(SCRIPT|STYLE|TEXTAREA|OPTION|TITLE)$/.test(n.parentNode.nodeName))) L.push(n); }
  L.forEach(n => { const s = document.createElement('span'); s.innerHTML = n.nodeValue.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]).replace(RE, e => svg(EM[e] || EM[e.replace('️', '')])); n.replaceWith(...s.childNodes); });
}
export function watch() {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  fix(document.body);
  new MutationObserver(ms => { ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) fix(n); else if (n.nodeType === 3 && n.parentNode) fix(n.parentNode); })); }).observe(document.body, { childList: true, subtree: true });
}
