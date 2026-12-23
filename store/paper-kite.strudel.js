// Superstrudel v1 {"graph":{"format":"threets","version":1,"nodes":[{"id":"923ccdf6-1494-44b8-98cc-f6527b7e9f23","name":"Pizzicato","position":[-47,21,0],"notes":[{"title":"Pizzicato","content":""}],"faces":[],"media":[],"display":{"look":"note","showName":true,"activeNote":0,"activeMedia":-1,"mediaOrder":[],"activeFace":-1,"edgeOrder":[],"faceOrder":[],"noteOrder":[0],"defaultOrder":[0,1],"color":"#5c502e","visible":true}},{"id":"577104a2-a7b1-4593-8ae1-17008b347528","name":"Flute Melody","position":[1,21,0],"notes":[{"title":"Flute Melody","content":""}],"faces":[],"media":[],"display":{"look":"note","showName":true,"activeNote":0,"activeMedia":-1,"mediaOrder":[],"activeFace":-1,"edgeOrder":[],"faceOrder":[],"noteOrder":[0],"defaultOrder":[0,1],"color":"#4c5436","visible":true}},{"id":"50b1b30b-4ab3-4afa-a661-2101859ef801","name":"Bass","position":[49,21,0],"notes":[{"title":"Bass","content":""}],"faces":[],"media":[],"display":{"look":"note","showName":true,"activeNote":0,"activeMedia":-1,"mediaOrder":[],"activeFace":-1,"edgeOrder":[],"faceOrder":[],"noteOrder":[0],"defaultOrder":[0,1],"color":"#384357","visible":true}},{"id":"548f0dc4-506f-4497-80ce-a4a47ba23781","name":"Strummed Chords","position":[-47,-22,0],"notes":[{"title":"Strummed Chords","content":""}],"faces":[],"media":[],"display":{"look":"note","showName":true,"activeNote":0,"activeMedia":-1,"mediaOrder":[],"activeFace":-1,"edgeOrder":[],"faceOrder":[],"noteOrder":[0],"defaultOrder":[0,1],"color":"#63443a","visible":true}},{"id":"f18d38da-edce-4d23-b607-f4239e3fc37f","name":"Pad and Bells","position":[1,-22,0],"notes":[{"title":"Pad and Bells","content":""}],"faces":[],"media":[],"display":{"look":"note","showName":true,"activeNote":0,"activeMedia":-1,"mediaOrder":[],"activeFace":-1,"edgeOrder":[],"faceOrder":[],"noteOrder":[0],"defaultOrder":[0,1],"color":"#504263","visible":true}},{"id":"693ed7c2-34d8-45e2-af51-31af79c567b3","name":"Drums","position":[49,-22,0],"notes":[{"title":"Drums","content":""}],"faces":[],"media":[],"display":{"look":"note","showName":true,"activeNote":0,"activeMedia":-1,"mediaOrder":[],"activeFace":-1,"edgeOrder":[],"faceOrder":[],"noteOrder":[0],"defaultOrder":[0,1],"color":"#354b41","visible":true}}],"edges":[],"containers":[],"sequenceEdges":[],"selected":[]},"bpm":132,"camera":{"view":"2d","plane":"xy","offset":0,"flat":{"position":[0,60,80],"target":[0,60,0],"zoom":0.93046},"spatial":{"position":[1,0,80],"target":[1,0,0],"zoom":1.15}},"setupStart":19,"setupLength":1321,"offsets":[{"start":1369,"end":2801,"title":"Pizzicato","id":"923ccdf6-1494-44b8-98cc-f6527b7e9f23"},{"start":2833,"end":4184,"title":"Flute Melody","id":"577104a2-a7b1-4593-8ae1-17008b347528"},{"start":4216,"end":5119,"title":"Bass","id":"50b1b30b-4ab3-4afa-a661-2101859ef801"},{"start":5151,"end":5572,"title":"Strummed Chords","id":"548f0dc4-506f-4497-80ce-a4a47ba23781"},{"start":5604,"end":6693,"title":"Pad and Bells","id":"f18d38da-edce-4d23-b607-f4239e3fc37f"},{"start":6725,"end":7864,"title":"Drums","id":"693ed7c2-34d8-45e2-af51-31af79c567b3"}]}
setcps(132 / 240);
// Paper Kite
// Original 52-bar instrumental in D minor, with a brighter F major chorus.
// One Strudel cycle is one 4/4 bar. The swung figures use 12 steps to a bar.
const form = [
  ['intro', 4], ['verse', 8], ['chorus', 8], ['turnaround', 4],
  ['reprise', 8], ['bridge', 8], ['finalChorus', 8], ['outro', 4]
];
const repeats = { reprise: 'verse', finalChorus: 'chorus' };
const song = parts => arrange(...form.map(([section, bars]) =>
  [bars, parts[section] ?? parts[repeats[section]] ?? silence]
));

