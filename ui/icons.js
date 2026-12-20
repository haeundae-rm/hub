// hub/ui/icons.js — 이모지 → 선 아이콘 한 벌 (12/20 새 디자인 3단계: 허브 첫 화면 · 안쪽 화면 · 미화 등 같은 모양)
// 각 화면의 그리기 코드는 그대로 두고, 화면에 글자가 그려질 때마다 아는 이모지만 같은 크기 선 아이콘으로 바꿈
// 모르는 이모지 · 입력칸 · 선택 목록(option) 안 글자는 그대로. 뜻이 있는 것(완료 ✅ · 오류 ❌ · 경고 ⚠ · 긴급 🚨)은 색을 같이 줌
const P = {
  clean: '<path d="M4 20h16M6 20l2-8h8l2 8M12 12V3"/>', drop: '<path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z"/>',
  card: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>', cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  pen: '<path d="M4 20l1-5L15.5 4.5a2.1 2.1 0 013 3L8 18l-4 2zM13.5 6.5l4 4"/>', list: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h4"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>', key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l2 2M14 9l2 2"/>',
  site: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>', cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  print: '<path d="M7 9V3h10v6M7 17H4v-8h16v8h-3M7 14h10v7H7z"/>', down: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>', up: '<path d="M12 15V3M7 8l5-5 5 5M4 20h16"/>',
  sum: '<path d="M5 20V10M10 20V5M15 20v-7M20 20V8M3 20h18"/>', trend: '<path d="M3 17l6-6 4 4 7-8M15 7h5v5"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5a3 3 0 010 6M21 20c0-2.6-1.6-4.8-4-5.6"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>',
  bag: '<rect x="5" y="7" width="14" height="13" rx="2"/><path d="M9 7V5h6v2M9 11v5M15 11v5"/>', bot: '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 4v4M9.5 13h.01M14.5 13h.01M3 12v4M21 12v4"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/>',
  siren: '<path d="M7 18v-6a5 5 0 0110 0v6M5 21h14M12 3v1.5M4.5 6.5l1 1M19.5 6.5l-1 1"/>', warn: '<path d="M12 4l9 16H3zM12 10v4M12 17h.01"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>', tag: '<path d="M3 12V4h8l10 10-8 8zM7.5 7.5h.01"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z"/>',
  window: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 4v16M4 12h16"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  moon: '<path d="M20 14.5A8 8 0 119.5 4a6.5 6.5 0 0010.5 10.5z"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  doc: '<path d="M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5"/>', folder: '<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>', cone: '<rect x="3" y="7" width="18" height="6" rx="1"/><path d="M7 7l4 6M13 7l4 6M6 13v7M18 13v7"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>', save: '<path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6"/>',
  ok: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.2l2.4 2.4 4.6-5"/>', no: '<circle cx="12" cy="12" r="8.5"/><path d="M9 9l6 6M15 9l-6 6"/>',
  screen: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>', tool: '<path d="M15 4a5 5 0 00-4.6 6.9L4 17.3V20h2.7l6.4-6.4A5 5 0 0020 9l-3 1-2-2 1-3z"/>',
  mega: '<path d="M4 10v4h3l7 4V6L7 10H4zM17 9a4 4 0 010 6"/>', chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  image: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="M21 16l-5-5-8 8"/>',
  bell: '<path d="M4 18h16M6 18a6 6 0 0112 0M12 9V7M10 6h4"/>', flame: '<path d="M12 3s5 4.5 5 9.5a5 5 0 01-10 0c0-2.5 1.5-4 1.5-4S9 11 11 11c0-3 1-6 1-8z"/>',
  sync: '<path d="M20 11a8 8 0 00-14-4.5L4 9M4 4v5h5M4 13a8 8 0 0014 4.5l2-2.5M20 20v-5h-5"/>', pin: '<path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v8"/>',
  bed: '<path d="M3 18V7M3 13h18v5M21 18v-5a3 3 0 00-3-3h-7v3M7 11.5a1.5 1.5 0 100-.01"/>', receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3"/>',
  cloud: '<path d="M7 18a4 4 0 01-.5-8A6 6 0 0118 9a4.5 4.5 0 01-.5 9z"/>', box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"/>',
  link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
  basket: '<path d="M3 10h18l-2 10H5zM7 10l4-6M17 10l-4-6M9 14v3M12 14v3M15 14v3"/>',
  bowl: '<path d="M3 12h18a9 9 0 01-18 0zM8 8c0-2 2-2 2-4M13 8c0-2 2-2 2-4"/>'
};
// 색이 뜻인 것: 완료 초록 · 오류/긴급 빨강 · 경고 주황
const TONE = { ok: '#1E8E3E', no: '#B23A48', siren: '#B23A48', warn: '#B7791F' };
const EM = {
  '🧹': 'clean', '🧖': 'drop', '🧽': 'drop', '💧': 'drop', '💳': 'card', '📅': 'cal', '🗓': 'cal', '✏': 'pen', '✎': 'pen', '✍': 'pen', '📋': 'list',
  '🔒': 'lock', '🔑': 'key', '📱': 'site', '📲': 'site', '📷': 'cam', '🖨': 'print', '📥': 'down', '📤': 'up', '📊': 'sum', '📈': 'trend',
  '👥': 'people', '👫': 'people', '👩': 'person', '🧳': 'bag', '🤖': 'bot', '📞': 'phone', '🚨': 'siren', '⚠': 'warn', '🔍': 'search', '🏷': 'tag',
  '💡': 'bulb', '🪟': 'window', '🗑': 'trash', '🌙': 'moon', '☀': 'sun', '📄': 'doc', '📝': 'doc', '📑': 'doc', '📂': 'folder', '🗂': 'folder',
  '🗺': 'map', '🚧': 'cone', '🕘': 'clock', '💾': 'save', '✅': 'ok', '❌': 'no', '🖥': 'screen', '📺': 'screen', '🔧': 'tool', '📣': 'mega', '📢': 'mega',
  '💬': 'chat', '🖼': 'image', '🛎': 'bell', '🔔': 'bell', '🔥': 'flame', '🔄': 'sync', '🔁': 'sync', '📌': 'pin', '🛏': 'bed', '🧾': 'receipt',
  '☁': 'cloud', '↻': 'sync', '🧺': 'basket', '📦': 'box', '🔗': 'link', '🍚': 'bowl', '🍱': 'bowl'
};
const RE = new RegExp('(' + Object.keys(EM).sort((a, b) => b.length - a.length).join('|') + ')\\uFE0F?', 'g');
export const svg = (k, sz) => '<svg class="li li-' + k + '" viewBox="0 0 24 24" width="' + (sz || '1.15em') + '" height="' + (sz || '1.15em') + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (TONE[k] ? ' style="color:' + TONE[k] + '"' : '') + '>' + P[k] + '</svg>';
// 아이콘 옆에 원래 이모지를 눈에 안 보이게 남김 (복사 · 화면 읽기 · 글 찾기 그대로)
const one = e => svg(EM[e.replace(/\uFE0F/g, '')]) + '<span class="li-t">' + e + '</span>';
export const lineEmoji = html => String(html).replace(/>([^<]+)</g, (m, t) => '>' + t.replace(RE, one) + '<');
const SKIP = /^(SCRIPT|STYLE|TEXTAREA|OPTION|SELECT|TITLE|INPUT|CANVAS)$/;
const done = p => p.classList && p.classList.contains('li-t');
function fix(root) {
  if (!root || (root.nodeType === 1 && (SKIP.test(root.nodeName) || root.isContentEditable || root.closest && root.closest('[data-noli]')))) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), L = [];
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    RE.lastIndex = 0; const p = n.parentNode;
    if (RE.test(n.nodeValue) && p && !done(p) && !SKIP.test(p.nodeName) && !p.isContentEditable && !(p.closest && p.closest('[data-noli]'))) L.push(n);
  }
  L.forEach(n => {
    // 글자 한 덩이를 span 하나로 감쌈 (flex 칸 안에서 아이콘 · 글자가 따로 떨어져 줄이 갈리지 않게)
    const s = document.createElement('span'); s.className = 'li-s';
    s.innerHTML = n.nodeValue.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]).replace(RE, one);
    n.replaceWith(s);
  });
}
let on = false;
export function watch() {
  if (on || !document.body) return; on = true;
  const st = document.createElement('style'); st.textContent = '.li{vertical-align:-.18em;flex:none;display:inline-block}h1>.li-s,h2>.li-s,h3>.li-s,h4>.li-s{flex-shrink:0}span.li-s{font-size:inherit!important;font-weight:inherit!important;color:inherit!important;font-family:inherit!important;letter-spacing:inherit!important}.li-t{display:inline-block;width:0;height:1em;overflow:hidden;vertical-align:top;white-space:nowrap;opacity:0;margin:0;padding:0;border:0}'; document.head.appendChild(st);
  fix(document.body);
  new MutationObserver(ms => ms.forEach(m => {
    if (m.type === 'characterData') { if (m.target.parentNode) fix(m.target.parentNode); return; }
    m.addedNodes.forEach(n => { if (n.nodeType === 1) fix(n); else if (n.nodeType === 3 && n.parentNode) fix(n.parentNode); });
  })).observe(document.body, { childList: true, subtree: true, characterData: true });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
