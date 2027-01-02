// ❄ 첫 화면 「TODAY」 남색 판 날씨 그림 (2026-12-24, 소장님 시안 1~4)
//   (12~2월은 비 오는 날 · 맑은 밤 빼고 눈)
//   그날 날씨(weather.js 가 보내는 'wx' 소식)에 따라: 눈 → 눈송이 / 비 · 뇌우 → 빗줄기 / 맑음 · 구름 조금 → 낮엔 햇빛, 밤엔 별 + 초승달 / 흐림 · 안개 → 그림 없음
//   숫자가 있는 왼쪽은 옅게(mask). 초당 30장만 그리고 다른 창을 보는 동안 · 판이 화면에 없을 때는 멈춤. 움직임 줄이기 설정이면 한 장만.
//   미리 보기: 주소 끝에 ?fx=snow (rain · sun · night · petal · glint · sunset · off)
// 1/2 소장님 고름: 봄 벚꽃잎(3/20~4/15 낮) · 바다 윤슬(4/16~8/31 맑은 낮) · 가을 노을빛(9~11월 맑은 날 해 지기 2시간 전부터). 비와 눈이 늘 먼저
import { makeSeason } from './seasonfx.js?v=1';
const SEASON = { petal: 1, glint: 1, sunset: 1 };
export function fxMode(j, now = Date.now()) {
  const c = j && j.current; if (!c) return '';
  const w = +c.weather_code, day = c.is_day !== 0;
  if ((w >= 71 && w <= 77) || w === 85 || w === 86) return 'snow';
  if ((w >= 51 && w <= 67) || (w >= 80 && w <= 82) || w >= 95) return 'rain';
  // 12/24 소장님: 12~2월은 맑은 날에도 눈 (낮 · 흐린 날 → 눈, 맑은 밤은 별 그대로)
  const k = new Date(now + 9 * 36e5), md = (k.getUTCMonth() + 1) * 100 + k.getUTCDate(), winter = md >= 1201 || md < 301;
  if (winter) return w <= 2 && !day ? 'night' : 'snow';
  if (!day) return w <= 2 ? 'night' : '';
  if (md >= 320 && md <= 415) return 'petal';   // 벚꽃 철은 흐린 낮에도
  if (w > 2) return '';
  if (md >= 416 && md <= 831) return 'glint';
  if (md >= 901) { const d = j.daily && j.daily.sunset, m = /T(\d+):(\d+)/.exec((d && d[0]) || 'T17:30'); if (k.getUTCHours() * 60 + k.getUTCMinutes() >= +m[1] * 60 + +m[2] - 120) return 'sunset'; }
  return 'sun';
}
const Q = (location.search.match(/[?&]fx=(\w+)/) || [])[1] || '';
const CSS = '.hb7-hero .fx{position:absolute;inset:0;pointer-events:none;z-index:0;-webkit-mask-image:linear-gradient(90deg,rgba(0,0,0,.55) 0%,#000 40%);mask-image:linear-gradient(90deg,rgba(0,0,0,.55) 0%,#000 40%)}' +
  '.hb7-hero .fx canvas{width:100%;height:100%;display:block}.hb7-hero>:not(.fx){position:relative;z-index:1}';
