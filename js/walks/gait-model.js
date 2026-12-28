// Gait walkthrough, the whole report. White walkers are real motion capture (Theia3D files and calibration, in data.js).
// Blue walkers in the model steps are our MATLAB model, ported to run here.
// Neighboring scenes overlap: while one step's text slides out and the next slides in, both scenes are drawn, one camera
// moves from the old view to the new one, and the walker (one 3D body) carries over. It all follows the scroll, both ways.
(function () {
  var BLUE = "#76c3ef", YELLOW = "#ecd77a", RED = "#ff7a9a", GREEN = "#62d2b0", PURPLE = "#b8a4f4",
      DIM = "#aaa296", FG = "#efe9df", EDGE = "#3a352f", WALL = "#5a534a", INK = "#12110f";
  var G = window.GAIT, W = G.walk.S1, FPS = 40, N = W.j.length;
  var phone = window.matchMedia("(max-width: 820px)"), reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function still() { return reduce; } // walkthroughs move with Fun Mode on or off
  // Text sizes: the drawing shrinks with the window, so its text grows to stay readable.
  var room = 600; // height the drawing has, above the text box on small screens
  function F(n) { var s = document.querySelector(".stage"), k = Math.min(s.clientWidth / 800, room / 600, 1); return Math.round(n * Math.min(1.6, Math.max(1, 0.82 / k))); }
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function seg(v, a, b) { return clamp((v - a) / (b - a)); }
  function mix(a, b, k) { return a + (b - a) * k; }
  function ease(v) { v = clamp(v); return v * v * (3 - 2 * v); }
  function set(n, a) { for (var k in a) n.setAttribute(k, a[k]); return n; }
  function path(c, d, color, w, g, more) {
    var a = { d: d, fill: "none", stroke: color, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" };
    for (var k in more) a[k] = more[k];
    return c.el("path", a, g);
  }
  function note(c, x, y, str, color, g, anchor, size) {
    return c.text(x, y, str, { fill: color, "font-size": F(size || 16), "text-anchor": anchor || "middle", stroke: INK, "stroke-width": 5, "paint-order": "stroke", "stroke-linejoin": "round" }, g);
  }
  // Things that ease in by time are "armed" two frames after a scene is built, so a scene rebuilt while scrolling back is complete at once.
  function soft(c, n, tr) { (c.data.soft = c.data.soft || []).push([n, tr]); return n; }
  function part(c, at) { var g = soft(c, c.el("g", {}), "opacity .45s"); g.style.opacity = 0; (c.data.parts = c.data.parts || []).push([at, g]); return g; }
  function showParts(c, p) { (c.data.parts || []).forEach(function (q) { q[1].style.opacity = p >= q[0] ? 1 : 0; }); }

  // ---------- The body: 17 tracked segments, joined joint to joint ----------
  var BONES = [[1, 2], [2, 3], [3, 4], [1, 5], [0, 10], [10, 9], [11, 14], [11, 12], [12, 13], [14, 15], [15, 16], [5, 6], [6, 7], [7, 8]];
  function joint(j, k) { return [j[3 * k] / 1000, j[3 * k + 1] / 1000, j[3 * k + 2] / 1000]; }
  function pose(list, f) { // f may fall between two frames
    var n = list.length, i = Math.floor(f) % n, h = f - Math.floor(f), a = list[i], b = list[(i + 1) % n], out = [];
    for (var k = 0; k < 17; k++) { var p = joint(a, k), q = joint(b, k); out.push([p[0] + (q[0] - p[0]) * h, p[1] + (q[1] - p[1]) * h, p[2] + (q[2] - p[2]) * h]); }
    return out;
  }
  // Flat view of the room from a direction: yaw turns it, pitch looks down on it.
  function view(o) {
    var cy = Math.cos(o.yaw), sy = Math.sin(o.yaw), cp = Math.cos(o.pitch), sp = Math.sin(o.pitch);
    return function (p) {
      var x = p[0] - o.at[0], y = p[1] - o.at[1], z = p[2] - o.at[2], d = -x * sy + y * cy;
      return [o.x + o.s * (x * cy + y * sy), o.y - o.s * (z * cp + d * sp)];
    };
  }
  function M(a) { return a.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(""); }
  function body(c, color, w, g) {
    var b = { g: c.el("g", {}, g) };
    b.p = path(c, "", color, w, b.g); b.h = c.el("circle", { fill: INK, stroke: color, "stroke-width": w }, b.g);
    b.draw = function (P, V, s) {
      b.p.setAttribute("d", BONES.map(function (q) { return M([V(P[q[0]]), V(P[q[1]])]); }).join(""));
      var t = P[10], n = P[9], u = [n[0] + (n[0] - t[0]) * 0.75, n[1] + (n[1] - t[1]) * 0.75, n[2] + 0.09], q = V(u);
      set(b.h, { cx: q[0].toFixed(1), cy: q[1].toFixed(1), r: (0.105 * s).toFixed(1) });
    };
    return b;
  }
  function floor(c, V, x0, x1, y0, y1, g) {
    var d = "", i;
    for (i = x0; i <= x1; i++) d += M([V([i, y0, 0]), V([i, y1, 0])]);
    for (i = y0; i <= y1; i++) d += M([V([x0, i, 0]), V([x1, i, 0])]);
    return d;
  }
  function camAt(k, a, b, d) { // a point in front of camera k: right a, down b, forward d
    var q = G.cams[k], R = q.R; return [0, 1, 2].map(function (i) { return q.C[i] + a * R[0][i] + b * R[1][i] + d * R[2][i]; });
  }
  function pyramid(k, V, d) {
    var a = 0.8 * d, b = 0.45 * d, C = V(G.cams[k].C), q = [[-a, -b], [a, -b], [a, b], [-a, b]].map(function (m) { return V(camAt(k, m[0], m[1], d)); });
    return M(q) + "Z" + q.map(function (m) { return M([C, m]); }).join("");
  }
  function seenBy(k, p) { // where a point lands in camera k's 1920 x 1080 picture
    var q = G.cams[k], r = [0, 1, 2].map(function (i) { return q.R[i][0] * p[0] + q.R[i][1] * p[1] + q.R[i][2] * p[2] + q.T[i]; });
    return [q.f[0] * r[0] / r[2] + q.c[0], q.f[1] * r[1] / r[2] + q.c[1]];
  }
  function dot(m) { return M([m, [m[0] + 0.1, m[1]]]); }
  function clock(t, from, to) { var n = to - from; return from + (still() ? n * 0.45 : (t * FPS) % n); }
  function edgeFade(f, from, to) { return clamp(Math.min(f - from, to - f) / 10); }

  function controls(c, label, items, on, fn) {
    var b = document.createElement("div"); b.className = "controls";
    b.innerHTML = '<div class="seg" role="group" aria-label="' + label + '">' + items.map(function (it) { return '<button type="button" data-v="' + it[0] + '">' + it[1] + "</button>"; }).join("") + "</div>";
    c.stage.appendChild(b); c.html.push(b);
    function mark(v) { b.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x.dataset.v === v); }); }
    b.addEventListener("click", function (e) { var t = e.target.closest("button"); if (t) { mark(t.dataset.v); fn(t.dataset.v); } });
    mark(on); return mark;
  }

  // A photo or clip from the lab, laid over the drawing at r = [x, y, w, h] and shown while the step is between from and to.
  function shot(c, src, r, from, to, label, cap, out) {
    var b = document.createElement("figure"), v = /mp4$/.test(src), n = document.createElement(v ? "video" : "img"); b.className = "shot"; b.style.opacity = 0;
    if (v) { n.muted = true; n.loop = true; n.playsInline = true; n.preload = "auto"; n.setAttribute("role", "img"); n.setAttribute("aria-label", label); } else n.alt = label;
    n.src = src; b.appendChild(n); c.stage.appendChild(b); c.shots.push({ b: b, n: n, v: v, r: r, from: from, to: to, cap: cap, out: out || 0.05, o: 0 }); return c.shots[c.shots.length - 1];
  }
  function shotsAt(c, p) { // how visible each one is, the strongest one, and the line of text above the drawing
    var top = 0; c.cap = c.cap0; c.capO = 1;
    c.shots.forEach(function (q) { q.o = ease(seg(p, q.from, q.from + 0.05)) * (1 - ease(seg(p, q.to - q.out, q.to))); top = Math.max(top, q.o); if (q.cap && q.o > 0) { c.capO = Math.abs(2 * q.o - 1); if (q.o > 0.5) c.cap = q.cap; } });
    return top;
  }
  function placeShots(c) {
    var m = c.svg.getScreenCTM(), s = c.stage.getBoundingClientRect();
    c.shots.forEach(function (q) {
      var on = q.o > 0.01, z = q.b.style; z.opacity = q.o; z.visibility = on ? "" : "hidden";
      if (on) { z.left = (m.e + q.r[0] * m.a - s.left) + "px"; z.top = (m.f + q.r[1] * m.d - s.top) + "px"; z.width = q.r[2] * m.a + "px"; z.height = q.r[3] * m.d + "px"; }
      if (q.v && !still()) { if (on && !q.wait && q.n.paused) q.n.play().catch(function () {}); else if ((!on || q.wait) && !q.n.paused) q.n.pause(); }
    });
  }
  // A clip the scene waits for (c.play). It plays through once: at normal speed if you just watch, faster while you scroll
  // (a screen of scrolling is worth the whole clip, at up to 5 times the speed). When it ends, the scene moves on by itself.
  function once(c, src, r, from, to, label, cap) { c.play = shot(c, src, r, from, to, label, cap); c.play.n.loop = false; }
  // Takes how far the scroll is through the step, returns how far the scene is.
  function pace(c, p, t, m) {
    var q = c.play; if (!q || still()) return p;
    var v = q.n, a = q.from + 0.05, b = q.to - q.out, y = scrollY, len = v.duration || 8, on = p > q.from, dt = Math.max(0, Math.min(0.1, t - q.t || 0)); q.t = t;
    function finish() { q.done = true; q.p0 = Math.min(p, 0.85); }
    if (q.on === undefined) { q.on = on; q.y = y; q.debt = q.clock = q.idle = q.off = 0; q.done = p > b; q.p0 = b; }
    if (on && !q.on) { q.rewind = q.rewind && v.ended; q.y = Math.min(y, m.y0 + b * (m.y1 - m.y0)); } // the scroll that brings the clip in doesn't speed it up
    if ((!on && q.on) || (on && q.done && p < Math.min(q.p0, b) - 0.01)) { q.done = q.skip = false; q.rewind = true; q.y = y; }
    if (q.rewind && (q.o <= 0.01 || v.ended)) { if (v.currentTime) v.currentTime = 0; q.rewind = false; q.debt = q.clock = q.idle = 0; }
    if (on && !q.done) {
      q.debt = Math.max(0, Math.min(len, q.debt + (y - q.y) / innerHeight * len)); var rate = 1 + Math.round(Math.min(4, q.debt * 4) * 4) / 4; q.debt = Math.max(0, q.debt - (rate - 1) * dt);
      if (v.playbackRate !== rate) try { v.playbackRate = rate; } catch (e) {}
      q.clock += rate * dt; q.idle = v.currentTime === q.seen ? q.idle + rate * dt : 0; q.seen = v.currentTime;
      if (v.ended || q.idle > 3 || q.clock > len + 2) finish(); // a clip that can't play never blocks the way
    }
    q.on = on; q.y = y; q.wait = q.done;
    var mode = !on ? 0 : q.done ? 2 : 1, goal = mode === 0 ? p : mode === 1 ? mix(a, b, clamp(v.currentTime / len)) : mix(q.to + 0.025, 1, seg(p, q.p0, 1));
    if (q.mode !== undefined && q.mode !== mode) q.off = q.shown - goal; // ease from one part to the next
    q.mode = mode; q.off *= Math.exp(-dt * 5); if (Math.abs(q.off) < 0.0005) q.off = 0;
    return q.shown = goal + q.off;
  }
  function waiting(c) { var q = c.play; return q && q.on && !q.skip && (!q.done || q.o > 0.02) && !still(); }
  // A scene's camera: its own, or the moving one during a hand-off (which stays centered on the walker's hips).
  function camera(c, P, own) { var o = c.over; return o ? { yaw: o.yaw, pitch: o.pitch, s: o.s, x: o.x, y: o.y, at: P[0] } : own; }
  function hips(P, O) { var q = view(O)(P[0]); return { yaw: O.yaw, pitch: O.pitch, s: O.s, x: q[0], y: q[1] }; }

  // ---------- Our walking model, ported line for line from Multi_Segment_Gait_Model.m ----------
  // Example person from the Part 1 report: 1.70 m, 70 kg. The result comes back as the same 17 joints the lab data uses.
  var RAD = Math.PI / 180, LB = 0.45359237, HT = 1.7, MASS = 70, TC = 1.2;
  var LEN = { thigh: 0.245 * HT, shank: 0.246 * HT, foot: 0.152 * HT, torso: 0.288 * HT, upper: 0.186 * HT, fore: 0.146 * HT };
  function curves(s) { // hip, knee and ankle angle at a point in the stride, 0 to 1
    var hip = s < 0.5 ? 25 - 35 * (s / 0.5) : -10 + 35 * ((s - 0.5) / 0.5);
    var knee = s < 0.15 ? 5 + 10 * (s / 0.15) : s < 0.5 ? 15 - 10 * ((s - 0.15) / 0.35) : s < 0.75 ? 5 + 55 * ((s - 0.5) / 0.25) : 60 - 55 * ((s - 0.75) / 0.25);
    var ankle = s < 0.1 ? -5 - 5 * (s / 0.1) : s < 0.5 ? -10 + 20 * ((s - 0.1) / 0.4) : s < 0.65 ? 10 - 25 * ((s - 0.5) / 0.15) : -15 + 15 * ((s - 0.65) / 0.35);
    return [hip * RAD, knee * RAD, ankle * RAD];
  }
  function scales(ankle, wrist, vest) { // loads in lb
    var a = ankle * LB / MASS, w = wrist * LB / MASS, v = vest * LB / MASS;
    return { leg: Math.max(0.7, 1 - 0.55 * a - 0.1 * v), arm: Math.max(0.45, 1 - 0.9 * w - 0.1 * v), torso: Math.max(0.75, 1 - 0.25 * v), step: Math.max(0.75, 1 - 0.35 * a - 0.15 * v), v: v };
  }
  var BASE = scales(0, 0, 0);
  function model(t, sc, step) { // step: force this step scale (the MATLAB animation draws both figures at the same hips)
    var px = 1.25 * (step || sc.step) * t, py = 0.53 * HT + 0.018 * HT * Math.sin(4 * Math.PI * t / TC) * sc.torso, tr = 0.04 * Math.sin(2 * Math.PI * t / TC) * (1 + 0.4 * sc.v), P = [];
    function put(k, x, y) { P[k] = [0, -x, y]; }
    function leg(s, k) {
      var a = curves(((s % TC) + TC) % TC / TC), th = a[0] * sc.leg, sh = (a[0] - a[1]) * sc.leg, ft = sh + a[2] * sc.leg, kx = px + LEN.thigh * Math.sin(th), ky = py - LEN.thigh * Math.cos(th), ax = kx + LEN.shank * Math.sin(sh), ay = ky - LEN.shank * Math.cos(sh);
      put(k, px, py); put(k + 1, kx, ky); put(k + 2, ax, ay); put(k + 3, ax + LEN.foot * Math.cos(ft), Math.max(0, ay + LEN.foot * Math.sin(ft)));
    }
    var sx = px + LEN.torso * Math.sin(tr), sy = py + LEN.torso * Math.cos(tr);
    function arm(ph, k) { var s = 18 * RAD * Math.sin(2 * Math.PI * t / TC + ph) * sc.arm, e = 25 * RAD + 10 * RAD * (Math.sin(2 * Math.PI * t / TC + Math.PI / 2 + ph) + 1) / 2, ex = sx + LEN.upper * Math.sin(s), ey = sy - LEN.upper * Math.cos(s); put(k, sx, sy); put(k + 1, ex, ey); put(k + 2, ex + LEN.fore * Math.sin(s + e), ey - LEN.fore * Math.cos(s + e)); }
    put(0, px, py); leg(t, 1); leg(t + TC / 2, 5); put(10, sx, sy); put(9, sx + 0.07 * Math.sin(tr), sy + 0.07); arm(Math.PI, 11); arm(0, 14);
    var W = [[1, 2, 0.1], [2, 3, 0.0465], [3, 4, 0.0145], [5, 6, 0.1], [6, 7, 0.0465], [7, 8, 0.0145], [0, 10, 0.5], [11, 12, 0.028], [12, 13, 0.016], [14, 15, 0.028], [15, 16, 0.016]], S = 0, q = [0, 0, 0]; // center of mass = sum(m x) / sum(m)
    W.forEach(function (w) { S += w[2]; for (var i = 0; i < 3; i++) q[i] += w[2] * (P[w[0]][i] + P[w[1]][i]) / 2; }); P.com = q.map(function (v) { return v / S; });
    return P;
  }
  function side(t, x, y, s) { return { yaw: -Math.PI / 2, pitch: 0, at: [0, -1.25 * t, 0], x: x, y: y, s: s }; } // straight from the side, keeping up with the walker

  // ---------- Results. Subjects are always [taller, shorter] ----------
  // Predicted: the model's scaling with each subject's own load / body mass (stride is Table 2 of the report).
  var PRED = { stride: { ankle: [-2.472, -3.977], vest: [-3.390, -5.454], wrist: [0, 0] }, leg: { ankle: [-3.88, -6.25], vest: [-2.26, -3.636], wrist: [0, 0] } };
  // Measured: % change from no weight, each subject, and the averages from the report (5.2).
  var LAB = {
    each: { stride: { ankle: [-8.331, -4.241], wrist: [-4.936, -1.569], vest: [-5.981, -4.402] }, shank: { ankle: [-5.04, -0.65], wrist: [-1.63, -0.33], vest: [-2.27, -0.57] }, knee: { ankle: [-0.97, -2.58], wrist: [4.64, 1.42], vest: [-1.95, 1.14] } },
    mean: { stride: { ankle: -6.23, wrist: -3.20, vest: -5.17 }, shank: { ankle: -2.81, wrist: -0.97, vest: -1.40 }, knee: { ankle: -1.79, wrist: 3.01, vest: -0.39 } }
  };
  function num(v, d) { var s = Math.abs(v).toFixed(d); return (+s === 0 ? "" : v < 0 ? "−" : "+") + s; }
  function lerp3(a, b, k) { return [0, 1, 2].map(function (i) { return a[i] + (b[i] - a[i]) * k; }); }
  function dist(a, b) { return Math.sqrt([0, 1, 2].reduce(function (s, i) { return s + (a[i] - b[i]) * (a[i] - b[i]); }, 0)); }
  function standAt(key, v, f) { var P = pose(G.loop[key + v].j, f), dx = P[0][0], dy = P[0][1]; return P.map(function (q) { return [q[0] - dx, q[1] - dy, q[2]]; }); }
  function stand(key, v, t) { return standAt(key, v, still() ? 14 : (t / G.loop[key + v].T % 1) * 48); } // one real stride, on the spot
  function loads(P, V) { // where each weight sits on a body, as drawing paths, plus a point to label
    function on(a, b, k) { return V(lerp3(P[a], P[b], k)); }
    return { ankle: M([on(2, 3, 0.8), on(2, 3, 0.95)]) + M([on(6, 7, 0.8), on(6, 7, 0.95)]), wrist: M([on(12, 13, 0.8), on(12, 13, 0.95)]) + M([on(15, 16, 0.8), on(15, 16, 0.95)]), vest: M([on(11, 1, 0.02), on(14, 5, 0.02), on(14, 5, 0.72), on(11, 1, 0.72)]) + "Z", ankleAt: on(6, 7, 0.9), wristAt: on(15, 16, 0.9), vestAt: on(14, 5, 0.35) };
  }
  // A bar from a zero line: s units per percent, growing in at step progress `at`; its value rides on the end.
  function bar(c, x, w, y0, s, v, col, at, g, plain, open) {
    var n = c.el("rect", { x: x, width: w, rx: 3, fill: open ? INK : col, stroke: col, "stroke-width": open ? 2.5 : 0, "stroke-dasharray": open ? "5 4" : "none" }, g), t = plain ? null : c.text(x + w / 2, 0, num(v, 1), { fill: col, "font-size": F(13), "font-weight": 600, "text-anchor": "middle" }, g);
    (c.data.bs = c.data.bs || []).push([n, y0, v * s, at, t]);
  }
  function bars(c, p) {
    c.data.bs.forEach(function (b) {
      var k = c.grow * ease(seg(p, b[3], b[3] + 0.1)), h = Math.max(1.5, Math.abs(b[2]) * k), up = b[2] > 0; set(b[0], { y: up ? b[1] - h : b[1], height: h });
      if (b[4]) set(b[4], { y: up ? b[1] - h - 7 : b[1] + h + F(13) + 3, opacity: k });
    });
  }

  var SCENES = {
    // ---------- 2.1 and 2.2 The question ----------
    question: {
      O: { yaw: -1.25, pitch: 0.06, at: [0, 0, 0], x: 270, y: 545, s: 235 },
      man: function (c, t) { return { P: stand("S1", "base", t), a: 1, w: 6, col: FG, O: this.O }; },
      enter: function (c) {
        path(c, "M90,545 H450", WALL, 2, c.room); c.data.man = body(c, FG, 6);
        c.data.sp = [["vest", "vest", "40 lb, close to the center", 215, 0.62], ["wrist", "wrists", "12.5 lb, far from the shoulder", 325, 0.38], ["ankle", "ankles", "12.5 lb, far from the hip", 500, 0.14]].map(function (q) {
          var g = part(c, q[4]); c.text(470, q[3], q[1], { fill: YELLOW, "font-size": F(20), "font-weight": 600 }, g); c.text(470, q[3] + F(20), q[2], { fill: DIM, "font-size": F(13) }, g);
          return { k: q[0], y: q[3], n: path(c, "", YELLOW, q[0] === "vest" ? 20 : 20, g, q[0] === "vest" ? { fill: YELLOW, "fill-opacity": 0.85 } : {}), l: path(c, "", YELLOW, 1.4, g, { opacity: 0.6 }) };
        });
        c.caption("One of our recorded walks, with no weight on");
      },
      update: function (c, p) { showParts(c, p); },
      tick: function (c, t) {
        var P = this.man(c, t).P, V = view(camera(c, P, this.O)), L = loads(P, V);
        c.data.man.draw(P, V, this.O.s); c.data.man.g.setAttribute("opacity", c.over ? 0 : 1);
        c.data.sp.forEach(function (q) { q.n.setAttribute("d", L[q.k]); q.l.setAttribute("d", M([[462, q.y - 6], L[q.k + "At"]])); });
      }
    },

    // ---------- 3.1 The gait cycle: one real stride, turned by the scroll ----------
    cycle: {
      F0: 15, // frame of the right foot's contact in this stride; right foot down until 41, left foot down from 38 to 65 (= 17)
      f: function (p) { return this.F0 + 48 * seg(p, 0.05, 0.95); },
      man: function (c, t, p) { return { P: standAt("S1", "base", this.f(p) % 48), a: 1, w: 5, col: FG, O: { yaw: -1.25, pitch: 0.06, at: [0, 0, 0], x: 400, y: 408, s: 178 } }; },
      X: function (f) { return 150 + (f - 15) / 48 * 610; },
      enter: function (c) {
        var X = this.X; path(c, "M200,408 H600", WALL, 2, c.room); c.data.man = body(c, FG, 5); c.data.leg = path(c, "", RED, 8);
        [["right foot", 468, [[15, 41]], RED], ["left foot", 506, [[15, 17], [38, 63]], BLUE]].forEach(function (r) {
          c.text(138, r[1] + 17, r[0], { fill: r[3], "font-size": F(14), "text-anchor": "end" });
          c.el("rect", { x: X(15), y: r[1], width: 610, height: 24, rx: 4, fill: "#1b1916", stroke: EDGE });
          r[2].forEach(function (q) { c.el("rect", { x: X(q[0]), y: r[1], width: X(q[1]) - X(q[0]), height: 24, rx: 4, fill: r[3], opacity: 0.8 }); });
        });
        c.data.cur = path(c, "", FG, 2.5); c.data.big = c.text(400, 442, "", { "font-size": F(17), "font-weight": 600, "text-anchor": "middle" });
        c.data.sub = c.text(400, 540 + F(16), "", { fill: DIM, "font-size": F(13), "text-anchor": "middle" }); c.text(400, 540 + F(36), "filled bar: that foot is on the ground", { fill: DIM, "font-size": F(13), "text-anchor": "middle" });
        c.caption("One real stride. Scroll to walk it forward");
      },
      tick: function (c, t, p) {
        var f = this.f(p), m = this.man(c, t, p), V = view(camera(c, m.P, m.O)), st = f < 41, both = f < 17 || (f >= 38 && f < 41);
        c.data.man.draw(m.P, V, 178); c.data.man.g.setAttribute("opacity", c.over ? 0 : 1); c.data.at = m.P.map(V);
        set(c.data.leg, { d: M([5, 6, 7, 8].map(function (k) { return V(m.P[k]); })), stroke: st ? RED : DIM, opacity: c.over ? 0 : 1 });
        c.data.cur.setAttribute("d", "M" + this.X(f) + ",460 V538"); c.data.big.textContent = both ? "both feet down" : st ? "right leg: stance" : "right leg: swing"; c.data.big.setAttribute("fill", st ? RED : FG);
        c.data.sub.textContent = st ? "stance: contact, loading, midstance, terminal stance, pre-swing" : "swing: initial, middle, terminal";
      }
    },

    // ---------- 3.1 and 4.1.2 The inverted pendulum, with real physics: a mass on a stiff 0.9 m leg ----------
    pendulum: {
      S: 285, G: 345, L: 0.9, A0: 0.35,
      at: function (c, t) {
        if (!this.th) { // swing over the foot from -A0 to +A0, 1.1 m/s at the top
          this.th = [-this.A0]; var w = Math.sqrt(1.1 * 1.1 + 2 * 9.81 * this.L * (1 - Math.cos(this.A0))) / this.L, a = -this.A0; while (a < this.A0) { w += 9.81 / this.L * Math.sin(a) * 0.002; a += w * 0.002; this.th.push(a); }
        }
        var n = this.th.length, q = still() ? 1.5 * n : (t * 0.55 / 0.002) % (3 * n), k = Math.floor(q / n), th = this.th[Math.min(n - 1, Math.floor(q % n))], fx = 400 + (k - 1) * 2 * this.L * Math.sin(this.A0) * this.S;
        return { foot: [fx, this.G], mass: [fx + Math.sin(th) * this.L * this.S, this.G - Math.cos(th) * this.L * this.S], pe: 9.81 * this.L * (Math.cos(th) - Math.cos(this.A0)) };
      },
      enter: function (c) {
        var s = this, d = ""; path(c, "M120,345 H680", WALL, 2, c.room);
        [-1, 0, 1].forEach(function (k) { var fx = 400 + k * 2 * s.L * Math.sin(s.A0) * s.S, a = []; for (var i = -10; i <= 10; i++) a.push([fx + Math.sin(i / 10 * s.A0) * s.L * s.S, s.G - Math.cos(i / 10 * s.A0) * s.L * s.S]); d += M(a); });
        path(c, d, YELLOW, 1.6, null, { "stroke-dasharray": "4 6", opacity: 0.6 });
        c.data.leg = path(c, "", FG, 7); c.data.mass = c.el("circle", { r: 15, fill: YELLOW });
        [["height energy", BLUE, 372], ["motion energy", GREEN, 404]].forEach(function (q, i) { c.text(288, q[2] + 15, q[0], { fill: q[1], "font-size": F(14), "text-anchor": "end" }); c.data["b" + i] = c.el("rect", { x: 304, y: q[2], height: 18, rx: 3, fill: q[1] }); });
        var g = part(c, 0.45); c.text(400, 470, "where the energy of walking goes (one estimate)", { fill: FG, "font-size": F(16), "text-anchor": "middle" }, g);
        [[80, 192, 30, "between steps", YELLOW], [276, 256, 40, "on one leg", FG], [536, 192, 30, "leg swing", RED]].forEach(function (q) {
          c.el("rect", { x: q[0], y: 486, width: q[1], height: 36, rx: 5, fill: q[4], opacity: 0.85 }, g); c.text(q[0] + q[1] / 2, 511, "about " + q[2] + "%", { fill: INK, "font-size": F(15), "font-weight": 600, "text-anchor": "middle" }, g);
          c.text(q[0] + q[1] / 2, 530 + F(15), q[3], { fill: q[4], "font-size": F(14), "text-anchor": "middle" }, g);
        });
        c.caption("The textbook idea our model builds on: a mass vaulting over a stiff leg");
      },
      update: function (c, p) { showParts(c, p); },
      tick: function (c, t) {
        var q = c.data.now = this.at(c, t), tot = 9.81 * this.L * (1 - Math.cos(this.A0)) + 0.605, o = c.landing ? 0 : 1;
        set(c.data.leg, { d: M([q.foot, q.mass]), opacity: o }); set(c.data.mass, { cx: q.mass[0], cy: q.mass[1], opacity: o });
        var hi = clamp(q.pe / tot); c.data.b0.setAttribute("width", 300 * hi); c.data.b1.setAttribute("width", 300 * (1 - hi));
      }
    },

    // ---------- 4.1.1 Models we didn't use ----------
    unused: {
      man: function (c, t, p) { return { P: model(t * 0.7, BASE), a: ease(seg(p, 0.66, 0.74)), w: 3.4, col: BLUE, O: side(t * 0.7, 175, 570, 112) }; },
      enter: function (c) {
        [["Spring leg", 40, ["fits running better", "than walking"], 0.12], ["Full forces", 290, ["needs ground-force", "data we didn't have"], 0.3], ["Free balance", 540, ["can go unstable", "and tip over"], 0.48]].forEach(function (q) {
          c.el("rect", { x: q[1], y: 62, width: 220, height: 285, rx: 12, fill: "#1b1916", stroke: EDGE }); c.text(q[1] + 110, 62 + F(26), q[0], { "font-size": F(17), "font-weight": 600, "text-anchor": "middle" });
          path(c, "M" + (q[1] + 40) + ",272 h140", WALL, 2); var g = part(c, q[3]); q[2].forEach(function (s, i) { c.text(q[1] + 110, 280 + F(18) + i * F(17), s, { fill: RED, "font-size": F(14), "text-anchor": "middle" }, g); });
        });
        c.data.spring = path(c, "", FG, 3.5); c.data.mass = c.el("circle", { r: 13, fill: YELLOW });
        c.data.link = path(c, "", FG, 5); c.data.force = path(c, "", GREEN, 3.5); c.data.joint = path(c, "", YELLOW, 11); c.data.fall = body(c, FG, 3);
        c.el("rect", { x: 40, y: 368, width: 720, height: 222, rx: 12, fill: "none", stroke: BLUE, "stroke-width": 1.6 }, part(c, 0.66)); c.data.man = body(c, BLUE, 3.4);
        var g = part(c, 0.7); c.text(300, 368 + F(48), "What we built", { fill: BLUE, "font-size": F(20), "font-weight": 600 }, g); c.text(300, 368 + F(82), "We set the joint angles.", { "font-size": F(17) }, g); c.text(300, 368 + F(106), "Geometry places every joint.", { "font-size": F(17) }, g);
        c.caption("Three models we looked at first");
      },
      update: function (c, p) { showParts(c, p); },
      tick: function (c, t, p) {
        var tt = still() ? 0.3 : t, b = Math.abs(Math.sin(tt * 3.2)), top = 172 - 30 * b, foot = 272 - 26 * Math.max(0, b - 0.45), o = c.landing ? 0 : 1, a = [[150, top]], i;
        for (i = 1; i < 9; i++) a.push([150 + (i % 2 ? 11 : -11), top + (foot - top) * i / 9]); a.push([150, foot]); c.data.mAt = [150, top]; c.data.sp = a;
        set(c.data.spring, { d: M(a), opacity: o }); set(c.data.mass, { cx: 150, cy: top, opacity: o });
        var h = 0.35 * Math.sin(tt * 1.6), k = 0.35 + 0.25 * Math.sin(tt * 1.6 + 1), H = [400, 130], K = [400 + 68 * Math.sin(h), 130 + 68 * Math.cos(h)], N2 = [K[0] + 68 * Math.sin(h - k), K[1] + 68 * Math.cos(h - k)], up = [N2[0] - 8, N2[1] - 52];
        c.data.link.setAttribute("d", M([H, K, N2])); c.data.joint.setAttribute("d", dot(H) + dot(K)); c.data.force.setAttribute("d", M([N2, up]) + M([[up[0] - 7, up[1] + 9], up, [up[0] + 7, up[1] + 7]]));
        var u = still() ? 0.6 : (tt * 0.35) % 1, th = 1.35 * Math.pow(seg(u, 0.15, 0.85), 3), P = model(0.3, BASE), px = P[0][1], V = view(side(0.3, 640, 272, 78)), ct = Math.cos(th), st = Math.sin(th);
        c.data.fall.draw(P.map(function (q) { var y = q[1] - px; return [0, px + y * ct - q[2] * st, q[2] * ct + y * st]; }), V, 78); c.data.fall.g.setAttribute("opacity", 1 - seg(u, 0.88, 0.98) + seg(u, 0, 0.05) - 1 + 0.0001 < 0 ? 0 : Math.min(seg(u, 0, 0.08), 1 - seg(u, 0.88, 0.98)));
        var m = this.man(c, t, p); c.data.man.draw(m.P, view(camera(c, m.P, m.O)), 112); c.data.man.g.setAttribute("opacity", c.over ? 0 : m.a);
      }
    },

    // ---------- 4.1.2 The body as rigid segments ----------
    segments: {
      ROWS: [["thigh", 0.245, [[1, 2], [5, 6]]], ["shank", 0.246, [[2, 3], [6, 7]]], ["foot", 0.152, [[3, 4], [7, 8]]], ["torso", 0.288, [[0, 10]]], ["upper arm", 0.186, [[11, 12], [14, 15]]], ["forearm", 0.146, [[12, 13], [15, 16]]]],
      man: function (c, t) { return { P: model(t * 0.4, BASE), a: 1, w: 6, col: BLUE, O: side(t * 0.4, 245, 545, 262) }; },
      enter: function (c) {
        path(c, "M60,545 H430", WALL, 2, c.room); c.data.man = body(c, BLUE, 6); c.data.hot = path(c, "", YELLOW, 9); c.data.dots = path(c, "", FG, 11);
        c.text(750, 118, "length ÷ height", { fill: DIM, "font-size": F(14), "text-anchor": "end" });
        c.data.rows = this.ROWS.map(function (r, i) { return [c.text(500, 164 + i * 58, r[0], { "font-size": F(19) }), c.text(750, 164 + i * 58, (r[1] * 100).toFixed(1) + "%", { "font-size": F(19), "text-anchor": "end", "class": "mono" })]; });
        c.caption("Our model, running live from the MATLAB equations");
      },
      tick: function (c, t, p) {
        var m = this.man(c, t), V = view(camera(c, m.P, m.O)), i = Math.min(5, Math.floor(seg(p, 0.08, 0.92) * 6)), on = p > 0.08;
        c.data.man.draw(m.P, V, 262); c.data.man.g.setAttribute("opacity", c.over ? 0 : 1);
        c.data.hot.setAttribute("d", on ? this.ROWS[i][2].map(function (b) { return M([V(m.P[b[0]]), V(m.P[b[1]])]); }).join("") : "");
        c.data.dots.setAttribute("d", [0, 2, 3, 6, 7, 10, 12, 15].map(function (k) { return dot(V(m.P[k])); }).join(""));
        c.data.rows.forEach(function (r, k) { r.forEach(function (n) { n.setAttribute("fill", on && k === i ? YELLOW : on && k < i ? FG : DIM); }); });
      }
    },

    // ---------- 4.1.3 Forward kinematics ----------
    kinematics: {
      T: function (p) { return 0.96 + 1.2 * seg(p, 0.76, 1); }, // frozen in mid-swing, then one full cycle by scroll
      man: function (c, t, p) { var q = this.T(p); return { P: model(q, BASE), a: 1, w: 5, col: WALL, O: side(q, 235, 560, 300) }; },
      enter: function (c) {
        path(c, "M60,560 H410", WALL, 2, c.room); c.mid = c.el("g", {}, c.all); c.data.man = body(c, WALL, 5, c.mid);
        c.data.plumb = path(c, "", DIM, 1.6, c.mid, { "stroke-dasharray": "5 5" }); c.data.arc = path(c, "", GREEN, 3, c.mid); c.data.th = path(c, "", YELLOW, 9, c.mid); c.data.sh = path(c, "", RED, 9, c.mid); c.data.d = path(c, "", FG, 15, c.mid);
        function block(at, y, title, col, a) { var g = part(c, at); c.text(450, y, title, { fill: col, "font-size": F(19), "font-weight": 600 }, g); a.forEach(function (s, i) { c.text(450, y + F(26) + i * F(22), s, { "font-size": F(14), "class": "mono" }, g); }); return g; }
        block(-1, 130, "1. Start at the hip", FG, []);
        var a = block(0.2, 205, "2. Place the knee", YELLOW, ["x: hip + L·sin θ", "y: hip − L·cos θ"]), b = block(0.46, 355, "3. Place the ankle", RED, ["x: knee + L·sin φ", "y: knee − L·cos φ"]);
        c.data.va = c.text(450, 205 + F(70), "", { fill: GREEN, "font-size": F(14), "class": "mono" }, a); c.data.vb = c.text(450, 355 + F(70), "", { fill: GREEN, "font-size": F(14), "class": "mono" }, b);
        c.text(450, 540, "L is the segment's length", { fill: DIM, "font-size": F(13) }, part(c, 0.2)); c.caption("The same two lines of math, joint by joint");
      },
      update: function (c, p) { showParts(c, p); },
      tick: function (c, t, p) {
        var q = this.T(p), m = this.man(c, t, p), O = camera(c, m.P, m.O), V = view(O), a = curves((q % 1.2) / 1.2), H = V(m.P[1]), K = V(m.P[2]), A = V(m.P[3]), k1 = ease(seg(p, 0.2, 0.34)), k2 = ease(seg(p, 0.46, 0.6)), arc = [], i, r = 62, up = a[0] - a[1];
        c.data.man.draw(m.P, V, 300); c.data.man.g.setAttribute("opacity", c.over ? 0 : 1); c.data.at = [H, K, A];
        c.data.plumb.setAttribute("d", M([H, [H[0], H[1] + 120]]) + (k2 ? M([K, [K[0], K[1] + 120]]) : ""));
        if (k1) { for (i = 0; i <= 12; i++) arc.push([H[0] + r * Math.sin(a[0] * i / 12 * k1), H[1] + r * Math.cos(a[0] * i / 12 * k1)]); } var d = arc.length ? M(arc) : ""; arc = [];
        if (k2) { for (i = 0; i <= 12; i++) arc.push([K[0] + r * Math.sin(up * i / 12 * k2), K[1] + r * Math.cos(up * i / 12 * k2)]); d += M(arc); } c.data.arc.setAttribute("d", d);
        c.data.th.setAttribute("d", k1 ? M([H, [mix(H[0], K[0], k1), mix(H[1], K[1], k1)]]) : ""); c.data.sh.setAttribute("d", k2 ? M([K, [mix(K[0], A[0], k2), mix(K[1], A[1], k2)]]) : "");
        c.data.d.setAttribute("d", dot(H) + (k1 === 1 ? dot(K) : "") + (k2 === 1 ? dot(A) : ""));
        c.data.va.textContent = "θ = hip angle = " + num(a[0] / RAD, 0) + "°"; c.data.vb.textContent = "φ = θ − knee = " + num(up / RAD, 0) + "°";
      }
    },

    // ---------- 4.1.3 The joint-angle curves ----------
    curves: {
      man: function (c, t) { return { P: model(t * 0.5, BASE), a: 1, w: 5, col: BLUE, O: side(t * 0.5, 185, 545, 235) }; },
      X: function (s) { return 400 + s * 350; }, Y: function (a) { return 350 - (a + 20) / 85 * 250; },
      enter: function (c) {
        var X = this.X, Y = this.Y, id = c.el("clipPath", { id: "jc-clip" }, c.el("defs", {})); c.data.clip = c.el("rect", { x: 394, y: 70, width: 0, height: 300 }, id);
        path(c, "M40,545 H330", WALL, 2, c.room); c.data.man = body(c, BLUE, 5);
        [0, 30, 60].forEach(function (a) { path(c, "M400," + Y(a) + " H750", EDGE, 1, c.room); c.text(390, Y(a) + 5, a + "°", { fill: DIM, "font-size": F(13), "text-anchor": "end" }); });
        var g = c.el("g", { "clip-path": "url(#jc-clip)" }); c.data.cur = [];
        [["hip", YELLOW], ["knee", RED], ["ankle", GREEN]].forEach(function (q, k) {
          var a = []; for (var i = 0; i <= 200; i++) a.push([X(i / 200), Y(curves(Math.min(0.99999, i / 200))[k] / RAD)]); path(c, M(a), q[1], 3, g);
          c.text(420 + k * 120, 392 + F(8), q[0], { fill: q[1], "font-size": F(17), "font-weight": 600 }); c.data.cur.push(c.el("circle", { r: 7, fill: q[1], stroke: INK, "stroke-width": 2 }));
        });
        c.data.line = path(c, "", FG, 1.4, null, { opacity: 0.6 }); c.text(575, 392 + F(34), "one stride, foot landing to foot landing", { fill: DIM, "font-size": F(13), "text-anchor": "middle" });
        var h = part(c, 0.5); c.text(400, 500, "knee: up to 60° as the leg swings", { fill: RED, "font-size": F(14) }, h); c.text(400, 500 + F(23), "hip: 25° forward to 10° back", { fill: YELLOW, "font-size": F(14) }, h);
        c.text(400, 500 + F(50), "straight pieces, tuned by hand", { fill: DIM, "font-size": F(14) }, part(c, 0.72)); c.caption("The three curves that make the model walk");
      },
      update: function (c, p) { showParts(c, p); c.data.clip.setAttribute("width", 362 * ease(seg(p, 0.02, 0.4))); },
      tick: function (c, t) {
        var m = this.man(c, t), s = ((t * 0.5) % 1.2) / 1.2, a = curves(s), self = this; c.data.man.draw(m.P, view(camera(c, m.P, m.O)), 235); c.data.man.g.setAttribute("opacity", c.over ? 0 : 1);
        c.data.at = a.map(function (v) { return [self.X(s), self.Y(v / RAD)]; }); c.data.cur.forEach(function (n, i) { set(n, { cx: c.data.at[i][0], cy: c.data.at[i][1], opacity: c.landing ? 0 : 1 }); }); c.data.line.setAttribute("d", "M" + this.X(s) + ",92 V356");
      }
    },

    // ---------- 4.1.2 Why the place matters: I = m r² ----------
    inertia: {
      man: function () { return { P: model(1.176, BASE), a: 1, w: 5, col: WALL, O: side(1.176, 190, 560, 300) }; },
      enter: function (c) {
        path(c, "M40,560 H380", WALL, 2, c.room); c.mid = c.el("g", {}, c.all); c.data.man = body(c, WALL, 5, c.mid); c.data.leg = path(c, "", FG, 8, c.mid); c.data.r = path(c, "", GREEN, 2.5, c.mid, { "stroke-dasharray": "6 5" }); c.data.w = path(c, "", YELLOW, 30, c.mid); c.data.hip = path(c, "", GREEN, 13, c.mid);
        path(c, "M450,130 V430 H760", WALL, 2, c.room); var a = []; for (var i = 0; i <= 40; i++) a.push([450 + i / 40 * 280, 430 - i * i / 1600 * 270]); path(c, M(a), DIM, 2, null, { "stroke-dasharray": "3 5" });
        c.data.trail = path(c, "", YELLOW, 4); c.data.pt = c.el("circle", { r: 9, fill: YELLOW }); c.text(605, 430 + F(22), "distance from the hip, r", { fill: GREEN, "font-size": F(14), "text-anchor": "middle" });
        c.text(462, 118, "resistance to swinging", { fill: YELLOW, "font-size": F(14) }); c.text(470, 180, "I = m r²", { "font-size": F(24), "font-weight": 600 }); c.data.out = c.text(605, 505, "", { "font-size": F(17), "text-anchor": "middle" });
        var tw = part(c, 0.72); ["twice as far,", "four times the resistance"].forEach(function (s, i) { c.text(605, 512 + F(26) + i * F(19), s, { fill: YELLOW, "font-size": F(15), "font-weight": 600, "text-anchor": "middle" }, tw); }); c.caption("The same weight, slid down the leg");
      },
      update: function (c, p) { showParts(c, p); },
      tick: function (c, t, p) {
        var m = this.man(), V = view(camera(c, m.P, m.O)), u = mix(0.12, 1, ease(seg(p, 0.08, 0.68))), H = m.P[1], K = m.P[2], A = m.P[3], q = u < 0.5 ? lerp3(H, K, u * 2) : lerp3(K, A, u * 2 - 1);
        var d = lerp3(q, u < 0.5 ? K : A, u >= 0.97 ? -0.09 : 0.09), r = dist(H, q) / dist(H, A), a = [], i, h = V(H), w = V(q); c.data.man.draw(m.P, V, 300); c.data.man.g.setAttribute("opacity", c.over ? 0 : 1);
        c.data.leg.setAttribute("d", M([h, V(K), V(A)])); c.data.w.setAttribute("d", M([w, V(d)])); c.data.hip.setAttribute("d", dot(h)); c.data.r.setAttribute("d", M([[h[0] - 26, h[1]], [w[0] - 26, w[1]]]));
        for (i = 0; i <= 30; i++) a.push([450 + r * i / 30 * 280, 430 - Math.pow(r * i / 30, 2) * 270]); c.data.trail.setAttribute("d", M(a)); set(c.data.pt, { cx: 450 + r * 280, cy: 430 - r * r * 270 });
        c.data.out.textContent = Math.round(r * 100) + "% down: " + Math.round(r * r * 100) + "% resistance";
      }
    },

    // ---------- 4.1.3 Load scaling, with sliders ----------
    scaling: {
      // The MATLAB clip is this same model, so the live figure can stand exactly on the blue one in it. Measured from the clip:
      // the model time at its first frame, model seconds per second of clip, and where the hips and the ground are on screen.
      CLIP: { t0: 0.8306, rate: 0.1677, x: 405, y: 493.75, s: 223.25 }, land: 0.72, // land: the walker is in place this far into the hand-off
      lift: function (p) { return ease(seg(p, 0.27, 0.43)); },
      man: function (c, t, p) { var q = this.CLIP, k = this.lift(p), T = c.data.T; return { P: model(T, BASE), a: 1, w: mix(4, 6, k), col: BLUE, O: side(T, mix(q.x, 230, k), mix(q.y, 560, k), mix(q.s, 225, k)) }; },
      clock: function (c, t, p) { // rides the clip while the clip is up, then walks on from there at its own speed
        var q = this.CLIP, d = c.data, v = d.clip.n, dt = clamp(t - (d.last === undefined ? t : d.last)), one = TC / q.rate; d.last = t;
        function wrap(x) { return ((x % TC) + 1.5 * TC) % TC - TC / 2; }
        if (this.lift(p) < 1) {
          if (d.free) { v.currentTime = (((d.T - q.t0) % TC) + TC) % TC / q.rate; d.free = false; }
          if (v.currentTime >= one) v.currentTime -= one; // one whole stride, so the loop has no seam
          var at = q.t0 + q.rate * v.currentTime; if (Math.abs(wrap(at + d.off - d.T)) > 0.02) d.off = wrap(d.T - at); // the clip jumped: ease into step with it, don't snap
          d.off *= Math.exp(-Math.min(dt, 0.033) * 3); d.T = at + d.off; d.speed = q.rate;
        } else { d.free = true; d.speed += (0.8 - d.speed) * (1 - Math.exp(-dt * 2.5)); d.T += dt * d.speed; }
      },
      enter: function (c) {
        var self = this; c.data.T = this.CLIP.t0; c.data.off = 0; c.data.speed = this.CLIP.rate; c.data.rest = [c.el("g", {}, c.room), c.el("g", {})]; c.mid = c.el("g", {}, c.all); c.all.insertBefore(c.mid, c.front);
        var rest = c.data.rest[1]; c.data.base = path(c, "M50,560 H410", WALL, 2, c.data.rest[0]); c.data.man = body(c, BLUE, 6, c.mid); c.data.red = body(c, RED, 4, rest); c.data.com = [BLUE, RED].map(function (q) { return c.el("circle", { r: 7, fill: q, stroke: INK, "stroke-width": 2 }, rest); });
        c.data.v = { ankle: 0, wrist: 0, vest: 0 }; c.data.auto = true;
        c.data.rows = [["leg swing", "1 − 0.55 a − 0.10 v", "leg", 235], ["stride", "1 − 0.35 a − 0.15 v", "step", 335], ["arm swing", "1 − 0.90 w − 0.10 v", "arm", 435]].map(function (r) {
          c.text(460, r[3], r[0], { "font-size": F(17) }, rest); c.text(460, r[3] + F(22), r[1], { fill: DIM, "font-size": F(13), "class": "mono" }, rest); return [r[2], c.text(765, r[3], "", { "font-size": F(20), "font-weight": 600, "text-anchor": "end" }, rest)];
        });
        c.text(460, 512, "a, w, v: ankle, wrist, and vest", { fill: DIM, "font-size": F(13) }, rest); c.text(460, 512 + F(18), "weight ÷ body weight", { fill: DIM, "font-size": F(13) }, rest);
        c.text(230, 566 + F(15), "blue: no weight, red: loaded, dot: center of mass", { fill: DIM, "font-size": F(13), "text-anchor": "middle" }, rest);
        var b = document.createElement("div"); b.className = "controls loads"; b.innerHTML = [["ankle", "Ankles", 15], ["wrist", "Wrists", 15], ["vest", "Vest", 40]].map(function (q) { return "<label>" + q[1] + ' <b></b><input type="range" min="0" max="' + q[2] + '" step="0.5" value="0" data-k="' + q[0] + '"></label>'; }).join("");
        c.stage.appendChild(b); c.html.push(b); c.data.box = b; b.addEventListener("input", function (e) { c.data.auto = false; c.data.v[e.target.dataset.k] = +e.target.value; self.show(c); }); this.show(c);
        c.data.clip = shot(c, "../../img/gait-model/walk-matlab-model.mp4", [185, 78, 430, 435], -1, 0.44, "Our MATLAB animation: a blue stick figure walking with no weight and a red one with weight, drawn on top of each other", "The original: our MATLAB animation", 0.12); c.stage.insertBefore(c.data.clip.b, c.svg); // behind the drawing, so the figure can come off it
        c.caption("The same model, live. Example person: 70 kg");
      },
      show: function (c) {
        var v = c.data.v, sc = c.data.sc = scales(v.ankle, v.wrist, v.vest); c.data.box.querySelectorAll("input").forEach(function (n) { if (+n.value !== v[n.dataset.k]) n.value = v[n.dataset.k]; n.previousElementSibling.textContent = v[n.dataset.k] + " lb"; });
        c.data.rows.forEach(function (r) { var x = (sc[r[0]] - 1) * 100; r[1].textContent = num(x, 1) + "%"; r[1].setAttribute("fill", x < -0.05 ? RED : DIM); });
      },
      update: function (c, p) {
        shotsAt(c, p); c.hk = ease(seg(p, 0.42, 0.5)); c.data.rest.forEach(function (g) { g.setAttribute("opacity", c.hk); }); c.data.clip.wait = !!c.over; if (!c.data.auto) return; // the clip waits for the walker to land
        var k = p < 0.54 ? "" : p < 0.69 ? "ankle" : p < 0.84 ? "wrist" : "vest", v = { ankle: k === "ankle" ? 12.5 : 0, wrist: k === "wrist" ? 12.5 : 0, vest: k === "vest" ? 40 : 0 }; if (k !== c.data.k) { c.data.k = k; c.data.v = v; this.show(c); }
      },
      tick: function (c, t, p) {
        this.clock(c, t, p); var m = this.man(c, t, p), R = model(c.data.T, c.data.sc, 1), V = view(camera(c, m.P, m.O)); c.data.man.draw(m.P, V, 225); [c.data.man.p, c.data.man.h].forEach(function (n) { n.setAttribute("stroke-width", m.w); });
        c.data.man.g.setAttribute("opacity", c.over ? 0 : Math.max(1 - seg(p, 0, 0.04), seg(p, 0.2, 0.26))); c.data.red.draw(R, V, 225); var none = !(c.data.v.ankle || c.data.v.wrist || c.data.v.vest); c.data.red.g.setAttribute("opacity", none ? 0 : 1); c.data.com[1].setAttribute("opacity", none ? 0 : 1);
        [m.P, R].forEach(function (P, i) { var q = V(P.com); set(c.data.com[i], { cx: q[0], cy: q[1] }); });
      }
    },

    // ---------- 4.2 What the model predicted for our two subjects ----------
    predict: {
      enter: function (c) {
        [[60, "stride length", PRED.stride, -1], [430, "peak shank and knee angles", PRED.leg, 0.34]].forEach(function (q) {
          var g = q[3] < 0 ? null : part(c, q[3]); c.text(q[0] + 155, 92, q[1], { "font-size": F(16), "font-weight": 600, "text-anchor": "middle" }, g); var z = path(c, "M" + q[0] + ",150 h310", WALL, 2, g || c.room); if (!g) c.data.base = z;
          ["ankle", "vest", "wrist"].forEach(function (k, i) {
            var x = q[0] + 53 + i * 103; c.text(x, 138, { ankle: "ankles", vest: "vest", wrist: "wrists" }[k], { fill: DIM, "font-size": F(14), "text-anchor": "middle" }, g);
            q[2][k].forEach(function (v, j) { bar(c, x - 46 + j * 47, 43, 150, 46, v, j ? PURPLE : BLUE, q[3], g); });
          });
        });
        c.text(400, 500, "blue: taller subject, purple: shorter, lighter subject", { fill: DIM, "font-size": F(13), "text-anchor": "middle" });
        var h = part(c, 0.66); c.text(400, 512 + F(22), "The vest shortens stride most: it's 3.2 times heavier", { fill: YELLOW, "font-size": F(15), "text-anchor": "middle" }, h); c.text(400, 512 + F(45), "The ankles cut the leg swing most: they're farther out", { fill: YELLOW, "font-size": F(15), "text-anchor": "middle" }, h);
        c.caption("Predicted change from walking with no weight, in %");
      },
      update: function (c, p) { showParts(c, p); }, tick: function (c, t, p) { bars(c, p); }
    },

    // ---------- 5.1.1.1 Recording equipment ----------
    cameras: {
      enter: function (c) {
        c.data.floor = path(c, "", EDGE, 1, c.room); c.data.rays = path(c, "", BLUE, 1, c.room, { opacity: 0.28 });
        c.data.cams = G.cams.map(function () { return path(c, "", WALL, 2, c.room); });
        c.data.man = body(c, FG, 3.4);
        c.data.big = c.text(400, 556, "", { fill: BLUE, "font-size": F(20), "text-anchor": "middle", "font-weight": 600 });
        c.data.sub = c.text(400, 556 + F(24), "at this moment. A point needs at least two to be placed in 3D", { fill: DIM, "font-size": F(14), "text-anchor": "middle" });
        c.caption("Our real camera positions and one recorded walk");
        shot(c, "../../img/gait-model/walk-lab.jpg", [90, 50, 620, 465], -1, 0.24, "The lab: cameras on tripods around an open floor with a checkerboard on it", "The lab, with the checkerboard on the floor");
        once(c, "../../img/gait-model/walk-calibration.mp4", [60, 92, 680, 383], 0.42, 0.68, "Turning a checkerboard in front of the cameras to calibrate them", "Calibrating: every camera films the same checkerboard");
      },
      man: function (c, t, p) {
        var f = clock(t, 0, N - 1);
        return { P: pose(W.j, f), a: edgeFade(f, 0, N - 1), w: 3.4, col: FG, O: { yaw: -0.95 + 1.15 * ease(p) + (still() ? 0 : 0.05 * Math.sin(t / 3)), pitch: 0.5, at: [0.75, 0.5, 0.7], x: 400, y: 285, s: 74 } };
      },
      tick: function (c, t, p) {
        var f = clock(t, 0, N - 1), m = this.man(c, t, p), P = m.P, O = camera(c, P, m.O), V = view(O), vis = W.vis[Math.floor(f)], on = p > 0.66, n = 0, rays = "", mid = V(P[10]);
        c.data.floor.setAttribute("d", floor(c, V, -2, 4, -3, 5));
        c.data.man.draw(P, V, 74); c.data.man.g.setAttribute("opacity", c.over ? 0 : m.a.toFixed(2));
        for (var k = 0; k < 8; k++) {
          var hit = vis >> k & 1; n += hit;
          set(c.data.cams[k], { d: pyramid(k, V, 0.5), stroke: !on ? BLUE : hit ? BLUE : WALL, "stroke-width": on && hit ? 2.6 : 2 });
          if (on && hit) rays += M([V(G.cams[k].C), mid]);
        }
        c.data.rays.setAttribute("d", rays); c.data.big.textContent = on ? n + " of 8 cameras see the whole body" : "8 cameras around one walkway";
        c.data.sub.style.opacity = on ? 1 : 0; c.all.setAttribute("opacity", 1 - shotsAt(c, p));
      }
    },

    // ---------- 5.1.1.2 Weights and subject parameters (with 5.1.2.2 Weight conditions tested) ----------
    weights: {
      LOADS: { base: ["no added weight", "the baseline each person is compared with"], ankle: ["12.5 lb on the ankles", "6.25 lb on each side. Far from the hip: distal"], wrist: ["12.5 lb on the wrists", "6.25 lb on each side. Far from the shoulder: distal"], vest: ["40 lb vest", "3.2 times heavier, but close to the body's center: proximal"] },
      enter: function (c) {
        var self = this; c.data.v = "base"; c.data.auto = true;
        path(c, "M60,470 H740", WALL, 2, c.room);
        c.data.who = [["S1", 265, "taller subject"], ["S2", 535, "shorter, lighter subject"]].map(function (w) {
          var o = { key: w[0], x: w[1], vest: path(c, "", YELLOW, 2, c.room, { fill: YELLOW, "fill-opacity": 0.85 }), man: body(c, FG, 5, c.room), w: [0, 1].map(function () { return path(c, "", YELLOW, F(15), c.room); }) };
          c.text(w[1], 470 + F(24), w[2], { fill: DIM, "font-size": F(15), "text-anchor": "middle" });
          o.bar = c.el("rect", { x: w[1] - 100, y: 548, height: 12, rx: 3, width: 0, fill: YELLOW }); soft(c, o.bar, "width .5s");
          return o;
        });
        c.data.share = c.text(400, 538, "the load as a share of body weight", { fill: DIM, "font-size": F(14), "text-anchor": "middle" }); soft(c, c.data.share, "opacity .4s");
        c.data.big = c.text(400, 62, "", { "font-size": F(20), "font-weight": 600, "text-anchor": "middle", fill: YELLOW });
        c.data.sub = c.text(400, 62 + F(22), "", { "font-size": F(14), "text-anchor": "middle", fill: DIM });
        c.data.mark = controls(c, "Added weight", [["base", "None"], ["ankle", "Ankles"], ["wrist", "Wrists"], ["vest", "Vest"]], "base", function (v) { c.data.auto = false; self.load(c, v); });
        this.load(c, "base");
        c.caption("");
      },
      load: function (c, v) {
        c.data.v = v; c.data.big.textContent = this.LOADS[v][0]; c.data.sub.textContent = this.LOADS[v][1]; c.data.big.setAttribute("fill", v === "base" ? FG : YELLOW);
        var u = v === "base" ? 0 : v === "vest" ? 118 : 37; c.data.who.forEach(function (o, i) { o.bar.setAttribute("width", u * (i ? 1.61 : 1)); }); c.data.share.style.opacity = u ? 1 : 0;
      },
      update: function (c, p) {
        if (!c.data.auto || !c.data.who) return;
        var v = p < 0.2 ? "base" : p < 0.45 ? "ankle" : p < 0.7 ? "wrist" : "vest"; if (v !== c.data.v) { this.load(c, v); c.data.mark(v); }
      },
      stand: function (key, v, t) { // one stride on the spot
        var L = G.loop[key + v], f = still() ? 14 : (t / L.T % 1) * 48, P = pose(L.j, f), dx = P[0][0], dy = P[0][1];
        return P.map(function (q) { return [q[0] - dx, q[1] - dy, q[2]]; });
      },
      man: function (c, t) { return { P: this.stand("S1", c.data.v, t), a: 1, w: 5, col: FG, O: { yaw: -1.25, pitch: 0.06, at: [0, 0, 0], x: 265, y: 470, s: 182 } }; },
      tick: function (c, t) {
        var v = c.data.v, self = this;
        c.data.who.forEach(function (o, n) {
          var P = self.stand(o.key, v, t), own = { yaw: -1.25, pitch: 0.06, at: [0, 0, 0], x: o.x, y: 470, s: 182 }, V = view(n ? own : camera(c, P, own));
          o.man.draw(P, V, 182); o.man.g.setAttribute("opacity", c.over && !n ? 0 : 1);
          function near(a, b, h) { return [0, 1, 2].map(function (i) { return P[a][i] + (P[b][i] - P[a][i]) * h; }); }
          var ends = v === "ankle" ? [[2, 3], [6, 7]] : v === "wrist" ? [[12, 13], [15, 16]] : null;
          o.w.forEach(function (n, i) { n.setAttribute("d", ends ? M([V(near(ends[i][0], ends[i][1], 0.8)), V(near(ends[i][0], ends[i][1], 0.95))]) : ""); });
          o.vest.setAttribute("d", v === "vest" ? M([V(near(11, 1, 0.02)), V(near(14, 5, 0.02)), V(near(14, 5, 0.72)), V(near(11, 1, 0.72))]) + "Z" : "");
          o.vest.setAttribute("stroke-width", 16);
        });
      }
    },

    // ---------- 5.1.2.1 Experimental setup ----------
    setup: {
      CAM: { yaw: -Math.PI / 2, pitch: 0.62, at: [1.25, 1.02, 0], x: 400, y: 262, s: 80 },
      man: function (c, t) { var f = clock(t, 0, N - 1); return { P: pose(W.j, f), a: edgeFade(f, 0, N - 1), w: 3.4, col: FG, O: this.CAM }; },
      enter: function (c) {
        var V = view(this.CAM); c.data.lane = path(c, "", EDGE, 1.4, c.room);
        c.data.prints = W.foot.map(function (f) {
          var n = path(c, "", f[0] === "R" ? RED : BLUE, 11, c.room); n.style.opacity = 0; return [f[1], n, [f[2], f[3], 0], [f[4], f[5], 0]];
        });
        c.data.man = body(c, FG, 3.4);
        var g = part(c, 0.38), R = W.foot.filter(function (f) { return f[0] === "R" && f[1] > 0.5; });
        for (var i = 1; i < R.length; i++) {
          var a = V([1.9, R[i - 1][3], 0])[0], b = V([1.9, R[i][3], 0])[0], y = V([0.75, 0, 0])[1] + 20;
          path(c, "M" + (a + 3) + "," + (y - 6) + " V" + y + " H" + (b - 3) + " V" + (y - 6), RED, 1.6, g);
        }
        c.text(V([1, R[0][3], 0])[0], V([0.75, 0, 0])[1] + 20 + F(20), "one stride: right foot down to right foot down again", { fill: RED, "font-size": F(15) }, g);
        var h = part(c, 0.6), order = [["base", "no weight"], ["ankle", "ankles"], ["wrist", "wrists"], ["vest", "vest"]];
        c.data.bars = [];
        c.text(400, 424, "2 people × 4 loads × 3 walks = 24 recordings", { fill: FG, "font-size": F(18), "font-weight": 600, "text-anchor": "middle" }, h);
        order.forEach(function (o, k) {
          c.text(142 + k * 172, 452 + F(4), o[1], { fill: DIM, "font-size": F(14), "text-anchor": "middle" }, h);
          ["S1", "S2"].forEach(function (s, r) {
            for (var t = 0; t < 3; t++) {
              var x = 142 + k * 172 - 69 + t * 48, yy = 470 + r * 44;
              c.el("rect", { x: x, y: yy, width: 42, height: 34, rx: 5, fill: "#1b1916", stroke: EDGE }, h);
              c.data.bars.push([c.el("rect", { x: x, y: yy, width: 42, height: 34, rx: 5, fill: r ? PURPLE : BLUE, opacity: 0 }, h), k * 6 + r * 3 + t]);
            }
          });
        });
        c.text(400, 566 + F(10), "blue: taller subject, purple: shorter subject", { fill: DIM, "font-size": F(13), "text-anchor": "middle" }, h);
        c.caption("One real walk, with every footprint where it landed");
        once(c, "../../img/gait-model/walk-trial.mp4", [173, 330, 453, 255], 0.04, 0.36, "Someone walking across the lab between the cameras");
      },
      update: function (c, p) { showParts(c, p); shotsAt(c, p); if (c.data.bars) c.data.bars.forEach(function (b) { b[0].setAttribute("opacity", p > 0.64 + 0.3 * b[1] / 24 ? 0.85 : 0); }); },
      tick: function (c, t, p) {
        var f = clock(t, 0, N - 1), m = this.man(c, t), O = camera(c, m.P, m.O), V = view(O);
        c.data.lane.setAttribute("d", M([V([0.75, 5, 0]), V([0.75, -3, 0]), V([1.75, -3, 0]), V([1.75, 5, 0])]) + "Z");
        c.data.man.draw(m.P, V, 80); c.data.man.g.setAttribute("opacity", c.over ? 0 : m.a.toFixed(2));
        c.data.prints.forEach(function (q) { set(q[1], { d: M([V(q[2]), V(q[3])]), "stroke-width": 11 * O.s / 80 }); q[1].style.opacity = still() || q[0] * FPS <= f ? 0.9 : 0.12; });
      }
    },

    // ---------- 5.1.3.1 Motion tracking extraction ----------
    tracking: {
      CAMS: [[0, BLUE], [2, GREEN], [5, PURPLE]], FROM: 112, TO: 188, CAM: { yaw: -0.62, pitch: 0.42, at: [0.8, 0.6, 0.6], x: 400, y: 405, s: 54 },
      man: function (c, t, p) { var f = clock(t, this.FROM, this.TO); return { P: pose(W.j, f), a: edgeFade(f, this.FROM, this.TO), w: 3, col: FG, O: this.CAM }; },
      enter: function (c) {
        var self = this, w = 236, h = w * 1080 / 1920;
        c.data.pan = this.CAMS.map(function (q, i) {
          var x = 32 + i * 250, y = 62, id = "cam-clip-" + i, cl = c.el("clipPath", { id: id }, c.el("defs", {})); c.el("rect", { x: x, y: y, width: w, height: h, rx: 6 }, cl);
          c.el("rect", { x: x, y: y, width: w, height: h, rx: 6, fill: "#1b1916", stroke: q[1], "stroke-width": 2 });
          var g = c.el("g", { "clip-path": "url(#" + id + ")" });
          return { k: q[0], V: function (p) { var u = seenBy(q[0], p); return [x + u[0] * w / 1920, y + u[1] * w / 1920]; }, line: path(c, "", q[1], 1.6, g, { opacity: 0.55 }), dots: path(c, "", FG, 5, g), knee: c.el("circle", { r: 6, fill: "none", stroke: YELLOW, "stroke-width": 2.6 }, g) };
        });
        c.data.dim = c.el("g", {}, c.room); c.data.floor = path(c, "", EDGE, 1, c.data.dim); c.data.box = this.CAMS.map(function (q) { return path(c, "", q[1], 2.4, c.data.dim); });
        c.data.cams = this.CAMS.map(function (q) { return path(c, "", q[1], 1.6, c.data.dim, { "stroke-dasharray": "5 5" }); });
        c.data.pts = path(c, "", FG, 5); c.data.man = body(c, FG, 3); c.data.knee = c.el("circle", { r: 6, fill: YELLOW });
        c.data.lab = c.text(400, 584, "", { fill: FG, "font-size": F(16), "text-anchor": "middle" });
        c.caption("Our tracked joints, seen from three of the real cameras");
        once(c, "../../img/gait-model/walk-theia3d.mp4", [195, 226, 411, 300], 0.64, 0.92, "Theia3D on the lab screen: a blue skeleton over the walker in all eight camera views");
      },
      tick: function (c, t, p) {
        var m = this.man(c, t), P = m.P, V = view(camera(c, P, m.O)), a = m.a, grow = ease(seg(p, 0.18, 0.28)), fit = ease(seg(p, 0.44, 0.54)), sk = p > 0.46, rays = p > 0.2, screen = shotsAt(c, p); a *= 1 - screen; c.data.dim.setAttribute("opacity", 1 - screen);
        c.data.floor.setAttribute("d", floor(c, V, -2, 4, -3, 4)); c.data.box.forEach(function (n, i) { n.setAttribute("d", pyramid(c.data.pan[i].k, V, 0.6)); });
        c.data.pan.forEach(function (q) {
          q.line.setAttribute("d", BONES.map(function (b) { return M([q.V(P[b[0]]), q.V(P[b[1]])]); }).join("")); q.line.setAttribute("opacity", 0.55 * fit);
          q.at = P.map(q.V); q.dots.setAttribute("d", q.at.map(dot).join("")); q.dots.setAttribute("opacity", c.landing ? 0 : 1);
          set(q.knee, { cx: q.at[6][0], cy: q.at[6][1], opacity: grow });
        });
        var kn = V(P[6]);
        c.data.cams.forEach(function (n, i) { var C = V(G.cams[c.data.pan[i].k].C); n.setAttribute("d", grow ? M([C, [mix(C[0], kn[0], grow), mix(C[1], kn[1], grow)]]) : ""); });
        c.data.pts.setAttribute("d", P.map(function (u) { return dot(V(u)); }).join("")); c.data.pts.setAttribute("opacity", c.over ? 0 : a * grow * (1 - fit));
        c.data.man.draw(P, V, 54); c.data.man.g.setAttribute("opacity", c.over ? 0 : a * fit);
        set(c.data.knee, { cx: kn[0], cy: kn[1], opacity: c.over ? 0 : a * grow });
        c.data.lab.textContent = screen > 0.5 ? "On the lab screen: the skeleton in all eight views" : sk ? "3. A skeleton is fitted to the points, frame by frame" : rays ? "2. Lines from each camera cross where the knee is" : "1. A neural network finds the body in every view";
      }
    },

    // ---------- 5.1.3.1 and appendix 9.2: my converter ----------
    matrix: {
      man: function (c, t) { var P = pose(W.j, clock(t * 0.5, 40, 250)); return { P: P, a: 1, w: 4, col: WALL, O: { yaw: -1.25, pitch: 0.08, at: [P[0][0], P[0][1], 0], x: 200, y: 500, s: 205 } }; },
      enter: function (c) {
        c.mid = c.el("g", {}, c.all); c.data.man = body(c, WALL, 4, c.mid); c.data.shank = path(c, "", YELLOW, 8, c.mid);
        c.data.ax = [RED, GREEN, BLUE].map(function (q) { return path(c, "", q, 4, c.mid); });
        path(c, "M50,500 H350", WALL, 2, c.room);
        c.text(200, 500 + F(26), "right shank, highlighted", { fill: YELLOW, "font-size": F(15), "text-anchor": "middle" });
        var x0 = 448, dx = 86, y0 = 176, dy = 46; c.data.n = [];
        c.text(570, 128, "what the file says about it", { fill: DIM, "font-size": F(15), "text-anchor": "middle" });
        path(c, "M410,142 H398 V340 H410 M756,142 H768 V340 H756", FG, 2);
        for (var i = 0; i < 16; i++) c.data.n.push(c.text(x0 + (i % 4) * dx + 26, y0 + Math.floor(i / 4) * dy, i === 15 ? "1" : "0", { fill: i > 11 ? WALL : i % 4 === 3 ? YELLOW : [RED, GREEN, BLUE][i % 4], "font-size": F(17), "text-anchor": "end", "class": "mono" }));
        c.text(520, 340 + F(26), "which way it points", { fill: FG, "font-size": F(14), "text-anchor": "middle" }); c.text(732, 340 + F(26), "where it is", { fill: YELLOW, "font-size": F(14), "text-anchor": "middle" });
        var g = part(c, 0.4); c.text(583, 432, "18 segments × 16 numbers", { fill: FG, "font-size": F(17), "text-anchor": "middle", "font-weight": 600 }, g); c.text(583, 432 + F(23), "240 times a second", { fill: FG, "font-size": F(17), "text-anchor": "middle", "font-weight": 600 }, g);
        var h = part(c, 0.65);
        [["3 walks", 398, 92, FG], ["my code", 522, 108, YELLOW], ["1 table", 662, 104, FG]].forEach(function (b, i) {
          c.el("rect", { x: b[1], y: 490, width: b[2], height: 46, rx: 8, fill: "#1b1916", stroke: b[3] === YELLOW ? YELLOW : WALL, "stroke-width": 1.6 }, h);
          c.text(b[1] + b[2] / 2, 518, b[0], { fill: b[3], "font-size": F(15), "text-anchor": "middle" }, h);
          if (i) c.text(b[1] - 16, 519, "→", { fill: DIM, "font-size": 20, "text-anchor": "middle" }, h);
        });
        c.caption("Real values from one recorded walk");
      },
      update: function (c, p) { showParts(c, p); },
      tick: function (c, t, p) {
        var i = Math.floor(clock(t * 0.5, 40, 250)), q = this.man(c, t), P = q.P, m = W.M[i], V = view(camera(c, P, q.O));
        c.data.man.draw(P, V, 205); c.data.man.g.setAttribute("opacity", c.over ? 0 : 1); c.data.kneeAt = V(P[6]); c.data.shank.setAttribute("d", M([V(P[6]), V(P[7])]));
        c.data.ax.forEach(function (n, k) { n.setAttribute("d", M([V(P[6]), V([0, 1, 2].map(function (r) { return P[6][r] + 0.2 * m[r * 4 + k]; }))])); });
        if (c.data.last !== i) { c.data.last = i; for (var k = 0; k < 12; k++) c.data.n[k].textContent = (m[k] < 0 ? "−" : "") + Math.abs(m[k]).toFixed(2); }
      }
    },

    // ---------- 5.1.3.2 Gait metrics computed ----------
    metrics: {
      enter: function (c) {
        var X = c.data.X = function (f) { return 96 + f / (N - 1) * 660; }, Y = function (a) { return 292 - a / 80 * 190; };
        c.data.Y = Y; [0, 40, 80].forEach(function (a) { path(c, "M96," + Y(a) + " H756", EDGE, 1, c.room); c.text(86, Y(a) + 5, a + "°", { fill: DIM, "font-size": F(13), "text-anchor": "end" }); });
        function line(v) { return M(v.map(function (a, i) { return [X(i), Y(a)]; })); }
        var id = c.el("clipPath", { id: "met-clip" }, c.el("defs", {})); c.data.clip = c.el("rect", { x: 90, y: 60, width: 0, height: 250 }, id);
        var g = c.el("g", { "clip-path": "url(#met-clip)" }); path(c, line(W.shank), YELLOW, 2.4, g); path(c, line(W.knee), RED, 2.8, g);
        c.text(96, 82, "knee bend", { fill: RED, "font-size": F(16) }); c.text(96 + F(92), 82, "shank tilt", { fill: YELLOW, "font-size": F(16) });
        c.data.pens = [[W.shank, YELLOW], [W.knee, RED]].map(function (q) { return [q[0], c.el("circle", { r: 6, fill: q[1], stroke: INK, "stroke-width": 2 })]; });
        var a = part(c, 0.4);
        W.peaks.forEach(function (f, i) { c.el("circle", { cx: X(f), cy: Y(W.pv[i]), r: 6, fill: RED, stroke: INK, "stroke-width": 2 }, a); note(c, X(f), Y(W.pv[i]) - 13, Math.round(W.pv[i]) + "°", RED, a, "middle", 14); });
        W.spk.forEach(function (q) { c.el("circle", { cx: X(q[0]), cy: Y(q[1]), r: 5, fill: YELLOW, stroke: INK, "stroke-width": 2 }, a); });
        c.text(756, 292 + F(20), "time: 7.5 seconds, one walk", { fill: DIM, "font-size": F(13), "text-anchor": "end" });
        // the walker, frozen at each knee peak, standing where they were
        var b = part(c, 0.6), V = view({ yaw: -Math.PI / 2, pitch: 0.02, at: [1.2, 0.95, 0], x: 400, y: 510, s: 88 }); c.data.b = b;
        path(c, "M40,510 H760", WALL, 1.6, b);
        var hips = W.peaks.map(function (f) { var P = pose(W.j, f); body(c, FG, 2.4, b).draw(P, V, 88); c.el("circle", { cx: V(P[0])[0], cy: V(P[0])[1], r: 4, fill: GREEN }, b); return V(P[0])[0]; });
        for (var i = 1; i < hips.length; i++) {
          var ok = W.keep[i - 1], col = ok ? GREEN : DIM;
          path(c, "M" + (hips[i - 1] + 3) + ",518 V525 H" + (hips[i] - 3) + " V518", col, 1.6, b, ok ? {} : { "stroke-dasharray": "4 4" });
          c.text((hips[i - 1] + hips[i]) / 2, 525 + F(18), ok ? W.st[i - 1].toFixed(2) + " m" : "dropped", { fill: col, "font-size": F(15), "text-anchor": "middle" }, b);
        }
        c.text(400, 594, "stride length: how far the hips travel from one knee peak to the next", { fill: DIM, "font-size": F(14), "text-anchor": "middle" }, b);
        c.data.from = [V(pose(W.j, W.peaks[2])[0]), [X(W.spk[2][0]), Y(W.spk[2][1])], [X(W.peaks[2]), Y(W.pv[2])]];
        c.caption("Real knee and shank angles, no added weight");
      },
      update: function (c, p) {
        showParts(c, p); var w = 6 + 660 * clamp(p / 0.38), f = clamp(p / 0.38) * (N - 1), i = Math.min(N - 2, Math.floor(f)); c.data.clip.setAttribute("width", p >= 0.38 ? 672 : w);
        c.data.pens.forEach(function (q) { set(q[1], { cx: c.data.X(f), cy: c.data.Y(mix(q[0][i], q[0][i + 1], f - i)), opacity: c.landing ? 0 : 1 - seg(p, 0.38, 0.41) }); });
      }
    },

    // ---------- 5.2 What the lab measured ----------
    lab: {
      K: [["ankle", "ankles", 145, -1], ["wrist", "wrists", 400, 0.28], ["vest", "vest", 655, 0.54]], Z: 338, S: 22,
      man: function (c, t) { return { P: stand("S1", "ankle", t), a: 1, w: 3.2, col: FG, O: this.O(145) }; },
      O: function (x) { return { yaw: -1.25, pitch: 0.06, at: [0, 0, 0], x: x, y: 232, s: 78 }; },
      enter: function (c) {
        var s = this; c.data.who = []; path(c, "M30,338 H770", WALL, 2, c.room);
        c.data.cols = this.K.map(function (q) {
          var g = q[3] < 0 ? c.el("g", {}) : part(c, q[3]); c.data.who.push([q[0], body(c, FG, 3.2, g), path(c, "", YELLOW, 8, g, { fill: YELLOW }), q[2]]);
          return ["stride", "shank", "knee"].map(function (m, i) {
            var x = q[2] - 74 + i * 74, v = LAB.mean[m][q[0]], col = [GREEN, YELLOW, RED][i]; bar(c, x - 20, 40, s.Z, s.S, v, col, q[3], g, true);
            c.text(x, 548, num(v, 1), { fill: col, "font-size": F(16), "font-weight": 600, "text-anchor": "middle" }, g);
            return LAB.each[m][q[0]].map(function (w, j) { return [c.el("circle", { cx: x, cy: s.Z - w * s.S, r: 6, fill: j ? PURPLE : BLUE, stroke: INK, "stroke-width": 2 }, g), x, s.Z - w * s.S]; });
          });
        });
        this.K.forEach(function (q) { c.text(q[2], 552 + F(26), q[1], { "font-size": F(16), "text-anchor": "middle" }); });
        [["stride", GREEN, 245], ["shank tilt", YELLOW, 400], ["knee bend", RED, 575]].forEach(function (q) { c.text(q[2], 42 + F(6), q[0], { fill: q[1], "font-size": F(15), "font-weight": 600, "text-anchor": "middle" }); });
        c.caption("Measured change in %. Dots: blue is the taller subject, purple the shorter");
      },
      update: function (c, p) { showParts(c, p); },
      tick: function (c, t, p) {
        var s = this; bars(c, p); c.data.who.forEach(function (w, i) { var P = stand("S1", w[0], t), V = view(i ? s.O(w[3]) : camera(c, P, s.O(w[3]))); w[1].draw(P, V, 78); w[2].setAttribute("d", loads(P, V)[w[0]]); });
        c.data.cols.forEach(function (q) { q.forEach(function (d) { d.forEach(function (n) { n[0].setAttribute("opacity", c.away ? 0 : c.grow); }); }); });
      }
    },

    // ---------- 6.1.1 and 6.2 Stride: the model against each person ----------
    compare: {
      X: function (v) { return 190 - v * 50; },
      enter: function (c) {
        var X = this.X; c.data.lab = [];
        [0, -2, -4, -6, -8].forEach(function (v) { var z = path(c, "M" + X(v) + ",116 V500", v ? EDGE : WALL, v ? 1 : 2, c.room); if (!v) c.data.base = z; c.text(X(v), 500 + F(17), num(v, 0) + "%", { fill: DIM, "font-size": F(13), "text-anchor": "middle" }); });
        [[1, "shorter, lighter subject", PURPLE, 100, 0.1], [0, "taller subject", BLUE, 310, 0.45]].forEach(function (s) {
          c.text(40, s[3], s[1], { fill: s[2], "font-size": F(17), "font-weight": 600 }); var g = part(c, s[4]);
          ["ankle", "vest", "wrist"].forEach(function (k, i) {
            var y = s[3] + 48 + i * 48, a = PRED.stride[k][s[0]], b = LAB.each.stride[k][s[0]], e = Math.abs(b.toFixed(2) - a.toFixed(2)) / Math.abs(b.toFixed(2)) * 100; c.text(172, y + 5, { ankle: "ankles", vest: "vest", wrist: "wrists" }[k], { "font-size": F(15), "text-anchor": "end" });
            path(c, M([[X(a), y], [X(b), y]]), s[2], 3, g, { opacity: 0.5 }); c.el("circle", { cx: X(a), cy: y, r: 9, fill: INK, stroke: s[2], "stroke-width": 3 }, g);
            c.text(785, y + 5, a ? "off by " + (e < 100 ? e.toFixed(e < 25 ? 1 : 0) : Math.round(e)) + "%" : "not predicted", { fill: a && e < 25 ? GREEN : a ? RED : DIM, "font-size": F(14), "text-anchor": "end" }, g);
            c.data.lab.push([c.el("circle", { cx: X(b), cy: y, r: 9, fill: s[2] }), X(b), y, k, s[0]]);
          });
        });
        c.text(400, 532 + F(24), "open circle: model, filled circle: lab", { fill: DIM, "font-size": F(14), "text-anchor": "middle" }); c.caption("Change in stride length, model against lab.");
      },
      update: function (c, p) { showParts(c, p); c.data.lab.forEach(function (n) { n[0].setAttribute("opacity", c.landing ? 0 : 1); }); }
    },

    // ---------- 6.1.2 Joint angles: the model against the lab ----------
    joints: {
      enter: function (c) {
        [[50, "shank tilt", "shank", YELLOW, -1], [430, "knee bend", "knee", RED, 0.4]].forEach(function (q) {
          var g = q[4] < 0 ? null : part(c, q[4]); c.text(q[0] + 160, 76, q[1], { fill: q[3], "font-size": F(18), "font-weight": 600, "text-anchor": "middle" }, g); var z = path(c, "M" + q[0] + ",250 h320", WALL, 2, g || c.room); if (!g) c.data.base = z;
          ["ankle", "vest", "wrist"].forEach(function (k, i) {
            var x = q[0] + 55 + i * 107, a = (PRED.leg[k][0] + PRED.leg[k][1]) / 2; bar(c, x - 47, 44, 250, 44, a, q[3], q[4], g, false, true); bar(c, x + 2, 44, 250, 44, LAB.mean[q[2]][k], q[3], q[4], g);
            c.text(x, 500 + F(20), { ankle: "ankles", vest: "vest", wrist: "wrists" }[k], { "font-size": F(15), "text-anchor": "middle" }, g);
          });
        });
        c.text(400, 532 + F(24), "outline: model, filled: lab. Both are averages of the two people", { fill: DIM, "font-size": F(13), "text-anchor": "middle" }); c.caption("Change in peak joint angle, in %");
      },
      update: function (c, p) { showParts(c, p); }, tick: function (c, t, p) { bars(c, p); }
    },

    // ---------- 6.1.1 The missing variable: leg length ----------
    leglength: {
      R: 1.136, // hip to knee to ankle, taller over shorter, averaged over our tracked joints
      O: function (x) { return { yaw: -1.25, pitch: 0.06, at: [0, 0, 0], x: x, y: 440, s: 180 }; },
      man: function (c, t) { return { P: stand("S1", "ankle", t), a: 1, w: 5, col: FG, O: this.O(125) }; },
      enter: function (c) {
        var s = this; c.data.base = path(c, "M30,440 H770", WALL, 2, c.room);
        c.data.who = [["S1", 125, BLUE, 156, 1.29, "taller subject"], ["S2", 505, PURPLE, 156 / this.R, 1, "shorter subject"]].map(function (q) {
          var o = { k: q[0], x: q[1], man: body(c, FG, 5), leg: path(c, "", q[2], 8), w: path(c, "", YELLOW, 15) }, g = part(c, 0.24), x = q[1] + 88; c.text(q[1] + 40, 440 + F(22), q[5], { fill: q[2], "font-size": F(15), "text-anchor": "middle" });
          c.el("rect", { x: x, y: 440 - q[3], width: q[3], height: q[3], fill: q[2], "fill-opacity": 0.22, stroke: q[2], "stroke-width": 2.5 }, g); c.text(x + q[3] / 2, 440 - q[3] / 2 + 4, q[4] === 1 ? "1×" : "1.29×", { "font-size": F(24), "font-weight": 600, "text-anchor": "middle" }, g);
          c.text(x + q[3] / 2, 440 - q[3] / 2 + 4 + F(20), "leg²", { fill: DIM, "font-size": F(14), "text-anchor": "middle" }, g); return o;
        });
        var g = part(c, 0.6), X = function (v) { return 90 - v * 74; }; path(c, "M90,534 H760", WALL, 2, g); path(c, M([[X(-2.47), 534], [X(-3.19), 534]]), GREEN, 5, g);
        c.el("circle", { cx: X(-2.47), cy: 534, r: 9, fill: INK, stroke: BLUE, "stroke-width": 3 }, g); c.el("circle", { cx: X(-3.19), cy: 534, r: 9, fill: GREEN }, g); c.el("circle", { cx: X(-8.33), cy: 534, r: 9, fill: BLUE }, g);
        c.text(X(-2.47) - 14, 534 - F(12), "model −2.5%", { fill: BLUE, "font-size": F(14), "text-anchor": "middle" }, g); c.text(X(-3.19), 540 + F(20), "with leg length −3.2%", { fill: GREEN, "font-size": F(14), "text-anchor": "middle" }, g); c.text(X(-8.33) + 50, 534 - F(12), "lab −8.3%", { fill: BLUE, "font-size": F(14), "text-anchor": "end" }, g);
        c.caption("Same 12.5 lb on the ankles. Square areas compare leg length squared");
      },
      update: function (c, p) { showParts(c, p); },
      tick: function (c, t) {
        var s = this; c.data.who.forEach(function (o, i) {
          var P = stand(o.k, "ankle", t), V = view(i ? s.O(o.x) : camera(c, P, s.O(o.x))); o.man.draw(P, V, 180); o.man.g.setAttribute("opacity", c.over && !i ? 0 : 1);
          o.leg.setAttribute("d", M([5, 6, 7].map(function (k) { return V(P[k]); }))); o.w.setAttribute("d", loads(P, V).ankle);
        });
      }
    },

    // ---------- 6.3 and 7.3 Limits and what's next ----------
    next: {
      HT: [1.04, 0.92, 1.0, 1.08, 0.88, 0.97, 1.05, 0.9, 1.02, 0.94],
      O: function (i, t) { return side(t, 58 + i * 76, 285, 118 * this.HT[i]); },
      man: function (c, t) { return { P: model(t * 0.8, BASE), a: 1, w: 3.2, col: BLUE, O: this.O(3, t * 0.8) }; },
      enter: function (c) {
        var s = this; path(c, "M20,285 H780", WALL, 2, c.room); c.data.f = this.HT.map(function (h, i) { return body(c, i === 3 ? BLUE : i === 4 ? PURPLE : DIM, 3.2); });
        c.text(395, 340, "what held us back", { fill: DIM, "font-size": F(14), "text-anchor": "end" }); c.text(435, 340, "what comes next", { fill: DIM, "font-size": F(14) });
        [["only two people", "5 to 10, of all sizes", 0.08], ["no leg length in the model", "add a leg length² term", 0.3], ["no wrist effect on stride", "add a small wrist term", 0.5], ["speed wasn't controlled", "walk on a treadmill", 0.7]].forEach(function (q, i) {
          var y = 392 + i * 54, g = part(c, q[2]); c.text(395, y, q[0], { "font-size": F(16), "text-anchor": "end" }, g); c.text(415, y, "→", { fill: DIM, "font-size": 18, "text-anchor": "middle" }, g); c.text(435, y, q[1], { fill: GREEN, "font-size": F(16) }, g);
        });
        c.caption("Two people measured. The gray ones are who we'd still like to test");
      },
      update: function (c, p) { showParts(c, p); },
      tick: function (c, t, p) {
        var s = this; c.data.f.forEach(function (b, i) { var tt = t * 0.8 + (i === 3 ? 0 : i * 0.37), P = model(tt, BASE), own = s.O(i, tt); b.draw(P, view(i === 3 ? camera(c, P, own) : own), 118 * s.HT[i]); b.g.setAttribute("opacity", i === 3 ? (c.over ? 0 : 1) : i === 4 ? 1 : 0.75 * ease(seg(p, 0.06 + i * 0.012, 0.12 + i * 0.012))); });
      }
    }
  };

  // ---------- Hand-offs that need more than the shared walker ----------
  function to(a, b, k) { return [mix(a[0], b[0], k), mix(a[1], b[1], k)]; }
  function fly(n, a, b, k, r, col, o) { var q = to(a, b, k); set(n, { cx: q[0].toFixed(1), cy: q[1].toFixed(1), r: r, fill: col, opacity: o === undefined ? 1 : o }); }
  function tip(A, B, h, T, a, b) { // the old scene's ground line swings into place as the new scene's zero line
    var k = ease(seg(h, 0.15, 0.8)); [A, B].forEach(function (c) { if (c.data.base) c.data.base.setAttribute("opacity", 0); });
    set(T.ln, { d: M([to(a[0], b[0], k), to(a[1], b[1], k)]), stroke: WALL, "stroke-width": 2, opacity: 1 });
  }
  var HAND = {
    // the planted leg straightens into the pendulum's stiff leg, and the hips become its mass
    pendulum: function (A, B, h, m, T) {
      var k = ease(seg(h, 0.1, 0.85)), P = A.data.at, q = B.data.now, mid = to(q.mass, q.foot, 0.5); A.data.leg.setAttribute("opacity", 0);
      set(T.ln, { d: M([to(P[5], q.mass, k), to(P[6], mid, k), to(P[7], q.foot, k)]), stroke: hexMix(RED, FG, k), "stroke-width": mix(8, 7, k), opacity: 1 }); fly(T.dot[0], P[5], q.mass, k, 15 * ease(seg(h, 0.05, 0.4)), YELLOW);
    },
    // the stiff leg turns into a spring
    unused: function (A, B, h, m, T) {
      var k = ease(seg(h, 0.1, 0.85)), a = A.data.now, S = B.data.sp; [A.data.leg, A.data.mass].forEach(function (n) { n.setAttribute("opacity", 0); });
      set(T.ln, { d: M(S.map(function (s, i) { return to(to(a.mass, a.foot, i / (S.length - 1)), s, k); })), stroke: FG, "stroke-width": mix(7, 3.5, k), opacity: 1 }); fly(T.dot[0], a.mass, B.data.mAt, k, mix(15, 13, k), YELLOW);
    },
    // hip, knee and ankle leave the leg and ride their own curves
    curves: function (A, B, h, m, T) { var k = ease(seg(h, 0.15, 0.85)); A.data.at.forEach(function (a, i) { fly(T.dot[i], a, B.data.at[i], k, 7, hexMix(FG, [YELLOW, RED, GREEN][i], k)); }); },
    predict: function (A, B, h, m, T) { tip(A, B, h, T, [[50, 560], [410, 560]], [[60, 150], [370, 150]]); },
    // the three measurements become the three columns of the results
    lab: function (A, B, h, m, T) { var k = ease(seg(h, 0.12, 0.78)); A.data.from.forEach(function (a, i) { fly(T.dot[i], a, [71 + i * 74, 338], k, 6, [GREEN, YELLOW, RED][i], Math.min(seg(h, 0, 0.12), 1 - seg(h, 0.85, 1))); }); },
    // every person's stride dot flies to its row, next to what the model said
    compare: function (A, B, h, m, T) {
      B.data.lab.forEach(function (q, i) {
        var a = A.data.cols[["ankle", "wrist", "vest"].indexOf(q[3])][0][q[4]]; a[0].setAttribute("opacity", 0);
        fly(T.dot[i], [a[1], a[2]], [q[1], q[2]], ease(seg(h, 0.08 + i * 0.03, 0.72 + i * 0.03)), mix(6, 9, ease(h)), q[4] ? PURPLE : BLUE);
      });
    },
    joints: function (A, B, h, m, T) { tip(A, B, h, T, [[190, 116], [190, 500]], [[50, 250], [370, 250]]); },
    leglength: function (A, B, h, m, T) { tip(A, B, h, T, [[50, 250], [370, 250]], [[30, 440], [770, 440]]); },
    // 3 to 4: the walker breaks into its 17 joints, and every camera view gets its own copy of them
    tracking: function (A, B, h, m, T) {
      B.landing = h < 1; var d = "";
      B.data.pan.forEach(function (q, i) { for (var j = 0; j < 17; j++) { var k = ease(seg(h, 0.3 + i * 0.08, 0.72 + i * 0.08)), a = m.at[j], b = q.at[j]; d += dot([mix(a[0], b[0], k), mix(a[1], b[1], k)]); } });
      T.dots.setAttribute("d", d); T.dots.setAttribute("opacity", mix(m.a, 1, seg(h, 0.4, 0.7)) * seg(h, 0.1, 0.25)); m.a *= 1 - seg(h, 0.2, 0.45);
    },
    // 4 to 5: the knee they all pointed at becomes the origin of the shank's grid
    matrix: function (A, B, h, m, T) { set(T.dot[0], { cx: m.at[6][0], cy: m.at[6][1], r: 6, fill: YELLOW, opacity: m.a * (1 - seg(h, 0.75, 1)) }); },
    // 5 to 6: nine direction numbers collapse into one point, the pen of the shank curve; the knee becomes the other pen
    metrics: function (A, B, h, m, T) {
      B.landing = h < 1; var k = ease(seg(h, 0.15, 0.75)), end = B.data.pens.map(function (q) { return [B.data.X(0), B.data.Y(q[0][0])]; }), a = 1 - seg(h, 0.55, 0.75);
      T.num.forEach(function (n, i) {
        var o = A.data.n[Math.floor(i / 3) * 4 + i % 3], x = +o.getAttribute("x"), y = +o.getAttribute("y"), kk = ease(seg(h, 0.12 + i * 0.015, 0.68 + i * 0.015));
        n.textContent = o.textContent; o.style.opacity = 0;
        set(n, { x: mix(x, end[0][0], kk).toFixed(1), y: mix(y, end[0][1], kk).toFixed(1), fill: o.getAttribute("fill"), "font-size": (F(17) * mix(1, 0.35, kk)).toFixed(1), opacity: a });
      });
      set(T.dot[0], { cx: end[0][0], cy: end[0][1], r: 6, fill: YELLOW, opacity: seg(h, 0.55, 0.72) });
      var q = A.data.kneeAt; set(T.dot[1], { cx: mix(q[0], end[1][0], k), cy: mix(q[1], end[1][1], k), r: mix(8, 6, k), fill: RED, opacity: seg(h, 0.02, 0.15) });
    }
  };

  // ---------- The player: which scenes are on, how far along, and the camera between them ----------
  var NS = "http://www.w3.org/2000/svg", stage = document.querySelector(".stage"), steps = [].slice.call(document.querySelectorAll(".step")), names = steps.map(function (n) { return n.dataset.scene; });
  function el(tag, attrs, parent) { var n = document.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); parent.appendChild(n); return n; }
  var svg = el("svg", { viewBox: "0 0 800 600", "class": "svg-layer" }, stage), under = el("g", {}, svg), over = el("g", {}, svg), T = null, live = {}, kept = {};
  var cap = document.createElement("div"); cap.className = "stage-caption show"; stage.appendChild(cap);

  function build(i) {
    var c = { stage: stage, data: {}, html: [], shots: [], cap: "", cap0: "", capO: 1, svg: svg, fr: 0 };
    c.all = el("g", {}, under); c.room = el("g", {}, c.all); c.front = el("g", {}, c.all);
    c.el = function (tag, attrs, parent) { return el(tag, attrs, parent || c.front); };
    c.text = function (x, y, str, attrs, parent) { var a = { x: x, y: y, fill: FG, "font-size": 18 }; for (var k in attrs) a[k] = attrs[k]; var n = c.el("text", a, parent); n.textContent = str; return n; };
    c.caption = function (str) { c.cap = c.cap0 = str; };
    c.sc = SCENES[names[i]]; c.sc.enter(c);
    if (c.play && kept[i]) { var q = c.play, w = kept[i]; ["on", "done", "p0", "debt", "clock", "mode", "shown", "off", "y", "t"].forEach(function (k) { q[k] = w[k]; }); q.idle = 0; q.n.currentTime = w.n.currentTime; } // rebuilt by a resize: carry on
    return c;
  }
  function drop(i) { live[i].all.remove(); live[i].html.forEach(function (n) { n.remove(); }); live[i].shots.forEach(function (q) { if (q.v) q.n.pause(); q.b.remove(); }); delete live[i]; }
  function overlay() { // drawn over both scenes: the walker and whatever flies between them
    over.textContent = ""; if (T) T.man.g.remove(); var c = { el: function (t, a, g) { return el(t, a, g || over); } };
    T = { ln: path(c, "", FG, 5), man: body(c, FG, 4), dots: path(c, "", FG, 5), dot: [0, 1, 2, 3, 4, 5].map(function () { return c.el("circle", { opacity: 0 }); }), num: [] };
    for (var i = 0; i < 9; i++) T.num.push(c.el("text", { "text-anchor": "end", "class": "mono", opacity: 0 }));
  }
  function hexMix(a, b, k) { return "rgb(" + [1, 3, 5].map(function (i) { return Math.round(mix(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), k)); }).join(",") + ")"; }

  // Scroll ranges. A step's scene plays while its text sits still (y0 to y1); the hand-off fills the gap before that.
  var marks = [], width = 0;
  function measure() {
    var vh = innerHeight; marks = steps.map(function (s) {
      var b = s.querySelector(".box"), cs = getComputedStyle(b), ss = getComputedStyle(s), pt = parseFloat(ss.paddingTop) || 0, pb = parseFloat(ss.paddingBottom) || 0, bh = b.offsetHeight;
      var stuck = cs.top !== "auto" ? parseFloat(cs.top) : vh - (parseFloat(cs.bottom) || 0) - bh, y0 = s.getBoundingClientRect().top + scrollY + pt - stuck;
      return { y0: y0, y1: y0 + Math.max(40, s.offsetHeight - pt - pb - bh) };
    });
    marks.forEach(function (m, i) { m.s0 = i ? Math.max(marks[i - 1].y1, m.y0 - vh * 0.6) : -1e9; });
    var tall = Math.max.apply(null, steps.map(function (s) { return s.querySelector(".box").offsetHeight; })), low = parseFloat(getComputedStyle(steps[0].querySelector(".box")).bottom) || 0;
    room = phone.matches ? Math.max(180, Math.min(stage.clientHeight, vh - tall - low - (parseFloat(getComputedStyle(stage).top) || 0)) - 52) : 600; svg.style.height = phone.matches ? room + "px" : "";
    if (stage.clientWidth + room / 1e4 !== width) { width = stage.clientWidth + room / 1e4; for (var k in live) { kept[k] = live[k].play; drop(k); } overlay(); }
    svg.setAttribute("preserveAspectRatio", phone.matches ? "xMidYMin meet" : "xMidYMid meet"); var P = 0, H = stage.clientHeight, W = stage.clientWidth; // in a short window the drawing moves down, clear of the buttons above it
    if (!phone.matches) { for (; P < 80; P += 4) { var kk = Math.min(W / 800, (H - P) / 600); if (P + (H - P - 600 * kk) / 2 + 54 * kk >= 94) break; } svg.style.height = H - P + "px"; }
    svg.style.top = phone.matches ? "46px" : P + "px";
  }

  function frame(sy, t, past) { // past: how far the page has scrolled on while the scene waits for its clip
    var i = 0; marks.forEach(function (m, n) { if (sy >= m.s0) i = n; });
    var h = i ? clamp((sy - marks[i].s0) / (marks[i].y0 - marks[i].s0)) : 1, p = clamp((sy - marks[i].y0) / (marks[i].y1 - marks[i].y0));
    if (still()) h = 1;
    for (var k in live) if (+k !== i && !(h < 1 && +k === i - 1)) drop(k);
    var B = live[i] || (live[i] = build(i)), A = h < 1 ? live[i - 1] || (live[i - 1] = build(i - 1)) : null, m = null, land = B.sc.land || 1, e = ease(seg(h, 0, land));
    kept = {}; p = pace(B, p, t, marks[i]); if (A && A.play) { A.play.done = true; A.play.p0 = A.play.to - A.play.out; A.play.mode = undefined; }
    [A, B].forEach(function (c) { if (c) { c.over = null; c.landing = false; c.grow = c === A ? 1 - ease(seg(h, 0, 0.35)) : A ? ease(seg(h, 0.6, 1)) : 1; if (c.data.base) c.data.base.setAttribute("opacity", 1); if (++c.fr === 3) (c.data.soft || []).forEach(function (q) { var now = getComputedStyle(q[0]); void now.width; void now.opacity; q[0].style.transition = q[1]; }); } });
    if (A) {
      var a = A.sc.man && A.sc.man(A, t, 1), b = B.sc.man && B.sc.man(B, t, 0);
      if (a && b) { // one body, one camera, from the old view to the new one
        var x = hips(a.P, a.O), y = hips(b.P, b.O), O = { yaw: mix(x.yaw, y.yaw, e), pitch: mix(x.pitch, y.pitch, e), s: x.s * Math.pow(y.s / x.s, e), x: mix(x.x, y.x, e), y: mix(x.y, y.y, e), at: [0, 0, 0] };
        A.over = B.over = O;
        var P = a.P.map(function (q, j) { return [0, 1, 2].map(function (r) { return mix(q[r] - a.P[0][r], b.P[j][r] - b.P[0][r], e); }); }), V = view(O);
        m = { P: P, V: V, s: O.s, a: mix(a.a, b.a, e), at: P.map(V), w: mix(a.w, b.w, e), col: hexMix(a.col, b.col, e) };
      }
    }
    if (A) { if (A.sc.update) A.sc.update(A, 1); if (A.sc.tick) A.sc.tick(A, t, 1); }
    T.dots.setAttribute("opacity", 0); T.dot.concat(T.num, T.ln).forEach(function (n) { n.setAttribute("opacity", 0); });
    if (A && HAND[names[i]]) B.landing = true;
    if (B.sc.update) B.sc.update(B, p); if (B.sc.tick) B.sc.tick(B, t, p);
    if (A && HAND[names[i]]) HAND[names[i]](A, B, h, m, T);
    if (A) B.shots.forEach(function (q) { q.o *= land < 1 ? ease(seg(h, land - 0.1, 0.98)) : seg(h, 0.5, 1); });
    if (!A && B.data.n) B.data.n.forEach(function (n) { n.style.opacity = ""; });
    if (m) { T.man.draw(m.P, m.V, m.s); set(T.man.p, { stroke: m.col, "stroke-width": m.w }); set(T.man.h, { stroke: m.col, "stroke-width": m.w }); }
    var low = !!(m && (A.mid || B.mid)); if (T.low !== low) { T.low = low; if (low) svg.insertBefore(T.man.g, under); else over.insertBefore(T.man.g, T.ln.nextSibling); } // under a highlighted leg, over everything else
    T.man.g.setAttribute("opacity", m ? m.a.toFixed(3) : 0);
    // the old labels go first, then the rooms trade places under the walker, then the new labels arrive
    if (A) { A.room.setAttribute("opacity", 1 - seg(h, 0.25, 0.7)); fade(A, 1 - seg(h, 0, 0.3)); if (A.mid) A.mid.setAttribute("opacity", 1 - seg(h, 0.2, 0.6)); }
    B.room.setAttribute("opacity", A ? seg(h, 0.3, 0.8) : 1); fade(B, A ? seg(h, 0.68, 1) : 1); if (B.mid) B.mid.setAttribute("opacity", A ? seg(h, 0.68, 1) : 1);
    // phones: the text box rides up over the drawing, so it fades as it leaves
    steps.forEach(function (n, j) { var o = phone.matches && j === i - 1 ? 1 - seg(h, 0.02, 0.3) : phone.matches && j === i && past ? 1 - seg(past / innerHeight, 0.01, 0.18) : 1, b = n.querySelector(".box"); b.style.opacity = o === 1 ? "" : o; b.style.pointerEvents = o < 0.5 ? "none" : ""; });
    if (A) placeShots(A); placeShots(B);
    var c = A && h < 0.5 ? A : B; if (cap.textContent !== c.cap) cap.textContent = c.cap; cap.style.display = c.cap ? "" : "none"; cap.style.opacity = c.capO * (c === A ? 1 - seg(h, 0, 0.3) : A ? seg(h, 0.68, 1) : 1);
  }
  function fade(c, o) { c.front.setAttribute("opacity", o); if (c.hk !== undefined) o *= c.hk; c.html.forEach(function (n) { n.style.opacity = o; n.style.visibility = o < 0.02 ? "hidden" : ""; n.style.pointerEvents = o < 0.9 ? "none" : ""; }); }

  // Sizes are measured again only when something changes size, and nothing runs while the drawing is off screen.
  var stale = true, seen = true;
  if (window.ResizeObserver) { var ro = new ResizeObserver(function () { stale = true; }); [document.body, stage].concat(steps, steps.map(function (s) { return s.querySelector(".box"); })).forEach(function (n) { ro.observe(n); }); }
  if (window.IntersectionObserver) new IntersectionObserver(function (en) { seen = en[en.length - 1].isIntersecting; if (seen) stale = true; }).observe(stage);
  addEventListener("resize", function () { stale = true; });

  var sy = scrollY, last = 0, t0 = performance.now();
  function loop(now) {
    requestAnimationFrame(loop); if (window.GaitWalk.hold) return; if (!seen) { sy = scrollY; return; }
    if (stale || !window.ResizeObserver) { stale = false; measure(); } var y = scrollY, dt = Math.min(0.1, Math.max(0, now - last) / 1000), past = 0; last = now;
    for (var k in live) if (waiting(live[k]) && y > marks[k].y1 - 1 && y - sy < innerHeight * 2.5) { past = y - marks[k].y1 + 1; y = marks[k].y1 - 1; } // finish the clip before the next step
    if (Math.abs(y - sy) > innerHeight * 1.3 || still()) { // a jump from the step buttons: cut there with a short fade, don't race through every scene
      if (Math.abs(y - sy) > innerHeight * 1.3 && !still()) svg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: "ease-out" }); sy = y;
    } else sy += (y - sy) * (1 - Math.exp(-dt * 11));
    if (Math.abs(y - sy) < 0.3) sy = y;
    frame(sy, still() ? 2.2 : Math.max(0, now - t0) / 1000, past);
  }
  var rail = document.getElementById("walk-rail"), skipClips = function () { for (var k in live) if (live[k].play) live[k].play.done = live[k].play.skip = true; };
  if (rail) rail.addEventListener("click", skipClips); document.addEventListener("stepjump", skipClips); // a step button or a link to a step goes straight there
  measure(); requestAnimationFrame(loop);
  window.GaitWalk = { at: function (y) { sy = y; measure(); frame(y, 2.2); }, marks: function () { measure(); return marks; }, live: live }; // for checks
})();
