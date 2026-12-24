// Superstrudel v1 {"graph":{"format":"threets","version":1,"nodes":[{"id":"fe3e448c-305e-42f6-ac26-17c1587dfa0e","name":"Vocal Melody","position":[-47,21,0],"notes":[{"title":"Vocal Melody","content":""}],"faces":[],"media":[],"display":{"look":"note","showName":true,"activeNote":0,"noteOrder":[0],"color":"#533f5c","visible":true}},{"id":"2702fa47-0ac7-4a77-80ec-6915192ce1bb","name":"Bass","position":[1,21,0],"notes":[{"title":"Bass","content":""}],"faces":[],"media":[],"display":{"look":"note","showName":true,"activeNote":0,"noteOrder":[0],"color":"#37425a","visible":true}},{"id":"8c8892b0-bdc1-47b7-9b9c-5c8af6e5fc22","name":"Skank Chords","position":[49,21,0],"notes":[{"title":"Skank Chords","content":""}],"faces":[],"media":[],"display":{"look":"note","showName":true,"activeNote":0,"noteOrder":[0],"color":"#604437","visible":true}},{"id":"ffad2790-c159-43a8-b615-3275268d7501","name":"Bubble Keys","position":[-47,-22,0],"notes":[{"title":"Bubble Keys","content":""}],"faces":[],"media":[],"display":{"look":"note","showName":true,"activeNote":0,"noteOrder":[0],"color":"#4b4c32","visible":true}},{"id":"346d02da-d4db-4607-b48a-80d333417f81","name":"Kick and Rim","position":[1,-22,0],"notes":[{"title":"Kick and Rim","content":""}],"faces":[],"media":[],"display":{"look":"note","showName":true,"activeNote":0,"noteOrder":[0],"color":"#325246","visible":true}},{"id":"318dceea-03f4-4299-aaec-a6b3bb1b51fe","name":"Hi-Hats","position":[49,-22,0],"notes":[{"title":"Hi-Hats","content":""}],"faces":[],"media":[],"display":{"look":"note","showName":true,"activeNote":0,"noteOrder":[0],"color":"#455044","visible":true}}],"edges":[],"containers":[],"selected":[]},"bpm":83,"camera":{"view":"2d","plane":"xy","offset":0,"flat":{"position":[1,0,80],"target":[1,0,0],"zoom":1.15},"spatial":{"position":[1,0,80],"target":[1,0,0],"zoom":1.15}},"setupStart":18,"setupLength":847,"offsets":[{"start":894,"end":4204,"title":"Vocal Melody","id":"fe3e448c-305e-42f6-ac26-17c1587dfa0e"},{"start":4236,"end":5344,"title":"Bass","id":"2702fa47-0ac7-4a77-80ec-6915192ce1bb"},{"start":5376,"end":5658,"title":"Skank Chords","id":"8c8892b0-bdc1-47b7-9b9c-5c8af6e5fc22"},{"start":5690,"end":6054,"title":"Bubble Keys","id":"ffad2790-c159-43a8-b615-3275268d7501"},{"start":6086,"end":6318,"title":"Kick and Rim","id":"346d02da-d4db-4607-b48a-80d333417f81"},{"start":6350,"end":6533,"title":"Hi-Hats","id":"318dceea-03f4-4299-aaec-a6b3bb1b51fe"}]}
setcps(83 / 240);
// Bam Bam — Sister Nancy
// Instrumental Strudel transcription of the supplied Chicken Joe upload.
// Backing riddim: Stalag 17 by Ansel Collins.
// 83 BPM, with one Strudel cycle per 4/4 bar. Song starts at the audible intro.
//
// Reference section changes are around 0:36, 0:57, 1:05, 2:32, 2:44,
// 2:50 and 3:01. The recording drifts slightly around the fixed tempo.
const form = [
  ['intro', 12], ['groove1', 7], ['drop', 3], ['groove2', 30],
  ['dub1', 4], ['groove3', 2], ['dub2', 4], ['outro', 3]
];
const song = parts => arrange(...form.map(([section, bars]) =>
  [bars, parts[section] ?? parts.default ?? silence]
));
const backingLevel = song({
  intro: pure(.40), drop: pure(.48), dub1: pure(.50), dub2: pure(.50),
  outro: "<1 0.94 0.17>", default: pure(1)
});
const outroLevel = song({ outro: "<1 0.93 0.20>", default: pure(1) });
const __ss_part_0 = () => (
// Synth approximation of the vocal pitch and phrasing. Each bracket is a bar.
song({
  intro: note(`<
    [c5 ~@14 bb4@5 ~@4 bb4@5 ~@3]
    [~ e4 d4@2 e4@2 ~ f4 e4@3 ~@3 e4@3 bb4@2 e4@2 eb4@3 e4@7 ~]
    [~@6 d4@3 ~@7 bb4@4 ~@4 bb4@5 ~@3]
    [~@16 bb4@4 ~@4 bb4@3 f4 e4 ~ g4@2]
    [e4@2 g4 ~ e4@6 ~@2 e4@2 ~@2 d4@5 c4@2 ~@8 gb4]
    [e4@5 g4@3 e4@6 ~@2 d4@5 ~ c4 d4 ~@6 d5@2]
    [e4@2 d5 ~ e4 d5 g4 ~ e4@9 ~ d5 eb4@2 ~ d5 a4 ~@4 gb4 g4@2 d5]
    [e4 g4 e4@4 g4 e4@10 ~ d5@2 d4 ~@5 d5 g4@3 ~@2]
    [e4@9 db5 e4 ~ eb4 d4@5 ~ d4 ~@10 f4@2]
    [f4@2 e4@4 eb5 e4@2 f4@2 ~ e4@3 eb4@5 d4 ~@11]
    [~ e4@13 ~@2 d4@2 ~@2 c4@2 ~@2 db5 e4@3 ~@2 e4@2]
    [e4@6 g4@2 e4@8 d4@2 e4 ~ c4@3 ~@2 c5 gb4 ~@2 g4@3]
  >`),
  groove1: note(`<
    [ab4 e4@9 ~@5 eb4 d4@4 db4@2 d4@3 e4@2 f4@5]
    [e4@7 ~@2 eb5 eb4 g4@21]
    [f4 e4@6 ~@5 g4@20]
    [e4@10 ~@5 e4 d4@9 ~ f4@6]
    [~ e4@3 g4@2 e4 ~@8 eb4 d4@3 ~@2 d4@3 ~ f4@7]
    [e4@7 ~@2 d5 eb5@2 ~ d5 eb5 db5 b4@7 c5 ~@8]
    [~@5 g4@3 ~ a4 bb4@7 eb4@2 ~@2 eb4 e4 ~@6 a4@3]
  >`),
  drop: note(`<
    [g4 a4@16 e4@4 ~@4 a4@6 ~]
    [~ a4@8 e5@2 a4@6 e4@7 ab4@3 a4@5]
    [g4 a4@16 e4@6 f4@9]
  >`),
  groove2: note(`<
    [e4@7 ~@8 eb4 d4@3 e5@2 d4@6 f4@5]
    [e4@7 ~@5 g4@20]
    [e4@7 ~@2 eb5 e4 ~ ab4 g4@3 d5@2 g4@6 ~@2 g4@6]
    [e4@2 ~@9 f4@3 ~ e4 d4@3 e4 ~ d4@3 ~@2 f4@5 ~]
    [e4@16 d4@2 e4 ~ d4@3 ~ eb4 e4@2 f4@2 e4@2 ~]
    [e4@3 eb4@2 ~@6 e4@15 ~@5 a4]
    [~ e4@9 c4@2 ~ d4@7 ~ c4@2 ~@2 e5@2 ~ f5@2 ~@2]
    [~@3 e4@2 ~@3 e4@5 eb4 ~@4 d4@3 ~@7 e4@2 ab4@2]
    [~ e5 e4@7 ~ c4@2 d4@3 ~@11 eb4@2 ~@2 g4@2]
    [e4@4 eb4 ~@3 f4@2 e4@6 d4@2 ~@8 g4@5 ~]
    [e4@5 b4 ~@9 e4@2 d4@5 d5 ~ d4 f4@7]
    [e4@7 ~@2 e4@2 ~ g4@3 ~ a4@2 g4@6 ~@2 eb5@2 g4@4]
    [~ e4@6 ~@5 ab4 g4@11 ~@2 db5 g4@5]
    [e4@11 ~@3 eb4 d4@4 ~ db4 eb5@5 f4@6]
    [e4@6 ~@9 e4 d4@3 ~@2 d4@2 ~@2 e4@2 f4@5]
    [e4@7 ~@10 e4@5 g4@2 e4@8]
    [e4 d4@4 ~@12 e4@5 g4@2 e4@8]
    [e4@2 d4@3 ~@2 c4@4 ~@4 d4@2 ~@5 d4@8 ~@2]
    [~ c4@2 ~@11 ab4@2 e4@2 ab4 ~@2 e4@3 d4@5 ~@2 c4]
    [~ c4@2 db4 ~@20 g4@8]
    [e4@7 ~@8 f4@2 d4@7 ~ f4@7]
    [e4@2 eb4@5 ~@3 e4@2 g4@12 ~@2 d5 g4@5]
    [e4@7 ~@3 e4@3 g4@11 ~@2 bb4 g4@5]
    [eb4@6 ~@9 e4@3 eb4 ~ e4@2 g4@2 eb4@2 g4 ~ d4@2 c4@2]
    [~@9 e4@5 ab4@3 e4@7 d4 ~ e4 d4@3 ~ c4]
    [~@7 f4@2 e4@3 eb4@3 g4 e4@3 ~ f4 e4@2 ~ d4@6 c4 ~]
    [~@9 e5@3 ~ f4 g4@2 ~ eb4@7 d4@8]
    [~@9 e4@6 eb4@4 e4 ~@2 e4@2 d4@6 ~ db4]
    [~@11 f4@2 e4@3 d4@2 e4 ~@3 d4@7 e4 ~ c4]
    [c5@2 ~@2 db4 c4@4 ~@15 g4@8]
  >`),
  dub1: note(`<
    [e4@7 ~@7 e4@2 d4@2 eb4@2 db4@2 d4 ~ db4 f4@6 e4]
    [e4@12 g4@20]
    [e4@12 g4@12 ~@2 g4@6]
    [eb4@7 ~@8 e4 d4@2 ~ e4 d4@5 f4@7]
  >`),
  groove3: note(`<
    [e4@8 ~@2 eb4 e4@5 d4@7 ~ eb4 f4@7]
    [eb4@6 ~@2 db5 eb5@3 ~ d5 db5@2 c5@9 b4 ~@6]
  >`),
  dub2: note(`<
    [~@3 g4@5 ab4@4 a4 bb4 gb4@4 eb4 e4@3 ~@6 eb5 a4@2 g4]
    [g4 a4@6 ~@2 c5 a4@6 ~ e4@5 ~@2 gb4 ab4@5 ~@2]
    [ab4 a4@3 ~@2 a4@3 eb5 a4@7 e4@6 a4 ~ eb5 e5@2 a4@3 ab4]
    [g4 ab4 a4@15 e4@6 f4@9]
  >`),
  outro: note(`<
    [e4@8 ~@7 e4@2 d4@3 eb4 d5@5 f4@6]
    [e4@8 ~ e5 e4@3 g4@2 ~ c5 g4@7 ~@2 g4@6]
    [e4@3 ~@9 g4@2 ~@18]
  >`)
})
  .s("sine").fm(.72).fmh(2).fmdecay(.13).fmsustain(.28)
  .attack(.014).decay(.17).sustain(.64).release(.085)
  .vib(5.2).vibmod(.08).gain(outroLevel.mul(.42)).delay(.10)
  .delaytime(.36).delayfeedback(.20).room(.25)
);
const __ss_part_1 = () => (
// Each bass figure occupies one bar on a 32-step grid.
(() => {
  const riff = note("c2@3 ~ c2@4 ~@6 g2@2 bb2@2 g2@2 bb1@4 bb1@5 ~@3");
  const extraG = note("c2@3 ~ c2@4 ~@6 g2@2 bb2@2 g2@2 bb2@2 g2@2 bb1@5 ~@3");
  const breath = note("c2@3 ~ c2@4 ~@6 g2@2 bb2@2 ~@2 bb1@4 bb1@5 ~@3");
  const drop = note("<~!6 [~@24 bb1@4 ~@4] ~ [~@14 g2@2 bb2@2 g2@2 bb1@4 ~@8] ~!3>");
  const bassLine = song({
    intro: drop,
    groove1: cat(riff, extraG, riff, riff, riff, riff, riff),
    groove2: cat(
      riff, riff, riff, riff, extraG, extraG, extraG, breath, extraG, extraG,
      extraG, extraG, extraG, extraG, extraG, extraG, breath, riff, riff, riff,
      riff, riff, riff, riff, riff, riff, riff, riff, riff, riff
    ),
    dub1: riff,
    groove3: cat(riff, extraG),
    dub2: cat(extraG, extraG, riff, riff),
    outro: cat(riff, extraG, note("c2@3 ~ c2@4 ~@24"))
  });
  const bassLevel = song({ dub1: pure(.19), dub2: pure(.17), outro: "<0.56 0.51 0.12>", default: pure(.56) });
  return bassLine.s("triangle").attack(.012).decay(.23).sustain(.74)
    .release(.07).lpf(570).gain(bassLevel);
})()
);
const __ss_part_2 = () => (
// Short C and Bb upstrokes. Each chord lands on an eighth-note offbeat.
note("~ [e4,g4,c5] ~ [e4,g4,c5] ~ [d4,f4,bb4] ~ [d4,f4,bb4]")
  .s("sawtooth").clip(.29).attack(.007).decay(.055).sustain(.06).release(.036)
  .hpf(270).lpf(2170).gain(backingLevel.mul(.17)).pan(.65).room(.12)
);
const __ss_part_3 = () => (
// The bubble answers the guitar and keeps moving in the bass breaks.
note("~@3 [c4,e4] ~ [e4,g4] ~@3 [e4,g4] ~@2 ~@3 [bb3,d4] ~ [d4,f4] ~@3 [d4,f4] ~@2")
  .s("triangle").attack(.006).decay(.105).sustain(.19).release(.065)
  .fm(.54).fmh(2).fmdecay(.09).fmsustain(.09).gain(backingLevel.mul(.24))
  .pan(.34).delay(.16).delaytime(.36).delayfeedback(.27).room(.21)
);
const __ss_part_4 = () => (
// Low kick and a dry rim accent on beat three, with a softer pickup.
stack(
  s("bd:0:0.41 ~@7 bd:0:0.77 ~@3 bd:0:0.42 ~@3").lpf(800),
  s("~@2 sd:0:0.31 ~@5 sd:0:0.62 ~@3 sd:0:0.25 ~@3").hpf(840)
).postgain(backingLevel).room(.10)
);
const __ss_part_5 = () => (
stack(
  s("hh:0:0.18 hh:0:0.30 hh:0:0.14 hh:0:0.24 hh:0:0.16 hh:0:0.24 hh:0:0.16 hh:0:0.31"),
  s("~@7 hh:0:0.10 ~@7 oh:0:0.18")
).postgain(backingLevel).hpf(3200).pan(.56).room(.12)
);
stack(
  __ss_part_0(),
  __ss_part_1(),
  __ss_part_2(),
  __ss_part_3(),
  __ss_part_4(),
  __ss_part_5()
)
