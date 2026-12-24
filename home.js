/* Homepage v4 motion. The page reads correctly without this file. */
(function () {
  /* The film: a file path or URL of an .mp4, or "" to hide the button until it is hosted. */
  const FILM = "motion/look-again.mp4";
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  const dlg = $("#film"), btn = $("[data-film]");
  if (FILM && dlg && btn && dlg.showModal) {
    btn.hidden = false; $("[data-nofilm]").hidden = true;
    const v = $("video", dlg);
    btn.addEventListener("click", () => { $$(".papa__frame video").forEach((x) => x.pause()); if (!v.src) v.src = FILM; dlg.showModal(); v.play().catch(() => {}); });
    dlg.addEventListener("close", () => v.pause());
    dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest(".film__x")) dlg.close(); });
  }

  /* The hall of phones plays once, silently, and stops on the red one. If it cannot play, the last picture is already there */
  const hall = $("[data-hall]"), still = matchMedia("(prefers-reduced-motion: reduce)").matches, thrift = !!(navigator.connection && navigator.connection.saveData);
  if (hall && !still && !thrift) {
    hall.muted = true; hall.src = matchMedia("(max-width: 860px)").matches ? "motion/hall-m.mp4" : "motion/hall.mp4";
    hall.addEventListener("playing", () => hall.parentElement.classList.add("on"), { once: true });
    hall.play().catch(() => {});
  }

  /* The money: every slider shows its number; the two bars keep the true ratio */
  const calc = $("[data-calc]");
  if (calc) {
    const inr = (n) => "\u20b9" + Math.round(n).toLocaleString("en-IN"), get = (k) => Number($(`[data-k="${k}"]`, calc).value) || 0;
    const draw = () => {
      $$('input[type="range"]', calc).forEach((r) => r.style.setProperty("--v", (100 * (r.value - r.min) / (r.max - r.min)) + "%"));
      $('[data-show="students"]', calc).textContent = get("students").toLocaleString("en-IN");
      $('[data-show="awards"]', calc).textContent = get("awards");
      $('[data-show="waiver"]', calc).textContent = inr(get("waiver"));
      const risk = get("awards") * get("waiver") * get("share") / 100, cost = get("students") * 9, top = Math.max(risk, cost, 1);
      $('[data-bar="risk"]', calc).style.setProperty("--h", (100 * risk / top).toFixed(2)); $('[data-bar="cost"]', calc).style.setProperty("--h", (100 * cost / top).toFixed(2));
    };
    calc.addEventListener("input", draw); draw();
  }

  /* Try a colour: the new screen fades in once it has loaded */
  const br = $("[data-brand]");
  if (br) {
    const box = $(".art-brand", br), bs = $$("[data-i]", br);
    let want = "0";
    bs.forEach((b) => b.addEventListener("click", () => {
      want = b.dataset.i;
      bs.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      const old = $$("img", box).pop(), img = old.cloneNode();
      img.loading = "eager"; img.className = "out"; img.src = `img/v3/brand${want}.webp`;
      img.decode().then(() => {
        if (want !== b.dataset.i) return;
        box.append(img); img.getBoundingClientRect(); img.className = "";
        setTimeout(() => old.remove(), 500);
      }).catch(() => {});
    }));
  }

  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.documentElement.classList.add("motion");
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("seen"); io.unobserve(e.target); } }), { threshold: 0.45 });
  $$("[data-see]").forEach((s) => io.observe(s));

  /* Scroll drives three things: the desk scene, which words are showing, and how close the product screens are */
  const pin = $("[data-pin]"), stage = $(".story__stage"), cv = $("[data-desk]"), ctx = cv.getContext("2d"), grow = $$("[data-grow]"), up = matchMedia("(max-aspect-ratio: 1/1)");
  let tick = false, set = null, want = 0, at = 0, run = false, started = false;
  /* Dono Papa plays in place, with sound, and only downloads when asked for */
  const pf = $(".papa__frame"), pb = $("[data-papa]");
  if (pf && pb) {
    const v = $("video", pf), play = () => {
      if (!v.src) { v.src = "motion/dono-papa.mp4?v=2"; $("img", pf).hidden = true; v.hidden = false; }
      if (pf.getBoundingClientRect().bottom > innerHeight || pf.getBoundingClientRect().top < 0) pf.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      v.play().catch(() => {});
    };
    pb.hidden = false; pb.addEventListener("click", play);
    pf.addEventListener("click", () => { if (!v.src) play(); });
  }

  /* scroll position to seconds of film: the photo lands, he is held, the others move up */
  const T = [[0, 0], [.16, 1.35], [.34, 3.1], [.46, 3.85], [.62, 5.15], [.72, 5.2], [.9, 7.2], [1, 9.4]];
  const film = (p) => { for (let i = 1; i < T.length; i++) if (p <= T[i][0]) { const [a, x] = T[i - 1], [b, y] = T[i]; return (x + (y - x) * (p - a) / (b - a)) / 9.46; } return 1; };
  const load = () => {
    const m = up.matches, n = m ? 76 : 114, key = m ? "m" : "d", s = set = { n, im: new Array(n), ok: new Uint8Array(n) }, order = [];
    for (const k of [16, 8, 4, 2, 1]) for (let i = 0; i < n; i += k) if (!order.includes(i)) order.push(i);
    const next = () => {
      const i = order.shift(); if (i === undefined || s !== set) return;
      const g = new Image(); g.onload = () => { s.im[i] = g; s.ok[i] = 1; paint(); next(); }; g.onerror = next; g.src = `img/desk/${key}${String(i).padStart(3, "0")}.webp`;
    };
    for (let k = 0; k < 6; k++) next();
  };
  const paint = () => {
    const s = set; if (!s) return;
    const f = Math.round(at * (s.n - 1)); let g = null;
    for (let d = 0; d < s.n && !g; d++) g = s.im[f - d] || s.im[f + d];
    if (!g || g === cv.last && cv.w === cv.clientWidth && cv.h === cv.clientHeight) return;
    const W = cv.clientWidth, H = cv.clientHeight, r = Math.min(devicePixelRatio || 1, 2);
    if (cv.w !== W || cv.h !== H) { cv.width = W * r; cv.height = H * r; cv.w = W; cv.h = H; }
    const k = Math.max(cv.width / g.naturalWidth, cv.height / g.naturalHeight), w = g.naturalWidth * k, h = g.naturalHeight * k;
    ctx.drawImage(g, (cv.width - w) * .78, (cv.height - h) * .3, w, h); cv.last = g; stage.classList.add("drawn");
  };
  const go = () => { at += (want - at) * .2; if (Math.abs(want - at) < .001) { at = want; run = false; } paint(); if (run) requestAnimationFrame(go); };
  const read = () => {
    tick = false;
    const r = pin.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))), step = p < 0.16 ? "0" : p < 0.46 ? "1" : p < 0.74 ? "2" : "3";
    if (pin.dataset.step !== step) pin.dataset.step = step;
    want = film(p); if (!run && want !== at) { run = true; requestAnimationFrame(go); }
    grow.forEach((g) => { const t = g.parentElement.getBoundingClientRect(); g.style.setProperty("--g", Math.min(1, Math.max(0, (innerHeight * 1.1 - t.top) / (innerHeight * 0.9))).toFixed(3)); });
  };
  const start = () => { if (!started && !thrift) { started = true; load(); } };
  const ask = () => { if (!tick) { tick = true; requestAnimationFrame(read); } };
  addEventListener("scroll", () => { start(); ask(); }, { passive: true }); addEventListener("resize", () => { ask(); paint(); });
  up.addEventListener("change", () => { if (started) { cv.last = null; load(); } });
  /* give the first screen the connection to itself, then fetch the desk */
  addEventListener("load", () => setTimeout(start, 2500)); read();
})();
