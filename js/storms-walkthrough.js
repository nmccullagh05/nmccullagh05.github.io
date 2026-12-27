// Storm walkthrough, embedded in the project page.
// Every number drawn here is real: 2,271 storms (PCA of ResNet18 pool5 features), the training log,
// the test confusion matrix, the 7 x 7 maps of the storm from step 2, t-SNE, K-means and the seed maps,
// all exported from the MATLAB project.
// Scrolling drives the scenes. Each scene's animation starts once its text box has settled in place,
// and each scene starts from where the one before it ended. The code panel highlights the MATLAB lines.
(function () {
  var base = document.body.getAttribute("data-root") || "";
  var canvas = document.getElementById("stage");
  var mainCtx = canvas.getContext("2d");
  // Scene drawings go on their own layer, so the last frame of a scene can fade out under the next one.
  var ghc = document.createElement("canvas"), ghCtx = ghc.getContext("2d");
  var ctx = mainCtx, ghostOn = false;
  var frameBox = document.getElementById("frame");
  var frameImg = document.getElementById("frame-img");
  var frameLabel = document.getElementById("frame-label");
  var legend = document.getElementById("legend");
  var note = document.getElementById("stage-note");
  var typePick = document.getElementById("type-pick");
  var typeNote = document.getElementById("type-note");

  var TYPES = ["FlashFlood", "Hail", "ThunderstormWind", "Tornado"];
  var LABEL_ORDER = ["Hail", "FlashFlood", "Tornado", "ThunderstormWind"];
  var TYPE_COLORS = { FlashFlood: "#5fb8ee", Hail: "#f28bbd", ThunderstormWind: "#b5dc6a", Tornado: "#a68cff" };
  var TYPE_NAMES = { FlashFlood: "Flash flood", Hail: "Hail", ThunderstormWind: "Thunderstorm wind", Tornado: "Tornado" };
  var SHORT = { FlashFlood: "Flash flood", Hail: "Hail", ThunderstormWind: "T-storm wind", Tornado: "Tornado" };
  var CLUSTER_COLORS = ["#e07be8", "#ecd77a", "#4fd1a5", "#f1ede6"];
  var GRAY = "#7a7268", INK = "#efe9df", DIM = "#aaa296", LINE = "#48423a", ACCENT = "#b8a4f4", GREEN = "#62d2b0", RED = "#ff7a9a", GOLD = "#76c3ef";
  var SEED0 = "#b3ab9f", HALO = "rgba(18,17,15,0.92)";
  var LEFTOVER = "#f2c94c"; // the seed-comparison lines are real gold, as their captions say
  var MONO = "Consolas, monospace";
  var TIGHT = { pca: 1, tsne: 1, clusters: 1, stable: 1 }; // scenes where the dots move with the scroll

  var W = 0, H = 0, dpr = 1;
  var dots = [], data = null, X = null, hero = null, heroDot = null;
  var scene = "grid", prog = 0, rawProg = 0, sceneT0 = 0;
  var view = { cx: 0, cy: 1.5, span: 32 }, viewTarget = { cx: 0, cy: 1.5, span: 32 }, PATHVIEW = null;
  var cam = { yaw: 0, pitch: 0, persp: 0 }, camTarget = { yaw: 0, pitch: 0, persp: 0 };
  var yawBase = 0, dragYaw = 0, dragPitch = 0, flatFrom = null, dragging = false, lastX = 0, lastY = 0;
  var axesAlpha = 0, axes3Alpha = 0, pathAlpha = 0, heroAlpha = 0;
  var gridDX = 0, gridTop = 0, gridBot = 0;
  var picked = "all", typeMean = {}, cellMean = {}, tsneScale = 1, demo = null, FIT = null, heroQ = 1, max7 = 1, LAY = {};

  // Its pictures and data load the first time the animated walkthrough shows, not on the plain page.
  var ready = false, queue = [];
  function img(src) { var im = new Image(); if (ready) im.src = base + src; else queue.push(function () { im.src = base + src; }); return im; }
  var frames = [];
  for (var f = 1; f <= 49; f++) frames.push(img("img/storms/frames/" + String(f).padStart(2, "0") + ".jpg"));
  var LAYERS = { ir: img("img/storms/layers/ir.png"), vil: img("img/storms/layers/vil.png"), avg: img("img/storms/layers/avg.png"),
    comp: img("img/storms/layers/composite.png"), matrix: img("img/storms/layers/matrix.jpg") };

  function resize() {
    dpr = window.devicePixelRatio || 1;
    var rc = canvas.getBoundingClientRect();
    W = rc.width; H = rc.height;
    [canvas, ghc].forEach(function (c) { c.width = Math.max(1, W * dpr); c.height = Math.max(1, H * dpr); });
    mainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ghostOn = false;
    layoutGrid();
  }
  function hexToRgb(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function seg(p, a, b) { return clamp((p - a) / (b - a), 0, 1); }
  function smooth(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function fmt(n, d) { return n.toFixed(d == null ? 1 : d); }
  function small() { return Math.min(W, H) < 520; }
  var READ = document.body.classList.contains("read");
  // Chart labels use the reading font where there is room; on phones the narrower sans keeps them inside the chart.
  function font(px, weight, fam) { ctx.font = (weight || "") + " " + px + "px " + (fam || '"Atkinson Hyperlegible Next", "Segoe UI", system-ui, sans-serif'); }
  // Every label gets a dark outline so it stays readable on top of the dots.
  function text(t, x, y, color, align, alpha, noHalo) {
    ctx.save(); if (alpha != null) ctx.globalAlpha *= alpha;
    ctx.textAlign = align || "left";
    if (!noHalo) { ctx.lineJoin = "round"; ctx.lineWidth = 3.5; ctx.strokeStyle = HALO; ctx.strokeText(t, x, y); }
    ctx.fillStyle = color || DIM; ctx.fillText(t, x, y); ctx.restore();
  }
  function rrect(x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
  function drawImg(im, x, y, s, alpha, r) {
    if (!im.complete || alpha <= 0.01) return;
    ctx.save(); ctx.globalAlpha *= alpha; rrect(x - s / 2, y - s / 2, s, s, r == null ? 8 : r); ctx.clip();
    ctx.drawImage(im, x - s / 2, y - s / 2, s, s); ctx.restore();
  }
  function arrow(x0, y0, x1, y1, color, w) {
    var a = Math.atan2(y1 - y0, x1 - x0), h = 7 + w * 2;
    ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = w; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - Math.cos(a) * h * 0.6, y1 - Math.sin(a) * h * 0.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - Math.cos(a - 0.45) * h, y1 - Math.sin(a - 0.45) * h); ctx.lineTo(x1 - Math.cos(a + 0.45) * h, y1 - Math.sin(a + 0.45) * h);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function mix(c1, c2, k) { var a = hexToRgb(c1), b = hexToRgb(c2); return "rgb(" + [0, 1, 2].map(function (i) { return Math.round(lerp(a[i], b[i], k)); }).join(",") + ")"; }
  function heat(v, vmax) { var k = Math.pow(clamp(v / vmax, 0, 1), 0.8); return "rgb(" + Math.round(lerp(18, 159, k)) + "," + Math.round(lerp(24, 227, k)) + "," + Math.round(lerp(32, 242, k)) + ")"; }

  // Two grids side by side: the satellite dataset (these dots) and the radar dataset (drawn beside it).
  function layoutGrid() {
    if (!dots.length) return;
    var gw = W * 0.4, gh = H * 0.6;
    var cols = Math.ceil(Math.sqrt(dots.length * gw / gh)), rows = Math.ceil(dots.length / cols);
    var gap = Math.min(gw / cols, gh / rows);
    var x0 = W * 0.27 - gap * (cols - 1) / 2, y0 = H * 0.56 - gap * (rows - 1) / 2;
    gridDX = W * 0.46; gridTop = y0; gridBot = y0 + gap * (rows - 1);
    dots.forEach(function (d, k) { d.gx = x0 + (k % cols) * gap; d.gy = y0 + Math.floor(k / cols) * gap; });
  }

  // ---------- Shared layouts (each scene starts where the one before it ended) ----------
  function imageLayout() {
    var t = Math.min(W * 0.24, H * 0.22, 190), gap = Math.min(W * 0.075, 52);
    return { t: t, big: Math.min(W, H) * 0.5, rowY: H * 0.3, xs: [W / 2 - t - gap, W / 2, W / 2 + t + gap], compY: H * 0.74 };
  }
  function netLayout() {
    var sm = small(), top = H * (sm ? 0.1 : 0.08), nh = H * (sm ? 0.34 : 0.26), left = W * 0.17, right = W * 0.93;
    var blocks = [["conv1", 0.55], ["layer 1", 0.7], ["layer 2", 0.8], ["layer 3", 0.9], ["layer 4", 1], ["pool5", 1], ["fc", 0.5]];
    return { top: top, nh: nh, left: left, right: right, blocks: blocks, bw: (right - left) / blocks.length, midY: top + 30 + nh / 2, x0: W * 0.13 };
  }
  function blockRect(N, i) { var h = N.nh * N.blocks[i][1]; return { x: N.left + i * N.bw + N.bw * 0.12, y: N.midY - h / 2, w: N.bw * 0.62, h: h }; }
  function pixLayout() {
    var S = small() ? Math.min(W * 0.22, H * 0.28) : Math.min(W * 0.24, H * 0.36), ix = W * 0.06 + S / 2, iy = (small() ? H * 0.03 + 12 : H * 0.05 + 16) + S / 2;
    var gx0 = ix + S / 2 + W * 0.05, gapx = (W * 0.96 - gx0) / 8, m = Math.min(gapx * 0.8, S * 0.38);
    return { S: S, ix: ix, iy: iy, gx0: gx0, gapx: gapx, gy0: iy - S / 2 + (small() ? 26 : 34), gapy: m + (small() ? 26 : 36), m: m };
  }
  function barsLayout() { return small() ? { L: W * 0.08, R: W * 0.92, base: H * 0.9, bh: H * 0.2 } : { L: W * 0.08, R: W * 0.92, base: H * 0.88, bh: H * 0.3 }; }
  function tableLayout() {
    var sm = small(), w = Math.min(W * 0.62, H * 0.66 * 512 / 568 * 1.15), h = Math.min(H * 0.7, w * 568 / 512);
    return { x: W / 2 - w / 2 + (sm ? 14 : 30), y: H / 2 - h / 2 + 10, w: w, h: h };
  }
  function varLayout() {
    var L = W * 0.12, R = W * 0.9;
    return { L: L, R: R, t1: H * 0.1, h1: H * 0.3, n: 30, bw: (R - L) / 30, t2: H * 0.55, h2: H * 0.32 };
  }
  function dotSpot() { return [W / 2, H * 0.4]; } // where step 05's single point sits

  // PCA units -> screen. With yaw = pitch = persp = 0 this is exactly the flat PC1/PC2 map.
  function proj(x, y, z) {
    x -= view.cx; y -= view.cy;
    var cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
    var x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
    var cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    var y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
    var s = Math.min(W, H) / view.span, k = 1 / (1 - cam.persp * z2 / view.span);
    return [W / 2 + x1 * s * k, H / 2 - y1 * s * k, z2];
  }
  function pxPerUnit() { return Math.min(W, H) / view.span; }

  // ---------- Procrustes (step 15): seed 1's raw map moved onto seed 0's, one step at a time ----------
  function disp0(v) { var D = X.disp0, T = D.T; return [D.b * (v[0] * T[0][0] + v[1] * T[1][0]) + D.c[0], D.b * (v[0] * T[0][1] + v[1] * T[1][1]) + D.c[1]]; }
  function stablePhases(p) {
    var e = function (a, b) { var x = seg(p, a, b); return 0.5 * x + 0.5 * smooth(x); }; // gentle: no part of a move races
    return { sep: e(0.02, 0.1), slide: e(0.1, 0.2), flip: e(0.2, 0.3), turn: e(0.3, 0.4), scale: e(0.4, 0.5), measure: seg(p, 0.5, 0.55) * (1 - seg(p, 0.6, 0.64)) };
  }
  function seedOff() { return W * 0.22 / pxPerUnit(); }
  function seed1At(i, ph) {
    var y = X.seed1raw[i], v0 = y[0], v1 = y[1] * (FIT.flip ? lerp(1, -1, ph.flip) : 1);
    var a = FIT.theta * ph.turn, c = Math.cos(a), s = Math.sin(a), b = lerp(1, FIT.b, ph.scale);
    var D = disp0([b * (v0 * c - v1 * s), b * (v0 * s + v1 * c)]);
    return [D[0] + seedOff() * ph.sep * (1 - ph.slide), D[1]];
  }
  // Step 15's scroll timeline: the two maps separate, then hold apart for a few clicks before the Procrustes
  // moves; the demo runs on the original 0-0.66 timeline, and from 0.8 on each wheel click is one comparison.
  function stableP() {
    var p = prog;
    return p < 0.1 ? p : p < 0.17 ? 0.1 : p < 0.8 ? 0.1 + (p - 0.17) * 0.56 / 0.63 : 0.66 + (p - 0.8) * 0.34 / 0.2;
  }
  var stableSv = 0; // the map on show (0 = seed 0 ... 5 = shuffled), easing over time toward stableIdx()
  function stableIdx() {
    var el = document.querySelector('.walkband .step[data-scene="stable"]'), b = el && el.querySelector(".box");
    if (!b) return 0;
    var ss = getComputedStyle(el), span = el.offsetHeight - (parseFloat(ss.paddingTop) || 0) - (parseFloat(ss.paddingBottom) || 0) - b.offsetHeight;
    var rel = (rawProg - 0.8) * span; // pixels scrolled since the comparisons began: one wheel click (100px) each
    return rel < 0 ? 0 : Math.min(5, 1 + Math.floor(rel / 100));
  }
  function stableMap(i, sv) {
    var a = Math.min(4, Math.floor(sv)), k = clamp(sv - a, 0, 1);
    var A = X.maps[a][i], B = X.maps[a + 1][i];
    return [lerp(A[0], B[0], k), lerp(A[1], B[1], k)];
  }

  function demoXY(i) { return [demo.cx + X.demoX[i] * demo.sc, demo.cy - X.demoY[i] * demo.sc]; }
  // Where each dot goes in each scene.
  function target(d) {
    var p = prog;
    switch (scene) {
      case "grid": case "image": case "train": case "pixels": case "features": case "table": return [d.gx, d.gy];
      case "pca":
        // Row by row down the table, each storm's row reels in to the table's edge (every other one to the left side,
        // the rest to the right), and its dot shoots out past that side and curves back round to its
        // (feature 301, feature 164) point while the axes swing into place.
        var T = LAY.T, a0 = pcaStart(d.i) + pcaReel(d.i), k = smooth(seg(p, a0, a0 + PCA_FLY)), e = demoXY(d.i), side = d.i % 2 ? 1 : -1;
        var x0 = side > 0 ? T.x + T.w + 3 : T.x - 3, y0 = T.y + (d.i + 0.5) / 2271 * T.h;
        var qx = x0 + side * Math.min(W * 0.14, 150), qy = (y0 + e[1]) / 2, u = 1 - k; // quadratic curve out and back
        return [u * u * x0 + 2 * u * k * qx + k * k * e[0], u * u * y0 + 2 * u * k * qy + k * k * e[1]];
      case "variance":
        var ev = demoXY(d.i), cb = Math.cos(demo.best), sb = Math.sin(demo.best), tq = (ev[0] - demo.cx) * cb - (ev[1] - demo.cy) * sb, kq = smooth(seg(p, 0, 0.1));
        return [lerp(ev[0], demo.cx + tq * cb, kq), lerp(ev[1], demo.cy - tq * sb, kq)];
      case "tsne":
        var kt = smooth(seg(p, 0.08 + 0.06 * (d.i % 7) / 7, 0.55 + 0.06 * (d.i % 7) / 7));
        return proj(lerp(d.px, X.tsne[d.i][0] * tsneScale, kt), lerp(d.py, X.tsne[d.i][1] * tsneScale, kt), 0);
      case "clusters":
        var kc = smooth(seg(p, 0.02, 0.14));
        return proj(lerp(X.tsne[d.i][0] * tsneScale, d.px, kc), lerp(X.tsne[d.i][1] * tsneScale, d.py, kc), 0);
      case "stable":
        p = stableP();
        if (p < 0.64) { var ph = stablePhases(p), m0 = X.maps[0][d.i]; return proj(m0[0] - seedOff() * ph.sep * (1 - ph.slide), m0[1], 0); }
        var m = stableMap(d.i, stableSv); return proj(m[0], m[1], 0);
      default: return proj(d.px, d.py, d.pz);
    }
  }
  // How visible the dots are, as the scroll moves through a scene.
  function sceneMul() {
    switch (scene) {
      case "image": return 1 - smooth(seg(prog, 0.02, 0.16));
      case "variance": return 1 - smooth(seg(prog, 0.07, 0.17));
      case "map3d": return seg(prog, 0.24, 0.4);
      default: return 1;
    }
  }

  // Leaving a scene: the dots keep however faded they were, so hidden ones don't show for a moment in the next scene.
  // Called just before the step changes: keeps a picture of the old scene, which fades out under the new one.
  function keepFade() {
    var m = sceneMul(); if (m < 1) dots.forEach(function (d) { d.a *= m; });
    ghCtx.setTransform(1, 0, 0, 1, 0, 0); ghCtx.clearRect(0, 0, ghc.width, ghc.height); ghCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx = ghCtx; drawScene(performance.now()); ctx = mainCtx;
  }
  function setScene(name) {
    var prev = scene;
    var order = Array.prototype.map.call(document.querySelectorAll(".walkband .step"), function (s) { return s.dataset.scene; });
    ghostOn = prev !== name && ghc.width > 1 && Math.abs(order.indexOf(name) - order.indexOf(prev)) === 1; // neighbors fade into each other
    scene = name;
    sceneT0 = performance.now();
    if (prev !== name) dots.forEach(function (d) { d.arrived = false; });
    frameBox.classList.toggle("show", name === "path");
    canvas.classList.toggle("grab", name === "map3d" || name === "end");
    if (name === "end") { yawBase = Math.round(cam.yaw / (2 * Math.PI)) * 2 * Math.PI; dragYaw = 0; dragPitch = 0; }
    if (name === "map3d") {
      if (prev !== "map3d") { yawBase = Math.round(cam.yaw / (2 * Math.PI)) * 2 * Math.PI; dragYaw = 0; }
      camTarget = { yaw: yawBase, pitch: 0.42, persp: 0.55 };
      viewTarget = { cx: 0, cy: 1.5, span: 36 };
    } else if (name === "flatten") {
      flatFrom = prev === "map3d" ? { yaw: camTarget.yaw, pitch: camTarget.pitch, persp: camTarget.persp } : { yaw: cam.yaw + Math.PI * 0.9, pitch: 0.42, persp: 0.55 };
      viewTarget = { cx: 0, cy: 1.5, span: 30 };
    } else {
      // Twist back to looking straight down PC3: the nearest whole turn, so it unwinds the short way.
      var turn = Math.round(cam.yaw / (2 * Math.PI)) * 2 * Math.PI;
      camTarget = { yaw: turn, pitch: 0, persp: 0 };
      if (name === "path") viewTarget = { cx: PATHVIEW.cx, cy: PATHVIEW.cy, span: PATHVIEW.span };
      else if (name === "clusters") viewTarget = { cx: 0, cy: small() ? -2 : 1.5, span: 30 };
      else viewTarget = { cx: 0, cy: 1.5, span: 30 };
    }
    if (prev === "map3d" && name !== "map3d") dragging = false;
    styleDots();
    legendState = "";
    var notes = {
      map3d: "Scroll or drag to turn · PC1, PC2, and PC3 of all 2,271 storms (about 15% of the variance) · white dot = the storm from step 2",
      flatten: "Looking straight down PC3: what's left is the PC1 / PC2 map (about 12% of the variance)",
      tsne: "t-SNE axes have no units or meaning: only who sits next to whom",
      explore: "Averages worked out for this page from the same PCA scores",
      end: "Drag to turn it · the white line is the storm's 49 frames, now with PC3 as depth"
    };
    note.textContent = notes[name] || "";
    noteState = null;
    showCode(name, prog);
  }

  function styleDots() {
    dots.forEach(function (d) {
      var color = GRAY, alpha = 0.8, r = (scene === "grid" || scene === "image") && small() ? 1.1 : 2.2;
      if (["train", "pixels", "features", "table"].indexOf(scene) >= 0) alpha = 0;
      if (scene === "pca" || scene === "variance") { alpha = 0.55; r = 1.9; }
      if (scene === "tsne") color = TYPE_COLORS[d.label];
      if (scene === "explore") {
        color = TYPE_COLORS[d.label];
        if (picked !== "all" && d.label !== picked) { color = GRAY; alpha = 0.1; }
        else if (picked !== "all") alpha = 0.95;
      }
      if (scene === "path") { color = TYPE_COLORS[d.label]; alpha = 0.22; r = 3; }
      if (scene === "end") alpha = 0.28;
      d.tc = hexToRgb(color); d.ta = alpha; d.tr = r;
    });
  }
  // Colors that change with the scroll inside a scene.
  // Step 07: row i reels in like a tape measure (PCA_REEL), then its dot flies out the side and round to the map (PCA_FLY).
  // The first PCA_SHOW rows go slowly and drawn thick, so you can watch one row become one dot; then the rest speed up.
  var PCA_SHOW = 6, PCA_FLY = 0.07;
  function pcaStart(i) { return i < PCA_SHOW ? 0.13 + i * 0.03 : 0.31 + 0.12 * (i - PCA_SHOW) / (2271 - PCA_SHOW); }
  function pcaReel(i) { return i < PCA_SHOW ? 0.03 : 0.014; }
  function wave(d) { return (d.i * 0.6180339887) % 1; } // spreads a color change over a few clicks instead of one frame
  function sceneColors() {
    if (scene === "path") {
      dots.forEach(function (d) { var on = prog > 0.004 + wave(d) * 0.06; d.ta = on ? 0.22 : 0.7; d.tr = on ? 3 : 2.2; });
    } else if (scene === "pca") {
      dots.forEach(function (d) { var show = d.i < PCA_SHOW && prog < 0.5; d.ta = prog > pcaStart(d.i) + pcaReel(d.i) ? (show ? 0.95 : 0.55) : 0; d.tr = show ? 3.4 : 1.9; d.tc = hexToRgb(show ? INK : GRAY);
        if (show && d.ta > 0.5 && d.a < 0.6) d.a = 0.9; }); // the bead at the tip becomes the dot with no gap
    } else if (scene === "labels") {
      dots.forEach(function (d) { var on = prog > 0.1 + LABEL_ORDER.indexOf(d.label) * 0.17 + wave(d) * 0.07; d.tc = hexToRgb(on ? TYPE_COLORS[d.label] : GRAY); d.ta = 0.8; });
    } else if (scene === "clusters") {
      var fade = lerp(0.8, 0.25, seg(prog, 0.1, 0.2));
      dots.forEach(function (d) { var c = d.cluster - 1, on = prog > 0.38 + c * 0.13 + wave(d) * 0.07; d.tc = hexToRgb(on ? CLUSTER_COLORS[c] : TYPE_COLORS[d.label]); d.ta = on ? 0.85 : fade; });
    } else if (scene === "stable") {
      dots.forEach(function (d) {
        var w = wave(d), sp = stableP(), demoOn = prog > 0.004 + w * 0.05 && sp < 0.6 + w * 0.05, before = prog <= 0.004 + w * 0.05;
        d.tc = hexToRgb(before ? CLUSTER_COLORS[d.cluster - 1] : demoOn ? SEED0 : TYPE_COLORS[d.label]); d.ta = before ? 0.85 : demoOn ? 0.5 : 0.7;
      });
    }
  }

  var legendState = "";
  function legendFor() {
    var dot = function (k) { return '<span><i style="background:' + TYPE_COLORS[k] + '"></i>' + TYPE_NAMES[k] + "</span>"; };
    if (scene === "labels") {
      var n = LABEL_ORDER.filter(function (t, j) { return prog > 0.1 + j * 0.17; });
      return { key: "l" + n.length, items: n.map(dot) };
    }
    if (scene === "explore") {
      var list = picked === "all" ? LABEL_ORDER : [picked];
      return { key: "e" + picked, items: list.map(dot).concat(['<span><b class="lx">✕</b>' + (picked === "all" ? "average of each type" : "its average") + "</span>"]) };
    }
    if (scene === "tsne" || (scene === "stable" && stableP() > 0.6) || (scene === "clusters" && prog <= 0.8)) return { key: "t" + scene, items: LABEL_ORDER.map(dot) };
    if (scene === "clusters") return { key: "c", items: CLUSTER_COLORS.map(function (c, k) { return '<span><i style="background:' + c + '"></i>Cluster ' + (k + 1) + "</span>"; }) };
    return { key: "none", items: [] };
  }
  function updateLegend() {
    var L = legendFor();
    if (L.key === legendState) return;
    legendState = L.key;
    legend.innerHTML = L.items.join("");
    legend.classList.toggle("show", L.items.length > 0);
  }
  var noteState = null;
  function updateNote() {
    var at = { map3d: 0.4, flatten: 0.6, tsne: 0.55, explore: 0.1, end: 0.6 }[scene], on = at != null && prog > at;
    if (on !== noteState) { noteState = on; note.classList.toggle("show", on); }
  }

  // ---------- Axes (lines under the dots, labels on top of them) ----------
  function axes2DTarget() {
    var p = prog;
    switch (scene) {
      case "flatten": return seg(p, 0.55, 0.7);
      case "labels": case "explore": case "stable": case "path": return 1;
      case "end": return 1 - seg(p, 0.42, 0.5);
      case "clusters": return seg(p, 0.05, 0.15);
      case "tsne": return 1 - smooth(seg(p, 0.08, 0.3));
      default: return 0;
    }
  }
  function drawAxes2DLines() {
    if (axesAlpha < 0.01) return;
    ctx.save(); ctx.globalAlpha = axesAlpha * 0.5; ctx.strokeStyle = LINE; ctx.lineWidth = 1;
    var o = proj(0, 0, 0);
    ctx.beginPath(); ctx.moveTo(0, o[1]); ctx.lineTo(W, o[1]); ctx.moveTo(o[0], 0); ctx.lineTo(o[0], H); ctx.stroke();
    ctx.restore();
  }
  function drawAxes2DLabels() {
    if (axesAlpha < 0.01) return;
    var sm = small(), o = proj(0, 0, 0), st = scene === "stable";
    // other maps are lined up onto the main one, so its percentages don't apply to them
    var l1 = st ? (sm ? "main PC1 →" : "main map's PC1 →") : "PC1 (" + data.explained[0].toFixed(1) + "% of variance) →";
    var l2 = st ? (sm ? "↑ main PC2" : "↑ main map's PC2") : "↑ PC2 (" + data.explained[1].toFixed(1) + "%)";
    font(sm ? 11 : 13, "", MONO);
    var y1 = Math.min(H - 16, Math.max(20, o[1] - 8)), x2 = Math.min(W - ctx.measureText(l2).width - 8, Math.max(8, o[0] + 8)), y2 = 18;
    if (sm) { y1 = y2 = (scene === "path" || scene === "end") ? 16 : H - 16; x2 = 12; } // phones: the key needs the top corner, so labels stay on the bottom edge
    if (scene === "flatten" && !sm) { // slide in from where the 3D labels were
      var k = 1 - axesAlpha, b1 = axisEnds(0)[1], b2 = axisEnds(1)[1];
      text(l1, Math.min(W - 12, lerp(W - 12, b1[0] + 6 + ctx.measureText(l1).width, k)), lerp(y1, b1[1] - 4, k), "#d6cfc4", "right", axesAlpha);
      text(l2, lerp(x2, b2[0] + 6, k), lerp(y2, b2[1] - 4, k), "#d6cfc4", "left", axesAlpha);
      return;
    }
    text(l1, W - 12, y1, "#d6cfc4", "right", axesAlpha);
    text(l2, x2, y2, "#d6cfc4", "left", axesAlpha);
  }
  // Where the 3D axes cross: the middle of the view while the cloud turns, sliding to the data's origin
  // (where the flat axes cross) as it flattens, so the hand-off from 3D to 2D axes has no jump.
  function axesCenter() {
    var m = scene === "flatten" ? smooth(seg(prog, 0.12, 0.5)) : scene === "end" ? 1 : 0;
    return [lerp(view.cx, 0, m), lerp(view.cy, 0, m)];
  }
  function axisEnds(k) {
    var L = 13, e = [[L, 0, 0], [0, L, 0], [0, 0, L]][k], c = axesCenter();
    return [proj(-e[0] + c[0], -e[1] + c[1], -e[2]), proj(e[0] + c[0], e[1] + c[1], e[2])];
  }
  function drawAxes3DLines() {
    if (axes3Alpha < 0.01) return;
    ctx.save(); ctx.globalAlpha = axes3Alpha * 0.55; ctx.strokeStyle = "#635c53"; ctx.lineWidth = 1;
    for (var k = 0; k < 3; k++) { var a = axisEnds(k); ctx.beginPath(); ctx.moveTo(a[0][0], a[0][1]); ctx.lineTo(a[1][0], a[1][1]); ctx.stroke(); }
    ctx.restore();
  }
  function drawAxes3DLabels() {
    if (axes3Alpha < 0.01 && scene !== "flatten") return;
    var sm = small(), f = scene === "flatten" ? smooth(seg(prog, 0.02, 0.1)) : 0, oc = axesCenter(), o = proj(oc[0], oc[1], 0);
    var placed = [];
    for (var k = 0; k < 3; k++) {
      if (scene === "flatten" && k < 2 && axesAlpha > 0.5) continue; // the flat labels have taken over
      var b = axisEnds(k)[1], hi = k === 2 && f > 0;
      font(sm ? 11 : 13, hi ? "600" : "", MONO);
      var al = "PC" + (k + 1) + " (" + data.explained[k].toFixed(1) + "%)" + (hi ? (sm ? " → you" : ": turning to point at you") : "");
      var aw = ctx.measureText(al).width, fits = b[0] + 6 + aw < W - 8; // near the right edge: put it on the other side of the axis end
      var lx = fits ? b[0] + 6 : b[0] - 6 - aw, ly = b[1] - 4;
      if (hi) { // once PC3 points at you, its label moves to the left of the ⊙, clear of the PC1 labels on the right
        var sl = smooth(seg(prog, 0.28, 0.42)); lx = lerp(lx, o[0] - 16 - aw, sl); ly = lerp(ly, o[1] - 26, sl);
      }
      placed.forEach(function (q) { if (lx < q[2] && lx + aw > q[0] && ly - 12 < q[3] && ly + 3 > q[1]) ly = q[3] + 14; }); // don't sit on another axis label
      placed.push([lx, ly - 12, lx + aw, ly + 3]);
      text(al, lx, ly, hi ? ACCENT : "#d6cfc4", "left", axes3Alpha);
    }
    if (f > 0) { // PC3 drawn in the accent color, so you can watch it swing toward you
      var a3 = axisEnds(2), end = seg(prog, 0.4, 0.55), keep = 1 - seg(prog, 0.9, 1); // nearly end-on: a point coming out of the screen
      ctx.save(); ctx.globalAlpha = Math.max(axes3Alpha, end * keep) * f; ctx.strokeStyle = ACCENT; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(a3[0][0], a3[0][1]); ctx.lineTo(a3[1][0], a3[1][1]); ctx.stroke();
      if (end > 0) { ctx.globalAlpha = end * keep * f; ctx.beginPath(); ctx.arc(o[0], o[1], 9, 0, 7); ctx.stroke(); ctx.fillStyle = ACCENT; ctx.beginPath(); ctx.arc(o[0], o[1], 2.5, 0, 7); ctx.fill(); }
      ctx.restore();
    }
  }

  // ---------- 01: the grid, and the storm we'll follow ----------
  // The radar grid (the satellite one is the dots themselves) and both headers. Step 02 fades them
  // out at the same rate as the satellite dots, so both sensors hand off together.
  function drawSensorGrids(al) {
    if (al <= 0.01) return;
    var sm = small(), r = sm ? 1.1 : 2.2;
    ctx.save(); ctx.globalAlpha *= al; ctx.fillStyle = "rgba(122,114,104,0.8)";
    dots.forEach(function (d) { ctx.beginPath(); ctx.arc(d.gx + gridDX, d.gy, r, 0, 7); ctx.fill(); });
    ctx.restore();
    var hy = gridTop - (sm ? 36 : 58);
    font(sm ? 11 : 15, "600"); text("SEVIR IR107", W * 0.27, hy, "#f28bbd", "center", al); text("SEVIR VIL", W * 0.73, hy, GREEN, "center", al);
    font(sm ? 9 : 11, "", MONO); text("GOES-16 satellite", W * 0.27, hy + (sm ? 12 : 18), DIM, "center", al); text("NEXRAD radar", W * 0.73, hy + (sm ? 12 : 18), DIM, "center", al);
  }
  function drawGrid() {
    if (scene !== "grid" || !heroDot) return;
    var p = prog, sm = small(), r = sm ? 1.1 : 2.2, L = [heroDot.x, heroDot.y], R = [heroDot.gx + gridDX, heroDot.gy];
    drawSensorGrids(1);
    ctx.fillStyle = "#ffffff"; [L, R].forEach(function (q) { ctx.beginPath(); ctx.arc(q[0], q[1], sm ? 2.2 : 3, 0, 7); ctx.fill(); });
    var a = smooth(seg(p, 0.25, 0.5)), link = smooth(seg(p, 0.55, 0.75));
    if (a > 0) {
      ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.5;
      [L, R].forEach(function (q) { ctx.beginPath(); ctx.arc(q[0], q[1], lerp(22, 8, a), 0, 7); ctx.stroke(); });
      ctx.restore();
      font(sm ? 10 : 13, "600"); text("the storm I'll follow", L[0] + 12, L[1] + (sm ? 18 : 24), INK, "left", a);
    }
    if (link > 0) {
      ctx.save(); ctx.globalAlpha = link; ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(L[0], L[1] - 8); ctx.quadraticCurveTo((L[0] + R[0]) / 2, L[1] - (sm ? 30 : 46), R[0], R[1] - 8); ctx.stroke(); ctx.restore();
      font(sm ? 9 : 12, "", MONO); text("2,271 storms in both, matched by event ID", W / 2, gridBot + (sm ? 16 : 26), INK, "center", link);
    }
  }

  // ---------- 02: two sensors, one image ----------
  function drawImageScene() {
    if (scene !== "image" || !heroDot) return;
    drawSensorGrids(sceneMul());
    var p = prog, sm = small(), I = imageLayout(), t = I.t, big = I.big, rowY = I.rowY, xs = I.xs, compY = I.compY;
    var pop = smooth(seg(p, 0, 0.22));           // each image grows out of its storm's dot in its own dataset
    var avg = smooth(seg(p, 0.26, 0.46));        // the average of the two forms
    var merge = smooth(seg(p, 0.55, 0.85));      // the three stack into one image below
    var from = [[heroDot.gx, heroDot.gy], [heroDot.gx + gridDX, heroDot.gy]];
    var keys = ["ir", "vil", "avg"];
    var labels = sm ? ["Satellite IR", "Radar VIL", "Average"] : ["Satellite IR107", "Radar VIL", "Average of the two"];
    var subs = sm ? ["cold tops → dark", "water → green"] : ["cold cloud tops → dark", "water in the air → green"];
    [0, 1].forEach(function (i) {
      drawImg(LAYERS[keys[i]], lerp(from[i][0], xs[i], pop), lerp(from[i][1], rowY, pop), lerp(4, t, pop), 1, lerp(2, 8, pop));
      var la = seg(pop, 0.7, 1);
      font(sm ? 10 : 13, "600"); text(labels[i], xs[i], rowY + t / 2 + (sm ? 14 : 20), INK, "center", la);
      font(sm ? 9 : 12, "", MONO); text(subs[i], xs[i], rowY + t / 2 + (sm ? 26 : 38), DIM, "center", la);
    });
    if (avg > 0) {
      [0, 1].forEach(function (i) { drawImg(LAYERS[keys[i]], lerp(xs[i], xs[2], avg), rowY, t * lerp(0.7, 0.9, avg), 0.4 * seg(avg, 0.05, 0.3) * (1 - avg)); });
      drawImg(LAYERS.avg, xs[2], rowY, t, avg);
      font(sm ? 10 : 13, "600"); text(labels[2], xs[2], rowY + t / 2 + (sm ? 14 : 20), INK, "center", avg);
      font(sm ? 9 : 12, "", MONO); text(sm ? "mean → blue" : "(IR + VIL) / 2 → blue", xs[2], rowY + t / 2 + (sm ? 26 : 38), DIM, "center", avg);
    }
    if (merge > 0) {
      font(sm ? 22 : 30, "300");
      text("+", (xs[0] + xs[1]) / 2, rowY + 10, INK, "center", merge);
      text("+", (xs[1] + xs[2]) / 2, rowY + 10, INK, "center", merge);
      text("=", W / 2, lerp(rowY + t / 2 + 60, compY - t / 2 - 18, 0.5), INK, "center", merge);
      keys.forEach(function (k, i) { drawImg(LAYERS[k], lerp(xs[i], W / 2, merge), lerp(rowY, compY, merge), t * lerp(1, 0.9, merge), 0.35 * (1 - merge)); });
      drawImg(LAYERS.comp, W / 2, compY, t, merge);
      font(sm ? 10 : 13, "600"); text("Stacked as red, green, blue: what the network sees", W / 2, compY + t / 2 + 20, INK, "center", merge);
    }
  }

  // ---------- 03: training ----------
  var packets = [], lastSpawn = 0, pulses = [], batchCount = 0;
  function trainAccAt(iter) {
    var a = X.trainAcc, n = Math.max(1, Math.min(a.length, Math.round(iter))), s = 0, c = 0;
    for (var i = Math.max(0, n - 25); i < n; i++) { s += a[i]; c++; }
    return c ? s / c : 25;
  }
  // The network diagram. build (0-1) draws it block by block; hi highlights one block.
  function drawNetwork(N, build, hi, alpha, hiA) {
    if (alpha <= 0.01) return;
    if (hiA == null) hiA = 1;
    var sm = small();
    ctx.save(); ctx.globalAlpha *= alpha;
    font(sm ? 11 : 13, "600"); text("ResNet18, pretrained on ImageNet", N.left, N.top - 2, INK, "left", build);
    font(sm ? 10 : 12, "", MONO); text("last layer swapped: 1,000 classes → 4 storm types", N.left, N.top + 15, DIM, "left", build);
    N.blocks.forEach(function (b, i) {
      var a = smooth(seg(build, i / 7 * 0.7, i / 7 * 0.7 + 0.3)); if (a <= 0) return;
      var r = blockRect(N, i), on = i === hi && hiA > 0.5;
      ctx.save(); ctx.globalAlpha *= a;
      if (i === hi && hiA > 0 && hiA < 1) { // the highlight fades in instead of switching on
        ctx.save(); ctx.globalAlpha *= hiA; ctx.fillStyle = "rgba(118,195,239,0.2)"; ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5; rrect(r.x, r.y, r.w, r.h, 4); ctx.fill(); ctx.stroke(); ctx.restore();
        ctx.globalAlpha *= 1 - hiA; on = false;
      }
      ctx.fillStyle = on ? "rgba(118,195,239,0.2)" : i === 6 ? "rgba(194,172,250,0.22)" : i === 5 ? "rgba(98,210,176,0.16)" : "rgba(255,255,255,0.05)";
      ctx.strokeStyle = on ? GOLD : i === 6 ? ACCENT : i === 5 ? GREEN : LINE; ctx.lineWidth = on ? 1.5 : 1;
      rrect(r.x, r.y, r.w, r.h, 4); ctx.fill(); ctx.stroke(); ctx.restore();
      font(sm ? 9 : 11, "", MONO);
      text(b[0], r.x + r.w / 2, N.midY + N.nh / 2 + 16, on ? GOLD : i === 6 ? ACCENT : i === 5 ? GREEN : DIM, "center", a);
      if (i === 5) text("512", r.x + r.w / 2, N.midY + N.nh / 2 + 29, GREEN, "center", a);
      if (i === 6) text("new", r.x + r.w / 2, N.midY + N.nh / 2 + 29, ACCENT, "center", a);
    });
    ctx.restore();
  }
  function drawTrain(now) {
    if (scene !== "train") { packets = []; pulses = []; return; }
    // The first 30% of the scroll is the image being enlarged and moved in; the rest runs the original timeline.
    var p = prog < 0.42 ? lerp(0, 0.15, seg(prog, 0.18, 0.42)) : 0.15 + (prog - 0.42) / 0.58 * 0.85; // the network builds over several clicks
    var sm = small(), N = netLayout(), I = imageLayout();
    // On a phone there's no room for all three at once, so they take turns: network, then curves, then test results.
    var netA = sm ? 1 - seg(p, 0.45, 0.5) : 1, chA = sm ? seg(p, 0.48, 0.53) * (1 - seg(p, 0.72, 0.77)) : seg(p, 0.1, 0.16);
    var iter = (sm ? seg(p, 0.5, 0.7) : seg(p, 0.14, 0.62)) * X.trainIter.length, netIter = seg(p, 0.14, 0.62) * X.trainIter.length;
    // The stacked image from step 2 slides into the network's input while the network builds.
    // First it's enlarged from 192 x 192 to the 224 x 224 that ResNet18 takes.
    var grow = smooth(seg(prog, 0.03, 0.13)), intro = smooth(seg(prog, 0.18, 0.34)), t0 = I.t * lerp(1, 224 / 192, grow);
    if (intro < 1) drawImg(LAYERS.comp, lerp(W / 2, N.x0, intro), lerp(I.compY, N.midY, intro), lerp(t0, sm ? 9 : 12, intro), 1, lerp(8, 2, intro));
    var ra = seg(prog, 0.01, 0.04) * (1 - seg(prog, 0.17, 0.21));
    if (ra > 0) {
      font(sm ? 12 : 15, "600", MONO); text(Math.round(lerp(192, 224, grow)) + " × " + Math.round(lerp(192, 224, grow)), W / 2, I.compY - t0 / 2 - 12, grow < 1 ? INK : GOLD, "center", ra);
      font(sm ? 9 : 11, "", MONO); text("enlarged to the input size ResNet18 was built for", W / 2, I.compY + t0 / 2 + 18, DIM, "center", ra);
    }
    drawNetwork(N, seg(p, 0.03, 0.12), -1, netA);
    ctx.save(); ctx.globalAlpha = netA;
    var midY = N.midY, nh = N.nh, left = N.left, bw = N.bw, right = N.right, top = N.top;
    var piles = [["Train", X.nTrain], ["Val", X.nVal], ["Test", X.nTest]], pa = seg(p, 0.06, 0.12);
    piles.forEach(function (pl, i) {
      var n = pl[1].reduce(function (a, b) { return a + b; }, 0), y = top + 34 + i * (nh / 3 + 4), x = W * 0.03, h = nh / 3 - 6;
      ctx.save(); ctx.globalAlpha *= pa;
      for (var k = 0; k < 4; k++) { ctx.fillStyle = "rgba(255,255,255," + (0.05 + k * 0.03) + ")"; rrect(x + k * 3, y + k * 2, W * 0.09, h - 6, 3); ctx.fill(); }
      ctx.restore();
      font(sm ? 9 : 11, "600"); text(pl[0] + " " + n.toLocaleString(), x + 2, y + h + 6, i === 0 ? INK : DIM, "left", pa);
    });
    // Images flowing through: each one a storm (border = its true label).
    var acc = trainAccAt(netIter) / 100;
    if (p > 0.12 && p < (sm ? 0.45 : 0.62) && now - lastSpawn > 420) {
      lastSpawn = now;
      var r = Math.random(), lab = r < 0.53 ? 2 : r < 0.83 ? 1 : r < 0.94 ? 0 : 3;
      packets.push({ t0: now, lab: lab, right: Math.random() < acc });
    }
    var x0 = N.x0, x1 = right - bw * 0.2, dur = 2200;
    packets = packets.filter(function (pk) { return now - pk.t0 < dur + 500; });
    packets.forEach(function (pk) {
      var k = (now - pk.t0) / dur, x = lerp(x0, x1, Math.min(1, k)), s = sm ? 9 : 12;
      ctx.save(); ctx.globalAlpha *= k > 1 ? Math.max(0, 1 - (k - 1) * 2) : 1;
      ctx.fillStyle = "#221f1b"; ctx.strokeStyle = TYPE_COLORS[TYPES[pk.lab]]; ctx.lineWidth = 2;
      rrect(x - s / 2, midY - s / 2, s, s, 2); ctx.fill(); ctx.stroke(); ctx.restore();
      if (k >= 1 && !pk.done) {
        pk.done = true;
        batchCount++;
        if (batchCount % 4 === 0) pulses.push({ t0: now }); // end of a batch: one update from all of its images
      }
      if (k >= 1) { font(sm ? 12 : 15, "700"); text(pk.right ? "✓" : "✗", x1 + 4, midY - 14, pk.right ? GREEN : RED, "left", 1 - (k - 1) * 2); }
    });
    // After each batch, one pulse back through the layers: every weight adjusted a little.
    pulses = pulses.filter(function (pu) { return now - pu.t0 < 900; });
    pulses.forEach(function (pu) {
      var k = (now - pu.t0) / 900, x = lerp(x1, left + bw * 0.4, k);
      ctx.save(); ctx.globalAlpha *= 0.7 * (1 - k); ctx.strokeStyle = ACCENT; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, midY - nh * 0.55); ctx.lineTo(x, midY + nh * 0.55); ctx.stroke(); ctx.restore();
    });
    if (p > 0.12 && p < (sm ? 0.45 : 0.62)) { font(sm ? 8 : 10, "", MONO); text(sm ? "illustration: 1 square = 8 storms" : "illustration: 1 square = 8 storms, at the real class mix and that iteration's accuracy", sm ? W * 0.03 : left, midY + nh / 2 + (sm ? 58 : 66), DIM, "left", 0.85 * seg(p, 0.12, 0.16) * netA); }
    if (p > 0.12 && p < 0.62) { font(sm ? 9 : 12, "", MONO); text(sm ? "each batch of 32: loss → backprop → every weight adjusted" : "each batch of 32: loss → backprop → every weight nudged (SGDM, rate 0.0001)", sm ? W * 0.03 : left, midY + nh / 2 + (sm ? 44 : 48), ACCENT, "left", 0.85 * seg(p, 0.12, 0.16)); }
    ctx.restore();
    if (chA <= 0 && !(sm && p > 0.72)) return;
    ctx.save(); ctx.globalAlpha = chA;

    // Accuracy curves (real training log) and, later, the test confusion matrix.
    var cm = smooth(sm ? seg(p, 0.74, 0.82) : seg(p, 0.64, 0.8));
    var cTop = H * (sm ? 0.14 : 0.52), cH = H * (sm ? 0.5 : 0.36), cL = W * 0.1, cW = lerp(W * 0.82, W * (sm ? 0.84 : 0.44), sm ? 0 : cm);
    var maxIt = X.trainIter.length;
    function px(it) { return cL + (it / maxIt) * cW; }
    function py(a) { return cTop + cH - (a / 100) * cH; }
    ctx.save();
    ctx.strokeStyle = LINE; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cL, cTop); ctx.lineTo(cL, cTop + cH); ctx.lineTo(cL + cW, cTop + cH); ctx.stroke();
    font(sm ? 9 : 11, "", MONO);
    [0, 50, 100].forEach(function (v) { text(v + "%", cL - 6, py(v) + 4, DIM, "right"); });
    text("iterations (10 epochs) →", cL + cW, cTop + cH + 16, DIM, "right");
    var base53 = 100 * X.nTest[2] / X.nTest.reduce(function (a, b) { return a + b; }, 0); // always guess thunderstorm wind
    ctx.setLineDash([4, 4]); ctx.strokeStyle = "rgba(118,195,239,0.7)";
    ctx.beginPath(); ctx.moveTo(cL, py(base53)); ctx.lineTo(cL + cW, py(base53)); ctx.stroke(); ctx.setLineDash([]);
    var shown = Math.round(iter);
    ctx.globalAlpha = 0.18 * chA; ctx.strokeStyle = INK; ctx.beginPath();
    for (var i = 0; i < shown; i++) { var yy = py(X.trainAcc[i]); if (i) ctx.lineTo(px(i), yy); else ctx.moveTo(px(i), yy); }
    ctx.stroke();
    ctx.globalAlpha = chA; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath();
    for (i = 1; i < shown; i++) { yy = py(trainAccAt(i + 1)); if (i > 1) ctx.lineTo(px(i), yy); else ctx.moveTo(px(i), yy); }
    ctx.stroke();
    ctx.strokeStyle = ACCENT; ctx.fillStyle = ACCENT; ctx.beginPath();
    var started = false;
    X.valIter.forEach(function (it, k) {
      if (it > shown) return;
      var xx = px(it), y2 = py(X.valAcc[k]);
      if (started) ctx.lineTo(xx, y2); else { ctx.moveTo(xx, y2); started = true; }
    });
    ctx.stroke();
    X.valIter.forEach(function (it, k) { if (it <= shown) { ctx.beginPath(); ctx.arc(px(it), py(X.valAcc[k]), 2.5, 0, 7); ctx.fill(); } });
    ctx.restore();
    // Key, in one row under the chart so it never sits on a curve.
    font(sm ? 9 : 11, "600");
    var ky = cTop + cH + (sm ? 28 : 34), kx = cL, items = [["training (smoothed)", INK, false], ["validation", ACCENT, false], ["always guess T-storm wind: " + fmt(base53) + "%", GOLD, true]];
    items.forEach(function (it) {
      var wid = 21 + ctx.measureText(it[0]).width;
      if (kx > cL && kx + wid > cL + cW) { kx = cL; ky += sm ? 13 : 16; } // wrap to the chart's width
      ctx.save(); ctx.strokeStyle = it[1]; ctx.lineWidth = 2; if (it[2]) ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(kx, ky - 4); ctx.lineTo(kx + 16, ky - 4); ctx.stroke(); ctx.restore();
      text(it[0], kx + 21, ky, it[1]);
      kx += 21 + ctx.measureText(it[0]).width + 16;
    });
    if (sm ? shown >= 400 : p > 0.6) {
      var a = sm ? seg(shown, 400, 440) : seg(p, 0.6, 0.66);
      font(sm ? 10 : 12, "", MONO);
      text((sm ? "kept (iteration 400): train " : "kept network (iteration 400): train ") + fmt(X.acc[0]) + "% · " + (sm ? "val " : "validation ") + fmt(X.acc[1]) + "%", cL, cTop - 8, INK, "left", a);
    }
    // MATLAB kept the network from the iteration with the lowest validation loss, not the last one.
    if (shown >= 400) {
      var kx4 = px(400);
      ctx.save(); ctx.strokeStyle = "rgba(98,210,176,0.8)"; ctx.setLineDash([3, 3]); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(kx4, cTop); ctx.lineTo(kx4, cTop + cH); ctx.stroke(); ctx.restore();
      font(sm ? 9 : 11, "600", MONO); text("kept: lowest validation loss", kx4 - 4, cTop + cH - 8, GREEN, "right");
    }
    ctx.restore();
    if (cm > 0) drawConfusion(cm, sm);
  }
  function drawConfusion(a, sm) {
    var C = X.confusion, n = 4, total = 0, right = 0;
    C.forEach(function (r, i) { r.forEach(function (v, j) { total += v; if (i === j) right += v; }); });
    var cell = sm ? Math.min(W * 0.13, H * 0.15, 38) : Math.min(W * 0.075, H * 0.07, 50);
    var gx = sm ? W / 2 - cell * 1.6 : W * 0.66, gy = sm ? H * 0.17 : H * 0.6;
    ctx.save(); ctx.globalAlpha = a;
    font(sm ? 10 : 12, "600");
    text("Test set: " + fmt(X.acc[2]) + "% (" + right + " of " + total + ")", gx, gy - (sm ? 8 : 30), INK);
    font(sm ? 9 : 11, "", MONO);
    if (!sm) text("predicted →", gx + cell * 2, gy - 12, DIM, "center");
    var abbr = ["Flood", "Hail", "Wind", "Torn."];
    for (var i = 0; i < n; i++) {
      var rowSum = C[i].reduce(function (x, y) { return x + y; }, 0);
      text(abbr[i], gx - 6, gy + i * cell + cell / 2 + 4, TYPE_COLORS[TYPES[i]], "right");
      for (var j = 0; j < n; j++) {
        var show = seg(a, (i * n + j) / 20, (i * n + j) / 20 + 0.25);
        var v = C[i][j], f = rowSum ? v / rowSum : 0;
        ctx.globalAlpha = a * show;
        ctx.fillStyle = i === j ? "rgba(98,210,176," + (0.12 + 0.75 * f) + ")" : "rgba(255,122,154," + (0.06 + 0.6 * f) + ")";
        ctx.fillRect(gx + j * cell + 1, gy + i * cell + 1, cell - 2, cell - 2);
        text(String(v), gx + j * cell + cell / 2, gy + i * cell + cell / 2 + 4, INK, "center");
      }
    }
    ctx.globalAlpha = a;
    text("Tornado: 0 of " + C[3].reduce(function (x, y) { return x + y; }, 0) + " right", gx, gy + n * cell + 16, RED);
    ctx.restore();
  }

  // ---------- 04: inside the last layer, 7 x 7 maps ----------
  function mapMean(M) { var s = 0; M.forEach(function (r) { r.forEach(function (v) { s += v; }); }); return s / 49; }
  function drawMap7(M, cx, cy, size, avg, mean, alpha) {
    var c = size / 7;
    ctx.save(); ctx.globalAlpha *= alpha;
    for (var r = 0; r < 7; r++) for (var q = 0; q < 7; q++) {
      ctx.fillStyle = heat(lerp(M[r][q], mean, avg), max7);
      ctx.fillRect(cx - size / 2 + q * c, cy - size / 2 + r * c, c + 0.4, c + 0.4);
    }
    ctx.strokeStyle = "rgba(255,255,255,0.25)"; ctx.lineWidth = 1; ctx.strokeRect(cx - size / 2, cy - size / 2, size, size);
    ctx.restore();
  }
  function barX(B, i) { return B.L + i * (B.R - B.L) / 512 + (B.R - B.L) / 1024; }
  function drawBarAxes(B, a, title) {
    var sm = small(), vmax = Math.max.apply(null, X.heroRaw);
    ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = LINE; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(B.L, B.base - B.bh); ctx.lineTo(B.L, B.base); ctx.lineTo(B.R, B.base); ctx.stroke(); ctx.restore();
    font(sm ? 9 : 11, "", MONO);
    text(fmt(vmax), B.L - 5, B.base - B.bh + 4, DIM, "right", a); text("0", B.L - 5, B.base + 4, DIM, "right", a);
    text("feature 1", B.L, B.base + 15, DIM, "left", a); text("512", B.R, B.base + 15, DIM, "right", a);
    font(sm ? 10 : 13, "600"); text(title, B.L, B.base - B.bh - 10, INK, "left", a);
  }
  function drawBar(B, i, h, color, w) {
    var x = barX(B, i);
    ctx.strokeStyle = color; ctx.lineWidth = w || Math.max(1, (B.R - B.L) / 512 * 0.75);
    ctx.beginPath(); ctx.moveTo(x, B.base); ctx.lineTo(x, B.base - Math.max(0.5, h)); ctx.stroke();
  }
  function drawPixels() {
    if (scene !== "pixels") return;
    var p = prog, sm = small(), N = netLayout(), P = pixLayout(), B = barsLayout(), v = X.heroRaw, vmax = Math.max.apply(null, v);
    // 1. The image runs through the network again, to its last layer of filters (layer 4).
    var go = smooth(seg(p, 0.02, 0.09)), land = smooth(seg(p, 0.1, 0.17));
    drawNetwork(N, 1, 4, 1 - smooth(seg(p, 0.11, 0.17)), smooth(seg(p, 0.03, 0.08)));
    var L4 = blockRect(N, 4);
    if (p > 0.06) { font(sm ? 10 : 12, "600"); text(sm ? "last layer" : "last layer of filters", L4.x + L4.w / 2, L4.y + L4.h + (sm ? 40 : 34), GOLD, "center", seg(p, 0.06, 0.09) * (1 - land)); }
    var ix = lerp(lerp(N.x0, L4.x + L4.w / 2, go), P.ix, land), iy = lerp(N.midY, P.iy, land);
    drawImg(LAYERS.comp, ix, iy, lerp(sm ? 9 : 12, P.S, land), 1, lerp(2, 6, land));
    // 2. A 7 x 7 grid over the image: each cell of a map lines up with one 32 x 32-pixel patch.
    var g = seg(p, 0.16, 0.22);
    if (g > 0) {
      ctx.save(); ctx.globalAlpha = 0.6 * g; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1;
      for (var k = 1; k < 7; k++) {
        var gx = P.ix - P.S / 2 + k * P.S / 7, gy = P.iy - P.S / 2 + k * P.S / 7;
        ctx.beginPath(); ctx.moveTo(gx, P.iy - P.S / 2); ctx.lineTo(gx, P.iy + P.S / 2); ctx.moveTo(P.ix - P.S / 2, gy); ctx.lineTo(P.ix + P.S / 2, gy); ctx.stroke();
      }
      ctx.restore();
    }
    // 3. The 16 strongest of its 512 maps fan out (0.26-0.44); 4. each averages to one number (0.48-0.69),
    // the numbers hold, then each drops into its bar (0.74-0.88); 5. the other 496 bars rise (0.88-0.98).
    var M = X.maps7, done = {}, labels = [], gridOut = seg(p, 0.86, 0.92);
    var axA = seg(p, 0.42, 0.47);
    if (axA > 0) drawBarAxes(B, axA, "pool5: the average of each map = this storm's 512 numbers (all ≥ 0)");
    M.forEach(function (map, j) {
      var fan = smooth(seg(p, 0.26 + j * 0.008, 0.32 + j * 0.008));
      var avg = smooth(seg(p, 0.48 + j * 0.012, 0.53 + j * 0.012));
      var drop = smooth(seg(p, 0.74 + j * 0.006, 0.79 + j * 0.006));
      var idx = X.mapIdx[j] - 1, mean = mapMean(map);
      if (drop >= 1) { done[idx] = 1; return; }
      if (fan <= 0) return;
      var sx = P.gx0 + (j % 8) * P.gapx + P.gapx / 2, sy = P.gy0 + Math.floor(j / 8) * P.gapy + P.m / 2;
      var cx = lerp(P.ix, sx, fan), cy = lerp(P.iy, sy, fan), size = lerp(P.S, P.m, fan) * lerp(1, 0.55, avg);
      labels.push([idx, mean, sx, sy, fan, avg, drop]);
      if (drop > 0) {
        // the averaged square becomes its bar
        var h = v[idx] / vmax * B.bh, bx = barX(B, idx);
        var x = lerp(cx, bx, drop), top = lerp(cy - size / 2, B.base - h, drop), bot = lerp(cy + size / 2, B.base, drop), w = lerp(size, 2, drop);
        ctx.fillStyle = heat(mean, max7); ctx.fillRect(x - w / 2, top, w, Math.max(1, bot - top));
        ctx.save(); ctx.globalAlpha *= smooth(seg(drop, 0.35, 0.85)); ctx.fillStyle = ACCENT; ctx.fillRect(x - w / 2, top, w, Math.max(1, bot - top)); ctx.restore();
        return;
      }
      drawMap7(map, cx, cy, size, avg, mean, 1);
    });
    if (axA > 0) {
      // The other 496: each leaves the image from one of its 7 x 7 cells and drops into its spot.
      for (var i = 0; i < 512; i++) {
        if (done[i]) { drawBar(B, i, v[i] / vmax * B.bh, ACCENT); continue; }
        var st = 0.86 + ((i * 37) % 512) / 512 * 0.09, fl = smooth(seg(p, st, st + 0.035));
        if (fl <= 0) continue;
        var bh = v[i] / vmax * B.bh;
        if (fl >= 1) { drawBar(B, i, bh, "rgba(194,172,250,0.9)"); continue; }
        var cx0 = P.ix - P.S / 2 + ((i % 7) + 0.5) * P.S / 7, cy0 = P.iy - P.S / 2 + ((Math.floor(i / 7) % 7) + 0.5) * P.S / 7;
        var fx = lerp(cx0, barX(B, i), fl), fy = lerp(cy0, B.base - bh / 2, fl), fh = lerp(3, bh, fl * fl);
        ctx.fillStyle = "rgba(118,195,239," + lerp(0.95, 0.85, fl) + ")"; ctx.fillRect(fx - 1, fy - fh / 2, 2, Math.max(2, fh));
      }
    }
    // Labels last, so nothing moving covers them.
    if (g > 0) {
      font(sm ? 9 : 11, "", MONO);
      if (sm) { text("7 × 7 grid", P.ix - P.S / 2, P.iy + P.S / 2 + 12, DIM, "left", g); text("1 cell ↔ 32×32 px", P.ix - P.S / 2, P.iy + P.S / 2 + 23, DIM, "left", g); }
      else text("7 × 7 grid: one cell ↔ a 32 × 32-pixel patch", P.ix - P.S / 2, P.iy + P.S / 2 + 14, DIM, "left", g);
    }
    if (p > 0.26) { font(sm ? 10 : 12, "600"); text("16 of this storm's 512 maps (strongest first)", P.gx0, P.gy0 - (sm ? 16 : 22), INK, "left", seg(p, 0.26, 0.3) * (1 - gridOut)); }
    labels.forEach(function (q) {
      font(sm ? 8 : 10, "", MONO);
      text("#" + (q[0] + 1), q[2], q[3] - P.m / 2 - 4, DIM, "center", q[4] * (1 - q[5]));
      font(sm ? 9 : 11, "600", MONO);
      text(fmt(q[1], 2), q[2], q[3] + P.m / 2 + (sm ? 11 : 14), INK, "center", q[5] * (1 - q[6]));
    });
    if (p > 0.34 && !sm) { font(sm ? 9 : 11, "", MONO); text("+ 496 more maps, done the same way", P.gx0 + 8 * P.gapx, P.gy0 + 2 * P.gapy + (sm ? 8 : 10), DIM, "right", seg(p, 0.34, 0.4) * (1 - gridOut)); }
    if (p > 0.62 && p < 0.8 && !sm) { font(sm ? 10 : 12, "600"); text("each map's 49 cells averaged into one number", P.gx0 + 8 * P.gapx, P.gy0 + 2 * P.gapy + (sm ? 22 : 28), GOLD, "right", seg(p, 0.62, 0.66) * (1 - seg(p, 0.74, 0.78))); }
    font(sm ? 8 : 10, "", MONO);
    if (!sm) text("maps: layer res5b_relu, exported for this page; pool5 averages them", W - 8, H - 6, DIM, "right", seg(p, 0.3, 0.36) * 0.8);
  }

  // ---------- 05: one storm, one point ----------
  function drawFeatures() {
    if (scene !== "features") return;
    var p = prog, sm = small(), v = X.heroRaw, vmax = Math.max.apply(null, v), B = barsLayout(), P = pixLayout(), D = dotSpot();
    var into = smooth(seg(p, 0.02, 0.16)); // the image shrinks into the point
    if (into < 1) drawImg(LAYERS.comp, lerp(P.ix, D[0], into), lerp(P.iy, D[1], into), lerp(P.S, 8, into), 1 - seg(p, 0.13, 0.17), lerp(6, 4, into));
    var fly = seg(p, 0.18, 0.8), axA = 1 - seg(p, 0.7, 0.8);
    drawBarAxes(B, axA, "pool5: the average of each map = this storm's 512 numbers (all ≥ 0)");
    ctx.save();
    for (var i = 0; i < 512; i++) {
      var start = (i / 512) * 0.8, k = smooth(seg(fly, start, start + 0.2)), h = (v[i] / vmax) * B.bh;
      if (k >= 1) continue;
      var x = lerp(barX(B, i), D[0], k), yTop = lerp(B.base - h, D[1] - 2, k), yBot = lerp(B.base, D[1] + 2, k);
      ctx.strokeStyle = k > 0 ? "rgba(118,195,239," + (0.9 - 0.5 * k) + ")" : ACCENT;
      ctx.lineWidth = Math.max(1, (B.R - B.L) / 512 * 0.75);
      ctx.beginPath(); ctx.moveTo(x, yBot); ctx.lineTo(x, Math.min(yBot - 0.5, yTop)); ctx.stroke();
    }
    ctx.restore();
    if (into > 0.85) {
      var got = Math.round(clamp(fly / 0.95, 0, 1) * 512);
      ctx.save();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(D[0], D[1], 5, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255," + (0.3 + 0.5 * got / 512) + ")"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(D[0], D[1], 10 + 8 * got / 512, 0, 7); ctx.stroke(); ctx.restore();
      font(sm ? 11 : 13, "", MONO);
      text(got + " / 512 coordinates", D[0], sm ? D[1] - 22 : D[1] + 40, got === 512 ? INK : DIM, "center", seg(p, 0.18, 0.24));
    }
    var big = smooth(seg(p, 0.8, 0.9));
    if (big > 0) {
      font(sm ? 20 : 30, "600"); text("1 storm = 1 point", D[0], D[1] - 36, INK, "center", big);
      font(sm ? 11 : 14, "600"); text("its 512 numbers are its coordinates in 512-dimensional space", D[0], D[1] + 64, ACCENT, "center", big);
    }
  }

  // ---------- 06: the table ----------
  function drawTable() {
    if (scene !== "table") return;
    var p = prog, sm = small(), T = LAY.T, D = dotSpot(), hy = T.y + T.h * (X.hero + 0.5) / 2271, v = X.heroRaw;
    var stretch = smooth(seg(p, 0.03, 0.22)), reveal = smooth(seg(p, 0.24, 0.42)), thin = smooth(seg(p, 0.42, 0.52)), lab = seg(p, 0.4, 0.5);
    // The rest of the table grows out from this storm's row.
    if (reveal > 0 && LAYERS.matrix.complete) {
      var y0 = lerp(hy, T.y, reveal), y1 = lerp(hy, T.y + T.h, reveal);
      ctx.save(); ctx.beginPath(); ctx.rect(T.x, y0, T.w, y1 - y0); ctx.clip();
      ctx.drawImage(LAYERS.matrix, T.x, T.y, T.w, T.h); ctx.restore();
      ctx.save(); ctx.globalAlpha = reveal; ctx.strokeStyle = LINE; ctx.strokeRect(T.x, y0, T.w, y1 - y0); ctx.restore();
    }
    // The point stretches into a row: its 512 numbers side by side (brighter = bigger).
    var x0 = lerp(D[0], T.x, stretch), x1 = lerp(D[0], T.x + T.w, stretch), y = lerp(D[1], hy, stretch), sh = lerp(lerp(10, 7, stretch), 1.6, thin);
    if (x1 - x0 < 10) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(D[0], D[1], 5, 0, 7); ctx.fill(); }
    else {
      var white = 1 - seg(stretch, 0.1, 0.5), cw = (x1 - x0) / 512;
      for (var i = 0; i < 512; i++) {
        var g = Math.round(255 * Math.min(1, v[i] / heroQ));
        var c = [lerp(g, 255, white), lerp(g, 255, white), lerp(g, 255, white)].map(function (u, k) { return Math.round(lerp(u, [98, 210, 176][k], thin)); });
        ctx.fillStyle = "rgb(" + c.join(",") + ")"; ctx.fillRect(x0 + i * cw, y - sh / 2, cw + 0.4, sh);
      }
    }
    // Labels, the storm-type bands, and the green arrow on this storm's row.
    if (lab > 0) {
      var counts = TYPES.map(function (t) { return data.labels.filter(function (l) { return l === t; }).length; }), yy = T.y;
      ctx.save(); ctx.globalAlpha = lab;
      TYPES.forEach(function (t, i) {
        var hh = T.h * counts[i] / 2271;
        ctx.fillStyle = TYPE_COLORS[t]; ctx.fillRect(T.x - 10, yy + 1, 5, hh - 2);
        font(sm ? 9 : 11, "", MONO); if (hh > 14) text(SHORT[t], T.x - 16, yy + hh / 2 + 4, TYPE_COLORS[t], "right");
        yy += hh;
      });
      ctx.restore();
      font(sm ? 10 : 12, "", MONO);
      text("512 features →", T.x, T.y - 10, DIM, "left", lab); text("2,271 storms ↓", T.x + T.w, T.y - 10, DIM, "right", lab);
    }
    if (thin > 0) {
      ctx.save(); ctx.globalAlpha = thin;
      arrow(Math.min(W - 6, T.x + T.w + (sm ? 34 : 58)), hy, T.x + T.w + 4, hy, GREEN, 2);
      ctx.restore();
      font(sm ? 9 : 12, "600");
      text("this storm", W - 6, hy - (sm ? 18 : 24), GREEN, "right", thin);
      text("1 row of 2,271", W - 6, hy - (sm ? 7 : 10), GREEN, "right", thin);
    }
  }

  // ---------- 07: what PCA does ----------
  function demoVar(th) { var c = Math.cos(th), s = Math.sin(th); return demo.sxx * c * c + 2 * demo.sxy * c * s + demo.syy * s * s; }
  function pcaLen() { return Math.min(W, H) * 0.45; }
  function drawPCA() {
    if (scene !== "pca") return;
    var sm = small(), p = prog, T = LAY.T;
    // Two columns of the table light up, then each row leaves as a point (the dots do that part).
    var hi = smooth(seg(p, 0.03, 0.09)), sw = smooth(seg(p, 0.16, 0.42));
    var L0 = pcaLen(), axA = seg(p, 0.38, 0.44);
    if (LAYERS.matrix.complete) {
      // Rows not reached yet stay whole; rows being reeled in shrink toward their side, a bead at the tip.
      var img = LAYERS.matrix, iw = img.naturalWidth, ih = img.naturalHeight, rowH = T.h / 2271;
      var iS = 0, iD = 0; // rows that have started reeling / finished reeling (they go in order, top to bottom)
      while (iS < 2271 && p >= pcaStart(iS)) iS++;
      while (iD < iS && p >= pcaStart(iD) + pcaReel(iD)) iD++;
      ctx.save(); ctx.globalAlpha = lerp(1, 0.4, hi);
      if (iS < 2271) ctx.drawImage(img, 0, ih * iS / 2271, iw, ih * (2271 - iS) / 2271, T.x, T.y + rowH * iS, T.w, rowH * (2271 - iS));
      ctx.globalAlpha = 1;
      var beads = [];
      for (var r = iD; r < iS; r++) {
        var f = 1 - smooth(seg(p, pcaStart(r), pcaStart(r) + pcaReel(r))), len = T.w * f, left = r % 2 === 0;
        var show = r < PCA_SHOW, hh = show ? 7 : Math.max(rowH, 0.7), ry = show ? T.y + 4 : T.y + rowH * r;
        if (len < 0.5) continue;
        var dx = left ? T.x : T.x + T.w - len, sx = left ? 0 : iw * (1 - f);
        ctx.drawImage(img, sx, ih * r / 2271, iw * f, Math.max(ih / 2271, 1), dx, ry - (show ? hh / 2 : 0), len, hh);
        if (show) { ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(dx, ry - hh / 2, len, hh); }
        beads.push([left ? T.x + len : T.x + T.w - len, ry, show ? lerp(1.5, 3.4, 1 - f) : 0.8, show ? 1 : 0.45]);
      }
      ctx.fillStyle = INK; beads.forEach(function (b) { ctx.globalAlpha = b[3]; ctx.beginPath(); ctx.arc(b[0], b[1], b[2], 0, 7); ctx.fill(); });
      ctx.restore();
      // While the first rows go, say what is happening.
      var capA = seg(p, 0.12, 0.15) * (1 - seg(p, 0.32, 0.36));
      if (capA > 0) { font(sm ? 10 : 12, "600"); text("each row reels in to one point: one storm's 512 numbers → one dot", T.x + T.w / 2, T.y + T.h + (sm ? 16 : 22), INK, "center", capA); }
    }
    // Feature 301's column swings down to lie flat as the x-axis; feature 164's slides over to stand as the y-axis.
    [[X.demoPair[0], ACCENT, Math.PI / 2, 0], [X.demoPair[1], GOLD, Math.PI / 2, Math.PI / 2]].forEach(function (c, k) {
      var cx = T.x + (c[0] - 0.5) / 512 * T.w, mx = lerp(cx, demo.cx, sw), my = lerp(T.y + T.h / 2, demo.cy, sw);
      var ang = lerp(c[2], c[3], sw), half = lerp(T.h / 2, L0, sw), ca = Math.cos(ang), sa = Math.sin(ang), aa = hi * (1 - smooth(seg(p, 0.42, 0.5)));
      if (aa > 0.01) {
        ctx.save(); ctx.globalAlpha = aa; ctx.strokeStyle = c[1]; ctx.lineWidth = lerp(5, 2.5, sw); ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(mx - ca * half, my + sa * half); ctx.lineTo(mx + ca * half, my - sa * half); ctx.stroke(); ctx.restore();
      }
      // the column's name rides along to where the axis label sits
      font(sm ? 10 : 12, "600", MONO);
      var lx0 = cx, ly0 = T.y - (k ? 22 : 8), lx1 = k ? demo.cx + 6 : demo.cx + L0, ly1 = k ? demo.cy - L0 + 10 : demo.cy + 16;
      var lab = k ? (sw > 0.5 ? "↑ feature " + c[0] : "feature " + c[0]) : (sw > 0.5 ? "feature " + c[0] + " (centered) →" : "feature " + c[0]);
      text(lab, lerp(lx0, lx1, sw), lerp(ly0, ly1, sw), c[1], sw > 0.5 ? (k ? "left" : "right") : "center", hi);
    });
    var lineA = seg(p, 0.54, 0.59);
    var best = demo.best, sweep = seg(p, 0.58, 0.82), settle = smooth(seg(p, 0.82, 0.87));
    var th = lerp(best - Math.PI * 0.95 + sweep * Math.PI * 1.1, best, settle);
    var L = pcaLen(), c = Math.cos(th), s = Math.sin(th);
    ctx.save();
    ctx.strokeStyle = LINE; ctx.lineWidth = 1; ctx.globalAlpha = 0.6 * axA;
    ctx.beginPath(); ctx.moveTo(demo.cx - L, demo.cy); ctx.lineTo(demo.cx + L, demo.cy); ctx.moveTo(demo.cx, demo.cy - L); ctx.lineTo(demo.cx, demo.cy + L); ctx.stroke();
    ctx.restore();
    if (lineA > 0) {
      ctx.save();
      for (var i = 0; i < 2271; i += 7) { // projections of a sample of storms onto the line
        var px = X.demoX[i] * demo.sc, py = X.demoY[i] * demo.sc, t = px * c + py * s, qx = demo.cx + t * c, qy = demo.cy - t * s;
        ctx.globalAlpha = 0.12 * lineA; ctx.strokeStyle = ACCENT;
        ctx.beginPath(); ctx.moveTo(demo.cx + px, demo.cy - py); ctx.lineTo(qx, qy); ctx.stroke();
        ctx.globalAlpha = 0.8 * lineA; ctx.fillStyle = ACCENT; ctx.fillRect(qx - 1, qy - 1, 2, 2);
      }
      ctx.globalAlpha = lineA; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(demo.cx - c * L, demo.cy + s * L); ctx.lineTo(demo.cx + c * L, demo.cy - s * L); ctx.stroke();
      ctx.restore();
    }
    if (settle > 0.3) { font(sm ? 11 : 13, "600"); var pw = ctx.measureText("PC1 of these two").width / 2 + 6; text("PC1 of these two", clamp(demo.cx - c * L, pw, W - pw), Math.min(H - 8, demo.cy + s * L + 18), INK, "center", seg(settle, 0.3, 0.9)); }
    var pc2 = smooth(seg(p, 0.88, 0.96));
    if (pc2 > 0) {
      var c2 = Math.cos(th + Math.PI / 2), s2 = Math.sin(th + Math.PI / 2), L2 = L * 0.7;
      ctx.save(); ctx.globalAlpha = pc2; ctx.strokeStyle = GREEN; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(demo.cx - c2 * L2, demo.cy + s2 * L2); ctx.lineTo(demo.cx + c2 * L2, demo.cy - s2 * L2); ctx.stroke(); ctx.restore();
      font(sm ? 11 : 13, "600"); text("PC2: best at a right angle", demo.cx + c2 * L2 + 6, demo.cy - s2 * L2, GREEN, "left", pc2);
    }
    if (lineA <= 0) return;
    // Readout and variance-vs-angle plot in the corner.
    var v = demoVar(th), vmax = demoVar(best), vmin = demoVar(best + Math.PI / 2);
    var bx = 14, by = 16, bw = sm ? 150 : 210, bh = sm ? 60 : 84;
    ctx.save(); ctx.globalAlpha = lineA;
    ctx.fillStyle = "rgba(18,17,15,0.85)"; ctx.strokeStyle = LINE; rrect(bx, by, bw, bh + 38, 8); ctx.fill(); ctx.stroke();
    font(sm ? 10 : 12, "600"); text("variance along the line: " + fmt(v, 2), bx + 10, by + 18, INK);
    var gx = bx + 10, gy = by + 28, gw = bw - 20, gh = bh;
    ctx.strokeStyle = LINE; ctx.beginPath(); ctx.moveTo(gx, gy + gh); ctx.lineTo(gx + gw, gy + gh); ctx.stroke();
    ctx.strokeStyle = ACCENT; ctx.lineWidth = 1.5; ctx.beginPath();
    var a0 = best - Math.PI * 0.95, steps = 60, upto = settle > 0 ? 1 : sweep;
    for (var k = 0; k <= steps * upto; k++) {
      var a = a0 + (k / steps) * Math.PI * 1.1, yv = gy + gh - ((demoVar(a) - vmin) / (vmax - vmin)) * (gh - 6);
      if (k) ctx.lineTo(gx + (k / steps) * gw, yv); else ctx.moveTo(gx + (k / steps) * gw, yv);
    }
    ctx.stroke();
    var kx = clamp((th - a0) / (Math.PI * 1.1), 0, 1);
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(gx + kx * gw, gy + gh - ((v - vmin) / (vmax - vmin)) * (gh - 6), 3.5, 0, 7); ctx.fill();
    font(sm ? 9 : 11, "", MONO); text("angle of the line →", gx + gw, gy + gh + 13, DIM, "right");
    ctx.restore();
  }

  // ---------- 08: variance explained ----------
  function barTop(V, i, k) { return V.t1 + V.h1 - (X.explained[i] / 8) * V.h1 * (k == null ? 1 : k); }
  function drawVariance() {
    if (scene !== "variance") return;
    var p = prog, sm = small(), ex = X.explained, V = varLayout();
    // PC1 and PC2 of the two-feature demo turn into the first two bars: the same idea, now over all 512.
    var morph = smooth(seg(p, 0.02, 0.2)), oldAx = 1 - smooth(seg(p, 0.03, 0.16));
    if (oldAx > 0.01) { // step 07's axes and their labels, fading as the line becomes a bar
      var La = pcaLen();
      ctx.save(); ctx.strokeStyle = LINE; ctx.lineWidth = 1; ctx.globalAlpha = 0.6 * oldAx;
      ctx.beginPath(); ctx.moveTo(demo.cx - La, demo.cy); ctx.lineTo(demo.cx + La, demo.cy); ctx.moveTo(demo.cx, demo.cy - La); ctx.lineTo(demo.cx, demo.cy + La); ctx.stroke(); ctx.restore();
      font(sm ? 10 : 12, "600", MONO);
      text("feature " + X.demoPair[0] + " (centered) →", demo.cx + La, demo.cy + 16, ACCENT, "right", oldAx);
      text("↑ feature " + X.demoPair[1], demo.cx + 6, demo.cy - La + 10, GOLD, "left", oldAx);
    }
    if (morph < 1) {
      var th = demo.best, L = pcaLen();
      [[th, L, INK], [th + Math.PI / 2, L * 0.7, GREEN]].forEach(function (ln, i) {
        var c = Math.cos(ln[0]), s = Math.sin(ln[0]), bx = V.L + i * V.bw + V.bw / 2;
        ctx.save(); ctx.strokeStyle = morph > 0.5 ? ACCENT : ln[2]; ctx.lineWidth = lerp(2, V.bw - 2, morph);
        ctx.beginPath();
        ctx.moveTo(lerp(demo.cx - c * ln[1], bx, morph), lerp(demo.cy + s * ln[1], V.t1 + V.h1, morph));
        ctx.lineTo(lerp(demo.cx + c * ln[1], bx, morph), lerp(demo.cy - s * ln[1], barTop(V, i), morph));
        ctx.stroke(); ctx.restore();
      });
      font(sm ? 11 : 13, "600"); text("PCA on all 512 numbers", W / 2, H * 0.52, ACCENT, "center", Math.sin(morph * Math.PI));
      return;
    }
    var a = smooth(seg(p, 0.18, 0.5));
    ctx.save();
    ctx.strokeStyle = LINE; ctx.beginPath(); ctx.moveTo(V.L, V.t1); ctx.lineTo(V.L, V.t1 + V.h1); ctx.lineTo(V.R, V.t1 + V.h1); ctx.stroke();
    font(sm ? 11 : 13, "600"); text("Variance each direction keeps (first 30 of 512)", V.L, V.t1 - 10, INK);
    font(sm ? 9 : 11, "", MONO); text("8%", V.L - 5, V.t1 + 4, DIM, "right"); text("0", V.L - 5, V.t1 + V.h1 + 4, DIM, "right");
    for (var i = 0; i < V.n; i++) {
      var k = i < 2 ? 1 : smooth(seg(a, i / V.n * 0.7, i / V.n * 0.7 + 0.3)), top = barTop(V, i, k);
      ctx.fillStyle = i < 3 ? (i === 2 ? "#d9cdfb" : ACCENT) : "#5a544c";
      ctx.fillRect(V.L + i * V.bw + 1, top, V.bw - 2, V.t1 + V.h1 - top);
      if (i < 3 && k > 0.9) text("PC" + (i + 1) + " " + fmt(ex[i]) + "%", V.L + i * V.bw + V.bw / 2 + (sm ? 0 : 4), top - 6, INK, "left");
    }
    var b = smooth(seg(p, 0.48, 0.9));
    function x2(k) { return V.L + ((k - 1) / 511) * (V.R - V.L); }
    function y2(v) { return V.t2 + V.h2 - (v / 100) * V.h2; }
    ctx.globalAlpha = Math.min(1, b * 3);
    ctx.strokeStyle = LINE; ctx.beginPath(); ctx.moveTo(V.L, V.t2); ctx.lineTo(V.L, V.t2 + V.h2); ctx.lineTo(V.R, V.t2 + V.h2); ctx.stroke();
    font(sm ? 11 : 13, "600"); text("Running total over all 512", V.L, V.t2 - 10, INK);
    font(sm ? 9 : 11, "", MONO); text("100%", V.L - 5, V.t2 + 4, DIM, "right"); text("0", V.L - 5, V.t2 + V.h2 + 4, DIM, "right");
    text("number of directions →", V.R, V.t2 + V.h2 + 15, DIM, "right");
    var cum = 0, upto = Math.round(b * 512);
    ctx.strokeStyle = ACCENT; ctx.lineWidth = 2; ctx.beginPath();
    for (i = 0; i < upto; i++) { cum += ex[i]; if (i) ctx.lineTo(x2(i + 1), y2(cum)); else ctx.moveTo(x2(1), y2(cum)); }
    ctx.stroke();
    var marks = [[2, "2 → " + fmt(ex[0] + ex[1]) + "%"], [3, "3 → " + fmt(ex[0] + ex[1] + ex[2]) + "%"], [83, "83 → 70%"], [194, "194 → 90%"], [266, "266 → 95%"]];
    var run = []; cum = 0; for (i = 0; i < 512; i++) { cum += ex[i]; run.push(cum); }
    marks.forEach(function (m, j) {
      if (upto < m[0]) return;
      var mx = x2(m[0]), my = y2(run[m[0] - 1]);
      ctx.fillStyle = j < 2 ? INK : GOLD; ctx.beginPath(); ctx.arc(mx, my, 3.5, 0, 7); ctx.fill();
      if (j >= 2) { ctx.setLineDash([3, 4]); ctx.strokeStyle = "rgba(118,195,239,0.45)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx, V.t2 + V.h2); ctx.stroke(); ctx.setLineDash([]); }
      font(sm ? 9 : 11, "600", MONO);
      text(m[1], mx + 7, my + (j === 0 ? 14 : j === 1 ? -4 : j === 4 ? 28 : 14), j < 2 ? INK : GOLD); // 95% sits a line lower so it clears 90%
    });
    font(sm ? 9 : 10, "", MONO);
    text("PC3's share worked out for this page with the same pca call", V.L, V.t2 + V.h2 + 30, DIM, "left", 0.8);
    ctx.restore();
  }

  // ---------- 09: the first three bars become the three axes ----------
  function drawMap3dIntro() {
    if (scene !== "map3d") return;
    var p = prog, V = varLayout(), mor = smooth(seg(p, 0.06, 0.26));
    if (mor >= 1) return;
    for (var i = 0; i < 3; i++) {
      var bx = V.L + i * V.bw + V.bw / 2, e = axisEnds(i);
      ctx.save(); ctx.strokeStyle = mix(i === 2 ? "#d9cdfb" : ACCENT, "#635c53", mor); ctx.lineWidth = lerp(V.bw - 2, 1.2, mor);
      ctx.beginPath(); ctx.moveTo(lerp(bx, e[0][0], mor), lerp(V.t1 + V.h1, e[0][1], mor)); ctx.lineTo(lerp(bx, e[1][0], mor), lerp(barTop(V, i), e[1][1], mor)); ctx.stroke(); ctx.restore();
    }
  }

  // ---------- 12: one type at a time ----------
  function drawExplore() {
    if (scene !== "explore") return;
    var list = picked === "all" ? LABEL_ORDER : [picked];
    list.forEach(function (t, j) {
      var a = picked === "all" ? seg(prog, 0.1 + j * 0.16, 0.18 + j * 0.16) : 1;
      if (a <= 0) return;
      var m = typeMean[t], q = proj(m[0], m[1], 0), s = 11;
      ctx.save(); ctx.globalAlpha = a; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(q[0] - s, q[1] - s); ctx.lineTo(q[0] + s, q[1] + s); ctx.moveTo(q[0] + s, q[1] - s); ctx.lineTo(q[0] - s, q[1] + s);
      ctx.strokeStyle = HALO; ctx.lineWidth = 8; ctx.stroke();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 5; ctx.stroke();
      ctx.strokeStyle = TYPE_COLORS[t]; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.restore();
    });
  }
  function typeText() {
    if (!typeNote || !X) return;
    var C = X.confusion, m = typeMean[picked];
    var rec = function (i) { var s = C[i].reduce(function (a, b) { return a + b; }, 0); return C[i][i] + " of " + s; };
    var n = function (t) { return data.labels.filter(function (l) { return l === t; }).length; };
    var sign = function (v) { return (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(1); };
    var T = {
      all: "Not four groups: a weak lean along PC1. Hail sits to the right; flash flood and tornado to the left; thunderstorm wind fills the whole map.",
      Hail: "Hail leans right: average PC1 " + (m ? sign(m[0]) : "") + ". " + n("Hail") + " storms. The network got " + rec(1) + " test hail storms right.",
      FlashFlood: "Flash floods lean left: average PC1 " + (m ? sign(m[0]) : "") + ". Only " + n("FlashFlood") + " storms, and the network got " + rec(0) + " test flash floods right.",
      Tornado: "Tornadoes sit with the flash floods: average PC1 " + (m ? sign(m[0]) : "") + ". Only 6% of the storms, and " + rec(3) + " test tornadoes were labeled right.",
      ThunderstormWind: "Thunderstorm wind is everywhere: average PC1 " + (m ? sign(m[0]) : "") + ", and 53% of all storms. It's the type the network gets right most: " + rec(2) + " in the test set."
    };
    typeNote.textContent = T[picked];
  }
  if (typePick) typePick.addEventListener("change", function () { picked = typePick.value; typeText(); if (data) { styleDots(); legendState = ""; } });

  // ---------- 14: K-means and the heatmap ----------
  function drawClusters() {
    if (scene !== "clusters") return;
    var p = prog, sm = small(), cell = sm ? 26 : 36;
    var gx = sm ? 92 : 120, gy = sm ? 40 : 56;
    var a = smooth(seg(p, 0.14, 0.24));
    var counts = TYPES.map(function (t) { return [1, 2, 3, 4].map(function (c) { return cellMean[t + c] ? cellMean[t + c][2] : 0; }); });
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = "rgba(18,17,15,0.88)"; rrect(gx - (sm ? 86 : 112), gy - 34, cell * 4 + (sm ? 98 : 126), cell * 4 + 46, 8); ctx.fill();
    font(sm ? 10 : 12, "600"); text("Storms per cluster", gx - (sm ? 76 : 100), gy - 16, INK);
    font(sm ? 9 : 11, "", MONO);
    for (var c = 0; c < 4; c++) text(String(c + 1), gx + c * cell + cell / 2, gy - 3, CLUSTER_COLORS[c], "center");
    for (var i = 0; i < 4; i++) {
      var rowSum = counts[i].reduce(function (x, y) { return x + y; }, 0);
      text(SHORT[TYPES[i]], gx - 6, gy + i * cell + cell / 2 + 4, TYPE_COLORS[TYPES[i]], "right");
      for (c = 0; c < 4; c++) {
        ctx.fillStyle = "rgba(194,172,250," + (0.08 + 0.7 * counts[i][c] / rowSum) + ")";
        ctx.fillRect(gx + c * cell + 1, gy + i * cell + 1, cell - 2, cell - 2);
        text(String(counts[i][c]), gx + c * cell + cell / 2, gy + i * cell + cell / 2 + 4, INK, "center");
      }
    }
    ctx.restore();
    // Each number jumps from its cell onto the map, to where those storms sit; then the cluster lights up.
    // Where two would land on top of each other, they're nudged apart (a thin line points to the true spot).
    font(sm ? 11 : 13, "700", MONO);
    var spots = [], obst = [[gx - (sm ? 86 : 112), gy - 34, gx + cell * 4 + 12, gy + cell * 4 + 12], [0, H - 30, W, H + 40]], cvr = canvas.getBoundingClientRect();
    if (legend.classList.contains("show")) { var lr = legend.getBoundingClientRect(); obst.push([lr.left - cvr.left - 4, lr.top - cvr.top - 4, lr.right - cvr.left + 4, lr.bottom - cvr.top + 4]); }
    for (c = 0; c < 4; c++) for (i = 0; i < 4; i++) {
      var cm0 = cellMean[TYPES[i] + (c + 1)]; if (!cm0) continue;
      var q0 = proj(cm0[0], cm0[1], 0), w0 = ctx.measureText(String(cm0[2])).width + 8;
      spots.push({ c: c, i: i, tx: q0[0], ty: q0[1], x: q0[0], y: q0[1], w: w0, h: 17 });
    }
    for (var it = 0; it < 60; it++) {
      spots.forEach(function (A, ai) {
        spots.forEach(function (Bs, bi) {
          if (bi <= ai) return;
          var ox = (A.w + Bs.w) / 2 + 2 - Math.abs(A.x - Bs.x), oy = (A.h + Bs.h) / 2 + 2 - Math.abs(A.y - Bs.y);
          if (ox > 0 && oy > 0) { if (oy < ox) { var d = (A.y <= Bs.y ? -1 : 1) * oy / 2; A.y += d; Bs.y -= d; } else { var e2 = (A.x <= Bs.x ? -1 : 1) * ox / 2; A.x += e2; Bs.x -= e2; } }
        });
        obst.forEach(function (o) {
          if (A.x + A.w / 2 > o[0] && A.x - A.w / 2 < o[2] && A.y + A.h / 2 > o[1] && A.y - A.h / 2 < o[3]) {
            var downs = o[3] - (A.y - A.h / 2), rights = o[2] - (A.x - A.w / 2);
            if (downs < rights) A.y += downs + 1; else A.x += rights + 1;
          }
        });
        A.x = clamp(A.x, A.w / 2 + 4, W - A.w / 2 - 4); A.y = clamp(A.y, A.h / 2 + 4, H - A.h / 2 - 32);
      });
    }
    var spotOf = {}; spots.forEach(function (sp) { spotOf[sp.c + "-" + sp.i] = sp; });
    for (c = 0; c < 4; c++) {
      var start = 0.26 + c * 0.13, k = smooth(seg(p, start, start + 0.15));
      if (k <= 0) continue;
      for (i = 0; i < 4; i++) {
        var cm = cellMean[TYPES[i] + (c + 1)]; if (!cm) continue;
        var sp = spotOf[c + "-" + i], q = [sp.x, sp.y + 4];
        var x = lerp(gx + c * cell + cell / 2, q[0], k), y = lerp(gy + i * cell + cell / 2 + 4, q[1], k);
        if (k >= 1 && Math.hypot(sp.x - sp.tx, sp.y - sp.ty) > 10) { ctx.save(); ctx.strokeStyle = CLUSTER_COLORS[c]; ctx.globalAlpha = 0.6; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sp.tx, sp.ty); ctx.lineTo(sp.x, sp.y); ctx.stroke(); ctx.restore(); }
        ctx.save(); ctx.globalAlpha = k < 1 ? 1 : 1 - seg(p, start + 0.28, start + 0.38) * 0.7;
        font(lerp(sm ? 9 : 11, sm ? 11 : 13, k), "700", MONO);
        ctx.fillStyle = "rgba(18,17,15,0.7)"; var tw = ctx.measureText(String(cm[2])).width;
        ctx.fillRect(x - tw / 2 - 3, y - 11, tw + 6, 15);
        text(String(cm[2]), x, y, k >= 1 ? CLUSTER_COLORS[c] : INK, "center");
        ctx.restore();
      }
    }
  }

  // ---------- 15: is it real? Procrustes, step by step ----------
  function drawStable() {
    if (scene !== "stable") return;
    var p = stableP(), sm = small(), ph = stablePhases(p);
    // Seed 1's map: slid over, flipped, turned and scaled onto seed 0's.
    var a1 = seg(p, 0.06, 0.12) * (1 - seg(p, 0.58, 0.64));
    if (a1 > 0) {
      ctx.save();
      if (ph.measure > 0) { // what's left over: each storm's seed-0 spot to its fitted seed-1 spot
        ctx.globalAlpha = 0.45 * ph.measure; ctx.strokeStyle = LEFTOVER; ctx.lineWidth = 1; ctx.beginPath();
        for (var i = 0; i < 2271; i += 6) { var m0 = X.maps[0][i], f1 = seed1At(i, ph), u = proj(m0[0], m0[1], 0), w = proj(f1[0], f1[1], 0); ctx.moveTo(u[0], u[1]); ctx.lineTo(w[0], w[1]); }
        ctx.stroke();
      }
      ctx.globalAlpha = a1 * 0.85; ctx.fillStyle = ACCENT;
      for (i = 0; i < 2271; i += 2) { var q = seed1At(i, ph), s = proj(q[0], q[1], 0); ctx.fillRect(s[0] - 1.4, s[1] - 1.4, 2.8, 2.8); }
      ctx.restore();
      var lab = a1 * (1 - ph.slide), off = seedOff() * ph.sep, l0 = proj(-off, 11.5, 0), l1 = proj(off, 11.5, 0);
      font(sm ? 11 : 13, "600"); text("seed 0", l0[0], l0[1], SEED0, "center", lab); text("seed 1", l1[0], l1[1], ACCENT, "center", lab);
      var deg = Math.round(FIT.theta * 180 / Math.PI);
      var steps = [[0.02, "Two maps of the same 2,271 storms, from two training runs", ""],
        [0.1, "1 · Slide: line up the two centers", ""],
        [0.2, FIT.flip ? "2 · Flip: seed 1's map came out mirrored" : "2 · No flip needed", ""],
        [0.3, "3 · Turn: rotate it " + Math.abs(deg) + "°", ""],
        [0.4, "4 · Scale: shrink it to ×" + fmt(FIT.b, 2), "It never bends the map: these four moves are all it can do."],
        [0.5, sm ? "5 · Measure the leftover (gold lines)" : "5 · Measure what's left over (gold lines, every 6th storm shown)", "d = Σ leftover² ÷ Σ (seed-0 point − center)² = " + fmt(X.fit.d, 2)]];
      // Each caption fades out, then the next fades in (never two on top of each other).
      steps.forEach(function (st, j) {
        var nx = steps[j + 1], ca = a1 * seg(p, st[0] + (j ? 0.015 : 0), st[0] + 0.035) * (nx ? 1 - seg(p, nx[0], nx[0] + 0.015) : 1);
        if (ca <= 0.01) return;
        font(sm ? 12 : 15, "600"); text(st[1], W / 2, H - (sm ? 52 : 64), INK, "center", ca);
        if (st[2]) { font(sm ? 9 : 12, "", MONO); text(st[2], W / 2, H - (sm ? 36 : 44), j === 5 ? LEFTOVER : DIM, "center", ca); }
      });
    }
    // Then every comparison, with the map changing to match.
    var pa = seg(p, 0.6, 0.66);
    if (pa <= 0) return;
    var ci = stableIdx(), cur2 = Math.min(5, Math.round(stableSv));
    // The leftover lines for the map on show, once its dots have settled: each storm from its spot on the
    // reference map to its spot on this one.
    var la = (1 - smooth(clamp(Math.abs(stableSv - ci) * 3, 0, 1))) * pa;
    if (ci > 0 && la > 0.01) {
      ctx.save(); ctx.globalAlpha = 0.4 * la; ctx.strokeStyle = LEFTOVER; ctx.lineWidth = 1; ctx.beginPath();
      for (var j = 0; j < 2271; j += 6) {
        var rf = ci === 4 ? [data.pc1[j], data.pc2[j]] : X.maps[0][j], mm = X.maps[ci][j], u0 = proj(rf[0], rf[1], 0), w0 = proj(mm[0], mm[1], 0);
        ctx.moveTo(u0[0], u0[1]); ctx.lineTo(w0[0], w0[1]);
      }
      ctx.stroke(); ctx.restore();
      font(sm ? 9 : 11, "", MONO);
      text(ci === 4 ? "gold: each storm's move from the main ResNet18 map" : "gold: each storm's move from seed 0's map", W / 2, H - (sm ? 30 : 40), LEFTOVER, "center", la);
    }
    var rows = [["Seed 0", 0], ["Seed 1 vs 0", X.dSeed[0]], ["Seed 2 vs 0", X.dSeed[1]], ["Seed 3 vs 0", X.dSeed[2]], ["ResNet50 vs main ResNet18", X.dArch], ["Shuffled vs seed 0", X.dRandom]];
    var acc = [X.seedTest[0], X.seedTest[1], X.seedTest[2], X.seedTest[3], 57.1, null];
    var bx = 14, by = 16, rw = sm ? 250 : 330, rh = sm ? 18 : 22;
    ctx.save(); ctx.globalAlpha = pa;
    ctx.fillStyle = "rgba(18,17,15,0.88)"; ctx.strokeStyle = LINE; rrect(bx, by, rw, rh * 6 + 46, 8); ctx.fill(); ctx.stroke();
    font(sm ? 10 : 12, "600"); text("Procrustes distance", bx + 10, by + 18, INK);
    font(sm ? 9 : 10, "", MONO); text("0 = same map · 1 = no relationship", bx + 10, by + 32, DIM);
    rows.forEach(function (r, i) {
      var y = by + 44 + i * rh, on = i === cur2, barL = bx + (sm ? 136 : 176), barW = (rw - (sm ? 180 : 226)) * r[1];
      font(sm ? 9 : 11, on ? "700" : "", MONO);
      text(r[0], bx + 10, y + 9, on ? INK : DIM);
      ctx.save();
      ctx.fillStyle = i === 5 ? "rgba(255,122,154,0.8)" : i === 4 ? "rgba(118,195,239,0.8)" : "rgba(194,172,250,0.85)";
      ctx.globalAlpha *= on ? 1 : 0.45; ctx.fillRect(barL, y, Math.max(1, barW), rh - 8); ctx.restore();
      text(i ? fmt(r[1], 2) : "–", barL + barW + 6, y + 9, on ? INK : DIM);
    });
    var names = ["Seed 0", "Seed 1", "Seed 2", "Seed 3", "ResNet50"];
    font(sm ? 11 : 13, "600");
    text(cur2 === 5 ? (sm ? "Showing: shuffled copy" : "Showing: shuffled copy · each storm moved to a random storm's spot") : "Showing: " + names[cur2] + " · test accuracy " + fmt(acc[cur2]) + "%", bx + 10, by + rh * 6 + 66, INK);
    font(sm ? 9 : 11, "", MONO); if (cur2 > 0 && cur2 < 5 && !sm) text("lined up onto this map with a Procrustes fit", bx + 10, by + rh * 6 + 82, DIM);
    ctx.restore();
  }

  // ---------- 16 and 17: one storm's path ----------
  function drawHero() {
    if (heroAlpha < 0.01 || !hero) return;
    var tp = proj(hero.px, hero.py, hero.pz);
    hero.x = lerp(hero.x, tp[0], 0.2); hero.y = lerp(hero.y, tp[1], 0.2);
    if (scene === "path") { hero.x = tp[0]; hero.y = tp[1]; }
    ctx.save(); ctx.globalAlpha = heroAlpha; ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(hero.x, hero.y, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(hero.x, hero.y, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    var ca = heroAlpha * (scene === "flatten" ? 1 - smooth(seg(prog, 0.3, 0.42)) : 1); // gone before the bottom note shows
    if ((scene === "map3d" || scene === "flatten") && ca > 0.01) { // point it out: the storm from step 1
      var sm = small(), hl = "the storm I'm following"; font(sm ? 11 : 13, "600");
      var hw = ctx.measureText(hl).width, dx = hero.x + (sm ? 46 : 70) + hw > W - 6 ? -1 : 1, lx = hero.x + dx * (sm ? 46 : 70), ly = hero.y + (sm ? 34 : 50);
      if (dx < 0 && lx - hw < 6) { lx = hw + 6; }
      if (ly > H - 120 && !sm) ly = hero.y - 50; // keep clear of the note at the bottom
      var up = ly < hero.y; ctx.save(); ctx.globalAlpha = ca; arrow(lx - dx * 4, ly + (up ? 8 : -12), hero.x + dx * 12, hero.y + (up ? -9 : 9), "#ffffff", 1.5); ctx.restore();
      text(hl, lx, ly + 4, INK, dx > 0 ? "left" : "right", ca);
    }
  }
  // Frame 1 and frame 25, named beside the path (never on it) with a thin line to each dot.
  function drawPathLabels(t, shown) {
    var pts = t.map(function (q) { return proj(q[0], q[1], 0); }), xs = pts.map(function (q) { return q[0]; }), ys = pts.map(function (q) { return q[1]; });
    var L = Math.min.apply(null, xs), B = Math.max.apply(null, ys), sm = small();
    function lead(x0, y0, p, r, col, al) {
      var d = Math.hypot(p[0] - x0, p[1] - y0) || 1;
      ctx.save(); ctx.globalAlpha = 0.75 * al; ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x0, y0);
      ctx.lineTo(p[0] - (p[0] - x0) / d * r, p[1] - (p[1] - y0) / d * r); ctx.stroke(); ctx.restore();
    }
    var low = B + (sm ? 20 : 26), p1 = pts[0];
    font(sm ? 11 : 13, "", MONO);
    lead(p1[0], low - 12, p1, 5, GREEN, pathAlpha); text("frame 1", p1[0], low, GREEN, "center", pathAlpha);
    if (shown < 25) return;
    // The check: frame 25 is step 2's image, and it lands 0.15 from that image's own dot.
    var p25 = pts[24], hd = proj(hero.px, hero.py, 0), dist = Math.hypot(t[24][0] - hero.px, t[24][1] - hero.py), al = pathAlpha * smooth(seg(prog, 0.46, 0.5));
    ctx.save(); ctx.globalAlpha = al; ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p25[0], p25[1], 9, 0, 7); ctx.stroke(); ctx.restore();
    font(sm ? 10 : 12, "600", MONO);
    var one = "frame 25 ↔ its own dot", two = fmt(dist, 2) + " apart", lw = ctx.measureText(one).width, my = (p25[1] + hd[1]) / 2;
    if (L - lw - 26 > 6) {
      lead(L - 20, my, p25, 10, GOLD, al); text(one, L - 26, my - 2, GOLD, "right", al); text(two, L - 26, my + 14, GOLD, "right", al);
    } else { // no room beside it on a phone
      var room = (frameBox.offsetLeft || W) - 8, cx25 = Math.max(lw / 2 + 6, Math.min(p25[0], room - lw / 2));
      text(one, cx25, low + 17, GOLD, "center", al); text(two, cx25, low + 31, GOLD, "center", al);
    }
  }
  function drawPath() {
    if (pathAlpha < 0.01) return;
    var t = data.trajectory;
    var shown = scene === "path" ? Math.max(1, Math.round(seg(prog, 0.04, 0.9) * 48) + 1) : t.length;
    ctx.save(); ctx.globalAlpha = pathAlpha;
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.lineJoin = "round";
    ctx.beginPath();
    var z3 = X.path3 || [];
    for (var i = 0; i < shown; i++) { var p = proj(t[i][0], t[i][1], z3[i] || 0); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
    ctx.stroke();
    for (i = 0; i < shown; i++) {
      p = proj(t[i][0], t[i][1], z3[i] || 0);
      ctx.fillStyle = i === 0 ? GREEN : i === shown - 1 ? "#ffffff" : "rgba(255,255,255,0.7)";
      ctx.beginPath(); ctx.arc(p[0], p[1], i === shown - 1 ? 6 : 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    if (scene === "path") drawPathLabels(t, shown);
    if (scene === "path") {
      frameImg.src = frames[shown - 1].src;
      frameLabel.textContent = "Frame " + shown + " of 49 · " + ((shown - 1) * 5) + " min";
    }
  }

  // ---------- Per-frame camera, view and fades that follow the scroll ----------
  function sceneMotion() {
    var p = prog;
    if (scene === "map3d" && !dragging) camTarget.yaw = yawBase + dragYaw + p * Math.PI * 0.9;
    if (scene === "flatten" && flatFrom) {
      var k = smooth(seg(p, 0.06, 0.55)), turn = Math.round(flatFrom.yaw / (2 * Math.PI)) * 2 * Math.PI;
      camTarget = { yaw: lerp(flatFrom.yaw, turn, k), pitch: lerp(flatFrom.pitch, 0, k), persp: lerp(flatFrom.persp, 0, k) };
    }
    if (scene === "tsne") viewTarget.cy = lerp(1.5, 0, smooth(seg(p, 0.08, 0.6)));
    if (scene === "clusters") viewTarget.cy = lerp(0, small() ? -2 : 1.5, smooth(seg(p, 0.02, 0.14)));
    if (scene === "end") { // zoom out, then lift the map into 3D: scroll turns it, and it can be dragged
      var z = smooth(seg(p, 0.05, 0.4)), lift = smooth(seg(p, 0.42, 0.62));
      viewTarget = { cx: lerp(PATHVIEW.cx, 0, z), cy: lerp(PATHVIEW.cy, 1.5, z), span: lerp(PATHVIEW.span, lerp(30, 36, lift), z) };
      if (!dragging) camTarget = { yaw: yawBase + dragYaw + seg(p, 0.5, 1) * Math.PI * 0.8, pitch: lerp(0, 0.42, lift) + dragPitch, persp: lerp(0, 0.55, lift) };
    }
  }
  function axes3Target() {
    if (scene === "map3d") return seg(prog, 0.24, 0.3);
    if (scene === "flatten") return 1 - smooth(seg(prog, 0.6, 0.72));
    if (scene === "end") return seg(prog, 0.5, 0.58);
    return 0;
  }
  function heroTarget() {
    if (scene === "map3d") return seg(prog, 0.4, 0.5);
    if (scene === "flatten") return 1 - seg(prog, 0.8, 0.95); // fades with the scroll, not all at once at step 11
    return scene === "path" ? 1 : 0;
  }

  // ---------- Main loop ----------
  // It draws while something moves, then rests: no drawing off screen, and twice a second at most once everything has
  // settled (that catches an image that finishes loading late). A scroll, a key, a click or a new step wakes it.
  var moving = true, wakeUntil = 0, lastDraw = 0, onScreen = true;
  function wake() { wakeUntil = performance.now() + 1500; }
  ["scroll", "resize", "wheel", "keydown", "pointerdown", "pointerup", "input", "change", "click"].forEach(function (t) { window.addEventListener(t, wake, { passive: true, capture: true }); });
  ["stepchange", "stepprogress", "fxchange"].forEach(function (t) { document.addEventListener(t, wake); });
  if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { onScreen = en[en.length - 1].isIntersecting; if (onScreen) wake(); }).observe(canvas);
  function drawScene(now) {
    drawGrid(); drawImageScene(); drawTrain(now); drawPixels(); drawFeatures(); drawTable(); drawPCA(); drawVariance();
    drawMap3dIntro(); drawExplore(); drawClusters(); drawStable();
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!onScreen || (!moving && !dragging && scene !== "train" && now > wakeUntil && now - lastDraw < 500)) return;
    lastDraw = now;
    // Ease toward the scroll position, so scenes glide instead of jumping with each wheel notch.
    prog = Math.abs(rawProg - prog) < 0.0005 ? rawProg : lerp(prog, rawProg, 0.1);
    sceneMotion();
    var k = 0.08;
    view.cx = lerp(view.cx, viewTarget.cx, k); view.cy = lerp(view.cy, viewTarget.cy, k); view.span = lerp(view.span, viewTarget.span, k);
    var ck = scene === "map3d" ? 0.12 : scene === "flatten" ? 0.2 : 0.045;
    cam.yaw = lerp(cam.yaw, camTarget.yaw, ck); cam.pitch = lerp(cam.pitch, camTarget.pitch, ck); cam.persp = lerp(cam.persp, camTarget.persp, ck);
    axesAlpha = lerp(axesAlpha, axes2DTarget(), 0.15);
    axes3Alpha = lerp(axes3Alpha, axes3Target(), 0.2);
    pathAlpha = lerp(pathAlpha, scene === "path" || scene === "end" ? 1 : 0, k);
    heroAlpha = lerp(heroAlpha, heroTarget(), 0.12);
    LAY.T = tableLayout();
    moving = prog !== rawProg || Math.abs(view.cx - viewTarget.cx) + Math.abs(view.cy - viewTarget.cy) + Math.abs(view.span - viewTarget.span) > 0.002 * view.span ||
      Math.abs(cam.yaw - camTarget.yaw) + Math.abs(cam.pitch - camTarget.pitch) + Math.abs(cam.persp - camTarget.persp) > 0.0005 ||
      Math.abs(axesAlpha - axes2DTarget()) + Math.abs(axes3Alpha - axes3Target()) + Math.abs(heroAlpha - heroTarget()) + Math.abs(pathAlpha - (scene === "path" || scene === "end" ? 1 : 0)) > 0.004;

    ctx = mainCtx;
    ctx.clearRect(0, 0, W, H);
    drawAxes2DLines();
    drawAxes3DLines();
    sceneColors();
    if (scene === "stable") { var si = stableIdx(); stableSv = Math.abs(si - stableSv) < 0.003 ? si : lerp(stableSv, si, 0.09); if (si !== stableSv) moving = true; } else stableSv = 0;
    var mul = sceneMul(), tight = TIGHT[scene];
    dots.forEach(function (d, i) {
      var tp = target(d), tx = tp[0], ty = tp[1];
      var kk = tight ? 0.3 : d.arrived ? 0.5 : 0.03 + (i % 7) * 0.004; // drift in, then follow closely
      if (Math.abs(tx - d.x) + Math.abs(ty - d.y) > 0.3 || Math.abs(d.ta - d.a) + Math.abs(d.tr - d.r) > 0.01) moving = true;
      d.x = lerp(d.x, tx, kk); d.y = lerp(d.y, ty, kk);
      if (!d.arrived && Math.abs(d.x - tx) + Math.abs(d.y - ty) < 1.5) d.arrived = true;
      for (var c = 0; c < 3; c++) { if (Math.abs(d.tc[c] - d.c[c]) > 1) moving = true; d.c[c] = lerp(d.c[c], d.tc[c], 0.1); }
      d.a = lerp(d.a, d.ta, 0.1); d.r = lerp(d.r, d.tr, 0.1);
      var a = d.a * mul;
      if (a < 0.01) return;
      ctx.fillStyle = "rgba(" + (d.c[0] | 0) + "," + (d.c[1] | 0) + "," + (d.c[2] | 0) + "," + a.toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
    });

    var ga = ghostOn ? Math.min(1 - smooth(seg(prog, 0, 0.08)), 1 - smooth(Math.min(1, (performance.now() - sceneT0) / 550))) : 0;
    if (ga > 0.01) { moving = true; ctx.save(); ctx.globalAlpha = ga; ctx.drawImage(ghc, 0, 0, W, H); ctx.restore(); }
    drawScene(now);
    // Things that carry across scenes are left out of drawScene, so they never show twice in the hand-off.
    drawHero(); drawPath(); drawAxes2DLabels(); drawAxes3DLabels();
    updateLegend(); updateNote();
  }

  // ---------- Drag to spin (3D step) ----------
  canvas.addEventListener("pointerdown", function (e) {
    if (scene !== "map3d" && !(scene === "end" && prog > 0.45)) return;
    dragging = true; lastX = e.clientX; lastY = e.clientY;
    canvas.classList.add("grabbing");
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", function (e) {
    if (!dragging) return;
    dragYaw += (e.clientX - lastX) * 0.009; camTarget.yaw += (e.clientX - lastX) * 0.009;
    camTarget.pitch = clamp(camTarget.pitch + (e.clientY - lastY) * 0.006, -1.2, 1.2);
    if (scene === "end") dragPitch = clamp(dragPitch + (e.clientY - lastY) * 0.006, -1.6, 0.8);
    lastX = e.clientX; lastY = e.clientY;
  });
  function endDrag() { dragging = false; canvas.classList.remove("grabbing"); }
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  // ---------- Code panel ----------
  var CODE = {
    grid: [{ f: "Project3_P1.m", hl: [13, 14, 16, 18, 19, 22] }],
    image: [{ f: "Project3_P1.m", hl: [45, 47, 53, 55, 59, 62, 63, 65, 66] }],
    train: [{ f: "Project3_P2.m", hl: [24, 25] }, { at: 0.2, f: "Project3_P2.m", hl: [40] }, { at: 0.42, f: "Project3_P2.m", hl: [43, 54] }, { at: 0.63, f: "Project3_P2.m", hl: [58, 59, 60, 63, 67] }],
    pixels: [{ f: "Project3_P3.m", hl: [12, 13, 16] }],
    features: [{ f: "Project3_P3.m", hl: [16, 17] }],
    table: [{ f: "Project3_P3.m", hl: [17] }],
    pca: [{ f: "Project3_P4.m", hl: [15] }],
    variance: [{ f: "Project3_P4.m", hl: [16, 27, 28, 29] }],
    map3d: [{ f: "Project3_P4.m", hl: [15] }],
    flatten: [{ f: "Project3_P4.m", hl: [34, 35, 36] }],
    labels: [{ f: "Project3_P4.m", hl: [34] }],
    explore: [{ f: "Project3_P4.m", hl: [34] }],
    tsne: [{ f: "Project3_P4.m", hl: [41, 42, 43] }],
    clusters: [{ f: "Project3_P4.m", hl: [53, 54] }, { at: 0.15, f: "Project3_P4.m", hl: [66, 67] }],
    stable: [{ f: "Project3_P5.m", hl: [93, 95, 96, 100, 102, 104, 105] }, { at: 0.17, f: "Project3_P5.m", hl: [120, 121, 122] }, { at: 0.75, f: "Project3_P5.m", hl: [121, 125, 129] }],
    path: [{ f: "Project3_P4.m", hl: [80, 87, 95, 96, 100] }, { at: 0.45, f: "Project3_P4.m", hl: [110, 111, 112] }],
    end: [{ f: "Project3_P4.m", hl: [78, 79, 80] }]
  };
  var files = {}, codeEl = document.getElementById("code"), fileEl = document.getElementById("code-file");
  var linesEl = null, shownFile = "", shownKey = "", swapping = false;
  function esc(t) { return t.replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  function lineHtml(t, n, hl) {
    var cls = "ln" + (/^\s*%/.test(t) ? " c" : "") + (hl ? " hl" : "");
    return '<span class="' + cls + '" data-n="' + n + '"><i>' + n + "</i>" + (esc(t) || " ") + "</span>";
  }
  function entryFor(name, p) {
    var list = CODE[name] || [], pick = list[0];
    list.forEach(function (e) { if ((e.at || 0) <= p) pick = e; });
    return pick;
  }
  function showCode(name, p) {
    var e = entryFor(name, p);
    if (!e || !files[e.f]) return;
    var key = name + e.f + e.hl.join(",");
    if (key === shownKey) return;
    shownKey = key;
    function paint() {
      if (swapping) return; // a file swap is under way; it paints the latest lines when it lands
      linesEl.querySelectorAll(".ln").forEach(function (ln) {
        ln.classList.toggle("hl", e.hl.indexOf(+ln.getAttribute("data-n")) >= 0);
      });
      var first = linesEl.querySelector('.ln[data-n="' + e.hl[0] + '"]');
      var y = first ? first.offsetTop - codeEl.clientHeight * 0.32 : 0;
      linesEl.style.transform = "translateY(" + (-Math.max(0, y)) + "px)";
    }
    if (e.f !== shownFile) {
      shownFile = e.f; swapping = true;
      fileEl.style.opacity = 0;
      if (linesEl) linesEl.style.opacity = 0;
      setTimeout(function () {
        fileEl.textContent = e.f;
        fileEl.style.opacity = 1;
        codeEl.innerHTML = '<div class="lines">' + files[e.f].map(function (t, i) { return lineHtml(t, i + 1, false); }).join("") + "</div>";
        linesEl = codeEl.firstChild;
        linesEl.style.transition = "none";
        swapping = false;
        var latest = entryFor(scene, prog);
        if (latest && latest.f === e.f) { e = latest; shownKey = scene + e.f + e.hl.join(","); }
        paint();
        void linesEl.offsetHeight;
        linesEl.style.transition = "";
        linesEl.style.opacity = 1;
      }, linesEl ? 250 : 0);
    } else paint();
  }
  // Narrower screens: each step gets its own "Show code" with just the highlighted lines.
  function addStepCode() {
    document.querySelectorAll(".walkband .step").forEach(function (s) {
      var list = CODE[s.dataset.scene] || [];
      var html = list.map(function (e) {
        var lines = files[e.f]; if (!lines) return "";
        var a = Math.max(1, Math.min.apply(null, e.hl) - 1), b = Math.min(lines.length, Math.max.apply(null, e.hl) + 1);
        if (b - a > 14) { a = Math.max(1, e.hl[0] - 1); b = Math.min(lines.length, a + 12); }
        var out = "";
        for (var n = a; n <= b; n++) out += lineHtml(lines[n - 1], n, e.hl.indexOf(n) >= 0);
        return "<pre>" + out + "</pre>";
      }).join("");
      if (!html) return;
      var d = document.createElement("details");
      d.className = "step-code";
      d.innerHTML = "<summary>Show code <span class=\"sc-f\">" + list[0].f + "</span></summary>" + html;
      s.querySelector(".box").appendChild(d);
    });
  }
  queue.push(function () { Promise.all(["Project3_P1.m", "Project3_P2.m", "Project3_P3.m", "Project3_P4.m", "Project3_P5.m"].map(function (f) {
    return fetch(base + "docs/storms/code/" + f).then(function (r) { return r.text(); }).then(function (t) { files[f] = t.replace(/\r/g, "").replace(/\n$/, "").split("\n"); });
  })).then(function () { addStepCode(); shownKey = ""; showCode(scene, prog); }); });

  // ---------- Data and events ----------
  queue.push(function () { Promise.all([
    fetch(base + "data/storms.json").then(function (r) { return r.json(); }),
    fetch(base + "data/storms-extra.json").then(function (r) { return r.json(); })
  ]).then(function (res) {
    data = res[0]; X = res[1];
    var N = data.labels.length;
    var order = data.labels.map(function (_, i) { return i; });
    for (var i = order.length - 1; i > 0; i--) { var j = (i * 7919) % (i + 1); var t = order[i]; order[i] = order[j]; order[j] = t; }
    // Put the storm from step 2 in the top-left slot of the grid, so its image can pop out of it.
    var hk = order.indexOf(X.hero); order[hk] = order[0]; order[0] = X.hero;
    dots = order.map(function (i) {
      return { i: i, label: data.labels[i], cluster: data.cluster[i], px: data.pc1[i], py: data.pc2[i], pz: data.pc3[i],
        x: 0, y: 0, gx: 0, gy: 0, c: hexToRgb(GRAY), tc: hexToRgb(GRAY), a: 0, ta: 0.8, r: 2.2, tr: 2.2, arrived: false };
    });
    heroDot = dots[0];
    // Shuffled copy: the same cloud, but each storm gets a random other storm's spot. (Lining it up with
    // Procrustes would shrink it to one point, which is the "no relationship" result.)
    var m0 = X.maps[0], perm = data.labels.map(function (_, k) { return k; });
    for (i = perm.length - 1; i > 0; i--) { j = (i * 104729 + 17) % (i + 1); t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
    X.maps[5] = perm.map(function (k) { return m0[k]; });
    hero = { px: data.pc1[X.hero], py: data.pc2[X.hero], pz: data.pc3[X.hero], x: 0, y: 0 };
    // Averages per storm type, and per type and cluster (for the heatmap numbers that jump onto the map).
    TYPES.forEach(function (t) { var sx = 0, sy = 0, n = 0; for (var i = 0; i < N; i++) if (data.labels[i] === t) { sx += data.pc1[i]; sy += data.pc2[i]; n++; } typeMean[t] = [sx / n, sy / n, n]; });
    TYPES.forEach(function (t) {
      for (var c = 1; c <= 4; c++) { var sx = 0, sy = 0, n = 0; for (var i = 0; i < N; i++) if (data.labels[i] === t && data.cluster[i] === c) { sx += data.pc1[i]; sy += data.pc2[i]; n++; } if (n) cellMean[t + c] = [sx / n, sy / n, n]; }
    });
    // t-SNE drawn at the same spread as the PCA map.
    function sd(a) { var m = a.reduce(function (x, y) { return x + y; }, 0) / a.length; return Math.sqrt(a.reduce(function (x, y) { return x + (y - m) * (y - m); }, 0) / a.length); }
    tsneScale = sd(data.pc1) / sd(X.tsne.map(function (p) { return p[0]; })) * 1.15;
    // The two raw features for the PCA demo: their covariance and best line.
    var sxx = 0, syy = 0, sxy = 0;
    for (i = 0; i < N; i++) { sxx += X.demoX[i] * X.demoX[i]; syy += X.demoY[i] * X.demoY[i]; sxy += X.demoX[i] * X.demoY[i]; }
    demo = { sxx: sxx / (N - 1), syy: syy / (N - 1), sxy: sxy / (N - 1) };
    demo.best = 0.5 * Math.atan2(2 * demo.sxy, demo.sxx - demo.syy);
    // Procrustes fit of seed 1 onto seed 0 (MATLAB's T = flip, then a rotation by theta).
    var T = X.fit.T, flip = T[0][0] * T[1][1] - T[0][1] * T[1][0] < 0, R = flip ? [[T[0][0], T[0][1]], [-T[1][0], -T[1][1]]] : T;
    FIT = { flip: flip, theta: Math.atan2(R[0][1], R[0][0]), b: X.fit.b };
    // Scales for the table row and the 7 x 7 maps.
    var sorted = X.heroRaw.slice().sort(function (a, b) { return a - b; });
    heroQ = sorted[Math.floor(0.99 * (sorted.length - 1))];
    X.maps7.forEach(function (M) { M.forEach(function (r) { r.forEach(function (v) { max7 = Math.max(max7, v); }); }); });
    var tr = data.trajectory, xs = tr.map(function (p) { return p[0]; }), ys = tr.map(function (p) { return p[1]; });
    var minx = Math.min.apply(null, xs), maxx = Math.max.apply(null, xs), miny = Math.min.apply(null, ys), maxy = Math.max.apply(null, ys);
    PATHVIEW = { cx: (minx + maxx) / 2, cy: (miny + maxy) / 2, span: Math.max(maxx - minx, maxy - miny) * 2.6 };
    resize();
    layoutDemo();
    dots.forEach(function (d) { d.x = d.gx; d.y = d.gy; });
    hero.x = W / 2; hero.y = H / 2;
    typeText();
    var s = scene; scene = ""; setScene(s); ghostOn = false;
    requestAnimationFrame(frame);
  }); });
  function open() { if (ready || document.documentElement.getAttribute("data-fx") === "off") return; ready = true; queue.forEach(function (go) { go(); }); }
  document.addEventListener("fxchange", open);
  function layoutDemo() {
    if (!demo) return;
    var spread = Math.sqrt(Math.max(demo.sxx, demo.syy));
    demo.cx = W / 2; demo.cy = H * 0.56; demo.sc = Math.min(W, H) * 0.42 / (4 * spread);
  }

  // Long step boxes pin as high as they need to so the whole text stays on screen.
  function fitBoxes() {
    document.querySelectorAll(".scrolly.three .step.tall .box").forEach(function (b) {
      if (window.innerWidth <= 820) {
        b.style.top = "";
        var st = document.querySelector(".walkband .stage"), cv = st && st.querySelector("canvas");
        var below = cv ? parseFloat(getComputedStyle(st).top) + cv.offsetHeight : 300;
        b.style.maxHeight = Math.max(160, window.innerHeight - below - 20) + "px";
        b.classList.toggle("scrolls", b.scrollHeight > b.clientHeight + 2);
        return;
      }
      b.style.maxHeight = "";
      b.style.top = Math.max(72, Math.min(window.innerHeight * 0.13, window.innerHeight - b.offsetHeight - 14)) + "px";
    });
  }
  document.querySelectorAll(".scrolly.three .step.tall .box").forEach(function (b) {
    b.addEventListener("scroll", function () { b.classList.toggle("at-end", b.scrollTop + b.clientHeight >= b.scrollHeight - 4); });
  });
  // Pull-out code panel: the canvas and boxes re-measure when it opens or closes.
  // Side rail: ↑ top of page, a button per step (jumps to where that step's text has settled), ↓ bottom of page.
  // Fixed on the left edge; the current step is lit.
  var rail = document.getElementById("walk-rail"), band = document.getElementById("walkthrough");
  if (rail && band) {
    var railSteps = Array.prototype.slice.call(document.querySelectorAll(".walkband .step")), list = document.getElementById("walk-rail-steps");
    railSteps.forEach(function (st, i) {
      var num = st.querySelector(".num"), h = st.querySelector("h2 .fx-on") || st.querySelector("h2"), li = document.createElement("li"), bt = document.createElement("button");
      bt.type = "button"; bt.textContent = num ? num.textContent : String(i + 1); bt.dataset.step = i;
      if (h) { bt.title = h.textContent; bt.setAttribute("aria-label", "Step " + bt.textContent + ": " + h.textContent); }
      li.appendChild(bt); list.appendChild(li);
    });
    var stepY = function (st) { // where the step's text box has just settled (its animation starts there)
      var bx = st.querySelector(".box"), cs = bx && getComputedStyle(bx), y = st.getBoundingClientRect().top + scrollY;
      if (!cs || cs.position !== "sticky") return y - innerHeight * 0.3;
      var pad = parseFloat(getComputedStyle(st).paddingTop) || 0;
      var stuck = cs.top !== "auto" ? parseFloat(cs.top) : innerHeight - (parseFloat(cs.bottom) || 0) - bx.offsetHeight;
      return y + pad - stuck + 2;
    };
    var placeRail = function () {
      var r = band.getBoundingClientRect();
      // always there on wide screens (the page has room beside it); on narrower ones only during the walkthrough
      rail.classList.toggle("on", innerWidth >= 1240 || (r.top < innerHeight * 0.2 && r.bottom > innerHeight * 0.4));
    };
    addEventListener("scroll", placeRail, { passive: true }); addEventListener("resize", placeRail); placeRail();
    document.addEventListener("stepchange", function (e) {
      var k = railSteps.findIndex(function (st) { return st.dataset.scene === e.detail.scene; });
      list.querySelectorAll("button").forEach(function (bt, i) { bt.classList.toggle("cur", i === k); if (i === k) bt.setAttribute("aria-current", "step"); else bt.removeAttribute("aria-current"); });
    });
    rail.addEventListener("click", function (e) {
      var bt = e.target.closest("button"); if (!bt) return;
      var y = bt.dataset.jump === "top" ? 0 : bt.dataset.jump === "end" ? document.documentElement.scrollHeight : stepY(railSteps[+bt.dataset.step]);
      scrollTo({ top: y, behavior: "instant" });
    });
  }
  var codeTab = document.getElementById("code-tab"), scrolly = document.querySelector(".scrolly.three");
  if (codeTab && scrolly) codeTab.addEventListener("click", function () {
    var open = scrolly.classList.toggle("code-closed") === false;
    codeTab.setAttribute("aria-expanded", open ? "true" : "false");
    resize(); layoutDemo(); fitBoxes();
    if (open) { shownKey = ""; showCode(scene, prog); }
  });
  function fadeLeaving() {
    if (window.innerWidth > 820) return;
    var cv = canvas.getBoundingClientRect(), edge = cv.bottom;
    document.querySelectorAll(".scrolly.three .step .box").forEach(function (b) {
      var r = b.getBoundingClientRect(), o = r.top >= edge - 4 ? "" : String(clamp((r.top - (edge - 70)) / 66, 0, 1));
      if (b.style.opacity !== o) b.style.opacity = o;
    });
  }
  window.addEventListener("scroll", fadeLeaving, { passive: true });
  fitBoxes();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitBoxes);
  window.addEventListener("resize", function () { resize(); layoutDemo(); fitBoxes(); });
  document.addEventListener("stepchange", function (e) { if (data) keepFade(); prog = rawProg = e.detail.progress || 0; if (data) setScene(e.detail.scene); else scene = e.detail.scene; });
  document.addEventListener("stepprogress", function (e) {
    rawProg = e.detail.progress;
    if (e.detail.scene !== scene) return;
    showCode(e.detail.scene, rawProg);
  });
  open();
})();
