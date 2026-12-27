// Wind tunnel walkthrough. The tunnel, the models and the airflow are drawn as illustrations; every number
// (drag, lift and pressure coefficients, forces) comes from the five lab reports.
(function () {
  var U = Walk.u, sg = U.seg, mix = U.mix, ease = U.ease, set = U.set, still = U.still;
  var BLUE = "#76c3ef", YELLOW = "#ecd77a", RED = "#ff7a9a", GREEN = "#62d2b0", PURPLE = "#b8a4f4",
      DIM = "#aaa296", FG = "#efe9df", EDGE = "#3a352f", WALL = "#5a534a", INK = "#12110f", CARD = "#1b1916", NB = "\u00a0", MINUS = "\u2212";
  function F(n) { return U.phone.matches ? Math.round(n * 1.4) : n; } // text sizes: larger on a phone
  function num(v, d) { var s = Math.abs(v).toFixed(d); return (v < 0 && +s ? MINUS : "") + s; }
  function line(p, shut) { return "M" + p.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join("L") + (shut ? "Z" : ""); }
  function path(c, d, color, w, g, more) { var a = { d: d, fill: "none", stroke: color, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }; for (var k in more) a[k] = more[k]; return c.el("path", a, g); }
  function note(c, x, y, str, color, size, anchor, g) { return c.text(x, y, str, { fill: color || FG, "font-size": F(size || 16), "text-anchor": anchor || "middle", stroke: INK, "stroke-width": 5, "paint-order": "stroke", "stroke-linejoin": "round" }, g); }
  function low(n, str) { // "C_p" with the p set as a real subscript
    if (n.lowText === str) return n; n.lowText = str; n.textContent = "";
    str.split(/_(\w)/).forEach(function (w, i) { if (!w) return; var t = document.createElementNS("http://www.w3.org/2000/svg", "tspan"); t.textContent = w; if (i % 2) { t.setAttribute("font-size", "70%"); t.setAttribute("dy", "0.3em"); } else if (i) t.setAttribute("dy", "-0.21em"); n.appendChild(t); }); return n;
  }
  function same(n) { return n; }
  function big(c, x, y, str, color, size, anchor, g) { return (/_\w/.test(str) ? low : same)(c.text(x, y, str, { fill: color || FG, "font-size": F(size || 24), "font-weight": 600, "text-anchor": anchor || "start" }, g), str); }
  function part(c, at) { var g = c.soft(c.el("g", {}), "opacity .45s"); g.style.opacity = 0; (c.data.parts = c.data.parts || []).push([at, g]); return g; }
  function showParts(c, p) { (c.data.parts || []).forEach(function (q) { q[1].style.opacity = p >= q[0] ? 1 : 0; }); }
  function loop(p) { // a closed shape as 141 evenly spaced points, so any shape can turn into any other
    var q = p.concat([p[0]]), L = [0], i, j = 0, o = []; for (i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    for (i = 0; i <= 140; i++) { var s = L[L.length - 1] * i / 140; while (j < q.length - 2 && L[j + 1] < s) j++; o.push(U.to(q[j], q[j + 1], L[j + 1] > L[j] ? (s - L[j]) / (L[j + 1] - L[j]) : 0)); }
    return o;
  }
  function box(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
  function panel(c, html) { var b = document.createElement("div"); b.className = "controls scene-html"; b.innerHTML = html; c.stage.appendChild(b); c.data.box = b; return b; }
  function press(b, on) { b.querySelectorAll("button").forEach(function (y) { y.setAttribute("aria-pressed", String(y === on)); }); }
  function seg(label, items) { return '<div class="seg" role="group" aria-label="' + label + '">' + items.map(function (it, i) { return '<button type="button" data-v="' + it[0] + '" aria-pressed="' + (i === 0) + '">' + it[1] + "</button>"; }).join("") + "</div>"; }
  function onSeg(b, fn) { b.addEventListener("click", function (e) { var x = e.target.closest("button[data-v]"); if (x) { press(b, x); fn(x.dataset.v); } }); }

  // ---------- Data from the reports ----------
  // EFS III Lab 6: drag coefficient of each 50 mm model, with the dummy stem's drag subtracted.
  var SPEEDS = [15, 20, 25, 30, 35], RHO = 1.199, FRONT = Math.PI / 4 * 0.05 * 0.05;
  var CD = { plate: [1.56, 1.52, 1.47, 1.35, 1.40], stream: [0.076, 0.0428, 0.0411, 0.0951, -0.0629] };
  function force(k, i) { return CD[k][i] * 0.5 * RHO * SPEEDS[i] * SPEEDS[i] * FRONT; } // newtons, the same formula run backwards

  // Aero Lab 1, at 20 m/s: [angle °, lift N, drag N, C_L, C_D, L/D]. Forces from the balance; coefficients
  // and L/D calculated from those forces (null where the drag read exactly zero).
  var TIPS = {
    plate: { name: "End plate", color: BLUE, rows: [
      [-4.7, -1.14, 0.19, -0.30, 0.05, -6.00], [-3.8, -0.82, -0.06, -0.21, -0.02, 13.67], [-3.1, -0.79, 0.07, -0.21, 0.02, -11.29],
      [-1.9, -0.49, -0.01, -0.13, 0.00, 49.00], [-1.1, -0.13, 0.00, -0.03, 0.00, null], [-0.1, 0.55, 0.02, 0.14, 0.01, 27.50],
      [1.0, 0.25, -0.16, 0.07, -0.04, -1.56], [2.0, 0.64, -0.03, 0.17, -0.01, -21.33], [2.9, 0.76, -0.10, 0.20, -0.03, -7.60],
      [4.0, 1.02, -0.07, 0.27, -0.02, -14.57], [5.0, 1.20, -0.03, 0.31, -0.01, -40.00], [6.0, 1.38, 0.00, 0.36, 0.00, null],
      [7.0, 1.61, 0.03, 0.42, 0.01, 53.67], [8.0, 2.01, -0.05, 0.52, -0.01, -40.20], [9.0, 2.16, 0.01, 0.56, 0.00, 216.00],
      [10.0, 2.40, 0.05, 0.63, 0.01, 48.00], [11.0, 2.64, 0.06, 0.69, 0.02, 44.00], [12.0, 2.72, 0.18, 0.71, 0.05, 15.11],
      [13.0, 2.93, 0.26, 0.76, 0.07, 11.27], [14.0, 3.09, 0.29, 0.81, 0.08, 10.66], [15.0, 3.49, 0.20, 0.91, 0.05, 17.45],
      [16.0, 3.60, 0.29, 0.94, 0.08, 12.41], [17.0, 3.68, 0.42, 0.96, 0.11, 8.76], [18.0, 3.26, 0.79, 0.85, 0.21, 4.13],
      [19.0, 3.19, 0.87, 0.83, 0.23, 3.67], [20.0, 3.07, 0.98, 0.80, 0.26, 3.13]] },
    raked: { name: "Raked winglet", color: YELLOW, rows: [
      [-5.0, -1.67, 0.30, -0.35, 0.06, -5.57], [-4.0, -1.43, 0.30, -0.30, 0.06, -4.77], [-2.9, -1.10, 0.29, -0.23, 0.06, -3.79],
      [-1.8, -0.72, 0.26, -0.15, 0.05, -2.77], [-0.9, -0.39, 0.29, -0.08, 0.06, -1.34], [0.2, -0.04, 0.25, -0.01, 0.05, -0.16],
      [1.1, 0.26, 0.27, 0.05, 0.06, 0.96], [1.9, 0.52, 0.24, 0.11, 0.05, 2.17], [3.1, 0.93, 0.25, 0.19, 0.05, 3.72],
      [4.0, 1.19, 0.25, 0.25, 0.05, 4.76], [5.1, 1.54, 0.28, 0.32, 0.06, 5.50], [6.0, 1.77, 0.33, 0.37, 0.07, 5.36],
      [7.0, 2.15, 0.20, 0.45, 0.04, 10.75], [8.1, 2.42, 0.23, 0.50, 0.05, 10.52], [9.1, 2.76, 0.24, 0.58, 0.05, 11.50],
      [9.9, 2.98, 0.29, 0.62, 0.06, 10.28], [11.1, 3.27, 0.34, 0.68, 0.07, 9.62], [12.0, 3.55, 0.36, 0.74, 0.08, 9.86],
      [12.9, 3.77, 0.44, 0.79, 0.09, 8.57], [13.9, 4.01, 0.49, 0.84, 0.10, 8.18], [15.1, 4.32, 0.53, 0.90, 0.11, 8.15],
      [16.0, 4.44, 0.58, 0.93, 0.12, 7.66], [17.0, 3.77, 1.06, 0.79, 0.22, 3.56], [18.0, 3.59, 1.17, 0.75, 0.24, 3.07],
      [19.0, 3.47, 1.27, 0.72, 0.26, 2.73], [20.0, 3.34, 1.33, 0.70, 0.28, 2.51]] }
  };
  function at(k, u) { // readings between two rows, for a smooth sweep
    var r = TIPS[k].rows, i = Math.min(r.length - 2, Math.max(0, Math.floor(u))), f = U.clamp(u - i); return [0, 1, 2, 3, 4].map(function (j) { return mix(r[i][j], r[i + 1][j], f); });
  }

  // Aero Lab 2: pressure coefficient at each tap (x/c along the chord), upper taps 1-19, lower taps 2-20.
  var X = { up: [0.005, 0.025, 0.076, 0.127, 0.253, 0.413, 0.605, 0.676, 0.813, 0.914], lo: [0.010, 0.051, 0.102, 0.152, 0.274, 0.396, 0.518, 0.640, 0.762, 0.864] };
  var ANG = [0, 8, 12, 16], CP = [
    { up: [0.630, -0.084, -0.336, -0.420, -0.336, -0.294, -0.126, -0.126, -0.084, 0.168], lo: [0.294, -0.336, -0.336, -0.378, -0.336, -0.126, -0.126, -0.168, -0.084, 0.042] },
    { up: [0.798, 0.588, 0.714, 0.546, 0.336, 0.126, -0.042, 0.126, 0.042, 0.210], lo: [-3.193, -2.815, -1.471, -1.387, -0.924, -0.546, -0.336, -0.336, -0.126, 0.000] },
    { up: [0.084, 0.546, 0.840, 0.756, 0.462, 0.252, 0.000, 0.168, 0.042, 0.168], lo: [-4.202, -3.277, -1.765, -1.597, -0.966, -0.546, -0.252, -0.252, -0.126, -0.084] },
    { up: [1.050, 0.798, 0.798, 0.588, 0.336, 0.126, 0.000, -0.042, -0.210, -0.168], lo: [-0.588, -0.714, -0.588, -0.630, -0.630, -0.420, -0.588, -0.714, -0.672, -0.630] }];

  // Aero Lab 3, at 20 m/s: the angle and the lift (N) of each model airplane, straight from the balance.
  var PLANES = {
    low: { color: BLUE, a: [-5.2, -4.1, -2.8, -1.9, -1.1, -0.2, 1.0, 2.0, 3.1, 4.0, 4.9, 6.0, 6.9, 7.9, 9.0, 9.9, 11.0, 12.0, 12.9, 13.9, 14.9, 15.9, 17.1, 18.0, 19.1, 20.0], L: [-1.78, -0.98, -1.12, -0.74, -0.44, -0.05, 0.34, 0.63, 0.89, 1.11, 1.37, 1.64, 1.86, 2.12, 2.39, 2.59, 2.70, 2.85, 2.96, 3.14, 2.89, 2.81, 2.56, 2.47, 2.44, 2.43] },
    high: { color: YELLOW, a: [-5.1, -3.9, -2.9, -1.9, -0.9, 0.0, 1.0, 1.9, 2.9, 4.0, 5.0, 5.9, 6.9, 7.9, 9.1, 10.1, 11.1, 12.0, 13.0, 13.9, 15.0, 16.0, 17.1, 18.1, 19.0, 20.0], L: [-1.87, -1.66, -1.54, -1.34, -1.07, -0.81, -0.54, -0.20, 0.23, 0.56, 0.83, 1.07, 1.33, 1.52, 1.86, 2.08, 2.33, 2.57, 2.76, 2.98, 3.21, 3.41, 3.58, 3.74, 3.18, 3.18] }
  };

  // Aero Lab 4, at 33 m/s, every degree from -5 to 15: lift coefficient and drag (N) with the flap at each angle.
  var FLAP = [
    { f: 0, color: GREEN, cl: [-0.07, -0.06, 0.09, 0.10, 0.13, 0.28, 0.29, 0.40, 0.46, 0.47, 0.39, 0.40, 0.47, 0.40, 0.34, 0.39, 0.35, 0.35, 0.46, 0.47, 0.46], D: [-2.08, -3.11, -3.54, -3.62, -3.89, -4.58, -4.48, -3.79, -3.41, -3.43, -3.97, -3.74, -3.63, -4.03, -3.98, -3.34, -3.13, -2.59, -2.23, -2.05, -1.96] },
    { f: 22.5, color: PURPLE, cl: [0.35, 0.45, 0.52, 0.63, 0.73, 0.86, 0.98, 1.06, 1.13, 1.21, 1.29, 1.39, 1.45, 1.51, 1.58, 1.14, 1.73, 1.81, 1.89, 1.94, 2.00], D: [1.98, 1.70, 1.86, 1.89, 2.28, 2.35, 2.61, 2.71, 2.94, 2.87, 2.95, 3.54, 3.70, 3.46, 4.49, 1.92, 5.15, 5.83, 6.29, 6.78, 7.71] },
    { f: 45, color: RED, cl: [0.86, 0.96, 1.06, 1.14, 1.27, 1.48, 1.41, 1.77, 1.82, 2.37, 2.12, 2.41, 2.31, 2.21, 1.80, 2.51, 2.53, 2.46, 2.54, 2.43, 2.43], D: [6.29, 6.57, 6.64, 6.72, 6.92, 7.14, -13.90, -2.38, -4.50, -1.43, -2.61, -5.32, -2.69, -2.97, 6.39, 2.21, 5.49, 3.26, 4.09, 6.20, -0.01] }];

  // ---------- Drawing helpers ----------
  // A cambered airfoil (illustration only): upper and lower surface points at x/c.
  function foil(xc) {
    var m = 0.02, p = 0.4, t = 0.12, yt = 5 * t * (0.2969 * Math.sqrt(xc) - 0.126 * xc - 0.3516 * xc * xc + 0.2843 * xc * xc * xc - 0.1036 * xc * xc * xc * xc), k = xc < p ? m / (p * p) : m / ((1 - p) * (1 - p));
    var yc = xc < p ? k * (2 * p * xc - xc * xc) : k * (1 - 2 * p + 2 * p * xc - xc * xc), th = Math.atan(2 * k * (p - xc));
    return { up: [xc - yt * Math.sin(th), yc + yt * Math.cos(th)], lo: [xc + yt * Math.sin(th), yc - yt * Math.cos(th)] };
  }
  // Foil frame o = {cx, cy, chord, piv (x/c it turns about), a (degrees, nose up)}.
  function put(o, x, y) { var a = o.a * Math.PI / 180, lx = (x - o.piv) * o.chord, ly = y * o.chord; return [o.cx + lx * Math.cos(a) + ly * Math.sin(a), o.cy + lx * Math.sin(a) - ly * Math.cos(a)]; }
  function foilPts(o) { var up = [], lo = [], i; for (i = 0; i <= 40; i++) { var s = foil((1 - Math.cos(Math.PI * i / 40)) / 2); up.push(put(o, s.up[0], s.up[1])); lo.push(put(o, s.lo[0], s.lo[1])); } return up.reverse().concat(lo.slice(1)); }
  function flapPts(o, deg) { // the same wing with the last 30% of it hinged down by deg degrees
    var h = 0.7, up = [], lo = [], a = -deg * Math.PI / 180, y0 = (foil(h).up[1] + foil(h).lo[1]) / 2;
    function turn(q) { if (q[0] <= h) return put(o, q[0], q[1]); var x = q[0] - h, y = q[1] - y0; return put(o, h + x * Math.cos(a) - y * Math.sin(a), y0 + x * Math.sin(a) + y * Math.cos(a)); }
    for (var i = 0; i <= 60; i++) { var s = foil((1 - Math.cos(Math.PI * i / 60)) / 2); up.push(turn(s.up)); lo.push(turn(s.lo)); } return up.reverse().concat(lo.slice(1));
  }
  function skin(o, xc, side) { // a surface point and the direction straight out of it
    var a = foil(Math.max(0.0005, xc - 0.002))[side], b = foil(xc + 0.002)[side], p = foil(xc)[side], tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty), n = side === "up" ? [-ty / L, tx / L] : [ty / L, -tx / L], s = put(o, p[0], p[1]), e = put(o, p[0] + n[0], p[1] + n[1]), M = Math.hypot(e[0] - s[0], e[1] - s[1]);
    return { x: s[0], y: s[1], nx: (e[0] - s[0]) / M, ny: (e[1] - s[1]) / M };
  }
  function drop(x, y, h) { // a streamlined body, round nose at x - h
    var p = [], i; for (i = 0; i <= 16; i++) { var a = Math.PI / 2 + Math.PI * i / 16; p.push([x + h * Math.cos(a), y - h * Math.sin(a)]); }
    p.reverse(); for (i = 1; i <= 14; i++) { var u = i / 14; p.push([x + 3.4 * h * u, y - h * Math.pow(1 - u, 1.15) * (1 + 0.6 * u)]); } for (i = 13; i >= 1; i--) { var v = i / 14; p.push([x + 3.4 * h * v, y + h * Math.pow(1 - v, 1.15) * (1 + 0.6 * v)]); } return p;
  }
  function arrow(c, color, w, g) { g = c.el("g", {}, g); return { g: g, l: c.el("line", { stroke: color, "stroke-width": w, "stroke-linecap": "round" }, g), h: c.el("path", { fill: color }, g), w: w }; }
  function aim(a, x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy); if (L < 3) { a.g.setAttribute("opacity", 0); return; }
    var ux = dx / L, uy = dy / L, hl = Math.min(L * 0.6, 4 + a.w * 2.4), hw = 2.5 + a.w * 1.3, bx = x2 - ux * hl, by = y2 - uy * hl; a.g.setAttribute("opacity", 1);
    set(a.l, { x1: x1.toFixed(1), y1: y1.toFixed(1), x2: bx.toFixed(1), y2: by.toFixed(1) }); a.h.setAttribute("d", line([[x2, y2], [bx - uy * hw, by + ux * hw], [bx + uy * hw, by - ux * hw]], 1));
  }
  // A chart: box [x, y, w, h], ranges, tick values, axis names. Returns the scales.
  function chart(c, b, xr, yr, xt, yt, xl, yl, dx, dy, g) {
    var S = { X: function (v) { return b[0] + (v - xr[0]) / (xr[1] - xr[0]) * b[2]; }, Y: function (v) { return b[1] + b[3] - (v - yr[0]) / (yr[1] - yr[0]) * b[3]; } };
    xt.forEach(function (v) { path(c, "M" + S.X(v) + "," + b[1] + "v" + b[3], EDGE, 1, g); c.text(S.X(v), b[1] + b[3] + F(18), num(v, dx || 0), { fill: DIM, "font-size": F(13), "text-anchor": "middle" }, g); });
    yt.forEach(function (v) { path(c, "M" + b[0] + "," + S.Y(v) + "h" + b[2], v === 0 ? WALL : EDGE, v === 0 ? 1.6 : 1, g); c.text(b[0] - 9, S.Y(v) + 5, num(v, dy || 0), { fill: DIM, "font-size": F(13), "text-anchor": "end" }, g); });
    if (xl) c.text(b[0] + b[2], b[1] + b[3] + F(18) + F(17), xl, { fill: DIM, "font-size": F(13), "text-anchor": "end" }, g); if (yl) low(c.text(b[0] - 6, b[1] - 11, yl, { fill: FG, "font-size": F(14) }, g), yl);
    return S;
  }
  // Air as drifting dots. Each lane bends around the body at (bx, by); a blunt body leaves a churning wake.
  function flow(c, n, y0, y1, x0, x1, g) { var f = { x0: x0, x1: x1, p: [], g: c.el("g", {}, g || c.room) }; for (var i = 0; i < n; i++) f.p.push({ lane: y0 + (y1 - y0) * ((0.5 + i * 0.5698403) % 1), x: x0 + (x1 - x0) * ((0.5 + i * 0.7548777) % 1), s: i * 1.7, n: c.el("circle", { r: 2.3, fill: BLUE }, f.g) }); return f; }
  function drift(f, dt, t, speed, bend) {
    f.p.forEach(function (q) { q.x += speed * dt; if (q.x > f.x1) q.x -= f.x1 - f.x0; var y = bend ? bend(q.x, q.lane, t, q.s) : q.lane; set(q.n, { cx: q.x.toFixed(1), cy: y.toFixed(1), opacity: (0.62 * Math.min(1, (q.x - f.x0) / 40, (f.x1 - q.x) / 40)).toFixed(2) }); });
  }
  function around(bx, by, h, ahead, behind, wake) {
    return function (x, lane, t, s) {
      var d = lane - by, ad = Math.abs(d), y = lane + (d >= 0 ? 1 : -1) * h * Math.exp(-ad / (1.3 * h)) * Math.exp(-Math.pow((x - bx) / (x < bx ? ahead : behind), 2));
      if (wake && x > bx && x < bx + wake && ad < h * 1.25) y += Math.sin(t * 5 + s * 3 + x * 0.06) * h * 0.45 * Math.min(1, (x - bx) / 40) * (1 - (x - bx) / wake); return y;
    };
  }
  function overWing(o, cl, stalled) { // air passing a wing: bent down behind it, and churning above it once it stalls
    var b = around(o.cx + (0.5 - o.piv) * o.chord, o.cy, 14, 70, 80, 0);
    return function (x, lane, t, s) { var y = b(x, lane, t, s), d = lane - o.cy, u = x - o.cx; y -= cl * 24 * Math.exp(-Math.abs(d) / 150) * (u < 0 ? Math.exp(-u * u / 14400) : 1 - 1.5 * Math.min(1, u / 260)); if (stalled && d < 6 && d > -75 && u > -20) y += Math.sin(t * 6 + s * 3 + x * 0.07) * 14 * stalled * Math.min(1, (u + 20) / 60); return y; };
  }
  function blow(c, t, list) { var dt = c.data.last === undefined || still() ? 0 : Math.min(0.05, t - c.data.last); c.data.last = t; list.forEach(function (q) { drift(q[0], dt, still() ? 0 : t, q[1], q[2]); }); }

  // The drawings that steps hand to each other.
  var ROOM = box(190, 170, 370, 190), SCALE = box(285, 412, 180, 44), CUBE = box(95, 190, 170, 170), RULE = box(330, 120, 420, 92);
  var PLATE = box(246, 114, 10, 104), DROP = drop(262, 424, 52);
  var WINGS = { low: [[50, 286], [370, 286], [370, 300], [50, 300]], high: [[430, 200], [750, 200], [750, 214], [430, 214]] };
  var PLAN = { plate: [[110, 150], [240, 150], [240, 358], [110, 358]], raked: [[480, 150], [610, 150], [610, 431], [565, 431], [480, 358]] };

  Walk.define({
    // ---------- 01 ----------
    tunnel: {
      enter: function (c) {
        var o = c.data.o = { cx: 375, cy: 268, chord: 150, piv: 0.4, a: 8 };
        path(c, "M30,105 C110,105 130,170 190,170 L560,170 L720,150", WALL, 3, c.room); path(c, "M30,425 C110,425 130,360 190,360 L560,360 L720,380", WALL, 3, c.room); c.data.f = flow(c, 80, 180, 350, 30, 716);
        c.el("rect", { x: 722, y: 140, width: 46, height: 250, rx: 8, fill: CARD, stroke: WALL, "stroke-width": 2 }, c.room); c.data.fan = path(c, "", DIM, 5, c.room); path(c, "M375,280 V412", WALL, 6, c.room);
        path(c, line(ROOM, 1), BLUE, 1.6, null, { "stroke-dasharray": "7 6" }); c.el("path", { d: line(foilPts(o), 1), fill: FG }); path(c, line(SCALE, 1), GREEN, 2, null, { fill: INK }); note(c, 375, 412 + 22 + F(5), "force balance", GREEN, 16);
        note(c, 375, 156, "test section", BLUE, 16); note(c, 36, 90, "air in", DIM, 16, "start"); note(c, 745, 128, "fan", DIM, 16);
        [["the drag", "of two shapes", PURPLE], ["the lift", "of a wing", YELLOW], ["the pressure", "on its surface", RED], ["two model", "airplanes", GREEN], ["a wing", "with a flap", BLUE]].forEach(function (q, i) { var h = part(c, 0.1 + 0.15 * i), x = 84 + 158 * i; big(c, x, 522, "lab " + (i + 1), q[2], 19, "middle", h); [q[0], q[1]].forEach(function (w, j) { c.text(x, 522 + F(21) * (j + 1), w, { fill: FG, "font-size": F(15), "text-anchor": "middle" }, h); }); });
        c.caption("Illustration of the tunnel");
      },
      update: function (c, p) { showParts(c, p); },
      tick: function (c, t) { blow(c, t, [[c.data.f, 190, overWing(c.data.o, 0.5, 0)]]); var d = "", s = still() ? 0 : t * 14 % 44; for (var i = 0; i < 6; i++) { var y = 156 + (i * 44 + s) % 224; if (y < 352) d += "M733," + y.toFixed(1) + " l24,16 "; } c.data.fan.setAttribute("d", d); }
    },

    // ---------- 02 ----------
    coef: {
      enter: function (c) {
        path(c, "M95,190 l48,-44 h170 l-48,44 M313,146 v170 l-48,44", BLUE, 2.4, c.room); c.el("path", { d: line(CUBE, 1), fill: BLUE, "fill-opacity": 0.1, stroke: BLUE, "stroke-width": 2.4 }); c.data.f = []; for (var i = 0; i < 40; i++) c.data.f.push(c.el("circle", { r: 2.4, fill: BLUE, opacity: 0.6 }, c.room));
        note(c, 180, 268, "1.2 kg", FG, 26); note(c, 180, 268 + F(22), "of air", DIM, 15); note(c, 180, 360 + F(24), "one cubic meter", DIM, 15);
        path(c, line(RULE, 1), YELLOW, 2, null, { fill: INK }); c.text(540, 166 + F(9), "C = F ÷ (½ ρ V² S)", { "font-size": F(27), "font-weight": 600, "text-anchor": "middle" });
        [["F", "the force on the model", RED], ["ρ", "the air’s density, 1.199 kg/m³", BLUE], ["V", "how fast the air moves", GREEN], ["S", "the size of the model", PURPLE]].forEach(function (q, i) { var g = part(c, 0.1 + 0.14 * i), y = 268 + i * 48; big(c, 350, y, q[0], q[2], 24, "middle", g); c.text(382, y, q[1], { fill: FG, "font-size": F(16) }, g); });
        var h = part(c, 0.68); c.text(400, 500, "ρ = p ÷ RT = 101,325 ÷ (287 × 294.5) = 1.199 kg/m³", { fill: BLUE, "font-size": F(U.phone.matches ? 14 : 18), "text-anchor": "middle" }, h); c.text(400, 500 + F(24), "from the room’s pressure and temperature", { fill: DIM, "font-size": F(14), "text-anchor": "middle" }, h); c.caption("How a force becomes a coefficient");
      },
      update: function (c, p) { showParts(c, p); },
      tick: function (c, t) { var s = still() ? 0 : t; c.data.f.forEach(function (n, i) { var a = (0.5 + i * 0.5698403) % 1, b = (0.5 + i * 0.7548777) % 1; set(n, { cx: (103 + 154 * a + 6 * Math.sin(s * 2 + i * 3)).toFixed(1), cy: (198 + 154 * b + 6 * Math.cos(s * 1.7 + i * 5)).toFixed(1) }); }); }
    },

    // ---------- 03 ----------
    shapes: {
      enter: function (c) {
        var d = c.data; d.f = [flow(c, 70, 72, 262, 30, 770), flow(c, 70, 330, 518, 30, 770)]; path(c, "M250,218 V288 M300,474 V548", WALL, 7, c.room); path(c, "M30,60 H770 M30,276 H770 M30,318 H770 M30,532 H770", EDGE, 2, c.room);
        c.el("path", { d: line(PLATE, 1), fill: FG }); c.el("path", { d: line(DROP, 1), fill: FG }); note(c, 60, 52 + F(34), "flat plate", PURPLE, 18, "start"); note(c, 60, 310 + F(34), "streamlined", GREEN, 18, "start");
        var g = part(c, 0.25), h = part(c, 0.5); note(c, 520, 172, "the air breaks away", PURPLE, 17, "middle", g); note(c, 520, 172 + F(21), "and leaves a big wake", PURPLE, 17, "middle", g); note(c, 600, 410, "the air closes", GREEN, 17, "middle", h); note(c, 600, 410 + F(21), "back up behind it", GREEN, 17, "middle", h); c.caption("Illustration of the airflow. Both models are 50 mm across");
      },
      update: function (c, p) { showParts(c, p); },
      tick: function (c, t) { blow(c, t, [[c.data.f[0], 200, around(251, 166, 52, 24, 90, 330)], [c.data.f[1], 200, around(290, 424, 46, 60, 95, 0)]]); }
    },

    // ---------- 04 ----------
    drag: {
      B: [100, 128, 630, 370],
      pts: function (k, m) { var b = this.B; return SPEEDS.map(function (v, i) { return [b[0] + (v - 12) / 26 * b[2], b[1] + b[3] - (mix(force(k, i), CD[k][i], m) + 0.2) / 2.4 * b[3]]; }); },
      enter: function (c) {
        var self = this, d = c.data, b = this.B; d.m = 0; d.mine = false; d.S = chart(c, b, [12, 38], [-0.2, 2.2], SPEEDS, [0, 0.5, 1, 1.5, 2], "air speed (m/s)", "", 0, 1); d.name = c.text(b[0] - 6, b[1] - 11, "", { "font-size": F(15) });
        d.L = [["plate", PURPLE], ["stream", GREEN]].map(function (q) { return { k: q[0], l: path(c, "", q[1], 3.5), d: SPEEDS.map(function () { return c.el("circle", { r: 6, fill: q[1], stroke: INK, "stroke-width": 2 }); }), t: note(c, 0, 0, q[0] === "plate" ? "flat plate" : "streamlined", q[1], 17, "end") }; });
        var h = panel(c, seg("Show", [["0", "Force"], ["1", "Coefficient"]])); onSeg(h, function (v) { d.mine = true; d.go = +v; if (still()) { d.m = d.go; self.draw(c); } }); c.caption("My team’s measurements, with the stem’s own drag taken out");
      },
      draw: function (c) {
        var d = c.data, self = this; d.L.forEach(function (q) { var p = self.pts(q.k, d.m); q.l.setAttribute("d", line(p)); p.forEach(function (a, i) { set(q.d[i], { cx: a[0], cy: a[1] }); }); set(q.t, { x: p[4][0], y: q.k === "plate" ? Math.min(p[4][1], p[3][1]) - 18 : p[3][1] - 22 }); });
        d.name.textContent = d.m < 0.5 ? "drag force (N)" : "drag coefficient"; press(d.box, d.box.querySelector('[data-v="' + (d.m < 0.5 ? 0 : 1) + '"]'));
      },
      update: function (c, p) { if (!c.data.mine) c.data.m = ease(sg(p, 0.35, 0.65)); this.draw(c); },
      tick: function (c) { var d = c.data; if (d.mine && d.go !== undefined && Math.abs(d.go - d.m) > 0.002) { d.m += (d.go - d.m) * 0.14; if (Math.abs(d.go - d.m) < 0.004) d.m = d.go; this.draw(c); } }
    },

    // ---------- 05 ----------
    tips: {
      enter: function (c) {
        path(c, "M70,150 H290 M440,150 H660", WALL, 6, c.room); note(c, 300, 155, "wall", DIM, 14, "start"); note(c, 670, 155, "wall", DIM, 14, "start"); c.el("path", { d: line(PLAN.plate, 1), fill: FG, "fill-opacity": 0.16, stroke: BLUE, "stroke-width": 3 }); c.el("path", { d: line(PLAN.raked, 1), fill: FG, "fill-opacity": 0.16, stroke: YELLOW, "stroke-width": 3 });
        var g = part(c, 0.12), h = part(c, 0.4), k = part(c, 0.65); path(c, "M98,358 H252", BLUE, 11, g); path(c, "M480,358 L565,431 H610", YELLOW, 8, h); big(c, 175, 474, "End plate", BLUE, 20, "middle", g); c.text(175, 474 + F(22), "a flat cap on the tip", { fill: DIM, "font-size": F(15), "text-anchor": "middle" }, g); big(c, 548, 474, "Raked winglet", YELLOW, 20, "middle", h); c.text(548, 474 + F(22), "a swept-back tip", { fill: DIM, "font-size": F(15), "text-anchor": "middle" }, h);
        note(c, 175, 250, "0.016 m²", FG, 21, "middle", k); note(c, 546, 270, "0.020 m²", FG, 21, "middle", k); path(c, "M110,128 H240 M110,122 V134 M240,122 V134", DIM, 1.6, g); note(c, 175, 114, "100 mm", DIM, 15, "middle", g); var a = arrow(c, DIM, 2.4); aim(a, 318, 256, 398, 256); note(c, 358, 240, "air", DIM, 15); c.caption("The wing from above. Tip shapes are illustrations, sized to the areas I used");
      },
      update: function (c, p) { showParts(c, p); }
    },

    // ---------- 06 ----------
    lift: {
      B: [90, 408, 420, 128], TIP: "raked",
      enter: function (c) {
        var self = this, d = c.data; d.o = { cx: 270, cy: 245, chord: 230, piv: 0.25, a: 0 }; d.k = "raked"; d.u = 5; d.mine = false; path(c, "M40,112 H760 M40,360 H760", EDGE, 2, c.room); d.f = flow(c, 90, 120, 352, 40, 760);
        d.foil = c.el("path", { fill: "#2a2621", stroke: FG, "stroke-width": 2.4 }); d.L = arrow(c, GREEN, 6); d.D = arrow(c, RED, 6); d.lt = note(c, 0, 0, "lift", GREEN, 17, "end"); d.dt = note(c, 0, 0, "drag", RED, 17, "start");
        d.S = chart(c, this.B, [-6, 21], [-0.45, 1.05], [-5, 0, 5, 10, 15, 20], [0, 0.5, 1], "angle (°)", "lift coefficient", 0, 1); d.ghost = path(c, "", DIM, 2, null, { opacity: 0.45 }); d.curve = path(c, "", YELLOW, 3.6); d.dot = c.el("circle", { r: 7, stroke: INK, "stroke-width": 2 });
        d.t = [big(c, 560, 440, "", FG, 30), big(c, 560, 440 + F(30), "", GREEN, 18), big(c, 560, 440 + F(54), "", RED, 18), big(c, 560, 440 + F(78), "", YELLOW, 18)];
        var h = panel(c, seg("Wingtip", [["raked", "Raked winglet"], ["plate", "End plate"]]) + '<label>angle <b class="v"></b><input type="range" min="0" max="25" step="1" value="5" aria-label="Angle of the wing"></label>'); onSeg(h, function (v) { d.k = v; self.draw(c); }); h.querySelector("input").addEventListener("input", function (e) { d.mine = true; d.u = +e.target.value; self.draw(c); }); c.caption("My measurements at 20 m/s. The arrows share one scale");
      },
      pts: function (S, k, j, n) { return TIPS[k].rows.slice(0, n || 26).map(function (r) { return [S.X(r[0]), S.Y(r[j])]; }); },
      draw: function (c) {
        // The drawing moves smoothly; the numbers shown are always real readings.
        var d = c.data, S = d.S, r = at(d.k, d.u), o = d.o, col = TIPS[d.k].color, n = Math.floor(d.u + 1e-6) + 1, p = this.pts(S, d.k, 3, n); o.a = r[0]; d.foil.setAttribute("d", line(foilPts(o), 1)); p.push([S.X(r[0]), S.Y(r[3])]);
        d.curve.setAttribute("d", line(p)); d.curve.setAttribute("stroke", col); d.ghost.setAttribute("d", line(this.pts(S, d.k, 3))); set(d.dot, { cx: S.X(r[0]), cy: S.Y(r[3]), fill: col }); var k = 25, y = o.cy, L = r[1] * k, D = r[2] * k; aim(d.L, o.cx, y, o.cx, y - L); aim(d.D, o.cx + 4, y, o.cx + 4 + D, y); set(d.lt, { x: o.cx - 14, y: y - L * 0.75, opacity: Math.abs(L) > 14 ? 1 : 0 }); set(d.dt, { x: o.cx + 16 + D, y: y - 12, opacity: D > 11 ? 1 : 0 });
        var peak = d.k === "plate" ? 22 : 21, m = TIPS[d.k].rows[Math.round(d.u)]; d.bend = overWing(o, r[3], U.clamp(d.u - peak)); d.t[0].textContent = num(m[0], 1) + "°"; d.t[1].textContent = "lift " + num(m[1], 2) + NB + "N"; d.t[2].textContent = "drag " + num(m[2], 2) + NB + "N"; low(d.t[3], "C_L " + num(m[3], 2)); d.t[3].setAttribute("fill", col); d.box.querySelector(".v").textContent = num(m[0], 1) + "°"; d.box.querySelector("input").value = d.u;
      },
      update: function (c, p) { if (!c.data.mine) c.data.u = 21 * ease(sg(p, 0.08, 0.9)); this.draw(c); },
      tick: function (c, t) { blow(c, t, [[c.data.f, 200, c.data.bend]]); }
    },

    // ---------- 07 ----------
    stall: {
      A: [90, 122, 470, 180], C: [90, 372, 470, 140],
      enter: function (c) {
        var self = this, d = c.data, x = [10, 12, 14, 16, 18, 20]; d.v = 10; d.mine = false; d.S = chart(c, this.A, [9.6, 20.4], [0.5, 1.02], x, [0.6, 0.8, 1], "", "lift coefficient", 0, 1); d.Q = chart(c, this.C, [9.6, 20.4], [0, 0.3], x, [0, 0.1, 0.2, 0.3], "angle (°)", "drag coefficient", 0, 1);
        d.cur = path(c, "", FG, 1.6, null, { opacity: 0.55, "stroke-dasharray": "5 5" }); d.l = ["plate", "raked"].map(function (k) { var col = TIPS[k].color; path(c, line(self.pts(d.S, k, 3)), col, 1.6, null, { opacity: 0.35 }); path(c, line(self.pts(d.Q, k, 4)), col, 1.6, null, { opacity: 0.35 }); return { k: k, a: path(c, "", col, 3.8), b: path(c, "", col, 3.8), da: c.el("circle", { r: 6.5, fill: col, stroke: INK, "stroke-width": 2 }), db: c.el("circle", { r: 6.5, fill: col, stroke: INK, "stroke-width": 2 }) }; });
        d.ang = big(c, 600, 160, "", FG, 32); d.r = [["End plate", BLUE], ["Raked winglet", YELLOW]].map(function (q, i) { var y = 160 + F(46) + i * F(82); c.text(600, y, q[0], { fill: q[1], "font-size": F(16), "font-weight": 600 }); return [c.text(600, y + F(22), "", { "font-size": F(16) }), c.text(600, y + F(43), "", { "font-size": F(16) })]; });
        var h = part(c, 0.42), g = part(c, 0.62); note(c, d.S.X(15.7), d.S.Y(0.68), "0.93 at 16°", YELLOW, 15, "middle", h); path(c, "M" + d.S.X(16) + "," + (d.S.Y(0.93) + 10) + "V" + (d.S.Y(0.68) - F(17)), YELLOW, 1.4, h, { opacity: 0.6 }); note(c, d.S.X(17) + 4, d.S.Y(0.96) - 12, "0.96 at 17°", BLUE, 15, "middle", g);
        panel(c, '<label>angle <b class="v"></b><input type="range" min="10" max="20" step="1" value="10" aria-label="Angle of the wing"></label>').querySelector("input").addEventListener("input", function (e) { d.mine = true; d.v = +e.target.value; self.draw(c); }); c.caption("My measurements at 20 m/s, zoomed in on the last ten degrees");
      },
      pts: function (S, k, j) { return TIPS[k].rows.slice(15).map(function (r) { return [S.X(r[0]), S.Y(r[j])]; }); },
      draw: function (c) {
        var d = c.data; d.cur.setAttribute("d", "M" + d.S.X(d.v) + "," + this.A[1] + "v" + this.A[3] + "M" + d.S.X(d.v) + "," + this.C[1] + "v" + this.C[3]);
        d.l.forEach(function (q, i) { var R = TIPS[q.k].rows, j = 15, a = [], b = []; while (j < 24 && R[j + 1][0] <= d.v) j++; var r = at(q.k, j + U.clamp((d.v - R[j][0]) / (R[j + 1][0] - R[j][0]))); for (var m = 15; m <= j; m++) { a.push([d.S.X(R[m][0]), d.S.Y(R[m][3])]); b.push([d.Q.X(R[m][0]), d.Q.Y(R[m][4])]); } a.push([d.S.X(r[0]), d.S.Y(r[3])]); b.push([d.Q.X(r[0]), d.Q.Y(r[4])]); q.a.setAttribute("d", line(a)); q.b.setAttribute("d", line(b)); set(q.da, { cx: a[a.length - 1][0], cy: a[a.length - 1][1] }); set(q.db, { cx: b[b.length - 1][0], cy: b[b.length - 1][1] }); var n = R[15 + Math.round(d.v - 10)]; d.r[i][0].textContent = "lift " + num(n[1], 2) + NB + "N"; d.r[i][1].textContent = "drag " + num(n[2], 2) + NB + "N"; });
        d.ang.textContent = d.box.querySelector(".v").textContent = Math.round(d.v) + "°"; d.box.querySelector("input").value = d.v;
      },
      update: function (c, p) { showParts(c, p); if (!c.data.mine) c.data.v = 10 + 10 * sg(p, 0.1, 0.85); this.draw(c); }
    },

    // ---------- 08 ----------
    ratio: {
      B: [96, 128, 640, 380], R: [[-10, 15], [-60, 230]],
      enter: function (c) {
        var self = this, d = c.data, b = this.B, id = "rt" + Math.random().toString(36).slice(2, 8); d.m = 0; d.mine = false; d.axes = [0, 1].map(function (i) { var g = c.el("g", {}); chart(c, b, [-6, 21], self.R[i], [-5, 0, 5, 10, 15, 20], i ? [-50, 0, 50, 100, 150, 200] : [-10, -5, 0, 5, 10, 15], "angle (°)", "lift ÷ drag", 0, 0, g); return g; });
        c.el("rect", { x: b[0], y: b[1] - 6, width: b[2], height: b[3] + 12 }, c.el("clipPath", { id: id })); var g = c.el("g", { "clip-path": "url(#" + id + ")" }); d.pl = path(c, "", BLUE, 3.2, g); d.rk = path(c, "", YELLOW, 3.8, g); d.pd = TIPS.plate.rows.map(function () { return c.el("circle", { r: 4.6, fill: BLUE }, g); }); d.rd = TIPS.raked.rows.map(function () { return c.el("circle", { r: 4.6, fill: YELLOW }, g); });
        d.n1 = note(c, 0, 0, "11.5 at 9.1°", YELLOW, 17); d.n2 = c.el("g", {}); note(c, 470, 172, "216 at 9°, when the drag", BLUE, 16, "start", d.n2); note(c, 470, 172 + F(21), "read just 0.01 N", BLUE, 16, "start", d.n2);
        onSeg(panel(c, seg("Wingtip", [["0", "Raked winglet"], ["1", "End plate"]])), function (v) { d.mine = true; d.go = +v; if (still()) { d.m = d.go; self.draw(c); } }); c.caption("Lift divided by drag, worked out from the balance’s readings");
      },
      draw: function (c) {
        var d = c.data, b = this.B, lo = mix(this.R[0][0], this.R[1][0], d.m), hi = mix(this.R[0][1], this.R[1][1], d.m), X1 = function (v) { return b[0] + (v + 6) / 27 * b[2]; }, Y = function (v) { return b[1] + b[3] - (v - lo) / (hi - lo) * b[3]; }, s = "", up = true;
        TIPS.plate.rows.forEach(function (r, i) { if (r[5] === null) { up = true; d.pd[i].setAttribute("opacity", 0); return; } s += (up ? "M" : "L") + X1(r[0]).toFixed(1) + "," + Y(r[5]).toFixed(1); up = false; set(d.pd[i], { cx: X1(r[0]), cy: Y(r[5]) }); }); d.pl.setAttribute("d", s); d.rk.setAttribute("d", line(d.rp = TIPS.raked.rows.map(function (r, i) { set(d.rd[i], { cx: X1(r[0]), cy: Y(r[5]) }); return [X1(r[0]), Y(r[5])]; })));
        d.axes[0].setAttribute("opacity", 1 - sg(d.m, 0, 0.45)); d.axes[1].setAttribute("opacity", sg(d.m, 0.55, 1)); set(d.pl, { opacity: d.m }); d.pd.forEach(function (n, i) { if (TIPS.plate.rows[i][5] !== null) n.setAttribute("opacity", d.m); }); set(d.n1, { x: X1(9.1), y: Y(11.5) - 18, opacity: 1 - sg(d.m, 0, 0.3) }); d.n2.setAttribute("opacity", sg(d.m, 0.8, 1)); press(d.box, d.box.querySelector('[data-v="' + (d.m < 0.5 ? 0 : 1) + '"]'));
      },
      update: function (c, p) { if (!c.data.mine) c.data.m = ease(sg(p, 0.45, 0.65)); this.draw(c); },
      tick: function (c) { var d = c.data; if (d.mine && d.go !== undefined && Math.abs(d.go - d.m) > 0.002) { d.m += (d.go - d.m) * 0.14; if (Math.abs(d.go - d.m) < 0.004) d.m = d.go; this.draw(c); } }
    },

    // ---------- 09 ----------
    taps: {
      enter: function (c) {
        var d = c.data; d.o = { cx: 400, cy: 200, chord: 580, piv: 0.5, a: 0 }; d.foil = c.el("path", { fill: "#2a2621", stroke: FG, "stroke-width": 2.6 }); d.n = []; X.up.forEach(function (x, i) { d.n.push([x, "up", c.el("circle", { r: 6, fill: BLUE, stroke: INK, "stroke-width": 1.5 })]); d.n.push([X.lo[i], "lo", c.el("circle", { r: 6, fill: RED, stroke: INK, "stroke-width": 1.5 })]); });
        d.ring = c.el("circle", { r: 14, fill: "none", stroke: YELLOW, "stroke-width": 3 }); var g = part(c, 0.1); note(c, 430, 118, "ten holes on the upper side", BLUE, 16, "middle", g); note(c, 430, 296, "ten on the lower side", RED, 16, "middle", g);
        [["tap 2 reads", MINUS + "1.09 kPa", FG], ["the tunnel wall reads", MINUS + "0.33 kPa", FG], ["the difference", MINUS + "0.76 kPa", YELLOW], ["divided by ½ρV², 0.238 kPa", "C_p " + MINUS + "3.19", YELLOW]].forEach(function (q, i) { var h = part(c, 0.5 + i * 0.1), y = 390 + i * 46; path(c, "M150," + (y + 16) + " H650", EDGE, 1, h); c.text(150, y, q[0], { fill: DIM, "font-size": F(16.5) }, h); big(c, 650, y, q[1], q[2], i === 3 ? 23 : 19, "end", h); });
        c.caption("Tap positions are to scale along a 150 mm wing, on the sides I logged. The outline is an illustration");
      },
      update: function (c, p) {
        var d = c.data; showParts(c, p); d.o.a = 8 * ease(sg(p, 0.36, 0.48)); d.foil.setAttribute("d", line(foilPts(d.o), 1)); d.n.forEach(function (q, i) { var s = skin(d.o, q[0], q[1]); set(q[2], { cx: s.x, cy: s.y, opacity: sg(p, 0.02 + i * 0.013, 0.05 + i * 0.013) }); if (i === 1) set(d.ring, { cx: s.x, cy: s.y, opacity: sg(p, 0.44, 0.5) }); });
      }
    },

    // ---------- 10 ----------
    pressure: {
      B: [90, 420, 430, 120],
      enter: function (c) {
        var self = this, d = c.data; d.o = { cx: 390, cy: 215, chord: 430, piv: 0.5, a: 0 }; d.q = 0; d.mine = false; d.foil = c.el("path", { fill: "#2a2621", stroke: FG, "stroke-width": 2.4 }); d.a = {}; d.dt = {}; d.l = {}; d.pt = {}; d.S = chart(c, this.B, [0, 1], [-4.5, 1.2], [0, 0.5, 1], [-4, -2, 0], "front to back", "C_p", 1, 0);
        ["up", "lo"].forEach(function (s) { var col = s === "up" ? BLUE : RED; d.a[s] = X[s].map(function () { return arrow(c, col, 3); }); d.dt[s] = X[s].map(function () { return c.el("circle", { r: 3.8, fill: col }); }); d.l[s] = path(c, "", col, 3); d.pt[s] = X[s].map(function () { return c.el("circle", { r: 3.6, fill: col }); }); });
        d.t = [big(c, 560, 446, "", FG, 30), c.text(560, 446 + F(26), "peak suction, lower taps", { fill: DIM, "font-size": F(15) }), big(c, 560, 446 + F(50), "", RED, 21)]; note(c, 760, 122, "upper taps", BLUE, 15, "end"); note(c, 760, 122 + F(21), "lower taps", RED, 15, "end"); note(c, 40, 330, "air", DIM, 15, "start"); aim(arrow(c, DIM, 2.4), 40, 344, 110, 344);
        onSeg(panel(c, seg("Angle of the wing", [["0", "0°"], ["1", "8°"], ["2", "12°"], ["3", "16°"]])), function (v) { d.mine = true; d.go = +v; if (still()) { d.q = d.go; self.draw(c); } }); c.caption("Arrows out are suction, arrows in are pressure. Drawn the way I logged the taps, with the two sides swapped");
      },
      draw: function (c) {
        var d = c.data, i = Math.min(2, Math.floor(d.q)), f = d.q - i, o = d.o, S = d.S, least = Math.min.apply(0, CP[Math.round(d.q)].lo); o.a = mix(ANG[i], ANG[i + 1], f); d.foil.setAttribute("d", line(foilPts(o), 1));
        ["up", "lo"].forEach(function (s) { d.l[s].setAttribute("d", line(X[s].map(function (x, j) { var v = mix(CP[i][s][j], CP[i + 1][s][j], f), k = skin(o, x, s), L = Math.abs(v) * 27; set(d.dt[s][j], { cx: k.x, cy: k.y }); if (v < 0) aim(d.a[s][j], k.x, k.y, k.x + k.nx * L, k.y + k.ny * L); else aim(d.a[s][j], k.x + k.nx * (L + 5), k.y + k.ny * (L + 5), k.x + k.nx * 5, k.y + k.ny * 5); set(d.pt[s][j], { cx: S.X(x), cy: S.Y(v) }); return [S.X(x), S.Y(v)]; }))); });
        d.t[0].textContent = Math.round(o.a) + "°"; low(d.t[2], Math.abs(d.q - Math.round(d.q)) < 0.01 ? "C_p " + num(least, 2) : ""); press(d.box, d.box.querySelector('[data-v="' + Math.round(d.q) + '"]'));
      },
      update: function (c, p) { if (!c.data.mine) c.data.q = ease(sg(p, 0.1, 0.24)) + ease(sg(p, 0.34, 0.48)) + ease(sg(p, 0.58, 0.72)); this.draw(c); },
      tick: function (c) { var d = c.data; if (d.mine && d.go !== undefined && Math.abs(d.go - d.q) > 0.002) { d.q += (d.go - d.q) * 0.12; if (Math.abs(d.go - d.q) < 0.005) d.q = d.go; this.draw(c); } }
    },

    // ---------- 11 ----------
    integral: {
      B: [90, 96, 640, 300],
      enter: function (c) {
        var d = c.data, b = this.B, S = d.S = chart(c, b, [0, 1], [-3.5, 1.1], [0, 0.25, 0.5, 0.75, 1], [-3, -2, -1, 0, 1], "", "C_p at 8°", 2, 0), id = "sw" + Math.random().toString(36).slice(2, 8); d.up = X.up.map(function (x, i) { return [S.X(x), S.Y(CP[1].up[i])]; }); d.lo = X.lo.map(function (x, i) { return [S.X(x), S.Y(CP[1].lo[i])]; });
        d.clip = c.el("rect", { x: b[0], y: b[1], width: 0, height: b[3] }, c.el("clipPath", { id: id })); var g = c.el("g", { "clip-path": "url(#" + id + ")" }); c.el("path", { d: line(d.up.concat([[S.X(X.up[9]), S.Y(0)], [S.X(X.up[0]), S.Y(0)]]), 1), fill: BLUE, "fill-opacity": 0.3 }, g); c.el("path", { d: line(d.lo.concat([[S.X(X.lo[9]), S.Y(0)], [S.X(X.lo[0]), S.Y(0)]]), 1), fill: RED, "fill-opacity": 0.3 }, g);
        d.lu = path(c, line(d.up), BLUE, 3.4); d.ll = path(c, line(d.lo), RED, 3.4); d.up.forEach(function (q) { c.el("circle", { cx: q[0], cy: q[1], r: 5, fill: BLUE }); }); d.lo.forEach(function (q) { c.el("circle", { cx: q[0], cy: q[1], r: 5, fill: RED }); }); d.bar = path(c, "", FG, 2);
        var u = part(c, 0.42), w = part(c, 0.5), v = part(c, 0.62), z = part(c, 0.76), ph = U.phone.matches; note(c, S.X(0.62), S.Y(0.42) - 8, "upper: 0.21", BLUE, 17, "middle", u); note(c, S.X(0.34), S.Y(-1.7), "lower: " + MINUS + "0.66", RED, 17, "start", w);
        big(c, 410, 474, "C_L = " + MINUS + "0.66 " + MINUS + " 0.21 = " + MINUS + "0.87", YELLOW, ph ? 19 : 24, "middle", v); c.text(410, 474 + F(30), "lift = " + MINUS + "0.87 × 238 Pa × 0.045 m² = " + MINUS + "9.3 N", { "font-size": F(ph ? 15 : 19), "text-anchor": "middle" }, z); c.caption("The area between each curve and zero, added up tap by tap");
      },
      update: function (c, p) { var d = c.data, b = this.B, k = ease(sg(p, 0.08, 0.42)); showParts(c, p); d.clip.setAttribute("width", b[2] * k); d.bar.setAttribute("d", "M" + (b[0] + b[2] * k) + "," + b[1] + "v" + b[3]); d.bar.setAttribute("opacity", k > 0.01 && k < 0.99 ? 0.8 : 0); }
    },

    // ---------- 12 ----------
    planes: {
      enter: function (c) {
        [[210, WINGS.low, BLUE, "Low wing", "the wing sits at the bottom"], [590, WINGS.high, YELLOW, "High wing", "the wing sits on top"]].forEach(function (q, i) {
          var g = part(c, 0.06 + 0.24 * i), x = q[0]; path(c, "M" + x + ",176 V120", FG, 9, g); path(c, "M" + (x - 58) + ",186 H" + (x + 58), FG, 7, g); c.el("ellipse", { cx: x, cy: 250, rx: 40, ry: 52, fill: "#2a2621", stroke: FG, "stroke-width": 3 }, g); c.el("circle", { cx: x, cy: 250, r: 9, fill: FG }, g);
          c.el("path", { d: line(q[1], 1), fill: q[2], "fill-opacity": 0.85, stroke: q[2], "stroke-width": 2 }); big(c, x, 432, q[3], q[2], 21, "middle", g); c.text(x, 432 + F(24), q[4], { fill: DIM, "font-size": F(15), "text-anchor": "middle" }, g);
        });
        var h = part(c, 0.58); [210, 590].forEach(function (x) { path(c, "M" + (x - 160) + ",350 H" + (x + 160) + " M" + (x - 160) + ",343 V357 M" + (x + 160) + ",343 V357", DIM, 1.6, h); note(c, x, 350 + F(22), "about 266 mm", DIM, 15, "middle", h); });
        c.caption("Illustration of the two models, seen from the front");
      },
      update: function (c, p) { showParts(c, p); }
    },

    // ---------- 13 ----------
    later: {
      B: [90, 116, 640, 390],
      pts: function (S, k) { var q = PLANES[k]; return q.a.map(function (a, i) { return [S.X(a), S.Y(q.L[i])]; }); },
      enter: function (c) {
        var self = this, d = c.data, S = d.S = chart(c, this.B, [-6, 21], [-2.2, 4.2], [-5, 0, 5, 10, 15, 20], [-2, -1, 0, 1, 2, 3, 4], "angle (°)", "lift (N)", 0, 0);
        d.l = ["low", "high"].map(function (k) { var col = PLANES[k].color, p = self.pts(S, k); path(c, line(p), col, 1.6, null, { opacity: 0.3 }); return { p: p, l: path(c, "", col, 3.8), d: p.map(function (q) { return c.el("circle", { cx: q[0], cy: q[1], r: 4.4, fill: col, opacity: 0 }); }) }; });
        note(c, S.X(5), S.Y(2.35), "low wing", BLUE, 17, "end"); note(c, S.X(6.2), S.Y(0.35), "high wing", YELLOW, 17, "start");
        var g = part(c, 0.66), h = part(c, 0.8); note(c, S.X(16.2), S.Y(1.6), "low peaks at 3.14\u00a0N", BLUE, 16, "middle", g); path(c, "M" + S.X(13.9) + "," + (S.Y(3.14) + 10) + " L" + S.X(15) + "," + (S.Y(1.6) - F(18)), BLUE, 1.4, g, { opacity: 0.6 }); note(c, S.X(18.1) + 8, S.Y(3.74) - 16, "high peaks at 3.74\u00a0N", YELLOW, 16, "end", h);
        c.caption("Our measurements at 20 m/s, straight from the balance");
      },
      update: function (c, p) {
        var d = c.data, a = -5.3 + 25.4 * ease(sg(p, 0.06, 0.84)); showParts(c, p);
        d.l.forEach(function (q, j) { var A = PLANES[j ? "high" : "low"].a, n = 0; while (n < A.length && A[n] <= a) n++; q.d.forEach(function (e, i) { e.setAttribute("opacity", i < n ? 1 : 0); }); var s = q.p.slice(0, n); if (n && n < A.length) { var f = (a - A[n - 1]) / (A[n] - A[n - 1]); s.push([mix(q.p[n - 1][0], q.p[n][0], f), mix(q.p[n - 1][1], q.p[n][1], f)]); } q.l.setAttribute("d", s.length > 1 ? line(s) : ""); });
      }
    },

    // ---------- 14 ----------
    flap: {
      B: [90, 366, 440, 160],
      pts: function (S, i) { return FLAP[i].cl.map(function (v, n) { return [S.X(n - 5), S.Y(v)]; }); },
      enter: function (c) {
        var self = this, d = c.data; d.o = { cx: 330, cy: 205, chord: 330, piv: 0.4, a: 6 }; d.q = 0; d.mine = false; path(c, "M40,92 H760 M40,318 H760", EDGE, 2, c.room); d.f = flow(c, 90, 122, 292, 40, 760); d.foil = c.el("path", { fill: "#2a2621", stroke: FG, "stroke-width": 2.6, "stroke-linejoin": "round" }); d.pin = c.el("circle", { r: 5, fill: YELLOW });
        d.S = chart(c, this.B, [-5.6, 15.6], [-0.25, 2.75], [-5, 0, 5, 10, 15], [0, 1, 2], "angle (°)", "lift coefficient", 0, 0); d.l = FLAP.map(function (q, i) { return path(c, line(self.pts(d.S, i)), q.color, 3.4); });
        d.t = big(c, 570, 392, "", FG, 26); d.r = FLAP.map(function (q, i) { return c.text(570, 392 + F(28) + i * F(25), num(q.f, i === 1 ? 1 : 0) + "°: peak " + num(Math.max.apply(0, q.cl), 2), { fill: q.color, "font-size": F(17), "font-weight": 600 }); });
        onSeg(panel(c, seg("Flap", [["0", "0°"], ["1", "22.5°"], ["2", "45°"]])), function (v) { d.mine = true; d.go = +v; if (still()) { d.q = d.go; self.draw(c); } }); c.caption("Our measurements at 33 m/s. The wing and the air are illustrations");
      },
      draw: function (c) {
        var d = c.data, n = Math.round(d.q), h = put(d.o, 0.7, 0.03); d.foil.setAttribute("d", line(flapPts(d.o, 22.5 * d.q), 1)); set(d.pin, { cx: h[0], cy: h[1] }); d.bend = overWing(d.o, 0.3 + 0.4 * d.q, 0); d.t.textContent = "flap " + num(FLAP[n].f, n === 1 ? 1 : 0) + "°";
        d.l.forEach(function (e, i) { var k = U.clamp(d.q - i + 1); set(e, { opacity: i ? k : 1, "stroke-width": i === n ? 4.2 : 2.6 }); d.r[i].setAttribute("opacity", i ? k : 1); }); press(d.box, d.box.querySelector('[data-v="' + n + '"]'));
      },
      update: function (c, p) { if (!c.data.mine) c.data.q = ease(sg(p, 0.2, 0.42)) + ease(sg(p, 0.54, 0.76)); this.draw(c); },
      tick: function (c, t) { var d = c.data; if (d.mine && d.go !== undefined && Math.abs(d.go - d.q) > 0.002) { d.q += (d.go - d.q) * 0.12; if (Math.abs(d.go - d.q) < 0.005) d.q = d.go; this.draw(c); } blow(c, t, [[d.f, 210, d.bend]]); }
    },

    // ---------- 15 ----------
    wrong: {
      B: [96, 116, 640, 390],
      pts: function (S, i) { return FLAP[i].D.map(function (v, n) { return [S.X(n - 5), S.Y(v)]; }); },
      enter: function (c) {
        var self = this, d = c.data, b = this.B, S = d.S = chart(c, b, [-5.6, 15.6], [-15, 10], [-5, 0, 5, 10, 15], [-15, -10, -5, 0, 5, 10], "angle (°)", "drag (N)", 0, 0), g = part(c, 0.3), h = part(c, 0.55);
        c.el("rect", { x: b[0], y: S.Y(0), width: b[2], height: S.Y(-15) - S.Y(0), fill: RED, "fill-opacity": 0.1 }, g); note(c, S.X(9.5), S.Y(-10.2), "drag can’t be", RED, 18, "middle", g); note(c, S.X(9.5), S.Y(-10.2) + F(23), "below zero", RED, 18, "middle", g);
        d.l = FLAP.map(function (q, i) { return path(c, line(self.pts(S, i)), q.color, 3.4); }); note(c, S.X(-4.6), S.Y(8), "flap 45°", RED, 16, "start"); note(c, S.X(-4.6), S.Y(3.3), "flap 22.5°", PURPLE, 16, "start"); note(c, S.X(-4.6), S.Y(-5.9), "flap 0°", GREEN, 16, "start");
        note(c, S.X(1) - 12, S.Y(-13.2), MINUS + "13.90 N", RED, 17, "end", h); c.el("circle", { cx: S.X(1), cy: S.Y(-13.9), r: 7, fill: RED, stroke: INK, "stroke-width": 2 }, h); c.caption("Our drag measurements at 33 m/s");
      },
      update: function (c, p) { showParts(c, p); }
    }
  });

  // ---------- Between steps ----------
  function go(h) { return ease(sg(h, 0.05, 0.86)); }
  function off(h) { return 1 - sg(h, 0.9, 1); }
  Walk.hand({
    coef: function (A, B, h, T) { T.line(0, loop(ROOM), loop(CUBE), go(h), { col: BLUE, w: 2.4, o: off(h) }); T.line(1, loop(SCALE), loop(RULE), go(h), { col: [GREEN, YELLOW], w: 2, o: off(h) }); },
    shapes: function (A, B, h, T) { T.line(0, loop(RULE), loop(PLATE), go(h), { col: [YELLOW, FG], w: [2, 3], o: off(h) }); T.line(1, loop(CUBE), loop(DROP), go(h), { col: [BLUE, FG], w: 2.6, o: off(h) }); },
    drag: function (A, B, h, T) { var q = B.data.L, s = B.sc; T.hide(q[0].l, q[1].l); T.line(0, loop(PLATE), s.pts("plate", 0), go(h), { col: [FG, PURPLE], w: 3.5 }); T.line(1, loop(DROP), s.pts("stream", 0), go(h), { col: [FG, GREEN], w: 3.5 }); },
    tips: function (A, B, h, T) { var q = A.data.L, s = A.sc, m = A.data.m; T.hide(q[0].l, q[1].l); T.line(0, s.pts("plate", m), loop(PLAN.plate), go(h), { col: [PURPLE, BLUE], w: 3.4, o: off(h) }); T.line(1, s.pts("stream", m), loop(PLAN.raked), go(h), { col: [GREEN, YELLOW], w: 3.4, o: off(h) }); },
    lift: function (A, B, h, T) { var d = B.data; T.line(0, loop(PLAN.raked), loop(foilPts(d.o)), go(h), { col: [YELLOW, FG], w: [3, 2.4], o: off(h) }); T.line(1, loop(PLAN.plate), B.sc.pts(d.S, "raked", 3), go(h), { col: [BLUE, DIM], w: [3, 2], o: mix(1, 0.45, go(h)) * off(h) }); },
    stall: function (A, B, h, T) { var a = A.sc.pts(A.data.S, A.data.k, 3).slice(15), b = B.sc.pts(B.data.S, "raked", 3); T.line(0, a, b, go(h), { col: [TIPS[A.data.k].color, YELLOW], w: [3.6, 1.6], o: mix(1, 0.35, go(h)) * off(h) }); },
    ratio: function (A, B, h, T) { var q = A.data.l[1]; T.hide(B.data.rk, q.a, q.da); T.line(0, A.sc.pts(A.data.S, "raked", 3), B.data.rp, go(h), { col: YELLOW, w: 3.8 }); },
    taps: function (A, B, h, T) { T.hide(A.data.rk); T.line(0, A.data.rp, loop(foilPts(B.data.o)), go(h), { col: [YELLOW, FG], w: [3.8, 2.6], o: off(h) }); },
    pressure: function (A, B, h, T) { T.hide(A.data.foil); T.line(0, loop(foilPts(A.data.o)), loop(foilPts(B.data.o)), go(h), { col: FG, w: 2.5, o: off(h) }); },
    integral: function (A, B, h, T) { var d = A.data, i = Math.min(2, Math.floor(d.q)), f = d.q - i; T.hide(d.l.up, d.l.lo, B.data.lu, B.data.ll); ["up", "lo"].forEach(function (s, j) { T.line(j, X[s].map(function (x, n) { return [d.S.X(x), d.S.Y(mix(CP[i][s][n], CP[i + 1][s][n], f))]; }), B.data[s], go(h), { col: j ? RED : BLUE, w: 3.2 }); }); },
    planes: function (A, B, h, T) { T.hide(A.data.lu, A.data.ll); T.line(0, A.data.up, loop(WINGS.low), go(h), { col: BLUE, w: 3.2, o: off(h) }); T.line(1, A.data.lo, loop(WINGS.high), go(h), { col: [RED, YELLOW], w: 3.2, o: off(h) }); },
    later: function (A, B, h, T) { T.line(0, loop(WINGS.low), B.data.l[0].p, go(h), { col: BLUE, w: [3, 1.6], o: mix(1, 0.3, go(h)) * off(h) }); T.line(1, loop(WINGS.high), B.data.l[1].p, go(h), { col: YELLOW, w: [3, 1.6], o: mix(1, 0.3, go(h)) * off(h) }); },
    flap: function (A, B, h, T) { var d = B.data; T.hide(A.data.l[0].l, A.data.l[1].l, d.l[0]); T.line(0, A.data.l[0].p, loop(flapPts(d.o, 0)), go(h), { col: [BLUE, FG], w: [3.8, 2.6], o: off(h) }); T.line(1, A.data.l[1].p, B.sc.pts(d.S, 0), go(h), { col: [YELLOW, GREEN], w: 3.6 }); },
    wrong: function (A, B, h, T) { T.hide.apply(T, A.data.l.concat(B.data.l)); FLAP.forEach(function (q, i) { T.line(i, A.sc.pts(A.data.S, i), B.sc.pts(B.data.S, i), go(h), { col: q.color, w: 3.4 }); }); }
  });
})();
