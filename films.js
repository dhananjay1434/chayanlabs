/* Two kinds of film. data-reel: silent, plays while it is on screen. data-tap: plays with sound, downloads only when asked. */
(function () {
  const all = (s) => Array.from(document.querySelectorAll(s));
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, thrift = !!(navigator.connection && navigator.connection.saveData);
  const small = matchMedia("(max-width: 860px)").matches || thrift;
  const quiet = (me) => all("video").forEach((v) => { if (v !== me && !v.muted) v.pause(); });

  all("[data-reel]").forEach((v) => {
    const load = () => { if (!v.getAttribute("src")) v.src = small ? v.dataset.small : v.dataset.src; };
    let ours = false, held = false;
    v.addEventListener("pause", () => { if (!ours) held = true; ours = false; });
    v.addEventListener("play", () => { held = false; });
    const show = () => { v.controls = true; };
    if (!calm && !thrift && "IntersectionObserver" in window) { v.controls = false; v.tabIndex = 0; ["pointerenter", "pointerdown", "focus"].forEach((n) => v.addEventListener(n, show)); }
    if (calm || thrift || !("IntersectionObserver" in window)) { load(); return; }
    new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { load(); if (!held) v.play().catch(() => {}); }
      else if (!v.paused) { ours = true; v.pause(); }
    }), { threshold: 0.4 }).observe(v);
  });

  all("[data-tap]").forEach((box) => {
    const v = box.querySelector("video"), btn = box.querySelector(".tap"), ask = box.parentElement.querySelector("[data-play]");
    const play = () => {
      if (!v.getAttribute("src")) { v.src = box.dataset.tap; box.querySelector("img").hidden = true; btn.hidden = true; v.hidden = false; }
      const r = box.getBoundingClientRect();
      if (r.bottom > innerHeight || r.top < 0) box.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
      quiet(v); v.play().catch(() => {}); v.focus({ preventScroll: true });
    };
    btn.addEventListener("click", play); if (ask) ask.addEventListener("click", play);
    v.addEventListener("play", () => quiet(v));
  });
})();
