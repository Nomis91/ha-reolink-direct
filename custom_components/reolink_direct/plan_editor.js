import {building, geometry, drawMap, dot, mapCss, project, node, isProject} from "./plan_view.js?v=02000";

const i18n={
  title:["In anderen Grundrissen anzeigen","Display on other floor plans"],
  intro:["Welcher Grundriss soll die Treffer dieser Kamera zeigen?","Which plan should display this camera’s detections?"],
  first:["Miss zuerst die Bodenfläche ein und speichere sie.","Calibrate and save the floor area first."],
  provider:["Grundriss","Floor plan"], generic:["Eigener Grundriss","Custom floor plan"],
  plan:["Planname","Plan name"], floor:["Etage","Floor"], room:["Zielraum","Target room"],
  width:["Planbreite","Plan width"], height:["Planhöhe","Plan height"],
  size:["Gib die Bildmaße in Pixeln oder zwei Längen in derselben Einheit an.","Use pixel dimensions or two lengths in the same unit."],
  how:["Wähle die beiden Bezugspunkte A und B nacheinander im Zielplan. Sie entsprechen zunächst den oberen Ecken der eingemessenen Fläche.",
       "Select reference points A and B on the target plan. They initially correspond to the top corners of the calibrated area."],
  fixed:["Punkte und Koordinaten","Points and coordinates"],
  source:["Kameragrundriss","Camera floor plan"], target:["Zielplan","Target plan"],
  controls:["Testpunkt","Test point"], classes:["Objektklassen","Object classes"],
  trial:["Der violette Punkt zeigt, wo deine Testkoordinaten landen. Er löst kein Ereignis aus.",
         "The purple dot shows where your test point lands. It does not fire an event."],
  ttl:["Maximale Anzeigedauer (s)","Maximum display time (s)"],
  save:["Zuordnung speichern","Save mapping"],remove:["Zuordnung löschen","Delete mapping"],cancel:["Zurücksetzen","Reset"],
  confirmed:["Gespeicherte Zuordnung für diesen Kanal löschen?","Delete this channel’s saved mapping?"],
  saved:["Zuordnung gespeichert.","Mapping saved."],deleted:["Zuordnung gelöscht.","Mapping deleted."],
  outside:["Der Testpunkt liegt außerhalb des Plans.","The test point is outside the plan."],
  error:["Plan konnte nicht geladen werden. Prüfe Installation und Berechtigung.","Could not load plan. Check installation and permissions."],
  plan_invalid:["Prüfe Maße, zwei unterschiedliche Punkte, die Klassenauswahl und die Dauer (1–86.400 s).",
                "Check the dimensions, two distinct points, class selection and time (1–86,400 s)."],
  plan_room_required:["Speichere zuerst eine Einmessung.","Save a calibration first."],
  plan_conflict:["Die Zuordnung wurde geändert. Öffne das Panel erneut.","Mapping changed elsewhere. Reopen this panel."],
  pending:["Ungespeicherte Änderungen","Unsaved changes"],load:["Laden …","Loading…"],
  scale:["Maßstab","Scale"],angle:["Drehung","Rotation"],position:["Planposition","Position on plan"],
  example:["Dashboard-Beispiel","Dashboard example"], copy:["Kopieren","Copy"],copied:["Kopiert","Copied"],
  noSensor:["Aktiviere den Sensor für Grundrissmarker.","Enable the floor plan marker sensor."],
  all:["Etage ohne Raumfilter","Floor without a room filter"],choose:["Bitte auswählen","Choose"],
  changed:["Die Einmessung hat sich geändert. Prüfe die Bezugspunkte und speichere erneut.",
           "The calibration changed. Check the reference points and save again."],
  missing:["Der gespeicherte Plan oder Raum fehlt. Wähle das Ziel erneut.","Saved plan or room missing. Choose a target again."],
};
const key=pair=>pair[1].toLowerCase().replaceAll(" ","_");
const fmt=n=>Number(n.toFixed(5));
function field(k,kind="text"){
  const input=kind==="select"?'<select data-f="'+k+'"></select>':'<input data-f="'+k+'" type="'+kind+'" '+(kind==="number"?'step="any" min="0"':'maxlength="100"')+' required>';
  return '<label><span data-l="'+k+'"></span>'+input+'</label>';
}
const xy=(k,i)=>["X","Y"].map(axis=>'<label>'+axis+'<input type="number" step="any" min="0" required data-f="'+k+i+axis+'"></label>').join("");
const markup=`
<style>
  ${mapCss}
  .plan-link .cols,.plan-link .axis{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
  .plan-link .cols{grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));margin-block:12px}
  .plan-link input:not([type=checkbox]),.plan-link select{width:100%;max-width:100%;min-width:0;min-height:44px}
  .plan-link label,.plan-link p{min-width:0;line-height:1.45;overflow-wrap:anywhere}
  .plan-link button{min-height:44px}
  .plan-link .rd-map{cursor:crosshair;margin-block:18px}
  .plan-link .inner{margin-block:12px;border-top:1px solid var(--divider-color,#aaa5);padding-block:8px}
  .plan-link .inner summary{cursor:pointer;min-height:44px;display:flex;align-items:center;gap:8px}
  .plan-link .inner summary::before{content:"▸"}.plan-link .inner[open] summary::before{content:"▾"}
  .plan-link .choices{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,155px),1fr));max-height:240px;overflow:auto;gap:6px}
  .plan-link .choices label{display:flex;align-items:center;min-height:44px;gap:8px}
  .plan-link .choices input{width:20px;height:20px}
  .plan-link .row{gap:10px;flex-wrap:wrap}
  .plan-link .axes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:12px}
  .plan-link pre{white-space:pre-wrap;overflow-wrap:anywhere;user-select:all;line-height:1.5}
  .plan-link button[aria-pressed=true]{background:var(--primary-color);color:var(--text-primary-color,white)}
  .plan-link [hidden]{display:none!important}
  .plan-link .warn{color:var(--error-color,#b93b23)}
</style>
<details class="wide roomCard plan-link">
 <summary><span data-l="title"></span> <span data-q="planLink"></span></summary>
 <p data-f="first" data-l="first"></p>
 <div data-f="setup">
  <p data-l="intro"></p>
  <div class="cols">${field("provider","select")}<div data-f="imported">${field("level","select")}</div><div data-f="roomWrap">${field("room","select")}</div></div>
  <div data-f="manual">
    <div class="cols">${field("plan")}${field("floor")}</div>
    <div class="axis">${field("width","number")}${field("height","number")}</div>
    <small data-l="size"></small>
  </div>
  <div data-f="body">
   <p data-l="how"></p>
   <div class="row"><button data-f="a">A</button><button data-f="b">B</button><span data-q="planAnchors"></span></div>
   <div class="rd-map" data-f="map" role="img"></div>
   <p data-f="readout" role="status"></p>
   <details class="inner"><summary data-l="fixed"></summary><div data-f="coordinates" class="axes"></div></details>
   <details class="inner"><summary data-l="controls"></summary><p data-l="trial"></p>
     <div class="axis">${xy("test",0)}</div></details>
   <details class="inner"><summary><span data-l="classes"></span><span data-f="total"></span></summary>
     <div class="choices" data-f="classes"></div></details>
   <div class="row">${field("ttl","number")}<span data-q="planMarkers"></span></div>
  </div>
 </div>
 <p data-f="status" role="status"></p>
 <div class="row">
   <button data-f="save" class="primary" data-l="save"></button><button data-f="cancel" data-l="cancel"></button>
   <button data-f="remove" data-l="remove"></button>
 </div>
 <details class="inner" data-f="example"><summary data-l="example"></summary>
   <pre data-f="yaml"></pre><button data-f="copy" data-l="copy"></button>
 </details>
</details>`;

