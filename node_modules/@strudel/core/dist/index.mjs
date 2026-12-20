import { register as f, Pattern as b, logger as E, reify as $, pure as B, stack as G, __steps as H, lcm as $t, slowcat as it, Fraction as lt, sequence as zt, errorLogger as pt, ClockCollator as qt, cycleToSeconds as Ot, strudelScope as Pt, reset_state as Bt, silence as A, isPattern as Mt } from "@strudel/pattern";
export * from "@strudel/pattern";
function Z(e) {
  let s = Array.isArray(e);
  e = s ? e : [e];
  const n = e[0], o = (r) => {
    let a;
    if (typeof r == "object" && r.value !== void 0 && (a = { ...r }, r = r.value, delete a.value), s && Array.isArray(r)) {
      const l = a || {};
      return r.forEach((i, u) => {
        u < e.length && (l[e[u]] = i);
      }), l;
    } else return a ? (a[n] = r, a) : { [n]: r };
  }, c = function(r, a) {
    return a ? typeof r > "u" ? a.fmap(o) : a.set($(r).withValue(o)) : $(r).withValue(o);
  };
  return b.prototype[n] = function(r) {
    return c(r, this);
  }, c;
}
const L = /* @__PURE__ */ new Map();
function Ft(e) {
  return L.has(e);
}
function t(e, ...s) {
  const n = Array.isArray(e) ? e[0] : e;
  let o = {};
  return o[n] = Z(e), L.set(n, n), s.forEach((c) => {
    o[c] = o[n], L.set(c, n), b.prototype[c] = b.prototype[n];
  }), o;
}
f("sdbus", function(e, s, n, o) {
  return o[s]("c" + e).withValue((c) => {
    const r = { ...c };
    return r["^" + s] = [e, n], r;
  });
});
function j(e, s, ...n) {
  e = Array.isArray(e) ? e : [e];
  let o = {};
  for (let c = 1; c <= s; c++) {
    let r = [...n], a = [...e];
    if (c === 1) {
      const i = r.map((w) => `${w}1`), u = [`${a[0]}1`];
      r = r.concat(i).concat(u);
    } else
      r = r.map((i) => `${i}${c}`), a = a.map((i) => `${i}${c}`);
    const l = t(a, ...r);
    o = { ...o, ...l };
  }
  return o;
}
const { s: Lt, sound: It } = t(["s", "n", "gain"], "sound"), { wt: Nt, wavetablePosition: Rt } = t("wt", "wavetablePosition"), { wtenv: Vt } = t("wtenv"), { wtattack: Wt, wtatt: Dt } = t("wtattack", "wtatt"), { wtdecay: Ut, wtdec: Xt } = t("wtdecay", "wtdec"), { wtsustain: Jt, wtsus: Kt } = t("wtsustain", "wtsus"), { wtrelease: Gt, wtrel: Ht } = t("wtrelease", "wtrel"), { wtrate: Zt } = t("wtrate"), { wtsync: Qt } = t("wtsync"), { wtdepth: Yt } = t("wtdepth"), { wtshape: te } = t("wtshape"), { wtdc: ee } = t("wtdc"), { wtskew: se } = t("wtskew"), { warp: ne, wavetableWarp: oe } = t("warp", "wavetableWarp"), { warpattack: ce, warpatt: re } = t("warpattack", "warpatt"), { warpdecay: ae, warpdec: ie } = t("warpdecay", "warpdec"), { warpsustain: le, warpsus: pe } = t("warpsustain", "warpsus"), { warprelease: ue, warprel: de } = t("warprelease", "warprel"), { warprate: fe } = t("warprate"), { warpdepth: he } = t("warpdepth"), { warpshape: me } = t("warpshape"), { warpdc: ye } = t("warpdc"), { warpskew: we } = t("warpskew"), { warpmode: be, wavetableWarpMode: ge } = t("warpmode", "wavetableWarpMode"), { wtphaserand: ke, wavetablePhaseRand: ve } = t("wtphaserand", "wavetablePhaseRand"), { warpenv: _e } = t("warpenv"), { warpsync: Se } = t("warpsync"), { source: xe, src: Te } = t("source", "src"), { n: Ae } = t("n"), { i: je } = t("i"), { note: Ce } = t(["note", "n"]), { accelerate: Ee } = t("accelerate"), { velocity: $e, vel: ze } = t("velocity", "vel"), { gain: qe } = t("gain"), { postgain: Oe } = t("postgain"), { amp: Pe } = t("amp"), { fmh: Be, fmh1: Me, fmh2: Fe, fmh3: Le, fmh4: Ie, fmh5: Ne, fmh6: Re, fmh7: Ve, fmh8: We } = j(["fmh", "fmi"], 8, "fmh"), { fmi: De, fmi1: Ue, fmi2: Xe, fmi3: Je, fmi4: Ke, fmi5: Ge, fmi6: He, fmi7: Ze, fmi8: Qe, fm: Ye, fm1: ts, fm2: es, fm3: ss, fm4: ns, fm5: os, fm6: cs, fm7: rs, fm8: as } = j(["fmi", "fmh"], 8, "fm"), { fmenv: is, fmenv1: ls, fmenv2: ps, fmenv3: us, fmenv4: ds, fmenv5: fs, fmenv6: hs, fmenv7: ms, fmenv8: ys, fme: ws } = j(
  "fmenv",
  8,
  "fme"
), {
  fmattack: bs,
  fmattack1: gs,
  fmattack2: ks,
  fmattack3: vs,
  fmattack4: _s,
  fmattack5: Ss,
  fmattack6: xs,
  fmattack7: Ts,
  fmattack8: As,
  fmatt: js,
  fmatt1: Cs,
  fmatt2: Es,
  fmatt3: $s,
  fmatt4: zs,
  fmatt5: qs,
  fmatt6: Os,
  fmatt7: Ps,
  fmatt8: Bs
} = j("fmattack", 8, "fmatt"), { fmwave: Ms, fmwave1: Fs, fmwave2: Ls, fmwave3: Is, fmwave4: Ns, fmwave5: Rs, fmwave6: Vs, fmwave7: Ws, fmwave8: Ds } = j(
  "fmwave",
  8
), {
  fmdecay: Us,
  fmdecay1: Xs,
  fmdecay2: Js,
  fmdecay3: Ks,
  fmdecay4: Gs,
  fmdecay5: Hs,
  fmdecay6: Zs,
  fmdecay7: Qs,
  fmdecay8: Ys,
  fmdec: tn,
  fmdec1: en,
  fmdec2: sn,
  fmdec3: nn,
  fmdec4: on,
  fmdec5: cn,
  fmdec6: rn,
  fmdec7: an,
  fmdec8: ln
} = j("fmdecay", 8, "fmdec"), {
  fmsustain: pn,
  fmsustain1: un,
  fmsustain2: dn,
  fmsustain3: fn,
  fmsustain4: hn,
  fmsustain5: mn,
  fmsustain6: yn,
  fmsustain7: wn,
  fmsustain8: bn,
  fmsus: gn,
  fmsus1: kn,
  fmsus2: vn,
  fmsus3: _n,
  fmsus4: Sn,
  fmsus5: xn,
  fmsus6: Tn,
  fmsus7: An,
  fmsus8: jn
} = j("fmsustain", 8, "fmsus"), {
  fmrelease: Cn,
  fmrelease1: En,
  fmrelease2: $n,
  fmrelease3: zn,
  fmrelease4: qn,
  fmrelease5: On,
  fmrelease6: Pn,
  fmrelease7: Bn,
  fmrelease8: Mn,
  fmrel: Fn,
  fmrel1: Ln,
  fmrel2: In,
  fmrel3: Nn,
  fmrel4: Rn,
  fmrel5: Vn,
  fmrel6: Wn,
  fmrel7: Dn,
  fmrel8: Un
} = j("fmrelease", 8, "fmrel");
for (let e = 0; e <= 8; e++)
  for (let s = 0; s <= 8; s++)
    t(`fmi${e}${s}`, `fm${e}${s}`);
