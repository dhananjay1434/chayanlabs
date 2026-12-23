/* Homepage v4 motion. The page reads correctly without this file. */
(function () {
  /* The film: a file path or URL of an .mp4, or "" to hide the button until it is hosted. */
  const FILM = "";
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  const dlg = $("#film"), btn = $("[data-film]");
  if (FILM && dlg && btn && dlg.showModal) {
    btn.hidden = false; $("[data-nofilm]").hidden = true;
    const v = $("video", dlg);
    btn.addEventListener("click", () => { if (!v.src) v.src = FILM; dlg.showModal(); v.play().catch(() => {}); });
    dlg.addEventListener("close", () => v.pause());
    dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest(".film__x")) dlg.close(); });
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

  /* Scroll drives two things: which part of the proof is showing, and how close the product screens are */
  const pin = $("[data-pin]"), grow = $$("[data-grow]");
  let tick = false;
  const read = () => {
    tick = false;
    const r = pin.getBoundingClientRect(), p = -r.top / Math.max(1, r.height - innerHeight), step = p < 0.16 ? "0" : p < 0.46 ? "1" : p < 0.72 ? "2" : "3";
    if (pin.dataset.step !== step) pin.dataset.step = step;
    grow.forEach((g) => { const t = g.parentElement.getBoundingClientRect(); g.style.setProperty("--g", Math.min(1, Math.max(0, (innerHeight * 1.1 - t.top) / (innerHeight * 0.9))).toFixed(3)); });
  };
  const ask = () => { if (!tick) { tick = true; requestAnimationFrame(read); } };
  addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask); read();
})();
