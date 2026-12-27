// Hood Hook walkthrough. The 3D hook is our own Fusion model (js/walks/hood-hook-model.js), and the photos are our own.
// The person is an illustration with the proportions of an average adult; the hook beside them is drawn to the same scale.
(function () {
  var U = Walk.u, sg = U.seg, mix = U.mix, ease = U.ease, set = U.set, still = U.still, H3 = window.HOOK, RAD = Math.PI / 180;
  var BLUE = "#76c3ef", YELLOW = "#ecd77a", RED = "#ff7a9a", GREEN = "#62d2b0", PURPLE = "#b8a4f4",
      DIM = "#aaa296", FG = "#efe9df", EDGE = "#3a352f", WALL = "#5a534a", INK = "#12110f", COAT = "#2a8aa3", COAT2 = "#1c556b", WHITE = "#f4efe6";
  var IMG = "../../img/hood-hook/";
  function F(n) { return U.phone.matches ? Math.round(n * 1.4) : n; } // text sizes: larger on a phone
  function path(c, d, color, w, g, more) { var a = { d: d, fill: "none", stroke: color, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }; for (var k in more) a[k] = more[k]; return c.el("path", a, g); }
  function note(c, x, y, str, color, size, anchor, g) { return c.text(x, y, str, { fill: color || FG, "font-size": F(size || 16), "text-anchor": anchor || "middle", stroke: INK, "stroke-width": 5, "paint-order": "stroke", "stroke-linejoin": "round" }, g); }
  function part(c, at) { var g = c.soft(c.el("g", {}), "opacity .45s"); g.style.opacity = 0; (c.data.parts = c.data.parts || []).push([at, g]); return g; }
  function showParts(c, p) { (c.data.parts || []).forEach(function (q) { q[1].style.opacity = p >= q[0] ? 1 : 0; }); }
  function line(p, shut) { return "M" + p.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join("L") + (shut ? "Z" : ""); }
  function smooth(p, shut) { // a soft outline through a few points
    var n = p.length, d = "M" + p[0][0].toFixed(1) + "," + p[0][1].toFixed(1), i; for (i = 0; i < (shut ? n : n - 1); i++) { var a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n]; d += "C" + [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map(function (v) { return v.toFixed(1); }).join(","); }
    return d + (shut ? "Z" : "");
  }
  function loop(p) { // a closed shape as 141 evenly spaced points, so any shape can turn into any other
    var q = p.concat([p[0]]), L = [0], i, j = 0, o = []; for (i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    for (i = 0; i <= 140; i++) { var s = L[L.length - 1] * i / 140; while (j < q.length - 2 && L[j + 1] < s) j++; o.push(U.to(q[j], q[j + 1], L[j + 1] > L[j] ? (s - L[j]) / (L[j + 1] - L[j]) : 0)); }
    return o;
  }

  ["iterations.jpg", "hood-hook.jpg", "leverage-hood.jpg"].forEach(function (f) { new Image().src = IMG + f; });

  // ---------- The hook in 3D ----------
  // A pose says where it sits and how it's turned: cx, cy, k (drawing units per millimeter), tilt, yaw, roll (degrees),
  // s (0 closed, 1 open), ex (how far the parts are pulled apart), see (how clear the case is), o (how solid the picture is).
  var REST = { cx: 400, cy: 300, k: 1.5, tilt: 0, yaw: 0, roll: 0, s: 0, ex: 0, see: 0, o: 1, case_: 1, lid: 1, arm: 1, peg: 1, mag: 1, glow: 0 };
  function pose(o) { var p = {}, k; for (k in REST) p[k] = o[k] === undefined ? REST[k] : o[k]; return p; }
  function mixPose(a, b, k) { var p = {}, q; for (q in REST) p[q] = mix(a[q], b[q], k); return p; }
  var LIFT = { case_: -52, lid: 62, arm: 4, peg: 118 }, FAR = 1700; // how the parts spread; how far away the eye is, in millimeters
  function turned(p) {
    var a = p.roll * RAD, b = p.yaw * RAD, c = p.tilt * RAD, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
    return [cb * ca, -cb * sa, sb, cc * sa + sc * sb * ca, cc * ca - sc * sb * sa, -sc * cb, sc * sa - cc * sb * ca, sc * ca + cc * sb * sa, cc * cb]; // rows: roll first, then yaw, then tilt
  }
  function slid(q, s) { var a = H3.turn * s * RAD, x = q[0] - H3.C[0], y = q[1] - H3.C[1]; return [H3.C[0] + x * Math.cos(a) - y * Math.sin(a), H3.C[1] + x * Math.sin(a) + y * Math.cos(a), q[2] || 0]; }
  function spot(p, q, on) { // where a point of the hook lands in the drawing
    var v = on === "arm" || on === "peg" ? slid(q, p.s) : [q[0], q[1], q[2] || 0], m = turned(p), z = v[2] + (LIFT[on] || 0) * p.ex;
    var X = m[0] * v[0] + m[1] * v[1] + m[2] * z, Y = m[3] * v[0] + m[4] * v[1] + m[5] * z, Z = m[6] * v[0] + m[7] * v[1] + m[8] * z, f = FAR / (FAR - Z); return [p.cx + p.k * f * X, p.cy - p.k * f * Y];
  }
  // The hook always stays inside its frame [left, top, right, bottom], however it's turned or opened.
  var EDGES = (function () {
    var o = []; H3.line.case.forEach(function (q, i) { if (i % 3 === 0) o.push(["case_", [q[0], q[1], -12.7]], ["lid", [q[0], q[1], 12.7]]); });
    H3.line.arm.forEach(function (q, i) { if (i % 9 === 0) o.push(["arm", [q[0], q[1], -12.6]], ["arm", [q[0], q[1], 12.2]]); }); var b = H3.mag[1].at; o.push(["peg", [b[0] - 7, b[1], 40]], ["peg", [b[0] + 7, b[1], 40]]); return o;
  })();
  function span(p) { var b = [1e9, 1e9, -1e9, -1e9]; EDGES.forEach(function (e) { var q = spot(p, e[1], e[0]); b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[0]); b[3] = Math.max(b[3], q[1]); }); return b; }
  function keep(p, f) {
    var b = span(p); p.k *= Math.min(1, (f[2] - f[0]) / (b[2] - b[0]), (f[3] - f[1]) / (b[3] - b[1])); b = span(p);
    p.cx += Math.max(0, f[0] - b[0]) - Math.max(0, b[2] - f[2]); p.cy += Math.max(0, f[1] - b[1]) - Math.max(0, b[3] - f[3]); return p;
  }
  function trace(p, which) { return H3.line[which].map(function (q) { return spot(p, q, which === "case" ? "case_" : which); }); }

  var Hook = (function () {
    var stage = document.querySelector(".stage"), svg = stage.querySelector("svg"), cv = document.createElement("canvas"), gl = null, want = null, prog, U3 = {}, list = [], flat = null, who = null, held = null;
    cv.style.cssText = "position:absolute;inset:0;width:100%!important;height:100%!important;visibility:hidden"; cv.setAttribute("aria-hidden", "true"); stage.insertBefore(cv, svg);
    var COLOR = { case_: [0.36, 0.63, 0.82], lid: [0.46, 0.76, 0.94], arm: [0.93, 0.83, 0.44], peg: [1, 0.46, 0.6], mag: [0.8, 0.78, 0.86] };
    function bytes(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; }
    // Corners sharper than 38 degrees stay crisp; everything else is smoothed.
    function shaded(V, T) {
      var n = T.length / 3, fn = new Float32Array(n * 3), at = [], i, j, out = new Float32Array(T.length * 6), lim = Math.cos(38 * RAD);
      for (i = 0; i < n; i++) {
        var a = T[i * 3] * 3, b = T[i * 3 + 1] * 3, c = T[i * 3 + 2] * 3, x1 = V[b] - V[a], y1 = V[b + 1] - V[a + 1], z1 = V[b + 2] - V[a + 2], x2 = V[c] - V[a], y2 = V[c + 1] - V[a + 1], z2 = V[c + 2] - V[a + 2];
        fn[i * 3] = y1 * z2 - z1 * y2; fn[i * 3 + 1] = z1 * x2 - x1 * z2; fn[i * 3 + 2] = x1 * y2 - y1 * x2; for (j = 0; j < 3; j++) (at[T[i * 3 + j]] = at[T[i * 3 + j]] || []).push(i);
      }
      for (i = 0; i < T.length; i++) {
        var f = Math.floor(i / 3) * 3, fl = Math.hypot(fn[f], fn[f + 1], fn[f + 2]) || 1, s = [0, 0, 0], thin = 0; for (j = 0; j < 3; j++) { var e0 = T[f + j] * 3, e1 = T[f + (j + 1) % 3] * 3; thin = Math.max(thin, Math.hypot(V[e0] - V[e1], V[e0 + 1] - V[e1 + 1], V[e0 + 2] - V[e1 + 2])); } thin = fl < 0.12 * thin;
        at[T[i]].forEach(function (g) { g *= 3; var gl_ = Math.hypot(fn[g], fn[g + 1], fn[g + 2]) || 1; if ((fn[f] * fn[g] + fn[f + 1] * fn[g + 1] + fn[f + 2] * fn[g + 2]) / fl / gl_ > lim) { s[0] += fn[g]; s[1] += fn[g + 1]; s[2] += fn[g + 2]; } });
        if (thin) { var big = 0; [T[f], T[f + 1], T[f + 2]].forEach(function (v) { at[v].forEach(function (g) { var L = Math.hypot(fn[g * 3], fn[g * 3 + 1], fn[g * 3 + 2]); if (L > big) { big = L; s = [fn[g * 3], fn[g * 3 + 1], fn[g * 3 + 2]]; } }); }); } // slivers take their biggest neighbor's shading
        var len = Math.hypot(s[0], s[1], s[2]) || 1; for (j = 0; j < 3; j++) { out[i * 6 + j] = V[T[i] * 3 + j]; out[i * 6 + 3 + j] = s[j] / len; }
      }
      return out;
    }
    function disc(m) { // a round magnet
      var a = m.ax, u = Math.abs(a[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], w = [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]], o = [], N = 40;
      function P(t, e) { return [0, 1, 2].map(function (i) { return m.at[i] + a[i] * e * m.h / 2 + m.r * (u[i] * Math.cos(t) + w[i] * Math.sin(t)); }); }
      function put(p, n) { o.push(p[0], p[1], p[2], n[0], n[1], n[2]); }
      for (var i = 0; i < N; i++) {
        var t = i / N * 2 * Math.PI, v = (i + 1) / N * 2 * Math.PI, n1 = [0, 1, 2].map(function (j) { return u[j] * Math.cos(t) + w[j] * Math.sin(t); }), n2 = [0, 1, 2].map(function (j) { return u[j] * Math.cos(v) + w[j] * Math.sin(v); });
        put(P(t, -1), n1); put(P(v, -1), n2); put(P(v, 1), n2); put(P(t, -1), n1); put(P(v, 1), n2); put(P(t, 1), n1);
        [-1, 1].forEach(function (e) { var n = a.map(function (q) { return q * e; }), m0 = m.at.map(function (q, j) { return q + a[j] * e * m.h / 2; }); put(m0, n); put(P(e > 0 ? t : v, e), n); put(P(e > 0 ? v : t, e), n); });
      }
      return new Float32Array(o);
    }
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    function start() {
      gl = cv.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) { flat = cv.getContext("2d"); return; }
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, "attribute vec3 a,n;uniform vec3 r0,r1,r2;uniform vec4 sl;uniform vec4 v;uniform vec4 w;uniform float dz;varying vec3 N;void main(){vec2 q=a.xy-sl.xy;vec3 p=vec3(sl.x+q.x*sl.z-q.y*sl.w,sl.y+q.x*sl.w+q.y*sl.z,a.z+dz);vec3 m=vec3(n.x*sl.z-n.y*sl.w,n.x*sl.w+n.y*sl.z,n.z);N=vec3(dot(r0,m),dot(r1,m),dot(r2,m));vec3 t=vec3(dot(r0,p),dot(r1,p),dot(r2,p));float f=" + FAR + ".0/(" + FAR + ".0-t.z);vec2 s=vec2(v.x+v.z*f*t.x,v.y-v.z*f*t.y);vec2 px=s*w.x+vec2(w.y,w.z);gl_Position=vec4(px.x*v.w*2.0-1.0,1.0-px.y*w.w*2.0,-t.z/900.0,1.0);}"));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, "precision mediump float;varying vec3 N;uniform vec4 c;uniform vec2 g;void main(){vec3 n=normalize(N);if(n.z<0.0)n=-n;float k=max(dot(n,normalize(vec3(-.45,.6,.66))),0.0),b=max(dot(n,normalize(vec3(.8,-.2,.35))),0.0),h=pow(max(dot(n,normalize(vec3(-.25,.35,.9))),0.0),42.0),e=pow(1.0-abs(n.z),2.5);vec3 q=c.rgb*(.2+.74*k+.2*b)*g.x+vec3(1.0,.98,.94)*(h*.24*g.x+e*.1*g.x)+c.rgb*g.y;float a=min(1.0,c.a*(1.0+e*1.6*(1.0-c.a)));gl_FragColor=vec4(q*a,a);}"));
      gl.linkProgram(prog); gl.useProgram(prog); ["r0", "r1", "r2", "sl", "v", "w", "dz", "c", "g"].forEach(function (u) { U3[u] = gl.getUniformLocation(prog, u); });
      function add(key, on, arr) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); list.push({ key: key, on: on, b: b, n: arr.length / 6 }); }
      H3.mag.forEach(function (m, i) { add("mag", m.on === "case" ? "case_" : "arm", disc(m)); list[i].mag = i; });
      ["arm", "peg", "case", "lid"].forEach(function (k) { var q = H3.parts[k], v = new Int16Array(bytes(q.v)), V = new Float32Array(v.length); for (var i = 0; i < v.length; i++) V[i] = v[i] / 50; add(k === "case" ? "case_" : k, k === "case" ? "case_" : k, shaded(V, new Uint16Array(bytes(q.f)))); });
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enableVertexAttribArray(0); [["a", 0], ["n", 12]].forEach(function (q) { var l = gl.getAttribLocation(prog, q[0]); U3[q[0]] = l; gl.enableVertexAttribArray(l); });
    }
    function draw(p) {
      if (!gl && !flat) start();
      var W = stage.clientWidth, H = stage.clientHeight, d = Math.min(2, window.devicePixelRatio || 1), m = svg.getScreenCTM(), r = cv.getBoundingClientRect(); if (!m || !W) return;
      if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
      if (flat) {
        flat.setTransform(1, 0, 0, 1, 0, 0); flat.clearRect(0, 0, cv.width, cv.height); flat.setTransform(m.a * d, 0, 0, m.a * d, (m.e - r.left) * d, (m.f - r.top) * d);
        [["arm", YELLOW], ["case", BLUE]].forEach(function (q) { flat.fillStyle = q[1]; flat.globalAlpha = q[0] === "case" ? 1 - 0.7 * p.see : 1; flat.beginPath(); trace(p, q[0]).forEach(function (v, i) { flat[i ? "lineTo" : "moveTo"](v[0], v[1]); }); flat.closePath(); flat.fill(); }); return;
      }
      gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var R = turned(p), a = H3.turn * p.s * RAD; gl.uniform3f(U3.r0, R[0], R[1], R[2]); gl.uniform3f(U3.r1, R[3], R[4], R[5]); gl.uniform3f(U3.r2, R[6], R[7], R[8]);
      gl.uniform4f(U3.v, p.cx, p.cy, p.k, 1 / W); gl.uniform4f(U3.w, m.a, m.e - r.left, m.f - r.top, 1 / H);
      function ghost(q) { return 1 - (q.key === "mag" ? Math.max(p.mag, p[q.on]) : p[q.key]); }
      list.slice().sort(function (a, b) { return (ghost(a) > 0.02) - (ghost(b) > 0.02); }).forEach(function (q) {
        var on = q.on, mv = on === "arm" || on === "peg", clear = on !== "arm" && q.key !== "peg" && q.key !== "mag" ? p.see : 0, C = COLOR[q.key], hot = 0;
        if (q.key === "mag" && q.mag < 3) { var near = Math.min(Math.abs(p.s), Math.abs(1 - p.s)); hot = p.see * Math.max(0, 1 - near / 0.07) * (q.mag === 2 || q.mag === (p.s > 0.5 ? 0 : 1) ? 1 : 0); }
        if (q.key === "mag") hot = Math.max(hot, p.glow); if (q.key === "arm") clear = p.see * 0.62; clear = Math.max(clear, ghost(q)); if (clear > 0.02) gl.depthMask(false); else gl.depthMask(true);
        if (clear > 0.02) gl.enable(gl.CULL_FACE); else gl.disable(gl.CULL_FACE);
        gl.uniform4f(U3.sl, H3.C[0], H3.C[1], mv ? Math.cos(a) : 1, mv ? Math.sin(a) : 0); gl.uniform1f(U3.dz, LIFT[on] * p.ex);
        gl.uniform4f(U3.c, mix(C[0], 0.8, hot), mix(C[1], 0.62, hot), mix(C[2], 1, hot), 1 - 0.8 * clear); gl.uniform2f(U3.g, mix(1, 0.75, ghost(q)), hot * 0.5);
        gl.bindBuffer(gl.ARRAY_BUFFER, q.b); gl.vertexAttribPointer(U3.a, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(U3.n, 3, gl.FLOAT, false, 24, 12); gl.drawArrays(gl.TRIANGLES, 0, q.n);
      });
      gl.depthMask(true);
    }
    (function run() { requestAnimationFrame(run); var on = false, best = -1; who = null; for (var k in Walk.live) { var L = Walk.live[k], o = L.o === undefined ? 1 : L.o; if (L.data.hook) { on = true; if (o > best) { best = o; who = L.data.drag ? L.data : null; } } } cv.classList.toggle("grab", !!who); if (!on || !want || want.o < 0.01) { if (cv.style.visibility !== "hidden") cv.style.visibility = "hidden"; return; } cv.style.visibility = ""; cv.style.opacity = want.o; draw(want); })();
    addEventListener("load", function () { setTimeout(function () { if (!gl && !flat) { draw(pose({ o: 0 })); } }, 250); }); // set up before it's needed
    cv.addEventListener("pointerdown", function (e) { if (!who) return; held = { d: who, x: e.clientX, y: e.clientY, s: who.spin.slice() }; who.held = true; try { cv.setPointerCapture(e.pointerId); } catch (x) { } cv.classList.add("grabbing"); });
    cv.addEventListener("pointermove", function (e) { if (held) held.d.spin = [held.s[0] + (e.clientX - held.x) * 0.5, Math.max(-60, Math.min(80, held.s[1] + (e.clientY - held.y) * 0.4))]; });
    ["pointerup", "pointercancel"].forEach(function (k) { cv.addEventListener(k, function () { held = null; cv.classList.remove("grabbing"); }); });
    return { show: function (p) { want = p; }, canvas: cv };
  })();
  // A scene that shows the hook: its own pose, plus however far the visitor has turned it.
  function hook(c) { c.data.hook = true; c.data.spin = [0, 0]; }
  function pull(c) { c.data.drag = true; } // drag to turn it

  // ---------- The person, seen from the side. Distances are in centimeters from the shoulder ----------
  var ARM = 62, Q = [4, 11], RIM = 35, DOWN = 184, UP = 83, ROD = 60;
  function out(m, q) { return [m.x + q[0] * m.k, m.y - q[1] * m.k]; }
  function rimTip(a) { return [Q[0] + RIM * Math.cos(a * RAD), Q[1] + RIM * Math.sin(a * RAD)]; }
  function hoodShape(a) {
    var u = U.clamp((DOWN - a) / (DOWN - UP)), e = rimTip(a), n = [-8, 8], p = [], c1 = U.to([e[0] - 2, e[1] - 15], [e[0] - 15, e[1] + 4], u), c2 = U.to([-13, -8], [-19, 20], u), i, t, s;
    for (i = 0; i <= 24; i++) { t = i / 24; s = 1 - t; p.push([0, 1].map(function (j) { return s * s * s * e[j] + 3 * s * s * t * c1[j] + 3 * s * t * t * c2[j] + t * t * t * n[j]; })); }
    p.push([-3, 5], Q); return p;
  }
  var FIG = {
    make: function (el) {
      var g = el("g", {}), n = { g: g }, id = "fade" + Math.random().toString(36).slice(2, 7), d = el("defs", {}, g), gr = el("linearGradient", { id: id, x1: 0, y1: 0, x2: 0, y2: 1 }, d);
      el("stop", { offset: 0.55, "stop-color": COAT }, gr); el("stop", { offset: 1, "stop-color": COAT, "stop-opacity": 0 }, gr);
      n.neck = el("path", { fill: "#c9a489" }, g); n.head = el("path", { fill: "#d9b59a" }, g); n.body = el("path", { fill: "url(#" + id + ")" }, g);
      n.hood = el("path", { fill: COAT2, stroke: "#3fa6c0", "stroke-width": 2, "stroke-linejoin": "round" }, g); n.rim = el("path", { fill: "none", stroke: WHITE, "stroke-width": 7, "stroke-linecap": "round" }, g); n.rod = el("path", { fill: "none", stroke: WHITE, "stroke-width": 7, "stroke-linecap": "round" }, g); n.pin = el("circle", { fill: YELLOW, stroke: INK, "stroke-width": 2 }, g);
      n.arm = el("path", { fill: "none", stroke: COAT2, "stroke-linecap": "round" }, g); n.hand = el("circle", { fill: "#d9b59a" }, g); return n;
    },
    draw: function (n, m) {
      function L(p, shut) { return line(p.map(function (q) { return out(m, q); }), shut); }
      n.neck.setAttribute("d", L([[-5, 5], [-4, 22], [6, 22], [8, 5]], 1));
      n.head.setAttribute("d", smooth([[-5.6, 23], [-7.8, 30], [-6, 37], [0.5, 41.6], [7.6, 41.2], [12, 37.6], [13.2, 33.4], [13.3, 31.4], [15.7, 28.2], [14, 27], [14.2, 24.6], [13.4, 23.4], [13, 20.4], [9.6, 18], [5, 19.6], [1.4, 22], [-2.4, 21]].map(function (q) { return out(m, q); }), 1));
      n.body.setAttribute("d", smooth([[-9, 8], [-3, 12.4], [6, 11.6], [11, 4], [14, -12], [13, -38], [15, -66], [0, -67], [-13, -66], [-12, -38], [-14, -12], [-13, 1]].map(function (q) { return out(m, q); }), 1));
      n.hood.setAttribute("d", L(hoodShape(m.hood), 1)); var e = rimTip(m.hood), mid = [mix(Q[0], e[0], 0.5) + 2.4 * Math.sin(m.hood * RAD), mix(Q[1], e[1], 0.5) - 2.4 * Math.cos(m.hood * RAD)], a = out(m, Q), b = out(m, mid), f = out(m, e);
      set(n.rim, { d: "M" + a + " Q" + b + " " + f, opacity: m.dev }); set(n.rod, { d: L([Q, [Q[0] + ROD * Math.cos(m.rod * RAD), Q[1] + ROD * Math.sin(m.rod * RAD)]]), opacity: m.dev }); set(n.pin, { cx: a[0], cy: a[1], r: 5 + 5 * m.lock, opacity: m.dev });
      var h = [ARM * Math.cos(m.arm * RAD), ARM * Math.sin(m.arm * RAD)], s = out(m, [0, 0]), t = out(m, [h[0] * 0.93, h[1] * 0.93]), hd = out(m, h); set(n.arm, { d: "M" + s + " L" + t, "stroke-width": 10 * m.k, opacity: m.armOn }); set(n.hand, { cx: hd[0], cy: hd[1], r: 4.6 * m.k, opacity: m.armOn });
    }
  };
  Walk.actor(FIG);
  var ME = { x: 400, y: 330, k: 4, hood: DOWN, rod: -90, dev: 0, lock: 0, arm: -70, armOn: 1 };
  function me(o) { var m = {}, k; for (k in ME) m[k] = o[k] === undefined ? ME[k] : o[k]; return m; }
  function person(c, g) { c.data.fig = FIG.make(function (t, a, p) { return c.el(t, a, p || g || c.room); }); c.data.man = c.data.fig.g; }

  // The hook in the person's hand: the raised end of the rim is caught in the barb, and the hand stays an arm's length away.
  var GRIP = (function () { var a = 112 * RAD; return [H3.C[0] + 380 * Math.cos(a), H3.C[1] + 380 * Math.sin(a)]; })(), CATCH = slid(H3.catch, 1), REACH = Math.hypot(GRIP[0] - CATCH[0], GRIP[1] - CATCH[1]) / 10;
  function hold(a) { // the rim's angle gives the hand's place
    var e = rimTip(a), d = Math.hypot(e[0], e[1]), x = (d * d + ARM * ARM - REACH * REACH) / (2 * d), y = Math.sqrt(Math.max(0, ARM * ARM - x * x)), u = [e[0] / d, e[1] / d]; var h = [u[0] * x + u[1] * y, u[1] * x - u[0] * y];
    return { hand: h, arm: Math.atan2(h[1], h[0]) / RAD, tip: e };
  }
  function inHand(m, which) { // the hook's outline, at the person's scale
    var q = hold(m.hood), a0 = Math.atan2(CATCH[1] - GRIP[1], CATCH[0] - GRIP[0]), a1 = Math.atan2(q.tip[1] - q.hand[1], q.tip[0] - q.hand[0]), a = a1 - a0, ca = Math.cos(a), sa = Math.sin(a);
    return H3.line[which].map(function (v) { var w = which === "arm" ? slid(v, 1) : v, x = (w[0] - GRIP[0]) / 10, y = (w[1] - GRIP[1]) / 10; return out(m, [q.hand[0] + x * ca - y * sa, q.hand[1] + x * sa + y * ca]); });
  }

  // ---------- Photos with the parts traced on them ----------
  function photo(c, file, w, h, x, y, k, alt) {
    var id = "ph-" + file.replace(/\W/g, ""), g = c.el("g", {}, c.room); c.el("rect", { x: x, y: y, width: w * k, height: h * k, rx: 12 }, c.el("clipPath", { id: id }, g));
    c.el("image", { href: IMG + file, x: x, y: y, width: w * k, height: h * k, "clip-path": "url(#" + id + ")", role: "img", "aria-label": alt }, g);
    return { g: g, x: x, y: y, w: w * k, h: h * k, k: k, on: function (p) { return p.map(function (q) { return [x + q[0] * k, y + q[1] * k]; }); } };
  }
  function oval(cx, cy, rx, ry) { var p = []; for (var i = 0; i < 36; i++) { var t = i * Math.PI / 18; p.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)]); } return p; }
  function traced(c, p, color, w, g) { path(c, line(p, 1), INK, w + 3, g); path(c, line(p, 1), color, w, g); }
  function tag(c, g, x, y, name, does, col, lim) {
    var f1 = F(16), f2 = F(13.5), W = Math.max(name.length * f1 * 0.56, does.length * f2 * 0.49) + 24, H = f1 + f2 + 22; if (lim) x = Math.max(lim[0], Math.min(lim[1] - W, x - W / 2)); else x -= W / 2;
    c.el("rect", { x: x, y: y, width: W, height: H, rx: 9, fill: INK, opacity: 0.94, stroke: col, "stroke-width": 1.2 }, g);
    c.text(x + W / 2, y + 8 + f1 * 0.85, name, { fill: col, "font-size": f1, "font-weight": 600, "text-anchor": "middle" }, g); c.text(x + W / 2, y + 14 + f1 + f2 * 0.8, does, { fill: FG, "font-size": f2, "text-anchor": "middle" }, g); return H;
  }
  function tour(c, ph, stops) { // stops at each marked part in turn, with the rest of the photo dimmed
    var dims = c.el("g", {}), idle = c.data.idle = c.soft(c.el("g", {}), "opacity .4s"), all = [[ph.x, ph.y], [ph.x + ph.w, ph.y], [ph.x + ph.w, ph.y + ph.h], [ph.x, ph.y + ph.h]];
    stops.forEach(function (s) { s.on = s.at.map(ph.on); s.on.forEach(function (p) { traced(c, p, s.col, 2.4, idle); }); });
    var sets = stops.map(function (s) {
      var g = c.soft(c.el("g", {}), "opacity .4s"), dim = c.soft(c.el("path", { d: [all].concat(s.on).map(function (p) { return line(p, 1); }).join(""), "fill-rule": "evenodd", fill: "#0b0a09" }, dims), "opacity .4s"); g.style.opacity = dim.style.opacity = 0;
      s.on.forEach(function (p) { traced(c, p, s.col, 3.6, g); }); var q = [].concat.apply([], s.on), xs = q.map(function (v) { return v[0]; }), ys = q.map(function (v) { return v[1]; }), x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys), H = F(16) + F(13.5) + 22;
      tag(c, g, s.x || (x0 + x1) / 2, s.y !== undefined ? s.y : s.up || y1 + 10 + H > ph.y + ph.h ? Math.max(ph.y + 6, y0 - 10 - H) : y1 + 10, s.name, s.does, s.col, s.wide || [ph.x + 8, ph.x + ph.w - 8]); return [g, dim];
    });
    c.data.tour = function (p) {
      var on = p < 0.05 || p > 0.96 ? -1 : Math.min(stops.length - 1, Math.floor((p - 0.05) / 0.91 * stops.length));
      sets.forEach(function (s, i) { s[0].style.opacity = on === i ? 1 : 0; s[1].style.opacity = on === i ? 0.62 : 0; }); idle.style.opacity = on < 0 ? 1 : 0.6;
    };
  }
  // The six prototypes, traced in the photo's own pixels.
  var SIX = [
    [[48, 60], [62, 50], [95, 58], [130, 78], [240, 142], [318, 195], [385, 270], [430, 350], [470, 420], [487, 520], [490, 640], [480, 750], [455, 850], [405, 930], [355, 975], [328, 960], [330, 935], [365, 900], [385, 862], [410, 820], [415, 770], [440, 700], [442, 600], [437, 525], [425, 470], [405, 400], [375, 330], [325, 262], [240, 195], [150, 148], [122, 140], [108, 150], [118, 165], [132, 174], [95, 172], [62, 155], [48, 138], [85, 135], [98, 110], [92, 88], [65, 72]],
    [[450, 232], [468, 228], [500, 245], [508, 218], [560, 255], [555, 266], [520, 265], [518, 282], [560, 320], [600, 370], [620, 430], [640, 500], [648, 550], [640, 620], [630, 680], [605, 707], [575, 700], [568, 670], [572, 600], [578, 520], [572, 450], [550, 380], [525, 325], [490, 290], [460, 258]],
    [[690, 330], [712, 315], [735, 325], [745, 345], [765, 400], [775, 470], [780, 540], [778, 600], [772, 660], [718, 652], [712, 600], [716, 520], [712, 460], [700, 410], [685, 360]],
    [[837, 395], [848, 391], [870, 410], [890, 440], [897, 460], [912, 465], [916, 500], [912, 550], [895, 600], [875, 620], [862, 610], [870, 580], [885, 530], [888, 490], [884, 468], [870, 430]],
    [[926, 306], [1012, 278], [1050, 340], [1072, 455], [1068, 600], [1044, 720], [978, 706], [1000, 600], [990, 470], [960, 380]],
    [[1058, 140], [1078, 136], [1110, 145], [1165, 185], [1158, 205], [1132, 208], [1155, 232], [1185, 280], [1205, 330], [1225, 346], [1240, 420], [1250, 510], [1240, 600], [1222, 680], [1203, 733], [1148, 716], [1170, 650], [1190, 570], [1190, 480], [1175, 410], [1162, 365], [1180, 355], [1155, 300], [1128, 245], [1115, 262], [1085, 235], [1048, 200], [1050, 185], [1085, 180], [1062, 160]]];
  var LEV = { rim: [[525, 66], [450, 74], [395, 150], [360, 230], [337, 325], [358, 327], [380, 240], [414, 150], [470, 94], [545, 78], [630, 100], [672, 165], [694, 260], [699, 360], [724, 365], [717, 260], [690, 160], [640, 85], [570, 66]], left: [[325, 326], [341, 326], [340, 490], [338, 730], [333, 880], [330, 1166], [302, 1160], [307, 880], [314, 725], [320, 490]], right: [[718, 355], [733, 355], [733, 505], [726, 740], [722, 897], [719, 1186], [691, 1180], [695, 897], [700, 738], [707, 505]], hood: [[318, 350], [330, 230], [375, 120], [400, 75], [470, 53], [540, 47], [640, 50], [690, 120], [742, 230], [776, 350], [690, 380], [640, 250], [610, 390], [470, 390], [385, 200], [420, 330]] };

  // The last model laid over the photo of the printed hook: the lever and the lowest tip are matched.
  var SHOT = { x: 196, y: 42, k: 0.388 }, MATCH = (function () {
    var b = H3.mag[1].at, t = H3.tip, p = [SHOT.x + 566 * SHOT.k, SHOT.y + 208 * SHOT.k], q = [SHOT.x + 446 * SHOT.k, SHOT.y + 1366 * SHOT.k], k = Math.hypot(q[0] - p[0], q[1] - p[1]) / Math.hypot(t[0] - b[0], t[1] - b[1]), r = Math.atan2(-(q[1] - p[1]), q[0] - p[0]) - Math.atan2(t[1] - b[1], t[0] - b[0]);
    return pose({ k: k, roll: r / RAD, cx: p[0] - k * (b[0] * Math.cos(r) - b[1] * Math.sin(r)), cy: p[1] + k * (b[0] * Math.sin(r) + b[1] * Math.cos(r)) });
  })();
  var SHOW = pose({ cx: 390, cy: 318, k: 1.45, tilt: -52, yaw: 0, roll: 8 }), APART = pose({ cx: 400, cy: 330, k: 1.4, tilt: -58, roll: 14, ex: 1 }), CLEAR = pose({ cx: 410, cy: 316, k: 1.45, tilt: -40, roll: 12, see: 1 }), LAST = pose({ cx: 390, cy: 288, k: 1.18, tilt: -48, roll: 6, s: 1 });
  var LONG = (function () { var a = [], i, t; for (i = 0; i <= 20; i++) { var p = H3.line.case.concat(H3.line.arm.map(function (q) { return slid(q, i / 20); })), best = 0; for (t = 0; t < 180; t += 3) { var lo = 1e9, hi = -1e9; p.forEach(function (q) { var v = q[0] * Math.cos(t * RAD) + q[1] * Math.sin(t * RAD); if (v < lo) lo = v; if (v > hi) hi = v; }); best = Math.max(best, hi - lo); } a.push(best / 25.4); } return function (s) { var x = s * 20, j = Math.min(19, Math.floor(x)); return mix(a[j], a[j + 1], x - j); }; })();
  // A point on the inner side wall of the case or lid, u of the way along it.
  function side(u, z) { var o = H3.line.case.map(function (q) { var x = q[0] - H3.C[0], y = q[1] - H3.C[1]; return [Math.atan2(y, x), Math.hypot(x, y)]; }), a = o.map(function (q) { return q[0]; }), lo = Math.min.apply(0, a), hi = Math.max.apply(0, a), g = mix(hi, lo, u), r = 1e9; o.forEach(function (q) { if (q[1] < r && Math.abs(q[0] - g) < 0.2) r = q[1]; }); return [H3.C[0] + r * Math.cos(g), H3.C[1] + r * Math.sin(g), z]; }
  var TRAVEL = H3.turn * RAD * 379.9 / 25.4; // inches along the curve, from one magnet to the other

  var GOALS = [["works precisely", "M-13,0 H13 M0,-13 V13 M-8,0 A8,8 0 1 0 8,0 A8,8 0 1 0 -8,0", BLUE], ["blends in", "M-13,0 Q0,-13 13,0 Q0,13 -13,0 M-11,11 L11,-11", GREEN], ["light, packs small", "M-10,12 L8,-8 M-4,6 Q-6,-8 12,-12 Q10,6 -4,6", YELLOW], ["usable on her own", "M0,-12 a5,5 0 1 0 0.1,0 M-10,13 Q-10,1 0,1 Q10,1 10,13", PURPLE], ["takes rain and wind", "M-12,0 Q-12,-12 0,-12 Q12,-12 12,0 Z M0,0 V9 Q0,13 4,12", BLUE], ["works with her other devices", "M-4,0 a6,6 0 1 1 0,-0.1 M4,0 a6,6 0 1 0 0,-0.1 M-5,0 H5", RED]];

  Walk.define({
    // ---------- 01 ----------
    need: {
      at: function (p) { return me({ x: 370, y: 338, k: 3.9, arm: mix(-72, 100, ease(sg(p, 0.12, 0.7))) }); },
      man: function (c, t, p) { return this.at(p); },
      enter: function (c) {
        var m = this.at(0), s = out(m, [0, 0]), h = out(m, rimTip(DOWN)); person(c);
        c.data.ring = path(c, "", BLUE, 2, null, { "stroke-dasharray": "3 9" }); c.data.gap = path(c, "", RED, 2.4, null, { "stroke-dasharray": "7 6" });
        c.el("circle", { cx: h[0], cy: h[1], r: 9, fill: "none", stroke: YELLOW, "stroke-width": 3 }); note(c, h[0] - 8, h[1] + F(30), "the hood", YELLOW, 17, "end");
        c.data.s = s; var a = part(c, 0.2); note(c, s[0] + 178, s[1] - 178, "where a straight", BLUE, 16, "start", a); note(c, s[0] + 178, s[1] - 178 + F(20), "arm can reach", BLUE, 16, "start", a);
        var b = part(c, 0.72); note(c, 128, 118, "still too far away", RED, 17, "middle", b); c.caption("Illustration, with the proportions of an average adult");
      },
      update: function (c, p) {
        var m = this.at(p), d = "", i, h = out(m, [ARM * Math.cos(m.arm * RAD), ARM * Math.sin(m.arm * RAD)]), e = out(m, rimTip(DOWN)), q; FIG.draw(c.data.fig, m);
        for (i = 0; i <= 60; i++) { q = out(m, [ARM * Math.cos(mix(-72, m.arm, i / 60) * RAD), ARM * Math.sin(mix(-72, m.arm, i / 60) * RAD)]); d += (i ? "L" : "M") + q[0].toFixed(1) + "," + q[1].toFixed(1); }
        c.data.ring.setAttribute("d", d); set(c.data.gap, { d: line([h, e]), opacity: sg(p, 0.66, 0.74) }); showParts(c, p);
      }
    },

    // ---------- 02 ----------
    objectives: {
      at: function () { return me({ x: 398, y: 300, k: 3, arm: -78 }); },
      man: function () { return this.at(); },
      enter: function (c) {
        person(c); FIG.draw(c.data.fig, this.at()); c.data.b = GOALS.map(function (q, i) {
          var left = i % 2 === 0, x = left ? 212 : 588, y = 150 + Math.floor(i / 2) * 150, g = part(c, 0.04 + i * 0.14), w = q[0].split(" "), long = q[0].length > (U.phone.matches ? 13 : 18), cut = long ? Math.ceil(w.length / 2) : w.length;
          c.el("circle", { cx: x, cy: y, r: 27, fill: INK, stroke: q[2], "stroke-width": 2.6 }, g); path(c, q[1], q[2], 2.4, g, { transform: "translate(" + x + " " + y + ")" });
          [w.slice(0, cut).join(" "), w.slice(cut).join(" ")].forEach(function (s, j) { if (s) note(c, x + (left ? -38 : 38), y + 6 + (j - (long ? 0.5 : 0)) * F(20), s, FG, 17, left ? "end" : "start", g); }); return [x, y, q[2]];
        });
        c.caption("What a good solution had to do");
      },
      update: function (c, p) { showParts(c, p); }
    },

    // ---------- 03 ----------
    iterations: {
      NAMES: [["Cardboard, full reach", "one long curve with a hook at the end", BLUE, 560], ["Shorter and thicker", "the same hooked head on a body to grip", BLUE, 560], ["A case with a slot", "a slider runs inside a curved case", BLUE], ["First print", "a small working model of the case and slider", GREEN], ["Full-size case, in pieces", "the walls and slot, printed in sections", PURPLE], ["The whole hook", "head, sliding arm, case, and lever", YELLOW]],
      enter: function (c) { // a soft light moves along the photo, one prototype at a time
        var d = c.data, ph = d.ph = photo(c, "iterations.jpg", 1400, 1004, 36, 22, 0.52, "Six prototypes in a row, from a long cardboard hook on the left to the finished black 3D-printed hook on the right"), defs = c.el("defs", {});
        c.el("feGaussianBlur", { stdDeviation: 24 }, c.el("filter", { id: "it-soft", x: "-60%", y: "-60%", width: "220%", height: "220%" }, defs));
        d.show = this.NAMES.map(function (q, i) {
          var g = c.soft(c.el("g", {}), "opacity .55s"), p = ph.on(SIX[i]), m = c.el("mask", { id: "it-" + i, maskUnits: "userSpaceOnUse", x: 0, y: 0, width: 800, height: 600 }, defs), xs = p.map(function (v) { return v[0]; }); g.style.opacity = 0;
          c.el("rect", { x: ph.x, y: ph.y, width: ph.w, height: ph.h, fill: "#fff" }, m); c.el("path", { d: line(p, 1), fill: "#000", stroke: "#000", "stroke-width": 60, "stroke-linejoin": "round", filter: "url(#it-soft)" }, m);
          c.el("rect", { x: ph.x, y: ph.y, width: ph.w, height: ph.h, rx: 12, fill: "#0b0a09", opacity: 0.7, mask: "url(#it-" + i + ")" }, g); tag(c, g, q[3] || (Math.min.apply(0, xs) + Math.max.apply(0, xs)) / 2, 462, q[0], q[1], q[2], [ph.x + 8, ph.x + ph.w - 8]); return g;
        });
        d.dots = this.NAMES.map(function (q, i) { return c.soft(c.el("circle", { cx: 290 + i * 44, cy: 570, r: 7, fill: q[2] }), "opacity .4s"); }); c.caption("Our own prototypes, oldest on the left");
      },
      update: function (c, p) { var on = p < 0.07 || p > 0.97 ? -1 : Math.min(5, Math.floor((p - 0.07) / 0.9 * 6)); c.data.show.forEach(function (g, i) { g.style.opacity = i === on ? 1 : 0; }); c.data.dots.forEach(function (q, i) { q.style.opacity = on < 0 || i === on ? 1 : 0.28; }); }
    },

    // ---------- 04 ----------
    parts: {
      // name, what it does, color, and the points on the part that its label points at
      STOPS: [["all", "Four printed parts, four magnets", "pick one, or drag to spin the whole thing", FG, []],
        ["case_", "The case", "the bottom half, with a channel for the arm", BLUE, [["case_", side(0.45, -6)]]], ["lid", "The lid", "closes the channel and leaves a slot open", BLUE, [["lid", side(0.55, 7)]]], ["arm", "The hook and arm", "one piece that slides through the case", YELLOW, [["arm", [-118, -88, 4]]]],
        ["peg", "The lever", "sticks up through the slot, so one push moves the arm", RED, [["peg", [H3.mag[1].at[0], H3.mag[1].at[1], 22]]]], ["mag", "Four magnets", "two in the case, one in the arm, one in the tip", PURPLE, H3.mag.map(function (m) { return [m.on === "case" ? "case_" : "arm", m.at]; })]],
      enter: function (c) {
        hook(c); pull(c); var d = c.data, self = this; d.ph = photo(c, "hood-hook.jpg", 1050, 1400, SHOT.x, SHOT.y, SHOT.k, "Our printed hood hook, closed, with its lever at the far end of the slot"); d.lit = { case_: 1, lid: 1, arm: 1, peg: 1, mag: 1, glow: 0 }; d.ex = 0; d.i = 0;
        d.leads = [0, 1, 2, 3].map(function () { return [path(c, "", FG, 1.8), c.el("circle", { r: 5, stroke: INK, "stroke-width": 1.5 })]; }); d.tags = this.STOPS.map(function (q) { var g = c.soft(c.el("g", {}), "opacity .35s"); g.style.opacity = 0; tag(c, g, 400, 516, q[1], q[2], q[3], [10, 790]); return g; });
        d.real = c.soft(c.el("g", {}), "opacity .35s"); note(c, 530, 84, "earlier print", FG, 16, "middle", d.real); c.caption("The version we delivered, laid over a photo of an earlier, square-edged print");
        var b = document.createElement("div"); b.className = "controls scene-html"; b.innerHTML = '<div class="seg" role="group" aria-label="Which part to look at">' + ["All", "Case", "Lid", "Arm", "Lever", "Magnets"].map(function (n, i) { return '<button type="button" data-i="' + i + '" aria-pressed="' + (i === 0) + '">' + n + "</button>"; }).join("") + "</div>"; c.stage.appendChild(b); d.box = b;
        b.addEventListener("click", function (e) { var x = e.target.closest("button"); if (x) { d.mine = true; self.pick(c, +x.dataset.i); } });
      },
      pick: function (c, i) { var d = c.data; d.i = i; d.box.querySelectorAll("button").forEach(function (x, j) { x.setAttribute("aria-pressed", String(j === i)); }); },
      update: function (c, p) {
        var d = c.data; if (!d.mine) this.pick(c, p < 0.36 ? 0 : Math.min(5, 1 + Math.floor((p - 0.36) / 0.63 * 5)));
        var used = d.mine || d.held; d.goal = used ? 1 : ease(sg(p, 0.2, 0.35)); d.over = used ? 1 : sg(p, 0.01, 0.05); d.gone = used ? 1 : ease(sg(p, 0.07, 0.18)); d.real.style.opacity = p < 0.09 && !used ? 1 : 0;
      },
      tick: function (c, t, p) {
        var d = c.data, S = this.STOPS[d.i], dt = Math.min(0.1, Math.max(0, t - (d.t || 0))), soft = still() ? 0 : Math.exp(-dt * 8), k; d.t = t; if (d.held && !d.mine) this.update(c, p);
        for (k in d.lit) d.lit[k] = mix(k === "glow" ? +(S[0] === "mag") : S[0] === "all" || S[0] === k ? 1 : 0.06, d.lit[k], soft); d.ex = d.mine || d.held ? mix(d.goal, d.ex, soft) : d.goal; d.fade = d.mine || d.held ? mix(d.gone, d.fade || 0, soft) : d.gone; d.ph.g.setAttribute("opacity", 1 - d.fade);
        var q = mixPose(MATCH, APART, d.ex); for (k in d.lit) q[k] = d.lit[k]; q.o = d.over; if (!d.held && !still()) d.spin[0] = 9 * Math.sin(t * 0.55) * sg(d.ex, 0.6, 1); q.yaw += d.spin[0]; q.tilt += d.spin[1]; if (d.ex > 0) { var w = keep(mixPose(q, q, 0), [30, 74, 770, 494]); q = mixPose(q, w, sg(d.ex, 0, 1)); } d.p = q; Hook.show(q);
        var on = sg(d.ex, 0.85, 1), n = S[4].length, ends = S[4].map(function (e) { return spot(q, e[1], e[0]); }); if ((d.ex > 0.5) !== d.said) { d.said = d.ex > 0.5; c.caption(d.said ? "Our Fusion model. Drag to turn it" : "The version we delivered, laid over a photo of an earlier, square-edged print"); } d.tags.forEach(function (g, j) { g.style.opacity = d.i === j ? on : 0; });
        d.leads.forEach(function (l, j) { if (j >= n || on < 0.05) { set(l[0], { opacity: 0 }); set(l[1], { opacity: 0 }); return; } var a = ends[j], x = n > 1 ? 340 + 40 * ends.filter(function (e, i) { return e[0] < a[0] || e[0] === a[0] && i < j; }).length : Math.max(330, Math.min(470, a[0])); if (l.i === d.i) x = mix(x, l.x, soft); l.i = d.i; l.x = x; set(l[0], { d: line([a, [x, 515]]), stroke: S[3], opacity: 0.75 * on }); set(l[1], { cx: a[0], cy: a[1], fill: S[3], opacity: on }); });
      }
    },

    // ---------- 05 ----------
    hook: {
      enter: function (c) {
        var d = c.data, self = this; hook(c); pull(c); d.s = 0; d.mine = false; d.big = c.text(590, 470, "", { "font-size": F(24), "font-weight": 600, "text-anchor": "middle", fill: YELLOW }); d.sub = c.text(590, 470 + F(22), "", { "font-size": F(15), "text-anchor": "middle", fill: DIM });
        var b = document.createElement("div"); b.className = "controls scene-html"; b.innerHTML = '<label>push the lever <b class="v">closed</b><input type="range" min="0" max="1" step="0.005" value="0" aria-label="How far the hook is pushed out"></label>'; c.stage.appendChild(b); d.box = b;
        b.querySelector("input").addEventListener("input", function (e) { d.mine = true; d.s = +e.target.value; self.words(c); }); c.caption("Our Fusion model. Drag to turn it");
      },
      pose: function (c) { var q = mixPose(SHOW, SHOW, 0), s = c.data.s; q.s = s; q.cx = mix(SHOW.cx, 430, s); q.cy = mix(SHOW.cy, 270, s); q.k = mix(SHOW.k, 1.2, s); return q; },
      words: function (c) { var s = c.data.s; c.data.big.textContent = LONG(s).toFixed(1) + " in long"; c.data.sub.textContent = s < 0.01 ? "closed" : s > 0.99 ? "open: slid out " + TRAVEL.toFixed(1) + " in" : "slid out " + (s * TRAVEL).toFixed(1) + " in"; c.data.box.querySelector(".v").textContent = s < 0.01 ? "closed" : s > 0.99 ? "open" : Math.round(s * 100) + "%"; c.data.box.querySelector("input").value = s; },
      update: function (c, p) { if (!c.data.mine) c.data.s = ease(sg(p, 0.12, 0.55)) - ease(sg(p, 0.72, 0.96)); this.words(c); },
      tick: function (c, t) { var q = this.pose(c), d = c.data; if (!d.held && !still()) d.spin[0] = 14 * Math.sin(t * 0.5); q.yaw += d.spin[0]; q.tilt += d.spin[1]; d.p = keep(q, [40, 96, mix(760, 500, sg(d.s, 0.3, 1)), 566]); Hook.show(q); }
    },

    // ---------- 06 ----------
    lock: {
      enter: function (c) {
        var d = c.data; hook(c); pull(c); d.s = 0; d.go = 0; d.rings = [0, 1].map(function () { return c.el("circle", { fill: "none", stroke: PURPLE, "stroke-width": 2.4 }); }); d.big = c.text(590, 470, "", { "font-size": F(22), "font-weight": 600, "text-anchor": "middle" }); d.sub = c.text(590, 470 + F(22), "", { "font-size": F(15), "text-anchor": "middle", fill: DIM });
        var b = document.createElement("div"); b.className = "controls scene-html"; b.innerHTML = '<div class="seg" role="group" aria-label="Slide the hook"><button type="button" data-s="0" aria-pressed="true">Closed</button><button type="button" data-s="1" aria-pressed="false">Open</button></div>'; c.stage.appendChild(b); d.box = b;
        b.addEventListener("click", function (e) { var x = e.target.closest("button[data-s]"); if (x) { d.mine = true; d.go = +x.dataset.s; } }); c.caption("The same model, with the case made see-through. Drag to turn it");
      },
      update: function (c, p) { if (!c.data.mine) c.data.want = ease(sg(p, 0.2, 0.7)); },
      tick: function (c, t) {
        var d = c.data, dt = Math.min(0.05, Math.max(0, t - (d.t || t))); d.t = t; if (d.mine) d.s = still() ? d.go : Math.abs(d.go - d.s) < 0.004 ? d.go : d.s + Math.sign(d.go - d.s) * Math.min(Math.abs(d.go - d.s), dt * 1.1); else d.s = d.want;
        var q = d.p = mixPose(CLEAR, CLEAR, 0), end = d.s < 0.03 ? 0 : d.s > 0.97 ? 1 : -1; q.s = d.s; q.k = mix(CLEAR.k, 1.12, d.s); q.cx = mix(CLEAR.cx, 420, d.s); q.cy = mix(CLEAR.cy, 262, d.s); if (!d.held && !still()) d.spin[0] = 5 * Math.sin(t * 0.5); q.yaw += d.spin[0]; q.tilt += d.spin[1]; Hook.show(keep(q, [40, 84, mix(760, 490, sg(d.s, 0.3, 1)), 562]));
        var at = spot(q, H3.mag[end === 1 ? 0 : 1].at, "case_"); d.rings.forEach(function (r, i) { var u = still() ? 0.4 : (t * 0.8 + i * 0.5) % 1; set(r, { cx: at[0], cy: at[1], r: 16 + 26 * u, opacity: end < 0 ? 0 : 1 - u }); });
        d.big.textContent = end < 0 ? "Free to slide" : end ? "Held open" : "Held closed"; d.big.setAttribute("fill", end < 0 ? YELLOW : PURPLE); d.sub.textContent = end < 0 ? "no magnets lined up" : "two magnets lined up";
        d.box.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(+x.dataset.s === (d.s > 0.5 ? 1 : 0))); });
      }
    },

    // ---------- 07 ----------
    use: {
      at: function (p) { var a = mix(DOWN, UP, ease(sg(p, 0.2, 0.82))); return me({ x: 370, y: 372, k: 4, hood: a, arm: hold(a).arm }); },
      man: function (c, t, p) { return this.at(p); },
      enter: function (c) {
        c.data.back = c.el("g", {}, c.room); person(c); c.data.h = ["arm", "case"].map(function (w) { return path(c, "", w === "arm" ? YELLOW : BLUE, 2, null, { fill: w === "arm" ? YELLOW : BLUE, "fill-opacity": 0.92 }); }); c.data.ring = c.el("circle", { r: 15, fill: "none", stroke: RED, "stroke-width": 2.6 });
        var a = part(c, 0.02); note(c, 550, 452, "1  catch the hood", FG, 17, "start", a); var b = part(c, 0.3); note(c, 550, 452 + F(30), "2  pull it over", FG, 17, "start", b); var d = part(c, 0.82); note(c, 550, 452 + F(60), "3  let go", FG, 17, "start", d); c.caption("Illustration. The hook and the person are drawn to one scale");
      },
      update: function (c, p) { var m = this.at(p), e = out(m, rimTip(m.hood)); c.data.m = m; FIG.draw(c.data.fig, m); ["arm", "case"].forEach(function (w, i) { c.data.h[i].setAttribute("d", line(inHand(m, w), 1)); }); set(c.data.ring, { cx: e[0], cy: e[1] }); showParts(c, p); }
    },

    // ---------- 08 ----------
    leverage: {
      enter: function (c) {
        var ph = c.data.ph = photo(c, "leverage-hood.jpg", 1081, 1400, 192, 46, 0.385, "A teal raincoat laid flat, with a white 3D-printed rim around its hood and two long white rods running down the front");
        tour(c, ph, [
          { at: [LEV.rim], col: YELLOW, name: "A solid rim", does: "goes around the opening of the hood", y: 250 },
          { at: [oval(348, 312, 34, 38), oval(712, 352, 36, 38)], col: RED, name: "Two locking joints", does: "at the base of the neck" , y: 225 },
          { at: [LEV.left, LEV.right], col: GREEN, name: "Two rigid drawstrings", does: "the handles she lifts and pushes", y: 330 }]);
        c.caption("The Leverage Hood on the raincoat");
      },
      update: function (c, p) { c.data.tour(p); }
    },

    // ---------- 09 ----------
    lever: {
      // Locked together, the rim and the drawstrings turn as one solid piece about the neck.
      at: function (u) { var lift = ease(sg(u, 0.04, 0.32)), push = ease(sg(u, 0.48, 0.84)), lock = sg(u, 0.35, 0.42) - sg(u, 0.9, 0.96); return me({ x: 350, y: 330, k: 4, dev: 1, arm: -80, armOn: 0, rod: mix(-90, 0, lift) - 90 * push, hood: mix(173, 83, push), lock: lock }); },
      man: function (c, t, p) { return this.at(p); },
      enter: function (c) {
        var self = this, d = c.data; person(c); d.u = 0; d.mine = false; d.arc = path(c, "", GREEN, 3, null, { "stroke-dasharray": "2 9" }); d.arc2 = path(c, "", YELLOW, 3, null, { "stroke-dasharray": "2 9" }); d.say = c.text(655, 505, "", { fill: FG, "font-size": F(20), "font-weight": 600, "text-anchor": "middle" }); d.sub = c.text(655, 505 + F(22), "", { fill: DIM, "font-size": F(15), "text-anchor": "middle" });
        var b = document.createElement("div"); b.className = "controls scene-html"; b.innerHTML = '<label>raise the hood <b class="v">1 of 4</b><input type="range" min="0" max="1" step="0.005" value="0" aria-label="Lift, lock, and push the drawstrings"></label>'; c.stage.appendChild(b); d.box = b; b.querySelector("input").addEventListener("input", function (e) { d.mine = true; d.u = +e.target.value; self.draw(c); }); c.caption("Illustration, seen from the side");
      },
      draw: function (c) {
        var d = c.data, u = d.u, m = this.at(u), i = u < 0.34 ? 0 : u < 0.46 ? 1 : u < 0.88 ? 2 : 3, a = [], b = [], j, r = ROD + 5; FIG.draw(d.fig, m);
        for (j = 0; j <= 30; j++) { var v = mix(u < 0.46 ? -90 : 0, m.rod, j / 30) * RAD, w = mix(173, m.hood, j / 30) * RAD; a.push(out(m, [Q[0] + r * Math.cos(v), Q[1] + r * Math.sin(v)])); b.push(out(m, [Q[0] + (RIM + 5) * Math.cos(w), Q[1] + (RIM + 5) * Math.sin(w)])); }
        d.arc.setAttribute("d", line(a)); d.arc2.setAttribute("d", line(b)); d.say.textContent = ["1  Lift", "2  Lock", "3  Push down", "4  Unlock"][i]; d.sub.textContent = ["straight out in front", "now it\u2019s all one piece", "and the rim swings up", "the hood stays up"][i]; d.box.querySelector(".v").textContent = i + 1 + " of 4"; d.box.querySelector("input").value = u;
      },
      update: function (c, p) { if (!c.data.mine) c.data.u = p; this.draw(c); }
    },

    // ---------- 10 ----------
    tests: {
      enter: function (c) {
        var d = c.data, i; [[30, 62], [410, 62], [30, 324], [410, 324]].forEach(function (q) { c.el("rect", { x: q[0], y: q[1], width: 360, height: 246, rx: 14, fill: "#1b1916", stroke: EDGE }, c.room); });
        d.b1 = c.el("rect", { x: 60, y: 168, width: 0, height: 26, rx: 5, fill: BLUE }); d.b2 = c.el("rect", { x: 60, y: 238, width: 18, height: 26, rx: 5, fill: YELLOW });
        c.text(60, 108, "Held 50 lb", { "font-size": F(20), "font-weight": 600, fill: BLUE }); c.text(60, 158, "load it held", { "font-size": F(13), fill: DIM }); c.text(60, 229, "its own weight", { "font-size": F(13), fill: DIM }); note(c, 90, 258, "under 3 lb", YELLOW, 16, "start");
        c.text(440, 108, "Hood raised 120° or more", { "font-size": F(U.phone.matches ? 16 : 20), "font-weight": 600, fill: GREEN }); d.dial = [590, 258]; path(c, "M476,258 H704", WALL, 1.6); d.arc = c.el("path", { fill: GREEN, "fill-opacity": 0.2, stroke: GREEN, "stroke-width": 2 }); d.rim = path(c, "", WHITE, 7); d.deg = c.text(642, 236, "", { "font-size": F(20), "font-weight": 600, fill: GREEN });
        c.text(60, 370, "In 9 of every 10 trials", { "font-size": F(20), "font-weight": 600, fill: PURPLE }); d.dots = []; for (i = 0; i < 10; i++) d.dots.push(c.el("circle", { cx: 86 + (i % 5) * 62, cy: 432 + Math.floor(i / 5) * 62, r: 20, stroke: PURPLE, "stroke-width": 2.4, fill: PURPLE }));
        c.text(440, 370, "Nothing over 1 inch", { "font-size": F(20), "font-weight": 600, fill: RED }); c.text(440, 370 + F(20), "added outside the hood", { "font-size": F(14), fill: DIM }); path(c, "M470,500 H710 M470,470 V500 M710,470 V500 M590,482 V500 M530,488 V500 M650,488 V500", FG, 2); note(c, 590, 500 + F(26), "1 inch", FG, 15); d.fit = c.el("rect", { x: 470, y: 442, width: 0, height: 18, rx: 4, fill: RED });
        c.caption("Our test results. The load and the weight cover both devices");
      },
      update: function (c, p) {
        var d = c.data, a = 120 * ease(sg(p, 0.2, 0.55)), r = 104, x = d.dial[0], y = d.dial[1], e = [x - r * Math.cos(a * RAD), y - r * Math.sin(a * RAD)]; d.b1.setAttribute("width", 300 * ease(sg(p, 0, 0.3))); d.rim.setAttribute("d", line([[x, y], e]));
        d.arc.setAttribute("d", "M" + x + "," + y + " L" + (x - 60) + "," + y + " A60,60 0 0 1 " + (x - 60 * Math.cos(a * RAD)).toFixed(1) + "," + (y - 60 * Math.sin(a * RAD)).toFixed(1) + " Z"); d.deg.textContent = Math.round(a) + "°"; d.dots.forEach(function (q, i) { q.setAttribute("fill-opacity", i < 9 ? sg(p, 0.45 + i * 0.025, 0.5 + i * 0.025) : 0); }); d.fit.setAttribute("width", 236 * ease(sg(p, 0.7, 0.9)));
      }
    },

    // ---------- 11 ----------
    tradeoffs: {
      enter: function (c) {
        var d = c.data; hook(c); pull(c); d.pins = [["smoother", "slide", [60, 96, 8], "lid", 320, 104, "end"], ["cleaner", "finish", null, "arm", 330, 452, "start"]].map(function (q, i) { var g = part(c, 0.15 + i * 0.25); return { q: q, l: path(c, "", YELLOW, 1.6, g), o: c.el("circle", { r: 5, fill: YELLOW }, g), t: [note(c, q[4], q[5], q[0], FG, 17, q[6], g), note(c, q[4], q[5] + F(20), q[1], FG, 17, q[6], g)] }; });
        var lh = part(c, 0.65); note(c, 600, 515, "Leverage Hood: a slimmer", GREEN, 16, "middle", lh); note(c, 600, 515 + F(20), "rim, without the string", GREEN, 16, "middle", lh); c.caption("What we'd change next");
      },
      update: function (c, p) { showParts(c, p); },
      tick: function (c, t) {
        var P = mixPose(LAST, LAST, 0); var d = c.data; if (!d.held && !still()) d.spin[0] = 9 * Math.sin(t * 0.45); P.yaw += d.spin[0]; P.tilt += d.spin[1]; d.p = keep(P, [40, 60, 560, 500]); Hook.show(P);
        c.data.pins.forEach(function (n) { var q = n.q, at = q[3] === "arm" ? spot(P, H3.mag[3].at, "arm") : spot(P, q[2], q[3]), x = q[4] + (q[6] === "end" ? 8 : -8), y = q[5] + F(6); n.l.setAttribute("d", line([at, [x, y]])); set(n.o, { cx: at[0], cy: at[1] }); });
      }
    }
  });

  // ---------- Between steps ----------
  function turnTo(A, B, h) { var k = ease(sg(h, 0.05, 0.9)); Hook.show(mixPose(A.data.p, B.data.p, k)); } // the hook itself moves from one picture to the next
  function two(T, a, b, h, o) { [[0, YELLOW], [1, BLUE]].forEach(function (q) { T.line(q[0], loop(a[q[0]]), loop(b[q[0]]), ease(sg(h, 0.05, 0.86)), { col: q[1], w: 2.6, o: o }); }); }
  Walk.hand({
    iterations: function (A, B, h, T) { // the six goals line up under the photo, one for each prototype
      var k = ease(sg(h, 0.08, 0.86)); B.data.dots.forEach(function (q) { T.hide(q); }); A.data.b.forEach(function (q, i) { T.move(i, [q[0], q[1]], [290 + i * 44, 570], k, [27, 7], [B.sc.NAMES[i][2], B.sc.NAMES[i][2]], sg(h, 0.02, 0.14)); });
    },
    parts: function (A, B, h, T) { // the last prototype in the row grows into its own photo
      var p = A.data.ph.on(SIX[5]), xs = p.map(function (v) { return v[0]; }), ys = p.map(function (v) { return v[1]; }), x = Math.min.apply(0, xs) - 8, y = Math.min.apply(0, ys) - 8, ph = B.data.ph; Hook.show(pose({ o: 0 }));
      T.rect(0, [x, y, Math.max.apply(0, xs) + 8 - x, Math.max.apply(0, ys) + 8 - y, 12], [ph.x, ph.y, ph.w, ph.h, 12], ease(sg(h, 0.05, 0.86)), { col: [YELLOW, EDGE], w: 2.4, o: sg(h, 0.02, 0.12) * (1 - sg(h, 0.88, 1)) });
    },
    hook: turnTo, lock: turnTo,
    use: function (A, B, h, T) { var P = {}, k; for (k in A.data.p) P[k] = A.data.p[k]; P.o = 1 - sg(h, 0, 0.35); Hook.show(P); T.hide(B.data.h[0], B.data.h[1]); two(T, [trace(A.data.p, "arm"), trace(A.data.p, "case")], [inHand(B.data.m, "arm"), inHand(B.data.m, "case")], h, sg(h, 0, 0.15)); },
    leverage: function (A, B, h, T) { var m = A.data.m; T.hide(B.data.idle); T.line(0, loop(hoodShape(m.hood).map(function (q) { return out(m, q); })), loop(B.data.ph.on(LEV.rim)), ease(sg(h, 0.05, 0.88)), { col: ["#3fa6c0", YELLOW], w: 2.6 }); },
    lever: function (A, B, h, T) {
      var m = B.sc.at(0), k = ease(sg(h, 0.05, 0.86)), q = out(m, Q), e = out(m, rimTip(m.hood)), r = out(m, [Q[0], Q[1] - ROD]), o = { col: WHITE, w: [3, 7] }; T.hide(A.data.idle, B.data.fig.rim, B.data.fig.rod);
      function thin(a, b) { return loop([a, U.to(a, b, 0.5), b, U.to(a, b, 0.5)]); } T.line(0, loop(A.data.ph.on(LEV.rim)), thin(q, e), k, o); T.line(1, loop(A.data.ph.on(LEV.left)), thin(q, r), k, o); T.line(2, loop(A.data.ph.on(LEV.right)), thin(q, r), k, o);
    },
    tests: function (A, B, h, T) {
      var m = A.sc.at(A.data.u), k = ease(sg(h, 0.05, 0.86)), q = out(m, Q), e = out(m, rimTip(m.hood)), r = out(m, [Q[0] + ROD * Math.cos(m.rod * RAD), Q[1] + ROD * Math.sin(m.rod * RAD)]), d = B.data.dial; T.hide(A.data.fig.rim, A.data.fig.rod, B.data.rim, B.data.b2);
      T.line(0, [q, e], [d, [d[0] - 104, d[1]]], k, { col: WHITE, w: 7 }); T.line(1, [q, r], [[60, 251], [78, 251]], k, { col: [WHITE, YELLOW], w: [7, 26] });
    },
    tradeoffs: function (A, B, h, T) { var P = {}, k; for (k in B.data.p) P[k] = B.data.p[k]; P.o = ease(sg(h, 0.45, 0.95)); Hook.show(P); A.data.dots.forEach(function (q, i) { if (i > 8) return; var a = [+q.getAttribute("cx"), +q.getAttribute("cy")], b = trace(B.data.p, i % 2 ? "case" : "arm"); T.hide(q); T.move(i, a, b[Math.floor(b.length * (i + 0.5) / 9)], ease(sg(h, 0.05, 0.8)), [20, 4], [PURPLE, i % 2 ? BLUE : YELLOW], 1 - sg(h, 0.8, 0.95)); }); }
  });
})();
