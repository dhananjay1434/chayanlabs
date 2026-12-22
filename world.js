/* The tile world: one WebGL canvas behind the page. Thousands of answer-sheet tiles build a shape for each beat of the
   story and fly to the next as you scroll. No library. Without WebGL the page simply reads as text and pictures. */
(function () {
  const cv = document.getElementById("world"), root = document.documentElement;
  const beats = Array.from(document.querySelectorAll("[data-beat]")); // hero, phone, pairs, bars, why, logo
  if (!cv || beats.length < 6) return;
  const gl = cv.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
  if (!gl) { root.classList.add("flat"); return; }
  root.classList.add("world");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = () => innerWidth < 861;
  const N = small() ? 1500 : 3400, H = 10, CAM = 13;            // H: world height at z = 0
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
    { w: 62, layers: 4, draw: word("1", 62, IV) },
    { w: 52, layers: 3, draw() { box(1, 1, 50, 98, 9, RED); box(6, 6, 24, 27, 6, "#2a0a10"); [[13, 13], [23, 13], [13, 25]].forEach(([x, y]) => { c2.fillStyle = IV; c2.beginPath(); c2.arc(x, y, 4.2, 0, 7); c2.fill(); }); box(21, 23, 4, 4, 1, AM); } },
    { w: 118, layers: 1, draw() { const A = [0, 3, 2, 0, 1, 3, 0, 2], B = [2, 1, 2, 0, 1, 3, 0, 1]; [A, B].forEach((k, s) => k.forEach((a, r) => { for (let o = 0; o < 4; o++) { const hit = r > 1 && r < 7, on = o === a; box(s * 66 + o * 13, r * 12.4 + 1, 10.4, 10.4, 3, on ? (hit ? AM : IV) : "#34326f"); } })); } },
    { w: 106, layers: 2, draw() { let x = 0; [[3, 2, IV], [8, 2, "#8fd3b4"], [26, 3, AM], [3, 2, IV], [2, 2, IV]].forEach(([n, w, c]) => { for (let j = 0; j < n; j++) box(x + (j % w) * 8.6, 90 - Math.floor(j / w) * 10.6, 7.6, 9.4, 1.5, c); x += w * 8.6 + 4; }); } },
    { w: 200, layers: 3, draw: word("why", 200, NEEL) },
    { w: 100, layers: 5, draw() { [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2], [1, 2], [2, 2]].forEach(([x, y]) => box(x * 34.7, y * 34.7, 30.6, 30.6, 3.6, x === 2 && !y ? AM : IV)); } },
  ];
  /* where each shape stands: centre and height in world units, for the current screen */
  const place = (i, W) => small() && innerHeight < 741
    ? [[W * 0.25, -3, 3.6], [-W * 0.22, 2.1, 4], [0, 2.3, Math.min(3.6, W * 0.7)], [0, 2.2, Math.min(4, W * 0.78)], [0, 1.6, W * 0.42], [0, 2.7, Math.min(3, W * 0.6)]][i]
    : small()
    ? [[W * 0.24, -3.05, 3.6], [-W * 0.2, 1.6, 4.3], [0, 1.9, Math.min(4.2, W * 0.76)], [0, 1.8, Math.min(4.6, W * 0.85)], [0, 1.6, W * 0.46], [0, 2.2, Math.min(3.6, W * 0.7)]][i]
    : [[W * 0.27, -0.35, 7.9], [W * 0.005, -0.3, 6.6], [W * 0.23, -0.2, Math.min(7, W * 0.36)], [W * 0.22, -0.3, Math.min(7.6, W * 0.42)], [0, 0.75, Math.min(6, W * 0.4)], [W * 0.27, -0.2, Math.min(5.7, W * 0.34)]][i];

  function build(i, W) {
    const S = SHAPES[i], [cx, cy, h] = place(i, W), room = N * 0.9;
    let cells, g = 100;
    for (; g > 10; g -= 1) {                                       // the finest grid that the tiles can fill
      pad.width = Math.round(S.w * g / 100); pad.height = g; c2.setTransform(g / 100, 0, 0, g / 100, 0, 0); S.draw();
      const d = c2.getImageData(0, 0, pad.width, g).data; cells = [];
      for (let y = 0; y < g; y++) for (let x = 0; x < pad.width; x++) { const o = (y * pad.width + x) * 4; if (d[o + 3] > 130) cells.push([x, y, d[o] / 255, d[o + 1] / 255, d[o + 2] / 255]); }
      if (cells.length * S.layers <= room) break;
    }
    const u = h / g, out = [];
    cells.forEach(([x, y, r, gg, b]) => { for (let l = 0; l < S.layers; l++) out.push([cx + (x + 0.5 - pad.width / 2) * u, cy - (y + 0.5 - g / 2) * u, ((S.layers - 1) / 2 - l) * u * 1.02, u * 0.47, r, gg, b, 0]); });
    for (let k = out.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [out[k], out[j]] = [out[j], out[k]]; }
    const dust = i === 4 ? hex("#b87400") : hex("#46429c");
    while (out.length < N) out.push([(rnd() - 0.5) * W * 1.5, (rnd() - 0.5) * H * 1.5, -7 + rnd() * 11, 0.025 + rnd() * 0.05, ...dust, rnd() * 6]);
    return { data: new Float32Array(out.flat()), c: [cx, cy] };
  }

  /* ---- shaders ---- */
  const VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec3 v; layout(location=1) in vec3 n; layout(location=2) in vec4 s;
  layout(location=3) in vec4 a; layout(location=4) in vec4 ac; layout(location=5) in vec4 b; layout(location=6) in vec4 bc;
  uniform float p, time, asp, idle, glitch; uniform vec2 ca, cb, mouse, lean; uniform float mouseOn;
  out vec3 col, nor; out vec2 uv; out float dep, hot;
  mat3 rx(float t){float c=cos(t),q=sin(t);return mat3(1,0,0,0,c,q,0,-q,c);} mat3 ry(float t){float c=cos(t),q=sin(t);return mat3(c,0,-q,0,1,0,q,0,c);}
  void main(){
    float t = clamp(p*1.7 - s.x*.7, 0., 1.); t = t*t*t*(t*(t*6.-15.)+10.);
    float air = sin(t*3.14159);
    vec2 c = mix(ca, cb, t); vec3 A = a.xyz - vec3(ca,0.), B = b.xyz - vec3(cb,0.);
    vec3 q = mix(A, B, t);
    vec3 dir = normalize(vec3(s.y-.5, s.z-.5, s.w-.2));
    q += dir*air*(2.2 + 4.2*s.x); q.xy += vec2(-q.y, q.x)*air*.42;
    mat3 lk = ry(lean.x)*rx(lean.y); q = lk*q; q.xy += c;
    q += idle*mix(.007,.05,step(6.,-abs(q.z)*2.+8.*step(3.,abs(q.z))))*vec3(sin(time*.9+s.x*40.), cos(time*.8+s.y*40.), sin(time+s.z*40.)*2.);
    float g = glitch*step(.93, fract(s.y*7.3 + floor(time*3.+s.x*2.)*.371)); q.x += g*(s.z-.5)*1.1; q.z += g*s.w*1.3;
    vec2 d = q.xy - mouse; float f = mouseOn*exp(-dot(d,d)*.85)*(1.-air);
    q.xy += normalize(d+.0001)*f*.75; q.z += f*(1.+2.2*s.w);
    float ang = mix(ac.w, bc.w, t) + air*(s.y*9.) + f*3.*(s.z-.5);
    mat3 m = lk*ry(ang)*rx(ang*.7);
    float sc = mix(a.w, b.w, t)*(1.+air*.25);
    vec3 w = q + m*(v*vec3(1.,1.,.9)*sc);
    nor = m*n; uv = abs(n.z)>.5 ? v.xy : abs(n.x)>.5 ? v.yz : v.xz;
    col = mix(ac.rgb, bc.rgb, t); hot = max(f*1.3, 0.); col = mix(col, vec3(.91,.215,.17), g);
    dep = w.z; float z = ${CAM.toFixed(1)} - w.z;
    gl_Position = vec4(w.x/(asp*${(H / 2).toFixed(1)})*${CAM.toFixed(1)}, w.y/${(H / 2).toFixed(1)}*${CAM.toFixed(1)}, z*1.004 - .4, z);
  }`;
  const FS = `#version 300 es
  precision highp float; in vec3 col, nor; in vec2 uv; in float dep, hot; uniform vec3 fog; out vec4 o;
  void main(){
    vec3 n = normalize(nor), L = normalize(vec3(-.45,.7,.75));
    float dif = max(dot(n,L),0.), sp = pow(max(dot(n, normalize(L+vec3(0.,0.,1.))),0.), 26.);
    vec2 e = abs(uv); float edge = smoothstep(.72,1.,max(e.x,e.y));
    vec3 c = mix(col, vec3(.95,.647,.086), clamp(hot,0.,1.));
    c = c*(.5 + .74*dif) + sp*.12; c -= edge*.085*(1.-dif*.6);
    o = vec4(mix(c, fog, clamp((-dep-1.5)/9.,0.,.85)), 1.);
  }`;
  const BV = `#version 300 es
  in vec2 v; out vec2 q; void main(){ q = v; gl_Position = vec4(v, .9999, 1.); }`;
  const BF = `#version 300 es
  precision highp float; in vec2 q; uniform vec3 bg, glow, bg2, glow2; uniform vec2 at; uniform float asp, wipe; out vec4 o;
  void main(){ vec2 d = (q-at)*vec2(asp,1.); float g = exp(-dot(d,d)*1.5)*.62; float n = fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); vec3 c = mix(bg, glow, g); float r = length(q*vec2(asp,1.)); c = mix(c, mix(bg2, glow2, g), 1.-smoothstep(wipe-.012, wipe, r)); o = vec4(c + (n-.5)/160., 1.); }`;
  const prog = (vs, fs) => { const P = gl.createProgram(); [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([t, src]) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(P, s); }); gl.linkProgram(P); return new Proxy({ P }, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(P, k))) }); };
  let T, B;
  try { T = prog(VS, FS); B = prog(BV, BF); } catch (e) { root.classList.remove("world"); root.classList.add("flat"); return; }

  /* ---- buffers ---- */
  const cube = []; [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]].forEach((n) => { const u = [n[1], n[2], n[0]], w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]; [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => cube.push(...n.map((c, k) => c + u[k] * i + w[k] * j), ...n)); });
  const buf = (d) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
  const cubeB = buf(new Float32Array(cube)), seedB = buf(new Float32Array(Array.from({ length: N * 4 }, rnd))), quadB = buf(new Float32Array([-1, -1, 3, -1, -1, 3]));
  const tiles = gl.createVertexArray(), quad = gl.createVertexArray();
  const attr = (b, l, n, stride, off, div) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, stride, off); gl.vertexAttribDivisor(l, div); };
  gl.bindVertexArray(tiles); attr(cubeB, 0, 3, 24, 0, 0); attr(cubeB, 1, 3, 24, 12, 0); attr(seedB, 2, 4, 16, 0, 1);
  gl.bindVertexArray(quad); attr(quadB, gl.getAttribLocation(B.P, "v"), 2, 8, 0, 0);
  let ratio = small() ? 1.6 : 1.75, slow = 0;
  let F = [], asp = 1, bound = -1, lastW = 0;
  const link = (i) => { if (bound === i) return; bound = i; gl.bindVertexArray(tiles); attr(F[i].b, 3, 4, 32, 0, 1); attr(F[i].b, 4, 4, 32, 16, 1); attr(F[i + 1].b, 5, 4, 32, 0, 1); attr(F[i + 1].b, 6, 4, 32, 16, 1); };
  function size() {
    const w = cv.clientWidth, h = cv.clientHeight, k = Math.min(devicePixelRatio || 1, ratio);
    cv.width = Math.round(w * k); cv.height = Math.round(h * k); gl.viewport(0, 0, cv.width, cv.height); asp = w / h;
    if (w !== lastW) { lastW = w; F.forEach((f) => gl.deleteBuffer(f.b)); F = SHAPES.map((_, i) => { const s = build(i, H * asp); return { b: buf(s.data), c: s.c }; }); bound = -1; }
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
    gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(T.P);
    gl.uniform1f(T.p, p); gl.uniform1f(T.time, clock); gl.uniform1f(T.asp, asp); gl.uniform1f(T.idle, calm ? 0 : 1); gl.uniform1f(T.glitch, calm ? 0 : Math.max(0, 1 - f * 3) * Math.max(0, Math.sin(clock * 1.3) * 3 - 2));
    gl.uniform2fv(T.ca, F[i].c); gl.uniform2fv(T.cb, F[i + 1].c); gl.uniform2f(T.mouse, mx * W / 2, my * H / 2); gl.uniform1f(T.mouseOn, on);
    const flat = i === 1 ? p : i === 2 ? 1 - p * 0.5 : i === 3 ? 0.5 : 0;                               // answer sheets face you; the rest turn in space
    gl.uniform2f(T.lean, (calm ? -0.35 : Math.sin(clock * 0.45) * 0.3 - 0.28) * (1 - flat * 0.75) + mx * 0.3, (0.1 - my * 0.18) * (1 - flat * 0.6));
    gl.uniform3fv(T.fog, bg); gl.bindVertexArray(tiles); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, N);
    if (!calm && dt > 0.034 && ++slow === 45 && ratio > 1) { ratio = 1; size(); }                       // a slow phone gets fewer pixels, not fewer tiles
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