const { bank: Xn } = t("bank"), { chorus: Jn } = t("chorus"), { analyze: Kn } = t("analyze"), { fft: Gn } = t("fft"), { attack: Hn, att: Zn } = t("attack", "att"), { decay: Qn, dec: Yn } = t("decay", "dec"), { sustain: to, sus: eo } = t("sustain", "sus"), { release: so, rel: no } = t("release", "rel"), { hold: oo } = t("hold"), { bandf: co, bpf: ro, bp: ao } = t(["bandf", "bandq", "bpenv"], "bpf", "bp"), { bandq: io, bpq: lo } = t("bandq", "bpq"), { begin: po } = t("begin"), { end: uo } = t("end"), { loop: fo } = t("loop"), { loopBegin: ho, loopb: mo } = t("loopBegin", "loopb"), { loopEnd: yo, loope: wo } = t("loopEnd", "loope"), { crush: bo } = t("crush"), { coarse: go } = t("coarse"), { tremolo: ko, trem: vo } = t(["tremolo", "tremolodepth", "tremoloskew", "tremolophase"], "trem"), { tremolosync: _o } = t(
  ["tremolosync", "tremolodepth", "tremoloskew", "tremolophase"],
  "tremsync"
), { tremolodepth: So } = t("tremolodepth", "tremdepth"), { tremoloskew: xo } = t("tremoloskew", "tremskew"), { tremolophase: To } = t("tremolophase", "tremphase"), { tremoloshape: Ao } = t("tremoloshape", "tremshape"), { drive: jo } = t("drive"), { duck: Co } = t("duckorbit", "duck"), { duckdepth: Eo } = t("duckdepth"), { duckonset: $o } = t("duckonset", "duckons"), { duckattack: zo } = t("duckattack", "duckatt", "datt"), { byteBeatExpression: qo, bbexpr: Oo } = t("byteBeatExpression", "bbexpr", "bb"), { byteBeatStartTime: Po, bbst: Bo } = t("byteBeatStartTime", "bbst"), { channels: Mo, ch: Fo } = t("channels", "ch"), { pw: Lo } = t(["pw", "pwrate", "pwsweep"]), { pwrate: Io } = t("pwrate", "pwr"), { pwsweep: No } = t("pwsweep", "pws"), { phaserrate: Ro, ph: Vo, phaser: Wo } = t(
  ["phaserrate", "phaserdepth", "phasercenter", "phasersweep"],
  "ph",
  "phaser"
), { phasersweep: Do, phs: Uo } = t("phasersweep", "phs"), { phasercenter: Xo, phc: Jo } = t("phasercenter", "phc"), { phaserdepth: Ko, phd: Go, phasdp: Ho } = t("phaserdepth", "phd", "phasdp"), { channel: Zo } = t("channel"), { cut: Qo } = t("cut"), { scut: Yo, stackcut: tc } = t("scut", "stackCut"), { cutoff: ec, ctf: sc, lpf: nc, lp: oc } = t(["cutoff", "resonance", "lpenv"], "ctf", "lpf", "lp"), { lpenv: cc, lpe: rc } = t("lpenv", "lpe"), { hpenv: ac, hpe: ic } = t("hpenv", "hpe"), { bpenv: lc, bpe: pc } = t("bpenv", "bpe"), { lpattack: uc, lpa: dc } = t("lpattack", "lpa"), { hpattack: fc, hpa: hc } = t("hpattack", "hpa"), { bpattack: mc, bpa: yc } = t("bpattack", "bpa"), { lpdecay: wc, lpd: bc } = t("lpdecay", "lpd"), { hpdecay: gc, hpd: kc } = t("hpdecay", "hpd"), { bpdecay: vc, bpd: _c } = t("bpdecay", "bpd"), { lpsustain: Sc, lps: xc } = t("lpsustain", "lps"), { hpsustain: Tc, hps: Ac } = t("hpsustain", "hps"), { bpsustain: jc, bps: Cc } = t("bpsustain", "bps"), { lprelease: Ec, lpr: $c } = t("lprelease", "lpr"), { hprelease: zc, hpr: qc } = t("hprelease", "hpr"), { bprelease: Oc, bpr: Pc } = t("bprelease", "bpr"), { ftype: Bc } = t("ftype"), { fanchor: Mc } = t("fanchor"), { lprate: Fc } = t("lprate"), { lpsync: Lc } = t("lpsync"), { lpdepth: Ic } = t("lpdepth"), { lpdepthfrequency: Nc, lpdepthfreq: Rc } = t("lpdepthfrequency", "lpdepthfreq"), { lpshape: Vc } = t("lpshape"), { lpdc: Wc } = t("lpdc"), { lpskew: Dc } = t("lpskew"), { bprate: Uc } = t("bprate"), { bpsync: Xc } = t("bpsync"), { bpdepth: Jc } = t("bpdepth"), { bpdepthfrequency: Kc, bpdepthfreq: Gc } = t("bpdepthfrequency", "bpdepthfreq"), { bpshape: Hc } = t("bpshape"), { bpdc: Zc } = t("bpdc"), { bpskew: Qc } = t("bpskew"), { hprate: Yc } = t("hprate"), { hpsync: tr } = t("hpsync"), { hpdepth: er } = t("hpdepth"), { hpdepthfrequency: sr, hpdepthfreq: nr } = t("hpdepthfrequency", "hpdepthfreq"), { hpshape: or } = t("hpshape"), { hpdc: cr } = t("hpdc"), { hpskew: rr } = t("hpskew"), { vib: ar, vibrato: ir, v: lr } = t(["vib", "vibmod"], "vibrato", "v"), { noise: pr } = t("noise"), { vibmod: ur, vmod: dr } = t(["vibmod", "vib"], "vmod"), { hcutoff: fr, hpf: hr, hp: mr } = t(["hcutoff", "hresonance", "hpenv"], "hpf", "hp"), { hresonance: yr, hpq: wr } = t("hresonance", "hpq"), { resonance: br, lpq: gr } = t("resonance", "lpq"), { djf: kr } = t("djf"), { delay: vr } = t(["delay", "delaytime", "delayfeedback"]), { delayfeedback: _r, delayfb: Sr, dfb: xr } = t("delayfeedback", "delayfb", "dfb"), { delaytime: Tr, delayt: Ar, dt: jr } = t("delaytime", "delayt", "dt"), { delaysync: Cr } = t("delaysync", "delays", "ds"), { lock: Er } = t("lock"), { detune: $r, det: zr } = t("detune", "det"), { unison: qr } = t("unison"), { spread: Or } = t("spread"), { dry: Pr } = t("dry"), { fadeTime: Br, fadeOutTime: Mr } = t("fadeTime", "fadeOutTime"), { fadeInTime: Fr } = t("fadeInTime"), { freq: Lr } = t("freq"), { pattack: Ir, patt: Nr } = t("pattack", "patt"), { pdecay: Rr, pdec: Vr } = t("pdecay", "pdec"), { psustain: Wr, psus: Dr } = t("psustain", "psus"), { prelease: Ur, prel: Xr } = t("prelease", "prel"), { penv: Jr } = t("penv"), { pcurve: Kr } = t("pcurve"), { panchor: Gr } = t("panchor"), { gate: Hr, gat: Zr } = t("gate", "gat"), { leslie: Qr } = t("leslie"), { lrate: Yr } = t("lrate"), { lsize: ta } = t("lsize"), { activeLabel: ea } = t("activeLabel"), { label: sa } = t(["label", "activeLabel"]), { degree: na } = t("degree"), { mtranspose: oa } = t("mtranspose"), { ctranspose: ca } = t("ctranspose"), { harmonic: ra } = t("harmonic"), { stepsPerOctave: aa } = t("stepsPerOctave"), { octaveR: ia } = t("octaveR"), { nudge: la } = t("nudge"), { octave: pa, oct: ua } = t("octave", "oct"), { orbit: da } = t("orbit", "o"), { bus: fa } = t("bus"), { busgain: ha, bgain: ma } = t("busgain", "bgain"), { overgain: ya } = t("overgain"), { overshape: wa } = t("overshape"), { pan: ba } = t("pan"), { panspan: ga } = t("panspan"), { pansplay: ka } = t("pansplay"), { panwidth: va } = t("panwidth"), { panorient: _a } = t("panorient"), { slide: Sa } = t("slide"), { semitone: xa } = t("semitone"), { voice: Ta } = t("voice"), { chord: Aa } = t("chord"), { dictionary: ja, dict: Ca } = t("dictionary", "dict"), { anchor: Ea } = t("anchor"), { offset: $a } = t("offset"), { octaves: za } = t("octaves"), { mode: qa } = t(["mode", "anchor"]), { room: Oa } = t(["room", "size"]), { roomlp: Pa, rlp: Ba } = t("roomlp", "rlp"), { roomdim: Ma, rdim: Fa } = t("roomdim", "rdim"), { roomfade: La, rfade: Ia } = t("roomfade", "rfade"), { ir: Na, iresponse: Ra } = t(["ir", "i"], "iresponse"), { irspeed: Va } = t("irspeed"), { irbegin: Wa } = t("irbegin"), { roomsize: Da, size: Ua, sz: Xa, rsize: Ja } = t("roomsize", "size", "sz", "rsize"), { shape: Ka } = t(["shape", "shapevol"]), { distort: Ga, dist: Ha } = t(["distort", "distortvol", "distorttype"], "dist"), { distortvol: Za } = t("distortvol", "distvol"), { distorttype: Qa } = t("distorttype", "disttype"), { compressor: Ya } = t([
  "compressor",
  "compressorRatio",
  "compressorKnee",
  "compressorAttack",
  "compressorRelease"
]), { compressorKnee: ti } = t("compressorKnee"), { compressorRatio: ei } = t("compressorRatio"), { compressorAttack: si } = t("compressorAttack"), { compressorRelease: ni } = t("compressorRelease"), { speed: ut } = t("speed"), { stretch: oi } = t("stretch"), { unit: ci } = t("unit"), { squiz: ri } = t("squiz"), { vowel: ai } = t("vowel"), { waveloss: ii } = t("waveloss"), { density: li } = t("density"), { expression: pi } = t("expression"), { sustainpedal: ui } = t("sustainpedal"), { fshift: di } = t("fshift"), { fshiftnote: fi } = t("fshiftnote"), { fshiftphase: hi } = t("fshiftphase"), { triode: mi } = t("triode"), { krush: yi } = t("krush"), { kcutoff: wi } = t("kcutoff"), { octer: bi } = t("octer"), { octersub: gi } = t("octersub"), { octersubsub: ki } = t("octersubsub"), { ring: vi } = t("ring"), { ringf: _i } = t("ringf"), { ringdf: Si } = t("ringdf"), { freeze: xi } = t("freeze"), { xsdelay: Ti } = t("xsdelay"), { tsdelay: Ai } = t("tsdelay"), { real: ji } = t("real"), { imag: Ci } = t("imag"), { enhance: Ei } = t("enhance"), { comb: $i } = t("comb"), { smear: zi } = t("smear"), { scram: qi } = t("scram"), { binshift: Oi } = t("binshift"), { hbrick: Pi } = t("hbrick"), { lbrick: Bi } = t("lbrick"), { frameRate: Mi } = t("frameRate"), { frames: Fi } = t("frames"), { hours: Li } = t("hours"), { minutes: Ii } = t("minutes"), { seconds: Ni } = t("seconds"), { songPtr: Ri } = t("songPtr"), { uid: Vi } = t("uid"), { val: Wi } = t("val"), { cps: Di } = t("cps"), { clip: Ui, legato: Xi } = t("clip", "legato"), { duration: Ji, dur: Ki } = t("duration", "dur"), { zrand: Gi } = t("zrand"), { curve: Hi } = t("curve"), { deltaSlide: Zi } = t("deltaSlide"), { pitchJump: Qi } = t("pitchJump"), { pitchJumpTime: Yi } = t("pitchJumpTime"), { znoise: tl } = t("znoise"), { zmod: el } = t("zmod"), { zcrush: sl } = t("zcrush"), { zdelay: nl } = t("zdelay"), { zzfx: ol } = t("zzfx"), { color: cl, colour: rl } = t(["color", "colour"]);
let al = (...e) => e.reduce((s, n) => Object.assign(s, { [n]: Z(n) }), {});
const il = f("adsr", (e, s) => {
  e = Array.isArray(e) ? e : [e];
  const [n, o, c, r] = e;
  return s.set({ attack: n, decay: o, sustain: c, release: r });
}), ll = f("ad", (e, s) => {
  e = Array.isArray(e) ? e : [e];
  const [n, o = n] = e;
  return s.attack(n).decay(o);
}), pl = f("ds", (e, s) => {
  e = Array.isArray(e) ? e : [e];
  const [n, o = 0] = e;
  return s.set({ decay: n, sustain: o });
}), ul = f("ar", (e, s) => {
  e = Array.isArray(e) ? e : [e];
  const [n, o = n] = e;
  return s.set({ attack: n, release: o });
}), { midichan: dl } = t("midichan"), { midimap: fl } = t("midimap"), { midiport: hl } = t("midiport"), { midicmd: ml } = t("midicmd"), yl = f("control", (e, s) => {
  if (!Array.isArray(e))
    throw new Error("control expects an array of [ccn, ccv]");
  const [n, o] = e;
  return s.ccn(n).ccv(o);
}), { ccn: wl } = t("ccn"), { ccv: bl } = t("ccv"), { ctlNum: gl } = t("ctlNum"), { nrpnn: kl } = t("nrpnn"), { nrpv: vl } = t("nrpv"), { progNum: _l } = t("progNum"), Sl = f("sysex", (e, s) => {
  if (!Array.isArray(e))
    throw new Error("sysex expects an array of [id, data]");
  const [n, o] = e;
  return s.sysexid(n).sysexdata(o);
}), { sysexid: xl } = t("sysexid"), { sysexdata: Tl } = t("sysexdata"), { midibend: Al } = t("midibend"), { miditouch: jl } = t("miditouch"), { polyTouch: Cl } = t("polyTouch"), { oschost: El } = t("oschost"), { oscport: $l } = t("oscport"), V = (e) => L.has(e) ? L.get(e) : e, zl = f("as", (e, s) => (e = Array.isArray(e) ? e : [e], s.fmap((n) => {
  n = Array.isArray(n) ? n : [n];
  const o = [];
  for (let c = 0; c < e.length; ++c)
    n[c] !== void 0 && o.push([V(e[c]), n[c]]);
  return Object.fromEntries(o);
}))), ql = f(
  "scrub",
  (e, s) => e.outerBind((n) => {
    Array.isArray(n) || (n = [n]);
    const [o, c = 1] = n;
    return s.begin(o).mul(ut(c)).clip(1);
  }),
  !1
), X = /* @__PURE__ */ new Map(), Ol = (e, s, ...n) => {
  const o = X.get(e) ?? /* @__PURE__ */ new Map(), c = /* @__PURE__ */ new Set([s, ...n]);
  for (const r of c)
    o.set(String(r).toLowerCase(), s);
  X.set(e, o);
}, Q = (e, s = []) => {
  for (const [n, ...o] of s)
    Ol(e, n, ...o);
}, Pl = (e, s) => {
  const n = X.get(e);
  return n ? n.get(String(s).toLowerCase()) ?? s : s;
};
Q("lfo", [
  ["control", "c"],
  ["subControl", "sc"],
  ["rate", "r"],
  ["depth", "dep", "dr"],
  ["depthabs", "da"],
  ["dcoffset", "dc"],
  ["shape", "sh"],
  ["skew", "sk"],
  ["curve", "cu"],
  ["sync", "s"],
  ["retrig", "rt"],
  ["fxi"]
]);
Q("env", [
  ["control", "c"],
  ["subControl", "sc"],
  ["attack", "att", "a"],
  ["decay", "dec", "d"],
  ["sustain", "sus", "s"],
  ["release", "rel", "r"],
  ["depth", "dep", "dr"],
  ["depthabs", "da"],
  ["acurve", "ac"],
  ["dcurve", "dc"],
  ["rcurve", "rc"],
  ["fxi"]
]);
Q("bmod", [
  ["bus", "b"],
  ["control", "c"],
  ["subControl", "sc"],
  ["depth", "dep", "dr"],
  ["depthabs", "da"],
  ["dc"],
  ["fxi"]
]);
b.prototype.modulate = function(e, s, n) {
  s = { control: void 0, ...s };
  const o = ["lfo", "env", "bmod"];
  if (!o.includes(e))
    return E(`[core] Modulation type ${e} not found. Please use one of 'lfo', 'env', 'bmod'`), this;
  let c = this, r;
  c = c.fmap((a) => (l) => ({ v: a, id: l })).appLeft($(n));
  for (const [a, l] of Object.entries(s)) {
    const i = Pl(e, a), u = $(l);
    c = c.fmap(({ v: w, id: m }) => (_) => {
      if (r === void 0) {
        let S = V(Object.keys(w).at(-1));
        o.includes(S) && (S = `${S}_${[...w[S].__ids].at(-1)}`), r = S;
      }
      w[e] ??= { __ids: /* @__PURE__ */ new Set() };
      const k = w[e];
      return m ??= k.__ids.size, k[m] ??= { control: r }, k.__ids.add(m), _ === void 0 ? { v: w, id: m } : (i === "control" || i === "subControl" ? k[m][i] = V(_) : k[m][i] = _, { v: w, id: m });
    }).appLeft(u);
  }
  return c.fmap(({ v: a }) => a);
};
b.prototype.lfo = function(e, s) {
  return this.modulate("lfo", e, s);
};
const Bl = (e) => B({}).lfo(e);
b.prototype.env = function(e, s) {
  return this.modulate("env", e, s);
};
const Ml = (e) => B({}).env(e);
b.prototype.bmod = function(e, s) {
  return this.modulate("bmod", e, s);
};
const Fl = (e) => B({}).bmod(e), { transient: Ll } = t(["transient", "transsustain"]), { FXrelease: Il, FXrel: Nl, FXr: Rl, fxr: Vl } = t("FXrelease", "FXrel", "FXr", "fxr"), Wl = f("hurry", function(e, s) {
  return s._fast(e).mul(B({ speed: e }));
}), { juxBy: Dl, juxby: Ul } = f(["juxBy", "juxby"], function(e, s, n) {
  e /= 2;
  const o = function(a, l, i) {
    return l in a ? a[l] : i;
  }, c = n.withValue((a) => Object.assign({}, a, { pan: o(a, "pan", 0.5) - e })), r = s(n.withValue((a) => Object.assign({}, a, { pan: o(a, "pan", 0.5) + e })));
  return G(c, r).setSteps(H ? $t(c._steps, r._steps) : void 0);
}), { juxFlipBy: Xl, juxflipby: Jl, fluxBy: Kl, fluxby: Gl } = f(
  ["juxFlipBy", "juxflipby", "fluxBy", "fluxby"],
  function(e, s, n) {
    return n.juxBy(it(e, -e), s);
  }
), Hl = f("jux", function(e, s) {
  return s._juxBy(1, e, s);
}), { juxFlip: Zl, flux: Ql } = f(["juxFlip", "juxflip", "flux"], function(e, s) {
  return s._juxFlipBy(1, e, s);
}), Yl = f("echo", function(e, s, n, o) {
  return o._echoWith(e, s, (c, r) => c.gain(Math.pow(n, r)));
}), tp = f("stut", function(e, s, n, o) {
  return o._echoWith(e, n, (c, r) => c.gain(Math.pow(s, r)));
}), ep = f("hsla", (e, s, n, o, c) => c.color(`hsla(${e}turn,${s * 100}%,${n * 100}%,${o})`)), sp = f("hsl", (e, s, n, o) => o.color(`hsl(${e}turn,${s * 100}%,${n * 100}%)`)), np = f("chop", function(e, s) {
  const o = Array.from({ length: e }, (a, l) => l).map((a) => ({ begin: a / e, end: (a + 1) / e })), c = function(a, l) {
    if ("begin" in a && "end" in a && a.begin !== void 0 && a.end !== void 0) {
      const i = a.end - a.begin;
      l = { begin: a.begin + l.begin * i, end: a.begin + l.end * i };
    }
    return Object.assign({}, a, l);
  }, r = function(a) {
    return zt(o.map((l) => c(a, l)));
  };
  return s.squeezeBind(r).setSteps(H ? lt(e).mulmaybe(s._steps) : void 0);
}), op = f("striate", function(e, s) {
  const o = Array.from({ length: e }, (r, a) => a).map((r) => ({ begin: r / e, end: (r + 1) / e })), c = it(...o);
  return s.set(c)._fast(e).setSteps(H ? lt(e).mulmaybe(s._steps) : void 0);
}), dt = function(e, s, n = 0.5) {
  return s.speed(1 / e * n).unit("c").slow(e);
}, { loopAt: cp, loopat: rp } = f(["loopAt", "loopat"], function(e, s) {
  const n = s._steps ? s._steps.div(e) : void 0;
  return new b((o) => dt(e, s, o.controls._cps).query(o), n);
}), ft = f(
  "slice",
  function(e, s, n) {
    return e.innerBind(
      (o) => s.outerBind(
        (c) => n.outerBind((r) => {
          r = r instanceof Object ? r : { s: r };
          const a = Array.isArray(o) ? o[c] : c / o, l = Array.isArray(o) ? o[c + 1] : (c + 1) / o;
          return B({ begin: a, end: l, _slices: o, ...r });
        })
      )
    ).setSteps(s._steps);
  },
  !1
  // turns off auto-patternification
), ap = f(
  "splice",
  function(e, s, n) {
    const o = ft(e, s, n);
    return new b((c) => {
      const r = c.controls._cps || 1;
      return o.query(c).map(
        (l) => l.withValue((i) => ({
          speed: r / i._slices / l.whole.duration * (i.speed || 1),
          unit: "c",
          ...i
        }))
      );
    }).setSteps(s._steps);
  },
  !1
  // turns off auto-patternification
), ip = f(
  "fit",
  (e) => e.withHaps(
    (s, n) => s.map(
      (o) => o.withValue((c) => {
        const r = ("end" in c ? c.end : 1) - ("begin" in c ? c.begin : 0);
        return {
          ...c,
          speed: (n.controls._cps || 1) / o.whole.duration * r,
          unit: "c"
        };
      })
    )
  )
), { loopAtCps: lp, loopatcps: pp } = f(["loopAtCps", "loopatcps"], function(e, s, n) {
  return dt(e, n, s);
});
let ot = (e) => e < 0.5 ? 1 : 1 - (e - 0.5) / 0.5, ht = (e, s, n) => {
  s = $(s), e = $(e), n = $(n);
  let o = s.fmap((r) => ({ gain: ot(r) })), c = s.fmap((r) => ({ gain: ot(1 - r) }));
  return G(e.mul(o), n.mul(c));
};
b.prototype.xfade = function(e, s) {
  return ht(this, e, s);
};
const z = function(e) {
  const s = function(n, o) {
    const c = $(n).fmap((r) => Array.isArray(r) ? [...r, e] : [r, 1, e]);
    return o ? o.distort(c) : B({}).distort(c);
  };
  return b.prototype[e] = function(n) {
    return s(n, this);
  }, s;
}, up = z("soft"), dp = z("hard"), fp = z("cubic"), hp = z("diode"), mp = z("asym"), yp = z("fold"), wp = z("sinefold"), bp = z("chebyshev"), Pp = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  FXr: Rl,
  FXrel: Nl,
  FXrelease: Il,
  accelerate: Ee,
  activeLabel: ea,
  ad: ll,
  adsr: il,
  amp: Pe,
  analyze: Kn,
  anchor: Ea,
  ar: ul,
  as: zl,
  asym: mp,
  att: Zn,
  attack: Hn,
  bandf: co,
  bandq: io,
  bank: Xn,
  bbexpr: Oo,
  bbst: Bo,
  begin: po,
  bgain: ma,
  binshift: Oi,
  bmod: Fl,
  bp: ao,
  bpa: yc,
  bpattack: mc,
  bpd: _c,
  bpdc: Zc,
  bpdecay: vc,
  bpdepth: Jc,
  bpdepthfreq: Gc,
  bpdepthfrequency: Kc,
  bpe: pc,
  bpenv: lc,
  bpf: ro,
  bpq: lo,
  bpr: Pc,
  bprate: Uc,
  bprelease: Oc,
  bps: Cc,
  bpshape: Hc,
  bpskew: Qc,
  bpsustain: jc,
  bpsync: Xc,
  bus: fa,
  busgain: ha,
  byteBeatExpression: qo,
  byteBeatStartTime: Po,
  ccn: wl,
  ccv: bl,
  ch: Fo,
  channel: Zo,
  channels: Mo,
  chebyshev: bp,
  chop: np,
  chord: Aa,
  chorus: Jn,
  clip: Ui,
  coarse: go,
  color: cl,
  colour: rl,
  comb: $i,
  compressor: Ya,
  compressorAttack: si,
  compressorKnee: ti,
  compressorRatio: ei,
  compressorRelease: ni,
  control: yl,
  cps: Di,
  createParam: Z,
  createParams: al,
  crush: bo,
  ctf: sc,
  ctlNum: gl,
  ctranspose: ca,
  cubic: fp,
  curve: Hi,
  cut: Qo,
  cutoff: ec,
  dec: Yn,
  decay: Qn,
  degree: na,
  delay: vr,
  delayfb: Sr,
  delayfeedback: _r,
  delaysync: Cr,
  delayt: Ar,
  delaytime: Tr,
  deltaSlide: Zi,
  density: li,
  det: zr,
  detune: $r,
  dfb: xr,
  dict: Ca,
  dictionary: ja,
  diode: hp,
  dist: Ha,
  distort: Ga,
  distorttype: Qa,
  distortvol: Za,
  djf: kr,
  drive: jo,
  dry: Pr,
  ds: pl,
  dt: jr,
  duck: Co,
  duckattack: zo,
  duckdepth: Eo,
  duckonset: $o,
  dur: Ki,
  duration: Ji,
  echo: Yl,
  end: uo,
  enhance: Ei,
  env: Ml,
  expression: pi,
  fadeInTime: Fr,
  fadeOutTime: Mr,
  fadeTime: Br,
  fanchor: Mc,
  fft: Gn,
  fit: ip,
  flux: Ql,
  fluxBy: Kl,
  fluxby: Gl,
  fm: Ye,
  fm1: ts,
  fm2: es,
  fm3: ss,
  fm4: ns,
  fm5: os,
  fm6: cs,
  fm7: rs,
  fm8: as,
  fmatt: js,
  fmatt1: Cs,
  fmatt2: Es,
  fmatt3: $s,
  fmatt4: zs,
  fmatt5: qs,
  fmatt6: Os,
  fmatt7: Ps,
  fmatt8: Bs,
  fmattack: bs,
  fmattack1: gs,
  fmattack2: ks,
  fmattack3: vs,
  fmattack4: _s,
  fmattack5: Ss,
  fmattack6: xs,
  fmattack7: Ts,
  fmattack8: As,
  fmdec: tn,
  fmdec1: en,
  fmdec2: sn,
  fmdec3: nn,
  fmdec4: on,
  fmdec5: cn,
  fmdec6: rn,
  fmdec7: an,
  fmdec8: ln,
  fmdecay: Us,
  fmdecay1: Xs,
  fmdecay2: Js,
  fmdecay3: Ks,
  fmdecay4: Gs,
  fmdecay5: Hs,
  fmdecay6: Zs,
  fmdecay7: Qs,
  fmdecay8: Ys,
  fme: ws,
  fmenv: is,
  fmenv1: ls,
  fmenv2: ps,
  fmenv3: us,
  fmenv4: ds,
  fmenv5: fs,
  fmenv6: hs,
  fmenv7: ms,
  fmenv8: ys,
  fmh: Be,
  fmh1: Me,
  fmh2: Fe,
  fmh3: Le,
  fmh4: Ie,
  fmh5: Ne,
  fmh6: Re,
  fmh7: Ve,
  fmh8: We,
  fmi: De,
  fmi1: Ue,
  fmi2: Xe,
  fmi3: Je,
  fmi4: Ke,
  fmi5: Ge,
  fmi6: He,
  fmi7: Ze,
  fmi8: Qe,
  fmrel: Fn,
  fmrel1: Ln,
  fmrel2: In,
  fmrel3: Nn,
  fmrel4: Rn,
  fmrel5: Vn,
  fmrel6: Wn,
  fmrel7: Dn,
  fmrel8: Un,
  fmrelease: Cn,
  fmrelease1: En,
  fmrelease2: $n,
  fmrelease3: zn,
  fmrelease4: qn,
  fmrelease5: On,
  fmrelease6: Pn,
  fmrelease7: Bn,
  fmrelease8: Mn,
  fmsus: gn,
  fmsus1: kn,
  fmsus2: vn,
  fmsus3: _n,
  fmsus4: Sn,
  fmsus5: xn,
  fmsus6: Tn,
  fmsus7: An,
  fmsus8: jn,
  fmsustain: pn,
  fmsustain1: un,
  fmsustain2: dn,
  fmsustain3: fn,
  fmsustain4: hn,
  fmsustain5: mn,
  fmsustain6: yn,
  fmsustain7: wn,
  fmsustain8: bn,
  fmwave: Ms,
  fmwave1: Fs,
  fmwave2: Ls,
  fmwave3: Is,
  fmwave4: Ns,
  fmwave5: Rs,
  fmwave6: Vs,
  fmwave7: Ws,
  fmwave8: Ds,
  fold: yp,
  frameRate: Mi,
  frames: Fi,
  freeze: xi,
  freq: Lr,
  fshift: di,
  fshiftnote: fi,
  fshiftphase: hi,
  ftype: Bc,
  fxr: Vl,
  gain: qe,
  gat: Zr,
  gate: Hr,
  getControlName: V,
  hard: dp,
  harmonic: ra,
  hbrick: Pi,
  hcutoff: fr,
  hold: oo,
  hours: Li,
  hp: mr,
  hpa: hc,
  hpattack: fc,
  hpd: kc,
  hpdc: cr,
  hpdecay: gc,
  hpdepth: er,
  hpdepthfreq: nr,
  hpdepthfrequency: sr,
  hpe: ic,
  hpenv: ac,
  hpf: hr,
  hpq: wr,
  hpr: qc,
  hprate: Yc,
  hprelease: zc,
  hps: Ac,
  hpshape: or,
  hpskew: rr,
  hpsustain: Tc,
  hpsync: tr,
  hresonance: yr,
  hsl: sp,
  hsla: ep,
  hurry: Wl,
  i: je,
  imag: Ci,
  ir: Na,
  irbegin: Wa,
  iresponse: Ra,
  irspeed: Va,
  isControlName: Ft,
  jux: Hl,
  juxBy: Dl,
  juxFlip: Zl,
  juxFlipBy: Xl,
  juxby: Ul,
  juxflipby: Jl,
  kcutoff: wi,
  krush: yi,
  label: sa,
  lbrick: Bi,
  legato: Xi,
  leslie: Qr,
  lfo: Bl,
  lock: Er,
  loop: fo,
  loopAt: cp,
  loopAtCps: lp,
  loopBegin: ho,
  loopEnd: yo,
  loopat: rp,
  loopatcps: pp,
  loopb: mo,
  loope: wo,
  lp: oc,
  lpa: dc,
  lpattack: uc,
  lpd: bc,
  lpdc: Wc,
  lpdecay: wc,
  lpdepth: Ic,
  lpdepthfreq: Rc,
  lpdepthfrequency: Nc,
  lpe: rc,
  lpenv: cc,
  lpf: nc,
  lpq: gr,
  lpr: $c,
  lprate: Fc,
  lprelease: Ec,
  lps: xc,
  lpshape: Vc,
  lpskew: Dc,
  lpsustain: Sc,
  lpsync: Lc,
  lrate: Yr,
  lsize: ta,
  midibend: Al,
  midichan: dl,
  midicmd: ml,
  midimap: fl,
  midiport: hl,
  miditouch: jl,
  minutes: Ii,
  mode: qa,
  mtranspose: oa,
  n: Ae,
  noise: pr,
  note: Ce,
  nrpnn: kl,
  nrpv: vl,
  nudge: la,
  oct: ua,
  octave: pa,
  octaveR: ia,
  octaves: za,
  octer: bi,
  octersub: gi,
  octersubsub: ki,
  offset: $a,
  orbit: da,
  oschost: El,
  oscport: $l,
  overgain: ya,
  overshape: wa,
  pan: ba,
  panchor: Gr,
  panorient: _a,
  panspan: ga,
  pansplay: ka,
  panwidth: va,
  patt: Nr,
  pattack: Ir,
  pcurve: Kr,
  pdec: Vr,
  pdecay: Rr,
  penv: Jr,
  ph: Vo,
  phasdp: Ho,
  phaser: Wo,
  phasercenter: Xo,
  phaserdepth: Ko,
  phaserrate: Ro,
  phasersweep: Do,
  phc: Jo,
  phd: Go,
  phs: Uo,
  pitchJump: Qi,
  pitchJumpTime: Yi,
  polyTouch: Cl,
  postgain: Oe,
  prel: Xr,
  prelease: Ur,
  progNum: _l,
  psus: Dr,
  psustain: Wr,
  pw: Lo,
  pwrate: Io,
  pwsweep: No,
  rdim: Fa,
  real: ji,
  registerControl: t,
  registerMultiControl: j,
  rel: no,
  release: so,
  resonance: br,
  rfade: Ia,
  ring: vi,
  ringdf: Si,
  ringf: _i,
  rlp: Ba,
  room: Oa,
  roomdim: Ma,
  roomfade: La,
  roomlp: Pa,
  roomsize: Da,
  rsize: Ja,
  s: Lt,
  scram: qi,
  scrub: ql,
  scut: Yo,
  seconds: Ni,
  semitone: xa,
  shape: Ka,
  sinefold: wp,
  size: Ua,
  slice: ft,
  slide: Sa,
  smear: zi,
  soft: up,
  songPtr: Ri,
  sound: It,
  source: xe,
  speed: ut,
  splice: ap,
  spread: Or,
  squiz: ri,
  src: Te,
  stackcut: tc,
  stepsPerOctave: aa,
  stretch: oi,
  striate: op,
  stut: tp,
  sus: eo,
  sustain: to,
  sustainpedal: ui,
  sysex: Sl,
  sysexdata: Tl,
  sysexid: xl,
  sz: Xa,
  transient: Ll,
  trem: vo,
  tremolo: ko,
  tremolodepth: So,
  tremolophase: To,
  tremoloshape: Ao,
  tremoloskew: xo,
  tremolosync: _o,
  triode: mi,
  tsdelay: Ai,
  uid: Vi,
  unison: qr,
  unit: ci,
  v: lr,
  val: Wi,
  vel: ze,
  velocity: $e,
  vib: ar,
  vibmod: ur,
  vibrato: ir,
  vmod: dr,
  voice: Ta,
  vowel: ai,
  warp: ne,
  warpatt: re,
  warpattack: ce,
  warpdc: ye,
  warpdec: ie,
  warpdecay: ae,
  warpdepth: he,
  warpenv: _e,
  warpmode: be,
  warprate: fe,
  warprel: de,
  warprelease: ue,
  warpshape: me,
  warpskew: we,
  warpsus: pe,
  warpsustain: le,
  warpsync: Se,
  waveloss: ii,
  wavetablePhaseRand: ve,
  wavetablePosition: Rt,
  wavetableWarp: oe,
  wavetableWarpMode: ge,
  wt: Nt,
  wtatt: Dt,
  wtattack: Wt,
  wtdc: ee,
  wtdec: Xt,
  wtdecay: Ut,
  wtdepth: Yt,
  wtenv: Vt,
  wtphaserand: ke,
  wtrate: Zt,
  wtrel: Ht,
  wtrelease: Gt,
  wtshape: te,
  wtskew: se,
  wtsus: Kt,
  wtsustain: Jt,
  wtsync: Qt,
  xfade: ht,
  xsdelay: Ti,
  zcrush: sl,
  zdelay: nl,
  zmod: el,
  znoise: tl,
  zrand: Gi,
  zzfx: ol
}, Symbol.toStringTag, { value: "Module" }));
function gp(e, s, n = 0.05, o = 0.1, c = 0.1, r = globalThis.setInterval, a = globalThis.clearInterval, l = !0) {
  let i = 0, u = 0, w = 10 ** 4, m = 0.01;
  const _ = (d) => n = d(n);
  c = c || o / 2;
  const k = () => {
    const d = e(), v = d + o + c;
    for (u === 0 && (u = d + m); u < v; )
      u = l ? Math.round(u * w) / w : u, s(u, n, i, d), u += n, i++;
  };
  let S;
  const C = () => {
    y(), k(), S = r(k, o * 1e3);
  }, y = () => {
    S !== void 0 && a(S), S = void 0;
  };
  return { setDuration: _, start: C, stop: () => {
    i = 0, u = 0, y();
  }, pause: () => y(), duration: n, interval: o, getPhase: () => u, minLatency: m };
}
class kp {
  constructor({
    interval: s,
    onSchedule: n,
    onTrigger: o,
    onToggle: c,
    onError: r,
    getTime: a,
    latency: l = 0.1,
    setInterval: i,
    clearInterval: u,
    beforeStart: w
  }) {
    if (o)
      throw new Error(
        "onTrigger has been dropped. use onSchedule(hap, time, cps) instead, see https://codeberg.org/uzu/strudel/pulls/2138"
      );
    this.started = !1, this.beforeStart = w, this.cps = 0.5, this.checkpoint = {
      // new checkpoints are created when there's a change in cps
      cycles: 0,
      // number of cycles when cps was changed
      seconds: 0
      // clock phase when cps was changed
    }, this.num_ticks_since_checkpoint = 0, this.lastTick = 0, this.lastBegin = 0, this.lastEnd = 0, this.getTime = a, this.onToggle = c, this.latency = l, this.clock = gp(
      a,
      // called slightly before each cycle
      (m, _, k, S) => {
        this.num_ticks_since_checkpoint === 0 && (this.checkpoint = {
          cycles: this.lastEnd,
          seconds: m
        }), this.num_ticks_since_checkpoint++;
        try {
          var C = this.lastEnd;
          this.lastBegin = C;
          var y = this.checkpoint.cycles + this.num_ticks_since_checkpoint * _ * this.cps;
          if (this.lastEnd = y, this.lastTick = m, m < S) {
            console.log("skip query: too late");
            return;
          }
          const x = m + _;
          var q = !1;
          do
            if (q = !1, this.pattern.queryArc(C, y, { _cps: this.cps, cyclist: "cyclist" }).filter((d) => d.hasOnset() || d.context.processParts).sort((d, v) => {
              const P = d.part.begin, T = v.part.begin;
              return P.eq(T) ? d.value.cps !== void 0 ? v.value.cps !== void 0 ? 0 : -1 : v.value.cps !== void 0 ? 1 : 0 : P.sub(T);
            }).forEach((d) => {
              const v = (d.part.begin - this.checkpoint.cycles) / this.cps + this.checkpoint.seconds;
              x < v || (n?.(d, v + this.latency, d.value.cps ?? this.cps), d.value.cps !== void 0 && this.cps != d.value.cps && (q = !0, this.cps = d.value.cps, this.num_ticks_since_checkpoint = 0, this.checkpoint = {
                cycles: d.part.begin,
                seconds: v
              }));
            }), q) {
              C = y;
              const v = (x - this.checkpoint.seconds) * this.cps;
              if (y = this.checkpoint.cycles + v, this.lastEnd = y, y < C)
                break;
            }
          while (q);
        } catch (x) {
          pt(x), r?.(x);
        }
      },
      s,
      // duration of each cycle
      0.1,
      0.1,
      i,
      u
    );
  }
  now() {
    if (!this.started)
      return 0;
    const s = this.getTime() - this.lastTick - this.clock.duration;
    return this.lastBegin + s * this.cps;
  }
  setStarted(s) {
    this.started = s, this.onToggle?.(s);
  }
  async start() {
    if (await this.beforeStart?.(), this.checkpoint = {
      cycles: 0,
      seconds: 0
    }, this.num_ticks_since_checkpoint = 0, !this.pattern)
      throw new Error("Scheduler: no pattern set! call .setPattern first.");
    E("[cyclist] start"), this.clock.start(), this.setStarted(!0);
  }
  pause() {
    E("[cyclist] pause"), this.clock.pause(), this.setStarted(!1);
  }
  stop() {
    E("[cyclist] stop"), this.clock.stop(), this.lastEnd = 0, this.setStarted(!1);
  }
  async setPattern(s, n = !1) {
    this.pattern = s, n && !this.started && await this.start();
  }
  setCps(s = 0.5) {
    this.cps !== s && (this.cps = s, this.num_ticks_since_checkpoint = 0);
  }
  log(s, n, o) {
    const c = o.filter((r) => r.hasOnset());
    console.log(`${s.toFixed(4)} - ${n.toFixed(4)} ${Array(c.length).fill("I").join("")}`);
  }
}
class vp {
  constructor({ onSchedule: s, onToggle: n, getTime: o, onTrigger: c }) {
    if (c)
      throw new Error(
        "onTrigger has been dropped. use onSchedule(hap, time, cps) instead, see https://codeberg.org/uzu/strudel/pulls/2138"
      );
    this.started = !1, this.cps = 0.5, this.getTime = o, this.time_at_last_tick_message = 0, this.collator = new qt({ getTargetClockTime: o }), this.onToggle = n, this.latency = 0.1, this.cycle = 0, this.id = Math.round(Date.now() * Math.random()), this.worker = new SharedWorker(new URL(
      /* @vite-ignore */
      "" + new URL("assets/clockworker-ZDiUtESR.js", import.meta.url).href,
      import.meta.url
    )), this.worker.port.start(), this.channel = new BroadcastChannel("strudeltick");
    const r = (l) => {
      const { cps: i, begin: u, end: w, cycle: m, time: _ } = l;
      this.cps = i, this.cycle = m;
      const k = this.collator.calculateOffset(_) + _;
      a(u, w, k), this.time_at_last_tick_message = k;
    }, a = (l, i, u) => {
      if (this.started === !1)
        return;
      this.pattern.queryArc(l, i, { _cps: this.cps, cyclist: "neocyclist" }).forEach((m) => {
        if (m.hasOnset()) {
          const k = Ot(m.whole.begin - this.cycle, this.cps) + u + this.latency;
          s?.(m, k, this.cps);
        }
      });
    };
    this.channel.onmessage = (l) => {
      if (!this.started)
        return;
      const { payload: i, type: u } = l.data;
      switch (u) {
        case "tick":
          r(i);
      }
    };
  }
  sendMessage(s, n) {
    this.worker.port.postMessage({ type: s, payload: n, id: this.id });
  }
  now() {
    const s = (this.getTime() - this.time_at_last_tick_message) * this.cps;
    return this.cycle + s;
  }
  setCps(s = 1) {
    this.sendMessage("cpschange", { cps: s });
  }
  setCycle(s) {
    this.sendMessage("setcycle", { cycle: s });
  }
  setStarted(s) {
    this.sendMessage("toggle", { started: s }), this.started = s, this.onToggle?.(s);
  }
  start() {
    E("[cyclist] start"), this.setStarted(!0);
  }
  stop() {
    E("[cyclist] stop"), this.collator.reset(), this.setStarted(!1);
  }
  setPattern(s, n = !1) {
    this.pattern = s, n && !this.started && this.start();
  }
  log(s, n, o) {
    const c = o.filter((r) => r.hasOnset());
    console.log(`${s.toFixed(4)} - ${n.toFixed(4)} ${Array(c.length).fill("I").join("")}`);
  }
}
const _p = async (...e) => {
  const s = await Promise.allSettled(e), n = s.filter((o) => o.status === "fulfilled").map((o) => o.value);
  return s.forEach((o, c) => {
    o.status === "rejected" && console.warn(`evalScope: module with index ${c} could not be loaded:`, o.reason);
  }), n.forEach((o) => {
    Object.entries(o).forEach(([c, r]) => {
      globalThis[c] = r, Pt[c] = r;
    });
  }), n;
};
function Sp(e, s = {}) {
  const { wrapExpression: n = !0, wrapAsync: o = !0 } = s;
  n && (e = `{${e}}`), o && (e = `(async ()=>${e})()`);
  const c = `"use strict";return (${e})`;
  return Function(c)();
}
const xp = async (e, s, n) => {
  let o = {};
  if (s) {
    const a = s(e, n);
    e = a.output, o = a;
  }
  return { mode: "javascript", pattern: await Sp(e, { wrapExpression: !!s }), meta: o };
};
let J, mt, yt, wt, bt;
function Bp() {
  if (!J)
    throw new Error("no time set! use setTime to define a time source");
  return J();
}
function ct(e) {
  J = e;
}
let K;
function gt() {
  if (!K)
    throw new Error("no clockTime set! use setClockTime to define a time source");
  return K();
}
function rt(e) {
  K = e;
}
function Tp(e) {
  mt = e;
}
function Mp() {
  return mt?.();
}
function Ap(e) {
  yt = e;
}
function Fp() {
  return yt;
}
function jp(e) {
  wt = e;
}
function Lp() {
  return wt;
}
function Cp(e) {
  bt = !!e;
}
function Ip() {
  return bt;
}
function Np({
  onSchedule: e,
  defaultOutput: s,
  onEvalError: n,
  beforeEval: o,
  beforeStart: c,
  afterEval: r,
  getTime: a,
  transpiler: l,
  onToggle: i,
  editPattern: u,
  onUpdateState: w,
  sync: m = !1,
  setInterval: _,
  clearInterval: k,
  id: S,
  mondo: C = !1
}) {
  if (s)
    throw new Error(
      "defaultOutput has been removed. use onSchedule(hap, time, cps) instead. see https://codeberg.org/uzu/strudel/pulls/2138/"
    );
  const y = {
    schedulerError: void 0,
    evalError: void 0,
    code: "// LOADING",
    activeCode: "// LOADING",
    pattern: void 0,
    miniLocations: [],
    widgets: [],
    pending: !1,
    started: !1
  }, q = {
    id: S
  }, x = (p) => {
    Object.assign(y, p), y.isDirty = y.code !== y.activeCode, y.error = y.evalError || y.schedulerError, w?.(y);
  }, M = {
    onSchedule: Ep({ onSchedule: e }),
    getTime: a,
    onToggle: (p) => {
      x({ started: p }), Cp(p), i?.(p), p || Bt();
    },
    setInterval: _,
    clearInterval: k,
    beforeStart: c
  }, d = m && typeof SharedWorker < "u" ? new vp(M) : new kp(M);
  jp(M.onSchedule), Tp(() => d.cps);
  let v = {}, P = 0, T;
  const Y = function() {
    return v = {}, P = 0, T = void 0, A;
  };
  function tt(p) {
    return p._Pattern ? p.__pure : p;
  }
  const et = async (p, h = !0) => (p = u?.(p) || p, await d.setPattern(p, h), Ap(p), p);
  ct(() => d.now()), rt(() => d.getTime());
  const kt = () => d.stop(), vt = () => d.start(), _t = () => d.pause(), St = () => d.toggle(), D = (p) => (d.setCps(tt(p)), A), st = (p) => (d.setCps(tt(p) / 60), A);
  let I = [];
  const xt = function(p) {
    return I.push(p), A;
  }, Tt = function(p) {
    return T = p, A;
  }, At = () => {
    b.prototype.p = function(h) {
      return typeof h == "string" && (h.startsWith("_") || h.endsWith("_")) ? A : (h.includes("$") && (h = `${h}${P}`, P++), v[h] = this, this);
    }, b.prototype.q = function(h) {
      return A;
    };
    try {
      for (let h = 1; h < 10; ++h)
        Object.defineProperty(b.prototype, `d${h}`, {
          get() {
            return this.p(h);
          },
          configurable: !0
        }), Object.defineProperty(b.prototype, `p${h}`, {
          get() {
            return this.p(h);
          },
          configurable: !0
        }), b.prototype[`q${h}`] = A;
    } catch (h) {
      console.warn("injectPatternMethods: error:", h);
    }
    const p = f("cpm", function(h, U) {
      return U._fast(h / 60 / d.cps);
    });
    return _p({
      all: xt,
      each: Tt,
      hush: Y,
      cpm: p,
      setCps: D,
      setcps: D,
      setCpm: st,
      setcpm: st
    });
  };
  return { scheduler: d, evaluate: async (p, h = !0, U = !0) => {
    if (!p)
      throw new Error("no code to evaluate");
    try {
      x({ code: p, pending: !0 }), await At(), ct(() => d.now()), rt(() => d.getTime()), await o?.({ code: p }), I = [], U && Y(), C && (p = `mondolang\`${p}\``);
      let { pattern: g, meta: N } = await xp(p, l, q);
      if (Object.keys(v).length) {
        let O = [], R = !1;
        for (const [F, jt] of Object.entries(v)) {
          const nt = F.length > 1 && F.startsWith("S");
          if (nt && R === !1 && (O = [], R = !0), !R || R && nt) {
            const Ct = jt.withState((Et) => Et.setControls({ id: F }));
            O.push(Ct);
          }
        }
        T && (O = O.map((F) => T(F))), g = G(...O);
      } else T && (g = T(g));
      if (I.length)
        for (const O of I)
          g = O(g);
      return Mt(g) || (g = A), E("[eval] code updated"), g = await et(g, h), x({
        miniLocations: N?.miniLocations || [],
        widgets: N?.widgets || [],
        sliders: N?.sliders || [],
        activeCode: p,
        pattern: g,
        evalError: void 0,
        schedulerError: void 0,
        pending: !1
      }), r?.({ code: p, pattern: g, meta: N }), g;
    } catch (g) {
      E(`[eval] error: ${g.message}`, "error"), console.error(g), x({ evalError: g, pending: !1 }), n?.(g);
    }
  }, start: vt, stop: kt, pause: _t, setCps: D, setPattern: et, setCode: (p) => x({ code: p }), toggle: St, state: y };
}
const Ep = ({ onSchedule: e }) => async (s, n, o) => {
  try {
    (!s.context.onSchedule || !s.context.dominantSchedule) && await e(s, n, o), s.context.onSchedule && await s.context.onSchedule(s, n, o);
  } catch (c) {
    pt(c, "getSchedule");
  }
};
let W;
try {
  W = window?.speechSynthesis;
} catch {
  console.warn("cannot use window: not in browser?");
}
let at = W?.getVoices();
function $p(e, s, n) {
  W.cancel();
  const o = new SpeechSynthesisUtterance(e);
  o.lang = s, at = W.getVoices();
  const c = at.filter((r) => r.lang.includes(s));
  typeof n == "number" ? o.voice = c[n % c.length] : typeof n == "string" && (o.voice = c.find((r) => r.name === r)), speechSynthesis.speak(o);
}
const Rp = f("speak", function(e, s, n) {
  return n.onSchedule((o) => {
    $p(o.value, e, s);
  });
}), Vp = function(e, s = {}) {
  const n = document.getElementById("code"), o = "background-image:url(" + e + ");background-size:contain;";
  n.style = o;
  const { className: c } = n, r = (i, u) => {
    ({
      style: () => n.style = o + ";" + u,
      className: () => n.className = u + " " + c
    })[i]();
  }, a = Object.entries(s).filter(([i, u]) => typeof u == "function");
  Object.entries(s).filter(([i, u]) => typeof u == "string").forEach(([i, u]) => r(i, u)), a.length;
}, Wp = () => {
  const e = document.getElementById("code");
  e && (e.style = "");
};
b.prototype.onTrigger = function(e, s = !0) {
  return console.warn("onTrigger is deprecated.. use onSchedule(hap, time, cps) instead"), this.onSchedule((n, o, c) => {
    const r = gt();
    return e(n, r, c, o);
  }, s);
};
b.prototype.onTriggerTime = function(e) {
  return this.onSchedule((s, n) => {
    const o = n - gt();
    setTimeout(() => {
      e(s);
    }, o * 1e3);
  }, !1);
};
export {
  kp as Cyclist,
  Rl as FXr,
  Nl as FXrel,
  Il as FXrelease,
  Ee as accelerate,
  ea as activeLabel,
  ll as ad,
  il as adsr,
  Pe as amp,
  Kn as analyze,
  Ea as anchor,
  ul as ar,
  zl as as,
  mp as asym,
  Zn as att,
  Hn as attack,
  Vp as backgroundImage,
  co as bandf,
  io as bandq,
  Xn as bank,
  Oo as bbexpr,
  Bo as bbst,
  po as begin,
  ma as bgain,
  Oi as binshift,
  Fl as bmod,
  ao as bp,
  yc as bpa,
  mc as bpattack,
  _c as bpd,
  Zc as bpdc,
  vc as bpdecay,
  Jc as bpdepth,
  Gc as bpdepthfreq,
  Kc as bpdepthfrequency,
  pc as bpe,
  lc as bpenv,
  ro as bpf,
  lo as bpq,
  Pc as bpr,
  Uc as bprate,
  Oc as bprelease,
  Cc as bps,
  Hc as bpshape,
  Qc as bpskew,
  jc as bpsustain,
  Xc as bpsync,
  fa as bus,
  ha as busgain,
  qo as byteBeatExpression,
  Po as byteBeatStartTime,
  wl as ccn,
  bl as ccv,
  Fo as ch,
  Zo as channel,
  Mo as channels,
  bp as chebyshev,
  np as chop,
  Aa as chord,
  Jn as chorus,
  Wp as cleanupUi,
  Ui as clip,
  go as coarse,
  cl as color,
  rl as colour,
  $i as comb,
  Ya as compressor,
  si as compressorAttack,
  ti as compressorKnee,
  ei as compressorRatio,
  ni as compressorRelease,
  yl as control,
  Pp as controls,
  Di as cps,
  gp as createClock,
  Z as createParam,
  al as createParams,
  bo as crush,
  sc as ctf,
  gl as ctlNum,
  ca as ctranspose,
  fp as cubic,
  Hi as curve,
  Qo as cut,
  ec as cutoff,
  Yn as dec,
  Qn as decay,
  na as degree,
  vr as delay,
  Sr as delayfb,
  _r as delayfeedback,
  Cr as delaysync,
  Ar as delayt,
  Tr as delaytime,
  Zi as deltaSlide,
  li as density,
  zr as det,
  $r as detune,
  xr as dfb,
  Ca as dict,
  ja as dictionary,
  hp as diode,
  Ha as dist,
  Ga as distort,
  Qa as distorttype,
  Za as distortvol,
  kr as djf,
  jo as drive,
  Pr as dry,
  pl as ds,
  jr as dt,
  Co as duck,
  zo as duckattack,
  Eo as duckdepth,
  $o as duckonset,
  Ki as dur,
  Ji as duration,
  Yl as echo,
  uo as end,
  Ei as enhance,
  Ml as env,
  _p as evalScope,
  xp as evaluate,
  pi as expression,
  Fr as fadeInTime,
  Mr as fadeOutTime,
  Br as fadeTime,
  Mc as fanchor,
  Gn as fft,
  ip as fit,
  Ql as flux,
  Kl as fluxBy,
  Gl as fluxby,
  Ye as fm,
  ts as fm1,
  es as fm2,
  ss as fm3,
  ns as fm4,
  os as fm5,
  cs as fm6,
  rs as fm7,
  as as fm8,
  js as fmatt,
  Cs as fmatt1,
  Es as fmatt2,
  $s as fmatt3,
  zs as fmatt4,
  qs as fmatt5,
  Os as fmatt6,
  Ps as fmatt7,
  Bs as fmatt8,
  bs as fmattack,
  gs as fmattack1,
  ks as fmattack2,
  vs as fmattack3,
  _s as fmattack4,
  Ss as fmattack5,
  xs as fmattack6,
  Ts as fmattack7,
  As as fmattack8,
  tn as fmdec,
  en as fmdec1,
  sn as fmdec2,
  nn as fmdec3,
  on as fmdec4,
  cn as fmdec5,
  rn as fmdec6,
  an as fmdec7,
  ln as fmdec8,
  Us as fmdecay,
  Xs as fmdecay1,
  Js as fmdecay2,
  Ks as fmdecay3,
  Gs as fmdecay4,
  Hs as fmdecay5,
  Zs as fmdecay6,
  Qs as fmdecay7,
  Ys as fmdecay8,
  ws as fme,
  is as fmenv,
  ls as fmenv1,
  ps as fmenv2,
  us as fmenv3,
  ds as fmenv4,
  fs as fmenv5,
  hs as fmenv6,
  ms as fmenv7,
  ys as fmenv8,
  Be as fmh,
  Me as fmh1,
  Fe as fmh2,
  Le as fmh3,
  Ie as fmh4,
  Ne as fmh5,
  Re as fmh6,
  Ve as fmh7,
  We as fmh8,
  De as fmi,
  Ue as fmi1,
  Xe as fmi2,
  Je as fmi3,
  Ke as fmi4,
  Ge as fmi5,
  He as fmi6,
  Ze as fmi7,
  Qe as fmi8,
  Fn as fmrel,
  Ln as fmrel1,
  In as fmrel2,
  Nn as fmrel3,
  Rn as fmrel4,
  Vn as fmrel5,
  Wn as fmrel6,
  Dn as fmrel7,
  Un as fmrel8,
  Cn as fmrelease,
  En as fmrelease1,
  $n as fmrelease2,
  zn as fmrelease3,
  qn as fmrelease4,
  On as fmrelease5,
  Pn as fmrelease6,
  Bn as fmrelease7,
  Mn as fmrelease8,
  gn as fmsus,
  kn as fmsus1,
  vn as fmsus2,
  _n as fmsus3,
  Sn as fmsus4,
  xn as fmsus5,
  Tn as fmsus6,
  An as fmsus7,
  jn as fmsus8,
  pn as fmsustain,
  un as fmsustain1,
  dn as fmsustain2,
  fn as fmsustain3,
  hn as fmsustain4,
  mn as fmsustain5,
  yn as fmsustain6,
  wn as fmsustain7,
  bn as fmsustain8,
  Ms as fmwave,
  Fs as fmwave1,
  Ls as fmwave2,
  Is as fmwave3,
  Ns as fmwave4,
  Rs as fmwave5,
  Vs as fmwave6,
  Ws as fmwave7,
  Ds as fmwave8,
  yp as fold,
  Mi as frameRate,
  Fi as frames,
  xi as freeze,
  Lr as freq,
  di as fshift,
  fi as fshiftnote,
  hi as fshiftphase,
  Bc as ftype,
  Vl as fxr,
  qe as gain,
  Zr as gat,
  Hr as gate,
  gt as getClockTime,
  V as getControlName,
  Mp as getCps,
  Ip as getIsStarted,
  Fp as getPattern,
  Ep as getSchedule,
  Lp as getScheduleFunc,
  Bp as getTime,
  dp as hard,
  ra as harmonic,
  Pi as hbrick,
  fr as hcutoff,
  oo as hold,
  Li as hours,
  mr as hp,
  hc as hpa,
  fc as hpattack,
  kc as hpd,
  cr as hpdc,
  gc as hpdecay,
  er as hpdepth,
  nr as hpdepthfreq,
  sr as hpdepthfrequency,
  ic as hpe,
  ac as hpenv,
  hr as hpf,
  wr as hpq,
  qc as hpr,
  Yc as hprate,
  zc as hprelease,
  Ac as hps,
  or as hpshape,
  rr as hpskew,
  Tc as hpsustain,
  tr as hpsync,
  yr as hresonance,
  sp as hsl,
  ep as hsla,
  Wl as hurry,
  je as i,
  Ci as imag,
  Na as ir,
  Wa as irbegin,
  Ra as iresponse,
  Va as irspeed,
  Ft as isControlName,
  Hl as jux,
  Dl as juxBy,
  Zl as juxFlip,
  Xl as juxFlipBy,
  Ul as juxby,
  Jl as juxflipby,
  wi as kcutoff,
  yi as krush,
  sa as label,
  Bi as lbrick,
  Xi as legato,
  Qr as leslie,
  Bl as lfo,
  Er as lock,
  fo as loop,
  cp as loopAt,
  lp as loopAtCps,
  ho as loopBegin,
  yo as loopEnd,
  rp as loopat,
  pp as loopatcps,
  mo as loopb,
  wo as loope,
  oc as lp,
  dc as lpa,
  uc as lpattack,
  bc as lpd,
  Wc as lpdc,
  wc as lpdecay,
  Ic as lpdepth,
  Rc as lpdepthfreq,
  Nc as lpdepthfrequency,
  rc as lpe,
  cc as lpenv,
  nc as lpf,
  gr as lpq,
  $c as lpr,
  Fc as lprate,
  Ec as lprelease,
  xc as lps,
  Vc as lpshape,
  Dc as lpskew,
  Sc as lpsustain,
  Lc as lpsync,
  Yr as lrate,
  ta as lsize,
  Al as midibend,
  dl as midichan,
  ml as midicmd,
  fl as midimap,
  hl as midiport,
  jl as miditouch,
  Ii as minutes,
  qa as mode,
  oa as mtranspose,
  Ae as n,
  pr as noise,
  Ce as note,
  kl as nrpnn,
  vl as nrpv,
  la as nudge,
  ua as oct,
  pa as octave,
  ia as octaveR,
  za as octaves,
  bi as octer,
  gi as octersub,
  ki as octersubsub,
  $a as offset,
  da as orbit,
  El as oschost,
  $l as oscport,
  ya as overgain,
  wa as overshape,
  ba as pan,
  Gr as panchor,
  _a as panorient,
  ga as panspan,
  ka as pansplay,
  va as panwidth,
  Nr as patt,
  Ir as pattack,
  Kr as pcurve,
  Vr as pdec,
  Rr as pdecay,
  Jr as penv,
  Vo as ph,
  Ho as phasdp,
  Wo as phaser,
  Xo as phasercenter,
  Ko as phaserdepth,
  Ro as phaserrate,
  Do as phasersweep,
  Jo as phc,
  Go as phd,
  Uo as phs,
  Qi as pitchJump,
  Yi as pitchJumpTime,
  Cl as polyTouch,
  Oe as postgain,
  Xr as prel,
  Ur as prelease,
  _l as progNum,
  Dr as psus,
  Wr as psustain,
  Lo as pw,
  Io as pwrate,
  No as pwsweep,
  Fa as rdim,
  ji as real,
  t as registerControl,
  j as registerMultiControl,
  no as rel,
  so as release,
  Np as repl,
  br as resonance,
  Ia as rfade,
  vi as ring,
  Si as ringdf,
  _i as ringf,
  Ba as rlp,
  Oa as room,
  Ma as roomdim,
  La as roomfade,
  Pa as roomlp,
  Da as roomsize,
  Ja as rsize,
  Lt as s,
  qi as scram,
  ql as scrub,
  Yo as scut,
  Ni as seconds,
  xa as semitone,
  rt as setClockTime,
  Tp as setCpsFunc,
  Cp as setIsStarted,
  Ap as setPattern,
  jp as setScheduleFunc,
  ct as setTime,
  Ka as shape,
  wp as sinefold,
  Ua as size,
  ft as slice,
  Sa as slide,
  zi as smear,
  up as soft,
  Ri as songPtr,
  It as sound,
  xe as source,
  Rp as speak,
  ut as speed,
  ap as splice,
  Or as spread,
  ri as squiz,
  Te as src,
  tc as stackcut,
  aa as stepsPerOctave,
  oi as stretch,
  op as striate,
  tp as stut,
  eo as sus,
  to as sustain,
  ui as sustainpedal,
  Sl as sysex,
  Tl as sysexdata,
  xl as sysexid,
  Xa as sz,
  Ll as transient,
  vo as trem,
  ko as tremolo,
  So as tremolodepth,
  To as tremolophase,
  Ao as tremoloshape,
  xo as tremoloskew,
  _o as tremolosync,
  mi as triode,
  Ai as tsdelay,
  Vi as uid,
  qr as unison,
  ci as unit,
  lr as v,
  Wi as val,
  ze as vel,
  $e as velocity,
  ar as vib,
  ur as vibmod,
  ir as vibrato,
  dr as vmod,
  Ta as voice,
  ai as vowel,
  ne as warp,
  re as warpatt,
  ce as warpattack,
  ye as warpdc,
  ie as warpdec,
  ae as warpdecay,
  he as warpdepth,
  _e as warpenv,
  be as warpmode,
  fe as warprate,
  de as warprel,
  ue as warprelease,
  me as warpshape,
  we as warpskew,
  pe as warpsus,
  le as warpsustain,
  Se as warpsync,
  ii as waveloss,
  ve as wavetablePhaseRand,
  Rt as wavetablePosition,
  oe as wavetableWarp,
  ge as wavetableWarpMode,
  Nt as wt,
  Dt as wtatt,
  Wt as wtattack,
  ee as wtdc,
  Xt as wtdec,
  Ut as wtdecay,
  Yt as wtdepth,
  Vt as wtenv,
  ke as wtphaserand,
  Zt as wtrate,
  Ht as wtrel,
  Gt as wtrelease,
  te as wtshape,
  se as wtskew,
  Kt as wtsus,
  Jt as wtsustain,
  Qt as wtsync,
  ht as xfade,
  Ti as xsdelay,
  sl as zcrush,
  nl as zdelay,
  el as zmod,
  tl as znoise,
  Gi as zrand,
  ol as zzfx
};
