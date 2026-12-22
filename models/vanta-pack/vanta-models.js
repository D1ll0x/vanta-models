// Different looks for Vanta, to choose from on /vanta-models.html. Used by that page and by vanta-cube.js.
// draw(ctx, S): ctx is in units with 0,0 in his middle; he's about 200 units big. S:
//   t clock (s) · listen, think, talk, work 0..1 how much he's in that state (eased) · amp 0..1 how loud / lively he is
//   roll how he's lying (rad, when thrown) · c his colour [r,g,b]
// Plain 2D drawing, no shaders: light enough for a slow laptop.
import { LIQUID } from './vanta-liquid.js';
import { GL } from './vanta-gl.js';
const TAU = 2 * Math.PI, { sin, cos, abs, max, min, PI } = Math;
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const rgb = (c, a = 1) => `rgba(${c.map(Math.round).join(',')},${a})`;
const BLACK = [6, 8, 11], WHITE = [255, 255, 255];
const ease = x => x * x * (3 - 2 * x), clamp = x => max(0, min(1, x));

// a point turned by yaw (around his up axis), seen from a bit above (pitch), then rolled: [x, y down, z toward you]
const turn = (yaw, pitch, roll) => {
  const cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch), cr = cos(roll), sr = sin(roll);
  return ([x, y, z]) => {
    const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y2 = y * cp + z1 * sp, z2 = z1 * cp - y * sp, k = 1 / (1 - z2 / 900);
    return [(x1 * cr - y2 * sr) * k, (x1 * sr + y2 * cr) * k, z2];
  };
};
const V = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
const F = [[4, 5, 6, 7], [1, 0, 3, 2], [5, 1, 2, 6], [0, 4, 7, 3], [0, 1, 5, 4], [7, 6, 2, 3]];   // front back right left top bottom
const E = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
const N = [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, -1, 0], [0, 1, 0]];
const path = (ctx, ps) => { ctx.beginPath(); ps.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); };
// a polygon with soft corners
const soft = (ctx, ps, r) => {
  ctx.beginPath();
  ps.forEach((p, i) => { const q = ps[(i + 1) % ps.length], o = ps[(i + ps.length - 1) % ps.length];
    if (!i) ctx.moveTo((o[0] + p[0]) / 2, (o[1] + p[1]) / 2);
    ctx.arcTo(p[0], p[1], q[0], q[1], r); });
  ctx.closePath();
};
const cube = (R, a, at = [0, 0, 0]) => V.map(v => R([v[0] * a + at[0], v[1] * a + at[1], v[2] * a + at[2]]));
const area = ps => { let s = 0; ps.forEach((p, i) => { const q = ps[(i + 1) % ps.length]; s += p[0] * q[1] - q[0] * p[1]; }); return s; };
const shown = (vs, f) => area(f.map(i => vs[i])) > 0;   // this side faces you
const line = (ctx, a, b) => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); };
const neon = (ctx, c, a, w, draw) => { for (const [k, o] of [[6, 0.07], [3, 0.16], [1, 1]]) { ctx.lineWidth = w * k; ctx.strokeStyle = rgb(c, a * o); draw(); } };
const halo = (ctx, c, r, a) => {
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, rgb(c, a * (1 - i / 6) ** 2));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
};
// a slow turn that speeds up smoothly while he thinks (kept per canvas)
const spun = (S, m, slow, fast) => { const k = `_${m}`; const dt = max(0, min(0.1, S.t - (S.mem[k + 't'] ?? S.t))); S.mem[k + 't'] = S.t; return S.mem[k] = (S.mem[k] ?? 0.6) + dt * (slow + (fast - slow) * S.think); };
const at = (vs, f, u, v) => { const [a, b, c, d] = f.map(i => vs[i]), m = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; return m(m(a, b, u), m(d, c, u), v); };

