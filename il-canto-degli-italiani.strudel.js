// Il Canto degli Italiani (Inno di Mameli / Fratelli d’Italia)
// Music by Michele Novaro, 1847. Wind band and strings arrangement for strudel.cc.
// Concert B-flat, moving into E-flat, with one full verse and the repeated refrain.
// Paste the whole file into https://strudel.cc/ and press Play.
// The REPL supplies the General MIDI soundfonts and VCSL percussion.
//
// Melody and introduction reference: https://www.flutetunes.com/tunes.php?id=694
// Additional harmony reference: https://bitmidi.com/it-mid

setcpm(116 / 4);
const bars = 47;

// Blank lines separate fanfare, verse, build, refrain, repeated refrain, and coda.
// In these scores @ lengths are sixteenth notes.

const fanfareAndMelody = note(`
  bb4@2 bb4 bb4 bb4@2 bb4 bb4 bb4@2 bb4 bb4 d5@2 bb4@2
  g5@2 e5@2 f5@4 ~@8
  eb5@2 f4 f4 eb5@2 f4 f4 eb5@2 f4 f4 eb5@2 f4 f4
  g5@2 f5@2 d5@2 ~@10
  g4@2 g4 g4 g4@2 g4 g4 g4@2 g4 g4 bb4@2 g4@2
  eb5@2 db5@2 d5@2 ~@10
  c5@2 d4 d4 c5@2 d4 d4 c5@2 d4 d4 c5@2 d4 d4
  eb5@2 d5@2 bb4@2 ~@10
  a4@4 c5@3 d5 eb5@4 g5@4
  e5@2 f5 f5 f5@2 d5@2 a5@2 g5 g5 g5@2 eb5@2
  g5@2 f5 f5 f5@2 d5@2 f5@2 eb5 eb5 eb5@2 c5@2
  d5@4 ~@24
  f4@4

  f4@3 g4 f4@4 ~@4 d5@4
  d5@3 eb5 d5@4 ~@4 d5@4
  f5@3 eb5 d5@8 c5@4
  d5@3 c5 bb4@4 ~@4 f4@4
  f4@3 g4 f4@4 ~@4 d5@4
  d5@3 eb5 d5@4 ~@4 d5@4
  f5@3 eb5 d5@8 c5@4
  d5@3 c5 bb4@4 ~@4 d5@4

  d5@4 a4@8 bb4@3 c5
  bb4@3 a4 g4@4 ~@4 bb4@4
  a4@3 bb4 c5@4 ~@4 d4@4
  d5@8 eb5@4 f4@4
  f4@3 g4 f4@2 ~@6 d5@4
  d5@3 eb5 d5@8 d5@4
  f5@3 eb5 d5@6 f5@2 c5@2 f5@2
  bb4@4 ~@35

  g4 g4@4 g4@3 f4
  ab4@4 g4@2 ~ bb4 bb4@4 bb4@3 a4
  c5@4 bb4@2 ~ bb4 bb4@4 c5@3 d5
  eb5@4 g4@3 ab4 c5@4 bb4@3 g4
  ab4@4 f4@2 ~ f4 f4@4 f4@3 e4
  g4@4 f4@2 ~ ab4 ab4@4 ab4@3 g4
  bb4@4 ab4@2 ~ f5 f5@4 f5@3 eb5
  d5@4 d5@3 c5 bb4@4 bb4@3 ab4

  g4@4 ~@3 g4 g4@4 g4@3 gb4
  ab4@4 g4@2 ~ g4 g4@4 f4@3 eb4
  f4@4 d4@2 ~ g4 g4@4 g4@3 gb4
  ab4@4 g4@2 ~ g4 g4@4 f4@3 eb4
  d4@4 ~@3 g4 g4@4 g4@3 f4
  ab4@4 g4@2 ~ bb4 bb4@4 a4@3 bb4
  d5@4 c5@2 ~ c5 c5@3 d5 eb5@3 f5
  g5@4 g5@3 f5 f5@4 f5@3 f5

  eb5@2 ~@2 eb5@8 ~@4
`).slow(bars);

