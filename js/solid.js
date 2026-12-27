// A small 3D kit for the walkthroughs. Shapes are built from triangles and drawn with WebGL on a canvas under the drawing,
// in the same coordinates the drawing uses, so labels can follow the parts. Model axes: x right, y away, z up.
// A scene calls Solid.show(c, view, items) from its tick. Dragging turns whatever is showing.
(function () {
  var stage = document.querySelector(".stage"), svg = stage && stage.querySelector("svg"), RAD = Math.PI / 180; if (!svg) return;
  var cv = document.createElement("canvas"), gl = null, prog, L = {}, want = [], over = null, dead = false, held = null, last = null;
  cv.style.cssText = "position:absolute;inset:0;width:100%!important;height:100%!important;visibility:hidden"; cv.setAttribute("aria-hidden", "true"); stage.insertBefore(cv, svg);

  // ---------- Views: where the model sits in the drawing and how it's turned ----------
  // cx, cy: where `at` lands. k: drawing units per model unit. spin turns it about its own upright axis; tilt leans it toward you. far: the eye's distance.
  var REST = { cx: 400, cy: 300, k: 1, spin: 0, tilt: -62, far: 1200, x: 0, y: 0, z: 0, o: 1 };
  function view(o) { var v = {}, k; for (k in REST) v[k] = o && o[k] !== undefined ? o[k] : REST[k]; return v; }
  function mixView(a, b, t) { var v = {}, k; for (k in REST) v[k] = a[k] + (b[k] - a[k]) * t; return v; }
  function rows(v) { var a = v.spin * RAD, c = v.tilt * RAD, ca = Math.cos(a), sa = Math.sin(a), cc = Math.cos(c), sc = Math.sin(c); return [ca, -sa, 0, cc * sa, cc * ca, -sc, sc * sa, sc * ca, cc]; }
  function spot(v, p, t) { // where a point lands in the drawing, and how near the eye it is
    if (t) p = put(t, p); var m = rows(v), x = p[0] - v.x, y = p[1] - v.y, z = p[2] - v.z, Z = m[6] * x + m[7] * y + m[8] * z, f = v.far / (v.far - Z);
    return [v.cx + v.k * f * (m[0] * x + m[1] * y), v.cy - v.k * f * (m[3] * x + m[4] * y + m[5] * z), Z];
  }
  function fit(v, pts, b, most) { // the same view, scaled and moved so every point stays inside b = [left, top, right, bottom]
    var q = view(v), i, n; for (n = 0; n < 2; n++) {
      var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; pts.forEach(function (p) { var s = spot(q, p); x0 = Math.min(x0, s[0]); x1 = Math.max(x1, s[0]); y0 = Math.min(y0, s[1]); y1 = Math.max(y1, s[1]); });
      i = Math.min((b[2] - b[0]) / (x1 - x0), (b[3] - b[1]) / (y1 - y0)); if (most) i = Math.min(i, most / q.k);
      q.cx = (b[0] + b[2]) / 2 + (q.cx - (x0 + x1) / 2) * i; q.cy = (b[1] + b[3]) / 2 + (q.cy - (y0 + y1) / 2) * i; q.k *= i;
    }
    return q;
  }

  // ---------- Moving parts: three rows of a matrix, [turn, turn, turn, shift] each ----------
  var ONE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  function move(x, y, z) { return [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z]; }
  function turn(axis, deg) { var c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); return axis === "x" ? [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0] : axis === "y" ? [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0] : [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; }
  function mul() { return [].reduce.call(arguments, function (a, b) { var o = [], r, c; for (r = 0; r < 3; r++) for (c = 0; c < 4; c++) o.push(a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0)); return o; }); }
  function put(m, p) { return [0, 4, 8].map(function (r) { return m[r] * p[0] + m[r + 1] * p[1] + m[r + 2] * p[2] + m[r + 3]; }); }

  // ---------- Shapes: flat lists of corner, normal ----------
  function tri(o, a, b, c, na, nb, nc) { if (!na) { var u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(n[0], n[1], n[2]) || 1; na = nb = nc = [n[0] / l, n[1] / l, n[2] / l]; } o.push(a[0], a[1], a[2], na[0], na[1], na[2], b[0], b[1], b[2], nb[0], nb[1], nb[2], c[0], c[1], c[2], nc[0], nc[1], nc[2]); }
  function quad(o, a, b, c, d, na, nb, nc, nd) { tri(o, a, b, c, na, nb, nc); tri(o, a, c, d, na, nc, nd); }
  function box(x0, y0, z0, x1, y1, z1, o) {
    o = o || []; var p = function (i) { return [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0]; };
    [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]].forEach(function (f) { quad(o, p(f[0]), p(f[1]), p(f[2]), p(f[3])); }); return o;
  }
  function tube(R, r, z0, z1, n, o) { // a ring, or a solid disc when r is 0
    o = o || []; for (var i = 0; i < n; i++) {
      var a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI, u = [Math.cos(a), Math.sin(a), 0], w = [Math.cos(b), Math.sin(b), 0], P = function (q, d, z) { return [q[0] * d, q[1] * d, z]; }, up = [0, 0, 1], dn = [0, 0, -1];
      quad(o, P(u, R, z0), P(w, R, z0), P(w, R, z1), P(u, R, z1), u, w, w, u); if (r) quad(o, P(w, r, z0), P(u, r, z0), P(u, r, z1), P(w, r, z1), [-w[0], -w[1], 0], [-u[0], -u[1], 0], [-u[0], -u[1], 0], [-w[0], -w[1], 0]);
      quad(o, P(u, r, z1), P(u, R, z1), P(w, R, z1), P(w, r, z1), up, up, up, up); quad(o, P(w, r, z0), P(w, R, z0), P(u, R, z0), P(u, r, z0), dn, dn, dn, dn);
    }
    return o;
  }
  function cone(r0, r1, z0, z1, n, o) { o = o || []; var s = (r0 - r1) / (z1 - z0), l = Math.hypot(1, s); for (var i = 0; i < n; i++) { var a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI, c = Math.cos(a), d = Math.sin(a), e = Math.cos(b), f = Math.sin(b), u = [c / l, d / l, s / l], w = [e / l, f / l, s / l]; quad(o, [c * r0, d * r0, z0], [e * r0, f * r0, z0], [e * r1, f * r1, z1], [c * r1, d * r1, z1], u, w, w, u); } return o; }
  function hose(p, r, n, o) { // a round tube along a path of points
    o = o || []; var rings = p.map(function (q, i) { var a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, g = Math.abs(d[2] / l) > 0.9 ? [1, 0, 0] : [0, 0, 1], u = [d[1] * g[2] - d[2] * g[1], d[2] * g[0] - d[0] * g[2], d[0] * g[1] - d[1] * g[0]], m = Math.hypot(u[0], u[1], u[2]); u = u.map(function (x) { return x / m; }); var w = [(d[1] * u[2] - d[2] * u[1]) / l, (d[2] * u[0] - d[0] * u[2]) / l, (d[0] * u[1] - d[1] * u[0]) / l], R = []; for (var j = 0; j <= n; j++) { var t = j / n * 2 * Math.PI, N = [0, 1, 2].map(function (k) { return u[k] * Math.cos(t) + w[k] * Math.sin(t); }); R.push([[q[0] + N[0] * r, q[1] + N[1] * r, q[2] + N[2] * r], N]); } return R; });
    for (var i = 1; i < rings.length; i++) for (var j = 0; j < n; j++) { var a = rings[i - 1][j], b = rings[i][j], c = rings[i][j + 1], d = rings[i - 1][j + 1]; quad(o, a[0], b[0], c[0], d[0], a[1], b[1], c[1], d[1]); } return o;
  }
  function slab(poly, z0, z1, o) { // a flat outline given a thickness
    o = o || []; var A = 0, n = poly.length, i, P = poly.slice(); P.forEach(function (q, j) { var r = P[(j + 1) % n]; A += q[0] * r[1] - r[0] * q[1]; }); if (A < 0) P.reverse();
    for (i = 0; i < n; i++) { var a = P[i], b = P[(i + 1) % n]; quad(o, [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]); }
    var id = P.map(function (q, j) { return j; }), guard = 0; function cr(a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); }
    while (id.length > 2 && guard++ < 4000) for (i = 0; i < id.length; i++) {
      var m = id.length, u = P[id[(i + m - 1) % m]], v = P[id[i]], w = P[id[(i + 1) % m]]; if (cr(u, v, w) <= 1e-9 && m > 3) { if (Math.abs(cr(u, v, w)) < 1e-9) { id.splice(i, 1); break; } continue; }
      if (id.some(function (j) { var q = P[j]; return q !== u && q !== v && q !== w && cr(u, v, q) >= 0 && cr(v, w, q) >= 0 && cr(w, u, q) >= 0; })) continue;
      tri(o, [u[0], u[1], z1], [v[0], v[1], z1], [w[0], w[1], z1]); tri(o, [u[0], u[1], z0], [w[0], w[1], z0], [v[0], v[1], z0]); id.splice(i, 1); break;
    }
    return o;
  }
  function moved(m, arr, o) { o = o || []; for (var i = 0; i < arr.length; i += 6) { var p = put(m, [arr[i], arr[i + 1], arr[i + 2]]), n = [arr[i + 3], arr[i + 4], arr[i + 5]]; o.push(p[0], p[1], p[2]); [0, 4, 8].forEach(function (r) { o.push(m[r] * n[0] + m[r + 1] * n[1] + m[r + 2] * n[2]); }); } return o; }
  function mesh(arr) { return { a: new Float32Array(arr), b: null, n: arr.length / 6 }; }

  // ---------- Drawing ----------
  function start() {
    gl = cv.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) { dead = true; return; } prog = gl.createProgram();
    function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(prog, x); }
    sh(gl.VERTEX_SHADER, "attribute vec3 a,n;uniform vec4 m0,m1,m2;uniform vec3 r0,r1,r2,at;uniform vec4 v,w;uniform vec2 e;varying vec3 N;varying float H;void main(){vec4 q=vec4(a,1.);vec3 p=vec3(dot(m0,q),dot(m1,q),dot(m2,q));H=p.z;p-=at;vec3 g=vec3(dot(m0.xyz,n),dot(m1.xyz,n),dot(m2.xyz,n));N=vec3(dot(r0,g),dot(r1,g),dot(r2,g));vec3 t=vec3(dot(r0,p),dot(r1,p),dot(r2,p));float f=e.x/(e.x-t.z);vec2 s=vec2(v.x+v.z*f*t.x,v.y-v.z*f*t.y),x=s*w.x+w.yz;gl_Position=vec4(x.x*v.w*2.-1.,1.-x.y*w.w*2.,-t.z/e.x*.95,1.);}");
    sh(gl.FRAGMENT_SHADER, "precision mediump float;varying vec3 N;varying float H;uniform vec4 c;uniform vec3 g;void main(){if(H>g.z)discard;vec3 n=normalize(N);if(n.z<0.)n=-n;float k=max(dot(n,normalize(vec3(-.45,.6,.66))),0.),b=max(dot(n,normalize(vec3(.8,-.2,.35))),0.),h=pow(max(dot(n,normalize(vec3(-.25,.35,.9))),0.),42.),e=pow(1.-abs(n.z),2.5);vec3 q=c.rgb*(.24+.72*k+.2*b)*g.x+vec3(1.,.98,.94)*(h*.2+e*.08)*g.x+c.rgb*g.y;gl_FragColor=vec4(q*c.a,c.a);}");
    gl.bindAttribLocation(prog, 0, "a"); gl.bindAttribLocation(prog, 1, "n"); gl.linkProgram(prog); gl.useProgram(prog); ["m0", "m1", "m2", "r0", "r1", "r2", "at", "v", "w", "e", "c", "g"].forEach(function (u) { L[u] = gl.getUniformLocation(prog, u); });
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1);
  }
  function draw(v, items) {
    if (!gl && !dead) start(); if (dead) return;
    var W = stage.clientWidth, H = stage.clientHeight, d = Math.min(2, window.devicePixelRatio || 1), m = svg.getScreenCTM(), r = cv.getBoundingClientRect(), R = rows(v); if (!m || !W) return;
    if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(L.r0, R[0], R[1], R[2]); gl.uniform3f(L.r1, R[3], R[4], R[5]); gl.uniform3f(L.r2, R[6], R[7], R[8]); gl.uniform3f(L.at, v.x, v.y, v.z); gl.uniform4f(L.v, v.cx, v.cy, v.k, 1 / W); gl.uniform4f(L.w, m.a, m.e - r.left, m.f - r.top, 1 / H); gl.uniform2f(L.e, v.far, 0);
    [false, true].forEach(function (clear) { // solid parts first, see-through parts after
      gl.depthMask(!clear); items.forEach(function (q) {
        var a = q.a === undefined ? 1 : q.a, t = q.t || ONE; if (!q.m || a < 0.004 || (a < 0.995) !== clear) return;
        if (!q.m.b) { q.m.b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q.m.b); gl.bufferData(gl.ARRAY_BUFFER, q.m.a, gl.STATIC_DRAW); } else gl.bindBuffer(gl.ARRAY_BUFFER, q.m.b);
        gl.uniform4f(L.m0, t[0], t[1], t[2], t[3]); gl.uniform4f(L.m1, t[4], t[5], t[6], t[7]); gl.uniform4f(L.m2, t[8], t[9], t[10], t[11]); gl.uniform4f(L.c, q.c[0], q.c[1], q.c[2], a); gl.uniform3f(L.g, q.g === undefined ? 1 : q.g, q.glow || 0, q.top === undefined ? 1e9 : q.top);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); var n = q.n === undefined ? q.m.n : Math.min(q.m.n, q.n); gl.drawArrays(gl.TRIANGLES, 0, n);
      });
    });
    gl.depthMask(true);
  }
  function loop() { // runs just after the walkthrough's own frame
    requestAnimationFrame(loop); if (window.Walk && window.Walk.hold) return;
    var q = over, best = 0; if (!q) want.forEach(function (w) { var o = w.v.o * (w.c.o === undefined ? 1 : w.c.o); if (o >= best) { best = o; q = w; } }); else best = q.v.o;
    want = []; over = null; if (!q || best < 0.01) { if (cv.style.visibility !== "hidden") cv.style.visibility = "hidden"; last = null; return; }
    last = q.c || null; cv.style.visibility = ""; cv.style.opacity = best; cv.classList.toggle("grab", !!(last && last.data.spin)); draw(q.v, q.items);
  }
  requestAnimationFrame(loop);

  // ---------- Drag to turn ----------
  cv.addEventListener("pointerdown", function (e) { if (!last || !last.data.spin) return; held = { x: e.clientX, y: e.clientY, d: last.data, s: last.data.spin.slice() }; last.data.held = true; try { cv.setPointerCapture(e.pointerId); } catch (x) { } cv.classList.add("grabbing"); });
  cv.addEventListener("pointermove", function (e) { if (held) held.d.spin = [held.s[0] + (e.clientX - held.x) * 0.5, Math.max(-28, Math.min(58, held.s[1] + (held.y - e.clientY) * 0.35))]; });
  ["pointerup", "pointercancel"].forEach(function (k) { cv.addEventListener(k, function () { held = null; cv.classList.remove("grabbing"); }); });

  window.Solid = {
    show: function (c, v, items) { want.push({ c: c, v: v, items: items }); }, between: function (v, items) { over = { v: v, items: items }; }, // between: for hand-offs, one picture for both steps
    view: view, mix: mixView, spot: spot, fit: fit, move: move, turn: turn, mul: mul, put: put, box: box, tube: tube, cone: cone, hose: hose, slab: slab, tri: tri, quad: quad, moved: moved, mesh: mesh, canvas: cv
  };
})();
