// Superstrudel v1 {"graph":{"format":"threets","version":1,"nodes":[{"id":"0d1beaad-a8bf-4389-914f-f7600724724c","name":"hats","cycles":4,"position":[-20,0,0],"notes":[{"title":"hats","content":""}],"faces":[],"media":[],"display":{"look":"note","showName":true,"activeNote":0,"activeMedia":-1,"mediaOrder":[],"activeFace":-1,"edgeOrder":[],"faceOrder":[],"noteOrder":[0],"defaultOrder":[0,1],"color":"#000000","visible":true}},{"id":"8093f0f0-24c9-4708-900a-0f589cc293fd","name":"rise1","kind":"function","position":[-20,60,0],"notes":[{"title":"ƒ rise1","content":""}],"faces":[],"media":[],"display":{"look":"note","showName":true,"activeNote":0,"activeMedia":-1,"mediaOrder":[],"activeFace":-1,"edgeOrder":[],"faceOrder":[],"noteOrder":[0],"defaultOrder":[0,1],"color":"#000000","visible":true}},{"id":"d9ec2f83-1730-4213-955a-ae019f0d27e2","name":"kick","position":[60,-40,0],"notes":[{"title":"kick","content":""}],"faces":[],"media":[],"display":{"look":"note","showName":true,"activeNote":0,"activeMedia":-1,"mediaOrder":[],"activeFace":-1,"edgeOrder":[],"faceOrder":[],"noteOrder":[0],"defaultOrder":[0,1],"color":"#000000","visible":true}},{"id":"50c87549-5f87-4a89-93b2-5a28d027852e","name":"hats","cycles":4,"position":[60,0,0],"notes":[{"title":"hats","content":""}],"faces":[],"media":[],"display":{"look":"note","showName":true,"activeNote":0,"activeMedia":-1,"mediaOrder":[],"activeFace":-1,"edgeOrder":[],"faceOrder":[],"noteOrder":[0],"defaultOrder":[0,1],"color":"#000000","visible":true}}],"edges":[],"containers":[{"id":"13defa61-7776-4806-a62f-8fa640a95473","name":"p2","tightness":5,"cycles":16,"nodes":["50c87549-5f87-4a89-93b2-5a28d027852e","d9ec2f83-1730-4213-955a-ae019f0d27e2"],"display":{"look":"base","defaultOrder":[1,0]}}],"sequenceEdges":[{"id":"fe421695-3555-4fdb-b93e-acc6e8c4b480","from":"0d1beaad-a8bf-4389-914f-f7600724724c","to":"13defa61-7776-4806-a62f-8fa640a95473"}],"selected":[]},"bpm":108,"camera":{"view":"2d","plane":"xy","offset":0,"flat":{"position":[-20,-40,80],"target":[-20,-40,0],"zoom":0.99488},"spatial":{"position":[0,0,65.16127],"target":[0,0,0],"zoom":1}},"setupStart":19,"setupLength":0,"offsets":[{"start":20,"end":80,"title":"rise1","id":"8093f0f0-24c9-4708-900a-0f589cc293fd"},{"start":109,"end":174,"title":"hats","id":"0d1beaad-a8bf-4389-914f-f7600724724c"},{"start":206,"end":268,"title":"kick","id":"d9ec2f83-1730-4213-955a-ae019f0d27e2"},{"start":300,"end":353,"title":"hats","id":"50c87549-5f87-4a89-93b2-5a28d027852e"}]}
setcps(108 / 240);

const rise1 = z => x => x.gain(saw.slow(z).range(0.05, 0.9))
const __ss_part_0 = () => (
rise1(8)(
s("[ ~ hh]*4")
  .bank("RolandTR909")
  ._punchcard()
)
);
const __ss_part_1 = () => (
s("bd!4")
  .bank("RolandTR909")
  .speed(0.8)
  ._punchcard()
);
const __ss_part_2 = () => (
s("[ ~ hh]*4")
  .bank("RolandTR909")
  ._punchcard()
);
stack(
  arrange([4, __ss_part_0()], [16, stack(__ss_part_2(), __ss_part_1())])
)
