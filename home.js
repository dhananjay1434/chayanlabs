/* Homepage v3 motion. The page reads correctly without this file. */
(function () {
  /* The film: a file path or URL of an .mp4, or "" to hide the button until it is hosted. */
  const FILM = "";
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), film = FILM || (local ? "film/chayan-film.mp4" : "");

  /* Weighted scrolling for a mouse wheel (vendor/lenis.min.js); touch and trackpads on phones keep their own */
  if (window.Lenis && matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) {
    document.documentElement.style.scrollBehavior = "auto";
    new window.Lenis({ autoRaf: true, lerp: 0.12, anchors: true });
  }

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

    if (!("IntersectionObserver" in window)) { $$(".scene").forEach((s) => s.classList.add("in")); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.28 });
  $$(".scene").forEach((s) => io.observe(s));
  /* The catch plays when its beat arrives, not at page load */
  const grab = $(".catch");
  if (grab) { requestAnimationFrame(() => requestAnimationFrame(() => grab.classList.remove("is-on"))); new IntersectionObserver((es) => grab.classList.toggle("is-on", es[0].isIntersecting), { threshold: 0.6 }).observe(grab); }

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
