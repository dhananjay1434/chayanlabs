/* Free CBT screen. The teacher's key travels inside the link; answers stay on the student's device. No server. */
(function () {
  const $ = (s, el = document) => el.querySelector(s), form = $("[data-tool=cbt]"), app = $("#cbt");
  const X = 91, enc = (o) => { const b = new TextEncoder().encode(JSON.stringify(o)).map((v, i) => v ^ (X + i % 17)); let s = ""; b.forEach((v) => (s += String.fromCharCode(v))); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  const dec = (t) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c, i) => c.charCodeAt(0) ^ (X + i % 17))));
  const L = (c) => { c = String(c).toUpperCase(); return "ABCD".includes(c) ? "ABCD".indexOf(c) + 1 : /[1-4]/.test(c) ? +c : 0; };
  /* "BDAC...", "2 4 1 3", "1. B  2. D" or two Excel columns; * is a dropped question */
  function key(t) {
    const s = t.trim(), lines = s.split(/\r?\n/).filter((l) => l.trim());
    /* a number and a digit are a pair only with a mark between them (1-2, 1. 2) or alone on a line; "1 2 2 4" is four answers */
    const two = lines.map((l) => l.match(/^\s*(\d+)\s+\(?([A-Da-d1-4*])\)?\s*$/)), num = lines.length > 1 && two.every(Boolean) ? two : [...s.matchAll(/(\d+)\s*(?:[-.):=]\s*\(?\s*([1-4](?!\d))|[-.):=]?\s*\(?\s*([A-Da-d*]))\s*\)?(?=$|[\s,;])/g)].map((m) => [m[0], m[1], m[2] || m[3]]);
    if (num.length > 1 && num.every((m, i) => +m[1] === i + 1)) return num.map((m) => (m[2] === "*" ? 0 : L(m[2])));
    const c = s.replace(/[\s,;]+/g, ""); if (/[^A-Da-d1-4*]/.test(c)) return null;
    return [...c].map((x) => (x === "*" ? 0 : L(x)));
  }
  const good = (T) => T && Array.isArray(T.s) && T.s.length && T.s.every((x) => Array.isArray(x) && typeof x[0] === "string" && x[1] > 0 && x[1] <= 200) && /^[0-4]+$/.test(T.k) && T.k.length === T.s.reduce((a, x) => a + x[1], 0) && T.m > 0 && T.m <= 600 && T.r >= 0 && T.w >= 0;
  function mark(T, a) {
    let q = 0; const wrong = [];
    const subs = T.s.map(([name, n]) => { const o = { name, right: 0, wrong: 0, left: 0, marks: 0, max: n * T.r }; for (let i = 0; i < n; i++, q++) { const k = +T.k[q]; if (!k) { o.right++; o.marks += T.r; } else if (!a[q]) o.left++; else if (a[q] === k) { o.right++; o.marks += T.r; } else { o.wrong++; o.marks -= T.w; wrong.push(q + 1); } } return o; });
    return { subs, wrong, marks: subs.reduce((x, o) => x + o.marks, 0), max: subs.reduce((x, o) => x + o.max, 0) };
  }
  if (typeof module !== "undefined") { module.exports = { enc, dec, key, mark, good }; return; }
  const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };

  /* ---- the teacher's side ---- */
  const say = $("[data-say]", form), out = $("[data-out]", form), v = (n) => form.elements[n].value.trim();
  form.addEventListener("submit", (e) => {
    e.preventDefault(); out.replaceChildren();
    const s = ["Physics", "Chemistry", "Biology"].map((n) => [n, Math.floor(+v(n)) || 0]).filter((x) => x[1] > 0), n = s.reduce((a, x) => a + x[1], 0), k = key(v("key"));
    if (!n) return void (say.textContent = "Write how many questions each subject has.");
    if (!k) return void (say.textContent = "The key can have only A to D, 1 to 4, or * for a dropped question.");
    if (k.length !== n) return void (say.textContent = `Your key has ${k.length} answers, but the subjects add up to ${n} questions.`);
    const T = { v: 1, i: v("inst").slice(0, 60), n: (v("name") || "Practice test").slice(0, 60), m: +v("min"), r: +v("right"), w: Math.abs(+v("wrong")), s, k: k.join(""), d: Math.random().toString(36).slice(2, 7) };
    if (!good(T)) return void (say.textContent = "Check the time and the marks.");
    const url = location.origin + location.pathname + "#t=" + enc(T), msg = `${T.i ? T.i + ": " : ""}${T.n}\nKeep the question paper with you, then open this link and answer on the computer-style screen. ${n} questions, ${T.m} minutes.\n${url}`;
    say.textContent = "Your test is ready. Send your students the paper (PDF or print) and this link.";
    const box = el("input", { readOnly: true, value: url, id: "c-url", ariaLabel: "Link for your students" }); box.addEventListener("focus", () => box.select());
    const copy = el("button", { type: "button", className: "btn btn--line-ink", textContent: "Copy the link" }); copy.addEventListener("click", () => navigator.clipboard.writeText(url).then(() => (copy.textContent = "Copied"), () => box.focus()));
    out.append(box, el("div", { className: "tool__go" }, el("a", { className: "btn btn--haldi", target: "_blank", rel: "noopener", href: "https://wa.me/?text=" + encodeURIComponent(msg), textContent: "Send on WhatsApp" }), copy, el("a", { className: "btn btn--line-ink", target: "_blank", rel: "noopener", href: url, textContent: "Open it as a student" })));
  });
  $("[data-try]").addEventListener("click", () => { location.hash = "t=" + enc({ v: 1, i: "", n: "Try the screen", m: 5, r: 4, w: 1, s: [["Physics", 5], ["Chemistry", 5], ["Biology", 10]], k: "21432134214321342143", d: "demo", demo: 1 }); });

  /* ---- the student's side ---- */
  let clock = 0;
  function open() {
    clearInterval(clock); const h = location.hash; if (!h.startsWith("#t=")) { app.hidden = true; document.documentElement.classList.remove("cbt-on"); return; }
    let T = null; try { T = dec(h.slice(3)); } catch (e) { /* a broken link is reported below */ }
    app.hidden = false; document.documentElement.classList.add("cbt-on"); app.replaceChildren(); scrollTo(0, 0);
    const home = () => { history.replaceState(null, "", location.pathname); open(); };
    if (!good(T)) { app.append(el("div", { className: "c-card" }, el("h2", { textContent: "This link is broken" }), el("p", { textContent: "Part of it is missing. Ask your teacher to send the full link again." }), el("button", { className: "btn", textContent: "Close", onclick: home }))); return; }
    const N = T.k.length, id = "cbt:" + h.slice(-24); let st = null; try { st = JSON.parse(localStorage.getItem(id)); } catch (e) { /* private mode */ }
    if (!st || !Array.isArray(st.a) || st.a.length !== N || T.demo && st.done) st = null;
    const save = () => { try { localStorage.setItem(id, JSON.stringify(st)); } catch (e) { /* private mode: the test still works */ } };
    if (st && st.done) return result(); if (st) return run();
    const row = (c, t) => el("li", {}, el("i", { className: "c-q " + c, textContent: "1" }), t), p = el("p", { textContent: T.demo ? "This is a practice of the screen only. There is no question paper: click any option and try the buttons." : "Keep your question paper beside you, printed or open as a PDF. Read each question there and mark the answer here." });
    const nm = el("input", { id: "c-name", maxLength: 40, autocomplete: "name", placeholder: "Your name" });
    app.append(el("div", { className: "c-card" }, el("small", { textContent: T.i || "Practice test" }), el("h2", { textContent: T.n }), el("p", { className: "c-facts", textContent: `${N} questions · ${T.m} minutes · +${T.r} right, −${T.w} wrong` }), p,
      el("ul", { className: "c-key" }, row("", "Not visited"), row("no", "Seen, not answered"), row("ok", "Answered"), row("mk", "Marked for review"), row("mk ok", "Answered and marked. This is counted.")),
      ...(T.demo ? [] : [nm]), el("button", { className: "btn", textContent: "Start the test", onclick: () => { st = { a: Array(N).fill(0), m: Array(N).fill(0), s: Array(N).fill(0), q: 0, end: Date.now() + T.m * 6e4, name: nm.value.trim() }; save(); run(); } }), el("button", { className: "c-plain", textContent: "Close", onclick: home })));

    function run() {
      app.replaceChildren(); const from = [], left = Math.max(0, st.end - Date.now()); T.s.reduce((x, s) => (from.push(x), x + s[1]), 0); if (!left) return finish();
      const sub = (q) => from.filter((f) => f <= q).length - 1, time = el("b", { className: "c-time" }), tabs = el("div", { className: "c-tabs" }), body = el("div", { className: "c-body" }), grid = el("div", { className: "c-grid" }), sum = el("ul", { className: "c-key c-sum" });
      let pick = 0;
      const opts = [1, 2, 3, 4].map((o) => { const r = el("input", { type: "radio", name: "c-o", value: o }); r.addEventListener("change", () => { pick = o; }); return el("label", { className: "c-opt" }, r, el("span", { textContent: "ABCD"[o - 1] }), el("small", { textContent: `(${o})` })); });
      const cells = Array.from({ length: N }, (_, q) => el("button", { className: "c-q", textContent: q + 1, onclick: () => { go(q); side.classList.remove("open"); } }));
      const cls = (q) => (st.m[q] ? "mk " : "") + (st.a[q] ? "ok" : st.s[q] && !st.m[q] ? "no" : "");
      const go = (q) => { st.q = Math.max(0, Math.min(N - 1, q)); st.s[st.q] = 1; pick = st.a[st.q]; save(); draw(); };
      const draw = () => {
        const q = st.q, s = sub(q); body.firstChild.textContent = "Question " + (q + 1); body.children[1].textContent = T.demo ? "Your question would be here. Click an option, then Save & Next." : `Read question ${q + 1} in your paper.`;
        opts.forEach((o, i) => { o.firstChild.checked = pick === i + 1; });
        tabs.replaceChildren(...T.s.map(([n], i) => el("button", { textContent: n, ariaPressed: String(i === s), onclick: () => go(from[i]) })));
        grid.replaceChildren(...cells.slice(from[s], from[s] + T.s[s][1])); cells.forEach((c, i) => { c.className = "c-q " + cls(i); c.toggleAttribute("aria-current", i === q); });
        const c = (f) => st.a.filter((_, i) => f(i)).length; sum.replaceChildren(...[["ok", "Answered", (i) => st.a[i] && !st.m[i]], ["no", "Not answered", (i) => st.s[i] && !st.a[i] && !st.m[i]], ["", "Not visited", (i) => !st.s[i]], ["mk", "Marked", (i) => st.m[i] && !st.a[i]], ["mk ok", "Answered and marked", (i) => st.m[i] && st.a[i]]].map(([k, t, f]) => el("li", {}, el("i", { className: "c-q " + k, textContent: c(f) }), t)));
      };
      const put = (m) => { st.a[st.q] = pick; st.m[st.q] = m; if (st.q === N - 1) go(st.q); else go(st.q + 1); }, b = (t, c, f) => el("button", { className: "c-b " + c, textContent: t, onclick: f });
      const side = el("aside", { className: "c-side" }, sum, grid, b("Back to the question", "shut", () => side.classList.remove("open")), b("Submit the test", "sub", () => { const done = st.a.filter(Boolean).length; if (confirm(`You have answered ${done} of ${N}. Submit now?`)) finish(); }));
      body.append(el("h2"), el("p"), el("div", { className: "c-opts", role: "radiogroup", ariaLabel: "Options" }, ...opts));
      app.append(el("div", { className: "c-top" }, el("span", {}, el("b", { textContent: T.n }), T.i ? " · " + T.i : ""), el("span", { role: "timer" }, "Time left ", time)), tabs, el("div", { className: "c-main" }, el("section", {}, body, el("div", { className: "c-acts" }, b("Save & Next", "save", () => put(0)), b("Mark for Review & Next", "mark", () => put(1)), b("Clear", "", () => { pick = 0; st.a[st.q] = 0; st.m[st.q] = 0; save(); draw(); }), b("Back", "", () => go(st.q - 1)), b("All questions", "pal", () => side.classList.toggle("open")))), side));
      const tick = () => { const s = Math.max(0, Math.round((st.end - Date.now()) / 1000)), z = (x) => String(x).padStart(2, "0"); time.textContent = `${z(Math.floor(s / 3600))}:${z(Math.floor(s / 60) % 60)}:${z(s % 60)}`; if (!s) finish(); };
      go(st.q); clock = setInterval(tick, 500); tick();
    }
    function finish() { clearInterval(clock); st.done = 1; save(); result(); }
    function result() {
      const r = mark(T, st.a), f = (x) => String(Math.round(x * 100) / 100).replace("-", "−"); app.replaceChildren();
      const tr = (t, ...c) => el("tr", {}, ...c.map((x) => el(t, { textContent: x }))), text = `${T.n}${T.i ? ", " + T.i : ""}\n${st.name || "Student"}: ${f(r.marks)} out of ${f(r.max)}\n` + r.subs.map((s) => `${s.name}: ${f(s.marks)} (${s.right} right, ${s.wrong} wrong, ${s.left} left)`).join("\n") + (r.wrong.length ? "\nWrong: " + r.wrong.join(", ") : "");
      app.append(el("div", { className: "c-card" }, el("small", { textContent: T.n }), el("h2", { textContent: `${f(r.marks)} out of ${f(r.max)}` }), el("table", {}, el("thead", {}, tr("th", "Subject", "Marks", "Right", "Wrong", "Left")), el("tbody", {}, ...r.subs.map((s) => tr("td", s.name, f(s.marks), s.right, s.wrong, s.left)))),
        ...(r.wrong.length ? [el("p", {}, el("b", { textContent: "Look at these again: " }), r.wrong.join(", "))] : []), ...(T.demo ? [] : [el("a", { className: "btn", target: "_blank", rel: "noopener", href: "https://wa.me/?text=" + encodeURIComponent(text), textContent: "Send my result on WhatsApp" })]),
        el("p", { className: "c-made" }, "Made with the free test screen from ", el("a", { href: "/", textContent: "Chayan" }), "."), el("button", { className: "c-plain", textContent: T.demo ? "Make a test for my students" : "Close", onclick: home })));
    }
  }
  addEventListener("hashchange", open); open();
})();
