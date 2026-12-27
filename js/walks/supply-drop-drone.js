// Supply-drop drone walkthrough: the need and the goal, the build, then the wave detector from camera to servo. Photos and clips are ours. The 3D drone is an illustration, shaped on the frame in our photo.
// The heat map, the scatter, the histogram and the score trace are real, read out of our MATLAB files (drone-data.js).
(function () {
  var BLUE = "#76c3ef", RED = "#ff7a9a", YELLOW = "#ecd77a", GREEN = "#62d2b0", PURPLE = "#b8a4f4", DIM = "#aaa296", FG = "#efe9df", CARD = "#1b1916", EDGE = "#3a352f", WALL = "#5a534a";
  var IMG = "../../img/supply-drop-drone/", D = window.WAVE, U = Walk.u, clamp = U.clamp, sg = U.seg, mix = U.mix, ease = U.ease, set = U.set, still = U.still;
  function F(n) { return U.phone.matches ? Math.round(n * 1.4) : n; } // text sizes: larger on a phone
  function mid(c, x, y, s, n, col, g) { return c.text(x, y, s, { "font-size": F(n), "text-anchor": "middle", fill: col || FG }, g); }
  function show(n, on) { n.style.opacity = on ? 1 : 0; }
  function soft(c, g) { g = g || c.el("g", {}); g.style.opacity = 0; return c.soft(g, "opacity .4s"); }
  function box(c, r, col, more, g) { var a = { x: r[0], y: r[1], width: r[2], height: r[3], rx: 12, fill: CARD, stroke: col || EDGE, "stroke-width": 2 }; for (var k in more) a[k] = more[k]; return c.el("rect", a, g); }
  function line(c, d, col, w, g, more) { var a = { d: d, fill: "none", stroke: col, "stroke-width": w || 2.5, "stroke-linecap": "round", "stroke-linejoin": "round" }; for (var k in more) a[k] = more[k]; return c.el("path", a, g); }
  function arrow(c, x1, y1, x2, y2, col, g) { var a = Math.atan2(y2 - y1, x2 - x1), h = 11; return line(c, "M" + x1 + "," + y1 + " L" + x2 + "," + y2 + " M" + (x2 - h * Math.cos(a - 0.5)) + "," + (y2 - h * Math.sin(a - 0.5)) + " L" + x2 + "," + y2 + " L" + (x2 - h * Math.cos(a + 0.5)) + "," + (y2 - h * Math.sin(a + 0.5)), col, 2.5, g); }
  function M(p) { return p.map(function (q, i) { return (i ? "L" : "M") + q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(""); }

  // The code in the text box: the line that is happening now is lit.
  function code(name, p, at) { var L = document.querySelectorAll('[data-scene="' + name + '"] .cl'), k = at !== undefined ? at : Math.min(L.length - 1, Math.floor(clamp((p - 0.06) / 0.84) * L.length)); L.forEach(function (n, i) { n.classList.toggle("on", i === k); }); }

  // A photo or clip placed on the drawing at r = [x, y, w, h].
  function shot(c, src, r, label) {
    var w = document.createElement("div"), b = document.createElement("figure"), v = /mp4$/.test(src), n = document.createElement(v ? "video" : "img"); w.className = "clip-layer"; b.className = "shot";
    if (v) { n.muted = true; n.loop = true; n.playsInline = true; n.preload = "auto"; n.poster = IMG + src.replace("mp4", "jpg"); n.setAttribute("role", "img"); n.setAttribute("aria-label", label); } else n.alt = label;
    n.src = IMG + src; b.appendChild(n); w.appendChild(b); c.stage.appendChild(w); return { b: b, n: n, v: v, r: r };
  }
  function place(c, q, o) {
    var m = c.svg.ownerSVGElement.getScreenCTM(), s = document.querySelector(".stage").getBoundingClientRect(), z = q.b.style, on = o > 0.01; z.opacity = o; z.visibility = on ? "" : "hidden";
    z.left = m.e + q.r[0] * m.a - s.left + "px"; z.top = m.f + q.r[1] * m.d - s.top + "px"; z.width = q.r[2] * m.a + "px"; z.height = q.r[3] * m.d + "px";
    if (q.v && !still()) { if (on && q.n.paused) q.n.play().catch(function () {}); else if (!on && !q.n.paused) q.n.pause(); }
  }

  // ---------- One person, carried through the walkthrough ----------
  // x, y: the top of the head. l, r: arm angles from straight up. The figure is 270 tall at s = 1.
  function make(el) { var g = el("g", {}), p = el("path", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }, g), h = el("circle", { fill: "none" }, g); return { g: g, p: p, h: h }; }
  function draw(q, m) {
    function X(x) { return (m.x + x * m.s).toFixed(1); } function Y(y) { return (m.y + y * m.s).toFixed(1); }
    function hand(side, a) { a *= Math.PI / 180; return X(side * 95 * Math.sin(a)) + "," + Y(80 - 95 * Math.cos(a)); }
    set(q.h, { cx: X(0), cy: Y(30), r: 26 * m.s, stroke: m.col, "stroke-width": m.w });
    set(q.p, { d: "M" + X(0) + "," + Y(56) + " V" + Y(180) + " L" + X(-40) + "," + Y(270) + " M" + X(0) + "," + Y(180) + " L" + X(40) + "," + Y(270) + " M" + hand(-1, m.l) + " L" + X(0) + "," + Y(80) + " L" + hand(1, m.r), stroke: m.col, "stroke-width": m.w });
  }
  Walk.actor({ make: make, draw: draw });
  function person(c, g) { var q = make(function (t, a, p) { return c.el(t, a, p || g); }); if (!g) { c.data.fig = q; c.data.man = q.g; } return q; }
  function who(c) { return c.data.m; }
  function both(t) { return 35 + 28 * Math.sin(5 * t + 2.1); }
  function be(c, x, y, s, l, r, col, w) { c.data.m = { x: x, y: y, s: s, l: l, r: r, w: w || 5, col: col || GREEN }; draw(c.data.fig, c.data.m); }

  // ---------- The trapdoor: a box, a payload, and two servo arms that close the bottom ----------
  function latch(c, x, y, s) {
    var g = c.el("g", { transform: "translate(" + x + "," + y + ") scale(" + s + ")" }), L = {};
    L.load = c.el("rect", { x: -38, y: 70, width: 76, height: 76, rx: 6, fill: YELLOW }, g);
    line(c, "M-80,0 V150 M80,0 V150 M-80,0 H80", GREEN, 5, g);
    [-1, 1].forEach(function (d) { c.el("rect", { x: d < 0 ? -140 : 84, y: 138, width: 56, height: 34, rx: 5, fill: "#3f63b5" }, g); });
    L.arms = [-1, 1].map(function () { return line(c, "", FG, 8, g); });
    L.g = g; return L;
  }
  function latchAt(L, open, fall) { // open 0 to 1 is 45 to 135 degrees, a quarter turn
    [-1, 1].forEach(function (d, i) { var a = open * Math.PI / 2; L.arms[i].setAttribute("d", "M" + d * 80 + ",155 L" + (d * (80 - 74 * Math.cos(a))).toFixed(1) + "," + (155 + 74 * Math.sin(a)).toFixed(1)); });
    L.load.setAttribute("y", 70 + fall * 170); L.load.setAttribute("opacity", 1 - sg(fall, 0.75, 1));
  }

  // ---------- The drone in 3D, in millimeters, shaped on the frame in our photo. Motors: 0 front-left, 1 front-right, 2 back-left, 3 back-right ----------
  var S = window.Solid, HUB = 46.5, Q3 = [[-HUB, HUB], [HUB, HUB], [-HUB, -HUB], [HUB, -HUB]], SPIN = [-1, 1, 1, -1]; // 1 is clockwise from above
  // Which props push harder at the start of each move, and what to say on the way out, while stopping, on the way back, and while stopping again
  var MODES = [
    { name: "Up and down", fast: [0, 1, 2, 3], slow: [], ax: 2, say: [["all four props speed up", "it climbs"], ["all four props slow down", "it stops climbing"], ["all four props slow down", "it sinks"], ["all four props speed up", "it stops sinking"]] },
    { name: "Pitch", fast: [2, 3], slow: [0, 1], ax: 1, say: [["the back pair speeds up", "the nose tips down, so it flies forward"], ["the front pair speeds up", "the nose tips up, so it brakes"], ["the front pair speeds up", "the nose tips up, so it flies backward"], ["the back pair speeds up", "the nose tips down, so it brakes"]] },
    { name: "Roll", fast: [0, 2], slow: [1, 3], ax: 0, say: [["the left pair speeds up", "it tips right, so it slides right"], ["the right pair speeds up", "it tips left, so it brakes"], ["the right pair speeds up", "it tips left, so it slides left"], ["the left pair speeds up", "it tips right, so it brakes"]] },
    { name: "Yaw", fast: [1, 2], slow: [0, 3], ax: 3, say: [["the clockwise pair speeds up, the other slows", "the whole drone turns left"], null, ["the counterclockwise pair speeds up, the other slows", "the whole drone turns right"], null] }
  ];
  var FLYBOX = 170, AIR = 95; // half the width of the ground, and how high it hovers
  var BOARD = [[-13, -17], [-6, -14], [6, -14], [13, -17], [17, -13], [14, -6], [14, 6], [17, 13], [13, 17], [6, 14], [-6, 14], [-13, 17], [-17, 13], [-14, 6], [-14, -6], [-17, -13]];
  var DR = (function () {
    var frame = [], motor = [], prop = [], i, j, a;
    Q3.forEach(function (q) {
      S.moved(S.move(q[0], q[1], 0), S.tube(41, 38.6, -6, 7, 48), frame); S.moved(S.move(q[0], q[1], -6), S.tube(8, 4, 0, 2.4, 20), frame);
      for (i = 0; i < 4; i++) S.moved(S.mul(S.move(q[0], q[1], -6), S.turn("z", i * 90)), S.box(7, -1.3, 0, 39.5, 1.3, 2.6), frame);
      S.moved(S.move(q[0], q[1], -3.6), S.tube(6.6, 0, 0, 7.5, 24), motor); S.moved(S.move(q[0], q[1], 3.9), S.tube(3, 0, 0, 3.4, 14), motor);
    });
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (q) { S.hose([[q[0] * 21, q[1] * 21, -4], [q[0] * 12, q[1] * 12, -4]], 2, 8, frame); });
    S.box(-14, -22, -7, -11.5, 22, -3, frame); S.box(11.5, -22, -7, 14, 22, -3, frame); S.box(-14, 19.5, -7, 14, 22, -3, frame); S.box(-14, -22, -7, 14, -19.5, -3, frame);
    [0, 1].forEach(function (n) { // two twisted blades
      var P = function (u, w) { var r = 3 + 33.5 * u, ch = 4.6 * Math.sin(Math.PI * (0.16 + 0.78 * u)) + 0.6, tw = (38 - 22 * u) * Math.PI / 180, x = r, y = w * ch * Math.cos(tw), z = -w * ch * Math.sin(tw) * 0.8; return n ? [-x, -y, z] : [x, y, z]; };
      for (i = 0; i < 12; i++) { S.quad(prop, P(i / 12, -1), P((i + 1) / 12, -1), P((i + 1) / 12, 1), P(i / 12, 1)); }
    }); S.tube(3.2, 0, -1.4, 1.8, 14, prop);
    var grid = [], n; for (n = -FLYBOX; n <= FLYBOX; n += 34) { S.box(n - 0.35, -FLYBOX, -0.2, n + 0.35, FLYBOX, 0, grid); S.box(-FLYBOX, n - 0.35, -0.2, FLYBOX, n + 0.35, 0, grid); }
    var shadow = []; Q3.forEach(function (q) { S.moved(S.move(q[0], q[1], 0.4), S.tube(41, 0, 0, 0.3, 40), shadow); });
    var up = S.tube(1.7, 0, 0, 1, 10), tip = S.cone(4.6, 0, 0, 10, 16);
    var nose = []; S.moved(S.mul(S.move(0, 45, -4)), S.slab([[-8, 0], [8, 0], [0, 15]], 0, 3), nose);
    return { frame: S.mesh(frame), motor: S.mesh(motor), prop: S.mesh(prop), board: S.mesh(S.slab(BOARD, 0, 2.4)), chip: S.mesh(S.box(-5, -5, 2.4, 5, 5, 3.8, S.box(-11, 6, 2.4, -6, 10, 3.4))), cell: S.mesh(S.box(-8.5, -30, -19, 8.5, 30, -8)), strap: S.mesh(S.box(-9, -5, -19.6, 9, 5, -2)),
      disc: S.mesh(S.tube(36.5, 0, 0, 0.4, 40)), glow: S.mesh(S.tube(42.4, 40.6, 5.6, 7.8, 48)), grid: S.mesh(grid), shadow: S.mesh(shadow), up: S.mesh(up), tip: S.mesh(tip), nose: S.mesh(nose) };
  })();
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); }
  var LOOK = S.view({ cx: 400, cy: 262, k: 1.36, spin: -24, tilt: -64, far: 1100, z: 62 });
  function ringPts(v, at, i, r) { var p = []; for (var j = 0; j <= 48; j++) { var a = j / 48 * 2 * Math.PI; p.push(S.spot(v, [Q3[i][0] + (r || 41) * Math.cos(a), Q3[i][1] + (r || 41) * Math.sin(a), 6], at)); } return p; }
  // One trip: lean, fly, lean back to brake, rest. It moves only because it leans: x adds up the lean twice, the way real speed and distance do.
  var LEG = 4.2, TRIP = (function () {
    var K = [[0, 0], [0.5, 1], [1.1, 1], [2.1, -1], [2.7, -1], [3.2, 0], [LEG, 0]], o = [], v = 0, x = 0, last = 0, t, i; function lean(t) { for (i = 1; i < K.length - 1 && K[i][0] < t; i++); return mix(K[i - 1][1], K[i][1], ease((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); }
    for (t = 0; t <= LEG + 0.001; t += 0.02) { var w = lean(t); v += w * 0.02; x += Math.max(0, v) * 0.02; o.push([w, (w - last) / 0.02 / 3, x]); last = w; } o.forEach(function (q) { q[2] /= x; }); return o;
  })();
  function flight(k, t) {
    var u = t % (2 * LEG), back = u >= LEG, q = u % LEG, r = TRIP[Math.min(TRIP.length - 1, Math.round(q / 0.02))], s = back ? -1 : 1, x = back ? 1 - r[2] : r[2], o = { x: 0, y: 0, z: AIR, pitch: 0, roll: 0, yaw: 0, lead: s * r[1], part: (back ? 2 : 0) + (q > 1.55 ? 1 : 0) };
    if (k === 0) { o.z = 62 + 74 * x; o.lead = s * r[0]; } else if (k === 1) { o.y = -78 + 156 * x; o.pitch = -17 * s * r[0]; } else if (k === 2) { o.x = -78 + 156 * x; o.roll = 17 * s * r[0]; }
    else { var y = ease(q / 3.2); o.yaw = 120 * (back ? 1 - y : y); o.lead = s * Math.min(1, 6 * y * (1 - y)); o.part = back ? 2 : 0; }
    return placed(o);
  }
  function placed(o) { o.t = S.mul(S.move(o.x, o.y, o.z), S.turn("z", o.yaw), S.turn("x", o.pitch), S.turn("y", o.roll)); return o; }
  function droneItems(o, d) { // everything to draw: the ground, the drone, and one lift arrow over each prop
    var T = o.t, it = [{ m: DR.grid, c: [0.36, 0.33, 0.3], a: 0.7, g: 1.2 }, { m: DR.shadow, t: S.mul(S.move(o.x, o.y, 0), S.turn("z", o.yaw)), c: rgb(BLUE), a: 0.13, g: 0, glow: 1 },
      { m: DR.frame, t: T, c: [0.44, 0.45, 0.5] }, { m: DR.motor, t: T, c: [0.78, 0.6, 0.42] }, { m: DR.board, t: S.mul(T, S.move(0, 0, -1)), c: [0.86, 0.85, 0.88] }, { m: DR.chip, t: S.mul(T, S.move(0, 0, -1)), c: [0.2, 0.21, 0.25] }, { m: DR.cell, t: T, c: rgb(BLUE) }, { m: DR.strap, t: T, c: [0.2, 0.2, 0.22] }, { m: DR.nose, t: T, c: rgb(YELLOW), glow: 0.25 }];
    Q3.forEach(function (q, i) {
      var v = d.speed[i], col = v > 1.12 ? rgb(GREEN) : v < 0.88 ? rgb(RED) : [0.72, 0.7, 0.67], at = S.mul(T, S.move(q[0], q[1], 8)), h = 14 + 30 * v;
      it.push({ m: DR.prop, t: S.mul(at, S.turn("z", -d.angle[i])), c: [0.95, 0.93, 0.88] }, { m: DR.disc, t: at, c: col, a: 0.13, g: 0, glow: 1 }, { m: DR.glow, t: S.mul(T, S.move(q[0], q[1], 0)), c: col, glow: 0.35 });
      it.push({ m: DR.up, t: S.mul(at, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, h, 4]), c: col, glow: 0.3 }, { m: DR.tip, t: S.mul(at, S.move(0, 0, 4 + h)), c: col, glow: 0.3 });
    });
    return it;
  }
  var PARTS = [[[89, 42, 203, 171], "the radio I fly it with"], [[297, 40, 154, 143], "the frame: four ducts around the props"], [[474, 65, 92, 99], "one board: flight controller, motor drivers, receiver"], [[580, 42, 118, 145], "the four brushless motors"]];
  var DUCT = [[339, 73], [410, 73], [339, 140], [410, 140]];
  var FLY = [255, 40, 293, 520], TEAM = [150, 46, 500, 496], TWO = [[12, 170, 380, 213], [408, 170, 380, 213]], REEL = [110, 92, 580, 325];

  // What we recorded: [name, clips, left arm, right arm] with arms as functions of time.
  var ACTS = [
    ["Waving both arms", 63, both, both], ["Standing still", 12, function () { return 168; }, function () { return 168; }],
    ["One-arm wave", 11, function () { return 168; }, both], ["Walking past", 8, function (t) { return 165 + 10 * Math.sin(5 * t); }, function (t) { return 165 - 10 * Math.sin(5 * t); }],
    ["Clapping", 8, function (t) { return 160 + 25 * Math.sin(9 * t); }, function (t) { return 160 + 25 * Math.sin(9 * t); }], ["Stretching", 8, function (t) { return 90 + 70 * Math.sin(1.2 * t); }, function (t) { return 90 + 70 * Math.sin(1.2 * t); }],
    ["Arms up, not waving", 7, function () { return 25; }, function () { return 25; }], ["Touching head or hair", 7, function () { return 168; }, function () { return 14; }], ["Something else", 2, function () { return 140; }, function () { return 168; }]
  ];

  // The camera view shared by "people" and "flow": person 334 px tall in the frame, so the head box is 0.27 of that.
  var CAM = [60, 50, 680, 495], P = { x: 400, y: 215, s: 1.15 }, BODY = [315, 197, 170, 334], HB = 0.27 * 334, HEAD = [400 - HB / 2, 197, HB, HB];
  var ZL = [400 - 2 * HB, 197 - 1.5 * HB, 1.7 * HB, 2.2 * HB], ZR = [400 + 0.3 * HB, 197 - 1.5 * HB, 1.7 * HB, 2.2 * HB];

  // Heat map of one 1.5-second example: 7 measurements by 15 moments.
  var HX = 250, HY = 110, CW = 32, RH = 42, ROWS = ["left: sideways", "left: up, down", "left: how much", "right: sideways", "right: up, down", "right: how much", "whole body"];
  function heat(c, x) {
    c.data.cells.forEach(function (n, i) {
      var v = x[i], row = Math.floor(i / 15), kind = row === 6 ? 3 : row % 3 === 2 ? 2 : 1, col = kind === 3 ? PURPLE : kind === 2 ? YELLOW : v < 0 ? BLUE : RED, o = Math.min(1, Math.abs(v) / (kind === 3 ? 3 : kind === 2 ? 0.8 : 3));
      n.setAttribute("fill", col); n.setAttribute("fill-opacity", o.toFixed(2));
    });
    c.data.flips.textContent = "left-right flips: " + x[105] + " in the left zone, " + x[106] + " in the right";
  }
  // Scatter and histogram
  var LIM = [0, 1].map(function (k) { var v = D.pc.map(function (q) { return q[k]; }); return [Math.min.apply(null, v), Math.max.apply(null, v)]; });
  function SX(v) { return 105 + (v - LIM[0][0]) / (LIM[0][1] - LIM[0][0]) * 590; } function SY(v) { return 470 - (v - LIM[1][0]) / (LIM[1][1] - LIM[1][0]) * 385; }
  function BX(s) { return 70 + (s + 0.4) / 1.9 * 660; }
  var AX = 215, HK = 2;
  // Score trace of one test clip, sampled every 0.2 s, and the detector's own timer rules
  var TR = D.trace, TT = TR.map(function (s, i) { return 0.2 * i; });
  function TX(t) { return 80 + t / 4.6 * 640; } function TY(s) { return 330 - s * 225; }
  function timer(n) { var st = null, la = null; for (var i = 0; i <= n; i++) { if (TR[i] > 0.51) { if (st === null) st = TT[i]; la = TT[i]; } else if (la === null || TT[i] - la > 0.5) st = null; } return st === null ? 0 : TT[n] - st; }
  // "DROP" and a line ending as the wire carries it: each letter is a start bit, eight data bits (lowest first), a stop bit
  var BITS = []; "DROP\n".split("").forEach(function (ch) { var v = ch.charCodeAt(0); BITS.push(0); for (var i = 0; i < 8; i++) BITS.push(v >> i & 1); BITS.push(1); });
  function bitLine(y, h) { var p = [[60, y]], w = 680 / BITS.length; BITS.forEach(function (b, i) { var yy = b ? y : y + h; p.push([60 + i * w, yy], [60 + (i + 1) * w, yy]); }); return p; }
  function pulses(ms, y, h) { var p = [], k = 680 / 60; for (var i = 0; i < 3; i++) { var x = 60 + i * 20 * k; p.push([x, y + h], [x, y], [x + ms * k, y], [x + ms * k, y + h], [x + 20 * k, y + h]); } return p; }

  // ---------- The flood: the first two steps share one picture, so the second carries straight on from the first ----------
  var FR = [20, 24, 760, 520], WHO = { x: 455, y: 223, s: 0.4 }, SPOT = [512, 122], LAND = [512, 320], RING = [455, 120, 185, 34], VIEW = [40, 44, 226, 156];
  function tag(c, x, y, s, n, col, g, at) { return c.text(x, y, s, { "font-size": F(n), "text-anchor": at || "middle", fill: col || FG, stroke: "#0d1318", "stroke-width": 5, "paint-order": "stroke", "stroke-linejoin": "round" }, g); }
  function wave(y, a, w) { var d = "M-120," + y; for (var x = -120; x < 920; x += w) d += " q" + w / 4 + "," + -a + " " + w / 2 + ",0 t" + w / 2 + ",0"; return d; }
  function flood(c, id) {
    var d = c.data, df = c.el("defs", {}, c.room), W = c.el("g", { "clip-path": "url(#fl-" + id + ")" }, c.room);
    c.el("rect", { x: FR[0], y: FR[1], width: FR[2], height: FR[3], rx: 14 }, c.el("clipPath", { id: "fl-" + id }, df));
    [["sky", "#10161d", "#2b3b47"], ["sea", "#1f3f4e", "#142a35"], ["near", "#1a3948", "#0e1f28"]].forEach(function (q) { var g = c.el("linearGradient", { id: "fl-" + q[0] + id, x1: 0, y1: 0, x2: 0, y2: 1 }, df); c.el("stop", { offset: 0, "stop-color": q[1] }, g); c.el("stop", { offset: 1, "stop-color": q[2] }, g); });
    function fill(p, col, more, g) { var a = { d: p, fill: col, "stroke-linejoin": "round" }; for (var k in more) a[k] = more[k]; return c.el("path", a, g || W); }
    c.el("rect", { x: 20, y: 24, width: 760, height: 300, fill: "url(#fl-sky" + id + ")" }, W);
    fill("M20,320 V284 Q110,254 220,284 T450,276 T640,268 T780,280 V320 Z", "#1a262f");
    c.el("rect", { x: 20, y: 316, width: 760, height: 230, fill: "url(#fl-sea" + id + ")" }, W);
    [[70, 326, 62], [236, 322, 46], [648, 326, 66], [742, 336, 58]].forEach(function (q) { var x = q[0], y = q[1], w = q[2]; fill("M" + (x - w / 2) + "," + y + " L" + (x - w * 0.28) + "," + (y - w * 0.42) + " H" + (x + w * 0.28) + " L" + (x + w / 2) + "," + y + " Z", "#33424d", { stroke: "#4a5b67", "stroke-width": 1.5 }); });
    // the cell tower, dark
    line(c, "M134,326 L148,146 M166,326 L152,146 M136.5,294 H163.5 M139,262 H161 M141.5,230 H158.5 M144,198 H156 M136.5,294 L161,262 M163.5,294 L139,262 M139,262 L158.5,230 M161,262 L141.5,230 M141.5,230 L156,198 M158.5,230 L144,198 M150,146 V128", "#6b7b87", 2.2, W);
    line(c, "M140,150 V172 M160,150 V172", "#8b9aa5", 5, W);
    // a leaning pole, its wire in the water
    line(c, "M700,352 L718,214 M700,226 L738,231", "#5d6b75", 5, W); line(c, "M703,227 Q690,300 664,340 M735,231 Q752,300 770,346", "#5d6b75", 1.6, W);
    [[610, 372, 26], [690, 392, 34], [92, 372, 30]].forEach(function (q) { fill("M" + (q[0] - q[2]) + "," + (q[1] + 8) + " q-6,-22 14,-26 q4,-24 " + (q[2] - 12) + ",-20 q22,-6 26,16 q18,4 14,30 Z", "#24413f", { stroke: "#33584f", "stroke-width": 1.5 }); });
    d.w = [line(c, wave(346, 3, 74), "#4f7f93", 1.6, W, { opacity: 0.55 }), line(c, wave(382, 4, 96), "#4f7f93", 1.8, W, { opacity: 0.55 })];
    d.back = c.el("g", {}, W);
    // the house: only its roof is out of the water
    c.el("rect", { x: 380, y: 290, width: 27, height: 50, fill: "#59483f", stroke: "#7b675b", "stroke-width": 1.5 }, W); line(c, "M376,291 H411", "#8d776a", 5, W);
    fill("M636,331 L596,440 L680,412 Z", "#36434d", { stroke: "#8495a2", "stroke-width": 2.5 }, W); fill("M627,372 L648,367 V391 L627,396 Z", "#141d24", { stroke: "#8495a2", "stroke-width": 2 }, W); line(c, "M637.5,369.5 V393.5", "#8495a2", 1.6, W);
    fill("M356,331 H636 L596,440 H316 Z", "#4b5a66", { stroke: "#8495a2", "stroke-width": 2.5 }); line(c, "M348,353 H628 M340,375 H620 M332,397 H612 M324,419 H604", "#6d7e8b", 1.4, W, { opacity: 0.8 });
    line(c, "M380,331 L372,353 M426,331 L418,353 M472,331 L464,353 M518,331 L510,353 M564,331 L556,353 M610,331 L602,353 M394,353 L386,375 M440,353 L432,375 M486,353 L478,375 M532,353 L524,375 M578,353 L570,375 M364,375 L356,397 M410,375 L402,397 M456,375 L448,397 M502,375 L494,397 M548,375 L540,397 M594,375 L586,397 M378,397 L370,419 M424,397 L416,419 M470,397 L462,419 M516,397 L508,419 M562,397 L554,419", "#6d7e8b", 1.2, W, { opacity: 0.6 });
    d.n1 = c.el("g", {}, W); fill(wave(414, 5, 120) + " V560 H-120 Z", "url(#fl-near" + id + ")", { "fill-opacity": 0.94 }, d.n1); line(c, wave(414, 5, 120), "#6fa3b8", 2, d.n1);
    // the road is under here: a car up to its windows, and a sign
    d.car = c.el("g", {}, W); line(c, "M262,500 V416", "#8b9aa5", 5, d.car); c.el("rect", { x: 243, y: 392, width: 38, height: 38, rx: 5, transform: "rotate(45 262 411)", fill: "#4c4a35", stroke: "#a39a6a", "stroke-width": 2.5 }, d.car); line(c, "M262,424 V402 M255,409 L262,401 L269,409", "#c9c08e", 3, d.car);
    fill("M88,492 L104,452 Q107,445 116,445 H168 Q176,445 181,451 L206,478 L226,484 V510 H84 Z", "#56636e", { stroke: "#8b9aa5", "stroke-width": 2.5 }, d.car); fill("M108,478 L117,455 H138 V478 Z M145,455 H166 L188,478 H145 Z", "#1b2831", {}, d.car);
    d.n2 = c.el("g", {}, W); fill(wave(484, 6, 150) + " V570 H-120 Z", "url(#fl-near" + id + ")", {}, d.n2); line(c, wave(484, 6, 150), "#6fa3b8", 2, d.n2); line(c, wave(516, 5, 130), "#4f7f93", 1.8, d.n2, { opacity: 0.6 });
    d.over = c.el("g", {}, W);
    var r = "", s = 7; for (var i = 0; i < 90; i++) { s = s * 16807 % 2147483647; var x = 20 + s % 800; s = s * 16807 % 2147483647; var y = s % 520; r += "M" + x + "," + (y - 520) + "l-5,17M" + x + "," + y + "l-5,17"; } d.rain = line(c, r, "#a9c3d1", 1.2, W, { opacity: 0.28 });
    box(c, FR, EDGE, { fill: "none", rx: 14 }, c.room); person(c);
  }
  function water(c, t) {
    var d = c.data, m = function (n, v, w, b) { n.setAttribute("transform", "translate(" + ((t * v) % w).toFixed(1) + "," + (b * Math.sin(t * 0.9 + w)).toFixed(1) + ")"); };
    m(d.w[0], 9, 74, 1); m(d.w[1], -12, 96, 1); m(d.n1, 15, 120, 2); m(d.n2, -20, 150, 2.5); d.car.setAttribute("transform", "rotate(" + (0.8 * Math.sin(t * 0.8)).toFixed(2) + " 160 490)");
    d.rain.setAttribute("transform", "translate(0," + (24 + (still() ? 0 : t * 620 % 520)).toFixed(0) + ")");
  }
  // The drone we are aiming for: our four ducts, plus a camera and the trapdoor underneath. x, y is the middle of its frame.
  function aim(c, g) {
    var q = { g: g, b: [] }, K = 0.72, sn = 0.375, a = 8 * Math.PI / 180, P = Q3.map(function (m) { return [(m[0] * Math.cos(a) - m[1] * Math.sin(a)) * K, (m[0] * Math.sin(a) + m[1] * Math.cos(a)) * sn * K]; }).sort(function (m, n) { return m[1] - n[1]; });
    function duct(p, i) {
      var x = p[0].toFixed(1), y = p[1], R = 29.5, e = 11.1; c.el("path", { d: "M" + (p[0] - R) + "," + (y - 4) + " V" + (y + 5) + " A" + R + "," + e + " 0 0 0 " + (p[0] + R) + "," + (y + 5) + " V" + (y - 4) + " Z", fill: "#6f7684", stroke: "#9aa1ae", "stroke-width": 1.2 }, g);
      c.el("ellipse", { cx: x, cy: y - 4, rx: R, ry: e, fill: "#141a20", stroke: "#c3c8d2", "stroke-width": 2.6 }, g); c.el("ellipse", { cx: x, cy: y - 4, rx: 25, ry: 9, fill: FG, "fill-opacity": 0.13 }, g); q.b.push([line(c, "", FG, 2.4, g), p[0], y - 4, i % 3 ? 1 : -1]); c.el("ellipse", { cx: x, cy: y - 4, rx: 4, ry: 2.2, fill: "#c79a6b" }, g);
    }
    duct(P[0], 0); duct(P[1], 1); c.el("rect", { x: -17, y: -9, width: 34, height: 15, rx: 5, fill: "#3b4552", stroke: "#8b93a1", "stroke-width": 1.5 }, g); c.el("rect", { x: -13, y: 5, width: 26, height: 9, rx: 2, fill: BLUE }, g);
    line(c, "M-19,12 V60 M19,12 V60", GREEN, 3, g); q.arms = [-1, 1].map(function () { return line(c, "", FG, 4, g); }); duct(P[2], 2); duct(P[3], 3);
    c.el("circle", { cx: 0, cy: 25, r: 8, fill: "#1a2129", stroke: "#9aa1ae", "stroke-width": 1.8 }, g); q.eye = c.el("circle", { cx: 0, cy: 26, r: 3.6, fill: BLUE }, g); return q;
  }
  function aimAt(q, o, t) {
    q.g.setAttribute("transform", "translate(" + o.x.toFixed(1) + "," + o.y.toFixed(1) + ") rotate(" + o.lean.toFixed(2) + ") scale(" + o.s.toFixed(3) + ")");
    q.b.forEach(function (b, i) { var w = (still() ? 0.6 : t * 23 * b[3]) + i, x = 25 * Math.cos(w), y = 9 * Math.sin(w); b[0].setAttribute("d", "M" + (b[1] - x).toFixed(1) + "," + (b[2] - y).toFixed(1) + " L" + (b[1] + x).toFixed(1) + "," + (b[2] + y).toFixed(1)); });
    [-1, 1].forEach(function (d, i) { var a = o.open * Math.PI / 2; q.arms[i].setAttribute("d", "M" + d * 19 + ",61 L" + (d * (19 - 18 * Math.cos(a))).toFixed(1) + "," + (61 + 18 * Math.sin(a)).toFixed(1)); });
  }
  // Where the drone is at each point of the scroll: in from far away, once around the person, wait and watch, then over to the roof
  function route(p) {
    var a = ease(sg(p, 0, 0.2)), b = sg(p, 0.2, 0.48), n = (b * b * (3 - 2 * b) * 0.6 + b * 0.4) * 2 * Math.PI, e = ease(sg(p, 0.7, 0.79)), x = RING[0] + RING[2] * Math.cos(n), y = RING[1] + RING[3] * Math.sin(n), s = 0.81 + 0.19 * Math.sin(n);
    if (p < 0.2) return { x: mix(-30, x, a), y: mix(84, y, a), s: mix(0.34, s, a), far: true }; return { x: mix(x, SPOT[0], e), y: mix(y, SPOT[1], e), s: mix(s, 1, e), far: n > Math.PI && p < 0.48 };
  }
  var BEATS = ["", "It searches from above", "Its camera spots someone", "They wave both arms", "It flies over and drops supplies"];

  Walk.define({
    need: {
      enter: function (c) {
        var d = c.data; flood(c, "a"); d.x = [["cell service", 150, 112, 66], ["roads", 150, 428, 36], ["Wi-Fi", 676, 196, 34]].map(function (q) { tag(c, q[1], q[2], q[0], 21); return soft(c, line(c, "M" + (q[1] - F(q[3])) + "," + (q[2] - F(7)) + " H" + (q[1] + F(q[3])), RED, 4.5)); });
        [9, 18, 27].forEach(function (r) { line(c, "M" + (676 - r * 0.8) + "," + (238 - r * 0.75) + " A" + r * 1.1 + "," + r * 1.1 + " 0 0 1 " + (676 + r * 0.8) + "," + (238 - r * 0.75), DIM, 3.4); }); c.el("circle", { cx: 676, cy: 240, r: 3.6, fill: DIM });
        d.goal = soft(c); tag(c, WHO.x, WHO.y - 22, "stranded", 21, YELLOW, d.goal); c.caption("An illustration");
      },
      update: function (c, p) { c.data.x.forEach(function (n, i) { show(n, p > 0.08 + i * 0.14); }); show(c.data.goal, p > 0.55); },
      tick: function (c, t) { water(c, t); var a = 160 + 4 * Math.sin(t * 1.3); be(c, WHO.x, WHO.y, WHO.s, a, a, FG, 4.6); }, man: who
    },
    goal: {
      enter: function (c) {
        var d = c.data; flood(c, "b"); d.cone = c.el("path", { fill: BLUE, "fill-opacity": 0.15, stroke: BLUE, "stroke-opacity": 0.5, "stroke-width": 1.4, "stroke-linejoin": "round" }, d.back); d.dr = aim(c, c.el("g", {}, d.back)); d.at = d.back;
        d.load = c.el("g", {}, d.over); c.el("rect", { x: -16, y: -12, width: 32, height: 24, rx: 4, fill: YELLOW, stroke: "#8a7a35", "stroke-width": 1.5 }, d.load); line(c, "M0,-6 V6 M-6,0 H6", "#12110f", 3.6, d.load);
        d.box = c.el("rect", { x: WHO.x - 48, y: 206, width: 96, height: 132, fill: "none", stroke: YELLOW, "stroke-width": 3 }); d.name = soft(c); tag(c, WHO.x + 56, 222, "person", 16, YELLOW, d.name, "start");
        d.view = soft(c); box(c, VIEW, EDGE, { fill: "#11181e", rx: 10 }, d.view); c.el("path", { d: "M86,166 L118,142 H188 L222,166 Z", fill: "#4b5a66" }, d.view); d.mini = person(c, d.view); c.el("rect", { x: 118, y: 72, width: 70, height: 84, fill: "none", stroke: YELLOW, "stroke-width": 2.4 }, d.view); c.text(52, 64, "camera view", { "font-size": F(13), fill: DIM }, d.view); d.wav = c.text(254, 64, "waving", { "font-size": F(13), fill: GREEN, "text-anchor": "end" }, d.view);
        box(c, [52, 174, 202, 14], WALL, { rx: 7, "stroke-width": 1.5 }, d.view); d.bar = c.el("rect", { x: 52, y: 174, width: 0, height: 14, rx: 7, fill: GREEN }, d.view);
        d.sup = soft(c); tag(c, LAND[0] + 26, LAND[1] + 6, "supplies", 17, YELLOW, d.sup, "start"); d.beat = mid(c, 400, U.phone.matches ? 580 : 574, "", 20, YELLOW); c.caption("An illustration of the goal");
      },
      tick: function (c, t, p) {
        var d = c.data, dt = d.last === undefined ? -1 : Math.min(0.05, Math.max(0, t - d.last)), o = route(p), up, w, k; d.last = t; water(c, t); d.rain.setAttribute("opacity", 0.28 * (1 - sg(p, 0.05, 0.3)));
        // the lean follows the speed, and the drop runs on its own clock once it starts, so it falls the way things fall
        var v = dt > 0 ? (o.x - d.px) / dt : 0; d.lean = dt < 0 || still() ? 0 : d.lean + (Math.max(-15, Math.min(15, v * 0.05)) - d.lean) * (1 - Math.exp(-dt * 7)); d.px = o.x; k = p > 0.82 ? 1 : 0; d.fall = dt < 0 || still() ? k : clamp(d.fall + (k ? dt / 0.95 : -dt * 4));
        if (!still()) { o.y += 3.2 * o.s * Math.sin(t * 2.1); o.x += 2 * o.s * Math.sin(t * 1.3); } o.lean = d.lean; o.open = ease(sg(d.fall, 0, 0.3)); var home = o.far ? d.back : d.over; if (home !== d.at) { d.at = home; home.appendChild(d.cone); home.appendChild(d.dr.g); if (home === d.over) home.appendChild(d.load); } aimAt(d.dr, o, t);
        // the package rides under the drone, then lands beside the person
        var r = o.lean * Math.PI / 180, lx = o.x - Math.sin(r) * 47 * o.s, ly = o.y + Math.cos(r) * 47 * o.s, f = sg(d.fall, 0.22, 0.82), h = sg(d.fall, 0.82, 1); if (f <= 0) d.off = [lx, ly]; var s0 = d.off || [SPOT[0], SPOT[1] + 47]; if (f > 0) { lx = mix(s0[0], LAND[0], f); ly = mix(s0[1], LAND[1], f * f) - 7 * Math.sin(Math.PI * h); }
        if (d.load.parentNode !== home) home.appendChild(d.load); d.load.setAttribute("transform", "translate(" + lx.toFixed(1) + "," + ly.toFixed(1) + ") rotate(" + (f > 0 ? 0 : o.lean).toFixed(1) + ") scale(" + (f > 0 ? 1 : o.s).toFixed(3) + ")");
        // the camera sweeps the water, then locks on
        k = ease(sg(p, 0.2, 0.32)); w = Math.sin(t * 1.4) * 46; var tx = mix(o.x + w, WHO.x, k), ty = mix(344, 300, k), rw = mix(40 * o.s + 14, 48, k), ex = o.x - Math.sin(r) * 26 * o.s, ey = o.y + Math.cos(r) * 26 * o.s; d.cone.setAttribute("d", "M" + ex.toFixed(1) + "," + ey.toFixed(1) + " L" + (tx - rw).toFixed(1) + "," + ty.toFixed(1) + " A" + rw.toFixed(1) + "," + mix(9, 34, k).toFixed(1) + " 0 0 0 " + (tx + rw).toFixed(1) + "," + ty.toFixed(1) + " Z"); d.cone.setAttribute("opacity", (sg(p, 0.02, 0.06) * (1 - sg(p, 0.7, 0.75))).toFixed(2));
        k = sg(p, 0.36, 0.4) * (1 - sg(p, 0.72, 0.77)); d.box.setAttribute("opacity", k); show(d.name, p > 0.39 && p < 0.73); show(d.view, p > 0.46 && p < 0.8); d.wav.setAttribute("opacity", sg(p, 0.55, 0.57)); d.bar.setAttribute("width", (202 * sg(p, 0.56, 0.69)).toFixed(1)); show(d.sup, d.fall > 0.95);
        // arms: down, up and waving, then down once the supplies land
        up = ease(sg(p, 0.5, 0.55)) * (1 - ease(sg(d.fall, 0.85, 1))); w = mix(160 + 4 * Math.sin(t * 1.3), 44 + 26 * Math.sin(5 * t + 2.1), up); k = U.hexMix(FG, GREEN, up); be(c, WHO.x, WHO.y, WHO.s, w, w, k, 4.6); draw(d.mini, { x: 153, y: 80, s: 0.25, l: w, r: w, w: 3.4, col: k });
        k = p < 0.03 ? 0 : p < 0.34 ? 1 : p < 0.52 ? 2 : p < 0.71 ? 3 : 4; if (d.beat.textContent !== BEATS[k]) d.beat.textContent = BEATS[k];
      },
      man: function (c) { var m = {}; for (var k in c.data.m) m[k] = c.data.m[k]; m.col = FG; return m; }
    },
    kit: {
      enter: function (c) {
        c.el("image", { href: IMG + "kit.jpg", x: 80, y: 40, width: 640, height: 492, "aria-label": "The drone kit laid out on a bench with soldering tools" }, c.room);
        c.data.r = PARTS.map(function (q) { var g = soft(c); box(c, q[0], YELLOW, { fill: "none", "stroke-width": 3.5 }, g); mid(c, 400, 570, q[1], 18, YELLOW, g); return g; });
        c.caption("Our kit on the bench");
      },
      update: function (c, p) { var k = p < 0.08 ? -1 : Math.min(3, Math.floor((p - 0.08) / 0.23)); c.data.r.forEach(function (g, i) { show(g, i === k); }); }
    },
    move: {
      enter: function (c) {
        var d = c.data; d.spin = [0, 0]; d.angle = [0, 40, 80, 120]; d.speed = [1, 1, 1, 1]; d.mode = 0; d.t = 0; d.was = null; d.mix = 1;
        d.drop = line(c, "", BLUE, 1.6, null, { "stroke-dasharray": "3 6", opacity: 0.7 }); d.axis = ["left, right", "forward, back", "up, down"].map(function (s, i) { var g = soft(c); return { g: g, l: line(c, "", YELLOW, 2.4, g), n: c.text(0, 0, s, { "font-size": F(14), fill: YELLOW, "text-anchor": "middle", stroke: "#12110f", "stroke-width": 4, "paint-order": "stroke" }, g) }; });
        d.front = c.text(0, 0, "front", { "font-size": F(13), "text-anchor": "middle", fill: YELLOW, stroke: "#12110f", "stroke-width": 4, "paint-order": "stroke" }); d.how = mid(c, 400, U.phone.matches ? 540 : 556, "", 18); d.what = mid(c, 400, (U.phone.matches ? 540 : 556) + F(24), "", 17, GREEN);
        var b = document.createElement("div"); b.className = "controls scene-html"; b.innerHTML = '<div class="seg" role="group" aria-label="Which move to watch">' + MODES.map(function (m, i) { return '<button type="button" data-v="' + i + '" aria-pressed="' + !i + '">' + m.name + "</button>"; }).join("") + "</div>"; c.stage.appendChild(b); d.box = b; var self = this;
        b.addEventListener("click", function (e) { var x = e.target.closest("button"); if (x) { d.mine = true; self.pick(c, +x.dataset.v); } }); this.pick(c, 0); c.caption("Illustration. Green props speed up, pink slow down. Drag to look around");
      },
      pick: function (c, k) {
        var d = c.data; if (k === d.mode && d.how.textContent) return; d.was = d.pos; d.mix = d.was && !still() ? 0 : 1; d.mode = k; d.t = 0; this.say(c, 0);
        d.box.querySelectorAll("button").forEach(function (x, i) { x.setAttribute("aria-pressed", String(i === k)); }); d.axis.forEach(function (a, i) { a.g.style.opacity = i === MODES[k].ax ? 1 : 0; });
      },
      say: function (c, i) { var q = MODES[c.data.mode].say[i]; c.data.how.textContent = q[0]; c.data.what.textContent = q[1]; },
      update: function (c, p) { if (!c.data.mine) this.pick(c, Math.min(3, Math.floor(p / 0.25))); },
      tick: function (c, t) {
        var d = c.data, dt = d.last ? Math.min(0.05, Math.max(0, t - d.last)) : 0, md = MODES[d.mode]; d.last = t; d.mix = Math.min(1, d.mix + dt * 2.2); d.t += dt; var o = flight(d.mode, still() ? (d.mode ? 0.42 : 0.8) : d.t), k = ease(d.mix); this.say(c, o.part);
        if (k < 1) { ["x", "y", "z", "pitch", "roll"].forEach(function (q) { o[q] = mix(d.was[q], o[q], k); }); var y0 = (d.was.yaw % 360 + 540) % 360 - 180; o.yaw = mix(y0, o.yaw, k); placed(o); } d.pos = o;
        Q3.forEach(function (q, i) { var w = 1 + (md.fast.indexOf(i) >= 0 ? 1 : -1) * 0.62 * Math.max(-1, Math.min(1, o.lead)); d.speed[i] += (w - d.speed[i]) * (still() ? 1 : 1 - Math.exp(-dt * 14)); d.angle[i] += SPIN[i] * d.speed[i] * 560 * dt; });
        var v = S.view(LOOK); v.spin += d.spin[0]; v.tilt += d.spin[1]; if (U.phone.matches) v.k *= 1.04; d.v = v; d.at = o.t; S.show(c, v, droneItems(o, d));
        var a = S.spot(v, [o.x, o.y, o.z - 20]), g = S.spot(v, [o.x, o.y, 0]), n = S.spot(v, [0, 96, 0], o.t); d.drop.setAttribute("d", M([a, g])); set(d.front, { x: n[0].toFixed(1), y: (n[1] + 4).toFixed(1) });
        [[[-120, -FLYBOX - 12, 0], [120, -FLYBOX - 12, 0]], [[FLYBOX + 12, -120, 0], [FLYBOX + 12, 120, 0]], [[-FLYBOX - 8, 0, 20], [-FLYBOX - 8, 0, 170]]].forEach(function (q, i) {
          if (i !== md.ax) return; var A = S.spot(v, q[0]), B = S.spot(v, q[1]), an = Math.atan2(B[1] - A[1], B[0] - A[0]), hd = function (P, s) { return [[P[0] + s * 11 * Math.cos(an - 0.5), P[1] + s * 11 * Math.sin(an - 0.5)], P, [P[0] + s * 11 * Math.cos(an + 0.5), P[1] + s * 11 * Math.sin(an + 0.5)]]; };
          d.axis[i].l.setAttribute("d", M([A, B]) + M(hd(A, 1)) + M(hd(B, -1))); var m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], nx = -Math.sin(an), ny = Math.cos(an), out = (m[0] - 400) * nx + (m[1] - 320) * ny > 0 ? 1 : -1; set(d.axis[i].n, { x: (m[0] + out * nx * (i === 0 ? 20 : 52)).toFixed(1), y: (m[1] + out * ny * 22 + 5).toFixed(1) });
        });
      }
    },
    fly: {
      enter: function (c) { c.data.v = shot(c, "flight.mp4", FLY, "The drone lifting off a classroom table"); c.caption("Our test flight"); },
      tick: function (c) { place(c, c.data.v, 1); }
    },
    signal: {
      enter: function (c) {
        c.data.v = [shot(c, "clip-both-arms.mp4", TWO[0], "Nathaniel waving both arms over their head"), shot(c, "clip-one-arm.mp4", TWO[1], "Nathaniel waving one arm")]; mid(c, 400, 126, "a common call for help", 22, YELLOW);
        mid(c, TWO[0][0] + 190, 424, "both arms: drop", 20, GREEN); mid(c, TWO[1][0] + 190, 424, "one arm: not the signal", 20, DIM); c.caption("Two of our test clips");
      },
      tick: function (c) { c.data.v.forEach(function (v) { place(c, v, 1); }); }
    },
    map: {
      enter: function (c) {
        var d = c.data; d.cards = [["1  Record", "126 example clips", "Aero_record_waves.m"], ["2  Train", "a model of a wave", "Aero_train_wave_model.m"], ["3  Watch live", "every camera frame", "Aero_wave_detector.m"]].map(function (r, i) {
          var g = soft(c), x = 10 + i * 270; box(c, [x, 80, 240, 128], [BLUE, YELLOW, GREEN][i], {}, g); mid(c, x + 120, 118, r[0], 21, [BLUE, YELLOW, GREEN][i], g); mid(c, x + 120, 152, r[1], 16, FG, g); mid(c, x + 120, 186, r[2], 13, DIM, g); if (i) arrow(c, x - 27, 144, x - 5, 144, WALL, g); return g;
        });
        d.low = soft(c); line(c, "M670,208 V262 H270 V330", WALL, 2.5, d.low, { "stroke-dasharray": "5 7" }); [["Laptop", "webcam, MATLAB", 185, 170, FG], ["Arduino", "the servo code", 425, 160, FG], ["Servos", "the trapdoor", 655, 125, FG]].forEach(function (r) { box(c, [r[2], 330, r[3], 110], WALL, {}, d.low); mid(c, r[2] + r[3] / 2, 380, r[0], 20, r[4], d.low); mid(c, r[2] + r[3] / 2, 412, r[1], 14, DIM, d.low); });
        line(c, "M355,385 H425 M585,385 H655", YELLOW, 4, d.low); mid(c, 390, 480, "USB cable", 15, YELLOW, d.low); d.dot = c.el("circle", { r: 8, fill: YELLOW }, d.low); d.w = mid(c, 400, 540, "one word: DROP", 22, YELLOW, soft(c)); person(c);
      },
      update: function (c, p) { c.data.cards.forEach(function (g, i) { show(g, p > 0.04 + i * 0.16); }); show(c.data.low, p > 0.55); show(c.data.w.parentNode, p > 0.72); },
      tick: function (c, t, p) { be(c, 85, 330, 0.5, both(t), both(t), GREEN, 4); var k = still() ? 0.5 : (t * 0.6) % 1; set(c.data.dot, { cx: 355 + 300 * k, cy: 385, opacity: p > 0.72 && !(k > 0.23 && k < 0.77) ? 1 : 0 }); }, man: who
    },
    record: {
      enter: function (c) {
        person(c); c.data.sq = []; var i = 0; ACTS.forEach(function (a, k) { for (var n = 0; n < a[1]; n++, i++) c.data.sq.push([k, c.soft(c.el("rect", { x: 322 + i % 14 * 33, y: 110 + Math.floor(i / 14) * 33, width: 27, height: 27, rx: 5, fill: k ? RED : GREEN }), "opacity .3s")]); });
        c.data.name = mid(c, 155, 500, "", 20); c.data.sub = mid(c, 155, 532, "", 16, DIM); mid(c, 550, 450, "one square, one clip", 16, DIM); c.text(550, 490, "63 waving", { "font-size": F(20), fill: GREEN, "text-anchor": "middle" }); c.text(550, 526, "63 not waving", { "font-size": F(20), fill: RED, "text-anchor": "middle" });
      },
      update: function (c, p) { var k = c.data.k = Math.min(8, Math.floor(p * 9)); code("record", p); c.data.sq.forEach(function (q) { q[1].style.opacity = q[0] === k ? 1 : q[0] < k ? 0.45 : 0.14; }); c.data.name.textContent = ACTS[k][0]; c.data.sub.textContent = ACTS[k][1] + " clips"; },
      tick: function (c, t) { var a = ACTS[c.data.k || 0], x = c.data.k === 3 && !still() ? 60 * Math.sin(1.5 * t) : 0; be(c, 155 + x, 170, 1.05, a[2](t), a[3](t), c.data.k ? RED : GREEN); }, man: who
    },
    people: {
      enter: function (c) {
        box(c, CAM, WALL, { fill: "none" }, c.room); person(c); var d = c.data; d.far = soft(c); d.fig2 = person(c, d.far); d.body = box(c, BODY, YELLOW, { fill: "none", rx: 0, "stroke-width": 3 }); d.t = soft(c); mid(c, 400, 185, "person", 16, YELLOW, d.t);
        box(c, [170 - HB * 0.24, 325 - 0.24 * 18 / 1.15 * 2, HB * 0.48, HB * 0.48], YELLOW, { fill: "none", rx: 0, "stroke-width": 2.5 }, d.far); mid(c, 170, 515, "farther away,", 15, DIM, d.far); mid(c, 170, 537, "smaller ruler", 15, DIM, d.far);
        d.r = soft(c); var x = HEAD[0] + HB + 16; line(c, "M" + x + "," + HEAD[1] + " h12 m-6,0 v" + HB + " m-6,0 h12", BLUE, 2.5, d.r); c.text(x + 24, HEAD[1] + HB / 2 - 4, "1 box height:", { "font-size": F(17), fill: BLUE }, d.r); c.text(x + 24, HEAD[1] + HB / 2 + 24, "the ruler", { "font-size": F(17), fill: BLUE }, d.r); c.caption("A drawing of what the camera sees");
      },
      update: function (c, p) { var d = c.data, k = ease(sg(p, 0.34, 0.5)); code("people", p); set(d.body, { x: mix(BODY[0], HEAD[0], k), y: BODY[1], width: mix(BODY[2], HB, k), height: mix(BODY[3], HB, k), opacity: sg(p, 0.06, 0.1) }); show(d.t, p > 0.08); show(d.r, p > 0.54); show(d.far, p > 0.72); },
      tick: function (c, t) { be(c, P.x, P.y, P.s, both(t), both(t)); draw(c.data.fig2, { x: 170, y: 325, s: 0.55, l: both(t + 1), r: both(t + 1), w: 4, col: GREEN }); }, man: who
    },
    flow: {
      enter: function (c) {
        var d = c.data; box(c, CAM, WALL, { fill: "none" }, c.room); person(c); box(c, HEAD, YELLOW, { fill: "none", rx: 0, "stroke-width": 3 }); d.z = [ZL, ZR].map(function (z) { return box(c, z, BLUE, { rx: 0, fill: BLUE, "fill-opacity": 0.07 }); });
        var g = ""; d.pt = [ZL, ZR].map(function (z) { var q = []; for (var x = z[0] + 6; x < z[0] + z[2]; x += 12) for (var y = z[1] + 6; y < z[1] + z[3]; y += 12) { q.push([x, y]); g += "M" + x.toFixed(1) + "," + y.toFixed(1) + "h.01"; } return q; });
        d.grid = soft(c, line(c, g, WALL, 2.5)); d.ar = [line(c, "", FG, 2), line(c, "", FG, 2)]; d.n = soft(c); d.v = [];
        [[ZL[0] - 14, "end"], [ZR[0] + ZR[2] + 14, "start"]].forEach(function (q) { ["sideways", "up, down", "moving"].forEach(function (s, i) { c.text(q[0], 92 + i * 66, s, { "font-size": F(14), fill: DIM, "text-anchor": q[1] }, d.n); d.v.push(c.text(q[0], 118 + i * 66, "", { "font-size": F(20), fill: [RED, BLUE, YELLOW][i], "text-anchor": q[1] }, d.n)); }); });
        d.f = soft(c); mid(c, 400, 585, "speeds are in box heights per second", 16, DIM, d.f); c.caption("A drawing, using the detector's own zone sizes and cutoff");
      },
      update: function (c, p) { code("flow", p); show(c.data.grid, p > 0.03); c.data.ar.forEach(function (n) { n.setAttribute("opacity", sg(p, 0.08, 0.14)); }); show(c.data.n, p > 0.45); show(c.data.f, p > 0.5); },
      tick: function (c, t) {
        var a = both(t) * Math.PI / 180, da = 140 * Math.cos(5 * t + 2.1) * Math.PI / 180, sy = P.y + 80 * P.s, len = 95 * P.s; be(c, P.x, P.y, P.s, both(t), both(t));
        c.data.pt.forEach(function (q, i) {
          var sd = i ? 1 : -1, ux = sd * Math.sin(a), uy = -Math.cos(a), dd = "", n = 0, sx = 0, sv = 0;
          q.forEach(function (o) { var x = o[0] - P.x, y = o[1] - sy, r = x * ux + y * uy; if (r < 0 || r > len || Math.abs(x * uy - y * ux) > 13) return; var vx = sd * Math.cos(a) * da * r / HB, vy = Math.sin(a) * da * r / HB; if (Math.hypot(vx, vy) <= 0.6) return; n++; sx += vx; sv += vy; dd += "M" + o[0].toFixed(1) + "," + o[1].toFixed(1) + "l" + (vx * 13).toFixed(1) + "," + (vy * 13).toFixed(1); });
          c.data.ar[i].setAttribute("d", dd); var V = [n ? sx / n : 0, n ? sv / n : 0]; [0, 1].forEach(function (k) { c.data.v[i * 3 + k].textContent = (V[k] < 0 ? "−" : "+") + Math.abs(V[k]).toFixed(1); }); c.data.v[i * 3 + 2].textContent = Math.round(100 * n / q.length) + "%";
        });
      }, man: who
    },
    features: {
      enter: function (c) {
        var d = c.data; ROWS.forEach(function (s, i) { c.text(HX - 14, HY + i * RH + 27, s, { "font-size": F(16), fill: DIM, "text-anchor": "end" }); }); d.cells = []; d.col = [];
        for (var i = 0; i < 105; i++) { c.el("rect", { x: HX + i % 15 * CW, y: HY + Math.floor(i / 15) * RH, width: CW - 3, height: RH - 3, rx: 3, fill: CARD }); d.cells.push(c.el("rect", { x: HX + i % 15 * CW, y: HY + Math.floor(i / 15) * RH, width: CW - 3, height: RH - 3, rx: 3 })); }
        c.text(HX, HY + 7 * RH + 24, "1.5 s ago", { "font-size": F(14), fill: DIM }); c.text(HX + 15 * CW, HY + 7 * RH + 24, "now", { "font-size": F(14), fill: DIM, "text-anchor": "end" });
        d.flips = mid(c, 400, 480, "", 17, GREEN, d.fg = soft(c)); d.sum = soft(c); mid(c, 400, 540, "7 × 15 + 2 = 107 numbers", 24, YELLOW, d.sum);
        var b = document.createElement("div"); b.className = "controls"; b.innerHTML = '<div class="seg" role="group" aria-label="Which example to show"><button type="button" data-v="wave" aria-pressed="true">A wave</button><button type="button" data-v="not" aria-pressed="false">Not a wave</button></div>'; c.stage.appendChild(b);
        b.addEventListener("click", function (e) { var t = e.target.closest("button"); if (!t) return; b.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === t); }); heat(c, D[t.dataset.v]); }); heat(c, D.wave); c.caption("Real data from two of our clips. Blue: moving left or up. Pink: right or down");
      },
      update: function (c, p) { code("features", p); var k = sg(p, 0.02, 0.45) * 15.01; c.data.cells.forEach(function (n, i) { n.setAttribute("opacity", clamp(k - i % 15)); }); show(c.data.fg, p > 0.52); show(c.data.sum, p > 0.68); }
    },
    train: {
      enter: function (c) {
        var d = c.data; line(c, "M90,500 H710 M90,500 V70", WALL, 2, c.room); d.pts = D.pc.map(function (q, i) { return c.el("circle", { cx: SX(q[0]), cy: SY(q[1]), r: 5, fill: D.py[i] ? GREEN : RED, "fill-opacity": 0.75 }); }); d.ex = c.el("circle", { cx: SX(6.38), cy: SY(-4.4), r: 11, fill: "none", stroke: YELLOW, "stroke-width": 3 });
        line(c, "M" + SX(6.38) + "," + (SY(-4.4) + 13) + " V468", YELLOW, 1.5); c.text(SX(6.38), 490, "the last step's wave", { "font-size": F(15), fill: YELLOW, "text-anchor": "middle" }); mid(c, 400, 528, "strongest pattern", 15, DIM); c.text(100, 64, "second strongest", { "font-size": F(15), fill: DIM });
        c.text(550, 64, "waving", { "font-size": F(17), fill: GREEN, "text-anchor": "end" }); c.text(710, 64, "not waving", { "font-size": F(17), fill: RED, "text-anchor": "end" });
        d.sp = soft(c); c.el("rect", { x: 90, y: 548, width: 461, height: 38, rx: 6, fill: BLUE }, d.sp); c.el("rect", { x: 555, y: 548, width: 155, height: 38, rx: 6, fill: YELLOW }, d.sp); mid(c, 320, 573, "93 clips to learn from", 16, "#12110f", d.sp); mid(c, 632, 573, "32 to test", 16, "#12110f", d.sp);
        c.caption("260 of our 2,730 examples. 125 clips used: the file for one is missing");
      },
      update: function (c, p) { code("train", p); var k = sg(p, 0, 0.4) * D.pc.length; c.data.pts.forEach(function (n, i) { n.setAttribute("opacity", i < k ? 1 : 0); }); show(c.data.sp, p > 0.5); }
    },
    score: {
      enter: function (c) {
        var d = c.data; d.bars = c.el("g", {}); D.h1.forEach(function (v, i) { var x = BX(-0.4 + i * 0.1) + 2, w = 660 / 19 - 4, r = i > 8; c.el("rect", { x: x, y: AX - 3 - v * HK, width: w, height: v * HK, fill: GREEN, "fill-opacity": r ? 1 : 0.35 }, d.bars); c.el("rect", { x: x, y: AX + 3, width: w, height: D.h0[i] * HK, fill: RED, "fill-opacity": r ? 0.35 : 1 }, d.bars); });
        d.th = c.el("path", { d: "M" + BX(0.51) + ",110 V470", stroke: YELLOW, "stroke-width": 3 }); c.text(BX(0.51) + 10, 462, "0.51: the cutoff", { "font-size": F(17), fill: YELLOW }); line(c, "M70,485 H730", WALL, 2); [0, 1].forEach(function (s) { line(c, "M" + BX(s) + ",480 v10", WALL, 2); mid(c, BX(s), 508, "score " + s, 14, DIM); });
        c.text(735, 118, "waving", { "font-size": F(18), fill: GREEN, "text-anchor": "end" }); c.text(70, 330, "not waving", { "font-size": F(18), fill: RED });
        d.miss = soft(c); c.text(BX(0.5) - 12, 160, "23% missed", { "font-size": F(17), fill: FG, "text-anchor": "end" }, d.miss); d.fa = soft(c); c.text(BX(0.62), 300, "17% false alarms", { "font-size": F(17), fill: FG }, d.fa); d.acc = soft(c); mid(c, 400, 540, "80.3% of moments right", 26, YELLOW, d.acc);
        c.caption("620 moments from the 32 test clips; 5 fall off the edges of the chart");
      },
      update: function (c, p) { code("score", p); show(c.data.miss, p > 0.25); show(c.data.fa, p > 0.42); show(c.data.acc, p > 0.6); }
    },
    timer: {
      enter: function (c) {
        var d = c.data; line(c, "M80,345 H720", WALL, 2, c.room); d.th = c.el("path", { d: "M80," + TY(0.51) + " H720", stroke: YELLOW, "stroke-width": 3 }); c.text(716, TY(0.51) + 24, "0.51", { "font-size": F(16), fill: YELLOW, "text-anchor": "end" }); c.text(80, 72, "one person's score", { "font-size": F(17), fill: GREEN });
        [0, 1, 2, 3, 4].forEach(function (s) { mid(c, TX(s), 372, s + " s", 14, DIM); }); d.l = line(c, "", GREEN, 3); d.pts = TR.map(function (s, i) { return c.el("circle", { cx: TX(TT[i]), cy: TY(s), r: 5, fill: s > 0.51 ? GREEN : RED }); });
        d.dip = soft(c); c.text(716, 118, "short dips are forgiven", { "font-size": F(16), "text-anchor": "end" }, d.dip); box(c, [80, 430, 640, 44], WALL, { rx: 10 }); d.bar = c.el("rect", { x: 80, y: 430, width: 0, height: 44, rx: 10, fill: GREEN }); d.t = mid(c, 400, 459, "", 18); d.go = soft(c); mid(c, 400, 530, "3 seconds: send DROP", 24, YELLOW, d.go); c.text(80, 416, "their timer", { "font-size": F(17), fill: DIM });
        c.caption("Real scores from one of our test clips, taken every 0.2 s");
      },
      update: function (c, p) {
        var d = c.data, n = Math.min(17, Math.floor(sg(p, 0.04, 0.78) * 17.01)), w = Math.min(3, timer(n)), pt = []; code("timer", p, n === 1 ? 1 : TR[n] > 0.51 || n === 0 ? 0 : 2); d.pts.forEach(function (q, i) { q.setAttribute("opacity", i <= n ? 1 : 0); if (i <= n) pt.push([TX(TT[i]), TY(TR[i])]); });
        d.l.setAttribute("d", M(pt)); d.bar.setAttribute("width", w / 3 * 640); d.t.textContent = w.toFixed(1) + " of 3 seconds"; d.t.setAttribute("fill", w > 1.8 ? "#12110f" : FG); show(d.dip, n >= 13); show(d.go, w >= 2.999);
      }
    },
    serial: {
      enter: function (c) {
        var d = c.data; box(c, [30, 80, 200, 290], BLUE, {}, c.room); box(c, [570, 80, 200, 290], GREEN, {}, c.room); mid(c, 130, 125, "Laptop", 22, BLUE); mid(c, 130, 156, "MATLAB", 16, DIM); mid(c, 670, 125, "Arduino", 22, GREEN); mid(c, 670, 156, "the servo code", 16, DIM);
        d.m = [["READY", 0, GREEN], ["DROP", 1, YELLOW], ["DROPPING", 0, GREEN], ["DONE", 0, GREEN]].map(function (r, i) { var g = soft(c), y = 130 + i * 72; if (r[1]) arrow(c, 240, y, 560, y, r[2], g); else arrow(c, 560, y, 240, y, r[2], g); mid(c, 400, y - 10, r[0], 19, r[2], g); return g; });
        d.w = [["servos closed", 0, 192], ["both arms swing out", 2, 270], ["and back in", 3, 340]].map(function (r) { var g = soft(c); mid(c, 670, r[2], r[0], 14, FG, g); return [g, r[1]]; }); mid(c, 130, 206, "3 s of waving", 14, FG, d.s = soft(c));
        d.b = line(c, M(bitLine(470, 50)), YELLOW, 2.5, d.bg = soft(c)); "D,R,O,P,end".split(",").forEach(function (s, i) { mid(c, 60 + 136 * i + 68, 452, s, 18, YELLOW, d.bg); }); mid(c, 400, 562, "the wire itself: 50 bits, about 5 milliseconds", 17, DIM, d.bg);
      },
      update: function (c, p) { code("serial", p); var d = c.data, a = [-1, -1, 0.45, 0.73]; d.m.forEach(function (g, i) { show(g, p > a[i]); }); d.w.forEach(function (q) { show(q[0], p > a[q[1]]); }); show(d.s, true); show(d.bg, p > 0.12); }
    },
    servo: {
      enter: function (c) {
        var d = c.data; d.L = latch(c, 230, 100, 1); d.deg = mid(c, 230, 82, "", 20, GREEN); d.ph = shot(c, "latch.jpg", [490, 90, 260, 205], "Our printed trapdoor, held up, with a blue servo on each side of its opening"); mid(c, 620, 326, "the real trapdoor", 16, DIM);
        d.p = line(c, "", YELLOW, 3); d.ms = mid(c, 400, 555, "", 18, YELLOW); mid(c, 400, 585, "one pulse every 20 milliseconds", 15, DIM); d.h = mid(c, 620, 380, "", 20, FG); c.caption("The trapdoor on the left is a drawing");
      },
      update: function (c, p) {
        var d = c.data, o = ease(sg(p, 0.2, 0.32)) * (1 - ease(sg(p, 0.76, 0.88))), out = p > 0.2 && p < 0.76, ms = out ? 1.94 : 1.01; code("servo", p, p < 0.2 ? 0 : p < 0.32 ? 1 : p < 0.76 ? 2 : p < 0.84 ? 3 : 4); latchAt(d.L, o, ease(sg(p, 0.3, 0.5))); d.deg.textContent = Math.round(45 + 90 * o) + "°"; d.p.setAttribute("d", M(pulses(ms, 440, 70)));
        d.ms.textContent = out ? "1.9 ms pulse: go to 135°, open" : "1.0 ms pulse: go to 45°, closed"; d.h.textContent = p > 0.34 && p < 0.76 ? "wait: " + (5 * sg(p, 0.34, 0.75)).toFixed(0) + " of 5 s" : "";
      },
      tick: function (c) { place(c, c.data.ph, 1); }
    },
    "try": {
      enter: function (c) {
        var d = c.data; person(c); d.v = "both"; d.s = 0; d.w = 0; d.low = 9; d.drop = -1; d.L = latch(c, 550, 330, 0.8);
        c.text(320, 130, "score", { "font-size": F(17), fill: DIM }); box(c, [320, 142, 440, 34], WALL, { rx: 8 }); d.sb = c.el("rect", { x: 320, y: 142, height: 34, rx: 8, width: 0, fill: GREEN }); line(c, "M" + (320 + 440 * 0.51 / 1.2) + ",134 V184", YELLOW, 3);
        d.tl = c.text(320, 224, "", { "font-size": F(17), fill: DIM }); box(c, [320, 236, 440, 34], WALL, { rx: 8 }); d.tb = c.el("rect", { x: 320, y: 236, height: 34, rx: 8, width: 0, fill: YELLOW }); d.msg = mid(c, 400, 575, "", 20, YELLOW);
        var b = document.createElement("div"); b.className = "controls"; b.innerHTML = '<div class="seg" role="group" aria-label="What the person does">' + [["both", "Both arms"], ["one", "One arm"], ["none", "Stand still"]].map(function (q) { return '<button type="button" data-v="' + q[0] + '" aria-pressed="' + (q[0] === "both") + '">' + q[1] + "</button>"; }).join("") + "</div>"; c.stage.appendChild(b);
        b.addEventListener("click", function (e) { var t = e.target.closest("button"); if (!t) return; b.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === t); }); d.v = t.dataset.v; if (d.drop >= 0) { d.drop = -1; d.w = 0; } });
        c.caption("A simulation: the scores are made up, the timer rules are the real ones");
      },
      tick: function (c, t, p) {
        var d = c.data, dt = d.last === undefined ? 0 : Math.min(0.1, t - d.last), goal = d.v === "both" ? 0.98 + 0.12 * Math.sin(7 * t) : d.v === "one" ? 0.3 + 0.08 * Math.sin(6 * t) : 0.04; d.last = t; if (p <= 0) dt = 0;
        if (still()) { d.s = goal; d.w = d.v === "both" ? 3 : 0; d.drop = d.v === "both" ? 2 : -1; } else {
          d.s += (goal - d.s) * (1 - Math.exp(-dt * 4)); if (d.drop >= 0) d.drop += dt; else { if (d.s > 0.51) { d.low = 0; d.w += dt; } else { d.low += dt; if (d.low > 0.5) d.w = 0; else if (d.w) d.w += dt; } if (d.w >= 3) d.drop = 0; }
        }
        be(c, 160, 170, 1.05, d.v === "both" ? both(t) : 168, d.v === "none" ? 168 : both(t), d.v === "both" ? GREEN : DIM);
        d.sb.setAttribute("width", 440 * clamp(d.s / 1.2)); d.sb.setAttribute("fill", d.s > 0.51 ? GREEN : RED); d.tb.setAttribute("width", 440 * clamp(d.w / 3)); d.tl.textContent = "timer: " + Math.min(3, d.w).toFixed(1) + " of 3 s";
        latchAt(d.L, d.drop < 0 ? 0 : ease(sg(d.drop, 0.1, 0.4)) * (1 - ease(sg(d.drop, 5.4, 5.8))), d.drop < 0 ? 0 : ease(sg(d.drop, 0.35, 1.1))); d.msg.textContent = d.drop < 0 ? "" : d.drop < 5.8 ? "DROP sent" : "one payload, one drop";
      }, man: who
    },
    // Three clips the detector never trained on, replayed with the scores it gave them.
    replay: {
      enter: function (c) {
        var d = c.data, N = "http://www.w3.org/2000/svg"; d.v = {}; [["both", "clip-both-arms", "Nathaniel waving both arms over their head"], ["one", "clip-one-arm", "Nathaniel waving one arm"], ["held", "clip-arms-held", "Nathaniel holding both arms up, still"]].forEach(function (q) {
          var v = d.v[q[0]] = shot(c, q[1] + ".mp4", REEL, q[2]), g = v.g = document.createElementNS(N, "svg"); g.setAttribute("viewBox", "0 0 428 240"); g.style.cssText = "position:absolute;inset:0;width:100%;height:100%"; v.b.appendChild(g); v.z = [0, 1, 2].map(function (i) { return c.el("rect", { fill: i ? BLUE : "none", "fill-opacity": 0.12, stroke: i ? BLUE : YELLOW, "stroke-width": i ? 1.6 : 2.4 }, g); });
          v.go = c.el("g", { opacity: 0 }, g); c.el("rect", { x: 154, y: 190, width: 120, height: 38, rx: 19, fill: YELLOW }, v.go); c.text(214, 216, "DROP", { fill: "#12110f", "font-size": 22, "font-weight": 700, "text-anchor": "middle" }, v.go);
        });
        c.text(100, 478, "score", { "font-size": F(15), fill: DIM, "text-anchor": "end" }); line(c, "M110,520 H690", WALL, 1.5); d.cut = line(c, "M110," + this.y(0.51) + " H690", YELLOW, 2, null, { "stroke-dasharray": "5 6" }); c.text(698, this.y(0.51) + 5, "0.51", { "font-size": F(14), fill: YELLOW }); d.l = line(c, "", GREEN, 3); d.dot = c.el("circle", { r: 6, fill: GREEN });
        c.text(100, 558, "timer", { "font-size": F(15), fill: DIM, "text-anchor": "end" }); box(c, [110, 540, 580, 24], WALL, { rx: 8 }); d.bar = c.el("rect", { x: 110, y: 540, height: 24, rx: 8, width: 0, fill: YELLOW }); d.n = c.text(698, 558, "", { "font-size": F(14), fill: FG });
        var b = document.createElement("div"), self = this; b.className = "controls scene-html"; b.innerHTML = '<div class="seg" role="group" aria-label="Which clip to replay">' + [["both", "Both arms"], ["one", "One arm"], ["held", "Arms held up"]].map(function (q) { return '<button type="button" data-v="' + q[0] + '">' + q[1] + "</button>"; }).join("") + "</div>"; c.stage.appendChild(b); d.box = b; this.pick(c, "both");
        b.addEventListener("click", function (e) { var x = e.target.closest("button"); if (x) { d.mine = true; self.pick(c, x.dataset.v); } }); c.caption("Real clips and real scores. Yellow: the head it found. Blue: where it looks for moving arms");
      },
      y: function (s) { return 520 - Math.max(0, s) * 62; }, x: function (t) { return 110 + t / 6.2 * 580; },
      pick: function (c, k) { var d = c.data; if (d.k === k) return; d.k = k; d.box.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.v === k)); }); try { d.v[k].n.currentTime = 0; } catch (e) { } },
      update: function (c, p) { if (!c.data.mine) this.pick(c, p < 0.4 ? "both" : p < 0.7 ? "one" : "held"); },
      tick: function (c) {
        var d = c.data, R = window.CLIPS[d.k], v = d.v[d.k], t = still() ? 6 : v.n.currentTime || 0, i = 0, self = this, pt = []; for (var k in d.v) place(c, d.v[k], k === d.k ? 1 : 0);
        while (i < R.f.length - 1 && R.f[i + 1][0] <= t) i++; for (var j = 0; j <= i; j++) if (R.f[j][1] !== null) pt.push([self.x(R.f[j][0]), self.y(R.f[j][1])]);
        var f = still() ? R.f[Math.round(R.f.length / 3)] : R.f[i], hot = pt.length && R.f[i][1] > 0.51, tm = Math.min(3, R.f[i][2]), done = R.drop && R.f[i][0] >= R.drop - 0.02; v.z.forEach(function (z, n) { var q = f.slice(3 + n * 4, 7 + n * 4); set(z, q.length ? { x: q[0], y: q[1], width: q[2], height: q[3], opacity: 1 } : { opacity: 0 }); });
        d.l.setAttribute("d", pt.length ? M(pt) : ""); d.l.setAttribute("stroke", hot ? GREEN : RED); set(d.dot, pt.length ? { cx: pt[pt.length - 1][0], cy: pt[pt.length - 1][1], fill: hot ? GREEN : RED, opacity: 1 } : { opacity: 0 });
        d.bar.setAttribute("width", 580 * (done ? 1 : tm / 3)); d.n.textContent = (done ? 3 : tm).toFixed(1) + " s"; v.go.setAttribute("opacity", done ? 1 : 0);
      }
    },
    limits: {
      enter: function (c) { c.data.v = shot(c, "team.jpg", TEAM, "The three of us, with the finished drone held up"); c.caption("Our team with the finished drone"); },
      tick: function (c) { place(c, c.data.v, 1); }
    }
  });

  // ---------- Hand-offs: what carries over from each step into the next ----------
  function pop(h) { return Math.min(sg(h, 0, 0.12), 1 - sg(h, 0.85, 1)); }
  var H = {
    goal: function () {},
    // the drone in the picture becomes the real frame on our bench
    kit: function (A, B, h, T) { var k = ease(sg(h, 0.08, 0.8)); T.rect(0, FR.concat(14), [80, 40, 640, 492, 0], k, { col: EDGE, w: 2, o: pop(h) }); T.rect(1, [SPOT[0] - 68, SPOT[1] - 34, 136, 100, 12], PARTS[1][0].concat(12), k, { col: [GREEN, YELLOW], o: pop(h), w: [2, 3.5] }); },
    // the four ducts of the real frame lift out of the photo and become the 3D drone's
    move: function (A, B, h, T) {
      var k = ease(sg(h, 0.06, 0.8)), v = B.data.v, o = 1 - sg(h, 0.84, 0.98); if (!v) return; DUCT.forEach(function (a, i) { var r = []; for (var j = 0; j <= 48; j++) { var n = j / 48 * 2 * Math.PI; r.push([a[0] + 28 * Math.cos(n), a[1] - 28 * Math.sin(n)]); } T.line(i, r, ringPts(v, B.data.at, i), k, { col: [YELLOW, GREEN], w: 3, o: Math.min(sg(h, 0, 0.1), o) }); });
      var q = S.view(v); q.o = ease(sg(h, 0.55, 0.95)); S.between(q, droneItems(B.data.pos, B.data));
    },
    // the four ducts of the 3D drone open into the corners of the video
    fly: function (A, B, h, T) { var v = A.data.v; if (!v) return; Q3.forEach(function (q, i) { var a = S.spot(v, [q[0], q[1], 8], A.data.at); T.move(i, a, [q[0] < 0 ? FLY[0] : FLY[0] + FLY[2], q[1] > 0 ? FLY[1] : FLY[1] + FLY[3]], ease(sg(h, 0.06 + i * 0.03, 0.78 + i * 0.03)), [40, 5], GREEN, mix(0.3, 1, h) * pop(h)); }); },
    signal: function (A, B, h, T) { [0, 1].forEach(function (i) { T.rect(i, FLY.concat(10), TWO[i].concat(10), ease(sg(h, 0.1, 0.85)), { col: [WALL, i ? DIM : GREEN], w: 2, o: pop(h) }); }); },
    map: function (A, B, h, T) { T.rect(0, TWO[0].concat(10), [185, 330, 170, 110, 12], ease(sg(h, 0.1, 0.85)), { col: [GREEN, WALL], o: pop(h) }); },
    record: function () {},
    people: function (A, B, h, T) { T.rect(0, [322, 110, 456, 291, 8], CAM.concat(12), ease(sg(h, 0.1, 0.85)), { col: WALL, o: pop(h) }); },
    // same camera, same ruler: the zones grow out of the head box
    flow: function (A, B, h, T) { var k = ease(sg(h, 0.2, 0.85)); T.hide(B.data.z[0], B.data.z[1]); T.rect(0, HEAD, HEAD, 0, { col: YELLOW, w: 3, o: pop(h) }); [ZL, ZR].forEach(function (z, i) { T.rect(1 + i, HEAD, z, k, { col: [YELLOW, BLUE], w: 2, fill: BLUE, fo: 0.07 }); }); },
    // each zone's measurements become three rows of the map
    features: function (A, B, h, T) { var k = ease(sg(h, 0.1, 0.8)); T.hide(A.data.z[0], A.data.z[1]); [ZL, ZR].forEach(function (z, i) { T.rect(1 + i, z, [HX, HY + i * 3 * RH, 15 * CW - 3, 3 * RH - 3, 3], k, { col: BLUE, fill: [BLUE, CARD], fo: [0.07, 1], o: 1 - sg(h, 0.85, 1) }); }); },
    // all 107 numbers fold into one dot
    train: function (A, B, h, T) { var k = ease(sg(h, 0.05, 0.75)), x = SX(6.38), y = SY(-4.4); T.hide(B.data.ex); T.rect(0, [HX, HY, 15 * CW, 7 * RH, 4], [x - 11, y - 11, 22, 22, 11], k, { col: [RED, YELLOW], w: 3, fill: [RED, GREEN], fo: [0.12, 0.9], o: sg(h, 0, 0.1) }); },
    // every example falls into its place on the score line
    score: function (A, B, h, T) { for (var i = 0; i < 60; i++) { var q = D.pc[i], s = clamp((D.ps[i] + 0.4) / 1.9) * 1.9 - 0.4, w = D.py[i]; T.move(i, [SX(q[0]), SY(q[1])], [BX(s), AX + (w ? -1 : 1) * (12 + i * 7 % 50)], ease(sg(h, 0.05 + i % 12 * 0.015, 0.7 + i % 12 * 0.015)), 5, w ? GREEN : RED, pop(h)); } },
    // the cutoff turns on its side
    timer: function (A, B, h, T) { T.hide(A.data.th, B.data.th); T.line(0, [[BX(0.51), 470], [BX(0.51), 110]], [[80, TY(0.51)], [720, TY(0.51)]], ease(sg(h, 0.1, 0.85)), { col: YELLOW, w: 3 }); },
    // the full timer becomes the word on the wire
    serial: function (A, B, h, T) { var k = ease(sg(h, 0.08, 0.8)); T.hide(A.data.bar); T.rect(0, [80, 430, 640, 44, 10], [345, 170, 110, 32, 10], k, { col: [GREEN, YELLOW], fill: [GREEN, YELLOW], fo: [1, 0.15], o: 1 - sg(h, 0.85, 1) }); T.word(0, "DROP", [400, 461], [400, 192], k, { col: ["#12110f", YELLOW], fs: [F(22), F(19)], o: sg(h, 0.1, 0.3) }); },
    // bits on the wire become pulses to the servo
    servo: function (A, B, h, T) { T.hide(A.data.b, B.data.p); T.line(0, bitLine(470, 50), pulses(1.01, 440, 70), ease(sg(h, 0.1, 0.85)), { col: YELLOW, w: [2.5, 3] }); },
    "try": function (A, B, h, T) { T.rect(0, [150, 100, 160, 150, 0], [486, 330, 128, 120, 0], ease(sg(h, 0.08, 0.85)), { col: GREEN, w: [5, 4], o: pop(h) }); },
    replay: function (A, B, h, T) { T.rect(0, [80, 150, 160, 310, 10], REEL.concat(10), ease(sg(h, 0.08, 0.85)), { col: [GREEN, EDGE], w: [4, 2], o: pop(h) }); },
    limits: function (A, B, h, T) { T.rect(0, REEL.concat(10), TEAM.concat(10), ease(sg(h, 0.08, 0.85)), { col: EDGE, w: 2, o: pop(h) }); }
  };
  H.goal.hold = H.flow.hold = true; // same picture in both steps, so it stays put
  Walk.hand(H);
})();