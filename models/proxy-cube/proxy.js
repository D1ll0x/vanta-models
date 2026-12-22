// Proxy's Kraken LCD look as a `draw` model: a port of vanta_cube.py (Proxy's screen.py / blob.py / style.py,
// blob.shape with four drops). Renders the real 640x640 cooler frame offscreen, then draws it centered and
// scaled into the tile like the other models. index.html in this folder is the full interactive page.

const RES = 640, CX = 320, BY = CX - 36, BOX = 400, HALF = 200, ORB_Y = BY;
const PERIOD_BLOB = {listening: 2.4, hearing: 2.0, thinking: 1.2, talking: 2.0, working: 3.0};
const PERIOD_SCREEN = {thinking: 1.2, hearing: 2.0, listening: 2.4, talking: 2.0};
const CORE = 78, SAT = 36, ORBIT = 45;
const STATES = ['listening', 'hearing', 'thinking', 'talking', 'working'];
const MOODS = ['none', 'error', 'sleepy'];
const MOOD_COLOR = {error: [235, 40, 45]};
const R_GAUGE = 294, W_GAUGE = 12, ARC_START = 135, ARC_SWEEP = 270;

// ---- helpers: screen._mix / blob._mix truncate, style.mix rounds ----
const mixT = (a, b, t) => a.map((x, i) => Math.trunc(x + (b[i] - x) * t));
const mixR = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));   // (Python round-half-even, ~same)
const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const BLACK = [0, 0, 0], WHITE = [255, 255, 255];
function rgb2hsv(r, g, b) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), v = mx;
  if (mx === mn) return [0, 0, v]; const s = (mx - mn) / mx, rc = (mx - r) / (mx - mn), gc = (mx - g) / (mx - mn), bc = (mx - b) / (mx - mn);
  let h = r === mx ? bc - gc : g === mx ? 2 + rc - bc : 4 + gc - rc; h = ((h / 6) % 1 + 1) % 1; return [h, s, v]; }
function hsv2rgb(h, s, v) { if (s === 0) return [v, v, v]; const i = Math.trunc(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f));
  return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6]; }
// style.vivid / blob._vivid
function vivid(c, darkFallback) { const [h, s, v] = rgb2hsv(c[0] / 255, c[1] / 255, c[2] / 255);
  if (v < 0.05) return darkFallback; return hsv2rgb(h, s, Math.max(0.85, v)).map(x => Math.trunc(x * 255)); }
// style.palette
function palette(color) { const acc = vivid(color, [200, 200, 210]);
  return {acc, hi: mixR(acc, WHITE, 0.45), text: mixR(WHITE, acc, 0.07), mute: mixR(BLACK, mixR(acc, WHITE, 0.4), 0.62),
    faint: mixR(BLACK, acc, 0.2), track: mixR(BLACK, acc, 0.13), deep: mixR(BLACK, acc, 0.07)}; }
function mk(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// ---- style.background(color, strength=0.4) + style.ring(311, 2, faint) ----
const bgCache = {};
function background(color, strength) {
  const key = color.join() + '|' + strength; if (bgCache[key]) return bgCache[key];
  const p = palette(color), n = 160;
  const small = mk(n), s = small.getContext('2d'); s.fillStyle = '#000'; s.fillRect(0, 0, n, n);
  for (let i = 8; i >= 1; i--) { const r = n * 0.5 * i / 8, v = Math.trunc(255 * Math.pow(1 - i / 8, 1.6));
    s.fillStyle = `rgb(${v},${v},${v})`; s.beginPath(); s.ellipse(n / 2, CX * n / RES, r, r, 0, 0, 2 * Math.PI); s.fill(); }
  const bl = mk(n), b = bl.getContext('2d'); b.filter = 'blur(10px)'; b.drawImage(small, 0, 0);
  const out = mk(RES), o = out.getContext('2d'); o.imageSmoothingQuality = 'high'; o.drawImage(bl, 0, 0, RES, RES);
  const im = o.getImageData(0, 0, RES, RES), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const m = Math.trunc(Math.trunc(d[i] * 0.16 * strength) / 3) * 3 / 255;
    for (let k = 0; k < 3; k++) d[i + k] = Math.round(p.acc[k] * m); d[i + 3] = 255; }
  o.putImageData(im, 0, 0);
  o.strokeStyle = css(p.faint); o.lineWidth = 2; o.beginPath(); o.arc(CX, CX, 310, 0, 2 * Math.PI); o.stroke();
  return bgCache[key] = out;
}