const upperMelody = note(`
  bb4@2 bb4 bb4 bb4@2 bb4 bb4 bb4@2 bb4 bb4 d5@2 bb4@2
  g5@2 e5@2 f5@4 ~@8
  eb6@2 f5 f5 eb6@2 f5 f5 eb6@2 f5 f5 eb6@2 f5 f5
  g6@2 f6@2 d6@2 ~@10
  g4@2 g4 g4 g4@2 g4 g4 g4@2 g4 g4 bb4@2 g4@2
  eb5@2 db5@2 d5@2 ~@10
  c6@2 d5 d5 c6@2 d5 d5 c6@2 d5 d5 c6@2 d5 d5
  eb6@2 d6@2 bb5@2 ~@10
  a5@4 c6@3 d6 eb6@4 g6@4
  e6@2 f6 f6 f6@2 d6@2 a6@2 g6 g6 g6@2 eb6@2
  g6@2 f6 f6 f6@2 d6@2 f6@2 eb6 eb6 eb6@2 c6@2
  d6@4 ~@24
  f4@4

  f4@3 g4 f4@4 ~@4 d5@4
  d5@3 eb5 d5@4 ~@4 d5@4
  f5@3 eb5 d5@8 c5@4
  d5@3 c5 bb4@4 ~@4 f4@4
  f4@3 g4 f4@4 ~@4 d5@4
  d5@3 eb5 d5@4 ~@4 d5@4
  f5@3 eb5 d5@8 c5@4
  d5@3 c5 bb4@4 ~@4 d5@4

  d5@4 a4@8 bb4@3 c5
  bb4@3 a4 g4@4 ~@4 bb4@4
  a4@3 bb4 c5@4 ~@4 d4@4
  d5@8 eb5@4 f4@4
  f4@3 g4 f4@2 ~@6 d5@4
  d5@3 eb5 d5@8 d5@4
  f5@3 eb5 d5@6 f5@2 c5@2 f5@2
  bb4@4 ~@35

  g4 g4@4 g4@3 f4
  ab4@4 g4@2 ~ bb4 bb4@4 bb4@3 a4
  c5@4 bb4@2 ~ bb4 bb4@4 c5@3 d5
  eb5@4 g4@3 ab4 c5@4 bb4@3 g4
  ab4@4 f4@2 ~ f4 f4@4 f4@3 e4
  g4@4 f4@2 ~ ab4 ab4@4 ab4@3 g4
  bb4@4 ab4@2 ~ f5 f5@4 f5@3 eb5
  d5@4 d5@3 c5 bb4@4 bb4@3 ab4

  g4@4 ~@3 g4 g4@4 g4@3 gb4
  ab4@4 g4@2 ~ g4 g4@4 f4@3 eb4
  f4@4 d4@2 ~ g4 g4@4 g4@3 gb4
  ab4@4 g4@2 ~ g4 g4@4 f4@3 eb4
  d4@4 ~@3 g4 g4@4 g4@3 f4
  ab4@4 g4@2 ~ bb4 bb4@4 a4@3 bb4
  d5@4 c5@2 ~ c5 c5@3 d5 eb5@3 f5
  g5@4 g5@3 f5 f5@4 f5@3 f5

  eb5@2 ~@2 eb6@8 ~@4
`).slow(bars);

