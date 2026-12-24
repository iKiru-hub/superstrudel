// Superstrudel v1 {"graph":{"format":"threets","version":1,"nodes":[{"id":"0d1beaad-a8bf-4389-914f-f7600724724c","name":"hats","position":[-20,0,0],"notes":[{"title":"hats","content":""}],"faces":[],"media":[],"display":{"look":"note","showName":true,"activeNote":0,"activeMedia":-1,"mediaOrder":[],"activeFace":-1,"edgeOrder":[],"faceOrder":[],"noteOrder":[0],"defaultOrder":[0,1],"color":"#000000","visible":true}},{"id":"8093f0f0-24c9-4708-900a-0f589cc293fd","name":"rise1","kind":"function","position":[-20,60,0],"notes":[{"title":"ƒ rise1","content":""}],"faces":[],"media":[],"display":{"look":"note","showName":true,"activeNote":0,"activeMedia":-1,"mediaOrder":[],"activeFace":-1,"edgeOrder":[],"faceOrder":[],"noteOrder":[0],"defaultOrder":[0,1],"color":"#000000","visible":true}}],"edges":[],"containers":[],"sequenceEdges":[],"selected":[]},"bpm":108,"camera":{"view":"2d","plane":"xy","offset":0,"flat":{"position":[-20,0,80],"target":[-20,0,0],"zoom":0.99488},"spatial":{"position":[0,0,65.16127],"target":[0,0,0],"zoom":1}},"setupStart":19,"setupLength":0,"offsets":[{"start":20,"end":86,"title":"rise1","id":"8093f0f0-24c9-4708-900a-0f589cc293fd"},{"start":115,"end":179,"title":"hats","id":"0d1beaad-a8bf-4389-914f-f7600724724c"}]}
setcps(108 / 240);

const rise1 = z => {
  x => x.gain(saw.slow(z).range(0.05, 0.9))
}
const __ss_part_0 = () => (
s("[ ~ hh]*4")
  .bank("RolandTR909")
  .rise(8)
  ._punchcard()
);
stack(
  __ss_part_0()
)
