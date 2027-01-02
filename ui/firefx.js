// 🎆 오늘 정비가 95%를 넘으면 첫 화면에 금빛 불꽃 한 발 (2027-01-02 소장님: 「95% 넘으면 불꽃 터지게」, 시안 1)
//   하루 그래프를 따라 금빛이 달려가 끝점에서 피어나 바다로 흘러내림. 글자 뒤에서, 소리 없이, 기기마다 하루 한 번
//   hub.js 가 95%를 넘은 날 그래프에 data-f95 를 달아 줌 → 화면이 보일 때 터뜨림. 날씨 그림(herofx.js)은 잠깐 옅어졌다 돌아옴
//   미리 보기: 주소 끝에 ?fx=fire (하루 한 번과 상관없이, 95% 전에도)
const KEY = 'hubFire95', TEST = /[?&]fx=fire\b/.test(location.search), day = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
let box = null, F = null, t0 = 0, raf = 0, wait = 0, shown = false;
const seen = () => { if (TEST) return shown; if (shown === day()) return true; try { return localStorage.getItem(KEY) === day(); } catch (e) { return false; } };
const weather = o => document.querySelectorAll('.hb7-hero .fx:not(.fx95)').forEach(e => { e.style.opacity = o; });
function geo(h) {   // 그래프 선과 수평선을 판 크기에 대한 비율로 (화면이 줄어 보여도 맞게)
  const a = h.getBoundingClientRect(), p = h.querySelector('.fl-p'), l = h.querySelector('.fl-p path[fill="none"]'), s = h.querySelector('.fl-s'); if (!p || !l || !a.width) return null;
  const b = p.getBoundingClientRect(), n = l.getTotalLength(), line = []; if (!n) return null;
  for (let i = 0; i <= 60; i++) { const q = l.getPointAtLength(n * i / 60); line.push([(b.left - a.left + q.x / 1000 * b.width) / a.width, (b.top - a.top + q.y / 100 * b.height) / a.height]); }
  const wide = innerWidth >= 640, y = wide || !s ? b.bottom : s.getBoundingClientRect().top - 10;
  return { line, hz: Math.max(.3, Math.min(.95, (y - a.top) / a.height)) };
}
function stop() { cancelAnimationFrame(raf); raf = 0; F = null; if (box) box.remove(); box = null; weather(''); }
function step(now) {
  const h = document.querySelector('.hb7-hero'); if (!h) return stop();
  if (box.parentNode !== h) { const w = h.querySelector('.fx:not(.fx95)'); h.insertBefore(box, w ? w.nextSibling : h.firstChild); }   // 숫자가 바뀌어 판을 새로 그려도 이어서
  if (!t0) t0 = now; const v = (now - t0) / 1000, D = F.DUR; if (v > D + .6) return stop();
  weather(String(1 - ease(v) + ease(v) * ease((v - (D - 2.1)) / 2.6))); box.style.opacity = v < D ? ease(v / .7) * (1 - ease((v - (D - 1.5)) / 1.5)) : 0; if (v < D) F.frame(v);
  raf = requestAnimationFrame(step);
}
function play() {
  const h = document.querySelector('.hb7-hero'), G = h && geo(h); if (!G) return;
  shown = TEST ? true : day(); if (!TEST) try { localStorage.setItem(KEY, shown); } catch (e) {}
  if (!document.getElementById('fx95css')) { const c = document.createElement('style'); c.id = 'fx95css'; c.textContent = '.hb7-hero .fx95{position:absolute;inset:0;pointer-events:none;z-index:0;-webkit-mask-image:none;mask-image:none}.hb7-hero .fx95 canvas{width:100%;height:100%;display:block}.hb7-hero>:not(.fx){position:relative;z-index:1}'; document.head.appendChild(c); }
  box = document.createElement('div'); box.className = 'fx fx95'; box.setAttribute('aria-hidden', 'true'); box.style.opacity = 0;
  const c = document.createElement('canvas'), W = h.clientWidth, H = h.clientHeight, d = Math.min(W > 700 ? 1.5 : 2, window.devicePixelRatio || 1); c.width = Math.round(W * d); c.height = Math.round(H * d); box.appendChild(c);
  const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); F = makeFire(g, W, H, H * G.hz, G.line); t0 = 0; raf = requestAnimationFrame(step);
}
function check() {
  if (F || wait || document.hidden || seen()) return;
  const h = document.querySelector('.hb7-hero'); if (!h || !(TEST || h.querySelector('[data-f95]'))) return;
  const r = h.getBoundingClientRect(); if (r.bottom < r.height * .6) return;   // 아래로 내려 보고 있으면 올라올 때까지 기다림
  wait = setTimeout(() => { wait = 0; if (!F && !document.hidden && !seen()) play(); }, 1200);
}
export function mountFire() {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  setInterval(check, 2000); document.addEventListener('visibilitychange', check);
}
export function makeFire(g, W, H, hz, line) {
  const d = g.canvas.width / W, rnd = s => { const x = Math.sin(s * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }, cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w * d); c.height = Math.round(h * d); const q = c.getContext('2d'); q.scale(d, d); return [c, q]; };
  const big = W > 700, z = big ? 1 : .74, [fxc, f] = cv(W, H), [bg, b] = cv(W, H);
  // 허브의 맑은 밤 바탕 (별, 초승달) + 어두운 바다
  for (let i = 0; i < 46; i++) { const x = rnd(i) * W, y = rnd(i + 60) * hz * .95, r = .35 + rnd(i + 9) * .55, a = (.2 + .5 * rnd(i + 31)) * (1 - y / H * .6); const q = b.createRadialGradient(x, y, 0, x, y, r * 3); q.addColorStop(0, `rgba(255,252,242,${a})`); q.addColorStop(.35, `rgba(225,232,255,${a * .25})`); q.addColorStop(1, 'rgba(225,232,255,0)'); b.fillStyle = q; b.fillRect(x - 4, y - 4, 8, 8); }
  let q = b.createLinearGradient(0, hz - 1, 0, H); q.addColorStop(0, 'rgba(9,20,42,.55)'); q.addColorStop(1, 'rgba(9,20,42,.15)'); b.fillStyle = q; b.fillRect(0, hz, W, H - hz);
  const P = line.map(p => [p[0] * W, p[1] * H]), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const tot = L[L.length - 1], at = s => { s = Math.max(0, Math.min(tot, s)); let i = 1; while (i < L.length - 1 && L[i] < s) i++; const k = (s - L[i - 1]) / (L[i] - L[i - 1] || 1); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k]; }, end = P[P.length - 1];
  // 불꽃 종류: 금빛 버들(길게 흘러내림), 국화(또렷한 공 모양, 속심)
  const GOLD = [[255, 250, 232], [255, 216, 138], [232, 150, 66], [150, 70, 34]], CH = [[255, 255, 250], [255, 232, 184], [236, 190, 120], [140, 92, 60]];
  const pal = (c, u) => { u = Math.max(0, Math.min(.999, u)) * 3; const i = u | 0, k = u - i; return [0, 1, 2].map(n => Math.round(c[i][n] + (c[i + 1][n] - c[i][n]) * k)).join(); };
  const wil = (t, x, y, R) => ({ t, x, y, R: R * z, n: big ? 230 : 150, k: 1.7, gr: 34 * z, life: 4, tail: 1.5, seg: 15, c: GOLD, w: 1.35, v: 1.15 });
  const mum = (t, x, y, R, c) => ({ t, x, y, R: R * z, n: big ? 120 : 84, k: 2.7, gr: 22 * z, life: 2.6, tail: .5, seg: 8, c, w: 1.3, v: 1.5 });
  const B = [wil(1.15, end[0], end[1], 150), { ...mum(1.15, end[0], end[1], 62, CH), life: 1.7 }];
  B.forEach((o, i) => { o.s = []; for (let j = 0; j < o.n; j++) { const u = 1 - 2 * (j + .5) / o.n, r = Math.sqrt(1 - u * u), th = j * 2.39996 + i, sp = .88 + .12 * rnd(j + i * 77); o.s.push([Math.cos(th) * r * sp, u * sp, rnd(j * 3 + i), .78 + .22 * rnd(j * 7 + i)]); } });
  const DUR = Math.max(...B.map(o => o.t + o.life)) + .1;
  const star = (x, y, r, c, a) => { const q = f.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); f.fillStyle = q; f.fillRect(x - r, y - r, r * 2, r * 2); };
  const boom = (o, T) => {
    const v = T - o.t; if (v < 0 || v > o.life) return; const age = v / o.life, e = s => s <= 0 ? 0 : 1 - Math.exp(-o.k * s), fall = s => s <= 0 ? 0 : o.gr * (s - e(s) / o.k) * 1.5;
    if (v < .55) { const k = 1 - v / .55; star(o.x, o.y, o.R * 2.1, pal(o.c, .3), .30 * k * k); star(o.x, o.y, o.R * .36, '255,252,240', .85 * k * k * k); }
    star(o.x, o.y + fall(v) * .6, o.R * 1.35, pal(o.c, .5), .10 * Math.pow(1 - age, 1.4));
    const grow = Math.min(1, v / .5), tl = o.tail * grow * (1 - age * .25);
    for (let k = 0; k < 3; k++) for (let m = 0; m < o.seg; m++) {
      const h = m / o.seg, s0 = v - h * tl, s1 = v - (m + 1) / o.seg * tl; if (s0 <= 0) break;
      const br = Math.pow(1 - h, o.v) * Math.pow(1 - age, .95) * (.55 + k * .22); if (br < .012) continue;
      f.strokeStyle = `rgba(${pal(o.c, age * .62 + h * .42)},${Math.min(1, br * 1.15).toFixed(3)})`; f.lineWidth = o.w * (1 - h * .55); f.beginPath();
      for (let j = k; j < o.n; j += 3) { const s = o.s[j]; if (age > s[3]) continue; if (age > .42 && rnd(j + Math.floor(T * 15 + s[2] * 9)) < (age - .42) * 1.25) continue;
        f.moveTo(o.x + s[0] * o.R * e(s0), o.y + s[1] * o.R * e(s0) + fall(s0)); f.lineTo(o.x + s[0] * o.R * e(s1), o.y + s[1] * o.R * e(s1) + fall(s1)); }
      f.stroke();
    }
    // 머리 불씨: 처음엔 하얗게, 끝 무렵엔 반짝반짝
    f.fillStyle = `rgba(${pal(o.c, age * .55)},${Math.min(1, 1.25 * (1 - age)).toFixed(3)})`; f.beginPath();
    o.s.forEach((s, j) => { if (age > s[3]) return; const tw = age > .35 ? rnd(j * 5 + Math.floor(T * 18)) : .8; if (tw < .28) return; const r = (.55 + tw * .6) * (1 - age * .35), x = o.x + s[0] * o.R * e(v), y = o.y + s[1] * o.R * e(v) + fall(v); f.moveTo(x + r, y); f.arc(x, y, r, 0, 7); }); f.fill();
  };
  const frame = T => {
    f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, W, H); f.globalCompositeOperation = 'lighter'; f.lineCap = 'butt';
    if (T < DUR) {
      if (T < 1.5) {   // 그래프 선을 타고 달리는 금빛
        const k = Math.min(1, T / 1.1), e = k * k * (3 - 2 * k), s = e * tot, out = T > 1.1 ? 1 - (T - 1.1) / .4 : 1, tail = Math.min(s, 190 * z); f.lineCap = 'round';
        for (let m = 0; m < 26; m++) { const p = at(s - tail * m / 26), r = at(s - tail * (m + 1) / 26); f.strokeStyle = `rgba(${pal(GOLD, m / 34)},${(out * Math.pow(1 - m / 26, 1.5)).toFixed(3)})`; f.lineWidth = 3.4 - m * .09; f.beginPath(); f.moveTo(p[0], p[1]); f.lineTo(r[0], r[1]); f.stroke(); } f.lineCap = 'butt';
        const p = at(s); star(p[0], p[1], 24, '255,214,138', .55 * out); star(p[0], p[1], 8, '255,252,238', out);
        for (let m = 0; m < 26; m++) { const q0 = (m + .5) / 26 * .94, tq = T - q0 * 1.1 - .04; if (tq < 0 || tq > .6) continue; const e0 = q0 * q0 * (3 - 2 * q0), o = at(e0 * tot), a = (1 - tq / .6) * .8; f.fillStyle = `rgba(255,214,140,${a.toFixed(3)})`; f.beginPath(); f.arc(o[0] - (rnd(m) * 22) * tq, o[1] - (rnd(m + 40) - .25) * 40 * tq + 46 * tq * tq, .9, 0, 7); f.fill(); }
      }
      B.forEach(o => boom(o, T));
      // 수평선 아래는 지우고, 물결에 비친 모습으로
      f.globalCompositeOperation = 'source-over'; f.clearRect(0, hz, W, H - hz);
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W * d, H * d); g.drawImage(bg, 0, 0);
    if (T < DUR) {
      g.globalCompositeOperation = 'lighter'; g.drawImage(fxc, 0, 0); const D = H - hz, st = 2;
      for (let y = 0; y < D; y += st) { const k = y / D, sy = hz - (y + 1) * (hz / D) * .92; if (sy < 0) break; const am = (1.5 + k * 9) * z, dx = Math.sin(y * .9 + T * 5.2) * am * .6 + Math.sin(y * .37 - T * 3.1) * am; g.globalAlpha = (.95 - k * .5) * (.72 + .28 * Math.sin(y * 1.7 + T * 7)); g.drawImage(fxc, 0, sy * d, W * d, Math.max(1, st * 2.2 * d), dx * d, (hz + y) * d, W * d, st * d); }
      g.globalAlpha = 1; g.setTransform(d, 0, 0, d, 0, 0);
      B.forEach(o => { const v = T - o.t; if (v < 0 || v > o.life) return; const a = Math.min(1, v / .12) * Math.pow(1 - v / o.life, 2.2), r = o.R * 1.5; g.save(); g.beginPath(); g.rect(0, hz, W, D); g.clip(); g.translate(o.x, hz); g.scale(1, D / r * 1.1); const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, `rgba(${pal(o.c, .42)},${.34 * a})`); q.addColorStop(1, `rgba(${pal(o.c, .42)},0)`); g.fillStyle = q; g.fillRect(-r, 0, r * 2, r); g.restore(); });
      g.globalCompositeOperation = 'source-over';
    }
  };
  return { frame, DUR };
}
