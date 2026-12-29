// Exercise the real panel module with generated HA states and no device writes.
const fs=require("node:fs"), vm=require("node:vm"), assert=require("node:assert/strict");
const dir="custom_components/reolink_direct/";
function field(){
  return {after(){},before(...siblings){this.beforeNodes=siblings;},children:[],options:[],style:{},dataset:{},add(option){this.options.push(option);},
    replaceChildren(...items){this.children=items;},append(...items){this.children.push(...items);},
    prepend(...items){this.children.unshift(...items);},setAttribute(key,v){this[key]=v;},
    checkValidity(){return this.reportValidity();},
    reportValidity(){return this.type!=="number" || (this.value!=="" && +this.value>=this.min && +this.value<=this.max);}};
}
const context={clearTimeout(){},
  document:{createElement:field,createTextNode:v=>v},
  Option:class{constructor(title,id){this.text=title;this.value=id;}},
  fetch:async url=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(dir+"translations/"+url.split("/").pop().split("?")[0],"utf8"))}),
  confirm:()=>true,
};
const code=fs.readFileSync(dir+"settings.js","utf8");
const Settings=vm.runInNewContext(code.replace("export class CameraSettings","class CameraSettings")+"\nCameraSettings",context);
const limits={noise_rise:[10,3,35],noise_duration:[2,1,30],threshold:[-18,-60,-1],duration:[4,1,30],
  sound_score:[35,5,95],siren_level:[-40,-70,-5],siren_cycles:[2,1,5]};
const soundKeys=["dog_bark","cat_meow","baby_cry","steps","doorbell","knocking","glass_break","car_horn","engine_start","smoke_alarm"];
const audio={listen:false,noise:true,call:true,siren:false,voice_filter:true,speech:false,
  ...Object.fromEntries(soundKeys.map(k=>[k,false])),
  audio_source:"",language:"de",words:"",engine:"",...Object.fromEntries(Object.entries(limits).map(([k,v])=>[k,v[0]]))};
