/* The free tools: rank list and answer-matching check. Everything runs in the browser; nothing is sent anywhere. */
(function (root) {
  const norm = (c) => { c = String(c).trim().toUpperCase(); return /^[1-4]$/.test(c) ? "ABCD"[c - 1] : /^[A-E]$/.test(c) ? c : c === "*" ? "*" : ""; };
  const cells = (s) => (/\t/.test(s) ? s.split("\t") : /[,;]/.test(s) ? s.split(/[,;]/) : [s]).map((x) => x.trim());
  const key = (t) => { const s = t.trim(); return (/[\t,;\n]/.test(s) ? s.split(/[\t,;\n]/) : s.replace(/\s+/g, "").split("")).map(norm); };
  /* One student a line: name, (roll), then the answers as one word or one per cell */
  function rows(text, n) {
    const ok = [], bad = [];
    text.split(/\r?\n/).forEach((line, i) => {
      if (!line.trim()) return;
      let c = cells(line), name = c.shift(), roll = "";
      if (!c.length) { const m = line.trim().match(/^(.*\S)\s+(\S+)$/); if (m) { name = m[1]; c = [m[2]]; } }
      if (c.length === 2 && c[1].length > 1 || c.length === n + 1 && n > 1) roll = c.shift();
      const a = (c.length === 1 && n > 1 ? c[0].split("") : c).map(norm);
      while (a.length > n && a[a.length - 1] === "") a.pop();
      if (!name || a.length > n || !a.some(Boolean)) { bad.push(i + 1); return; }
      while (a.length < n) a.push("");
      ok.push({ name, roll, a });
    });
    return { ok, bad };
  }
  /* "Biology 91-180, Chemistry 46-90": the order written is the order used to break ties */
  function sections(t, n) {
    return t.split(/[,\n]/).map((s) => s.trim()).filter(Boolean).map((s) => {
      const m = s.match(/^(.+?)\s+(\d+)\s*(?:-|–|to)\s*(\d+)$/i);
      if (!m || +m[2] < 1 || +m[3] > n || +m[2] > +m[3]) throw new Error("Check this section: \u201c" + s + "\u201d. Write it like Biology 91-180, within 1 to " + n + ".");
      return { name: m[1], from: +m[2] - 1, to: +m[3] };
    });
  }
  function rank(list, k, secs, right, wrong) {
    const score = (a, f, t) => { let m = 0, r = 0, w = 0; for (let q = f; q < t; q++) { if (k[q] === "*") m += right; else if (a[q] && a[q] === k[q]) { m += right; r++; } else if (a[q]) { m -= wrong; w++; } } return { m, r, w }; };
    const out = list.map((s) => { const t = score(s.a, 0, k.length); return { ...s, total: t.m, right: t.r, wrong: t.w, ratio: t.r ? t.w / t.r : t.w ? Infinity : 0, sec: secs.map((x) => score(s.a, x.from, x.to).m) }; });
    const cmp = (a, b) => { if (a.total !== b.total) return b.total - a.total; for (let i = 0; i < secs.length; i++) if (a.sec[i] !== b.sec[i]) return b.sec[i] - a.sec[i]; return a.ratio === b.ratio ? 0 : a.ratio - b.ratio; };
    out.sort(cmp);
    out.forEach((s, i) => { s.rank = i && cmp(out[i - 1], s) === 0 ? out[i - 1].rank : i + 1; s.pct = 100 * out.filter((x) => x.total <= s.total).length / out.length; });
    return out;
  }
  /* Harpp-Hogan: the same wrong answer, divided by the answers that differ */
  function pairs(list, k) {
    const out = [];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const same = []; let diff = 0; const a = list[i].a, b = list[j].a;
      for (let q = 0; q < k.length; q++) { if (k[q] === "*") continue; if (a[q] !== b[q]) diff++; else if (a[q] && a[q] !== k[q]) same.push(q + 1); }
      const hh = same.length / Math.max(diff, 1);
      if (same.length >= 6 && hh >= 1) out.push({ x: list[i].name, y: list[j].name, same, diff, hh });
    }
    return out.sort((p, q) => q.hh - p.hh);
  }
  const average = (list, k) => 100 * list.reduce((t, s) => t + s.a.filter((x, q) => k[q] !== "*" && x && x === k[q]).length, 0) / (list.length * Math.max(1, k.filter((x) => x !== "*").length));
  const csv = (r) => r.map((l) => l.map((c) => { c = String(c); if (/^[=+@\t\r]|^-(?!\d)/.test(c)) c = "'" + c; return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(",")).join("\r\n");
  const T = { key, rows, sections, rank, pairs, average, csv };
  if (typeof module !== "undefined") { module.exports = T; return; }

  const $ = (s) => document.querySelector(s), box = $("[data-tool]");
  if (!box) return;
  const kind = box.dataset.tool, out = $("[data-out]"), say = $("[data-say]");
  const el = (t, x) => { const e = document.createElement(t); if (x !== undefined) e.textContent = x; return e; };
  const table = (head, body) => { const w = el("div"), t = el("table"), h = el("tr"), b = el("tbody"), th = el("thead"); w.className = "guide__table tool__table"; w.tabIndex = 0; w.setAttribute("role", "region"); w.setAttribute("aria-label", "Result"); head.forEach((x) => h.append(el("th", x))); th.append(h); body.forEach((r) => { const l = el("tr"); r.forEach((x, i) => { const d = el("td", x); d.dataset.label = head[i]; l.append(d); }); b.append(l); }); t.append(th, b); w.append(t); return w; };
  const num = (v, d) => { const x = parseFloat(v); return Number.isFinite(x) ? Math.abs(x) : d; };
  function run() {
    out.replaceChildren();
    try {
      const k = key($("#t-key").value);
      if (k.length < 2) throw new Error("Paste the answer key first.");
      const hole = k.indexOf(""); if (hole > -1) throw new Error("The key has something unreadable at question " + (hole + 1) + ". Use A to D, 1 to 4, or * for a dropped question.");
      const { ok, bad } = rows($("#t-rows").value, k.length);
      if (ok.length < 2) throw new Error("Paste at least two students, one on each line.");
      const skip = bad.length ? " Skipped line " + bad.slice(0, 8).join(", ") + ": no answers found, or more answers than the key has." : "";
      if (kind === "rank") {
        const secs = sections($("#t-secs").value, k.length), r = rank(ok, k, secs, num($("#t-right").value, 4), num($("#t-wrong").value, 1));
        const head = ["Rank", "Student", "Roll", "Marks", ...secs.map((s) => s.name), "Right", "Wrong", "Percentile"], body = r.map((s) => [s.rank, s.name, s.roll, s.total, ...s.sec, s.right, s.wrong, s.pct.toFixed(2)]);
        say.textContent = ok.length + " students, " + k.length + " questions." + skip;
        const b = el("button", "Download for Excel (CSV)"); b.type = "button"; b.className = "btn btn--line-ink";
        b.onclick = () => { const a = el("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + csv([head, ...body])], { type: "text/csv;charset=utf-8" })); a.download = "rank-list.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
        out.append(table(head, body), b);
      } else {
        const p = pairs(ok, k), avg = average(ok, k), warn = [];
        if (k.length < 30) warn.push("This test has fewer than 30 questions, so the check is unreliable.");
        if (avg >= 80) warn.push("The class average is " + avg.toFixed(0) + "%. Above 80% there are too few wrong answers to compare.");
        say.textContent = ok.length + " students, " + (ok.length * (ok.length - 1) / 2).toLocaleString("en-IN") + " pairs compared." + skip + (warn.length ? " " + warn.join(" ") : "");
        if (p.length) out.append(table(["Look closer at", "Same wrong answers", "Answers that differ", "Index", "Questions"], p.slice(0, 100).map((x) => [x.x + " and " + x.y, x.same.length, x.diff, x.hh.toFixed(2), x.same.join(", ")])));
        else out.append(el("p", "No pair crossed the line. That does not prove nobody copied: it only means no two papers share an unusual number of the same mistakes."));
      }
    } catch (e) { say.textContent = e.message; }
  }
  box.addEventListener("submit", (e) => { e.preventDefault(); run(); });
  $("[data-sample]").addEventListener("click", () => {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, n = kind === "rank" ? 180 : 60, L = "ABCD";
    const k = Array.from({ length: n }, () => L[Math.floor(rnd() * 4)]), names = ["Aarav Mehta", "Ananya Iyer", "Arjun Nair", "Diya Kulkarni", "Ishaan Verma", "Kavya Reddy", "Meera Joshi", "Nikhil Rao", "Rohan Bhatia", "Saanvi Gupta"];
    const paper = names.map((x, i) => k.map((c) => rnd() < 0.42 + i * 0.03 ? c : rnd() < 0.12 ? "-" : L[Math.floor(rnd() * 4)]));
    if (kind === "pairs") paper[8] = paper[3].map((c) => rnd() < 0.93 ? c : L[Math.floor(rnd() * 4)]);
    $("#t-key").value = k.join(""); $("#t-rows").value = names.map((x, i) => x + ", " + (1001 + i) + ", " + paper[i].join("")).join("\n"); run();
  });
})(this);
