// Beam test walkthrough. The force curves are read from our Instron graphs, and the photos are our own.
// The beam is drawn to scale and follows the recorded movement of the load nose; how it folds is modeled on the photos.
(function () {
  var U = Walk.u, sg = U.seg, mix = U.mix, ease = U.ease, set = U.set, still = U.still;
  var BLUE = "#76c3ef", YELLOW = "#ecd77a", RED = "#ff7a9a", PLA = "#43cf86", WEB = "#23935a",
      DIM = "#aaa296", FG = "#efe9df", EDGE = "#3a352f", WALL = "#5a534a", INK = "#12110f", STEEL = "#8f8a83", STEEL2 = "#5f5a54";
  var IMG = "../../img/beam-test/", COL = [RED, YELLOW, BLUE]; // beams 1, 2, 3
  var S = window.Solid;
  function F(n) { return U.phone.matches ? Math.round(n * 1.4) : n; } // text sizes: larger on a phone
  function path(c, d, color, w, g, more) { var a = { d: d, fill: "none", stroke: color, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }; for (var k in more) a[k] = more[k]; return c.el("path", a, g); }
  function note(c, x, y, str, color, size, anchor, g) { return c.text(x, y, str, { fill: color || FG, "font-size": F(size || 16), "text-anchor": anchor || "middle", stroke: INK, "stroke-width": 5, "paint-order": "stroke", "stroke-linejoin": "round" }, g); }
  function part(c, at) { var g = c.soft(c.el("g", {}), "opacity .45s"); g.style.opacity = 0; (c.data.parts = c.data.parts || []).push([at, g]); return g; }
  function showParts(c, p) { (c.data.parts || []).forEach(function (q) { q[1].style.opacity = p >= q[0] ? 1 : 0; }); }
  function line(p, shut) { return "M" + p.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join("L") + (shut ? "Z" : ""); }
  // A closed shape as 141 evenly spaced points, so any shape can turn into any other.
  function loop(p) {
    var q = p.concat([p[0]]), L = [0], i, j = 0, o = []; for (i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    for (i = 0; i <= 140; i++) { var s = L[L.length - 1] * i / 140; while (j < q.length - 2 && L[j + 1] < s) j++; o.push(U.to(q[j], q[j + 1], L[j + 1] > L[j] ? (s - L[j]) / (L[j + 1] - L[j]) : 0)); }
    return o;
  }

  // ---------- The recorded force: millimeters of travel, then kilonewtons ----------
  var CURVE = [
    [0,0,0.5,.288,0.64,.343,0.82,.372,0.93,.375,1.15,.371,1.5,.375,1.72,.365,1.97,.369,2.11,.357,2.51,.377,2.69,.371,2.87,.376,3.04,.374,3.15,.377,3.3,.376,3.47,.380,3.72,.393,3.74,.389,3.77,.401,3.84,.396,4.14,.413,4.76,.501,5.1,.519,5.5,.534,5.92,.524,6.27,.508,6.49,.508,6.69,.499,6.83,.499,7.01,.495,7.74,.453,8.2,.440,8.99,.408,9.53,.395,10.06,.392,11.14,.395,11.86,.400,12,.400,12.03,.397,12.18,.395,12.75,.400,13.18,.398,14.36,.399,15.11,.404,15.8,.412,16.55,.426,16.69,.426,17.48,.449,17.98,.450,18.3,.454,18.95,.457,19.41,.464,20.2,.468,20.67,.468,20.7,.452,20.85,.442,20.88,.445,21.49,.454,21.7,.449,22.21,.447,22.24,.432,22.28,.434,22.35,.432,22.56,.443,23.03,.448,23.32,.443,23.71,.443,24.03,.440,24.53,.440,25.21,.436,25.68,.440,26.11,.435,26.5,.442,27.01,.446,27.72,.459,28.76,.470,30.05,.496,30.91,.507,31.41,.510,32.27,.510,32.99,.516,33.42,.515,33.67,.512,34.74,.489,35.49,.462,36.14,.446,36.21,.440,36.6,.433],
    [0,0,0.72,.109,0.79,.110,1.15,.165,1.72,.232,2.4,.290,2.94,.303,3.62,.276,3.83,.270,4.08,.268,4.26,.258,4.76,.268,4.94,.268,5.05,.263,5.16,.262,7.16,.266,7.66,.265,8.13,.261,9.6,.258,9.96,.256,11.5,.256,12.36,.260,13.75,.261,16.73,.268,18.05,.267,19.09,.258,21.13,.248,21.99,.240,23.89,.191,24.21,.185,24.53,.174,25.36,.155,26.33,.138,28.04,.119,30.52,.112,32.77,.102,34.63,.098,37.71,.086,41.62,.076,41.98,.073,42.16,.067,43.77,.067,45.81,.063],
    [0,0,0.72,.111,0.79,.112,1.15,.167,1.72,.235,2.47,.299,2.76,.314,2.9,.317,3.12,.313,3.55,.289,3.9,.279,4.05,.279,4.69,.288,5.3,.299,5.84,.303,6.73,.293,6.98,.287,8.02,.285,10.57,.268,11.89,.267,12.21,.265,14.04,.267,16.08,.261,17.19,.254,17.59,.248,19.27,.237,19.95,.225,20.88,.218,22.21,.203,23.6,.190,24.18,.181,24.53,.179,26.36,.157,27.4,.150,29.05,.144,30.66,.132,31.23,.134,32.2,.134,36.46,.113,43.45,.111,43.73,.106,43.91,.099,44.59,.101,47.1,.100,47.78,.095,48.14,.090,48.75,.087,50.97,.082,52.69,.081]
  ].map(function (a) { var o = []; for (var i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; });
  var END = CURVE.map(function (c) { return c[c.length - 1][0]; }), RATE = [5, 5, 15], PEAK = [0.53, 0.30, 0.32]; // mm, mm/min, kN from the report
  function force(n, D) { var c = CURVE[n]; for (var i = 1; i < c.length; i++) if (c[i][0] >= D) return mix(c[i - 1][1], c[i][1], (D - c[i - 1][0]) / (c[i][0] - c[i - 1][0] || 1)); return c[c.length - 1][1]; }
  function clock(min) { var s = Math.round(min * 60); return Math.floor(s / 60) + " min " + ("0" + s % 60).slice(-2) + " s"; }

  // ---------- The beam's cross-section, traced from our Fusion drawing (millimeters) ----------
  var SEC = [[-6.5, -8.5], [6.5, -8.5], [6.5, -6.55], [2.05, -5.35], [1.6, -5.05], [1.45, -4.6], [1.45, 4.6], [1.6, 5.05], [2.05, 5.35], [6.5, 6.55], [6.5, 8.5], [-6.5, 8.5], [-6.5, 6.55], [-2.05, 5.35], [-1.6, 5.05], [-1.45, 4.6], [-1.45, -4.6], [-1.6, -5.05], [-2.05, -5.35], [-6.5, -6.55]];
  function area(p) { var a = 0; p.forEach(function (q, i) { var r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; }); return Math.abs(a / 2); }
  function inertia(p) { var s = 0; p.forEach(function (q, i) { var r = p[(i + 1) % p.length]; s += (q[0] * r[1] - r[0] * q[1]) * (q[1] * q[1] + q[1] * r[1] + r[1] * r[1]); }); return Math.abs(s / 12); }
  var AREA = area(SEC), SIDE = Math.sqrt(AREA) / 2;
  var BAR = SEC.map(function (q) { var a = Math.abs(q[1]), y = a > 8 ? SIDE : a > 6 ? SIDE * 0.78 : a > 5.2 ? SIDE * 0.64 : a > 5 ? SIDE * 0.58 : SIDE * 0.5; return [q[0] < 0 ? -SIDE : SIDE, q[1] < 0 ? -y : y]; });
  function shape(k) { var p = BAR.map(function (q, i) { return U.to(q, SEC[i], k); }), s = Math.sqrt(AREA / area(p)); return p.map(function (q) { return [q[0] * s, q[1] * s]; }); } // always the same amount of plastic
  function inner(x) { x = Math.abs(x); return x <= 1.45 ? 0 : x < 1.6 ? mix(4.6, 5.05, (x - 1.45) / 0.15) : x < 2.05 ? mix(5.05, 5.35, (x - 1.6) / 0.45) : mix(5.35, 6.55, (x - 2.05) / 4.45); } // where the flange starts

  // ---------- The beam on its supports, seen from the side ----------
  var HALF = 82.5, TALL = 17, SPAN = [50, 130, 130], N = 44; // the supports' places follow the photos: about a third and four fifths of the beam's length
  function half(th, w, crush) {
    var ds = HALF / N, x = 0, y = 0, b = [], t = [], f, i;
    for (i = 0; i <= N; i++) {
      var s = i * ds, h = TALL - crush * Math.exp(-(s * s) / 81); f = th * Math.tanh(s / w);
      b.push([x, y, f]); t.push([Math.max(x - Math.sin(f) * h, Math.min(s, 6.9)), y + Math.cos(f) * h, h]);
      f = th * Math.tanh((s + ds / 2) / w); x += Math.cos(f) * ds; y += Math.sin(f) * ds;
    }
    return { b: b, t: t };
  }
  function pose(D, span, crush, w) { // finds the fold that leaves the beam resting on both supports
    var a = span / 2, sag = Math.max(0, D - crush), lo = 0, hi = 1.25, q, i, j;
    for (i = 0; i < 18; i++) {
      var th = (lo + hi) / 2; q = half(th, w, crush); j = 1; while (j < N && q.b[j][0] < a) j++;
      var u = (a - q.b[j - 1][0]) / (q.b[j][0] - q.b[j - 1][0]), y = mix(q.b[j - 1][1], q.b[j][1], u), f = mix(q.b[j - 1][2], q.b[j][2], u);
      if (y > sag + 6 * (1 / Math.cos(f) - 1)) hi = th; else lo = th;
    }
    q.sag = sag; return q;
  }
  function squash(n, D) { return n ? (D < 2.9 ? 0.1 * D : 0.29 + 10.7 * (1 - Math.exp((2.9 - D) / 16))) : Math.min(0.75 * D, 12 * (1 - Math.exp(-D / 8))); }
  function width(n, D) { return n ? mix(36, 8, ease(sg(D, 2.9, 12))) : mix(16, 9, sg(D, 1, 12)); }

  function rig(c, o) { // o: cx, y (top of the supports), k (drawing units per millimeter), top (how high the machine's arm goes)
    var g = o.g || c.el("g", {}), k = o.k, r = { g: g };
    r.base = c.el("rect", { x: o.cx - 95 * k, y: o.y + 30 * k, width: 190 * k, height: 7 * k, rx: 3, fill: STEEL2 }, g);
    r.sup = [-1, 1].map(function () { return c.el("path", { fill: STEEL }, g); });
    r.body = c.el("path", { fill: o.bare ? "none" : PLA }, g); r.web = c.el("path", { fill: o.bare ? "none" : WEB }, g);
    r.rod = c.el("rect", { fill: STEEL2, x: o.cx - 4.2 * k, width: 8.4 * k }, g); r.nose = c.el("path", { fill: STEEL }, g);
    function X(x) { return o.cx + x * k; }
    r.supLoop = function (i) { var x = (i ? 1 : -1) * r.span / 2, p = [[-6, -30], [6, -30], [6, -6]]; for (var a = 30; a < 180; a += 30) p.push([6 * Math.cos(a * Math.PI / 180), -6 + 6 * Math.sin(a * Math.PI / 180)]); p.push([-6, -6]); return p.map(function (q) { return [X(x + q[0]), o.y - q[1] * k]; }); };
    r.noseLoop = function () { return [[-3.4, 1.4], [0, 0], [3.4, 1.4], [6, 6], [6.9, 11], [6.9, 38], [-6.9, 38], [-6.9, 11], [-6, 6]].map(function (q) { return [X(q[0]), o.y - (TALL - r.D + q[1]) * k]; }); };
    r.set = function (n, D, span, crush, w) {
      span = span || SPAN[n]; var id = [n, D.toFixed(3), span.toFixed(2)].join(); if (id === r.id) return; r.id = id; r.D = D; r.span = span;
      var q = pose(D, span, crush === undefined ? squash(n, D) : crush, w || width(n, D)); r.q = q;
      function P(s, x, y) { return [X(s * x), o.y - (y - q.sag) * k]; }
      function edge(u) { // u = 0 is the bottom face, 1 the inside of the bottom flange, 2 the inside of the top flange, 3 the top face
        function one(s, i) { var b = q.b[i], t = q.t[i], f = Math.min(2.7, t[2] * 0.3) / t[2], v = [0, f, 1 - f, 1][u]; return P(s, mix(b[0], t[0], v), mix(b[1], t[1], v)); }
        var l = [], i; for (i = N; i > 0; i--) l.push(one(-1, i)); for (i = 0; i <= N; i++) l.push(one(1, i)); return l;
      }
      r.edge = edge; r.out = edge(0).concat(edge(3).reverse()); r.body.setAttribute("d", line(r.out, 1)); r.web.setAttribute("d", line(edge(1).concat(edge(2).reverse()), 1));
      r.sup.forEach(function (e, i) { e.setAttribute("d", line(r.supLoop(i), 1)); }); r.nose.setAttribute("d", line(r.noseLoop(), 1));
      var y = o.y - (TALL - D + 38) * k; set(r.rod, { y: o.top, height: Math.max(0, y - o.top + 1) });
    };
    r.hide = function (T) { T.hide(r.body, r.web, r.nose, r.sup[0], r.sup[1]); };
    r.loops = function () { return [loop(r.out), loop(r.noseLoop()), loop(r.supLoop(0)), loop(r.supLoop(1))]; };
    return r;
  }

  // ---------- Force against travel ----------
  function chart(c, b, xm, ym, stepY) { // b: left, top, right, bottom
    var X = function (d) { return b[0] + d / xm * (b[2] - b[0]); }, Y = function (f) { return b[3] - f / ym * (b[3] - b[1]); }, o = { X: X, Y: Y }, v;
    for (v = stepY; v < ym + 1e-6; v += stepY) { path(c, "M" + b[0] + "," + Y(v) + " H" + b[2], EDGE, 1); c.text(b[0] - 9, Y(v) + 5, v.toFixed(1), { fill: DIM, "font-size": F(13), "text-anchor": "end" }); }
    path(c, "M" + b[0] + "," + b[1] + " V" + b[3] + " H" + b[2], WALL, 1.6);
    for (v = 0; v < xm; v += 10) c.text(X(v), b[3] + F(18), v, { fill: DIM, "font-size": F(13), "text-anchor": "middle" });
    c.text(b[2], b[3] + F(18) + F(16), "mm the nose has moved", { fill: DIM, "font-size": F(13), "text-anchor": "end" }); c.text(b[0] + 6, b[1] - 8, "force, kN", { fill: DIM, "font-size": F(13) });
    o.pts = function (n, D) { var p = CURVE[n].filter(function (q) { return q[0] < D; }); p.push([D, force(n, D)]); return p.map(function (q) { return [X(q[0]), Y(q[1])]; }); };
    o.draw = function (e, n, D) { e.setAttribute("d", line(o.pts(n, Math.max(0.01, D)))); };
    return o;
  }

  // ---------- Photos with the parts traced on them ----------
  function photo(c, file, w, h, x, y, k, alt, room) {
    var id = "ph-" + file.replace(/\W/g, ""), g = room || c.room; c.el("rect", { x: x, y: y, width: w * k, height: h * k, rx: 12 }, c.el("clipPath", { id: id }, g));
    c.el("image", { href: IMG + file, x: x, y: y, width: w * k, height: h * k, "clip-path": "url(#" + id + ")", role: "img", "aria-label": alt }, g);
    return { x: x, y: y, w: w * k, h: h * k, on: function (p) { return p.map(function (q) { return [x + q[0] * k, y + q[1] * k]; }); } };
  }
  function oval(cx, cy, rx, ry, turn) { var p = [], a = (turn || 0) * Math.PI / 180; for (var i = 0; i < 36; i++) { var t = i * Math.PI / 18 + Math.PI * 0.75, x = rx * Math.cos(t), y = ry * Math.sin(t); p.push([cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)]); } return p; }
  function traced(c, p, color, w, g) { path(c, line(p, 1), INK, w + 3, g); path(c, line(p, 1), color, w, g); }
  // Stops at each marked part in turn: its name, what it shows, and the rest of the photo dimmed.
  function tour(c, ph, stops) {
    var dims = c.el("g", {}), idle = c.data.idle = c.soft(c.el("g", {}), "opacity .4s"), all = [[ph.x, ph.y], [ph.x + ph.w, ph.y], [ph.x + ph.w, ph.y + ph.h], [ph.x, ph.y + ph.h]];
    stops.forEach(function (s) { s.on = s.at.map(ph.on); s.on.forEach(function (p) { traced(c, p, s.col, 2.4, idle); }); });
    var sets = stops.map(function (s) {
      var g = c.soft(c.el("g", {}), "opacity .4s"), dim = c.soft(c.el("path", { d: [all].concat(s.on).map(function (p) { return line(p, 1); }).join(""), "fill-rule": "evenodd", fill: "#0b0a09" }, dims), "opacity .4s"); g.style.opacity = dim.style.opacity = 0;
      s.on.forEach(function (p) { traced(c, p, s.col, 3.6, g); });
      var f1 = F(16), f2 = F(13.5), W = Math.max(s.name.length * f1 * 0.56, s.does.length * f2 * 0.5) + 24, H = f1 + f2 + 22, q = [].concat.apply([], s.on), xs = q.map(function (v) { return v[0]; }), ys = q.map(function (v) { return v[1]; });
      var x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys), x = Math.max(ph.x + 8, Math.min(ph.x + ph.w - 8 - W, (x0 + x1) / 2 - W / 2)), y = s.up || y1 + 10 + H > ph.y + ph.h ? y0 - 10 - H : y1 + 10;
      c.el("rect", { x: x, y: y, width: W, height: H, rx: 9, fill: INK, opacity: 0.94, stroke: s.col, "stroke-width": 1.2 }, g);
      c.text(x + W / 2, y + 8 + f1 * 0.85, s.name, { fill: s.col, "font-size": f1, "font-weight": 600, "text-anchor": "middle" }, g); c.text(x + W / 2, y + 14 + f1 + f2 * 0.8, s.does, { fill: FG, "font-size": f2, "text-anchor": "middle" }, g);
      return [g, dim];
    });
    c.data.tour = function (p) {
      var on = p < 0.06 || p > 0.95 ? -1 : Math.min(stops.length - 1, Math.floor((p - 0.06) / 0.89 * stops.length));
      sets.forEach(function (s, i) { s[0].style.opacity = on === i ? 1 : 0; s[1].style.opacity = on === i ? 0.6 : 0; }); idle.style.opacity = on < 0 ? 1 : 0.7;
    };
  }
  // What each photo shows, traced in its own pixels.
  var READY = { beam: [[91, 321], [438, 321], [440, 290], [433, 280], [94, 280], [90, 292]], nose: [[257, 284], [266, 290], [276, 284], [282, 264], [283, 172], [251, 172], [251, 262]], left: [[111, 438], [133.5, 438], [133, 341], [131.5, 333], [127.5, 328.5], [122, 327], [116, 329], [112, 334.5], [109.6, 350]], right: [[398.5, 441], [423, 441], [422.6, 352], [420.5, 338], [416, 332], [410, 330], [404, 332], [400, 338], [399, 346]] }; // supports: the front face only
  var SHORT = { beam: [[90, 262], [270, 462], [318, 515], [352, 543], [398, 558], [440, 548], [490, 512], [540, 462], [703, 268], [655, 217], [640, 216], [438, 438], [430, 490], [414, 521], [394, 533], [375, 516], [365, 490], [361, 438], [160, 208], [148, 206]], nose: [[375, 516], [394, 533], [414, 521], [430, 490], [438, 440], [440, 290], [366, 290], [361, 440], [365, 490]], left: [[226, 700], [298, 700], [298, 480], [285, 466], [262, 461], [240, 468], [232, 490]], right: [[500, 700], [560, 700], [558, 490], [548, 474], [530, 467], [510, 474], [504, 490]] };
  var FOLD = [[112, 152], [250, 285], [320, 338], [402, 378], [466, 352], [550, 286], [726, 130], [670, 73], [656, 75], [441, 255], [433, 290], [420, 326], [410, 345], [388, 345], [375, 326], [363, 290], [360, 255], [180, 97], [153, 97]];

  // ---------- A 3D printer and the four beams, in millimeters. The plate is 256 mm square, like our printer's ----------
  var ROW = [-66, -22, 22, 66], SPOOL = [70, 150, 360], LONG = 82.5, CUBE = [[-1, -1], [1, -1], [-1, 1], [1, 1]],
    WHOLE = S.fit(S.view({ spin: 32, tilt: -70, far: 1500, z: 175 }), [].concat.apply([[SPOOL[0], SPOOL[1], 412]], CUBE.map(function (q) { return [[q[0] * 163, q[1] * 163, -31], [q[0] * 163, q[1] * 163, 335]]; })), [90, 60, 710, 580]),
    CLOSE = S.fit(S.view({ spin: 32, tilt: -58, far: 1100, z: 14 }), [].concat.apply([], CUBE.map(function (q) { return [[q[0] * 158, q[1] * 158, 42], [q[0] * 158, q[1] * 158, 58]]; })), [20, 150, 780, 520]);
  var PR = (function () {
    var post = [], back = [], rail = [], head = [], hot = [], spool = [], plate = [], i, R = 158, H = 330, T = 5;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { S.box(q[0] * R - T, q[1] * R - T, -26, q[0] * R + T, q[1] * R + T, H, post); });
    [-26, H].forEach(function (z) { [-1, 1].forEach(function (q) { S.box(-R, q * R - T, z - T, R, q * R + T, z + T, post); S.box(q * R - T, -R, z - T, q * R + T, R, z + T, post); }); });
    S.box(-R, R - 1, -26, R, R + 1, H, back);
    S.box(-R + 5, -R, 38, -R + 13, R, 46, rail); S.box(R - 13, -R, 38, R - 5, R, 46, rail); // the two side rails, relative to the nozzle's tip
    S.box(-22, -16, 16, 22, 18, 64, head); S.moved(S.mul(S.move(0, -16, 42), S.turn("x", 90)), S.tube(15, 11, 0, 2.5, 28), head);
    S.box(-8, -7, 7, 8, 7, 16, hot); S.cone(1.2, 6, 0, 7, 20, hot);
    S.box(-128, -128, -4, 128, 128, 0, plate); S.box(-30, -140, -4, 30, -128, 0, plate);
    var turnX = S.mul(S.move(SPOOL[0], SPOOL[1], SPOOL[2]), S.turn("y", 90)); [-24, 21].forEach(function (z) { S.moved(turnX, S.tube(52, 14, z, z + 3, 44), spool); });
    var up = S.turn("x", 90), beam = S.moved(up, S.slab(SEC.map(function (q) { return [q[1], q[0] + 6.5]; }), -LONG, LONG)), prop = S.moved(up, S.slab([[-6.3, 0], [6.3, 0], [5.1, 4.4], [4.4, 5], [-4.4, 5], [-5.1, 4.4]], -LONG, LONG));
    return { post: S.mesh(post), back: S.mesh(back), rail: S.mesh(rail), bar: S.mesh(S.box(-R + 6, 18, 36, R - 6, 26, 48)), head: S.mesh(head), hot: S.mesh(hot), plate: S.mesh(plate), spool: S.mesh(spool), reel: S.mesh(S.moved(turnX, S.tube(44, 14, -21, 21, 44))), beam: S.mesh(beam), prop: S.mesh(prop), unit: S.mesh(S.box(0, 0, 0, 1, 1, 1)) };
  })();
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); }
  function printer(o) {
    var out = 1 - sg(o.dive, 0.05, 0.5), near = 1 - sg(o.zoom, 0.1, 0.75), I = S.move(0, 0, 0), it = [{ m: PR.plate, c: [0.3, 0.29, 0.31], a: 1 - sg(o.dive, 0.3, 0.75) }, { m: PR.post, c: [0.5, 0.5, 0.55], a: out * near }, { m: PR.back, c: [0.4, 0.45, 0.55], a: 0.12 * out * near }];
    it.push({ m: PR.spool, c: [0.62, 0.6, 0.58], a: out * near }, { m: PR.reel, c: rgb(PLA), a: out * near }, { m: PR.rail, t: S.move(0, 0, o.z), c: [0.66, 0.66, 0.7], a: out }, { m: PR.bar, t: S.move(0, o.y, o.z), c: [0.72, 0.72, 0.76], a: out }, { m: PR.head, t: S.move(o.x, o.y, o.z), c: [0.55, 0.57, 0.64], a: out }, { m: PR.hot, t: S.move(o.x, o.y, o.z), c: rgb(YELLOW), a: out, glow: 0.15 });
    if (o.h > 0) ROW.forEach(function (x, i) {
      var a = i === 1 ? 1 : 1 - sg(o.dive, 0.35, 0.8), T = S.move(x, 0, 0), e = inner(o.h - 6.5 - 0.1), z = o.h - 0.25;
      it.push({ m: PR.beam, t: T, c: rgb(PLA), a: a, top: o.h }, { m: PR.prop, t: T, c: [0.6, 0.57, 0.53], a: a, top: o.h });
      if (o.n < 65) (e ? [[-8.5, -e], [e, 8.5]] : [[-8.5, 8.5]]).forEach(function (q) { it.push({ m: PR.unit, t: [q[1] - q[0], 0, 0, x + q[0], 0, 2 * LONG, 0, -LONG, 0, 0, 0.25, z], c: rgb(PLA), a: a, glow: 0.12 }); });
      if (o.h < 5) it.push({ m: PR.unit, t: [2 * (e || 6) - 0.8, 0, 0, x - (e || 6) + 0.4, 0, 2 * LONG, 0, -LONG, 0, 0, 0.2, z], c: [0.66, 0.63, 0.58], a: a });
    });
    return it;
  }

  Walk.define({
    // ---------- 01 ----------
    design: {
      enter: function (c) {
        c.data.sec = path(c, "", PLA, 3, null, { fill: PLA, "fill-opacity": 0.2 });
        c.data.dims = part(c, 0.72); path(c, "M127,532 H413 M127,524 V540 M413,524 V540 M92,123 V497 M84,123 H100 M84,497 H100", DIM, 1.6, c.data.dims);
        note(c, 270, 562, "13 mm", FG, 16, "middle", c.data.dims); note(c, 84, 316, "17", FG, 16, "end", c.data.dims);
        c.text(520, 190, "stiffness, same plastic", { fill: DIM, "font-size": F(14) });
        [["square bar", 0], ["our I-beam", 1]].forEach(function (q, i) { var y = 235 + i * 100; c.text(520, y, q[0], { fill: i ? PLA : FG, "font-size": F(16) }); c.el("rect", { x: 520, y: y + 12, width: 50, height: 22, rx: 4, fill: i ? PLA : STEEL }); });
        c.data.bar = c.el("rect", { x: 520, y: 347, width: 50, height: 22, rx: 4, fill: PLA }); c.data.x = c.text(520, 402, "", { fill: PLA, "font-size": F(22), "font-weight": 600 });
        c.caption("Cross-section traced from our Fusion drawing. Ratio is for solid plastic");
      },
      update: function (c, p) {
        var q = shape(ease(sg(p, 0.08, 0.66))), r = inertia(q) / (AREA * AREA / 12); c.data.poly = q.map(function (v) { return [270 + v[0] * 22, 310 - v[1] * 22]; });
        c.data.sec.setAttribute("d", line(c.data.poly, 1)); c.data.bar.setAttribute("width", 50 * r); c.data.x.textContent = r.toFixed(1) + "× as stiff"; showParts(c, p);
      }
    },

    // ---------- 02 ----------
    print: {
      enter: function (c) {
        var K = 18, cx = 215, bed = 430, i, d = c.data, g0 = d.flat = c.el("g", { opacity: 0 }); d.lay = []; d.poly = SEC.map(function (q) { return [cx + q[1] * K, bed - (q[0] + 6.5) * K]; });
        // the end view, drawn to scale: 65 real layers
        c.el("rect", { x: 30, y: bed, width: 370, height: 12, rx: 3, fill: STEEL2 }, g0); d.ghost = path(c, line(d.poly, 1), PLA, 1.6, g0, { "stroke-opacity": 0.45 });
        for (i = 0; i < 65; i++) {
          var x = (i + 0.5) * 0.2 - 6.5, y = bed - (i + 0.5) * 0.2 * K, a = inner(x), g = c.el("g", {}, g0), w = 0.2 * K - 0.7;
          path(c, a ? "M" + (cx - 8.5 * K) + "," + y + " H" + (cx - a * K) + " M" + (cx + a * K) + "," + y + " H" + (cx + 8.5 * K) : "M" + (cx - 8.5 * K) + "," + y + " H" + (cx + 8.5 * K), PLA, w, g, { "stroke-linecap": "butt" });
          if (a && x < 0) path(c, "M" + (cx - a * K + 5) + "," + y + " H" + (cx + a * K - 5), DIM, w * 0.6, g, { "stroke-dasharray": "3 7", "stroke-linecap": "butt" });
          d.lay.push(g);
        }
        note(c, 215, 492, "65 layers, 0.2 mm each", PLA, 20, "middle", g0); note(c, 215, 524, "gray: support, snapped off after", DIM, 14, "middle", g0);
        d.ph = photo(c, "print-bed.jpg", 1100, 791, 440, 178, 0.305, "Our four green I-beams lying on their sides on the printer's build plate", g0); note(c, 608, 452, "our four, just printed", FG, 15, "middle", g0);
        // the printer: plastic runs from the spool, down the tube, to the nozzle
        d.tube = path(c, "", "#cfc8bd", 5, null, { "stroke-opacity": 0.35 }); d.wire = path(c, "", PLA, 1.8); d.hot = c.el("circle", { fill: YELLOW }); d.count = note(c, 400, 566, "", PLA, 20);
        d.tags = [["a spool of plastic (PLA)", 30, -26, "start"], ["the nozzle melts it", -66, 4, "end"], ["the build plate", 30, 44, "start"]].map(function (q) { var g = c.el("g", {}); return { g: g, l: path(c, "", DIM, 1.4, g), t: note(c, 0, 0, q[0], FG, 16, q[3], g), q: q }; });
        c.caption("Illustration. The beams are our own cross-section, to scale");
      },
      // p: 0 the whole printer, then the nozzle comes down, prints four beams, and the view moves in on one beam's end
      at: function (p, t) {
        var o = { n: Math.round(65 * sg(p, 0.27, 0.69)), down: ease(sg(p, 0.07, 0.25)), dive: ease(sg(p, 0.71, 0.85)), flat: sg(p, 0.83, 0.88) }, h = o.n * 0.2, run = o.n > 0 && o.n < 65, u = still() ? 0.35 : t * 0.62, b = Math.floor(u) % 4, w = u % 1, next = (b + 1) % 4, go = ease(sg(w, 0.86, 1));
        o.h = h; o.x = run ? mix(ROW[b], ROW[next], go) + (w < 0.43 ? -6.6 : 6.6) * (1 - go) * ease(Math.min(1, Math.abs(w - 0.43) * 20)) : ROW[0]; o.y = run ? 78 * Math.cos(Math.PI * 2 * Math.min(1, w / 0.86)) : 78; o.lift = o.n >= 65 ? 90 * ease(sg(p, 0.68, 0.74)) : 0; o.z = mix(214, 0.4, o.down) + h + o.lift; o.zoom = ease(sg(p, 0.27, 0.42));
        if (!run && o.n === 0) { o.x = mix(-70, ROW[0], o.down); o.y = mix(20, 78, o.down); } return o;
      },
      view: function (o) {
        var a = S.mix(WHOLE, CLOSE, o.zoom), k = o.dive; if (!k) return a; var v = S.mix(a, S.view({ cx: 215, cy: 430, k: 18, spin: 0, tilt: -90, far: 4000, x: ROW[1], y: -82.5, z: 0 }), k), m = 1 - Math.pow(1 - k, 4); v.k = a.k * Math.pow(18 / a.k, k); v.x = mix(a.x, ROW[1], m); v.y = mix(a.y, -82.5, m); v.z = mix(a.z, 0, m); return v;
      },
      update: function (c, p) { set(c.data.flat, { opacity: sg(p, 0.83, 0.88) }); },
      tick: function (c, t, p) {
        var d = c.data, o = this.at(p, t), v = d.v = this.view(o), it = printer(o), out = 1 - sg(o.dive, 0.05, 0.5); v.o = 1 - sg(p, 0.85, 0.9); S.show(c, v, it);
        var tip = S.spot(v, [o.x, o.y, o.z]), top = S.spot(v, [o.x, o.y + 8, o.z + 62]), sp = S.spot(v, [SPOOL[0], SPOOL[1] - 34, SPOOL[2]]), up = S.spot(v, [o.x * 0.6, o.y * 0.5 + 40, Math.max(o.z + 150, 400)]), w = "M" + sp[0] + "," + sp[1] + " Q" + up[0] + "," + up[1] + " " + top[0] + "," + top[1];
        set(d.tube, { d: w, opacity: out }); set(d.wire, { d: w, opacity: out }); set(d.hot, { cx: tip[0], cy: tip[1], r: 2.2 * v.k, opacity: o.n > 0 && o.n < 65 ? 0.75 : 0 });
        d.count.textContent = o.n ? o.n + " of 65 layers" : ""; d.count.setAttribute("opacity", out);
        var show = 1 - sg(p, 0.24, 0.29), to = [sp, tip, S.spot(v, [128, -90, 0])]; d.tags.forEach(function (g, i) { var a = to[i], q = g.q, x = a[0] + q[1], y = a[1] + q[2]; set(g.g, { opacity: show }); set(g.t, { x: x + (q[1] < 0 ? -6 : 6), y: y + 5 }); g.l.setAttribute("d", line([a, [x, y]])); });
      }
    },

    // ---------- 03 ----------
    bend: {
      enter: function (c) {
        var r = c.data.rig = rig(c, { cx: 400, y: 260, k: 3.4, top: 62, bare: true }); c.data.cells = [];
        for (var i = 0; i < 22 * 6; i++) c.data.cells.push(c.el("path", { stroke: "none" }, r.g)); r.g.appendChild(r.rod); r.g.appendChild(r.nose); c.data.rim = path(c, "", FG, 1.4, r.g);
        c.data.push = note(c, 452, 130, "push, F", YELLOW, 18, "start");
        var a = part(c, 0.22); note(c, 175, 176, "squeezed on top", BLUE, 17, "middle", a); var b = part(c, 0.36); note(c, 400, 352, "stretched underneath", RED, 17, "middle", b);
        c.data.m = c.el("path", { fill: YELLOW, "fill-opacity": 0.22, stroke: YELLOW, "stroke-width": 2.4 }); path(c, "M179,480 H621", WALL, 1.6);
        c.data.ml = note(c, 400, 508, "bending: biggest right under the push", YELLOW, 15); var d = part(c, 0.62); c.text(400, 556, "σ = M c / I,   M = F L / 4", { "font-size": F(21), "text-anchor": "middle", "class": "mono" }, d);
        c.caption("Illustration. The sag is exaggerated");
      },
      update: function (c, p) {
        var u = ease(sg(p, 0.02, 0.6)), r = c.data.rig, i, j; r.set(1, 0.4 + 11 * u, 130, 0, 44); var e0 = r.edge(0), e3 = r.edge(3);
        for (i = 0; i < 22; i++) for (j = 0; j < 6; j++) {
          var a = i * 4, b = a + 4, v0 = j / 6, v1 = (j + 1) / 6, x = Math.abs((e0[a][0] + e0[b][0]) / 2 - 400) / 3.4, s = Math.max(0, 1 - x / 65) * u, dep = (j + 0.5) / 3 - 1, m = Math.pow(Math.abs(dep) * s, 0.8);
          set(c.data.cells[i * 6 + j], { d: line([U.to(e0[a], e3[a], v0), U.to(e0[b], e3[b], v0), U.to(e0[b], e3[b], v1), U.to(e0[a], e3[a], v1)], 1), fill: U.hexMix("#2f4a3c", dep > 0 ? BLUE : RED, m) });
        }
        c.data.rim.setAttribute("d", line(r.out, 1)); c.data.m.setAttribute("d", "M179,480 L400," + (480 - 82 * u).toFixed(1) + " L621,480 Z"); showParts(c, p);
      }
    },

    // ---------- 04 ----------
    machine: {
      enter: function (c) {
        var ph = c.data.ph = photo(c, "setup.jpg", 524, 542, 146, 50, 0.97, "A green printed I-beam resting on two steel supports, with the machine's load nose above its middle");
        tour(c, ph, [
          { at: [READY.left, READY.right], col: YELLOW, name: "Two supports", does: "hold the beam up and let it bend" },
          { at: [READY.beam], col: PLA, name: "Our printed beam", does: "standing up, the way an I-beam works best" },
          { at: [READY.nose], col: BLUE, name: "The load nose", does: "pushes down while the machine records force" }]);
        c.caption("The Instron 68TM-30, ready for beams 2 and 3");
      },
      update: function (c, p) { c.data.tour(p); }
    },

    // ---------- 05 ----------
    short: {
      enter: function (c) {
        c.data.rig = rig(c, { cx: 400, y: 212, k: 2.5, top: 50 }); var q = c.data.ch = chart(c, [90, 352, 750, 540], 40, 0.6, 0.2); c.data.line = path(c, "", RED, 3.2); c.data.dot = c.el("circle", { r: 7, fill: RED });
        c.data.f = c.text(40, 108, "", { fill: RED, "font-size": F(24), "font-weight": 600 }); c.data.t = c.text(40, 108 + F(24), "", { fill: DIM, "font-size": F(14) });
        c.data.pk = part(c, 0.2); note(c, q.X(5.55) + 14, q.Y(0.545), "peak, 0.53 kN", RED, 15, "start", c.data.pk);
        c.caption("Beam 1. Real force data, with the beam drawn to match");
      },
      at: function (p) { return END[0] * sg(p, 0.04, 0.95); },
      update: function (c, p) {
        var D = this.at(p), q = c.data.ch, f = force(0, D); c.data.rig.set(0, D); q.draw(c.data.line, 0, D); set(c.data.dot, { cx: q.X(D), cy: q.Y(f) });
        c.data.f.textContent = f.toFixed(2) + " kN"; c.data.t.textContent = clock(D / 5); showParts(c, p);
      }
    },

    // ---------- 06 ----------
    crushed: {
      enter: function (c) {
        var ph = c.data.ph = photo(c, "failure.jpg", 828, 890, 154, 50, 0.595, "Beam 1 after the test, folded tightly around the load nose between two close supports");
        tour(c, ph, [
          { at: [oval(398, 508, 72, 58)], col: RED, name: "Squashed under the nose", does: "the top flange is pressed onto the bottom one" },
          { at: [SHORT.left, SHORT.right], col: YELLOW, name: "Supports close together", does: "very little beam was free to bend" , up: true },
          { at: [[[90, 262], [232, 420], [298, 362], [160, 208], [148, 206]], [[498, 372], [566, 432], [703, 268], [655, 217], [640, 216]]], col: BLUE, name: "Ends hanging out", does: "two thirds of the beam wasn't between the supports" }]);
        c.caption("Beam 1 after the test");
      },
      update: function (c, p) { c.data.tour(p); }
    },

    // ---------- 07 ----------
    span: {
      enter: function (c) {
        var self = this; c.data.rig = rig(c, { cx: 400, y: 214, k: 2.2, top: 96 }); c.data.k = 1; c.data.mine = false;
        var X = c.data.X = function (k) { return 110 + (k - 0.9) / 1.9 * 620; }, Y = c.data.Y = function (f) { return 545 - f / 1 * 180; }, d = "", e = "", i;
        for (i = 0; i <= 60; i++) { var k = 1 + 1.6 * i / 60; d += (i ? "L" : "M") + X(k).toFixed(1) + "," + Y(PEAK[1] * 2.6 / k).toFixed(1); e = "L" + X(k).toFixed(1) + "," + Y(PEAK[2] * 2.6 / k).toFixed(1) + e; }
        [0.5, 1].forEach(function (v) { path(c, "M110," + Y(v) + " H730", EDGE, 1); c.text(100, Y(v) + 5, v.toFixed(1), { fill: DIM, "font-size": F(13), "text-anchor": "end" }); }); path(c, "M110,365 V545 H730", WALL, 1.6);
        c.text(118, 357, "force to break it by bending, kN", { fill: DIM, "font-size": F(13) }); c.text(420, 545 + F(20), "distance between the supports", { fill: DIM, "font-size": F(13), "text-anchor": "middle" });
        c.el("path", { d: d + e + "Z", fill: BLUE, "fill-opacity": 0.3, stroke: BLUE, "stroke-width": 1.6 });
        c.data.dots = [[1, PEAK[0], RED], [2.6, PEAK[1], YELLOW], [2.6, PEAK[2], BLUE]].map(function (q) { return c.el("circle", { cx: X(q[0]), cy: Y(q[1]), r: 8, fill: q[2], stroke: INK, "stroke-width": 2 }); });
        note(c, X(1) + 16, Y(PEAK[0]) + 22, "beam 1 gave out here", RED, 14, "start"); note(c, X(2.6) + 6, Y(PEAK[2]) - 16, "beams 2 and 3", FG, 14, "end");
        c.data.hit = path(c, "", FG, 1.8, null, { "stroke-dasharray": "5 6" }); c.data.big = c.text(400, 327, "", { "font-size": F(18), "text-anchor": "middle", "font-weight": 600 });
        var b = document.createElement("div"); b.className = "controls scene-html"; b.innerHTML = '<label>support distance <b class="v">50 mm</b><input type="range" min="1" max="2.6" step="0.02" value="1" aria-label="Distance between the supports"></label>'; c.stage.appendChild(b); c.data.box = b;
        b.querySelector("input").addEventListener("input", function (ev) { c.data.mine = true; c.data.k = +ev.target.value; self.draw(c); }); c.caption("Blue band: our long-span results, scaled by M = F L / 4");
      },
      draw: function (c) {
        var k = c.data.k, X = c.data.X, Y = c.data.Y, lo = PEAK[1] * 2.6 / k, hi = PEAK[2] * 2.6 / k, a = lo.toFixed(1), z = hi.toFixed(1); c.data.rig.set(1, 0, 50 * k, 0, 40);
        c.data.hit.setAttribute("d", "M" + X(k).toFixed(1) + ",545 V" + Y(hi).toFixed(1)); c.data.big.textContent = "bending alone would take about " + (k > 1.9 ? ((lo + hi) / 2).toFixed(2) : a === z ? a : ((lo + hi) / 2).toFixed(1)) + " kN";
        c.data.box.querySelector(".v").textContent = Math.round(50 * k) + " mm"; c.data.box.querySelector("input").value = k;
      },
      update: function (c, p) { if (!c.data.mine) c.data.k = 1 + 1.6 * ease(sg(p, 0.3, 0.9)); this.draw(c); }
    },

    // ---------- 08 ----------
    long: {
      enter: function (c) {
        c.data.rig = [205, 595].map(function (x) { return rig(c, { cx: x, y: 160, k: 1.95, top: 62 }); }); var q = c.data.ch = chart(c, [90, 352, 750, 540], 55, 0.4, 0.1);
        c.data.line = [1, 2].map(function (n) { return path(c, "", COL[n], 3.2); }); c.data.dot = [1, 2].map(function (n) { return c.el("circle", { r: 7, fill: COL[n] }); });
        c.data.lab = [205, 595].map(function (x, i) { note(c, x, 272, "beam " + (i + 2) + ", " + RATE[i + 1] + " mm/min", COL[i + 1], 16); return c.text(x, 272 + F(21), "", { fill: FG, "font-size": F(15), "text-anchor": "middle" }); });
        c.data.t = c.text(400, 88, "", { fill: DIM, "font-size": F(16), "text-anchor": "middle" });
        note(c, q.X(2.9) + 12, q.Y(0.345), "peaks: 0.30 and 0.32 kN", FG, 15, "start", part(c, 0.12)); c.caption("Beams 2 and 3, on one clock. The force is our data");
      },
      at: function (p) { var t = END[1] / 5 * Math.pow(sg(p, 0.04, 0.95), 1.6); return [t, Math.min(END[1], 5 * t), Math.min(END[2], 15 * t)]; },
      update: function (c, p) {
        var a = this.at(p), q = c.data.ch; c.data.t.textContent = clock(a[0]);
        [1, 2].forEach(function (n, i) { var D = a[n], f = force(n, D); c.data.rig[i].set(n, D); q.draw(c.data.line[i], n, D); set(c.data.dot[i], { cx: q.X(D), cy: q.Y(f) }); c.data.lab[i].textContent = f.toFixed(2) + " kN" + (D >= END[n] ? ", stopped" : ""); });
        showParts(c, p);
      }
    },

    // ---------- 09 ----------
    drive: {
      enter: function (c) {
        var self = this, d = c.data; d.rig = rig(c, { cx: 400, y: 226, k: 2.3, top: 104 }); d.n = 2; d.u = 0; d.mine = false; var q = d.ch = chart(c, [90, 376, 750, 545], 55, 0.6, 0.2);
        d.faint = [0, 1, 2].map(function (n) { var e = path(c, "", COL[n], 2, null, { "stroke-opacity": 0.35 }); q.draw(e, n, END[n]); return e; }); d.line = path(c, "", FG, 3.6); d.dot = c.el("circle", { r: 8, stroke: INK, "stroke-width": 2 });
        d.f = c.text(40, 150, "", { "font-size": F(24), "font-weight": 600 }); d.t = c.text(40, 150 + F(22), "", { fill: DIM, "font-size": F(14) });
        var b = document.createElement("div"); b.className = "controls scene-html"; b.innerHTML = '<div class="seg" role="group" aria-label="Which beam">' + [0, 1, 2].map(function (n) { return '<button type="button" data-n="' + n + '" aria-pressed="' + (n === 2) + '">Beam ' + (n + 1) + "</button>"; }).join("") + '</div><label>nose moved <b class="v">0 mm</b><input type="range" min="0" max="1" step="0.002" value="0" aria-label="How far the load nose has moved"></label>';
        c.stage.appendChild(b); d.box = b; b.querySelector("input").addEventListener("input", function (e) { d.mine = true; d.u = +e.target.value; self.draw(c); });
        b.addEventListener("click", function (e) { var x = e.target.closest("button[data-n]"); if (!x) return; b.querySelectorAll("button").forEach(function (y) { y.setAttribute("aria-pressed", y === x); }); d.n = +x.dataset.n; self.draw(c); });
        c.caption("All three force curves, from our Instron data");
      },
      draw: function (c) {
        var d = c.data, n = d.n, D = END[n] * d.u, f = force(n, D), q = d.ch; d.rig.set(n, D); q.draw(d.line, n, D); d.line.setAttribute("stroke", COL[n]); set(d.dot, { cx: q.X(D), cy: q.Y(f), fill: COL[n] });
        d.f.textContent = f.toFixed(2) + " kN"; d.f.setAttribute("fill", COL[n]); d.t.textContent = clock(D / RATE[n]); d.box.querySelector(".v").textContent = D.toFixed(1) + " mm"; d.box.querySelector("input").value = d.u;
      },
      update: function (c, p) { if (!c.data.mine) c.data.u = sg(p, 0.1, 0.9); this.draw(c); }
    },

    // ---------- 10 ----------
    broke: {
      enter: function (c) {
        var ph = c.data.ph = photo(c, "fold.jpg", 840, 540, 30, 72, 0.88, "A beam from the long-span tests folded into a V under the load nose, with torn plastic beside the nose and white marks along its underside");
        tour(c, ph, [
          { at: [oval(400, 335, 78, 62)], col: YELLOW, name: "A hinge", does: "the bending all collected in one spot", up: true },
          { at: [oval(402, 366, 92, 22)], col: RED, name: "Cracks along the underside", does: "where the beam is stretched the most" },
          { at: [oval(348, 266, 34, 17, 50), oval(452, 270, 34, 17, -50)], col: BLUE, name: "Layers pulled apart", does: "strands torn loose on both sides of the nose", up: true }]);
        c.caption("A long-span beam after its test");
      },
      update: function (c, p) { c.data.tour(p); }
    },

    // ---------- 11 ----------
    next: {
      enter: function (c) {
        function sec(cx, up, col) {
          var K = 13.5, cy = 260, i, g = c.el("g", {}); for (i = 1; i < (up ? 34 : 26); i++) {
            var v = up ? -8.5 + i * 0.5 : -6.5 + i * 0.5, a = up ? null : inner(v), h = Math.abs(v), w = !up ? 0 : h > 6.55 ? 6.5 : h > 5.35 ? 2.05 + (h - 5.35) / 1.2 * 4.45 : h > 4.6 ? 1.45 + (h - 4.6) / 0.75 * 0.6 : 1.45;
            path(c, up ? "M" + (cx - w * K) + "," + (cy - v * K) + " H" + (cx + w * K) : a ? "M" + (cx + v * K) + "," + (cy - 8.5 * K) + " V" + (cy - a * K) + " M" + (cx + v * K) + "," + (cy + a * K) + " V" + (cy + 8.5 * K) : "M" + (cx + v * K) + "," + (cy - 8.5 * K) + " V" + (cy + 8.5 * K), col, 1.3, g, { "stroke-opacity": 0.6 });
          }
          var p = SEC.map(function (q) { return [cx + q[0] * K, cy - q[1] * K]; }); path(c, line(p, 1), col, 3, g); return p;
        }
        c.data.a = sec(210, false, PLA); c.data.b = sec(590, true, YELLOW);
        note(c, 210, 122, "what we printed", PLA, 18); note(c, 590, 122, "one to try", YELLOW, 18); c.text(210, 410, "layers side by side", { fill: DIM, "font-size": F(15), "text-anchor": "middle" }); c.text(590, 410, "layers stacked top to bottom", { fill: DIM, "font-size": F(15), "text-anchor": "middle" });
        [["denser infill", 0.2], ["thicker flanges and web", 0.4], ["PETG and ABS", 0.6]].forEach(function (q, i) { note(c, 400, 462 + i * 38, "+ " + q[0], FG, 18, "middle", part(c, q[1])); });
        c.caption("End views, with the layer lines drawn far apart to show their direction");
      },
      update: function (c, p) { showParts(c, p); }
    }
  });

  // ---------- Between steps: the same beam, nose and supports carry over ----------
  function four(T, a, b, h, from) { // beam, nose and two supports, from one picture to the next
    [PLA, BLUE, YELLOW, YELLOW].forEach(function (col, i) { T.line(i, a[i], b[i], ease(sg(h, 0.05, 0.86)), { col: col, w: 2.4, o: from ? 1 - sg(h, 0.88, 1) : 1 }); });
  }
  function onPhoto(ph, s) { return [s.beam, s.nose, s.left, s.right].map(function (p) { return loop(ph.on(p)); }); }
  Walk.hand({
    print: function (A, B, h, T) { // the section tips onto its side and lands on the plate, where the first beam will be
      var k = ease(sg(h, 0.05, 0.86)), v = B.sc.view(B.sc.at(0, 0)); T.hide(A.data.sec);
      T.line(0, loop(A.data.poly), loop(SEC.map(function (q) { return S.spot(v, [ROW[1] + q[1], -LONG, q[0] + 6.5]); })), k, { col: PLA, w: [3, 1.6], o: 1 - sg(h, 0.9, 1) });
    },
    bend: function (A, B, h, T) { T.hide(B.data.rim); var p = A.data.poly; T.line(0, loop([p[0]].concat(p.slice(1).reverse())), loop(B.data.rig.out), ease(sg(h, 0.05, 0.86)), { col: [PLA, FG], w: [3, 1.4] }); T.hide(A.data.ghost); },
    machine: function (A, B, h, T) { T.hide(B.data.idle); four(T, A.data.rig.loops(), onPhoto(B.data.ph, READY), h); A.data.rig.hide(T); T.hide(A.data.rim); },
    short: function (A, B, h, T) { T.hide(A.data.idle); four(T, onPhoto(A.data.ph, READY), B.data.rig.loops(), h, 1); },
    crushed: function (A, B, h, T) { A.data.rig.hide(T); four(T, A.data.rig.loops(), onPhoto(B.data.ph, SHORT), h, 1); },
    span: function (A, B, h, T) { T.hide(A.data.idle); four(T, onPhoto(A.data.ph, SHORT), B.data.rig.loops(), h, 1); },
    long: function (A, B, h, T) { // one beam becomes two, and their two results go back to the start of the test
      var a = A.data.rig.loops(), k = ease(sg(h, 0.05, 0.86)), o = 1 - sg(h, 0.88, 1); A.data.rig.hide(T);
      B.data.rig.forEach(function (r, j) { r.loops().slice(0, 4).forEach(function (q, i) { T.line(j * 4 + i, a[i], q, k, { col: [PLA, BLUE, YELLOW, YELLOW][i], w: 2.4, o: o }); }); });
      [1, 2].forEach(function (n, i) { T.hide(A.data.dots[n], B.data.dot[i]); T.move(i, [A.data.X(2.6), A.data.Y(PEAK[n])], [B.data.ch.X(0), B.data.ch.Y(0)], k, [8, 7], COL[n]); });
    },
    drive: function (A, B, h, T) {
      var k = ease(sg(h, 0.05, 0.86)), b = B.data.rig.loops(), o = 1 - sg(h, 0.88, 1); A.data.rig.forEach(function (r) { r.hide(T); });
      A.data.rig.forEach(function (r, j) { r.loops().slice(0, 2).forEach(function (q, i) { T.line(j * 2 + i, q, b[i], k, { col: [PLA, BLUE][i], w: 2.4, o: o }); }); });
      [1, 2].forEach(function (n, i) { T.hide(A.data.line[i], B.data.faint[n]); T.line(4 + i, A.data.ch.pts(n, END[n]), B.data.ch.pts(n, END[n]), k, { col: COL[n], w: [3.2, 2], o: [1, 0.35] }); });
    },
    broke: function (A, B, h, T) { A.data.rig.hide(T); T.line(0, loop(A.data.rig.out), loop(B.data.ph.on(FOLD)), ease(sg(h, 0.05, 0.86)), { col: PLA, w: 2.4, o: 1 - sg(h, 0.88, 1) }); },
    next: function (A, B, h, T) { var a = loop(A.data.ph.on(FOLD)), k = ease(sg(h, 0.22, 0.88)); T.line(0, a, loop(B.data.a), k, { col: PLA, w: [2.4, 3], o: sg(h, 0, 0.15) }); T.line(1, a, loop(B.data.b), k, { col: [PLA, YELLOW], w: [2.4, 3], o: sg(h, 0, 0.15) }); }
  });
})();