// ---- screen._ring640(color, None, 0.4): background + the dimmed gauge track (no ticks, no cpu value) ----
function ring640(ctx, color) {
  const dim = 0.4, p = palette(color);
  ctx.drawImage(background(color, dim), 0, 0);
  ctx.strokeStyle = css(mixT(BLACK, p.track, dim)); ctx.lineWidth = W_GAUGE; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(CX, CX, R_GAUGE - W_GAUGE / 2, ARC_START * Math.PI / 180, (ARC_START + ARC_SWEEP) * Math.PI / 180); ctx.stroke();
  ctx.lineCap = 'butt';
}

// ---- screen._decor ----
function decor(ctx, color, state, phase, lv) {
  const p = palette(color), acc = p.acc, h = 180, ox = CX - h, oy = ORB_Y - h;
  const P = PERIOD_SCREEN[state] || PERIOD_BLOB[state] || 2.0, ph = ((phase / P) % 1 + 1) % 1;
  const ring = (r, w, c) => { ctx.strokeStyle = css(c); ctx.lineWidth = w; ctx.beginPath(); ctx.arc(ox + h, oy + h, r - w / 2, 0, 2 * Math.PI); ctx.stroke(); };
  if (state === 'listening' || state === 'hearing') {
    let b = Math.sin(Math.PI * ph) ** 2; if (state === 'hearing') b = 0.5 + 0.5 * b;
    ring(136 + 5 * b, 2, mixT(BLACK, acc, 0.22 + 0.4 * b)); ring(150 + 8 * b, 1, mixT(BLACK, acc, 0.08 + 0.14 * b));
  } else if (state === 'thinking') {
    const r = 150; ring(r, 2, p.track);
    for (let k = 0; k < 2; k++) { const head = -90 + 360 * ph + 180 * k, tail = 80, steps = 14;
      for (let i = 0; i < steps; i++) { const a0 = head - tail + tail * i / steps, q = (i + 1) / steps, w = 2 + Math.round(2 * q);
        ctx.strokeStyle = css(mixT(BLACK, mixT(acc, WHITE, 0.2 * q), q ** 1.5)); ctx.lineWidth = w;
        ctx.beginPath(); ctx.arc(ox + h, oy + h, r - w / 2, a0 * Math.PI / 180, (a0 + tail / steps + 0.8) * Math.PI / 180); ctx.stroke(); }
      const a = head * Math.PI / 180, x = h + (r - 1.5) * Math.cos(a), y = h + (r - 1.5) * Math.sin(a);
      ctx.fillStyle = css(mixT(acc, WHITE, 0.55)); ctx.beginPath(); ctx.arc(ox + x, oy + y, 5, 0, 2 * Math.PI); ctx.fill(); }
  } else if (state === 'talking') {
    const v = lv == null ? 0.5 : Math.max(0, Math.min(1, lv)), nb = 60, r0 = 144, hi = mixT(acc, WHITE, 0.35);
    ctx.lineCap = 'round'; ctx.lineWidth = 3.5;
    for (let i = 0; i < nb; i++) { const a = 2 * Math.PI * i / nb;
      const wave = (0.55 + 0.45 * Math.sin(3 * a + phase * 2.2)) * (0.65 + 0.35 * Math.sin(7 * a - phase * 3.7));
      const q = Math.max(0, Math.min(1, v * wave)), ln = 3 + 20 * q, ca = Math.cos(a - Math.PI / 2), sa = Math.sin(a - Math.PI / 2);
      ctx.strokeStyle = css(mixT(mixT(BLACK, acc, 0.25), hi, q)); ctx.beginPath();
      ctx.moveTo(ox + h + r0 * ca, oy + h + r0 * sa); ctx.lineTo(ox + h + (r0 + ln) * ca, oy + h + (r0 + ln) * sa); ctx.stroke(); }
    ctx.lineCap = 'butt';
  } else if (state === 'working') {
    const r = 134, beads = 32;
    for (let i = 0; i < beads; i++) { const a = (-90 + 360 * i / beads) * Math.PI / 180;
      const dist = (((ph * beads - i) % beads) + beads) % beads / beads, q = Math.max(0, 1 - dist * 4);
      const s = 2.2 + 1.8 * q; ctx.fillStyle = css(mixT(p.track, mixT(acc, WHITE, 0.3), q));
      ctx.beginPath(); ctx.arc(ox + h + r * Math.cos(a), oy + h + r * Math.sin(a), s, 0, 2 * Math.PI); ctx.fill(); }
  }
}

