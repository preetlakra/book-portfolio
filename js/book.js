(() => {
  const $ = (id) => document.getElementById(id);
  const book = $("book"), sheet = $("sheet"), slotL = $("slotLeft"), slotR = $("slotRight");
  const front = sheet.querySelector(".face-front"), back = sheet.querySelector(".face-back");
  const store = $("pages"), tabs = $("tabs"), scrub = $("scrub");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = matchMedia("(max-width: 760px), (max-width: 1100px) and (orientation: portrait)");

  const pages = [...store.children];
  const last = pages.length - 1;

  // Wrap each page's content so it can scroll inside the paper, and number it.
  pages.forEach((page, i) => {
    const body = document.createElement("div");
    body.className = "body";
    body.append(...[...page.childNodes].filter((n) => !(n.classList && n.classList.contains("ribbon"))));
    page.prepend(body);
    if (i > 0 && i < last) page.insertAdjacentHTML("beforeend", `<span class="folio">${i}</span>`);
  });
  document.querySelectorAll(".toc [data-go]").forEach((b) => (b.dataset.folio = b.dataset.go));

  let single = narrow.matches;
  let current = 0;   // index of the current view
  let anim = null;   // the turn in progress: { from, to, p }

  // A "view" is what's visible at rest: [left, right] on wide screens, one page on narrow ones.
  const views = () => {
    if (single) return pages.map((_, i) => [null, i]);
    const v = [[null, 0]];
    for (let i = 1; i < last; i += 2) v.push([i, i + 1]);
    v.push([last, null]);
    return v;
  };
  const viewOf = (page) => views().findIndex((v) => v.includes(page));
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

  function place(container, index) {
    const page = index === null || index === undefined ? null : pages[index];
    if (container.firstChild === page) return;
    while (container.firstChild) store.append(container.firstChild);
    if (page) container.append(page);
  }

  // How far the closed book shifts so a lone cover sits in the middle.
  const shift = ([l, r]) => (single ? 0 : l === null ? -25 : r === null ? 25 : 0);

  function showStacks(left, right) {
    book.querySelector(".stack-left").style.opacity = left ? 1 : 0;
    book.querySelector(".stack-right").style.opacity = right ? 1 : 0;
  }

  function rest() {
    const v = views()[current];
    sheet.hidden = true;
    place(front, null);
    place(back, null);
    place(slotL, v[0]);
    place(slotR, v[1]);
    book.style.transform = `translateX(${shift(v)}%)`;
    showStacks(!single && v[0] !== null, v[1] !== null);
    update(current);
  }

  // Draw the turn between view a and view a+1 at p (0 = showing a, 1 = showing a+1).
  function draw(a, p) {
    const v = views(), from = v[a], to = v[a + 1];
    if (single) {
      place(slotR, to[1]);
      place(front, from[1]);
      place(back, null);
    } else {
      place(slotL, from[0]);
      place(slotR, to[1]);
      place(front, from[1]);
      place(back, to[0]);
    }
    sheet.hidden = false;
    front.style.visibility = p < 0.5 ? "visible" : "hidden";
    back.style.visibility = p < 0.5 ? "hidden" : "visible";
    sheet.style.transform = `rotateY(${-180 * p}deg)`;
    sheet.style.opacity = single && p > 0.5 ? 2 - 2 * p : 1;
    const shade = Math.sin(p * Math.PI) * 0.8;
    front.style.setProperty("--shade", shade);
    back.style.setProperty("--shade", shade);
    book.style.transform = `translateX(${shift(from) + (shift(to) - shift(from)) * p}%)`;
    showStacks(!single && (from[0] !== null || p > 0.98), to[1] !== null || p < 0.02);
  }

  function animate(from, to, p, target, ms = 700) {
    const a = Math.min(from, to);
    const start = performance.now(), origin = p;
    const duration = reduced.matches ? 0 : ms * Math.max(0.3, Math.abs(target - origin));
    anim = { from, to };
    const step = (now) => {
      const t = duration ? clamp((now - start) / duration, 0, 1) : 1;
      const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      draw(a, origin + (target - origin) * eased);
      if (t < 1) return requestAnimationFrame(step);
      current = target === 1 ? a + 1 : a;
      anim = null;
      rest();
    };
    requestAnimationFrame(step);
  }

  function go(target) {
    target = clamp(target, 0, views().length - 1);
    if (anim || drag || target === current) return;
    // Long jumps turn a single sheet, from the neighbour of the destination.
    if (Math.abs(target - current) > 1) {
      current = target > current ? target - 1 : target + 1;
      rest();
    }
    const forward = target > current;
    update(target);
    animate(current, target, forward ? 0 : 1, forward ? 1 : 0);
  }

  function update(view) {
    const v = views()[view];
    const shown = v.filter((i) => i !== null);
    $("prev").disabled = view === 0;
    $("next").disabled = view === views().length - 1;
    scrub.max = views().length - 1;
    scrub.value = view;
    $("status").textContent = shown.map((i) => pages[i].dataset.label).join(" / ");
    tabs.hidden = !single && v[1] === null; // nothing to hang from beside the closed back cover
    let active = null;
    [...tabs.children].forEach((t) => {
      t.removeAttribute("aria-current");
      if (+t.dataset.page <= Math.max(...shown)) active = t;
    });
    if (active && view < views().length - 1) active.setAttribute("aria-current", "true");
    history.replaceState(null, "", view ? `#page-${shown[0]}` : location.pathname + location.search);
  }

  pages.forEach((page, i) => {
    if (!page.dataset.tab) return;
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = page.dataset.tab;
    b.dataset.page = i;
    b.addEventListener("click", () => go(viewOf(i)));
    tabs.append(b);
  });

  /* ---------- dragging and edge clicks ---------- */
  let drag = null;
  const interactive = "button, a, summary";

  book.addEventListener("pointerdown", (e) => {
    if (anim || e.button !== 0 || e.target.closest("input, .tabs")) return;
    const slot = e.target.closest(".slot");
    if (!slot) return;
    const rect = slot.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    drag = { control: !!e.target.closest(interactive), id: e.pointerId, x: e.clientX, y: e.clientY, width: rect.width, rel: x,
             left: slot === slotL, dir: 0, p: 0, t: e.timeStamp, v: 0, lastX: e.clientX };
  });

  addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.dir) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
      const dir = dx < 0 ? 1 : -1;
      if (!views()[current + dir]) return;
      drag.dir = dir;
    }
    const travel = clamp((-dx * drag.dir) / (drag.width * (single ? 0.9 : 1.6)), 0, 1);
    drag.p = drag.dir === 1 ? travel : 1 - travel;
    drag.v = (e.clientX - drag.lastX) / Math.max(1, e.timeStamp - drag.t);
    drag.lastX = e.clientX;
    drag.t = e.timeStamp;
    draw(drag.dir === 1 ? current : current - 1, drag.p);
  });

  function release(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (!d.dir) {
      const moved = Math.hypot(e.clientX - d.x, e.clientY - d.y);
      if (e.type !== "pointerup" || moved > 8 || d.control) return; // taps on buttons are theirs
      // A click near the outer edge turns the page; the closed covers open from anywhere.
      const [l, r] = views()[current];
      const closed = !single && (l === null || r === null);
      if (closed) go(current + (l === null ? 1 : -1));
      else if (single) { if (d.rel > 0.8) go(current + 1); else if (d.rel < 0.2) go(current - 1); }
      else if (d.left && d.rel < 0.2) go(current - 1);
      else if (!d.left && d.rel > 0.8) go(current + 1);
      return;
    }
    // A swipe that began on a button or link turns the page without also pressing it.
    const swallow = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
    addEventListener("click", swallow, true);
    setTimeout(() => removeEventListener("click", swallow, true), 0);
    const travel = d.dir === 1 ? d.p : 1 - d.p;
    const flicked = -d.v * d.dir > 0.4;
    const commit = e.type === "pointerup" && (travel > 0.35 || flicked);
    const end = commit ? (d.dir === 1 ? 1 : 0) : (d.dir === 1 ? 0 : 1);
    animate(current, current + d.dir, d.p, end);
  }
  addEventListener("pointerup", release);
  addEventListener("pointercancel", release);

  /* ---------- controls ---------- */
  $("prev").addEventListener("click", () => go(current - 1));
  $("next").addEventListener("click", () => go(current + 1));
  scrub.addEventListener("input", () => go(+scrub.value));
  scrub.addEventListener("change", () => (scrub.value = anim ? anim.to : current));

  addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.matches("input")) return;
    const moves = { ArrowRight: current + 1, PageDown: current + 1, ArrowLeft: current - 1,
                    PageUp: current - 1, Home: 0, End: views().length - 1 };
    if (!(e.key in moves)) return;
    e.preventDefault();
    go(moves[e.key]);
  });

  /* ---------- things inside the pages ---------- */
  document.addEventListener("click", async (e) => {
    const goTo = e.target.closest("[data-go]");
    if (goTo) return go(viewOf(+goTo.dataset.go));

    if (e.target.closest("[data-placeholder]")) return e.preventDefault();

    const copy = e.target.closest("[data-copy]");
    if (copy) {
      try {
        await navigator.clipboard.writeText(copy.dataset.copy);
        copy.textContent = "Email copied";
      } catch {
        copy.textContent = "Select the address above";
      }
      setTimeout(() => (copy.textContent = "Copy email"), 2000);
      return;
    }

    const skill = e.target.closest(".skills button");
    if (skill) {
      const on = skill.getAttribute("aria-pressed") !== "true";
      skill.parentElement.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", "false"));
      skill.setAttribute("aria-pressed", on);
      const names = !on ? [] : pages
        .filter((p) => p.classList.contains("project"))
        .filter((p) => [...p.querySelectorAll(".tags li")].some((t) => t.textContent === skill.textContent))
        .map((p) => p.querySelector("h2").textContent);
      const used = skill.closest(".page").querySelector(".used");
      used.textContent = "";
      used.append(
        ...names.map((n) => Object.assign(document.createElement("li"), { textContent: n }))
      );
    }
  });

  const onResize = () => {
    const page = views()[current].find((i) => i !== null);
    single = narrow.matches;
    book.classList.toggle("single", single);
    current = viewOf(page);
    if (!anim) rest();
  };
  if (narrow.addEventListener) narrow.addEventListener("change", onResize);
  else narrow.addListener(onResize); // Safari before 14

  book.classList.toggle("single", single);
  const hash = location.hash.match(/^#page-(\d+)$/);
  if (hash) current = Math.max(0, viewOf(+hash[1]));
  rest();
})();
