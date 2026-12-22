/**
 * bisa.dev's few behaviours (website/README.md). Every page reads whole
 * without them; they add what a script can: the tour's rail, shown once the
 * reader is past the opening and following them, the opening's slideshow, the reading line,
 * a reading page's contents marking the section being read, the scenarios' filter and its counts,
 * the small screen's menu closing as a menu should, Moonrice waking near its
 * step, and links that open a page's own file when the site is read straight from the disk. The
 * rules live in railModel.mjs, with no DOM in them; `build.mjs` bundles the
 * two into `website/assets/site.js`, one plain script that also runs from a
 * `file:` address.
 */
import { chipStates, counterWords, currentStep, nextSlide, previousSlide, progress, rowStart, shownWords, slideAt } from "./railModel.mjs";

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

/** The line a section's top has to pass to be the one being read: two fifths of the way down the window. */
const readingLine = () => window.innerHeight * 0.4;

/** Paint now, and again while the page scrolls or the window changes — once a frame at most. */
function everyFrame(paint) {
  let queued = false;
  const ask = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      paint();
    });
  };
  window.addEventListener("scroll", ask, { passive: true });
  window.addEventListener("resize", ask, { passive: true });
  paint();
}

/** The rail and the reading line. */
function followTheRun() {
  const line = document.querySelector(".reading span");
  const sections = [...document.querySelectorAll("[data-step]")];
  const rail = document.querySelector(".rail");
  const chips = [...document.querySelectorAll(".rail [data-rail]")];
  const counter = document.querySelector(".rail-counter");
  everyFrame(() => {
    const doc = document.documentElement;
    line?.style.setProperty("--progress", String(progress(doc.scrollTop, doc.scrollHeight, window.innerHeight)));
    if (!chips.length) return;
    const tops = sections.map((s) => s.getBoundingClientRect().top);
    const at = currentStep(tops, readingLine());
    // Two stops that share a row are read together; the first of them is where the reading is.
    const from = rowStart(tops, at);
    // The opening presents the platform; the rail comes in with the tour.
    rail?.classList.toggle("is-shown", at >= 0);
    const states = chipStates(chips.length, at, from);
    chips.forEach((chip, i) => {
      chip.dataset.state = states[i];
      if (i === from) chip.setAttribute("aria-current", "step");
      else chip.removeAttribute("aria-current");
    });
    if (counter) counter.textContent = counterWords(at, chips.length, from);
  });
}

/** A reading page's contents mark the section being read. */
function followTheContents() {
  const links = [...document.querySelectorAll(".toc a")];
  if (!links.length) return;
  const sections = links.map((a) => document.getElementById(a.getAttribute("href").slice(1)));
  everyFrame(() => {
    const at = currentStep(sections.map((s) => (s ? s.getBoundingClientRect().top : NaN)), readingLine());
    links.forEach((a, i) => {
      if (i === at) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
  });
}

/** The small screen's menu closes on Escape, on a click outside it, and once the window is wide enough to show the site's nav. */
function closeTheMenu() {
  const menu = document.querySelector("details.menu");
  if (!menu) return;
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !menu.open) return;
    menu.open = false;
    menu.querySelector("summary").focus();
  });
  document.addEventListener("click", (e) => {
    if (menu.open && !menu.contains(e.target)) menu.open = false;
  });
  window.matchMedia("(min-width: 821px)").addEventListener("change", (e) => {
    if (e.matches) menu.open = false;
  });
}

/**
 * The hundred scenarios, shown by what they need: a group with no match steps aside, one with a
 * match opens and counts its matches, and one line says how many of the hundred show.
 */
function filterAsks() {
  const asks = document.querySelector(".asks");
  const bar = asks?.querySelector(".asks-filter");
  if (!bar) return;
  const said = asks.querySelector(".asks-shown");
  const groups = [...asks.querySelectorAll(".ask-group")];
  const total = asks.querySelectorAll(".ask").length;
  bar.hidden = false;
  bar.addEventListener("click", (e) => {
    const button = e.target.closest("button[data-filter]");
    if (!button) return;
    const filter = button.dataset.filter;
    asks.dataset.filter = filter;
    for (const b of bar.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b === button));
    let shown = 0;
    for (const group of groups) {
      const all = group.querySelectorAll(".ask").length;
      const n = filter === "all" ? all : group.querySelectorAll(`.ask.t-${filter}`).length;
      shown += n;
      group.hidden = n === 0;
      if (filter !== "all" && n > 0) group.open = true;
      group.querySelector(".count").textContent = shownWords(n, all);
    }
    said.textContent = `${shownWords(shown, total)} scenarios shown`;
    said.hidden = false;
  });
}