// ---- vanta_cube.shape: Proxy's blob.shape with N = 4 drops (Proxy: 3) ----
const N = 4;
function shape(state, t, level) {
  const P = PERIOD_BLOB[state] || 2.0, ph = t / P, s2 = x => Math.sin(Math.PI * x) ** 2, I = [...Array(N).keys()];
  let core = CORE, orbit = ORBIT, sat = I.map(() => SAT), spin = 0;
  if (level != null) { const lv = level; core = CORE * (1 + 0.13 * lv); orbit = ORBIT * (1 + 0.42 * lv);
    sat = I.map(i => SAT * (1 + 0.45 * lv * (0.6 + 0.4 * Math.sin(t * 7.3 + i * 2.1)))); spin = t * 0.5;
  } else if (state === 'listening') { const b = s2(ph); core = CORE * (1 + 0.05 * b); orbit = ORBIT * (1 + 0.12 * s2(ph * 2 + 0.25) * b); spin = 2 * Math.PI / N * ph;
  } else if (state === 'hearing') { const env = s2(ph); core = CORE * (1 + 0.08 * env * Math.abs(Math.sin(Math.PI * ph * 4)));
    orbit = ORBIT * (1 + 0.38 * env); sat = I.map(i => SAT * (1 + 0.3 * env * Math.abs(Math.sin(Math.PI * (ph * 6 + i / N))))); spin = 2 * Math.PI / N * ph;
  } else if (state === 'working') { const out = s2(ph); orbit = ORBIT * (1 + 0.7 * out); spin = 2 * Math.PI / N * ph; core = CORE * (0.92 + 0.03 * out);
  } else if (state === 'thinking') { const out = s2(ph); orbit = ORBIT * (1 + 1.35 * out); sat = I.map(() => SAT * (1 + 0.1 * out)); spin = 2 * Math.PI * ph; core = CORE * (1 - 0.04 * out);
  } else if (state === 'talking') { const env = s2(ph), v = 0.55 * Math.abs(Math.sin(Math.PI * ph * 5)) + 0.45 * Math.abs(Math.sin(Math.PI * ph * 8 + 1));
    return shape('talking', t, env * v); }
  const balls = [[0, 0, core]];
  for (let i = 0; i < N; i++) { const a = spin + i * 2 * Math.PI / N - Math.PI / 2;
    balls.push([Math.cos(a) * orbit, Math.sin(a) * orbit * 0.92, sat[i]]); }
  return balls;
}

