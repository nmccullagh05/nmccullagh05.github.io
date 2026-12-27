// Portfolio page, Fun Mode: the projects are a deck of cards. Three are already dealt when the page opens.
// "Draw Three" does a trick and deals three more; no project comes up twice until all of them have been dealt.
// Clicking the draw pile spreads the whole deck so you can run the cursor along it and see each card.
// With Fun Mode off this file does nothing and the page is the plain grid of projects.
(function () {
  "use strict";
  var list = document.querySelector(".projects-page .mw-list");
  if (!list || !window.Promise) return;
  var html = document.documentElement, page = document.querySelector(".projects-page");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches, touch = window.matchMedia("(hover: none)").matches;
  function make(tag, cls, inner) { var e = document.createElement(tag); if (cls) e.className = cls; if (inner) e.innerHTML = inner; return e; }
  function mixed(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function between(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  // ---------- The cards, made from the projects already on the page ----------
  var RANK = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  var SUIT = [
    ["b", "M12 2C9 7 3 10 3 15a4.4 4.4 0 0 0 7.9 2.700C10.700 19.500 10 21 8.500 22h7c-1.500-1-2.200-2.500-2.400-4.300A4.400 4.400 0 0 0 21 15c0-5-6-8-9-13z"],
    ["r", "M12 21.500C6 16.500 2 13 2 8.300A5.300 5.300 0 0 1 12 5.800 5.300 5.300 0 0 1 22 8.300c0 4.700-4 8.200-10 13.200z"],
    ["b", "M12 2a4.600 4.600 0 0 0-4.100 6.700A4.700 4.700 0 1 0 10.900 16.300C10.700 18.700 10 20.700 8.500 22h7c-1.500-1.300-2.200-3.300-2.400-5.700a4.700 4.700 0 1 0 3-7.600A4.600 4.600 0 0 0 12 2z"],
    ["r", "M12 1.500 20 12l-8 10.500L4 12z"]
  ];
  var table = make("section", "table", '<div class="felt"><div class="felt-in"></div></div><div class="wrap table-row"><p class="table-tip"></p><div class="table-btns"><button class="btn primary t-shuffle" type="button">Draw Three</button></div></div><p class="sr-only" aria-live="polite"></p>');
  table.setAttribute("aria-label", "Projects as a deck of cards");
  table.hidden = true;
  var felt = table.querySelector(".felt"), plane = felt.firstChild, tip = table.querySelector(".table-tip"), say = table.querySelector(".sr-only");
  var bShuffle = table.querySelector(".t-shuffle");
  var spots = [0, 1, 2, 3].map(function () { var s = make("i", "t-spot"); s.setAttribute("aria-hidden", "true"); plane.appendChild(s); return s; });
  var pileBtn = make("button", "t-pile", "<span>View the deck</span>"); pileBtn.type = "button"; plane.appendChild(pileBtn);

  var deck = [].map.call(list.querySelectorAll("a.mw"), function (a, i) {
    var img = a.querySelector("img"), tag = a.querySelector(".mw-tag").textContent.trim(), suit = SUIT[i % 4];
    var mark = "<b>" + RANK[i] + '</b><svg viewBox="0 0 24 24"><path d="' + suit[1] + '" fill="currentColor"/></svg>';
    var el = make("a", "pc");
    el.href = a.getAttribute("href"); el.draggable = false; el.setAttribute("data-suit", suit[0]); el.setAttribute("data-id", a.id);
    el.innerHTML = '<span class="pc-in"><span class="pc-face"><span class="pc-mark" aria-hidden="true">' + mark + '</span><span class="pc-pic"></span>' +
      '<span class="pc-text"><span class="pc-tag"></span><strong></strong><span class="pc-p"></span></span><span class="pc-go">Open the walkthrough →</span>' +
      '<span class="pc-mark low" aria-hidden="true">' + mark + '</span></span><span class="pc-back" aria-hidden="true"></span></span>';
    var pic = make("img"); pic.alt = ""; pic.draggable = false; el.querySelector(".pc-pic").appendChild(pic);
    var cut = tag.indexOf(" · ");
    el.querySelector(".pc-tag").innerHTML = "<span></span><span></span>";
    el.querySelector(".pc-tag").firstChild.textContent = cut < 0 ? tag : tag.slice(0, cut); el.querySelector(".pc-tag").lastChild.textContent = cut < 0 ? "" : tag.slice(cut);
    el.querySelector("strong").innerHTML = a.querySelector("h3").innerHTML.replace(/\b[\w]+-[\w]+\b/g, '<span class="pc-nb">$&</span>'); el.querySelector(".pc-p").textContent = a.querySelector("p").textContent;
    var star = a.querySelector(".mw-star"); if (star) el.querySelector(".pc-face").appendChild(star.cloneNode(true));
    plane.appendChild(el);
    return { id: a.id, el: el, box: el.firstChild, pic: pic, src: img.getAttribute("data-card") || img.getAttribute("src"), title: a.querySelector("h3").textContent, star: !!star, x: 0, y: 0, r: 0, f: 0, s: 1, b: 0, z: i };
  });
  var N = deck.length;
  list.parentNode.insertBefore(table, list);
  function load(c) { if (!c.pic.getAttribute("src")) c.pic.src = c.src; return c.pic.decode ? c.pic.decode().catch(function () {}) : Promise.resolve(); }

  // ---------- Moving cards ----------
  // Each move is handed to the browser whole, so the graphics card slides finished cards around and nothing is redrawn on the way.
  // P: where the card is (x, y: its middle, r: turn, s: size). F: its flip (f: 0 face down, 1 face up, b: tilt away from you).
  // z: which card is on top. It's a real height above the table, so cards can change places without the page sorting them again.
  var KEYS = ["x", "y", "r", "f", "s", "b"], PART = { P: ["x", "y", "r", "s"], F: ["f", "b"] }, waits = [], rush = false, coming = null;
  var out = function (p) { return 1 - Math.pow(1 - p, 3); }, both = function (p) { return 0.5 - Math.cos(Math.PI * p) / 2; };
  function css(part, v) {
    return part === "P" ? "translate3d(" + (v.x - G.B / 2).toFixed(2) + "px," + (v.y - G.B * 0.7).toFixed(2) + "px," + v.z * 2 + "px) rotate(" + v.r.toFixed(2) + "deg) scale(" + v.s.toFixed(4) + ")"
      : "perspective(" + Math.round(G.B * 6) + "px) translateZ(" + (v.h || 0).toFixed(2) + "px) rotateX(" + v.b.toFixed(2) + "deg) rotateY(" + ((1 - v.f) * 180).toFixed(2) + "deg)";
  }
  // The face of a card that lies face down isn't drawn at all, which keeps a shuffle light. It's switched on a moment before the card turns over.
  function ready(c) { c.el.classList.remove("unseen"); }
  function side(c, part) { return part === "P" ? c.el : c.box; }
  function rested(c, part) { // the card's style once it has stopped
    side(c, part).style.transform = part === "F" && c.f === 1 && !c.b ? "none" : css(part, c);
    if (part === "F") { c.el.classList.toggle("down", c.f < 0.5); if (c.f > 0.5) ready(c); else if (!coming || coming.indexOf(c) < 0) c.el.classList.add("unseen"); }
  }
  function along(m, p) {
    p = between(p, 0, 1); if (m.path) return m.path(p);
    var e = m.ease(p), v = {};
    PART[m.part].forEach(function (k) { v[k] = m.from[k] + (m.to[k] - m.from[k]) * e; });
    if (m.arc && p < 1) v.y -= m.arc * Math.sin(Math.PI * e);
    if (m.part === "P") v.z = p > m.zAt || (!m.zAt && !m.wait) ? m.zTo : m.zFrom;
    return v;
  }
  function stop(c, part, end) { // freeze a move where it is, or jump to where it was going
    var m = c[part]; if (!m) return;
    var v = end ? along(m, 1) : along(m, ((m.anim.currentTime || 0) - m.wait) / m.ms);
    PART[part].forEach(function (k) { c[k] = v[k]; });
    if (part === "P") c.z = v.z;
    m.anim.onfinish = null; c[part] = null;
    if (end) rested(c, part);
    m.anim.cancel();
  }
  function place(c, v, z) { stop(c, "P"); if (c.box) stop(c, "F"); KEYS.forEach(function (k) { if (v[k] !== undefined) c[k] = v[k]; }); if (z !== undefined) c.z = z; rested(c, "P"); if (c.box) rested(c, "F"); }
  // o: z (when it starts), zAt (part of the way, 0 to 1), arc (how high it hops), ease
  function move(c, to, ms, wait, o) {
    o = o || {}; wait = wait || 0;
    if (to.f > 0.5) ready(c);
    if (reduce || rush) { var v = {}; KEYS.forEach(function (k) { v[k] = to[k] !== undefined ? to[k] : (k === "f" || k === "b" ? (c.F ? c.F.to[k] : c[k]) : (c.P ? c.P.to[k] : c[k])); }); place(c, v, o.z); return; }
    ["P", "F"].forEach(function (part) {
      if (!side(c, part) || !(PART[part].some(function (k) { return to[k] !== undefined; }) || (part === "P" && (o.arc || o.z !== undefined)))) return;
      if (!c[part] && !o.arc && (part === "F" || o.z === undefined || o.z === c.z) && PART[part].every(function (k) { return to[k] === undefined || Math.abs(to[k] - c[k]) < 0.01; })) return; // already there
      stop(c, part);
      var m = { part: part, from: {}, to: {}, ms: ms, wait: wait, ease: o.ease || both, arc: part === "P" ? o.arc || 0 : 0 };
      PART[part].forEach(function (k) { m.from[k] = c[k]; m.to[k] = to[k] === undefined ? c[k] : to[k]; });
      if (part === "P") { m.zFrom = c.z; m.zTo = o.z === undefined ? c.z : o.z; m.zAt = o.zAt || 0; }
      begin(c, m);
    });
  }
  function begin(c, m) {
    for (var i = 0, n = Math.max(2, Math.ceil(m.ms / 26)), steps = []; i <= n; i++) steps.push({ transform: css(m.part, along(m, i / n)) });
    m.anim = side(c, m.part).animate(steps, { duration: m.ms, delay: m.wait, fill: "both" });
    m.anim.onfinish = function () { stop(c, m.part, true); };
    c[m.part] = m;
  }
  function ride(c, path, ms) { // follow a path: path(0 to 1) gives the whole pose, z included
    var end = path(1);
    if (reduce || rush) { place(c, end, end.z); return; }
    ["P", "F"].forEach(function (part) {
      if (end[PART[part][0]] === undefined) return;
      stop(c, part); begin(c, { part: part, path: path, to: end, zTo: end.z, ms: ms, wait: 0 });
    });
  }
  function rest(ms) { return reduce || rush ? Promise.resolve() : new Promise(function (ok) { var w = { ok: ok }; w.t = setTimeout(function () { waits.splice(waits.indexOf(w), 1); ok(); }, ms); waits.push(w); }); }
  function hurry() { // a click on the table: everything under way jumps to its end, and so does the rest of the shuffle
    if (rush) return;
    rush = true;
    deck.forEach(function (c) { stop(c, "P", true); stop(c, "F", true); });
    waits.splice(0).forEach(function (w) { clearTimeout(w.t); w.ok(); });
  }
  function halt() { waits.splice(0).forEach(function (w) { clearTimeout(w.t); }); }

  // ---------- Sizes and places ----------
  var G = { B: 300 }; // W, H: the table. c: a dealt card's width. B: the width cards are drawn at (scaled down from there). up: a raised card's width.
  function measure() {
    var small = window.innerWidth < 700, top = table.getBoundingClientRect().top + window.scrollY;
    table.style.setProperty("--over", Math.round(top + table.querySelector(".table-row").offsetHeight + 4) + "px");
    var W = G.W = felt.clientWidth, H = G.H = felt.clientHeight, gap = small ? 12 : between(W * 0.022, 16, 34), pad = small ? 14 : 24;
    var row = Math.min((W - 2 * pad - 3 * gap) / 4, (H - 2 * pad) / 1.4), square = Math.min((W - 2 * pad - gap) / 2, (H - 2 * pad - gap) / 2.8);
    G.square = square > row; G.gap = gap;
    G.c = Math.floor(Math.min(G.square ? square : row, 330));
    G.up = Math.floor(Math.max(G.c, Math.min(W - 2 * pad, (H - 2 * pad) * (small ? 0.62 : 0.66) / 1.4, 300)));
    G.B = Math.max(G.c, G.up);
    G.cx = W / 2; G.cy = H / 2; G.deal = G.c / G.B;
    var cw = G.c, ch = cw * 1.4, wide = G.square ? 2 : 4, x0 = W / 2 - ((wide - 1) * (cw + gap)) / 2, y0 = G.square ? H / 2 - (ch + gap) / 2 : H / 2;
    G.at = [0, 1, 2, 3].map(function (i) { return { x: x0 + (i % wide) * (cw + gap), y: y0 + Math.floor(i / wide) * (ch + gap) }; });
    G.mix = small ? G.c * 0.74 : G.c; // a phone's table is narrow, so the deck is shuffled smaller there
    G.pile = G.at[0]; G.spots = G.at.slice(1);
    table.style.setProperty("--b", G.B + "px");
    spots.forEach(function (s, i) { s.style.width = cw + "px"; s.style.height = ch + "px"; s.style.transform = "translate(" + (G.at[i].x - cw / 2) + "px," + (G.at[i].y - ch / 2) + "px) translateZ(-2px)"; });
    pileBtn.style.width = cw + "px"; pileBtn.style.height = ch + "px"; pileBtn.style.transform = "translate(" + (G.pile.x - cw / 2) + "px," + (G.pile.y - ch / 2) + "px) translateZ(36px)"; // above the pile, below the dealt cards
    G.small = cw < 230;
    fitText();
  }
  // Words never run off a card. On a small dealt card only the title shows; otherwise the description goes first, then the title shrinks.
  function faces(small) { table.classList.toggle("t-small", small); }
  function fitText() {
    var was = table.classList.contains("t-small");
    [true, false].forEach(function (small) {
      faces(small);
      deck.forEach(function (c) {
        var t = c.el.querySelector(".pc-text"), key = small ? "--ks" : "--kf", k = 1;
        function over() { return t.scrollHeight > t.clientHeight + 1 || t.scrollWidth > t.clientWidth + 1; }
        var tag = c.el.querySelector(".pc-tag"), g = 1; // the small line stays on one line
        tag.style.setProperty("--kg", 1);
        while (tag.scrollWidth > tag.clientWidth + 0.5 && g > 0.7) { g -= 0.03; tag.style.setProperty("--kg", g.toFixed(2)); }
        if (!small) c.kg = g;
        c.el.style.setProperty(key, 1);
        if (!small) { c.el.classList.remove("short"); if (over()) c.el.classList.add("short"); }
        while (over() && k > 0.6) { k -= 0.04; c.el.style.setProperty(key, k.toFixed(2)); }
      });
    });
    deck.forEach(function (c) { c.el.querySelector(".pc-tag").style.setProperty("--kg", c.kg.toFixed(2)); });
    faces(was);
  }

  // ---------- Shuffles: each one starts and ends with the deck squared up at a point ----------
  function stack(i, at) { return { x: at.x - i * 0.45, y: at.y - i * 1.15, r: 0, f: 0, s: at.s || G.deal, b: 0 }; }
  function square(d, at, ms, step) { d.forEach(function (c, i) { move(c, stack(i, at), ms, i * (step || 0), { z: i, zAt: 0.5 }); }); return rest(ms * 0.86 + d.length * (step || 0)); }
  function mid() { return { x: G.cx, y: G.cy, s: G.mix / G.B }; }
  function room() { return Math.min(G.mix, (G.W - 20 - G.mix) / 1.9); } // how far a packet can swing out and stay on the table
  function high(part, low) { return Math.max(0, Math.min(G.mix * 0.95, G.cy + (low || 0) - G.mix * part - 16)); } // how high a card can hop before it leaves the table
  var tricks = {
    // two halves, corners together, cards falling one from each side
    riffle: async function (d) {
      var w = room(), half = Math.ceil(d.length / 2), low = d.slice(0, half), top = d.slice(half), mix = [];
      low.forEach(function (c, i) { var s = stack(i, mid()); move(c, { x: s.x - w * 0.66, y: s.y, r: 9, b: 8 }, 280); });
      top.forEach(function (c, i) { var s = stack(i, mid()); move(c, { x: s.x + w * 0.66, y: s.y, r: -9, b: 8 }, 280); });
      await rest(235);
      while (low.length || top.length) { if (low.length) mix.push([low.shift(), -1]); if (top.length) mix.push([top.shift(), 1]); }
      mix.forEach(function (m, i) { var s = stack(i, mid()); move(m[0], { x: s.x + m[1] * w * 0.34, y: s.y, r: m[1] * -3, b: 0 }, 210, i * 46, { z: i, arc: w * 0.16, ease: out }); });
      await rest(170 + mix.length * 46);
      d = mix.map(function (m) { return m[0]; });
      await square(d, mid(), 230);
      return d;
    },
    // the deck springs from one hand to the other
    spring: async function (d) {
      var w = room(), reach = Math.min(G.W * 0.3, w * 1.5, G.W / 2 - G.mix * 0.66 - 8), a = { x: G.cx - reach, y: G.cy + w * 0.12, s: mid().s }, b = { x: G.cx + reach, y: G.cy + w * 0.12, s: mid().s };
      d.forEach(function (c, i) { var s = stack(i, a); s.r = -10; move(c, s, 280); });
      await rest(230);
      var back = d.slice().reverse();
      back.forEach(function (c, i) { var s = stack(i, b); s.r = 10; move(c, s, 420, i * 48, { z: i, zAt: 0.5, arc: high(0.78, 0.12 * w) }); });
      await rest(370 + d.length * 48);
      await square(back, mid(), 250);
      return back;
    },
    // three packets trade places
    cut: async function (d) {
      var w = Math.min(room(), (G.W / 2 - G.mix * 0.87 - 6) / 0.95), n = Math.ceil(d.length / 3), p = [d.slice(0, n), d.slice(n, 2 * n), d.slice(2 * n)];
      function put(packet, dx, dy, r, base, ms, wait, arc) { packet.forEach(function (c, i) { var s = stack(i + base, mid()); s.x += dx * w; s.y += dy * w; s.r = r; move(c, s, ms, wait, { z: base + i, zAt: 0.5, arc: arc || 0 }); }); }
      put(p[0], 0, 0.1, 0, 0, 240, 0); put(p[1], -0.95, 0, -12, 4, 280, 0); put(p[2], 0.95, 0, 12, 8, 280, 60);
      await rest(295);
      put(p[2], -0.95, 0, -190, 0, 420, 0, Math.min(w * 0.5, high(0.87))); put(p[1], 0.95, 0, 190, 8, 420, 60, -Math.min(w * 0.3, high(0.87)));
      await rest(425);
      put(p[2], 0, 0, -180, 0, 260, 0); put(p[0], 0, 0, 0, 4, 260, 70); put(p[1], 0, 0, 180, 8, 260, 140);
      await rest(405);
      d.forEach(function (c) { stop(c, "P", true); c.r = 0; rested(c, "P"); }); // the back looks the same either way up
      return p[2].concat(p[0], p[1]);
    },
    // a spread across the table that turns over like dominoes and back
    ribbon: async function (d) {
      var row = await spread(d, "ribbon");
      await turnover(row, 1);
      await rest(170);
      await turnover(row, 0, 0.8);
      return scoop(row, G.pile); // straight back to the draw pile, ready to deal
    },
    // a hand fan, opened and snapped shut
    fan: async function (d) {
      var row = await spread(d, "fan");
      await turnover(row, 1);
      await rest(170);
      await turnover(row, 0, 0.8);
      return scoop(row, G.pile); // straight back to the draw pile, ready to deal
    }
  };
  var lastTrick = "";
  function pick(names, not) { names = names.filter(function (n) { return n !== not; }); return names[Math.floor(Math.random() * names.length)]; }

  // ---------- Spreads: where each card lies when the whole deck is out ----------
  var shapes = {
    ribbon: function (n) {
      var s = spreadScale(0.46), w = G.B * s, h = w * 1.4, L = w / 2 + 14, R = G.W - w / 2 - 14, bend = Math.min(26, G.H * 0.04), y = G.H - h / 2 - 18 - bend, a = [];
      R = Math.min(R, L + (n - 1) * w * 0.76); var off = (G.W - w / 2 - 14 - R) / 2;
      for (var i = 0; i < n; i++) { var t = i / (n - 1) * 2 - 1; a.push({ x: off + L + (R - L) * (t + 1) / 2, y: y + bend * t * t, r: t * 4, s: s }); }
      return a;
    },
    fan: function (n) {
      var s = spreadScale(0.44), h = G.B * s * 1.4, w = G.B * s, A = G.W < 700 ? 30 : 44, k0 = A * Math.PI / 180;
      var side = w / 2 * Math.cos(k0) + h / 2 * Math.sin(k0), spanX = Math.min(G.W / 2 - side - 12, G.H * 1.05), R = spanX / Math.sin(k0), a = [];
      var drop = R * (1 - Math.cos(k0)), foot = h / 2 * Math.cos(k0) + w / 2 * Math.sin(k0), y = Math.max(h / 2 + 12, G.H - 14 - foot - drop);
      for (var i = 0; i < n; i++) { var q = (i / (n - 1) * 2 - 1) * A, k = q * Math.PI / 180; a.push({ x: G.cx + R * Math.sin(k), y: y + R * (1 - Math.cos(k)), r: q, s: s }); }
      return a;
    },
    wave: function (n) {
      var a = shapes.ribbon(n), amp = Math.min(G.H * 0.07, 44);
      a.forEach(function (p, i) { var t = i / (n - 1) * Math.PI * 2; p.y = G.H - G.B * p.s * 0.7 - 24 - amp + amp * Math.sin(t); p.r = Math.cos(t) * 8; });
      var side = G.B * a[0].s * (0.5 + 0.7 * Math.sin(8 * Math.PI / 180)) + 10, fit = Math.min(1, (G.W / 2 - side) / (G.cx - a[0].x)); // the end cards are tilted, so they need a little more room
      a.forEach(function (p) { p.x = G.cx + (p.x - G.cx) * fit; p.y -= 4; });
      return a;
    }
  };
  function spreadScale(part) { return Math.min(G.H * part / (G.B * 1.4), G.W < 700 ? G.W * 0.34 / G.B : 1); }
  var homes = [], laid = [], long = 0; // homes: where the cards end up face up. laid: where they lie face down first. long: the spread's length in card widths.
  function onto(a, k) { // a point part of the way between two places in a spread
    k = between(k, 0, a.length - 1); var i = Math.min(Math.floor(k), a.length - 2), t = k - i, p = a[i], q = a[i + 1];
    return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, r: p.r + (q.r - p.r) * t, s: p.s + (q.s - p.s) * t };
  }
  function plan(name, n) {
    homes = shapes[name](n); long = 0;
    var w = G.B * homes[0].s; for (var i = 1; i < n; i++) long += Math.hypot(homes[i].x - homes[i - 1].x, homes[i].y - homes[i - 1].y) / w;
    // A card that turns over lands one width to the left, so the cards are laid a little closer together and further right to begin with.
    var first = Math.min((n - 1) / long, (n - 1) * 0.72);
    laid = homes.map(function (h, i) { return onto(homes, first + (n - 1 - first) * i / (n - 1)); });
  }
  // The deck is set down at the right and swept left, leaving a card at each place. The bottom card is left first, so every card lies over the one to its right.
  // Returns the cards from left to right.
  async function spread(d, name) {
    var n = d.length, row = d.slice().reverse(), a, ms = 640;
    plan(name, n); d.forEach(ready); a = laid[n - 1];
    d.forEach(function (c, j) { move(c, { x: a.x - j * 0.4, y: a.y - j * 0.8, r: a.r, s: a.s, f: 0, b: 0 }, 360, 0, { z: j }); });
    await rest(350);
    row.forEach(function (c, i) {
      var j = n - 1 - i;
      ride(c, function (p) { var k = (n - 1) * (1 - both(p)), v = onto(laid, Math.max(i, k)), up = between((k - i) / 2, 0, 1) * j; v.x -= up * 0.4; v.y -= up * 0.8; v.z = j; return v; }, ms);
    });
    await rest(ms - 10);
    return row;
  }
  // Turning the spread over. The end card is lifted by its free edge and tips over the edge it rests on, which tips the next one, and so on.
  // A card's angle depends only on how far the front of the wave is from that edge, so each card keeps leaning on its neighbour all the way across.
  function lean(u) { return between(u < 0 ? u : u + 0.22 * u * u, -Math.PI / 2, Math.PI / 2); } // -90 degrees: not lifted yet. 0: upright. 90: over. It falls a little faster than it's lifted.
  var FALL = (Math.sqrt(1 + 0.88 * Math.PI / 2) - 1) / 0.44;
  function turnover(row, up, pace) { // up: 1 turns the cards face up, from right to left. 0 turns them back, from left to right.
    var n = row.length, w = G.B * homes[0].s, run = Math.max(long - 0.5, 0.4), far = run + Math.PI / 2 + FALL, ms = Math.round((430 + 88 * far) * (pace || 1));
    row.forEach(function (c, i) {
      var a = laid[i], h = homes[i], ka = a.r * Math.PI / 180, kh = h.r * Math.PI / 180, wait = run * (up ? n - 1 - i : i) / (n - 1);
      var edge = { x0: a.x - w / 2 * Math.cos(ka), y0: a.y - w / 2 * Math.sin(ka), x1: h.x + w / 2 * Math.cos(kh), y1: h.y + w / 2 * Math.sin(kh) }; // the edge it tips over
      ride(c, function (p) {
        if (p >= 1) return up ? { x: h.x, y: h.y, r: h.r, s: h.s, f: 1, b: 0, z: i } : { x: a.x, y: a.y, r: a.r, s: a.s, f: 0, b: 0, z: n - 1 - i };
        var q = lean(far * p * (0.72 + 0.28 * p) - Math.PI / 2 - wait), over = q > 0, g = both(up ? p : 1 - p);
        if (!up) q = -q;
        var r = a.r + (h.r - a.r) * g, k = r * Math.PI / 180, half = w / 2 * Math.sin(q);
        return { x: edge.x0 + (edge.x1 - edge.x0) * g - half * Math.cos(k), y: edge.y0 + (edge.y1 - edge.y0) * g - half * Math.sin(k), r: r, s: h.s,
          f: q / Math.PI + 0.5, b: 0, h: G.B / 2 * Math.cos(q), z: (over ? n : 0) + (over === !!up ? i : n - 1 - i) };
      }, ms);
    });
    return rest(ms - 10);
  }
  // Pushing a face-down spread back into a pile, from the right end. Returns the pile from the bottom up.
  async function scoop(row, at) {
    var n = row.length, ms = 520;
    row.forEach(function (c, i) {
      var j = n - 1 - i, t = stack(j, at);
      ride(c, function (p) {
        var v = onto(laid, Math.min(i, (n - 1) * (1 - both(between(p / 0.8, 0, 1))))), g = both(between((p - 0.2) / 0.8, 0, 1));
        return { x: v.x + (t.x - v.x) * g, y: v.y + (t.y - v.y) * g, r: v.r * (1 - g), s: v.s + (t.s - v.s) * g, z: j };
      }, ms);
    });
    await rest(ms - 10);
    return row.slice().reverse();
  }

  // ---------- The two views ----------
  var view = "", hand = [], order = [], queue = [], raised = -1, spreadType = "";
  function on() { return html.getAttribute("data-fx") !== "off"; }
  function nextThree() {
    // the first hand comes from the starred projects; after that every project is dealt once before any comes back
    if (queue.length < 3) {
      var rest = mixed(deck).filter(function (c) { return queue.indexOf(c) < 0; }), lead = hand.length ? rest.filter(function (c) { return hand.indexOf(c) < 0; }) : rest.filter(function (c) { return c.star; }).slice(0, 3);
      queue = queue.concat(lead, rest.filter(function (c) { return lead.indexOf(c) < 0; }));
    }
    return queue.splice(0, 3);
  }
  function reachable(cards) {
    deck.forEach(function (c) { var y = cards.indexOf(c) >= 0; c.el.tabIndex = y ? 0 : -1; c.el.classList.toggle("live", y); if (y) c.el.removeAttribute("aria-hidden"); else c.el.setAttribute("aria-hidden", "true"); });
  }
  function setView(v) {
    view = v; table.setAttribute("data-view", v);
    pileBtn.hidden = v !== "deal";
    tip.textContent = v === "deal" ? "Pick a card to open that project." : v === "deck" ? (touch ? "Slide along the cards, then tap one to open it." : "Move along the cards to see each one. Click a card to open it.") : (touch ? "Tap" : "Click") + " the table to speed this up.";
  }
  function ids(a) { return a.map(function (c) { return c.id; }); }
  function cards(a) { return (a || []).map(function (id) { return deck.filter(function (c) { return c.id === id; })[0]; }).filter(Boolean); }
  function remember() { try { sessionStorage.setItem("table", JSON.stringify({ view: view, hand: ids(hand), queue: ids(queue), shape: spreadType })); } catch (e) {} }
  function handText() { say.textContent = "Three cards dealt: " + hand.map(function (c) { return c.title; }).join(". ") + "."; }
  function tilt(k) { return [-1.2, 0.7, -0.5][k]; }
  // the next hand is picked before the shuffle, so its pictures are ready when the cards turn over
  function choose() { coming = nextThree(); coming.forEach(function (c) { load(c); ready(c); }); }
  async function deal() {
    if (!coming) choose();
    hand = coming; coming = null;
    var under = order.filter(function (c) { return hand.indexOf(c) < 0; });
    order = under.concat(hand); // the three are on top, the one for the farthest place first
    var ready = Promise.all(hand.map(load));
    if (order.every(function (c) { return !c.f && Math.hypot(goal(c).x - G.pile.x, goal(c).y - G.pile.y) < 20; })) order.forEach(function (c, i) { place(c, stack(i, G.pile), i); }); // already there
    else await square(order, G.pile, 320);
    faces(G.small);
    if (!reduce && !rush) await Promise.race([ready, new Promise(function (ok) { setTimeout(ok, 1200); })]);
    hand.forEach(function (c, k) { // the farthest place is dealt first, then the middle, then the closest
      var turn = 2 - k, wait = turn * 170;
      move(c, { x: G.spots[k].x, y: G.spots[k].y, r: tilt(k) }, 480, wait, { z: 20 + turn, arc: G.c * 0.12, ease: out });
      move(c, { f: 1 }, 380, wait + 100);
    });
    await rest(480 + 2 * 170 + 30);
    dealt(); loadRest();
  }
  function dealt() { setView("deal"); reachable(hand); handText(); remember(); }
  function loadRest() { // the other pictures load one at a time while the table is still
    var left = deck.filter(function (c) { return !c.pic.getAttribute("src"); });
    (function more() { if (left.length && on()) load(left.shift()).then(function () { setTimeout(more, 60); }); })();
  }
  async function gather(at) { // back into one pile
    var many = view === "deck";
    lower(); reachable([]); setView("busy");
    if (many) { // the whole spread turns face down again, then it's pushed together
      var away = order.filter(function (c, i) { return !near(c, homes[i], i); });
      order.forEach(function (c, i) { if (away.indexOf(c) >= 0) move(c, { x: homes[i].x, y: homes[i].y, r: homes[i].r, s: homes[i].s }, 170, 0, { z: i, ease: out }); });
      if (away.length) await rest(165);
      await turnover(order, 0, 0.7);
      order = await scoop(order, at);
      return;
    }
    order.filter(function (c) { return c.f > 0.5; }).forEach(function (c, i) { move(c, { f: 0, b: 0 }, 300, i * 45); });
    await rest(60);
    order.forEach(function (c, i) { var t = stack(i, at); delete t.f; delete t.b; move(c, t, 400, 0, { z: i, zAt: 0.45 }); });
    await rest(350);
  }
  async function shuffle(names) {
    lastTrick = pick(names, lastTrick);
    order = await tricks[lastTrick](order);
  }
  async function again() { // Draw Three, from three cards or from the whole spread
    var all = view === "deck";
    choose();
    await gather(mid());
    if (reduce) order = mixed(order); else await shuffle(all ? ["riffle", "spring", "cut"] : ["ribbon", "riffle", "spring", "fan", "cut"]);
    await deal();
  }
  async function show() { // View the deck
    if (view === "deal") await gather(G.pile);
    reachable([]); deck.forEach(load);
    faces(false);
    spreadType = pick(["ribbon", "fan", "wave"], spreadType);
    if (!shown) { spreadType = "ribbon"; shown = true; }
    order = await spread(order, spreadType);
    await turnover(order, 1);
    order.forEach(function (c, i) { c.home = homes[i]; });
    setView("deck"); reachable(order); remember(); say.textContent = "The whole deck is spread out: " + N + " projects.";
  }
  var shown = false;

  // One thing at a time. Pressing a button mid-shuffle hurries the shuffle along, then does what was asked.
  var busy = false, next = null, turn = 0;
  function act(fn) {
    if (busy) { hurry(); next = fn; return; }
    busy = true; rush = false; table.classList.add("busy");
    var mine = turn;
    fn().then(done, function () { if (mine === turn) start(); }); // if anything ever goes wrong, just lay out three cards
    function done() { if (mine !== turn) return; busy = false; rush = false; table.classList.remove("busy"); if (stale) { stale = false; settle(); } if (next) { var f = next; next = null; act(f); } }
  }

  // ---------- Running along the spread ----------
  function homeOf(i) { return order[i].home; }
  function inside(p, w, px, py) { var k = -p.r * Math.PI / 180, dx = px - p.x, dy = py - p.y, x = dx * Math.cos(k) - dy * Math.sin(k), y = dx * Math.sin(k) + dy * Math.cos(k); return Math.abs(x) <= w / 2 && Math.abs(y) <= w * 0.7; }
  function under(px, py) { for (var i = N - 1; i >= 0; i--) if (inside(homeOf(i), G.B * homeOf(i).s, px, py)) return i; return -1; }
  function raisedAt(i) { var h = homeOf(i), s = G.up / G.B, half = G.up / 2 + 8, tall = G.up * 0.7 + 10; return { x: between(h.x, half, G.W - half), y: between(h.y - G.B * h.s * 0.7 - G.up * 0.6, tall, G.H - tall), r: 0, s: s, b: 0, f: 1 }; }
  // One shadow is shared by whichever card is raised, so a card never has to be redrawn to cast it.
  var lift = { el: make("i", "pc-lift"), box: null, x: 0, y: 0, r: 0, s: 1, z: 59, P: null }; lift.el.setAttribute("aria-hidden", "true"); plane.appendChild(lift.el);
  function goal(c) { return c.P ? c.P.to : c; }
  function near(c, t, z) { var g = goal(c); return Math.abs(g.x - t.x) < 0.3 && Math.abs(g.y - t.y) < 0.3 && Math.abs(g.r - t.r) < 0.05 && Math.abs(g.s - t.s) < 0.001 && (c.P ? c.P.zTo : c.z) === z; }
  function raise(i) {
    if (view !== "deck" || i === raised) return;
    raised = i; table.classList.toggle("has-up", i >= 0); lift.el.classList.toggle("on", i >= 0);
    order.forEach(function (c, j) {
      var h = homeOf(j), d = j - i, push = i < 0 || !d ? 0 : (d < 0 ? -1 : 1) * G.B * h.s * 0.13 * Math.exp(-(Math.abs(d) - 1) / 1.6);
      var t = j === i ? raisedAt(i) : { x: between(h.x + push, G.B * h.s / 2, G.W - G.B * h.s / 2), y: h.y, r: h.r, s: h.s };
      delete t.f; delete t.b;
      if (j === i) { stop(c, "P"); place(lift, { x: c.x, y: c.y, r: c.r, s: c.s }, 59); move(lift, t, 230, 0, { ease: out }); }
      c.el.classList.toggle("up", j === i);
      var z = j === i ? 60 : j;
      if (!near(c, t, z)) move(c, t, 230, 0, { ease: out, z: z });
    });
  }
  function lower() { // drop the raised card without moving it (something else is about to)
    if (raised < 0) return;
    raised = -1; table.classList.remove("has-up"); lift.el.classList.remove("on"); deck.forEach(function (c) { c.el.classList.remove("up"); });
  }
  function spot(e) { var r = felt.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function follow(e) {
    if (view !== "deck" || busy) return;
    var p = spot(e), i = under(p[0], p[1]);
    if (i < 0 && raised >= 0 && inside(raisedAt(raised), G.up, p[0], p[1])) return; // still on the raised card
    if (i < 0 && e.pointerType !== "mouse") return;
    raise(i);
  }
  var press = null, hurried = false; // hurried: the last press only sped a shuffle up, so its click opens nothing
  felt.addEventListener("pointermove", function (e) { if (press && !press.done) press.far = press.far || Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10; if (e.pointerType === "mouse" || (press && !press.done)) follow(e); });
  felt.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse" && view === "deck" && !busy && !felt.contains(document.activeElement)) raise(-1); });
  felt.addEventListener("pointerdown", function (e) {
    hurried = busy;
    if (busy) { hurry(); return; }
    press = { x: e.clientX, y: e.clientY, up: raised, far: false, touch: e.pointerType !== "mouse", at: Date.now() };
    follow(e);
  });
  ["pointerup", "pointercancel"].forEach(function (n) { window.addEventListener(n, function () { if (press) press.done = true; }); });
  felt.addEventListener("click", function (e) {
    var a = e.target.closest(".pc");
    if (busy || hurried) { hurried = false; if (a) e.preventDefault(); return; }
    if (view !== "deck" || !e.detail) return; // a key press on a focused card just follows its link
    var was = press; if (!was) return;
    var here = raised < 0 ? null : order[raised].el;
    // a finger's first tap raises a card, the next one opens it; sliding never opens one
    if (was.far || (was.touch && was.up !== raised) || !here) { e.preventDefault(); return; }
    if (a !== here) { e.preventDefault(); var p = spot(e); if (under(p[0], p[1]) === raised || inside(raisedAt(raised), G.up, p[0], p[1])) here.click(); }
  });
  felt.addEventListener("focusin", function (e) { var a = e.target.closest(".pc"); if (a && view === "deck" && !busy && !(press && Date.now() - press.at < 700)) raise(order.findIndex(function (c) { return c.el === a; })); });
  felt.addEventListener("keydown", function (e) {
    if (view !== "deck" || busy) return;
    var i = order.findIndex(function (c) { return c.el === document.activeElement; }), to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: N - 1 }[e.key];
    if (e.key === "Escape") { raise(-1); return; }
    if (to === undefined || i < 0) return;
    e.preventDefault(); order[between(to, 0, N - 1)].el.focus({ preventScroll: true });
  });
  felt.addEventListener("dragstart", function (e) { e.preventDefault(); });

  // The top of the draw pile opens a little under the cursor.
  function peek(open) {
    if (view !== "deal" || busy) return;
    var pile = order.slice(0, N - 3), n = pile.length;
    pile.slice(-3).forEach(function (c, k) { var s = stack(n - 3 + k, G.pile); if (open) { s.r = [-7, -2, 4][k]; s.x += [-0.05, 0, 0.04][k] * G.c; s.y -= [0.01, 0.03, 0.02][k] * G.c; } move(c, s, 200, 0, { ease: out }); });
  }
  if (!touch) { pileBtn.addEventListener("pointerenter", function () { peek(true); }); pileBtn.addEventListener("pointerleave", function () { peek(false); }); }

  // ---------- Buttons, Fun Mode and the window ----------
  bShuffle.addEventListener("click", function () { act(again); });
  pileBtn.addEventListener("click", function () { act(show); });
  function settle() { // put everything where it belongs without a show (when the page opens, or after a resize)
    measure(); faces(view === "deal" && G.small);
    if (view === "deal") order.forEach(function (c, i) {
      var k = hand.indexOf(c);
      if (k < 0) place(c, stack(i, G.pile), i); else place(c, { x: G.spots[k].x, y: G.spots[k].y, r: tilt(k), f: 1, s: G.deal, b: 0 }, 20 + k);
    });
    if (view === "deck") { lower(); plan(spreadType, N); order.forEach(function (c, i) { c.home = homes[i]; place(c, { x: homes[i].x, y: homes[i].y, r: homes[i].r, s: homes[i].s, f: 1, b: 0 }, i); }); }
  }
  function start() {
    turn++; halt(); lower(); busy = false; next = null; rush = false; hand = []; queue = []; coming = null; view = "";
    table.classList.remove("busy");
    var play = on(), was = !table.hidden; table.hidden = !play; page.classList.toggle("dealt", play);
    if (!play) { if (was) window.dispatchEvent(new Event("resize")); return; } // the grid packs itself again
    // three cards are already out: the ones this person had last time they were here, or three starred projects
    var old = null, nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0], back = first && nav && nav.type === "back_forward";
    first = false;
    try { old = JSON.parse(sessionStorage.getItem("table")); } catch (e) {}
    if (old) { hand = cards(old.hand); queue = cards(old.queue); spreadType = shapes[old.shape] ? old.shape : ""; shown = !!spreadType; }
    if (hand.length !== 3) { hand = []; queue = []; hand = nextThree(); }
    order = mixed(deck).filter(function (c) { return hand.indexOf(c) < 0; }).concat(hand);
    hand.forEach(load);
    setView(back && old && old.view === "deck" && spreadType ? "deck" : "deal"); settle();
    if (view === "deck") reachable(order); else dealt();
    if (document.readyState === "complete") loadRest(); else window.addEventListener("load", function () { setTimeout(loadRest, 200); });
  }
  var first = true, stale = false, seen = "", wait = 0;
  function size() { return window.innerWidth + "x" + (window.innerWidth < 700 ? "" : window.innerHeight); }
  window.addEventListener("resize", function () { clearTimeout(wait); wait = setTimeout(function () { if (!on() || size() === seen) return; seen = size(); if (busy) { hurry(); stale = true; } else settle(); }, 90); });
  document.addEventListener("fxchange", function () { if (on() === table.hidden) start(); });
  seen = size(); start();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (on()) fitText(); });
})();