// Dm(add9) and Bbmaj7 color the verse. Ebmaj7 is borrowed in the chorus.
const harmony = song({
  intro: note("<[d3,f3,a3,e4] [bb2,f3,a3,d4] [g2,f3,bb3,d4] [a2,g3,c#4,e4]>"),
  verse: note(`<
    [d3,f3,a3,e4] [bb2,f3,a3,d4] [g2,f3,bb3,d4] [a2,g3,c#4,e4]
    [d3,f3,a3,c4] [a2,f3,a3,c4] [bb2,f3,a3,d4] [a2,g3,c#4,bb4]
  >`),
  chorus: note(`<
    [c3,f3,a3,g4] [e3,g3,c4,e4] [g2,f3,bb3,d4] [bb2,g3,bb3,d4]
    [d3,f3,a3,c4] [eb3,g3,bb3,d4] [bb2,f3,c4,d4] [a2,g3,c#4,e4]
  >`),
  turnaround: note("<[d3,f3,a3,e4] [c3,e3,g3,a3] [bb2,g3,bb3,d4] [[a2,g3,d4,e4] [a2,g3,c#4,e4]]>"),
  bridge: note(`<
    [g2,bb3,d4,a4] [f2,g3,bb3,d4] [eb3,g3,bb3,d4] [a2,g3,c#4,e4]
    [bb2,f3,a3,d4] [c3,e3,g3,a3] [g2,f3,bb3,d4] [a2,g3,c#4,bb4]
  >`),
  outro: note("<[d3,f3,a3,e4] [bb2,f3,a3,d4] [a2,g3,c#4,bb4] [d3,f3,a3,e4]>")
});
const __ss_part_0 = () => (
// D minor arpeggio with a six-note answer in the turnaround.
song({
  intro: note(`<
    [d4@2 ~@2 a4@2 f4@3 ~ e4@2] [bb3@2 ~@2 f4@2 a4@2 d4@3 ~]
    [g3@2 ~@2 d4@2 bb4@2 a4@2 g4@2] [a3@2 ~@2 e4@2 g4@2 c#5@2 ~@2]
  >`),
  verse: note(`<
    [d4@2 ~@2 a4@2 f4@3 ~ e4@2] [bb3@2 ~@2 f4@2 a4@2 d4@3 ~]
    [g3@2 ~@2 d4@2 bb4@2 a4@2 g4@2] [a3@2 ~@2 e4@2 g4@3 ~ c#4@2]
    [d4@2 ~@2 a4@2 c5@3 ~ f4@2] [a3@2 ~@2 c4@2 f4@2 a4@3 ~]
    [bb3@2 ~@2 f4@2 a4@2 c5@2 d5@2] [a3@2 ~@2 e4@2 bb4@2 c#5@2 ~@2]
  >`),
  chorus: note(`<
    [f4@3 ~ c5@2 a4@2 ~@2 g4@2] [e4@3 ~ c5@2 g4@2 ~@2 e4@2]
    [g4@3 ~ d5@2 bb4@2 ~@2 f4@2] [bb3@3 ~ f4@2 g4@2 ~@2 d4@2]
    [d4@3 ~ a4@2 c5@2 ~@2 f4@2] [eb4@3 ~ bb4@2 d5@2 ~@2 g4@2]
    [bb3@3 ~ f4@2 c5@2 ~@2 d5@2] [a3@3 ~ e4@2 g4@2 ~@2 c#5@2]
  >`),
  turnaround: note(`<
    [d5@2 a4@2 f4@2 e4@2 f4@2 a4@2] [c5@2 g4@2 e4@2 d4@2 e4@2 g4@2]
    [bb4@2 f4@2 d4@2 c4@2 d4@2 f4@2] [a4@2 g4@2 e4@2 d4@2 c#4@2 ~@2]
  >`),
  bridge: note(`<
    [g3@4 d4@2 a4@4 ~@2] [f3@4 bb3@2 d4@4 ~@2]
    [eb3@4 bb3@2 g4@4 ~@2] [a3@4 e4@2 c#4@4 ~@2]
    [bb3@4 f4@2 a4@4 ~@2] [c4@4 g4@2 a4@4 ~@2]
    [g3@4 d4@2 f4@4 ~@2] [a3@4 e4@2 g4@2 c#5@2 ~@2]
  >`),
  outro: note(`<
    [d4@2 ~@2 a4@2 f4@3 ~ e4@2] [bb3@2 ~@2 f4@2 a4@2 d4@3 ~]
    [a3@2 ~@2 e4@2 bb4@2 c#5@2 ~@2] [[d4,f4,a4,e5]@8 ~@4]
  >`)
})
  .s("triangle").attack(.003).decay(.14).sustain(.09).release(.09)
  .fm(.75).fmh(2).fmdecay(.055).fmsustain(0).gain(.29).room(.18)
);
const __ss_part_1 = () => (
// The verse leaves space on beat one. The chorus answers with a higher hook.
song({
  intro: note(`<
    [~] [~]
    [~@8 d5@2 c5@2] [a4@4 ~@8]
  >`),
  verse: note(`<
    [~@3 f4@1 a4@2 e5@4 d5@2] [bb4@4 a4@2 f4@4 ~@2]
    [~@1 g4@2 bb4@3 d5@2 c5@3 ~] [e5@3 c#5@1 bb4@2 a4@4 ~@2]
    [~@2 a4@2 c5@2 d5@3 f5@2 ~] [e5@4 c5@2 a4@3 g4@2 ~]
    [bb4@3 d5@1 f5@2 c5@3 bb4@2 ~] [a4@3 bb4@1 c#5@2 e5@4 ~@2]
  >`),
  chorus: note(`<
    [c5@3 ~ a4@2 g4@2 a4@2 c5@2] [g5@4 e5@2 d5@2 c5@3 ~]
    [bb4@3 d5@1 f5@2 d5@3 bb4@2 ~] [g5@4 f5@2 d5@2 c5@2 ~@2]
    [a4@3 ~ c5@2 d5@2 f5@3 ~] [g5@5 f5 ~@2 eb5@3 ~]
    [d5@3 bb4@1 c5@2 f5@4 eb5@2] [e5@3 c#5@1 b4@2 a4@4 ~@2]
  >`),
  reprise: note(`<
    [~@3 f4@1 a4@2 e5@4 f5@2] [d5@4 c5@2 bb4@4 ~@2]
    [~@1 g4@2 bb4@3 d5@2 f5@3 ~] [e5@3 c#5@1 bb4@2 a4@4 ~@2]
    [~@2 f4@2 a4@2 c5@3 d5@2 ~] [e5@4 c5@2 a4@3 g4@2 ~]
    [bb4@3 d5@1 f5@2 e5@3 d5@2 ~] [c#5@3 bb4@1 a4@2 e5@4 ~@2]
  >`),
  bridge: note(`<
    [d5@8 bb4@4] [~@2 g4@4 a4@2 bb4@4]
    [g4@6 bb4@4 c5@2] [c#5@6 e5@4 ~@2]
    [f5@8 d5@4] [~@2 e5@4 g5@2 a5@4]
    [bb5@4 a5@2 f5@4 d5@2] [e5@4 c#5@2 a4@4 ~@2]
  >`),
  outro: note(`<
    [d5@3 e5@1 f5@2 a5@4 ~@2] [f5@4 d5@2 c5@4 ~@2]
    [bb4@3 g4@1 e4@2 c#5@4 ~@2] [d5@8 ~@4]
  >`)
})
  .s("sine").fm(.38).fmh(2).attack(.014).decay(.14).sustain(.80)
  .release(.095).vib(4.5).vibmod(.08).gain(.38).room(.16)
);
const __ss_part_2 = () => (
song({
  intro: note(`<
    [~] [~]
    [~] [~@8 e2@2 a2@2]
  >`),
  verse: note(`<
    [d2@5 ~ a2@4 ~@2] [bb1@5 ~ f2@4 a2@2]
    [g2@5 ~ d2@4 ~@2] [a2@5 ~ e2@4 c#2@2]
    [d2@5 ~ a2@4 c3@2] [a2@5 ~ c3@4 a2@2]
    [bb1@5 ~ f2@4 g2@2] [a2@5 ~ e2@4 c#2@2]
  >`),
  chorus: note(`<
    [f2@4 c3@2 f2@3 a2@3] [e2@4 g2@2 c3@3 e2@3]
    [g2@4 d2@2 g2@3 a2@3] [bb2@4 f2@2 g2@3 c3@3]
    [d2@4 a2@2 d3@3 c3@3] [eb2@4 bb2@2 eb3@3 d3@3]
    [bb2@4 f2@2 bb2@3 c3@3] [a2@4 e2@2 g2@3 c#3@3]
  >`),
  turnaround: note(`<
    [d2@5 ~ a2@4 ~@2] [c2@5 ~ g2@4 ~@2]
    [bb1@5 ~ f2@4 ~@2] [a2@5 ~ e2@4 c#2@2]
  >`),
  bridge: note(`<
    [g2@9 d2@3] [f2@9 a2@3]
    [eb2@9 bb2@3] [a2@9 c#3@3]
    [bb1@9 f2@3] [c2@9 g2@3]
    [g2@9 bb2@3] [a2@9 c#3@3]
  >`),
  outro: note(`<
    [d2@5 ~ a2@4 ~@2] [bb1@5 ~ f2@4 ~@2]
    [a2@5 ~ c#3@4 ~@2] [d2@8 ~@4]
  >`)
})
  .s("triangle").attack(.008).release(.085).lpf(640).gain(.29)
);
const __ss_part_3 = () => (
// Swung upstrokes share the same chord chart as the sustained pad.
harmony.struct(song({
  chorus: "~@2 x ~@2 x ~@2 x ~@2 x",
  reprise: "~@4 x ~@5 x ~",
  bridge: "~@6 x ~@5",
  finalChorus: "~@2 x ~@2 x ~@2 x ~@2 x",
  outro: "<[~@5 x ~@5 x] [~@5 x ~@5 x] [~@5 x ~@5 x] [x@8 ~@4]>"
}))
  .s("sawtooth").attack(.006).decay(.15).sustain(.13).release(.11)
  .lpf(1050).lpenv(1.4).lpdecay(.10).gain(.11).pan(.63).room(.12)
);
const __ss_part_4 = () => (
stack(
  harmony.mask(song({
    chorus: "1", bridge: "1", finalChorus: "1", outro: "<0 0 0 1>"
  })).s("triangle").attack(.14).release(.35).lpf(980).gain(.08).pan(.31),
  song({
    intro: note(`<
      [~] [~@9 d6@3]
      [~] [~@8 g5@4]
    >`),
    chorus: note(`<
      [~@8 g5@4] [~@3 c6@3 ~@2 g5@4]
      [~@8 d6@4] [~@3 bb5@3 ~@2 g5@4]
      [~@8 a5@4] [~@3 bb5@3 ~@2 d6@4]
      [~@8 c6@4] [~@6 bb5@2 a5@2 e5@2]
    >`),
    turnaround: note(`<
      [e6@4 ~@2 d6@3 a5@3] [g5@4 ~@2 e6@3 c6@3]
      [f5@4 ~@2 d6@3 bb5@3] [~@8 e6@2 c#6@2]
    >`),
    bridge: note(`<
      [~] [a5@4 ~@8]
      [~] [g5@4 ~@8]
      [~] [a5@4 ~@8]
      [d6@4 ~@8] [e6@4 ~@8]
    >`),
    finalChorus: note(`<
      [f6@3 ~@5 g5@4] [~@3 c6@3 ~@2 g5@4]
      [d6@3 ~@5 f6@4] [~@3 bb5@3 ~@2 g5@4]
      [a5@3 ~@5 c6@4] [~@3 bb5@3 ~@2 d6@4]
      [f6@3 ~@5 c6@4] [~@6 bb5@2 a5@2 e5@2]
    >`),
    outro: note(`<
      [~] [d6@3 ~@9]
      [e6@3 ~@9] [d6@6 ~@6]
    >`)
  }).s("sine").fm(.9).fmh(3.5).fmdecay(.10).fmsustain(.05)
    .decay(.25).sustain(.13).release(.16).gain(.11).pan(.68)
).room(.21)
);
const __ss_part_5 = () => (
stack(
  // Kick and snare. The bridge opens up before the final chorus.
  song({
    intro: s(`<
      [~] [~]
      [~] [~@9 sd:0:0.31 ~@2]
    >`),
    verse: s("[bd:0:0.58 ~@2] [sd:0:0.42 ~@2] [bd:0:0.45 ~@2] [sd:0:0.42 ~@2]"),
    chorus: s("[bd:0:0.68 ~@2] [sd:0:0.60 ~ bd:0:0.33] [bd:0:0.56 ~@2] [sd:0:0.59 ~@2]"),
    turnaround: s("[bd:0:0.52 ~@2] [~@3] [bd:0:0.39 ~@2] [sd:0:0.40 ~@2]"),
    bridge: s("bd:0:0.48 ~@5 sd:0:0.37 ~@5"),
    finalChorus: s("[bd:0:0.72 ~@2] [sd:0:0.64 ~ bd:0:0.36] [bd:0:0.60 ~ bd:0:0.32] [sd:0:0.63 ~@2]"),
    outro: s(`<
      [bd:0:0.52 ~@2 sd:0:0.42 ~@8] [bd:0:0.48 ~@2 sd:0:0.36 ~@8]
      [bd:0:0.45 ~@8 sd:0:0.33 ~@2] [bd:0:0.58 ~@11]
    >`)
  }),
  s("[hh:0:0.20 ~ hh:0:0.12]*4").mask(song({
    verse: "1", chorus: "1", turnaround: "1", reprise: "1",
    bridge: "1 ~ 1 ~", finalChorus: "1", outro: "<1 1 1 0>"
  })),
  song({
    chorus: s(`<
      [oh:0:0.20 ~@11] [~]
      [~] [~]
      [oh:0:0.18 ~@11] [~]
      [~] [~@11 oh:0:0.20]
    >`),
    finalChorus: s(`<
      [oh:0:0.32 ~@11] [~]
      [~] [~]
      [oh:0:0.27 ~@11] [~]
      [~] [~@11 oh:0:0.21]
    >`)
  })
).room(.10)
);
stack(
  __ss_part_0(),
  __ss_part_1(),
  __ss_part_2(),
  __ss_part_3(),
  __ss_part_4(),
  __ss_part_5()
)
