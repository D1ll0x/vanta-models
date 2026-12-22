// Proxy's liquid blob in real 3D, drawn by the graphics chip: the same core and drops and the same moves, in 8 materials.
// Same draw(ctx, S) as vanta-models.js. One hidden WebGL canvas draws them all and gets copied onto the visible one.
// White as the colour = each one's own colours (OWN below); any other colour is used as it is, with its neighbours.
import { LIQUID, run, hue } from './vanta-liquid.js';
import { FRAG2, LIST2 } from './vanta-gl2.js';
import { FRAG3, LIST3 } from './vanta-gl3.js';
const TAU = 2 * Math.PI, SPAN = 380, { sin, cos, abs, max, min, PI } = Math;
const s2 = x => sin(PI * x) ** 2;

const HEAD = `#version 300 es
precision highp float; precision highp int;
in vec2 p; out vec4 o;                 // p: -190..190, y up
uniform vec4 B[4];                     // the core and the drops: middle, radius
uniform vec4 M;                        // listening, thinking, talking, how loud
uniform vec3 C, C1, C2, C3; uniform float T, Q, roll, px;   // colours; clock; a clock that runs faster while he thinks
float hash(vec3 v) { v = fract(v * .1031); v += dot(v, v.zyx + 31.32); return fract((v.x + v.y) * v.z); }
vec3 hash3(vec3 v) { v = fract(v * vec3(.1031, .1030, .0973)); v += dot(v, v.yxz + 33.33); return fract((v.xxy + v.yxx) * v.zyx) * 2. - 1.; }
float vn(vec3 v) { vec3 i = floor(v), f = v - i; f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.);
  return mix(mix(mix(hash(i), hash(i + e.yxx), f.x), mix(hash(i + e.xyx), hash(i + e.yyx), f.x), f.y),
             mix(mix(hash(i + e.xxy), hash(i + e.yxy), f.x), mix(hash(i + e.xyy), hash(i + 1.), f.x), f.y), f.z); }
float gn(vec3 v) { vec3 i = floor(v), f = v - i, u = f * f * f * (f * (f * 6. - 15.) + 10.); vec2 e = vec2(0., 1.);
  #define N(k) dot(hash3(i + k), f - k)
  return mix(mix(mix(N(e.xxx), N(e.yxx), u.x), mix(N(e.xyx), N(e.yyx), u.x), u.y),
             mix(mix(N(e.xxy), N(e.yxy), u.x), mix(N(e.xyy), N(e.yyy), u.x), u.y), u.z); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * h * k / 6.; }
float base(vec3 v) { float d = length(v - B[0].xyz) - B[0].w; for (int i = 1; i < 4; i++) d = smin(d, length(v - B[i].xyz) - B[i].w, 58.); return d; }
vec3 pal(float t) { t = clamp(t, 0., 1.) * 2.; return t < 1. ? mix(C1, C2, t) : mix(C2, C3, t - 1.); }
`;
// the 3D surface: he looks up map(), which each material can bend
const SURF = (map, step = 1) => `
float map(vec3 v) { ${map} }
vec3 hit(vec2 q, out float near) {     // where the view meets him (or passes closest), near: how far it missed
  vec3 v = vec3(q, 165.), w = v; near = 1e3;
  for (int i = 0; i < 64; i++) {
    float d = map(v); if (d < near) { near = d; w = v; }
    if (d < .25) return v;
    v.z -= max(d * ${step.toFixed(2)}, .2); if (v.z < -165.) break;
  }
  return w;
}
vec3 normal(vec3 v) { vec2 e = vec2(.8, -.8); return normalize(e.xyy * map(v + e.xyy) + e.yyx * map(v + e.yyx) + e.yxy * map(v + e.yxy) + e.xxx * map(v + e.xxx)); }
float cover(float near) { return clamp(1. - (near - .25) / px, 0., 1.); }
float glow(float near) { float w = max(near, 0.); return .30 * exp(-.085 * w) + .20 * exp(-.0014 * w * w); }
`;

