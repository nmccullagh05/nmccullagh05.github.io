// Small drawing helpers shared by the shorter walkthroughs. Load after flow.js.
(function () {
  if (!window.Walk || !Walk.u) return;
  var U = Walk.u, INK = "#12110f", FG = "#efe9df";
  function F(n) { return U.phone.matches ? Math.round(n * 1.4) : n; } // text sizes: larger on a phone
  function path(c, d, color, w, g, more) { var a = { d: d, fill: "none", stroke: color, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }; for (var k in more) a[k] = more[k]; return c.el("path", a, g); }
  function note(c, x, y, str, color, size, anchor, g) { return c.text(x, y, str, { fill: color || FG, "font-size": F(size || 16), "text-anchor": anchor || "middle", stroke: INK, "stroke-width": 5, "paint-order": "stroke", "stroke-linejoin": "round" }, g); }
  function say(n, str) { if (n.textContent !== str) n.textContent = str; }
  function line(p, shut) { return p.length ? "M" + p.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join("L") + (shut ? "Z" : "") : ""; }
  function group(c, parent, tr) { var g = c.soft(c.el("g", {}, parent), tr || "opacity .4s"); g.style.opacity = 0; return g; }
  function show(n, on) { n.style.opacity = on ? 1 : 0; }
  // Buttons and sliders over the drawing. opts: [[value, label], ...]
  function seg(label, opts, on) { return '<div class="seg" role="group" aria-label="' + label + '">' + opts.map(function (o) { return '<button type="button" data-v="' + o[0] + '" aria-pressed="' + (o[0] === on) + '">' + o[1] + "</button>"; }).join("") + "</div>"; }
  function controls(c, html, pick) {
    var b = document.createElement("div"); b.className = "controls scene-html"; b.innerHTML = html; c.stage.appendChild(b);
    b.addEventListener("click", function (e) { var n = e.target.closest("button"); if (n) { press(b, n.dataset.v); pick(n.dataset.v); } }); return b;
  }
  function press(b, v) { [].forEach.call(b.querySelectorAll("button"), function (n) { var on = String(n.dataset.v === String(v)); if (n.getAttribute("aria-pressed") !== on) n.setAttribute("aria-pressed", on); }); }
  function photo(c, href, x, y, w, h, alt, parent) { // a rounded photo, cropped to fill its frame
    var g = parent || c.room, id = "pk" + href.replace(/\W/g, "") + Math.round(x + y); c.el("rect", { x: x, y: y, width: w, height: h, rx: 12 }, c.el("clipPath", { id: id }, g));
    return c.el("image", { href: href, x: x, y: y, width: w, height: h, preserveAspectRatio: "xMidYMid slice", "clip-path": "url(#" + id + ")", role: "img", "aria-label": alt }, g);
  }
  function pixels(arr, w, h, paint) { // small pictures drawn dot by dot; paint(value) gives [r, g, b, a]
    var k = document.createElement("canvas"); k.width = w; k.height = h; var x = k.getContext("2d"), m = x.createImageData(w, h);
    for (var i = 0; i < w * h; i++) { var q = paint(arr[i]); for (var j = 0; j < 4; j++) m.data[i * 4 + j] = j === 3 && q[3] === undefined ? 255 : q[j]; } x.putImageData(m, 0, 0); return k.toDataURL();
  }
  function arrow(p, q, s) { // a straight arrow from p to q with a head of size s
    var a = Math.atan2(q[1] - p[1], q[0] - p[0]), f = function (d) { return (q[0] - s * Math.cos(a + d)).toFixed(1) + "," + (q[1] - s * Math.sin(a + d)).toFixed(1); };
    return "M" + p[0].toFixed(1) + "," + p[1].toFixed(1) + "L" + q[0].toFixed(1) + "," + q[1].toFixed(1) + "M" + f(0.5) + "L" + q[0].toFixed(1) + "," + q[1].toFixed(1) + "L" + f(-0.5);
  }
  function bend(cx, cy, r, a0, a1, s) { // a curved arrow around a center, angles in degrees, clockwise on screen
    var p = [], i, R = Math.PI / 180, a = a1 * R, d = a1 > a0 ? 1 : -1; for (i = 0; i <= 24; i++) { var t = U.mix(a0, a1, i / 24) * R; p.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
    var e = p[24], h = a + d * Math.PI / 2 - d * 0.18, f = function (k) { return [e[0] - s * Math.cos(h + k), e[1] - s * Math.sin(h + k)]; }; return line(p) + line([f(0.5), e, f(-0.5)]);
  }
  Walk.kit = {
    C: { BLUE: "#76c3ef", YELLOW: "#ecd77a", RED: "#ff7a9a", GREEN: "#62d2b0", PURPLE: "#93a3ff", PINK: "#f28bbd", DIM: "#aaa296", FG: FG, EDGE: "#3a352f", WALL: "#5a534a", INK: INK, STEEL: "#8f8a83" },
    F: F, path: path, note: note, say: say, line: line, group: group, show: show, seg: seg, controls: controls, press: press, photo: photo, pixels: pixels, arrow: arrow, bend: bend
  };
})();
