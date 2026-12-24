// ❄ 첫 화면 「TODAY」 남색 판 날씨 그림 (2026-12-24, 소장님 시안 1~4)
//   (12~2월은 비 오는 날 · 맑은 밤 빼고 눈)
//   그날 날씨(weather.js 가 보내는 'wx' 소식)에 따라: 눈 → 눈송이 / 비 · 뇌우 → 빗줄기 / 맑음 · 구름 조금 → 낮엔 햇빛, 밤엔 별 + 초승달 / 흐림 · 안개 → 그림 없음
//   숫자가 있는 왼쪽은 옅게(mask). 초당 30장만 그리고 다른 창을 보는 동안 · 판이 화면에 없을 때는 멈춤. 움직임 줄이기 설정이면 한 장만.
//   미리 보기: 주소 끝에 ?fx=snow (rain · sun · night · off)
export function fxMode(j) {
  const c = j && j.current; if (!c) return '';
  const w = +c.weather_code, day = c.is_day !== 0;
  if ((w >= 71 && w <= 77) || w === 85 || w === 86) return 'snow';
  if ((w >= 51 && w <= 67) || (w >= 80 && w <= 82) || w >= 95) return 'rain';
  // 12/24 소장님: 12~2월은 맑은 날에도 눈 (낮 · 흐린 날 → 눈, 맑은 밤은 별 그대로)
  const mo = new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1, winter = mo === 12 || mo <= 2;
  if (w <= 2) return day ? (winter ? 'snow' : 'sun') : 'night';
  return winter ? 'snow' : '';
}
const Q = (location.search.match(/[?&]fx=(\w+)/) || [])[1] || '';
const CSS = '.hb7-hero .fx{position:absolute;inset:0;pointer-events:none;z-index:0;-webkit-mask-image:linear-gradient(90deg,rgba(0,0,0,.18) 0%,rgba(0,0,0,.35) 30%,#000 55%);mask-image:linear-gradient(90deg,rgba(0,0,0,.18) 0%,rgba(0,0,0,.35) 30%,#000 55%)}' +
  '.hb7-hero .fx canvas{width:100%;height:100%;display:block}.hb7-hero>.hb7-ring{z-index:1}';