export class PlanLink {
  constructor(panel){
    this.panel=panel;
    this.t=k=>i18n[k==="level"?"floor":k]?.[panel.language==="de"?0:1]||k;
    const container=panel.el("calibration");container.insertAdjacentHTML("beforeend",markup);
    const root=this.root=container.querySelector(".plan-link");
    const q=s=>[...root.querySelectorAll(s)];
    const coords=root.querySelector("[data-f=coordinates]");
    for(const i of [0,1])for(const k of ["source","target"]){
      const section=node("div");section.innerHTML='<strong data-coord="'+k+i+'"></strong><div class="axis">'+xy(k,i)+'</div>';coords.append(section);
    }
    const u=this.u=Object.fromEntries(q("[data-f]").map(e=>[e.dataset.f,e]));
    for(const box of q("[data-q]"))box.append(panel.helpButton(box.dataset.q));
    root.ontoggle=()=>{if(root.open)this.activate();};
    u.a.onclick=()=>this.select(0);u.b.onclick=()=>this.select(1);
    u.map.onclick=e=>{
      const r=u.map.getBoundingClientRect();
      if(!r.width||!r.height)return;
      this.cfg.target[this.index]=[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height].map(v=>fmt(Math.min(100,Math.max(0,v*100))));
      this.select(1-this.index);this.write();this.changed();
    };
    u.provider.onchange=()=>this.changeProvider(u.provider.value);
    u.level.onchange=()=>this.floor(u.level.value,true);
    u.room.onchange=()=>{this.cfg.room_id=u.room.value;this.changed();};
    for(const k of ["plan","floor","width","height","ttl"]){
      u[k].oninput=()=>{this.cfg[k]=u[k].type==="number"?u[k].valueAsNumber:u[k].value;this.changed();};
    }
    for(const box of q("input[data-f$=X],input[data-f$=Y]")){
      box.oninput=()=>{
        const [,name,idx,axis]=box.dataset.f.match(/(test|source|target)(\d)([XY])/);
        if(name==="test"){this.test[axis==="X"?0:1]=box.valueAsNumber;this.paint();}
        else{this.cfg[name][idx][axis==="X"?0:1]=box.valueAsNumber;this.changed();}
      };
    }
    u.classes.onchange=()=>{
      this.cfg.classes=[...u.classes.querySelectorAll(":checked")].map(b=>b.value);this.changed();
    };
    u.save.onclick=()=>this.save();u.remove.onclick=()=>{if(confirm(this.t("confirmed")))this.save(true);};
    u.cancel.onclick=()=>{if(!this.dirty||confirm(panel.t("discardConfirm")))this.reset();};
    u.copy.onclick=async()=>{
      try{await navigator.clipboard.writeText(u.yaml.textContent);u.copy.textContent=this.t("copied");}
      catch{const selection=window.getSelection();selection.selectAllChildren(u.yaml);}
    };
    this.localize();
  }
  localize(){
    for(const span of this.root.querySelectorAll("[data-l]"))span.textContent=this.t(span.dataset.l);
    if(this.camera){
      this.providers();this.fields();this.paint();this.example();
    }
  }
  sync(){
    if(!this.panel.camera)return;
    if(this.camera!==this.panel.camera||this.calibration!==this.panel.camera.room)this.reset();
    if(this.root.open)this.activate();
  }
  reset(){
    this.token=null;this.loading=false;this.floors=null;this.rooms=[];this.dirty=false;
    const c=this.camera=this.panel.camera,room=this.calibration=c.room,u=this.u;
    this.cfg=structuredClone(c.plan?.config||{
      plan:"",floor:"",width:1000,height:800,bounds:[0,0],source:[[0,0],[room?.width||1,0]],
      target:[[NaN,NaN],[NaN,NaN]],ttl:120,classes:["person","dog","cat"]
    });
    this.test=[(room?.width||0)/2,(room?.depth||0)/2];
    this.provider=isProject(this.cfg.plan)?this.cfg.plan:"generic";
    u.setup.hidden=!room;u.first.hidden=!!room;u.remove.hidden=!c.plan?.config;
    u.save.hidden=u.cancel.hidden=!room;
    this.ready=this.provider==="generic";this.select(0);this.providers();this.fields();this.write();this.example();
    this.note("");this.paint();if(this.root.open)this.activate();
  }
  async activate(){
    if(!this.calibration||this.loading)return;
    if(!this.plans && !this.lookup && (this.panel.ha.config?.components?.includes("neonplan3d")??true)){
      this.lookup=true;
      try{
        const r=await this.panel.ha.callWS({type:"neonplan3d/plans/list"});
        this.plans=r.plans||[];this.providers();
      }catch{this.plans=[];}
      finally{this.lookup=false;}
    }
    if(this.provider!=="generic"&&!this.ready&&!this.loading)this.read();
  }
  providers(){
    const u=this.u;
    const opts=[new Option(this.t("generic"),"generic")];
    for(const p of this.plans||[])opts.push(new Option("NeonPlan 3D · "+p.name,"neonplan3d:"+p.id));
    if(!this.plans?.length)opts.push(new Option("NeonPlan 3D","neonplan3d:main"));
    opts.push(new Option("NextFloor","nextfloor"));
    if(!opts.some(o=>o.value===this.provider))opts.push(new Option(this.provider,this.provider));
    u.provider.replaceChildren(...opts);u.provider.value=this.provider;
    u.manual.hidden=this.provider!=="generic";
    u.imported.hidden=u.roomWrap.hidden=!u.manual.hidden;
  }
  changeProvider(name){
    this.token=null;this.loading=false;this.provider=name;this.rooms=[];this.floors=null;
    Object.assign(this.cfg,{plan:name==="generic"?"":name,floor:"",bounds:[0,0],room_id:"",target:[[NaN,NaN],[NaN,NaN]]});
    this.ready=name==="generic";this.providers();this.write();this.changed();
    if(!this.ready)this.read();
  }
  async read(){
    const token=this.token={};this.loading=true;this.note("load");
    this.u.level.replaceChildren();this.u.room.replaceChildren();
    try{
      const floors=await building(this.panel.ha,this.provider,true);
      if(this.token!==token)return;
      this.floors=floors;
      this.u.level.replaceChildren(new Option(this.t("choose"),""),...floors.map(f=>new Option(f.name,f.id)));
      this.u.level.value=this.cfg.floor;
      this.floor(this.cfg.floor,false);
    }catch{if(this.token===token)this.note("error",true);}
    finally{if(this.token===token){this.loading=false;this.paint();}}
  }
  floor(id,changed){
    const floor=this.floors?.find(f=>f.id===id);
    this.ready=false;this.rooms=[];
    try{
      if(!floor)throw Error();
      const f=geometry(floor);this.rooms=f.rooms;this.u.level.value=id;
      if(changed){
        Object.assign(this.cfg,{floor:id,room_id:"",bounds:f.bounds,width:f.width,height:f.height,target:[[NaN,NaN],[NaN,NaN]]});
        this.dirty=true;
      }
      this.u.room.replaceChildren(new Option(this.t("all"),""),...this.rooms.map(r=>new Option(r.name,r.id)));
      this.u.room.value=this.cfg.room_id||"";
      this.ready=true;
      this.note(this.cfg.room_id&&!this.u.room.value?"missing":"",!!this.cfg.room_id&&!this.u.room.value);
      this.write();
    }catch{this.note(id?"missing":"choose",!!id);}
    this.paint();
  }
  fields(){
    const room=this.calibration;
    if(!room)return;
    for(const span of this.root.querySelectorAll("[data-coord]")){
      const k=span.dataset.coord.slice(0,-1);
      const unit=k==="source"&&!room.relative?"m":"%";
      span.textContent=(span.dataset.coord.endsWith("0")?"A":"B")+" · "+this.t(k)+" ("+unit+")";
    }
    const u=this.u;
    u.ttl.min=1;u.ttl.max=86400;u.ttl.step=1;
    u.classes.replaceChildren(...this.panel.objectNames.map(pair=>{
      const l=node("label"),b=node("input");b.type="checkbox";b.value=key(pair);b.checked=this.cfg.classes.includes(b.value);
      l.append(b,pair[this.panel.language==="de"?0:1]);return l;
    }));
  }
  write(){
    if(!this.calibration)return;
    const c=this.cfg,u=this.u;
    for(const k of ["plan","floor","width","height","ttl"])u[k].value=c[k];
    for(const k of ["source","target","test"]){
      const pairs=k==="test"?[this.test]:c[k];
      pairs.forEach((p,i)=>p.forEach((v,j)=>{
        const input=u[k+i+(j?"Y":"X")];
        input.max=k==="target"?100:this.calibration[j?"depth":"width"];
        input.value=Number.isFinite(v)?fmt(v):"";
      }));
    }
    u.a.setAttribute("aria-label","A · "+this.t("target"));u.b.setAttribute("aria-label","B · "+this.t("target"));
  }
  select(i){
    this.index=i;
    this.u.a.setAttribute("aria-pressed",String(i===0));this.u.b.setAttribute("aria-pressed",String(i===1));
  }
  note(k,err=false){
    this.u.status.textContent=k?this.t(k):"";this.u.status.classList.toggle("warn",err);
  }
  changed(){this.dirty=true;this.note("pending");this.paint();}
  paint(){
    const u=this.u,c=this.cfg,r=this.calibration;
    u.body.hidden=!this.ready;u.save.disabled=true;
    u.remove.disabled=u.cancel.disabled=!!this.saving;
    if(!r||!this.ready)return;
    const validSize=c.width>0&&c.height>0;
    u.map.hidden=!validSize;
    const ok=(p,x,y)=>p.every((v,i)=>Number.isFinite(v)&&v>=0&&v<=(i?y:x));
    const valid=validSize&&c.source.every(p=>ok(p,r.width,r.depth))&&c.target.every(p=>ok(p,100,100));
    const outline=valid?[[0,0],[r.width,0],[r.width,r.depth],[0,r.depth]].map(p=>project(c,p)):null;
    const good=outline?.every(Boolean);
    if(validSize){
      drawMap(u.map,c,this.rooms,good?outline:null);
      dot(u.map,c.target[0],"A");dot(u.map,c.target[1],"B");
    }
    u.total.textContent="("+c.classes.length+")";
    u.readout.textContent="";
    if(good){
      const p=ok(this.test,r.width,r.depth)?project(c,this.test):null;
      const dx=(outline[1][0]-outline[0][0])*c.width/100,dy=(outline[1][1]-outline[0][1])*c.height/100;
      const detail=[this.t("scale")+" "+this.panel.format(Math.hypot(dx,dy)/r.width),this.t("angle")+" "+this.panel.format(Math.atan2(dy,dx)*180/Math.PI)+"°"];
      if(dot(u.map,p,"T","test"))detail.push(this.t("position")+" "+p.map(v=>this.panel.format(v)+"%").join(" / "));
      else detail.push(this.t("outside"));
      u.readout.textContent=detail.join(" · ");
    }else if(!validSize||c.target.flat().every(Number.isFinite))u.readout.textContent=this.t("plan_invalid");
    u.map.setAttribute("aria-label",this.t("target")+" · "+u.readout.textContent);
    const stale=this.panel.ha.states?.[this.camera.plan_entity]?.attributes?.status==="room_changed";
    if(stale&&!this.dirty&&!u.status.textContent)this.note("changed",true);
    u.save.disabled=!!this.saving||!good;
  }
  example(){
    const u=this.u,c=this.camera,id=c.plan_entity;
    u.example.hidden=!c.plan?.config;
    const config=c.plan?.config;
    if(!config)return;
    u.yaml.textContent=id?"type: custom:reolink-direct-plan\nentities:\n  - "+id:this.t("noSensor");
    u.copy.hidden=!id;
    if(id&&config.plan.startsWith("neonplan3d:")){
      u.yaml.textContent="type: vertical-stack\ncards:\n  - type: custom:neonplan3d-card\n    plan: "+JSON.stringify(config.plan.split(":")[1])+"\n    floor: "+JSON.stringify(config.floor)+"\n  - type: custom:reolink-direct-plan\n    entities:\n      - "+id;
    }
  }
  async save(remove=false){
    if(this.saving)return;
    const u=this.u,c=this.camera,d=this.cfg;
    if(!remove&&(!this.ready||!d.plan.trim()||!d.floor.trim()||!d.classes.length||!u.ttl.checkValidity()||
       (this.provider==="generic"&&isProject(d.plan)) ||(d.room_id&&!u.room.value)))return this.note("plan_invalid",true);
    this.saving=true;this.paint();u.setup.inert=true;
    try{
      const data=await this.panel.api("save_plan",{plan:remove?null:d,revision:c.plan?.revision||"",room_revision:c.perspective?.revision});
      c.plan=data;this.reset();this.note(remove?"deleted":"saved");
    }catch(error){this.note(Object.hasOwn(i18n,error.code)?error.code:"error",true);}
    finally{this.saving=false;u.setup.inert=false;this.paint();}
  }
}
