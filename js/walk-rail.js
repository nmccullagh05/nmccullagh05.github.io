// Side rail for walkthroughs on project pages: ↑ top of page, a button per step
// (jumps to where that step's text has settled), ↓ bottom of page. The current step is lit.
(function () {
  var rail = document.getElementById("walk-rail"), band = document.getElementById("walkthrough");
  if (!rail || !band) return;
  var steps = Array.prototype.slice.call(band.querySelectorAll(".step")), list = document.getElementById("walk-rail-steps");
  steps.forEach(function (st, i) {
    var num = st.querySelector(".num"), h = st.querySelector("h2 .fx-on") || st.querySelector("h2"), li = document.createElement("li"), bt = document.createElement("button");
    bt.type = "button"; bt.textContent = num ? num.textContent : String(i + 1); bt.dataset.step = i;
    if (h) { bt.title = h.textContent; bt.setAttribute("aria-label", "Step " + bt.textContent + ": " + h.textContent); }
    li.appendChild(bt); list.appendChild(li);
  });
  function stepY(st) {
    var bx = st.querySelector(".box"), cs = bx && getComputedStyle(bx), y = st.getBoundingClientRect().top + scrollY;
    if (!cs || cs.position !== "sticky") return y - innerHeight * 0.3;
    var pad = parseFloat(getComputedStyle(st).paddingTop) || 0;
    var stuck = cs.top !== "auto" ? parseFloat(cs.top) : innerHeight - (parseFloat(cs.bottom) || 0) - bx.offsetHeight;
    return y + pad - stuck + 2;
  }
  function place() {
    var r = band.getBoundingClientRect();
    rail.classList.toggle("on", innerWidth >= 1240 || (r.top < innerHeight * 0.2 && r.bottom > innerHeight * 0.4));
  }
  addEventListener("scroll", place, { passive: true }); addEventListener("resize", place); place();
  document.addEventListener("stepchange", function (e) {
    list.querySelectorAll("button").forEach(function (bt, i) {
      bt.classList.toggle("cur", i === e.detail.index);
      if (i === e.detail.index) bt.setAttribute("aria-current", "step"); else bt.removeAttribute("aria-current");
    });
  });
  rail.addEventListener("click", function (e) {
    var bt = e.target.closest("button"); if (!bt) return;
    var y = bt.dataset.jump === "top" ? 0 : bt.dataset.jump === "end" ? document.documentElement.scrollHeight : stepY(steps[+bt.dataset.step]);
    scrollTo({ top: y, behavior: "instant" });
  });
})();