const hornScore = note(`
  bb3@2 bb3 bb3 bb3@2 bb3 bb3 bb3@2 bb3 bb3 d4@2 bb3@2
  g3@2 e4@2 f3@4 ~@8
  c5@2 f4 f4 c5@2 f4 f4 c5@2 f4 f4 c5@2 f4 f4
  eb5@2 d5@2 bb4@2 ~@10
  g3@2 g3 g3 g3@2 g3 g3 g3@2 g3 g3 bb3@2 g3@2
  eb4@2 db4@2 d4@2 ~@10
  a4@2 d4 d4 a4@2 d4 d4 a4@2 d4 d4 a4@2 d4 d4
  c5@2 bb4@2 g4@2 ~@10
  f4@4 a4@3 bb4 c5@4 eb5@4
  db5@2 d5 d5 d5@2 bb4@2 f5@2 eb5 eb5 eb5@2 c5@2
  eb5@2 d5 d5 d5@2 bb4@2 d5@2 c5 c5 c5@2 a4@2
  bb4@4 ~@24
  d4@2 ~@2

  d4@3 eb4 d4@8 f4@3 ~
  f4@2 ~ g4 f4@7 ~ f4@3 ~
  a4@2 ~ g4 f4@8 eb4@3 ~
  f4@2 eb4 ~ d4@7 ~ d4@3 ~
  d4@2 ~ eb4 d4@7 ~ f4@3 ~
  f4@2 ~ g4 f4@7 ~ f4@3 ~
  a4@3 g4 f4@7 ~ eb4@4
  f4@2 eb4 ~ d4@8 bb4@3 ~

  a4@4 gb4@7 ~ g4@2 a4 ~
  g4@2 ~ f4 d4@7 ~ g4@3 ~
  gb4@2 g4 ~ a4@8 ~@4
  [d4,bb4]@7 ~ [eb4,c5]@4 d4@3 ~
  d4@3 eb4 d4@8 f4@3 ~
  f4@2 g4 ~ f4@7 ~ f4@3 ~
  a4@2 ~ g4 f4@5 ~ c5 ~ a4@2 c5@2
  f4@5 ~ bb4 bb4 bb4@4 ~@2 bb4 bb4
  bb4@4 ~@2 bb4 bb4 b4 ~ c5 ~ db5 ~ d5 ~

  eb5@4 ~@3 eb4 eb4@4 eb4@2 ~ d4
  f4@4 eb4@2 ~ g4 g4@3 ~ g4@2 gb4 ~
  ab4@4 g4 ~@2 g4 g4@3 ~ gb4@2 f4 ~
  eb4@4 eb4@2 f4 ~ ab4@3 ~ g4@2 eb4 ~
  f4@4 d4@2 ~ d4 d4@3 ~ d4 ~ db4 ~
  eb4@4 d4 ~@2 f4 f4@3 ~ f4@2 ~ e4
  g4@4 f4@2 ~ d5 d5@4 d5@2 ~ c5
  bb4@3 ~ bb4@2 ab4 ~ g4@3 ~ g4 ~ f4 ~

  eb4@5 ~@2 eb4 eb4@3 ~ eb4 ~ d4 ~
  f4@4 eb4@2 eb4 ~ eb4@4 d4 ~ c4 ~
  d4@4 b3@2 ~ eb4 eb4@3 ~ eb4@2 ~ d4
  f4@4 eb4@2 ~ eb4 eb4@4 d4@2 c4 ~
  b3@5 ~@2 eb4 eb4@4 eb4@2 ~ d4
  f4@4 eb4@2 ~ g4 g4@4 gb4@2 ~ g4
  bb4@4 ab4@2 ~ ab4 ab4@2 bb4 ~ c5@2 d5 ~
  eb5@4 bb4 ~ bb4 ~ ab4@3 ~ ab4 ~ ab4 ~

  g4@3 ~ g4@5 ~@7
`).slow(bars);

