/* Chayan landing page (v2). No framework; the page reads correctly without this file. */

/* ---- Fill these in before launch (see README.md). Never fill them with placeholders. ------- */
const CHAYAN = {
  // Digits only, with country code, e.g. "919876543210". Empty = every button goes to the form.
  whatsapp: "",
  // "" = form not connected (it says so honestly) · or a URL that accepts a JSON POST.
  formEndpoint: "",
  // A number people can call, digits with country code. Shown in the header and the phone bar.
  phone: "",
  // How fast a person replies, e.g. "2 hours, 9 am to 9 pm, Monday to Saturday". Only promise what you staff.
  replyWithin: "",
  // Owner decision, 7 Dec 2026: the first test is free.
  firstTestFree: true,
  // The registered company, as on the MCA record and GST certificate.
  company: { legalName: "", cin: "", gstin: "", address: "" },
  // The person institutes will talk to. photo: a path in img/, a real photo.
  founder: { name: "", role: "", photo: "" },
};
/* ------------------------------------------------------------------------------------------ */

(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const IO = "IntersectionObserver" in window;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* WhatsApp behind every action, with a prefilled message */
  const WA_TEXT = "Namaste! Mujhe Chayan par apna pehla test free chalana hai.\nInstitute: \nCity: \nStudents: ";
  if (CHAYAN.whatsapp) {
    $$(".js-send").forEach((a) => {
      a.href = "https://wa.me/" + CHAYAN.whatsapp + "?text=" + encodeURIComponent(WA_TEXT);
      a.target = "_blank";
      a.rel = "noopener";
    });
    $$(".js-wa-only").forEach((el) => (el.hidden = false));
    const fh = $("[data-form-h]");
    if (fh) fh.textContent = "Or leave your number and we'll message you.";
  }

  /* Trust details appear only once they are real */
  if (CHAYAN.phone) {
    const d = CHAYAN.phone.replace(/\D/g, "");
    const pretty = d.startsWith("91") && d.length === 12 ? "+91 " + d.slice(2, 7) + " " + d.slice(7) : "+" + d;
    $$("[data-phone]").forEach((a) => { a.href = "tel:+" + d; a.textContent = pretty; a.hidden = false; });
    $$("[data-phone-bar]").forEach((a) => { a.href = "tel:+" + d; a.hidden = false; });
  }
  const promises = [CHAYAN.firstTestFree && "Your first test is free.", CHAYAN.replyWithin && "A person replies on WhatsApp within " + CHAYAN.replyWithin + "."].filter(Boolean);
  if (promises.length) $$(".js-promise").forEach((p) => { p.textContent = promises.join(" "); p.hidden = false; });
  const co = CHAYAN.company || {};
  if (co.legalName) {
    const el = $("[data-company]");
    el.textContent = [co.legalName, co.cin && "CIN " + co.cin, co.gstin && "GSTIN " + co.gstin, co.address].filter(Boolean).join(" · ");
    el.hidden = false;
  }
  const f = CHAYAN.founder || {};
  if (f.name) {
    const el = $("[data-founder]");
    el.innerHTML = (f.photo ? `<img src="${esc(f.photo)}" width="60" height="60" alt="">` : "") +
      `<p>You'll talk to <b>${esc(f.name)}</b>${f.role ? `<span>${esc(f.role)}</span>` : ""}</p>`;
    el.hidden = false;
  }

  /* What copying costs: the visitor's own numbers, at ₹9 per student */
  const calc = $("[data-calc]");
  if (calc) {
    const rs = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
    const val = (k) => Math.max(0, Number($(`[data-k="${k}"]`, calc).value) || 0);
    const run = () => {
      const share = val("share");
      $('[data-o="share"]', calc).textContent = share + "%";
      $('[data-o="risk"]', calc).textContent = rs(val("awards") * val("waiver") * share / 100);
      $('[data-o="cost"]', calc).textContent = rs(val("students") * 9);
    };
    calc.addEventListener("input", run);
    run();
  }

  /* Reveal on scroll */
  const reveals = $$(".reveal");
  if (IO && !reduced) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach((el) => io.observe(el));
  } else reveals.forEach((el) => el.classList.add("is-in"));

  /* Hero: the scan passes, the phone is boxed, the flag rises */
  const catchEl = $(".catch");
  if (catchEl) requestAnimationFrame(() => catchEl.classList.add("is-on"));

  /* "Same second": dots drop in time order; four in a row line up and turn red */
  const same = $("[data-same]");
  if (same) {
    const A = [5, 14, 23, 33, 44, 52, 60, 68, 80, 92];
    const B = [9, 19, 27, 37, 44, 52, 60, 68, 76, 88];
    const HIT = [4, 5, 6, 7];
    const dots = [];
    [["a", A], ["b", B]].forEach(([k, xs]) => {
      const track = $(`[data-track="${k}"]`, same);
      const band = document.createElement("span");
      band.className = "same__band";
      band.style.left = "40%";
      band.style.width = "32%";
      track.appendChild(band);
      xs.forEach((x, i) => {
        const d = document.createElement("i");
        d.textContent = "Q" + (i + 1);
        d.style.left = x + "%";
        track.appendChild(d);
        dots.push({ d, x, i });
      });
    });
    dots.sort((p, q) => p.x - q.x);
    const finish = () => { dots.forEach((p) => { p.d.classList.add("on"); if (HIT.includes(p.i)) p.d.classList.add("hit"); }); same.classList.add("is-done"); };
    const play = () => {
      dots.forEach((p, n) => setTimeout(() => p.d.classList.add("on"), 120 * n));
      setTimeout(() => dots.forEach((p) => HIT.includes(p.i) && p.d.classList.add("hit")), 120 * dots.length + 300);
      setTimeout(() => same.classList.add("is-done"), 120 * dots.length + 700);
    };
    if (IO && !reduced) {
      const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { play(); io.disconnect(); } }, { threshold: 0.5 });
      io.observe(same);
    } else finish();
  }

  /* Tour: one loop at a time, plays only on screen, moves to the next step when it ends */
  const tour = $("[data-tour]");
  if (tour) {
    const tabs = $$('[role="tab"]', tour);
    const panels = $$('[role="tabpanel"]', tour);
    const caps = $$("[data-cap]", tour);
    const bar = $(".tour__progress span", tour);
    let cur = 0, inView = false, manual = false;
    const vid = (i) => $("video", panels[i]);
    // Phones get a zoomed crop of the part that matters (same clip, readable text)
    if (matchMedia("(max-width: 700px)").matches) {
      panels.forEach((p) => {
        const v = $("video", p);
        if (!v.dataset.m) return;
        const [w, h] = v.dataset.m.split("x");
        v.poster = v.poster.replace(/\.webp$/, "-m.webp");
        $$("source", v).forEach((s) => (s.src = s.getAttribute("src").replace(/\.(webm|mp4)$/, "-m.$1")));
        v.width = w; v.height = h;
        v.classList.add("is-m");
      });
    }
    const play = () => {
      if (reduced || !inView) return;
      const v = vid(cur);
      if (v.preload === "none") { v.preload = "auto"; v.load(); }
      v.play().catch(() => {});
    };
    const show = (i, focus) => {
      vid(cur).pause();
      cur = i;
      tabs.forEach((t, n) => { const on = n === i; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
      panels.forEach((p, n) => (p.hidden = n !== i));
      caps.forEach((c) => (c.hidden = c.dataset.cap !== panels[i].id));
      tabs[i].scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduced ? "auto" : "smooth" });
      const v = vid(i);
      v.loop = manual;
      try { v.currentTime = 0; } catch (e) {}
      bar.style.width = "0";
      play();
    };
    panels.forEach((p, i) => {
      const v = vid(i);
      if (reduced) { v.controls = true; return; }
      v.addEventListener("timeupdate", () => { if (i === cur && v.duration) bar.style.width = (100 * v.currentTime / v.duration) + "%"; });
      v.addEventListener("ended", () => { if (i === cur && !manual) show((i + 1) % panels.length); });
    });
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => { manual = true; show(i); });
      t.addEventListener("keydown", (e) => {
        const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        manual = true;
        show((i + step + tabs.length) % tabs.length, true);
      });
    });
    if (IO) {
      new IntersectionObserver((es) => { inView = es[0].isIntersecting; inView ? play() : vid(cur).pause(); }, { threshold: 0.4 }).observe($(".tour__screen", tour));
    }
  }

  /* The form never claims a message was sent unless it was */
  const form = $("#start-form");
  const status = $("#f-status");
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const phone = $("#f-phone").value.replace(/\D/g, "");
      if (phone.length < 10) { status.textContent = "Enter a 10-digit mobile number, so we can reach you on WhatsApp."; $("#f-phone").focus(); return; }
      const data = { phone, institute: $("#f-inst").value.trim(), page: location.pathname };
      if (!CHAYAN.formEndpoint) {
        status.textContent = CHAYAN.whatsapp ? "This form isn't connected yet. Please use the WhatsApp button." : "This form isn't connected yet, so nothing was sent.";
        return;
      }
      status.textContent = "Sending…";
      try {
        const res = await fetch(CHAYAN.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
        if (!res.ok) throw new Error(String(res.status));
        form.reset();
        status.textContent = "Got it. A person from Chayan will message you on WhatsApp.";
      } catch (err) {
        status.textContent = "That didn't go through. Check your connection and try again.";
      }
    });
  }

  /* One action in view: the header button lights up, and the phone bar steps back while another is on screen */
  const navBtn = $(".top .js-send");
  const mbar = $("#mbar");
  const watched = [$("#hero-cta"), ...$$(".cta-row"), $(".price__card"), $("#start")].filter(Boolean);
  const visible = new Set();
  let typing = false;
  const update = () => {
    const other = visible.size > 0;
    if (navBtn) navBtn.classList.toggle("is-primary", !other);
    if (mbar) mbar.classList.toggle("is-hidden", other || typing);
  };
  if (IO) {
    const io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target))); update(); }, { threshold: 0.3 });
    watched.forEach((el) => io.observe(el));
  }
  document.addEventListener("focusin", (e) => { if (e.target.matches("input")) { typing = true; update(); } });
  document.addEventListener("focusout", (e) => { if (e.target.matches("input")) { typing = false; update(); } });
})();
