// Walkthrough stage whose steps flow into each other. A project script calls
//   Walk.define({ scene: { enter, update, tick, man } })  and  Walk.hand({ scene: function (A, B, h, T) {} })
// While one step's text slides out and the next slides in, both scenes are drawn, and the hand-off named after the
// new scene moves shapes from the old drawing (A) to the new one (B). h runs 0 to 1. It all follows the scroll, both ways.
(function () {
  var NS = "http://www.w3.org/2000/svg", stage = document.querySelector(".stage");
  if (!stage) return;
  var steps = [].slice.call(document.querySelectorAll(".step")), names = steps.map(function (n) { return n.dataset.scene; });
  var phone = window.matchMedia("(max-width: 820px)"), reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SC = {}, HAND = {}, ACTOR = null, live = {}, marks = [], width = 0, T = null, hidden = [];
  function still() { return reduce; } // walkthroughs move with Fun Mode on or off
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function seg(v, a, b) { return clamp((v - a) / (b - a)); }
  function mix(a, b, k) { return a + (b - a) * k; }
  function ease(v) { v = clamp(v); return v * v * (3 - 2 * v); }
  function to(a, b, k) { return [mix(a[0], b[0], k), mix(a[1], b[1], k)]; }
  function set(n, a) { for (var k in a) n.setAttribute(k, a[k]); return n; }
  function hexMix(a, b, k) { return "rgb(" + [1, 3, 5].map(function (i) { return Math.round(mix(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), k)); }).join(",") + ")"; }
  function el(tag, attrs, parent) { var n = document.createElementNS(NS, tag); set(n, attrs); parent.appendChild(n); return n; }
  var svg = el("svg", { viewBox: "0 0 800 600", "class": "svg-layer" }, stage), under = el("g", {}, svg), over = el("g", {}, svg);
  var cap = document.createElement("div"); cap.className = "stage-caption show"; stage.appendChild(cap);

  // The points of a drawn line: straight pieces are read off, curves are sampled along their length.
  var seen = new WeakMap();
  function pts(n) {
    var d = n.getAttribute("d") || "", s = seen.get(n); if (s && s.d === d) return s.p;
    var p = [];
    if (/[ahvqcsz]/i.test(d)) { var len = n.getTotalLength(); for (var i = 0; i <= 80; i++) { var q = n.getPointAtLength(len * i / 80); p.push([q.x, q.y]); } }
    else { var m, re = /(-?[\d.]+)[ ,](-?[\d.]+)/g; while ((m = re.exec(d))) p.push([+m[1], +m[2]]); }
    seen.set(n, { d: d, p: p }); return p;
  }
  function at(p, u) { var x = u * (p.length - 1), i = Math.min(p.length - 2, Math.floor(x)); return p.length < 2 ? p[0] : to(p[i], p[i + 1], x - i); }

  function build(i) {
    var c = { data: {}, html: [], soft_: [], cap: "", svg: null, fr: 0 };
    c.all = el("g", {}, under); c.room = el("g", {}, c.all); c.front = c.svg = el("g", {}, c.all);
    c.stage = { appendChild: function (n) { stage.appendChild(n); c.html.push(n); return n; } };
    c.el = function (tag, attrs, parent) { return el(tag, attrs, parent || c.front); };
    c.text = function (x, y, str, attrs, parent) { var a = { x: x, y: y, fill: "#efe9df", "font-size": 18 }; for (var k in attrs) a[k] = attrs[k]; var n = c.el("text", a, parent); n.textContent = str; return n; };
    c.caption = function (str) { c.cap = str || ""; };
    // Things that ease in by time are armed two frames after a scene is built, so a scene rebuilt while scrolling back is complete at once.
    c.soft = function (n, tr) { c.soft_.push([n, tr]); return n; };
    c.sc = SC[names[i]] || {}; if (c.sc.enter) c.sc.enter(c); return c;
  }
  function drop(i) { live[i].all.remove(); live[i].html.forEach(function (n) { n.remove(); }); delete live[i]; }

  // What can travel between two scenes: lines, dots, boxes and words.
  function overlay() {
    over.textContent = ""; T = { ln: [], dot: [], box: [], txt: [] }; var i;
    if (ACTOR) T.man = ACTOR.make(function (t, a, g) { return el(t, a, g || over); });
    for (i = 0; i < 28; i++) T.box.push(el("rect", { fill: "none", opacity: 0 }, over));
    for (i = 0; i < 8; i++) T.ln.push(el("path", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, over));
    for (i = 0; i < 60; i++) T.dot.push(el("circle", { opacity: 0 }, over));
    for (i = 0; i < 10; i++) T.txt.push(el("text", { opacity: 0 }, over));
    function col(c, k) { return Array.isArray(c) ? hexMix(c[0], c[1], k) : c; }
    function num(v, k) { return Array.isArray(v) ? mix(v[0], v[1], k) : v; }
    T.line = function (i, a, b, k, o) {
      var N = Math.min(900, Math.max(a.length, b.length, 2)), d = ""; for (var j = 0; j < N; j++) { var q = to(at(a, j / (N - 1)), at(b, j / (N - 1)), k); d += (j ? "L" : "M") + q[0].toFixed(1) + "," + q[1].toFixed(1); }
      set(T.ln[i], { d: d, stroke: col(o.col, k), "stroke-width": num(o.w || 2, k), opacity: o.o === undefined ? 1 : num(o.o, k) });
    };
    T.move = function (i, a, b, k, r, c, o) { var q = to(a, b, k); set(T.dot[i], { cx: q[0].toFixed(1), cy: q[1].toFixed(1), r: num(r, k), fill: col(c, k), opacity: o === undefined ? 1 : o }); };
    T.rect = function (i, a, b, k, o) { var tx = mix(a[0] + a[2] / 2, b[0] + b[2] / 2, k), ty = mix(a[1] + a[3] / 2, b[1] + b[3] / 2, k); set(T.box[i], { transform: "rotate(" + mix(a[5] || 0, b[5] || 0, k).toFixed(2) + " " + tx.toFixed(1) + " " + ty.toFixed(1) + ")", x: mix(a[0], b[0], k), y: mix(a[1], b[1], k), width: mix(a[2], b[2], k), height: mix(a[3], b[3], k), rx: mix(a[4] || 0, b[4] || 0, k), stroke: col(o.col, k), "stroke-width": num(o.w || 2.2, k), fill: o.fill ? col(o.fill, k) : "none", "fill-opacity": o.fo === undefined ? 1 : num(o.fo, k), opacity: o.o === undefined ? 1 : num(o.o, k) }); };
    T.word = function (i, str, a, b, k, o) { var q = to(a, b, k), n = T.txt[i]; if (n.textContent !== str) n.textContent = str; set(n, { x: q[0].toFixed(1), y: q[1].toFixed(1), fill: col(o.col, k), "font-size": num(o.fs, k).toFixed(1), "text-anchor": o.anchor || "middle", "class": o.mono ? "mono" : "", opacity: o.o === undefined ? 1 : num(o.o, k) }); };
    T.hide = function () { [].forEach.call(arguments, function (n) { if (n) { n.setAttribute("visibility", "hidden"); hidden.push(n); } }); };
    T.all = T.ln.concat(T.dot, T.box, T.txt);
  }

  // Scroll ranges. A step's scene plays while its text sits still (y0 to y1); the hand-off fills the gap before that.
  function measure() {
    var vh = innerHeight; marks = steps.map(function (s) {
      var b = s.querySelector(".box"), cs = getComputedStyle(b), ss = getComputedStyle(s), pt = parseFloat(ss.paddingTop) || 0, pb = parseFloat(ss.paddingBottom) || 0, bh = b.offsetHeight;
      var stuck = cs.top !== "auto" ? parseFloat(cs.top) : vh - (parseFloat(cs.bottom) || 0) - bh, y0 = s.getBoundingClientRect().top + scrollY + pt - stuck;
      return { y0: y0, y1: y0 + Math.max(40, s.offsetHeight - pt - pb - bh) };
    });
    marks.forEach(function (m, i) { m.s0 = i ? Math.max(marks[i - 1].y1, m.y0 - vh * 0.6) : -1e9; });
    var tall = Math.max.apply(null, steps.map(function (s) { return s.querySelector(".box").offsetHeight; })), low = parseFloat(getComputedStyle(steps[0].querySelector(".box")).bottom) || 0;
    var room = phone.matches ? Math.max(180, Math.min(stage.clientHeight, vh - tall - low - (parseFloat(getComputedStyle(stage).top) || 0)) - 86) : 600; svg.style.height = phone.matches ? room + "px" : "";
    if (stage.clientWidth + room / 1e4 !== width) { width = stage.clientWidth + room / 1e4; for (var k in live) drop(k); overlay(); }
    svg.setAttribute("preserveAspectRatio", phone.matches ? "xMidYMin meet" : "xMidYMid meet");
    var P = 0, H = stage.clientHeight, W = stage.clientWidth; // in a short window the drawing moves down, clear of the buttons above it
    if (!phone.matches) { for (; P < 80; P += 4) { var kk = Math.min(W / 800, (H - P) / 600); if (P + (H - P - 600 * kk) / 2 + 54 * kk >= 94) break; } svg.style.height = H - P + "px"; }
    svg.style.top = phone.matches ? "46px" : P + "px";
    stage.classList.toggle("cap-low", phone.matches); cap.style.top = phone.matches ? 50 + Math.min(room, W * 0.75) + "px" : ""; // phones: the caption goes under the drawing, clear of the buttons
  }

  function run(c, t, p) { if (c.sc.update) c.sc.update(c, p); if (c.sc.tick) c.sc.tick(c, t, p); }
  function fade(c, o) { c.o = o; c.front.setAttribute("opacity", o); c.html.forEach(function (n) { n.style.opacity = o; n.style.visibility = o < 0.02 ? "hidden" : ""; n.style.pointerEvents = o < 0.9 ? "none" : ""; }); }
  function frame(sy, t) {
    var i = 0, k; marks.forEach(function (m, n) { if (sy >= m.s0) i = n; });
    var h = i ? clamp((sy - marks[i].s0) / (marks[i].y0 - marks[i].s0)) : 1, p = clamp((sy - marks[i].y0) / (marks[i].y1 - marks[i].y0));
    if (still()) h = 1;
    for (k in live) if (+k !== i && !(h < 1 && +k === i - 1)) drop(k);
    var B = live[i] || (live[i] = build(i)), A = h < 1 ? live[i - 1] || (live[i - 1] = build(i - 1)) : null;
    [A, B].forEach(function (c) { if (c && ++c.fr === 3) c.soft_.forEach(function (q) { var now = getComputedStyle(q[0]); void now.opacity; q[0].style.transition = q[1]; }); });
    hidden.forEach(function (n) { n.removeAttribute("visibility"); }); hidden = [];
    T.all.forEach(function (n) { if (n.getAttribute("opacity") !== "0") n.setAttribute("opacity", 0); });
    if (A) run(A, t, 1); run(B, t, p);
    var H = A && HAND[names[i]], a = A && A.sc.man && A.sc.man(A, t, 1), b = A && B.sc.man && B.sc.man(B, t, 0);
    if (T.man) { // one figure, carried from the old drawing to the new one
      T.man.g.setAttribute("opacity", a && b ? 1 : 0);
      if (a && b) { var m = {}, e = ease(h); for (k in a) m[k] = k === "col" ? hexMix(a.col, b.col, e) : mix(a[k], b[k], e); ACTOR.draw(T.man, m); T.hide(A.data.man, B.data.man); }
    }
    if (H) H(A, B, h, T, t);
    // the old labels go first, then the backgrounds trade places, then the new labels arrive
    if (A) { A.room.setAttribute("opacity", H && H.hold ? 1 : 1 - seg(h, 0.25, 0.7)); fade(A, 1 - seg(h, 0, 0.3)); }
    B.room.setAttribute("opacity", A ? seg(h, 0.3, 0.8) : 1); fade(B, A ? seg(h, 0.68, 1) : 1);
    // phones: the text box rides up over the drawing, so it fades as it leaves
    steps.forEach(function (n, j) { var o = phone.matches && j === i - 1 ? 1 - seg(h, 0.02, 0.3) : 1, x = n.querySelector(".box"); x.style.opacity = o === 1 ? "" : o; x.style.pointerEvents = o < 0.5 ? "none" : ""; });
    var c = A && h < 0.5 ? A : B; if (cap.textContent !== c.cap) cap.textContent = c.cap; cap.style.display = c.cap ? "" : "none"; cap.style.opacity = c === A ? 1 - seg(h, 0, 0.3) : A ? seg(h, 0.68, 1) : 1;
  }

  // Sizes are measured again only when something changes size, and nothing runs while the drawing is off screen.
  var stale = true, inView = true;
  if (window.ResizeObserver) { var ro = new ResizeObserver(function () { stale = true; }); [document.body, stage].concat(steps, steps.map(function (s) { return s.querySelector(".box"); })).forEach(function (n) { ro.observe(n); }); }
  if (window.IntersectionObserver) new IntersectionObserver(function (en) { inView = en[en.length - 1].isIntersecting; if (inView) stale = true; }).observe(stage);
  addEventListener("resize", function () { stale = true; });

  var sy = scrollY, last = 0, t0 = performance.now();
  function loop(now) {
    requestAnimationFrame(loop); if (window.Walk.hold) return; if (!inView) { sy = scrollY; return; }
    if (stale || !window.ResizeObserver) { stale = false; measure(); } var y = scrollY, dt = Math.min(0.1, Math.max(0, now - last) / 1000), far = Math.abs(y - sy) > innerHeight * 1.3; last = now;
    if (far || still()) { // a jump from the step buttons: cut there with a short fade, don't race through every scene
      if (far && !still()) svg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: "ease-out" }); sy = y;
    } else sy += (y - sy) * (1 - Math.exp(-dt * 11));
    if (Math.abs(y - sy) < 0.3) sy = y;
    frame(sy, still() ? 2.2 : Math.max(0, now - t0) / 1000);
  }
  window.Walk = {
    // on a slow connection the first scene may already have been built, empty: build it again
    define: function (d) { for (var k in d) SC[k] = d[k]; width = 0; stale = true; }, hand: function (d) { for (var k in d) HAND[k] = d[k]; }, actor: function (a) { ACTOR = a; width = 0; stale = true; },
    u: { clamp: clamp, seg: seg, mix: mix, ease: ease, to: to, set: set, hexMix: hexMix, pts: pts, still: still, phone: phone },
    at: function (y, t) { sy = y; measure(); frame(y, t || 2.2); }, marks: function () { measure(); return marks; }, live: live // for checks
  };
  requestAnimationFrame(loop);
})();