const tromboneScore = note(`
  ~@32
  [a2,c3,f3]@2 ~@2 [a2,c3,f3]@2 ~@2 [a2,c3,f3]@2 ~@2 [a2,c3,f3]@2 ~@2
  [d3,f3,bb3]@2 [d3,f3,bb3]@2 [d3,f3,bb3]@2 ~@42
  [gb3,a3]@2 ~@2 [gb3,a3]@2 ~@2 [gb3,a3]@2 ~@2 [gb3,a3]@2 ~@2
  [bb2,d3,g3]@2 [bb2,d3,g3]@2 [bb2,d3,g3]@2 ~@14
  [c3,f3]@3 [c3,f3] [c3,f3]@2 ~@2 [c3,f3]@2 ~@4
  [f3,bb3]@2 ~@2 [f3,bb3]@2 ~@2 [c4,eb4]@2 ~@2 [c4,eb4]@2
  ~@2 [d4,f4]@2 ~@2 [d4,f4]@2 ~@2 [c4,f4]@2 ~@2 [c4,f4]@2
  ~@4 [f3,bb3]@3 [f3,bb3] [f3,bb3]@4 [f3,bb3]@4
  ~@4 [f3,bb3]@3 [f3,bb3] [f3,bb3]@4 ~@8

  [d3,f3,bb3] ~@2 [d3,f3,bb3] [d3,f3,bb3]@3 ~ [d3,f3,bb3]@4
  ~@4 [d3,f3,bb3] ~ [d3,f3,bb3] ~ [d3,f3,bb3]@3 ~ [d3,f3,bb3]@4
  ~@4 [f3,bb3,d4] ~@2 [f3,bb3,d4] [f3,bb3,d4]@3 ~ [f3,a3,c4]@4
  ~@4 [d3,f3,bb3] ~@2 [d3,f3,bb3] [d3,f3,bb3]@3 ~ [d3,f3,bb3]@4
  ~@4 [d3,f3,bb3] ~@2 [d3,f3,bb3] [d3,f3,bb3]@3 ~ [d3,f3,bb3]@4
  ~@4 [d3,f3,bb3]@2 [d3,f3,bb3] ~ [d3,f3,bb3]@3 ~ [d3,f3,bb3]@4
  ~@4 [f3,bb3,d4]@2 [f3,bb3,d4] ~ [f3,bb3,d4]@3 ~ [f3,a3,c4]@4
  ~@4 [d3,f3,bb3]@2 ~ [d3,f3,bb3] [d3,f3,bb3]@3 ~ [d3,f3,bb3]@3 ~@5

  [gb3,a3,c4,d4]@4 ~@4 [gb3,a3,c4,d4]@4
  ~@4 [g3,bb3,d4]@2 [g3,bb3,d4] ~ [g3,bb3,d4]@3 ~ [g3,bb3,d4]@3 ~@5
  [gb3,a3,c4,d4]@4 ~@4 [gb3,a3,c4]@2 ~@2
  bb3@3 ~ bb3@3 ~ a3@4 ab3@4
  ~@4 [d3,f3,bb3]@2 ~ [d3,f3,bb3] [d3,f3,bb3]@3 ~ [d3,f3,bb3]@4
  ~@4 [d3,f3,bb3]@2 ~ [d3,f3,bb3] [d3,f3,bb3]@3 ~ [d3,f3,bb3]@4
  ~@4 [f3,bb3,d4]@2 [f3,bb3,d4] ~ [f3,bb3,d4]@3 ~ [f3,a3,c4,eb4]@3 ~
  [f3,bb3,d4]@4 ~@2 [bb2,bb3] [bb2,bb3] [bb2,bb3]@4 ~@2 [bb2,bb3] [bb2,bb3]
  [bb2,bb3]@4 ~@2 [bb2,bb3] [bb2,bb3] [b2,b3]@2 [c3,c4]@2 [db3,db4]@2 [d3,d4] ~

  [eb3,eb4]@2 ~@2 [eb3,g3,bb3]@2 ~@2 [eb3,g3,bb3] ~@3 [eb3,g3,bb3] ~@3
  [eb3,g3,bb3]@2 ~@2 [eb3,g3,bb3] ~@3 [eb3,g3,bb3]@2 ~@2 [eb3,g3,bb3] ~@3
  [eb3,ab3,c4]@3 ~ [eb3,g3,bb3] ~@3 [eb3,g3,bb3]@3 ~ [eb3,g3,bb3] ~@3
  [eb3,g3,bb3]@3 ~ [eb3,g3,bb3] ~@3 [eb3,ab3,c4]@3 ~ [eb3,g3,bb3] ~@3
  [d3,f3,bb3]@3 ~ [d3,f3,bb3] ~@3 [d3,f3,bb3]@3 ~ [d3,f3,bb3] ~@3
  [g3,bb3,eb4]@3 ~ [f3,bb3,d4] ~@3 [f3,bb3,d4]@3 ~ [f3,bb3,d4] ~@3
  [g3,bb3,db4]@3 ~ [f3,bb3,d4] ~@3 [f3,bb3,d4]@3 ~ [f3,bb3,d4] ~@3
  [f3,bb3,d4]@3 ~ [f3,bb3,d4] ~@3 [f3,bb3,d4]@3 ~ [f3,bb3,d4] ~@3

  [g3,bb3,eb4]@3 ~ [g3,bb3,eb4] ~@3 [eb3,g3]@3 ~ [eb3,g3] ~@3
  [eb3,g3]@3 ~ [eb3,g3] ~@3 [eb3,g3]@3 ~ [eb3,g3] ~@3
  [f3,g3]@3 ~ [f3,g3] ~@3 [eb3,g3]@3 ~ [eb3,g3] ~@3
  [eb3,g3]@3 ~ [eb3,g3] ~@3 [eb3,g3]@3 ~ [eb3,g3] ~@3
  [g3,b3]@4 ~@4 [eb3,g3,bb3]@3 ~ [eb3,g3,bb3] ~@3
  [eb3,g3,bb3]@3 ~ [eb3,g3,bb3] ~@3 [eb3,g3,bb3]@3 ~ [eb3,g3,bb3] ~@3
  [f3,ab3]@3 ~ [f3,ab3] ~@3 [f3,ab3]@3 ~ [f3,ab3] ~@3
  [eb3,g3]@3 ~ [eb3,g3,bb3] ~@3 [d3,f3]@3 ~ [d3,f3,bb3] ~@3

  [eb3,g3,bb3]@3 ~ [g3,bb3,eb4]@4 ~@8
`).slow(bars);