const FRAG = {
  ...FRAG2(SURF), ...FRAG3(SURF),
  // his body is the map: the same lines as the wallpaper (thin, every 5th, high ground), and they spread out around him
  map: SURF('return base(v) + 5. * gn(v / 46. + vec3(0., 0., Q * .25)) * (1. + 1.6 * M.w);', 0.8) + `
float lines(float h, float w0) {
  float k = round(h / .1), v = k * .1, d = abs(h - v) / max(fwidth(h), 1e-4);
  bool high = v > .2, big = abs(k - 5. * round(k / 5.)) < .5;
  float w = (high ? 1.25 : big ? 1.35 : 1.) * w0;
  return (high ? .95 : big ? .72 : .38) * clamp(w * .5 + .5 - d, 0., 1.);
}
float land(vec3 g) { return gn(g) * .8 + gn(g * 2.3 + vec3(11., -7., 3.)) * .24; }
void main() {
  float near; vec3 v = hit(p, near), n = normal(v);
  float w0 = 1.5 / max(px, .7), z = Q * .16, a = cover(near), f = 1. - clamp(n.z, 0., 1.);
  float h = land(vec3(v.xy / 62., v.z / 62. + z)) + .1 * M.w * sin(length(v.xy) * .09 - T * 9.);
  float on = lines(h, w0) * smoothstep(.9, .5, f);
  vec3 col = vec3(.018, .024, .032) + C * (.035 * clamp(n.y * .6 + .5, 0., 1.) + .10 * smoothstep(.12, .5, h));
  col = mix(col, mix(C, vec3(1.), .15), on);
  col += C * (.9 * pow(f, 3.5) + .10 * M.w);
  // outside: he's a mountain in the map, rings of height around him that fade into the wallpaper
  float d = max(near, 0.), out_ = lines(d * .0088 + .34 * land(vec3(p / 120., z + 4.)), w0) * smoothstep(74., 6., d) * smoothstep(188., 150., length(p)) * (.62 + .5 * M.w);
  float g = glow(near) * .42, A = clamp(g + out_, 0., 1.);
  o = vec4(mix(C * A, min(col, 1.), a), mix(A, 1., a));
}`,

  // light bends around him; the drops are hot spots racing through the disk
  hole: `
void main() {
  vec2 q = rot(roll) * p / 25.5; float tilt = .27 + .05 * sin(T * .5), c = cos(tilt), s = sin(tilt);
  vec3 x = vec3(q, 11.), v = vec3(0., 0., -1.);
  x = vec3(x.x, c * x.y + s * x.z, c * x.z - s * x.y); v = vec3(0., -s, -c);
  vec3 L = cross(x, v); float h2 = dot(L, L), A = 0., close = 99.; vec3 col = vec3(0.); bool gone = false;
  for (int i = 0; i < 90; i++) {
    float r = length(x), dt = clamp(.13 * r, .05, 1.); close = min(close, r);
    if (r < 1.) { gone = true; break; }
    if (r > 12.5 && dot(x, v) > 0.) break;
    vec3 y = x + v * dt; v -= 1.5 * h2 * x / pow(r, 5.) * dt;
    if (x.y * y.y < 0.) {                                   // through the disk
      vec3 k = mix(x, y, x.y / (x.y - y.y)); float R = length(k.xz), ang = atan(k.z, k.x);
      if (R > 2.1 && R < 7.2) {
        float sp = Q * 1.5 + 5. / R; vec2 e = vec2(cos(ang - sp), sin(ang - sp));
        float n = vn(vec3(e * 2.4, R * 3.2)) * .6 + vn(vec3(e * 5., R * 8. + 7.)) * .4, spot = 0.;
        for (int j = 0; j < 3; j++) { float g = ang - Q * 1.9 - float(j) * 2.0944; g = atan(sin(g), cos(g)); spot += exp(-g * g * 7. - pow(R - 3.7 - .6 * float(j), 2.) * 1.6); }
        float fade = smoothstep(2.1, 2.7, R) * smoothstep(7.2, 3.6, R);
        float b = fade * (.18 + 1.5 * n * n * n + 1.2 * spot * (.5 + M.y + M.x)) * (1. + .55 * M.w) * (1. - .55 * k.x / R);   // the side coming at you is brighter
        float heat = clamp(1.25 - (R - 2.1) / 4.2 + .35 * spot, 0., 1.), al = clamp(b * 1.1, 0., 1.) * .92;
        col += (1. - A) * pal(heat) * b * 1.35; A += (1. - A) * al;
      }
    }
    x = y;
  }
  float rim = exp(-pow((close - 1.55) * 5., 2.)) * (gone ? 0. : 1.);
  col += (1. - A) * mix(C3, vec3(1.), .4) * rim * .9; A = max(A, rim * .9);
  float halo = .20 * exp(-pow(length(q) / 4.2, 2.)) * (1. + M.w) * smoothstep(7.3, 5., length(q)); if (gone) A = 1.;
  col += (1. - A) * C2 * halo; A += (1. - A) * halo;
  o = vec4(min(col, vec3(1.)), max(A, max(min(col.r, 1.), max(min(col.g, 1.), min(col.b, 1.)))));
}`,

  // black liquid metal that grows spikes with his voice
  ferro: SURF(`float d = base(v); if (d > 50.) return d - 44.;
  vec3 u = normalize(v - B[0].xyz); u.xz *= rot(Q * .45); u.xy *= rot(.4 + Q * .2); u = abs(u);
  float a = max(max(dot(u, vec3(0., .52573, .85065)), dot(u, vec3(.85065, 0., .52573))), dot(u, vec3(.52573, .85065, 0.)));
  float b = max(dot(u, vec3(.57735)), max(max(dot(u, vec3(0., .93417, .35682)), dot(u, vec3(.35682, 0., .93417))), dot(u, vec3(.93417, .35682, 0.))));
  float w = .5 + .5 * sin(T * 3. + v.y * .05 + v.x * .03);
  return d - (9. + 7. * w + 10. * M.x * w + 26. * M.w + 9. * M.y) * (exp((a - 1.) * 34.) + .85 * exp((b - 1.) * 44.));`, 0.5) + `
void main() {
  float near; vec3 v = hit(p, near), n = normal(v), r = reflect(vec3(0., 0., -1.), n); float a = cover(near), f = pow(1. - clamp(n.z, 0., 1.), 3.);
  float top = smoothstep(.45, .75, r.y) * smoothstep(1., .82, r.y), side = smoothstep(.62, .8, r.x) * .8, low = smoothstep(-.55, -.85, r.y) * .6, left = smoothstep(.7, .92, -r.x);
  vec3 col = vec3(.012, .014, .02) + mix(C2, vec3(1.), .55) * top * 1.1 + C1 * side * .8 + C3 * low * .55 + C2 * left * .45 + C2 * f * .55;
  col += vec3(1.) * pow(max(dot(n, normalize(vec3(-.4, .75, .6))), 0.), 90.);
  float g = glow(base(vec3(p, 0.)) - 8.) * (.55 + .5 * M.w);
  o = vec4(mix(C2 * g, min(col, 1.), a), mix(g, 1., a));
}`,

  // dark rock with liquid fire in the cracks
  magma: SURF(`float d = base(v); if (d > 14.) return d - 8.; float k = abs(gn(v / 34. + vec3(0., -Q * .22, Q * .1))); return d + 5. * smoothstep(.16, .0, k) - 3.;`, 0.75) + `
void main() {
  float near; vec3 v = hit(p, near), n = normal(v); float a = cover(near), f = 1. - clamp(n.z, 0., 1.);
  vec3 g = v / 34. + vec3(0., -Q * .22, Q * .1); float k = abs(gn(g)), k2 = abs(gn(g * 2.1 + 9.)), wide = .10 + .13 * M.w + .04 * M.x;
  float hot = smoothstep(wide, 0., k) + .55 * smoothstep(wide * .8, 0., k2) * smoothstep(.45, .1, k), near_ = smoothstep(wide * 3.2, 0., k);
  float beat = .85 + .15 * sin(T * 2.2 + v.y * .03), li = clamp(dot(n, normalize(vec3(-.45, .7, .55))), 0., 1.);
  vec3 col = mix(vec3(.035, .03, .035), vec3(.17, .15, .16), li * (.6 + .4 * vn(v / 7.))) + C1 * near_ * .42 * beat;
  col = mix(col, pal(.35 + .65 * hot) * (1.05 + .5 * M.w), clamp(hot, 0., 1.)); col += vec3(1., .95, .8) * pow(clamp(hot, 0., 1.), 6.) * .45 + C1 * pow(f, 2.5) * .8;
  float gl = glow(near) * (1.15 + .8 * M.w);
  o = vec4(mix(C1 * min(gl, 1.), min(col, 1.), a), mix(min(gl, 1.), 1., a));
}`,

  // a galaxy trapped in his shape
  nebula: SURF('return base(v);') + `
void main() {
  float near; vec3 v = hit(p, near); float a = cover(near); vec3 n = normal(v), col = vec3(.012, .012, .035); float f = 1. - clamp(n.z, 0., 1.);
  if (a > 0.) {
    float th = 0.; vec3 e = vec3(0.);
    for (int i = 0; i < 20; i++) {
      vec3 x = vec3(v.xy, v.z - 3. - float(i) * 8.); float d = base(x); if (d > 0.) break;
      vec3 q = x; q.xz *= rot(Q * .35 + 14. / (22. + length(x.xz))); q /= 38.;
      float m = vn(q + vec3(0., Q * .12, 0.)) * .62 + vn(q * 2.3 + 5.) * .38, c = smoothstep(.44, .80, m) * smoothstep(0., -22., d);
      float core = exp(-dot(x, x) / (420. + 700. * M.w));
      e += (1. - th) * (pal(vn(q * .8 + 20.) * 1.7 - .35) * c * .27 + mix(C3, vec3(1.), .5) * core * .055 * (1. + 1.2 * M.w)); th += (1. - th) * c * .20;
    }
    col += e * (1.05 + .35 * M.w);
    for (int j = 0; j < 2; j++) { vec3 q = vec3(v.xy * (j == 0 ? .11 : .07), 3. + float(j)); q.xy *= rot(-Q * .06 * float(j + 1)); vec2 i = floor(q.xy), k = fract(q.xy) - .5; float s = hash(vec3(i, q.z));
      if (s > .82) col += vec3(1.) * smoothstep(.22, 0., length(k + .25 * (vec2(hash(vec3(i, 8.)), hash(vec3(i, 9.))) - .5))) * (.45 + .55 * sin(T * 3. + s * 90.)); }
  }
  col += C2 * pow(f, 3.) * .95 + vec3(1.) * .55 * pow(max(dot(n, normalize(vec3(-.42, .6, .68))), 0.), 60.);
  float g = glow(near); vec3 gc = pal(.5 + p.y / 220.);
  o = vec4(mix(gc * g, min(col, 1.), a), mix(g, 1., a));
}`,

  // lightning from a little Proxy in the middle to the glass around him
  plasma: SURF('return base(v) - 4.;') + `
void main() {
  float near; vec3 v = hit(p, near), n = normal(v), col = vec3(.02, .015, .045); float a = cover(near), f = 1. - clamp(n.z, 0., 1.), r = length(p), an = atan(p.y, p.x), in_ = smoothstep(2., -10., base(vec3(p, 0.)));
  float bolt = 0., tip = 0.;
  for (int i = 0; i < 8; i++) {
    float k = float(i), on = i < 5 ? 1. : clamp(M.x + M.y + 1.6 * M.w, 0., 1.); if (on < .02) continue;
    float dir = k * .785 * 1.6 + Q * (.35 + .06 * k) * (mod(k, 2.) < .5 ? 1. : -1.) + .8 * sin(T * .7 + k * 2.);
    float wob = (gn(vec3(r / 26., T * 2.6, k * 7.)) * 1.1 + gn(vec3(r / 9., T * 5., k * 3.)) * .38) * smoothstep(6., 50., r);
    float g = an - dir - wob; g = atan(sin(g), cos(g)); float d = abs(g) * r + step(1.57, abs(g)) * 40., fl = .65 + .35 * vn(vec3(T * 14., k * 5., 1.));
    bolt += on * fl * (1.5 / (d + 1.1) + .16 * exp(-d * .10)); tip += on * exp(-d * .09) * smoothstep(-26., -2., base(vec3(p, 0.)));
  }
  float core = exp(-pow(r / (16. + 7. * M.w), 2.));
  col += (mix(C2, C3, .35) * min(bolt, 1.6) + vec3(1.) * pow(min(bolt, 1.3), 3.) * .36) * in_ * (.9 + .25 * M.w) + C1 * .26 * exp(-r / 48.) + C3 * tip * .5 * in_;
  col += mix(C3, vec3(1.), .75) * core * 1.2 + C2 * pow(f, 2.6) * .9 + vec3(1.) * .6 * pow(max(dot(n, normalize(vec3(-.45, .62, .65))), 0.), 70.);
  float g = glow(near) * (.8 + .8 * M.w);
  o = vec4(mix(C2 * g, min(col, 1.), a), mix(g, 1., a));
}`,

  // liquid chrome with a rainbow running over it
  prism: SURF('return base(v) + 4.5 * gn(v / 52. + vec3(Q * .2, 0., Q * .3)) * (1. + 1.5 * M.w);', 0.85) + `
void main() {
  float near; vec3 v = hit(p, near), n = normal(v), r = reflect(vec3(0., 0., -1.), n); float a = cover(near), f = 1. - clamp(n.z, 0., 1.);
  float w = gn(vec3(r.xy * 1.6, Q * .35)) * .7, t = r.y * .55 + r.x * .28 + f * .75 + w + Q * .06;
  vec3 film = pal(.5 + .5 * sin(t * 5.2)), env = mix(vec3(.12, .12, .2), vec3(1.), max(smoothstep(-.3, .9, r.y + w * .8), .6 * smoothstep(-.45, -.95, r.y)));
  float band = smoothstep(.34, .0, abs(r.y + .12 + w * .35)) * .42;
  vec3 col = mix(film * (.62 + .6 * env), env, .22 + .25 * pow(f, 2.)) * (1. - band) + vec3(1.) * smoothstep(.72, .92, r.y * .8 - r.x * .45 + w * .3) * .85;
  col += film * pow(f, 3.) * .7; float g = glow(near) * (1. + .6 * M.w);
  o = vec4(mix(pal(.5 + .5 * sin(atan(p.y, p.x) + Q * .4)) * g, min(col, 1.), a), mix(g, 1., a));
}`,

  // a projection of him: scan lines, a light grid, colours splitting apart, and he glitches
  holo: SURF('return base(v);') + `
void main() {
  vec2 q = p; float line = floor(p.y / 9.), j = hash(vec3(line, floor(T * 11.), 2.)), gate = step(.90 - .16 * M.y - .16 * M.w, j) * step(.55 - .35 * M.w - .3 * M.y, hash(vec3(floor(T * 3.), 1., 5.)));
  q.x += gate * (hash(vec3(line, floor(T * 11.), 4.)) - .5) * 46.;
  float near; vec3 v = hit(q, near), n = normal(v); float a = cover(near), f = 1. - clamp(n.z, 0., 1.);
  vec3 u = v; u.xz *= rot(Q * .5); vec3 e = normalize(u); float la = asin(clamp(e.y, -1., 1.)) * 5.1, lo = atan(e.z, e.x) * 3.82;
  float g1 = abs(fract(la) - .5), g2 = abs(fract(lo) - .5), w = .055, net = max(smoothstep(w, 0., .5 - g1), smoothstep(w / max(cos(asin(e.y)), .25), 0., .5 - g2));
  float scan = .62 + .38 * sin(p.y * 1.25 - T * 7.), sweep = exp(-pow(mod(p.y + T * 70., 300.) - 150., 2.) / 260.);
  vec3 split = mix(C1, C3, smoothstep(-.7, .7, n.x + .3 * sin(T))), col = split * (.12 + 1.25 * pow(f, 1.7)) + mix(split, vec3(1.), .5) * net * (.55 + .5 * M.w) + C2 * sweep * .5;
  col *= scan * (.92 + .08 * sin(T * 31.)); float al = clamp(max(col.r, max(col.g, col.b)) + .30, 0., 1.);
  float gl = glow(near) * .9 * (.75 + .25 * scan), l = smoothstep(7., 0., abs(near - 5.)) * step(.25, near) * .3; gl = min(1., gl + l * scan);
  o = vec4(mix(mix(C1, C3, smoothstep(-90., 90., p.x)) * gl, min(col, 1.), a), mix(gl, al, a));
}`,
};

