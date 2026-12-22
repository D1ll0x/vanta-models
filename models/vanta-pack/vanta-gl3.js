// The top 3: whole little scenes instead of one material. Shared parts (HEAD, SURF, the moves) are in vanta-gl.js.
export const FRAG3 = SURF => ({
  // a burning skull: the jaw moves with his voice, fireballs circle him while he thinks
  skull: `mat3 H; float jaw;
float ell(vec3 v, vec3 r) { float a = length(v / r), b = length(v / (r * r)); return a * (a - 1.) / max(b, 1e-4); }
float cap(vec3 v, vec3 a, vec3 b, float r) { vec3 q = v - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)) - r; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
float teeth(vec3 q, float y0, float y1, float R) {        // a row of teeth on an arc
  float an = atan(q.x, q.z - 12.), w = .215, i = clamp(floor(an / w), -4., 3.) + .5; vec2 c = vec2(sin(i * w), cos(i * w)) * R; vec3 t = vec3(q.x - c.x, q.y - clamp(q.y, y0, y1), q.z - 12. - c.y);
  return length(t * vec3(1., .9, 1.)) - 2.75;
}
float skull(vec3 v) {
  vec3 w = H * v, q = vec3(abs(w.x), w.yz); float far = length(w + vec3(0., 5., 5.)) - 84.; if (far > 8.) return far;   // nowhere near him: skip the details
  float d = ell(q - vec3(0., 20., -8.), vec3(45., 42., 52.));
  d = smin(d, ell(q - vec3(0., -12., 17.), vec3(29., 31., 27.)), 16.);
  d = smin(d, cap(q, vec3(6., 13., 41.), vec3(27., 15., 30.), 6.), 10.);
  d = smin(d, cap(q, vec3(20., -11., 36.), vec3(41., -4., 4.), 5.2), 8.);
  d = smax(d, -(length(q - vec3(58., 4., 20.)) - 19.), 12.);
  d = smax(d, -(length(q - vec3(39., -34., 26.)) - 17.), 9.);
  d = smax(d, -ell(q - vec3(17.5, 1.5, 44.), vec3(12.5, 11., 21.)), 5.);
  d = smax(d, -ell(q - vec3(3.6, -15.5 + q.x * .5, 47.), vec3(4.6, 8.5, 13.)), 3.);
  d = smin(d, ell(q - vec3(0., -32., 21.), vec3(19., 9., 18.)), 6.);
  d = min(d, teeth(w, -45., -38., 22.));
  float c = cos(jaw), s = sin(jaw); vec3 j = q - vec3(0., -14., -4.); j.yz = vec2(c * j.y + s * j.z, c * j.z - s * j.y); j += vec3(0., -14., -4.);
  float m = cap(j, vec3(35., -14., -3.), vec3(28., -50., 4.), 5.); m = smin(m, cap(j, vec3(28., -50., 4.), vec3(10., -62., 31.), 6.2), 7.); m = smin(m, ell(j - vec3(0., -63., 31.), vec3(15., 8., 9.)), 7.);
  vec3 jw = vec3(w.x, j.yz); m = min(m, teeth(jw, -56., -50., 20.5));
  return min(d, m);
}
` + SURF('return skull(v);', 0.85) + `
float fire(vec2 p, float z, out float d) {   // how hot it is here; d: outside the flames
  float up = max(p.y + 34., 0.), t = T * (1.7 + .5 * M.y + .6 * M.w); vec3 g = vec3(p.x / 34., p.y / 52. - t, z + T * .3);
  float a = gn(g) + .5 * gn(g * vec3(2.1, 2., 1.) + 7.), b = gn(g * vec3(4.6, 3.8, 1.) + 3.);
  vec2 q = vec2(p.x + a * (6. + up * .24), p.y > -34. ? -34. + up * (.60 - .07 * M.w) : p.y); q.x *= 1. + up * .0032;
  d = length((q - vec2(0., 6.)) * vec2(1.04, .86)) - 56. + a * (12. + up * .20) + b * (7. + up * .13);
  return clamp(-d / 48., 0., 1.);
}
void main() {
  vec2 s0 = rot(roll) * p; s0.y += 9.; s0 /= 1.17;
  float yaw = .42 * sin(T * .43) + .22 * sin(T * .91) + M.y * .5 * sin(T * 1.6), pit = .10 + .09 * sin(T * .6) - .22 * M.y + .10 * M.w * sin(T * 9.), cy = cos(yaw), sy = sin(yaw), cx = cos(pit), sx = sin(pit);
  H = mat3(1., 0., 0., 0., cx, -sx, 0., sx, cx) * mat3(cy, 0., sy, 0., 1., 0., -sy, 0., cy); jaw = .03 + .025 * sin(T * 1.7) + .46 * M.w + .08 * M.x;
  float d0, d1, power = .9 + .12 * sin(T * 13.) * vn(vec3(T * 6., 1., 1.)) + .9 * M.w, h = fire(s0, 0., d0); vec3 fc = pal(.05 + 1.05 * smoothstep(.0, .8, h)) * (.55 + .75 * h);
  float fa = smoothstep(3., -14., d0) * mix(.72, .95, h), gl = clamp(.40 * exp(-max(d0, 0.) / 26.) * (1. + .6 * M.w), 0., 1.) * smoothstep(189., 140., length(p));
  vec3 col = fc * fa + mix(C1, C2, .25) * gl * (1. - fa); float A = fa + gl * (1. - fa);
  float near; vec3 v = hit(s0, near); float a = cover(near); mat3 I = transpose(H); vec3 e1 = I * vec3(17.5, 1.5, 33.), e2 = I * vec3(-17.5, 1.5, 33.);
  if (a > 0.) {
    vec3 n = normal(v), w = H * v; float f = 1. - clamp(n.z, 0., 1.), ao = 1.; for (int i = 1; i < 5; i++) { float k = float(i) * 3.2; ao -= max(k - skull(v + n * k), 0.) * .075; } ao = clamp(ao, 0., 1.);
    float grit = vn(w / 3.2) * .5 + vn(w / 9.) * .5, burn = smoothstep(.40, .70, vn(w / 21. + 4.) * .7 + grit * .35), rid = abs(gn(w / 25. + 2.) + .35 * gn(w / 9.)), crack = smoothstep(.035, .0, rid) * step(-36., w.y);
    vec3 bone = mix(vec3(.74, .69, .62), vec3(.13, .11, .12), burn * .85) * (.62 + .5 * grit);
    float key = max(dot(n, normalize(vec3(-.45, .62, .65))), 0.), low = max(dot(n, normalize(vec3(.35, -.75, .45))), 0.);
    vec3 c = bone * (vec3(.05, .05, .07) + vec3(.78, .80, .92) * key * .72 + C2 * low * .34 * power) * ao * ao;
    vec3 k1 = e1 - v, k2 = e2 - v, k3 = I * vec3(0., -44. - 10. * jaw, 12.) - v;
    c += (bone * .6 + .25) * mix(C2, C3, .25) * power * (70. * max(dot(n, normalize(k1)), 0.) / (dot(k1, k1) + 90.) + 70. * max(dot(n, normalize(k2)), 0.) / (dot(k2, k2) + 90.) + (120. + 300. * M.w) * max(dot(n, normalize(k3)), 0.) / (dot(k3, k3) + 70.));
    c += (C2 * crack * 1.3 + C1 * smoothstep(.14, .0, rid) * .32) * power * (.35 + .65 * ao) + mix(C1, C2, .5) * pow(f, 2.) * 1.05 * power * (.35 + .65 * ao) + vec3(1.) * pow(max(dot(reflect(vec3(0., 0., -1.), n), normalize(vec3(-.45, .62, .65))), 0.), 28.) * .30 * ao;
    float deep = smoothstep(26., 8., w.z) * step(abs(w.x), 26.) * step(w.y, -20.); c += C2 * deep * .12 * power;
    c = 1. - exp(-c * 1.65); col = mix(col, c, a); A = mix(A, 1., a);
  }
  // the fire in his eyes, trailing up, and flames licking over the top of him
  for (int i = 0; i < 2; i++) { vec3 e = i == 0 ? e1 : e2; float vis = smoothstep(-2., 14., e.z); vec2 q = s0 - e.xy; q.x += (gn(vec3(q.y / 9. - T * 3.2, float(i) * 5., T)) * .32) * max(q.y, 0.) * .8; q.y *= q.y > 0. ? .42 : 1.; float l = length(q);
    float g = exp(-l * l / 13.) * 1.15 + .30 * exp(-l / 7.); g *= vis * power; col += mix(C2, C3, exp(-l * l / 11.)) * g + vec3(1.) * vis * exp(-l * l / 5.) * .7; A = max(A, min(g, 1.)); }
  float h2 = fire(s0 * vec2(1.05, 1.) + vec2(3., -13.), 7., d1), lick = smoothstep(-8., -26., d1) * smoothstep(14., 66., s0.y + 16. * gn(vec3(s0.x / 17., T * 1.4, 2.))) * .80; col = mix(col, pal(.12 + h2 * 1.1) * (.75 + .6 * h2), lick * .8); A = max(A, lick * .8);
  for (int i = 1; i < 4; i++) { float o = M.y * smoothstep(.1, .5, M.y); if (o < .02) break; float g = Q * 2.2 + float(i) * 2.0944; vec3 b = vec3(cos(g) * 104., sin(g) * 26. - 4., sin(g) * -90.); vec2 q = s0 - b.xy; q.x += sin(g) * max(-q.x * sign(sin(g)), 0.) * .0; float l = length(q * vec2(.9, q.y > 0. ? .6 : 1.)) + 5. * gn(vec3(q / 9. - vec2(0., T * 3.), float(i))), k = (b.z > 0. ? 1. : 1. - a) * o, z = smoothstep(14., 3., l) * k; col = mix(col, pal(1.3 - l / 13.) * 1.1, z); float hz = .5 * exp(-max(l, 0.) / 10.) * k; col += C2 * hz; A = max(A, max(z, hz)); }
  float s = 0.; for (int i = 0; i < 16; i++) { float k = float(i), l = fract(T * (.26 + .017 * k) + k * .37); vec2 x = s0 - vec2((sin(k * 7.) * 62. + sin(T * 2. + k * 3.) * 15. * l) * (1. - .3 * l), -40. + l * 222.); s += smoothstep(2.7, .4, length(x)) * (1. - l) * smoothstep(.08, .25, l); }
  col += C3 * s; A = max(A, min(s, 1.)); float ed = smoothstep(190., 160., p.y) * smoothstep(190., 172., abs(p.x)); o = vec4(clamp(col, 0., 1.) * ed, clamp(A, 0., 1.) * ed);
}`,

  // a black shell broken to pieces around a star; its light shoots out through the cracks
  shatter: `vec4 K[15]; float gap;                // the pieces: direction, how far each one is pushed out
float shard(vec3 u, out float push) { float a = -2., b = -2.; vec4 ka = K[0], kb = K[0]; for (int i = 0; i < 15; i++) { vec4 k = K[i]; float d = dot(u, k.xyz); if (d > a) { b = a; kb = ka; a = d; ka = k; } else if (d > b) { b = d; kb = k; } } push = ka.w; return (a - b) / max(length(ka.xyz - kb.xyz), .01); }
` + SURF(`float r = length(v), b = base(v); if (b > 66.) return b - 58.; float o, s = shard(v / max(r, 1.), o); if (o > 500.) return max(s * r * .9, 1.5);
  float sh = abs(b + 9. - o) - 8.; if (sh < 6.) sh += 1.1 * gn(v / 14. + o * 3.); float e = (gap - s) * r; return -smin(-sh, -e, 4.);`, 0.6) + `
void main() {
  float cy = cos(Q * .2), sy = sin(Q * .2), beat = .5 + .5 * sin(T * 2.1), power = .85 + .25 * beat + 1.0 * M.w; gap = .068 + .018 * beat + .10 * M.w + .05 * M.y;
  for (int i = 0; i < 15; i++) {
    float k = float(i), y = 1. - (k + .5) / 7.5, g = k * 2.39996 + 1.3 * hash(vec3(k, 1., 1.)), r = sqrt(max(0., 1. - y * y)), h = hash(vec3(k, 5., 2.)); vec3 u = vec3(cos(g) * r, y + .22 * (h - .5), sin(g) * r); u = normalize(u);
    u.xz = mat2(cy, sy, -sy, cy) * u.xz; u.xy *= rot(.35 + .1 * sin(T * .4)); K[i] = vec4(u, 2. + 9. * h * (.6 + .4 * sin(T * 1.1 + k * 2.)) + 17. * smoothstep(.72, .8, h) * (.8 + .2 * sin(T * .8 + k)) + 34. * M.w * h * h + 16. * M.y * h * (.5 + .5 * sin(T * 3. + k)) + 5. * M.x * sin(T * 6. + k * 1.7)); if (i == 5 || i == 8 || i == 2 || i == 12) K[i].w = 999.;   // these are gone: you see right in
  }
  float near; vec3 v = hit(p, near); float a = cover(near), rc = 27. * (1. + .05 * beat + .22 * M.w), l2 = length(p); vec3 col = vec3(0.); float zf = a > .5 ? v.z : -150., A = a;
  if (a > 0.) {
    vec3 n = normal(v), r = reflect(vec3(0., 0., -1.), n), L = -normalize(v); float o1, s = shard(-L, o1); float d = length(v), f = 1. - clamp(n.z, 0., 1.), inner = smoothstep(4., -13., base(v) + 9. - o1), E = power * (.35 + 1.9 * inner * inner) * 5200. / (d * d + 900.), la = dot(n, L);
    vec3 g = v / 23. + o1 * .2 * 0. + 3.; float rid = abs(gn(g) + .3 * gn(g * 3.)), vein = smoothstep(.030, .0, rid), hot = smoothstep(.10, .0, s - gap);
    vec3 c = vec3(.012, .013, .020) + vec3(.10, .11, .15) * pow(max(dot(n, normalize(vec3(-.45, .7, .5))), 0.), 1.5) * (.6 + .7 * vn(v / 4.));
    c += mix(mix(C1, C2, .75), C3, inner * .75) * E * max(la, 0.) * .85 + C1 * E * smoothstep(-.75, .25, la) * .16 + (C2 * vein * .95 + C1 * smoothstep(.13, .0, rid) * .22) * power * (.35 + .65 * hot) + mix(C1, C2, .6) * hot * hot * .50 * power;
    float box = smoothstep(.50, .60, r.y) * smoothstep(.95, .85, r.y) * smoothstep(.7, .5, abs(r.x + .1)), strip = smoothstep(.72, .80, r.x) * smoothstep(.97, .90, r.x);
    c += vec3(.85, .92, 1.) * box * .22 + C1 * strip * .14 + mix(C1, C2, .4) * pow(f, 3.) * .75; col = (1. - exp(-c * 1.5)) * a;
  }
  if (l2 < rc + 2.) { float zc = sqrt(max(rc * rc - l2 * l2, 0.)); if (zf < zc) { vec3 u = vec3(p, zc) / 13.; float k = gn(u + vec3(0., 0., Q * .6)) + .5 * gn(u * 2.2 - Q * .5), e = smoothstep(rc + 1., rc - 1.5, l2); vec3 c = mix(C2, C3, clamp(.62 + .8 * k, 0., 1.)) * 1.05 + vec3(1.) * smoothstep(.0, .55, k + .35) * .55 + C2 * pow(l2 / rc, 4.) * .4; col = mix(col, min(c, 1.), e); A = max(A, e); } }
  // the light itself: free inside the shell, only through the gaps outside
  float j = hash(vec3(gl_FragCoord.xy, 1.)), li = 0., wh = 0.;
  for (int i = 0; i < 26; i++) {
    float z = 128. - (float(i) + j) * 9.9; if (z < zf) break; vec3 x = vec3(p, z); float r = length(x); if (r < rc) break; if (r > 172.) continue; float o1, s = shard(x / r, o1), b = base(x) - (o1 > 500. ? 0. : o1);
    float open_ = mix(1., (o1 > 500. ? 1. : smoothstep(gap * 1.7, gap * .4, s)), smoothstep(-15., -3., b)), dust = .55 + .9 * vn(vec3(x / 15. - normalize(x) * T * 1.6));
    float k = open_ * dust * exp(-max(r - 70., 0.) / 60.) * 1050. / (r * r + 260.); li += k; wh += k * exp(-r / 34.);
  }
  float w = clamp(1. - exp(-li * .40 * power), 0., 1.) * smoothstep(189., 135., l2); vec3 lc = mix(mix(C1, C2, clamp(li * .30, 0., 1.)), C3, clamp(wh * .55, 0., .9));
  col += lc * w * (1. - col * .5); A = max(A, w);
  float fl = exp(-abs(p.y) / 1.5) * exp(-abs(p.x) / (46. + 50. * M.w)) * .55 * power * smoothstep(188., 120., abs(p.x)); col += mix(C2, C3, .4) * fl; A = max(A, min(fl, 1.));
  for (int i = 0; i < 16; i++) {                            // splinters
    float k = float(i), g = Q * (.25 + .02 * k) + k * 2.4, r = 100. + 32. * hash(vec3(k, 2., 7.)) + 22. * M.w; vec3 b = vec3(cos(g) * r, sin(k * 5.) * 62. + 5. * sin(T + k), sin(g) * r); b.xy *= rot(.4); if (b.z < zf && a > .5) continue;
    vec2 q = rot(T * (.4 + .1 * k) + k) * (p - b.xy); float z = 2.2 + 3.4 * hash(vec3(k, 9., 1.)), e = abs(q.x) * 1.5 + abs(q.y) * .75 - z, m = smoothstep(px, 0., e); vec3 c = mix(vec3(.02), mix(C2, C3, .4) * power * .9, smoothstep(-.2, .9, dot(normalize(q + 1e-3), normalize(-(rot(T * (.4 + .1 * k) + k) * b.xy)))));
    col = mix(col, c, m); A = max(A, m);
  }
  o = vec4(clamp(col, 0., 1.), clamp(A, 0., 1.));
}`,

  // a storm at sea inside a glass drop: waves, a tiny ship with a lantern, moon, rain, lightning
  storm: `float AMP, LV; vec3 SP, UX, UY, UZ;
float sea(vec2 g, int n) { float a = 1., s = 0.; g /= 44.; g.y -= T * .20; for (int i = 0; i < n; i++) { float w = 1. - abs(2. * vn(vec3(g + T * .16 * float(i + 1), float(i) * 7. + T * .22)) - 1.); s += a * w * sqrt(w) * (i == 0 ? 1.05 : .9); g = mat2(1.6, 1.15, -1.15, 1.6) * g; a *= .30; } return LV + AMP * (s - .85); }
float ship(vec3 v) { v -= SP; float l = length(v); if (l > 42.) return l - 38.; vec3 q = vec3(dot(v, UX), dot(v, UY), dot(v, UZ)) / 1.4;
  vec3 r = vec3(16., 8., 5.5), k = q - vec3(0., 2. + q.x * q.x * .012, 0.); float a = length(k / r), d = max(a * (a - 1.) / max(length(k / (r * r)), 1e-3), k.y - 1.);
  d = min(d, max(length(q.xz) - .75, abs(q.y - 13.) - 13.)); float t = q.y - 5.;
  float s1 = max(max(1.2 - q.x, q.x - 11.5 + t * .55), max(-t, t - 19.)) * .85, s2 = max(max(q.x + 1.2, -q.x - 11. + t * .62), max(-t, t - 16.)) * .85; float be = q.z - 1.6 * sin(clamp(t / 18., 0., 1.) * 3.14);
  return min(d, min(max(s1, abs(be) - .55), max(s2, abs(be) - .55))) * 1.0; }
` + SURF('return base(v);') + `
void main() {
  LV = -26. + 2. * sin(T * .7); AMP = 12. + 3. * M.x + 13. * M.w + 7. * M.y;
  float near; vec3 v = hit(p, near), n = normal(v), col = vec3(0.); float a = cover(near), f = 1. - clamp(n.z, 0., 1.);
  float beat = T * (.55 + .0 * M.w), id = floor(beat), ft = fract(beat), on = step(.30 - .28 * M.w - .15 * M.y, hash(vec3(id, 4., 2.))), flash = on * exp(-ft * 6.5) * (.55 + .45 * sin(ft * 95.)) + M.w * .35 * step(.5, vn(vec3(T * 9., 2., 2.))); flash = max(flash, 0.);
  if (a > 0.) {
    vec3 rd = normalize(vec3(p.x * .0026 - n.x * .10, -.30 + p.y * .0020 - n.y * .06, -1.)), moon = normalize(vec3(.32, .42, -1.));
    SP = vec3(-6. + 17. * sin(T * .17), 0., 8. + 9. * cos(T * .13)); float h0 = sea(SP.xz, 2), hx = sea(SP.xz + vec2(9., 0.), 2), hz = sea(SP.xz + vec2(0., 7.), 2); SP.y = mix(h0, LV + 3., .25) + 2.5;
    UX = normalize(vec3(9., (hx - h0) * .75, 2.5)); UZ = normalize(vec3(-2., (hz - h0) * .5, 7.)); UY = normalize(cross(UZ, UX)); UZ = cross(UX, UY); vec3 lamp = SP + UX * -16. + UY * 13.;
    vec3 x = v + rd * 1.5; float lm = 1e3; int what = 0; float h = sea(x.xz, 3);
    if (x.y < h) what = 3; else for (int i = 0; i < 70; i++) {
      h = sea(x.xz, 3); float d = x.y - h, s = ship(x); lm = min(lm, length(x - lamp)); if (d < .25) { what = 1; break; } if (s < .25) { what = 2; break; } if (i > 2 && base(x) > 1.) break; x += rd * min(max(d * .5, .35), max(s, .35)); }
    vec3 sky; { vec2 g = vec2(x.x, x.y) / 30.; float c1 = gn(vec3(g * vec2(.8, 1.5) + vec2(T * .10, 0.), T * .07)), cl = clamp(.5 + .9 * c1 + .5 * gn(vec3(g * vec2(2., 3.4) + T * .16, 3.)) + .22 * gn(vec3(g * vec2(5., 7.), T * .2)), 0., 1.);
      vec2 mp = vec2(x.x, x.y) - vec2(25., 27.); float ml = length(mp), disc = smoothstep(9.5, 8.5, ml);
      sky = mix(C1 * .10, C1 * 1.15 + C3 * .16, cl * smoothstep(-20., 60., x.y) * .8 + .12) + C3 * (.55 * exp(-ml / 15.) * (.35 + cl)) + C3 * disc * (.85 + .15 * vn(vec3(mp / 3., 1.))) * smoothstep(.85, .45, cl);
      float bx = (hash(vec3(id, 7., 1.)) - .5) * 92., yy = x.y, off = bx + (gn(vec3(yy / 21., id * 3., 1.)) * 1.2 + gn(vec3(yy / 7., id * 5., 2.)) * .45) * 17., br = bx + 14. * (60. - yy) / 60. * sign(bx + .1) + gn(vec3(yy / 8., id, 9.)) * 9.;
      float bolt = 1.7 / (abs(x.x - off) + .55) + step(yy, 34.) * .7 / (abs(x.x - br) + .6); sky += (C3 * bolt * 1.25 + mix(C2, C3, .7) * cl * exp(-abs(x.x - bx) / 38.) * 1.1) * flash; }
    float haze = smoothstep(20., 150., v.z - x.z);
    if (what == 1) {
      vec2 e = vec2(.7, 0.); vec3 m = normalize(vec3(sea(x.xz - e.xy, 5) - sea(x.xz + e.xy, 5), 1.4, sea(x.xz - e.yx, 5) - sea(x.xz + e.yx, 5))), r = reflect(rd, m); float fr = .05 + .75 * pow(1. - max(dot(m, -rd), 0.), 4.), up = (x.y - LV) / AMP;
      vec3 to = lamp - x; float foam = smoothstep(.42, .85, up + .35 * vn(vec3(x.xz / 3.2, T * .6)) - .10) * (.45 + .55 * vn(vec3(x.xz / 1.7, T)));
      col = C1 * (.10 + .10 * max(m.y, 0.)) + C2 * smoothstep(-.35, .8, up) * (.20 + .55 * flash) + (C1 * .55 + C3 * .10) * fr + C3 * pow(max(dot(r, moon), 0.), 26.) * .95 + C3 * foam * (.36 + .9 * flash);
      col += vec3(1., .58, .20) * (190. / (dot(to, to) + 120.)) * (.10 + pow(max(dot(r, normalize(to)), 0.), 7.) * 1.5) + C3 * flash * (.10 + fr * .8); col = mix(col, sky * .8 + C1 * .08, haze * .55);
    } else if (what == 2) {
      vec2 e = vec2(.5, -.5); vec3 m = normalize(e.xyy * ship(x + e.xyy) + e.yyx * ship(x + e.yyx) + e.yxy * ship(x + e.yxy) + e.xxx * ship(x + e.xxx)), q = x - SP, to = lamp - x; float sail = step(6.4, dot(q, UY)) * step(1.6, length(vec2(dot(q, UX), dot(q, UZ))));
      col = mix(vec3(.17, .09, .05), vec3(.80, .76, .68), sail) * (.16 + .55 * max(dot(m, normalize(vec3(.4, .7, .5))), 0.) + 1.3 * flash) + vec3(1., .55, .18) * (.25 + max(dot(m, normalize(to)), 0.)) * 85. / (dot(to, to) + 60.);
    } else if (what == 3) {
      float dd = h - x.y, shaft = vn(vec3(x.x / 8. + x.y / 21., T * .4, 2.)); col = mix(C2 * .46, C1 * .13, smoothstep(0., 46., dd)) * (.75 + .6 * shaft) + C3 * smoothstep(2.6, .0, dd) * .75 + C2 * flash * .45 * exp(-dd / 26.);
      for (int i = 0; i < 6; i++) { float k = float(i), t = fract(T * (.10 + .02 * k) + k * .37); vec2 b = p - vec2(46. * sin(k * 2.7) + 3. * sin(T * 2. + k), mix(-86., LV - 4., t)); float l = length(b); col += C3 * smoothstep(1.2, 0., abs(l - 1.6 - .3 * k)) * .35; }
    } else col = sky;
    if (what != 3) { vec2 g = vec2(p.x + p.y * .22, p.y * .11 + T * 9.); float c = floor(g.x / 2.6), dr = hash(vec3(c, floor(g.y + hash(vec3(c, 1., 1.)) * 9.), 3.)); col += C3 * step(.90, dr) * smoothstep(.5, .1, abs(fract(g.x / 2.6) - .5)) * (.10 + .30 * flash); }
    float lg = exp(-lm * .30) * .95 + exp(-lm * .07) * .20; if (what != 3) col += vec3(1., .62, .24) * lg;
    vec3 r = reflect(vec3(0., 0., -1.), n); float box = smoothstep(.55, .64, r.y) * smoothstep(.95, .86, r.y) * smoothstep(.62, .46, abs(r.x + .22));
    col = 1. - exp(-col * 1.7); col *= 1. - .45 * pow(f, 3.); col += vec3(1.) * box * .0 + mix(C2, C3, .4) * pow(f, 3.2) * (.80 + .7 * flash) + vec3(1.) * pow(max(dot(n, normalize(vec3(-.42, .6, .68))), 0.), 160.) * .85 + C3 * smoothstep(.60, .95, dot(r, normalize(vec3(.6, -.7, .1)))) * .28;
  }
  float g = clamp(glow(near) * (.34 + 1.5 * flash + .3 * M.w), 0., 1.); o = vec4(mix(mix(C2, C3, .5 * flash) * g, clamp(col, 0., 1.), a), mix(g, 1., a));
}`,
});

export const LIST3 = [
  ['skull', 'Reaper', 'a burning skull, he actually talks with his jaw and fireballs circle him when he thinks', [[112, 14, 255], [206, 60, 255], [255, 214, 255]]],
  ['shatter', 'Shattered star', 'a broken black shell floating around a star, light shoots out through the cracks', [[52, 60, 255], [60, 180, 255], [224, 246, 255]]],
  ['storm', 'Storm', 'a whole storm at sea inside a drop of glass, with a tiny ship and lightning', [[22, 74, 150], [34, 178, 190], [198, 232, 255]]],
];