const bassScore = note(`
  bb1@2 bb1 bb1 bb1@2 bb1 bb1 bb1@2 bb1 bb1 d2@2 bb1@2
  g2@2 e2@2 f2@4 ~@8
  f2@2 ~@2 f2@2 ~@2 f2@2 ~@2 f2@2 ~@2
  bb2@2 bb2@2 bb2@2 ~@10
  g1@2 g1 g1 g1@2 g1 g1 g1@2 g1 g1 bb1@2 g1@2
  eb2@2 db2@2 d2@2 ~@10
  d2@2 ~@2 d2@2 ~@2 d2@2 ~@2 d2@2 ~@2
  g2@2 g2@2 g2@2 ~@10
  f2@2 ~@2 a2@3 a2 a2@2 ~@2 a2@2 ~@2
  bb2@2 d2@2 bb2@2 d2@2 eb2@2 g2@2 eb2@2 g2@2
  f2@2 bb2@2 f2@2 bb2@2 f2@2 a2@2 f2@2 a2@2
  bb2@4 d2@3 d2 d2@4 d2@4
  bb2@4 d2@3 d2 d2@4 ~@4

  bb1@4 ~@4 bb1@4 ~@4
  bb1@4 ~@4 bb1@4 ~@4
  f1@4 ~@4 f1@4 ~@4
  bb1@4 ~@4 bb1@4 ~@4
  bb1@4 ~@4 bb1@4 ~@4
  bb1@4 ~@4 bb1@4 ~@4
  f1@4 ~@4 f1@4 ~@4
  bb1@4 ~@4 bb1@4 ~@4

  gb1@4 ~@4 d2@5 ~@3
  g1@4 ~@4 g1@5 ~@3
  gb2@4 ~@4 d2@4 ~@4
  g2@3 ~ gb2@3 ~ f2@4 ~@4
  bb1@4 ~@4 bb1@4 ~@4
  bb1@4 ~@4 bb1@4 ~@4
  f1@4 ~@4 f1@4 ~@4
  bb1@5 ~ bb1 bb1 bb1@5 ~ bb1 bb1
  bb1@4 ~@2 bb1 bb1 b1 ~ c2 ~ db2 ~ d2 ~

  eb2@4 ~@4 eb2@4 ~@4
  eb2@4 ~@4 eb2@4 ~@4
  eb2@4 ~@4 eb2@4 ~@4
  eb2@4 ~@4 eb2@4 ~@4
  bb1@4 ~@4 bb1@4 ~@4
  bb1@4 ~@4 bb1@4 ~@4
  bb1@4 ~@4 bb1@4 ~@4
  bb1@4 ~@4 bb1@5 ~@3

  eb2@5 ~@3 c2@4 ~@4
  c2@4 ~@4 c2@4 ~@4
  g1@5 ~@3 c2@5 ~@3
  c2@4 ~@4 c2@4 ~@4
  g1@5 ~@3 eb2@4 ~@4
  eb2@4 ~@4 eb2@4 ~@4
  ab1@4 ~@4 ab1@4 ~@4
  bb1@3 ~ eb2@3 ~ bb1@3 ~ d2@3 ~

  eb2@3 ~ eb1@4 ~@8
`).slow(bars);

