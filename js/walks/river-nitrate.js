// River nitrate walkthrough. Every number is worked out from our cleaned data (river-nitrate-data.js) with the report's own steps.
// The map is a simplified outline, cut along the same latitude and longitude lines we used to sort the readings.
(function () {
  var U = Walk.u, K = Walk.kit, S = window.Solid, D = window.NITRATE, sg = U.seg, mix = U.mix, ease = U.ease, clamp = U.clamp, set = U.set, still = U.still, C = K.C, F = K.F, path = K.path, note = K.note, line = K.line, say = K.say;
  var MAP = {"West":[[-239,183,-235,192,-157,173,-117,167,-57,161,-72,-76,-111,-72,-121,-61,-140,-59,-141,-65,-172,-60,-210,-38,-235,-32,-235,-24,-245,-13,-245,-9,-265,3,-264,11,-281,67,-278,79,-281,88,-276,95,-273,108,-273,119,-265,132,-255,160,-253,189]],"Midwest":[[7,155,21,154,35,148,51,148,30,130,42,133,46,129,58,134,63,141,68,142,63,134,73,130,81,131,94,135,99,132,103,127,98,125,90,127,76,120,69,104,77,113,74,104,72,84,76,69,80,67,86,71,88,79,88,85,84,94,85,108,96,118,98,123,110,119,113,106,109,97,117,103,124,90,117,72,126,69,134,71,131,70,137,25,158,28,162,2,86,-8,35,-11,-17,-12,-68,-10,-57,161,2,159,2,164]],"Northeast":[[148,82,157,93,155,98,169,101,180,106,179,114,188,128,219,136,227,150,226,161,231,172,239,173,244,171,249,154,260,146,238,125,234,114,233,103,238,99,243,101,245,98,218,85,212,79,227,84,211,74,211,63,206,51,199,56,205,47,206,38,198,36,192,51,194,35,137,25,131,70]],"South":[[211,2,178,-31,159,-53,158,-69,161,-79,172,-96,182,-117,183,-133,175,-140,163,-129,149,-111,147,-97,134,-83,128,-81,116,-88,104,-80,71,-84,67,-87,73,-100,60,-101,49,-97,20,-94,9,-100,-10,-112,-20,-125,-19,-144,-42,-137,-46,-123,-66,-92,-78,-91,-86,-101,-102,-92,-105,-78,-111,-72,-72,-76,-68,-10,-17,-12,35,-11,111,-5,162,2,160,15,198,22,202,18]],"rest":[[201,25,197,40,198,36,206,38],[198,22,160,15,158,28,194,35,193,38]]};
  var R = ["Midwest", "West", "Northeast", "South"], COL = { Midwest: C.YELLOW, West: C.PURPLE, Northeast: C.GREEN, South: C.RED }, AT = { Midwest: [38, 74], West: [-176, 52], Northeast: [190, 98], South: [66, -58] };
  var SEASON = ["Winter", "Spring", "Summer", "Fall"], N = 85207, CUT = 0.317, TYP = {}; R.forEach(function (r) { TYP[r] = D.ends[r].med[0]; });
  function each(f) { return R.map(f); }
  function big(n) { return Math.round(n).toLocaleString("en-US"); }
  function by(o, f) { var q = {}; R.forEach(function (r) { q[r] = f(o[r], r); }); return q; }
  function lit(name, p) { var L = document.querySelectorAll('[data-scene="' + name + '"] .cl'), k = Math.min(L.length - 1, Math.floor(clamp((p - 0.05) / 0.85) * L.length)); [].forEach.call(L, function (n, i) { n.classList.toggle("on", i === k); }); }
  function toward(d, k, v, t, rate) { d.t_ = d.t_ || {}; var q = d.t_[k]; d.t_[k] = t; d[k] = d[k] === undefined || q === undefined || still() ? v : mix(d[k], v, 1 - Math.exp(-(t - q) * (rate || 5))); return d[k]; }
  function spread(list, gap) { // [[y, thing], ...] moved apart so labels never touch
    var a = list.slice().sort(function (p, q) { return p[0] - q[0]; }), i, n; for (n = 0; n < 40; n++) for (i = 1; i < a.length; i++) { var o = gap - (a[i][0] - a[i - 1][0]); if (o > 0) { a[i][0] += o / 2; a[i - 1][0] -= o / 2; } } return a;
  }
  // a chart frame: [left, right, top, bottom], marks up the side and along the bottom
  function chart(c, B, ys, Y, xs, g) {
    ys.forEach(function (v) { var y = Y(v[0]); path(c, "M" + B[0] + "," + y.toFixed(1) + "H" + B[1], v[2] || C.EDGE, v[2] ? 2 : 1, g || c.room); c.text(B[0] - 10, y + 5, v[1], { fill: C.DIM, "font-size": F(13), "text-anchor": "end" }, g); });
    xs.forEach(function (v) { c.text(v[0], B[3] + F(22), v[1], { fill: C.DIM, "font-size": F(14), "text-anchor": v[2] || "middle" }, g); });
  }
  function fitted(y, n) { var mx = (n - 1) / 2, my = 0, a = 0, b = 0, i; for (i = 0; i < n; i++) my += y[i] / n; for (i = 0; i < n; i++) { a += (i - mx) * (y[i] - my); b += (i - mx) * (i - mx); } return { m: a / b, mean: my, at: function (i) { return my + (i - mx) * a / b; } }; }
  var FULL = fitted(D.years, 30), SHORT = fitted(D.years, 28);

  // ---------- The map in 3D: block height is the nitrate level ----------
  var UP = 760, M = null, FLAT = { Midwest: 0.006, West: 0.006, Northeast: 0.006, South: 0.006 };
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); }
  function pairs(a) { var o = []; for (var i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; }
  function blocks(v, glow) {
    if (!M) { M = {}; for (var k in MAP) { var o = []; MAP[k].forEach(function (p) { S.slab(pairs(p), 0, 1, o); }); M[k] = S.mesh(o); } }
    var it = R.map(function (r) { return { m: M[r], c: rgb(COL[r]), glow: glow === r ? 0.16 : 0, t: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, Math.max(3, v[r] * UP), 0] }; }); it.push({ m: M.rest, c: [0.42, 0.40, 0.37], t: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 3, 0] }); return it;
  }
  var EYE = { cx: 400, cy: 372, k: 1.18, y: 20, spin: -14, tilt: -50, far: 1500 };
  function look(c, t) { var s = c.data.spin || [0, 0], v = S.view(EYE); v.spin += s[0] + (still() || c.data.held ? 0 : 5 * Math.sin(t * 0.4)); v.tilt = Math.max(-84, Math.min(-8, v.tilt + s[1])); return v; }
  function tags(c) { return R.map(function (r) { return { r: r, a: note(c, 0, 0, r, C.FG, 17), b: note(c, 0, 0, "", "#ffffff", 19), m: note(c, 0, 0, "", C.FG, 14) }; }).map(function (q) { q.b.setAttribute("font-weight", 700); return q; }); }
  function pin(c, v, val) { c.data.tags.forEach(function (q) { var s = S.spot(v, [AT[q.r][0], AT[q.r][1], val[q.r] * UP]), y = s[1] - 14; set(q.m, { x: s[0], y: y }); if (q.m.textContent) y -= F(18); set(q.b, { x: s[0], y: y }); set(q.a, { x: s[0], y: y - F(21) }); }); }

  // ---------- The flat map ----------
  var FX = function (x) { return 400 + (x + 18) * 1.29; }, FY = function (y) { return 312 - (y - 18) * 1.29; };
  function ring(a, shut) { return line(pairs(a).map(function (q) { return [FX(q[0]), FY(q[1])]; }), shut !== false); }

  // ---------- The dots that carry the readings from one picture to the next ----------
  var DOT = (function () { var o = [], s = 11; function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; } for (var i = 0; i < 60; i++) o.push({ r: R[i % 4], ex: rnd(), ey: rnd(), eu: rnd(), ev: rnd() }); return o; })();
  function fly(T, h, from, to, r) { DOT.forEach(function (q, i) { T.move(i, from(q, i), to(q, i), ease(sg(h, 0.06 + (i % 9) * 0.02, 0.76 + (i % 7) * 0.02)), r || [4.2, 4.2], COL[q.r], Math.min(sg(h, 0, 0.12), 1 - sg(h, 0.84, 1))); }); }
  function near(v, q) { var s = S.spot(v, [AT[q.r][0] + (q.ex - 0.5) * 70, AT[q.r][1] + (q.ey - 0.5) * 60, 4]); return [s[0], s[1]]; }
  function fade3(c, h, a, b, val) { var v = S.view(c.data.v), k = {}; v.o = a < b ? sg(h, a, b) : 1 - sg(h, b, a); R.forEach(function (r) { k[r] = mix(0.006, val[r], a < b ? 0 : 1 - ease(sg(h, 0, 0.45))); }); S.between(v, blocks(k)); }
  function pop(h) { return Math.min(sg(h, 0, 0.12), 1 - sg(h, 0.84, 1)); }

  // ---------- The river, at the start and the end ----------
  var SLOPE = [[30, 176], [150, 196], [262, 232], [330, 284], [366, 330]], PIPE = [[604, 268], [588, 272], [576, 292], [570, 332]];
  function along(p, u) { var x = clamp(u) * (p.length - 1), i = Math.min(p.length - 2, Math.floor(x)); return U.to(p[i], p[i + 1], x - i); }
  function soak(q) { return [404 + q.eu * 140, 344 + q.ev * 52]; }
  function river(c) {
    var d = c.data, W = c.el("g", { "clip-path": "url(#rv-" + c.sc.id + ")" }, c.room), df = c.el("defs", {}, c.room), i, g; c.el("rect", { x: 20, y: 62, width: 760, height: 350, rx: 14 }, c.el("clipPath", { id: "rv-" + c.sc.id }, df));
    g = c.el("linearGradient", { id: "rs-" + c.sc.id, x1: 0, y1: 0, x2: 0, y2: 1 }, df); c.el("stop", { offset: 0, "stop-color": "#141a20" }, g); c.el("stop", { offset: 1, "stop-color": "#26343e" }, g);
    c.el("rect", { x: 20, y: 62, width: 760, height: 350, fill: "url(#rs-" + c.sc.id + ")" }, W); d.water = c.el("path", { fill: "#1f4a5e", "fill-opacity": 0.92 }, W); d.top = path(c, "", "#76c3ef", 2.4, W);
    var bank = "M10,173 L20,174 Q150,186 262,232 Q330,268 372,336 Q392,392 470,396 Q572,392 588,300 Q604,236 650,222 L790,214"; c.el("path", { d: bank + "V420H10Z", fill: "#33291f" }, W); path(c, bank, "#6d5a45", 2, W);
    for (i = 0; i < 9; i++) { var q = along(SLOPE, i / 11.5); path(c, "M" + q[0] + "," + (q[1] - 2) + "v-20m0,9q-9,-2 -10,-11m10,16q9,-2 10,-11", "#62b06f", 2.6, W); }
    c.el("rect", { x: 660, y: 142, width: 84, height: 80, fill: "#4b463f", stroke: "#8f8a83", "stroke-width": 2 }, W); path(c, "M672,142 v-28 h14 v28 M676,166 h14 M704,166 h14 M676,190 h14 M704,190 h14", "#8f8a83", 2, W); path(c, "M664,244 H604", "#8f8a83", 12, W); path(c, "M604,237 v14", "#c3bdb2", 3, W);
    var r = "", s = 5; for (i = 0; i < 46; i++) { s = s * 16807 % 2147483647; var x = 20 + s % 400; s = s * 16807 % 2147483647; var y = 62 + s % 150; r += "M" + x + "," + y + "l-4,14M" + x + "," + (y - 150) + "l-4,14"; } d.rain = path(c, r, "#a9c3d1", 1.2, W, { opacity: 0.35 });
    d.dots = DOT.map(function () { return c.el("circle", { r: 4.2, fill: C.YELLOW }, W); }); c.el("rect", { x: 20, y: 62, width: 760, height: 350, rx: 14, fill: "none", stroke: C.EDGE, "stroke-width": 2 }, c.room);
    note(c, 150, 116, "fertilizer", C.YELLOW, 17); note(c, 702, 96, "wastewater", C.YELLOW, 17); note(c, 474, 306, "river", C.BLUE, 17);
  }
  function flow(c, t) {
    var d = c.data, w = "M340,336", x; for (x = 340; x <= 620; x += 10) w += "L" + x + "," + (334 + 3 * Math.sin(x * 0.05 + t * 1.6)).toFixed(1); d.top.setAttribute("d", w); d.water.setAttribute("d", w + "L620,412L340,412Z"); d.rain.setAttribute("transform", "translate(0," + (still() ? 0 : (t * 300 % 150)).toFixed(0) + ")");
    DOT.forEach(function (q, i) { var u = still() ? 0.55 + q.eu * 0.45 : (t * 0.09 + i / 60 + q.eu * 0.1) % 1, e = soak(q), P = i % 3 ? SLOPE : PIPE, s = u < 0.62 ? along(P, i % 3 ? mix(q.ex * 0.5, 1, u / 0.62) : clamp(u / 0.62 * 1.4 - 0.4)) : U.to(P[P.length - 1], e, 1 - Math.pow(1 - (u - 0.62) / 0.38, 2)); set(d.dots[i], { cx: s[0].toFixed(1), cy: (s[1] - (u < 0.62 && i % 3 ? 3 : 0)).toFixed(1), opacity: Math.min(sg(u, 0, 0.06), 1 - sg(u, 0.93, 1)).toFixed(2) }); });
  }
  function cards(c, rows) { return rows.map(function (q, i) { var x = 20 + i * 257, g = K.group(c); c.el("rect", { x: x, y: 430, width: 246, height: 116, rx: 10, fill: "#1b1916", stroke: C.EDGE, "stroke-width": 1.5 }, g); note(c, x + 123, 466, q[0], C.YELLOW, 21, "middle", g); note(c, x + 123, 500, q[1], C.FG, 15, "middle", g); note(c, x + 123, 500 + F(19), q[2], C.FG, 15, "middle", g); return g; }); }

  // ---------- Matching readings to places: four real rows ----------
  var ROW = [["USGS-06892450", "0.21", "38.9° N, 94.9° W", "Midwest"], ["USGS-06343500", "0.055", "46.9° N, 102.8° W", "West"], ["USGS-01118650", "0.093", "41.5° N, 71.9° W", "Northeast"], ["USGS-02086490", "0.06", "36.2° N, 78.8° W", "South"]], MIXED = [2, 0, 3, 1];
  function rowY(i) { return 150 + i * 84; }

  // ---------- Sifting: 446 dots, each 10,000 measurements ----------
  var SIFT = (function () { var o = [], s = 77, i, a = []; for (i = 0; i < 446; i++) { s = s * 16807 % 2147483647; a.push([s, i]); } a.sort(function (p, q) { return p[0] - q[0]; }); a.forEach(function (q, k) { o[q[1]] = { k: k, x: 110 + (q[1] % 30) * 20, y: 112 + Math.floor(q[1] / 30) * 20, s: q[0] / 2147483647 }; }); return o; })();
  function packed(k) { return [310 + (k % 9) * 22.5, 200 + Math.floor(k / 9) * 22.5]; } // where the last 63 gather

  // ---------- Charts that several steps share ----------
  var AB = [70, 750, 110, 470], ax = function (v) { return mix(AB[0], AB[1], v); }, amax = Math.max.apply(0, D.all), ay = function (n) { return mix(AB[3], AB[2], n / amax); }; // all readings, 0 to 1
  var HB = [70, 750, 110, 470], hx = function (v) { return mix(HB[0], HB[1], v / 0.32); }, hmax = Math.max.apply(0, D.hist), hy = function (n) { return mix(HB[3], HB[2], n / hmax); }; // the kept ones, 0 to 0.32
  var CB = [90, 750, 100, 470], cy = function (f) { return mix(CB[3], CB[2], f); };
  var VB = [96, 760, 96, 470], vy = function (v) { return mix(VB[3], VB[2], v / 0.34); }, vx = function (i) { return 180 + i * 165; }; // boxes
  var LINE = [150, 640], rx = function (f) { return mix(LINE[0], LINE[1], f); }, ry = function (i) { return 150 + i * 88; }; // ranks
  var PAIR = [["Midwest", "South", 0.7562], ["Midwest", "Northeast", 0.6953], ["Midwest", "West", 0.6813], ["West", "South", 0.6079], ["Northeast", "South", 0.5820], ["West", "Northeast", 0.5245]], pr = [250, 550], pY = function (i) { return 112 + i * 66; };
  var MON = "JFMAMJJASOND".split(""), mx = function (i) { return 84 + i * 57; }, my = function (v) { return mix(470, 110, v / 0.115); };
  var YB = [90, 740, 100, 480], yx = function (i) { return mix(YB[0] + 10, YB[1] - 10, i / 29); }, yy = function (v) { return mix(YB[3], YB[2], v / 0.2); }; // yearly averages
  var LB = [90, 600, 96, 486], lx = function (i) { return mix(LB[0], LB[1], i / 29); }, ly = function (v) { return mix(LB[3], LB[2], v / 0.28); }, YRS = [[0, "1990"], [10, "2000"], [20, "2010"], [29, "2019"]];
  var EB = [190, 560, 100, 420], ey = function (v) { return mix(EB[3], EB[2], v / 0.42); };
  var MB = [80, 470, 110, 470], sx = function (i) { return mix(MB[0], MB[1], i / 29); }, sy = function (v) { return mix(MB[3], MB[2], (v - 20) / 60); };
  var RB = [90, 740, 110, 480], ry0 = function (v) { return mix(RB[3], RB[2], (v + 0.04) / 0.11); };
  var FIT = { Midwest: ["+0.0052 a year", "R² 0.71"], West: ["flat", "p = 0.17"], Northeast: ["flat", "p = 0.93"], South: ["flat", "p = 0.77"] }, RHO = { Midwest: 0.44, Northeast: 0.05, West: 0.01, South: -0.15 };
  function reg(r) { return fitted(D.year[r], 30); }
  function pts(n, f) { var o = [], i; for (i = 0; i < n; i++) o.push(f(i)); return o; }
  function part(a, u) { var x = clamp(u) * (a.length - 1), n = Math.floor(x), o = a.slice(0, n + 1); if (x > n) o.push(U.to(a[n], a[n + 1], x - n)); return o.length > 1 ? o : [a[0], a[0]]; }
  function yearly(r) { return pts(30, function (i) { return [lx(i), ly(D.year[r][i])]; }); }
  function climb(r) { return pts(30, function (i) { return [sx(i), sy(D.climb[r][i])]; }); }
  function endpts(r, k) { var e = D.ends[r]; return [[EB[0], ey(mix(e.kept[0], e.all[0], k))], [EB[1], ey(mix(e.kept[1], e.all[1], k))]]; }

  // two dots per region joined by a line: the first five years and the last five
  function slope(c, room) {
    var d = c.data; [0, 0.1, 0.2, 0.3, 0.4].forEach(function (v) { path(c, "M" + EB[0] + "," + ey(v) + "H" + EB[1], C.EDGE, 1, c.room); c.text(EB[0] - 130, ey(v) + 5, v ? v.toFixed(1) : "0", { fill: C.DIM, "font-size": F(13), "text-anchor": "end" }); });
    [EB[0], EB[1]].forEach(function (x, i) { path(c, "M" + x + "," + EB[2] + "V" + EB[3], C.WALL, 2, c.room); c.text(x, EB[3] + F(22), i ? "2015 to 2019" : "1990 to 1994", { fill: C.DIM, "font-size": F(14), "text-anchor": "middle" }); });
    d.sl = each(function (r) { return { r: r, l: path(c, "", COL[r], r === "Midwest" ? 5 : 3.4), a: c.el("circle", { r: 6.5, fill: COL[r], stroke: C.INK, "stroke-width": 2 }), b: c.el("circle", { r: 6.5, fill: COL[r], stroke: C.INK, "stroke-width": 2 }), t: note(c, EB[0] - 16, 0, "", COL[r], 15, "end"), u: note(c, EB[1] + 16, 0, "", COL[r], 16, "start") }; });
  }
  function slopeAt(c, k, g) { // k: 0 after the trim, 1 every reading. g: how far the lines have been drawn
    var L = [], Q = []; c.data.sl.forEach(function (q) {
      var e = endpts(q.r, k), v0 = mix(D.ends[q.r].kept[0], D.ends[q.r].all[0], k), v1 = mix(D.ends[q.r].kept[1], D.ends[q.r].all[1], k), m = U.to(e[0], e[1], g), up = (v1 / v0 - 1) * 100;
      q.l.setAttribute("d", line([e[0], m])); set(q.a, { cx: e[0][0], cy: e[0][1] }); set(q.b, { cx: m[0], cy: m[1], opacity: g > 0.02 ? 1 : 0 }); say(q.t, v0.toFixed(3)); say(q.u, q.r + " " + (up < 0 ? "−" : "+") + Math.abs(Math.round(up)) + "%"); L.push([e[0][1], q.t]); Q.push([e[1][1], q.u]); q.u.setAttribute("opacity", sg(g, 0.85, 1));
    });
    [L, Q].forEach(function (z) { spread(z, F(19)).forEach(function (q) { q[1].setAttribute("y", (q[0] + 5).toFixed(1)); }); });
  }

  Walk.define({
    ask: {
      id: "a", enter: function (c) { river(c); c.data.q = cards(c, [["Where?", "Which region has", "the most nitrate"], ["When?", "Which months", "are the highest"], ["Getting worse?", "What changed", "over 30 years"]]); c.caption("An illustration of how nitrate gets into a river"); },
      update: function (c, p) { c.data.q.forEach(function (g, i) { K.show(g, p > 0.2 + i * 0.2); }); }, tick: function (c, t) { flow(c, t); }
    },
    merge: {
      enter: function (c) {
        var d = c.data; d.ln = MIXED.map(function (k) { return path(c, "", COL[ROW[k][3]], 2.4); });
        function card(q, i, x, top, mid, w) { var g = c.el("g"); d_ = c.el("rect", { x: x, y: rowY(i) - 34, width: w, height: 66, rx: 8, fill: "#1b1916", stroke: COL[q[3]], "stroke-width": 2 }, g); c.text(x + 16, rowY(i) - 10, top, { "class": "mono", fill: C.DIM, "font-size": F(12) }, g); c.text(x + 16, rowY(i) + 18, mid, { fill: C.FG, "font-size": F(18) }, g); return g; } var d_;
        ROW.forEach(function (q, i) { card(q, i, 50, q[0], q[1] + " mg/L", 270); }); d.rt = MIXED.map(function (k, i) { return card(ROW[k], i, 480, ROW[k][0], ROW[k][2], 270); });
        note(c, 185, 96, "measurements", C.FG, 17); d.head = note(c, 615, 96, "places", C.FG, 17); d.n = note(c, 400, 510, "", C.FG, 26); note(c, 400, 510 + F(23), "measurements, each with a place", C.DIM, 16); c.caption("Four real rows from our data");
      },
      update: function (c, p) {
        var d = c.data, k = ease(sg(p, 0.35, 0.62)), m = ease(sg(p, 0.64, 0.86)); lit("merge", p);
        MIXED.forEach(function (to, i) { var y0 = rowY(i), y1 = rowY(to), y = mix(y0, y1, k), x = mix(480, 320, m), g = sg(p, 0.04 + i * 0.06, 0.2 + i * 0.06), P = [], j; d.rt[i].setAttribute("transform", "translate(" + (x - 480).toFixed(1) + "," + (y - y0).toFixed(1) + ")"); for (j = 0; j <= 16; j++) P.push([mix(320, x, j / 16), mix(y1, y, ease(j / 16)) - 1]); d.ln[i].setAttribute("d", x > 322 ? line(part(P, g)) : ""); });
        set(d.head, { x: mix(615, 455, m) }); say(d.n, big(4463357 * ease(sg(p, 0.3, 0.86))));
      }
    },
    sift: {
      enter: function (c) { var d = c.data; d.dots = SIFT.map(function () { return c.el("circle", { r: 6 }); }); d.n = note(c, 400, 506, "", C.FG, 32); d.s = note(c, 400, 506 + F(24), "", C.DIM, 16); c.caption("Each dot is 10,000 measurements"); },
      update: function (c, p) {
        var d = c.data, a = sg(p, 0.1, 0.42), b = sg(p, 0.5, 0.74), g = ease(sg(p, 0.8, 0.98)); if (d.p === p) return; d.p = p; lit("sift", p);
        SIFT.forEach(function (q, i) { var out = q.k >= 96 ? a : q.k >= 63 ? b : 0, u = clamp((out - q.s * 0.45) / 0.55), e = q.k < 63 ? packed(q.k) : [q.x, q.y + 360 * u * u], s = q.k < 63 ? U.to([q.x, q.y], e, g) : e; set(d.dots[i], { cx: s[0].toFixed(1), cy: s[1].toFixed(1), opacity: (1 - sg(u, 0.3, 1)).toFixed(2), fill: q.k < 63 && a > 0.5 ? (b > 0.6 ? C.GREEN : C.BLUE) : q.k < 96 && a > 0.5 ? C.BLUE : C.STEEL }); });
        say(d.n, big(b > 0 ? mix(964771, 632165, b) : mix(4463357, 964771, a))); say(d.s, p < 0.1 ? "measurements of all kinds" : p < 0.5 ? "are nitrate or nitrite" : "have a usable result");
      }
    },
    sort: {
      enter: function (c) {
        var d = c.data; for (var k in MAP) MAP[k].forEach(function (a) { path(c, ring(a), k === "rest" ? C.EDGE : C.WALL, 1.6, c.room, { fill: "#1b1916" }); }); d.o = ["South", "Midwest", "Northeast", "West"];
        d.s = d.o.map(function (r) { var dots = pairs(D.sites[r]).map(function (q) { return "M" + FX(q[0]).toFixed(1) + "," + FY(q[1]).toFixed(1) + "h0"; }).join(""); return { r: r, a: path(c, dots, C.STEEL, 4.2, null, { opacity: 0.7 }), b: path(c, dots, COL[r], 5), x: path(c, ring(D.rules[r]), COL[r], 2.6, null, { "stroke-dasharray": "7 7", fill: COL[r], "fill-opacity": 0.07 }), n: note(c, FX(AT[r][0]), FY(AT[r][1]), r, "#ffffff", 20) }; });
        d.say = note(c, 400, 532, "", C.FG, 18); c.caption("Each dot is a place where nitrate was measured. A sample of 1,680.");
      },
      update: function (c, p) {
        var d = c.data, k = Math.floor((p - 0.06) / 0.19), T = ["24° to 37° N, 75° to 106° W", "36° to 50° N, 80° to 105° W", "38° to 48° N, 66° to 82° W", "31° to 49° N, 102° to 125° W"]; lit("sort", p);
        d.s.forEach(function (q, i) { var u = sg(p, 0.06 + i * 0.19, 0.13 + i * 0.19); q.b.setAttribute("opacity", u); q.a.setAttribute("opacity", 0.7 * (1 - u)); q.n.setAttribute("opacity", u); q.x.setAttribute("opacity", Math.min(u, 1 - 0.85 * sg(p, 0.22 + i * 0.19, 0.28 + i * 0.19)) * (1 - sg(p, 0.84, 0.92))); }); say(d.say, p < 0.06 ? "" : k < 4 ? d.o[k] + ": " + T[k] : "621,464 readings in four regions"); d.say.setAttribute("fill", k >= 0 && k < 4 ? COL[d.o[k]] : C.FG);
      }
    },
    trim: {
      enter: function (c) {
        var d = c.data; path(c, "M" + AB[0] + "," + AB[3] + "H" + AB[1], C.WALL, 2, c.room); [0, 0.2, 0.4, 0.6, 0.8, 1].forEach(function (v) { c.text(ax(v), AB[3] + F(22), v ? v.toFixed(1) : "0", { fill: C.DIM, "font-size": F(14), "text-anchor": "middle" }); });
        d.band = c.el("rect", { y: AB[2] - 14, height: AB[3] - AB[2] + 14, fill: C.GREEN, "fill-opacity": 0.13 }); d.bars = D.all.map(function (n, i) { return c.el("rect", { x: ax(i * 0.02) + 1, width: 11.6, rx: 2 }); }); d.med = path(c, "M" + ax(0.083) + "," + (AB[2] - 14) + "V" + AB[3], C.YELLOW, 3); d.edge = path(c, "", C.GREEN, 3);
        d.a = note(c, ax(0.083) + 12, AB[2] + 2, "median 0.083", C.YELLOW, 16, "start"); d.b = note(c, 0, AB[2] + 60, "", C.GREEN, 17, "start"); d.b2 = note(c, 0, AB[2] + 60 + F(21), "", C.GREEN, 15, "start"); d.e = note(c, 750, 440, "7% are off the chart →", C.DIM, 15, "end"); d.n = note(c, 400, AB[3] + F(54), "", C.FG, 18); c.caption("How often each nitrate or nitrite level turned up, in mg/L");
      },
      update: function (c, p) {
        var d = c.data, m = 0.083 + 0.078 * (p < 0.5 ? ease(sg(p, 0.24, 0.4)) : mix(1, 3, ease(sg(p, 0.5, 0.64)))), out = sg(p, 0.72, 0.92); lit("trim", p); if (p > 0.64) m = CUT;
        d.bars.forEach(function (b, i) { var over = i > 15, h = (AB[3] - ay(D.all[i])) * ease(sg(p, i / 700, 0.1 + i / 700)), u = over ? ease(clamp(out * 1.6 - (i - 16) / 60)) : 0; set(b, { y: (AB[3] - h + 90 * u).toFixed(1), height: h.toFixed(1), opacity: 1 - u, fill: over && p > 0.66 ? C.RED : C.BLUE }); });
        d.med.setAttribute("opacity", sg(p, 0.12, 0.18)); d.a.setAttribute("opacity", sg(p, 0.12, 0.18)); var on = sg(p, 0.24, 0.28); set(d.band, { x: AB[0], width: Math.max(0, ax(m) - AB[0]).toFixed(1), opacity: on }); d.edge.setAttribute("d", "M" + ax(m).toFixed(1) + "," + (AB[2] - 14) + "V" + AB[3]); d.edge.setAttribute("opacity", on);
        [d.b, d.b2].forEach(function (n) { set(n, { x: (ax(m) + 12).toFixed(1), opacity: on }); }); say(d.b, p < 0.5 ? "1 MAD = 0.078" : "3 MADs: stop at 0.317"); say(d.b2, p < 0.5 ? "half of all readings are inside" : p > 0.72 ? "26% of readings are cut" : ""); d.e.setAttribute("opacity", sg(p, 0.08, 0.14) * (1 - out)); say(d.n, p > 0.84 ? "Kept: 457,761. Of those, 85,207 are nitrate." : ""); 
      }
    },
    shape: {
      enter: function (c) {
        var d = c.data; path(c, "M" + HB[0] + "," + HB[3] + "H" + HB[1], C.WALL, 2, c.room); [0, 0.1, 0.2, 0.3].forEach(function (v) { c.text(hx(v), HB[3] + F(22), v ? v.toFixed(1) : "0", { fill: C.DIM, "font-size": F(14), "text-anchor": "middle" }); });
        d.bars = D.hist.map(function (n, i) { return c.el("rect", { x: hx(i * 0.01) + 1.5, width: 18.2, y: hy(n), height: HB[3] - hy(n), rx: 2, fill: C.BLUE }); }); d.a = path(c, "M" + hx(0.052) + "," + (HB[2] + 30) + "V" + HB[3], C.YELLOW, 3.4); d.b = path(c, "", C.RED, 3.4); d.an = note(c, hx(0.052) + 12, HB[2] + 46, "median 0.052", C.YELLOW, 18, "start"); d.bn = note(c, 0, HB[2] + 46 + F(34), "mean 0.092", C.RED, 18, "start"); d.t = note(c, 610, 372, "the long tail", C.DIM, 17); c.caption("All 85,207 nitrate readings, in mg/L");
      },
      update: function (c, p) { var d = c.data, m = mix(0.052, 0.092, ease(sg(p, 0.42, 0.62))); lit("shape", p); d.a.setAttribute("opacity", sg(p, 0.14, 0.22)); d.an.setAttribute("opacity", sg(p, 0.14, 0.22)); d.t.setAttribute("opacity", sg(p, 0.28, 0.36)); set(d.b, { d: "M" + hx(m).toFixed(1) + "," + (HB[2] + 30 + F(34)) + "V" + HB[3], opacity: sg(p, 0.42, 0.46) }); set(d.bn, { x: hx(m) + 12, opacity: sg(p, 0.5, 0.6) }); d.bars.forEach(function (b, i) { b.setAttribute("fill", i > 11 && p > 0.28 && p < 0.42 ? C.STEEL : C.BLUE); }); }
    },
    bell: {
      enter: function (c) {
        var d = c.data; chart(c, CB, [[0, "0%", C.WALL], [0.5, "50%"], [1, "100%"]], cy, []); d.g = path(c, "", C.PURPLE, 3.4, null, { "stroke-dasharray": "2 8" }); d.f = path(c, "", C.BLUE, 4); d.gap = path(c, "", C.RED, 5); d.n = note(c, 0, 0, "", C.RED, 21, "start"); d.x = [["0", 0], ["0.1", 0.3125], ["0.2", 0.625], ["0.3", 0.9375]].map(function (q) { return c.text(mix(CB[0], CB[1], q[1]), CB[3] + F(22), q[0], { fill: C.DIM, "font-size": F(14), "text-anchor": "middle" }); });
        d.y = [["0.001", 0], ["0.01", 0.3992], ["0.1", 0.7983]].map(function (q) { return c.text(mix(CB[0], CB[1], q[1]), CB[3] + F(22), q[0], { fill: C.DIM, "font-size": F(14), "text-anchor": "middle" }); }); note(c, 600, 410, "our readings", C.BLUE, 17); note(c, 600, 410 + F(24), "a perfect bell curve", C.PURPLE, 17);
        d.box = K.controls(c, K.seg("Which version to test", [["0", "As measured"], ["1", "After taking logs"]], "0"), function (v) { d.mine = +v; }); c.caption("Share of readings at or below each level");
      },
      tick: function (c, t, p) {
        var d = c.data, on = d.mine === undefined ? (p > 0.6 ? 1 : 0) : d.mine, k = toward(d, "k", on, t, 6), a = D.cdf[0], b = D.cdf[1], X = function (i) { return mix(CB[0], CB[1], i / 60); }, g = d.mine === undefined ? ease(sg(p, 0.02, 0.3)) : 1, u = function (q) { return (q.at - q.lo) / (q.hi - q.lo); }; K.press(d.box, on); lit("bell", p);
        ["F", "G"].forEach(function (q) { d[q === "F" ? "f" : "g"].setAttribute("d", line(part(pts(61, function (i) { return [X(i), cy(mix(a[q][i], b[q][i], k))]; }), q === "F" ? 1 : g))); }); var x = mix(CB[0], CB[1], mix(u(a), u(b), k)), y0 = cy(mix(a.f, b.f, k)), y1 = cy(mix(a.g, b.g, k)), s = d.mine === undefined ? sg(p, 0.32, 0.4) : 1;
        d.gap.setAttribute("d", "M" + x.toFixed(1) + "," + y0.toFixed(1) + "V" + mix(y0, y1, s).toFixed(1)); d.gap.setAttribute("opacity", s > 0 ? 1 : 0); set(d.n, { x: x + (k > 0.5 ? -14 : 16), y: (y0 + y1) / 2 + (k > 0.5 ? -4 : 24), "text-anchor": k > 0.5 ? "end" : "start", opacity: s }); say(d.n, "widest gap " + mix(a.D, b.D, k).toFixed(3)); d.x.forEach(function (n) { n.setAttribute("opacity", 1 - sg(k, 0, 0.5)); }); d.y.forEach(function (n) { n.setAttribute("opacity", sg(k, 0.5, 1)); });
      }
    },
    regions: {
      enter: function (c) { var d = c.data; d.spin = [0, 0]; d.tags = tags(c); c.caption("Block height is the median reading, in mg/L. Drag to turn the map."); },
      tick: function (c, t, p) { var d = c.data, k = ease(sg(p, 0.05, 0.5)), v = d.v = look(c, t), h = d.h = by(TYP, function (q) { return mix(0.006, q, k); }), cmp = p > 0.62, M = { West: "Midwest is 2.4× this", Northeast: "Midwest is 3× this", South: "Midwest is over 5× this" }; lit("regions", p); S.show(c, v, blocks(h, cmp ? "Midwest" : "")); d.tags.forEach(function (q) { say(q.b, k > 0.02 ? h[q.r].toFixed(3) : ""); say(q.m, cmp && M[q.r] ? M[q.r] : ""); }); pin(c, v, h); }
    },
    range: {
      enter: function (c) {
        var d = c.data; chart(c, VB, [[0, "0", C.WALL], [0.1, "0.1"], [0.2, "0.2"], [0.3, "0.3"]], vy, []); d.same = c.el("rect", { x: VB[0], width: VB[1] - VB[0], y: vy(0.11), height: vy(0.053) - vy(0.11), fill: C.FG, "fill-opacity": 0.13 });
        d.b = R.map(function (r, i) { var q = D.box[r], x = vx(i), g = c.el("g"); path(c, "M" + x + "," + vy(q[0]) + "V" + vy(q[1]) + "M" + x + "," + vy(q[3]) + "V" + vy(q[4]) + "M" + (x - 22) + "," + vy(q[4]) + "h44M" + (x - 22) + "," + vy(q[0]) + "h44", COL[r], 2.4, g); c.el("rect", { x: x - 46, width: 92, y: vy(q[3]), height: vy(q[1]) - vy(q[3]), rx: 5, fill: COL[r], "fill-opacity": 0.2, stroke: COL[r], "stroke-width": 2.6 }, g); path(c, "M" + (x - 46) + "," + vy(q[2]) + "h92", COL[r], 5, g); note(c, x, VB[3] + F(24), r, COL[r], 17, "middle", g); return { g: g, n: note(c, x, vy(q[2]) - 9, q[2].toFixed(3), "#ffffff", 16, "middle", g) }; });
        d.t = note(c, 428, VB[3] + F(58), "the lighter band is inside all four boxes", C.FG, 17); c.caption("Nitrate in mg/L. The box is the middle half of the readings.");
      },
      update: function (c, p) { var d = c.data, u = sg(p, 0.5, 0.62); lit("range", p); d.same.setAttribute("opacity", u); d.t.setAttribute("opacity", u); }
    },
    ranks: {
      enter: function (c) {
        var d = c.data, top = Math.max.apply(0, R.map(function (r) { return Math.max.apply(0, D.rank[r].h); })); d.mid = path(c, "M" + rx(0.5) + ",96V442", C.FG, 2, null, { "stroke-dasharray": "3 8", opacity: 0.6 }); d.mn = note(c, rx(0.5), 86, "where they’d all meet if alike", C.DIM, 15); c.text(LINE[0], 462 + F(8), "lowest reading", { fill: C.DIM, "font-size": F(13) }); c.text(LINE[1], 462 + F(8), "highest", { fill: C.DIM, "font-size": F(13), "text-anchor": "end" });
        d.b = R.map(function (r, i) { var y = ry(i), P = [[LINE[0], y]]; D.rank[r].h.forEach(function (v, j) { P.push([rx((j + 0.5) / 24), y - v / top * 62]); }); P.push([LINE[1], y]); c.el("path", { d: line(P, true), fill: COL[r], "fill-opacity": 0.24, stroke: COL[r], "stroke-width": 2, "stroke-linejoin": "round" }); c.text(LINE[0] - 14, y - 6, r, { fill: COL[r], "font-size": F(16), "text-anchor": "end" }); return { r: r, y: y, l: path(c, "", COL[r], 4), o: c.el("circle", { r: 8, fill: COL[r], stroke: C.INK, "stroke-width": 2.5 }), n: note(c, 0, y - 20, "", "#ffffff", 16, "start") }; });
        d.h = note(c, 400, 512, "", C.YELLOW, 26); d.h2 = note(c, 400, 512 + F(23), "luck alone would rarely pass 7.8", C.DIM, 16); c.caption("Where each region’s readings land when all 85,207 are lined up");
      },
      update: function (c, p) { var d = c.data, k = ease(sg(p, 0.3, 0.6)), s = sg(p, 0.24, 0.3); lit("ranks", p); d.b.forEach(function (q) { var f = mix(0.5, D.rank[q.r].avg / N, k), x = rx(f); set(q.o, { cx: x, cy: q.y, opacity: s }); q.l.setAttribute("d", "M" + rx(0.5) + "," + q.y + "H" + x.toFixed(1)); q.l.setAttribute("opacity", s); set(q.n, { x: LINE[1] + 14, y: q.y - 6, opacity: sg(k, 0.6, 1) }); say(q.n, big(f * N)); }); d.mid.setAttribute("opacity", 0.6 * s); d.mn.setAttribute("opacity", s); say(d.h, "H = " + big(9517 * ease(sg(p, 0.62, 0.84)))); d.h.setAttribute("opacity", sg(p, 0.62, 0.68)); d.h2.setAttribute("opacity", sg(p, 0.8, 0.88)); }
    },
    pairs: {
      enter: function (c) {
        var d = c.data; d.b = PAIR.map(function (q, i) { var y = pY(i), g = c.el("g"); c.el("rect", { x: pr[0], y: y - 17, width: pr[1] - pr[0], height: 34, rx: 6, fill: COL[q[1]], "fill-opacity": 0.4 }, g); var a = c.el("rect", { x: pr[0], y: y - 17, height: 34, rx: 6, fill: COL[q[0]] }, g); c.text(pr[0] - 14, y + 6, q[0], { fill: COL[q[0]], "font-size": F(17), "text-anchor": "end" }, g); c.text(pr[1] + 14, y + 6, q[1], { fill: COL[q[1]], "font-size": F(17) }, g); var n = c.text(pr[0] + 12, y + 6, "", { fill: C.INK, "font-size": F(16), "font-weight": 700 }, g); return { g: g, a: a, n: n }; });
        path(c, "M400,86V466", C.FG, 2, null, { "stroke-dasharray": "3 8", opacity: 0.8 }); note(c, 400, 484 + F(6), "50%: a coin flip", C.DIM, 15); d.t = note(c, 400, 540, "all six gaps are too big to be luck (p < 0.0001)", C.GREEN, 17); c.caption("Chance that a random reading from the left region is the higher one");
      },
      update: function (c, p) { var d = c.data; lit("pairs", p); d.b.forEach(function (q, i) { var u = ease(sg(p, 0.05 + i * 0.07, 0.25 + i * 0.07)), v = mix(0.5, PAIR[i][2], u); q.a.setAttribute("width", ((pr[1] - pr[0]) * v).toFixed(1)); say(q.n, Math.round(v * 100) + "%"); }); d.t.setAttribute("opacity", sg(p, 0.68, 0.76)); }
    },
    months: {
      enter: function (c) {
        var d = c.data; [0.05, 0.1].forEach(function (v) { path(c, "M76," + my(v) + "H764", C.EDGE, 1, c.room); c.text(68, my(v) + 5, v.toFixed(2), { fill: C.DIM, "font-size": F(13), "text-anchor": "end" }); }); path(c, "M76,470H764", C.WALL, 2, c.room); d.b = D.months.map(function (v, i) { c.text(mx(i) + 23, 470 + F(23), MON[i], { fill: C.DIM, "font-size": F(16), "text-anchor": "middle" }); return c.el("rect", { x: mx(i), width: 46, rx: 4, y: my(v), height: 470 - my(v), fill: C.BLUE }); });
        d.a = note(c, mx(3) + 23, my(D.months[3]) - 12, "April 0.104", C.YELLOW, 18); d.l = path(c, "M" + (mx(10) + 23) + "," + (my(D.months[11]) - 6) + "V" + (my(D.months[10]) - 3), C.FG, 1.5); d.n = note(c, mx(10) + 23, my(D.months[11]) - 14, "November 0.080", C.FG, 16); d.w = note(c, 400, 540, "", C.FG, 17); c.caption("Average reading each month, all 30 years together, in mg/L");
      },
      update: function (c, p) { var d = c.data, a = sg(p, 0.1, 0.2), s = p > 0.52; lit("months", p); d.b.forEach(function (b, i) { b.setAttribute("fill", s ? (i === 11 || i < 2 ? "#a9dcf7" : i > 4 && i < 8 ? C.GREEN : "#39434a") : i === 3 && a > 0.5 ? C.YELLOW : C.BLUE); }); d.a.setAttribute("opacity", s ? 0 : a); [d.n, d.l].forEach(function (e) { e.setAttribute("opacity", s ? 0 : sg(p, 0.24, 0.32)); }); say(d.w, s ? "Median: 0.064 in winter, 0.048 in summer" : ""); }
    },
    seasons: {
      enter: function (c) { var d = c.data; d.spin = [0, 0]; d.tags = tags(c); d.box = K.controls(c, K.seg("Season", SEASON.map(function (s, i) { return [String(i), s]; }), "0"), function (v) { d.mine = +v; }); c.caption("Block height is the average reading that season, in mg/L. Drag to turn the map."); },
      tick: function (c, t, p) {
        var d = c.data, s = d.mine === undefined ? Math.min(3, Math.floor(p * 4)) : d.mine, k = d.t === undefined || still() ? 1 : 1 - Math.exp(-(t - d.t) * 5); d.t = t; K.press(d.box, s); lit("seasons", p); d.h = d.h || {}; R.forEach(function (r) { var a = D.season[r][s]; d.h[r] = d.h[r] === undefined ? a : mix(d.h[r], a, k); });
        var v = d.v = look(c, t); S.show(c, v, blocks(d.h)); d.tags.forEach(function (q) { var m = D.season[q.r]; say(q.b, m[s].toFixed(3)); say(q.m, m[s] === Math.max.apply(0, m) ? "its highest season" : ""); }); pin(c, v, d.h);
      }
    },
    fit: {
      enter: function (c) {
        var d = c.data; chart(c, YB, [[0, "0", C.WALL], [0.05, "0.05"], [0.1, "0.10"], [0.15, "0.15"]], yy, YRS.map(function (q) { return [yx(q[0]), q[1]]; })); d.sq = D.years.map(function () { return c.el("rect", { fill: C.RED, "fill-opacity": 0.16, stroke: C.RED, "stroke-opacity": 0.6, "stroke-width": 1.2 }); }); d.l = path(c, "", C.YELLOW, 4.5); D.years.forEach(function (v, i) { c.el("circle", { cx: yx(i), cy: yy(v), r: 6, fill: C.BLUE, stroke: C.INK, "stroke-width": 1.5 }); });
        d.a = note(c, 110, 128, "", C.RED, 18, "start"); d.b = note(c, 110, 128 + F(27), "", C.YELLOW, 18, "start"); c.caption("Average nitrate each year, all regions together, in mg/L");
      },
      update: function (c, p) {
        var d = c.data, k = ease(sg(p, 0.3, 0.66)), at = function (i) { return mix(FULL.mean, FULL.at(i), k); }, s = sg(p, 0.12, 0.26), S0 = 0, S1 = 0; lit("fit", p);
        D.years.forEach(function (v, i) { var a = yy(v), b = yy(at(i)), w = Math.abs(a - b) * s; S0 += Math.pow(v - FULL.mean, 2); S1 += Math.pow(v - at(i), 2); set(d.sq[i], { x: (i > 25 ? yx(i) - w : yx(i)).toFixed(1), y: Math.min(a, b).toFixed(1), width: w.toFixed(1), height: Math.abs(a - b).toFixed(1), opacity: s }); });
        d.l.setAttribute("d", line([[yx(0), yy(at(0))], [yx(29), yy(at(29))]])); d.l.setAttribute("opacity", sg(p, 0.04, 0.1)); say(d.a, "total red area: " + Math.round(S1 / S0 * 100) + "%"); d.a.setAttribute("opacity", s); say(d.b, k > 0.98 ? "best line: +0.0016 a year" : k > 0.02 ? "tilting the line…" : "a flat line"); d.b.setAttribute("opacity", sg(p, 0.06, 0.12));
      }
    },
    lines: {
      enter: function (c) { var d = c.data; chart(c, LB, [[0, "0", C.WALL], [0.1, "0.1"], [0.2, "0.2"]], ly, YRS.map(function (q) { return [lx(q[0]), q[1]]; })); d.q = each(function (r) { return { r: r, l: path(c, "", COL[r], 2.4), f: path(c, "", COL[r], 4.5, null, { "stroke-dasharray": "1 9" }), t: note(c, LB[1] + 14, 0, r, COL[r], 16, "start"), u: note(c, LB[1] + 14, 0, "", C.FG, 14, "start") }; }); c.caption("Average nitrate each year in each region, in mg/L"); },
      update: function (c, p) {
        var d = c.data, n = ease(sg(p, 0.02, 0.42)), k = ease(sg(p, 0.5, 0.72)); lit("lines", p); var L = []; d.q.forEach(function (q) { var f = reg(q.r), dim = k > 0.5 && q.r !== "Midwest"; q.l.setAttribute("d", line(part(yearly(q.r), n))); q.l.setAttribute("opacity", mix(1, 0.45, k)); q.f.setAttribute("d", line(part([[lx(0), ly(f.at(0))], [lx(29), ly(f.at(29))]], k))); q.f.setAttribute("opacity", k > 0 ? 1 : 0); L.push([ly(mix(D.year[q.r][29], f.at(29), k)), q]); say(q.t, k > 0.6 ? q.r + ": " + (q.r === "Midwest" ? "" : "flat") : q.r); say(q.u, k > 0.6 ? (q.r === "Midwest" ? FIT.Midwest[0] : FIT[q.r][1]) : ""); });
        spread(L, mix(F(21), F(42), k)).forEach(function (e) { var o = sg(n, 0.9, 1); set(e[1].t, { y: (e[0] + 3).toFixed(1), opacity: o }); set(e[1].u, { y: (e[0] + 3 + F(18)).toFixed(1), opacity: sg(k, 0.6, 1) }); });
      }
    },
    change: {
      enter: function (c) { slope(c); c.data.n = note(c, 400, 520, "", C.YELLOW, 20); c.caption("Median reading in each region, in mg/L"); },
      update: function (c, p) { lit("change", p); slopeAt(c, 0, ease(sg(p, 0.08, 0.5))); say(c.data.n, p > 0.6 ? "The Midwest more than tripled" : ""); }
    },
    spearman: {
      enter: function (c) {
        var d = c.data; path(c, "M" + MB[0] + "," + sy(50) + "H" + MB[1], C.WALL, 2, c.room, { "stroke-dasharray": "3 8" }); path(c, "M" + MB[0] + "," + MB[2] + "V" + MB[3] + "H" + MB[1], C.WALL, 2, c.room); [[0, "1990", "start"], [29, "2019", "end"]].forEach(function (q) { c.text(sx(q[0]), MB[3] + F(22), q[1], { fill: C.DIM, "font-size": F(14), "text-anchor": q[2] }); }); c.text(MB[0] + 8, MB[2] - 6, "higher ranks", { fill: C.DIM, "font-size": F(13) }); c.text(MB[0] + 8, MB[3] - 10, "lower ranks", { fill: C.DIM, "font-size": F(13) });
        d.l = each(function (r) { return path(c, "", COL[r], r === "Midwest" ? 4.5 : 2.8); }); d.gx = 580; var gy = d.gy = function (v) { return mix(290, 110, v); }; path(c, "M580,110V470", C.WALL, 3, c.room); [[1, "+1 always up"], [0, "0 no pattern"], [-1, "−1 always down"]].forEach(function (q) { path(c, "M570," + gy(q[0]) + "h20", C.WALL, 3, c.room); if (q[0]) c.text(600, gy(q[0]) + 5, q[1], { fill: C.DIM, "font-size": F(14) }); });
        d.m = each(function (r) { return { r: r, o: c.el("circle", { cx: 580, r: 8, fill: COL[r], stroke: C.INK, "stroke-width": 2.5 }), k: path(c, "", COL[r], 1.6), n: note(c, 612, 0, "", COL[r], 16, "start") }; }); c.caption("Each region’s average rank by year, and its score");
      },
      update: function (c, p) {
        var d = c.data, n = ease(sg(p, 0.02, 0.46)), k = ease(sg(p, 0.5, 0.78)), L = []; lit("spearman", p); R.forEach(function (r, i) { d.l[i].setAttribute("d", line(part(climb(r), n))); });
        d.m.forEach(function (q) { var v = RHO[q.r] * k; q.y = d.gy(v); set(q.o, { cy: q.y, opacity: sg(p, 0.46, 0.5) }); say(q.n, q.r + " " + (v < -0.004 ? "−" : "+") + Math.abs(v).toFixed(2)); L.push([q.y, q]); }); spread(L, F(21)).forEach(function (e) { var q = e[1]; set(q.n, { y: (e[0] + 5).toFixed(1), opacity: sg(k, 0.5, 0.9) }); q.k.setAttribute("d", "M588," + q.y.toFixed(1) + "L608," + e[0].toFixed(1)); q.k.setAttribute("opacity", sg(k, 0.5, 0.9)); });
      }
    },
    careful: {
      enter: function (c) {
        var d = c.data; path(c, "M" + RB[0] + "," + ry0(0) + "H" + RB[1], C.YELLOW, 3.4, c.room); YRS.forEach(function (q) { c.text(yx(q[0]), RB[3] + F(24), q[1], { fill: C.DIM, "font-size": F(14), "text-anchor": "middle" }); }); d.s = D.years.map(function (v, i) { return { l: path(c, "", C.BLUE, 5), o: c.el("circle", { cx: yx(i), r: 7, stroke: C.INK, "stroke-width": 1.5 }) }; });
        c.text(RB[0] + 4, ry0(0) - 12, "", { fill: C.YELLOW, "font-size": F(15) }); d.a = note(c, 100, 124, "above the line", C.DIM, 15, "start"); d.b = note(c, 100, 470, "below the line", C.DIM, 15, "start"); d.r = note(c, yx(29) + 8, 96, "2018 and 2019", C.RED, 17, "end"); d.n = note(c, 330, 172, "", C.YELLOW, 19); d.box = K.controls(c, K.seg("Which years to count", [["0", "Every year"], ["1", "Leave out 2018 and 2019"]], "0"), function (v) { d.mine = +v; }); c.caption("How far each year’s average sits from the trend line");
      },
      tick: function (c, t, p) {
        var d = c.data, on = d.mine === undefined ? (p > 0.6 ? 1 : 0) : d.mine, k = toward(d, "k", on, t), g = d.mine === undefined ? sg(p, 0, 0.32) : 1; K.press(d.box, on); lit("careful", p);
        d.s.forEach(function (q, i) { var e = (D.years[i] - mix(FULL.at(i), SHORT.at(i), k)) * ease(sg(g, i / 60, 0.5 + i / 60)), y = ry0(Math.min(e, 0.068)), hot = i > 27; q.l.setAttribute("d", "M" + yx(i).toFixed(1) + "," + ry0(0).toFixed(1) + "V" + y.toFixed(1)); var col = hot && p > 0.36 || hot && d.mine !== undefined ? C.RED : e < 0 ? C.PURPLE : C.BLUE, o = hot ? 1 - 0.8 * k : 1; set(q.l, { stroke: col, opacity: o }); set(q.o, { cy: y.toFixed(1), fill: col, opacity: o }); });
        d.r.setAttribute("opacity", d.mine === undefined ? sg(p, 0.36, 0.44) : 1); say(d.n, on ? "+0.0007 mg/L a year" : "+0.0016 mg/L a year");
      }
    },
    check: {
      enter: function (c) {
        var d = c.data; slope(c); d.cut = R.map(function (r, i) { var x = 60 + i * 178; c.el("rect", { x: x, y: 510, width: 150, height: 16, rx: 5, fill: "#2a2621" }); c.el("rect", { x: x, y: 510, width: 1.5 * D.ends[r].cut, height: 16, rx: 5, fill: COL[r] }); note(c, x, 510 + F(33), r, COL[r], 15, "start"); note(c, x, 510 + F(51), D.ends[r].cut + "% cut", C.FG, 14, "start"); return x; });
        d.box = K.controls(c, K.seg("Which readings to use", [["0", "After the trim"], ["1", "Every reading"]], "0"), function (v) { d.mine = +v; }); c.caption("Median reading in mg/L. Bars: how much of each region the trim cut.");
      },
      tick: function (c, t, p) { var d = c.data, on = d.mine === undefined ? (p > 0.45 ? 1 : 0) : d.mine; K.press(d.box, on); lit("check", p); slopeAt(c, toward(d, "k", on, t, 4), 1); }
    },
    answers: {
      id: "z", enter: function (c) { river(c); c.data.q = cards(c, [["Where?", "The Midwest has", "the most nitrate"], ["When?", "Spring overall,", "summer in the Midwest"], ["Getting worse?", "Yes in the Midwest,", "less sure elsewhere"]]); c.caption("The same river, with our three answers"); },
      update: function (c, p) { c.data.q.forEach(function (g, i) { K.show(g, p > 0.05 + i * 0.16); }); }, tick: function (c, t) { flow(c, t); }
    }
  });

  // ---------- Hand-offs ----------
  Walk.hand({
    merge: function (A, B, h, T) { fly(T, h, soak, function (q, i) { return [60 + q.ex * 250, rowY(R.indexOf(q.r)) - 26 + q.ey * 50]; }); },
    sift: function (A, B, h, T) { ROW.forEach(function (q, i) { T.rect(i, [50, rowY(i) - 34, 540, 66, 8], [100, 102 + i * 75, 600, 75, 4], ease(sg(h, 0.06, 0.8)), { col: [COL[q[3]], C.STEEL], o: pop(h) }); }); },
    sort: function (A, B, h, T) { fly(T, h, function (q, i) { return packed(i); }, function (q, i) { var s = D.sites[q.r], j = Math.floor(q.ex * 200) * 2; return [FX(s[j]), FY(s[j + 1])]; }, [6, 3]); },
    trim: function (A, B, h, T) { fly(T, h, function (q) { var s = D.sites[q.r], j = Math.floor(q.ex * 200) * 2; return [FX(s[j]), FY(s[j + 1])]; }, function (q) { return [ax(Math.pow(q.eu, 2.2) * 0.9), AB[3] - 4]; }, [3, 4.5]); },
    // the 16 bars that were kept stretch to fill the page
    shape: function (A, B, h, T) { var k = ease(sg(h, 0.06, 0.8)); for (var i = 0; i < 16; i++) { var n = Math.max(D.hist[i * 2], D.hist[i * 2 + 1]); T.rect(i, [ax(i * 0.02) + 1, ay(D.all[i]), 11.6, AB[3] - ay(D.all[i]), 2], [hx(i * 0.02) + 1.5, hy(n), 39, HB[3] - hy(n), 2], k, { col: C.BLUE, fill: C.BLUE, fo: 0.8, w: 1, o: pop(h) }); } },
    bell: function (A, B, h, T) { var P = [[HB[0], HB[3]]]; D.hist.forEach(function (n, i) { P.push([hx(i * 0.01 + 0.005), hy(n)]); }); T.line(0, P, pts(61, function (i) { return [mix(CB[0], CB[1], i / 60), cy(D.cdf[0].F[i])]; }), ease(sg(h, 0.06, 0.82)), { col: C.BLUE, w: [2, 4], o: pop(h) }); },
    regions: function (A, B, h, T) { fade3(B, h, 0.3, 0.7, TYP); var b = D.cdf[1]; fly(T, h, function (q) { var j = Math.floor(q.eu * 60); return [mix(CB[0], CB[1], j / 60), cy(b.F[j])]; }, function (q) { return near(B.data.v, q); }); },
    range: function (A, B, h, T) { fade3(A, h, 0.85, 0.45, A.data.h); R.forEach(function (r, i) { var s = S.spot(A.data.v, [AT[r][0], AT[r][1], TYP[r] * UP * (1 - ease(sg(h, 0, 0.45)))]), q = D.box[r]; T.rect(i, [s[0] - 34, s[1] - 14, 68, 28, 5], [vx(i) - 46, vy(q[3]), 92, vy(q[1]) - vy(q[3]), 5], ease(sg(h, 0.1, 0.82)), { col: COL[r], fill: COL[r], fo: 0.2, o: pop(h) }); }); },
    ranks: function (A, B, h, T) { R.forEach(function (r, i) { var q = D.box[r]; T.rect(i, [vx(i) - 46, vy(q[3]), 92, vy(q[1]) - vy(q[3]), 5], [LINE[0], ry(i) - 40, LINE[1] - LINE[0], 40, 2], ease(sg(h, 0.06 + i * 0.02, 0.78 + i * 0.02)), { col: COL[r], fill: COL[r], fo: [0.2, 0.12], o: pop(h) }); }); },
    pairs: function (A, B, h, T) { PAIR.forEach(function (q, i) { var a = R.indexOf(q[0]), b = R.indexOf(q[1]), k = ease(sg(h, 0.06 + i * 0.015, 0.76 + i * 0.015)); T.move(i * 2, [rx(D.rank[q[0]].avg / N), ry(a)], [pr[0] + 20, pY(i)], k, [8, 13], COL[q[0]], pop(h)); T.move(i * 2 + 1, [rx(D.rank[q[1]].avg / N), ry(b)], [pr[1] - 20, pY(i)], k, [8, 13], COL[q[1]], pop(h)); }); },
    months: function (A, B, h, T) { for (var i = 0; i < 12; i++) { var j = i >> 1, w = (pr[1] - pr[0]) * PAIR[j][2], a = i % 2 ? [pr[0] + w, pY(j) - 17, pr[1] - pr[0] - w, 34, 6] : [pr[0], pY(j) - 17, w, 34, 6]; T.rect(i, a, [mx(i), my(D.months[i]), 46, 470 - my(D.months[i]), 4], ease(sg(h, 0.06, 0.82)), { col: [COL[PAIR[j][i % 2]], C.BLUE], fill: [COL[PAIR[j][i % 2]], C.BLUE], fo: 0.7, w: 1, o: pop(h) }); } },
    seasons: function (A, B, h, T) { fade3(B, h, 0.3, 0.7, by(D.season, function (q) { return q[0]; })); fly(T, h, function (q) { var i = Math.floor(q.eu * 12); return [mx(i) + 6 + q.ex * 34, mix(my(D.months[i]) + 6, 466, q.ey)]; }, function (q) { return near(B.data.v, q); }); },
    fit: function (A, B, h, T) { fade3(A, h, 0.85, 0.45, A.data.h); for (var i = 0; i < 30; i++) { var q = DOT[i]; T.move(i, near(A.data.v, q), [yx(i), yy(D.years[i])], ease(sg(h, 0.1 + i * 0.006, 0.72 + i * 0.006)), [4.5, 6], [COL[q.r], C.BLUE], pop(h)); } },
    // the one line splits into four
    lines: function (A, B, h, T) { R.forEach(function (r, i) { T.line(i, [[yx(0), yy(FULL.at(0))], [yx(29), yy(FULL.at(29))]], [[lx(0), ly(D.year[r][0])], [lx(0) + 1, ly(D.year[r][0])]], ease(sg(h, 0.06 + i * 0.03, 0.76 + i * 0.03)), { col: COL[r], w: [4.5, 4], o: pop(h) }); }); },
    change: function (A, B, h, T) { R.forEach(function (r, i) { var f = reg(r), e = endpts(r, 0); T.line(i, [[lx(0), ly(f.at(0))], [lx(29), ly(f.at(29))]], [e[0], [e[0][0] + 1, e[0][1]]], ease(sg(h, 0.06, 0.82)), { col: COL[r], w: [4.5, 5], o: pop(h) }); }); },
    spearman: function (A, B, h, T) { R.forEach(function (r, i) { var s = climb(r)[0]; T.line(i, endpts(r, 0), [s, [s[0] + 1, s[1]]], ease(sg(h, 0.06, 0.82)), { col: COL[r], w: [4, 4], o: pop(h) }); }); },
    careful: function (A, B, h, T) { R.forEach(function (r, i) { T.line(i, climb(r), [[RB[0], ry0(0)], [RB[1], ry0(0)]], ease(sg(h, 0.06, 0.8)), { col: COL[r], w: [3, 3.4], o: Math.min(sg(h, 0, 0.12), i ? 1 - sg(h, 0.7, 0.85) : 1 - sg(h, 0.9, 1)) }); }); },
    check: function (A, B, h, T) { R.forEach(function (r, i) { T.line(i, [[mix(RB[0], RB[1], i / 4), ry0(0)], [mix(RB[0], RB[1], (i + 1) / 4), ry0(0)]], endpts(r, 0), ease(sg(h, 0.06, 0.82)), { col: COL[r], w: [3.4, 4], o: pop(h) }); }); },
    answers: function (A, B, h, T) { fly(T, h, function (q) { return U.to(endpts(q.r, 1)[0], endpts(q.r, 1)[1], q.eu); }, soak); }
  });
})();
