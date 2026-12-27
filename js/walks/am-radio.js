// AM radio walkthrough. The scope screens and the breadboard are my own photos (screens straightened);
// the 400-800 kHz points are my measured data. Everything else is drawn from the circuit's equations.
(function () {
  var BLUE = "#76c3ef", YELLOW = "#ecd77a", RED = "#ff7a9a", GREEN = "#62d2b0", PURPLE = "#b8a4f4",
      DIM = "#aaa296", FG = "#efe9df", EDGE = "#3a352f", WALL = "#5a534a", INK = "#12110f";
  var IMG = "../../img/am-radio/";
  var L = 220e-6, STATION = 600e3;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var phone = window.matchMedia("(max-width: 820px)");
  function still() { return reduce; } // walkthroughs move with Fun Mode on or off
  function F(n) { return phone.matches ? Math.round(n * 1.4) : n; } // text sizes: larger on a phone
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function set(n, a) { for (var k in a) n.setAttribute(k, a[k]); return n; }
  function f0(pF) { return 1 / (2 * Math.PI * Math.sqrt(L * pF * 1e-12)); }
  function audio(u) { return 0.65 * Math.sin(2 * Math.PI * 2 * u) + 0.35 * Math.sin(2 * Math.PI * 5 * u + 1); } // -1 to 1

  function wave(fn, x0, x1, yMid, amp, n) {
    var d = "";
    for (var i = 0; i <= n; i++) { var u = i / n; d += (i ? "L" : "M") + (x0 + (x1 - x0) * u).toFixed(1) + "," + (yMid - amp * fn(u)).toFixed(1); }
    return d;
  }
  function path(c, d, color, w, g, more) {
    var a = { d: d, fill: "none", stroke: color, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" };
    for (var k in more) a[k] = more[k];
    return c.el("path", a, g);
  }
  // Text on a dark pill, for labels that sit on a photo.
  function pill(c, x, y, str, color, anchor, g) {
    var fs = F(15), w = str.length * fs * 0.54 + 18, h = fs + 13, x0 = anchor === "end" ? x - w : anchor === "middle" ? x - w / 2 : x;
    c.el("rect", { x: x0, y: y - h / 2, width: w, height: h, rx: 7, fill: INK, opacity: 0.9, stroke: color, "stroke-width": 1 }, g);
    c.text(x0 + w / 2, y + fs * 0.35, str, { fill: color, "font-size": fs, "text-anchor": "middle" }, g);
  }
  function note(c, x, y, str, color, g, anchor, size) {
    return c.text(x, y, str, { fill: color, "font-size": F(size || 17), "text-anchor": anchor || "middle", stroke: INK, "stroke-width": 5, "paint-order": "stroke", "stroke-linejoin": "round" }, g);
  }
  // Parts of a scene that appear as the reader scrolls.
  function part(c, at) { var g = c.soft(c.el("g", {}), "opacity .45s"); g.style.opacity = 0; (c.data.parts = c.data.parts || []).push([at, g]); return g; }
  function showParts(c, p) { (c.data.parts || []).forEach(function (q) { q[1].style.opacity = p >= q[0] ? 1 : 0; }); }
  function first(self, c, p) { if (!c.data.ran) { c.data.ran = true; self.update(c, p); } }

  // ---------- Controls over the stage ----------
  function controls(c, html) { var b = document.createElement("div"); b.className = "controls scene-html"; b.innerHTML = html; c.stage.appendChild(b); return b; }
  function seg(label, items, on) {
    return '<div class="seg" role="group" aria-label="' + label + '">' + items.map(function (it) {
      return '<button type="button" data-v="' + it[0] + '" aria-pressed="' + (it[0] === on) + '">' + it[1] + "</button>"; }).join("") + "</div>";
  }
  function onSeg(box, fn) {
    box.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-v]"); if (!b) return;
      b.parentNode.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
      fn(b.dataset.v);
    });
  }
  var HEAR = '<div class="seg"><button type="button" class="hear" aria-pressed="false">Hear it</button></div>';

  // ---------- Sound: a made-up tune plus static, only after a click ----------
  var Sound = (function () {
    var ac = null, tune, hiss, on = false, want = [0, 0], btn = null;
    function build() {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      var sr = ac.sampleRate, notes = [392, 523.25, 659.25, 784, 659.25, 523.25, 440, 587.33, 698.46, 880, 698.46, 587.33], step = 0.24, n = Math.round(sr * step * notes.length);
      var a = ac.createBuffer(1, n, sr), d = a.getChannelData(0), i;
      notes.forEach(function (f, k) {
        for (i = 0; i < sr * 0.7; i++) {
          var t = i / sr, j = (Math.round(k * step * sr) + i) % n;
          d[j] += Math.min(1, t * 120) * Math.exp(-t * 6) * (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t)) * 0.5;
        }
      });
      var b = ac.createBuffer(1, sr * 2, sr), h = b.getChannelData(0); for (i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
      function voice(buf, cut) {
        var s = ac.createBufferSource(), lp = ac.createBiquadFilter(), g = ac.createGain();
        s.buffer = buf; s.loop = true; lp.type = "lowpass"; lp.frequency.value = cut; g.gain.value = 0;
        s.connect(lp); lp.connect(g); g.connect(ac.destination); s.start(); return g;
      }
      tune = voice(a, 4500); hiss = voice(b, 3500);
    }
    function apply() {
      if (!ac) return;
      tune.gain.setTargetAtTime(on ? 0.22 * want[0] : 0, ac.currentTime, 0.05);
      hiss.gain.setTargetAtTime(on ? 0.05 * want[1] : 0, ac.currentTime, 0.05);
    }
    function stop() { on = false; apply(); if (btn) { btn.setAttribute("aria-pressed", "false"); btn.textContent = "Hear it"; } }
    document.addEventListener("stepchange", function () { if (on) { on = false; apply(); } }); // the new step has already made its own button
    document.addEventListener("visibilitychange", function () { if (document.hidden && on) stop(); });
    return {
      set: function (t, h) { want = [t, h]; apply(); },
      bind: function (box) {
        if (on) stop(); btn = box.querySelector(".hear");
        if (!(window.AudioContext || window.webkitAudioContext)) { btn.parentNode.remove(); btn = null; return; }
        btn.addEventListener("click", function () {
          if (on) { stop(); return; }
          if (!ac) build(); if (ac.state === "suspended") ac.resume();
          on = true; btn.setAttribute("aria-pressed", "true"); btn.textContent = "Mute"; apply();
        });
      }
    };
  })();

  // ---------- The circuit, drawn as I built it ----------
  function resistor(x, y0, y1) { var d = "M" + x + "," + y0, n = 6, s = (y1 - y0) / n; for (var i = 0; i < n; i++) d += " L" + (x + (i % 2 ? -8 : 8)) + "," + (y0 + s * (i + 0.5)).toFixed(1); return d + " L" + x + "," + y1; }
  function coil(x, y0, y1) { var d = "M" + x + "," + y0, n = 5, s = (y1 - y0) / n; for (var i = 0; i < n; i++) d += " a11," + (s / 2) + " 0 0 1 0," + s; return d; }
  var STAGES = [
    { k: "tank", name: "Tank", color: YELLOW, box: [16, 192], thumb: [34, 174] },
    { k: "det", name: "Detector", color: RED, box: [218, 142], thumb: [222, 362] },
    { k: "amp", name: "Amplifier", color: GREEN, box: [368, 198], thumb: [396, 536] },
    { k: "out", name: "Speaker", color: BLUE, box: [574, 210], thumb: [610, 750] }
  ];
  function env(u) { return (1 + 0.6 * audio(u)) / 1.6; }
  function half(u, n, t) { return Math.max(0, env(u) * Math.cos(2 * Math.PI * n * u + t)); }
  var SHAPES = {
    tank: function (u, t) { return env(u) * Math.cos(2 * Math.PI * 20 * u + t); },
    det: function (u, t) { return half(u, 20, t); },
    amp: function (u, t) { return 0.3 + 0.7 * Math.min(1, 2.6 * half(u, 20, t)); },
    out: function (u, t) { return Math.min(1, 2.6 * half(u, 20, t)) * 1.5 - 0.65; }
  };
  function drawCircuit(c, upgrades) {
    var G = {}, T = 230, B = 450, fs = F(13);
    STAGES.forEach(function (s) {
      var g = c.soft(c.el("g", {}), "opacity .4s"); G[s.k] = g;
      G[s.k + "Box"] = c.el("rect", { x: s.box[0], y: 88, width: s.box[1], height: 392, rx: 12, fill: s.color, "fill-opacity": 0.05, stroke: s.color, "stroke-opacity": 0.3, "stroke-width": 1.2 }, g);
      c.text(s.box[0] + s.box[1] / 2, 74, s.name, { fill: s.color, "font-size": F(18), "text-anchor": "middle", "font-weight": 600 }, g);
    });
    function w(d, g, col) { path(c, d, col || FG, 2, G[g]); }
    // tank
    w("M58,230 V128 M38,104 L58,128 L78,104 M58,128 V104", "tank", BLUE);
    w("M58,230 H" + (upgrades ? 196 : 235) + " M95,230 V322 M95,338 V450 M165,230 V282 M165,392 V450", "tank");
    G.cap = path(c, "M76,322 H114 M76,338 H114", BLUE, 3, G.tank); path(c, "M74,356 L116,304 M106,305 L116,304 L114,314", BLUE, 1.8, G.tank);
    G.coil = path(c, coil(165, 282, 392), YELLOW, 3, G.tank);
    c.text(68, 392, "15 to", { fill: BLUE, "font-size": fs, "text-anchor": "middle" }, G.tank); c.text(68, 392 + fs + 3, "384 pF", { fill: BLUE, "font-size": fs, "text-anchor": "middle" }, G.tank);
    c.text(130, 272, "220 µH", { fill: YELLOW, "font-size": fs, "text-anchor": "middle" }, G.tank);
    if (!upgrades) c.text(90, 122, "antenna", { fill: BLUE, "font-size": fs }, G.tank);
    // detector: the diode passes the positive half
    c.el("path", { d: "M237,214 V246 L264,230Z", fill: RED }, G.det); path(c, "M265,214 V246", RED, 3, G.det);
    c.text(250, 200, "1N4148", { fill: RED, "font-size": fs, "text-anchor": "middle" }, G.det);
    w("M265,230 H385 M300,230 V300 M300,380 V450", "det"); path(c, resistor(300, 300, 380), FG, 2, G.det);
    c.text(286, 408, "100 kΩ", { fill: DIM, "font-size": fs, "text-anchor": "end" }, G.det);
    // amplifier
    w("M385,230 V282 M385,392 V450 M440,322 H398 M406,317 L397,322 L406,327", "amp"); path(c, resistor(385, 282, 392), FG, 2, G.amp);
    c.text(396, 262, "volume, 10 kΩ", { fill: DIM, "font-size": fs }, G.amp);
    c.el("path", { d: "M440,285 V405 L552,345Z", fill: "#17201d", stroke: GREEN, "stroke-width": 2.4, "stroke-linejoin": "round" }, G.amp);
    w("M440,374 H424 V450 M495,376 V450 M495,314 V170 M495,196 H532 M532,196 V206 M532,213 V226 M522,226 H542 M526,231 H538", "amp"); path(c, "M521,206 H543 M521,213 H543", FG, 2.4, G.amp);
    c.text(481, 343, "LM386", { fill: GREEN, "font-size": 15, "text-anchor": "middle" }, G.amp); c.text(474, 362, "×20", { fill: GREEN, "font-size": 14, "text-anchor": "middle" }, G.amp);
    c.text(495, 158, "9 V", { fill: FG, "font-size": F(15), "text-anchor": "middle" }, G.amp);
    // output
    w("M552,345 H652 M664,345 H706 M596,345 V368 M596,378 V392 M596,432 V450 M709,366 V450", "out");
    path(c, "M584,368 H608 M584,378 H608 M652,327 V363 M664,327 V363", BLUE, 3, G.out); path(c, resistor(596, 392, 432), FG, 2, G.out);
    c.text(658, 312, "220 µF", { fill: BLUE, "font-size": fs, "text-anchor": "middle" }, G.out);
    c.text(613, 378, "47 nF", { fill: DIM, "font-size": fs }, G.out); c.text(613, 419, "10 Ω", { fill: DIM, "font-size": fs }, G.out);
    c.el("path", { d: "M700,324 H718 V366 H700Z M718,324 L748,296 V394 L718,366Z", fill: "#1c2a33", stroke: BLUE, "stroke-width": 2.2, "stroke-linejoin": "round" }, G.out);
    // shared ground
    path(c, "M95,450 H709 M400,450 V462 M386,462 H414 M391,467 H409 M396,472 H404", WALL, 2);
    G.waves = upgrades ? [] : STAGES.map(function (s) {
      path(c, "M" + s.thumb[0] + ",545 H" + s.thumb[1], EDGE, 1.2, G[s.k]);
      return path(c, "", s.color, 1.5, G[s.k]);
    });
    return G;
  }
  function thumbs(G, t, only) {
    STAGES.forEach(function (s, i) {
      if (only >= 0 && only !== i && G.done) return;
      G.waves[i].setAttribute("d", wave(function (u) { return SHAPES[s.k](u, t); }, s.thumb[0], s.thumb[1], 545, 36, 420));
    });
    G.done = true;
  }
  function phase(p) { return p < 0.12 ? -1 : p < 0.34 ? 0 : p < 0.56 ? 1 : p < 0.78 ? 2 : p < 0.94 ? 3 : -1; } // which stage is lit

  // ---------- The real board: every part, traced on the photo as [center x, center y, width, height, turn, corner] in photo pixels ----------
  var BK = 0.385; function BX(x) { return 112 + x * BK; } function BY(y) { return 22 + y * BK; }
  var COIL = [845, 655, 152, 88, 37, 40], TUNER = [580, 1238, 850, 450, 0, 60];
  var STOPS = [ // in the order the signal meets them
    { stage: 0, at: [[530, 712, 450, 112, -14, 56]], name: "Antenna wire", does: "picks up every station at once" },
    { stage: 0, at: [COIL], name: "220 µH coil", does: "one half of the tank" },
    { stage: 0, at: [TUNER], name: "Variable capacitor", does: "the other half: turn it to tune, 15 to 384 pF" },
    { stage: 1, at: [[831, 428, 76, 48, -40, 23]], name: "1N4148 diode", does: "keeps only the top half of the wave" },
    { stage: 1, at: [[1008, 463, 122, 56, 47, 27]], name: "100 kΩ resistor", does: "gives the diode's output a path to ground" },
    { stage: 2, at: [[829, 424, 178, 190, 0, 30]], name: "Volume knob, 10 kΩ", does: "sets how much signal reaches the amplifier" },
    { stage: 2, at: [[652, 345, 144, 130, 0, 24]], name: "LM386 amplifier", does: "makes the signal 20 times bigger" },
    { stage: 2, at: [[1010, 361, 82, 86, 0, 36]], name: "1 µF capacitor", does: "steadies the 9 V from the battery" },
    { stage: 3, at: [[411, 238, 82, 156, 0, 26]], name: "220 µF capacitor", does: "passes only the changing part" },
    { stage: 3, at: [[529, 331, 60, 86, 0, 28], [538, 140, 106, 54, -27, 25]], name: "47 nF and 10 Ω", does: "keep the amplifier stable" },
    { stage: 3, at: [[354, 84, 80, 158, 0, 36]], name: "Speaker wire", does: "carries the sound off the board" }
  ];
  function place(e) { return [BX(e[0] - e[2] / 2), BY(e[1] - e[3] / 2), e[2] * BK, e[3] * BK, e[5] * BK, e[4]]; } // the same box in drawing units
  function outline(c, e, color, w, g) { var q = place(e); [[INK, w + 3], [color, w]].forEach(function (s) { c.el("rect", { x: q[0], y: q[1], width: q[2], height: q[3], rx: q[4], transform: "rotate(" + e[4] + " " + BX(e[0]) + " " + BY(e[1]) + ")", fill: "none", stroke: s[0], "stroke-width": s[1] }, g); }); } // a dark edge keeps it readable on the white board
  function corners(e) { // points around a turned box with round corners
    var a = e[4] * Math.PI / 180, r = e[5], p = [];
    [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]].forEach(function (q) { for (var i = 0; i <= 6; i++) { var u = (q[2] + i * 15) * Math.PI / 180, x = q[0] * (e[2] / 2 - r) + r * Math.cos(u), y = q[1] * (e[3] / 2 - r) + r * Math.sin(u); p.push([BX(e[0] + x * Math.cos(a) - y * Math.sin(a)), BY(e[1] + x * Math.sin(a) + y * Math.cos(a))]); } });
    return p;
  }
  function ring(e) { return "M" + corners(e).map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join("L") + "Z"; }
  function bounds(list) { var p = [].concat.apply([], list.map(corners)), x = p.map(function (q) { return q[0]; }), y = p.map(function (q) { return q[1]; }); return [Math.min.apply(0, x), Math.min.apply(0, y), Math.max.apply(0, x), Math.max.apply(0, y)]; }
  // A part cut out of the photo, so it can lift off the board. at(x, y, turn, scale) puts its center there.
  function cutout(c, id, e, color) {
    var g = c.el("g", { opacity: 0 }, c.all), r = { x: e[0] - e[2] / 2, y: e[1] - e[3] / 2, width: e[2], height: e[3], rx: e[5], transform: "rotate(" + e[4] + " " + e[0] + " " + e[1] + ")" };
    c.el("rect", r, c.el("clipPath", { id: id }, g)); c.el("image", { href: IMG + "board-close.jpg", x: 0, y: 0, width: 1500, height: 1469, "clip-path": "url(#" + id + ")" }, g);
    r.fill = "none"; r["vector-effect"] = "non-scaling-stroke"; var px = c.svg.getScreenCTM().a; r.stroke = INK; r["stroke-width"] = 5.6 * px; var edge = c.el("rect", r, g); r.stroke = color; r["stroke-width"] = 2.6 * px; var b = c.el("rect", r, g);
    return { g: g, b: b, edge: edge, at: function (x, y, turn, k) { g.setAttribute("transform", "translate(" + x.toFixed(2) + " " + y.toFixed(2) + ") rotate(" + turn.toFixed(2) + ") scale(" + k.toFixed(4) + ") translate(" + -e[0] + " " + -e[1] + ")"); } };
  }

  // ---------- Scope screens (straightened photos, 800 x 480 screen units) ----------
  var SX = function (x) { return 20 + x * 0.95; }, SY = function (y) { return 40 + y * 0.95; };
  function screen(c, name, alt, probe) {
    c.el("rect", { x: 14, y: 34, width: 772, height: 468, rx: 12, fill: "#0b0b0a", stroke: EDGE, "stroke-width": 2 }, c.room);
    var im = c.el("image", { href: IMG + name + ".jpg", x: 20, y: 40, width: 760, height: 456, role: "img", "aria-label": alt }, c.room);
    c.el("title", {}, im).textContent = alt;
    // where the probe was
    var names = ["Tank", "Diode", "LM386", "220 µF", "Speaker"], x = [90, 245, 400, 555, 710], fs = F(14);
    names.forEach(function (n, i) {
      if (i) path(c, "M" + (x[i - 1] + 50) + ",556 H" + (x[i] - 50), WALL, 2, c.room);
      c.el("rect", { x: x[i] - 50, y: 538, width: 100, height: 36, rx: 8, fill: "#1b1916", stroke: WALL, "stroke-width": 1.4 }, c.room);
      c.text(x[i], 556 + fs * 0.35, n, { fill: DIM, "font-size": Math.min(fs, 19), "text-anchor": "middle" }, c.room);
    });
    var px = (x[probe] + x[probe + 1]) / 2;
    c.data.px = px; c.data.dot = c.el("circle", { cx: px, cy: 556, r: 7, fill: GREEN }); c.data.ping = c.el("circle", { cx: px, cy: 556, r: 7, fill: "none", stroke: GREEN, "stroke-width": 2 });
    c.text(px, 527, "probe", { fill: GREEN, "font-size": F(14), "text-anchor": "middle" });
  }
  function ping(c, t) { if (!c.data.ping || still()) return; var k = (t * 0.7) % 1; set(c.data.ping, { r: (7 + 15 * k).toFixed(1), opacity: (1 - k).toFixed(2) }); }
  function zero(c, y, g) { path(c, "M" + SX(86) + "," + SY(y) + " H" + SX(680), FG, 1.6, g, { "stroke-dasharray": "7 6", opacity: 0.85 }); }
  function bracket(c, x0, x1, y, color, g) { path(c, "M" + SX(x0) + "," + (SY(y) - 7) + " v14 M" + SX(x1) + "," + (SY(y) - 7) + " v14 M" + SX(x0) + "," + SY(y) + " H" + SX(x1), color, 2.4, g); }
  function arrow(c, x0, y0, x1, y1, color, g) {
    var a = Math.atan2(y1 - y0, x1 - x0), h = 9;
    path(c, "M" + x0 + "," + y0 + " L" + x1 + "," + y1 + " M" + (x1 - h * Math.cos(a - 0.45)).toFixed(1) + "," + (y1 - h * Math.sin(a - 0.45)).toFixed(1) + " L" + x1 + "," + y1 + " L" + (x1 - h * Math.cos(a + 0.45)).toFixed(1) + "," + (y1 - h * Math.sin(a + 0.45)).toFixed(1), color, 2.2, g);
  }
  function screenScene(build) {
    return { enter: build, update: showParts, tick: function (c, t, p) { first({ update: showParts }, c, p); ping(c, t); } };
  }

  // A speaker whose cone can move.
  function cone(c, x, y) {
    c.el("rect", { x: x - 26, y: y - 24, width: 26, height: 48, rx: 4, fill: "#26221d", stroke: WALL, "stroke-width": 2 });
    var g = c.el("g", {}); c.el("rect", { x: x - 20, y: y - 9, width: 22, height: 18, fill: BLUE, "fill-opacity": 0.55 }, g); // voice coil
    c.el("path", { d: "M" + x + "," + (y - 18) + " L" + (x + 40) + "," + (y - 62) + " V" + (y + 62) + " L" + x + "," + (y + 18) + "Z", fill: "#1c2a33", stroke: BLUE, "stroke-width": 2.6, "stroke-linejoin": "round" }, g);
    return g;
  }

  // ---------- Tank response ----------
  function resp(f, pF, Q) { var r = f / f0(pF) - f0(pF) / f; return 1 / Math.sqrt(1 + Q * Q * r * r); }
  function axes(c, x0, y0, x1, y1) { path(c, "M" + x0 + "," + y0 + " V" + y1 + " H" + x1, WALL, 1.6); }

  var SWEEP = [[400, 92], [500, 104], [600, 120], [700, 140], [800, 154]];
  // The report's |Z| formula at a given total capacitance, with the resistance and scale that fit my points best.
  function bestFit(pF) {
    var best = null;
    function Z(kHz, R) { var w = 2 * Math.PI * kHz * 1e3; return 1 / Math.sqrt(1 / (R * R) + Math.pow(w * pF * 1e-12 - 1 / (w * L), 2)); }
    for (var i = 0; i < 70; i++) {
      var R = 50 * Math.pow(2000, i / 69), a = 0, b = 0, e = 0;
      SWEEP.forEach(function (q) { var z = Z(q[0], R); a += z * q[1]; b += z * z; });
      var k = a / b; SWEEP.forEach(function (q) { e += Math.pow(k * Z(q[0], R) - q[1], 2); });
      e = Math.sqrt(e / SWEEP.length); if (!best || e < best.miss) best = { miss: e, R: R, k: k };
    }
    best.at = function (kHz) { return best.k * Z(kHz, best.R); };
    return best;
  }

  // Fetch the photos once the reader is into the walkthrough, so none of them arrives late.
  document.addEventListener("stepchange", function get(e) {
    if (e.detail.index < 1) return;
    document.removeEventListener("stepchange", get);
    ["board-close", "screen-tank", "screen-detector", "screen-pin5", "screen-speaker"].forEach(function (n) { new Image().src = IMG + n + ".jpg"; });
  });

  Walk.define({
    // ---------- 01 ----------
    modulation: {
      enter: function (c) {
        var fs = F(16);
        c.text(40, 108, "the sound", { fill: BLUE, "font-size": fs }); c.text(40, 252, "the carrier, 600 kHz", { fill: YELLOW, "font-size": fs });
        c.data.name = c.text(40, 388, "what the station sends", { fill: RED, "font-size": fs });
        c.data.a = path(c, "", BLUE, 3); c.data.c = path(c, "", YELLOW, 1.6); c.data.m = path(c, "", RED, 1.6);
        c.data.e = path(c, "", BLUE, 2.4, null, { "stroke-dasharray": "6 6" });
        c.data.k = 0.8;
        var box = controls(c, '<label>modulation depth <b class="v">80%</b><input type="range" min="0" max="150" step="5" value="80" aria-label="Modulation depth"></label>');
        box.querySelector("input").addEventListener("input", function (e) {
          c.data.k = e.target.value / 100; box.querySelector(".v").textContent = e.target.value + "%"; c.data.dirty = true;
          c.data.name.textContent = c.data.k > 1 ? "past 100%: the outline folds over and the sound distorts" : c.data.k === 0 ? "a bare carrier: no sound in it" : "what the station sends";
        });
        c.caption("Illustration: a real carrier is hundreds of times faster than the sound");
      },
      tick: function (c, t) {
        if (still()) { if (c.data.drawn && !c.data.dirty) return; t = 0; } c.data.drawn = true; c.data.dirty = false;
        var s = t * 0.05, k = c.data.k, h = 88 / (1 + Math.max(0.8, k));
        c.data.a.setAttribute("d", wave(function (u) { return audio(u + s); }, 40, 760, 165, 36, 260));
        c.data.c.setAttribute("d", wave(function (u) { return Math.cos(2 * Math.PI * 60 * u + t * 6); }, 40, 760, 305, 30, 1100));
        c.data.m.setAttribute("d", wave(function (u) { return (1 + k * audio(u + s)) * Math.cos(2 * Math.PI * 60 * u + t * 6); }, 40, 760, 490, h, 1300));
        c.data.e.setAttribute("d", wave(function (u) { return 1 + k * audio(u + s); }, 40, 760, 490, h, 260));
      }
    },

    // ---------- 02 ----------
    circuit: {
      enter: function (c) { c.data.G = drawCircuit(c); c.data.on = -2; c.caption("My circuit as built. The wave shapes underneath are illustrations"); },
      update: function (c, p) {
        var on = phase(p); if (on === c.data.on) return; c.data.on = on;
        STAGES.forEach(function (s, i) { c.data.G[s.k].style.opacity = on < 0 || on === i ? 1 : 0.26; });
      },
      tick: function (c, t, p) { first(this, c, p); if (still() && c.data.G.done) return; thumbs(c.data.G, t * 4, c.data.on); }
    },

    // ---------- 03 ----------
    // Every part keeps its outline. The tour then stops at each one: its name, what it does, and the rest of the photo dimmed.
    board: {
      enter: function (c) {
        c.el("clipPath", { id: "bd-clip" }, c.room); c.el("rect", { x: BX(0), y: BY(0), width: 1500 * BK, height: 1469 * BK, rx: 14 }, c.room.firstChild);
        c.el("image", { href: IMG + "board-close.jpg", x: BX(0), y: BY(0), width: 1500 * BK, height: 1469 * BK, "clip-path": "url(#bd-clip)", role: "img", "aria-label": "Close-up of my finished breadboard" }, c.room);
        var dims = c.el("g", {}); c.data.idle = c.soft(c.el("g", {}), "opacity .4s"); STOPS.forEach(function (s) { s.at.forEach(function (e) { outline(c, e, STAGES[s.stage].color, 2.6, c.data.idle); }); });
        c.data.sets = STOPS.map(function (s) {
          var g = c.soft(c.el("g", {}), "opacity .4s"), col = STAGES[s.stage].color; g.style.opacity = 0;
          var dim = c.soft(c.el("path", { d: [[750, 734.5, 1500, 1469, 0, 36]].concat(s.at).map(ring).join(""), "fill-rule": "evenodd", fill: "#0b0a09" }, dims), "opacity .4s"); dim.style.opacity = 0;
          s.at.forEach(function (e) { outline(c, e, col, 4, g); });
          // the label goes under the part, or over it when the part is low in the photo
          var f1 = F(16), f2 = F(13.5), W = Math.max(s.name.length * f1 * 0.56, s.does.length * f2 * 0.5) + 24, Hh = f1 + f2 + 22, b = bounds(s.at), up = (b[1] + b[3]) / 2 > 320;
          var x = Math.max(BX(0) + 8, Math.min(BX(1500) - 8 - W, (b[0] + b[2]) / 2 - W / 2)), y = up ? b[1] - 10 - Hh : b[3] + 10;
          c.el("rect", { x: x, y: y, width: W, height: Hh, rx: 9, fill: INK, opacity: 0.94, stroke: col, "stroke-width": 1.2 }, g);
          c.text(x + W / 2, y + 8 + f1 * 0.85, s.name, { fill: col, "font-size": f1, "font-weight": 600, "text-anchor": "middle" }, g);
          c.text(x + W / 2, y + 14 + f1 + f2 * 0.8, s.does, { fill: FG, "font-size": f2, "text-anchor": "middle" }, g);
          return [g, dim];
        });
        c.caption("My finished breadboard. Colors match the four stages");
      },
      update: function (c, p) {
        var on = p < 0.05 || p > 0.955 ? -1 : Math.min(STOPS.length - 1, Math.floor((p - 0.05) / 0.905 * STOPS.length));
        c.data.sets.forEach(function (g, i) { g[0].style.opacity = on === i ? 1 : 0; g[1].style.opacity = on === i ? 0.62 : 0; }); c.data.idle.style.opacity = on < 0 ? 1 : 0.7;
      },
      tick: function (c, t, p) { first(this, c, p); }
    },

    // ---------- 04 ----------
    tank: {
      enter: function (c) {
        var self = this, x = function (k) { return 330 + (k - 350) / 700 * 430; };
        c.data.x = x; c.data.pF = 180; c.data.probe = false;
        // the loop of coil and capacitor, energy moving between them
        path(c, "M70,220 H230 M70,440 H230 M70,220 V275 M70,385 V440 M230,220 V320 M230,340 V440", FG, 2.6);
        c.data.coil = path(c, coil(70, 275, 385), YELLOW, 4); c.data.cap = path(c, "M202,320 H258 M202,340 H258", BLUE, 5);
        path(c, "M200,362 L262,298 M250,299 L262,298 L261,310", BLUE, 2);
        c.text(96, 336, "220 µH", { fill: YELLOW, "font-size": F(15) }); c.data.cl = c.text(230, 385, "", { fill: BLUE, "font-size": F(15), "text-anchor": "middle" });
        c.data.cl.setAttribute("stroke", INK); c.data.cl.setAttribute("stroke-width", 6); c.data.cl.setAttribute("paint-order", "stroke");
        c.data.cuts = [cutout(c, "cut-coil", COIL, YELLOW), cutout(c, "cut-cap", TUNER, YELLOW)]; // only seen while they fly in from the photo
        c.data.dot = c.el("circle", { r: 7, fill: GREEN });
        c.data.pg = c.el("g", { opacity: 0 }); path(c, "M230,220 H284 V320 M284,340 V440 H230 M262,320 H306 M262,340 H306", PURPLE, 2.4, c.data.pg); c.text(284, 205, "probe, 50 pF", { fill: PURPLE, "font-size": F(14), "text-anchor": "middle" }, c.data.pg);
        // the response
        axes(c, 330, 170, 765, 470);
        [400, 600, 800, 1000].forEach(function (k) { c.text(x(k), 492, k + (k === 1000 ? " kHz" : ""), { fill: DIM, "font-size": F(13), "text-anchor": "middle" }); });
        c.text(336, 162, "how strongly the tank responds", { fill: DIM, "font-size": F(14) });
        path(c, "M" + x(600) + ",470 V180", GREEN, 1.8, null, { "stroke-dasharray": "5 6" }); c.text(x(600) + 8, 196, "the station", { fill: GREEN, "font-size": F(14) });
        c.data.curve = path(c, "", RED, 3.4); c.data.hit = c.el("circle", { r: 8, fill: GREEN, cx: x(600) });
        c.data.big = c.text(400, 548, "", { "font-size": F(21), "text-anchor": "middle", "font-weight": 600 });
        var box = controls(c, '<label>variable capacitor <b class="v">180 pF</b><input type="range" min="15" max="384" step="1" value="180" aria-label="Variable capacitor"></label>' + seg("Scope probe", [["off", "No probe"], ["on", "Probe attached"]], "off") + HEAR);
        box.querySelector("input").addEventListener("input", function (e) { c.data.pF = +e.target.value; self.draw(c, box); });
        onSeg(box, function (v) { c.data.probe = v === "on"; self.draw(c, box); });
        Sound.bind(box); this.draw(c, box);
        c.caption("Peak position from my 220 µH coil. Its width is an illustration");
      },
      draw: function (c, box) {
        var pF = c.data.pF, tot = pF + (c.data.probe ? 50 : 0), Q = 10, x = c.data.x, d = "", r = resp(STATION, tot, Q), f = Math.round(f0(tot) / 1e3);
        for (var i = 0; i <= 240; i++) { var k = 350 + 700 * i / 240; d += (i ? "L" : "M") + x(k).toFixed(1) + "," + (468 - 265 * resp(k * 1e3, tot, Q)).toFixed(1); }
        c.data.curve.setAttribute("d", d); c.data.hit.setAttribute("cy", (468 - 265 * r).toFixed(1)); c.data.r = r;
        c.data.pg.setAttribute("opacity", c.data.probe ? 1 : 0); c.data.cl.textContent = pF + " pF"; box.querySelector(".v").textContent = pF + " pF";
        c.data.big.textContent = "peak at " + f.toLocaleString("en-US") + " kHz" + (r > 0.97 ? ": tuned in" : f > 600 ? ": too high, add capacitance" : ": too low, take some away");
        c.data.big.setAttribute("fill", r > 0.97 ? GREEN : FG);
        Sound.set(Math.pow(r, 1.6), 1 - 0.92 * r);
      },
      tick: function (c, t) {
        c.data.cuts.forEach(function (q) { q.g.setAttribute("opacity", 0); });
        var a = still() ? 0.8 : t * 2.4, q = Math.cos(a), i = Math.sin(a); // charge on the capacitor, current in the coil
        c.data.cap.setAttribute("stroke-opacity", (0.35 + 0.65 * q * q).toFixed(2)); c.data.coil.setAttribute("stroke-opacity", (0.35 + 0.65 * i * i).toFixed(2));
        var u = (0.5 + 0.5 * q), s = u * 380; // the dot runs the loop from one plate over to the other
        var pt = s < 90 ? [230, 310 - s] : s < 250 ? [230 - (s - 90), 220] : [70, 220 + Math.min(45, s - 250) * 0.3];
        set(c.data.dot, { cx: pt[0].toFixed(1), cy: pt[1].toFixed(1), opacity: (0.35 + 0.65 * c.data.r).toFixed(2) });
      }
    },

    // ---------- 05 ----------
    measured: {
      enter: function (c) {
        var self = this, X = function (k) { return 110 + (k - 380) / 440 * 640; }, Y = function (v) { return 500 - (v - 60) / 130 * 350; };
        c.data.X = X; c.data.Y = Y; axes(c, 110, 140, 760, 500);
        SWEEP.forEach(function (q) { c.text(X(q[0]), 524, q[0] + (q[0] === 800 ? " kHz" : ""), { fill: DIM, "font-size": F(14), "text-anchor": "middle" }); });
        [60, 100, 140, 180].forEach(function (v) { path(c, "M110," + Y(v) + " H760", EDGE, 1); c.text(100, Y(v) + 5, v, { fill: DIM, "font-size": F(14), "text-anchor": "end" }); });
        c.text(118, 132, "tank voltage, mV peak to peak", { fill: DIM, "font-size": F(14) });
        c.data.fit = path(c, "", BLUE, 3);
        c.data.dots = SWEEP.map(function (q) { var g = c.soft(c.el("g", {}), "opacity .3s"); g.style.opacity = 0; c.el("circle", { cx: X(q[0]), cy: Y(q[1]), r: 8, fill: RED, stroke: INK, "stroke-width": 2 }, g); c.text(X(q[0]), Y(q[1]) - 16, q[1], { fill: RED, "font-size": F(15), "text-anchor": "middle", stroke: INK, "stroke-width": 5, "paint-order": "stroke" }, g); return g; });
        c.data.big = c.text(435, 570, "", { "font-size": F(19), "text-anchor": "middle", "font-weight": 600 });
        c.data.pF = 370;
        var box = controls(c, '<label>total capacitance <b class="v">370 pF</b><input type="range" min="60" max="420" step="5" value="370" aria-label="Total capacitance"></label>');
        box.querySelector("input").addEventListener("input", function (e) { c.data.pF = +e.target.value; box.querySelector(".v").textContent = c.data.pF + " pF"; self.draw(c); });
        this.draw(c); c.caption("Pink: my measurements. Blue: this tank's closest fit, by my formula");
      },
      draw: function (c) {
        var b = bestFit(c.data.pF), X = c.data.X, Y = c.data.Y, d = "", pk = f0(c.data.pF), ok = pk > Math.sqrt(7e5 * 8e5); // the response is symmetric in log f, so 800 can only beat 700 above this
        for (var i = 0; i <= 120; i++) { var k = 385 + 430 * i / 120; d += (i ? "L" : "M") + X(k).toFixed(1) + "," + Y(b.at(k)).toFixed(1); }
        c.data.fit.setAttribute("d", d); c.data.big.setAttribute("fill", ok ? GREEN : FG);
        c.data.big.textContent = "peak at " + Math.round(f0(c.data.pF) / 1e3).toLocaleString("en-US") + " kHz: " + (pk >= 8e5 ? "climbs all the way, like mine" : ok ? "only just possible" : "stops climbing too soon");
      },
      update: function (c, p) { c.data.dots.forEach(function (g, i) { g.style.opacity = i === 2 || p > 0.03 + i * 0.05 ? 1 : 0; }); c.data.big.style.opacity = p > 0.3 ? 1 : 0; },
      tick: function (c, t, p) { first(this, c, p); }
    },

    // ---------- 06 ----------
    antenna: screenScene(function (c) {
      screen(c, "screen-tank", "My oscilloscope at the tank: a clean 602 kHz sine wave", 0);
      var a = part(c, 0.12), b = part(c, 0.5);
      bracket(c, 330, 413, 120, YELLOW, a); note(c, SX(371), SY(120) - 18, "one cycle: 1.66 µs, or 602 kHz", YELLOW, a);
      arrow(c, SX(470), SY(318), SX(455), SY(262), BLUE, b); note(c, SX(470), SY(342), "the blur: the height changes a little", BLUE, b); note(c, SX(470), SY(342) + F(23), "from sweep to sweep. Likely the sound.", BLUE, b);
      c.caption("My oscilloscope, screen straightened. 1 µs per square");
    }),

    // ---------- 07 ----------
    detector: {
      enter: function (c) {
        var self = this, fs = F(16);
        c.text(40, 118, "from the tank", { fill: RED, "font-size": fs }); path(c, "M40,190 H590", EDGE, 1.2);
        c.data.src = path(c, wave(function (u) { return env(u) * Math.cos(2 * Math.PI * 52 * u); }, 40, 590, 190, 58, 1300), RED, 1.4);
        c.data.name = c.text(40, 292, "", { fill: YELLOW, "font-size": fs });
        path(c, "M40,470 H590", WALL, 1.4); c.text(596, 475, "0 V", { fill: DIM, "font-size": F(13) });
        c.data.v = path(c, "", YELLOW, 1.3, null, { opacity: 0.75 }); c.data.avg = path(c, "", BLUE, 4.5);
        c.data.head = path(c, "M0,128 V252 M0,345 V575", FG, 1.4, null, { opacity: 0.6 }); c.data.pt = c.el("circle", { r: 7, fill: BLUE });
        c.data.cone = cone(c, 690, 420); c.data.big = c.text(400, 590, "", { fill: BLUE, "font-size": F(18), "text-anchor": "middle", "font-weight": 600 });
        var box = controls(c, seg("Detector", [["none", "No diode"], ["diode", "My board"], ["cap", "Add 10 nF"]], "none") + HEAR);
        onSeg(box, function (v) { self.mode(c, v); }); Sound.bind(box); this.mode(c, "none");
        c.caption("Illustration. Blue is the average, all a speaker can follow");
      },
      mode: function (c, m) {
        var N = 1300, v = [], i, x = 0, n = 52;
        for (i = 0; i <= N; i++) { var u = i / N, s = env(u) * Math.cos(2 * Math.PI * n * u); if (m === "diode") s = Math.max(0, s); if (m === "cap") { x = Math.max(s, x * 0.986); s = x; } v.push(s); }
        c.data.v.setAttribute("d", wave(function (u) { return v[Math.round(u * N)]; }, 40, 590, 470, 105, N));
        var A = function (u) { return m === "none" ? 0 : m === "diode" ? env(u) / Math.PI : env(u) * 0.95; };
        c.data.A = A; c.data.m = m; c.data.avg.setAttribute("d", wave(A, 40, 590, 470, 105, 240));
        c.data.name.textContent = m === "none" ? "straight to the speaker" : m === "diode" ? "after the diode" : "after the diode, with a smoothing capacitor";
        c.data.big.textContent = m === "none" ? "ups cancel downs: average zero, silence" : m === "diode" ? "average = a third of the outline: sound" : "average = nearly the whole outline: about 3× more";
        Sound.set(m === "none" ? 0 : m === "diode" ? 0.32 : 1, 0); c.data.dirty = true;
      },
      tick: function (c, t) {
        if (still()) { if (!c.data.dirty) return; t = 1.1; } c.data.dirty = false;
        var u = (t / 5) % 1, a = c.data.A(u), mid = c.data.m === "none" ? 0 : c.data.m === "diode" ? 0.2 : 0.59, X = 40 + 550 * u;
        c.data.head.setAttribute("transform", "translate(" + X.toFixed(1) + ",0)"); set(c.data.pt, { cx: X.toFixed(1), cy: (470 - 105 * a).toFixed(1) });
        c.data.cone.setAttribute("transform", "translate(" + ((a - mid) * 45).toFixed(1) + ",0)");
      }
    },

    // ---------- 08 ----------
    "after-detector": screenScene(function (c) {
      screen(c, "screen-detector", "My oscilloscope after the diode: a solid green band sitting on the zero line", 1);
      var a = part(c, 0.12), b = part(c, 0.5);
      zero(c, 203, a); note(c, SX(100), SY(238), "0 V: it never drops below this", FG, a, "start");
      arrow(c, SX(520), SY(290), SX(520), SY(178), YELLOW, b); note(c, SX(670), SY(318), "the band itself is still 600 kHz carrier", YELLOW, b, "end");
      c.caption("My oscilloscope, screen straightened. 1 µs per square");
    }),

    // ---------- 09 ----------
    amplifier: screenScene(function (c) {
      screen(c, "screen-pin5", "My oscilloscope at the amplifier's output: a band with a flat top, floating above zero", 2);
      var a = part(c, 0.1), b = part(c, 0.38), d = part(c, 0.66);
      note(c, SX(380), SY(156), "flat top: the amplifier can't go any higher", RED, a); arrow(c, SX(620), SY(140), SX(620), SY(173), RED, a);
      zero(c, 380, b); note(c, SX(120), SY(372), "0 V", FG, b, "start"); arrow(c, SX(130), SY(345), SX(130), SY(266), FG, b); note(c, SX(150), SY(330), "floating above zero", FG, b, "start");
      note(c, SX(670), SY(294), "slow changes in this edge: likely the sound", BLUE, d, "end"); arrow(c, SX(440), SY(278), SX(440), SY(256), BLUE, d);
      c.caption("My oscilloscope, screen straightened. 200 µs per square");
    }),

    // ---------- 10 ----------
    speaker: screenScene(function (c) {
      screen(c, "screen-speaker", "My oscilloscope at the speaker: a flat-topped 602 kHz wave centered on zero", 3);
      var a = part(c, 0.1), b = part(c, 0.45);
      zero(c, 237, a); note(c, SX(380), SY(158), "the steady voltage is gone: it swings around 0 V", FG, a);
      bracket(c, 285, 369, 348, YELLOW, b); note(c, SX(327), SY(348) + F(28), "still 1.66 µs a cycle: still the carrier", YELLOW, b);
      c.caption("My oscilloscope, screen straightened. 1 µs per square");
    }),

    // ---------- 11 ----------
    zoomout: {
      enter: function (c) {
        path(c, "M40,330 H590", EDGE, 1.4);
        c.data.band = c.el("path", { fill: GREEN, "fill-opacity": 0.28, stroke: "none" }); c.data.w = path(c, "", GREEN, 2);
        c.data.avg = path(c, "", BLUE, 5); c.data.head = path(c, "M0,170 V490", FG, 1.4, null, { opacity: 0.6 }); c.data.pt = c.el("circle", { r: 7, fill: BLUE });
        c.data.cone = cone(c, 690, 330);
        c.text(40, 130, "at the speaker", { fill: GREEN, "font-size": F(16) }); c.text(40, 130 + F(24), "its average", { fill: BLUE, "font-size": F(16) });
        c.data.big = c.text(315, 540, "", { "font-size": F(20), "text-anchor": "middle", "font-weight": 600 });
        c.caption("Illustration, drawn after my scope trace. Scroll to zoom out in time");
      },
      snd: function (t) { return 0.6 * Math.sin(2 * Math.PI * 900 * t) + 0.35 * Math.sin(2 * Math.PI * 2300 * t + 1); }, // t in seconds
      update: function (c, p) {
        var k = clamp((p - 0.12) / 0.7), T = 8e-6 * Math.pow(3e-3 / 8e-6, k), self = this, N, d = "", i, t;
        // each cycle: flat on top, one dip whose depth follows the sound; the dip averages 0.3 of its depth
        var depth = function (t) { return 1.25 + 0.55 * self.snd(t); }, top = 0.36, cyc = T * 602e3;
        var avg = function (t) { return top - 0.3 * depth(t); }, Y = function (v) { return 330 - v * 92; }, X = function (t) { return 40 + 550 * t / T; };
        var fine = clamp((60 - cyc) / 35);
        if (fine > 0) { N = Math.min(2400, Math.ceil(cyc * 40)); for (i = 0; i <= N; i++) { t = T * i / N; d += (i ? "L" : "M") + X(t).toFixed(1) + "," + Y(top - depth(t) * Math.max(0, (Math.cos(2 * Math.PI * 602e3 * t + 2.4) - 0.1) / 0.9)).toFixed(1); } c.data.w.setAttribute("d", d); }
        c.data.w.setAttribute("opacity", fine.toFixed(2));
        d = "M40," + Y(top); for (i = 0; i <= 200; i++) d += "L" + (40 + 550 * i / 200).toFixed(1) + "," + Y(top - depth(T * i / 200)).toFixed(1); d += "L590," + Y(top) + "Z";
        c.data.band.setAttribute("d", d); c.data.band.setAttribute("opacity", (1 - fine).toFixed(2));
        d = ""; for (i = 0; i <= 200; i++) d += (i ? "L" : "M") + (40 + 550 * i / 200).toFixed(1) + "," + Y(avg(T * i / 200)).toFixed(1); c.data.avg.setAttribute("d", d);
        c.data.T = T; c.data.avgAt = avg; c.data.Y = Y; c.data.dirty = true;
        var us = T * 1e6; c.data.big.textContent = (us < 100 ? us.toFixed(0) + " µs" : (us / 1e3).toFixed(us < 1e3 ? 2 : 1) + " ms") + " across: " + Math.round(cyc).toLocaleString("en-US") + " carrier cycles";
      },
      tick: function (c, t, p) {
        first(this, c, p); if (still()) { if (!c.data.dirty) return; t = 1.3; } c.data.dirty = false;
        var u = (t / 4) % 1, a = c.data.avgAt(u * c.data.T), X = 40 + 550 * u;
        c.data.head.setAttribute("transform", "translate(" + X.toFixed(1) + ",0)"); set(c.data.pt, { cx: X.toFixed(1), cy: c.data.Y(a).toFixed(1) });
        c.data.cone.setAttribute("transform", "translate(" + (a * 95).toFixed(1) + ",0)");
      }
    },

    // ---------- 12 ----------
    debug: {
      enter: function (c) {
        var self = this, x = function (k) { return 330 + (k - 350) / 700 * 430; };
        c.data.x = x; c.data.k = 0; c.data.to = 0;
        path(c, "M70,230 H220 M70,430 H220 M70,230 V280 M70,380 V430 M220,230 V320 M220,340 V430", FG, 2.6); c.data.cap = path(c, "M192,320 H248 M192,340 H248", FG, 2.6); c.data.coil = path(c, coil(70, 280, 380), YELLOW, 4);
        c.data.hand = c.el("g", { opacity: 0 });
        [[70, 230], [70, 430]].forEach(function (q) { c.el("circle", { cx: q[0], cy: q[1], r: 17, fill: PURPLE, "fill-opacity": 0.35, stroke: PURPLE, "stroke-width": 2.4 }, c.data.hand); });
        path(c, "M53,232 C-6,260 -6,400 53,428", PURPLE, 2.4, c.data.hand, { "stroke-dasharray": "5 6" }); c.text(104, 208, "two fingers", { fill: PURPLE, "font-size": F(15) }, c.data.hand);
        axes(c, 330, 170, 765, 470);
        [400, 600, 800, 1000].forEach(function (k) { c.text(x(k), 492, k + (k === 1000 ? " kHz" : ""), { fill: DIM, "font-size": F(13), "text-anchor": "middle" }); });
        path(c, "M" + x(600) + ",470 V180", GREEN, 1.8, null, { "stroke-dasharray": "5 6" }); c.text(x(600) - 8, 190, "the station", { fill: GREEN, "font-size": F(14), "text-anchor": "end" });
        c.data.curve = path(c, "", RED, 3.4); c.data.hit = c.el("circle", { r: 8, fill: GREEN, cx: x(600) });
        c.data.big = c.text(400, 548, "", { "font-size": F(20), "text-anchor": "middle", "font-weight": 600 });
        var box = controls(c, seg("Inductor", [["off", "Hands off"], ["on", "Touch both ends"]], "off"));
        onSeg(box, function (v) { c.data.to = v === "on" ? 1 : 0; if (still()) { c.data.k = c.data.to; self.draw(c); } });
        this.draw(c); c.caption("Illustration of the capacitance explanation, which I didn't test");
      },
      draw: function (c) {
        var pF = 165 + 125 * c.data.k, Q = 4, d = "", x = c.data.x, r = resp(STATION, pF, Q);
        for (var i = 0; i <= 240; i++) { var k = 350 + 700 * i / 240; d += (i ? "L" : "M") + x(k).toFixed(1) + "," + (468 - 250 * resp(k * 1e3, pF, Q)).toFixed(1); }
        c.data.curve.setAttribute("d", d); c.data.hit.setAttribute("cy", (468 - 250 * r).toFixed(1)); c.data.hand.setAttribute("opacity", c.data.k.toFixed(2));
        c.data.big.textContent = c.data.k > 0.5 ? "more capacitance, lower peak: louder" : "peak above the station: quiet"; c.data.big.setAttribute("fill", c.data.k > 0.5 ? GREEN : FG);
      },
      tick: function (c) { var g = c.data.to - c.data.k; if (Math.abs(g) < 0.002) return; c.data.k += g * 0.09; if (Math.abs(g) < 0.01) c.data.k = c.data.to; this.draw(c); }
    },

    // ---------- 13 ----------
    next: {
      enter: function (c) {
        var G = drawCircuit(c, true); c.data.G = G; STAGES.forEach(function (s) { G[s.k].style.opacity = 0.34; });
        var a = part(c, 0.08), b = part(c, 0.34), d = part(c, 0.6);
        c.el("path", { d: "M196,210 V250 L226,230Z", fill: "#2a2440", stroke: PURPLE, "stroke-width": 2.6, "stroke-linejoin": "round" }, a); path(c, "M226,230 H237", PURPLE, 2.6, a);
        path(c, "M211,262 V508", PURPLE, 1.6, a, { "stroke-dasharray": "4 5" }); note(c, 211, 530, "buffer: stops the rest", PURPLE, a); note(c, 211, 530 + F(22), "of the circuit loading the tank", PURPLE, a);
        path(c, "M342,230 V334 M342,346 V450 M324,334 H360 M324,346 H360", YELLOW, 3, b);
        path(c, "M342,462 V508", YELLOW, 1.6, b, { "stroke-dasharray": "4 5" }); path(c, "M342,508 H560", YELLOW, 1.6, b, { "stroke-dasharray": "4 5" }); note(c, 590, 530, "10 nF capacitor: stops the", YELLOW, b); note(c, 590, 530 + F(22), "carrier before the amplifier", YELLOW, b);
        path(c, "M58,230 V108 M34,80 L58,108 L82,80 M58,108 V80", GREEN, 3.4, d); path(c, "M400,450 V462 M382,462 H418 M389,468 H411 M396,474 H404", GREEN, 3.4, d); path(c, "M95,450 H709", GREEN, 3, d);
        note(c, 104, 122, "a better antenna", GREEN, d, "start"); note(c, 430, 474, "and a solid ground", GREEN, d, "start");
        c.caption("What I'd add, drawn onto the same circuit");
      },
      update: showParts,
      tick: function (c, t, p) { first(this, c, p); }
    }
  });

  // ---------- Hand-offs: what carries over from each step into the next ----------
  var U = Walk.u, ease = U.ease, sg = U.seg, pts = U.pts, LIME = "#c9f56a";
  function trace(fn, n) { var p = []; for (var i = 0; i <= n; i++) { var x = 86 + 594 * i / n; p.push([SX(x), SY(fn(x))]); } return p; } // drawn over a scope photo, in its screen units
  var SINE = trace(function (x) { return 202 - 47 * Math.cos(2 * Math.PI * (x - 165) / 82.5); }, 500);
  var HALF = trace(function (x) { return 198 - 68 * Math.max(0, Math.cos(2 * Math.PI * (x - 86) / 14)); }, 850);
  var DIP = [[-16, 205], [-13, 278], [-8, 281], [-5, 312], [0, 322], [5, 300], [12, 226], [19, 207], [66.5, 205]];
  var CLIPPED = trace(function (x) { var q = ((x - 120 + 16) % 82.5 + 82.5) % 82.5 - 16, i = 0; while (i < 7 && DIP[i + 1][0] < q) i++; return DIP[i][1] + (DIP[i + 1][1] - DIP[i][1]) * clamp((q - DIP[i][0]) / (DIP[i + 1][0] - DIP[i][0])); }, 850);
  function probe(A, B, h, T) { T.hide(A.data.dot, A.data.ping, B.data.dot, B.data.ping); T.move(0, [A.data.px, 556], [B.data.px, 556], ease(sg(h, 0.1, 0.8)), 7, GREEN); }
  function out(h) { return 1 - sg(h, 0.8, 1); }
  var H = {
    // the station's wave arrives at the antenna end of the radio
    circuit: function (A, B, h, T) { var k = ease(sg(h, 0.08, 0.85)), w = B.data.G.waves[0]; T.hide(A.data.m, w); T.line(0, pts(A.data.m), pts(w), k, { col: [RED, YELLOW], w: [1.6, 1.5] }); },
    // each stage's box splits up and lands on its real parts, and the outlines stay there
    board: function (A, B, h, T) {
      var n = 0; T.hide(B.data.idle); STAGES.forEach(function (s) { T.hide(A.data.G[s.k + "Box"]); });
      STOPS.forEach(function (q, i) { var s = STAGES[q.stage], k = ease(sg(h, 0.04 + i * 0.02, 0.74 + i * 0.02)); q.at.forEach(function (e) { var a = [s.box[0], 88, s.box[1], 392, 12, 0]; T.rect(n, a, place(e), k, { col: INK, w: 5.6, o: sg(h, 0.45, 0.85) }); T.rect(14 + n++, a, place(e), k, { col: s.color, w: [1.2, 2.6], o: [0.16, 1] }); }); });
    },
    // the real coil and capacitor lift off the board, and each turns into its own symbol
    tank: function (A, B, h, T) {
      var k = ease(sg(h, 0.06, 0.72)), o = 1 - ease(sg(h, 0.74, 0.96)), q = B.data.cuts, m = U.mix, small = ease(Math.min(1, k * 1.7));
      q[0].at(m(BX(COIL[0]), 76, k), m(BY(COIL[1]), 330, k), m(0, 90 - COIL[4], k), m(BK, 0.72, k)); q[1].at(m(BX(TUNER[0]), 230, k), m(BY(TUNER[1]), 330, k), 0, m(BK, 0.13, small));
      q[1].b.setAttribute("stroke", U.hexMix(YELLOW, BLUE, k)); q.forEach(function (r) { r.g.setAttribute("opacity", o); [r.b, r.edge].forEach(function (n) { n.setAttribute("stroke-opacity", 1 - sg(h, 0.55, 0.8)); }); });
    },
    // the peak I expected meets the sweep I measured
    measured: function (A, B, h, T) {
      var k = ease(sg(h, 0.1, 0.85)), a = A.data.hit; T.hide(A.data.curve, a, B.data.fit, B.data.dots[2]); T.line(0, pts(A.data.curve), pts(B.data.fit), k, { col: [RED, BLUE], w: [3.4, 3] });
      T.move(0, [+a.getAttribute("cx"), +a.getAttribute("cy")], [B.data.X(600), B.data.Y(120)], k, 8, [GREEN, RED]);
    },
    // the response curve ripples into the wave on the scope
    antenna: function (A, B, h, T) { T.hide(A.data.fit); T.line(0, pts(A.data.fit), SINE, ease(sg(h, 0.1, 0.8)), { col: [BLUE, LIME], w: [3, 4], o: out(h) }); },
    // the scope's wave drops into the detector
    detector: function (A, B, h, T) { T.hide(B.data.src); T.line(0, SINE, pts(B.data.src), ease(sg(h, 0.12, 0.88)), { col: [LIME, RED], w: [4, 1.4], o: sg(h, 0, 0.1) }); },
    // half a wave on paper becomes half a wave on the scope
    "after-detector": function (A, B, h, T) { T.hide(A.data.v); T.line(0, pts(A.data.v), HALF, ease(sg(h, 0.1, 0.8)), { col: [YELLOW, LIME], w: [1.3, 2], o: [0.75, out(h)] }); },
    // the probe moves one part down the chain, and the signal grows and lifts off zero
    amplifier: function (A, B, h, T) { probe(A, B, h, T); var k = ease(sg(h, 0.12, 0.8)), w = SX(680) - SX(86); T.rect(0, [SX(86), SY(128), w, 70 * 0.95, 0], [SX(86), SY(178), w, 77 * 0.95, 0], k, { col: LIME, w: 1.5, fill: LIME, fo: 0.22, o: Math.min(sg(h, 0, 0.12), out(h)) }); },
    // past the last capacitor, zoomed back in: the band opens into single cycles
    speaker: function (A, B, h, T) { probe(A, B, h, T); var flat = [[SX(86), SY(178)], [SX(680), SY(178)]]; T.line(0, flat, CLIPPED, ease(sg(h, 0.12, 0.82)), { col: LIME, w: [3, 4], o: Math.min(sg(h, 0, 0.12), out(h)) }); },
    // the same wave, lifted off the screen so we can zoom out
    zoomout: function (A, B, h, T) { T.hide(B.data.w); T.line(0, CLIPPED, pts(B.data.w), ease(sg(h, 0.12, 0.88)), { col: [LIME, GREEN], w: [4, 2], o: sg(h, 0, 0.1) }); },
    // the sound that was left becomes the peak I was chasing
    debug: function (A, B, h, T) { T.hide(A.data.avg, B.data.curve); T.line(0, pts(A.data.avg), pts(B.data.curve), ease(sg(h, 0.1, 0.88)), { col: [BLUE, RED], w: [5, 3.4] }); },
    // the coil and capacitor go back into the full circuit
    next: function (A, B, h, T) {
      var k = ease(sg(h, 0.1, 0.88)), G = B.data.G; T.hide(A.data.coil, A.data.cap, G.coil, G.cap); T.line(0, pts(A.data.coil), pts(G.coil), k, { col: YELLOW, w: [4, 3], o: [1, 0.34] });
      [0, 1].forEach(function (i) { T.line(1 + i, [[192, 320 + 20 * i], [248, 320 + 20 * i]], [[76, 322 + 16 * i], [114, 322 + 16 * i]], k, { col: [FG, BLUE], w: [2.6, 3], o: [1, 0.34] }); });
    }
  };
  H.amplifier.hold = H.speaker.hold = true; // same scope, so its frame stays put
  Walk.hand(H);
})();
