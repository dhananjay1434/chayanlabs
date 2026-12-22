/* Homepage v3 motion. The page reads correctly without this file. */
(function () {
  /* The film: a file path or URL of an .mp4, or "" to hide the button until it is hosted. */
  const FILM = "";
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), film = FILM || (local ? "film/chayan-film.mp4" : "");

  const dlg = $("#film"), btn = $("[data-film]");
  if (film && dlg && btn && dlg.showModal) {
    btn.hidden = false; $("[data-nofilm]").hidden = true;
    const v = $("video", dlg);
    btn.addEventListener("click", () => { if (!v.src) v.src = film; dlg.showModal(); v.play().catch(() => {}); });
    dlg.addEventListener("close", () => v.pause());
    dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest(".film__x")) dlg.close(); });
  }

  /* The opening lands on the logo's amber square; the header line shows how far you've read */
  const cell = $('.top .brand svg rect[fill="#f2a516"]'), intro = $(".intro"), root = document.documentElement;
  if (cell && intro) {
    const r = cell.getBoundingClientRect(), v = Math.max(innerWidth, innerHeight);
    intro.style.setProperty("--lx", r.left + "px"); intro.style.setProperty("--ly", r.top + "px"); intro.style.setProperty("--ls", r.width / v);
    intro.addEventListener("animationend", () => intro.remove());
    if (scrollY > 80) intro.remove();
  }
  const line = $(".progress");
  let tick = false;
  const read = () => { tick = false; if (line) line.style.setProperty("--p", (scrollY / Math.max(1, root.scrollHeight - innerHeight)).toFixed(4)); };
  addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(read); } }, { passive: true }); read();

  /* The hero scene leans towards the pointer */
  const tilt = $("[data-tilt]"), hero = $(".hero");
  if (tilt && matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) hero.addEventListener("pointermove", (e) => {
    const r = hero.getBoundingClientRect();
    tilt.style.setProperty("--rx", ((e.clientX - r.left) / r.width * 10 - 5).toFixed(2)); tilt.style.setProperty("--ry", (5 - (e.clientY - r.top) / r.height * 10).toFixed(2));
  });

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
      $('[data-bar="risk"]', calc).style.setProperty("--h", (74 * risk / top).toFixed(2)); $('[data-bar="cost"]', calc).style.setProperty("--h", (74 * cost / top).toFixed(2));
    };
    calc.addEventListener("input", draw); draw();
  }

  /* 42 students, by the answer they chose: A 3, B 8 (right), C 26, D 3, blank 2 */
  const cls = $("[data-class]");
  if (cls) {
    let x = 0;
    [["A", 3, 2, ""], ["B ✓", 8, 2, "b"], ["C", 26, 3, "c"], ["D", 3, 2, ""], ["–", 2, 2, ""]].forEach(([l, n, w, k]) => {
      for (let j = 0; j < n; j++) { const i = document.createElement("i"); i.className = k; i.style.cssText = `--x:${x + (j % w)};--y:${Math.floor(j / w)};--d:${Math.random().toFixed(2)}`; cls.append(i); }
      const s = document.createElement("span"); s.textContent = l; s.style.cssText = `--x:${x};--w:${w}`; cls.append(s); x += w + 0.6;
    });
  }

  /* Two students' answers: five in a row in the same second */
  const pairs = $("[data-pairs]");
  if (pairs) [0, 1].forEach((r) => "BDACBDAC".split("").forEach((c, i) => { const b = document.createElement("b"); b.textContent = c; b.style.setProperty("--i", i); if (i > 1 && i < 7) b.classList.add("hit"); if (!r) b.classList.add("top"); pairs.append(b); }));

  const steps = $$("[data-go]"), stage = $("[data-stage]");
  if (!("IntersectionObserver" in window)) { $$(".scene, [data-mark]").forEach((s) => s.classList.add("in")); steps.forEach((s) => s.classList.add("on")); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.28 });
  $$(".scene").forEach((s) => io.observe(s));
  /* The step nearest the reading line drives the stage */
  const so = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { steps.forEach((s) => s.classList.toggle("on", s === e.target)); stage.dataset.step = e.target.dataset.go; } }), { rootMargin: matchMedia("(max-width: 860px)").matches ? "-70% 0px -18% 0px" : "-45% 0px -45% 0px" });
  steps.forEach((s) => so.observe(s));
  if (steps[0]) steps[0].classList.add("on");

  const mark = $("[data-mark]");
  if (mark) new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { mark.classList.add("in"); o.disconnect(); } }, { threshold: 0.5 }).observe(mark);

  /* Try a colour */
  const br = $("[data-brand]");
  if (br) {
    const img = $(".art-brand img", br), bs = $$("[data-c]", br);
    let auto = 0, n = 0;
    const set = (b) => { bs.forEach((x) => x.setAttribute("aria-pressed", String(x === b))); br.style.setProperty("--b", b.dataset.c); img.src = `img/v3/brand${b.dataset.i}.webp`; };
    bs.forEach((b) => b.addEventListener("click", () => { clearInterval(auto); auto = -1; set(b); }));
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) new IntersectionObserver((es) => {
      if (auto === -1) return; clearInterval(auto);
      if (es[0].isIntersecting) auto = setInterval(() => set(bs[(n = (n + 1) % bs.length)]), 1800);
    }, { threshold: 0.5 }).observe(br);
  }
})();
