// 8 more materials for the 3D blob in vanta-gl.js (which holds the shared part: HEAD, SURF and the moves).
export const FRAG2 = SURF => ({
  // blood plasma: a beating heart of light in a drop of blood. Thick blood runs over the outside, through the gaps you
  // see the glowing plasma, the cells tumbling in it and the shadows they throw; drops circle him and melt back in.
  blood: `vec3 P[13], X[13]; vec4 D[7]; float beat;
float film(vec3 v) { vec3 g = v / 41. + vec3(0., Q * .10, 0.); return gn(g + .9 * gn(g * 1.35 + vec3(Q * .13, 5., 2.))); }   // where the blood is thick
float cell(vec3 q, vec3 x) { float h = dot(q, x), r = length(q - h * x); return smin(length(vec2(r - 9.4, h)) - 5., max(r - 9.4, abs(h) - 1.7), 5.); }
float cells(vec3 v) { float d = 1e3; for (int i = 0; i < 13; i++) { vec3 q = v - P[i]; float l = length(q); d = min(d, l > 20. ? l - 15. : cell(q, X[i])); } return d; }
` + SURF(`float d = base(v) - 5. * beat; for (int i = 0; i < 7; i++) d = smin(d, length(v - D[i].xyz) - D[i].w, 24.);
  if (d > 30.) return d - 22.;
  float m = film(v), k = max(m - .10, 0.); return d - 6. * smoothstep(.0, .20, m) - (90. * M.w + 24. * M.y) * k * k * 2.4;`, 0.56) + `
void main() {
  float ph = fract(Q * .92); beat = exp(-ph * 8.) * smoothstep(0., .05, ph) + .65 * exp(-max(ph - .24, 0.) * 9.) * smoothstep(.22, .28, ph); beat = min(beat + .35 * M.w, 1.3);
  for (int i = 0; i < 7; i++) {
    float k = float(i), g = Q * (.55 + .07 * k) + k * 2.1, r = 88. + 13. * sin(Q * .6 + k * 2.6) + 16. * M.w + 8. * beat;
    D[i] = vec4(r * cos(g), r * (.42 * sin(g) + .30 * cos(g + k)) , r * .75 * sin(g), 5.5 + 3.2 * hash(vec3(k, 3., 1.)) + 2. * beat); D[i].xy *= rot(.5 + k * .9);
  }
  for (int i = 0; i < 13; i++) {
    float k = float(i); int j = i < 7 ? 0 : 1 + (i - 7) / 2; float s = Q * (.26 + .03 * k), w = j == 0 ? 43. : 13.;
    vec3 u = normalize(vec3(sin(s + k * 2.4), cos(s * .8 + k * 1.7), .9 * sin(s * .9 + k * 3.9) + .15)); P[i] = (j == 0 ? vec3(0.) : B[j].xyz * 1.05) + u * w * (1. + .10 * beat);
    X[i] = normalize(vec3(sin(s * 1.7 + k), cos(s * 1.2 + k * 2.), .5 + sin(s + k * 5.)));
  }
  float near; vec3 v = hit(p, near), n = normal(v), r = reflect(vec3(0., 0., -1.), n), col = vec3(0.); float a = cover(near), f = 1. - clamp(n.z, 0., 1.), power = .85 + 1.0 * beat + .6 * M.w;
  if (a > 0.) {
    float m = film(v), loose = smoothstep(7., 15., base(v)), thick = max(smoothstep(.055, .15, m), loose);
    vec3 rd = refract(vec3(0., 0., -1.), n, .82), x = v + rd * 3., tr = vec3(1.), c = vec3(0.), sink = .002 + .009 * (1. - C1);
    if (thick < .98) for (int i = 0; i < 48; i++) {
      float d = cells(x), l = length(x), E = power * 600. / (l * l + 165.); vec3 L = -x / max(l, 1e-3);
      if (d < .4) {                                          // a cell, lit from the middle
        vec2 e = vec2(.6, -.6); vec3 q = normalize(e.xyy * cells(x + e.xyy) + e.yyx * cells(x + e.yyx) + e.yxy * cells(x + e.yxy) + e.xxx * cells(x + e.xxx));
        float la = dot(q, L), rim = pow(1. - clamp(q.z, 0., 1.), 2.);
        c += tr * (C1 * (.06 + 1.7 * E * max(la, 0.) + .55 * E * max(-la, 0.) + .28 * max(dot(q, normalize(vec3(-.4, .7, .6))), 0.)) + mix(C1, C2, .6) * rim * (E * 1.5 + .10) + C3 * pow(max(dot(reflect(rd, q), L), 0.), 18.) * E * .8);
        tr = vec3(0.); break;
      }
      if (i > 3 && base(x) > 3.) break;
      float st = clamp(d, 1.2, 5.), sh = 1.;
      for (int j = 0; j < 13; j++) { float t = clamp(dot(P[j], -L), 0., l); if (t < l - 5.) sh *= mix(.04, 1., smoothstep(6., 12.5, length(P[j] + L * t))); }   // shadows in the light
      float z = gn(x / 17. + vec3(0., -Q * .5, Q * .2)), vein = smoothstep(.075, .0, abs(z)) * smoothstep(62., 14., l);
      vec3 fog = mix(mix(C3, C2, smoothstep(5., 27., l)), C1 * .62, smoothstep(24., 60., l));
      c += tr * fog * E * st * (.021 * sh * (.65 + 1.2 * z) + .050 * vein * (.6 + beat)); tr *= exp(-st * sink * 1.3); x += rd * st;
    }
    float li = clamp(dot(n, normalize(vec3(-.45, .72, .55))), 0., 1.), leak = smoothstep(.19, .06, m) * (1. - loose);
    vec3 blood = C1 * (.015 + .24 * li * li) + C1 * power * (.045 + .62 * leak) + C2 * leak * leak * power * .34;
    col = mix(c * 1.12 + C1 * .03, blood, thick * .94);
    float box = smoothstep(.42, .56, r.y) * smoothstep(.96, .84, r.y) * smoothstep(.72, .54, abs(r.x + .16)), strip = smoothstep(.70, .80, r.x) * smoothstep(.97, .90, r.x) * smoothstep(.55, .2, abs(r.y));
    col += vec3(1., .93, .90) * box * mix(.10, .85, thick) + mix(C1, vec3(1.), .45) * strip * mix(.2, .6, thick) + C1 * smoothstep(-.45, -.85, r.y) * .35;
    col += C1 * pow(f, 2.4) * (.75 + .5 * beat) + C2 * pow(f, 6.) * .6 + vec3(1.) * pow(max(dot(n, normalize(vec3(-.30, .55, .78))), 0.), 260.) * .9;
    col = 1. - exp(-col * 1.55); col = mix(vec3(dot(col, vec3(.3, .5, .2))), col, 1.18);
  }
  float d = max(base(vec3(p, 0.)), 0.), l = length(p); vec2 u = p / max(l, 1.);
  float ray = pow(clamp(.5 + 1.1 * gn(vec3(u * 3.4, Q * .22)) + .5 * gn(vec3(u * 9., Q * .35)), 0., 1.), 2.), ring = exp(-pow((l - 74. - 118. * ph) / (2.5 + 7. * ph), 2.)) * pow(1. - ph, 2.) * .38;
  float g = (.42 * exp(-d / 13.) + (.12 + .45 * ray) * exp(-d / 34.)) * (.62 + .75 * beat) + ring; g = clamp(g * smoothstep(189., 140., l), 0., 1.);
  o = vec4(mix(mix(C1, C2, .30 * exp(-d / 9.) + .25 * ray * exp(-d / 20.)) * g, clamp(col, 0., 1.), a), mix(g, 1., a));
}`,

  // a star: boiling surface, flares
  sun: SURF('return base(v);') + `
void main() {
  float near; vec3 v = hit(p, near), n = normal(v), g = v / 27.; float a = cover(near), f = 1. - clamp(n.z, 0., 1.), z = Q * .3;
  vec3 w = vec3(gn(g * .7 + vec3(0., 0., z)), gn(g * .7 + vec3(7., 0., -z)), gn(g * .7 + vec3(13., z, 0.)));
  float h = clamp(.52 + .62 * gn(g + w * 1.9 + vec3(0., 0., z)) + .42 * gn(g * 2.6 + w * 2.6 - z) + .22 * gn(g * 6. + z * 2.), 0., 1.), spot = smoothstep(.30, .52, .5 + gn(g * .55 + 31. + vec3(z * .2)));
  vec3 col = pal(h * 1.25 - .12) * (.42 + .85 * h) * mix(.38, 1., spot) + C3 * pow(h, 5.) * (.7 + .5 * M.w) + C2 * pow(f, 2.) * .75;
  float d = max(base(vec3(p, 0.)), 0.); vec2 u = normalize(p + 1e-3);
  float ray = .5 + .9 * gn(vec3(u * 3.2, d / 70. - T * .35)) + .5 * gn(vec3(u * 8., d / 40. - T * .7)), arc = smoothstep(.13, 0., abs(gn(vec3(p / 24., T * .22)))) * exp(-d / (9. + 12. * M.w + 7. * M.y));
  float c = exp(-d / (11. + 20. * clamp(ray, 0., 1.) + 16. * M.w)) * (.40 + .55 * clamp(ray, 0., 1.)) + arc * .6; c = clamp(c * smoothstep(189., 125., length(p)), 0., 1.);
  o = vec4(mix(pal(c * .85) * c, min(col, 1.), a), mix(c, 1., a));
}`,

  // cut diamonds: light goes in, bounces off the back and comes out split into colours
  diamond: `mat3 F;
float gem(vec3 v, float r) { v = abs(F * v); float a = max(max(dot(v, vec3(0., .52573, .85065)), dot(v, vec3(.85065, 0., .52573))), dot(v, vec3(.52573, .85065, 0.))); return max(a, dot(v, vec3(.57735)) * 1.03) - r; }
` + SURF('float d = gem(v - B[0].xyz, B[0].w * 1.06); for (int i = 1; i < 4; i++) d = smin(d, gem(v - B[i].xyz * 1.12, B[i].w * .86), 5.); return d;', 0.9) + `
vec3 env(vec3 d, float s) { float a = sin(d.x * 6. + d.y * 3. + s) * sin(d.y * 7. - d.z * 4. + 1.); return pal(.5 + .5 * sin(d.y * 2.5 + d.x * 2. + s)) * (.10 + .85 * smoothstep(.0, .75, a)) + vec3(1.) * smoothstep(.62, .9, a) * .9; }
void main() {
  float y = Q * .42, c = cos(y), s = sin(y); F = mat3(c, 0., -s, 0., 1., 0., s, 0., c) * mat3(1., 0., 0., 0., .92, .39, 0., -.39, .92);
  float near; vec3 v = hit(p, near), n = normal(v), i0 = vec3(0., 0., -1.), r = reflect(i0, n), q = refract(i0, n, .6), x = v - n * 2.; float a = cover(near), f = pow(1. - clamp(n.z, 0., 1.), 3.);
  vec3 col = vec3(0.);
  if (a > 0.) {
    for (int b = 0; b < 2; b++) {
      for (int i = 0; i < 18; i++) { float d = -map(x); if (d < .3) break; x += q * max(d, 1.); }
      vec3 m = normal(x), t = refract(q, -m, 1.5); if (dot(t, t) < .1) t = reflect(q, m);
      vec3 k = vec3(env(t, 0.).r, env(t + .05, .12).g, env(t + .1, .24).b); col += k * (b == 0 ? .62 : .42); q = reflect(q, m); x -= m * 2.;
    }
    col = col * (.85 + .7 * M.w) + C2 * .05;
    col += env(r, 1.) * (.12 + .7 * f) + vec3(1.) * pow(max(dot(r, normalize(vec3(-.45, .6, .65))), 0.), 40.) * 1.1;
  }
  vec2 e = p - vec2(-34., 46.); float tw = pow(max(0., sin(T * 1.7)), 8.) * (exp(-abs(e.x) * .8 - abs(e.y) * .07) + exp(-abs(e.y) * .8 - abs(e.x) * .07));   // a twinkle
  float g = glow(near) * .8 * (1. + .7 * M.w), A = max(mix(g, 1., a), min(tw, 1.));
  o = vec4(min(mix(mix(C1, C3, .5 + p.x / 200.) * g, min(col, 1.), a) + vec3(tw), 1.), A);
}`,

  // a little living planet: oceans, land, clouds, city lights on the night side
  planet: SURF('return base(v);') + `
void main() {
  float near; vec3 v = hit(p, near), n = normal(v), u = v; float a = cover(near), f = 1. - clamp(n.z, 0., 1.); u.xz *= rot(Q * .22); u /= 44.;
  vec3 L = normalize(vec3(-.62, .42, .55));
  float h = gn(u * 1.1 + 3.) * .9 + gn(u * 2.4 + 9.) * .42 + gn(u * 5.5) * .2, land = smoothstep(.03, .07, h), day = smoothstep(-.12, .38, dot(n, L)), li = clamp(dot(n, L), 0., 1.);
  vec3 q = u + vec3(Q * .03, 0., Q * .02); float cl = smoothstep(.02, .42, gn(q * 1.5 + gn(q * 2.) * 1.2 + 20.) * .8 + gn(q * 4. + 5.) * .4 + gn(q * 9.) * .16);
  vec3 sea = C1 * (.30 + .5 * smoothstep(-.35, .04, h)) + C3 * smoothstep(-.05, .03, h) * .25, soil = mix(C2 * .62, mix(C2, vec3(.75, .62, .4), .6), smoothstep(.12, .42, h)); soil = mix(soil, vec3(.95), smoothstep(.72, .92, abs(normalize(v).y) + h * .25));
  vec3 c = mix(sea, soil, land) * (.10 + 1.15 * li) + vec3(1.) * (1. - land) * pow(max(dot(reflect(-L, n), vec3(0., 0., 1.)), 0.), 24.) * .55 * day;
  c = mix(c, vec3(1.) * (.07 + .98 * li), cl * .88);
  float city = smoothstep(.60, .85, vn(u * 13.)) * smoothstep(.45, .62, vn(u * 3.6 + 40.)) * land * (1. - day) * (1. - cl * .8);
  c += vec3(1., .72, .32) * city * (1.5 + 1.8 * M.w) + C3 * pow(f, 2.6) * (.18 + .95 * day);
  float storm = step(.86 - .3 * M.w - .12 * M.y, hash(vec3(floor(T * 7.), 3., 1.))); c += C3 * storm * cl * smoothstep(.62, .85, vn(u * 2. + floor(T * 7.) * 3.)) * (1. - day * .7) * 1.4;
  float g = glow(near) * (.35 + 1.05 * smoothstep(-.7, .8, dot(normalize(p + 1e-3), normalize(L.xy)))) * (1. + .5 * M.w);
  o = vec4(mix(mix(C3, C1, .4) * g, min(c, 1.), a), mix(g, 1., a));
}`,

  // black chip with light running through the traces
  circuit: SURF('return base(v);') + `
vec2 trace(vec2 g, float s) {          // x: the line, y: the light running along it
  float row = floor(g.y), h = hash(vec3(row, s, 1.)), x = g.x / 6. + h * 9., seg = floor(x), t = fract(x) * 6., on = step(.34, hash(vec3(row, seg, s))), y = abs(fract(g.y) - .5);
  float line = smoothstep(.17, .08, y) * smoothstep(.5, .7, t) * smoothstep(5.5, 5.3, t), e = min(length(vec2(t - .5, y)), length(vec2(t - 5.5, y))), pad = smoothstep(.11, .04, abs(e - .25));
  float r = fract(t / 6. * (h > .5 ? 1. : -1.) - T * (.35 + .5 * h) * (1. + M.y) + hash(vec3(seg, row, s + 2.)));
  return on * vec2(max(line, pad), max(line, pad) * pow(r, 7.));
}
void main() {
  float near; vec3 v = hit(p, near), n = normal(v), u = v, m = n; float a = cover(near), f = 1. - clamp(n.z, 0., 1.); u.xz *= rot(Q * .22); m.xz *= rot(Q * .22);
  vec3 b = abs(m); vec2 g = b.z > b.x && b.z > b.y ? u.xy : b.x > b.y ? u.zy : u.xz; g /= 8.5;
  float s = b.z > b.x && b.z > b.y ? 3. : b.x > b.y ? 5. : 7.; vec2 t = trace(g, s), t2 = trace(g.yx + .5, s + 20.); t = max(t, t2 * vec2(.8, 1.));
  vec2 cc = floor(g / 5.), cf = abs(fract(g / 5.) - .5) * 5.; float chip = step(.80, hash(vec3(cc, s + 40.))), box = max(cf.x, cf.y), in_ = smoothstep(1.55, 1.45, box) * chip, rim = smoothstep(.12, .03, abs(box - 1.5)) * chip;
  float li = clamp(dot(n, normalize(vec3(-.45, .7, .55))), 0., 1.), k = smoothstep(1., .55, f), core = exp(-dot(cf, cf) * 1.3) * chip * (.5 + .5 * sin(T * 3. + hash(vec3(cc, 1.)) * 9.) + 1.2 * M.w);
  vec3 col = C1 * .05 + vec3(.012, .016, .022) + vec3(.07) * li; t *= 1. - in_;
  col += k * (C1 * t.x * (.42 + .6 * M.w) + mix(C2, C3, .45) * t.y * (2.1 + M.w) + C2 * rim * .8 + C3 * core * .9);
  col += C2 * pow(f, 2.8) * .95 + vec3(1.) * .35 * pow(max(dot(n, normalize(vec3(-.42, .6, .68))), 0.), 50.);
  float gl = glow(near) * (.8 + .8 * M.w); o = vec4(mix(C2 * gl, min(col, 1.), a), mix(gl, 1., a));
}`,

  // he's on fire
  flame: `
void main() {
  float up = max(p.y + 20., 0.), t = T * (1.5 + .5 * M.y); vec3 g = vec3(p.x / 40., p.y / 58. - t, T * .25);
  float w = gn(g) + .5 * gn(g * vec3(2.2, 2., 1.) + 9.), w2 = gn(g * vec3(4.5, 3.6, 1.) + 3.);
  vec2 q = vec2(p.x + w * (9. + up * .34), p.y > -20. ? -20. + up * (.56 - .1 * M.w) : p.y); q.x *= 1. + up * .0036;
  float d = base(vec3(q, 0.)) + w * (7. + up * .30) + w2 * (4. + up * .16), h = clamp(-d / 62., 0., 1.);
  float e = smoothstep(4., -9., d), hot = smoothstep(.12, .85, h + .16 * w2); vec3 col = pal(.12 + 1.0 * hot) * (.62 + .6 * hot) + vec3(1.) * pow(hot, 3.5) * .45;
  col *= .9 + .35 * M.w; float edge = smoothstep(-16., 0., d) * e; col += C2 * edge * .35;
  float A = e * mix(.80, 1., hot), s = 0.;
  for (int i = 0; i < 12; i++) { float k = float(i), l = fract(T * (.30 + .02 * k) + k * .37); vec2 x = p - vec2((sin(k * 7.) * 58. + sin(T * 2. + k * 3.) * 13. * l) * (1. - .45 * l), -30. + l * 205.); s += smoothstep(3.1, .4, length(x)) * (1. - l) * smoothstep(.12, .3, l); }
  float gl = .34 * exp(-pow(max(d, 0.) / 34., 1.2)) * (1. + .8 * M.w); gl = clamp(gl, 0., 1.) * smoothstep(189., 145., length(p)); s = min(s, 1.) * (1. - A);
  A *= smoothstep(190., 165., p.y);
  o = vec4(min(col, 1.) * A + (1. - A) * mix(C1, C2, .35) * gl + C3 * s, min(1., A + (1. - A) * gl + s));
}`,

  // a dragon's eye: it looks around, blinks, and the pupil opens with his voice
  eye: SURF('return base(v);') + `
void main() {
  float near; vec3 v = hit(p, near), n = normal(v), u = normalize(v - B[0].xyz * .5 + vec3(0., 0., 18.)); float a = cover(near), f = 1. - clamp(n.z, 0., 1.);
  float jump = floor(T * .55), k = smoothstep(0., .12, fract(T * .55)); vec2 g0 = vec2(hash(vec3(jump, 1., 1.)), hash(vec3(jump, 2., 1.))) - .5, g1 = vec2(hash(vec3(jump + 1., 1., 1.)), hash(vec3(jump + 1., 2., 1.))) - .5;
  vec2 look = mix(g0, g1, k) * vec2(.62, .34) * (1. - M.y) + M.y * vec2(.34 * sin(T * 2.6), .20 * cos(T * 2.6)); look *= 1. - .7 * M.z;
  vec2 e = u.xy - look; float r = length(e), an = atan(e.y, e.x), slit = (.055 + .13 * M.w + .07 * M.x + .012 * sin(T * 1.3)) * sqrt(max(0., 1. - pow(e.y / .44, 2.)));
  float fib = vn(vec3(cos(an) * 7., sin(an) * 7., r * 5.)) * .5 + vn(vec3(cos(an) * 19., sin(an) * 19., r * 9.)) * .5, iris = smoothstep(.60, .565, r), pd = abs(e.x) - slit;
  vec3 c = C1 * .10 + C1 * .5 * smoothstep(.10, .0, abs(gn(vec3(u.xy * 5., 2.)))) * smoothstep(.55, .95, r);                                    // the white, which isn't white
  vec3 ir = pal(1.12 - r * 1.75 + (fib - .5) * .75) * (.35 + 1.15 * fib) * (1. + .5 * M.w) + C3 * smoothstep(.16, .0, pd) * .65; ir *= smoothstep(.60, .45, r) * .75 + .25;
  c = mix(c, ir, iris); c = mix(c, vec3(.004), smoothstep(.018, -.012, pd) * step(abs(e.y), .44));
  c *= .55 + .55 * clamp(dot(n, normalize(vec3(-.3, .6, .7))), 0., 1.);
  float bt = mod(T, 5.3), blink = smoothstep(.0, .09, bt) * smoothstep(.30, .16, bt), open_ = (.66 + .10 * M.x + .06 * M.w - .10 * M.y) * (1. - blink), x = u.x * .95, lid = max(u.y - look.y * .25 - open_ * (1. - x * x * .95) - .10 * u.x * 0., -(u.y - look.y * .25) - open_ * .92 * (1. - x * x * .95));
  vec2 s = u.xy * vec2(8., 10.); s.x += .5 * mod(floor(s.y), 2.); vec2 q = fract(s) - .5; float sc = smoothstep(.56, .18, length(q * vec2(1., .9) + vec2(0., .12))), li = clamp(dot(n, normalize(vec3(-.4, .75, .5))), 0., 1.);
  vec3 skin = mix(vec3(.02), C1 * .22 + vec3(.05), sc) * (.35 + 1.3 * li) + C2 * .10 * pow(sc, 4.) * li; skin += C2 * smoothstep(.05, .0, lid) * .55;
  c *= smoothstep(.0, -.16, lid) * .65 + .35; c = mix(c, skin, smoothstep(-.012, .012, lid));
  c += (vec3(1.) * .85 * smoothstep(.075, .045, length((u.xy - vec2(-.25, .27)) * vec2(1., 1.35))) + vec3(1.) * .25 * smoothstep(.04, .02, length(u.xy - vec2(.2, -.22)))) * step(lid, 0.) + C1 * pow(f, 2.6) * .8;
  float g = glow(near) * (.95 + .8 * M.w); o = vec4(mix(mix(C1, C2, .3) * g, min(c, 1.), a), mix(g, 1., a));
}`,

  // code raining down over him
  matrix: SURF('return base(v);') + `
float rain(vec2 g, float s, out float head) {
  vec2 c = floor(g), q = fract(g); float h = hash(vec3(c.x, s, 3.)), len = 13. + 9. * h, y = fract((c.y + T * (6. + 8. * h) * (1. + .8 * M.y)) / len + h * 7.), b = pow(1. - y, 2.2);
  head = smoothstep(.09, .0, y); vec2 k = floor(q * vec2(5., 6.)); float on = step(.46, hash(vec3(c * 1.7 + k * 13.1 + s, floor(T * (2. + 5. * h) + h * 9.)))) * step(k.x, 3.5) * step(k.y, 4.5);
  return on * b;
}
void main() {
  float near; vec3 v = hit(p, near), n = normal(v); float a = cover(near), f = 1. - clamp(n.z, 0., 1.), h1, h2, h3;
  vec2 w = p * (1. + .55 * pow(f, 2.)); float r1 = rain(w / vec2(12.5, 15.), 1., h1), r2 = rain(w / vec2(8.5, 10.5) + 40., 2., h2), li = clamp(dot(n, normalize(vec3(-.45, .7, .55))), 0., 1.);
  vec3 col = C1 * (.05 + .10 * li) + C1 * r2 * .5 + mix(C2, C3, h1) * r1 * (1.15 + .8 * M.w) + C3 * r1 * h1 * .8;
  col *= smoothstep(1.05, .5, f); col += C2 * pow(f, 2.6) * .95 + vec3(1.) * .28 * pow(max(dot(n, normalize(vec3(-.42, .6, .68))), 0.), 50.);
  float d = max(near, 0.), r3 = rain(p / vec2(12.5, 15.), 1., h3) * smoothstep(46., 4., d) * (.45 + .6 * M.w), g = clamp(glow(near) * .85 + r3, 0., 1.);
  o = vec4(mix(C2 * g, min(col, 1.), a), mix(g, 1., a));
}`,
});

