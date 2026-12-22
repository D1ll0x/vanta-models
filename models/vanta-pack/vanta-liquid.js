// Proxy's family: liquid blobs that melt together (his metaballs, blob.py), each with its own shape, material and moves.
// Same draw(ctx, S) as vanta-models.js. The shape is computed on a small grid and scaled up, like Proxy does it.
const TAU = 2 * Math.PI, { sin, cos, abs, max, min, PI, sqrt, hypot } = Math;
const G = 150, SPAN = 380, PX = SPAN / G;          // grid cells, and the units they cover
const clamp = x => x < 0 ? 0 : x > 1 ? 1 : x;
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const rgb = (c, a = 1) => `rgba(${c.map(Math.round).join(',')},${a})`;
const WHITE = [255, 255, 255], BLACK = [0, 0, 0];
const s2 = x => sin(PI * x) ** 2;
let grid, gx2d, pic;

// an angle that keeps going, faster while he thinks (kept per canvas)
export const run = (S, k, slow, fast) => {
  const dt = max(0, min(0.1, S.t - (S.mem[k + 't'] ?? S.t))); S.mem[k + 't'] = S.t;
  return S.mem[k] = (S.mem[k] ?? 0) + dt * (slow + (fast - slow) * S.think);
};
export const hue = (c, deg) => {   // turn a colour's hue; white and grey stay as they are
  const a = deg * PI / 180, k = cos(a), s = sin(a), [r, g, b] = c, w = 1 / 3, q = sqrt(w);
  const m = [k + (1 - k) * w, w * (1 - k) - q * s, w * (1 - k) + q * s];
  return [m[0] * r + m[1] * g + m[2] * b, m[2] * r + m[0] * g + m[1] * b, m[1] * r + m[2] * g + m[0] * b].map(v => max(0, min(255, v)));
};

// balls: [x, y, r]. mat: glass (Proxy's own look) | metal | bubble | aura. square: the balls are soft squares. turn: rad
function liquid(ctx, S, balls, { mat = 'glass', square = false, turn = 0, colors, spec = true } = {}) {
  if (!grid) {
    grid = document.createElement('canvas'); grid.width = grid.height = G;
    gx2d = grid.getContext('2d'); pic = gx2d.createImageData(G, G);
  }
  const d = pic.data, n = balls.length, c = S.c, ang = turn + S.roll, ca = cos(ang), sa = sin(ang);
  const edge = mix(c, BLACK, 0.32), core = mix(c, WHITE, 0.38), [ax, ay, ar] = balls[0];
  const hx = ax * ca - ay * sa - ar * 0.3, hy = ax * sa + ay * ca - ar * 0.38, hr = ar * 0.42;
  let o = 0;
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++, o += 4) {
    const X = (i + 0.5) * PX - SPAN / 2, Y = (j + 0.5) * PX - SPAN / 2, x = X * ca + Y * sa, y = Y * ca - X * sa;
    let f = 0, u = 0, v = 0;
    for (let k = 0; k < n; k++) {
      const b = balls[k], dx = x - b[0], dy = y - b[1], rr = b[2] * b[2];
      if (square) {
        const x2 = dx * dx, y2 = dy * dy, q = sqrt(x2 * x2 + y2 * y2) + 1, w = rr / q; f += w;
        const g = 2 * w / (q * q); u -= g * x2 * dx; v -= g * y2 * dy;
      } else { const q = dx * dx + dy * dy + 1, w = rr / q; f += w; const g = 2 * w / q; u -= g * dx; v -= g * dy; }
    }
    if (f < 0.4) { d[o + 3] = 0; continue; }
    const gl = hypot(u, v) + 1e-6, body = clamp((f - 1) / (gl * PX) + 0.5);
    let glow = clamp((f - 0.42) / 0.58); glow = Math.round(glow * glow * 9) / 9 * 0.46;   // stepped, like his screen
    let r = c[0] * 0.9, g = c[1] * 0.9, b = c[2] * 0.9, A = 1;
    if (mat === 'aura') {
      const m = clamp(0.5 + (X * 0.7 + Y) / 170 + 0.22 * sin(S.t * 0.9 + X / 60)), w = m < 0.5 ? m * 2 : m * 2 - 1, p = colors[m < 0.5 ? 0 : 1], t = colors[m < 0.5 ? 1 : 2];
      r = p[0] + (t[0] - p[0]) * w; g = p[1] + (t[1] - p[1]) * w; b = p[2] + (t[2] - p[2]) * w;
    }
    if (body > 0) {
      const s = clamp((f - 1) / 2.4) ** 0.75; let R, Gn, B, white = 0;
      if (mat === 'metal') {
        const z = 0.1 + 0.9 * sqrt(max(0, f - 1) / (max(0, f - 1) + 0.9)), l = sqrt(1 - z * z);        // the surface leans outward at the rim
        const nx = -(u * ca - v * sa) / gl * l, ny = -(u * sa + v * ca) / gl * l, ry = 2 * z * ny, rx = 2 * z * nx;
        let e = ry < 0 ? 0.62 + 0.5 * clamp(-ry * 1.1) - 0.45 * clamp(1 - abs(ry + 0.5) * 5) : 0.6 - 0.62 * clamp(ry * 2.4) + 0.6 * clamp((ry - 0.55) * 2.6);
        e = clamp(e - 0.16 * rx + 0.1 * z); white = clamp((e - 0.72) * 2.4);
        R = c[0] * (0.1 + 0.95 * e); Gn = c[1] * (0.1 + 0.95 * e); B = c[2] * (0.1 + 0.95 * e);
      } else if (mat === 'bubble') {
        const rim = (1 - s) ** 3; A = 0.13 + 0.87 * rim; white = 0.35 * rim; [R, Gn, B] = c;
      } else {
        const q = Math.round(s * 7) / 7;
        if (mat === 'aura') {
          const k = 0.7 + 0.3 * q; R = r * k; Gn = g * k; B = b * k; white = 0.42 * q;
        } else { R = edge[0] + (core[0] - edge[0]) * q; Gn = edge[1] + (core[1] - edge[1]) * q; B = edge[2] + (core[2] - edge[2]) * q; }
      }
      if (spec && mat !== 'metal') { const e = 1 - ((X - hx) ** 2 + ((Y - hy) * 1.25) ** 2) / (hr * hr); if (e > 0) { const w = Math.round(e ** 1.6 * 6) / 6 * 0.5; white += (1 - white) * w; if (A < w) A = w; } }
      R += (255 - R) * white; Gn += (255 - Gn) * white; B += (255 - B) * white;
      r += (R - r) * body; g += (Gn - g) * body; b += (B - b) * body;
    }
    d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255 * (glow + (A - glow) * body);
  }
  gx2d.putImageData(pic, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(grid, -SPAN / 2, -SPAN / 2, SPAN, SPAN);
}