export const MODELS = {
  ...GL,       // the 3D ones (vanta-gl.js)
  ...LIQUID,   // Proxy's family (vanta-liquid.js)
  stone: { name: 'Stone', about: 'the little cubes, but big and 3D, glowing square on every side', draw(ctx, S) {
    const R = turn(spun(S, 'st', 0.3, 1.6), 0.55, S.roll), a = 62 * (1 + 0.05 * S.amp), vs = cube(R, a), c = S.c;
    halo(ctx, c, 150, 0.12 + 0.2 * S.amp);
    F.forEach((f, i) => {
      if (!shown(vs, f)) return;
      const n = R(N[i]), l = clamp(0.35 - 0.5 * n[1] - 0.25 * n[0]);
      path(ctx, f.map(j => vs[j])); ctx.fillStyle = rgb(mix([10, 12, 16], mix(c, WHITE, 0.3), 0.04 + 0.2 * l)); ctx.fill();
      const s = 0.2 + 0.05 * S.listen + 0.16 * S.amp, r = S.think * S.t * 2.6 % TAU;   // the square: swells with his voice, turns when he thinks
      const sq = [0, 1, 2, 3].map(k => { const g = r + PI / 4 + k * PI / 2; return at(vs, f, 0.5 + cos(g) * s * 1.414, 0.5 + sin(g) * s * 1.414); });
      ctx.shadowColor = rgb(c, 0.9); ctx.shadowBlur = 14 + 16 * S.amp;
      path(ctx, sq); ctx.fillStyle = rgb(mix(c, BLACK, 0.32 * (1 - l))); ctx.fill(); ctx.shadowBlur = 0;
    });
    ctx.lineJoin = 'round';
    F.forEach(f => { if (shown(vs, f)) { path(ctx, f.map(j => vs[j])); ctx.lineWidth = 2.5; ctx.strokeStyle = rgb(mix(c, WHITE, 0.5), 0.8); ctx.stroke(); } });
  } },

  glass: { name: 'Glass', about: 'a see-through cube with a light floating inside', draw(ctx, S) {
    const R = turn(spun(S, 'gl', 0.25, 1), 0.5, S.roll), a = 66 * (1 + 0.04 * S.amp), vs = cube(R, a), c = S.c, hi = mix(c, WHITE, 0.5);
    ctx.lineJoin = 'round';
    F.forEach(f => { if (!shown(vs, f)) { path(ctx, f.map(j => vs[j])); ctx.fillStyle = rgb(c, 0.05); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = rgb(c, 0.28); ctx.stroke(); } });
    halo(ctx, c, 90 + 50 * S.amp, 0.45 + 0.3 * S.amp);
    const r = 19 * (1 + 0.06 * sin(S.t * 2) + 0.55 * S.amp + 0.15 * S.listen), n = 3;
    for (let i = 0; i < n; i++) {   // drops around the light: they fly out when he thinks
      const g = S.t * (0.8 + 2.4 * S.think) + i * TAU / n, o = 12 + 26 * S.think + 12 * S.listen, p = R([cos(g) * o, sin(S.t * 1.3 + i * 2) * 12 * (0.3 + S.think), sin(g) * o]);
      ctx.fillStyle = rgb(mix(c, WHITE, 0.6), 0.9); ctx.beginPath(); ctx.arc(p[0], p[1], 7 + 2 * S.amp, 0, TAU); ctx.fill();
    }
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, 0, 0, 0, r);
    g.addColorStop(0, '#fff'); g.addColorStop(0.55, rgb(mix(c, WHITE, 0.45))); g.addColorStop(1, rgb(c));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    F.forEach((f, i) => {
      if (!shown(vs, f)) return;
      const p = f.map(j => vs[j]), n1 = R(N[i]), l = clamp(0.4 - 0.6 * n1[1]), gr = ctx.createLinearGradient(p[0][0], p[0][1], p[2][0], p[2][1]);
      gr.addColorStop(0, rgb(WHITE, 0.10 + 0.2 * l)); gr.addColorStop(0.45, rgb(c, 0.03)); gr.addColorStop(1, rgb(c, 0.12));
      path(ctx, p); ctx.fillStyle = gr; ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = rgb(hi, 0.85); ctx.stroke();
      path(ctx, [at(vs, f, 0.1, 0.1), at(vs, f, 0.3, 0.1), at(vs, f, 0.1, 0.42)]); ctx.fillStyle = rgb(WHITE, 0.1 + 0.18 * l); ctx.fill();   // a reflection
    });
  } },

  wire: { name: 'Wire', about: 'glowing lines, a cube inside a cube that turns inside out', draw(ctx, S) {
    const y = spun(S, 'wi', 0.35, 1.2), a = 68 * (1 + 0.1 * S.amp), c = S.c, R1 = turn(y, 0.5, S.roll), R2 = turn(-y * 1.4, 0.5, S.roll);
    const b = a * (0.46 + 0.06 * sin(S.t * 1.6) + 0.22 * S.amp + 0.62 * S.think * (0.5 - 0.5 * cos(S.t * 2.6)));
    const o = cube(R1, a), q = cube(S.think > 0.5 ? R1 : R2, b), n = cube(R1, b).map((p, i) => p.map((v, k) => v + (q[i][k] - v) * (1 - ease(clamp(S.think)))));
    halo(ctx, c, 120, 0.1 + 0.25 * S.amp); ctx.lineCap = 'round';
    neon(ctx, c, 0.28 + 0.4 * S.amp, 1.4, () => { for (let i = 0; i < 8; i++) line(ctx, o[i], n[i]); });
    neon(ctx, mix(c, WHITE, 0.4), 0.9, 2.2, () => { for (const [i, j] of E) line(ctx, n[i], n[j]); });
    for (const [i, j] of E) { const z = clamp(0.6 + (o[i][2] + o[j][2]) / 260); neon(ctx, c, 0.3 + 0.7 * z, 2.6, () => line(ctx, o[i], o[j])); }
    for (const p of o) { ctx.fillStyle = rgb(WHITE, 0.9); ctx.beginPath(); ctx.arc(p[0], p[1], 3 + 2.5 * S.listen * (0.5 + 0.5 * sin(S.t * 7 + p[0])), 0, TAU); ctx.fill(); }
  } },

  blocks: { name: 'Blocks', about: '27 tiny cubes that drift apart and snap back together', draw(ctx, S) {
    const y = spun(S, 'bl', 0.3, 0.6), R = turn(y, 0.58, S.roll), c = S.c, a = 18, list = [];
    const breathe = 1 + 0.02 * sin(S.t * 1.8), gap = 45 * breathe + 5 * S.listen + 22 * S.think * (0.5 - 0.5 * cos(S.t * 3.2));
    halo(ctx, c, 150, 0.1 + 0.15 * S.amp);
    for (let i = 0; i < 27; i++) {
      const g = [i % 3 - 1, ((i / 3) | 0) % 3 - 1, ((i / 9) | 0) - 1], w = S.amp * (0.5 + 0.5 * sin(S.t * 9 + i * 2.4));
      const k = gap + 15 * w, tw = S.think * g[1] * sin(S.t * 1.6) * 0.8, p = [g[0] * k, g[1] * k, g[2] * k];
      const q = [p[0] * cos(tw) + p[2] * sin(tw), p[1], -p[0] * sin(tw) + p[2] * cos(tw)];
      list.push({ q, z: R(q)[2], tw, core: !g[0] && !g[1] && !g[2], w, i });
    }
    list.sort((p, q) => p.z - q.z);
    ctx.lineJoin = 'round';
    for (const b of list) {
      const vs = V.map(v => { const x = v[0] * a, z = v[2] * a; return R([x * cos(b.tw) + z * sin(b.tw) + b.q[0], v[1] * a + b.q[1], -x * sin(b.tw) + z * cos(b.tw) + b.q[2]]); });
      F.forEach((f, i) => {
        if (!shown(vs, f)) return;
        const n = N[i], m = R([n[0] * cos(b.tw) + n[2] * sin(b.tw), n[1], -n[0] * sin(b.tw) + n[2] * cos(b.tw)]), l = clamp(0.45 - 0.55 * m[1] - 0.22 * m[0]);
        const col = b.core ? mix(c, WHITE, 0.7) : mix(mix(c, BLACK, 0.72), mix(c, WHITE, 0.25), clamp(l + 0.35 * b.w));
        path(ctx, f.map(j => vs[j])); ctx.fillStyle = ctx.strokeStyle = rgb(col); ctx.lineWidth = 3; ctx.fill(); ctx.stroke();
      });
    }
  } },

  buddy: { name: 'Buddy', about: 'a little cube guy with eyes, he looks around and blinks', draw(ctx, S) {
    const look = sin(S.t * 0.5) * 0.28 + sin(S.t * 0.23 + 1) * 0.16, hop = S.amp * 5 + 2.5 * sin(S.t * 1.8), c = S.c;
    const R0 = turn(look + S.think * 0.25 * sin(S.t * 1.4), 0.2 - 0.12 * S.think, S.roll + 0.1 * S.listen * sin(S.t * 1.2)), a = 68;
    const sq = 1 + 0.05 * S.amp, R = v => { const p = R0([v[0] / sq, v[1] * sq, v[2]]); return [p[0], p[1] - hop, p[2]]; }, vs = cube(R, a);
    halo(ctx, c, 140, 0.13 + 0.12 * S.amp); ctx.lineJoin = 'round';
    F.forEach((f, i) => {
      if (!shown(vs, f)) return;
      const l = [0.5, 0, 0.22, 0.22, 1, 0][i], p = f.map(j => vs[j]);
      ctx.fillStyle = ctx.strokeStyle = rgb(mix([18, 21, 27], mix(c, WHITE, 0.3), 0.05 + 0.24 * l)); ctx.lineWidth = 14; path(ctx, p); ctx.fill(); ctx.stroke();
    });
    const plate = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => R([x * 56, y * 56, a + 7]));
    soft(ctx, plate, 16); ctx.fillStyle = '#07090c'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = rgb(c, 0.4); ctx.stroke();
    // eyes: blink now and then, wide when he listens, up and to the side when he thinks
    const bt = S.t % 4.3, blink = bt < 0.16 ? abs(bt - 0.08) / 0.08 : 1, ex = 6 * sin(S.t * 0.7) * (1 - S.think) + 11 * S.think * sin(S.t * 1.5), ey = -12 - 11 * S.think;
    const w = 9 + 1.5 * S.listen, h = (15 + 5 * S.listen - 4 * S.think) * max(0.1, blink);
    ctx.shadowColor = rgb(c, 0.95); ctx.shadowBlur = 16; ctx.fillStyle = rgb(mix(c, WHITE, 0.35));
    for (const s of [-1, 1]) { soft(ctx, [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => R([x + s * 23 + ex, y + ey, a + 8])), min(w, h) * 0.95); ctx.fill(); }
    // mouth: a small smile, moving bars when he talks, dots when he thinks
    const m = ease(clamp(S.talk));
    if (m > 0.05) for (let i = -3; i <= 3; i++) { const bh = 2.5 + 15 * S.amp * abs(sin(S.t * 11 + i * 1.7)) * (1 - abs(i) * 0.18) * m; soft(ctx, [[-2.6, -bh], [2.6, -bh], [2.6, bh], [-2.6, bh]].map(([x, y]) => R([x + i * 8.5, y + 29, a + 8])), 2.5); ctx.fill(); }
    else if (S.think > 0.4) for (let i = -1; i <= 1; i++) { const p = R([i * 13, 28 - 4 * max(0, sin(S.t * 5 - i)), a + 8]); ctx.beginPath(); ctx.arc(p[0], p[1], 3.6, 0, TAU); ctx.fill(); }
    else { ctx.lineCap = 'round'; ctx.lineWidth = 4.5; ctx.strokeStyle = ctx.fillStyle; ctx.beginPath(); for (let i = -6; i <= 6; i++) { const p = R([i * 2.4, 29 - (i * i) * 0.16, a + 8]); i > -6 ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.stroke(); }
    ctx.shadowBlur = 0;
  } },

  layers: { name: 'Layers', about: 'stacked lines like the map in your background, he twists when he thinks', draw(ctx, S) {
    const y = spun(S, 'la', 0.25, 0.7), n = 15, c = S.c, H = 62;
    halo(ctx, c, 140, 0.1 + 0.18 * S.amp); ctx.lineJoin = 'round';
    for (let i = 0; i < n; i++) {   // bottom to top, each one covers what's behind it
      const u = i / (n - 1) * 2 - 1, tw = u * (0.12 * sin(S.t * 0.6) + 1.1 * S.think * sin(S.t * 1.5)), R = turn(y + tw, 0.62, S.roll);
      const a = 62 * (1 + 0.05 * sin(S.t * 1.7 + u * 3) + 0.1 * S.listen * sin(S.t * 5 + u * 5) + 0.42 * S.amp * abs(sin(S.t * 8 + i * 1.9)) * (1 - 0.4 * abs(u)));
      soft(ctx, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => R([x * a, -u * H, z * a])), 16);
      const top = i === n - 1; ctx.fillStyle = rgb(top ? mix(BLACK, c, 0.16) : BLACK, 0.8); ctx.fill();
      neon(ctx, mix(c, WHITE, top ? 0.4 : 0), top ? 1 : 0.35 + 0.45 * (i / n), top || i % 5 === 0 ? 2.6 : 1.6, () => ctx.stroke());
    }
  } },

  dots: { name: 'Dots', about: 'a cloud of light dots, a cube that turns into a ball when he talks', draw(ctx, S) {
    const y = spun(S, 'do', 0.35, 1.8), R = turn(y, 0.5, S.roll), c = S.c, k = 7, m = ease(clamp(max(S.talk, 0.75 * S.think, 0.3 * S.listen))), hi = mix(c, WHITE, 0.6);
    halo(ctx, c, 130, 0.12 + 0.25 * S.amp);
    for (let f = 0; f < 6; f++) for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) {
      const u = i / (k - 1) * 2 - 1, v = j / (k - 1) * 2 - 1, s = f & 1 ? -1 : 1, p = f < 2 ? [u, v, s] : f < 4 ? [s, u, v] : [u, s, v];
      const l = Math.hypot(...p), w = sin(S.t * 6 + p[0] * 3 + p[1] * 4) * 0.5 + 0.5, a = 64 * (1 + 0.02 * sin(S.t * 2 + p[1] * 2)) , b = 84 * (1 + 0.34 * S.amp * w) / l;
      const e = R(p.map(x => x * (a + (b - a) * m))), z = clamp(0.5 + e[2] / 190);
      ctx.fillStyle = rgb(mix(c, hi, z), 0.16 + 0.84 * z * z); ctx.beginPath(); ctx.arc(e[0], e[1], 1.5 + 2.7 * z + 1.2 * S.amp * w, 0, TAU); ctx.fill();
    }
  } },

  blob: { name: 'Blob', about: 'the real Proxy blob, not a cube, in your colour', proxy: true, draw(ctx, S) {
    ctx.scale(0.76, 0.76);
    const t = S.t, s2 = x => sin(PI * x) ** 2, out = s2(t / 1.2) * S.think, li = s2(t / 2) * S.listen, y = spun(S, 'bb', 0.87, 5.2), c = S.c;
    const core = 78 * (1 + 0.04 * s2(t / 2.4) + 0.08 * li * abs(sin(TAU * t)) + 0.13 * S.amp - 0.04 * out), orb = 45 * (1 + 1.35 * out + 0.38 * li + 0.42 * S.amp);
    const B = [[0, 0, core], ...[0, 1, 2].map(i => { const g = y + i * TAU / 3 - PI / 2; return [cos(g) * orb, sin(g) * orb * 0.92, 36 * (1 + 0.1 * out + 0.45 * S.amp * (0.6 + 0.4 * sin(t * 7.3 + i * 2.1)))]; })];
    const f = (x, y0) => B.reduce((q, b) => q + b[2] * b[2] / ((x - b[0]) ** 2 + (y0 - b[1]) ** 2 + 1), 0), A = 72;
    const ring = lvl => { ctx.beginPath(); for (let i = 0; i < A; i++) { const g = i / A * TAU, cg = cos(g + S.roll), sg = sin(g + S.roll); let hi = 190, lo = 0;
      for (let r = 190; r > 0; r -= 12) if (f(cos(g) * r, sin(g) * r) > lvl) { lo = r; hi = r + 12; break; }
      for (let k = 0; k < 5; k++) { const r = (lo + hi) / 2; if (f(cos(g) * r, sin(g) * r) > lvl) lo = r; else hi = r; }
      i ? ctx.lineTo(cg * lo, sg * lo) : ctx.moveTo(cg * lo, sg * lo); } ctx.closePath(); ctx.fill(); };
    for (const [l, a] of [[0.55, 0.05], [0.65, 0.07], [0.78, 0.1], [0.9, 0.14]]) { ctx.fillStyle = rgb(c, a); ring(l); }
    for (let i = 0; i < 7; i++) { const s = i / 6; ctx.fillStyle = rgb(mix(mix(c, [0, 0, 0], 0.32), mix(c, WHITE, 0.38), s)); ring(1 + 2.4 * s ** (1 / 0.75)); }
    for (let i = 0; i < 4; i++) { ctx.fillStyle = rgb(WHITE, 0.16); ctx.beginPath(); ctx.ellipse(-core * 0.3, -core * 0.38, core * (0.32 - i * 0.07), core * (0.26 - i * 0.055), 0, 0, TAU); ctx.fill(); }
  } },
};

