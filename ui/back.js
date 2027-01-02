/* ‹ 뒤로 한 가지 규칙 (2027-01-02 소장님 「전부 한 칸만 뒤로가기로」) — 허브와 허브에서 여는 모든 화면이 같이 씀
   ① 화면 왼쪽 위는 늘 「‹ 뒤로」, 누르면 바로 전 화면으로 한 칸. 휴대폰 뒤로 단추도 똑같이 한 칸
   ② 화면 위에 덮인 창(.vp · 확인 창 등)이 있으면 그 창만 닫힘
   ③ 정비보고서 · 습득물 · 인수인계의 따로 창(window.name *_window)과 다른 화면에 끼운 것(iframe)은 그대로 — 아무 일도 안 함
   방법: 창이 열릴 때마다 브라우저 기록을 한 칸 쌓음. 창을 단추로 닫으면 남는 칸(빈 칸)은 다음 뒤로 때 같이 건너뜀
   기록 도장 history.state: sid 화면 번호 · bk 그 위에 덮은 창 수 · ix 이 문서에서 몇째 칸 · tr 지나온 화면 [주소 #, 칸] · inn 허브 쪽에서 들어옴
   Back.up(주소) 한 칸 뒤로 · Back.swap(#) 기록 안 쌓고 옮김(날짜 넘기기) · Back.to(#) 지나온 화면이면 되돌아가고 아니면 swap · Back.first() 허브 첫 화면으로 한 번에 · Back.view(깊이, 올라가기) 주소가 안 바뀌는 안쪽 화면 */
