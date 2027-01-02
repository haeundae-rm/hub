// 계절 그림 (2027-01-02 소장님 고름): petal 봄 벚꽃잎 · glint 바다 윤슬 · sunset 가을 노을빛 — herofx.js 가 날짜와 날씨를 보고 부름
//   sea = 수평선 높이(그래프 바닥선). 1/30초마다 frame() 한 번. 십자 별빛은 안 씀 (12/24 소장님 「촌스러움」)
export function makeSeason(g, W, H, mode, sea) {
  const R = Math.random, wide = W > 700, sun = W * (wide ? .62 : .66); let t = 0, P = [];
  const glow = (x, y, r, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(.5, `rgba(${c},${a * .3})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(0, 0, W, H); };
  if (mode === 'petal') P = Array.from({ length: wide ? 34 : 16 }, () => { const z = R(); return { x: R() * W, y: R() * H, z, s: 3.2 + z * z * 5.6, v: .28 + z * .55, r: R() * 6.28, w: .008 + R() * .016, f: R() * 6.28, q: .018 + R() * .03, a: .34 + z * .5, c: R() }; });
  else { const n = Math.round((wide ? 620 : 210) * (mode === 'sunset' ? .45 : 1)); P = Array.from({ length: n }, () => { const k = Math.pow(R(), 1.25), y = sea + k * (H - sea), sp = (W * (mode === 'sunset' ? .035 : .07) + k * W * (mode === 'sunset' ? .13 : .30)), u = (R() + R() + R()) / 1.5 - 1; return { x: sun + u * sp * 1.5, y, k, l: 1.6 + k * (mode === 'sunset' ? 15 : 11) * (.3 + R() * .7), f: R() * 6.28, q: .025 + R() * .06, e: 1 - Math.abs(u) * .55 }; }); }
  function petal(s, c) {
    const q = g.createLinearGradient(0, -s, 0, s); q.addColorStop(0, c > .5 ? '#FFEFF4' : '#FFE3EB'); q.addColorStop(1, c > .5 ? '#F7B9CB' : '#F2A6BE'); g.fillStyle = q;
    g.beginPath(); g.moveTo(0, s); g.bezierCurveTo(-s * .95, s * .35, -s * .8, -s * .75, -s * .22, -s); g.lineTo(0, -s * .72); g.lineTo(s * .22, -s); g.bezierCurveTo(s * .8, -s * .75, s * .95, s * .35, 0, s); g.fill();
  }
  const frame = () => {
    g.clearRect(0, 0, W, H); t++;
    if (mode === 'petal') {
      glow(W * .8, -H * .1, Math.min(W, 900) * .55, '246,186,206', .16);
      const wind = .45 + Math.sin(t * .006) * .25 + Math.sin(t * .017) * .12;
      P.forEach(p => {
        p.f += p.q; p.r += p.w; p.y += p.v * (1 + Math.sin(p.f) * .35); p.x -= (wind + Math.sin(p.f * .8) * .5) * (.5 + p.z);
        if (p.y > H + 12 || p.x < -14) { if (R() < .55) { p.x = R() * (W + 120); p.y = -12; } else { p.x = W + 12; p.y = R() * H * .7; } }
        g.save(); g.translate(p.x, p.y); g.rotate(p.r + Math.sin(p.f) * .5); g.scale(.28 + .72 * Math.abs(Math.cos(p.f * .7)), 1); g.globalAlpha = p.a; petal(p.s, p.c); g.restore();
      });
      return;
    }
    const au = mode === 'sunset';
    if (au) { const q = g.createLinearGradient(0, 0, 0, sea); q.addColorStop(0, 'rgba(70,50,90,.10)'); q.addColorStop(.55, 'rgba(190,104,84,.10)'); q.addColorStop(1, 'rgba(240,160,90,.30)'); g.fillStyle = q; g.fillRect(0, 0, W, sea); glow(sun, sea, W * (wide ? .3 : .7), '255,186,104', .34); }
    else { glow(sun, -H * .3, H * 1.5, '255,232,178', .20); }
    const s = g.createLinearGradient(0, sea, 0, H); if (au) { s.addColorStop(0, 'rgba(44,40,72,.62)'); s.addColorStop(1, 'rgba(18,34,66,.55)'); } else { s.addColorStop(0, 'rgba(96,158,206,.34)'); s.addColorStop(.35, 'rgba(58,116,172,.26)'); s.addColorStop(1, 'rgba(24,70,120,.20)'); }
    g.fillStyle = s; g.fillRect(0, sea, W, H - sea);
    if (!au) { const h = g.createLinearGradient(0, sea - H * .16, 0, sea); h.addColorStop(0, 'rgba(150,196,232,0)'); h.addColorStop(1, 'rgba(150,196,232,.13)'); g.fillStyle = h; g.fillRect(0, sea - H * .16, W, H * .16); g.save(); g.translate(sun, sea + (H - sea) * .5); g.scale(1, .3); const c = g.createRadialGradient(0, 0, 0, 0, 0, W * (wide ? .24 : .5)); c.addColorStop(0, 'rgba(255,240,205,.20)'); c.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = c; g.fillRect(-W, -H, W * 2, H * 2); g.restore(); } g.fillStyle = au ? 'rgba(255,206,150,.34)' : 'rgba(210,232,252,.12)'; g.fillRect(0, sea, W, 1);
    g.lineCap = 'round';
    P.forEach(p => {
      p.f += p.q; const b = Math.sin(p.f), a = Math.pow(Math.max(0, b), 2.4) * p.e * (.34 + p.k * .5) * (W > 950 ? 1 : .55); if (a < .02) return;
      const x = p.x + Math.sin(t * .012 + p.y * .2) * (1 + p.k * 4), l = p.l * (.5 + b * .5); g.strokeStyle = au ? `rgba(255,${196 - p.k * 20 | 0},${128 - p.k * 20 | 0},${a})` : `rgba(255,${248 - p.k * 8 | 0},${226 - p.k * 20 | 0},${a})`;
      g.lineWidth = .7 + p.k * 1.3; g.beginPath(); g.moveTo(x - l / 2, p.y); g.quadraticCurveTo(x, p.y - .8, x + l / 2, p.y); g.stroke();
      if (!au && b > .96 && p.k > .2) { g.strokeStyle = `rgba(255,255,248,${(b - .96) / .04 * (W > 950 ? .9 : .45)})`; g.lineWidth = 1 + p.k * .9; g.beginPath(); g.moveTo(x - l * .22, p.y - .3); g.lineTo(x + l * .22, p.y - .3); g.stroke(); }
    });
  };
  for (let i = 0; i < 30; i++) frame();
  return { frame, W, H, sea };
}
