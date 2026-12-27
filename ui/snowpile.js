// ❄ 첫 화면 윗줄 칸 위에 쌓인 눈 (2026-12-27, 소장님 시안 2안 「윗줄까지」)
//   마우스가 눈을 지나가면 무너져 또르르 굴러 떨어지고, 아래 칸 눈에 얹힘. 떨어진 자리는 5초 뒤부터 약 40초에 걸쳐 다시 쌓임
//   12월 1일 ~ 2월 말에만 나옴 (3월이 되면 저절로 꺼짐). 손대지 않을 때는 아무 것도 그리지 않고, 그림 칸은 모두 누르기를 통과시킴
//   휴대폰은 칸을 옆으로 쓸거나 화면을 내리면 떨어짐
//   미리 보기: 주소 끝에 ?pile=on (끄기는 off)
export const pileOn = (now, q) => (q === 'on' ? true : q === 'off' ? false : [12, 1, 2].includes(new Date(now + 9 * 36e5).getUTCMonth() + 1));   // 서울 달
export function mountSnowPile() {
  const Q = (location.search.match(/[?&]pile=(\w+)/) || [])[1] || '', PICK = ['.hb7-hero', '.hb7-k.a', '.hb7-k.b', '.hb7 .hm-todo'];
  const STEP = 2, PAD = 6, UP = 26, DOWN = 14, G = 1500, R = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let dpr = 1, layer, pc, pg, shelves = [], clumps = [], dust = [], raf = 0, last = 0, regrow = 0, ptr = null, drawn = false, blobs = [], puff;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };

  // 눈덩이 그림: 모양은 돌아가고 빛은 늘 왼쪽 위에서 (구르는 느낌)
  const FR = 14, BS = 40;
  function sprites() {
    blobs = [];
    for (let k = 0; k < 5; k++) {
      const n = 9, rad = Array.from({ length: n }, () => .8 + R() * .28), pits = Array.from({ length: 3 }, () => [R() * 6.28, .25 + R() * .4, .12 + R() * .14]), set = [];
      for (let f = 0; f < FR; f++) {
        const c = mk(BS, BS), q = c.getContext('2d'), o = BS / 2, rr = BS * .4, a0 = f / FR * 6.283, pt = i => { const a = a0 + (i % n) / n * 6.283; return [o + Math.cos(a) * rr * rad[i % n], o + Math.sin(a) * rr * rad[i % n]]; };
        q.beginPath();
        for (let i = 0; i <= n; i++) { const p = pt(i), s = pt(i + 1), mx = (p[0] + s[0]) / 2, my = (p[1] + s[1]) / 2; i ? q.quadraticCurveTo(p[0], p[1], mx, my) : q.moveTo(mx, my); }
        const l = q.createRadialGradient(o - rr * .4, o - rr * .5, rr * .1, o, o, rr * 1.15); l.addColorStop(0, '#fff'); l.addColorStop(.5, '#F1F6FC'); l.addColorStop(1, '#AFC3DF');
        q.fillStyle = l; q.fill(); q.globalCompositeOperation = 'source-atop';
        pits.forEach(p => { q.fillStyle = 'rgba(140,166,204,.38)'; q.beginPath(); q.arc(o + Math.cos(a0 + p[0]) * rr * p[1], o + Math.sin(a0 + p[0]) * rr * p[1], rr * p[2], 0, 7); q.fill(); });
        set.push(c);
      }
      blobs.push(set);
    }
    puff = mk(24, 24); const q = puff.getContext('2d'), l = q.createRadialGradient(12, 12, 0, 12, 12, 12); l.addColorStop(0, 'rgba(255,255,255,1)'); l.addColorStop(.42, 'rgba(236,243,252,.9)'); l.addColorStop(.7, 'rgba(176,198,228,.38)'); l.addColorStop(1, 'rgba(176,198,228,0)'); q.fillStyle = l; q.fillRect(0, 0, 24, 24);
  }

  // 칸 위 모서리의 높이 (둥근 모서리를 따라감) — x 는 칸 안 위치
  const edge = (s, x) => { const d = Math.min(x, s.w - x); return d >= s.r ? 0 : s.r - Math.sqrt(Math.max(0, s.r * s.r - (s.r - Math.max(0, d)) ** 2)); };
  const col = (s, x) => clamp(Math.round(x / STEP), 0, s.n - 1);
  const top = (s, x) => s.y + edge(s, x) - s.h[col(s, x)];

  function shelf(el, key) {
    const b = el.getBoundingClientRect(); if (b.width < 30) return null;
    let sd = 7919 * (key + 3); const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;   // 화면을 다시 그려도 눈 모양은 그대로
    const cs = getComputedStyle(el), z = el.offsetWidth ? b.width / el.offsetWidth : 1, r = Math.min(b.height / 2, (parseFloat(cs.borderTopLeftRadius) || 0) * z);
    const s = { el, key, x: b.left + scrollX, y: b.top + scrollY, w: b.width, H: b.height, r, n: Math.floor(b.width / STEP) + 1, hot: 0, quiet: 0 };
    s.max = clamp(b.width / 24, 6, 13.5);
    s.t = new Float32Array(s.n); s.h = new Float32Array(s.n); s.d = new Float32Array(s.n); s.sp = [];
    const p = Array.from({ length: 6 }, () => R() * 6.28), nz = x => .5 + .5 * (Math.sin(x / 47 + p[0]) * .52 + Math.sin(x / 23 + p[1]) * .36 + Math.sin(x / 10 + p[2]) * .12);
    for (let i = 0; i < s.n; i++) {
      const x = i * STEP, e = Math.min(x, s.w - x), k = clamp((e - s.r * .16) / (s.r * 1.25 + 4), 0, 1), tp = Math.sin(k * Math.PI / 2);
      s.t[i] = s.max * (.36 + .64 * nz(x)) * tp;
      s.d[i] = (1.1 + 3.1 * (.5 + .5 * (Math.sin(x / 19 + p[3]) * .6 + Math.sin(x / 7.3 + p[4]) * .4))) * tp;
    }
    for (let i = 0; i < s.w / 9; i++) s.sp.push([R() * s.w, R(), .3 + R() * .5]);
    s.c = mk((s.w + PAD * 2) * dpr, (UP + s.r + DOWN) * dpr); s.g = s.c.getContext('2d'); s.g.setTransform(dpr, 0, 0, dpr, PAD * dpr, UP * dpr);
    s.c.style.cssText = 'position:absolute;left:' + (s.x - PAD) + 'px;top:' + (s.y - UP) + 'px;width:' + s.c.width / dpr + 'px;height:' + s.c.height / dpr + 'px';
    layer.appendChild(s.c); return s;
  }

  function paint(s) {
    const g = s.g, n = s.n, T = i => edge(s, i * STEP) - s.h[i], th = i => s.t[i] > 0 ? clamp(s.h[i] / 3, 0, 1) : 0, B = i => edge(s, i * STEP) + s.d[i] * th(i);
    g.clearRect(-PAD, -UP, s.w + PAD * 2, UP + s.r + DOWN);
    let i = 0;
    while (i < n) {
      while (i < n && s.h[i] < .5) i++;
      const a = Math.max(0, i - 1); while (i < n && s.h[i] >= .5) i++; const b = Math.min(n - 1, i); if (b - a < 2) continue;
      const line = (f, from, to, dir, dy) => { for (let k = from; k !== to; k += dir) { const x = k * STEP, x2 = (k + dir) * STEP; g.quadraticCurveTo(x, f(k) + dy, (x + x2) / 2, (f(k) + f(k + dir)) / 2 + dy); } };
      const path = () => { g.beginPath(); g.moveTo(a * STEP, edge(s, a * STEP)); line(T, a, b, 1, 0); g.lineTo(b * STEP, edge(s, b * STEP)); line(B, b, a, -1, 0); g.closePath(); };
      const lg = g.createLinearGradient(0, -s.max, 0, 5); lg.addColorStop(0, '#FFFFFF'); lg.addColorStop(.5, '#F6F9FD'); lg.addColorStop(.8, '#E1EAF6'); lg.addColorStop(1, '#BFD0E8');
      g.save(); g.shadowColor = 'rgba(24,46,92,.34)'; g.shadowBlur = 4 * dpr; g.shadowOffsetY = 1.8 * dpr; path(); g.fillStyle = lg; g.fill(); g.restore();
      g.save(); path(); g.clip();
      // 둔덕 그늘: 오른쪽으로 기운 면만 은은하게 푸르게
      for (let k = a + 4; k < b - 4; k++) { const sl = (s.h[k + 4] - s.h[k - 4]) / 8; if (sl < -.03) { g.fillStyle = 'rgba(96,130,184,' + Math.min(.13, -sl * .3).toFixed(3) + ')'; g.fillRect(k * STEP - 1, T(k), STEP, 18); } }
      s.sp.forEach(p => { const k = col(s, p[0]), y = T(k) + 2 + p[1] * (B(k) - T(k) - 3); g.fillStyle = p[1] > .5 ? 'rgba(146,172,210,' + p[2] * .7 + ')' : 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(p[0], y, .7, 0, 7); g.fill(); });
      g.restore();
      g.beginPath(); g.moveTo(a * STEP, edge(s, a * STEP)); line(T, a, b, 1, 0); g.strokeStyle = 'rgba(134,160,200,.42)'; g.lineWidth = .8; g.stroke();
      g.beginPath(); g.moveTo(a * STEP, edge(s, a * STEP) + 1.4); line(T, a, b, 1, 1.5); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 1.3; g.stroke();
    }
  }

  const addDust = (x, y, vx, vy, r, life) => { if (dust.length < 340) dust.push({ x, y, vx, vy, r, l: life, L: life, w: R() * 6.28 }); };
  const addClump = (x, y, vx, vy, r, on) => { if (clumps.length < 90) clumps.push({ x, y, vx, vy, r, a: R() * 6.28, b: blobs[R() * blobs.length | 0], on: on || null, l: 4, hits: 0 }); };

  // 눈 허물기: x 둘레를 파내고, 파낸 양만큼 눈덩이 · 눈가루로
  function knock(s, px, vx, wide, k) {
    if (still) return;
    const c = col(s, px), w = Math.ceil(wide / STEP); let m = 0;
    for (let i = Math.max(0, c - w); i <= Math.min(s.n - 1, c + w); i++) { const u = 1 - ((i - c) / (w + .5)) ** 2, cut = s.h[i] * k * u * (.8 + R() * .2); s.h[i] -= cut; m += cut * STEP; }
    if (m < 3) return; s.hot = 1.1; s.quiet = 5; s.dirty = true;
    const from = Math.max(2, px - wide * .8), to = Math.min(s.w - 2, px + wide * .8), X = () => from + R() * (to - from), dir = Math.sign(vx) || (R() < .5 ? -1 : 1), sp = Math.abs(vx);
    let left = m * .75;
    while (left > 4) {
      const r = 1.5 + R() * R() * 3.4, x = X(); left -= r * r * 3.4;
      if (R() < .2) addClump(s.x + x, top(s, x) - r, dir * (40 + R() * 150 + sp * .12), 0, r + .5, s);              // 모서리를 따라 구름
      else addClump(s.x + x, s.y + edge(s, x) - r * .5 - R() * 5, vx * .13 + (R() - .5) * 90, 40 - R() * R() * 210, r);    // 앞으로 떨어짐
    }
    for (let i = Math.min(26, m / 6 + 3); i > 0; i--) { const x = X(); addDust(s.x + x, s.y + edge(s, x) - R() * 7, vx * .16 + (R() - .5) * 90, -R() * 95, .7 + R() * 1.7, .5 + R() * .9); }
    wake();
  }

  function settle(s, x, r) { const c = col(s, x), w = Math.max(2, Math.ceil(r * 1.2)); for (let i = c - w; i <= c + w; i++) if (i > 0 && i < s.n - 1 && s.t[i] > .5) s.h[i] = Math.min(s.max * 1.35, s.h[i] + r * .55 * (1 - Math.abs(i - c) / (w + 1))); s.dirty = true; s.hot = Math.max(s.hot, .3); }

  function step(dt) {
    for (const s of shelves) {
      if (s.hot <= 0) continue; s.hot -= dt; s.dirty = true;
      for (let q = 0; q < 2; q++) for (let i = 1; i < s.n; i++) { const d = s.h[i] - s.h[i - 1], o = Math.abs(d) - 1.5; if (o > 0) { const mv = o * .24 * Math.sign(d); s.h[i] -= mv; s.h[i - 1] += mv; if (o > 2.4 && R() < .05) addDust(s.x + i * STEP, top(s, i * STEP), -Math.sign(d) * 26, -14, .9, .5); } }
    }
    for (const c of clumps) {
      c.l -= dt;
      if (c.on) {   // 모서리 위를 구르는 중
        const s = c.on, x0 = c.x - s.x; 
        const x1 = clamp(x0 + Math.sign(c.vx) * 5, 0, s.w), sl = (top(s, x1) - top(s, x0)) / 5 * Math.sign(c.vx);
        c.vx += clamp(sl, -1.2, 1.2) * 420 * dt; c.vx *= Math.exp(-.75 * dt); c.x += c.vx * dt; c.a += c.vx / c.r * dt;
        const x = c.x - s.x;
        if (x < s.r * .3 || x > s.w - s.r * .3) { c.on = null; c.vy = 30; c.vx *= .75; continue; }
        const i = col(s, x), ty = top(s, x) - c.r * .82; c.y += (ty - c.y) * Math.min(1, 22 * dt);
        if (s.h[i] > 2.5) { s.h[i] -= Math.min(s.h[i], 16 * dt); if (c.r < 6.2) c.r += 1.5 * dt; s.dirty = true; if (R() < 7 * dt) addDust(c.x, c.y + c.r * .5, c.vx * .2, -22 - R() * 30, .9, .5); }
        if (Math.abs(c.vx) < 9) { settle(s, x, c.r); c.l = 0; }
        else if (c.l < 1) { c.on = null; c.vy = -30; c.l = 3; }   // 오래 구르면 앞으로 툭
      } else {
        const oy = c.y; c.vy += G * dt * .62; c.vy = Math.min(c.vy, 720); c.x += c.vx * dt; c.y += c.vy * dt; c.a += (c.vx / c.r * .5 + Math.sign(c.vx || 1) * 5) * dt;
        if (R() < 5 * dt) addDust(c.x, c.y, 0, 15, .7 + R() * .6, .4);
        if (c.vy > 0) for (const s of shelves) {
          const x = c.x - s.x; if (x < s.r * .4 || x > s.w - s.r * .4) continue;
          const ty = top(s, x) - c.r * .8; if (oy > ty || c.y < ty) continue;
          c.y = ty; c.hits++; const v = c.vy; for (let i = 0; i < 4; i++) addDust(c.x, c.y + c.r, (R() - .5) * 130, -R() * 80, .8 + R(), .45 + R() * .3);
          if (c.r < 2.1 || c.hits > 2) { settle(s, x, c.r); c.l = 0; } else if (v > 260) { c.vy = -v * .24; c.vx = c.vx * .8 + (R() - .5) * 70; } else { c.on = s; c.vy = 0; if (Math.abs(c.vx) < 30) c.vx = (R() < .5 ? -1 : 1) * (32 + R() * 50); }
          break;
        }
        if (c.y - scrollY > innerHeight + 20) c.l = 0;
      }
    }
    for (const d of dust) { d.l -= dt; const k = Math.exp(-2.6 * dt); d.vx = d.vx * k + Math.sin(d.w + d.l * 7) * 12 * dt; d.vy = d.vy * k + 290 * dt; d.x += d.vx * dt; d.y += d.vy * dt; }
    clumps = clumps.filter(c => c.l > 0); dust = dust.filter(d => d.l > 0);
  }

  function draw() {
    pg.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (drawn) pg.clearRect(0, 0, innerWidth, innerHeight); drawn = !!(clumps.length || dust.length); if (!drawn) return;
    const X = scrollX, Y = scrollY;
    for (const d of dust) { pg.globalAlpha = Math.min(1, d.l / d.L * 1.5) * .95; const r = d.r * 2; pg.drawImage(puff, d.x - X - r, d.y - Y - r, r * 2, r * 2); }
    pg.globalAlpha = 1;
    for (const c of clumps) { const f = ((c.a / 6.283 * FR | 0) % FR + FR) % FR, r = c.r * 1.25; pg.globalAlpha = c.on ? 1 : Math.min(1, c.l * 2); pg.drawImage(c.b[f], c.x - X - r, c.y - Y - r, r * 2, r * 2); }
    pg.globalAlpha = 1;
  }

  function loop(now) {
    raf = 0; let dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    while (dt > 0) { const q = Math.min(dt, 1 / 60); step(q); dt -= q; }
    shelves.forEach(s => { if (s.dirty) { s.dirty = false; paint(s); } }); draw();
    if (clumps.length || dust.length || drawn || shelves.some(s => s.hot > 0)) raf = requestAnimationFrame(loop);
  }
  function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } if (!regrow) regrow = setInterval(grow, 400); }

  // 손을 떼고 5초 뒤부터 약 40초에 걸쳐 조용히 다시 쌓임. 다 쌓이면 시계도 멈춤
  function grow() {
    if (document.hidden) return; let busy = false;
    for (const s of shelves) { if (s.quiet > 0) { s.quiet -= .4; busy = true; continue; } let ch = false; for (let i = 0; i < s.n; i++) { const d = s.t[i] - s.h[i]; if (Math.abs(d) > .02) { s.h[i] += clamp(d, -.12, s.max / 100 + .01); ch = true; } } if (ch) { paint(s); busy = true; } }
    if (!busy) { clearInterval(regrow); regrow = 0; }
  }

  const mine = el => !!(shelves.length && el && el.closest && (el === document.body || el === document.documentElement || el.closest('#main,.top')));   // 위에 뜬 창 안에서는 반응 안 함
  function move(e) {
    if (e.pointerType === 'touch') return;   // 손가락은 아래 touch 에서
    if (!mine(e.target)) { ptr = null; return; }
    const x = e.pageX, y = e.pageY, t = e.timeStamp, p = ptr && t - ptr.t < 250 ? ptr : { x, y, t: t - 16 }, dt = Math.max(8, t - p.t) / 1000, vx = clamp((x - p.x) / dt, -900, 900), len = Math.hypot(x - p.x, y - p.y), n = Math.min(80, Math.ceil(len / 9)) || 1;
    for (const s of shelves) {
      if (Math.max(x, p.x) < s.x - 6 || Math.min(x, p.x) > s.x + s.w + 6) { s.in = false; continue; }
      if (!(Math.max(y, p.y) < s.y - s.max - 9 || Math.min(y, p.y) > s.y + 15)) for (let i = 1; i <= n; i++) { const qx = p.x + (x - p.x) * i / n - s.x, qy = p.y + (y - p.y) * i / n; if (qx < 0 || qx > s.w) continue; const sy = s.y + edge(s, qx); if (qy > sy - s.max - 8 && qy < sy + 13) knock(s, qx, vx, 13, .82); }
      const inn = x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.H;
      if (inn && !s.in) knock(s, x - s.x, vx * .4, 24, .4);   // 칸에 막 들어서면 살짝 흘러내림
      s.in = inn;
    }
    ptr = { x, y, t };
  }

  // 휴대폰 (12/27 소장님 「치우기가 쉽지 않네」): 눈을 콕 짚지 않아도 ① 칸 어디든 옆으로 쓸면 그 위 눈이 ② 화면을 내리면 흔들려서 떨어짐
  //   듣기만 하므로(passive) 화면 내리기 · 단추 누르기는 그대로
  let fin = null, touched = -1e9, sy = 0, acc = 0;
  function swipe(e, first) {
    const f = e.touches[0]; if (!f || e.touches.length > 1 || !mine(e.target)) { fin = null; return; }
    const x = f.pageX, y = f.pageY, t = e.timeStamp, p = !first && fin ? fin : { x, y, t: t - 16 }; touched = performance.now();
    const dx = x - p.x, dy = f.clientY - (p.cy === undefined ? f.clientY : p.cy), side = Math.abs(dx) > 1.5 && Math.abs(dx) > Math.abs(dy) * .8, vx = clamp(dx / (Math.max(8, t - p.t) / 1000), -700, 700), n = Math.min(20, Math.ceil(Math.abs(dx) / 16)) || 1;
    for (const s of shelves) {
      if (y < s.y - 30 || y > s.y + s.H || !(side || Math.abs(y - s.y) < 30)) continue;
      for (let i = 1; i <= n; i++) { const qx = p.x + dx * i / n - s.x; if (qx > -10 && qx < s.w + 10) knock(s, clamp(qx, 0, s.w), vx, 26, .8); }
    }
    fin = { x, y, t, cy: f.clientY };
  }
  function shake() {
    const y = scrollY, d = Math.abs(y - sy); sy = y; if (performance.now() - touched > 1500 || !shelves.length) return;
    acc = Math.min(acc + d, 150);
    for (; acc >= 50; acc -= 50) for (const s of shelves) if (s.y > y - 10 && s.y < y + innerHeight) knock(s, R() * s.w, 0, 30, .5);
  }

  // 칸 자리 다시 재기: 첫 화면은 새 숫자가 올 때마다 판을 새로 만듦 → 허물어진 모양 · 떨어지는 눈은 그대로 이어 줌
  let sig = '', ro = null, wait = 0;
  function sync() {
    wait = 0; const els = pileOn(Date.now(), Q) ? PICK.map(q => document.querySelector(q)) : [];
    const dp = Math.min(2, devicePixelRatio || 1), g = dp + '|' + innerWidth + '|' + innerHeight + '|' + els.map(e => { if (!e) return '-'; const b = e.getBoundingClientRect(); return [b.left + scrollX, b.top + scrollY, b.width, b.height].map(v => v.toFixed(1)).join(); }).join('|');
    if (ro) { ro.disconnect(); els.forEach(e => e && ro.observe(e)); const m = document.getElementById('main'), t = document.querySelector('.top'); if (m) ro.observe(m); if (t) ro.observe(t); }
    if (g === sig) return; sig = g;
    const old = shelves; dpr = dp; old.forEach(s => s.c.remove());
    if (pc.width !== Math.ceil(innerWidth * dpr) || pc.height !== Math.ceil(innerHeight * dpr)) { pc.width = Math.ceil(innerWidth * dpr); pc.height = Math.ceil(innerHeight * dpr); pc.style.width = innerWidth + 'px'; pc.style.height = innerHeight + 'px'; }
    shelves = els.map((e, i) => e && shelf(e, i)).filter(Boolean);
    for (const s of shelves) {
      const o = old.find(x => x.key === s.key); s.h.set(s.t);
      if (o) { for (let i = 0; i < s.n; i++) { const k = Math.round(i * (o.n - 1) / (s.n - 1)); if (o.t[k] > 0) s.h[i] = Math.min(s.max * 1.35, s.t[i] * o.h[k] / o.t[k]); } s.hot = o.hot; s.quiet = o.quiet; s.in = o.in; }
      paint(s);
    }
    clumps.forEach(c => { if (c.on) c.on = shelves.find(s => s.key === c.on.key) || null; });
    if (!shelves.length) { clumps = []; dust = []; pg.setTransform(1, 0, 0, 1, 0, 0); pg.clearRect(0, 0, pc.width, pc.height); }
    else if (!still && shelves.some(s => s.h.some((v, i) => Math.abs(v - s.t[i]) > .02))) wake();
  }
  const later = () => { if (!wait) wait = requestAnimationFrame(sync); };

  sprites();
  const st = document.createElement('style'); st.textContent = '.snowp{left:0;top:0;pointer-events:none;transition:opacity .3s}body.boot .snowp{opacity:0}@media print{.snowp{display:none}}'; document.head.appendChild(st);
  layer = document.createElement('div'); layer.style.cssText = 'position:absolute;width:0;height:0;z-index:5';
  pc = mk(1, 1); pg = pc.getContext('2d'); pc.style.cssText = 'position:fixed;z-index:6';
  [layer, pc].forEach(x => { x.className = 'snowp'; x.setAttribute('aria-hidden', 'true'); document.body.appendChild(x); });
  ro = new ResizeObserver(later);
  new MutationObserver(later).observe(document.getElementById('main') || document.body, { childList: true });
  new MutationObserver(later).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  addEventListener('resize', later); if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
  const out = () => { ptr = null; shelves.forEach(s => { s.in = false; }); };
  addEventListener('pointermove', move, { passive: true });
  addEventListener('touchstart', e => swipe(e, true), { passive: true });
  addEventListener('touchmove', e => swipe(e, false), { passive: true });
  ['touchend', 'touchcancel'].forEach(k => addEventListener(k, () => { fin = null; touched = performance.now(); }, { passive: true }));
  addEventListener('scroll', shake, { passive: true });
  document.documentElement.addEventListener('pointerleave', out);
  sync();
  window.__pile = () => ({ n: shelves.length, balls: clumps.length, dust: dust.length, idle: !raf && !regrow, snow: shelves.map(s => Math.round(s.h.reduce((a, b) => a + b, 0))) });   // 시험용
}