const stringScore = note(`
  [bb3,bb4]@2 [bb3,bb4] [bb3,bb4] [bb3,bb4]@2 [bb3,bb4] [bb3,bb4] [bb3,bb4]@2 [bb3,bb4] [bb3,bb4] [d4,d5]@2 [bb3,bb4]@2
  [g4,g5]@2 [e4,e5]@2 [f4,f5]@4 ~@8
  c6@2 f5 f5 c6@2 f5 f5 c6@2 f5 f5 c6@2 f5 f5
  ~@4 bb5@2 ~@10
  g4@2 g4 g4 g4@2 g4 g4 g4@2 g4 g4 [bb3,bb4]@2 g4@2
  [eb4,eb5]@2 [db4,db5]@2 [d4,d5]@2 ~@10
  [a5,c6]@2 d5 d5 [a5,c6]@2 d5 d5 [a5,c6]@2 d5 d5 [a5,c6]@2 d5 d5
  c6@2 bb5@2 [g5,bb5]@2 ~@10
  [f5,a5]@4 [a5,c6]@3 bb5 c6@4 ~@10
  bb5@2 ~@6 c6@2
  ~@6 bb5@2 ~@2 c6 c6 c6@2 [a5,c6]@2
  bb5@4 ~@24
  f4@3 ~

  f4@2 g4 ~ f4@8 d5@3 ~
  d5@3 eb5 d5@7 ~ d5@3 ~
  f5@2 ~ eb5 d5@8 c5@3 ~
  d5@2 ~ c5 bb4@7 ~ f4@3 ~
  f4@2 g4 ~ f4@8 d5@3 ~
  d5@2 eb5 ~ d5@7 ~ d5@3 ~
  f5@2 ~ eb5 d5@7 ~ c5@3 ~
  d5@2 c5 ~ bb4@7 ~ d5@3 ~

  d5@4 a4@7 ~ bb4@2 c5 ~
  bb4@2 ~ a4 g4@7 ~ bb4@3 ~
  a4@2 ~ bb4 c5@7 ~ d4@4
  d5@8 eb5@4 [f4,f5]@3 ~
  [f4,f5]@2 g4 g5 [f4,f5]@8 [d5,d6]@3 ~
  [d5,d6]@3 [eb5,eb6] [d5,d6]@7 ~ [d5,d6]@4
  [f5,f6]@2 ~ [eb5,eb6] [d5,d6]@6 [f5,f6]@2 [c5,c6]@2 [f5,f6]@2
  [bb4,bb5]@12 ~@27

  g4 g4@3 ~ g4@2 ~ f4
  ab4@4 g4@2 ~ bb4 bb4@4 bb4@2 ~ a4
  c5@4 bb4@2 ~ bb4 bb4@4 c5@2 d5 ~
  eb5@4 g4@2 ab4 ~ c5@4 bb4@3 g4
  ab4@4 f4 ~@2 [f4,f5] [f4,f5]@4 [f4,f5]@2 [e4,e5] ~
  [g4,g5]@4 [f4,f5]@2 ~ [ab4,ab5] [ab4,ab5]@4 [ab4,ab5]@2 g4 g5
  [bb4,bb5]@4 [ab4,ab5] ~@2 [e5,f5,f6] [f5,f6]@4 [f5,f6]@2 [eb5,eb6] ~
  [d5,d6]@3 ~ [d5,d6]@2 [c5,c6]@2 [bb4,bb5]@3 ~ [bb4,bb5]@2 [ab4,ab5] ~

  [g4,g5]@5 ~@2 g4 g4@4 g4 ~ gb4 ~
  ab4@4 g4 ~ g4 ~ g4@4 f4 ~ eb4 ~
  f4@4 d4 ~@2 g4 g4@4 g4 ~@2 gb4
  ab4@4 g4 ~ g4 ~ g4@4 f4 ~ eb4 ~
  d4@5 ~ [g4,g5] ~ [g4,g5]@4 [g4,g5]@2 [f4,f5]@2
  [ab4,ab5]@4 [g4,g5]@2 ~ [bb4,bb5] [bb4,bb5]@4 [a4,a5]@2 ~ [bb4,bb5]
  [d5,d6]@4 [c5,c6] ~ c6 c5 [c5,c6]@2 [d5,d6] ~ [eb5,eb6]@2 [f5,f6] ~
  [g5,g6]@4 [g5,g6] ~@2 [g5,g6] [f5,f6]@4 [f5,f6]@2 [f5,f6]@2

  [eb5,eb6]@3 ~ [eb5,eb6]@4 ~@8
`).slow(bars);

const bellsScore = note(`
  bb5@3 ~@29
  eb6@3 ~@29
  g5@3 ~@29
  c6@3 ~@29
  a5@3 ~@356



  g5@3 ~@54
  ab5@3 ~@61

  g5@3 ~@61
  d5@3 ~@29
  d6@3 ~@29

  eb6@3 ~ eb6@5 ~@7
`).slow(bars);

const timpaniScore = note(`
  bb2@3 ~@5 bb2@3 ~@9
  f2@4 ~@40
  g2@3 ~@41
  d2@3 ~@17
  f2@4 ~@12
  bb2@4 ~@20
  f2@4 ~@4
  bb2@7 ~@265


  bb2@3 ~@5 bb2@2 ~@14
  g2@2 ~@2 bb2@3 ~

  eb3@5 ~@59
  bb2@4 ~@60

  eb3@4 ~@44
  c3@4 ~@20
  eb3@4 ~@20
  ab2@4 ~@12
  bb2@4 ~@4 bb2@3 ~@5

  eb3@3 ~ eb3@8 ~@4
`).slow(bars);