export const LIST2 = [
  ['blood', 'Blood plasma', 'a heart of glowing plasma beating inside a drop of blood, with real blood cells in the light', [[214, 6, 18], [255, 132, 24], [255, 236, 190]]],
  ['sun', 'Sun', 'a real star, which is plasma too: boiling surface and flares when he talks', [[255, 60, 8], [255, 145, 20], [255, 232, 140]]],
  ['diamond', 'Diamond', 'cut gems, the light breaks into colours inside', [[70, 190, 255], [170, 130, 255], [255, 150, 215]]],
  ['planet', 'Planet', 'his own little world: oceans, clouds, city lights on the dark side', [[24, 92, 210], [70, 158, 72], [140, 205, 255]]],
  ['circuit', 'Circuit', 'a black chip with light running through it', [[0, 130, 150], [20, 220, 230], [190, 255, 250]]],
  ['flame', 'Soul fire', "he's just blue fire", [[24, 50, 255], [40, 165, 255], [205, 245, 255]]],
  ['eye', 'Dragon eye', 'he looks around, blinks, and the pupil opens when he talks', [[215, 40, 8], [255, 140, 16], [255, 230, 110]]],
  ['matrix', 'Matrix', 'code raining down over him', [[0, 130, 50], [30, 240, 100], [205, 255, 215]]],
];