let M = '', box = null, cv = null, g = null, W = 0, H = 0, P = [], t = 0, last = 0, raf = 0, moon = null, ro = null;
const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const dpr = () => Math.min(2, window.devicePixelRatio || 1);
function seed() {
  const R = Math.random, N = M === 'snow' ? 70 : M === 'rain' ? 90 : M === 'night' ? 75 : 0; P = [];
  for (let i = 0; i < N; i++) P.push({ x: R() * W, y: R() * H, r: M === 'snow' ? 0.8 + R() * R() * 2.6 : R() * 1.3 + .3, v: M === 'snow' ? .25 + R() * .45 : 7 + R() * 5, s: R() * 6.28, a: .35 + R() * .55 });
}
function fit() { const h = box && box.parentNode; if (!h) return; const w0 = W; W = h.clientWidth; H = h.clientHeight; const d = dpr(); cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); if (!w0 || !P.length) seed(); if (still) frame(); }
function frame() {
  g.clearRect(0, 0, W, H); t++;
  if (M === 'sun') {
    const cx = W * .78, cy = -H * .25, gr = g.createRadialGradient(cx, cy, 0, cx, cy, H * 1.3);
    gr.addColorStop(0, 'rgba(255,214,140,.30)'); gr.addColorStop(.45, 'rgba(232,199,122,.09)'); gr.addColorStop(1, 'rgba(232,199,122,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.save(); g.translate(cx, cy); g.rotate(t * .0015);
    for (let i = 0; i < 7; i++) { g.rotate(Math.PI * 2 / 7); const l = g.createLinearGradient(0, 0, 0, H * 1.5); l.addColorStop(0, 'rgba(255,230,170,.075)'); l.addColorStop(1, 'rgba(255,230,170,0)'); g.fillStyle = l; g.beginPath(); g.moveTo(0, 0); g.lineTo(-26, H * 1.5); g.lineTo(26, H * 1.5); g.fill(); }
    g.restore(); return;
  }
  if (M === 'night') {
    // 12/24 소장님 「별빛 더 아름답게」: 별마다 은은한 빛 번짐 + 밝은 별 몇 개는 십자 반짝임 + 가끔(약 25초) 별똥별
    const sky = g.createLinearGradient(W * .45, 0, W, H); sky.addColorStop(0, 'rgba(120,150,220,0)'); sky.addColorStop(.6, 'rgba(120,150,220,.07)'); sky.addColorStop(1, 'rgba(120,150,220,0)'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    P.forEach((p, i) => {
      const tw = .5 + .5 * Math.sin(p.s + t * (.03 + (i % 5) * .012)), a = p.a * (.35 + .65 * tw), x = p.x, y = p.y * .85, big = i < 7;
      const rr = (big ? 5.5 : 2.6) * (p.r + .4), gl = g.createRadialGradient(x, y, 0, x, y, rr);
      gl.addColorStop(0, 'rgba(255,250,235,' + a.toFixed(2) + ')'); gl.addColorStop(.25, 'rgba(220,230,255,' + (a * .35).toFixed(2) + ')'); gl.addColorStop(1, 'rgba(220,230,255,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
      if (big) { const L = (6 + p.r * 4) * (.6 + .4 * tw); g.strokeStyle = 'rgba(255,248,225,' + (a * .55).toFixed(2) + ')'; g.lineWidth = .7; g.beginPath(); g.moveTo(x - L, y); g.lineTo(x + L, y); g.moveTo(x, y - L); g.lineTo(x, y + L); g.stroke(); }
    });
    const sp = t % 750; if (sp < 26) { const k = sp / 26, sx = W * (.5 + .25 * ((t / 750 | 0) % 3) / 2) + k * 150, sy = H * .08 + k * 60, a = Math.sin(k * Math.PI) * .8, ln = g.createLinearGradient(sx, sy, sx - 60, sy - 24);
      ln.addColorStop(0, 'rgba(255,250,235,' + a.toFixed(2) + ')'); ln.addColorStop(1, 'rgba(255,250,235,0)'); g.strokeStyle = ln; g.lineWidth = 1.2; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx - 60, sy - 24); g.stroke(); }
    const mx = W * .6, my = H * .26, gl = g.createRadialGradient(mx, my, 0, mx, my, 60); gl.addColorStop(0, 'rgba(240,222,170,.16)'); gl.addColorStop(1, 'rgba(240,222,170,0)'); g.fillStyle = gl; g.fillRect(mx - 60, my - 60, 120, 120);
    if (!moon) { moon = document.createElement('canvas'); moon.width = moon.height = 64; const q = moon.getContext('2d'); q.fillStyle = 'rgba(244,226,176,.92)'; q.beginPath(); q.arc(32, 32, 28, 0, 7); q.fill(); q.globalCompositeOperation = 'destination-out'; q.beginPath(); q.arc(44, 24, 25, 0, 7); q.fill(); }
    g.drawImage(moon, mx - 16, my - 16, 32, 32); return;
  }
  const R = Math.random;
  P.forEach(p => {
    if (M === 'snow') {
      p.y += p.v; p.x += Math.sin(p.s + t * .02) * .35 + .12; if (p.y > H + 4) { p.y = -4; p.x = R() * W; } if (p.x > W + 4) p.x = -4;
      const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2); gr.addColorStop(0, 'rgba(255,255,255,' + p.a + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.r * 2, 0, 7); g.fill();
    } else {
      p.y += p.v; p.x -= p.v * .18; if (p.y > H) { p.y = -20; p.x = R() * (W + 60); }
      g.strokeStyle = 'rgba(190,210,240,' + (p.a * .45).toFixed(2) + ')'; g.lineWidth = .9; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + 3, p.y - 16); g.stroke();
    }
  });
  if (M === 'snow') { const l = g.createLinearGradient(0, H - 26, 0, H); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(255,255,255,.07)'); g.fillStyle = l; g.fillRect(0, H - 26, W, 26); }
}
// 🎅 12/24~25 (한국 날짜)만: 약 40초마다 썰매 실루엣이 판 위쪽을 살짝 곡선으로 지나감 (금빛 반짝이 꼬리). 미리 보기 ?fx=…&santa=1
const XMAS = (() => { const d = new Date(Date.now() + 9 * 36e5); return (d.getUTCMonth() === 11 && (d.getUTCDate() === 24 || d.getUTCDate() === 25)) || /[?&]santa=1/.test(location.search); })();
// 🛷 썰매 실루엣 (오른쪽으로 날아감) — 원점 = 썰매 왼쪽 아래, 폭 약 210, 높이 약 60, ph = 달리는 박자(0~1)
function drawSled(g, ph, col) {
  g.fillStyle = col; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
  const L = (pts, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
  const Q = (a, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(a[2], a[3], a[4], a[5]); g.stroke(); };
  // 썰매 날: 뒤에서 앞으로, 앞은 위로 둥글게 말림
  g.lineWidth = 1.8; g.beginPath(); g.moveTo(-2, 50); g.lineTo(52, 50); g.quadraticCurveTo(66, 50, 64, 40); g.quadraticCurveTo(62, 34, 57, 37); g.stroke();
  L([10, 50, 12, 44], 1.6); L([44, 50, 42, 44], 1.6);
  // 썰매 몸통: 뒤가 높고 앞이 낮은 곡선
  g.beginPath(); g.moveTo(2, 44); g.quadraticCurveTo(-2, 22, 8, 20); g.lineTo(14, 24); g.quadraticCurveTo(30, 34, 50, 32); g.quadraticCurveTo(58, 31, 58, 36); g.quadraticCurveTo(56, 44, 46, 44); g.closePath(); g.fill();
  // 선물 자루 (뒤)
  g.beginPath(); g.moveTo(4, 22); g.quadraticCurveTo(0, 10, 9, 8); g.quadraticCurveTo(16, 8, 17, 15); g.quadraticCurveTo(17, 21, 13, 24); g.closePath(); g.fill();
  L([8, 8, 6, 4], 1.4);
  // 산타: 몸 · 머리 · 모자(뒤로 늘어진 끝 + 방울) · 고삐 쥔 팔
  g.beginPath(); g.ellipse(31, 26, 7.5, 8.5, -.2, 0, 7); g.fill();
  g.beginPath(); g.arc(34, 14, 4.6, 0, 7); g.fill();
  g.beginPath(); g.moveTo(29.5, 12); g.quadraticCurveTo(33, 3, 40, 6); g.quadraticCurveTo(36, 8, 38.5, 12); g.closePath(); g.fill();
  g.beginPath(); g.arc(41, 7, 1.8, 0, 7); g.fill();
  Q([34, 22, 42, 24, 47, 22], 2.4);
  // 고삐: 산타 손 → 순록들 (살짝 처짐)
  Q([47, 22, 70, 30, 96, 22], .7); Q([96, 22, 120, 28, 146, 20], .7);
  // 순록 (앞 둘이 박자를 엇갈려 달림)
  const deer = (x, y, p) => {
    const s = Math.sin(p * Math.PI * 2), c = Math.cos(p * Math.PI * 2);
    g.save(); g.translate(x, y + s * 1.5); g.rotate(-.08 + s * .04);
    g.beginPath(); g.ellipse(0, 0, 13, 5.6, -.05, 0, 7); g.fill();                  // 몸
    g.beginPath(); g.moveTo(9, -3); g.quadraticCurveTo(14, -12, 18, -15); g.lineTo(21, -12); g.quadraticCurveTo(16, -6, 13, 2); g.closePath(); g.fill();   // 목
    g.beginPath(); g.ellipse(21, -14.5, 5, 2.6, .35, 0, 7); g.fill();               // 머리
    L([24.5, -13, 26.5, -12.2], 1.6);                                                // 코끝
    L([18, -16, 16, -23], 1); L([16.6, -20.5, 13, -22.5], .9); L([16, -23, 18.5, -26.5], .9); L([16, -23, 13.5, -26], .8);   // 뿔
    L([19.5, -16.5, 19, -24], 1); L([19.2, -21.5, 22.5, -23.5], .9); L([19, -24, 21.5, -27.5], .8);
    L([-12, -2, -16, -5], 1.6);                                                      // 꼬리
    // 다리: 앞다리 앞으로 · 뒷다리 뒤로 뻗는 도약 자세, 박자에 따라 접혔다 펴짐
    const fl = 6 + c * 3, bl = 6 - c * 3;
    L([8, 3, 8 + fl * .9, 7, 8 + fl * 1.5, 4], 1.7); L([5, 4, 5 + fl * .7, 9, 5 + fl * 1.2, 7.5], 1.5);
    L([-9, 3, -9 - bl * .9, 7, -9 - bl * 1.6, 9], 1.7); L([-6, 4, -6 - bl * .6, 9, -6 - bl * 1.3, 11], 1.5);
    g.restore();
  };
  deer(110, 26, ph); deer(160, 20, ph + .5);
}
function santa() {
  if (!XMAS || still) return;
  const T = 1200, k = t % T, D = 165; if (k > D) return;   // 30장/초 기준 약 40초마다, 5.5초 동안
  const p = k / D, sc = Math.max(.3, Math.min(.4, W / 2600)), w = 210 * sc, x = W * .3 + p * W * .78 - w, y = H * .2 - Math.sin(p * Math.PI) * H * .08, a = Math.min(1, p * 5, (1 - p) * 5) * .7;   // 멀리 작게 · 반투명 (소장님 「퀄리티 미묘」)
  for (let i = 1; i <= 22; i++) { const q = Math.max(0, p - i * .008), tx = W * .3 + q * W * .78 - w + 4 * sc, ty = H * .2 - Math.sin(q * Math.PI) * H * .08 + 48 * sc + Math.sin(i + t * .3) * .8;
    g.fillStyle = 'rgba(244,214,140,' + (a * (1 - i / 23) * .8).toFixed(2) + ')'; g.beginPath(); g.arc(tx, ty, 1.1 - i * .035, 0, 7); g.fill(); }
  g.save(); g.shadowColor = 'rgba(244,214,140,' + (a * .9).toFixed(2) + ')'; g.shadowBlur = 8; g.translate(x, y); g.rotate(-Math.cos(p * Math.PI) * .06); g.scale(sc, sc);
  drawSled(g, (t % 18) / 18, 'rgba(244,226,176,' + (a * .88).toFixed(2) + ')'); g.restore();
}
function loop(now) {
  raf = 0; if (!M || !box || !box.isConnected) return;
  raf = requestAnimationFrame(loop);
  if (document.hidden || now - last < 33) return; last = now; frame(); santa();
}
function start() { if (!still && !raf && M && box && box.isConnected) raf = requestAnimationFrame(loop); }
// 첫 화면은 그릴 때마다 판을 새로 만듦 → 그림 칸을 새 판으로 옮겨 끼움 (애니메이션은 하나만)
function attach() {
  const hero = M && document.querySelector('.hb7-hero');
  if (!hero) { if (box && box.isConnected) box.remove(); return; }
  if (!box) {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    box = document.createElement('div'); box.className = 'fx'; box.setAttribute('aria-hidden', 'true');
    cv = document.createElement('canvas'); box.appendChild(cv); g = cv.getContext('2d');
    ro = new ResizeObserver(fit);
  }
  if (box.parentNode !== hero) { hero.insertBefore(box, hero.firstChild); ro.disconnect(); ro.observe(hero); fit(); }
  start();
}
function set(m) {
  m = Q ? (Q === 'off' ? '' : Q) : m;
  if (m === M) return attach();
  M = m; P = []; t = 0; W = 0;
  if (!M) { if (box && box.isConnected) box.remove(); return; }
  attach(); if (box && box.isConnected) fit();
}
export function mountHeroFx() {
  window.addEventListener('wx', e => set(fxMode(e.detail)));
  if (window.__wx) set(fxMode(window.__wx)); else if (Q) set('');
  const main = document.getElementById('main') || document.body;
  new MutationObserver(() => { if (M) attach(); }).observe(main, { childList: true, subtree: false });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
}