/** A table wider than its box scrolls sideways, and only then is the box a stop for the Tab key. */
function tendTheTables() {
  const wraps = [...document.querySelectorAll(".table-wrap")];
  if (!wraps.length) return;
  const tend = () => {
    for (const wrap of wraps) {
      if (wrap.scrollWidth > wrap.clientWidth) wrap.tabIndex = 0;
      else wrap.removeAttribute("tabindex");
    }
  };
  window.addEventListener("resize", tend, { passive: true });
  tend();
}

/** Moonrice's sheet is fetched only when its step comes near. */
function wakeThePet() {
  const pets = document.querySelectorAll(".pet");
  if (!pets.length) return;
  const near = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add("is-awake");
        near.unobserve(e.target);
      }
    },
    { rootMargin: "300px" },
  );
  for (const pet of pets) near.observe(pet);
}

/**
 * Read straight from the disk, a link to a folder (`features/`) would open
 * the folder: it is pointed at the folder's page instead. A served site keeps
 * its clean addresses.
 */
function linksOnDisk() {
  if (location.protocol !== "file:") return;
  for (const a of document.querySelectorAll("a[href]")) {
    const href = a.getAttribute("href");
    if (/^(https?:|mailto:|#)/.test(href)) continue;
    const [path, hash] = href.split("#");
    if (path === "" || !path.endsWith("/")) continue;
    a.setAttribute("href", `${path}index.html${hash === undefined ? "" : `#${hash}`}`);
  }
}

/**
 * The opening's slideshow: it moves on to the next screen by itself every few seconds, round and
 * round — unless motion is reduced or the page is hidden, and never while the pointer rests on it,
 * something inside it holds the focus, or it is scrolled out of sight. Two arrows, shown while the
 * pointer is over it (and always where there is no pointer to hover), go back and on; the first press
 * of one, or the first swipe, hands the slideshow to the visitor for good. Without this it is a strip
 * of screens to swipe.
 */
function playSlides() {
  const box = document.querySelector("[data-slides]");
  const track = box?.querySelector(".slides-track");
  const count = track ? track.children.length : 0;
  if (count < 2) return;
  let at = 0;
  let last = Date.now();
  let hovered = false;
  let seen = true;
  let stopped = false;
  const stop = () => {
    stopped = true;
  };
  const go = (i) => {
    at = i;
    last = Date.now();
    track.scrollTo({ left: i * track.clientWidth, behavior: reduced.matches ? "auto" : "smooth" });
  };
  for (const [label, side, glyph, to] of [
    ["Previous screen", "prev", "←", () => previousSlide(at, count)],
    ["Next screen", "next", "→", () => nextSlide(at, count)],
  ]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `slides-arrow ${side}`;
    button.setAttribute("aria-label", label);
    button.textContent = glyph;
    button.addEventListener("click", () => {
      stop();
      go(to());
    });
    box.append(button);
  }
  box.addEventListener("mouseenter", () => {
    hovered = true;
  });
  box.addEventListener("mouseleave", () => {
    hovered = false;
    last = Date.now();
  });
  // A swipe: a touch or a pen on the strip, a sideways scroll of a trackpad, or the arrow keys on it.
  track.addEventListener("pointerdown", (e) => e.pointerType !== "mouse" && stop(), { passive: true });
  track.addEventListener("wheel", (e) => Math.abs(e.deltaX) > Math.abs(e.deltaY) && stop(), { passive: true });
  track.addEventListener("keydown", (e) => /^Arrow(Left|Right)$/.test(e.key) && stop());
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
  }).observe(box);
  let pending = false;
  track.addEventListener(
    "scroll",
    () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        at = slideAt(track.scrollLeft, track.clientWidth, count);
      });
    },
    { passive: true },
  );
  setInterval(() => {
    if (stopped || hovered || !seen || box.matches(":focus-within") || reduced.matches || document.hidden || Date.now() - last < 5500) return;
    go(nextSlide(at, count));
  }, 6000);
}

linksOnDisk();
playSlides();
followTheRun();
followTheContents();
tendTheTables();
closeTheMenu();
filterAsks();
wakeThePet();
