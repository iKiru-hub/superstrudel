import { Pattern as O, getTime as ce, silence as _e, createParams as We, register as te, pure as ze, freqToMidi as Ne, noteToMidi as De, isPattern as je, midiToFreq as Ve, getFrequency as Xe, logger as Ye, stringifyValues as de } from "@strudel/core";
const Z = (t = "test-canvas", e) => {
  let { contextType: n = "2d", pixelated: a = !1, pixelRatio: o = window.devicePixelRatio } = e || {}, r = document.querySelector("#" + t);
  if (!r) {
    r = document.createElement("canvas"), r.id = t, r.width = window.innerWidth * o, r.height = window.innerHeight * o, r.style = "pointer-events:none;width:100%;height:100%;position:fixed;top:0;left:0", a && (r.style.imageRendering = "pixelated"), document.body.prepend(r);
    let i;
    window.addEventListener("resize", () => {
      i && clearTimeout(i), i = setTimeout(() => {
        r.width = window.innerWidth * o, r.height = window.innerHeight * o;
      }, 200);
    });
  }
  return r.getContext(n, { willReadFrequently: !0 });
};
let D = {};
function Te(t) {
  D[t] !== void 0 && (cancelAnimationFrame(D[t]), delete D[t]);
}
function Be(t) {
  Object.keys(D).forEach((e) => (!t || e.startsWith(t)) && Te(e));
}
let R = {};
O.prototype.draw = function(t, e) {
  if (typeof window > "u")
    return this;
  let { id: n = 1, lookbehind: a = 0, lookahead: o = 0 } = e, r = Math.max(ce(), 0);
  Te(n), a = Math.abs(a), R[n] = (R[n] || []).filter((m) => !m.isInFuture(r));
  let i = this.queryArc(r, r + o).filter((m) => m.hasOnset());
  R[n] = R[n].concat(i);
  let l;
  const f = () => {
    const m = ce(), h = m + o;
    R[n] = R[n].filter((u) => u.isInNearPast(a, m));
    let d = Math.max(l || h, h - 1 / 10);
    const y = this.queryArc(d, h).filter((u) => u.hasOnset());
    R[n] = R[n].concat(y), l = h, t(R[n], m, h, this), D[n] = requestAnimationFrame(f);
  };
  return D[n] = requestAnimationFrame(f), this;
};
const rt = (t = !0, e) => {
  const n = Z();
  t && n.clearRect(0, 0, n.canvas.width, n.canvas.height), Be(e);
};
O.prototype.onPaint = function(t) {
  return this.withState((e) => (e.controls.painters || (e.controls.painters = []), e.controls.painters.push(t), e));
};
O.prototype.getPainters = function() {
  let t = [];
  return this.queryArc(0, 0, { painters: t }), t;
};
class Qe {
  constructor(e, n) {
    this.onFrame = e, this.onError = n;
  }
  start() {
    const e = this;
    let n = requestAnimationFrame(function a(o) {
      try {
        e.onFrame(o);
      } catch (r) {
        e.onError(r);
      }
      n = requestAnimationFrame(a);
    });
    e.cancel = () => {
      cancelAnimationFrame(n);
    };
  }
  stop() {
    this.cancel && this.cancel();
  }
}
class at {
  constructor(e, n) {
    this.visibleHaps = [], this.lastFrame = null, this.drawTime = n, this.painters = [], this.framer = new Qe(
      () => {
        if (!this.scheduler) {
          console.warn("Drawer: no scheduler");
          return;
        }
        const a = Math.abs(this.drawTime[0]), o = this.drawTime[1], r = this.scheduler.now() + o;
        if (this.lastFrame === null) {
          this.lastFrame = r;
          return;
        }
        const i = this.scheduler.pattern.queryArc(Math.max(this.lastFrame, r - 1 / 10), r);
        this.lastFrame = r, this.visibleHaps = (this.visibleHaps || []).filter((f) => f.whole && f.endClipped >= r - a - o).concat(i.filter((f) => f.hasOnset()));
        const l = r - o;
        e(this.visibleHaps, l, this, this.painters);
      },
      (a) => {
        console.warn("draw error", a);
      }
    );
  }
  setDrawTime(e) {
    this.drawTime = e;
  }
  invalidate(e = this.scheduler, n) {
    if (!e)
      return;
    n = n ?? e.now(), this.scheduler = e;
    let [a, o] = this.drawTime;
    const [r, i] = [Math.max(n, 0), n + o + 0.1];
    this.visibleHaps = this.visibleHaps.filter((f) => f.whole?.begin < n), this.painters = [];
    const l = e.pattern.queryArc(r, i, { painters: this.painters });
    this.visibleHaps = this.visibleHaps.concat(l);
  }
  start(e) {
    this.scheduler = e, this.invalidate(), this.framer.start();
  }
  stop() {
    this.framer && this.framer.stop();
  }
}
function ot(t) {
  return typeof window > "u" ? "#fff" : getComputedStyle(document.documentElement).getPropertyValue(t);
}
let Pe = {
  background: "#222",
  foreground: "#75baff",
  caret: "#ffcc00",
  selection: "rgba(128, 203, 196, 0.5)",
  selectionMatch: "#036dd626",
  lineHighlight: "#00000050",
  gutterBackground: "transparent",
  gutterForeground: "#8a919966"
};
function W() {
  return Pe;
}
function it(t) {
  Pe = t;
}
let ue = "#22222210";
O.prototype.animate = function({ callback: t, sync: e = !1, smear: n = 0.5 } = {}) {
  window.frame && cancelAnimationFrame(window.frame);
  const a = Z();
  let { clientWidth: o, clientHeight: r } = a.canvas;
  o *= window.devicePixelRatio, r *= window.devicePixelRatio;
  let i = n === 0 ? "99" : Number((1 - n) * 100).toFixed(0);
  i = i.length === 1 ? `0${i}` : i, ue = `#200010${i}`;
  const l = (f) => {
    let m;
    f = Math.round(f), m = this.slow(1e3).queryArc(f, f), a.fillStyle = ue, a.fillRect(0, 0, o, r), m.forEach((h) => {
      let { x: d, y, w: u, h: k, s: v, r: P, angle: c = 0, fill: M = "darkseagreen" } = h.value;
      if (u *= o, k *= r, P !== void 0 && c !== void 0) {
        const T = c * 2 * Math.PI, [b, w] = [(o - u) / 2, (r - k) / 2];
        d = b + Math.cos(T) * P * b, y = w + Math.sin(T) * P * w;
      } else
        d *= o - u, y *= r - k;
      const A = { ...h.value, x: d, y, w: u, h: k };
      a.fillStyle = M, v === "rect" ? a.fillRect(d, y, u, k) : v === "ellipse" && (a.beginPath(), a.ellipse(d + u / 2, y + k / 2, u / 2, k / 2, 0, 0, 2 * Math.PI), a.fill()), t && t(a, A, h);
    }), window.frame = requestAnimationFrame(l);
  };
  return window.frame = requestAnimationFrame(l), _e;
};
const { x: Ae, y: lt, w: st, h: ft, angle: ct, r: dt, fill: ut, smear: ht } = We("x", "y", "w", "h", "angle", "r", "fill", "smear"), gt = te("rescale", function(t, e) {
  return e.mul(Ae(t).w(t).y(t).h(t));
}), mt = te("moveXY", function(t, e, n) {
  return n.add(Ae(t).y(e));
}), bt = te("zoomIn", function(t, e) {
  const n = ze(1).sub(t).div(2);
  return e.rescale(t).move(n, n);
}), he = {
  aliceblue: "#f0f8ff",
  antiquewhite: "#faebd7",
  aqua: "#00ffff",
  aquamarine: "#7fffd4",
  azure: "#f0ffff",
  beige: "#f5f5dc",
  bisque: "#ffe4c4",
  black: "#000000",
  blanchedalmond: "#ffebcd",
  blue: "#0000ff",
  blueviolet: "#8a2be2",
  brown: "#a52a2a",
  burlywood: "#deb887",
  cadetblue: "#5f9ea0",
  chartreuse: "#7fff00",
  chocolate: "#d2691e",
  coral: "#ff7f50",
  cornflowerblue: "#6495ed",
  cornsilk: "#fff8dc",
  crimson: "#dc143c",
  cyan: "#00ffff",
  darkblue: "#00008b",
  darkcyan: "#008b8b",
  darkgoldenrod: "#b8860b",
  darkgray: "#a9a9a9",
  darkgreen: "#006400",
  darkgrey: "#a9a9a9",
  darkkhaki: "#bdb76b",
  darkmagenta: "#8b008b",
  darkolivegreen: "#556b2f",
  darkorange: "#ff8c00",
  darkorchid: "#9932cc",
  darkred: "#8b0000",
  darksalmon: "#e9967a",
  darkseagreen: "#8fbc8f",
  darkslateblue: "#483d8b",
  darkslategray: "#2f4f4f",
  darkslategrey: "#2f4f4f",
  darkturquoise: "#00ced1",
  darkviolet: "#9400d3",
  deeppink: "#ff1493",
  deepskyblue: "#00bfff",
  dimgray: "#696969",
  dimgrey: "#696969",
  dodgerblue: "#1e90ff",
  firebrick: "#b22222",
  floralwhite: "#fffaf0",
  forestgreen: "#228b22",
  fuchsia: "#ff00ff",
  gainsboro: "#dcdcdc",
  ghostwhite: "#f8f8ff",
  gold: "#ffd700",
  goldenrod: "#daa520",
  gray: "#808080",
  green: "#008000",
  greenyellow: "#adff2f",
  grey: "#808080",
  honeydew: "#f0fff0",
  hotpink: "#ff69b4",
  indianred: "#cd5c5c",
  indigo: "#4b0082",
  ivory: "#fffff0",
  khaki: "#f0e68c",
  lavender: "#e6e6fa",
  lavenderblush: "#fff0f5",
  lawngreen: "#7cfc00",
  lemonchiffon: "#fffacd",
  lightblue: "#add8e6",
  lightcoral: "#f08080",
  lightcyan: "#e0ffff",
  lightgoldenrodyellow: "#fafad2",
  lightgray: "#d3d3d3",
  lightgreen: "#90ee90",
  lightgrey: "#d3d3d3",
  lightpink: "#ffb6c1",
  lightsalmon: "#ffa07a",
  lightseagreen: "#20b2aa",
  lightskyblue: "#87cefa",
  lightslategray: "#778899",
  lightslategrey: "#778899",
  lightsteelblue: "#b0c4de",
  lightyellow: "#ffffe0",
  lime: "#00ff00",
  limegreen: "#32cd32",
  linen: "#faf0e6",
  magenta: "#ff00ff",
  maroon: "#800000",
  mediumaquamarine: "#66cdaa",
  mediumblue: "#0000cd",
  mediumorchid: "#ba55d3",
  mediumpurple: "#9370db",
  mediumseagreen: "#3cb371",
  mediumslateblue: "#7b68ee",
  mediumspringgreen: "#00fa9a",
  mediumturquoise: "#48d1cc",
  mediumvioletred: "#c71585",
  midnightblue: "#191970",
  mintcream: "#f5fffa",
  mistyrose: "#ffe4e1",
  moccasin: "#ffe4b5",
  navajowhite: "#ffdead",
  navy: "#000080",
  oldlace: "#fdf5e6",
  olive: "#808000",
  olivedrab: "#6b8e23",
  orange: "#ffa500",
  orangered: "#ff4500",
  orchid: "#da70d6",
  palegoldenrod: "#eee8aa",
  palegreen: "#98fb98",
  paleturquoise: "#afeeee",
  palevioletred: "#db7093",
  papayawhip: "#ffefd5",
  peachpuff: "#ffdab9",
  peru: "#cd853f",
  pink: "#ffc0cb",
  plum: "#dda0dd",
  powderblue: "#b0e0e6",
  purple: "#800080",
  red: "#ff0000",
  rosybrown: "#bc8f8f",
  royalblue: "#4169e1",
  saddlebrown: "#8b4513",
  salmon: "#fa8072",
  sandybrown: "#f4a460",
  seagreen: "#2e8b57",
  seashell: "#fff5ee",
  sienna: "#a0522d",
  silver: "#c0c0c0",
  skyblue: "#87ceeb",
  slateblue: "#6a5acd",
  slategray: "#708090",
  slategrey: "#708090",
  snow: "#fffafa",
  springgreen: "#00ff7f",
  steelblue: "#4682b4",
  tan: "#d2b48c",
  teal: "#008080",
  thistle: "#d8bfd8",
  tomato: "#ff6347",
  turquoise: "#40e0d0",
  violet: "#ee82ee",
  wheat: "#f5deb3",
  white: "#ffffff",
  whitesmoke: "#f5f5f5",
  yellow: "#ffff00",
  yellowgreen: "#9acd32"
};
function pt(t) {
  return t = t.toLowerCase(), t[0] === "#" ? ge(t) : he[t] !== void 0 ? ge(he[t]) : -1;
}
function ge(t) {
  return t = t.slice(1), parseInt(t, 16);
}
const Q = (t, e, n) => t * (n - e) + e, me = (t) => {
  let { value: e } = t;
  typeof t.value != "object" && (e = { value: e });
  let { note: n, n: a, freq: o, s: r } = e;
  if (o)
    return Ne(o);
  if (n = n ?? a, typeof n == "string")
    try {
      return De(n);
    } catch {
      return 0;
    }
  return typeof n == "number" ? n : r ? "_" + r : e;
};
O.prototype.pianoroll = function(t = {}) {
  let { cycles: e = 4, playhead: n = 0.5, overscan: a = 0, hideNegative: o = !1, ctx: r = Z(), id: i = 1 } = t, l = -e * n, f = e * (1 - n);
  const m = (h, d) => (!o || h.whole.begin >= 0) && h.isWithinTime(d + l, d + f);
  return this.draw(
    (h, d) => {
      ne({
        ...t,
        time: d,
        ctx: r,
        haps: h.filter((y) => m(y, d))
      });
    },
    {
      lookbehind: l - a,
      lookahead: f + a,
      id: i
    }
  ), this;
};
function yt(t) {
  return je(t) ? t.pianoroll() : (e) => e.pianoroll(t);
}
function ne({
  time: t,
  haps: e,
  cycles: n = 4,
  playhead: a = 0.5,
  flipTime: o = 0,
  flipValues: r = 0,
  hideNegative: i = !1,
  inactive: l = W().foreground,
  active: f = W().foreground,
  background: m = "transparent",
  smear: h = 0,
  playheadColor: d = W().foreground,
  minMidi: y = 10,
  maxMidi: u = 90,
  autorange: k = 0,
  timeframe: v,
  fold: P = 1,
  vertical: c = 0,
  labels: M = !1,
  fill: A = 1,
  fillActive: T = !1,
  strokeActive: b = !0,
  stroke: w,
  hideInactive: H = 0,
  colorizeInactive: E = 1,
  fontFamily: q,
  ctx: s,
  id: C
} = {}) {
  const p = s.canvas.width, F = s.canvas.height;
  let $ = -n * a, j = n * (1 - a);
  C && (e = e.filter((g) => g.hasTag(C))), v && (console.warn("timeframe is deprecated! use from/to instead"), $ = 0, j = v);
  const z = c ? F : p, L = c ? p : F;
  let _ = c ? [z, 0] : [0, z];
  const G = j - $, re = c ? [0, L] : [L, 0];
  let J = u - y + 1, N = L / J, K = [];
  o && _.reverse(), r && re.reverse();
  const { min: Fe, max: Me, values: Ce } = e.reduce(
    ({ min: g, max: S, values: V }, X) => {
      const I = me(X);
      return {
        min: I < g ? I : g,
        max: I > S ? I : S,
        values: V.includes(I) ? V : [...V, I]
      };
    },
    { min: 1 / 0, max: -1 / 0, values: [] }
  );
  k && (y = Fe, u = Me, J = u - y + 1), K = Ce.sort(
    (g, S) => typeof g == "number" && typeof S == "number" ? g - S : typeof g == "number" ? 1 : String(g).localeCompare(String(S))
  ), N = P ? L / K.length : L / J, s.fillStyle = m, s.globalAlpha = 1, h || (s.clearRect(0, 0, p, F), s.fillRect(0, 0, p, F)), e.forEach((g) => {
    const S = g.whole.begin <= t && g.endClipped > t;
    let V = w ?? (b && S), X = !S && A || S && T;
    if (H && !S)
      return;
    let I = g.value?.color;
    f = I || f, l = E && I || l, I = S ? f : l, s.fillStyle = X ? I : "transparent", s.strokeStyle = I;
    const { velocity: Se = 1, gain: Ie = 1 } = g.value || {};
    s.globalAlpha = Se * Ie;
    const Ee = (g.whole.begin - (o ? j : $)) / G, ae = Q(Ee, ..._);
    let Y = Q(g.duration / G, 0, z);
    const oe = me(g), He = P ? K.indexOf(oe) / K.length : (Number(oe) - y) / J, ie = Q(He, ...re);
    let le = 0;
    const se = Q(t / G, ..._);
    let B;
    if (c ? B = [
      ie + 1 - (r ? N : 0),
      // x
      z - se + ae + le + 1 - (o ? 0 : Y),
      // y
      N - 2,
      // width
      Y - 2
      // height
    ] : B = [
      ae - se + le + 1 - (o ? Y : 0),
      // x
      ie + 1 - (r ? 0 : N),
      // y
      Y - 2,
      // widith
      N - 2
      // height
    ], V && s.strokeRect(...B), X && s.fillRect(...B), M) {
      const Oe = g.value.note ?? g.value.s + (g.value.n ? `:${g.value.n}` : ""), { label: fe, activeLabel: Le } = g.value, Re = (S && Le || fe) ?? Oe;
      let $e = c ? Y : N * 0.75;
      s.font = `${$e}px ${q || "monospace"}`, s.fillStyle = /* isActive &&  */
      X ? "black" : I, s.textBaseline = "top", s.fillText(Re, ...B);
    }
  }), s.globalAlpha = 1;
  const U = Q(-$ / G, ..._);
  return s.strokeStyle = d, s.beginPath(), c ? (s.moveTo(0, U), s.lineTo(L, U)) : (s.moveTo(U, 0), s.lineTo(U, L)), s.stroke(), this;
}
function qe(t, e = {}) {
  let [n, a] = t;
  n = Math.abs(n);
  const o = a + n, r = o !== 0 ? n / o : 0;
  return { fold: 1, ...e, cycles: o, playhead: r };
}
const Ge = (t = {}) => (e, n, a, o) => ne({ ctx: e, time: n, haps: a, ...qe(o, t) });
O.prototype.punchcard = function(t) {
  return this.onPaint(Ge(t));
};
O.prototype.wordfall = function(t) {
  return this.punchcard({ vertical: 1, labels: 1, stroke: 0, fillActive: 1, active: "white", ...t });
};
function wt(t) {
  const { drawTime: e, ...n } = t;
  ne({ ...qe(e), ...n });
}
function Je(t, e, n, a) {
  const o = (t - 90) * Math.PI / 180;
  return [n + Math.cos(o) * e, a + Math.sin(o) * e];
}
const be = (t, e, n, a, o = 0) => Je((t + o) * 360, e * t, n, a);
function pe(t) {
  let {
    ctx: e,
    from: n = 0,
    to: a = 3,
    margin: o = 50,
    cx: r = 100,
    cy: i = 100,
    rotate: l = 0,
    thickness: f = o / 2,
    color: m = W().foreground,
    cap: h = "round",
    stretch: d = 1,
    fromOpacity: y = 1,
    toOpacity: u = 1
  } = t;
  n *= d, a *= d, l *= d, e.lineWidth = f, e.lineCap = h, e.strokeStyle = m, e.globalAlpha = y, e.beginPath();
  let [k, v] = be(n, o, r, i, l);
  e.moveTo(k, v);
  const P = 1 / 60;
  let c = n;
  for (; c <= a; ) {
    const [M, A] = be(c, o, r, i, l);
    e.globalAlpha = (c - n) / (a - n) * u, e.lineTo(M, A), c += P;
  }
  e.stroke();
}
function Ke(t) {
  let {
    stretch: e = 1,
    size: n = 80,
    thickness: a = n / 2,
    cap: o = "butt",
    // round butt squar,
    inset: r = 3,
    // start angl,
    playheadColor: i = "#ffffff",
    playheadLength: l = 0.02,
    playheadThickness: f = a,
    padding: m = 0,
    steady: h = 1,
    activeColor: d = W().foreground,
    inactiveColor: y = W().gutterForeground,
    colorizeInactive: u = 0,
    fade: k = !0,
    // logSpiral = true,
    ctx: v,
    time: P,
    haps: c,
    drawTime: M,
    id: A
  } = t;
  A && (c = c.filter((p) => p.hasTag(A)));
  const [T, b] = [v.canvas.width, v.canvas.height];
  v.clearRect(0, 0, T * 2, b * 2);
  const [w, H] = [T / 2, b / 2], E = {
    margin: n / e,
    cx: w,
    cy: H,
    stretch: e,
    cap: o,
    thickness: a
  }, q = {
    ...E,
    thickness: f,
    from: r - l,
    to: r,
    color: i
  }, [s] = M, C = h * P;
  c.forEach((p) => {
    const F = p.whole.begin <= P && p.endClipped > P, $ = p.whole.begin - P + r, j = p.endClipped - P + r - m, z = p.value?.color || d, L = u || F ? z : y, _ = k ? 1 - Math.abs((p.whole.begin - P) / s) : 1;
    pe({
      ctx: v,
      ...E,
      from: $,
      to: j,
      rotate: C,
      color: L,
      fromOpacity: _,
      toOpacity: _
    });
  }), pe({
    ctx: v,
    ...q,
    rotate: C
  });
}
O.prototype.spiral = function(t = {}) {
  return this.onPaint((e, n, a, o) => Ke({ ctx: e, time: n, haps: a, drawTime: o, ...t }));
};
const Ue = Ve(36), ye = (t, e, n, a) => {
  a = a * Math.PI * 2;
  const o = Math.sin(a) * n + t, r = Math.cos(a) * n + e;
  return [o, r];
}, we = (t, e) => 0.5 - Math.log2(t / e) % 1;
function Ze({
  haps: t,
  ctx: e,
  id: n,
  hapcircles: a = 1,
  circle: o = 0,
  edo: r = 12,
  root: i = Ue,
  thickness: l = 3,
  hapRadius: f = 6,
  mode: m = "flake",
  margin: h = 10
} = {}) {
  const d = m === "polygon", y = m === "flake", u = e.canvas.width, k = e.canvas.height;
  e.clearRect(0, 0, u, k);
  const v = W().foreground, c = Math.min(u, k) / 2 - l / 2 - f - h, M = u / 2, A = k / 2;
  if (n && (t = t.filter((b) => b.hasTag(n))), e.strokeStyle = v, e.fillStyle = v, e.globalAlpha = 1, e.lineWidth = l, o && (e.beginPath(), e.arc(M, A, c, 0, 2 * Math.PI), e.stroke()), r) {
    r = t.length >= 1 && t[0].value && t[0].value.edo ? t[0].value.edo : r, i = t.length >= 1 && t[0].value && t[0].value.root ? t[0].value.root : i;
    const b = t.length >= 1 && t[0].value && t[0].value.degreeIndexes ? t[0].value.degreeIndexes : null, w = t.length >= 1 && t[0].value && t[0].value.intLabels ? t[0].value.intLabels : null;
    e.font = "20px sans-serif";
    const H = `${r} EDO`;
    e.fillText(H, M + c - e.measureText(H).width + 15, A + c), Array.from({ length: r }, (E, q) => {
      const s = we(i * Math.pow(2, q / r), i), [C, p] = ye(M, A, c, s);
      if (e.beginPath(), b === null || b.includes(q)) {
        if (e.globalAlpha = 1, e.arc(C, p, f, 0, 2 * Math.PI), w !== null) {
          const F = b.indexOf(q);
          w[F] && (s < 0.32 && s > 0.125 ? e.fillText(w[F], C - 34, p) : s < 0.1 && s > -1.125 ? e.fillText(w[F], C - 7, p - 12) : e.fillText(w[F], C + 9, p));
        }
      } else
        e.globalAlpha = 0.15, e.arc(C, p, f, 0, 2 * Math.PI);
      e.fill();
    }), e.stroke();
  }
  let T = [];
  e.lineWidth = f, t.forEach((b) => {
    let w;
    try {
      w = Xe(b);
    } catch {
      return;
    }
    const H = we(w, i), [E, q] = ye(M, A, c, H), s = b.value.color || v;
    e.strokeStyle = s, e.fillStyle = s;
    const { velocity: C = 1, gain: p = 1 } = b.value || {}, F = C * p;
    e.globalAlpha = F, T.push([E, q, H, s, F]), e.beginPath(), a && (e.moveTo(E + f, q), e.arc(E, q, f, 0, 2 * Math.PI), e.fill()), y && (e.moveTo(M, A), e.lineTo(E, q)), e.stroke();
  }), e.strokeStyle = v, e.globalAlpha = 1, d && T.length && (T = T.sort((b, w) => b[2] - w[2]), e.beginPath(), e.moveTo(T[0][0], T[0][1]), T.forEach(([b, w, H, E, q]) => {
    e.strokeStyle = E, e.globalAlpha = q, e.lineTo(b, w);
  }), e.lineTo(T[0][0], T[0][1]), e.stroke());
}
O.prototype.pitchwheel = function(t = {}) {
  let { ctx: e = Z(), id: n = 1 } = t;
  return this.tag(n).onPaint(
    (a, o, r) => Ze({
      ...t,
      time: o,
      ctx: e,
      haps: r.filter((i) => i.isActive(o)),
      id: n
    })
  );
};
const x = {};
let ve = 0, ee = !1;
function xe() {
  const t = ve++;
  return ee || (ee = !0, queueMicrotask(() => {
    ve = 0, ee = !1;
  })), t;
}
function ke(t, e, n) {
  const a = t.wholeOrPart().begin;
  if (e === 0)
    return String(a.sam().valueOf()).padEnd(n);
  const o = 10 ** e, r = Math.round(a.valueOf() * o) / o;
  return String(r).padEnd(n + e + 1);
}
function et(t, e, n) {
  const a = document.createElement("div");
  for (a.textContent = e, t.appendChild(a); t.childElementCount > n; )
    t.removeChild(t.firstChild);
  t.follow && (t.scrollTop = t.scrollHeight);
}
O.prototype.print = function(t = {}) {
  const { el: e, id: n = 1, maxLines: a = 500, round: o = 4, padding: r = 3 } = t;
  if (!e) {
    const i = `print(line:${xe() + 1})`;
    return this.onTrigger((l) => {
      Ye(`[${i}] ${ke(l, o, r)}: ${de(l.value, !0)}`);
    }, !1);
  }
  return x[n] = /* @__PURE__ */ new WeakSet(), this.draw(
    (i) => {
      i.filter((l) => !x[n].has(l)).forEach((l) => {
        x[n].add(l), et(e, `${ke(l, o, r)}: ${de(l.value, !0)}`, a);
      });
    },
    { lookbehind: 0, lookahead: 0, id: n }
  );
};
export {
  at as Drawer,
  Qe as Framer,
  ne as __pianoroll,
  ct as angle,
  rt as cleanupDraw,
  he as colorMap,
  pt as convertColorToNumber,
  ge as convertHexToNumber,
  wt as drawPianoroll,
  ut as fill,
  ot as getComputedPropertyValue,
  Z as getDrawContext,
  qe as getDrawOptions,
  Ge as getPunchcardPainter,
  W as getTheme,
  ft as h,
  mt as moveXY,
  yt as pianoroll,
  Ze as pitchwheel,
  dt as r,
  gt as rescale,
  it as setTheme,
  ht as smear,
  st as w,
  Ae as x,
  lt as y,
  bt as zoomIn
};
