// Exercise the real panel module with generated HA states and no device writes.
const fs=require("node:fs"), vm=require("node:vm"), assert=require("node:assert/strict");
const dir="custom_components/reolink_direct/";
function field(){
  return {children:[],options:[],style:{},dataset:{},add(option){this.options.push(option);},
    replaceChildren(...items){this.children=items;},append(...items){this.children.push(...items);},
    prepend(...items){this.children.unshift(...items);},setAttribute(key,v){this[key]=v;},
    checkValidity(){return this.reportValidity();},
    reportValidity(){return this.type!=="number" || (this.value!=="" && +this.value>=this.min && +this.value<=this.max);}};
}
const context={
  document:{createElement:field,createTextNode:v=>v},
  Option:class{constructor(title,id){this.text=title;this.value=id;}},
  fetch:async url=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(dir+"translations/"+url.split("/").pop().split("?")[0],"utf8"))}),
  confirm:()=>true,
};
const code=fs.readFileSync(dir+"settings.js","utf8");
const Settings=vm.runInNewContext(code.replace("export class CameraSettings","class CameraSettings")+"\nCameraSettings",context);
const limits={noise_rise:[10,3,35],noise_duration:[2,1,30],threshold:[-18,-60,-1],duration:[4,1,30],
  siren_level:[-40,-70,-5],siren_cycles:[2,1,5]};
const audio={listen:false,noise:true,call:true,siren:false,voice_filter:true,speech:false,
  audio_source:"",language:"de",words:"",engine:"",...Object.fromEntries(Object.entries(limits).map(([k,v])=>[k,v[0]]))};
const snapshot={
  controls:[{id:"number.renamed",key:"people_interval"},{id:"switch.light",key:"power_led"},
    {id:"select.encoder",key:"main_frame_rate"}],
  limits,audio,sources:{"camera.other":"Alternative camera"},engines:{},rtsp:false,shared:false
};
const writes=[],services=[];
const panel={
  language:"de",
  ha:{states:{
    "number.renamed":{state:"60",attributes:{min:0,max:86400,step:10}},
    "switch.light":{state:"off",attributes:{}},
    "select.encoder":{state:"15",attributes:{options:["10","15"]}}
  },callService:async(...args)=>services.push(args)},
  api:async(action,body)=>{
    if(action==="settings")return structuredClone(snapshot);
    assert.equal(action,"save_audio");
    writes.push(body);
    return {...body.audio};
  }
};
const host={attachShadow(){return {...field(),host:this};}};
(async()=>{
 const page=new Settings(panel,host);
 await page.load();
 assert.equal(page.controls.size,1);
 assert.ok(page.controls.has("switch.light"));
 const hardware=page.cards.get("lights");
 assert.equal(hardware.open,true);
 hardware.open=false;
 page.show("detection");
 assert.equal(page.controls.size,1);
 assert.ok(page.controls.has("number.renamed"));
 page.show("streams");
 assert.equal(page.controls.size,1);
 assert.ok(page.controls.has("select.encoder"));
 page.show("device");
 assert.equal(page.cards.get("lights").open,false);
 assert.equal(services.length,0);
 for(const [id,value] of [["number.renamed","120"],["switch.light",true],["select.encoder","10"]]){
   page.show({number:"detection", switch:"device", select:"streams"}[id.split(".")[0]]);
   assert.equal(page.controls.size,1);
   const {input}=page.controls.get(id);
   input.closest=()=>page.cards.values().next().value;
   if(input.type==="checkbox")input.checked=value;else input.value=value;
   input.oninput();
   if(id.startsWith("number.")){
     page.cards.get("autoCheck").open=false;
     page.show("audio");
     page.show("detection");
     assert.equal(page.cards.get("autoCheck").open,false);
     assert.equal(String(page.controls.get(id).input.value),value);
     page.cards.get("autoCheck").open=true;
   }
   await page.apply(id);
 }
 assert.equal(services[0][2].entity_id,"number.renamed");
 assert.equal(services[0][2].value,120);
 assert.equal(services[1][1],"turn_on");
 assert.equal(services[2][2].option,"10");
 page.show("audio");
 assert.equal(page.fields.size,Object.keys(audio).length);
 assert.equal(page.dirty,false);
 assert.equal(page.cards.size,5);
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
 console.log("Settings: topic tabs, independent disclosure, hidden validation, per-entity controls, drafts, localization, audio save and camera race OK");
})().catch(err=>{console.error(err);process.exitCode=1;});