const snapshot={
  controls:[
    {key:"people_interval",type:"number",min:0,max:86400,step:10,value:60},
    {key:"power_led",type:"switch",value:false},
    {key:"main_frame_rate",type:"select",value:"15",options:["10","15"]},
    {key:"sub_bit_rate",type:"select",value:"256",options:["256","512"]}
  ],
  limits,audio,sources:{"camera.other":"Alternative camera"},engines:{},rtsp:false,shared:false
};
const writes=[],changes=[];
const panel={
  language:"de",
  ha:{},
  api:async(action,body)=>{
    if(action==="settings")return structuredClone(snapshot);
    if(action==="control"){
      changes.push(body);
      const item=snapshot.controls.find(c=>c.key===body.control);
      assert.equal(item.value,body.expected);
      item.value=body.desired;
      return structuredClone(snapshot.controls);
    }
    assert.equal(action,"save_audio");
    writes.push(body);
    return {...body.audio};
  }
};
const host={attachShadow(){return {...field(),host:this};}};
(async()=>{
 const helpKeys=new Set();
 panel.helpButton=(key,title)=>{
   helpKeys.add(key);
   const icon=field();
   icon.title=title;
   return icon;
 };
 const page=new Settings(panel,host);
 assert.ok(!code.includes("callService("));
 assert.ok(!code.includes("this.ha.states["));
 assert.ok(!code.includes("config/entity_registry/update"));
 await page.load();
 assert.equal(page.controls.size,3);
 assert.ok(page.controls.has("power_led"));
 assert.ok(page.controls.has("main_frame_rate"));
 assert.ok(page.controls.has("sub_bit_rate"));
 assert.ok(page.cards.has("mainStream") && page.cards.has("subStream"));
 const card=page.cards.values().next().value;
 assert.equal(card.open,true);
 card.open=false;
 // Search operates on existing control rows, never on a camera or a HA service.
 const baseline=page.data.controls;
 const synthetic=Array.from({length:3},(_,n)=>({...baseline.find(c=>c.key==="power_led"),key:"sample"+n}));
 page.data.controls=[...baseline,...synthetic];
 page.render();
 const search=page.toolbar.children[1].children[0];
 const [unmatched]=page.grid.beforeNodes;
 assert.equal(page.controls.get("power_led").apply.hidden,true);
 const originalInput=page.controls.get("power_led").input;
 assert.ok(originalInput);
 originalInput.checked=true;
 originalInput.oninput();
 assert.equal(page.controls.get("power_led").apply.hidden,false);
 assert.equal(page.dirty,true);
 const savedCount=changes.length;
 search.value="stream";
 search.oninput();
 assert.equal(page.searchRows.filter(entry=>!entry.row.hidden).length,2);
 search.value="SAMPLE2";
 search.oninput();
 assert.equal(page.searchRows.filter(entry=>!entry.row.hidden).length,1);
 search.value="none of these";
 search.oninput();
 assert.equal(unmatched.hidden,false);
 search.onkeydown({key:"Escape",preventDefault(){},stopPropagation(){}});
 assert.equal(unmatched.hidden,true);
 assert.equal(page.controls.get("power_led").input,originalInput);
 assert.equal(page.cards.values().next().value.open,false);
 assert.equal(changes.length,savedCount);
 assert.equal(originalInput.checked,true);
 assert.equal(page.dirty,true);
 originalInput.checked=false;
 originalInput.oninput();
 page.data.controls=baseline;
 page.render();
 console.log("Settings search, empty matches, Escape and collapse state OK");
 page.show("detection");
 assert.equal(page.controls.size,1);
 assert.ok(page.controls.has("people_interval"));
 page.show("device");
 assert.ok(page.controls.has("main_frame_rate"));
 assert.equal(page.cards.values().next().value.open,false);
 assert.equal(changes.length,0);
 for(const [tab,id,value] of [["detection","people_interval","120"],["device","power_led",true],["device","main_frame_rate","10"],["device","sub_bit_rate","512"]]){
   page.show(tab);
   const {input}=page.controls.get(id);
   if(input.type==="checkbox")input.checked=value;else input.value=value;
   input.oninput();
   if(tab==="detection"){
     page.cards.get("autoCheck").open=false;
     page.show("audio");
     page.show(tab);
     assert.equal(page.cards.get("autoCheck").open,false);
     assert.equal(String(page.controls.get(id).input.value),value);
     page.cards.get("autoCheck").open=true;
   }
   await page.apply(id);
 }
 assert.equal(changes[0].control,"people_interval");
 assert.equal(changes[0].desired,120);
 assert.equal(changes[0].expected,60);
 assert.equal(changes[1].desired,true);
 assert.equal(changes[2].desired,"10");
 assert.equal(changes[3].control,"sub_bit_rate");
 assert.equal(changes[3].desired,"512");
 assert.equal(changes.length,4);
 assert.ok(changes.every(change=>!("entity_id" in change)));
 snapshot.controls.push(
   {key:"guard_here",type:"button",value:null,confirm:true},
   {key:"firmware",type:"info",value:"v1.0.0"},
   {key:"delay_people",type:"number",value:0,min:0,max:8,step:1,unit:"s"},
   {key:"baby",type:"number",value:5,min:1,max:5,step:1},
   {key:"record_audio",type:"switch",value:false,confirm:true}
 );
 await page.load();
 page.show("device");
 assert.ok(page.controls.has("guard_here"));
 assert.equal(page.controls.get("firmware").input,undefined);
 let consent=0;
 context.confirm=()=>{consent++;return false;};
 await page.apply("guard_here");
 assert.equal(consent,1);
 assert.equal(changes[3].control,"sub_bit_rate");
 assert.equal(changes[3].desired,"512");
 assert.equal(changes.length,4);
 page.show("detection");
 assert.equal(String(page.controls.get("delay_people").input.value),"0");
 assert.equal(+page.controls.get("baby").input.max,5);
 assert.equal(page.controls.has("guard_here"),false);
 assert.ok(!page.title("delay_people").includes("delay_"));
 page.show("audio");
 assert.ok(page.controls.has("record_audio"));
 assert.equal(page.controls.has("baby"),false);
 assert.equal(page.fields.size,Object.keys(audio).length);
 assert.equal(page.dirty,false);
 assert.equal(page.cards.size,7);
 for(const key of soundKeys)assert.equal(page.fields.get(key).checked,false);
 assert.equal(page.fields.get("sound_score").value,35);
 assert.equal(page.cards.get("sound").open,true);
 assert.equal(page.cards.get("speech").open,false);
 page.cards.get("speech").open=true;
 page.cards.get("sound").open=false;
 const words=page.fields.get("words");
 words.value="Hilfe, Komm bitte";
 words.oninput();
 page.show("device");
 panel.language="en";
 await page.localize();
 page.show("audio");
 assert.equal(page.fields.get("words").value,words.value);
 assert.equal(page.cards.get("sound").open,false);
 assert.equal(page.cards.get("speech").open,true);
 assert.equal(page.cards.get("speech").children[0].textContent,page.t("speech"));
 assert.equal(page.audio.language,"de");
 assert.equal(writes.length,0);
 // Invalid values must be revealed before the browser tries to focus a hidden field.
 const bad=page.fields.get("threshold"),call=page.cards.get("call");
 const original=bad.value;
 call.open=false;
 bad.value=999;
 bad.oninput();
 bad.closest=()=>call;
 let focused=false;
 bad.focus=()=>{focused=call.open;};
 await page.saveAudio();
 assert.equal(focused,true);
 assert.equal(writes.length,0);
 bad.value=original;
 bad.oninput();
 await page.saveAudio();
 assert.equal(writes[0].previous.words,"");
 assert.equal(writes[0].audio.words,words.value);
 assert.equal(writes[0].audio.listen,false);
 assert.equal(typeof writes[0].audio.threshold,"number");
 assert.equal(page.dirty,false);
 page.show("device");
 const delayed=[];
 panel.api=()=>new Promise(resolve=>delayed.push(resolve));
 const first=page.load(),second=page.load();
 delayed[1]({...snapshot,audio:{...audio,words:"B"}});
 await second;
 delayed[0]({...snapshot,audio:{...audio,words:"A"}});
 await first;
 assert.equal(page.audio.words,"B");
 for(const key of ["setting_people_interval","setting_listen","saveAudio","revertAudio","retry","findSetting"]){
   assert.ok(helpKeys.has(key),key);
 }
 // Draw zero and digital silence, leave missing seconds blank and ignore late results.
 page.data.audio.listen=true;
 page.audio.listen=true;
 page.audio.threshold=-18;
 page.show("audio");
 const bars=[],lines=[];
 const chart=page.meter;
 const canvas=chart.canvas;
 canvas.clientWidth=334;
 canvas.getContext=()=>({
   scale(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},
   fillRect(...rect){bars.push(rect);},setLineDash(v){lines.push(v.length);}
 });
 context.window={devicePixelRatio:2};
 context.getComputedStyle=()=>({getPropertyValue(){return "";}});
 context.document.hidden=false;
 let timer=null;
 context.setTimeout=(fn,ms)=>{timer={fn,ms};return timer;};
 context.clearTimeout=()=>{timer=null;};
 const oldApi=panel.api;
 const samples=Array(60).fill(null);
 samples[0]=-96;
 samples[59]=0;
 let requests=0;
 panel.api=async action=>{
   assert.equal(action,"levels");
   requests++;
   return {current:0,peaks:samples};
 };
 page.resumeLevel();
 page.resumeLevel();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(requests,1);
 assert.equal(timer.ms,2000);
 assert.equal(bars.length,2);
 assert.ok(bars[1][3]>bars[0][3]);
 assert.equal(lines.at(-1),2);
 assert.match(chart.canvas["aria-label"],/0 dBFS/);
 assert.equal(chart.note.textContent,page.t("chartLegend"));
 let respond;
 panel.api=()=>new Promise(resolve=>{respond=resolve;});
 timer.fn();
 page.stopLevel();
 respond({current:-88,peaks:[]});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(page.samples.current,0);
 assert.equal(timer,null);
 page.samples=null;
 page.drawLevel();
 assert.equal(chart.note.textContent,page.t("chartOffline"));
 page.data.audio.listen=false;
 page.drawLevel();
 assert.equal(chart.note.textContent,page.t("chartDisabled"));
 page.liveMic={current:-27,peaks:[-30,-27]};
 page.drawLevel();
 assert.equal(chart.note.textContent,page.t("micPlaying"));
 assert.equal(chart.canvas.hidden,false);
 page.liveMic=null;
 page.drawLevel();
 assert.equal(chart.canvas.hidden,true);
 panel.api=oldApi;
 console.log("Audio level chart: silence, zero, thresholds, missing samples and late replies OK");
 console.log("Settings: topic tabs, independent disclosure, hidden validation, direct per-camera settings, drafts, localization, audio save and camera race OK");
})().catch(err=>{console.error(err);process.exitCode=1;});