let M = '', box = null, cv = null, g = null, W = 0, H = 0, P = [], t = 0, last = 0, raf = 0, ro = null, SN = null;
const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const dpr = () => Math.min(2, window.devicePixelRatio || 1);
// 1/2 소장님 고름 「바다에 내리는 비」: 굵고 가는 비가 앞뒤로 겹쳐 내리고, 판 아래쪽 바다에 닿으면 잔물결이 퍼짐
let Q2 = [];
const seaY = () => H - Math.min(64, H * .17);
function seedRain() {
  const R = Math.random, sea = seaY(), n = Math.round(240 * Math.max(.35, Math.min(1.6, W * H / 540000))); Q2 = [];
  P = Array.from({ length: n }, () => { const z = R(); return { x: R() * (W + 60), y: R() * H, z, v: 6 + z * 11, l: 9 + z * 20, a: .07 + z * z * .3, e: sea + R() * (H - sea) }; });
}
function rainFrame() {
  const R = Math.random, sea = seaY();
  for (let i = 0; i < 3; i++) { const x = W * (.2 + i * .33) + Math.sin(t * .0016 + i * 2) * W * .07, y = H * (.02 + i * .05), c = g.createRadialGradient(x, y, 0, x, y, W * .26); c.addColorStop(0, 'rgba(150,170,200,.11)'); c.addColorStop(1, 'rgba(150,170,200,0)'); g.fillStyle = c; g.fillRect(0, 0, W, H); }
  const s = g.createLinearGradient(0, sea - 14, 0, H); s.addColorStop(0, 'rgba(140,168,210,0)'); s.addColorStop(.25, 'rgba(140,168,210,.12)'); s.addColorStop(1, 'rgba(8,20,42,.10)'); g.fillStyle = s; g.fillRect(0, sea - 14, W, H - sea + 14);
  g.lineCap = 'round';
  P.forEach(p => {
    p.y += p.v; p.x -= p.v * .1;
    if (p.y > p.e) { if (p.z > .35 && Q2.length < 60) Q2.push({ x: p.x, y: p.e, k: 0, m: 5 + (p.e - sea) / (H - sea) * 15 }); p.y = -p.l - R() * 40; p.x = R() * (W + 60); }
    const x1 = p.x + p.l * .1, y1 = p.y - p.l, l = g.createLinearGradient(x1, y1, p.x, p.y); l.addColorStop(0, 'rgba(200,218,245,0)'); l.addColorStop(1, 'rgba(208,224,248,' + p.a.toFixed(3) + ')');
    g.strokeStyle = l; g.lineWidth = .6 + p.z * .7; g.beginPath(); g.moveTo(x1, y1); g.lineTo(p.x, p.y); g.stroke();
  });
  Q2 = Q2.filter(r => r.k < 1); g.lineWidth = .8;
  Q2.forEach(r => { r.k += .035; const w = r.m * (1 - (1 - r.k) * (1 - r.k)) + .5; g.strokeStyle = 'rgba(205,222,248,' + (Math.max(0, 1 - r.k) * .4).toFixed(3) + ')'; g.beginPath(); g.ellipse(r.x, r.y, w, w * .28, 0, 0, 7); g.stroke(); });
}
function seed() {
  if (M === 'rain') return seedRain();
  const k = Math.max(1, Math.min(1.8, W * H / 260000)), R = Math.random, N = M === 'snow' ? Math.round(70 * k) : M === 'night' ? 75 : 0; P = [];
  for (let i = 0; i < N; i++) P.push({ x: R() * W, y: R() * H, r: M === 'snow' ? 0.8 + R() * R() * 2.6 : R() * 1.3 + .3, v: .25 + R() * .45, s: R() * 6.28, a: .35 + R() * .55 });
}
function fit() { const h = box && box.parentNode; if (!h) return; const w0 = W, h0 = H; W = h.clientWidth; H = h.clientHeight; const d = dpr(); cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); 
  if (SEASON[M]) { const s = seaLine(h); if (!SN || SN.W !== W || SN.H !== H || Math.abs(SN.sea - s) > 1) SN = makeSeason(g, W, H, M, s); }
  else if (!w0 || !P.length || (M === 'rain' && (W !== w0 || H !== h0))) seed();
  if (still) frame(); }