const PERIOD = { idle: 2.4, listening: 2.0, thinking: 1.2, talking: 2.0, working: 3.0 };
// Proxy's _decor(): what tells the states apart, around him. ctx: units, 0,0 = his middle
export function decor(ctx, state, t, lv, C) {
  const ph = (t % PERIOD[state]) / PERIOD[state];
  const ring = (r, w, c) => { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); };
  if (state === 'listening') {
    const b = 0.5 + 0.5 * Math.sin(Math.PI * ph) ** 2;
    ring(136 + 5 * b, 2.5, rgb(C, 0.22 + 0.4 * b)); ring(150 + 8 * b, 1.5, rgb(C, 0.08 + 0.14 * b));
  } else if (state === 'thinking') {
    ring(150, 2, rgb(C, 0.13));
    for (let k = 0; k < 2; k++) {
      const head = -Math.PI / 2 + TAU * ph + Math.PI * k, tail = 80 / 360 * TAU;
      for (let i = 0; i < 14; i++) {
        const a = head - tail + tail * i / 14, e = (i + 1) / 14;
        ctx.lineWidth = 2 + 2 * e; ctx.strokeStyle = rgb(mix(C, WHITE, 0.2 * e), e ** 1.5);
        ctx.beginPath(); ctx.arc(0, 0, 150, a, a + tail / 14 + 0.01); ctx.stroke();
      }
      ctx.fillStyle = rgb(mix(C, WHITE, 0.55)); ctx.beginPath(); ctx.arc(150 * Math.cos(head), 150 * Math.sin(head), 5, 0, TAU); ctx.fill();
    }
  } else if (state === 'talking') {
    ctx.lineCap = 'round'; ctx.lineWidth = 3.5;
    for (let i = 0; i < 60; i++) {
      const a = TAU * i / 60, wave = (0.55 + 0.45 * Math.sin(3 * a + t * 2.2)) * (0.65 + 0.35 * Math.sin(7 * a - t * 3.7));
      const e = Math.max(0, Math.min(1, (lv ?? 0.5) * wave)), c = Math.cos(a - Math.PI / 2), s = Math.sin(a - Math.PI / 2), r = 147 + 20 * e;
      ctx.strokeStyle = rgb(mix(C, WHITE, 0.35 * e), 0.25 + 0.75 * e);
      ctx.beginPath(); ctx.moveTo(c * 144, s * 144); ctx.lineTo(c * r, s * r); ctx.stroke();
    }
  } else if (state === 'working') {
    for (let i = 0; i < 32; i++) {
      const a = -Math.PI / 2 + TAU * i / 32, e = Math.max(0, 1 - (((ph * 32 - i) % 32 + 32) % 32) / 8);
      ctx.fillStyle = rgb(C, 0.13 + 0.87 * e); ctx.beginPath(); ctx.arc(134 * Math.cos(a), 134 * Math.sin(a), 2.2 + 1.8 * e, 0, TAU); ctx.fill();
    }
  }
}


// his state eased into the numbers the models use; feed it every frame
export function mood() {
  const S = { t: 0, listen: 0, think: 0, talk: 0, work: 0, amp: 0, roll: 0, c: WHITE, mem: {} };
  return (dt, state, level) => {
    S.t += dt;
    const k = 1 - Math.exp(-dt / 0.22), go = (n, on) => { S[n] += ((on ? 1 : 0) - S[n]) * k; };
    go('listen', state === 'listening'); go('talk', state === 'talking'); go('think', state === 'thinking' || state === 'working');
    const want = state === 'talking' ? level ?? 0.5 * abs(sin(S.t * 5)) + 0.4 * abs(sin(S.t * 8.3)) : state === 'listening' ? 0.12 + 0.12 * sin(S.t * 6) : 0;
    S.amp += (want - S.amp) * (1 - Math.exp(-dt / 0.07));
    return S;
  };
}