const VERT = `#version 300 es
in vec2 a; out vec2 p; void main() { p = a * ${(SPAN / 2).toFixed(1)}; gl_Position = vec4(a, 0., 1.); }`;
let cv, gl, progs = {}, broken = false;
const NAMES = ['B', 'M', 'C', 'C1', 'C2', 'C3', 'T', 'Q', 'roll', 'px'];
function program(key) {
  if (key in progs) return progs[key];
  const pr = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, HEAD + FRAG[key]]]) {
    const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); gl.attachShader(pr, x);
    if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(`Vanta ${key}:`, gl.getShaderInfoLog(x));
  }
  gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return progs[key] = null;
  return progs[key] = { pr, u: Object.fromEntries(NAMES.map(n => [n, gl.getUniformLocation(pr, n)])) };
}
function setup() {
  progs = {};
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
}
function start() {
  cv = new OffscreenCanvas(256, 256);
  gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) { broken = true; return; }
  cv.addEventListener('webglcontextlost', e => e.preventDefault());
  cv.addEventListener('webglcontextrestored', setup);
  setup();
}

// Proxy's moves in 3D: the drops go round on a tilted path
function balls(S, key) {
  const t = S.t, a = run(S, key, 0.8, 4.6), out = s2(t / 1.2) * S.think, li = s2(t / 2) * S.listen, cr = cos(S.roll), sr = sin(S.roll);
  const o = 45 * (1 + 1.05 * out + 0.38 * li + 0.36 * S.amp), b = [0, 0, 0, 63 * (1 + 0.04 * s2(t / 2.4) + 0.07 * li * abs(sin(TAU * t)) + 0.12 * S.amp - 0.06 * out)];
  for (let i = 0; i < 3; i++) {
    const g = a + i * TAU / 3, x = cos(g) * o, y = sin(g) * o * 0.92, z = sin(g + 0.8) * o * 0.5;
    b.push(x * cr + y * sr, y * cr - x * sr, z, 34 * (1 + 0.05 * out + 0.4 * S.amp * (0.6 + 0.4 * sin(t * 7.3 + i * 2.1))));
  }
  return b;
}
const FINE = { blood: 1.5, skull: 1.25, storm: 1.5, shatter: 1.25 };
const v3 = c => c.map(v => v / 255);
const model = (key, name, about, own, fresh) => [key, { name, about, proxy: true, solid: true, fresh, draw(ctx, S) {
  if (!gl && !broken) start();
  const p = !broken && !gl.isContextLost() && program(key);
  if (!p) { if (broken || p === null) LIQUID.aura.draw(ctx, S); return; }   // no graphics chip: the plain one
  const m = ctx.getTransform(), side = max(64, min(512, Math.round(SPAN * Math.hypot(m.a, m.b) * (FINE[key] || 1))));   // these: drawn bigger and scaled down, for smooth edges
  if (cv.width !== side) cv.width = cv.height = side;
  const c = S.c, plain = max(...c) - min(...c) < 40, [c1, c2, c3] = plain ? own : [hue(c, -42), c, hue(c, 48)].map((x, i) => i === 2 && key !== 'prism' ? x.map(v => v + (255 - v) * 0.35) : x);
  gl.viewport(0, 0, side, side); gl.useProgram(p.pr);
  gl.uniform4fv(p.u.B, balls(S, key)); gl.uniform4f(p.u.M, S.listen, S.think, S.talk, min(1, S.amp));
  gl.uniform3fv(p.u.C, v3(c)); gl.uniform3fv(p.u.C1, v3(c1)); gl.uniform3fv(p.u.C2, v3(c2)); gl.uniform3fv(p.u.C3, v3(c3));
  gl.uniform1f(p.u.T, S.t % 3600); gl.uniform1f(p.u.Q, run(S, `${key}q`, 1, 2.6) % 3600); gl.uniform1f(p.u.roll, S.roll); gl.uniform1f(p.u.px, SPAN / side);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(cv, -SPAN / 2, -SPAN / 2, SPAN, SPAN);
} }];