// 수평선 = 그래프 바닥선(넓은 화면), 좁은 화면은 「완료 예상」 바로 위
function seaLine(h) {
  const wide = innerWidth >= 640, e = h.querySelector(wide ? '.fl-p' : '.fl-s'), a = h.getBoundingClientRect(); if (!e || !a.height) return H * .76;
  const b = e.getBoundingClientRect(), y = ((wide ? b.bottom : b.top) - a.top) / a.height * H; return Math.max(H * .4, Math.min(H - 24, wide ? y : y - 10));
}
let NL = null;
// 밤 정적 층 (크기 바뀔 때만 다시 그림): 하늘빛 · 달
function nightLayer() {
  const d = dpr(), c = document.createElement('canvas'); c.width = W * d; c.height = H * d; const q = c.getContext('2d'); q.setTransform(d, 0, 0, d, 0, 0);
  const sky = q.createRadialGradient(W * .8, -H * .2, 0, W * .8, -H * .2, H * 1.4); sky.addColorStop(0, 'rgba(110,140,210,.10)'); sky.addColorStop(1, 'rgba(110,140,210,0)'); q.fillStyle = sky; q.fillRect(0, 0, W, H);
  // 달: 오른쪽 위, 밝은 쪽에만 은은한 빛 (어두운 쪽 원이 비치지 않게)
  const mx = W > 900 ? W * .5 : W * .6, my = W > 900 ? H * .085 : H * .05 + 14, mr = Math.max(11, Math.min(15, H * .07)), S = 4, m = document.createElement('canvas'); m.width = m.height = mr * 2 * S + 8 * S; const mq = m.getContext('2d'), o = m.width / 2;
  const lit = mq.createRadialGradient(o - mr * S * .35, o + mr * S * .2, 0, o, o, mr * S); lit.addColorStop(0, 'rgba(252,240,205,.98)'); lit.addColorStop(1, 'rgba(236,214,160,.92)');
  mq.fillStyle = lit; mq.beginPath(); mq.arc(o, o, mr * S, 0, 7); mq.fill();
  mq.globalCompositeOperation = 'destination-out'; mq.fillStyle = '#000'; mq.beginPath(); mq.arc(o + mr * S * .42, o - mr * S * .3, mr * S * .9, 0, 7); mq.fill();
  const gx = mx - mr * .35, gy = my + mr * .25, gr = q.createRadialGradient(gx, gy, 0, gx, gy, mr * 3.2); gr.addColorStop(0, 'rgba(240,222,170,.13)'); gr.addColorStop(1, 'rgba(240,222,170,0)'); q.fillStyle = gr; q.fillRect(gx - mr * 4, gy - mr * 4, mr * 8, mr * 8);
  q.drawImage(m, mx - m.width / S / 2, my - m.width / S / 2, m.width / S, m.width / S);
  return { c, w: W, h: H };
}
function frame() {
  if (SEASON[M]) { if (SN) SN.frame(); return; }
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
    // 12/24 밤 소장님 「별 배경 촌스러움」 → A 고요한 밤: 십자 별빛 없이 작은 별만 천천히 깜빡, 달 어두운 쪽 원 안 비침, 별똥별 약 45초에 한 번
    if (!NL || NL.w !== W || NL.h !== H) NL = nightLayer();
    g.drawImage(NL.c, 0, 0, W, H);
    const n = 46;
    for (let i = 0; i < n && i < P.length; i++) { const p = P[i];
      const tw = .55 + .45 * Math.sin(p.s + t * (.012 + (i % 4) * .006)), x = p.x, y = p.y * .9, top = 1 - Math.min(1, y / H) * .55, a = Math.min(.95, p.a * tw * top * 1.05), r = .35 + p.r * .45;
      const gl = g.createRadialGradient(x, y, 0, x, y, r * 3.2); gl.addColorStop(0, 'rgba(255,252,242,' + a.toFixed(2) + ')'); gl.addColorStop(.35, 'rgba(225,232,255,' + (a * .25).toFixed(2) + ')'); gl.addColorStop(1, 'rgba(225,232,255,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 3.2, 0, 7); g.fill(); }
    const sp = t % 1350; if (sp < 22) { const k = sp / 22, sx = W * .62 + k * 110, sy = H * .1 + k * 40, a = Math.sin(k * Math.PI) * .55, ln = g.createLinearGradient(sx, sy, sx - 46, sy - 17);
      ln.addColorStop(0, 'rgba(255,250,235,' + a.toFixed(2) + ')'); ln.addColorStop(1, 'rgba(255,250,235,0)'); g.strokeStyle = ln; g.lineWidth = .8; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx - 46, sy - 17); g.stroke(); }
    return;
  }
  if (M === 'rain') return rainFrame();
  const R = Math.random;
  P.forEach(p => {
    p.y += p.v; p.x += Math.sin(p.s + t * .02) * .35 + .12; if (p.y > H + 4) { p.y = -4; p.x = R() * W; } if (p.x > W + 4) p.x = -4;
    const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2); gr.addColorStop(0, 'rgba(255,255,255,' + p.a + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.r * 2, 0, 7); g.fill();
  });
  if (M === 'snow') { const l = g.createLinearGradient(0, H - 26, 0, H); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(255,255,255,.07)'); g.fillStyle = l; g.fillRect(0, H - 26, W, 26); }
}
function loop(now) {
  raf = 0; if (!M || !box || !box.isConnected) return;
  raf = requestAnimationFrame(loop);
  if (document.hidden || now - last < 33) return; last = now; frame();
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
  M = m; P = []; t = 0; W = 0; NL = null; SN = null;
  if (!M) { if (box && box.isConnected) box.remove(); return; }
  attach(); if (box && box.isConnected) fit();
}
export function mountHeroFx() {
  window.addEventListener('wx', e => set(fxMode(e.detail)));
  if (window.__wx) set(fxMode(window.__wx)); else if (Q) set('');
  setInterval(() => { if (window.__wx) set(fxMode(window.__wx)); }, 5 * 60e3);   // 노을 시각 · 날짜가 바뀌면 저절로
  const main = document.getElementById('main') || document.body;
  new MutationObserver(() => { if (M) attach(); }).observe(main, { childList: true, subtree: false });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
}
