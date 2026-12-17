/* Chayan marketing site. No framework; every section reads correctly without this file. */

/* ---- Fill these in before launch (see README.md) ---------------------------------------- */
const CHAYAN = {
  // Digits only, with country code, e.g. "919876543210". Empty = every "Send one test" goes to the form.
  whatsapp: "",
  // "" = form not connected (it says so honestly) · "netlify" = Netlify Forms · or a URL that accepts a JSON POST.
  formEndpoint: "",
  // Monthly price in rupees per plan, or null to keep "Ask on WhatsApp".
  prices: { starter: null, growth: null, pro: null },
  // Trust details. Each one stays hidden until it is filled in, so the page never shows a placeholder.
  // A number people can call, digits with country code, e.g. "919876543210". Shown in the header and the phone bar.
  phone: "",
  // How fast a person replies, e.g. "2 hours, 9 am to 9 pm, Monday to Saturday". Only promise what you staff.
  replyWithin: "",
  // true only if the first test really costs nothing.
  firstTestFree: false,
  // The registered company, as on the MCA record and GST certificate.
  company: { legalName: "", cin: "", gstin: "", address: "" },
  // The person institutes will talk to. photo: a path in img/, a real photo of them.
  founder: { name: "", role: "", photo: "", note: "" },
  // Real quotes only, from institutes that agreed in writing to be named: { quote, name, role, institute, city }.
  voices: [],
};
/* ------------------------------------------------------------------------------------------ */

