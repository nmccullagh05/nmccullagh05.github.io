// Shared behavior for every page: theme switch, Fun Mode switch, lightbox, image fitting,
// and on the home page the fitted name, its loose letters and the project reel.
(function () {
  var root = document.body.getAttribute("data-root") || "";
  var isHome = !!document.querySelector(".bigname");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function store(kind, key, val) { try { window[kind].setItem(key, val); } catch (e) {} }

  // ---------- Email links ----------
  // They open a new Gmail message in its own tab: a mailto link does nothing on a computer with no mail app set up.
  // Phones always have a mail app, so there they become mailto links.
  if (window.matchMedia("(hover: none) and (pointer: coarse)").matches) {
    [].forEach.call(document.querySelectorAll("a[data-mail]"), function (a) {
      a.href = "mailto:" + a.getAttribute("data-mail"); a.removeAttribute("target");
    });
  }

  // ---------- Light / dark ----------
  var themeBtn = document.querySelector(".theme-btn");
  if (themeBtn) { themeBtn.setAttribute("data-tip", "Toggle light and dark mode"); themeBtn.removeAttribute("title"); }
  if (themeBtn) themeBtn.addEventListener("click", function () {
    var dark = document.documentElement.dataset.theme !== "dark";
    if (dark) document.documentElement.dataset.theme = "dark";
    else delete document.documentElement.dataset.theme;
    store("localStorage", "theme", dark ? "dark" : "light");
  });

  // ---------- Fun Mode (beside light / dark; off until someone turns it on, then remembered) ----------
  // Off: data-fx="off" on <html>. One grey tone with red highlights, nothing moves on its own, and the project
  // walkthroughs are plain text and pictures.
  // On: the red, blue and yellow colours, every effect, the animated walkthroughs, and the Beyond engineering puzzle.
  var html = document.documentElement;
  function fxOff() { return html.getAttribute("data-fx") === "off"; }
  if (themeBtn) {
    var hdrLeft = document.createElement("div");
    hdrLeft.className = "hdr-left";
    themeBtn.parentNode.insertBefore(hdrLeft, themeBtn);
    hdrLeft.appendChild(themeBtn);
    var fxBtn = document.createElement("button");
    fxBtn.type = "button";
    fxBtn.className = "fx-btn";
    fxBtn.setAttribute("aria-label", "The Better Experience");
    fxBtn.setAttribute("role", "switch");
    fxBtn.innerHTML = '<span class="fx-name"><svg viewBox="0 0 120 120" aria-hidden="true"><path d="M0,0 L34,0 C40,0 40,4 38,8 C33,16 39,25 50,25 C61,25 67,16 62,8 C60,4 60,0 66,0 L95,0 L95,34 C95,40 99,40 103,38 C111,33 120,39 120,50 C120,61 111,67 103,62 C99,60 95,60 95,66 L95,95 L66,95 C60,95 60,99 62,103 C67,111 61,120 50,120 C39,120 33,111 38,103 C40,99 40,95 34,95 L0,95 L0,66 C0,60 4,60 8,62 C16,67 25,61 25,50 C25,39 16,33 8,38 C4,40 0,40 0,34 Z" fill="currentColor"/></svg><span>The Better Experience</span></span><span class="fx-sw" aria-hidden="true"></span>';
    hdrLeft.appendChild(fxBtn);
    fxBtn.setAttribute("aria-describedby", "fx-tip");
    fxBtn.insertAdjacentHTML("afterend", '<span class="fx-tip" id="fx-tip" role="tooltip"><b>On</b> The full site, in color. Project walkthroughs move as you scroll, project cards shuffle and deal, Beyond Engineering turns into a puzzle, and my name on the home page reacts to your cursor. Unnecessary, but has soul.<b>Off</b> A simpler site for the technologically challenged. The same projects and the same words, with text and pictures that hold still.</span>');
    var paintFx = function () {
      fxBtn.setAttribute("aria-checked", fxOff() ? "false" : "true");
      fxBtn.querySelector(".fx-sw").textContent = fxOff() ? "OFF" : "ON";
      document.querySelectorAll("img[data-fun]").forEach(function (im) { // a picture of the site matches the look it's in
        if (!im.dataset.calm) im.dataset.calm = im.getAttribute("src");
        im.src = fxOff() ? im.dataset.calm : im.dataset.fun;
      });
    };
    paintFx();
    fxBtn.addEventListener("click", function () {
      var off = !fxOff(), back = window.keepPlace && window.keepPlace(); // on a project page, stay on the same step
      if (off) html.setAttribute("data-fx", "off"); else html.removeAttribute("data-fx");
      store("localStorage", "fun", off ? "off" : "on");
      paintFx();
      document.dispatchEvent(new CustomEvent("fxchange", { detail: { off: off } }));
      if (back) back();
    });
  }

  // ---------- Phones: the page links get their own row under the header, and scroll away with the page ----------
  var hdrNav = document.querySelector(".hdr-nav"), hdr = document.querySelector(".site-header");
  if (hdrNav && hdr && !isHome) {
    var hdrBar = hdrNav.parentNode;
    var placeNav = function () {
      var phone = window.matchMedia("(max-width: 699px)").matches;
      if (phone === (hdrNav.parentNode !== hdrBar)) return; // already in the right place
      if (phone) hdr.parentNode.insertBefore(hdrNav, hdr.nextSibling);
      else hdrBar.appendChild(hdrNav);
    };
    placeNav();
    window.addEventListener("load", placeNav); // the width can still be settling while this script runs
    window.addEventListener("resize", placeNav);
  }

  // Copy buttons (about page)
  document.querySelectorAll("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      var label = b.textContent;
      if (navigator.clipboard) navigator.clipboard.writeText(b.getAttribute("data-copy")).then(function () {
        b.textContent = "Copied";
        setTimeout(function () { b.textContent = label; }, 1600);
      }, function () {});
    });
  });

  // ---------- Lightbox for figures ----------
  var box = document.createElement("div");
  box.className = "lightbox";
  var big = document.createElement("img");
  big.alt = "";
  box.appendChild(big);
  document.body.appendChild(box);
  document.querySelectorAll("figure.fig img, .mw-media img").forEach(function (img) {
    if (img.closest("a")) return;
    img.addEventListener("click", function () {
      big.src = img.currentSrc || img.src;
      big.alt = img.alt;
      box.classList.add("open");
    });
  });
  box.addEventListener("click", function () { box.classList.remove("open"); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    box.classList.remove("open");
  });

  // Project cards pack into columns with no gaps (each card spans as many 1px rows as it is tall).
  function packCards() {
    document.querySelectorAll(".mw-list.packed").forEach(function (list) {
      var gap = 16;
      [].forEach.call(list.children, function (c) {
        c.style.gridRowEnd = "";
        c.style.gridRowEnd = "span " + Math.ceil(c.offsetHeight + gap);
      });
    });
  }
  if (document.querySelector(".mw-list.packed")) {
    packCards();
    window.addEventListener("resize", packCards);
    window.addEventListener("load", packCards);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(packCards);
    document.querySelectorAll(".mw-list.packed img").forEach(function (im) { im.addEventListener("load", packCards); });
  }


  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  // ---------- Section bars that open into previews as you scroll (home, projects) ----------
  function initStack(stackEl) {
    var pin = stackEl.querySelector(".stack-pin");
    var stackBox = stackEl.querySelector(".stack");
    var panels = [].slice.call(stackEl.querySelectorAll(".panel"));
    var bodies = panels.map(function (p) { return p.querySelector(".panel-body"); });
    var inners = panels.map(function (p) { return p.querySelector(".panel-inner"); });
    var anchors = stackEl.querySelectorAll(".stack-anchor");
    var dots = stackEl.querySelector(".stack-dots");
    var N = panels.length, step = 0, full = 0;
    panels.forEach(function (p, i) {
      var li = document.createElement("li");
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", p.querySelector(".b-title").textContent);
      b.setAttribute("data-label", p.querySelector(".b-title").textContent);
      b.textContent = (i < 9 ? "0" : "") + (i + 1);
      if (p.getAttribute("style")) li.setAttribute("style", p.getAttribute("style"));
      b.addEventListener("click", function () { go(i); });
      li.appendChild(b); dots.appendChild(li);
      // Clicking the open preview goes to that section's page (links and buttons inside still work).
      inners[i].addEventListener("click", function (e) {
        if (e.target.closest("a, button")) return;
        location.href = p.getAttribute("data-href");
      });
    });
    var dotItems = dots.querySelectorAll("li");
    function smooth(x) { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }
    var top0 = 0, cur = 0;
    function layoutStack() {
      // sized from the pinned area, which stays put when a phone's address bar slides away
      var pinH = pin.offsetHeight;
      step = pinH * 0.9;
      stackEl.style.height = (pinH + step * (N - 1)) + "px";
      for (var i = 0; i < anchors.length; i++) { anchors[i].style.top = step * i + "px"; anchors[i].style.height = step + "px"; }
      var bars = 0;
      panels.forEach(function (p) { bars += p.querySelector(".bar").offsetHeight + 1; });
      full = Math.max(0, stackBox.clientHeight - bars);
      inners.forEach(function (el) { el.style.height = full + "px"; });
      stackBox.style.setProperty("--full", full + "px");
      // When a preview doesn't fit its space, shrink its text a little; on very short screens drop the
      // paragraph and the small print first, then shrink what's left. Nothing gets cut off.
      function fitCols(el, floor) {
        var ok = true;
        [].forEach.call(el.querySelectorAll(".panel-text, .panel-media.glance"), function (c) {
          c.style.zoom = "";
          var need = c.scrollHeight, room = c.clientHeight;
          if (need <= room + 1 || room <= 0) return;
          var z = room / need;
          if (z < floor) { ok = false; z = floor; }
          c.style.zoom = z.toFixed(3);
        });
        return ok;
      }
      inners.forEach(function (el) {
        el.classList.remove("squeeze");
        if (!fitCols(el, 0.85)) { el.classList.add("squeeze"); fitCols(el, 0.7); }
      });
      // The scroll rail sits centered in the space to the right of the sections, when there's room.
      var gap = window.innerWidth - stackBox.getBoundingClientRect().right;
      dots.classList.toggle("fits", gap >= 40);
      dots.style.right = Math.max(4, gap / 2 - 13) + "px";
      top0 = stackEl.getBoundingClientRect().top + window.scrollY - 64;
      updateStack();
    }
    function render(p) {
      p = Math.min(N - 1, Math.max(0, p));
      var i = Math.floor(p), f = smooth(p - i), k = Math.round(p);
      panels.forEach(function (panel, j) {
        var open = j === i ? 1 - f : (j === i + 1 ? f : 0);
        bodies[j].style.height = (open * full) + "px";
        inners[j].style.opacity = Math.min(1, open * 1.6);
        panel.classList.toggle("open", open > 0.5);
        dotItems[j].classList.toggle("on", j === k);
        dotItems[j].classList.toggle("past", j < k);
      });
      dots.style.setProperty("--prog", (p / (N - 1)).toFixed(4));
      dots.classList.toggle("at-start", p < 0.15);
    }
    function updateStack() { render((window.scrollY - top0) / step); }

    // ---- Scrolling: one scroll moves one section, the same way on every mouse and touchpad ----
    // The stops are the sections, then the footer.
    function maxY() { return document.documentElement.scrollHeight - window.innerHeight; }
    function stopY(i) { return i >= N ? maxY() : Math.min(maxY(), top0 + step * i); }
    function stops() { return maxY() > top0 + step * (N - 1) + 4 ? N : N - 1; }
    function nearest() {
      var y = window.scrollY, best = 0;
      for (var i = 1; i <= stops(); i++) if (Math.abs(stopY(i) - y) < Math.abs(stopY(best) - y)) best = i;
      return best;
    }
    var root = document.documentElement, anim = null, vel = 0;
    // Starts moving on the very next frame and coasts to a stop. A new target part way through
    // bends the same glide, so there is never a jerk or a pause.
    function go(i) {
      i = Math.min(stops(), Math.max(0, i)); cur = i;
      var from = window.scrollY, to = stopY(i), start = null, v = anim ? vel : 0, lastY = from, lastTs = 0;
      if (anim) cancelAnimationFrame(anim);
      anim = null;
      if (Math.abs(to - from) < 1) return;
      if (reduce) { window.scrollTo({ top: to, behavior: "instant" }); updateStack(); return; }
      var dist = Math.abs(to - from) / step, T = 0.62 + 0.12 * Math.min(3, Math.max(0, dist - 1));
      // leave at a brisk speed toward the target (or the current one, if that is faster), arrive at rest
      var v0 = (to - from) / T * 1.9; if (v * v0 > 0 && Math.abs(v) > Math.abs(v0)) v0 = Math.sign(v) * Math.min(Math.abs(v), Math.abs(to - from) / T * 2.9);
      root.style.scrollSnapType = "none";
      function frame(ts) {
        if (start === null) start = ts - 16;
        var t = Math.min(1, (ts - start) / 1000 / T), t2 = t * t, t3 = t2 * t;
        var y = (2 * t3 - 3 * t2 + 1) * from + (t3 - 2 * t2 + t) * v0 * T + (3 * t2 - 2 * t3) * to;
        if (lastTs) vel = (y - lastY) / Math.max(0.001, (ts - lastTs) / 1000);
        lastY = y; lastTs = ts;
        window.scrollTo({ top: y, behavior: "instant" });
        render((y - top0) / step);
        if (t < 1) anim = requestAnimationFrame(frame);
        else { anim = null; vel = 0; root.style.scrollSnapType = ""; }
      }
      anim = requestAnimationFrame(frame);
    }

    // What counts as one scroll: everything until the wheel goes quiet or turns around. Fast clicks,
    // hard flicks and a touchpad's fading tail all belong to the scroll that started them. A new swipe
    // during that tail counts again, and keeping the wheel turning moves on at a steady pace.
    // Times come from the events themselves, so a busy computer can't turn one flick into two.
    var g = null, lastStep = -1e9, QUIET = 240, PACE = 950;
    function wheelStep(d, now) {
      var mag = Math.abs(d), dir = d > 0 ? 1 : -1;
      if (g && ((now - g.last > QUIET && (g.dir !== dir || now - lastStep > 520)) || (dir !== g.dir && mag > 3))) g = null;
      if (!g) g = { dir: dir, sum: 0, peak: 0, low: Infinity, avg: mag, at: 0, last: now };
      if (dir !== g.dir) return;
      g.last = now; g.sum += mag; g.avg = g.avg * 0.6 + mag * 0.4;
      var since = now - g.at;
      if (g.at) {
        g.low = Math.min(g.low, g.avg);
        var again = since > 320 && g.low < 24 && g.avg > 8 && g.avg > g.low * 2.2; // a new swipe
        var held = since > PACE && g.avg > g.peak * 0.6; // still turning
        if (!again && !held) { g.peak = Math.max(g.peak, g.avg); return; }
      } else if (g.sum < 30) return; // a brush of the touchpad isn't a scroll
      g.at = lastStep = now; g.peak = g.avg; g.low = Infinity;
      if (anim && (cur === 0 || cur === stops()) && dir === (cur ? 1 : -1)) return; // already on the way to that end
      go((anim ? cur : nearest()) + dir);
    }
    // Two big scrolls right after each other go all the way to the top or the bottom. Big: three clicks of a
    // mouse wheel or more, or a full touchpad swipe. A new one starts after a short gap, or when a fading swipe picks up again.
    var s1 = null, s2 = null, TWICE = 800;
    function twice(d, now) {
      var mag = Math.abs(d), dir = d > 0 ? 1 : -1, s = s2, avg = s ? s.avg * 0.6 + mag * 0.4 : mag;
      if (!s || dir !== s.dir || now - s.last > 140 || (now - s.start > 200 && s.low < s.top * 0.6 && avg > s.low * 1.8 && avg - s.low > 12)) {
        s1 = s; s = s2 = { dir: dir, start: now, notch: mag >= 60 ? Math.min(mag, 120) : 0, sum: 0, top: 0, low: Infinity, big: false }; avg = mag;
      }
      s.last = now; s.avg = avg; s.sum += mag; if (avg > s.top) { s.top = avg; s.low = Infinity; } s.low = Math.min(s.low, avg);
      if (s.big || !(s.notch ? s.sum >= s.notch * 2.5 : s.sum >= 400 && s.top >= 28)) return false;
      s.big = true;
      // Three clicks at the same instant are one flick that a busy computer held back, not a second one.
      if (s.notch && now - s.start < 12) return false;
      return !!(s1 && s1.big && s1.dir === dir && s.start - s1.start < TWICE);
    }
    window.addEventListener("wheel", function (e) {
      if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      e.preventDefault();
      if (!e.deltaY) return;
      var d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 800 : 1), end = twice(d, e.timeStamp);
      wheelStep(d, e.timeStamp);
      if (end) { lastStep = e.timeStamp; if (g) g.at = e.timeStamp; go(d > 0 ? stops() : 0); }
    }, { passive: false });
    // Arrow keys, Page Up/Down, Space, Home and End move by section too.
    document.addEventListener("keydown", function (e) {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target.closest && e.target.closest("input, textarea, select, [contenteditable]")) return;
      var k = e.key, at = anim ? cur : nearest(), to = null;
      if (k === " " && e.target.closest && e.target.closest("a, button")) return;
      if (k === "ArrowDown" || k === "PageDown" || (k === " " && !e.shiftKey)) to = at + 1;
      else if (k === "ArrowUp" || k === "PageUp" || (k === " " && e.shiftKey)) to = at - 1;
      else if (k === "Home") to = 0;
      else if (k === "End") to = stops();
      if (to === null) return;
      e.preventDefault();
      if (!(e.repeat && anim)) go(to);
    });
    // Phones scroll natively and stop on each section (scroll snapping in style.css). Anywhere that
    // leaves the page between two sections, such as a touchscreen laptop, it finishes the move here.
    var touching = false, rest = null, queued = false, snaps = window.matchMedia("(hover: none) and (pointer: coarse)");
    function settle() {
      clearTimeout(rest);
      rest = setTimeout(function () {
        if (touching || anim || snaps.matches) return;
        var i = nearest(); cur = i;
        if (Math.abs(stopY(i) - window.scrollY) > 2) go(i);
      }, 120);
    }
    window.addEventListener("touchstart", function () { touching = true; if (anim) { cancelAnimationFrame(anim); anim = null; vel = 0; root.style.scrollSnapType = ""; } }, { passive: true });
    ["touchend", "touchcancel"].forEach(function (t) { window.addEventListener(t, function (e) { touching = e.touches.length > 0; settle(); }, { passive: true }); });
    window.addEventListener("scroll", function () {
      if (anim) return;
      settle();
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; if (!anim) updateStack(); });
    }, { passive: true });

    // A link straight to a section (such as /#projects) opens on it.
    function fromHash(jump) {
      var i = [].findIndex.call(anchors, function (a) { return "#" + a.id === location.hash; });
      if (i < 0) return;
      if (jump) { cur = i; window.scrollTo({ top: stopY(i), behavior: "instant" }); updateStack(); } else go(i);
    }
    layoutStack(); cur = nearest(); fromHash(true);
    window.addEventListener("load", function () { if (!anim) fromHash(true); });
    window.addEventListener("hashchange", function () { fromHash(false); });
    window.addEventListener("resize", function () {
      var keep = nearest(); // stay on the same section when the window changes size
      layoutStack();
      if (!anim && !touching && !snaps.matches) window.scrollTo({ top: stopY(keep), behavior: "instant" });
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutStack);
  }

  // ---------- Pictures fit their frames: the whole image, on a soft blurred copy of itself ----------
  document.querySelectorAll(".panel-media > img, .slide-img > img").forEach(function (img) {
    var bg = img.cloneNode(false);
    bg.className = "fit-bg";
    bg.alt = "";
    bg.setAttribute("aria-hidden", "true");
    img.parentNode.insertBefore(bg, img);
    img.parentNode.classList.add("fit");
  });

  // ---------- A reel that steps through the projects (home) ----------
  // Each dot fills while its project shows; when the fill finishes the reel moves on. Hovering holds it.
  document.querySelectorAll(".reel").forEach(function (reel) {
    var track = reel.querySelector(".reel-track");
    var slides = [].slice.call(track.children);
    var dots = reel.querySelector(".reel-dots");
    var n = slides.length, cur = 0;
    slides.forEach(function (s, k) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "Show " + s.querySelector(".slide-name").textContent);
      b.addEventListener("click", function (e) { e.stopPropagation(); show(k); });
      dots.appendChild(b);
    });
    var dotEls = dots.children;
    function show(k) {
      cur = (k + n) % n;
      track.style.transform = "translateX(" + (-100 * cur) + "%)";
      slides.forEach(function (s, j) {
        s.setAttribute("aria-hidden", j === cur ? "false" : "true");
        s.tabIndex = j === cur ? 0 : -1;
      });
      for (var j = 0; j < n; j++) dotEls[j].classList.remove("on", "run");
      void dots.offsetWidth;
      dotEls[cur].classList.add("on", "run");
    }
    dots.addEventListener("animationend", function () { show(cur + 1); });
    // phones: swipe the reel sideways
    var tx = null, ty = null;
    reel.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
    reel.addEventListener("touchend", function (e) {
      if (tx === null) return;
      var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
      tx = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) show(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });
    show(0);
  });

  // ---------- Tabs (about page): Who I am / Get in touch ----------
  var tabs = [].slice.call(document.querySelectorAll('.tabs [role="tab"]'));
  if (tabs.length) {
    var pick = function (id, remember) {
      tabs.forEach(function (t) {
        var on = t.getAttribute("aria-controls") === id;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      });
      if (remember) history.replaceState(null, "", id === "touch" ? "#contact" : location.pathname);
    };
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { pick(t.getAttribute("aria-controls"), true); });
      t.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        var next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        next.focus(); pick(next.getAttribute("aria-controls"), true);
      });
    });
    var fromHash = function () {
      if (location.hash === "#contact" || location.hash === "#letter") pick("touch");
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
  }

  // ---------- The letter (about page): folded to the height of the contact details until someone opens it ----------
  var letterCol = document.getElementById("letter");
  if (letterCol) {
    var more = letterCol.querySelector(".letter-more"), moreBtn = more.querySelector("button");
    var fold = function (shut) {
      letterCol.classList.toggle("shut", shut);
      moreBtn.setAttribute("aria-expanded", shut ? "false" : "true");
      moreBtn.textContent = shut ? "Read the full letter ↓" : "Show less ↑";
    };
    more.hidden = false; fold(true);
    letterCol.addEventListener("focusin", function (e) { // tabbing to a link in the folded part opens the letter
      if (letterCol.classList.contains("shut") && e.target.closest("p a") && e.target.matches(":focus-visible")) fold(false);
    });
    moreBtn.addEventListener("click", function () {
      var shut = !letterCol.classList.contains("shut"); fold(shut);
      // closing it from the bottom brings the reader back to the top of the letter
      if (shut && letterCol.getBoundingClientRect().top < 80) window.scrollTo({ top: letterCol.getBoundingClientRect().top + window.pageYOffset - 100, behavior: "instant" });
    });
    // "My letter to you" (here and on the home page) goes to about/#letter: the letter, already unfolded
    var toLetter = function (how) {
      pick("touch"); fold(false);
      if (how) window.scrollTo({ top: letterCol.getBoundingClientRect().top + window.pageYOffset - 96, behavior: how });
    };
    document.querySelector('.tabs a[href="#letter"]').addEventListener("click", function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault(); history.replaceState(null, "", "#letter");
      toLetter(reduce ? "instant" : "smooth"); document.getElementById("letter-title").focus({ preventScroll: true });
    });
    window.addEventListener("hashchange", function () { if (location.hash === "#letter") toLetter("instant"); });
    if (location.hash === "#letter") {
      var came = performance.getEntriesByType("navigation")[0], fresh = !came || came.type === "navigate" || came.type === "prerender";
      toLetter(fresh && "instant"); // on a reload or Back, the browser returns to where the reader was
      var stay = function () { if (fresh) toLetter("instant"); }; // the photo above can still push the letter down while the page loads
      ["wheel", "touchstart", "pointerdown", "keydown"].forEach(function (t) { window.addEventListener(t, function () { fresh = false; }, { passive: true, once: true }); });
      window.addEventListener("load", function () { stay(); setTimeout(stay, 150); setTimeout(function () { stay(); fresh = false; }, 500); });
    }
  }

  // ---------- Pinboard: click a card to open it ----------
  var poDlg = null;
  function calm() { return reduce || document.documentElement.getAttribute("data-fx") === "off"; }
  function flipTo(card, r) {
    var to = card.getBoundingClientRect();
    card.style.transform = "translate(" + (r.left - to.left) + "px," + (r.top - to.top) + "px) scale(" + (r.width / to.width) + "," + (r.height / to.height) + ")";
  }
  function pinClose() {
    if (!poDlg || !poDlg.open) return;
    var card = poDlg.querySelector(".po-card"), pin = poDlg._pin;
    if (calm() || !pin) { poDlg.close(); return; }
    card.classList.add("po-leave");
    poDlg.classList.add("closing");
    flipTo(card, (pin._home ? pin._home() : pin).getBoundingClientRect());
    setTimeout(function () {
      poDlg.close();
      poDlg.classList.remove("closing");
      card.style.transition = "none"; card.style.transform = ""; card.classList.remove("po-leave");
      card.getBoundingClientRect(); card.style.transition = "";
    }, 400);
  }
  // a copy of a pin's picture, clip or drawing; drawings get their own ids, so a colour can't point at a hidden one
  function pinMedia(m) {
    var from = m; m = from.tagName === "IMG" ? new Image() : from.cloneNode(true);
    if (from.tagName === "IMG") [].forEach.call(from.attributes, function (a) { if (!/^(srcset|sizes)$/.test(a.name)) m.setAttribute(a.name, a.value); }); // the full-size photo, not the board's small one
    m.removeAttribute("loading"); m.removeAttribute("style");
    if (m.classList.contains("art")) m.innerHTML = m.innerHTML.replace(/\bid="([^"]+)"/g, 'id="$1-open"').replace(/url\((&quot;)?#([^)&]+)(&quot;)?\)/g, "url(#$2-open)");
    if (m.tagName === "VIDEO") { m.muted = true; m.preload = "auto"; if (reduce) m.controls = true; }
    return m;
  }
  // several pieces under one pin: a strip to swipe or scroll through, with the words for the one that's showing
  function pinPile(pin, more, slides, media, body) {
    var strip = document.createElement("div"), nav = document.createElement("div"), now = document.createElement("div"), at = -1, goal = -1, goalAt = 0, settle, wheelAt = 0;
    strip.className = "po-strip"; nav.className = "po-nav"; now.className = "po-now"; now.setAttribute("aria-live", "polite");
    slides.forEach(function (s) {
      var it = document.createElement("div"), m = s.querySelector("img, video, .art") || pin.querySelector("img, video, .art");
      it.className = "po-item"; it.appendChild(pinMedia(m)); strip.appendChild(it);
    });
    nav.innerHTML = '<button type="button" aria-label="Previous">‹</button><span></span><button type="button" aria-label="Next">›</button>';
    var prev = nav.firstChild, count = nav.children[1], next = nav.lastChild;
    media.classList.add("many"); media.appendChild(strip); media.appendChild(nav); body.insertBefore(now, body.querySelector(".po-link")); // above a "Read it", if there is one
    function show(i) {
      if (i === at) return;
      at = i; now.innerHTML = "";
      [].forEach.call(slides[i].children, function (c) { if (!c.matches("img, video, .art")) now.appendChild(c.cloneNode(true)); });
      var old = body.querySelector("#po-title"), h = body.querySelector("h3"); if (old) old.removeAttribute("id"); if (h) h.id = "po-title";
      count.textContent = (i + 1) + " / " + slides.length; prev.disabled = i === 0; next.disabled = i === slides.length - 1;
      [].forEach.call(strip.children, function (it, k) {
        var v = it.querySelector("video"); if (!v) return;
        if (k === i && !reduce) { var go = v.play(); if (go) go.catch(function () { v.controls = true; }); } else v.pause();
      });
    }
    function go(i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      goal = i; goalAt = Date.now();
      strip.scrollTo({ left: i * strip.clientWidth, behavior: calm() ? "auto" : "smooth" }); show(i);
    }
    prev.addEventListener("click", function () { go(at - 1); });
    next.addEventListener("click", function () { go(at + 1); });
    strip.addEventListener("scroll", function () {
      clearTimeout(settle); settle = setTimeout(settled, 110);
    });
    function settled() { // on its way to a piece you asked for: wait until it gets there, so the words never fall behind
      if (!strip.clientWidth) return;
      if (goal >= 0 && Math.abs(strip.scrollLeft - goal * strip.clientWidth) > 2 && Date.now() - goalAt < 1500) { settle = setTimeout(settled, 60); return; }
      goal = -1; show(Math.round(strip.scrollLeft / strip.clientWidth));
    }
    strip.addEventListener("pointerdown", function () { goal = -1; });
    media.onwheel = function (e) { // a mouse wheel moves one piece at a time
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      e.preventDefault();
      if (Date.now() - wheelAt < 380) return;
      wheelAt = Date.now(); go(at + (e.deltaY > 0 ? 1 : -1));
    };
    poDlg._step = function (d) { go(at + d); };
    show(0);
  }
  function pinOpen(pin) {
    var more = pin.querySelector(".pin-more");
    if (!more) return;
    if (!poDlg) {
      poDlg = document.createElement("dialog");
      poDlg.className = "pin-open";
      poDlg.setAttribute("aria-labelledby", "po-title");
      poDlg.innerHTML = '<article class="po-card"><button class="po-close" type="button" aria-label="Close">×</button><div class="po-media"></div><div class="po-body"></div></article>';
      document.body.appendChild(poDlg);
      poDlg.querySelector(".po-close").addEventListener("click", pinClose);
      poDlg.addEventListener("click", function (e) { if (e.target === poDlg) pinClose(); });
      poDlg.addEventListener("cancel", function (e) { e.preventDefault(); pinClose(); });
      poDlg.addEventListener("close", function () {
        [].forEach.call(poDlg.querySelectorAll("video"), function (v) { v.pause(); });
        if (poDlg._pin && location.hash === "#" + poDlg._pin.getAttribute("data-pin")) history.replaceState(null, "", location.pathname + location.search);
      });
      poDlg.addEventListener("keydown", function (e) {
        if (!poDlg._step || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
        e.preventDefault(); poDlg._step(e.key === "ArrowRight" ? 1 : -1);
      });
    }
    var card = poDlg.querySelector(".po-card"), media = poDlg.querySelector(".po-media"), body = poDlg.querySelector(".po-body");
    media.className = "po-media"; media.innerHTML = ""; media.onwheel = null; body.innerHTML = ""; poDlg._step = null;
    var slides = [].slice.call(more.querySelectorAll(".po-slide"));
    if (slides.length) media.classList.add("many");
    else if (pin.classList.contains("note")) { media.classList.add("quote"); media.appendChild(pin.querySelector("q").cloneNode(true)); }
    else {
      var m = pin.querySelector("img, video, .art");
      if (m) media.appendChild(pinMedia(m));
    }
    [].forEach.call(more.children, function (c) { if (!c.classList.contains("po-slide")) body.appendChild(c.cloneNode(true)); });
    if (slides.length) pinPile(pin, more, slides, media, body);
    var h = body.querySelector("h3"); if (h) h.id = "po-title";
    card.style.setProperty("--pc", getComputedStyle(pin).getPropertyValue("--pc"));
    card.style.setProperty("--ar", getComputedStyle(pin).getPropertyValue("--ar") || "4 / 3");
    poDlg._pin = pin;
    var from = (pin._home && !pin.offsetWidth ? pin._home() : pin).getBoundingClientRect();
    document.dispatchEvent(new CustomEvent("pinopen", { detail: { pin: pin, body: body } }));
    poDlg.showModal();
    card.tabIndex = -1; card.focus({ preventScroll: true });
    card.scrollTop = 0;
    if (calm() || !from.width) return;
    card.style.transition = "none";
    card.classList.add("po-start");
    flipTo(card, from);
    card.getBoundingClientRect();
    requestAnimationFrame(function () {
      card.style.transition = ""; card.style.transform = ""; card.classList.remove("po-start");
    });
  }
  document.querySelectorAll(".board .pin").forEach(function (pin) {
    var more = pin.querySelector(".pin-more"), face = document.createElement("div"), inner = document.createElement("div");
    face.className = "pz"; inner.className = "pz-in"; // what shows on the card; in Fun Mode puzzle.js cuts it to the shape of a puzzle piece
    [].slice.call(pin.childNodes).forEach(function (n) { if (n !== more) inner.appendChild(n); });
    face.appendChild(inner); pin.insertBefore(face, pin.firstChild);
    if (!more) return;
    var t = more.querySelector("h3"), many = more.querySelectorAll(".po-slide").length, name = pin.querySelector("figcaption b") || t;
    pin.classList.add("can-open");
    pin.tabIndex = 0;
    pin.setAttribute("role", "button");
    pin.setAttribute("aria-haspopup", "dialog");
    if (name) pin.setAttribute("aria-label", "Open " + (many ? name.textContent + ", " + many + " pieces" : t.textContent));
    pin.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pinOpen(pin); }
    });
    pin.addEventListener("click", function () { if (!pin._moved) pinOpen(pin); });
  });

  // what the puzzle on that page (puzzle.js) needs from the cards
  window.Pins = { open: pinOpen, hide: function () { if (poDlg && poDlg.open) poDlg.close(); } };

  // a link to beyond/#research (any piece's data-pin) goes to that piece and opens it
  function pinFromHash() {
    if (!/^#[a-z0-9-]+$/.test(location.hash)) return;
    var pin = document.querySelector('.board .pin.can-open[data-pin="' + location.hash.slice(1) + '"]');
    if (!pin) return;
    pin.scrollIntoView({ block: "center", behavior: "instant" });
    setTimeout(function () { pin.scrollIntoView({ block: "center", behavior: "instant" }); pinOpen(pin); }, 450);
  }
  if (document.querySelector(".board")) { pinFromHash(); window.addEventListener("hashchange", pinFromHash); }

  // ---------- Palettes made of solid bands (they set --band-count): each word of a title takes a band, never a slice ----------
  var bandCount = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--band-count"), 10) || 0;
  if (bandCount) {
    document.querySelectorAll(".pagetitle, .hero h1, .about-hero h1, .project-hero h1, .notfound h1").forEach(function (el) {
      var nodes = [], walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n, total = 0, at = 0;
      while ((n = walker.nextNode())) { nodes.push(n); total += n.nodeValue.length; }
      if (!total) return;
      nodes.forEach(function (node) {
        var frag = document.createDocumentFragment();
        node.nodeValue.split(/(\s+)/).forEach(function (bit) {
          if (!bit) return;
          if (/^\s+$/.test(bit)) frag.appendChild(document.createTextNode(bit));
          else {
            var s = document.createElement("span");
            s.className = "bw"; s.textContent = bit;
            s.style.setProperty("--bc", "var(--band-" + Math.min(bandCount, Math.floor((at + bit.length / 2) / total * bandCount) + 1) + ")");
            frag.appendChild(s);
          }
          at += bit.length;
        });
        node.parentNode.replaceChild(frag, node);
      });
      el.classList.add("banded");
    });
  }

  if (!isHome) {
    if (document.getElementById("stack")) initStack(document.getElementById("stack"));
    return;
  }

  // ---------- Home: the name fills the width ----------
  var nameBox = document.querySelector(".bigname");
  var nameSpan = nameBox.querySelector("span");
  // Each letter is its own piece (so it can be knocked loose), painted with its slice of the colour sweep.
  var letters = [];
  (function () {
    var text = nameSpan.textContent;
    nameBox.setAttribute("aria-label", text);
    nameSpan.textContent = "";
    for (var i = 0; i < text.length; i++) {
      var c = document.createElement("span");
      c.setAttribute("aria-hidden", "true");
      if (text[i] === " ") { c.className = "ch sp"; c.textContent = "\u00a0"; }
      else { c.className = "ch"; c.textContent = text[i]; letters.push({ el: c, state: 0 }); }
      nameSpan.appendChild(c);
    }
    nameSpan.classList.add("split");
  })();
  function paintName() {
    var box = nameSpan.getBoundingClientRect();
    letters.forEach(function (l) {
      var r = l.el.getBoundingClientRect();
      l.el.style.backgroundSize = box.width + "px 100%";
      l.el.style.backgroundPosition = (box.left - r.left) + "px 0";
    });
  }
  function fitName() {
    nameBox.style.fontSize = "100px";
    var w = nameSpan.getBoundingClientRect().width;
    if (w) nameBox.style.fontSize = Math.min(100 * nameBox.clientWidth / w * 0.995, window.innerHeight * 0.12) + "px";
    paintName();
  }
  fitName();
  window.addEventListener("resize", fitName);
  // (the section stack re-measures after the name is fitted)
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitName);

  // ---------- Home: knock the letters of the name loose ----------
  // Touch a letter and it flies off, falls out of the bottom of the screen, then drops back in from the
  // top and lands in its place. Sweep across the whole name to clear it.
  if (!reduce && letters.length) {
    var layer = document.createElement("div");
    layer.className = "fly-layer";
    layer.setAttribute("aria-hidden", "true");
    // loose letters fly behind the section card (and the header), never over what someone is reading
    (nameBox.closest(".stack-pin") || document.body).appendChild(layer);
    var G = 2600, running = false, last = 0;
    var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
    var knock = function (l, vx, vy) {
      var r = l.el.getBoundingClientRect(), cs = getComputedStyle(nameBox);
      var f = document.createElement("span");
      f.className = "flyer";
      f.textContent = l.el.textContent;
      f.style.cssText = "left:" + r.left + "px;top:" + r.top + "px;width:" + r.width + "px;height:" + r.height + "px;font-size:" + cs.fontSize +
        ";letter-spacing:" + cs.letterSpacing + ";background-size:" + l.el.style.backgroundSize + ";background-position:" + l.el.style.backgroundPosition;
      layer.appendChild(f);
      l.el.classList.add("away");
      l.f = f; l.ox = r.left; l.oy = r.top; l.h = r.height;
      l.x = 0; l.y = 0; l.a = 0; l.vx = vx; l.vy = vy;
      l.va = vx * 0.35 + (Math.random() - 0.5) * 260;
      l.state = 1;
      touched();
      if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    };
    // a letter coming home that meets the cursor (moving or sitting still in its slot) bounces off it and goes round again
    var mx = null, my = null, lastMx = null, lastMy = null;
    var rebound = function (l, fr) {
      var dx = fr.left + fr.width / 2 - mx, side = Math.abs(dx) < 2 ? (Math.random() < 0.5 ? -1 : 1) : Math.sign(dx);
      var push = performance.now() - pt < 120 ? pvx * 0.3 : 0;
      l.vx = clamp(side * (180 + Math.random() * 220) + dx * 4 + push, -1200, 1200);
      l.vy = -(650 + Math.random() * 300);
      l.va = l.vx * 0.35 + (Math.random() - 0.5) * 200;
      l.state = 1;
    };
    var frame = function (now) {
      var dt = Math.min(0.033, (now - last) / 1000), busy = false;
      var cx0 = lastMx === null ? mx : lastMx, cy0 = lastMy === null ? my : lastMy;
      last = now;
      letters.forEach(function (l) {
        if (!l.state || l.state > 4) return;
        busy = true;
        var home, t, e;
        if (l.state === 1) {
          // flying, then falling out of the bottom of the screen
          l.vy += G * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.a += l.va * dt;
          if (l.oy + l.y > window.innerHeight + 30) {
            l.state = 2; l.wait = now + 150 + Math.random() * 550; l.f.style.visibility = "hidden";
          }
        } else if (l.state === 2) {
          // gone for a moment, then back in from just above the top
          if (now >= l.wait) {
            home = l.el.getBoundingClientRect();
            l.state = 3; l.t0 = now; l.f.style.visibility = "";
            l.sx = clamp(l.x, -l.ox, window.innerWidth - l.ox - home.width);
            l.sy = -l.oy - l.h - 10 - Math.random() * 60;
            l.sa = ((l.a % 360) + 540) % 360 - 180;
            l.T = Math.sqrt(2 * Math.max(60, home.top - (l.oy + l.sy)) / (G * 1.3)) * 1000;
          }
        } else if (l.state === 3) {
          // dropping back in, speeding up like it's falling, drifting over to its slot
          home = l.el.getBoundingClientRect();
          t = (now - l.t0) / l.T;
          if (t >= 1) { l.state = 4; l.t0 = now; l.a = 0; }
          else {
            e = 1 - Math.pow(1 - t, 3);
            l.x = l.sx + (home.left - l.ox - l.sx) * e;
            l.y = l.sy + (home.top - l.oy - l.sy) * t * t;
            l.a = l.sa * (1 - e);
          }
        }
        if (l.state === 4) {
          // a small bounce as it lands
          home = l.el.getBoundingClientRect();
          t = (now - l.t0) / 420;
          if (t >= 1) { l.f.remove(); l.f = null; l.el.classList.remove("away"); l.state = 0; return; }
          l.x = home.left - l.ox;
          l.y = home.top - l.oy - Math.abs(Math.sin(t * Math.PI * 2)) * (1 - t) * l.h * 0.12;
        }
        if ((l.state === 3 || l.state === 4) && mx !== null && !fxOff()) {
          var fr = { left: l.ox + l.x, top: l.oy + l.y, width: home.width, height: l.h };
          fr.right = fr.left + fr.width; fr.bottom = fr.top + fr.height;
          if (crosses(cx0, cy0, mx, my, fr)) rebound(l, fr);
        }
        l.f.style.transform = "translate(" + l.x + "px," + l.y + "px) rotate(" + l.a + "deg)";
      });
      lastMx = mx; lastMy = my;
      if (busy) requestAnimationFrame(frame); else { running = false; lastMx = lastMy = null; nextEffect(); }
    };
    // the cursor's path since the last move: every resting letter it crosses gets knocked
    var crosses = function (x0, y0, x1, y1, r) {
      var top = r.top + r.height * 0.12, bot = r.bottom - r.height * 0.08;
      var steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6));
      for (var i = 0; i <= steps; i++) {
        var x = x0 + (x1 - x0) * i / steps, y = y0 + (y1 - y0) * i / steps;
        if (x >= r.left && x <= r.right && y >= top && y <= bot) return true;
      }
      return false;
    };
    var px = null, py = null, pt = 0, pvx = 0, pvy = 0;
    document.addEventListener("pointerout", function (e) { if (!e.relatedTarget) mx = my = null; });
    window.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "touch") { mx = e.clientX; my = e.clientY; }
      if (e.pointerType === "touch" || fxOff()) return;
      var now = performance.now();
      if (px !== null && now - pt < 150) {
        var dt = Math.max(8, now - pt);
        pvx = 0.5 * pvx + 0.5 * ((e.clientX - px) / dt * 1000);
        pvy = 0.5 * pvy + 0.5 * ((e.clientY - py) / dt * 1000);
        var nb = nameBox.getBoundingClientRect();
        if (Math.max(px, e.clientX) >= nb.left && Math.min(px, e.clientX) <= nb.right &&
            Math.max(py, e.clientY) >= nb.top && Math.min(py, e.clientY) <= nb.bottom) {
          var x0 = px, y0 = py, x1 = e.clientX, y1 = e.clientY;
          letters.forEach(function (l) {
            if (l.state || !crosses(x0, y0, x1, y1, l.el.getBoundingClientRect())) return;
            if (MODES[mode] === "scatter") { burst(l, x1, y1); return; }
            if (MODES[mode] === "melt") { melt(l, x1, y1); return; }
            knock(l, clamp(pvx * 0.5 + (Math.random() - 0.5) * 160, -1500, 1500),
                     clamp(Math.min(pvy * 0.4, 200) - (420 + Math.random() * 380), -1500, 400));
          });
        }
      } else { pvx = pvy = 0; }
      px = e.clientX; py = e.clientY; pt = now;
    }, { passive: true });
    // a tap (or a click) pops a letter straight up
    nameBox.addEventListener("pointerdown", function (e) {
      if (fxOff()) return;
      letters.forEach(function (l) {
        var r = l.el.getBoundingClientRect();
        if (!(e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom)) return;
        if (l.state) return;
        if (MODES[mode] === "scatter") burst(l, e.clientX, e.clientY);
        else if (MODES[mode] === "melt") melt(l, e.clientX, e.clientY);
        else knock(l, (Math.random() - 0.5) * 500, -(750 + Math.random() * 300));
      });
    });

    // ---------- Three ways the name comes apart ----------
    // bounce (above), scatter (the letter bursts into dots that splash out and get sucked back in) and
    // melt (the letter turns to liquid, drips onto the section card and runs off its sides, then fills back up
    // from the bottom). As soon as every letter is whole again, the next effect takes over.
    var MODES = ["bounce", "scatter", "melt"], mode = 0, played = false;
    nameBox.setAttribute("data-effect", MODES[mode]);
    var touched = function () { played = true; };
    var nextEffect = function () {
      if (!played || letters.some(function (l) { return l.state; })) return;
      mode = (mode + 1) % MODES.length; played = false;
      nameBox.setAttribute("data-effect", MODES[mode]);
    };
    var card = document.querySelector("#stack .stack");
    var cv = document.createElement("canvas");
    cv.className = "fly-canvas";
    cv.hidden = true; // only on the page while something is drawn on it: it covers the whole window, so it slows scrolling even when empty
    layer.insertBefore(cv, layer.firstChild);
    var cx = cv.getContext("2d"), dpr = 1, parts = [], drops = [], canvasOn = false, lastC = 0;
    var sizeCanvas = function () {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(window.innerWidth * dpr); cv.height = Math.round(window.innerHeight * dpr);
    };
    sizeCanvas();
    // A letter drawn onto a small canvas exactly where it sits on the page (ink colour, same font).
    var glyph = function (l, base) {
      var r = l.el.getBoundingClientRect(), cs = getComputedStyle(l.el), fs = parseFloat(cs.fontSize);
      var ch = cs.textTransform === "uppercase" ? l.el.textContent.toUpperCase() : l.el.textContent;
      var pad = Math.ceil(fs * 0.2), ox = Math.floor(r.left) - pad, oy = Math.floor(r.top) - pad;
      var w = Math.ceil(r.width) + pad * 2 + 1, h = Math.ceil(r.height) + pad * 2 + 1;
      var font = cs.fontStyle + " " + cs.fontWeight + " " + fs + "px " + cs.fontFamily;
      var c = document.createElement("canvas");
      c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
      var x = c.getContext("2d", { willReadFrequently: true });
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.font = font;
      // the baseline where the page actually set the letter: a zero-size marker sitting on it
      if (base === undefined) { var mk1 = mark(l); base = mk1.getBoundingClientRect().top; mk1.remove(); }
      var m = x.measureText(ch), gx = r.left - ox, gy = base - oy;
      x.fillStyle = cs.color; x.fillText(ch, gx, gy);
      var data = x.getImageData(0, 0, c.width, c.height).data, top = h, bot = 0, cw = c.width;
      for (var yy = 0; yy < c.height; yy++) for (var xx = 0; xx < cw; xx += 2) if (data[(yy * cw + xx) * 4 + 3] > 100) {
        top = Math.min(top, yy / dpr); bot = Math.max(bot, yy / dpr); break;
      }
      var g = { c: c, data: data, w: w, h: h, ox: ox, oy: oy, gx: gx, gy: gy, mid: gx + m.width / 2, font: font, ch: ch,
                color: cs.color, fs: fs, r: r, top: top, bot: bot };
      // the coloured shadow that shows through the gaps when it melts, same as a knocked-out letter's
      g.sh = document.createElement("canvas"); g.sh.width = c.width; g.sh.height = c.height;
      var sx = g.sh.getContext("2d");
      sx.setTransform(dpr, 0, 0, dpr, 0, 0); sx.font = font; sx.filter = "blur(" + (1.5 * dpr).toFixed(1) + "px)"; sx.globalAlpha = 0.6;
      sx.fillStyle = nameGrad(sx, g); sx.fillText(ch, gx, gy);
      return g;
    };
    var mark = function (l) {
      var mk = document.createElement("i");
      mk.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
      return l.el.appendChild(mk);
    };
    // get every resting letter ready while the page is idle, so the first sweep doesn't stutter
    var warmQueued = false, whenIdle = window.requestIdleCallback || function (f) { return setTimeout(f, 300); };
    var warm = function () {
      if (warmQueued) return;
      warmQueued = true;
      whenIdle(function () {
        warmQueued = false;
        var todo = letters.filter(function (l) { return !l.state && !l.g; });
        var marks = todo.map(mark), bases = marks.map(function (mk) { return mk.getBoundingClientRect().top; });
        marks.forEach(function (mk) { mk.remove(); });
        todo.forEach(function (l, i) { l.g = glyph(l, bases[i]); });
        if (todo.length) {
          cx.save(); cx.globalAlpha = 0.01; stamp(todo[0].g.color, -20, -20, 4, 2, 0.5); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
          cx.drawImage(todo[0].g.sh, -400, -400); cx.restore(); cx.clearRect(-30, -30, 60, 60);
        }
      });
    };
    var inkAt = function (g, lx, ly) {
      var i = (Math.round(ly * dpr) * g.c.width + Math.round(lx * dpr)) * 4 + 3;
      return lx >= 0 && ly >= 0 && lx < g.w && ly < g.h && g.data[i] > 100;
    };
    // where a letter's canvas sits now (the name can move if the page scrolls)
    var place = function (l) {
      var r = l.el.getBoundingClientRect();
      l.o = { x: l.g.ox + r.left - l.g.r.left, y: l.g.oy + r.top - l.g.r.top };
    };
    // one ready-made dot per colour, stretched and turned for each drop: much cheaper than thousands of outlines
    var dots = {}, stamp = function (c, x, y, rx, ry, rot) {
      var d = dots[c], S = 12, q;
      if (!d) { d = dots[c] = document.createElement("canvas"); d.width = d.height = S * 2 + 2; q = d.getContext("2d"); q.fillStyle = c; q.beginPath(); q.arc(S + 1, S + 1, S, 0, Math.PI * 2); q.fill(); }
      var a = Math.cos(rot) * dpr / S, b = Math.sin(rot) * dpr / S;
      cx.setTransform(a * rx, b * rx, -b * ry, a * ry, x * dpr, y * dpr); cx.drawImage(d, -S - 1, -S - 1);
    };
    var startCanvas = function () {
      if (canvasOn) return;
      canvasOn = true; cv.hidden = false; lastC = performance.now(); cX = cY = null; requestAnimationFrame(tickC);
    };

    // -- scatter: the letter bursts into dots that splash out, hang a moment, then get sucked back in. The
    // cursor is solid to them the whole way: out, heading home, or already waiting in the letter
    var REACH = 24, cX = null, cY = null, cVx = 0, cVy = 0;
    // did the cursor and this dot meet since the last frame (dot was at x0, y0)? then the dot bounces off it
    var hitDot = function (p, x0, y0, now) {
      var ax = x0 - cX, ay = y0 - cY, bx = p.x - mx, by = p.y - my, R2 = REACH * REACH;
      var inside = ax * ax + ay * ay < R2, ux = bx - ax, uy = by - ay, nx = ax, ny = ay;
      if (!inside) {
        var a = ux * ux + uy * uy, b = ax * ux + ay * uy, q = b * b - a * (ax * ax + ay * ay - R2);
        if (a < 1e-6 || b >= 0 || q < 0) return false;
        var u = (-b - Math.sqrt(q)) / a;
        if (u > 1) return false;
        nx = ax + ux * u; ny = ay + uy * u;
      }
      var nl = Math.hypot(nx, ny);
      if (nl < 0.01) { nx = Math.random() - 0.5; ny = -1; nl = Math.hypot(nx, ny); }
      nx /= nl; ny /= nl;
      var vn = (p.vx - cVx) * nx + (p.vy - cVy) * ny, out = Math.max(-0.6 * vn, vn, 170 + Math.random() * 190), side = (Math.random() - 0.5) * 220;
      p.vx = clamp(p.vx + (out - vn) * nx - ny * side, -1500, 1500);
      p.vy = clamp(p.vy + (out - vn) * ny + nx * side, -1500, 1500);
      if (!inside) { p.x = mx + nx * (REACH + 0.5); p.y = my + ny * (REACH + 0.5); }
      if (p.s === 2) p.l.left++;
      p.t = Math.max(p.s === 0 ? p.t : 0, now + 260 + Math.random() * 380);
      p.s = 0;
      return true;
    };
    var burst = function (l, px, py) {
      if (l.state) return;
      var g = l.g || (l.g = glyph(l)), step = Math.max(2.2, g.fs / 46), now = performance.now(), n = 0;
      place(l);
      for (var yy = 0; yy < g.h; yy += step) for (var xx = 0; xx < g.w; xx += step) {
        if (!inkAt(g, xx, yy)) continue;
        var hx = xx + (Math.random() - 0.5) * step * 0.5, hy = yy + (Math.random() - 0.5) * step * 0.5;
        var X = l.o.x + hx, Y = l.o.y + hy, dist = Math.hypot(X - px, Y - py) || 1;
        var sp = (260 + Math.random() * 640) * (0.55 + 0.45 * Math.exp(-dist / (g.fs * 0.5)));
        var ang = Math.atan2(Y - py, X - px) + (Math.random() - 0.5) * 0.9;
        parts.push({ l: l, hx: hx, hy: hy, x: X, y: Y, s: 0, t: now + 650 + Math.random() * 450,
                     vx: Math.cos(ang) * sp + pvx * 0.3, vy: Math.sin(ang) * sp + clamp(pvy, -600, 600) * 0.2 - 220,
                     r: Math.max(1, g.fs / 80) * (0.8 + Math.random() * 0.5), c: g.color });
        n++;
      }
      if (!n) return;
      l.left = n; l.state = 6; l.el.classList.add("away");
      touched(); startCanvas();
    };

    // -- melt: the whole letter turns to liquid and falls, starting from where it was touched
    var melt = function (l, px, py) {
      if (l.state) return;
      var g = l.g || (l.g = glyph(l)), now = performance.now(), step = Math.max(2.5, g.fs / 34), n = 0;
      place(l);
      for (var yy = 0; yy < g.h; yy += step) for (var xx = 0; xx < g.w; xx += step) {
        if (!inkAt(g, xx, yy)) continue;
        var X = l.o.x + xx, Y = l.o.y + yy;
        drops.push({ x: X, y: Y, vx: pvx * 0.12 + (Math.random() - 0.5) * 70, vy: Math.random() * 80 - 10,
                     r: Math.max(1.1, g.fs / 60) * (0.75 + Math.random() * 0.6), s: 0, c: g.color,
                     hang: now + Math.hypot(X - px, Y - py) / g.fs * 170 + Math.random() * 130 });
        n++;
      }
      if (!n) return;
      // the mask is what's missing from the letter: all of it, until it fills back up
      var mk = function () { var c = document.createElement("canvas"); c.width = g.c.width; c.height = g.c.height; return c; }, mask = mk();
      l.m = { mask: mask, mx: mask.getContext("2d"), comp: mk(), tmp: mk(), dirty: true, t0: now + 1250, f: 0, held: 0, owed: 0, n: n };
      l.m.mx.setTransform(dpr, 0, 0, dpr, 0, 0); l.m.mx.fillStyle = "#000"; l.m.mx.fillRect(0, 0, g.w + 1, g.h + 1);
      l.state = 5; l.el.classList.add("gone");
      touched(); startCanvas();
    };
    // the name's colour sweep, rebuilt on a canvas for one letter (the same stops as --name-grad)
    var nameGrad = function (x, g) {
      var raw = getComputedStyle(document.documentElement).getPropertyValue("--name-grad"), nb = nameSpan.getBoundingClientRect();
      var am = raw.match(/linear-gradient\(\s*([\d.]+)deg/), a = (am ? parseFloat(am[1]) : 90) * Math.PI / 180;
      var dx = Math.sin(a), dy = -Math.cos(a), W = nb.width, H = g.r.height, L = Math.abs(W * dx) + Math.abs(H * dy);
      var mx0 = nb.left + W / 2 - g.ox, my0 = g.r.top + H / 2 - g.oy;
      var gr = x.createLinearGradient(mx0 - dx * L / 2, my0 - dy * L / 2, mx0 + dx * L / 2, my0 + dy * L / 2);
      var re = /(#[0-9a-f]{3,8}|rgba?\([^)]*\)|hsla?\([^)]*\))\s+([\d.]+)%/gi, s, n = 0;
      while ((s = re.exec(raw))) { gr.addColorStop(clamp(parseFloat(s[2]) / 100, 0, 1), s[1]); n++; }
      return n ? gr : g.color;
    };
    var compose = function (l) {
      var m = l.m, g = l.g, c = m.comp.getContext("2d"), t = m.tmp.getContext("2d"), W = m.comp.width, H = m.comp.height;
      c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, W, H); c.drawImage(g.sh, 0, 0);
      c.globalCompositeOperation = "destination-in"; c.drawImage(m.mask, 0, 0);
      t.globalCompositeOperation = "source-over"; t.clearRect(0, 0, W, H); t.drawImage(g.c, 0, 0);
      t.globalCompositeOperation = "destination-out"; t.drawImage(m.mask, 0, 0);
      c.globalCompositeOperation = "source-over"; c.drawImage(m.tmp, 0, 0);
      m.dirty = false;
    };
    var finishAll = function () {
      parts = []; drops = [];
      letters.forEach(function (l) {
        if (l.state === 5) { l.el.classList.remove("gone"); l.m = null; l.state = 0; }
        if (l.state === 6) { l.el.classList.remove("away"); l.state = 0; }
        l.g = null;
      });
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
      warm();
    };
    window.addEventListener("resize", function () { sizeCanvas(); finishAll(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { letters.forEach(function (l) { if (!l.state) l.g = null; }); warm(); });
    warm();
    new MutationObserver(finishAll).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-fx"] });

    var tickC = function (now) {
      var dt = Math.min(0.033, (now - lastC) / 1000), W = window.innerWidth, H = window.innerHeight, i, p, d;
      lastC = now;
      letters.forEach(function (l) { if (l.state === 5 || l.state === 6) place(l); });
      var st = card ? card.getBoundingClientRect() : { top: H + 99, left: 0, right: 0 };
      // dots: out and drifting (pushed around by the cursor), then sucked home, where they wait for the rest
      var solid = mx !== null && !fxOff(), whole = false;
      if (!solid) cX = cY = null;
      else {
        if (cX === null) { cX = mx; cY = my; cVx = cVy = 0; }
        if (dt > 0) { cVx = 0.4 * cVx + 0.6 * clamp((mx - cX) / dt, -1600, 1600); cVy = 0.4 * cVy + 0.6 * clamp((my - cY) / dt, -1600, 1600); }
      }
      for (i = parts.length - 1; i >= 0; i--) {
        p = parts[i];
        var ox = p.x, oy = p.y, hx = p.l.o.x + p.hx, hy = p.l.o.y + p.hy;
        if (p.s === 0) {
          var k = Math.exp(-2.6 * dt);
          p.vx *= k; p.vy = p.vy * k + 200 * dt;
          if (solid) {
            var ex = p.x - mx, ey = p.y - my, e2 = ex * ex + ey * ey;
            if (e2 < 6400 && e2 > 0.01) { var ed = Math.sqrt(e2), f = (1 - ed / 80) * 2400 * dt; p.vx += ex / ed * f; p.vy += ey / ed * f; }
          }
          p.x += p.vx * dt; p.y += p.vy * dt;
        } else if (p.s === 1) {
          // starts with whatever speed the dot already had, so there's no jerk when the pull takes over
          var tt = Math.min(1, (now - p.t0) / p.dur), t1 = 1 - tt, sn = Math.sin(Math.PI * tt), ddx = hx - p.sx, ddy = hy - p.sy;
          var ee = tt * tt, ev = tt * t1 * t1 * p.dur / 1000;
          sn *= sn * p.sw;
          p.x = p.sx + ddx * ee + p.v0x * ev - ddy * sn; p.y = p.sy + ddy * ee + p.v0y * ev + ddx * sn;
          if (dt > 0) { p.vx = (p.x - ox) / dt; p.vy = (p.y - oy) / dt; }
        } else { p.x = hx; p.y = hy; p.vx = p.vy = 0; }
        if (solid && hitDot(p, ox, oy, now)) continue;
        if (p.s === 0 && now >= p.t) {
          p.s = 1; p.sx = p.x; p.sy = p.y; p.v0x = p.vx; p.v0y = p.vy; p.t0 = now; p.dur = 600 + Math.random() * 320; p.sw = (Math.random() - 0.5) * 0.8;
        } else if (p.s === 1 && now - p.t0 >= p.dur) {
          p.s = 2;
          if (--p.l.left <= 0) whole = true;
        }
      }
      if (solid) { cX = mx; cY = my; }
      if (whole) letters.forEach(function (l) {
        if (l.state !== 6 || l.left > 0) return;
        l.state = 0; l.el.classList.remove("away");
        parts = parts.filter(function (q) { return q.l !== l; });
        if (l.el.animate) l.el.animate([{ transform: "scale(1.1)" }, { transform: "scale(1)" }], { duration: 240, easing: "ease-out" });
      });
      // liquid: drips fall, land on top of the section card, run off its sides and fall away
      for (i = drops.length - 1; i >= 0; i--) {
        d = drops[i];
        if (d.s === 0) {
          if (now < d.hang) { d.y += 6 * dt; continue; }
          var py0 = d.y;
          d.vy += 1900 * dt; d.vx *= Math.exp(-0.8 * dt); d.x += d.vx * dt; d.y += d.vy * dt;
          if (!d.off && d.x > st.left + 2 && d.x < st.right - 2 && py0 + d.r <= st.top + 1 && d.y + d.r >= st.top) {
            if (d.vy > 500 && Math.random() < 0.2)
              drops.push({ x: d.x, y: st.top - 2, vx: (Math.random() - 0.5) * 180, vy: -(120 + Math.random() * 200), r: d.r * 0.55, s: 0, c: d.c, hang: 0 });
            d.s = 1; d.vy = 0;
            d.dir = d.x < (st.left + st.right) / 2 ? -1 : 1;
            d.vx = d.vx * 0.3 + d.dir * (15 + Math.random() * 45);
          }
          if (d.y > H + 30 || d.x < -40 || d.x > W + 40) drops.splice(i, 1);
        } else {
          d.vx = clamp(d.vx + d.dir * 170 * dt, -360, 360); d.x += d.vx * dt; d.y = st.top - d.r * 0.55;
          if (d.x < st.left || d.x > st.right) { d.s = 0; d.off = true; d.vy = 30; }
        }
      }
      // melted letters: once the drips are clear, the liquid rises from the bottom until the letter is full. It
      // can't rise past a cursor resting in the letter: what's left spills out until the cursor moves
      letters.forEach(function (l) {
        if (l.state !== 5 || now < l.m.t0) return;
        var m = l.m, g = l.g, low = g.bot + 3, span = g.bot - g.top + 8, bx = g.r.left - g.ox, by = g.r.top - g.oy, bh = g.r.height;
        var lx = mx - l.o.x, ly = my - l.o.y, was = m.f, f = Math.min(1, was + dt), held = false, lim;
        if (solid && lx >= bx && lx <= bx + g.r.width && ly >= by + bh * 0.12 && ly <= by + bh * 0.92) {
          lim = 0.5 - Math.sin(Math.asin(1 - 2 * clamp((low - ly - 2) / span, 0, 0.97)) / 3); // how full it may get
          if (f >= lim) { held = true; f = Math.max(lim, was - 3.5 * dt); }
        }
        if (f >= 1) { l.state = 0; l.m = null; l.el.classList.remove("gone"); return; }
        var rise = function (q) { return q * q * (3 - 2 * q); }, up = rise(f), level = low - span * up;
        m.f = f; m.held += ((held ? 1 : 0) - m.held) * (1 - Math.exp(-9 * dt));
        if (held) {
          m.owed += m.n * (1.1 * dt + Math.max(0, rise(was) - up));
          var from = Math.min(level, low - span * rise(was));
          for (; m.owed >= 1; m.owed--) for (var k = 0; k < 8; k++) {
            var sx = k % 2 ? Math.random() * g.w : lx + (Math.random() + Math.random() - 1) * bh * 0.5, sy = from + Math.random() * (level - from + 5);
            if (!inkAt(g, sx, sy)) continue;
            drops.push({ x: l.o.x + sx, y: l.o.y + sy, vx: (sx < lx ? -1 : 1) * (30 + Math.random() * 190), vy: -(40 + Math.random() * 230),
                         r: Math.max(1.1, g.fs / 60) * (0.75 + Math.random() * 0.6), s: 0, c: g.color, hang: 0 });
            break;
          }
        }
        var wave = Math.max(2.4, g.fs * 0.022) * Math.max(1 - up, 0.6 * m.held);
        m.mx.globalCompositeOperation = "source-over"; m.mx.fillRect(0, 0, g.w + 1, g.h + 1);
        m.mx.globalCompositeOperation = "destination-out"; m.mx.beginPath(); m.mx.moveTo(0, g.h);
        for (var xx = 0; xx <= g.w + 3; xx += 3) m.mx.lineTo(xx, level + Math.sin(xx * 0.17 + now * 0.012) * wave);
        m.mx.lineTo(g.w + 3, g.h); m.mx.closePath(); m.mx.fill();
        m.dirty = true;
      });
      nextEffect();
      // draw
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
      letters.forEach(function (l) {
        if (l.state !== 5) return;
        if (l.m.dirty) compose(l);
        cx.drawImage(l.m.comp, l.o.x, l.o.y, l.g.w, l.g.h);
      });
      parts.forEach(function (p) { stamp(p.c, p.x, p.y, p.r, p.r, 0); });
      drops.forEach(function (d) {
        if (d.s === 1) { stamp(d.c, d.x, d.y, d.r * 1.6, d.r * 0.6, 0); return; }
        var str = 1 + Math.min(1.6, Math.hypot(d.vx, d.vy) / 700);
        stamp(d.c, d.x, d.y, d.r * str, d.r / Math.sqrt(str), Math.atan2(d.vy, d.vx));
      });
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (parts.length || drops.length || letters.some(function (l) { return l.state === 5; })) requestAnimationFrame(tickC);
      else { canvasOn = false; cx.clearRect(0, 0, W, H); cv.hidden = true; }
    };
  }

  // ---------- Home: small header name appears after the big one ----------
  function onScroll() {
    document.body.classList.toggle("home-top", nameBox.getBoundingClientRect().bottom > 64);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  // ---------- Home: section bars open into previews as you scroll ----------
  initStack(document.getElementById("stack"));

  // On the home page the name just scrolls back to the top.
  document.querySelector(".brand").addEventListener("click", function (e) {
    e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" });
  });

  if (document.fonts && document.fonts.load) document.fonts.load('700 1em "Atkinson Hyperlegible Next"').then(fitName, function () {});
})();