(function () {
  if (window.Back) return;
  var H = history, off = /_window$/.test(window.name) || window.parent !== window;
  var views = [], cur = null, swapping = false, dropFn = null, t = 0;
  function fr(e) { try { return 1 + (e.querySelector('iframe').contentWindow.hubDepth() || 0); } catch (x) { return 1; } }   // 끼운 화면 안쪽 깊이
  // [덮인 창, 닫기 단추(앞에서부터), 깊이]
  var L = [['.uid-bg', '.bt button'], ['.pn-bg', '.pn-no'], ['#rmp', '[data-rmclose]', fr], ['#actp', '[data-actclose]', fr], ['#vp', '[data-vclose]'], ['#anp', '[data-an=close]'],
    ['#asp', '.vp-head .vp-x', function (e) { return Number(e.dataset.depth) || 1; }], ['#sb', '[data-sb=back]|[data-sb=close]', function (e) { return e.querySelector('[data-sb=back]') ? 2 : 1; }], ['#dz', '[data-dz=close]'],
    ['#pq', '[data-pq=x]'], ['.hkl-bg', '.hkl-no,.hkl-back'], ['.sa-pbg', '[data-sa=close]'], ['.mo-pbg', '[data-x]'], ['#mldlg', '[data-ml=close]'],
    ['.scrim', '[data-openx],[data-edx]:not(.scrim),[data-impx]:not(.scrim),button[data-x],button.sec'], ['#pv .pv', '#pvx'], ['#mpv', '[data-mp=x]'], ['.qrbig', ''], ['.mask', '[data-x],[data-a=x]'], ['#over', ''], ['.camv', '[data-c=done]'], ['#sheet.on', '[data-close],[data-pad-x]'], ['.wk-show', 'esc'], ['dialog#dlg[open]', '']];
  function seen(e) { return !e.hidden && e.getClientRects().length > 0; }
  function layers() {
    var a = [];
    L.forEach(function (x) { document.querySelectorAll(x[0]).forEach(function (e) { if (seen(e)) a.push({ e: e, x: x, n: x[2] ? x[2](e) : 1, z: Number(getComputedStyle(e).zIndex) || 0 }); }); });
    return a.sort(function (p, q) { return p.z - q.z; });
  }
  function depth() {
    var n = 0; layers().forEach(function (l) { n += l.n; });
    views.forEach(function (v) { n += v[0]() || 0; }); return n;
  }
  function stepIn() {   // 맨 위에 덮인 것 한 겹만 닫기 (그 창의 원래 단추를 누른 것과 같게 → 묻는 말 · 저장 확인 그대로)
    var a = layers(), l = a[a.length - 1], b = null, i;
    if (l) {
      if (l.x[1] === 'esc') { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return true; }
      var q = l.x[1].split('|'), root = l.e.id === 'pv' ? l.e : l.e.closest('#pv') || l.e;
      for (i = 0; i < q.length && !b; i++) if (q[i]) b = Array.prototype.find.call(root.querySelectorAll(q[i]), function (x) { return !x.disabled; });
      if (!b) b = Array.prototype.find.call(l.e.querySelectorAll('button'), function (x) { return !x.disabled && /^(취소|닫기|그만|아니|나중에|기록 보기|‹ 뒤로)/.test(x.textContent.trim()); });
      if (l.e.tagName === 'DIALOG') l.e.close(); else if (b) b.click(); else if (l.x[0] === '.qrbig') l.e.click();
      return true;
    }
    for (i = views.length - 1; i >= 0; i--) if (views[i][0]()) { views[i][1](); return true; }
    return false;
  }
  // ---------- 기록 도장
  var push0 = H.pushState.bind(H), rep0 = H.replaceState.bind(H), N = ['sid', 'bk', 'ix', 'tr', 'inn', 'hm', 'lv'];
  function sid() { return Math.random().toString(36).slice(2, 9); }
  function mine(o) { var r = {}; N.forEach(function (k) { r[k] = o[k]; }); return r; }
  function mix(s, m) { return Object.assign({}, s && typeof s === 'object' ? s : {}, m); }
  function baseIx(o) { return o.ix - o.bk; }
  function next() { return { sid: sid(), bk: 0, ix: cur.ix + 1, tr: cur.tr.concat([[cur.hash, baseIx(cur)]]).slice(-20), inn: cur.inn, hm: cur.hm, lv: cur.lv }; }
  function set(m) { cur = mine(m); cur.hash = location.hash; }
  function came() {   // 허브 쪽 화면에서 눌러 들어왔는지 (새 탭 · 주소로 바로 연 것은 아님)
    try { var n = performance.getEntriesByType('navigation')[0], u = new URL(document.referrer); if (H.length < 2 || (n && n.type === 'reload')) return false;
      return u.origin === location.origin && /\/hub\//.test(u.pathname) && u.pathname !== location.pathname; } catch (e) { return false; }
  }
  // 밝은 알약 「‹ 뒤로」: 공통 디자인(ui/base.css)을 안 쓰는 남색 띠 화면. PC 에서 .w3 는 ui/wide3.css 가 그림
  function css(p) { return p + ' .bkp.bkp{flex:none;display:inline-flex;align-items:center;min-height:36px;padding:2px 14px 3px 10px;border:1px solid #D5DDE8;border-radius:99px;background:#fff;color:#1D3A6E;font:700 14px/1 "Noto Sans KR","Malgun Gothic",sans-serif;text-decoration:none;white-space:nowrap;cursor:pointer;margin:0;width:auto;height:auto;min-width:0}' + p + ' .bkp.bkp[hidden]{display:none}'; }
  var st = document.createElement('style'); st.textContent = '@media screen{' + css('body:not(.w3)') + '}@media screen and (max-width:999px){' + css('.w3') + '}'; document.head.appendChild(st);
  var HUB = ''; try { HUB = new URL('../', document.currentScript.src).href; } catch (e) {}
  var isHub = !!HUB && new URL(HUB).pathname === location.pathname.replace(/index\.html$/, '');
  if (off) { window.Back = { off: true, inn: false, up: function (h) { location.href = h; }, swap: function (h) { location.replace(h); }, base: function (f) { f(); }, to: function (h) { location.replace(h); }, back: function () { return false; }, home: function () { return false; }, view: function () {}, sync: function () {} }; return; }
  if (H.state && H.state.sid) set(H.state); else { var m0 = { sid: sid(), bk: 0, ix: 0, tr: [], inn: came(), hm: null, lv: 1 }; if (m0.inn && !isHub) try { var o = JSON.parse(sessionStorage.getItem('bk_out')); m0.hm = o.d === null ? null : o.d + 1; m0.lv = o.lv + 1; } catch (e) {} rep0(mix(H.state, m0), ''); set(m0); }
  H.pushState = function (s, ti, u) {   // 다른 코드(찾기 · 전체 메뉴 · 출근부 판독)가 쌓는 칸
    var m = s && s.sid === cur.sid ? Object.assign(mine(cur), { ix: cur.ix + 1 }) : next();
    if (u === undefined || u === null) push0(mix(s, m), ti); else push0(mix(s, m), ti, u); set(m);
  };
  H.replaceState = function (s, ti, u) { var m = mine(cur); if (u === undefined || u === null) rep0(mix(s, m), ti); else rep0(mix(s, m), ti, u); set(m); };
  function moved() {
    var s = H.state, was = cur;
    if (!s || !s.sid) {   // 주소 # 가 바뀌어 새로 생긴 칸
      if (cur.hash === location.hash && !swapping) return;
      var m = swapping ? mine(cur) : next(); swapping = false; rep0(mix(s, m), ''); set(m); later(); return;
    }
    if (dropFn) { var f = dropFn; dropFn = null; set(s); f(); later(); return; }
    if (s.sid === was.sid && s.ix === was.ix) { cur.hash = location.hash; return; }
    set(s);
    if (cur.sid !== was.sid || cur.bk >= was.bk) { later(); return; }
    var n = depth();
    if (was.bk > n) { H.go(-(cur.bk + 1)); return; }   // 이미 닫은 창의 빈 칸이었음 → 한 칸 더 (누른 분에게는 한 칸)
    if (cur.bk < n) { stepIn(); later(); }
  }
  addEventListener('popstate', moved); addEventListener('hashchange', moved);
  function sync() { t = 0; try { deco(); } catch (e) {} var n = depth(); while (cur.bk < n) { var m = Object.assign(mine(cur), { bk: cur.bk + 1, ix: cur.ix + 1 }); push0(mix(H.state, m), ''); set(m); } }
  // ---------- 🏠 첫 화면으로 한 번에 (1/2 소장님): 두 칸 이상 들어온 화면에만 「‹ 뒤로」 옆에
  // 지금 칸에서 허브 첫 화면까지 몇 칸(d, 모르면 null) · 몇째 깊이(lv: 첫 화면 0). 다른 문서로 나갈 때 적어 두면 그 문서가 이어 셈
  function far() {
    if (!isHub) return { d: cur.hm === null || cur.hm === undefined ? null : cur.ix + cur.hm, lv: (cur.lv || 1) + cur.tr.length };
    if (!cur.hash) return { d: cur.bk, lv: 0 };
    for (var i = cur.tr.length - 1; i >= 0; i--) if (!cur.tr[i][0] || cur.tr[i][0] === '#') return { d: cur.ix - cur.tr[i][1], lv: cur.tr.length - i };
    return { d: null, lv: /\//.test(cur.hash) && /^#close/.test(cur.hash) ? 2 : 1 };
  }
  addEventListener('pagehide', function () { try { sessionStorage.setItem('bk_out', JSON.stringify(far())); } catch (e) {} });
  function first() {
    var n, g = 20; if (window.Back.before) window.Back.before();
    while ((n = depth()) > 0 && g--) { stepIn(); if (depth() >= n) return; }   // 묻는 창이 뜨면 거기서 멈춤 (적던 것 지키기)
    if (isHub) { if (window.Back.goHome) window.Back.goHome(); else swap('#'); return; }
    var d = cur.inn ? far().d : null; if (d === null) { location.replace(HUB); return; }
    var gone = false; addEventListener('pagehide', function () { gone = true; }, { once: true });
    H.go(-d); setTimeout(function () { if (!gone && document.visibilityState === 'visible') location.replace(HUB); }, 1500);
  }
  var HS = document.createElement('style'); HS.textContent = '.bk-home.bk-home{flex:none;display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;min-width:0;min-height:0;padding:0;margin:0;border:1px solid #D5DDE8;border-radius:99px;background:#fff;color:#1D3A6E;cursor:pointer;box-shadow:none}.bk-home.bk-home[hidden]{display:none}@media print{.bk-home.bk-home{display:none}}'; document.head.appendChild(HS);
  function house(b, on) {
    var h = b.nextElementSibling; if (!h || !h.classList.contains('bk-home')) {
      if (!on) return; h = document.createElement('button'); h.type = 'button'; h.className = 'bk-home'; h.title = '첫 화면으로'; h.setAttribute('aria-label', '첫 화면으로'); h.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11.2 12 4.5l8 6.7"/><path d="M6.3 9.6V19h11.4V9.6"/><path d="M10 19v-5h4v5"/></svg>';
      b.insertAdjacentElement('afterend', h); var o = getComputedStyle(b).order; if (o !== '0') h.style.order = o;
    }
    if (h.hidden === on) h.hidden = !on;
  }
  function deco() {
    var a = layers(), lv = far().lv, in1 = 0; views.forEach(function (v) { in1 += v[0]() || 0; });
    document.querySelectorAll('a.back,a[data-back]:not(.muted),button.back,.hm-back[data-cback],.lnk[data-go=hub]').forEach(function (b) {
      house(b, !b.hidden && (cur.inn || isHub ? lv + in1 > 1 : lv + in1 > 1 || /#./.test(b.getAttribute('href') || ''))); });
    var under = lv + in1; a.forEach(function (l) {
      under += l.n; var b = Array.prototype.find.call(l.e.querySelectorAll('button'), function (x) { return /^‹ 뒤로/.test(x.textContent.trim()) || /\b(sb|dz)-x\b/.test(x.className); });
      if (b && !b.classList.contains('hm-back')) house(b, under > 1); });
  }
  function later() { if (!t) t = setTimeout(sync, 0); }
  // ---------- 밖에서 쓰는 것
  function leave(href) {   // 이 문서를 나가 바로 전 화면으로. 전 화면이 없으면(바로 연 것) 정해 둔 윗 화면으로
    if (!cur.inn) { location.replace(href); return; }
    var gone = false; addEventListener('pagehide', function () { gone = true; }, { once: true });
    H.go(-(cur.ix + 1)); setTimeout(function () { if (!gone && document.visibilityState === 'visible') location.replace(href); }, 1500);
  }
  function back() { var p = cur.tr[cur.tr.length - 1]; if (!p) return false; H.go(p[1] - cur.ix); return true; }
  // 닫은 창의 빈 칸이 남아 있으면 그 칸부터 버리고 (안 그러면 밑에 옛 주소가 남아 뒤로 때 옛 화면이 나옴)
  function base(f) { if (!cur.bk || depth()) { f(); return; } dropFn = f; H.go(-cur.bk); }
  function swap(h) { if (location.hash === h || (h === '#' && !location.hash)) return; base(function () { swapping = true; location.replace(h); }); }
  window.Back = {
    get inn() { return cur.inn; },
    up: function (href) { if (stepIn()) return; if (back()) return; if (href.charAt(0) === '#') swap(href); else leave(href); },
    back: back, swap: swap, base: base, first: first,
    to: function (h) { var k = h === '#' ? '' : h; for (var i = cur.tr.length - 1; i >= 0; i--) if (cur.tr[i][0] === k || (!k && cur.tr[i][0] === '#')) { H.go(cur.tr[i][1] - cur.ix); return; } swap(h); },
    home: function () { for (var i = cur.tr.length - 1; i >= 0; i--) if (!cur.tr[i][0]) { H.go(cur.tr[i][1] - cur.ix); return true; } return false; },
    view: function (d, up) { views.push([d, up]); later(); }, sync: later
  };
  // ---------- 누르기 · 창이 열리고 닫히는 것 지켜보기
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.bk-home')) { e.preventDefault(); e.stopPropagation(); first(); return; }
    var x = e.target.closest && e.target.closest('.sb-x');   // 직원 명단: 고치기 화면이면 명단으로 한 칸
    if (x && e.isTrusted && document.querySelector('#sb [data-sb=back]')) { e.preventDefault(); e.stopPropagation(); stepIn(); }
  }, true);
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.back,a[data-back]');
    if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); window.Back.up(a.getAttribute('href') || '../');
  });
  function start() {
    document.querySelectorAll('[data-backinn]').forEach(function (a) { a.hidden = !cur.inn; });   // 근무자 앱처럼 평소엔 허브를 안 쓰는 화면: 허브에서 왔을 때만 보임
    new MutationObserver(later).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'open', 'data-depth'] }); later();
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