// Proxy's moves for a core with n drops: breathing, pushing out when he listens, flying round when he thinks, his voice
function drops(S, key, n, { dir = 1, core = 66, sat = 31, orbit = 39, far = 1.3, slow = 0.85, fast = 5.2 } = {}) {
  const t = S.t, a = run(S, key, slow, fast) * dir, out = s2(t / 1.2) * S.think, li = s2(t / 2) * S.listen;
  const c = core * (1 + 0.04 * s2(t / 2.4) + 0.08 * li * abs(sin(TAU * t)) + 0.13 * S.amp - 0.05 * out), o = orbit * (1 + far * out + 0.38 * li + 0.42 * S.amp);
  return [[0, 0, c], ...Array.from({ length: n }, (_, i) => {
    const g = a + i * TAU / n - PI / 2;
    return [cos(g) * o, sin(g) * o * 0.94, sat * (1 + 0.1 * out + 0.25 * li * abs(sin(PI * (t * 3 + i / n))) + 0.45 * S.amp * (0.6 + 0.4 * sin(t * 7.3 + i * 2.1)))];
  })];
}

export const LIQUID = {
  cubeblob: { name: 'Cube blob', about: 'Proxy, but the core and the drops are soft cubes', proxy: true, draw(ctx, S) {
    liquid(ctx, S, drops(S, 'cb', 3, { core: 68, sat: 21, orbit: 34, far: 1.9 }), { square: true, turn: 0.16 * sin(S.t * 0.7) + 0.35 * S.think * sin(S.t * 1.7) });
  } },
  swarm: { name: 'Swarm', about: '6 small drops that fly right off him and splash back in', proxy: true, draw(ctx, S) {
    liquid(ctx, S, drops(S, 'sw', 6, { core: 58, sat: 17, orbit: 50, far: 1.1, slow: 0.7, fast: 3.6 }));
  } },
  vesper: { name: 'Vesper', about: "Proxy's sibling from your code: 4 drops, spins the other way, shifted colour", proxy: true, draw(ctx, S) {
    const c = S.c; S.c = hue(c, 40); liquid(ctx, S, drops(S, 've', 4, { dir: -1, sat: 27, orbit: 40 })); S.c = c;
  } },
  duo: { name: 'Duo', about: 'two blobs dancing around each other, they melt together and pull apart', proxy: true, draw(ctx, S) {
    ctx.scale(1.22, 1.22);
    const a = run(S, 'du', 0.7, 3.4), t = S.t, o = 33 + 5 * sin(t * 1.5) + 34 * S.think * s2(t / 1.6) + 8 * S.listen * abs(sin(t * 4)) + 13 * S.amp;
    const w = 0.5 + 0.5 * sin(t * 8), r1 = 48 * (1 + 0.26 * S.amp * w), r2 = 39 * (1 + 0.32 * S.amp * (1 - w));
    liquid(ctx, S, [[cos(a) * o, sin(a) * o, r1], [-cos(a) * o * 1.15, -sin(a) * o * 1.15, r2]]);
  } },
  metal: { name: 'Mercury', about: 'liquid metal, shiny drops running into each other', proxy: true, draw(ctx, S) {
    liquid(ctx, S, drops(S, 'me', 3, { sat: 33, orbit: 44 }), { mat: 'metal' });
  } },
  bubble: { name: 'Bubble', about: 'a see-through blob with a little glowing Proxy inside', proxy: true, draw(ctx, S) {
    liquid(ctx, S, drops(S, 'bu', 3, { core: 72, sat: 34, orbit: 42, far: 0.8, slow: 0.5, fast: 3 }), { mat: 'bubble', spec: false });
    ctx.scale(0.42, 0.42); const q = 1 + 0.35 * S.amp; ctx.scale(q, q); liquid(ctx, S, drops(S, 'bi', 3, { dir: -1, far: 1.5 }));
  } },
  aura: { name: 'Aura', about: "Proxy's shape with 3 colours flowing through him", proxy: true, draw(ctx, S) {
    const c = S.c, plain = max(...c) - min(...c) < 40;   // white has no hue to shift: he gets his own three
    liquid(ctx, S, drops(S, 'au', 3), { mat: 'aura', colors: plain ? [[90, 200, 255], [150, 120, 255], [255, 120, 190]] : [hue(c, -45), c, hue(c, 50)] });
  } },
  orbs: { name: 'Orbs', about: "Proxy's first look: 5 orbs in a row, they hop when he thinks", proxy: true, draw(ctx, S) {
    const t = S.t, c = S.c, L = [[-212, 24, 0.7, 2], [212, 24, 0.7, 2], [-128, 38, 0.86, 1], [128, 38, 0.86, 1], [0, 58, 1, 0]];
    ctx.scale(0.56, 0.56); ctx.rotate(S.roll);
    for (const [x, r0, light, k] of L) {
      const hop = max(0, sin(t * TAU / 1.2 - (x + 212) / 424 * 2.6)) * S.think, wob = abs(sin(t * PI * 3 + k * 1.3)) * (0.5 + 0.5 * abs(sin(t * PI * 1.5 + k)));
      const r = r0 * (1 + 0.07 * sin(t * 2.6 - k * 0.8) ** 2 + 0.08 * hop + 0.3 * wob * S.listen * (1.1 - 0.2 * k) + S.amp * (0.42 - 0.09 * k) * (0.6 + 0.4 * sin(t * 9 - k * 1.2))), y = -30 * hop, q = mix(BLACK, c, light);
      for (const [h, a] of [[1.42, 0.07], [1.28, 0.1], [1.15, 0.17]]) { ctx.fillStyle = rgb(q, a); ctx.beginPath(); ctx.arc(x, y, r * h, 0, TAU); ctx.fill(); }
      for (let i = 0; i < 6; i++) { ctx.fillStyle = rgb(mix(mix(q, BLACK, 0.3), mix(q, WHITE, 0.3), i / 5)); ctx.beginPath(); ctx.arc(x - r * 0.05 * i, y - r * 0.055 * i, r * (1 - i * 0.13), 0, TAU); ctx.fill(); }
      ctx.fillStyle = rgb(WHITE, 0.4); ctx.beginPath(); ctx.ellipse(x - r * 0.34, y - r * 0.38, r * 0.2, r * 0.15, -0.6, 0, TAU); ctx.fill();
    }
  } },
};