// ---- blob.draw (Proxy's, unchanged): metaball field at half resolution, stepped glow and shading ----
const G = BOX / 2;
function up2(src) {   // PIL BILINEAR 200 -> 400 (pixel-center aligned)
  const out = new Float32Array(BOX * BOX);
  for (let y = 0; y < BOX; y++) { let sy = (y + 0.5) / 2 - 0.5; sy = Math.max(0, Math.min(G - 1, sy)); const y0 = Math.floor(sy), y1 = Math.min(G - 1, y0 + 1), fy = sy - y0;
    for (let x = 0; x < BOX; x++) { let sx = (x + 0.5) / 2 - 0.5; sx = Math.max(0, Math.min(G - 1, sx)); const x0 = Math.floor(sx), x1 = Math.min(G - 1, x0 + 1), fx = sx - x0;
      out[y * BOX + x] = (src[y0 * G + x0] * (1 - fx) + src[y0 * G + x1] * fx) * (1 - fy) + (src[y1 * G + x0] * (1 - fx) + src[y1 * G + x1] * fx) * fy; } }
  return out;
}
const qc = mk(BOX / 4), nc = mk(BOX / 4), fc = mk(BOX / 4), tmp = mk(BOX), outc = mk(BOX);
function blobDraw(ctx, color0, balls) {
  const color = vivid(color0, [16, 16, 20]);
  if (!balls.length || Math.max(...balls.map(b => b[2])) < 1) return;
  const f = new Float32Array(G * G);
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const xx = i * 2 - HALF + 0.5, yy = j * 2 - HALF + 0.5; let s = 0;
    for (const [x, y, r] of balls) if (r > 0.5) s += r * r / ((xx - x) ** 2 + (yy - y) ** 2 + 1); f[j * G + i] = s; }
  const mHalf = f.map(v => Math.trunc(Math.max(0, Math.min(1, (v - 1) / 0.035 + 0.5)) * 255));
  const m = up2(mHalf);
  // glow
  const t2 = tmp.getContext('2d'), im = t2.createImageData(BOX, BOX);
  for (let i = 0; i < m.length; i++) { im.data[i * 4 + 3] = Math.round(m[i]); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 255; }
  t2.putImageData(im, 0, 0);
  const q = BOX / 4, qx = qc.getContext('2d'), nx = nc.getContext('2d'), fx = fc.getContext('2d');
  qx.clearRect(0, 0, q, q); qx.drawImage(tmp, 0, 0, q, q);
  nx.clearRect(0, 0, q, q); nx.filter = 'blur(3px)'; nx.drawImage(qc, 0, 0); nx.filter = 'none';
  fx.clearRect(0, 0, q, q); fx.filter = 'blur(9px)'; fx.drawImage(qc, 0, 0); fx.filter = 'none';
  t2.clearRect(0, 0, BOX, BOX); t2.drawImage(nc, 0, 0, BOX, BOX); const nd = t2.getImageData(0, 0, BOX, BOX).data;
  t2.clearRect(0, 0, BOX, BOX); t2.drawImage(fc, 0, 0, BOX, BOX); const fd = t2.getImageData(0, 0, BOX, BOX).data;
  // body shading + specular
  const sH = f.map(v => Math.max(0, Math.min(1, (v - 1) / 2.4)) ** 0.75), spH = new Float32Array(G * G);
  const [x0, y0, r0] = balls[0];
  if (r0 > 2) { const hx = x0 - r0 * 0.3, hy = y0 - r0 * 0.38, hr = r0 * 0.42;
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const xx = i * 2 - HALF + 0.5, yy = j * 2 - HALF + 0.5;
      const d2 = ((xx - hx) ** 2 + ((yy - hy) * 1.25) ** 2) / (hr * hr); spH[j * G + i] = Math.max(0, Math.min(1, 1 - d2)) ** 1.6 * 0.5; } }
  const S = up2(sH), SP = up2(spH);
  const edge = mixT(color, BLACK, 0.32), dark = Math.max(...color) < 40, core = mixT(color, WHITE, dark ? 0.07 : 0.38);
  const gc = mixT(color, BLACK, 0.1), o = outc.getContext('2d'), od = o.createImageData(BOX, BOX), d = od.data;
  for (let i = 0; i < BOX * BOX; i++) {
    const ga = Math.trunc(Math.min(255, nd[i * 4 + 3] * 0.55 + fd[i * 4 + 3] * 0.45) / 28) * 28 / 255;
    const s = Math.round(S[i] * 7) / 7; let sp = Math.round(SP[i] * 6) / 6; if (dark) sp *= 0.45;
    const ba = Math.round(m[i]) / 255;
    const a = ba + ga * (1 - ba);
    for (let k = 0; k < 3; k++) { let c = edge[k] + (core[k] - edge[k]) * s; c = c + (255 - c) * sp; c = Math.max(0, Math.min(255, Math.trunc(c)));
      d[i * 4 + k] = a > 0 ? Math.round((c * ba + gc[k] * ga * (1 - ba)) / a) : 0; }
    d[i * 4 + 3] = Math.round(a * 255); }
  o.putImageData(od, 0, 0);
  ctx.drawImage(outc, CX - HALF, BY - HALF);
}

// ---- screen.assistant_frame + vanta_cube.frame ----
function frame(ctx, color, state, t, level, mood) {
  let orb = MOOD_COLOR[mood] || color; if (mood === 'sleepy') orb = mixT(BLACK, color, 0.6);
  ring640(ctx, color); decor(ctx, orb, state, t, level);
  blobDraw(ctx, orb, shape(state, t, level));
}


export { frame, mk, RES };
const PROXY_ORANGE = [255, 60, 0];
let off = null, octx = null;
export default {
  name: 'Proxy cube',
  about: "Proxy's cooler-screen blob with four drops, as on the Kraken LCD",
  draw(ctx, S) {
    if (!off) { off = mk(RES); octx = off.getContext('2d', { willReadFrequently: true }); }
    const st = S.talk > 0.5 ? 'talking' : S.think > 0.5 ? 'thinking' : S.listen > 0.5 ? 'hearing' : 'listening';
    const white = S.c.every(v => v >= 250), color = white ? PROXY_ORANGE : S.c;
    octx.clearRect(0, 0, RES, RES);
    frame(octx, color, st, S.t, st === 'talking' ? Math.min(1, S.amp * 1.4) : null, null);
    const R = 172;   // the round LCD, about the tile's size
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R, 0, 2 * Math.PI); ctx.clip();
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    const Z = 250;   // crop around the orb (it sits 36 px above the LCD's middle) so it fills the tile like the others
    ctx.drawImage(off, CX - Z, BY + 16 - Z, 2 * Z, 2 * Z, -R, -R, 2 * R, 2 * R); ctx.restore();
  },
};