(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* WhatsApp: a prefilled message behind every "Send one test" button; the smaller first step has its own */
  const WA_TEXT = {
    test: "Namaste! Mujhe Chayan par ek test chalana hai.\nInstitute: \nCity: \nStudents: ",
    sheet: "Namaste! Yeh hamari blank OMR sheet ki photo hai. Kya Chayan ise padh sakta hai?\nInstitute: \nCity: ",
  };
  if (CHAYAN.whatsapp) {
    $$(".js-send").forEach((a) => {
      a.href = "https://wa.me/" + CHAYAN.whatsapp + "?text=" + encodeURIComponent(WA_TEXT[a.dataset.wa] || WA_TEXT.test);
      a.target = "_blank";
      a.rel = "noopener";
    });
    $$(".js-wa-only").forEach((el) => (el.hidden = false));
  }

  /* Prices, Indian digit grouping */
  Object.entries(CHAYAN.prices).forEach(([plan, rupees]) => {
    const el = $(`[data-price="${plan}"]`);
    if (!el || rupees == null) return;
    el.innerHTML = "₹" + Number(rupees).toLocaleString("en-IN") + " a month<small>" + el.firstChild.textContent.trim() + "</small>";
  });

  /* Trust details: each appears only once it is real (see the settings at the top) */
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  if (CHAYAN.whatsapp) {
    const wa = '<svg viewBox="0 0 24 24" aria-hidden="true" class="wa-ico"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z"/></svg>';
    const bar = $("#mbar .js-send");
    if (bar) bar.insertAdjacentHTML("afterbegin", wa);
  }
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
    el.innerHTML = (f.photo ? `<img src="${esc(f.photo)}" width="72" height="72" alt="">` : "") +
      `<p><b>${esc(f.name)}</b>${f.role ? `<span>${esc(f.role)}</span>` : ""}${f.note ? `<q>${esc(f.note)}</q>` : ""}</p>`;
    el.hidden = false;
  }
  if (CHAYAN.voices && CHAYAN.voices.length) {
    $("[data-voices]").innerHTML = CHAYAN.voices.map((v) =>
      `<figure class="voice"><blockquote>${esc(v.quote)}</blockquote><figcaption><b>${esc(v.name)}</b>${esc([v.role, v.institute, v.city].filter(Boolean).join(", "))}</figcaption></figure>`).join("");
    $("#voices").hidden = false;
  }

  /* Pricing: type a student count, see which plan fits */
  const sizer = $("[data-sizer]");
  if (sizer) {
    const input = $("#sz-n", sizer);
    const fit = $("#sz-fit", sizer);
    const plans = $$(".plan[data-max]");
    const show = () => {
      const n = Math.max(0, Math.round(Number(input.value) || 0));
      const match = n ? plans.find((p) => n <= Number(p.dataset.max)) : null;
      plans.forEach((p) => {
        p.classList.toggle("is-fit", p === match);
        $(".fit-tag", p).hidden = p !== match;
      });
      $$("button[data-n]", sizer).forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.n) === n)));
      if (!n) { fit.textContent = "Type your student count to see which plan fits."; return; }
      const count = n.toLocaleString("en-IN") + " students";
      if (!match) fit.textContent = `${count} is more than our plans cover. Message us and we'll size it with you.`;
      else if (match.dataset.plan === "starter") fit.innerHTML = `<b>Starter</b> fits ${count}. Rough-work suggestions and online tests start on Growth.`;
      else fit.innerHTML = `<b>${match.dataset.plan === "growth" ? "Growth" : "Pro"}</b> fits ${count}.`;
    };
    input.addEventListener("input", show);
    $$("button[data-n]", sizer).forEach((b) => b.addEventListener("click", () => { input.value = b.dataset.n; show(); }));
    show();
  }

  /* The form: never claims a message was sent unless it was */
  const form = $("#start-form");
  const status = $("#f-status");
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const phone = $("#f-phone").value.replace(/\D/g, "");
      if (phone.length < 10) {
        status.textContent = "Enter a 10-digit mobile number, so we can reach you on WhatsApp.";
        $("#f-phone").focus();
        return;
      }
      const data = { phone, institute: $("#f-inst").value.trim(), start_with: ($('input[name="start_with"]:checked', form) || {}).value || "whatsapp", page: location.pathname };
      if (!CHAYAN.formEndpoint) {
        status.textContent = CHAYAN.whatsapp
          ? "This form isn't connected yet. Please use the WhatsApp button above."
          : "This form isn't connected yet, so nothing was sent.";
        return;
      }
      status.textContent = "Sending…";
      try {
        let res;
        if (CHAYAN.formEndpoint === "netlify") {
          const body = new URLSearchParams({ "form-name": "send-one-test", ...data });
          res = await fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body });
        } else {
          res = await fetch(CHAYAN.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
        }
        if (!res.ok) throw new Error(String(res.status));
        form.reset();
        status.textContent = data.start_with === "call"
          ? "Got it. A person from Chayan will call you."
          : "Got it. A person from Chayan will message you on WhatsApp.";
      } catch (err) {
        status.textContent = "That didn't go through. Check your connection and try again.";
      }
    });
  }

  /* People: tabs at every width (a scrollable chip row on phones) */
  const tabs = $("[data-tabs]");
  if (tabs) {
    const buttons = $$('[role="tab"]', tabs);
    const panels = $$('[role="tabpanel"]', tabs);
    const select = (id, focus) => {
      buttons.forEach((b) => {
        const on = b.getAttribute("aria-controls") === id;
        b.setAttribute("aria-selected", String(on));
        b.tabIndex = on ? 0 : -1;
        if (on && focus) b.focus();
      });
      panels.forEach((p) => (p.hidden = p.id !== id));
    };
    const apply = () => {
      const fromHash = panels.find((p) => "#" + p.id === location.hash);
      const current = buttons.find((b) => b.getAttribute("aria-selected") === "true") || buttons[0];
      select(fromHash ? fromHash.id : current.getAttribute("aria-controls"));
    };
    buttons.forEach((b, i) => {
      b.addEventListener("click", () => select(b.getAttribute("aria-controls")));
      b.addEventListener("keydown", (e) => {
        const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        const next = buttons[(i + step + buttons.length) % buttons.length];
        select(next.getAttribute("aria-controls"), true);
      });
    });
    window.addEventListener("hashchange", () => {
      const p = panels.find((x) => "#" + x.id === location.hash);
      if (p) {
        select(p.id);
        tabs.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      }
    });
    apply();
  }

  /* Paper assistant samples: sample requests and the change each one makes (labelled "Sample" on the page) */
  const pa = $("[data-pa]");
  if (pa) {
    const SAMPLES = [
      { said: "“Rotation pe zyada.”", diff: [["add", "+3 questions · Rotational motion"], ["del", "−3 questions · Kinematics"], ["same", "Total marks unchanged · 120"]] },
      { said: "“Thoda aasan.”", diff: [["add", "4 questions swapped for easier ones, same chapters"], ["same", "Chapter balance unchanged"], ["ask", "Q11 has no easier match in your bank. Keep it or drop it?"]] },
      { said: "“Q7 jaisa ek aur.”", diff: [["add", "+1 question with the same method as Q7"], ["del", "−1 question · Units and dimensions, to keep the length"], ["same", "Total marks unchanged · 120"]] },
    ];
    const out = $(".pa__out", pa);
    const asks = $$(".pa__ask", pa);
    asks.forEach((btn) => btn.addEventListener("click", () => {
      const s = SAMPLES[Number(btn.dataset.ask)];
      asks.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      $(".pa__said", out).textContent = s.said;
      const ul = $(".pa__diff", out);
      ul.textContent = "";
      s.diff.forEach(([kind, text]) => {
        const li = document.createElement("li");
        li.className = kind;
        li.textContent = text;
        ul.appendChild(li);
      });
    }));
  }

  /* The sample card: the visitor plays the teacher and sees what the student would see */
  const STATES = {
    agree: { meta: "Missed a step", state: "Checked by a teacher · the student sees it as confirmed" },
    change: { meta: "Teacher: a concept gap", state: "Changed by a teacher · the student sees the teacher's reason" },
    reject: { meta: "Removed", state: "Removed by a teacher · the student never sees it" },
  };
  $$("[data-try]").forEach((card) => {
    const meta = $(".dcard__meta", card), state = $(".dcard__state", card), d = $(".dcard", card);
    const first = { meta: meta.textContent, state: state.textContent };
    $$("[data-act]", card).forEach((b) => b.addEventListener("click", () => {
      const on = b.getAttribute("aria-pressed") !== "true";
      $$("[data-act]", card).forEach((x) => x.setAttribute("aria-pressed", String(on && x === b)));
      const st = on ? STATES[b.dataset.act] : first;
      meta.textContent = st.meta;
      state.textContent = st.state;
      d.dataset.state = on ? b.dataset.act : "";
    }));
  });

  /* Long honest lists show the first few; the rest is one tap away */
  $$("ul[data-more]").forEach((ul) => {
    const keep = Number(ul.dataset.more), items = $$(":scope > li", ul);
    if (items.length <= keep + 1) return;
    items.slice(keep).forEach((li) => (li.hidden = true));
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "more-btn";
    btn.textContent = "Show all " + items.length;
    btn.addEventListener("click", () => { items.forEach((li) => (li.hidden = false)); btn.remove(); });
    ul.after(btn);
  });

  /* The phone recording loads and plays only once it is on screen (saves data on 4G); paused when off screen */
  const vids = $$("video[data-inview]");
  if ("IntersectionObserver" in window && !reduced) {
    const vio = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const v = en.target;
        if (en.isIntersecting) { if (v.preload === "none") { v.preload = "auto"; v.load(); } v.play().catch(() => {}); }
        else v.pause();
      });
    }, { rootMargin: "200px 0px" });
    vids.forEach((v) => vio.observe(v));
  } else {
    vids.forEach((v) => (v.controls = true));
  }

  /* Step bubbles fill as each step comes into view */
  const steps = $$(".step");
  if ("IntersectionObserver" in window && !reduced) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
    }, { threshold: 0.4 });
    steps.forEach((s) => io.observe(s));
  } else {
    steps.forEach((s) => s.classList.add("is-in"));
  }

  /* One Haldi action in view: the nav button and the phone bar step back while another is on screen */
  const navBtn = $(".nav .js-send");
  const mbar = $("#mbar");
  const watched = [$("#hero-cta"), ...$$(".cta-row"), $("#pricing"), $("#start")].filter(Boolean);
  const visible = new Set();
  let typing = false;
  const update = () => {
    const other = visible.size > 0;
    if (navBtn) navBtn.classList.toggle("is-primary", !other);
    if (mbar) mbar.classList.toggle("is-hidden", other || typing);
  };
  if ("IntersectionObserver" in window) {
    // A button counts only when fully on screen (a half-cut button is no use); a tall section counts once it shows
    const io2 = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const tall = en.boundingClientRect.height > innerHeight * 0.6;
        const seen = tall ? en.isIntersecting : en.intersectionRatio > 0.98;
        seen ? visible.add(en.target) : visible.delete(en.target);
      });
      update();
    }, { threshold: [0, 0.5, 1] });
    watched.forEach((el) => io2.observe(el));
  }
  document.addEventListener("focusin", (e) => { if (e.target.matches("input")) { typing = true; update(); } });
  document.addEventListener("focusout", (e) => { if (e.target.matches("input")) { typing = false; update(); } });
})();
