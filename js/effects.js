// Small touches on every page: a blueprint grid under the cursor,
// an oscilloscope trace in the footer, the live storm map in the home reel,
// buttons that lean toward the cursor, and a line that draws down the experience list.
(function () {
  var root = document.body.getAttribute("data-root") || "";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  // All of these belong to Fun Mode. Its button (site.js) sets or clears data-fx="off" on <html> and sends "fxchange".
  function off() { return document.documentElement.getAttribute("data-fx") === "off"; }

  // One shared record of where the mouse is and how fast it's moving.
  var mouse = { x: -999, y: -999, speed: 0, t: 0 };
  window.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    var now = performance.now(), dt = Math.max(8, now - mouse.t);
    if (mouse.t) mouse.speed = 0.7 * mouse.speed + 0.3 * Math.hypot(e.clientX - mouse.x, e.clientY - mouse.y) / dt;
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.t = now;
  }, { passive: true });

  // ---------- 1. Blueprint grid that lights up around the cursor ----------
  // The grid is drawn once. A round window follows the mouse and the grid inside slides back by the same amount,
  // so the lines stay put on the page and nothing is redrawn.
  if (finePointer) {
    var bp = document.createElement("div"), grid = document.createElement("div");
    bp.className = "bp-spot";
    bp.setAttribute("aria-hidden", "true");
    bp.appendChild(grid);
    document.body.appendChild(bp);
    var bpQueued = false, lit = false, R = 170, CELL = 64, den = document.querySelector(".den"), seek = null;
    var light = function (on) { if (on !== lit) { lit = on; bp.classList.toggle("on", on); if (seek) seek(); } };
    var placeSpot = function () {
      bpQueued = false;
      var x = Math.round(mouse.x) - R, y = Math.round(mouse.y) - R;
      bp.style.transform = "translate(" + x + "px," + y + "px)";
      grid.style.transform = "translate(" + (-(((x % CELL) + CELL) % CELL)) + "px," + (-(((y % CELL) + CELL) % CELL)) + "px)";
      if (seek) seek();
    };
    window.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      if (off()) { light(false); return; }
      light(true);
      if (!bpQueued) { bpQueued = true; requestAnimationFrame(placeSpot); }
    }, { passive: true });
    document.documentElement.addEventListener("mouseleave", function () { light(false); });

    // ---------- 2. Someone hidden in the fog on the About page ----------
    // Two round windows follow the mouse: a wide one onto a blurred copy and a smaller one onto the sharp picture.
    // Each picture slides back by the same amount as its window, so she stays put while the fog clears around the cursor.
    // The first time she's found on a visit she steps out of the fog and does a little dance.
    if (den) {
      var near = false, found = false, dancing = false, wins = [], stage = null, W = 104, H = W * 487 / 305, say = document.createElement("b");
      say.textContent = den.getAttribute("data-say");
      den.appendChild(say);
      var open = function () { // the picture is only fetched once the cursor gets close, in Fun Mode
        [["den-win haze", 180], ["den-win", 135]].forEach(function (d) {
          var w = document.createElement("div"), i = new Image();
          w.className = d[0]; w.setAttribute("aria-hidden", "true"); w.style.width = w.style.height = 2 * d[1] + "px";
          i.alt = ""; i.src = den.getAttribute("data-find");
          w.appendChild(i); document.body.appendChild(w); wins.push({ w: w, i: i, r: d[1] });
        });
        if (!reduce && !met()) setStage(); // ready before the cursor reaches her, so the dance starts smoothly
      };
      var show = function () { wins.forEach(function (o) { o.w.classList.toggle("on", near && !dancing); }); };
      var met = function () { try { return sessionStorage.getItem("den") === "met"; } catch (e) { return false; } };
      var setStage = function () {
        var dog = new Image(), k, s;
        stage = document.createElement("span"); stage.className = "den-stage"; stage.style.width = W + "px"; stage.style.height = H + "px";
        dog.className = "den-dog"; dog.alt = ""; dog.src = den.getAttribute("data-find");
        s = document.createElement("i"); s.className = "den-ring"; stage.appendChild(s);
        for (k = 0; k < 14; k++) { // sparkles that fly out all around her
          var a = (k + 0.5) / 14 * Math.PI * 2, d = 96 + (k % 3) * 20;
          s = document.createElement("i"); s.className = "den-spark"; s.style.background = "var(--" + ["pb", "pr", "py"][k % 3] + ")";
          s.style.setProperty("--dx", Math.round(Math.cos(a) * d) + "px"); s.style.setProperty("--dy", Math.round(Math.sin(a) * d) + "px"); s.style.animationDelay = (k % 4) * 0.05 + "s";
          stage.appendChild(s);
        }
        stage.appendChild(dog); den.insertBefore(stage, say);
      };
      var dance = function () {
        var st = stage; stage = null;
        try { sessionStorage.setItem("den", "met"); } catch (e) {}
        dancing = true; den.classList.add("party"); show();
        setTimeout(function () { dancing = false; show(); seek(); st.classList.add("bye"); }, 2900);
        setTimeout(function () { den.classList.remove("party"); st.remove(); }, 3300);
      };
      seek = function () {
        var b = den.getBoundingClientRect();
        var x = b.left + (b.width - W) / 2, y = b.top, dx = mouse.x - x - W / 2, dy = mouse.y - y - H / 2;
        var on = lit && b.width > 0 && Math.abs(dx) < W / 2 + 200 && Math.abs(dy) < H / 2 + 200;
        if (on && !wins.length) open();
        if (on !== near) { near = on; show(); }
        var pad = found ? 60 : 10, hit = dancing || on && Math.hypot(dx / (W / 2 + pad), dy / (H / 2 + pad)) < 1;
        if (hit !== found) { found = hit; den.classList.toggle("found", hit); if (hit && stage) dance(); }
        if (!on) return;
        wins.forEach(function (o) {
          var l = Math.round(mouse.x) - o.r, t = Math.round(mouse.y) - o.r;
          o.w.style.transform = "translate(" + l + "px," + t + "px)";
          o.i.style.width = W + "px";
          o.i.style.transform = "translate(" + (x - l) + "px," + (y - t) + "px)";
        });
      };
      window.addEventListener("scroll", function () { if (lit) seek(); }, { passive: true });
      document.addEventListener("fxchange", function () { if (off()) light(false); });
    }
  }

  // ---------- 4. An oscilloscope trace in the footer (a nod to the AM radio) ----------
  var foot = document.querySelector(".site-footer");
  if (foot) {
    var scope = document.createElement("canvas");
    scope.className = "scope";
    scope.setAttribute("aria-hidden", "true");
    foot.insertBefore(scope, foot.firstChild);
    var sx = scope.getContext("2d"), energy = 0.2, scopeOn = false, scopeRaf = 0, ink = null, inkKey = "";
    var sizeScope = function () {
      var d = window.devicePixelRatio || 1, r = scope.getBoundingClientRect();
      scope.width = Math.max(1, r.width * d); scope.height = Math.max(1, r.height * d);
    };
    var scopeInk = function (w) {
      var grad = sx.createLinearGradient(0, 0, w, 0), cs = getComputedStyle(document.documentElement);
      var bands = parseInt(cs.getPropertyValue("--band-count"), 10) || 0;
      if (bands) for (var k = 1; k <= bands; k++) {
        var bc = cs.getPropertyValue("--band-" + k).trim() || "#7f5fdc";
        grad.addColorStop((k - 1) / bands, bc); grad.addColorStop(k / bands, bc);
      }
      else ["--g1", "--g2", "--g3", "--g4", "--g5"].forEach(function (v, i) { grad.addColorStop(i / 4, cs.getPropertyValue(v).trim() || "#7f5fdc"); });
      return grad;
    };
    var drawScope = function (now) {
      var w = scope.width, h = scope.height, d = window.devicePixelRatio || 1, t = now / 1000;
      if (w < 2) sizeScope();
      sx.clearRect(0, 0, w, h);
      var target = 0.2 + clamp(mouse.speed * 0.6, 0, 0.8);
      energy += (target - energy) * 0.05;
      mouse.speed *= 0.96;
      var key = w + (document.documentElement.getAttribute("data-theme") || "") + off();
      if (key !== inkKey) { inkKey = key; ink = scopeInk(w); }
      sx.strokeStyle = ink; sx.lineWidth = 1.5 * d; sx.globalAlpha = 0.85;
      sx.beginPath();
      for (var x = 0; x <= w; x += 2 * d) {
        var u = x / w, env = 0.18 + energy * (0.55 + 0.45 * Math.sin(u * 7 - t * 2.2));
        var y = h / 2 + Math.sin(u * 150 - t * 26) * env * h * 0.42;
        if (x === 0) sx.moveTo(x, y); else sx.lineTo(x, y);
      }
      sx.stroke();
      if (scopeOn && !reduce && !off()) scopeRaf = requestAnimationFrame(drawScope);
    };
    document.addEventListener("fxchange", function () {
      cancelAnimationFrame(scopeRaf);
      if (off()) { mouse.speed = 0; energy = 0.2; drawScope(0); } else if (scopeOn) scopeRaf = requestAnimationFrame(drawScope);
    });
    window.addEventListener("resize", sizeScope);
    sizeScope();
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        scopeOn = en[0].isIntersecting;
        cancelAnimationFrame(scopeRaf);
        if (scopeOn) scopeRaf = requestAnimationFrame(drawScope);
      }).observe(scope);
    } else drawScope(0);
  }

  // ---------- 6. The storm map in the home reel, live: 2,271 real storms that scatter from the cursor ----------
  var stormSlide = document.querySelector('.slide[href$="storms/"] .slide-img');
  if (stormSlide && window.fetch) {
    fetch(root + "data/storms.json").then(function (r) { return r.json(); }).then(function (data) {
      var COLORS = ["#e07be8", "#ecd77a", "#4fd1a5", "#f1ede6"];
      var cv = document.createElement("canvas");
      cv.className = "storm-live";
      cv.setAttribute("role", "img");
      cv.setAttribute("aria-label", "2,271 storms mapped by what a neural network learned, colored by cluster");
      stormSlide.appendChild(cv);
      stormSlide.classList.add("live");
      var g = cv.getContext("2d"), dots = [], W = 0, H = 0, dpr = 1;
      var x0 = -14, x1 = 10.5, y0 = -9.8, y1 = 11.7;
      for (var i = 0; i < data.pc1.length; i++) dots.push({ u: (data.pc1[i] - x0) / (x1 - x0), v: 1 - (data.pc2[i] - y0) / (y1 - y0), c: data.cluster[i] - 1, x: 0, y: 0, vx: 0, vy: 0, p: Math.random() * 6.283 });
      var placed = false;
      function size() {
        dpr = window.devicePixelRatio || 1;
        var r = stormSlide.getBoundingClientRect();
        W = cv.width = Math.max(1, r.width * dpr); H = cv.height = Math.max(1, r.height * dpr);
        placed = false;
      }
      function home(d) {
        var s = Math.min(W, H) * 0.92, ox = (W - s) / 2, oy = (H - s) / 2;
        return [ox + d.u * s, oy + d.v * s];
      }
      var slide = stormSlide.closest(".slide"), panel = stormSlide.closest(".panel");
      function visible() { return slide.getAttribute("aria-hidden") === "false" && (!panel || panel.classList.contains("open")) && !document.hidden; }
      function frame(now) {
        if (!visible()) { setTimeout(function () { requestAnimationFrame(frame); }, 300); return; }
        var r = stormSlide.getBoundingClientRect();
        if (Math.abs(r.width * dpr - W) > 2 || Math.abs(r.height * dpr - H) > 2) size();
        var still = reduce || off();
        var mx = (mouse.x - r.left) * dpr, my = (mouse.y - r.top) * dpr, RAD = 46 * dpr, dot = Math.max(1, 1.15 * dpr);
        g.clearRect(0, 0, W, H);
        for (var k = 0; k < 4; k++) {
          g.fillStyle = COLORS[k]; g.globalAlpha = 0.85;
          for (var i = 0; i < dots.length; i++) {
            var d = dots[i];
            if (d.c !== k) continue;
            var h = home(d);
            if (!placed || still) { d.x = h[0]; d.y = h[1]; d.vx = d.vy = 0; }
            if (!still) {
              var tx = h[0] + Math.sin(now / 1300 + d.p) * 1.4 * dpr, ty = h[1] + Math.cos(now / 1500 + d.p) * 1.4 * dpr;
              var dx = d.x - mx, dy = d.y - my, dist = Math.hypot(dx, dy);
              if (dist < RAD && dist > 0) { var f = (1 - dist / RAD) * 1.8 * dpr; d.vx += dx / dist * f; d.vy += dy / dist * f; }
              d.vx += (tx - d.x) * 0.03; d.vy += (ty - d.y) * 0.03; d.vx *= 0.85; d.vy *= 0.85;
              d.x += d.vx; d.y += d.vy;
            }
            g.fillRect(d.x - dot / 2, d.y - dot / 2, dot, dot);
          }
        }
        placed = true;
        if (still) setTimeout(function () { requestAnimationFrame(frame); }, 400); else requestAnimationFrame(frame);
      }
      size();
      window.addEventListener("resize", size);
      requestAnimationFrame(frame);
    }).catch(function () {});
  }

  // ---------- 7. Buttons lean toward the cursor ----------
  // Only the closest button leans, never more than 7 px, and it eases there and back. Buttons sit further apart than that, so two can't meet.
  if (finePointer && !reduce) {
    var REACH = 48, leaning = [], ticking = false, before = 0, away = false;
    var aim = function () {
      if (off() || away) return null;
      var best = null, near = REACH;
      (document.querySelector("dialog[open]") || document).querySelectorAll(".btn").forEach(function (b) {
        if (b.closest(".panel:not(.open)")) return; // on a home page section that's folded shut
        var r = b.getBoundingClientRect(), w = r.width / 2, h = r.height / 2;
        if (!w) return;
        var dx = mouse.x - (r.left + w - (b._mx || 0)), dy = mouse.y - (r.top + h - (b._my || 0));
        var gap = Math.hypot(Math.max(0, Math.abs(dx) - w), Math.max(0, Math.abs(dy) - h));
        if (gap >= near) return;
        var k = (1 - gap / REACH) * (b.classList.contains("small") ? 0.5 : 1);
        near = gap; best = { b: b, x: clamp(dx / w, -1, 1) * 7 * k, y: clamp(dy / h, -1, 1) * 5 * k };
      });
      return best;
    };
    var leanOn = function (now) {
      var to = aim(), e = 1 - Math.exp(-Math.min(0.05, Math.max(0.008, (now - before) / 1000)) * 13), busy = false;
      before = now;
      if (to && leaning.indexOf(to.b) < 0) leaning.push(to.b);
      leaning = leaning.filter(function (b) {
        var mine = to && to.b === b, gx = mine ? to.x : 0, gy = mine ? to.y : 0;
        b._mx = (b._mx || 0) + (gx - (b._mx || 0)) * e; b._my = (b._my || 0) + (gy - (b._my || 0)) * e;
        var there = Math.abs(gx - b._mx) < 0.05 && Math.abs(gy - b._my) < 0.05;
        if (!there) busy = true;
        if (there && !mine) { b._mx = b._my = 0; b.style.translate = ""; return false; }
        b.style.translate = b._mx.toFixed(2) + "px " + b._my.toFixed(2) + "px";
        return true;
      });
      ticking = busy;
      if (busy) requestAnimationFrame(leanOn);
    };
    var wake = function () { if (!ticking) { ticking = true; before = performance.now(); requestAnimationFrame(leanOn); } };
    window.addEventListener("pointermove", function (e) { if (e.pointerType !== "mouse") return; away = false; if (leaning.length || !off()) wake(); }, { passive: true });
    document.documentElement.addEventListener("mouseleave", function () { away = true; if (leaning.length) wake(); });
    window.addEventListener("scroll", function () { if (leaning.length) wake(); }, { passive: true });
    document.addEventListener("fxchange", function () { if (leaning.length) wake(); });
  }

  // ---------- 8. A line draws down the experience list as you scroll ----------
  document.querySelectorAll(".xp").forEach(function (list) {
    list.classList.add("trace");
    var items = list.querySelectorAll("li"), queued = false;
    function update() {
      queued = false;
      var r = list.getBoundingClientRect(), line = window.innerHeight * 0.72;
      if (!r.height) return;
      list.style.setProperty("--fill", clamp((line - r.top) / r.height, 0, 1).toFixed(3));
      items.forEach(function (li) { li.classList.toggle("lit", li.getBoundingClientRect().top + 10 < line); });
    }
    window.addEventListener("scroll", function () { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener("resize", update);
    document.querySelectorAll('.tabs [role="tab"]').forEach(function (t) { t.addEventListener("click", function () { requestAnimationFrame(update); }); });
    update();
  });
})();
