// Run from the repository root with node tests/dashboard.cjs /path/to/chrome [screenshots-directory].
// The browser loads self-contained modules and simulated HA responses. No cameras or network required.
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),{spawn}=require("node:child_process");
const exe=process.argv[2]||process.env.CHROME_BIN;
if(!exe)throw Error("Supply a local Chrome/Chromium executable");
const base=process.argv[3],root="custom_components/reolink_direct/";
const read=f=>fs.readFileSync(root+f,"utf8");
const profile=fs.mkdtempSync(path.join(os.tmpdir(),"reolink-ui-"));
const chrome=spawn(exe,["--headless","--remote-debugging-pipe","--disable-background-networking","--disable-gpu","--no-first-run","--user-data-dir="+profile],{stdio:["ignore","ignore","pipe","pipe","pipe"],windowsHide:true});

let completed=false;
chrome.on('exit',code=>{
  if(!completed){
    console.error("Chromium exited before the dashboard checks completed",code);
    process.exitCode=1;
  }
});
let id=0,buf='',sessionId;const pending=new Map();
chrome.stderr.on('data',data=>{if(/FATAL/.test(data))console.error(data.toString().slice(-300))});
chrome.stdio[4].setEncoding('utf8');chrome.stdio[4].on('data',data=>{
 buf+=data;while(buf.includes('\0')){let pos=buf.indexOf('\0');let m=JSON.parse(buf.slice(0,pos));buf=buf.slice(pos+1);if(m.id)pending.get(m.id)?.(m);if(m.method==='Runtime.exceptionThrown')console.log(m.params.exceptionDetails.exception?.description?.slice(0,200));}
});
function cmd(method,params={}){return new Promise((ok,no)=>{const n=++id; pending.set(n,m=>{pending.delete(n);m.error?no(m.error):ok(m.result)});chrome.stdio[3].write(JSON.stringify({id:n,method,params,sessionId})+'\0')})}
async function run(expression){let r=await cmd('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value;}
const sleep=t=>new Promise(r=>setTimeout(r,t));

const url=s=>"data:text/javascript;base64,"+Buffer.from(s).toString("base64");
const plan=url(read("plan_view.js"));
const mod=f=>url(read(f).replace(/\.\/plan_view\.js\?v=\d+/,plan));
async function exercise(){
  const $=s=>document.createElement(s);
  function assert(v,label){if(!v)throw Error(label);}
  const wait=(ms=75)=>new Promise(resolve=>setTimeout(resolve,ms));
  const calls=[];
  const image=$("canvas");image.width=640;image.height=360;
  const ctx=image.getContext("2d");ctx.fillStyle="#233447";ctx.fillRect(0,0,640,360);
  const picture=image.toDataURL("image/jpeg").split(",")[1];
  customElements.define("ha-camera-stream",class extends HTMLElement {
    connectedCallback(){this.textContent="LIVE";this.dispatchEvent(new Event("load"));}
  });
  customElements.define("ha-icon",class extends HTMLElement{
    set icon(v){this.textContent={"mdi:arrow-left":"←","mdi:arrow-right":"→","mdi:arrow-down":"↓","mdi:arrow-up":"↑",
      "mdi:refresh":"⟳","mdi:pan":"✥","mdi:close":"×","mdi:fullscreen":"⛶","mdi:stop":"■","mdi:home-outline":"⌂",
      "mdi:image-outline":"▧","mdi:play-circle-outline":"▷","mdi:magnify-plus-outline":"+","mdi:magnify-minus-outline":"−"}[v]||v;}
  });
  document.body.style.cssText="margin:0;font:16px/1.45 Arial;--primary-color:#036ea3;--secondary-text-color:#556575;--primary-text-color:#172c3c";
  const floor={id:"eg",name:"Ground",rooms:[
    {name:"Kitchen",id:"k",points:[[0,0],[6,0],[6,5],[0,5]]},
    {name:"Hall",id:"h",points:[[6,0],[10,0],[10,5],[6,5]]}]};
  const items=["camera.one","camera.two"].map((entity,i)=>({entity,stream:"sub",channel:i,name:"Camera "+(i+1),
    live:entity,battery:false,revision:[0,{}],controls:i?{}:{moves:["Left","Right","Up","Down","ZoomInc","ZoomDec"],home:true,presets:["Table"]}}));
  const attributes={plan:"neonplan3d:main",floor:"eg",room_id:"k",width:10,height:5,bounds:[0,0],camera:"Camera 1",channel:0,
    floor_position_reliable:true,ttl:120,timestamp:new Date().toISOString(),status:"current",
    markers:["person","person","dog"].map((type,i)=>({type,x_pct:10+i*18,y_pct:65,confidence:.85})),marker_labels:{person:["Person","Person"],dog:["Hund","Dog"]}};
  const h={language:"de",connected:true,states:{"camera.one":{state:"idle",attributes:{}},"camera.two":{state:"idle",attributes:{}},
    "sensor.markers":{entity_id:"sensor.markers",attributes}},callWS:async m=>{
      calls.push(m);
      if(m.type.endsWith("/building/get"))return {building:{floors:[floor]}};
      if(m.type.endsWith("/plans/list"))return {plans:[{id:"main",name:"House"}]};
      if(m.action==="list")return items;
      if(m.action==="status")return structuredClone(items.find(x=>x.entity===m.entity));
      if(m.action==="frame")return {age:0,picture,labels:[["Person","Person"]],revision:[0,{}],
        boxes:[[0,91,.2,.3,.43,.75]],native:{people:true},native_boxes:[]};
      if(m.action==="start"||m.action==="stop")return true;
      throw Error(m.action);
    }};
  const set=(el,config)=>{el.setConfig(config);el.hass=h;document.body.append(el);return el;};
  const config={entity:"camera.one",marks:true,scores:true};
  const first=set($("reolink-direct-video"),config);
  const second=set($("reolink-direct-video"),{entity:"camera.two"});
  const editor=set($("reolink-direct-video-editor"),config);
  await wait(240);
  assert(editor.shadowRoot.querySelector("#entity").options.length===3,"channel options");
  assert(first.media.querySelector("canvas")&&first.foot.textContent.includes("Person"),"matching snapshot");
  assert(!second.info?.controls.moves && second.info?.channel===1,"independent fixed camera");
  const rect=first.stage.getBoundingClientRect();
  const target=first.shadowRoot.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
  assert(target===first.expand,"tap target covers the whole image");
  target.click();assert(first.dlg.matches(":modal"),"tap opens modal");first.expand.click();
  first.bar.lastChild.click();
  const left=first.ptz.querySelector('button[aria-label="Links"]');
  left.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter"}));
  left.dispatchEvent(new KeyboardEvent("keyup",{key:"Enter"}));
  assert(!first.media.firstChild && calls.some(m=>m.action==="stop"),"motion clears frame, key release stops");
  await first.open("live");first.toggle();await wait();
  assert(first.dlg.matches(":modal")&&first.player,"full screen player");
  first.toggle();await wait();
  assert(!first.player&&first.mode==="still"&&first.media.firstChild,"exit player");
  first.move("Up");first.stop();first.move("Down");first.ptz.querySelector("button").dispatchEvent(new Event("pointercancel"));
  assert(!first.held,"pointer cancellation");
  first.hass={...h,connected:false};assert(!first.player&&first.foot.querySelector("button"),"offline");
  first.hass=h;await wait();assert(first.media.querySelector("canvas"),"reconnected");
  first.setConfig({entity:"camera.two",start:"live"});await wait();
  assert(first.player&&first.ptz.hidden&&!first.payload,"channel change");
  first.remove();second.remove();editor.remove();
  assert(!first.poll||!first.active,"hidden card");
  const count=calls.filter(c=>c.action==="frame").length;
  const plan=set($("reolink-direct-plan"),{entities:["sensor.markers"]});await wait();
  const pins=el=>el.shadowRoot.querySelectorAll(".dot");
  assert(pins(plan).length===3,"two people and an animal");
  plan.setConfig({entities:["sensor.markers"],classes:["person"]});
  assert(pins(plan).length===2,"class filter");
  plan.setConfig({entities:["sensor.markers"]});
  const update=a=>{plan.hass={...h,states:{...h.states,"sensor.markers":{entity_id:"sensor.markers",attributes:a}}};};
  update({...attributes,markers:[]});assert(!pins(plan).length,"successful empty image");
  update({...attributes,status:"stale",ttl:1,timestamp:new Date(Date.now()-850).toISOString()});
  assert(plan.shadowRoot.querySelectorAll(".old").length===3,"stale marker styling");
  await wait(255);assert(!pins(plan).length,"expiry");
  update(attributes);
  const nf={...h,states:{"sensor.markers":{entity_id:"sensor.markers",attributes:{...attributes,plan:"nextfloor"}}}};
  const plugin=window.__nextfloorPlugins[0];
  const nfCard=plugin.roomSections[0].render({hass:nf,room:floor.rooms[0]});
  document.body.append(nfCard);await wait();
  assert(pins(nfCard).length===3 && !plugin.roomSections[0].render({hass:nf,room:floor.rooms[1]}),"NextFloor room placement");
  assert(calls.filter(c=>c.action==="frame").length===count,"no snapshot on plan load");
  nfCard.remove();
  const host=$("div");
  const panel={ha:h,el:()=>host,helpButton:()=>$("button"),language:"de",objectNames:[["Person","Person"],["Hund","Dog"]],
    format:n=>n.toFixed(2),camera:{plan_entity:"sensor.markers",plan:{config:null,revision:""},room:{name:"Kitchen",width:5,depth:4}},
    api:async(action,args)=>({revision:"test",config:structuredClone(args.plan)})};
  document.body.append(host);
  const link=new window.PlanLink(panel);link.sync();link.root.open=true;await wait();
  link.changeProvider("neonplan3d:main");await wait();link.floor("eg",true);link.u.room.value="k";link.u.room.onchange();
  link.cfg.target=[[50,20],[50,60]];link.write();link.changed();await link.save();await wait();
  assert(panel.camera.plan.config.room_id==="k"&&link.u.yaml.textContent.includes("neonplan3d-card"),"plan save + example");
  assert(window.project(link.cfg,[2.5,2]).map(Math.round).join(",")==="42,40","rotated test point");
  host.remove();
  first.setConfig(config);first.hass=h;document.body.prepend(first);await wait(250);
  if(first.ptz.hidden)first.bar.lastChild.click();
  window.test={first,plan,h,config,wait};
  return "two cameras, editor, keyboard, stop, modal, reconnect, filtering, expiry, NextFloor, NeonPlan, projection OK";
}
(async()=>{
  const {targetId}=await cmd("Target.createTarget",{url:"about:blank"});
  sessionId=(await cmd("Target.attachToTarget",{targetId,flatten:true})).sessionId;
  await cmd("Runtime.enable");
  const size=(width,height)=>cmd("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:false});
  await run("import('"+mod("rooms.js")+"').then(()=>true)");
  await run("import('"+mod("planner.js")+"').then(m=>{window.FloorPlanner=m.FloorPlanner;return true})");
  for(const [w,language] of [[320,"de"],[1120,"en"]]){
    await size(w,740);
    console.log(await run("("+checkFloorPlanner.toString()+")("+JSON.stringify(language)+")"));
  }
  for(const [w,language] of [[320,"de"],[375,"en"]]){
    await size(w,740);
    console.log(await run("("+checkRecovery.toString()+")("+JSON.stringify(language)+")"));
  }
  await size(375,812);
  await run("(async()=>{await import('"+mod("cards.js")+"');await import('"+mod("nextfloor.js")+"');window.PlanLink=(await import('"+mod("plan_editor.js")+"')).PlanLink;window.project=(await import('"+plan+"')).project;return true})()");
  await run("import('"+mod("archive.js")+"').then(module=>{window.archiveModule=module;return true})");
  const panelCss=read("rooms.js").match(/<style>([\s\S]*?)<\/style>/)[1];
  console.log(await run("("+checkWallLayout.toString()+")("+JSON.stringify(panelCss)+")"));
  await run("import('"+mod("settings.js")+"').then(module=>{window.Settings=module.CameraSettings;return true})");
  console.log(await run("("+checkWall.toString()+")()"));
  console.log(await run("("+checkWallTiming.toString()+")()"));
  await run("import('"+mod("insights.js")+"').then(module=>{window.Insights=module.Insights;return true})");
  console.log(await run("("+checkInsights.toString()+")()"));
  console.log(await run("("+checkEventTracks.toString()+")()"));
  console.log(await run("("+exercise.toString()+")()"));
  for(const [w,h,language,full] of [[375,812,"de",false],[812,375,"en",true],[320,700,"en",false],[1120,830,"de",false]]){
    await size(w,h);
    console.log(await run("("+checkProtection.toString()+")("+JSON.stringify(language)+")"));
    await run("document.documentElement.style.cssText="+JSON.stringify(w===320||w===812?"background:#252728;--card-background-color:#202325;--secondary-background-color:#333639;--divider-color:#586067":"background:white"));
    await run("document.body.style.setProperty('--primary-text-color','"+(w===320||w===812?"#fff":"#172c3c")+"');document.body.style.setProperty('--secondary-text-color','"+(w===320||w===812?"#b8c2c9":"#556575")+"')");
    const ok=await run("(async()=>{const {first,plan,h,wait}=test;const h2={...h,language:'"+language+"'};first.hass=h2;plan.hass=h2;await wait(180);if(!!first.full!=="+full+")first.toggle();await wait();return [document.documentElement.scrollWidth,first.dlg.scrollWidth,first.dlg.clientWidth,first.dlg.matches(':modal'),first.stage.clientHeight]})()");
    console.log(w,h,ok);if(ok[0]>w+1||ok[1]>ok[2]+2||ok[3]!==full||!ok[4])throw Error("layout");
    if(base){const shot=await cmd("Page.captureScreenshot",{format:"png"});fs.writeFileSync(path.join(base,"card-"+w+".png"),Buffer.from(shot.data,"base64"));}
  }
  completed=true;
})().catch(err=>{console.error(String(err).slice(0,480));process.exitCode=1;}).finally(()=>chrome.kill());

async function checkFloorPlanner(language){
  const assert=(ok,what)=>{if(!ok)throw Error("Floor planner "+what);};
  const host=document.createElement("div");
  document.body.append(host);
  let state={plan:{rooms:[],ttl:180},now:100,revision:"",
    cameras:Array.from({length:7},(_,i)=>({key:"cam"+i,name:"Camera "+i+" · courtyard and parking",
      geometry:"v1",status:"unassigned",items:[],interval:30,width:6,depth:4}))};
  let requests=0;
  const panel={generalOpen:true,isConnected:true,language,objectNames:[["Person","Person"],["Hund","Dog"]],
    el:()=>({open:true}),api:async(action,body)=>{
      requests++;
      if(action==="save_planner"){
        assert(body.revision==="" && body.plan.rooms[0].cameras.length===7,"assignments");
        state={...state,plan:structuredClone(body.plan),revision:"saved",
          cameras:state.cameras.map((c,i)=>({...c,status:"current",captured:100,verified:true,
            items:[{type:i?"person":"dog",x:.5+i*.6,y:1}]}))};
      }else assert(action==="planner","read only");
      return structuredClone(state);
    }};
  const view=new window.FloorPlanner(panel,host);
  const root=host.shadowRoot;
  const fits=()=>assert(host.scrollWidth<=host.clientWidth+1,"horizontal overflow");
  try{
    await view.refresh();
    root.querySelector("button.strong").click();
    root.querySelector("button.strong").click();
    for(let i=0;i<7;i++){
      const chooser=[...root.querySelectorAll("select")].find(s=>[...s.options].some(o=>o.value==="cam"+i));
      chooser.value="cam"+i;
      chooser.dispatchEvent(new Event("change"));
    }
    fits();
    assert(root.querySelectorAll("svg .area").length===7,"area preview");
    await view.save();
    assert(root.querySelectorAll(".hit").length===7,"all cameras");
    assert(view.summary.textContent.includes("(7)"),"status");
    root.querySelector(".hit").click();
    assert(root.querySelector(".hit").textContent.includes("X "),"coordinates");
    const filter=root.querySelectorAll("select")[1];
    filter.value="animal";
    filter.dispatchEvent(new Event("change"));
    assert(root.querySelectorAll(".hit").length===1,"species filter");
    fits();
    const before=requests;
    panel.generalOpen=false;view.sync();
    assert(!view.timer && !view.data && !root.querySelector(".hit"),"pause");
    panel.generalOpen=true;view.sync();
    await Promise.resolve();
    assert(requests===before+1 && root.querySelector(".hit"),"resume");
    const instant=performance.now();
    const almostOld=structuredClone(state);
    almostOld.now=100+state.plan.ttl-.25;
    view.accept(almostOld,instant-500);
    assert(!root.querySelector(".hit"),"expire detections during transit");
    view.accept(structuredClone(state),performance.now());
    let deliver;
    panel.api=()=>new Promise(resolve=>{deliver=resolve;});
    const late=view.refresh();
    view.edit();
    const pending=view.draft;
    deliver({...state,revision:"late"});
    await late;
    assert(view.draft===pending && view.data.revision==="saved","ignore late response");
    return "Floor planner "+language+" "+innerWidth+"px · seven cameras, filters, edit and resume OK";
  }finally{view.close();host.remove();}
}
async function checkInsights(){
  const root=document.createElement("div"),calls=[];
  root.style.width="284px";
  document.body.append(root);
  const cameras=Array.from({length:7},(_,i)=>({key:"cam"+i,name:"Hof <b>"+i+"</b> · Balkon Südwest",plan:{config:null}}));
  const panel={cameras,camera:cameras[0],language:"de",objectNames:[["Person","Person"]],
    api:async(action,{command,key,preferences})=>{
      calls.push({action,command,key,preferences});
      return {config:{profile:"off",index:false,targets:[],tracking:false,window:90,notify:"",repairs:false,
        presence:"",kinds:["people"],media:"text",duration:30,cooldown:180,quiet_from:"00:00",quiet_to:"00:00",revision:"abc"},
        services:["mobile_app_test_phone"],people:["person.guest"],resources:{memory:36,load:.7},
        health:cameras.map(c=>({key:c.key,state:"ok",total:5,interval:10,auto:true,index:"off",notify:"off",outages:0,timeouts:0})),
        tracks:[],rated:[],sample:{id:"abc",at:1720000000,phase:"day",positions:[{type:"person",confidence:.9,image_x_pct:80,image_y_pct:60}]},
        history:{"person/day":{correct:0,false:3,wrong:0,missed:0,cells:{"0-1":3},minimum:0,suggestion:.7}}};
    }};
  const view=new window.Insights(panel,root);
  await view.load();
  const ui=root.shadowRoot;
  if(ui.querySelectorAll(".health").length!==7||ui.querySelector("b"))throw Error("health cards or unsafe name");
  ui.querySelectorAll("details").forEach(d=>d.open=true);
  if(root.scrollWidth>root.clientWidth+1)throw Error("narrow automation controls overflow "+root.scrollWidth);
  const profile=ui.querySelector('[name="profile"]');
  profile.value="eco";profile.dispatchEvent(new Event("input",{bubbles:true}));
  if(!view.dirty)throw Error("draft not tracked");
  ui.querySelector('form').requestSubmit();
  await new Promise(resolve=>setTimeout(resolve,10));
  const saved=calls.at(-1);
  if(saved.command!=="save"||saved.preferences.profile!=="eco"||saved.preferences.revision!=="abc"||saved.key!=="cam0")throw Error("save automation draft");
  panel.language="en";view.localize();
  ui.querySelector('[data-verdict="false"]').click();
  await new Promise(resolve=>setTimeout(resolve,10));
  if(calls.at(-1).preferences.verdict!=="false"||calls.at(-1).preferences.id!=="abc")throw Error("feedback not tied to sample");
  root.remove();
  return "Health, profiles, feedback, narrow automation UI OK";
}

async function checkRecovery(language){
  const panel=document.createElement("reolink-direct-rooms");
  document.body.style.margin="0";
  document.body.append(panel);
  const de=language==="de";
  let connections=[{name:"Argus"+"A".repeat(60),state:"setup_retry",failure:"setup_timeout"}];
  const actions=[];
  panel.hass={locale:{language},themes:{darkMode:de},callWS:async ({action})=>{
    actions.push(action);
    return {connections,cameras:[],profiles:{},classes:{}};
  }};
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const el=id=>panel.shadowRoot.getElementById(id);
  const box=el("linkPanel");
  if(!box.open||!box.offsetHeight||box.scrollWidth>box.clientWidth+1||
      box.getBoundingClientRect().right>innerWidth+1||!box.innerText.includes(de?"Zeitüberschreitung":"Timeout")||
      !box.innerText.includes("Home Assistant"))throw Error("Offline diagnostics hidden or clipped: "+box.innerText);
  connections=[{name:"A",state:"loaded",sleeping:true},
    {name:"B",state:"loaded",failure:"events_timeout",retry:"2025-01-01T10:00:00Z"},
    {name:"C",state:"setup_error",failure:"auth_error"}];
  el("linkRefresh").focus();
  if(panel.shadowRoot.activeElement!==el("linkRefresh"))throw Error("Refresh is not focusable");
  await el("linkRefresh").onclick();
  for(const text of de?["Schlafmodus","Ereignisabruf","Nächster Versuch","Anmeldedaten"]:
                        ["Sleeping","Event query","Next attempt","credentials"]){
    if(!box.innerText.includes(text))throw Error("Missing status: "+text);
  }
  if(actions.some(action=>action!=="list"))throw Error("Unexpected camera request");
  panel.remove();
  return "Offline recovery, refresh and keyboard focus OK: "+language+" "+innerWidth;
}

async function checkProtection(language){
  const host=document.createElement("section");
  document.body.append(host);
  host.style.cssText="--surface:#fff;--line:#eee;--ink:#123;--field:#555";
  const de=language==="de", calls=[];
  const source=document.createElement("canvas");
  source.width=640;source.height=360;
  const panel={language,camera:{key:"a"},api:async(action,args)=>{
    calls.push({action,...args});
    if(action==="mask_preview")return source.toDataURL("image/jpeg").split(",")[1];
    if(action==="save_protection")return {protection:{...args.protection,revision:"2"},storage:{}};
    throw Error("unexpected request");
  }};
  const s=new window.Settings(panel,host);
  s.data={controls:[],protection:{mode:"off",continuous:15,event:1440,masks:[],revision:"1"},storage:{}};
  s.ui[language]={};s.render();
  for(const key of ["storage","masks"])s.cards.get(key).open=true;
  const root=host.shadowRoot, find=sel=>root.querySelector(sel);
  const mask=s.cards.get("masks"), storage=s.cards.get("storage");
  if(!mask.textContent.includes(de?"Lokale Bildmasken":"Local image masks")||calls.length)throw Error("mask labels / automatic capture");
  await mask.querySelector("button.loadMask").onclick();
  const canvas=find("canvas.maskCanvas"), r=canvas.getBoundingClientRect();
  if(!r.width || Math.abs(r.width/r.height-640/360)>.05)throw Error("preview aspect");
  for(const [type,x,y] of [["pointerdown",.75,.8],["pointerup",.25,.2]]){
    canvas.dispatchEvent(new PointerEvent(type,{pointerId:1,clientX:r.left+x*r.width,clientY:r.top+y*r.height}));
  }
  if(!s.dirty)throw Error("changed draft");
  await mask.querySelector(".saveMask").onclick();
  if(!calls[1].protection.masks[0].every((v,i)=>Math.abs(v-[250,200,750,800][i])<10))throw Error("scaled mask");
  if(calls[1].key!=="a"||!panel.camera.masked)throw Error("channel");
  const mode=storage.querySelector("select");
  mode.value="event";mode.dispatchEvent(new Event("change"));
  await storage.querySelector(".saveStorage").onclick();
  if(calls[2].protection.mode!=="event"||calls[2].protection.masks.length!==1||calls[2].protection.revision!=="2")throw Error("preserve mask");
  if(host.scrollWidth>host.clientWidth+1){
    const right=host.getBoundingClientRect().right;
    throw Error("settings overflow "+host.scrollWidth+"/"+host.clientWidth+" "+
      [...root.querySelectorAll("*")].filter(el=>el.getBoundingClientRect().right>right+1)
        .map(el=>el.nodeName+"."+el.className+" "+el.getBoundingClientRect().width).slice(0,12));
  }
  host.remove();
  return "storage + mask: "+language+" "+window.innerWidth;
}

function checkWallLayout(panelCss){
  // The host panel gives every label flex:1. An isolated wall cannot reproduce that collision.
  const host=document.createElement("section");
  const shadow=host.attachShadow({mode:"open"});
  shadow.innerHTML='<style>'+panelCss+'</style><div id="archiveBody"></div>';
  document.body.append(host);
  const root=shadow.getElementById("archiveBody");
  const panel={language:"de",scheduleOverview(){},cameras:Array.from({length:7},(_,i)=>({
    key:String(i),name:"Reolink Kamera "+(i+1)+" · Eingang Nordwest",battery_scan:i===0
  }))};
  const wall=new window.archiveModule.ArchiveWall(panel,root);
  const el=wall.el;
  for(const [width,language] of [[264,"de"],[320,"en"],[360,"de"],[540,"de"],[980,"en"]]){
    host.style.width=width+"px";
    panel.language=language;
    for(const mode of ["live","archive"]){
      el("mode").value=mode;
      wall.localize();
      wall.archiveReady=mode==="archive";
      wall.active=wall.rows;
      wall.from=100;wall.until=3700;
      for(const row of wall.active){
        row.files=[[100,1700]];
        row.events=[[1000,"people","camera"]];
        row.hasEventData=true;
      }
      wall.renderEvents();
      for(const section of root.querySelectorAll("details"))section.open=true;
      const check=(ok,name)=>{if(!ok)throw Error([name,mode,width,language].join(" "));};
      check(root.scrollWidth<=root.clientWidth+1,"wall overflow");
      for(const box of root.querySelectorAll(".sources label")){
        check(box.clientWidth>=200 && box.clientHeight>=44 && box.clientHeight<100,"camera label");
      }
      for(const id of mode==="live"?["mode","interval","delay"]:["mode","quality","buffer","rate","eventSource"]){
        check(el(id).clientWidth>=100 && el(id).clientHeight>=42,id);
      }
      if(mode==="archive"){
        check(el("startTime").clientWidth>=230,"date field");
        const strips=root.querySelectorAll(".arcStrip");
        check(strips.length===7 && [...strips].every(s=>s.clientWidth>=200 && s.clientHeight>=44),"event tracks");
      }
    }
  }
  wall.rows[0].box.click();
  if(!el("cameraCount").textContent.includes("6 / 7"))throw Error("selection count");
  wall.close();host.remove();
  return "Embedded archive and live controls with seven cameras OK";
}

async function checkWall(){
  const {ArchiveWall,localInput,segment,findFrame,fileTime}=window.archiveModule;
  const assert=(ok,key)=>{if(!ok)throw Error(key)};
  const root=document.createElement("div");
  root.id="archiveBody";
  document.body.append(root);
  const at=Math.floor(Date.now()/1000)-300, calls=[];
  const panel={generalOpen:true,language:"de",cameras:[{key:"a",name:"Door"},{key:"b",name:"Yard"}],
    scheduleOverview(){},api:async(action,args)=>{
      calls.push({action,...args});
      if(action==="wall_frame")return {time:Date.now()/1000,jpeg:"AA==",
        source_time:args.key==="a"?Date.now()/1000-.5:null};
      if(args.clip_seconds)return {mp4:"AAAA",has_audio:false};
      return {files:[[at,at+30]],has_index:false,index_status:"unsupported",index_source:"recorder",
        events:[[at+5,"people","camera"],[at+9,"animal","local"],[at+15,"motion","recorder"]]};
    }};
  const wall=new ArchiveWall(panel,root);
  const el=wall.el;
  assert(root.querySelector(".gridWall").hidden,"no empty camera tiles on entry");
  assert(!calls.length && wall.rows.length===2,"no automatic capture");
  assert(!segment([[1,4]],4,7) && segment([[5,10]],3,7).join()==="5,7","gap");
  assert(!findFrame([{time:8}],7,5) && !findFrame([{time:8}],19,5),"no future/stale frame");
  assert(fileTime("Reolink_20240412_135900.mp4")==="2024-04-12T13:59:00","cloud time");
  el("mode").value="archive";
  el("mode").onchange();
  el("startTime").value=localInput(at*1000);
  assert(!calls.length && el("hours").children.length>=23,"calendar is lazy");
  const oldDate=el("calendar").value;
  el("calendar").value="2025-01-03";
  el("calendar").onchange();
  wall.rows[0].offset.value="2000";
  assert(wall.range(wall.rows[0],at,at+10)===undefined,"empty corrected range");
  wall.rows[0].files=[[at-30,at+50]];
  assert(wall.range(wall.rows[0],at,at+10)[0]===at-2,"apply camera correction before fetching");
  wall.rows[0].offset.value="0";
  wall.rows[0].files=[];
  const dayLoad=wall.countDay();
  wall.cancelDay();
  await dayLoad;
  assert(calls.length===1 && calls[0].thumbnails===false && !calls[0].clip_seconds,"cancel day count before second request");
  calls.length=0;
  el("calendar").value=oldDate;
  el("calendar").onchange();
  const row=wall.rows[1],transfer=new DataTransfer();
  transfer.items.add(new File(["test"],"private-example.mp4",{type:"video/mp4"}));
  row.file.files=transfer.files;
  row.file.onchange();
  await wall.start();
  assert(!root.querySelector(".gridWall").hidden,"show selected camera tiles");
  assert(calls.length===2 && calls.every(c=>c.key==="a") && calls[1].clip_seconds===10,"no cloud file on wire");
  assert(row.url.startsWith("blob:") && wall.rows[0].begin===row.begin,"shared clock");
  assert(el("marks").children.length===3,"event buttons");
  assert(el("rate").options[0].value===".25" && el("rate").options[el("rate").length-1].value==="8","extended speed range");
  el("quiet").value="5";
  el("quiet").onchange();
  assert(el("marks").children.length===2 && el("marks").textContent.includes("Door"),"group events by quiet interval");
  el("quiet").value="0";
  el("quiet").onchange();
  el("audio").value="a";
  await el("audio").onchange();
  assert(calls.at(-1).clip_audio===true && !wall.rows[0].video.muted && row.video.muted,"one audio track");
  assert(wall.rows[0].info.textContent.includes("Keine Tonspur"),"selected SD track unavailable");
  await wall.prefetch();
  const count=calls.length;
  await wall.rollover();
  assert(wall.position===at+10 && calls.length===count,"reuse prefetched clip");
  el("scrub").value="20";
  el("scrub").oninput();
  assert(el("preview").textContent.includes(wall.clock((at+20)*1000)),"scrub preview");
  await el("scrub").onchange();
  assert(wall.position===at+20,"commit scrub");
  el("eventSource").value="recorder";
  el("eventSource").onchange();
  assert(el("marks").children.length===1 && el("marks").textContent.includes("HA-Verlauf"),"recorder filter");
  el("eventSource").value="";
  el("eventKind").value="animal";
  el("eventKind").onchange();
  assert(el("marks").children.length===1,"kind filter");
  el("marks").firstChild.click();
  await new Promise(resolve=>setTimeout(resolve,30));
  assert(calls.at(-1).archive_start===at+7,"two second pre-roll");
  assert(root.scrollWidth<=root.clientWidth+1,"mobile wall "+JSON.stringify([root.clientWidth,root.scrollWidth,
    [...root.querySelectorAll("*")].filter(n=>n.getBoundingClientRect().right>root.getBoundingClientRect().right+1)
      .map(n=>n.tagName+"."+n.id+":"+n.offsetWidth).slice(0,8)]));
  const beforeStop=calls.length;
  wall.nextClip={ready:new Promise(resolve=>setTimeout(resolve,10))};
  const pending=wall.rollover();
  wall.stop();
  await pending;
  assert(calls.length===beforeStop && !wall.running,"stop discards pending segment switch");
  assert(!row.url && !row.video.hasAttribute("src"),"released");
  el("mode").value="live";
  el("mode").onchange();
  el("adaptive").checked=true;
  await wall.start();
  await new Promise(resolve=>setTimeout(resolve,260));
  assert(wall.rows.every(r=>r.frames.length===1),"parallel frames");
  const frame=wall.rows[0].frames[0];
  assert(frame.measured && frame.time===frame.source_time && !row.frames[0].measured,"prefer source time over estimate");
  assert(window.archiveModule.delayFor([{samples:[.2,.3,.4]},{samples:[19]}],2,5)===5,"bounded automatic delay");
  assert(window.archiveModule.delayFor([{samples:[.2,.3,.4]}],2,5)<3,"recover after latency spike");
  assert(wall.rows.every(r=>r.info.textContent.includes("ms")),"per-camera timing");
  wall.close();
  assert(wall.rows.every(r=>!r.frames.length && !r.file.files.length),"buffer and input released");
  root.remove();
  return "Synchronized wall, cloud privacy, recording gaps, local buffering and cleanup OK";
}

async function checkWallTiming(){
  const assert=(ok,key)=>{if(!ok)throw Error(key)};
  const root=document.body.appendChild(document.createElement("div"));
  const epoch=Date.now(), originalNow=Date.now, originalInterval=window.setInterval;
  const requests={fast:[],slow:[]};
  let ms=0,tick;
  const panel={generalOpen:true,language:"en",scheduleOverview(){},
    cameras:Object.keys(requests).map(key=>({key,name:key})),
    api:(_,args)=>new Promise(resolve=>requests[args.key].push(()=>resolve({time:Date.now()/1000,jpeg:"AA=="})))};
  const wall=new window.archiveModule.ArchiveWall(panel,root);
  const [fast,slow]=wall.rows;
  const flush=()=>new Promise(resolve=>setTimeout(resolve,0));
  const advance=duration=>{
    for(let i=0;i<duration;i+=200){
      ms+=200;
      const before=wall.position;
      tick();
      assert(wall.position>before && wall.delay<=5,"live clock stalled or exceeded delay cap");
    }
  };
  const sample=()=>{
    clearTimeout(wall.capture);
    wall.sample(wall.generation);
  };
  try{
    Date.now=()=>epoch+ms;
    Object.defineProperty(performance,"now",{configurable:true,value:()=>ms});
    window.setInterval=fn=>{tick=fn};
    wall.el("adaptive").checked=true;
    wall.el("interval").value="2";
    await wall.start();
    for(let i=0;i<14;i++){
      if(i)sample();
      advance(i===0?200:400);
      requests.fast.shift()();
      await flush();
      advance(i===0?1800:1600);
      if(i===1){
        assert(fast.shown===fast.frames[0] && fast.info.textContent.includes("200 ms") &&
          fast.info.textContent.includes("3.8 s"),"timings must describe the displayed buffered frame");
      }
    }
    assert(requests.slow.length===1 && fast.frames.length===14 && fast.shown,"one slow request must not block fast tiles");
    requests.slow.shift()();
    await flush();
    assert(slow.samples[0]===28,"simulated 28 s round trip");
    advance(4000);
    assert(wall.delay>3 && wall.el("note").textContent.includes("Frame spread"),"adjust delay and show spread");
    for(let i=0;i<9;i++){
      sample();
      advance(200);
      for(const queue of Object.values(requests))queue.shift()();
      await flush();
      advance(1800);
    }
    assert(wall.delay<3 && Math.abs(Date.now()/1000-wall.position-wall.delay)<.01,"recover the actual live edge");
    wall.el("seek").value="58";
    wall.el("seek").oninput();
    const pausedAt=wall.position;
    const age=fast.info.textContent;
    ms+=1000;
    tick();
    assert(wall.position===pausedAt && fast.info.textContent!==age,"age advances on pause but the frame stays put");
    wall.toggle();advance(200);
    assert(wall.position<wall.end-1 && wall.position>pausedAt,"resume from scrubbed position");
    wall.follow();
    assert(wall.position===wall.end,"follow the live edge");
    sample();
    wall.el("adaptive").checked=false;
    await wall.start();
    assert(requests.fast.length===2 && wall.delay===5,"restart independent of obsolete requests");
    requests.fast.shift()();
    await flush();
    sample();
    assert(!fast.frames.length && requests.fast.length===1,"ignore late response and keep current lock");
  }finally{
    wall.close();root.remove();
    Date.now=originalNow;window.setInterval=originalInterval;delete performance.now;
  }
  return "Buffered frame timings, 28 s latency, recovery and restart OK";
}

async function checkEventTracks(){
  const assert=(ok,key)=>{if(!ok)throw Error(key)};
  const root=document.body.appendChild(document.createElement("div"));
  root.id="archiveBody";root.style.width="264px";
  const at=Math.floor(Date.now()/1000)-7200,calls=[];
  const data={
    a:{files:[[at,at+60],[at+60,at+83],[at+86,at+100],[at+101,at+102],[at+102,at+103],[at+107,at+110]],
      has_index:false,index_status:"unsupported"},
    b:{files:[[at,at+95]],has_index:true,events:[[at+61,"vehicle","index"],[at+85,"animal","camera"],
      [at+85,"people","local"],[at+105,"people","recorder"]]},
    c:{files:[],has_index:true,events:[]},d:null
  };
  const panel={generalOpen:true,language:"en",scheduleOverview(){},
    cameras:Object.keys(data).map(key=>({key,name:"Camera "+key})),
    api:async(_,args)=>{
      if(args.clip_seconds){calls.push(args);return {mp4:"AAAA"}}
      if(!data[args.key])throw Error("offline");
      return data[args.key];
    }};
  const wall=new window.archiveModule.ArchiveWall(panel,root),el=wall.el;
  try{
    el("mode").value="archive";el("mode").onchange();
    el("startTime").value=window.archiveModule.localInput(at*1000);
    await wall.start();
    el("eventTrack").open=true;
    const tracks=el("tracks");
    assert(tracks?.children.length===4 && tracks.querySelectorAll(".arcTick").length===4,"hour timeline per camera");
    assert(tracks.children[0].textContent.includes("No event data") &&
      tracks.children[2].textContent.includes("Recording gap") &&
      tracks.children[3].textContent.includes("unreachable") && !tracks.children[3].textContent.includes("Recording gap"),
      "distinguish missing metadata, recording gaps and search failures");
    assert(root.scrollWidth<=root.clientWidth+1,"narrow event tracks");
    const filter=(id,value)=>{el(id).value=value;el(id).onchange()};
    filter("eventCam","a");
    assert(!tracks.querySelector(".arcTick") && !el("marks").children.length,"filter by camera");
    filter("eventCam","b");filter("eventKind","vehicle");filter("eventSource","index");filter("lead","4");
    assert(tracks.querySelectorAll(".arcTick").length===1 && el("marks").children.length===1,"combined filters");
    calls.length=0;
    tracks.querySelector("button:not(:disabled)").click();
    await new Promise(resolve=>setTimeout(resolve,0));
    assert(calls.length===2 && calls.every(c=>c.archive_start===at+60 && c.archive_start+c.clip_seconds>at+61),
      "a neighbouring file must not cut off the event");
    filter("eventKind","people");filter("eventSource","local");
    calls.length=0;
    el("marks").firstChild.click();
    assert(calls.length===2 && calls.every(c=>c.archive_start===at+81),"full four second pre-roll on all tracks");
    assert(wall.end===at+86,"another camera's gap must not truncate playback before the event");
    filter("eventSource","");filter("lead","0");
    const strip=tracks.querySelector(".arcStrip");
    strip.dispatchEvent(new MouseEvent("click",{detail:1,clientX:strip.getBoundingClientRect().right-1}));
    assert(wall.position===at+105,"click near the right edge opens the nearest matching event");
    filter("eventSource","recorder");
    assert(el("marks").textContent.includes("Recording gap"),"event without recording");
    filter("lead","4");
    el("marks").firstChild.click();
    assert(wall.position<=at+105 && wall.end>at+105,"multiple short files before an event in a gap");
    panel.language="de";wall.localize();
    assert(tracks.children.length===1 && el("eventCam").value==="b","retain camera filter on language change");
    filter("eventCam","");
    assert(tracks.textContent.includes("Keine Ereignisdaten") && el("marks").textContent.includes("Aufnahmelücke"),"translated gaps");
    filter("eventCam","b");wall.rows[1].box.click();
    await wall.start();
    assert(!el("eventCam").value && tracks.children.length===3,"clear inactive camera filter on next search");
    wall.rows[0].box.click();wall.rows[2].box.click();
    await wall.start();
    assert(el("note").textContent.includes("nicht erreichbar"),"failed search must not claim there are no recordings");
    wall.stop();
    assert(!tracks.children.length,"release timeline");
  }finally{wall.close();root.remove()}
  return "Filtered timeline, synchronized pre-roll, file boundaries and distinct gaps OK";
}
