// Shared engine for scroll walkthroughs.
// - Tracks which .step is active and how far through it the reader is, and
//   fires "stepchange" and "stepprogress" events on document.
(function () {
  var steps = Array.prototype.slice.call(document.querySelectorAll(".step"));
  if (!steps.length) return;
  var active = -1, band = document.getElementById("walkthrough");
  function plain() { return document.documentElement.getAttribute("data-fx") === "off"; } // the plain version: text and pictures, nothing to track

  // For a step whose text box sticks in place, the scroll range (page y) over which the box is settled:
  // progress runs 0 to 1 across it, so a step's animation starts only once its text is fully in place.
  function boxRange(s) {
    var b = s.querySelector(".box");
    if (!b) return null;
    var cs = getComputedStyle(b);
    if (cs.position !== "sticky") return null;
    var ss = getComputedStyle(s), padT = parseFloat(ss.paddingTop) || 0, padB = parseFloat(ss.paddingBottom) || 0;
    var vh = window.innerHeight, bh = b.offsetHeight;
    var stuck = cs.top !== "auto" ? parseFloat(cs.top) : vh - (parseFloat(cs.bottom) || 0) - bh;
    var span = s.offsetHeight - padT - padB - bh;
    if (span < 40) return null;
    var y0 = s.getBoundingClientRect().top + window.scrollY + padT - stuck;
    return { y0: y0, y1: y0 + span };
  }
  function progressOf(s) {
    var R = boxRange(s), vh = window.innerHeight;
    if (R) return Math.min(1, Math.max(0, (window.scrollY - R.y0) / (R.y1 - R.y0)));
    var r = s.getBoundingClientRect();
    return Math.min(1, Math.max(0, (vh * 0.55 - r.top) / Math.max(1, r.height - vh * 0.5)));
  }
  function measure() {
    if (plain()) return;
    var vh = window.innerHeight, mid = vh * 0.55, best = 0;
    steps.forEach(function (s, i) {
      var r = s.getBoundingClientRect();
      if (r.top <= mid) best = i;
    });
    var next = steps[best + 1] && boxRange(steps[best + 1]); // on phones the text sits at the bottom: once it has settled, that's the step
    if (next && window.scrollY >= next.y0 - 1) best++;
    var p = progressOf(steps[best]);
    if (best !== active) {
      if (active >= 0) steps[active].classList.remove("active");
      active = best;
      steps[active].classList.add("active");
      document.dispatchEvent(new CustomEvent("stepchange", { detail: { index: active, scene: steps[active].dataset.scene, progress: p } }));
    }
    document.dispatchEvent(new CustomEvent("stepprogress", { detail: { index: active, scene: steps[active].dataset.scene, progress: p } }));
  }
  // Where the page has to be for a step to be on screen: its text just settled, or in the plain version its number under the header.
  function stepTop(s) {
    var R = plain() ? null : boxRange(s), st = document.querySelector(".stage"), cs = st && getComputedStyle(st);
    if (!R) return s.getBoundingClientRect().top + window.scrollY - 84;
    // the first step's text can settle before its drawing does: wait for both
    var pinned = cs && cs.position === "sticky" ? st.parentNode.getBoundingClientRect().top + window.scrollY - (parseFloat(cs.top) || 0) : 0;
    return Math.min(Math.max(R.y0, pinned), R.y1 - 4) + 2;
  }
  // Switching between the two versions keeps the reader's place: site.js calls this just before the switch,
  // and calls what it returns just after.
  window.keepPlace = function () {
    if (!band) return null;
    var r = band.getBoundingClientRect(), vh = window.innerHeight, i = 0, gap = r.bottom;
    if (r.top > vh * 0.6) return null; // still above it
    if (r.bottom > vh * 0.3) steps.forEach(function (s, k) { if (s.getBoundingClientRect().top <= vh * 0.5) i = k; });
    else i = -1; // already below it
    return function () {
      var y;
      if (i < 0) y = window.scrollY + band.getBoundingClientRect().bottom - gap;
      else y = stepTop(steps[i]);
      window.scrollTo({ top: y, behavior: "instant" });
    };
  };
  // A link to projects/<name>/#step-6 opens at step 6. Fonts and pictures can still move things while the page loads,
  // so it stays on the step until the page has settled or the reader does anything.
  var goal = -1, until = 0, timer = 0;
  function letGo() { goal = -1; clearInterval(timer); }
  function land() {
    if (goal < 0) return;
    if (document.readyState !== "complete") until = performance.now() + 1500;
    else if (performance.now() > until) return letGo();
    var y = Math.round(stepTop(steps[goal]));
    if (Math.abs(y - window.scrollY) > 1) window.scrollTo({ top: y, behavior: "instant" });
  }
  function fromHash() {
    var m = /^#step-(\d+)$/.exec(location.hash);
    letGo();
    if (!m || !steps[m[1] - 1]) return;
    goal = m[1] - 1; until = performance.now() + 1500; timer = setInterval(land, 80);
    document.dispatchEvent(new CustomEvent("stepjump")); land();
  }
  ["wheel", "touchstart", "pointerdown", "keydown"].forEach(function (t) { window.addEventListener(t, letGo, { passive: true }); });
  document.addEventListener("fxchange", letGo);
  window.addEventListener("hashchange", fromHash);
  var nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
  if (!nav || nav.type === "navigate" || nav.type === "prerender") fromHash(); // on a reload or Back, the browser returns to where the reader was

  document.addEventListener("fxchange", function () { if (!plain()) { window.dispatchEvent(new Event("resize")); active = -1; } });
  window.addEventListener("scroll", measure, { passive: true });
  window.addEventListener("resize", measure);
  window.addEventListener("load", measure);
  setTimeout(measure, 50);
})();
