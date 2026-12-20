import b from "fraction.js";
const xt = "strudel.log";
let se = 1e3, _t, vt;
function Bt(t, e = "cyclist") {
  typeof process < "u" && process.env.NODE_ENV === "development" && console.error(t), H(`[${e}] error: ${t.message}`);
}
function H(t, e, n = {}) {
  let r = performance.now();
  _t === t && r - vt < se || (_t = t, vt = r, console.log(`%c${t}`, "background-color: black;color:white;border-radius:15px"), typeof document < "u" && typeof CustomEvent < "u" && document.dispatchEvent(
    new CustomEvent(xt, {
      detail: {
        message: t,
        type: e,
        data: n
      }
    })
  ));
}
H.key = xt;
const Dn = (t) => /^[a-gA-G][#bsf]*[0-9]*$/.test(t), ct = (t) => /^[a-gA-G][#bsf]*-?[0-9]*$/.test(t), oe = (t) => {
  if (typeof t != "string")
    return [];
  const [e, n = "", r] = t.match(/^([a-gA-G])([#bsf]*)(-?[0-9]*)$/)?.slice(1) || [];
  return e ? [e, n, r ? Number(r) : void 0] : [];
}, ie = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, ue = { "#": 1, b: -1, s: 1, f: -1 }, ce = (t) => t?.split("").reduce((e, n) => e + ue[n], 0) || 0, $ = (t, e = 3) => {
  const [n, r, s = e] = oe(t);
  if (!n)
    throw new Error('not a note: "' + t + '"');
  const o = ie[n.toLowerCase()], i = ce(r);
  return (Number(s) + 1) * 12 + o + i;
}, st = (t) => Math.pow(2, (t - 69) / 12) * 440, ae = (t) => 12 * Math.log(t / 440) / Math.LN2 + 69, Qn = (t, e) => {
  if (typeof t != "object")
    throw new Error("valueToMidi: expected object value");
  let { freq: n, note: r } = t;
  if (typeof n == "number")
    return ae(n);
  if (typeof r == "string")
    return $(r);
  if (typeof r == "number")
    return r;
  if (!e)
    throw new Error("valueToMidi: expected freq or note to be set");
  return e;
}, $n = (t, e) => (t - e) * 1e3, le = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"], Gn = (t) => {
  const e = Math.floor(t / 12) - 1;
  return le[t % 12] + e;
}, N = (t, e) => (t % e + e) % e, fe = (t) => t.reduce((e, n) => e + n) / t.length;
function pe(t, e = 0) {
  return isNaN(Number(t)) ? (H(`"${t}" is not a number, falling back to ${e}`, "warning"), e) : t;
}
const Un = (t, e) => N(Math.round(pe(t ?? 0, 0)), e), Kn = (t) => {
  let { value: e, context: n } = t, r = e;
  if (typeof r == "object" && !Array.isArray(r) && (r = r.note || r.n || r.value, r === void 0))
    throw new Error(`cannot find a playable note for ${JSON.stringify(e)}`);
  if (typeof r == "number" && n.type !== "frequency")
    r = st(t.value);
  else if (typeof r == "number" && n.type === "frequency")
    r = t.value;
  else if (typeof r != "string" || !ct(r))
    throw new Error("not a note: " + JSON.stringify(r));
  return r;
}, he = (t) => {
  let { value: e, context: n } = typeof t == "object" ? t : (
    // default: interpret value as midi note.
    { value: t, context: { type: "note" } }
  );
  if (typeof e == "object")
    return e.freq ? e.freq : de(e.note ?? e.n ?? e.value);
  if (typeof e == "number" && n.type !== "frequency")
    e = st(e);
  else if (typeof e == "string" && ct(e))
    e = st($(e));
  else if (typeof e != "number")
    throw new Error("not a note or frequency: " + e);
  return e;
}, de = (t) => he(t), Ot = (t, e) => t.slice(e).concat(t.slice(0, e)), me = (...t) => t.reduce(
  (e, n) => (...r) => e(n(...r)),
  (e) => e
), Xn = (...t) => me(...t.reverse()), G = (t) => t.filter((e) => e != null), E = (t) => [].concat(...t), D = (t) => t, Yn = (t, e) => t, Z = (t, e) => Array.from({ length: e - t + 1 }, (n, r) => r + t);
function y(t, e, n = t.length) {
  const r = function s(...o) {
    if (o.length >= n)
      return t.apply(this, o);
    {
      const i = function(...u) {
        return s.apply(this, o.concat(u));
      };
      return e && e(i, o), i;
    }
  };
  return e && e(r, []), r;
}
function Mt(t) {
  const e = Number(t);
  if (!isNaN(e))
    return e;
  if (ct(t))
    return $(t);
  throw new Error(`cannot parse as numeral: "${t}"`);
}
function Tt(t, e) {
  return (...n) => t(...n.map(e));
}
function J(t) {
  return Tt(t, Mt);
}
function ye(t) {
  const e = Number(t);
  if (!isNaN(e))
    return e;
  const n = {
    pi: Math.PI,
    w: 1,
    h: 0.5,
    q: 0.25,
    e: 0.125,
    s: 0.0625,
    t: 1 / 3,
    f: 0.2,
    x: 1 / 6
  }[t];
  if (typeof n < "u")
    return n;
  throw new Error(`cannot parse as fractional: "${t}"`);
}
const Zn = (t) => Tt(t, ye), Jt = function(t, e) {
  return [e.slice(0, t), e.slice(t)];
}, at = (t, e, n) => e.map((r, s) => t(r, n[s])), we = function(t) {
  const e = [];
  for (let n = 0; n < t.length - 1; ++n)
    e.push([t[n], t[n + 1]]);
  return e;
}, ge = (t, e, n) => Math.min(Math.max(t, e), n), be = ["Do", "Reb", "Re", "Mib", "Mi", "Fa", "Solb", "Sol", "Lab", "La", "Sib", "Si"], _e = [
  "Sa",
  "Re",
  "Ga",
  "Ma",
  "Pa",
  "Dha",
  "Ni"
], ve = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Hb", "H"], qe = [
  "Ni",
  "Pab",
  "Pa",
  "Voub",
  "Vou",
  "Ga",
  "Dib",
  "Di",
  "Keb",
  "Ke",
  "Zob",
  "Zo"
], ke = [
  "I",
  "Ro",
  "Ha",
  "Ni",
  "Ho",
  "He",
  "To"
], Se = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"], tr = (t, e = "letters") => {
  const r = (e === "solfeggio" ? be : e === "indian" ? _e : e === "german" ? ve : e === "byzantine" ? qe : e === "japanese" ? ke : Se)[t % 12], s = Math.floor(t / 12) - 1;
  return r + s;
};
function er(t) {
  var e = {};
  return t.filter(function(n) {
    return e.hasOwn(n) ? !1 : e[n] = !0;
  });
}
function nr(t) {
  return t.sort().filter(function(e, n, r) {
    return !n || e != r[n - 1];
  });
}
function Ae(t) {
  return t.sort((e, n) => e.compare(n)).filter(function(e, n, r) {
    return !n || e.ne(r[n - 1]);
  });
}
function Ce(t) {
  const e = new TextEncoder().encode(t);
  let n = "";
  const r = 32768;
  for (let s = 0; s < e.length; s += r) {
    const o = e.subarray(s, s + r);
    n += String.fromCharCode.apply(null, o);
  }
  return btoa(n);
}
function xe(t) {
  const e = new Uint8Array(
    atob(t).split("").map((r) => r.charCodeAt(0))
  );
  return new TextDecoder().decode(e);
}
function rr(t) {
  return encodeURIComponent(Ce(t));
}
function sr(t) {
  return xe(decodeURIComponent(t));
}
function Be(t, e) {
  return Array.isArray(t) ? t.map(e) : Object.fromEntries(Object.entries(t).map(([n, r], s) => [n, e(r, n, s)]));
}
function or(t, e) {
  return t / e;
}
class ir {
  constructor({
    getTargetClockTime: e = Oe,
    weight: n = 16,
    offsetDelta: r = 5e-3,
    checkAfterTime: s = 2,
    resetAfterTime: o = 8
  }) {
    this.offsetTime, this.timeAtPrevOffsetSample, this.prevOffsetTimes = [], this.getTargetClockTime = e, this.weight = n, this.offsetDelta = r, this.checkAfterTime = s, this.resetAfterTime = o, this.reset = () => {
      this.prevOffsetTimes = [], this.offsetTime = null, this.timeAtPrevOffsetSample = null;
    };
  }
  calculateOffset(e) {
    const n = this.getTargetClockTime(), r = n - this.timeAtPrevOffsetSample, s = n - e;
    if (r > this.resetAfterTime && this.reset(), this.offsetTime == null && (this.offsetTime = s), this.prevOffsetTimes.push(s), this.prevOffsetTimes.length > this.weight && this.prevOffsetTimes.shift(), this.timeAtPrevOffsetSample == null || r > this.checkAfterTime) {
      this.timeAtPrevOffsetSample = n;
      const o = fe(this.prevOffsetTimes);
      Math.abs(o - this.offsetTime) > this.offsetDelta && (this.offsetTime = o);
    }
    return this.offsetTime;
  }
  calculateTimestamp(e, n) {
    return this.calculateOffset(e) + n;
  }
}
function ur() {
  return performance.now() * 1e-3;
}
function Oe() {
  return Date.now() * 1e-3;
}
const Me = /* @__PURE__ */ new Map([
  ["control", "Control"],
  ["ctrl", "Control"],
  ["alt", "Alt"],
  ["shift", "Shift"],
  ["down", "ArrowDown"],
  ["up", "ArrowUp"],
  ["left", "ArrowLeft"],
  ["right", "ArrowRight"]
]);
let V;
function Te() {
  return V == null && (V = {}, typeof window < "u" && (window.addEventListener("keydown", (t) => {
    V[t.key] = !0;
  }), window.addEventListener("keyup", (t) => {
    V[t.key] = !1;
  }))), { ...V };
}
function Nt(t, e = !1) {
  return typeof t == "object" ? e ? JSON.stringify(t).slice(1, -1).replaceAll('"', "").replaceAll(",", " ") : JSON.stringify(t) : t;
}
b.prototype.sam = function() {
  return this.floor();
};
b.prototype.nextSam = function() {
  return this.sam().add(1);
};
b.prototype.wholeCycle = function() {
  return new g(this.sam(), this.nextSam());
};
b.prototype.cyclePos = function() {
  return this.sub(this.sam());
};
b.prototype.lt = function(t) {
  return this.compare(t) < 0;
};
b.prototype.gt = function(t) {
  return this.compare(t) > 0;
};
b.prototype.lte = function(t) {
  return this.compare(t) <= 0;
};
b.prototype.gte = function(t) {
  return this.compare(t) >= 0;
};
b.prototype.eq = function(t) {
  return this.compare(t) == 0;
};
b.prototype.ne = function(t) {
  return this.compare(t) != 0;
};
b.prototype.max = function(t) {
  return this.gt(t) ? this : t;
};
b.prototype.maximum = function(...t) {
  return t = t.map((e) => new b(e)), t.reduce((e, n) => n.max(e), this);
};
b.prototype.min = function(t) {
  return this.lt(t) ? this : t;
};
b.prototype.mulmaybe = function(t) {
  return t !== void 0 ? this.mul(t) : void 0;
};
b.prototype.divmaybe = function(t) {
  return t !== void 0 ? this.div(t) : void 0;
};
b.prototype.addmaybe = function(t) {
  return t !== void 0 ? this.add(t) : void 0;
};
b.prototype.submaybe = function(t) {
  return t !== void 0 ? this.sub(t) : void 0;
};
b.prototype.show = function() {
  return this.s * this.n + "/" + this.d;
};
b.prototype.or = function(t) {
  return this.eq(0) ? t : this;
};
const h = (t) => b(t), Je = (...t) => {
  if (t = G(t), t.length !== 0)
    return t.reduce((e, n) => e.gcd(n), h(1));
}, F = (...t) => {
  if (t = G(t), t.length === 0)
    return;
  const e = t.pop();
  return t.reduce(
    (n, r) => n === void 0 || r === void 0 ? void 0 : n.lcm(r),
    e
  );
}, Ne = (t) => t instanceof b;
h._original = b;
class g {
  constructor(e, n) {
    this.begin = h(e), this.end = h(n);
  }
  get spanCycles() {
    const e = [];
    var n = this.begin;
    const r = this.end, s = r.sam();
    if (n.equals(r))
      return [new g(n, r)];
    for (; r.gt(n); ) {
      if (n.sam().equals(s)) {
        e.push(new g(n, this.end));
        break;
      }
      const o = n.nextSam();
      e.push(new g(n, o)), n = o;
    }
    return e;
  }
  get duration() {
    return this.end.sub(this.begin);
  }
  cycleArc() {
    const e = this.begin.cyclePos(), n = e.add(this.duration);
    return new g(e, n);
  }
  withTime(e) {
    return new g(e(this.begin), e(this.end));
  }
  withEnd(e) {
    return new g(this.begin, e(this.end));
  }
  withCycle(e) {
    const n = this.begin.sam(), r = n.add(e(this.begin.sub(n))), s = n.add(e(this.end.sub(n)));
    return new g(r, s);
  }
  intersection(e) {
    const n = this.begin.max(e.begin), r = this.end.min(e.end);
    if (!n.gt(r) && !(n.equals(r) && (n.equals(this.end) && this.begin.lt(this.end) || n.equals(e.end) && e.begin.lt(e.end))))
      return new g(n, r);
  }
  intersection_e(e) {
    const n = this.intersection(e);
    if (n == null)
      throw "TimeSpans do not intersect";
    return n;
  }
  midpoint() {
    return this.begin.add(this.duration.div(h(2)));
  }
  equals(e) {
    return this.begin.equals(e.begin) && this.end.equals(e.end);
  }
  show() {
    return this.begin.show() + " → " + this.end.show();
  }
}
class w {
  /**
   * Create a hap. Create a hap. Haps and patterns are considered immutable, but you can create a new pattern with modified haps with functions like {@link Pattern#withHaps} and {@link Pattern#withValue}.
   *
   * @param {TimeSpan | undefined} whole timespan. If the event represents a continuously changing value
   * then the whole will be returned as None, in which case the given value will have been sampled from
   * the the start of the `part` timespan.
   * @param {TimeSpan} part of the timespan. May never extend outside of the `whole`.
   * @param {function(State):* | *} value active during the timespan `part`. Must be a function if `stateful` is set to `true`.
   * @param {object} [context={}] - The context is to store metadata. When two patterns are combined, their context objects are merged.
   * @param {Array<{ start: number, end: number }>} [context.locations] - list of source code locations causing the event
   * @param {string[]} [context.tags] Metadata about the Hap
   * @param {boolean} [stateful=false] - (experimental) if true the value depends on the state.
   *
   * @example
   * // Keep only haps whose full `whole` timespan is at least half a cycle long
   * s("bd, sd*2, hh*4")
   * .filterHaps((hap) => hap.whole !== undefined && hap.whole.duration >= 0.5);
   *
   * @example
   * // Keep only haps that begin within the first half of a cycle
   * note("c3 d3 e3 f3")
   * .filterHaps((hap) => hap.part.begin < 0.5);
   */
  constructor(e, n, r, s = {}, o = !1) {
    this.whole = e, this.part = n, this.value = r, this.context = s, this.stateful = o, o && console.assert(typeof this.value == "function", "Stateful values must be functions");
  }
  get duration() {
    let e;
    return typeof this.value?.duration == "number" ? e = h(this.value.duration) : e = this.whole.end.sub(this.whole.begin), typeof this.value?.clip == "number" ? e.mul(this.value.clip) : e;
  }
  get endClipped() {
    return this.whole.begin.add(this.duration);
  }
  isActive(e) {
    return this.whole.begin <= e && this.endClipped >= e;
  }
  isInPast(e) {
    return e > this.endClipped;
  }
  isInNearPast(e, n) {
    return n - e <= this.endClipped;
  }
  isInFuture(e) {
    return e < this.whole.begin;
  }
  isInNearFuture(e, n) {
    return n < this.whole.begin && n > this.whole.begin - e;
  }
  isWithinTime(e, n) {
    return this.whole.begin <= n && this.endClipped >= e;
  }
  wholeOrPart() {
    return this.whole ? this.whole : this.part;
  }
  withSpan(e) {
    const n = this.whole ? e(this.whole) : void 0;
    return new w(n, e(this.part), this.value, this.context);
  }
  withValue(e) {
    return new w(this.whole, this.part, e(this.value), this.context);
  }
  hasOnset() {
    return this.whole != null && this.whole.begin.equals(this.part.begin);
  }
  hasTag(e) {
    return this.context.tags?.includes(e);
  }
  resolveState(e) {
    if (this.stateful && this.hasOnset()) {
      console.log("stateful");
      const n = this.value, [r, s] = n(e);
      return [r, new w(this.whole, this.part, s, this.context, !1)];
    }
    return [e, this];
  }
  spanEquals(e) {
    return this.whole == null && e.whole == null || this.whole.equals(e.whole);
  }
  equals(e) {
    return this.spanEquals(e) && this.part.equals(e.part) && // TODO would == be better ??
    this.value === e.value;
  }
  show(e = !1) {
    const n = typeof this.value == "object" ? e ? JSON.stringify(this.value).slice(1, -1).replaceAll('"', "").replaceAll(",", " ") : JSON.stringify(this.value) : this.value;
    var r = "";
    if (this.whole == null)
      r = "~" + this.part.show;
    else {
      var s = this.whole.begin.equals(this.part.begin) && this.whole.end.equals(this.part.end);
      this.whole.begin.equals(this.part.begin) || (r = this.whole.begin.show() + " ⇜ "), s || (r += "("), r += this.part.show(), s || (r += ")"), this.whole.end.equals(this.part.end) || (r += " ⇝ " + this.whole.end.show());
    }
    return "[ " + r + " | " + n + " ]";
  }
  showWhole(e = !1) {
    return `${this.whole == null ? "~" : this.whole.show()}: ${Nt(this.value, e)}`;
  }
  combineContext(e) {
    const n = this;
    return { ...n.context, ...e.context, locations: (n.context.locations || []).concat(e.context.locations || []) };
  }
  setContext(e) {
    return new w(this.whole, this.part, this.value, e);
  }
  withContext(e) {
    return new w(this.whole, this.part, this.value, e(this.context));
  }
  ensureObjectValue() {
    if (typeof this.value != "object")
      throw new Error(
        `expected hap.value to be an object, but got "${this.value}". Hint: append .note() or .s() to the end`,
        "error"
      );
  }
}
class W {
  constructor(e, n = {}) {
    this.span = e, this.controls = n;
  }
  // Returns new State with different span
  setSpan(e) {
    return new W(e, this.controls);
  }
  withSpan(e) {
    return this.setSpan(e(this.span));
  }
  // Returns new State with added controls.
  setControls(e) {
    return new W(this.span, { ...this.controls, ...e });
  }
}
function ze(t, e, n) {
  if (e?.value !== void 0 && Object.keys(e).length === 1)
    return H("[warn]: Can't do arithmetic on control pattern."), t;
  const r = Object.keys(t).filter((s) => Object.keys(e).includes(s));
  return Object.assign({}, t, e, Object.fromEntries(r.map((s) => [s, n(t[s], e[s])])));
}
y((t, e) => t * e);
y((t, e) => e.map(t));
function Le(t, e = 60) {
  let n = 0, r = h(0), s = [""], o = "";
  for (; s[0].length < e; ) {
    const i = t.queryArc(n, n + 1), u = i.filter((d) => d.hasOnset()).map((d) => d.duration), c = Je(...u), l = c.inverse();
    s = s.map((d) => d + "|"), o += "|";
    for (let d = 0; d < l; d++) {
      const [m, _] = [r, r.add(c)], k = i.filter((x) => x.whole.begin.lte(m) && x.whole.end.gte(_)), v = k.length - s.length;
      v > 0 && (s = s.concat(Array(v).fill(o))), s = s.map((x, nt) => {
        const rt = k[nt];
        if (rt) {
          const re = rt.whole.begin.eq(m) ? "" + rt.value : "-";
          return x + re;
        }
        return x + ".";
      }), o += ".", r = r.add(c);
    }
    n++;
  }
  return s.join(`
`);
}
const Pe = {};
let ot, z = !0;
const cr = function(t) {
  z = !!t;
}, ar = (t) => ot = t;
class f {
  /**
   * Create a pattern. As an end user, you will most likely not create a Pattern directly.
   *
   * @param {Function} query - The function that maps a `State` to an array of `Hap`.
   * @param {number | undefined} [steps=undefined]
   * @noAutocomplete
   */
  constructor(e, n = void 0) {
    this.query = e, this._Pattern = !0, this._steps = n;
  }
  get _steps() {
    return this.__steps;
  }
  set _steps(e) {
    this.__steps = e === void 0 ? void 0 : h(e);
  }
  _processParts() {
    return this.withHap((e) => e.withContext((n) => ({ ...n, processParts: !0 })));
  }
  setSteps(e) {
    return this._steps = e, this;
  }
  withSteps(e) {
    return z ? new f(this.query, this._steps === void 0 ? void 0 : e(this._steps)) : this;
  }
  get hasSteps() {
    return this._steps !== void 0;
  }
  //////////////////////////////////////////////////////////////////////
  // Haskell-style functor, applicative and monadic operations
  /**
   * Returns a new pattern, with the function applied to the value of
   * each {@link Hap}. It has the alias `fmap`.
   * @tags functional
   * @synonyms fmap
   * @param {Function} func to to apply to the value
   * @returns {Pattern}
   * @example
   * "0 1 2".withValue(v => v + 10).log()
   */
  withValue(e) {
    const n = new f((r) => this.query(r).map((s) => s.withValue(e)));
    return n._steps = this._steps, n;
  }
  // runs func on query state
  withState(e) {
    return new f((n) => this.query(e(n)));
  }
  fmap(e) {
    return this.withValue(e);
  }
  /**
   * Assumes 'this' is a pattern of functions, and given a function to
   * resolve wholes, applies a given pattern of values to that
   * pattern of functions.
   * @tags functional
   * @param {Function} whole_func
   * @param {Function} pat_val
   * @noAutocomplete
   * @returns {Pattern}
   */
  appWhole(e, n) {
    const r = this, s = function(o) {
      const i = r.query(o), u = n.query(o), c = function(l, d) {
        const m = l.part.intersection(d.part);
        if (m != null)
          return new w(
            e(l.whole, d.whole),
            m,
            l.value(d.value),
            d.combineContext(l)
          );
      };
      return E(
        i.map((l) => G(u.map((d) => c(l, d))))
      );
    };
    return new f(s);
  }
  /**
   * When this method is called on a pattern of functions, it matches its haps
   * with those in the given pattern of values.  A new pattern is returned, with
   * each matching value applied to the corresponding function.
   *
   * In this `_appBoth` variant, where timespans of the function and value haps
   * are not the same but do intersect, the resulting hap has a timespan of the
   * intersection. This applies to both the part and the whole timespan.
   * @tags functional
   * @param {Pattern} pat_val
   * @noAutocomplete
   * @returns {Pattern}
   */
  appBoth(e) {
    const n = this, r = function(o, i) {
      if (!(o == null || i == null))
        return o.intersection_e(i);
    }, s = n.appWhole(r, e);
    return z && (s._steps = F(e._steps, n._steps)), s;
  }
  /**
   * As with `appBoth`, but the `whole` timespan is not the intersection,
   * but the timespan from the function of patterns that this method is called
   * on. In practice, this means that the pattern structure, including onsets,
   * are preserved from the pattern of functions (often referred to as the left
   * hand or inner pattern).
   * @tags functional
   * @param {Pattern} pat_val
   * @noAutocomplete
   * @returns {Pattern}
   */
  appLeft(e) {
    const n = this, r = function(o) {
      const i = [];
      for (const u of n.query(o)) {
        const c = e.query(o.setSpan(u.wholeOrPart()));
        for (const l of c) {
          const d = u.whole, m = u.part.intersection(l.part);
          if (m) {
            const _ = u.value(l.value), k = l.combineContext(u), v = new w(d, m, _, k);
            i.push(v);
          }
        }
      }
      return i;
    }, s = new f(r);
    return s._steps = this._steps, s;
  }
  /**
   * As with `appLeft`, but `whole` timespans are instead taken from the
   * pattern of values, i.e. structure is preserved from the right hand/outer
   * pattern.
   * @tags functional
   * @param {Pattern} pat_val
   * @noAutocomplete
   * @returns {Pattern}
   */
  appRight(e) {
    const n = this, r = function(o) {
      const i = [];
      for (const u of e.query(o)) {
        const c = n.query(o.setSpan(u.wholeOrPart()));
        for (const l of c) {
          const d = u.whole, m = l.part.intersection(u.part);
          if (m) {
            const _ = l.value(u.value), k = u.combineContext(l), v = new w(d, m, _, k);
            i.push(v);
          }
        }
      }
      return i;
    }, s = new f(r);
    return s._steps = e._steps, s;
  }
  bindWhole(e, n) {
    const r = this, s = function(o) {
      const i = function(c, l) {
        return new w(
          e(c.whole, l.whole),
          l.part,
          l.value,
          Object.assign({}, c.context, l.context, {
            locations: (c.context.locations || []).concat(l.context.locations || [])
          })
        );
      }, u = function(c) {
        return n(c.value).query(o.setSpan(c.part)).map((l) => i(c, l));
      };
      return E(r.query(o).map((c) => u(c)));
    };
    return new f(s);
  }
  bind(e) {
    const n = function(r, s) {
      if (!(r == null || s == null))
        return r.intersection_e(s);
    };
    return this.bindWhole(n, e);
  }
  join() {
    return this.bind(D);
  }
  outerBind(e) {
    return this.bindWhole((n) => n, e).setSteps(this._steps);
  }
  outerJoin() {
    return this.outerBind(D);
  }
  innerBind(e) {
    return this.bindWhole((n, r) => r, e);
  }
  innerJoin() {
    return this.innerBind(D);
  }
  // Flatterns patterns of patterns, by retriggering/resetting inner patterns at onsets of outer pattern haps
  resetJoin(e = !1) {
    const n = this;
    return new f((r) => n.discreteOnly().query(r).map((s) => s.value.late(e ? s.whole.begin : s.whole.begin.cyclePos()).query(r).map(
      (o) => new w(
        // Supports continuous haps in the inner pattern
        o.whole ? o.whole.intersection(s.whole) : void 0,
        o.part.intersection(s.part),
        o.value
      ).setContext(s.combineContext(o))
    ).filter((o) => o.part)).flat());
  }
  restartJoin() {
    return this.resetJoin(!0);
  }
  // Like the other joins above, joins a pattern of patterns of values, into a flatter
  // pattern of values. In this case it takes whole cycles of the inner pattern to fit each event
  // in the outer pattern.
  squeezeJoin() {
    const e = this;
    function n(r) {
      const s = e.discreteOnly().query(r);
      function o(u) {
        const l = u.value._focusSpan(u.wholeOrPart()).query(r.setSpan(u.part));
        function d(m, _) {
          let k;
          if (_.whole && m.whole && (k = _.whole.intersection(m.whole), !k))
            return;
          const v = _.part.intersection(m.part);
          if (!v)
            return;
          const x = _.combineContext(m);
          return new w(k, v, _.value, x);
        }
        return l.map((m) => d(u, m));
      }
      return E(s.map(o)).filter((u) => u);
    }
    return new f(n);
  }
  squeezeBind(e) {
    return this.fmap(e).squeezeJoin();
  }
  polyJoin = function() {
    const e = this;
    return e.fmap((n) => n.extend(e._steps.div(n._steps))).outerJoin();
  };
  polyBind(e) {
    return this.fmap(e).polyJoin();
  }
  //////////////////////////////////////////////////////////////////////
  // Utility methods mainly for internal use
  /**
   * Query {@link Hap}s inside the given time span.
   *
   * @tags internals
   * @param {Fraction | number} begin from time
   * @param {Fraction | number} end to time
   * @param {object} [controls]
   * @returns {Hap[]}
   * @example
   * const pattern = sequence('a', ['b', 'c'])
   * const haps = pattern.queryArc(0, 1)
   * console.log(haps)
   * silence
   * @noAutocomplete
   */
  queryArc(e, n, r = {}) {
    if (r.propagateExceptions)
      return this.query(new W(new g(e, n), r));
    try {
      return this.query(new W(new g(e, n), r));
    } catch (s) {
      return Bt(s, "query"), [];
    }
  }
  /**
   * Returns a new pattern, with queries split at cycle boundaries. This makes
   * some calculations easier to express, as all haps are then constrained to
   * happen within a cycle.
   * @tags internals
   * @returns {Pattern}
   * @noAutocomplete
   */
  splitQueries() {
    const e = this, n = (r) => E(r.span.spanCycles.map((s) => e.query(r.setSpan(s))));
    return new f(n);
  }
  /**
   * Returns a new pattern, where the given function is applied to the query
   * timespan before passing it to the original pattern.
   * @tags internals
   * @param {function(TimeSpan):TimeSpan} func the function to apply
   * @returns {Pattern}
   * @noAutocomplete
   */
  withQuerySpan(e) {
    return new f((n) => this.query(n.withSpan(e)));
  }
  withQuerySpanMaybe(e) {
    const n = this;
    return new f((r) => {
      const s = r.withSpan(e);
      return s.span ? n.query(s) : [];
    });
  }
  /**
   * As with `withQuerySpan`, but the function is applied to both the
   * begin and end time of the query timespan.
   * @tags internals
   * @param {Function} func the function to apply
   * @returns {Pattern}
   * @noAutocomplete
   */
  withQueryTime(e) {
    return new f((n) => this.query(n.withSpan((r) => r.withTime(e))));
  }
  /**
   * Similar to {@link Pattern#withQuerySpan}, but the function is applied to the timespans
   * of all {@link Hap}s returned by pattern queries (both `part` timespans, and where
   * present, `whole` timespans).
   * @tags internals
   * @param {function(TimeSpan):TimeSpan} func
   * @returns {Pattern}
   * @noAutocomplete
   */
  withHapSpan(e) {
    return new f((n) => this.query(n).map((r) => r.withSpan(e)));
  }
  /**
   * As with {@link Pattern#withHapSpan}, but the function is applied to both the
   * begin and end time of the {@link Hap} timespans.
   * @tags internals
   * @param {function(TimeSpan):TimeSpan} func the function to apply
   * @returns {Pattern}
   * @noAutocomplete
   */
  withHapTime(e) {
    return this.withHapSpan((n) => n.withTime(e));
  }
  /**
   * Returns a new pattern with the given function applied to the list of {@link Hap}s returned by every query.
   *
   * As an end user, you will most likely not need to use this; look at {@link Pattern#withContext}, {@link Pattern#withHapSpan}, etc. instead.
   * @tags internals
   * @param {Function} func
   * @returns {Pattern}
   * @noAutocomplete
   * @example
   * note("[a b, c d] a b c d").s("gm_piano").withHaps(x=>{
   *   if (x.length > 1) {
   *     x = x.map(hap => hap.withValue(val => {
   *       return {
   *         n: 1,
   *         // select gm_piano:1 sample
   *         ...val
   *       }
   *     }));
   *   }
   *   return x
   * })
   */
  withHaps(e) {
    const n = new f((r) => e(this.query(r), r));
    return n._steps = this._steps, n;
  }
  /**
   * As with {@link Pattern#withHaps}, but applies the function to every {@link Hap}, rather than every list of haps.
   *
   * As an end user, you will most likely not need to use this; look at {@link Pattern#withContext}, {@link Pattern#withHapSpan}, etc. instead.
   * @tags internals
   * @param {Function} func
   * @returns {Pattern}
   * @noAutocomplete
   * @example
   * note("c a f e").withHap(x=>{
   *   if (x.value.note == 'c') {
   *     x.value.s = 'gm_piano'
   *   }
   *   else {
   *     x.value.s = 'gm_piano'
   *     x.value.n = 2
   *   }
   *   return x
   * })
   */
  withHap(e) {
    return this.withHaps((n) => n.map(e));
  }
  /**
   * Returns a new pattern with the context field set to every {@link Hap} set to the given value.
   * @tags internals
   * @param {*} context
   * @returns {Pattern}
   * @noAutocomplete
   */
  setContext(e) {
    return this.withHap((n) => n.setContext(e));
  }
  /**
   * Returns a new pattern with the given function applied to the context field of every {@link Hap}.
   * @tags internals
   * @param {Function} func
   * @returns {Pattern}
   * @noAutocomplete
   */
  withContext(e) {
    const n = this.withHap((r) => r.setContext(e(r.context)));
    return this.__pure !== void 0 && (n.__pure = this.__pure, n.__pure_loc = this.__pure_loc), n;
  }
  /**
   * Returns a new pattern with the `context` field of every {@link Hap} set to an empty object.
   * @tags internals
   * @returns {Pattern}
   * @noAutocomplete
   */
  stripContext() {
    return this.withHap((e) => e.setContext({}));
  }
  /**
   * Returns a new pattern with the given location information added to the
   * context of every {@link Hap}.
   * @tags internals
   * @param {number} start start offset
   * @param {number} end end offset
   * @returns {Pattern}
   * @noAutocomplete
   */
  withLoc(e, n) {
    const r = {
      start: e,
      end: n
    }, s = this.withContext((o) => {
      const i = (o.locations || []).concat([r]);
      return { ...o, locations: i };
    });
    return this.__pure && (s.__pure = this.__pure, s.__pure_loc = r), s;
  }
  /**
   * Returns a new Pattern, which only returns {@link Hap}s that meet the given test.
   * @tags internals
   * @param {function(Hap):boolean} hap_test - a function which returns false for {@link Hap}s to be removed from the pattern
   * @returns {Pattern}
   * @example
   * s("bd*8").velocity(rand).filterHaps((h) => (h.whole.begin % 1) < h.value.velocity)
   */
  filterHaps(e) {
    return new f((n) => this.query(n).filter(e));
  }
  /**
   * As with {@link Pattern#filterHaps}, but the function is applied to values
   * inside haps.
   * @tags internals
   * @param {Function} value_test
   * @returns {Pattern}
   * @example
   * const drums = s("bd sd bd sd")
   * kick: drums.filterValues((v) => v.s === 'bd').duck(2)
   * snare: drums.filterValues((v) => v.s === 'sd')
   * bass: s("saw!4").note("G#1").lpf(80).lpenv(4).orbit(2)
   */
  filterValues(e) {
    return new f((n) => this.query(n).filter((r) => e(r.value))).setSteps(this._steps);
  }
  /**
   * Returns a new pattern, with haps containing undefined values removed from
   * query results.
   * @tags internals
   * @returns {Pattern}
   * @noAutocomplete
   */
  removeUndefineds() {
    return this.filterValues((e) => e != null);
  }
  /**
   * Returns a new pattern, with all {@link Hap}s without onsets filtered out.
   *
   * A hap with an onset is one with a `whole` timespan that begins at the same time
   * as its `part` timespan.
   * @tags internals
   * @returns {Pattern}
   * @noAutocomplete
   */
  onsetsOnly() {
    return this.filterHaps((e) => e.hasOnset());
  }
  /**
   * Returns a new pattern, with 'continuous' {@link Hap}s (those without 'whole'
   * timespans) removed from query results.
   * @tags internals
   * @returns {Pattern}
   * @noAutocomplete
   */
  discreteOnly() {
    return this.filterHaps((e) => e.whole);
  }
  /**
   * Combines adjacent {@link Hap}s with the same value and whole.  Only
   * intended for use in tests.
   * @tags internals
   * @noAutocomplete
   * @returns {Pattern}
   */
  defragmentHaps() {
    return this.discreteOnly().withHaps((n) => {
      const r = [];
      for (var s = 0; s < n.length; ++s) {
        for (var o = !0, i = n[s]; o; ) {
          const l = JSON.stringify(n[s].value);
          for (var u = !1, c = s + 1; c < n.length; c++) {
            const d = n[c];
            if (i.whole.equals(d.whole)) {
              if (i.part.begin.eq(d.part.end)) {
                if (l === JSON.stringify(d.value)) {
                  i = new w(i.whole, new g(d.part.begin, i.part.end), i.value), n.splice(c, 1), u = !0;
                  break;
                }
              } else if (d.part.begin.eq(i.part.end) && l == JSON.stringify(d.value)) {
                i = new w(i.whole, new g(i.part.begin, d.part.end), i.value), n.splice(c, 1), u = !0;
                break;
              }
            }
          }
          o = u;
        }
        r.push(i);
      }
      return r;
    });
  }
  /**
   * Queries the pattern for the first cycle, returning {@link Hap}s. Mainly of use when
   * debugging a pattern.
   * @tags internals
   * @param {boolean} with_context - set to true, otherwise the context field
   * will be stripped from the resulting haps.
   * @returns {Hap[]}
   * @noAutocomplete
   */
  firstCycle(e = !1) {
    var n = this;
    return e || (n = n.stripContext()), n.query(new W(new g(h(0), h(1))));
  }
  /**
   * Accessor for a list of values returned by querying the first cycle.
   * @tags internals
   * @noAutocomplete
   * @returns {number[]}
   */
  get firstCycleValues() {
    return this.firstCycle().map((e) => e.value);
  }
  /**
   * More human-readable version of the `firstCycleValues` accessor.
   * @tags internals
   * @noAutocomplete
   * @returns {string[]}
   */
  get showFirstCycle() {
    return this.firstCycle().map(
      (e) => `${e.value}: ${e.whole.begin.toFraction()} - ${e.whole.end.toFraction()}`
    );
  }
  /**
   * Returns a new pattern, which returns {@link Hap}s sorted in temporal order. Mainly
   * of use when comparing two patterns for equality, in tests.
   * @tags internals
   * @returns {Pattern}
   * @noAutocomplete
   */
  sortHapsByPart() {
    return this.withHaps(
      (e) => e.sort(
        (n, r) => n.part.begin.sub(r.part.begin).or(n.part.end.sub(r.part.end)).or(n.whole.begin.sub(r.whole.begin).or(n.whole.end.sub(r.whole.end)))
      )
    );
  }
  /**
   * Creates a new pattern with all values parsed as numerals.
   * @returns {Pattern}
   * @tags internals
   */
  asNumber() {
    return this.fmap(Mt);
  }
  //////////////////////////////////////////////////////////////////////
  // Operators - see 'make composers' later..
  _opIn(e, n) {
    return this.fmap(n).appLeft(p(e));
  }
  _opOut(e, n) {
    return this.fmap(n).appRight(p(e));
  }
  _opMix(e, n) {
    return this.fmap(n).appBoth(p(e));
  }
  _opSqueeze(e, n) {
    const r = p(e);
    return this.fmap((s) => r.fmap((o) => n(s)(o))).squeezeJoin();
  }
  _opSqueezeOut(e, n) {
    const r = this;
    return p(e).fmap((o) => r.fmap((i) => n(i)(o))).squeezeJoin();
  }
  _opReset(e, n) {
    return p(e).fmap((s) => this.fmap((o) => n(o)(s))).resetJoin();
  }
  _opRestart(e, n) {
    return p(e).fmap((s) => this.fmap((o) => n(o)(s))).restartJoin();
  }
  _opPoly(e, n) {
    const r = p(e);
    return this.fmap((s) => r.fmap((o) => n(o)(s))).polyJoin();
  }
  //////////////////////////////////////////////////////////////////////
  // End-user methods.
  // Those beginning with an underscore (_) are 'patternified',
  // i.e. versions are created without the underscore, that are
  // magically transformed to accept patterns for all their arguments.
  //////////////////////////////////////////////////////////////////////
  // Methods without corresponding toplevel functions
  /**
   * Layers the result of the given function(s). Like `superimpose`, but without the original pattern:
   * @param {...any} funcs
   * @name layer
   * @tags combiners
   * @memberof Pattern.prototype
   * @returns {Pattern}
   * @example
   * "<0 2 4 6 ~ 4 ~ 2 0!3 ~!5>*8"
   *   .layer(x=>x.add("0,2"))
   *   .scale('C minor').note()
   */
  layer(...e) {
    return A(...e.map((n) => n(this)));
  }
  /**
   * Superimposes the result of the given function(s) on top of the original pattern:
   * @param {...any} funcs
   * @name superimpose
   * @tags combiners
   * @memberof Pattern.prototype
   * @returns {Pattern}
   * @example
   * "<0 2 4 6 ~ 4 ~ 2 0!3 ~!5>*8"
   *   .superimpose(x=>x.add(2))
   *   .scale('C minor').note()
   */
  superimpose(...e) {
    return this.stack(...e.map((n) => n(this)));
  }
  //////////////////////////////////////////////////////////////////////
  // Multi-pattern functions
  stack(...e) {
    return A(this, ...e);
  }
  stackLeft(...e) {
    return Lt(this, ...e);
  }
  stackRight(...e) {
    return Pt(this, ...e);
  }
  stackCenter(...e) {
    return Et(this, ...e);
  }
  stackCentre(...e) {
    return Rt(this, ...e);
  }
  stackRepeat(...e) {
    return Ie(this, ...e);
  }
  sequence(...e) {
    return P(this, ...e);
  }
  seq(...e) {
    return P(this, ...e);
  }
  cat(...e) {
    return Y(this, ...e);
  }
  fastcat(...e) {
    return O(this, ...e);
  }
  slowcat(...e) {
    return j(this, ...e);
  }
  //////////////////////////////////////////////////////////////////////
  // Context methods - ones that deal with metadata
  /**
   * Attaches a function that is called for each hap onset.
   * @param {Function} onSchedule
   * @param {boolean} [dominant]
   * @name onSchedule
   * @memberof Pattern.prototype
   * @returns {Pattern}
   * @example
   * s("bd sd").onSchedule((hap, time, cps) => {
   *   console.log('hap scheduled', time, cps);
   * })
   */
  onSchedule(e, n = !0) {
    return this.withHap(
      (r) => r.setContext({
        ...r.context,
        onSchedule: (s, o, i) => {
          r.context.onSchedule?.(s, o, i), e(s, o, i);
        },
        // if dominantSchedule is set to true, the default output (webaudio) will be disabled
        // when using multiple triggers, you cannot flip this flag to false again!
        // example: x.csound('CooLSynth').log() as well as x.log().csound('CooLSynth') should work the same
        dominantSchedule: r.context.dominantSchedule || n
      })
    );
  }
  /**
   * Writes the content of the current event to the console (visible in the side menu).
   * @param {Function} [func]
   * @param {Function} [getData]
   * @tags visualization
   * @name log
   * @memberof Pattern.prototype
   * @returns {Pattern}
   * @example
   * s("bd sd").log()
   */
  log(e = (r) => `[hap] ${r.showWhole(!0)}`, n = (r) => ({ hap: r })) {
    return this.onSchedule((...r) => {
      H(e(...r), void 0, n(...r));
    }, !1);
  }
  /**
   * A simplified version of `log` which writes all "values" (various configurable parameters)
   * within the event to the console (visible in the side menu).
   * @param {Function} func
   * @tags visualization
   * @name logValues
   * @memberof Pattern.prototype
   * @returns {Pattern}
   * @example
   * s("bd sd").gain("0.25 0.5 1").n("2 1 0").logValues()
   */
  logValues(e = (n) => `[hap] ${Nt(n, !0)}`) {
    return this.log((n) => e(n.value));
  }
  //////////////////////////////////////////////////////////////////////
  // Visualisation
  drawLine() {
    return console.log(Le(this)), this;
  }
  //////////////////////////////////////////////////////////////////////
  // methods relating to breaking patterns into subcycles
  // Breaks a pattern into a pattern of patterns, according to the structure of the given binary pattern.
  unjoin(e, n = D) {
    return e.withHap(
      (r) => r.withValue((s) => s ? n(this.ribbon(r.whole.begin, r.whole.duration)) : this)
    );
  }
  /**
   * Breaks a pattern into pieces according to the structure of a given pattern.
   * True values in the given pattern cause the corresponding subcycle of the
   * source pattern to be looped, and for an (optional) given function to be
   * applied. False values result in the corresponding part of the source pattern
   * to be played unchanged.
   * @param {Pattern} pieces
   * @param {Pattern} func
   * @tags temporal
   * @name into
   * @memberof Pattern.prototype
   * @returns {Pattern}
   * @example
   * sound("bd sd ht lt").into("1 0", hurry(2))
   */
  into(e, n) {
    return this.unjoin(e, n).innerJoin();
  }
}
function Ee(t, e) {
  let n = [];
  return e.forEach((r) => {
    const s = n.findIndex(([o]) => t(r, o));
    s === -1 ? n.push([r]) : n[s].push(r);
  }), n;
}
const Re = (t, e) => t.spanEquals(e);
f.prototype.collect = function() {
  return this.withHaps(
    (t) => Ee(Re, t).map((e) => new w(e[0].whole, e[0].part, e, {}))
  );
};
const lr = a("arpWith", (t, e) => e.collect().fmap((n) => p(t(n))).innerJoin().withHap((n) => new w(n.whole, n.part, n.value.value, n.combineContext(n.value)))), fr = a(
  "arp",
  (t, e) => e.arpWith((n) => p(t).fmap((r) => n[N(r, n.length)])),
  !1
);
function X(t) {
  return !Array.isArray(t) && typeof t == "object" && !Ne(t);
}
function We(t, e, n) {
  return X(t) || X(e) ? (X(t) || (t = { value: t }), X(e) || (e = { value: e }), ze(t, e, n)) : n(t, e);
}
const He = {
  /**
   * When called on a pattern `a`, with a input pattern `b` (`a.set(b)`),
   * combines `a` and `b` such that anything defined in `b`
   * and anything defined in `a` that is *not* defined in `b`
   * will be in the resulting pattern.
   *
   * The structure is maintained from `a`,
   * because the default pattern alignment is `in`,
   * see the section on `Pattern Alignment`
   * in the technical manual in the docs
   *
   * This is the inverse of `keep`
   *
   * See examples below
   * @name set
   * @param {Pattern} a
   * @param {Pattern} b
   * @returns {Pattern}
   * @memberof Pattern.prototype
   * @tags internals, combiners
   * @example
   * // because input pattern has `s` set,
   * // it overrides the "sine" declared earlier
   * note("c a f e").s("sine").set(s("triangle"))
   */
  set: [(t, e) => e],
  /**
   * When called on a pattern `a`, with a input pattern `b` (`a.keep(b)`),
   * combines `a` and `b` such that anything defined in `a`,
   * and anything defined in `b` that is *not* defined in `a`
   * will be in the resulting pattern
   *
   * The structure is maintained from `a`,
   * because the default pattern alignment is `in`,
   * see the section on `Pattern Alignment`
   * in the technical manual in the docs
   *
   * This is the inverse of `set`
   *
   * See examples below
   * @name keep
   * @param {Pattern} a
   * @memberof Pattern.prototype
   * @returns {Pattern}
   * @tags internals, combiners
   * @example
   * // notes, already defined, will stay "c a f e",
   * // while "s", not defined, will be set to "piano"
   * note("c a f e").keep(note("e f a c").s("piano"))
   */
  keep: [(t) => t],
  keepif: [(t, e) => e ? t : void 0],
  // numerical functions
  /**
   *
   * Assumes a pattern of numbers. Adds the given number to each item in the pattern.
   * @name add
   * @memberof Pattern.prototype
   * @tags math
   * @example
   * // Here, the triad 0, 2, 4 is shifted by different amounts
   * n("0 2 4".add("<0 3 4 0>")).scale("C:major")
   * // Without add, the equivalent would be:
   * // n("<[0 2 4] [3 5 7] [4 6 8] [0 2 4]>").scale("C:major")
   * @example
   * // You can also use add with notes:
   * note("c3 e3 g3".add("<0 5 7 0>"))
   * // Behind the scenes, the notes are converted to midi numbers:
   * // note("48 52 55".add("<0 5 7 0>"))
   */
  add: [J((t, e) => t + e)],
  // support string concatenation
  /**
   *
   * Like add, but the given numbers are subtracted.
   * @name sub
   * @memberof Pattern.prototype
   * @tags math
   * @example
   * n("0 2 4".sub("<0 1 2 3>")).scale("C4:minor")
   * // See add for more information.
   */
  sub: [J((t, e) => t - e)],
  /**
   *
   * Multiplies each number by the given factor.
   * @name mul
   * @memberof Pattern.prototype
   * @tags math
   * @example
   * "<1 1.5 [1.66, <2 2.33>]>*4".mul(150).freq()
   */
  mul: [J((t, e) => t * e)],
  /**
   *
   * Divides each number by the given factor.
   * @name div
   * @memberof Pattern.prototype
   * @tags math
   */
  div: [J((t, e) => t / e)],
  /**
   *
   * Divides each number by the given factor and returns the remainder
   * @name mod
   * @memberof Pattern.prototype
   * @tags math
   */
  mod: [J(N)],
  /**
   *
   * Raises each number to the power of the given factor
   * @name pow
   * @memberof Pattern.prototype
   * @tags math
   */
  pow: [J(Math.pow)],
  /**
   *
   * Performs a bitwise `and` on each number and the given factor
   * @name band
   * @memberof Pattern.prototype
   * @tags math
   */
  band: [J((t, e) => t & e)],
  /**
   *
   * Performs a bitwise `or` on each number and the given factor
   * @name bor
   * @memberof Pattern.prototype
   * @tags math
   */
  bor: [J((t, e) => t | e)],
  /**
   *
   * Performs a bitwise `xor` on each number and the given factor
   * @name bxor
   * @memberof Pattern.prototype
   * @tags math
   */
  bxor: [J((t, e) => t ^ e)],
  /**
   *
   * Performs a bitwise `left shift` on each number by the given factor
   * @name blshift
   * @memberof Pattern.prototype
   * @tags math
   */
  blshift: [J((t, e) => t << e)],
  /**
   *
   * Performs a bitwise `right shift` on each number by the given factor
   * @name brshift
   * @memberof Pattern.prototype
   * @tags math
   */
  brshift: [J((t, e) => t >> e)],
  // TODO - force numerical comparison if both look like numbers?
  /**
   * performs a < b
   * @name lt
   * @memberof Pattern.prototype
   * @tags math
   * @param {any} a
   * @param {any} b
   * @returns {Pattern} with boolean value(s)
   */
  lt: [(t, e) => t < e],
  /**
   * performs a > b
   * @name gt
   * @memberof Pattern.prototype
   * @tags math
   * @param {any} a
   * @param {any} b
   * @returns {Pattern} with boolean value(s)
   */
  gt: [(t, e) => t > e],
  /**
   * performs a <= b
   * @name lte
   * @memberof Pattern.prototype
   * @tags math
   * @param {any} a
   * @param {any} b
   * @returns {Pattern} with boolean value(s)
   */
  lte: [(t, e) => t <= e],
  /**
   * performs a >= b
   * @name gte
   * @memberof Pattern.prototype
   * @tags math
   * @param {any} a
   * @param {any} b
   * @returns {Pattern} with boolean value(s)
   */
  gte: [(t, e) => t >= e],
  /**
   * performs a == b
   * @name eq
   * @memberof Pattern.prototype
   * @tags math
   * @param {any} a
   * @param {any} b
   * @returns {Pattern} with boolean value(s)
   */
  eq: [(t, e) => t == e],
  /**
   * performs a === b (strictly equal)
   * @name eqt
   * @memberof Pattern.prototype
   * @tags math
   * @param {any} a
   * @param {any} b
   * @returns {Pattern} with boolean value(s)
   */
  eqt: [(t, e) => t === e],
  /**
   * performs a != b
   * @name ne
   * @memberof Pattern.prototype
   * @tags math
   * @param {any} a
   * @param {any} b
   * @returns {Pattern} with boolean value(s)
   */
  ne: [(t, e) => t != e],
  /**
   * performs a !== b (strictly not equal)
   * @name net
   * @memberof Pattern.prototype
   * @tags math
   * @param {any} a
   * @param {any} b
   * @returns {Pattern} with boolean value(s)
   */
  net: [(t, e) => t !== e],
  /**
   * performs a && b
   * @name and
   * @memberof Pattern.prototype
   * @tags math
   * @param {any} a
   * @param {any} b
   * @returns {Pattern} with boolean value(s)
   */
  and: [(t, e) => t && e],
  /**
   * performs a || b
   * @name or
   * @memberof Pattern.prototype
   * @tags math
   * @param {any} a
   * @param {any} b
   * @returns {Pattern} with boolean value(s)
   */
  or: [(t, e) => t || e],
  //  bitwise ops
  func: [(t, e) => e(t)]
}, zt = () => {
  for (const [t, [e, n]] of Object.entries(He))
    f.prototype["_" + t] = function(r) {
      return this.fmap((s) => e(s, r));
    }, Object.defineProperty(f.prototype, t, {
      // Set to configurable so we can update if the default alignment changes
      configurable: !0,
      // a getter that returns a function, so 'pat' can be
      // accessed by closures that are methods of that function..
      get: function() {
        const r = this, s = (...o) => r[t][it](...o);
        for (const o of lt)
          s[o.toLowerCase()] = function(...i) {
            var u = r;
            i = P(i), n && (u = n(u), i = n(i));
            var c;
            return t === "keepif" ? (c = u["_op" + o](i, (l) => (d) => e(l, d)), c = c.removeUndefineds()) : c = u["_op" + o](i, (l) => (d) => We(l, d, e)), c;
          };
        return s.squeezein = s.squeeze, s;
      }
    });
};
let it = "in";
const lt = ["In", "Out", "Mix", "Squeeze", "SqueezeOut", "Reset", "Restart", "Poly"], Fe = lt.map((t) => t.toLowerCase());
(function() {
  zt();
  for (const t of lt)
    f.prototype[t.toLowerCase()] = function(...e) {
      return this.set[t.toLowerCase()](e);
    };
  f.prototype.struct = function(...t) {
    return this.keepif.out(...t);
  }, f.prototype.structAll = function(...t) {
    return this.keep.out(...t);
  }, f.prototype.mask = function(...t) {
    return this.keepif.in(...t);
  }, f.prototype.maskAll = function(...t) {
    return this.keep.in(...t);
  }, f.prototype.reset = function(...t) {
    return this.keepif.reset(...t);
  }, f.prototype.resetAll = function(...t) {
    return this.keep.reset(...t);
  }, f.prototype.restart = function(...t) {
    return this.keepif.restart(...t);
  }, f.prototype.restartAll = function(...t) {
    return this.keep.restart(...t);
  };
})();
const pr = (t) => {
  t = t?.toLowerCase(), it !== t && Fe.includes(t) && (it = t, zt());
}, hr = A, dr = A, mr = mt, U = (t) => new f(() => [], t), q = U(1), M = U(0);
function S(t) {
  function e(r) {
    return r.span.spanCycles.map((s) => new w(h(s.begin).wholeCycle(), s, t));
  }
  const n = new f(e, 1);
  return n.__pure = t, n;
}
function ft(t) {
  return t instanceof f || t?._Pattern;
}
function p(t) {
  return ft(t) ? t : ot && typeof t == "string" ? ot(t) : S(t);
}
function je(t) {
  let e = S([]);
  for (const n of t)
    e = e.bind((r) => n.fmap((s) => r.concat([s])));
  return e;
}
function A(...t) {
  t = t.map((r) => Array.isArray(r) ? P(...r) : p(r));
  const e = (r) => E(
    t.map((s) => {
      if (r.controls.propagateExceptions)
        return s.query(r);
      try {
        return s.query(r);
      } catch (o) {
        return Bt(o), [];
      }
    })
  ), n = new f(e);
  return z && (n._steps = F(...t.map((r) => r._steps))), n;
}
function pt(t, e) {
  if (e = e.map((o) => Array.isArray(o) ? P(...o) : p(o)), e.length === 0)
    return q;
  if (e.length === 1)
    return e[0];
  const [n, ...r] = e.map((o) => o._steps), s = z ? n.maximum(...r) : void 0;
  return A(...t(s, e));
}
function Lt(...t) {
  return pt(
    (e, n) => n.map((r) => r._steps.eq(e) ? r : B(r, U(e.sub(r._steps)))),
    t
  );
}
function Pt(...t) {
  return pt(
    (e, n) => n.map((r) => r._steps.eq(e) ? r : B(U(e.sub(r._steps)), r)),
    t
  );
}
function Et(...t) {
  return pt(
    (e, n) => n.map((r) => {
      if (r._steps.eq(e))
        return r;
      const s = U(e.sub(r._steps).div(2));
      return B(s, r, s);
    }),
    t
  );
}
function Rt(...t) {
  return Et(...t);
}
function Ie(...t) {
  return Ve(p("repeat"), ...t);
}
function Ve(t, ...e) {
  const [n, ...r] = e.map((i) => i._steps), s = n.maximum(...r), o = {
    centre: Rt,
    left: Lt,
    right: Pt,
    expand: A,
    repeat: (...i) => mt(...i).steps(s)
  };
  return t.inhabit(o).fmap((i) => i(...e)).innerJoin().setSteps(s);
}
function j(...t) {
  if (t = t.map((r) => Array.isArray(r) ? O(...r) : p(r)), t.length) {
    if (t.length == 1)
      return t[0];
  } else return q;
  const e = function(r) {
    const s = r.span, o = N(s.begin.sam(), t.length), i = t[o], u = s.begin.floor().sub(s.begin.div(t.length).floor());
    return i.withHapTime((c) => c.add(u)).query(r.setSpan(s.withTime((c) => c.sub(u))));
  }, n = z ? F(...t.map((r) => r._steps)) : void 0;
  return new f(e).splitQueries().setSteps(n);
}
function Wt(...t) {
  if (!t.length)
    return q;
  t = t.map(p);
  const e = function(n) {
    const r = N(Math.floor(n.span.begin), t.length);
    return t[r].query(n);
  };
  return new f(e).splitQueries();
}
function Y(...t) {
  return j(...t);
}
function yr(...t) {
  const e = t.reduce((n, [r]) => n + r, 0);
  return t = t.map(([n, r]) => [n, r.fast(n)]), B(...t).slow(e);
}
function wr(...t) {
  let e = h(0);
  for (let n of t)
    n.length == 2 && n.unshift(e), e = n[1];
  return A(
    ...t.map(
      ([n, r, s]) => S(p(s)).compress(h(n).div(e), h(r).div(e))
    )
  ).slow(e).innerJoin();
}
function O(...t) {
  let e = j(...t);
  return t.length > 1 && (e = e._fast(t.length), e._steps = t.length), t.length == 1 && t[0].__steps_source && (t._steps = t[0]._steps), e;
}
function P(...t) {
  return O(...t);
}
function qt(...t) {
  return O(...t);
}
function ut(t) {
  return Array.isArray(t) ? t.length == 0 ? [q, 0] : t.length == 1 ? ut(t[0]) : [O(...t.map((e) => ut(e)[0])), t.length] : [p(t), 1];
}
const gr = y((t, e) => p(e).mask(t)), br = y((t, e) => p(e).struct(t)), _r = y((t, e) => p(e).superimpose(...t)), vr = y((t, e) => p(e).withValue(t)), qr = y((t, e) => p(e).bind(t)), kr = y((t, e) => p(e).innerBind(t)), Sr = y((t, e) => p(e).outerBind(t)), Ar = y((t, e) => p(e).squeezeBind(t)), Cr = y((t, e) => p(e).stepBind(t)), xr = y((t, e) => p(e).polyBind(t)), Br = y((t, e) => p(e).set(t)), Or = y((t, e) => p(e).keep(t)), Mr = y((t, e) => p(e).keepif(t)), Tr = y((t, e) => p(e).add(t)), Jr = y((t, e) => p(e).sub(t)), Nr = y((t, e) => p(e).mul(t)), zr = y((t, e) => p(e).div(t)), Lr = y((t, e) => p(e).mod(t)), Pr = y((t, e) => p(e).pow(t)), Er = y((t, e) => p(e).band(t)), Rr = y((t, e) => p(e).bor(t)), Wr = y((t, e) => p(e).bxor(t)), Hr = y((t, e) => p(e).blshift(t)), Fr = y((t, e) => p(e).brshift(t)), jr = y((t, e) => p(e).lt(t)), Ir = y((t, e) => p(e).gt(t)), Vr = y((t, e) => p(e).lte(t)), Dr = y((t, e) => p(e).gte(t)), Qr = y((t, e) => p(e).eq(t)), $r = y((t, e) => p(e).eqt(t)), Gr = y((t, e) => p(e).ne(t)), Ur = y((t, e) => p(e).net(t)), Kr = y((t, e) => p(e).and(t)), Xr = y((t, e) => p(e).or(t)), Yr = y((t, e) => p(e).func(t));
function a(t, e, n = !0, r = !1, s = (o) => o.innerJoin()) {
  if (ft(t))
    throw new Error(
      `Name argument for register is a pattern, try using single quotes ('name') instead of double quotes ("name")`
    );
  if (Array.isArray(t)) {
    const c = {};
    for (const l of t)
      c[l] = a(l, e, n, r, s);
    return c;
  }
  const o = e.length;
  var i;
  n ? i = function(...c) {
    c = c.map(p);
    const l = c[c.length - 1];
    let d;
    if (o === 1)
      d = e(l);
    else {
      const m = c.slice(0, -1);
      if (m.every((_) => _.__pure != null)) {
        const _ = m.map((v) => v.__pure), k = m.filter((v) => v.__pure_loc).map((v) => v.__pure_loc);
        d = e(..._, l), d = d.withContext((v) => {
          const x = (v.locations || []).concat(k);
          return { ...v, locations: x };
        });
      } else {
        const [_, ...k] = m;
        let v = (...x) => e(...x, l);
        v = y(v, null, o - 1), d = s(k.reduce((x, nt) => x.appLeft(nt), _.fmap(v)));
      }
    }
    return r && (d._steps = l._steps), d;
  } : i = function(...c) {
    c = c.map(p);
    const l = e(...c);
    return r && (l._steps = c[c.length - 1]._steps), l;
  }, f.prototype[t] = function(...c) {
    if (o === 2 && c.length !== 1)
      c = [P(...c)];
    else if (o !== c.length + 1)
      throw new Error(`.${t}() expects ${o - 1} inputs but got ${c.length}.`);
    return c = c.map(p), i(...c, this);
  }, o > 1 && (f.prototype["_" + t] = function(...c) {
    const l = e(...c, this);
    return r && l.setSteps(this._steps), l;
  });
  const u = y(i, null, o);
  return Pe[t] = u, u;
}
function I(t, e, n = !0, r = !1, s = (o) => o.stepJoin()) {
  return a(t, e, n, r, s);
}
const Zr = a("round", function(t) {
  return t.asNumber().fmap((e) => Math.round(e));
}), ts = a("floor", function(t) {
  return t.asNumber().fmap((e) => Math.floor(e));
}), es = a("log2", (t) => t.asNumber().fmap((e) => Math.log2(e))), ns = a("ceil", function(t) {
  return t.asNumber().fmap((e) => Math.ceil(e));
}), rs = a("toBipolar", function(t) {
  return t.fmap((e) => e * 2 - 1);
}), ss = a("fromBipolar", function(t) {
  return t.fmap((e) => (e + 1) / 2);
}), os = a("range", function(t, e, n) {
  return n.mul(e - t).add(t);
}), is = a("rangex", function(t, e, n) {
  return n._range(Math.log(t), Math.log(e)).fmap(Math.exp);
}), us = a("range2", function(t, e, n) {
  return n.fromBipolar()._range(t, e);
}), cs = a(
  "ratio",
  (t) => t.fmap((e) => Array.isArray(e) ? e.slice(1).reduce((n, r) => n / r, e[0]) : e)
), as = a("compress", function(t, e, n) {
  return t = h(t), e = h(e), t.gt(e) || t.gt(1) || e.gt(1) || t.lt(0) || e.lt(0) ? q : n._fastGap(h(1).div(e.sub(t)))._late(t);
}), { compressSpan: ls, compressspan: fs } = a(["compressSpan", "compressspan"], function(t, e) {
  return e._compress(t.begin, t.end);
}), { fastGap: ps, fastgap: hs } = a(["fastGap", "fastgap"], function(t, e) {
  const n = function(s) {
    const o = s.begin.sam(), i = s.begin.sub(o).mul(t).min(1), u = s.end.sub(o).mul(t).min(1);
    if (!(i >= 1))
      return new g(o.add(i), o.add(u));
  }, r = function(s) {
    const o = s.part.begin, i = s.part.end, u = o.sam(), c = o.sub(u).div(t).min(1), l = i.sub(u).div(t).min(1), d = new g(u.add(c), u.add(l)), m = s.whole ? new g(
      d.begin.sub(o.sub(s.whole.begin).div(t)),
      d.end.add(s.whole.end.sub(i).div(t))
    ) : void 0;
    return new w(m, d, s.value, s.context);
  };
  return e.withQuerySpanMaybe(n).withHap(r).splitQueries();
}), ds = a("focus", function(t, e, n) {
  return t = h(t), e = h(e), n._early(t.sam())._fast(h(1).div(e.sub(t)))._late(t);
}), { focusSpan: ms, focusspan: ys } = a(["focusSpan", "focusspan"], function(t, e) {
  return e._focus(t.begin, t.end);
}), ws = a("ply", function(t, e) {
  const n = e.fmap((r) => S(r)._fast(t)).squeezeJoin();
  return z && (n._steps = h(t).mulmaybe(e._steps)), n;
}), gs = a(
  "fast",
  function(t, e) {
    return t === 0 ? q : (t = h(t), e.withQueryTime((r) => r.mul(t)).withHapTime((r) => r.div(t)).setSteps(e._steps));
  },
  !0,
  !0
), { slow: bs, sparsity: _s } = a(["slow", "sparsity"], function(t, e) {
  return t === 0 ? q : e._fast(h(1).div(t));
}), vs = a("inside", function(t, e, n) {
  return e(n._slow(t))._fast(t);
}), qs = a("outside", function(t, e, n) {
  return e(n._fast(t))._slow(t);
}), ks = a("lastOf", function(t, e, n) {
  const r = Array(t - 1).fill(n);
  return r.push(e(n)), Wt(...r);
}), { firstOf: Ss, every: As } = a(["firstOf", "every"], function(t, e, n) {
  const r = Array(t - 1).fill(n);
  return r.unshift(e(n)), Wt(...r);
}), Cs = a("apply", function(t, e) {
  return t(e);
}), xs = a("cpm", function(t, e) {
  return e._fast(t / 60 / 1);
}), Bs = a(
  "early",
  function(t, e) {
    return t = h(t), e.withQueryTime((n) => n.add(t)).withHapTime((n) => n.sub(t));
  },
  !0,
  !0
), De = a(
  "late",
  function(t, e) {
    return t = h(t), e._early(h(0).sub(t));
  },
  !0,
  !0
), Os = a("zoom", function(t, e, n) {
  if (e = h(e), t = h(t), t.gte(e))
    return M;
  const r = e.sub(t), s = z ? n._steps?.mulmaybe(r) : void 0;
  return n.withQuerySpan((o) => o.withCycle((i) => i.mul(r).add(t))).withHapSpan((o) => o.withCycle((i) => i.sub(t).div(r))).splitQueries().setSteps(s);
}), { zoomArc: Ms, zoomarc: Ts } = a(["zoomArc", "zoomarc"], function(t, e) {
  return e.zoom(t.begin, t.end);
}), Js = a(
  "bite",
  (t, e, n) => e.fmap((r) => (s) => {
    const o = h(r).div(s).mod(1), i = o.add(h(1).div(s));
    return n.zoom(o, i);
  }).appLeft(t).squeezeJoin(),
  !1
), { isobite: Ns, cyclestruct: zs, cycleStruct: Ls } = a(
  ["isobite", "cyclestruct", "cycleStruct"],
  (t, e) => {
    const n = new f((s) => {
      const o = t.withQuerySpan((u) => u.begin.wholeCycle()).query(s).filter((u) => u.value != 0).sort((u, c) => u.whole.begin - c.whole.begin).map((u, c) => u.withValue((l) => c)), i = [];
      for (const u of o) {
        const c = s.span.intersection(u.part);
        c && i.push(new w(u.whole, c, u.value, u.context));
      }
      return i;
    }).splitQueries(), r = new f((s) => {
      const o = t.withQuerySpan((i) => i.begin.wholeCycle()).query(s).filter((i) => i.value != 0).length;
      return [new w(s.span.begin.wholeCycle(), s.span, o, {})];
    }).splitQueries();
    return e.fast(r).bite(r, n);
  },
  !1
), Ps = a(
  "linger",
  function(t, e) {
    return t == 0 ? q : t < 0 ? e._zoom(t.add(1), 1)._slow(t) : e._zoom(0, t)._slow(t);
  },
  !0,
  !0
), { segment: Es, seg: Rs } = a(["segment", "seg"], function(t, e) {
  return e.struct(S(!0)._fast(t)).setSteps(t);
}), Ws = a(
  "swingBy",
  (t, e, n) => n.inside(e, De(A(qt(0, q), qt(q, t / 2).late(t / 2))))
), Hs = a("swing", (t, e) => e.swingBy(1 / 3, t)), { invert: Fs, inv: js } = a(
  ["invert", "inv"],
  function(t) {
    return t.fmap((e) => !e);
  },
  !0,
  !0
), Is = a("when", function(t, e, n) {
  return t ? e(n) : n;
}), Vs = a("off", function(t, e, n) {
  return A(n, e(n.late(t)));
}), Ds = a("brak", function(t) {
  return t.when(j(!1, !0), (e) => O(e, q)._late(0.25));
}), Qe = a(
  "rev",
  function(t) {
    const e = function(n) {
      const r = n.span, s = r.begin.sam(), o = r.begin.nextSam(), i = function(c) {
        const l = c.withTime((m) => s.add(o.sub(m))), d = l.begin;
        return l.begin = l.end, l.end = d, l;
      };
      return t.query(n.setSpan(i(r))).map((c) => c.withSpan(i));
    };
    return new f(e).splitQueries();
  },
  !1,
  !0
), Qs = a("revv", function(t) {
  const e = (n) => new g(h(0).sub(n.end), h(0).sub(n.begin));
  return t.withQuerySpan(e).withHapSpan(e);
}), $s = a("pressBy", function(t, e) {
  return e.fmap((n) => S(n).compress(t, 1)).squeezeJoin();
}), Gs = a("press", function(t) {
  return t._pressBy(0.5);
});
f.prototype.hush = function() {
  return q;
};
const Us = a(
  "palindrome",
  function(t) {
    return t.lastOf(2, Qe);
  },
  !0,
  !0
), { echoWith: Ks, echowith: Xs, stutWith: Ys, stutwith: Zs } = a(
  ["echoWith", "echowith", "stutWith", "stutwith"],
  function(t, e, n, r) {
    return A(...Z(0, t - 1).map((s) => n(r.late(h(e).mul(s)), s)));
  }
), $e = a("applyN", function(t, e, n) {
  let r = n;
  for (let s = 0; s < t; s++)
    r = e(r);
  return r;
}), to = a(["plyWith", "plywith"], function(t, e, n) {
  const r = n.fmap((s) => Y(...Z(0, t - 1).map((o) => $e(o, e, s)))._fast(t)).squeezeJoin();
  return z && (r._steps = h(t).mulmaybe(n._steps)), r;
}), eo = a(["plyForEach", "plyforeach"], function(t, e, n) {
  const r = n.fmap((s) => Y(Y(S(s), ...Z(1, t - 1).map((o) => e(S(s), o))))._fast(t)).squeezeJoin();
  return z && (r._steps = h(t).mulmaybe(n._steps)), r;
}), ht = function(t, e, n = !1) {
  return t = h(t), j(
    ...Z(0, t.sub(1)).map(
      (r) => n ? e.late(h(r).div(t)) : e.early(h(r).div(t))
    )
  );
}, no = a(
  "iter",
  function(t, e) {
    return ht(t, e, !1);
  },
  !0,
  !0
), { iterBack: ro, iterback: so } = a(
  ["iterBack", "iterback"],
  function(t, e) {
    return ht(t, e, !0);
  },
  !0,
  !0
), { repeatCycles: oo } = a(
  "repeatCycles",
  function(t, e) {
    return new f(function(n) {
      const r = n.span.begin.sam(), s = r.div(t).sam(), o = r.sub(s);
      return n = n.withSpan((i) => i.withTime((u) => u.sub(o))), e.query(n).map((i) => i.withSpan((u) => u.withTime((c) => c.add(o))));
    }).splitQueries();
  },
  !0,
  !0
), dt = function(t, e, n, r = !1, s = !1) {
  const o = Array(t - 1).fill(!1);
  o.unshift(!0);
  const i = ht(t, P(...o), !r);
  return s || (n = n.repeatCycles(t)), n.when(i, e);
}, { chunk: io, slowchunk: uo, slowChunk: co } = a(
  ["chunk", "slowchunk", "slowChunk"],
  function(t, e, n) {
    return dt(t, e, n, !1, !1);
  },
  !0,
  !0
), { chunkBack: ao, chunkback: lo } = a(
  ["chunkBack", "chunkback"],
  function(t, e, n) {
    return dt(t, e, n, !0);
  },
  !0,
  !0
), { fastchunk: fo, fastChunk: po } = a(
  ["fastchunk", "fastChunk"],
  function(t, e, n) {
    return dt(t, e, n, !1, !0);
  },
  !0,
  !0
), { chunkinto: ho, chunkInto: mo } = a(["chunkinto", "chunkInto"], function(t, e, n) {
  return n.into(O(!0, ...Array(t - 1).fill(!1))._iterback(t), e);
}), { chunkbackinto: yo, chunkBackInto: wo } = a(["chunkbackinto", "chunkBackInto"], function(t, e, n) {
  return n.into(
    O(!0, ...Array(t - 1).fill(!1))._iter(t)._early(1),
    e
  );
}), go = a(
  "bypass",
  function(t, e) {
    return t = !!parseInt(t), t ? q : e;
  },
  !0,
  !0
), { ribbon: bo, rib: _o } = a(
  ["ribbon", "rib"],
  (t, e, n) => n.early(t).restart(S(1).slow(e))
);
f.prototype.tag = function(t) {
  return this.withContext((e) => ({ ...e, tags: (e.tags || []).concat([t]) }));
};
const vo = a("filter", (t, e) => e.withHaps((n) => n.filter(t))), qo = a("filterWhen", (t, e) => e.filter((n) => t(n.whole.begin))), ko = a(
  "within",
  (t, e, n, r) => A(
    n(r.filterWhen((s) => s.cyclePos() >= t && s.cyclePos() <= e)),
    r.filterWhen((s) => s.cyclePos() < t || s.cyclePos() > e)
  )
);
f.prototype.stepJoin = function() {
  const t = this, e = B(...kt(St(t.queryArc(0, 1))))._steps, n = function(r) {
    const o = t.early(r.span.begin.sam()).query(r.setSpan(new g(h(0), h(1))));
    return B(...kt(St(o))).query(r);
  };
  return new f(n, e);
};
f.prototype.stepBind = function(t) {
  return this.fmap(t).stepJoin();
};
function kt(t) {
  const e = t.filter((o, i) => i.hasSteps).reduce((o, i) => o.add(i), h(0)), n = G(t.map((o, i) => i._steps)).reduce(
    (o, i) => o.add(i),
    h(0)
  ), r = e.eq(0) ? void 0 : n.div(e);
  function s(o, i) {
    return i._steps === void 0 ? [o.mulmaybe(r), i] : [i._steps, i];
  }
  return t.map((o) => s(...o));
}
function St(t) {
  const e = E(t.map((s) => [s.part.begin, s.part.end])), n = Ae([h(0), h(1), ...e]);
  return we(n).map((s) => [
    s[1].sub(s[0]),
    A(...Ge(new g(...s), t).map((o) => o.value.withHap((i) => i.setContext(i.combineContext(o)))))
  ]);
}
function Ge(t, e) {
  return G(e.map((n) => Ue(t, n)));
}
function Ue(t, e) {
  const n = t.intersection(e.part);
  if (n != null)
    return new w(e.whole, n, e.value, e.context);
}
const Ke = a("pace", function(t, e) {
  return e._steps === void 0 ? e : e._steps.eq(h(0)) ? M : e._fast(h(t).div(e._steps)).setSteps(t);
});
function Xe(t, ...e) {
  const n = e.map((s) => ut(s));
  if (n.length == 0)
    return q;
  t == 0 && (t = n[0][1]);
  const r = [];
  for (const s of n)
    s[1] != 0 && (t == s[1] ? r.push(s[0]) : r.push(s[0]._fast(h(t).div(h(s[1])))));
  return A(...r);
}
function mt(...t) {
  if (Array.isArray(t[0]))
    return Xe(0, ...t);
  if (t = t.filter((r) => r.hasSteps), t.length == 0)
    return q;
  const e = F(...t.map((r) => r._steps));
  if (e.eq(h(0)))
    return M;
  const n = A(...t.map((r) => r.pace(e)));
  return n._steps = e, n;
}
function B(...t) {
  if (t.length === 0)
    return M;
  const e = (i) => Array.isArray(i) ? i : [i._steps ?? 1, i];
  if (t = t.map(e), t.find((i) => i[0] === void 0)) {
    const i = t.map((c) => c[0]).filter((c) => c !== void 0);
    if (i.length === 0)
      return O(...t.map((c) => c[1]));
    if (i.length === t.length)
      return M;
    const u = i.reduce((c, l) => c.add(l), h(0)).div(i.length);
    for (let c of t)
      c[0] === void 0 && (c[0] = u);
  }
  if (t.length == 1)
    return p(t[0][1]).withSteps((u) => t[0][0]);
  const n = t.map((i) => i[0]).reduce((i, u) => i.add(u), h(0));
  let r = h(0);
  const s = [];
  for (const [i, u] of t) {
    if (h(i).eq(0))
      continue;
    const c = r.add(i);
    s.push(p(u)._compress(r.div(n), c.div(n))), r = c;
  }
  const o = A(...s);
  return o._steps = n, o;
}
function Ye(...t) {
  t = t.map((s) => Array.isArray(s) ? s.map(p) : [p(s)]);
  const e = F(...t.map((s) => h(s.length)));
  let n = [];
  for (let s = 0; s < e; ++s)
    n.push(...t.map((o) => o.length == 0 ? q : o[s % o.length]));
  n = n.filter((s) => s.hasSteps && s._steps > 0);
  const r = n.reduce((s, o) => s.add(o._steps), h(0));
  return n = B(...n), n._steps = r, n;
}
const Ze = I("take", function(t, e) {
  if (!e.hasSteps || e._steps.lte(0) || (t = h(t), t.eq(0)))
    return M;
  const n = t < 0;
  n && (t = t.abs());
  const r = t.div(e._steps);
  return r.lte(0) ? M : r.gte(1) ? e : n ? e.zoom(h(1).sub(r), 1) : e.zoom(0, r);
}), tn = I("drop", function(t, e) {
  return e.hasSteps ? (t = h(t), t.lt(0) ? e.take(e._steps.add(t)) : e.take(h(0).sub(e._steps.sub(t)))) : M;
}), en = I("extend", function(t, e) {
  return e.fast(t).expand(t);
}), So = I("replicate", function(t, e) {
  return e.repeatCycles(t).fast(t).expand(t);
}), nn = I("expand", function(t, e) {
  return e.withSteps((n) => n.mul(h(t)));
}), rn = I("contract", function(t, e) {
  return e.withSteps((n) => n.div(h(t)));
});
f.prototype.shrinklist = function(t) {
  const e = this;
  if (!e.hasSteps)
    return [e];
  let [n, r] = Array.isArray(t) ? t : [t, e._steps];
  if (n = h(n), r === 0 || n === 0)
    return [e];
  const s = n > 0, o = [];
  if (s) {
    const i = h(1).div(e._steps).mul(n);
    for (let u = 0; u < r; ++u) {
      const c = i.mul(u);
      if (c.gt(1))
        break;
      o.push([c, 1]);
    }
  } else {
    n = h(0).sub(n);
    const i = h(1).div(e._steps).mul(n);
    for (let u = 0; u < r; ++u) {
      const c = h(1).sub(i.mul(u));
      if (c.lt(0))
        break;
      o.push([h(0), c]);
    }
  }
  return o.map((i) => e.zoom(...i));
};
const sn = (t, e) => e.shrinklist(t);
f.prototype.growlist = function(t) {
  return this.shrinklist(t).reverse();
};
const Ao = (t, e) => e.growlist(t), on = a(
  "shrink",
  function(t, e) {
    if (!e.hasSteps)
      return M;
    const n = e.shrinklist(t), r = B(...n);
    return r._steps = n.reduce((s, o) => s.add(o._steps), h(0)), r;
  },
  !0,
  !1,
  (t) => t.stepJoin()
), Co = a(
  "grow",
  function(t, e) {
    if (!e.hasSteps)
      return M;
    const n = e.shrinklist(h(0).sub(t));
    n.reverse();
    const r = B(...n);
    return r._steps = n.reduce((s, o) => s.add(o._steps), h(0)), r;
  },
  !0,
  !1,
  (t) => t.stepJoin()
), un = function(t, ...e) {
  return t.tour(...e);
};
f.prototype.tour = function(...t) {
  return B(
    ...[].concat(
      ...t.map((e, n) => [...t.slice(0, t.length - n), this, ...t.slice(t.length - n)]),
      this,
      ...t
    )
  );
};
const cn = function(...t) {
  t = t.filter((r) => r.hasSteps);
  const e = j(...t.map((r) => r._slow(r._steps))), n = F(...t.map((r) => r._steps));
  return e._fast(n).setSteps(n);
}, xo = B, an = B, Bo = B, Oo = Ye, Mo = mt;
f.prototype.s_polymeter = f.prototype.polymeter;
const To = on;
f.prototype.s_taper = f.prototype.shrink;
const Jo = sn;
f.prototype.s_taperlist = f.prototype.shrinklist;
const No = Ze;
f.prototype.s_add = f.prototype.take;
const zo = tn;
f.prototype.s_sub = f.prototype.drop;
const Lo = nn;
f.prototype.s_expand = f.prototype.expand;
const Po = en;
f.prototype.s_extend = f.prototype.extend;
const Eo = rn;
f.prototype.s_contract = f.prototype.contract;
const Ro = un;
f.prototype.s_tour = f.prototype.tour;
const Wo = cn;
f.prototype.s_zip = f.prototype.zip;
const Ho = Ke;
f.prototype.steps = f.prototype.pace;
const Fo = (t) => S(1).withValue(() => p(t())).innerJoin(), ln = (t) => (e, n, r) => {
  e = h(e).mod(n), n = h(n);
  const s = e.div(n), o = e.add(1).div(n);
  return t(r.fmap((i) => S(i)._compress(s, o)));
}, { beat: jo } = a(
  ["beat"],
  ln((t) => t.innerJoin())
), Ht = (t, e, n) => {
  n = h(n);
  const r = h(1).div(t.length), s = (u) => {
    const c = [];
    for (const [l, d] of u.entries())
      d && c.push([h(l).div(u.length), d]);
    return c;
  }, o = at(
    ([u, c], [l, d]) => {
      const m = n.mul(l - u).add(u), _ = m.add(r);
      return new g(m, _);
    },
    s(t),
    s(e)
  );
  function i(u) {
    const c = u.span.begin.sam(), l = u.span.cycleArc(), d = [];
    for (const m of o) {
      const _ = m.intersection(l);
      _ !== void 0 && d.push(
        new w(
          m.withTime((k) => k.add(c)),
          _.withTime((k) => k.add(c)),
          !0
        )
      );
    }
    return d;
  }
  return new f(i).splitQueries();
}, Io = (t, e, n) => (t = p(t), e = p(e), n = p(n), t.innerBind((r) => e.innerBind((s) => n.innerBind((o) => Ht(r, s, o))))), Ft = (t) => {
  let n = S(y((...r) => r, null, t.length));
  for (const r of t) n = n.appBoth(p(r));
  return n;
}, tt = (t) => Array.isArray(t) ? Ft(t) : p(t);
f.prototype.partials = function(t) {
  return this.withValue((e) => (n) => ({ ...e, partials: n })).appLeft(tt(t));
};
const Vo = (t) => tt(t).as("partials");
f.prototype.phases = function(t) {
  return this.withValue((e) => (n) => ({ ...e, phases: n })).appLeft(tt(t));
};
const Do = (t) => tt(t).as("phases");
f.prototype.FX = function(...t) {
  return t = t.map(p), this.withValue((e) => (n) => {
    const r = e.FX ?? [];
    return { ...e, FX: r.concat(n) };
  }).appLeft(Ft(t));
};
const fn = (t) => {
  let n = S(y((...r) => r, null, t.length));
  for (const r of t) n = n.appLeft(r);
  return n;
};
f.prototype.worklet = function(t, ...e) {
  return e = e.map(p), this.outerBind((n) => fn(e).withValue((r) => {
    const s = n.workletInputs ?? [];
    return { ...n, workletSrc: t, workletInputs: s.concat(r) };
  }));
};
const Qo = (...t) => S({}).worklet(...t), $o = (t, e = 10, n = 0) => (Array.isArray(t) && (t = P(t)), t = p(t), e = p(e), n = p(n), n.withValue((r) => e.withValue((s) => t.withValue((o) => {
  let i = [], u = o;
  for (; u > 0; )
    i.unshift(u % s), u = Math.floor(u / s);
  return r && i.length > r && (i = i.slice(-1 * r)), P(i);
}).squeezeJoin()).squeezeJoin()).squeezeJoin()), pn = function(t, e) {
  const [n, r] = t, [s, o] = e, [i, u] = Jt(r, s);
  return [
    [r, n - r],
    [at((c, l) => c.concat(l), i, o), u]
  ];
}, hn = function(t, e) {
  const [n, r] = t, [s, o] = e, [i, u] = Jt(n, o);
  return [
    [n, r - n],
    [at((l, d) => l.concat(d), s, i), u]
  ];
}, jt = function(t, e) {
  const [n, r] = t;
  return Math.min(n, r) <= 1 ? [t, e] : jt(...n > r ? pn(t, e) : hn(t, e));
}, It = function(t, e) {
  const n = t < 0, r = Math.abs(t), s = e - r, o = Array(r).fill([1]), i = Array(s).fill([0]), u = jt([r, s], [o, i]), c = E(u[1][0]).concat(E(u[1][1]));
  return n ? c.map((l) => 1 - l) : c;
}, Vt = function(t, e, n) {
  const r = It(t, e);
  return n ? Ot(r, -n) : r;
}, dn = function(t, e, n, r) {
  var s = Vt(t, e, 0);
  const o = s.indexOf(1);
  s = Ot(s, o), e = Math.abs(e);
  const i = s.join("").split("1").slice(1).map((u) => [u.length + 1, !0]);
  return r.struct(an(...i).late(h(n + o).div(e)));
}, K = function(t, e, n, r) {
  if (e === 0 || t === 0)
    return q;
  const s = Math.ceil(Math.abs(t) / Math.abs(e)), o = s * e;
  return o < 0 ? dn(t, -o, n, r.fast(s)).slow(s) : r.fast(s).struct(Vt(t, o, n)).slow(s);
}, Go = a("euclid", function(t, e, n) {
  return K(t, e, 0, n);
}), Uo = a("bjork", function(t, e) {
  Array.isArray(t) || (t = [t]);
  const [n, r = n, s = 0] = t;
  return K(n, r, s, e);
}), { euclidrot: Ko, euclidRot: Xo } = a(["euclidrot", "euclidRot"], function(t, e, n, r) {
  return K(t, e, n, r);
}), Yo = a(["euclidLegato"], function(t, e, n) {
  return K(t, -e, 0, n);
}), Zo = a(["euclidLegatoRot"], function(t, e, n, r) {
  return K(t, -e, n, r);
}), { euclidish: ti, eish: ei } = a(["euclidish", "eish"], function(t, e, n, r) {
  const s = Ht(It(t, e), new Array(t).fill(1), n);
  return r.struct(s).setSteps(e);
});
let Q = {};
const ni = function() {
  mn();
}, mn = function() {
  Q = {};
}, ri = a(
  "timeline",
  function(t, e) {
    t = p(t);
    const n = function(r) {
      const s = !!r.controls.cyclist, o = t.query(r), i = [];
      for (const u of o) {
        const c = u.value;
        let l;
        if (c === 0)
          l = 0;
        else if (c in Q)
          l = Q[c];
        else {
          const m = u.wholeOrPart();
          !s || r.span.begin.lt(m.midpoint()) ? l = m.begin : l = m.end;
        }
        s && (Q[c] = l, c !== 0 && delete Q[-c]);
        const d = e.late(l).query(r.setSpan(u.part)).map((m) => m.setContext(m.combineContext(u)));
        i.push(...d);
      }
      return i;
    };
    return new f(n, e._steps);
  },
  !1
), L = function(t, e, n = !0) {
  const r = Array.isArray(t), s = Object.keys(t).length;
  return t = Be(t, p), s === 0 ? q : e.fmap((o) => {
    let i = o;
    return r && (i = n ? Math.round(i) % s : ge(Math.round(i), 0, t.length - 1)), t[i];
  });
}, yn = function(t, e) {
  return Array.isArray(e) && ([e, t] = [t, e]), wn(t, e);
}, wn = a("pick", function(t, e) {
  return L(t, e, !1).innerJoin();
}), gn = a("pickmod", function(t, e) {
  return L(t, e, !0).innerJoin();
}), si = a("pickF", function(t, e, n) {
  return n.apply(yn(e, t));
}), oi = a("pickmodF", function(t, e, n) {
  return n.apply(gn(e, t));
}), ii = a("pickOut", function(t, e) {
  return L(t, e, !1).outerJoin();
}), ui = a("pickmodOut", function(t, e) {
  return L(t, e, !0).outerJoin();
}), ci = a("pickRestart", function(t, e) {
  return L(t, e, !1).restartJoin();
}), ai = a("pickmodRestart", function(t, e) {
  return L(t, e, !0).restartJoin();
}), li = a("pickReset", function(t, e) {
  return L(t, e, !1).resetJoin();
}), fi = a("pickmodReset", function(t, e) {
  return L(t, e, !0).resetJoin();
}), { inhabit: pi, pickSqueeze: hi } = a(["inhabit", "pickSqueeze"], function(t, e) {
  return L(t, e, !1).squeezeJoin();
}), { inhabitmod: di, pickmodSqueeze: mi } = a(["inhabitmod", "pickmodSqueeze"], function(t, e) {
  return L(t, e, !0).squeezeJoin();
}), yi = (t, e) => (e = e.map(p), e.length == 0 ? q : t.fmap((n) => {
  const r = N(Math.round(n), e.length);
  return e[r];
}).squeezeJoin());
function wi(t) {
  return new f((e) => [new w(void 0, e.span, t)]);
}
const C = (t) => {
  const e = (n) => [new w(void 0, n.span, t(n.span.begin, n.controls))];
  return new f(e);
}, et = C((t) => N(t, 1)), Dt = et.toBipolar(), yt = C((t) => 1 - N(t, 1)), Qt = yt.toBipolar(), $t = C((t) => Math.sin(Math.PI * 2 * t)), bn = $t.fromBipolar(), gi = bn._early(h(1).div(4)), bi = $t._early(h(1).div(4)), _n = C((t) => Math.floor(N(t * 2, 2))), _i = _n.toBipolar(), vn = C((t) => 1 - Math.floor(N(t * 2, 2))), vi = vn.toBipolar(), qi = O(et, yt), ki = O(Dt, Qt), Si = O(yt, et), Ai = O(Qt, Dt), Ci = C(D);
let wt = 0, gt = 0;
typeof window < "u" && document.addEventListener("mousemove", (t) => {
  wt = t.clientY / document.body.clientHeight, gt = t.clientX / document.body.clientWidth;
});
const xi = C(() => wt), Bi = C(() => wt), Oi = C(() => gt), Mi = C(() => gt), qn = (t) => (t |= 0, t ^= t >>> 16, t = Math.imul(t, 2246822507), t ^= t >>> 13, t = Math.imul(t, 3266489909), t ^= t >>> 16, t >>> 0), kn = (t) => Math.floor(t * 536870912), Sn = (t, e = 0, n = 0) => {
  const r = t >>> 0 >>> 0, s = Math.floor(t / 4294967296) >>> 0;
  let o = r ^ Math.imul(s ^ 2246822507, 3266489909);
  return o ^= Math.imul(e ^ 2135587861, 2654435769), o ^= Math.imul(n ^ 374761393, 668265261), o >>> 0;
}, At = (t, e = 0, n = 0) => qn(Sn(t, e, n)) / 4294967296, An = (t, e, n = 0) => {
  const r = kn(t);
  if (e === 1)
    return At(r, 0, n);
  const s = new Array(e);
  for (let o = 0; o < e; o++) s[o] = At(r, o, n);
  return s;
}, Gt = (t) => {
  const e = t << 13 ^ t, n = e >> 17 ^ e;
  return n << 5 ^ n;
}, Cn = (t) => t - Math.trunc(t), xn = (t) => Gt(Math.trunc(Cn(t / 300) * 536870912)), Ct = (t) => t % 536870912 / 536870912, Bn = (t, e) => {
  if (e === 1)
    return Math.abs(Ct(t));
  const n = [];
  for (let r = 0; r < e; r++)
    n.push(Ct(t)), t = Gt(t);
  return n;
}, On = (t, e) => Bn(xn(t), e);
let Ut = "legacy";
const R = (t, e = 1, n = 0) => Ut === "legacy" ? On(t + n, e) : An(t, e, n), Ti = (t = "legacy") => Ut = t, Mn = (t) => et.range(0, t).round().segment(t), Ji = (t) => {
  const e = p(t).log2().floor().add(1);
  return Tn(t, e);
}, Tn = (t, e = 16) => {
  e = p(e);
  const n = Mn(e).mul(-1).add(e.sub(1));
  return p(t).segment(e).brshift(n).band(S(1));
}, Ni = (t) => {
  const e = p(t).log2().floor().add(1);
  return Jn(t, e);
}, Jn = (t, e = 16) => p(t).withValue((n) => (r) => {
  const s = [];
  for (let o = r - 1; o >= 0; o--)
    s.push(n >> o & 1);
  return s;
}).appLeft(p(e)), zi = (t) => C((e, n) => (r) => R(e, r, n.randSeed).map(Math.abs)).appLeft(p(t)), Nn = (t) => C((e, n) => {
  let r = R(e.floor().add(0.5), t, n.randSeed);
  Array.isArray(r) || (r = [r]);
  const s = r.map((i, u) => [i, u]).sort((i, u) => (i[0] > u[0]) - (i[0] < u[0])).map((i) => i[1]), o = N(e.cyclePos().mul(t).floor(), t);
  return s[o];
})._segment(t), Kt = (t, e, n) => {
  const r = [...Array(e).keys()].map((s) => n.zoom(h(s).div(e), h(s + 1).div(e)));
  return t.fmap((s) => r[s].repeatCycles(e)._fast(e)).innerJoin();
}, Li = a("shuffle", (t, e) => Kt(Nn(t), t, e)), Pi = a("scramble", (t, e) => Kt(Yt(t)._segment(t), t, e)), zn = (t, e) => new f((n) => {
  let { randSeed: r, ...s } = n.controls;
  return r = t(r), e.query(n.setControls({ ...s, randSeed: r }));
}, e._steps), Ei = a("seed", (t, e) => zn(() => t, e)), T = C((t, e) => R(t, 1, e.randSeed)), Ri = T.toBipolar(), Xt = (t) => T.fmap((e) => e < t), Wi = (t) => p(t).fmap(Xt).innerJoin(), Hi = Xt(0.5), Yt = (t) => T.fmap((e) => Math.trunc(e * t)), Fi = (t) => p(t).fmap(Yt).innerJoin(), Zt = (t, e) => (e = e.map(p), e.length == 0 ? q : t.range(0, e.length).fmap((n) => {
  const r = Math.min(Math.max(Math.floor(n), 0), e.length - 1);
  return e[r];
})), bt = (t, e) => Zt(t, e).outerJoin(), te = (t, e) => Zt(t, e).innerJoin(), ji = (...t) => bt(T, t), Ii = (...t) => te(T, t);
f.prototype.choose = function(...t) {
  return bt(this, t);
};
f.prototype.choose2 = function(...t) {
  return bt(this.fromBipolar(), t);
};
const Ln = (...t) => te(T.segment(1), t), Vi = Ln, ee = function(t, ...e) {
  const n = e.map((u) => p(u[0])), r = [];
  let s = S(0);
  for (const u of e)
    s = s.add(u[1]), r.push(s);
  const o = je(r), i = function(u) {
    const c = s.mul(u);
    return o.fmap((l) => (d) => n[l.findIndex((m) => m > d, l)]).appLeft(c);
  };
  return t.bind(i);
}, Pn = (...t) => ee(...t).outerJoin(), Di = (...t) => Pn(T, ...t), En = (...t) => ee(T.segment(1), ...t).innerJoin(), Qi = En;
function Rn(t, e = 0) {
  let n = Math.floor(t), r = n + 1;
  const s = (l) => 6 * l ** 5 - 15 * l ** 4 + 10 * l ** 3, o = (l) => (d) => (m) => d + s(l) * (m - d), i = R(n, 1, e), u = R(r, 1, e);
  return o(t - n)(i)(u);
}
function Wn(t, e = 0) {
  const n = Math.floor(t), r = n + 1, s = R(n, 1, e), o = R(r, 1, e), i = s + o, u = (t - n) / (r - n);
  return ((l, d, m) => l + m * (d - l))(s, i, u) / 2;
}
const $i = C((t, e) => Rn(t, e.randSeed)), Gi = C((t, e) => Wn(t, e.randSeed)), Ui = a("degradeByWith", (t, e, n) => (ft(t) || (t = S(t)), n.fmap((r) => (s) => r).appLeft(t.filterValues((r) => r > e)))), Ki = a(
  "degradeBy",
  function(t, e) {
    return e._degradeByWith(T, t);
  },
  !0,
  !0
), Xi = a("degrade", (t) => t._degradeBy(0.5), !0, !0), Yi = a(
  "undegradeBy",
  function(t, e) {
    return e._degradeByWith(
      T.fmap((n) => 1 - n),
      t
    );
  },
  !0,
  !0
), Zi = a("undegrade", (t) => t._undegradeBy(0.5), !0, !0), tu = a("sometimesBy", function(t, e, n) {
  return p(t).fmap((r) => A(n._degradeBy(r), e(n._undegradeBy(1 - r)))).innerJoin();
}), eu = a("sometimes", function(t, e) {
  return e._sometimesBy(0.5, t);
}), nu = a("someCyclesBy", function(t, e, n) {
  return p(t).fmap(
    (r) => A(
      n._degradeByWith(T._segment(1), r),
      e(n._degradeByWith(T.fmap((s) => 1 - s)._segment(1), 1 - r))
    )
  ).innerJoin();
}), ru = a("someCycles", function(t, e) {
  return e._someCyclesBy(0.5, t);
}), su = a("often", function(t, e) {
  return e.sometimesBy(0.75, t);
}), ou = a("rarely", function(t, e) {
  return e.sometimesBy(0.25, t);
}), iu = a("almostNever", function(t, e) {
  return e.sometimesBy(0.1, t);
}), uu = a("almostAlways", function(t, e) {
  return e.sometimesBy(0.9, t);
}), cu = a("never", function(t, e) {
  return e;
}), au = a("always", function(t, e) {
  return t(e);
});
function ne(t) {
  Array.isArray(t) === !1 && (t = [t]);
  const e = Te();
  return t.every((n) => {
    const r = Me.get(n) ?? n;
    return e[r];
  });
}
const lu = a("whenKey", function(t, e, n) {
  return n.when(ne(t), e);
}), fu = a("keyDown", function(t) {
  return t.fmap(ne);
}), pu = new f(function(t) {
  return [new w(void 0, t.span, t.span.duration)];
}), Hn = new f(function(t) {
  return [new w(void 0, t.span, t.span.duration.div(t.controls?._cps ?? 0.5))];
}), hu = Hn, Fn = new f(function(t) {
  return [new w(void 0, t.span, h(1).div(t.span.duration))];
}), du = Fn, mu = new f(function(t) {
  const e = h(1).div(t.span.duration);
  return [new w(void 0, t.span, Math.log(e) / Math.log(2) + 1)];
}), yu = C((t) => t.min(1)), wu = C((t) => h(1).sub(t).max(0)), gu = a("smooth", (t) => new f((e) => {
  const n = t.query(e);
  if (!n.length)
    return n;
  const r = n.reduce((i, u) => u.whole.end.gt(i.whole.end) ? u : i);
  let s = [
    ...n,
    // Because the last hap in our query also needs to transition to the next value,
    // we query to find the next hap after the current last hap.
    // If that hap is outside of the smooth margin, we simply assume that there is no next hap (e.g. a rest).
    ...t.query(e.withSpan((i) => new g(r.whole.end, r.whole.end)))
  ].sort((i, u) => i.whole.begin.compare(u.whole.begin)).filter((i, u, c) => u === c.length - 1 || i.whole.begin.ne(c[u + 1].whole.begin));
  const o = [];
  for (const i of n) {
    const u = s.find((c) => c.whole.begin.eq(i.whole.end));
    o.push(jn(e.span.begin, i, u));
  }
  return o;
}));
function jn(t, e, n) {
  let r, s, o;
  Array.isArray(e.value) ? (r = e.value[0], s = e.value[1], o = e.context) : (r = e.value, n === void 0 ? (s = e.value, o = e.context) : (s = Array.isArray(n.value) ? n.value[0] : n.value, o = e.combineContext(n))), typeof r == "string" && (r = $(r)), typeof s == "string" && (s = $(s));
  const i = t.sub(e.whole.begin).div(e.whole.end.sub(e.whole.begin));
  return new w(e.whole, e.part, r + (s - r) * (i.lt(0) ? 0 : i), o);
}
H("🌀 @strudel/pattern loaded 🌀");
globalThis._strudelLoaded && console.warn(
  `@strudel/pattern was loaded more than once...
This might happen when you have multiple versions of strudel installed. 
Please check with "npm ls @strudel/pattern".`
);
globalThis._strudelLoaded = !0;
export {
  ir as ClockCollator,
  h as Fraction,
  w as Hap,
  f as Pattern,
  W as State,
  g as TimeSpan,
  Zt as __chooseWith,
  z as __steps,
  Xt as _brandBy,
  Ge as _fitslice,
  Yt as _irand,
  ne as _keyDown,
  Ue as _match,
  N as _mod,
  Ht as _morph,
  Xe as _polymeterListSteps,
  kt as _retime,
  St as _slices,
  Tr as add,
  uu as almostAlways,
  iu as almostNever,
  au as always,
  Kr as and,
  Cs as apply,
  $e as applyN,
  fr as arp,
  lr as arpWith,
  yr as arrange,
  fe as averageArray,
  Er as band,
  $o as base,
  xe as base64ToUnicode,
  jo as beat,
  Gi as berlin,
  Ji as binary,
  Ni as binaryL,
  Tn as binaryN,
  Jn as binaryNL,
  qr as bind,
  Js as bite,
  Uo as bjork,
  It as bjorklund,
  Hr as blshift,
  Rr as bor,
  Ds as brak,
  Hi as brand,
  Wi as brandBy,
  Fr as brshift,
  Wr as bxor,
  go as bypass,
  cr as calculateSteps,
  Y as cat,
  ns as ceil,
  ji as choose,
  Ln as chooseCycles,
  Ii as chooseIn,
  te as chooseInWith,
  bt as chooseWith,
  io as chunk,
  ao as chunkBack,
  wo as chunkBackInto,
  mo as chunkInto,
  lo as chunkback,
  yo as chunkbackinto,
  ho as chunkinto,
  ge as clamp,
  wu as close,
  rr as code2hash,
  Xn as compose,
  as as compress,
  ls as compressSpan,
  fs as compressspan,
  Yn as constant,
  rn as contract,
  gi as cosine,
  bi as cosine2,
  xs as cpm,
  y as curry,
  Ls as cycleStruct,
  or as cycleToSeconds,
  pu as cyclesPer,
  zs as cyclestruct,
  Xi as degrade,
  Ki as degradeBy,
  Ui as degradeByWith,
  zr as div,
  Le as drawLine,
  tn as drop,
  Bs as early,
  Ks as echoWith,
  Xs as echowith,
  ei as eish,
  Qr as eq,
  $r as eqt,
  Bt as errorLogger,
  Go as euclid,
  Yo as euclidLegato,
  Zo as euclidLegatoRot,
  Xo as euclidRot,
  ti as euclidish,
  Ko as euclidrot,
  As as every,
  nn as expand,
  en as extend,
  gs as fast,
  po as fastChunk,
  ps as fastGap,
  O as fastcat,
  fo as fastchunk,
  hs as fastgap,
  vo as filter,
  qo as filterWhen,
  Ss as firstOf,
  E as flatten,
  ts as floor,
  ds as focus,
  ms as focusSpan,
  ys as focusspan,
  Zn as fractionalArgs,
  ae as freqToMidi,
  ss as fromBipolar,
  Yr as func,
  U as gap,
  ce as getAccidentalsOffset,
  Te as getCurrentKeyboardState,
  $n as getEventOffsetMs,
  de as getFreq,
  he as getFrequency,
  ur as getPerformanceTimeSeconds,
  Kn as getPlayableNoteValue,
  R as getRandsAtTime,
  Un as getSoundIndex,
  Co as grow,
  Ao as growlist,
  Ir as gt,
  Dr as gte,
  sr as hash2code,
  D as id,
  pi as inhabit,
  di as inhabitmod,
  kr as innerBind,
  vs as inside,
  js as inv,
  Fs as invert,
  Fi as irand,
  ct as isNote,
  Dn as isNoteWithOctave,
  ft as isPattern,
  yt as isaw,
  Qt as isaw2,
  Ns as isobite,
  vn as isquare,
  vi as isquare2,
  no as iter,
  ro as iterBack,
  so as iterback,
  Si as itri,
  Ai as itri2,
  Or as keep,
  Mr as keepif,
  Me as keyAlias,
  fu as keyDown,
  ks as lastOf,
  De as late,
  F as lcm,
  Ps as linger,
  Z as listRange,
  es as log2,
  xt as logKey,
  H as logger,
  jr as lt,
  Vr as lte,
  Tt as mapArgs,
  gr as mask,
  Gn as midi2note,
  st as midiToFreq,
  Lr as mod,
  Io as morph,
  Mi as mouseX,
  Bi as mouseY,
  Oi as mousex,
  xi as mousey,
  Nr as mul,
  pe as nanFallback,
  Gr as ne,
  Ur as net,
  cu as never,
  $ as noteToMidi,
  M as nothing,
  J as numeralArgs,
  Be as objectMap,
  Vs as off,
  su as often,
  yu as open,
  Xr as or,
  Sr as outerBind,
  qs as outside,
  Ke as pace,
  we as pairs,
  Us as palindrome,
  Ft as parray,
  ye as parseFractional,
  Mt as parseNumeral,
  Vo as partials,
  Fn as per,
  du as perCycle,
  $i as perlin,
  mu as perx,
  Do as phases,
  yn as pick,
  si as pickF,
  ii as pickOut,
  li as pickReset,
  ci as pickRestart,
  hi as pickSqueeze,
  gn as pickmod,
  oi as pickmodF,
  ui as pickmodOut,
  fi as pickmodReset,
  ai as pickmodRestart,
  mi as pickmodSqueeze,
  me as pipe,
  ws as ply,
  eo as plyForEach,
  to as plyWith,
  mr as pm,
  xr as polyBind,
  mt as polymeter,
  hr as polyrhythm,
  Pr as pow,
  dr as pr,
  Gs as press,
  $s as pressBy,
  S as pure,
  T as rand,
  Ri as rand2,
  zi as randL,
  Vi as randcat,
  Nn as randrun,
  os as range,
  us as range2,
  is as rangex,
  ou as rarely,
  cs as ratio,
  Fo as ref,
  a as register,
  p as reify,
  G as removeUndefineds,
  oo as repeatCycles,
  So as replicate,
  ni as reset_state,
  mn as reset_timelines,
  Qe as rev,
  Qs as revv,
  _o as rib,
  bo as ribbon,
  Ot as rotate,
  Zr as round,
  Mn as run,
  No as s_add,
  Oo as s_alt,
  Bo as s_cat,
  Eo as s_contract,
  Lo as s_expand,
  Po as s_extend,
  Mo as s_polymeter,
  zo as s_sub,
  To as s_taper,
  Jo as s_taperlist,
  Ro as s_tour,
  Wo as s_zip,
  et as saw,
  Dt as saw2,
  Pi as scramble,
  Hn as secondsPer,
  Ei as seed,
  Rs as seg,
  Es as segment,
  qt as seq,
  wr as seqPLoop,
  P as sequence,
  je as sequenceP,
  Br as set,
  pr as setDefaultJoin,
  ar as setStringParser,
  on as shrink,
  sn as shrinklist,
  Li as shuffle,
  C as signal,
  q as silence,
  bn as sine,
  $t as sine2,
  bs as slow,
  co as slowChunk,
  j as slowcat,
  Wt as slowcatPrime,
  uo as slowchunk,
  gu as smooth,
  tr as sol2note,
  ru as someCycles,
  nu as someCyclesBy,
  eu as sometimes,
  tu as sometimesBy,
  _s as sparsity,
  hu as sper,
  Jt as splitAt,
  _n as square,
  _i as square2,
  yi as squeeze,
  Ar as squeezeBind,
  A as stack,
  Ve as stackBy,
  Et as stackCenter,
  Rt as stackCentre,
  Lt as stackLeft,
  Ie as stackRepeat,
  Pt as stackRight,
  wi as steady,
  Cr as stepBind,
  Ye as stepalt,
  B as stepcat,
  Ho as steps,
  Nt as stringifyValues,
  br as struct,
  Pe as strudelScope,
  Ys as stutWith,
  Zs as stutwith,
  Jr as sub,
  _r as superimpose,
  Hs as swing,
  Ws as swingBy,
  Ze as take,
  Ci as time,
  an as timeCat,
  xo as timecat,
  ri as timeline,
  rs as toBipolar,
  oe as tokenizeNote,
  un as tour,
  qi as tri,
  ki as tri2,
  Zi as undegrade,
  Yi as undegradeBy,
  Ce as unicodeToBase64,
  er as uniq,
  nr as uniqsort,
  Ae as uniqsortr,
  Ti as useRNG,
  Qn as valueToMidi,
  Di as wchoose,
  En as wchooseCycles,
  Is as when,
  lu as whenKey,
  zn as withSeed,
  vr as withValue,
  ko as within,
  Qo as worklet,
  Qi as wrandcat,
  cn as zip,
  at as zipWith,
  Os as zoom,
  Ms as zoomArc,
  Ts as zoomarc
};
