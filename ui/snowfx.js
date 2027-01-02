// ❄ 바다에 내리는 함박눈 (2027-01-02 소장님 고름, 「비보다 리얼리티가 떨어짐」 → 시안 1) — herofx.js 가 부름
//   먼 눈은 잘고 느리게, 가운데는 또렷한 송이, 코앞은 초점이 나간 큰 송이. 송이마다 모양이 다르고 팔랑거리며, 바다에 닿으면 녹음
export function makeSnow(g, W, H, mode, line) {
  const R = Math.random, k = Math.max(.34, Math.min(1.5, W * H / 540000)), sea = H - Math.min(64, H * .17), P = []; let t = 0, Q = [];
  // 눈송이 도장: 작은 얼음 덩이가 뭉친 울퉁불퉁한 모양 (soft = 가까워서 흐린 것)
  const stamp = soft => {
    const S = 64, c = document.createElement('canvas'); c.width = c.height = S; const q = c.getContext('2d');
    const dot = (x, y, s, o) => { const l = q.createRadialGradient(x, y, 0, x, y, s); l.addColorStop(0, `rgba(255,255,255,${o})`); l.addColorStop(.4, `rgba(252,253,255,${o * .62})`); l.addColorStop(1, 'rgba(236,243,255,0)'); q.fillStyle = l; q.fillRect(0, 0, S, S); };
    dot(S / 2, S / 2, S * (soft ? .46 : .4), soft ? .5 : .42);
    for (let i = 0; i < (soft ? 7 : 9); i++) { const a = R() * 6.28, r = (.2 + R() * .8) * S * (soft ? .16 : .2); dot(S / 2 + Math.cos(a) * r, S / 2 + Math.sin(a) * r * .8, S * (soft ? .2 + R() * .1 : .1 + R() * .1), soft ? .22 : .7); }
    return c;
  };
  const A = Array.from({ length: 8 }, () => stamp(false)), B = Array.from({ length: 5 }, () => stamp(true));
  const add = (n, f) => { for (let i = 0; i < Math.round(n * k); i++) P.push(Object.assign({ x: R() * (W + 80) - 40, y: R() * H, f: R() * 6.28, q: .012 + R() * .028, w: (R() - .5) * .05, o: R() * 6.28, i: R() * 8 | 0 }, f())); };
  add(210, () => { const z = R() * .3; return { l: 0, z, s: .6 + z * 2.2, v: .55 + z * 1.5, a: .28 + z * 1.1 }; });
  add(105, () => { const z = .35 + R() * .4; return { l: 1, z, s: 2.1 + (z - .35) * 9.5 * (.45 + R() * .55), v: 1.05 + (z - .35) * 2.6 + R() * .3, a: .62 + R() * .36 }; });
  add(11, () => ({ l: 2, z: 1, s: 12 + R() * 13, v: 2.9 + R() * 1, a: .26 + R() * .18 }));
  P.sort((a, b) => a.z - b.z); P.forEach(p => { p.e = sea + (.15 + p.z * .85) * R() * (H - sea); });
  const frame = () => {
    g.clearRect(0, 0, W, H); t++;
    for (let i = 0; i < 3; i++) { const x = W * (.18 + i * .34) + Math.sin(t * .0014 + i * 2) * W * .07, y = H * (i * .05), q = g.createRadialGradient(x, y, 0, x, y, W * .3); q.addColorStop(0, 'rgba(176,194,222,.12)'); q.addColorStop(1, 'rgba(176,194,222,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); }
    const s = g.createLinearGradient(0, sea - 18, 0, H); s.addColorStop(0, 'rgba(168,190,222,0)'); s.addColorStop(.3, 'rgba(168,190,222,.14)'); s.addColorStop(1, 'rgba(10,24,50,.12)'); g.fillStyle = s; g.fillRect(0, sea - 18, W, H - sea + 18);
    // 바람: 늘 조금 불다가 가끔 조금 세게 (모든 눈이 같이 쏠리고, 가까울수록 크게)
    const gust = Math.pow(Math.max(0, Math.sin(t * .0052) * .6 + Math.sin(t * .0137 + 1) * .4), 2), wx = -(.22 + gust * .85);
    P.forEach(p => {
      p.f += p.q; p.o += p.w;
      const eddy = Math.sin(p.y * .012 + t * .011 + p.x * .004), fl = Math.sin(p.f) * (p.l === 2 ? .5 : .62) + Math.sin(p.f * 2.3 + p.o) * .22;
      p.x += (wx + eddy * .32) * (.35 + p.z * 1.05) + fl * (.3 + p.z); p.y += p.v * (1 + Math.cos(p.f * 2) * .16);
      if (p.y > (p.l === 2 ? H + p.s : p.e)) { if (p.l === 1 && Q.length < 50) Q.push({ x: p.x, y: p.y, s: p.s, k: 1, i: p.i }); p.y = -p.s - R() * 30; p.x = R() * (W + 120) - 40; }
      if (p.x < -40) p.x += W + 80; else if (p.x > W + 90) p.x -= W + 90;
      if (!p.l) { g.fillStyle = `rgba(226,236,252,${p.a})`; g.beginPath(); g.arc(p.x, p.y, p.s, 0, 7); g.fill(); return; }
      const z = p.s * (p.l === 2 ? 1 : 1.7);
      g.save(); g.globalAlpha = p.a; g.translate(p.x, p.y); g.rotate(p.o); g.scale(1, .62 + .38 * Math.abs(Math.cos(p.o * 1.3))); g.drawImage(p.l === 2 ? B[p.i % 5] : A[p.i], -z, -z, z * 2, z * 2); g.restore();
    });
    Q = Q.filter(q => (q.k -= .045) > 0); Q.forEach(q => { const z = q.s * 1.7; g.globalAlpha = q.k * .5; g.drawImage(A[q.i], q.x - z, q.y - z * .32, z * 2, z * .64); }); g.globalAlpha = 1;
  };
  for (let i = 0; i < 60; i++) frame();
  return { frame, W, H, sea: line };
}