// Wind and brass balance changes with each section.
const dynamics = "<1!13 0.58!8 0.76!9 0.88!8 1!9>";
const piccoloEntries = "<1!11 0!19 1!17>";
const oboeEntries = "<0!11 1!27 0!9>";
const saxEntries = "<0!13 1!34>";

const trumpets = fanfareAndMelody.s("gm_trumpet")
  .gain(dynamics.mul(0.28)).pan(0.46).release(0.11);
const horns = hornScore.s("gm_french_horn")
  .gain(dynamics.mul(0.18)).pan(0.63).release(0.16);
const trombones = tromboneScore.s("gm_trombone")
  .gain(dynamics.mul(0.10)).pan(0.72).release(0.12);
const tuba = bassScore.s("gm_tuba")
  .gain(dynamics.mul(0.30)).pan(0.56).release(0.12);

const flute = upperMelody.s("gm_flute")
  .gain(dynamics.mul(0.12)).pan(0.31).release(0.11);
const piccolo = upperMelody.mask(piccoloEntries).s("gm_piccolo")
  .gain(0.069).pan(0.26).release(0.075);
const oboe = fanfareAndMelody.mask(oboeEntries).s("gm_oboe")
  .gain(0.095).pan(0.39).release(0.09);
const clarinets = hornScore.s("gm_clarinet")
  .gain(dynamics.mul(0.106)).pan(0.24).release(0.11);
const saxophone = hornScore.mask(saxEntries).s("gm_alto_sax")
  .gain(0.049).pan(0.69).release(0.14);
const bassoon = bassScore.fmap(({ note }) => ({ note: noteToMidi(note) + 12 })).s("gm_bassoon")
  .gain(dynamics.mul(0.084)).pan(0.40).release(0.14);

const strings = stringScore.s("gm_string_ensemble_1")
  .gain(dynamics.mul(0.09)).pan(0.34).release(0.19);
const glockenspiel = bellsScore.s("gm_glockenspiel")
  .gain(0.12).pan(0.58).release(0.25);
const timpani = timpaniScore.s("gm_timpani")
  .gain(0.31).pan(0.54).release(0.23);

// Native acoustic percussion from the REPL's VCSL collection.
const softMarch = s("~ snare_hi:2:0.30 ~ [snare_hi:2:0.29 snare_hi:0:0.17]");
const march = s("~ [snare_hi:4:0.43 snare_hi:2:0.23] ~ [snare_hi:5:0.42 snare_hi:2:0.25]");
const roll = s("~ ~ [snare_hi:4:0.38 snare_hi:5:0.38]*2 [snare_hi:5:0.44 snare_hi:4:0.46]*2");
const snare = arrange(
  [4, march], [3, softMarch], [1, roll], [3, march], [2, silence],
  [8, softMarch], [7, march], [1, silence], [1, roll],
  [7, march], [1, roll], [7, march], [1, roll],
  [1, s("[snare_hi:6:0.41 snare_hi:7:0.49] snare_hi:6:0.48 ~ ~")]
).pan(0.65);

const drum = s(`<
  [bassdrum1:4 ~ bassdrum1:2 ~]!8 [bassdrum1:4 ~ ~ ~]!4 ~
  [bassdrum1:0 ~ ~ ~]!8 [bassdrum1:2 ~ ~ ~]!7 ~ [~ ~ bassdrum1:4 ~]
  [bassdrum1:4 ~ bassdrum1:2 ~]!16 [bassdrum1:6 bassdrum1:6 ~ ~]
>`).gain(0.42).pan(0.53);

const cymbals = s(`<
  sus_cymbal:12 ~!7 sus_cymbal:11 ~!11 sus_cymbal:13 ~!7 ~ sus_cymbal:4
  sus_cymbal:12 ~!7 sus_cymbal:11 ~!6 sus_cymbal:4 [~ sus_cymbal:12 ~ ~]
>`).gain(0.29).pan(0.66);

stack(
  trumpets, horns, trombones, tuba,
  flute, piccolo, oboe, clarinets, saxophone, bassoon,
  strings, glockenspiel, timpani, snare, drum, cymbals
).room(0.20).postgain(0.74)