export const GL = Object.fromEntries([
  ...LIST3.map(m => model(...m, true)),
  ...LIST2.map(m => model(...m)),
  model('map', 'Map', 'your background, but alive: the same lines run over him and spread out around him', [[255, 255, 255], [255, 255, 255], [255, 255, 255]]),
  model('hole', 'Black hole', 'light bends around him, a burning disk spins faster when he thinks', [[255, 74, 20], [255, 150, 60], [255, 236, 205]]),
  model('ferro', 'Venom', 'black liquid metal, he grows spikes when he talks', [[70, 120, 255], [190, 205, 255], [170, 70, 255]]),
  model('magma', 'Magma', 'dark rock with lava in the cracks, they open up when he talks', [[255, 58, 12], [255, 128, 20], [255, 214, 90]]),
  model('nebula', 'Nebula', 'a whole galaxy stuck inside him', [[60, 110, 255], [190, 70, 255], [255, 120, 170]]),
  model('plasma', 'Plasma', 'lightning shooting out of his core, more of it when he talks', [[80, 60, 255], [140, 100, 255], [120, 215, 255]]),
  model('prism', 'Prism', 'liquid chrome with a rainbow running over it', [[80, 225, 255], [150, 105, 255], [255, 105, 175]]),
  model('holo', 'Hologram', 'a projection of him with scan lines, he glitches', [[40, 225, 255], [90, 160, 255], [255, 70, 200]]),
]);
