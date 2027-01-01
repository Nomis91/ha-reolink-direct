// Local trajectory assignment, no Home Assistant instance needed.
const assert=require("node:assert/strict");
const source=require("node:fs").readFileSync("custom_components/reolink_direct/planner.js");
(async()=>{
  const {Trails}=await import("data:text/javascript;base64,"+source.toString("base64"));
  const trails=new Trails();
  const camera=(key,captured,items,level="EG",room="k")=>({
    key,captured,items,level,room,status:"current"
  });
  const point=(x,track_id,type="person")=>({x,y:2,type,track_id});
  const a=camera("a",10,[point(1),point(1.3,undefined,"chair")]);
  const b=camera("b",11,[point(1.4)]);
  const rows=trails.update([b,a],11,60);
  assert.equal(rows.length,2);
  assert.deepEqual(rows.find(r=>r.type==="person").sources,["a","b"]);
  assert.deepEqual(trails.update([a,b],12,60),rows);
  const c=camera("a",16,[point(2,"t")]);
  const next=trails.update([c,b],16,60);
  assert.equal(next.length,1);
  assert.equal(next[0].x,2);
  assert.equal(next[0].path.length,3);
  for(const [x,time] of [[2.1,16],[1.5,17]]){
    const separate=new Trails();
    separate.update([a,b],11,60);
    const visible=separate.update([camera("a",time,[point(x)]),b],time,60);
    assert.equal(visible.length,2,"an earlier local hit must not override camera overlap limits");
    assert.ok(visible.every(hit=>hit.sources.length===1));
  }
  const d=camera("d",21,[point(6,"t")],"EG","hall");
  const cross=trails.update([d,c,b],21,60);
  assert.equal(cross.length,1);
  assert.equal(cross[0].path.length,4);
  assert.equal(trails.update([camera("a",22,[]),camera("d",23,[])],23,60).length,0);
  assert.equal(trails.update([camera("d",120,[point(6,"t")])],120,60)[0].path.length,1);
  const ambiguous=new Trails().update([camera("a",1,[point(1),point(1.2)]),camera("b",2,[point(1.1)])],2,60);
  assert.equal(ambiguous.length,3);
  assert.equal(new Trails().update([a,camera("b",11,[point(1)],"OG")],11,60).length,3);
  assert.equal(new Trails().update([a,camera("b",11,[point(1)],"EG","hall")],11,60).length,3);
  assert.equal(new Trails().update([a],70,60).length,0);
  const loss=new Trails();
  loss.update([a,b],11,60);
  const remaining=loss.update([a,{...b,status:"offline"}],12,60);
  assert.equal(remaining.length,2);
  assert.deepEqual(remaining.find(p=>p.type==="person").sources,["a"]);
  const empty=new Trails();
  empty.update([a,b],11,60);
  assert.equal(empty.update([a,camera("b",13,[])],13,60).length,2);
  assert.equal(empty.update([camera("a",14,[]),camera("b",13,[])],14,60).length,0);
  console.log("Floor planner trajectories passed");
})().catch(err=>{console.error(err.message);process.exitCode=1;});
