// Heat exchanger walkthrough. The simulation pictures are my own ANSYS results with the background taken out, and the
// line drawing uses their view and measurements, so the two line up. The curves are my hand calculation, solved for any speed.
(function () {
  var U = Walk.u, sg = U.seg, mix = U.mix, ease = U.ease, set = U.set, still = U.still;
  var BLUE = "#76c3ef", YELLOW = "#ecd77a", RED = "#ff7a9a", GREEN = "#62d2b0", PURPLE = "#b8a4f4", HOT = "#ff8a5c", COLD = "#5aa9f5",
      DIM = "#aaa296", FG = "#efe9df", EDGE = "#3a352f", WALL = "#5a534a", INK = "#12110f", STEEL = "#8f8a83";
  var IMG = "../../img/cfd-heat-exchanger/", NB = "\u00a0";
  ["temp-fast", "temp-slow", "cool-fast", "cool-slow", "warm-fast", "warm-slow", "speed-fast"].forEach(function (f) { new Image().src = IMG + f + ".webp"; });
  function F(n) { return U.phone.matches ? Math.round(n * 1.4) : n; } // text sizes: larger on a phone
  function path(c, d, color, w, g, more) { var a = { d: d, fill: "none", stroke: color, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }; for (var k in more) a[k] = more[k]; return c.el("path", a, g); }
  function note(c, x, y, str, color, size, anchor, g) { return c.text(x, y, str, { fill: color || FG, "font-size": F(size || 16), "text-anchor": anchor || "middle", stroke: INK, "stroke-width": 5, "paint-order": "stroke", "stroke-linejoin": "round" }, g); }
  function part(c, at) { var g = c.soft(c.el("g", {}), "opacity .45s"); g.style.opacity = 0; (c.data.parts = c.data.parts || []).push([at, g]); return g; }
  function showParts(c, p) { (c.data.parts || []).forEach(function (q) { q[1].style.opacity = p >= q[0] ? 1 : 0; }); }
  function line(p, shut) { return "M" + p.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join("L") + (shut ? "Z" : ""); }
  function loop(p) { // a closed shape as 141 evenly spaced points, so any shape can turn into any other
    var q = p.concat([p[0]]), L = [0], i, j = 0, o = []; for (i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    for (i = 0; i <= 140; i++) { var s = L[L.length - 1] * i / 140; while (j < q.length - 2 && L[j + 1] < s) j++; o.push(U.to(q[j], q[j + 1], L[j + 1] > L[j] ? (s - L[j]) / (L[j + 1] - L[j]) : 0)); }
    return o;
  }
  function box(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
  function ringPts(cx, cy, r) { var p = []; for (var i = 0; i < 72; i++) p.push([cx + r * Math.cos(i * Math.PI / 36 - Math.PI / 2), cy + r * Math.sin(i * Math.PI / 36 - Math.PI / 2)]); return p; }
  function panel(c, html) { var b = document.createElement("div"); b.className = "controls scene-html"; b.innerHTML = html; c.stage.appendChild(b); c.data.box = b; return b; }
  function press(b, on) { b.querySelectorAll("button").forEach(function (y) { y.setAttribute("aria-pressed", String(y === on)); }); }

  // The color scale ANSYS used, sampled every 1/14 of the way.
  var SCALE = ["#30123b", "#4145ab", "#4675ed", "#39a2fc", "#1bcfd4", "#24eca6", "#61fc6c", "#a4fc3b", "#d1e834", "#f3c63a", "#fe9b2d", "#f36315", "#d93806", "#b11901", "#7a0402"];
  function legend(c, lo, hi, unit, g) {
    var id = "sc" + Math.random().toString(36).slice(2, 8), d = c.el("linearGradient", { id: id }, g || c.front); SCALE.forEach(function (s, i) { c.el("stop", { offset: i / 14, "stop-color": s }, d); });
    c.el("rect", { x: 60, y: 532, width: 210, height: 14, rx: 4, fill: "url(#" + id + ")" }, g || c.front); return [note(c, 60, 524, lo + unit, FG, 14, "start", g), note(c, 270, 524, hi + unit, FG, 14, "end", g)];
  }

  // ---------- My hand calculation: the NTU-effectiveness method, with the report's numbers ----------
  var RHO = 1000, CP = 4180, UU = 1500, AREA = Math.PI * 1 * 10, AC = Math.PI / 4 * 0.84 * 0.84, AH = Math.PI / 4 * (2.34 * 2.34 - 1), TH = 95, TC = 12;
  function solve(v, area, hot) { // v: speed, area: times the real tube wall, hot: times the hot flow
    var Cc = RHO * v * AC * CP, Ch = RHO * v * AH * CP * (hot || 1), lo = Math.min(Cc, Ch), hi = Math.max(Cc, Ch), n = UU * AREA * (area || 1) / lo, r = lo / hi, e = Math.exp(-n * (1 - r)), eff = (1 - e) / (1 - r * e), q = eff * lo * (TH - TC);
    return { mc: RHO * v * AC, Cc: Cc, Ch: Ch, ntu: n, eff: eff, q: q, hot: TH - q / Ch, cold: TC + q / Cc };
  }
  function along(s, x) { // temperatures a fraction x of the way from the hot inlet
    var a = UU * AREA, d0 = TH - s.cold, m = 1 / s.Cc - 1 / s.Ch, Q = d0 * (Math.exp(a * m * x) - 1) / m; return [TH - Q / s.Ch, s.cold - Q / s.Cc];
  }
  var FAST = solve(0.5), SLOW = solve(0.05);

  // ---------- The exchanger, in the same view as the ANSYS pictures. Distances in meters ----------
  var K = 0.87, X0 = 72, Y0 = 72;
  function onPic(q) { return [X0 + q[0] * K, Y0 + q[1] * K]; } // a pixel of the trimmed picture
  function iso(x, y, z) { return onPic([45 + 65.05 * x - 65.05 * z, 106 + 37.55 * x - 75.1 * y + 37.55 * z]); }
  function ringX(x, r) { var p = []; for (var i = 0; i < 72; i++) { var a = i * Math.PI / 36; p.push(iso(x, r * Math.cos(a), r * Math.sin(a))); } return p; }
  function ringY(x, y, r) { var p = []; for (var i = 0; i < 72; i++) { var a = i * Math.PI / 36; p.push(iso(x + r * Math.cos(a), y, r * Math.sin(a))); } return p; }
  function sides(a, b) { // the two straight edges you see between two matching rings
    var u = [b[0][0] - a[0][0], b[0][1] - a[0][1]], n = [-u[1], u[0]], hi = 0, lo = 0; a.forEach(function (q, i) { var v = q[0] * n[0] + q[1] * n[1]; if (v > a[hi][0] * n[0] + a[hi][1] * n[1]) hi = i; if (v < a[lo][0] * n[0] + a[lo][1] * n[1]) lo = i; });
    return line([a[hi], b[hi]]) + line([a[lo], b[lo]]);
  }
  function exchanger(c, g) {
    function tubeOf(a, b, col, w, fill) { if (fill) c.el("path", { d: line(a, 1) + line(b, 1), fill: fill, "fill-opacity": 0.05 }, g); path(c, line(a, 1) + line(b, 1) + sides(a, b), col, w, g); }
    tubeOf(ringX(1, 1.25), ringX(9, 1.25), STEEL, 2); tubeOf(ringX(0, 0.5), ringX(10, 0.5), COLD, 2.2); tubeOf(ringY(2.2, 2.03, 0.5), ringY(2.2, 1.18, 0.5), HOT, 2); tubeOf(ringY(7.8, -2.01, 0.5), ringY(7.8, -1.18, 0.5), HOT, 2);
  }
  // Where a bit of water is, a fraction u of the way through. j sets which path it takes.
  function rnd(j) { var v = Math.sin(j * 127.1 + 11.7) * 43758.5; return v - Math.floor(v); }
  function coldAt(j, u) { var r = 0.36 * Math.sqrt(rnd(j)), a = rnd(j + 50) * 6.28; return iso(10 - 10 * u, r * Math.cos(a), r * Math.sin(a)); }
  function hotAt(j, u) {
    var dx = (rnd(j) - 0.5) * 0.7, dz = (rnd(j + 9) - 0.5) * 0.7, side = j % 2 ? 1 : -1, r = 0.72 + 0.4 * rnd(j + 3), top, v, a;
    if (u < 0.16) return iso(2.2 + dx, mix(2.05, r, u / 0.16), dz); if (u > 0.84) return iso(7.8 + dx, mix(-r, -2.05, (u - 0.84) / 0.16), dz);
    v = (u - 0.16) / 0.68; a = Math.PI * ease(v); top = Math.sin(a) * r * side; return iso(mix(2.2, 7.8, v) + dx, r * Math.cos(a), top + dz * (1 - Math.sin(a)));
  }

  // ---------- Simulation pictures ----------
  function picture(c, file, alt, clip) { var a = { href: IMG + file + ".webp", x: X0, y: Y0, width: 745 * K, height: 585 * K, role: "img", "aria-label": alt }; if (clip) a["clip-path"] = "url(#" + clip + ")"; return c.el("image", a, c.room); }
  function tag(c, g, x, y, name, does, col) {
    var f1 = F(16), f2 = F(13.5), W = Math.max(name.length * f1 * 0.56, does.length * f2 * 0.49) + 24, H = f1 + f2 + 22; x = Math.max(8, Math.min(792 - W, x - W / 2));
    c.el("rect", { x: x, y: y, width: W, height: H, rx: 9, fill: INK, opacity: 0.94, stroke: col, "stroke-width": 1.2 }, g);
    c.text(x + W / 2, y + 8 + f1 * 0.85, name, { fill: col, "font-size": f1, "font-weight": 600, "text-anchor": "middle" }, g); c.text(x + W / 2, y + 14 + f1 + f2 * 0.8, does, { fill: FG, "font-size": f2, "text-anchor": "middle" }, g);
  }
  function tour(c, pic, file, stops) { // stops at each marked part in turn, with the rest of the picture dimmed
    c.soft(pic, "opacity .4s"); var sets = stops.map(function (s, i) {
      var g = c.soft(c.el("g", {}), "opacity .4s"), id = "tr" + i + Math.random().toString(36).slice(2, 8); g.style.opacity = 0; c.el("path", { d: s.at.map(function (p) { return line(p, 1); }).join("") }, c.el("clipPath", { id: id }, g)); c.el("image", { href: IMG + file + ".webp", x: X0, y: Y0, width: 745 * K, height: 585 * K, "clip-path": "url(#" + id + ")", "aria-hidden": "true" }, g);
      s.at.forEach(function (p) { path(c, line(p, 1), INK, 6, g); path(c, line(p, 1), s.col, 3, g); }); tag(c, g, s.x, s.y, s.name, s.does, s.col); return g;
    });
    c.data.tour = function (p) { var on = p < 0.06 || p > 0.95 ? -1 : Math.min(stops.length - 1, Math.floor((p - 0.06) / 0.89 * stops.length)); pic.style.opacity = on < 0 ? 1 : 0.34; sets.forEach(function (g, i) { g.style.opacity = on === i ? 1 : 0; }); };
  }
  function cut(x0, x1, y0, y1) { return [iso(x0, y0, 0), iso(x1, y0, 0), iso(x1, y1, 0), iso(x0, y1, 0)]; } // a patch of the slice the pictures show

  // Two pictures of the same view, with a divider to drag between them.
  function wipe(c, pairs, labels) {
    var d = c.data, id = "wp" + Math.random().toString(36).slice(2, 8); d.clipA = c.el("rect", { x: 0, y: 0, width: 800, height: 600 }, c.el("clipPath", { id: id + "a" }, c.room)); d.clipB = c.el("rect", { x: 800, y: 0, width: 800, height: 600 }, c.el("clipPath", { id: id + "b" }, c.room));
    d.pics = pairs.map(function (q) { return [picture(c, q[0], q[2], id + "a"), picture(c, q[1], q[3], id + "b")]; });
    d.bar = path(c, "", FG, 2); d.knob = c.el("circle", { r: 9, fill: FG, stroke: INK, "stroke-width": 3 }); d.la = note(c, 0, 0, labels[0], YELLOW, 16, "end"); d.lb = note(c, 0, 0, labels[1], GREEN, 16, "start");
    d.wipe = function (k) { // k = 1: all of the first picture; 0: all of the second
      var x = 60 + 690 * k; d.clipA.setAttribute("width", x); d.clipB.setAttribute("x", x); d.bar.setAttribute("d", "M" + x + ",64 V592"); set(d.knob, { cx: x, cy: 578 }); set(d.la, { x: x - 14, y: 88, opacity: k < 0.18 ? 0 : 1 }); set(d.lb, { x: x + 14, y: 88, opacity: k > 0.82 ? 0 : 1 });
      var o = k > 0.985 || k < 0.015 ? 0 : 1; d.bar.setAttribute("opacity", o); d.knob.setAttribute("opacity", o); if (k > 0.985) set(d.la, { x: 744, y: 88 }); if (k < 0.015) set(d.lb, { x: 590, y: 88 });
    };
  }

  function degrees(v) { return v.toFixed(1) + NB + "°C"; }

  Walk.define({
    // ---------- 01 ----------
    exchanger: {
      enter: function (c) {
        exchanger(c, c.room); c.data.dots = []; for (var i = 0; i < 74; i++) c.data.dots.push(c.el("circle", { r: i < 30 ? 4 : 4.4 }, c.room)); var q;
        q = iso(2.2, 2.1, 0); note(c, q[0] + 52, q[1] + 10, "hot water in, 95" + NB + "°C", HOT, 16, "start"); q = iso(10, 0, 0); note(c, 770, q[1] + 66, "cold in, 12" + NB + "°C", COLD, 16, "end");
        var a = part(c, 0.15); q = iso(7.8, -2.1, 0); note(c, q[0] - 50, q[1] + 6, "hot water out", HOT, 16, "end", a); q = iso(0, 0, 0); note(c, 60, q[1] + 78, "cold", COLD, 16, "middle", a); note(c, 60, q[1] + 78 + F(20), "out", COLD, 16, "middle", a);
        var b = part(c, 0.45); note(c, 610, 190, "the two streams run", FG, 16, "middle", b); note(c, 610, 190 + F(20), "in opposite directions", FG, 16, "middle", b); c.caption("Drawn from the same view and proportions as my ANSYS model");
      },
      update: function (c, p) { showParts(c, p); },
      tick: function (c, t) { c.data.dots.forEach(function (n, i) { var cold = i < 30, u = (rnd(i + 200) + (still() ? 0 : t * (cold ? 0.07 : 0.055))) % 1, q = cold ? coldAt(i, u) : hotAt(i, u), o = Math.min(1, u * 14, (1 - u) * 14); set(n, { cx: q[0].toFixed(1), cy: q[1].toFixed(1), fill: cold ? U.hexMix("#3f7df0", "#42d3e0", u) : U.hexMix("#ff5a3c", "#ffa04a", u), opacity: (cold ? 0.95 : 0.8) * o }); }); }
    },

    // ---------- 02 ----------
    wall: {
      enter: function (c) {
        var S = 118, x = 262, y = 316, i; c.data.S = [x, y, S]; c.el("circle", { cx: x, cy: y, r: 1.25 * S, fill: STEEL }, c.room); c.data.shell = c.el("circle", { cx: x, cy: y, r: 1.17 * S, fill: "#3b1a12" }, c.room); c.data.mol = []; for (i = 0; i < 90; i++) c.data.mol.push(c.el("circle", { r: 4 }, c.room));
        c.el("circle", { cx: x, cy: y, r: 0.5 * S, fill: "#b9764a" }, c.room); c.el("circle", { cx: x, cy: y, r: 0.42 * S, fill: "#0f2342" }, c.room); for (i = 0; i < 26; i++) c.data.mol.push(c.el("circle", { r: 4 }, c.room));
        c.data.rays = []; for (i = 0; i < 10; i++) c.data.rays.push(path(c, "", YELLOW, 3)); note(c, x, y + 5, "cold", FG, 16); note(c, x, y - 0.84 * S + 5, "hot", FG, 16);
        note(c, x, y + 1.25 * S + F(24), "looking down the tube", DIM, 14); var a = part(c, 0.1), b = part(c, 0.36), d = part(c, 0.62);
        [[a, 150, "8 cm of wall", "between the two streams", "#e0a070"], [b, 270, "31.4 m² of it", "a 1 m wide tube, 10 m long", YELLOW], [d, 390, "1,500 watts", "per m² for each °C of difference", GREEN]].forEach(function (q) { c.text(470, q[1], q[2], { fill: q[4], "font-size": F(24), "font-weight": 600 }, q[0]); c.text(470, q[1] + F(22), q[3], { fill: DIM, "font-size": F(U.phone.matches ? 13.5 : 15) }, q[0]); });
        c.caption("End view, to scale. The 1,500 W/m²·K was given in the assignment");
      },
      update: function (c, p) { showParts(c, p); },
      tick: function (c, t) {
        var q = c.data.S, s = still() ? 0 : t; c.data.mol.forEach(function (n, i) { var hot = i < 90, r = hot ? mix(0.56, 1.12, Math.sqrt(rnd(i))) : 0.36 * Math.sqrt(rnd(i)), a = rnd(i + 70) * 6.28, j = hot ? 5 : 2; set(n, { cx: (q[0] + r * q[2] * Math.cos(a) + j * Math.sin(s * (hot ? 7 : 3) + i * 9)).toFixed(1), cy: (q[1] + r * q[2] * Math.sin(a) + j * Math.cos(s * (hot ? 6 : 2.6) + i * 5)).toFixed(1), fill: hot ? HOT : COLD, opacity: 0.85 }); });
        c.data.rays.forEach(function (n, i) { var a = (i + 0.5) * Math.PI / 5, u = still() ? 0.5 : (t * 0.6 + rnd(i)) % 1, r = mix(0.68, 0.34, u) * q[2], e = r + 11, x = Math.cos(a), y = Math.sin(a); set(n, { d: "M" + (q[0] + e * x).toFixed(1) + "," + (q[1] + e * y).toFixed(1) + "L" + (q[0] + r * x).toFixed(1) + "," + (q[1] + r * y).toFixed(1), opacity: Math.min(1, u * 5, (1 - u) * 5) }); });
      }
    },

    // ---------- 03 ----------
    setup: {
      enter: function (c) {
        c.data.run = [[190, "0.5 m/s", YELLOW, 20], [390, "0.05 m/s", GREEN, 200]].map(function (q, j) {
          c.el("rect", { x: 80, y: q[0], width: 640, height: 74, rx: 8, fill: "#0f1a2c", stroke: WALL, "stroke-width": 2 }, c.room); var f = c.el("rect", { x: 82, y: q[0] + 2, width: 0, height: 70, rx: 6, fill: COLD, "fill-opacity": 0.55 }), d = []; for (var i = 0; i < 22; i++) d.push(c.el("circle", { r: 4, fill: "#cfe6ff" }));
          c.text(80, q[0] - 14, q[1], { fill: q[2], "font-size": F(20), "font-weight": 600 }); return { y: q[0], T: q[3], f: f, d: d, out: c.text(720, q[0] - 14, "", { fill: FG, "font-size": F(17), "text-anchor": "end" }) };
        });
        path(c, "M80,506 H720 M80,498 V514 M720,498 V514", DIM, 1.6); note(c, 400, 534, "10 m", DIM, 15); c.data.clock = c.text(400, 100, "", { "font-size": F(24), "font-weight": 600, "text-anchor": "middle" }); c.caption("How far water gets at each inlet speed");
      },
      update: function (c, p) {
        var s = p < 0.4 ? 20 * sg(p, 0.05, 0.4) : 20 + 180 * sg(p, 0.45, 0.93); c.data.clock.textContent = Math.round(s) + (Math.round(s) === 1 ? " second" : " seconds");
        c.data.run.forEach(function (r) { var k = Math.min(1, s / r.T); r.f.setAttribute("width", 636 * k); r.out.textContent = k >= 1 ? "through in " + r.T + " s" : (10 * k).toFixed(1) + " m in"; r.d.forEach(function (n, i) { var u = (rnd(i + r.y) + s / r.T) % 1; set(n, { cx: 90 + 616 * u, cy: r.y + 12 + 50 * rnd(i + 31), opacity: u < k ? 0.85 : 0 }); }); });
      }
    },

    // ---------- 04 ----------
    handcalc: {
      ROWS: [["water through the tube", "277 kg/s", "27.7 kg/s"], ["heat that warms it 1" + NB + "°C", "1.16 MW", "0.116 MW"], ["NTU, wall against flow", "0.041", "0.407"], ["share of the possible heat", "4.0%", "32.7%"], ["heat that crosses", "3.82 MW", "3.14 MW"], ["hot water leaves at", "94.5" + NB + "°C", "90.7" + NB + "°C"], ["cold water leaves at", "15.3" + NB + "°C", "39.1" + NB + "°C"]],
      enter: function (c) {
        c.data.head = [[430, "0.5 m/s", YELLOW], [610, "0.05 m/s", GREEN]].map(function (q) { c.el("rect", { x: q[0], y: 66, width: 160, height: 44, rx: 9, fill: INK, stroke: q[2], "stroke-width": 2 }); c.text(q[0] + 80, 66 + 22 + F(6), q[1], { fill: q[2], "font-size": F(18), "font-weight": 600, "text-anchor": "middle" }); return box(q[0], 66, 160, 44); });
        this.ROWS.forEach(function (r, i) { var y = 156 + i * 64, g = part(c, 0.05 + i * 0.12), last = i === 6; path(c, "M30,150 H770".replace("150", y + 22), EDGE, 1, g); c.text(30, y + 2, r[0], { fill: last ? FG : DIM, "font-size": F(16.5), "font-weight": last ? 600 : 400 }, g); [510, 690].forEach(function (x, j) { c.text(x, y + 2, r[j + 1], { fill: i > 4 ? j ? GREEN : YELLOW : FG, "font-size": F(last ? 23 : 19), "font-weight": i > 4 ? 600 : 400, "text-anchor": "middle" }, g); }); });
        c.caption("My hand calculation, start to finish");
      },
      update: function (c, p) { showParts(c, p); }
    },

    // ---------- 05 ----------
    profile: {
      B: [90, 116, 740, 500],
      X: function (x) { return mix(this.B[0], this.B[2], x); }, Y: function (t) { return mix(this.B[3], this.B[1], t / 100); },
      curve: function (v) { var s = solve(v), h = [], k = [], i; for (i = 0; i <= 50; i++) { var q = along(s, i / 50); h.push([this.X(i / 50), this.Y(q[0])]); k.push([this.X(i / 50), this.Y(q[1])]); } return { s: s, hot: h, cold: k }; },
      enter: function (c) {
        var self = this, d = c.data, b = this.B, t; d.u = 0; d.mine = false; for (t = 0; t <= 100; t += 20) { path(c, "M" + b[0] + "," + this.Y(t) + " H" + b[2], EDGE, 1); c.text(b[0] - 9, this.Y(t) + 5, t, { fill: DIM, "font-size": F(13), "text-anchor": "end" }); }
        c.text(b[0], b[1] - 10, "°C", { fill: DIM, "font-size": F(13) }); c.text(b[0], b[3] + F(20), "hot end", { fill: DIM, "font-size": F(13) }); c.text(b[2], b[3] + F(20), "cold end", { fill: DIM, "font-size": F(13), "text-anchor": "end" });
        d.gap = c.el("path", { fill: PURPLE, "fill-opacity": 0.1 }); d.hot = path(c, "", HOT, 4); d.cold = path(c, "", COLD, 4); d.dh = c.el("circle", { r: 7, fill: HOT }); d.dc = c.el("circle", { r: 7, fill: COLD }); d.th = note(c, b[2] - 12, 0, "", HOT, 16, "end"); d.tc = note(c, b[0] + 14, 0, "", COLD, 16, "start"); path(c, "M610,330 h60 m-10,-7 l10,7 l-10,7", HOT, 2.4); path(c, "M670,368 h-60 m10,-7 l-10,7 l10,7", COLD, 2.4); d.q = c.text(400, 556, "", { "font-size": F(17), "text-anchor": "middle", fill: PURPLE });
        panel(c, '<label>water speed <b class="v"></b><input type="range" min="0" max="1" step="0.005" value="0" aria-label="Water speed"></label>').querySelector("input").addEventListener("input", function (e) { d.mine = true; d.u = +e.target.value; self.draw(c); }); c.caption("My hand calculation along the exchanger, with the same 1,500 W/m²·K at every speed");
      },
      draw: function (c) {
        var d = c.data, v = 0.5 * Math.pow(0.1, d.u), q = d.now = this.curve(v), n = 50; d.hot.setAttribute("d", line(q.hot)); d.cold.setAttribute("d", line(q.cold)); d.gap.setAttribute("d", line(q.hot.concat(q.cold.slice().reverse()), 1)); set(d.dh, { cx: q.hot[n][0], cy: q.hot[n][1] }); set(d.dc, { cx: q.cold[0][0], cy: q.cold[0][1] });
        d.th.textContent = "hot leaves at " + degrees(q.s.hot); d.th.setAttribute("y", q.hot[n][1] + F(28)); d.tc.textContent = "cold leaves at " + degrees(q.s.cold); d.tc.setAttribute("y", q.cold[0][1] - 16); d.q.textContent = "heat crossing the wall: " + (q.s.q / 1e6).toFixed(2) + " MW"; d.box.querySelector(".v").textContent = v.toFixed(v < 0.0995 ? 3 : 2).replace(/0$/, function (z) { return v < 0.0995 ? "" : z; }) + " m/s"; d.box.querySelector("input").value = d.u;
      },
      update: function (c, p) { if (!c.data.mine) c.data.u = ease(sg(p, 0.15, 0.8)); this.draw(c); }
    },

    // ---------- 06 ----------
    temperature: {
      enter: function (c) {
        var pic = picture(c, "temp-fast", "ANSYS temperature contours at 0.5 meters per second: dark, cold water in the center tube, hot water around it turning from red to green along the shell"); c.data.leg = legend(c, "12", "94", NB + "°C");
        tour(c, pic, "temp-fast", [
          { at: [cut(1.75, 2.65, 1.1, 2)], col: RED, name: "Hot water comes in", does: "at 95" + NB + "°C", x: 470, y: 86 },
          { at: [cut(2.7, 8.95, 0.56, 1.2)], col: YELLOW, name: "It cools along the shell", does: "from about 90" + NB + "°C to about 55" + NB + "°C", x: 610, y: 190 },
          { at: [cut(1.05, 8.95, 0.32, 0.52), cut(1.05, 8.95, -0.52, -0.32)], col: GREEN, name: "The action is at the wall", does: "hot to cold across one thin band", x: 610, y: 190 },
          { at: [cut(1.2, 9.9, -0.26, 0.26)], col: BLUE, name: "The core barely warms", does: "the water is gone before the heat gets there", x: 560, y: 190 }]);
        c.caption("My ANSYS result at 0.5 m/s: a slice down the middle");
      },
      update: function (c, p) { c.data.tour(p); }
    },

    // ---------- 07 ----------
    slow: {
      enter: function (c) {
        var self = this, d = c.data; d.k = 1; d.mine = false; wipe(c, [["temp-fast", "temp-slow", "Temperature slice at 0.5 meters per second", "Temperature slice at 0.05 meters per second: nearly the whole exchanger has reached one middle temperature"]], ["0.5 m/s", "0.05 m/s"]); d.leg = legend(c, "12", "94", NB + "°C");
        panel(c, '<label>drag to compare<input type="range" min="0" max="1" step="0.005" value="1" aria-label="Compare the fast run with the slow run"></label>').querySelector("input").addEventListener("input", function (e) { d.mine = true; d.k = 1 - e.target.value; self.draw(c); }); c.caption("Two ANSYS runs, one color scale");
      },
      draw: function (c) { c.data.wipe(c.data.k); c.data.box.querySelector("input").value = 1 - c.data.k; },
      update: function (c, p) { if (!c.data.mine) c.data.k = p < 0.6 ? 1 - ease(sg(p, 0.1, 0.55)) : 0.5 * ease(sg(p, 0.65, 0.9)); this.draw(c); }
    },

    // ---------- 08 ----------
    bands: {
      SAY: [["cool", "10", "30"], ["warm", "70", "90"]],
      enter: function (c) {
        var self = this, d = c.data; d.k = 1; d.i = 0; d.mine = d.pick = false; wipe(c, [["cool-fast", "cool-slow", "Water between 10 and 30 degrees at 0.5 meters per second fills the whole tube", "At 0.05 meters per second only the first stretch of the tube is still under 30 degrees"], ["warm-fast", "warm-slow", "Water between 70 and 90 degrees at 0.5 meters per second reaches about halfway along the shell", "At 0.05 meters per second only the inlet pipe is still above 70 degrees"]], ["0.5 m/s", "0.05 m/s"]); d.leg = legend(c, "10", "30", NB + "°C");
        var b = panel(c, '<div class="seg" role="group" aria-label="Temperature range"><button type="button" data-i="0" aria-pressed="true">Still cold</button><button type="button" data-i="1" aria-pressed="false">Still hot</button></div><label>drag to compare<input type="range" min="0" max="1" step="0.005" value="1" aria-label="Compare the fast run with the slow run"></label>');
        b.querySelector("input").addEventListener("input", function (e) { d.mine = true; d.k = 1 - e.target.value; self.draw(c); }); b.addEventListener("click", function (e) { var x = e.target.closest("button[data-i]"); if (x) { d.pick = d.mine = true; d.i = +x.dataset.i; self.draw(c); } }); c.caption("The same two runs, zoomed in to one band of temperatures");
      },
      draw: function (c) { var d = c.data, self = this; d.wipe(d.k); d.box.querySelector("input").value = 1 - d.k; d.pics.forEach(function (q, j) { q.forEach(function (n) { n.setAttribute("visibility", j === d.i ? "visible" : "hidden"); }); }); d.leg[0].textContent = self.SAY[d.i][1] + NB + "°C"; d.leg[1].textContent = self.SAY[d.i][2] + NB + "°C"; press(d.box, d.box.querySelector('[data-i="' + d.i + '"]')); },
      update: function (c, p) { var d = c.data; if (!d.pick) d.i = p < 0.5 ? 0 : 1; if (!d.mine) { var u = p < 0.5 ? p / 0.5 : (p - 0.5) / 0.5; d.k = 1 - ease(sg(u, 0.25, 0.75)); } this.draw(c); }
    },

    // ---------- 09 ----------
    velocity: {
      enter: function (c) {
        var pic = picture(c, "speed-fast", "ANSYS streamlines at 0.5 meters per second: fast blue lines spiral through the tube while slow purple lines curl around it in the shell"); c.data.leg = legend(c, "0", "3.3", " m/s");
        tour(c, pic, "speed-fast", [
          { at: [cut(0.6, 9.8, -0.5, 0.5)], col: BLUE, name: "The tube is the fast lane", does: "about 0.6 m/s through the middle", x: 580, y: 190 },
          { at: [cut(2.8, 8.9, 0.6, 1.25), cut(1.1, 7.2, -1.25, -0.6)], col: PURPLE, name: "The shell water drifts", does: "most of it near 0.2 m/s, curling around the tube", x: 590, y: 118 },
          { at: [cut(1.7, 2.7, 1.1, 2.05), cut(7.3, 8.3, -2.05, -1.1)], col: HOT, name: "In at one end, out at the other", does: "it speeds up again in the narrow pipes", x: 560, y: 150 }]);
        c.caption("My ANSYS streamlines at 0.5 m/s. Color is speed");
      },
      update: function (c, p) { c.data.tour(p); }
    },

    // ---------- 10 ----------
    differ: {
      // Halfway along: the hand calculation, then the simulation's color in the middle of each stream, read off its scale.
      V: [["cold, 0.5 m/s", along(FAST, 0.5)[1], 14], ["cold, 0.05 m/s", along(SLOW, 0.5)[1], 54], ["hot, 0.5 m/s", along(FAST, 0.5)[0], 71], ["hot, 0.05 m/s", along(SLOW, 0.5)[0], 56]],
      X: [165, 325, 530, 690], Y: function (t) { return mix(492, 120, t / 100); },
      enter: function (c) {
        var self = this, t; for (t = 0; t <= 100; t += 20) { path(c, "M76," + this.Y(t) + " H770", EDGE, 1); c.text(68, this.Y(t) + 5, t, { fill: DIM, "font-size": F(13), "text-anchor": "end" }); } c.text(76, 104, "°C", { fill: DIM, "font-size": F(13) });
        c.data.bars = this.V.map(function (q, i) { var x = self.X[i], g = q[0].split(", "); c.text(x, 492 + F(20), g[0], { fill: i > 1 ? HOT : COLD, "font-size": F(15), "font-weight": 600, "text-anchor": "middle" }); c.text(x, 492 + F(20) + F(18), g[1], { fill: DIM, "font-size": F(13), "text-anchor": "middle" }); return [c.el("rect", { x: x - 54, width: 48, rx: 4, fill: YELLOW }), c.el("rect", { x: x + 6, width: 48, rx: 4, fill: BLUE }), note(c, x - 30, 0, "", YELLOW, 15), note(c, x + 30, 0, "", BLUE, 15)]; });
        c.el("rect", { x: 250, y: 62, width: 14, height: 14, rx: 3, fill: YELLOW }); c.text(272, 75, "by hand", { "font-size": F(15) }); c.el("rect", { x: 400, y: 62, width: 14, height: 14, rx: 3, fill: BLUE }); c.text(422, 75, "ANSYS, read by color", { "font-size": F(15) }); c.caption(U.phone.matches ? "Halfway along. ANSYS values are approximate" : "Halfway along the exchanger. The ANSYS values are approximate, read by color in the middle of each stream");
      },
      update: function (c, p) { var self = this; c.data.bars.forEach(function (b, i) { var q = self.V[i], a = q[1] * ease(sg(p, 0.02 + i * 0.05, 0.22 + i * 0.05)), k = q[2] * ease(sg(p, 0.42 + i * 0.05, 0.62 + i * 0.05)); set(b[0], { y: self.Y(a), height: 492 - self.Y(a) }); set(b[1], { y: self.Y(k), height: 492 - self.Y(k) }); set(b[2], { y: self.Y(a) - 8, opacity: a > 0.995 * q[1] ? 1 : 0 }); set(b[3], { y: self.Y(k) - 8, opacity: k > 0.995 * q[2] ? 1 : 0 }); b[2].textContent = a.toFixed(1); b[3].textContent = "~" + Math.round(k); }); }
    },

    // ---------- 11 ----------
    change: {
      B: [90, 116, 740, 470], X: function (a) { return mix(this.B[0], this.B[2], (a - 1) / 19); }, Y: function (t) { return mix(this.B[3], this.B[1], t / 100); },
      enter: function (c) {
        var self = this, d = c.data, b = this.B, t; d.a = 1; d.f = 1; d.mine = false; for (t = 0; t <= 100; t += 20) { path(c, "M" + b[0] + "," + this.Y(t) + " H" + b[2], EDGE, 1); c.text(b[0] - 9, this.Y(t) + 5, t, { fill: DIM, "font-size": F(13), "text-anchor": "end" }); } [1, 5, 10, 15, 20].forEach(function (v) { c.text(self.X(v), b[3] + F(19), v + "×", { fill: DIM, "font-size": F(13), "text-anchor": "middle" }); });
        c.text(b[2], b[3] + F(19) + F(17), "tube wall area", { fill: DIM, "font-size": F(13), "text-anchor": "end" }); c.text(b[0], b[1] - 10, "°C, leaving", { fill: DIM, "font-size": F(13) }); d.floor = path(c, "", RED, 2, null, { "stroke-dasharray": "7 6" }); d.hot = path(c, "", HOT, 4); d.cold = path(c, "", COLD, 4); d.dh = c.el("circle", { r: 8, fill: HOT, stroke: INK, "stroke-width": 2 }); d.dc = c.el("circle", { r: 8, fill: COLD, stroke: INK, "stroke-width": 2 });
        d.lf = note(c, b[2] - 6, 0, "", RED, 15, "end"); d.sh = c.text(b[0], 556, "", { fill: HOT, "font-size": F(18), "font-weight": 600 }); d.sc = c.text(b[0], 556 + F(22), "", { fill: COLD, "font-size": F(18), "font-weight": 600 });
        var h = panel(c, '<div class="seg" role="group" aria-label="Hot water flow"><button type="button" data-f="1" aria-pressed="true">Same hot flow</button><button type="button" data-f="0.5" aria-pressed="false">Half the hot flow</button></div><label>tube area <b class="v"></b><input type="range" min="1" max="20" step="0.1" value="1" aria-label="Tube wall area"></label>');
        h.querySelector("input").addEventListener("input", function (e) { d.mine = true; d.a = +e.target.value; self.draw(c); }); h.addEventListener("click", function (e) { var x = e.target.closest("button[data-f]"); if (x) { d.f = +x.dataset.f; press(h, x); self.draw(c); } }); c.caption("My hand calculation at 0.05 m/s, with a bigger exchanger");
      },
      draw: function (c) {
        var d = c.data, self = this, h = [], k = [], a, s = solve(0.05, d.a, d.f), floor = TH - (TH - TC) * s.Cc / s.Ch; for (a = 1; a <= 20.001; a += 0.25) { var q = solve(0.05, a, d.f); h.push([this.X(a), this.Y(q.hot)]); k.push([this.X(a), this.Y(q.cold)]); }
        d.hot.setAttribute("d", line(h)); d.cold.setAttribute("d", line(k)); d.floor.setAttribute("d", "M" + this.B[0] + "," + this.Y(floor) + " H" + this.B[2]); set(d.dh, { cx: this.X(d.a), cy: this.Y(s.hot) }); set(d.dc, { cx: this.X(d.a), cy: this.Y(s.cold) }); d.lf.textContent = "the hot water can't leave below " + floor.toFixed(1) + NB + "°C"; d.lf.setAttribute("y", this.Y(floor) + F(24));
        d.sh.textContent = "hot leaves at " + degrees(s.hot); d.sc.textContent = "cold leaves at " + degrees(s.cold); d.box.querySelector(".v").textContent = d.a.toFixed(d.a < 10 ? 1 : 0) + "×"; d.box.querySelector("input").value = d.a;
      },
      update: function (c, p) { if (!c.data.mine) c.data.a = 1 + 19 * ease(sg(p, 0.15, 0.85)); this.draw(c); }
    }
  });

  // ---------- Between steps ----------
  function go(h) { return ease(sg(h, 0.05, 0.86)); }
  var H = {
    wall: function (A, B, h, T) { var q = B.data.S, k = go(h); T.line(0, loop(ringX(9, 1.25)), loop(ringPts(q[0], q[1], 1.21 * q[2])), k, { col: STEEL, w: [2, 9], o: 1 - sg(h, 0.88, 1) }); T.line(1, loop(ringX(10, 0.5)), loop(ringPts(q[0], q[1], 0.46 * q[2])), k, { col: [COLD, "#b9764a"], w: [2.2, 9], o: 1 - sg(h, 0.88, 1) }); },
    setup: function (A, B, h, T) { var q = A.data.S, k = go(h), a = loop(ringPts(q[0], q[1], 0.46 * q[2])); T.line(0, a, loop(box(80, 190, 640, 74)), k, { col: ["#b9764a", WALL], w: [9, 2] }); T.line(1, a, loop(box(80, 390, 640, 74)), k, { col: ["#b9764a", WALL], w: [9, 2] }); },
    handcalc: function (A, B, h, T) { [[190, YELLOW], [390, GREEN]].forEach(function (q, i) { T.line(i, loop(box(80, q[0], 640, 74)), loop(B.data.head[i]), go(h), { col: [WALL, q[1]], w: 2 }); }); },
    profile: function (A, B, h, T) { var n = B.data.now, k = go(h), a = 156 + 5 * 64, b = a + 64, e = n.hot[50], f = n.cold[0]; T.hide(B.data.dh, B.data.dc, B.data.hot, B.data.cold); T.line(0, [[460, a], [560, a]], n.hot, k, { col: [YELLOW, HOT], w: [2, 4], o: sg(h, 0, 0.2) }); T.line(1, [[460, b], [560, b]], n.cold, k, { col: [YELLOW, COLD], w: [2, 4], o: sg(h, 0, 0.2) }); T.move(0, [560, a], e, k, 7, HOT, sg(h, 0, 0.2)); T.move(1, [460, b], f, k, 7, COLD, sg(h, 0, 0.2)); },
    temperature: function (A, B, h, T) { var n = A.data.now, k = go(h), o = 1 - sg(h, 0.86, 1); T.hide(A.data.hot, A.data.cold, A.data.dh, A.data.dc); T.line(0, n.hot, [iso(1.05, 0.9, 0), iso(8.95, 0.9, 0)], k, { col: HOT, w: [4, 14], o: o }); T.line(1, n.cold, [iso(0.1, 0, 0), iso(9.95, 0, 0)], k, { col: COLD, w: [4, 24], o: o }); },
    slow: function () { }, bands: function () { }, velocity: function () { },
    differ: function (A, B, h, T) { var k = go(h), a = [iso(5, 0, 0), iso(5.2, 0, 0), iso(5, 0.9, 0), iso(5.2, 0.9, 0)]; [165, 325, 530, 690].forEach(function (x, i) { T.move(i, a[i], [x, 490], k, [11, 5], i > 1 ? HOT : COLD, Math.min(sg(h, 0, 0.12), 1 - sg(h, 0.9, 1))); }); },
    change: function (A, B, h, T) { var k = go(h), s = B.sc; T.hide(B.data.dh, B.data.dc); T.move(0, [660, A.sc.Y(A.sc.V[3][1])], [s.X(1), s.Y(SLOW.hot)], k, 8, [YELLOW, HOT]); T.move(1, [295, A.sc.Y(A.sc.V[1][1])], [s.X(1), s.Y(SLOW.cold)], k, 8, [YELLOW, COLD]); }
  };
  H.slow.hold = true; Walk.hand(H);
})();
