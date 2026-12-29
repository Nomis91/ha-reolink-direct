// Editor and timeline semantics using only the panel module and node.
const fs=require("node:fs"), assert=require("node:assert/strict");
const code=fs.readFileSync("custom_components/reolink_direct/analysis.js","utf8");
(async()=>{
  const {inArea,ignored,changedView,ChannelAnalysis}=await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"));
  const regions=[{name:"TV",enabled:true,classes:[0],points:[[0,0],[.4,0],[.4,.8],[0,.8]]}];
  const boxes=[[0,92,0,0,.5,.8,.2],[0,87,.6,0,.75,.9,.675],[16,80,0,0,.4,.7,.2]];
  assert.deepEqual(boxes.filter(b=>!ignored(b,regions)),boxes.slice(1));
  assert.equal(ignored(boxes[0],[{...regions[0],enabled:false}]),false);
  assert.equal(ignored(boxes[2],[{...regions[0],classes:[]}]),true);
  assert.equal(inArea([[0,0],[1,0],[1,.2],[.2,.2],[.2,1],[0,1]],.5,.5),false);
  assert.equal(inArea(regions[0].points,.4,.8),true);
  assert.equal(inArea([[0,0],[1,1]],0,0),false);
  assert.equal(changedView({aspect:16/9},{aspect:1280/720}),false);
  assert.equal(changedView({aspect:16/9},{aspect:4/3}),true);
  assert.equal(changedView({aspect:16/9,zoom:0},{aspect:16/9,zoom:2}),true);
  const model=Object.create(ChannelAnalysis.prototype);
  Object.assign(model,{ui:{editor:{open:true,hidden:false}},key:"a",index:0,vertex:0,raw:boxes,
    regions:structuredClone(regions),saved:{regions,revision:"one"},view:{aspect:16/9},
    render(){},feedback(){},panel:{frameImage:{},drawPreview(){},api:async()=>{throw {code:"exclusion_conflict"};}}});
  assert.equal(model.dirty,false);
  model.place([.01,.01]);
  assert.equal(model.dirty,true);
  assert.equal(model.vertex,-1);
  assert.equal(model.preview().length,2);
  assert.deepEqual(regions[0].points[0],[0,0]);
  await model.save();
  assert.equal(model.message,"exclusion_conflict");
  assert.equal(model.dirty,true);
  assert.equal(model.saving,false);
  model.panel.api=async(action,payload)=>{
    assert.equal(action,"save_exclusions");
    assert.equal(payload.revision,"one");
    return {...payload,revision:"two"};
  };
  await model.save();
  assert.equal(model.dirty,false);
  assert.equal(model.saved.revision,"two");
  assert.equal(model.panel.frameBoxes.length,2);
  console.log("Polygon edges, class filtering, viewpoint, drafts, conflict and save OK");
})().catch(err=>{console.error(err.message);process.exitCode=1;});
