/* The tile world: one WebGL canvas behind the page. Thousands of answer-sheet tiles fly in, fuse into a smooth solid for
   each beat of the story, and break apart again as you scroll or touch it. The solid is ray-marched from a distance field
   of the drawing, so its outline and bevels are exact at any size. No library. Without WebGL the page simply reads as text and pictures. */
(function () {
  const cv = document.getElementById("world"), root = document.documentElement;
  const beats = Array.from(document.querySelectorAll("[data-beat]")); // hero, phone, pairs, bars, why, logo
  if (!cv || beats.length < 6) return;
  const gl = cv.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
  if (!gl) { root.classList.add("flat"); return; }
  root.classList.add("world");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = () => innerWidth < 861;
  const N = small() ? 2300 : 5200, H = 10, CAM = 13;            // H: world height at z = 0
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const IV = "#f5f3ee", AM = "#f2a516", RED = "#e8372c", NEEL = "#1b1a47";
  const BG = ["#1b1a47", "#0a0713", "#0f0e2b", "#1b1a47", "#f2a516", "#1b1a47"].map(hex);
  const GLOW = ["#4a43d6", "#6b1016", "#2f2b8f", "#403ac0", "#ffc24a", "#4a43d6"].map(hex);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* ---- shapes: drawn small on a 2D canvas, read back as tiles ---- */
  const pad = document.createElement("canvas"), c2 = pad.getContext("2d", { willReadFrequently: true });
  const box = (x, y, w, h, r, c) => { c2.fillStyle = c; c2.beginPath(); c2.roundRect(x, y, w, h, r); c2.fill(); };
  const word = (s, w, c) => () => { c2.fillStyle = c; c2.textAlign = "center"; c2.textBaseline = "alphabetic"; let px = 100; c2.font = `700 ${px}px Geist, sans-serif`; let m = c2.measureText(s); const k = Math.min(w * 0.96 / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight), 96 / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent)); c2.font = `700 ${px * k}px Geist, sans-serif`; m = c2.measureText(s); c2.fillText(s, w / 2 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, 50 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); };
  const SHAPES = [
    { w: 62, layers: 4, d: .07, r: .016, draw: word("1", 62, IV) },
    { w: 52, layers: 3, d: .036, r: .02, draw() { box(1, 1, 50, 98, 10, RED); box(5, 5, 27, 30, 8, "#3a0d14"); const dot = (x, y, r, c) => { c2.fillStyle = c; c2.beginPath(); c2.arc(x, y, r, 0, 7); c2.fill(); }; [[12.5, 13], [24.5, 13], [12.5, 26.5]].forEach(([x, y]) => { dot(x, y, 5.6, "#d9d5cc"); dot(x, y, 4.3, "#0b0a1c"); dot(x, y, 1.9, "#2a2766"); }); dot(24.5, 26.5, 2.4, AM); } },
    { w: 118, layers: 1, d: .016, r: .0085, draw() { const A = [0, 3, 2, 0, 1, 3, 0, 2], B = [2, 1, 2, 0, 1, 3, 0, 1]; [A, B].forEach((k, s) => k.forEach((a, r) => { for (let o = 0; o < 4; o++) { const hit = r > 1 && r < 7, on = o === a; c2.fillStyle = c2.strokeStyle = on ? (hit ? AM : IV) : "#4a4796"; c2.lineWidth = 1.7; c2.beginPath(); c2.arc(s * 66 + o * 13 + 6, r * 12.4 + 6.4, on ? 5.5 : 4.6, 0, 7); on ? c2.fill() : c2.stroke(); } })); } },
    { w: 106, layers: 2, d: .03, r: .0085, draw() { let x = 0; [[3, 2, IV], [8, 2, "#8fd3b4"], [26, 3, AM], [3, 2, IV], [2, 2, IV]].forEach(([n, w, c]) => { for (let j = 0; j < n; j++) box(x + (j % w) * 8.6, 90 - Math.floor(j / w) * 10.6, 7.6, 9.4, 1.5, c); x += w * 8.6 + 4; }); } },
    { w: 200, layers: 3, d: .085, r: .026, draw: word("why", 200, NEEL) },
    { w: 100, layers: 5, d: .085, r: .022, draw() { [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2], [1, 2], [2, 2]].forEach(([x, y]) => box(x * 34.7, y * 34.7, 30.6, 30.6, 5, x === 2 && !y ? AM : IV)); } },
  ];
  /* where each shape stands: centre and height in world units, for the current screen */
  const place = (i, W) => small() && innerHeight < 741
    ? [[W * 0.25, -3, 3.6], [-W * 0.22, 2.1, 4], [0, 2.3, Math.min(3.6, W * 0.7)], [0, 2.2, Math.min(4, W * 0.78)], [0, 1.6, W * 0.42], [0, 2.7, Math.min(3, W * 0.6)]][i]
    : small()
    ? [[W * 0.24, -3.05, 3.6], [-W * 0.2, 1.6, 4.3], [0, 1.9, Math.min(4.2, W * 0.76)], [0, 1.8, Math.min(4.4, W * 0.78)], [0, 1.6, W * 0.46], [0, 2.2, Math.min(3.6, W * 0.7)]][i]
    : [[W * 0.27, -0.35, 7.9], [W * 0.005, -0.3, 6.6], [W * 0.23, -0.2, Math.min(7, W * 0.36)], [W * 0.22, -0.3, Math.min(7.6, W * 0.42)], [0, 0.75, Math.min(6, W * 0.4)], [W * 0.27, -0.2, Math.min(5.7, W * 0.34)]][i];

  /* Read the drawing back at four times the grid, so an edge tile shrinks to the part of the cell it really covers:
     curves come out smooth, not stepped. Tiles nobody can see (inside the solid) are never made. */
  function build(i, W) {
    const S = SHAPES[i], [cx, cy, h] = place(i, W), Q = 4; let g = small() ? 78 : 118, cells, cols;
    for (let tries = 0; tries < 9; tries++) {
      cols = Math.ceil(S.w * g / 100); pad.width = cols * Q; pad.height = g * Q; c2.setTransform(g * Q / 100, 0, 0, g * Q / 100, 0, 0); S.draw();
      const d = c2.getImageData(0, 0, pad.width, pad.height).data, cov = new Float32Array(cols * g); cells = [];
      for (let y = 0; y < g; y++) for (let x = 0; x < cols; x++) {
        let a = 0, r = 0, gg = 0, b = 0, mx = 0, my = 0;
        for (let j = 0; j < Q; j++) for (let k = 0; k < Q; k++) { const o = ((y * Q + j) * pad.width + x * Q + k) * 4, al = d[o + 3] / 255; a += al; r += d[o] * al; gg += d[o + 1] * al; b += d[o + 2] * al; mx += (k + 0.5) * al; my += (j + 0.5) * al; }
        cov[y * cols + x] = a / (Q * Q); if (a / (Q * Q) > 0.1) cells.push([x, y, a / (Q * Q), r / a / 255, gg / a / 255, b / a / 255, mx / a / Q - 0.5, my / a / Q - 0.5]);
      }
      const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= g ? 0 : cov[y * cols + x]);
      let n = 0; cells.forEach((c) => { c.rim = Math.min(at(c[0] - 1, c[1]), at(c[0] + 1, c[1]), at(c[0], c[1] - 1), at(c[0], c[1] + 1)) < 0.6; n += c.rim ? S.layers : 1; });
      if (n <= N) break;
      g = Math.floor(g * Math.min(0.97, Math.sqrt(N / n)));
    }
    const u = h / g, D = S.d * h, out = [];
    cells.forEach((c) => { const [x, y, a, r, gg, b, ox, oy] = c;
      for (let l = 0; l < (c.rim ? S.layers : 1); l++) out.push([cx + (x + 0.5 + ox - cols / 2) * u, cy - (y + 0.5 + oy - g / 2) * u, S.layers > 1 ? (D - u * 0.5) * (1 - 2 * l / (S.layers - 1)) : 0, u * 0.545 * Math.sqrt(Math.min(1, a * 1.04)), r, gg, b, l ? 0.72 : 1]); });
    if (out.length > N) out.length = N;
    const real = out.length; while (out.length < N) { const c = out[Math.floor(rnd() * real)]; out.push([c[0], c[1], c[2] - u, 0, c[4], c[5], c[6], 1]); }  // spare tiles wait inside, at no size
    for (let k = out.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [out[k], out[j]] = [out[j], out[k]]; }
    return { data: new Float32Array(out.flat()), c: [cx, cy], h, u, D };
  }

  /* The drawing as a distance field: exact Euclidean distance to the outline (Felzenszwalb and Huttenlocher), sub-pixel */
  const PADU = 8;
  function field(i) {
    const S = SHAPES[i], R = small() ? 240 : 360, k = R / 100, w = Math.round((S.w + PADU * 2) * k), h = Math.round((100 + PADU * 2) * k), INF = 1e20;
    const paint = (q) => { pad.width = w * q; pad.height = h * q; c2.setTransform(k * q, 0, 0, k * q, PADU * k * q, PADU * k * q); S.draw(); };
    paint(1); const d = c2.getImageData(0, 0, w, h).data, out = new Float64Array(w * h), inn = new Float64Array(w * h);
    for (let j = 0; j < w * h; j++) { const a = d[j * 4 + 3] / 255; if (a === 1) { out[j] = 0; inn[j] = INF; } else if (a === 0) { out[j] = INF; inn[j] = 0; } else { const e = 0.5 - a; out[j] = e > 0 ? e * e : 0; inn[j] = e < 0 ? e * e : 0; } }
    const m = Math.max(w, h), F1 = new Float64Array(m), Z = new Float64Array(m + 1), Vx = new Uint16Array(m);
    const line = (g, o, st, n) => { for (let q = 0; q < n; q++) F1[q] = g[o + q * st]; Vx[0] = 0; Z[0] = -INF; Z[1] = INF; for (let q = 1, t = 0, x = 0; q < n; q++) { do { const r = Vx[t]; x = (F1[q] - F1[r] + q * q - r * r) / (q - r) / 2; } while (x <= Z[t] && --t > -1); t++; Vx[t] = q; Z[t] = x; Z[t + 1] = INF; } for (let q = 0, t = 0; q < n; q++) { while (Z[t + 1] < q) t++; const r = Vx[t]; g[o + q * st] = F1[r] + (q - r) * (q - r); } };
    [out, inn].forEach((g) => { for (let x = 0; x < w; x++) line(g, x, w, h); for (let y = 0; y < h; y++) line(g, y * w, 1, w); });
    const sd = new Float32Array(w * h); for (let j = 0; j < sd.length; j++) sd[j] = (Math.sqrt(out[j]) - Math.sqrt(inn[j])) / R;      // in shares of the height
    const tmp = new Float32Array(w * h), G5 = [0.0625, 0.25, 0.375, 0.25, 0.0625], cl = (v, n) => (v < 0 ? 0 : v >= n ? n - 1 : v);   // a light blur takes the pixel ripple out of the bevels
    for (let n = 0; n < 2; n++) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let q = -2; q <= 2; q++) v += sd[y * w + cl(x + q, w)] * G5[q + 2]; tmp[y * w + x] = v; } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let q = -2; q <= 2; q++) v += tmp[cl(y + q, h) * w + x] * G5[q + 2]; sd[y * w + x] = v; } }
    const tex = (f) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); f(); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b)); return t; };
    const dist = tex(() => { gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, sd); });
    paint(small() ? 2 : 3); const ink = tex(() => { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pad); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); });
    return { dist, ink, ext: [(S.w + PADU * 2) / 100, (100 + PADU * 2) / 100], tx: 1 / R };
  }

  /* ---- shaders ---- */
  const VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec3 v; layout(location=1) in vec3 n; layout(location=2) in vec4 s;
  layout(location=3) in vec4 a; layout(location=4) in vec4 ac; layout(location=5) in vec4 b; layout(location=6) in vec4 bc;
  uniform float p, time, asp, idle, glitch, fuse; uniform vec2 ca, cb, mouse, lean; uniform float mouseOn;
  out vec3 col, nor, wp; out float hot, occ;
  mat3 rx(float t){float c=cos(t),q=sin(t);return mat3(1,0,0,0,c,q,0,-q,c);} mat3 ry(float t){float c=cos(t),q=sin(t);return mat3(c,0,-q,0,1,0,q,0,c);}
  void main(){
    vec3 A = a.xyz - vec3(ca,0.), B = b.xyz - vec3(cb,0.);
    float wave = clamp(.5 + (A.x - A.y)*.075, 0., 1.), t = clamp(p*1.8 - (wave*.5 + s.x*.3), 0., 1.); t = t*t*t*(t*(t*6.-15.)+10.);
    float air = sin(t*3.14159);
    float kA = fuse*(1.-smoothstep(0.,.05,p-wave*.278)), kB = fuse*smoothstep(-.05,0.,p-(1.3+wave*.5)/1.8), solid = max(kA, kB);
    vec3 q = mix(A, B, t), dir = normalize(vec3(A.xy*.35, 0.) + (s.yzw-.5)*2.);
    q += dir*air*(1.6 + 3.6*s.x*s.x) + vec3(0.,0.,air*(s.w*3.2-.6)); q.xy += vec2(-q.y, q.x)*air*.5;
    mat3 lk = ry(lean.x)*rx(lean.y); q = lk*q; q.xy += mix(ca, cb, t);
    q += idle*air*.12*vec3(sin(time*1.3+s.x*40.), cos(time*1.1+s.y*40.), sin(time+s.z*40.));
    float g = glitch*step(.94, fract(s.y*7.3 + floor(time*3.+s.x*2.)*.371)); q.x += g*(s.z-.5)*1.4; q.z += g*s.w*2.4;
    vec2 d = q.xy - mouse; float f = mouseOn*exp(-dot(d,d)*.8)*(1.-air);
    q.xy += normalize(d+.0001)*f*.7*(.5+s.x); q.z += f*(.8+2.4*s.w*s.w);
    float ang = air*(s.y-.5)*13. + f*3.4*(s.z-.5);
    mat3 m = lk*ry(ang)*rx(ang*.7);
    vec3 w = q + m*(v*mix(a.w, b.w, t)*(1.+air*.5)*(1. - solid*(1.-smoothstep(.10,.24,f))*(1.-g)));
    nor = m*n; wp = w; occ = mix(mix(ac.w, bc.w, t), 1., max(air, f));
    col = mix(ac.rgb, bc.rgb, t)*(.965 + .07*s.z); hot = f*1.35; col = mix(col, vec3(.91,.215,.17), g);
    float z = CAMZ - w.z;
    gl_Position = vec4(w.x/(asp*HALF)*CAMZ, w.y/HALF*CAMZ, z*1.004 - .4, z);
  }`.replace(/CAMZ/g, CAM.toFixed(1)).replace(/HALF/g, (H / 2).toFixed(1));
  const FS = `#version 300 es
  precision highp float; in vec3 col, nor, wp; in float hot, occ; uniform vec3 fog, glow; uniform float time, idle; out vec4 o;
  void main(){
    vec3 n = normalize(nor), V = normalize(vec3(0.,0.,CAMZ) - wp), L = normalize(vec3(-.5,.75,.85)), h = normalize(L+V);
    vec3 c = mix(col, vec3(.98,.66,.09), clamp(hot,0.,1.)); c *= c;                              // light is added up in linear space
    float key = max(dot(n,L),0.), sky = .5+.5*n.y, rim = pow(1.-max(dot(n,V),0.), 3.), sp = pow(max(dot(n,h),0.), 48.);
    vec3 amb = mix(glow*glow*.55 + .10, vec3(.62,.64,.78), sky);
    float band = wp.x*.8 + wp.y - (mod(time*3.2, 34.) - 17.), sheen = idle*exp(-band*band*.55);
    vec3 r = c*(amb*.62 + vec3(1.05,1.,.94)*key*.92)*occ + sp*(.16+sheen*.5) + rim*glow*glow*.55 + c*sheen*.32;
    r = mix(r, fog*fog, clamp((-wp.z-2.)/11., 0., .8));
    o = vec4(sqrt(r/(1.+max(r-.82,0.)*.9)), 1.);
  }`.replace(/CAMZ/g, CAM.toFixed(1));
  /* the solid */
  const SV = `#version 300 es
  layout(location=0) in vec3 v; uniform vec3 half3; uniform vec2 c, lean; uniform float asp; out vec3 lp;
  mat3 rx(float t){float c=cos(t),q=sin(t);return mat3(1,0,0,0,c,q,0,-q,c);} mat3 ry(float t){float c=cos(t),q=sin(t);return mat3(c,0,-q,0,1,0,q,0,c);}
  void main(){ lp = v*half3; vec3 w = ry(lean.x)*rx(lean.y)*lp; w.xy += c; float z = CAMZ - w.z; gl_Position = vec4(w.x/(asp*HALF)*CAMZ, w.y/HALF*CAMZ, z*1.004-.4, z); }`.replace(/CAMZ/g, CAM.toFixed(1)).replace(/HALF/g, (H / 2).toFixed(1));
  const SF = `#version 300 es
  precision highp float; precision highp sampler2D; in vec3 lp; out vec4 o;
  uniform sampler2D dist, ink; uniform vec3 half3, glow, bg; uniform vec2 c, lean, mouse, ext; uniform float h, D, R, u, tx, time, idle, glitch, mouseOn, px, form, leave; uniform int kind;
  mat3 rx(float t){float c=cos(t),q=sin(t);return mat3(1,0,0,0,c,q,0,-q,c);} mat3 ry(float t){float c=cos(t),q=sin(t);return mat3(c,0,-q,0,1,0,q,0,c);}
  float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5453); }
  vec2 slip(vec2 p){ float r = floor(p.y*2.6 + floor(time*8.)*3.); return glitch > 0. && hash(vec2(r, 3.)) > .72 ? vec2(p.x + (hash(vec2(r, 7.))-.5)*.75*glitch, p.y) : p; }
  vec2 uvOf(vec2 p){ return vec2(p.x, -p.y)/(ext*h) + .5; }
  float cap(vec2 a, float r){ return min(max(a.x,a.y),0.) + length(max(a + r, 0.)) - r + min(max(a.x,a.y)+r,0.)*0.; }
  float ex(float d2, float z, float hz, float r){ vec2 a = vec2(d2 + r, abs(z) - hz + r); return min(max(a.x, a.y), 0.) + length(max(a, 0.)) - r; }
  float rbox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q,0.)) + min(max(q.x,q.y),0.) - r; }
  float map(vec3 p){
    p.xy = slip(p.xy); vec2 lim = ext*h*.5, k = clamp(p.xy, -lim, lim);
    float d = ex(texture(dist, uvOf(k)).r*h + length(p.xy-k), p.z, D, R);
    if (kind == 1) { float s = h*.01; vec2 q = vec2(p.x/s + 26., 50. - p.y/s);                    // the camera stands proud of the phone, the lenses proud of the camera
      d = min(d, ex(rbox(q-vec2(18.5,20.), vec2(13.5,15.), 8.)*s, p.z - D, 1.9*s, 1.1*s));
      vec2 e = q - vec2(12.5,13.); if (length(q-vec2(24.5,13.)) < length(e)) e = q-vec2(24.5,13.); if (length(q-vec2(12.5,26.5)) < length(e)) e = q-vec2(12.5,26.5);
      float l = length(e); d = min(d, ex(max(l-5.6, 4.3-l)*s, p.z - D, 3.7*s, .5*s)); d = min(d, ex((l-4.4)*s, p.z - D, 2.7*s, .3*s)); }
    return d;
  }
  vec3 env(vec3 d){                                                                                   // a studio: a wide soft box, a strip light, the colour of the room below
    vec3 r = mix(bg*bg*.7, glow*glow*.9 + .03, smoothstep(-.9,.7,d.y));
    vec2 a = vec2(dot(d, normalize(vec3(.86,.12,-.5))), dot(d, normalize(vec3(-.3,.84,-.46)))); float f = max(dot(d, normalize(vec3(-.5,.62,.6))), 0.);
    r += vec3(1.,.98,.94)*2.3*smoothstep(.80,.93,f)*(1.-.35*smoothstep(-.1,.1,abs(a.x+.52)-.09));
    r += vec3(.9,.93,1.)*1.1*smoothstep(.11,.03,abs(d.x-.80))*smoothstep(-.6,.0,d.y);
    return r;
  }
  void main(){
    mat3 lk = ry(lean.x)*rx(lean.y), inv = transpose(lk); vec3 ro = inv*(vec3(0.,0.,CAMZ) - vec3(c,0.)), rd = normalize(lp - ro);
    vec3 A = (-half3-ro)/rd, B = (half3-ro)/rd, n0 = min(A,B), f0 = max(A,B); float t = max(max(n0.x,n0.y),n0.z), tf = min(min(f0.x,f0.y),f0.z);
    float best = 1e9, bt = t; bool hit = false;
    for (int i = 0; i < STEPS; i++) { float d = map(ro + rd*t), q = d/(px*t); if (q < best) { best = q; bt = t; } if (q < .25) { hit = true; break; } t += d*(glitch > 0. ? .6 : .96); if (t > tf) break; }
    float al = hit ? 1. : clamp(1.15 - best, 0., 1.); if (al < .01) discard;
    vec3 p = ro + rd*bt; vec2 cell = floor(p.xy/u); float rnd = hash(cell), wave = clamp(.5 + (p.x - p.y)*.075, 0., 1.);
    float k = min(smoothstep(-.05, 0., form - (1.3+wave*.5)/1.8), 1.-smoothstep(0., .05, leave - wave*.278)); if (rnd > k*1.02 - .01) discard;
    vec3 w = lk*p; w.xy += c; vec2 md = w.xy - mouse; if (mouseOn*exp(-dot(md,md)*.8) > .13 + .13*rnd) discard;
    float e = max(tx*h*2., px*bt*.7); vec2 z = vec2(e, 0.);
    vec3 n = normalize(vec3(map(p+z.xyy)-map(p-z.xyy), map(p+z.yxy)-map(p-z.yxy), map(p+z.yyx)-map(p-z.yyx)));
    float ao = 1.; for (int i = 1; i <= 4; i++) { float s = float(i)*.045*h*.35; ao -= max(s - map(p+n*s), 0.)*(1.15/s)*.2; } ao = clamp(ao, .25, 1.);
    vec2 sp = slip(p.xy), uv = uvOf(sp); vec2 g = vec2(texture(dist,uv+vec2(tx,0.)).r - texture(dist,uv-vec2(tx,0.)).r, texture(dist,uv+vec2(0.,tx)).r - texture(dist,uv-vec2(0.,tx)).r);
    float sd = texture(dist, uv).r; uv -= normalize(g+1e-6)*max(sd + tx*2.5, 0.)/ext; vec4 k4 = texture(ink, uv); vec3 col = k4.rgb/max(k4.a, .01);
    if (glitch > 0. && abs(sp.x - p.x) > .02) col = mix(col, vec3(.91,.215,.17), .85);
    col *= col; vec3 N = lk*n, V = normalize(vec3(0.,0.,CAMZ) - w), L = normalize(vec3(-.5,.75,.85)), Hh = normalize(L+V), Rr = reflect(-V, N);
    float nl = max(dot(N,L),0.), nv = max(dot(N,V),0.), F = .06 + .94*pow(1.-nv, 5.);
    vec3 amb = mix(glow*glow*.5 + .06, vec3(.80,.79,.80), smoothstep(-.9,.5,N.y+N.z*.45));
    float band = w.x*.8 + w.y - (mod(time*3.2, 34.) - 17.), sheen = idle*exp(-band*band*.5);
    vec3 r = col*(amb*.62*ao + vec3(1.08,1.02,.92)*nl*.98*mix(ao,1.,.5)) + env(Rr)*F*ao + pow(max(dot(N,Hh),0.),120.)*.5 + (col*.35+.05)*sheen;
    r = sqrt(r/(1.+max(r-.84,0.)*.9)); o = vec4(r*al, al);
    float zz = CAMZ - w.z; gl_FragDepth = ((zz*1.004-.4)/zz)*.5+.5;
  }`.replace(/CAMZ/g, CAM.toFixed(1)).replace(/STEPS/g, small() ? "30" : "52").replace(/^.*float cap\(.*$/m, "");
  const BV = `#version 300 es
  in vec2 v; out vec2 q; void main(){ q = v; gl_Position = vec4(v, .9999, 1.); }`;
  const BF = `#version 300 es
  precision highp float; in vec2 q; uniform vec3 bg, glow, bg2, glow2; uniform vec2 at; uniform float asp, wipe; out vec4 o;
  void main(){ vec2 d = (q-at)*vec2(asp,1.); float g = exp(-dot(d,d)*1.5)*.62; float n = fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); vec3 c = mix(bg, glow, g); float r = length(q*vec2(asp,1.)); c = mix(c, mix(bg2, glow2, g), 1.-smoothstep(wipe-.012, wipe, r)); c *= 1. - .22*dot(q,q)*.5; o = vec4(c + (n-.5)/130., 1.); }`;
  /* out-of-focus light, drifting: depth without clutter behind the words */
  const LV = `#version 300 es
  layout(location=0) in vec4 k; uniform float time, asp, px; out float al; void main(){ float d = mix(.25,1.,k.z); vec2 p = vec2(fract(k.x + time*.006*d)*2.3-1.15, fract(k.y + time*.011*d)*2.3-1.15); gl_Position = vec4(p + .03*vec2(sin(time*.3+k.w*20.), cos(time*.25+k.w*30.)), 0., 1.); gl_PointSize = px*mix(.006,.055,k.z*k.z); al = mix(.34,.07,k.z)*(.6+.4*sin(time*.7+k.w*40.)); }`;
  const LF = `#version 300 es
  precision highp float; in float al; uniform vec3 tint; out vec4 o; void main(){ float r = length(gl_PointCoord-.5)*2.; float a = al*(1.-smoothstep(.72,1.,r))*(.75+.45*smoothstep(.45,.95,r)); o = vec4(tint*a, a*.4); }`;
  const prog = (vs, fs) => { const P = gl.createProgram(); [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([t, src]) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(P, s); }); gl.linkProgram(P); return new Proxy({ P }, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(P, k))) }); };
  let T, B, G, X;
  try { T = prog(VS, FS); B = prog(BV, BF); G = prog(LV, LF); X = prog(SV, SF); } catch (e) { console.error(e); root.classList.remove("world"); root.classList.add("flat"); return; }

  /* ---- buffers ---- */
  /* a tile: a cube with a bevel on every edge and corner; the normals turn across the bevel, so it catches light */
  const cube = [], K = 0.76, put = (p, n) => cube.push(...p, ...n), tri = (...v) => v.forEach(([p, n]) => put(p, n)), unit = (a, s) => [0, 1, 2].map((i) => (i === a ? s : 0));
  const vert = (face, s) => [s.map((c, i) => (i === face ? c : c * K)), unit(face, s[face])];
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3, mk = (x, y, z) => { const s = [0, 0, 0]; s[a] = x; s[b] = y; s[c] = z; return s; };
    for (const x of [-1, 1]) {
      const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([y, z]) => vert(a, mk(x, y, z))); tri(q[0], q[1], q[2], q[0], q[2], q[3]);
      for (const y of [-1, 1]) { const e = [vert(a, mk(x, y, -1)), vert(a, mk(x, y, 1)), vert(b, mk(x, y, 1)), vert(b, mk(x, y, -1))]; tri(e[0], e[1], e[2], e[0], e[2], e[3]); }
    } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(...[0, 1, 2].map((f) => vert(f, [x, y, z])));
  const VERTS = cube.length / 6, LIGHTS = small() ? 26 : 54;
  const buf = (d) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
  const cubeB = buf(new Float32Array(cube)), seedB = buf(new Float32Array(Array.from({ length: N * 4 }, rnd))), quadB = buf(new Float32Array([-1, -1, 3, -1, -1, 3]));
  const lightB = buf(new Float32Array(Array.from({ length: LIGHTS * 4 }, rnd))), lights = gl.createVertexArray();
  const tiles = gl.createVertexArray(), quad = gl.createVertexArray();
  const attr = (b, l, n, stride, off, div) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, stride, off); gl.vertexAttribDivisor(l, div); };
  gl.bindVertexArray(tiles); attr(cubeB, 0, 3, 24, 0, 0); attr(cubeB, 1, 3, 24, 12, 0); attr(seedB, 2, 4, 16, 0, 1);
  gl.bindVertexArray(quad); attr(quadB, gl.getAttribLocation(B.P, "v"), 2, 8, 0, 0);
  const crate = []; [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]].forEach((n) => { const u = [n[1], n[2], n[0]], w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]; [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => crate.push(...n.map((c, k) => c + u[k] * i + w[k] * j))); });
  const hull = gl.createVertexArray(), crateB = buf(new Float32Array(crate)); gl.bindVertexArray(hull); attr(crateB, 0, 3, 12, 0, 0);
  gl.bindVertexArray(lights); attr(lightB, 0, 4, 16, 0, 0);
  let ratio = small() ? 2 : 2, slow = 0;
  let solids = [], fuse = true;
  let F = [], asp = 1, bound = -1, lastW = 0;
  const link = (i) => { if (bound === i) return; bound = i; gl.bindVertexArray(tiles); attr(F[i].b, 3, 4, 32, 0, 1); attr(F[i].b, 4, 4, 32, 16, 1); attr(F[i + 1].b, 5, 4, 32, 0, 1); attr(F[i + 1].b, 6, 4, 32, 16, 1); };
  function size() {
    const w = cv.clientWidth, h = cv.clientHeight, k = Math.min(devicePixelRatio || 1, ratio);
    cv.width = Math.round(w * k); cv.height = Math.round(h * k); gl.viewport(0, 0, cv.width, cv.height); asp = w / h;
    if (w !== lastW) { lastW = w; F.forEach((f) => gl.deleteBuffer(f.b)); F = SHAPES.map((_, i) => { const s = build(i, H * asp); return { b: buf(s.data), c: s.c, h: s.h, u: s.u, D: s.D, R: SHAPES[i].r * s.h }; }); bound = -1; }
    if (!solids.length) { solids = [field(0)]; const more = () => { if (solids.length < SHAPES.length) { solids.push(field(solids.length)); setTimeout(more, 30); } }; setTimeout(more, 200); }
    kick();
  }

  /* ---- scroll -> which shape ---- */
  const want = () => { const h = innerHeight; let f = 0; beats.forEach((el, i) => { if (i) f += Math.min(1, Math.max(0, (h * 0.92 - el.getBoundingClientRect().top) / (h * 0.86))); }); return f; };
  const seen = new Set(beats); let f = want(), mx = 0, my = 0, tx = 0, ty = 0, on = 0, onT = 0, raf = 0, last = 0, clock = 0;
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  function frame(now) {
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; if (!calm) clock += dt;
    const w = want(), e = 1 - Math.exp(-dt * 7);
    f = calm ? Math.round(w) : Math.abs(w - f) > 1.6 ? w - Math.sign(w - f) : f + (w - f) * e;     // long jumps skip the shapes in between
    mx += (tx - mx) * e; my += (ty - my) * e; on += (onT - on) * e;
    const i = Math.min(F.length - 2, Math.floor(f)), p = Math.min(1, Math.max(0, f - i)), q = p * p * (3 - 2 * p), disc = i === 3, k = disc ? 0 : q, bg = mix(BG[i], BG[i + 1], disc ? +(p > 0.55) : q), W = H * asp;
    link(i);
    const c = mix(F[i].c, F[i + 1].c, q);
    gl.disable(gl.DEPTH_TEST); gl.useProgram(B.P); gl.uniform3fv(B.bg, mix(BG[i], BG[i + 1], k)); gl.uniform3fv(B.glow, mix(GLOW[i], GLOW[i + 1], k)); gl.uniform3fv(B.bg2, BG[4]); gl.uniform3fv(B.glow2, GLOW[4]); gl.uniform1f(B.wipe, disc ? Math.max(0, p - 0.22) * 1.6 * Math.hypot(asp, 1) - 0.02 : -1); gl.uniform2f(B.at, c[0] / W * 2, c[1] / H * 2); gl.uniform1f(B.asp, asp); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(G.P); gl.uniform1f(G.time, clock); gl.uniform1f(G.asp, asp); gl.uniform1f(G.px, cv.height); gl.uniform3fv(G.tint, mix(GLOW[i], GLOW[i + 1], q).map((v) => Math.min(1, v * 0.8 + 0.18))); gl.bindVertexArray(lights); gl.drawArrays(gl.POINTS, 0, LIGHTS); gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(T.P);
    gl.uniform1f(T.p, p); gl.uniform1f(T.time, clock); gl.uniform1f(T.asp, asp); gl.uniform1f(T.idle, calm ? 0 : 1); gl.uniform1f(T.glitch, calm ? 0 : Math.max(0, 1 - f * 3) * Math.max(0, Math.sin(clock * 1.3) * 3 - 2));
    gl.uniform2fv(T.ca, F[i].c); gl.uniform2fv(T.cb, F[i + 1].c); gl.uniform2f(T.mouse, mx * W / 2, my * H / 2); gl.uniform1f(T.mouseOn, on);
    const flat = i === 1 ? p : i === 2 ? 1 - p * 0.5 : i === 3 ? 0.5 : 0;                               // answer sheets face you; the rest turn in space
    const leanX = (calm ? -0.35 : Math.sin(clock * 0.45) * 0.3 - 0.28) * (1 - flat * 0.75) + mx * 0.3, leanY = (0.1 - my * 0.18) * (1 - flat * 0.6); gl.uniform2f(T.lean, leanX, leanY);
    const who = p < 0.5 ? i : i + 1, sol = fuse && solids[who]; gl.uniform1f(T.fuse, sol ? 1 : 0);
    gl.uniform3fv(T.fog, bg); gl.uniform3fv(T.glow, mix(GLOW[i], GLOW[i + 1], q)); gl.bindVertexArray(tiles); gl.drawArraysInstanced(gl.TRIANGLES, 0, VERTS, N);
    if (sol && (p < 0.34 || p > 0.66)) {
      const f1 = F[who], gA = calm ? 0 : Math.max(0, 1 - f * 5) * Math.max(0, Math.sin(clock * 1.3) * 4 - 3);
      gl.useProgram(X.P); gl.enable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sol.dist); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, sol.ink); gl.uniform1i(X.dist, 0); gl.uniform1i(X.ink, 1);
      gl.uniform3f(X.half3, sol.ext[0] * f1.h / 2, sol.ext[1] * f1.h / 2, f1.D + 0.05 * f1.h); gl.uniform2fv(X.ext, sol.ext); gl.uniform2fv(X.c, f1.c); gl.uniform2f(X.lean, leanX, leanY); gl.uniform1f(X.asp, asp);
      gl.uniform3fv(X.glow, who === 4 ? [0.42, 0.4, 0.62] : GLOW[who]); gl.uniform3fv(X.bg, who === 4 ? [0.35, 0.24, 0.2] : BG[who]); gl.uniform2f(X.mouse, mx * W / 2, my * H / 2); gl.uniform1f(X.mouseOn, on);
      Object.entries({ h: f1.h, D: f1.D, R: f1.R, u: f1.u, tx: sol.tx, time: clock, idle: calm ? 0 : 1, glitch: who ? 0 : gA, px: H / CAM / cv.height, form: who > i ? p : 2, leave: who > i ? -1 : p }).forEach(([k, v]) => gl.uniform1f(X[k], v)); gl.uniform1i(X.kind, who);
      gl.bindVertexArray(hull); gl.drawArrays(gl.TRIANGLES, 0, 36); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
    }
    if (!calm && dt > 0.034 && ++slow % 40 === 0 && ratio > 1) { ratio = ratio > 1.5 ? 1.4 : 1; size(); } else if (dt > 0.05 && ratio === 1 && slow > 160) fuse = false;                       // a slow phone gets fewer pixels, not fewer tiles
    if (!calm || Math.abs(w - f) > 0.002) kick();
  }
  const kick = () => { if (!raf && seen.size && !document.hidden) raf = requestAnimationFrame(frame); };
  /* Words leave before the tiles fly through them; the header is clear over the dark world, solid elsewhere */
  const words = beats.map((el) => el.querySelector(".hero__in, .beat__pin, .end__in")), top = document.querySelector(".top");
  const read = () => {
    const h = innerHeight; let clear = false;
    beats.forEach((el, i) => {
      const r = el.getBoundingClientRect(); if (r.top <= 0 && r.bottom > 66 && i !== 4) clear = true;
      const enter = i ? (h * 0.42 - r.top) / (h * 0.36) : 1, leave = i === 5 ? 1 : i ? (r.bottom - h * 0.78) / (h * 0.28) : (r.bottom - h * 0.62) / (h * 0.3), o = Math.max(0, Math.min(1, enter, leave));
      if (words[i]) { words[i].style.opacity = o.toFixed(3); words[i].style.visibility = o ? "" : "hidden"; }
    });
    top.classList.toggle("is-clear", clear);
  };
  addEventListener("scroll", read, { passive: true }); addEventListener("resize", read); read();
  const eye = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))); cv.style.visibility = seen.size ? "visible" : "hidden"; last = performance.now(); kick(); });
  beats.forEach((el) => eye.observe(el));
  addEventListener("scroll", kick, { passive: true }); document.addEventListener("visibilitychange", kick); addEventListener("resize", size);
  if (!calm) {
    addEventListener("pointermove", (e) => { tx = e.clientX / innerWidth * 2 - 1; ty = 1 - e.clientY / innerHeight * 2; onT = e.pointerType === "mouse" ? 1 : 0.8; }, { passive: true });
    ["pointerleave", "pointerup", "pointercancel"].forEach((t) => document.documentElement.addEventListener(t, (e) => { if (e.pointerType !== "mouse" || t === "pointerleave") onT = 0; }));
  }
  cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); root.classList.remove("world"); root.classList.add("flat"); });
  document.fonts.load("700 100px Geist").finally(() => { size(); cv.classList.add("ready"); });
})();
