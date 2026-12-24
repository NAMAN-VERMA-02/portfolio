// The glass between the visitor and the scene: where they hit it, it cracks, splinters fly, and it heals. Plain 2D canvas, so
// it works with or without 3D.
const TINTS = ['#fff3df', '#f7e0b0', '#f6a785', '#d96a8f', '#8fd4c9', '#5d86d7'];
const pick = (a, b) => a + Math.random() * (b - a);

export function shatter(canvas) {
  const g = canvas.getContext('2d');
  let blows = [], clean = true;
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = canvas.clientWidth * d;
    canvas.height = canvas.clientHeight * d;
    g.setTransform(d, 0, 0, d, 0, 0);
  };
  new ResizeObserver(size).observe(canvas);

  return {
    // x, y in CSS pixels of the canvas; power about 0.5 to 1.7
    hit(x, y, power) {
      const reach = Math.hypot(canvas.clientWidth, canvas.clientHeight) * 0.26 * power, turn = Math.random() * 6.3, n = Math.round(9 + power * 4);
      const rays = Array.from({ length: n }, (_, i) => {
        const a = turn + ((i + pick(-0.32, 0.32)) / n) * Math.PI * 2, far = reach * pick(0.45, 1), pts = [[x, y]];
        for (let k = 1; k <= 5; k++) { const r = (far * k) / 5, b = a + pick(-0.13, 0.13); pts.push([x + Math.cos(b) * r, y + Math.sin(b) * r]); }
        return pts;
      });
      const bits = Array.from({ length: Math.round(16 + power * 14) }, () => {
        const a = Math.random() * 6.3, v = pick(120, 760) * power, s = pick(5, 26) * (0.6 + power * 0.5);
        return { x: x + Math.cos(a) * 14, y: y + Math.sin(a) * 14, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 140, r: Math.random() * 6.3, vr: pick(-9, 9), tint: TINTS[(Math.random() * TINTS.length) | 0], pts: [0, 1, 2].map((k) => { const b = k * 2.1 + pick(-0.5, 0.5); return [Math.cos(b) * s * pick(0.5, 1.2), Math.sin(b) * s * pick(0.5, 1.2)]; }) };
      });
      blows = [{ age: 0, rays, bits }, ...blows].slice(0, 3);
    },
    draw(dt) {
      if (!blows.length) {
        if (!clean) g.clearRect(0, 0, canvas.width, canvas.height);
        clean = true;
        return;
      }
      clean = false;
      g.clearRect(0, 0, canvas.width, canvas.height);
      blows.forEach((b) => {
        b.age += dt;
        const run = Math.min(1, b.age * 9), left = Math.max(0, 1 - b.age / 1.5); // the cracks shoot out at once and close slowly
        g.lineJoin = 'round';
        g.strokeStyle = `rgba(255, 246, 230, ${0.85 * left})`;
        b.rays.forEach((pts, i) => {
          const upTo = Math.max(1, Math.round(run * 5));
          g.lineWidth = 1.8 * left + 0.3;
          g.beginPath();
          pts.slice(0, upTo + 1).forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
          const next = b.rays[(i + 1) % b.rays.length]; // two rings tie the rays together
          [2, 4].forEach((k) => { if (k <= upTo && (i + k) % 3) { g.moveTo(...pts[k]); g.lineTo(...next[k]); } });
          g.stroke();
        });
        b.bits.forEach((s) => {
          s.vy += 1500 * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.r += s.vr * dt;
          const c = Math.cos(s.r), n = Math.sin(s.r), wink = 0.35 + 0.65 * Math.abs(Math.cos(s.r * 2)); // glass flashes as it turns
          const left = Math.max(0, 1 - b.age / 1.7);
          g.globalAlpha = left * wink * 0.6;
          g.fillStyle = s.tint;
          g.beginPath();
          s.pts.forEach(([px, py], k) => { const X = s.x + px * c - py * n, Y = s.y + px * n + py * c; if (k) g.lineTo(X, Y); else g.moveTo(X, Y); });
          g.closePath();
          g.fill();
          g.globalAlpha = left * (0.4 + 0.6 * wink); // the cut edge catches the light
          g.lineWidth = 1;
          g.stroke();
        });
        g.globalAlpha = 1;
      });
      blows = blows.filter((b) => b.age < 1.7);
    },
  };
}
