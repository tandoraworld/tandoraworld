(() => {
  const ORD = ["Cantrip", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"];
  const $ = (id) => document.getElementById(id);
  const book = $("book"), leftEl = $("page-left"), rightEl = $("page-right");
  const fClass = $("f-class"), fLevel = $("f-level"), fSearch = $("f-search");
  const mobile = window.matchMedia("(max-width: 860px)");

  let all = [], list = [], pages = [], pos = 0, busy = false;

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const inline = (s) => esc(s).replace(/\*\*\*(.+?)\*\*\*/g, "<strong>$1</strong>").replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/_(.+?)_/g, "<em>$1</em>");
  const levelLine = (s) => s.level === 0 ? `${s.school} cantrip` : `${ORD[s.level]}-level ${s.school.toLowerCase()}${s.ritual ? " (ritual)" : ""}`;

  function paragraphs(lines) {
    const out = []; let table = [];
    const flush = () => {
      if (!table.length) return;
      const rows = table.filter((r) => !/^\|\s*-/.test(r)).map((r) => r.replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
      out.push(`<table>${rows.map((r, i) => `<tr>${r.map((c) => i ? `<td>${inline(c)}</td>` : `<th>${inline(c)}</th>`).join("")}</tr>`).join("")}</table>`);
      table = [];
    };
    for (const line of lines.flatMap((l) => l.split("\n"))) {
      if (line.trim().startsWith("|")) { table.push(line.trim()); continue; }
      flush();
      if (line.trim().startsWith("- ")) out.push(`<p class="sb-bullet">${inline(line.trim().slice(2))}</p>`);
      else if (line.trim()) out.push(`<p>${inline(line)}</p>`);
    }
    flush();
    return out.join("");
  }

  function spellPage(s, n) {
    const body = s.srd
      ? paragraphs(s.desc) + (s.higher.length ? `<p class="sb-higher"><strong>At Higher Levels.</strong> ${inline(s.higher.join(" "))}</p>` : "")
      : `<p class="sb-elsewhere">The full text of this spell is in ${s.source.startsWith("Player") ? "the " : ""}<em>${esc(s.source)}</em>. Ask your DM or check your book.</p>`;
    return `<article class="sb-spell">
      <h2>${esc(s.name)}</h2>
      <p class="sb-level">${esc(levelLine(s))}</p>
      <dl class="sb-stats">
        <div><dt>Casting Time</dt><dd>${esc(s.cast)}</dd></div>
        <div><dt>Range</dt><dd>${esc(s.range)}</dd></div>
        <div><dt>Components</dt><dd>${esc(s.components)}${s.material ? ` <span class="sb-mat">(${esc(s.material.replace(/\.$/, ""))})</span>` : ""}</dd></div>
        <div><dt>Duration</dt><dd>${esc(s.duration)}</dd></div>
      </dl>
      <div class="sb-body">${body}</div>
      <p class="sb-classes">${s.classes.map(esc).join(" · ")}</p>
    </article><footer class="sb-folio">${n}</footer>`;
  }

  function contentsPage() {
    if (!list.length) return `<h2 class="sb-title">Contents</h2><p class="sb-empty">No spells match. Try clearing a filter.</p>`;
    let html = `<h2 class="sb-title">Contents</h2><div class="sb-toc">`, lvl = -1;
    list.forEach((s, i) => {
      if (s.level !== lvl) { lvl = s.level; html += `<h3>${lvl === 0 ? "Cantrips" : ORD[lvl] + " Level"}</h3>`; }
      html += `<button type="button" data-goto="${i + 2}"><span>${esc(s.name)}</span><span class="sb-dots"></span><span>${i + 3}</span></button>`;
    });
    return html + "</div>";
  }

  function introPage() {
    const who = fClass.value ? `the ${fClass.value}` : "every caster";
    return `<div class="sb-intro">
      <p class="sb-ornament">✦</p>
      <h1>Grimoire of Tandora</h1>
      <p class="sb-sub">Spells of ${esc(who)}${fLevel.value !== "" ? `, ${fLevel.value === "0" ? "cantrips" : ORD[fLevel.value] + " level"}` : ""}</p>
      <p>${list.length} spell${list.length === 1 ? "" : "s"} within. Choose one from the contents, or turn the pages.</p>
      <p class="sb-legal">Spells from the free System Reference Document appear in full. Other spells list their stats and the book that holds them. This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC, available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License.</p>
    </div><footer class="sb-folio">2</footer>`;
  }

  function rebuild() {
    const c = fClass.value, l = fLevel.value, q = fSearch.value.trim().toLowerCase();
    list = all.filter((s) => (!c || s.classes.includes(c)) && (l === "" || s.level === +l) && (!q || s.name.toLowerCase().includes(q)));
    pages = [contentsPage, introPage, ...list.map((s, i) => () => spellPage(s, i + 3))];
    pos = 0;
    paint();
  }

  const render = (i) => (i >= 0 && i < pages.length ? pages[i]() : `<div class="sb-blank"></div>`);
  const step = () => (mobile.matches ? 1 : 2);
  const align = (i) => (mobile.matches ? i : i - (i % 2));

  function paint() {
    book.classList.toggle("is-single", mobile.matches);
    leftEl.innerHTML = render(pos);
    rightEl.innerHTML = mobile.matches ? "" : render(pos + 1);
    updateNav();
  }

  function updateNav() {
    $("prev").disabled = pos <= 0;
    $("next").disabled = pos + step() >= pages.length;
  }

  function turn(target) {
    target = Math.max(0, Math.min(align(target), align(pages.length - 1)));
    if (busy || target === pos) return;
    const forward = target > pos;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { pos = target; paint(); return; }
    busy = true;
    const leaf = document.createElement("div");
    leaf.className = `sb-leaf ${forward ? "sb-leaf--fwd" : "sb-leaf--back"}${mobile.matches ? " sb-leaf--single" : ""}`;
    let finish;
    if (mobile.matches) {
      leaf.innerHTML = `<div class="sb-face sb-face--front sb-page">${forward ? leftEl.innerHTML : render(target)}</div><div class="sb-face sb-face--back sb-page"></div>`;
      if (forward) leftEl.innerHTML = render(target);
      finish = () => { if (!forward) leftEl.innerHTML = render(target); };
    } else if (forward) {
      leaf.innerHTML = `<div class="sb-face sb-face--front sb-page sb-page--right">${rightEl.innerHTML}</div><div class="sb-face sb-face--back sb-page sb-page--left">${render(target)}</div>`;
      rightEl.innerHTML = render(target + 1);
      finish = () => { leftEl.innerHTML = render(target); };
    } else {
      leaf.innerHTML = `<div class="sb-face sb-face--front sb-page sb-page--left">${leftEl.innerHTML}</div><div class="sb-face sb-face--back sb-page sb-page--right">${render(target + 1)}</div>`;
      leftEl.innerHTML = render(target);
      finish = () => { rightEl.innerHTML = render(target + 1); };
    }
    book.appendChild(leaf);
    requestAnimationFrame(() => requestAnimationFrame(() => leaf.classList.add("is-turning")));
    let done = false;
    const end = () => { if (done) return; done = true; finish(); leaf.remove(); pos = target; busy = false; updateNav(); };
    leaf.addEventListener("transitionend", end, { once: true });
    setTimeout(end, 1100);
  }

  $("prev").addEventListener("click", () => turn(pos - step()));
  $("next").addEventListener("click", () => turn(pos + step()));
  book.addEventListener("click", (e) => { const b = e.target.closest("[data-goto]"); if (b) turn(+b.dataset.goto); });
  document.addEventListener("keydown", (e) => {
    if (e.target.matches("input, select")) return;
    if (e.key === "ArrowRight") turn(pos + step());
    if (e.key === "ArrowLeft") turn(pos - step());
  });
  let sx = null;
  book.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; }, { passive: true });
  book.addEventListener("touchend", (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 50) turn(pos + (dx < 0 ? step() : -step()));
  });
  mobile.addEventListener("change", () => { pos = align(pos); paint(); });
  [fClass, fLevel].forEach((el) => el.addEventListener("change", rebuild));
  fSearch.addEventListener("input", rebuild);

  fetch("/tools/spellbook/spells.json").then((r) => r.json()).then((data) => {
    all = data;
    [...new Set(all.flatMap((s) => s.classes))].sort().forEach((c) => fClass.add(new Option(c, c)));
    ORD.forEach((o, i) => fLevel.add(new Option(i ? `${o} level` : "Cantrips", i)));
    const want = new URLSearchParams(location.search).get("class");
    if (want && [...fClass.options].some((o) => o.value === want)) fClass.value = want;
    rebuild();
  });
})();
