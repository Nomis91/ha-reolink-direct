import {building, geometry, drawMap, dot, mapCss, isProject} from "./plan_view.js?v=02000";

const css=mapCss+`
:host{display:block;color:var(--primary-text-color);line-height:1.45;overflow-wrap:anywhere}
*{box-sizing:border-box;min-width:0}
.grid,.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,246px),1fr));gap:10px}
.stats{grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr))}
.bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.health,article,details{border:1px solid var(--divider-color,#8886);border-radius:12px;padding:12px;margin:10px 0}
.health{margin:0;border-left:4px solid var(--divider-color,#8886)}
.ok{border-left-color:var(--success-color,#168456)}
.warning{border-left-color:var(--warning-color,#ed9500)}
.problem{border-left-color:var(--error-color,#cd3030)}
h3,p,form{margin:10px 0}
p,small{font-size:.91rem;color:var(--secondary-text-color,#777)}
summary,button,input,select,label{min-height:44px}
summary{cursor:pointer;line-height:1.45;font-weight:600;padding:10px 0}
button,select,input{font:inherit;max-width:100%;border:1px solid var(--divider-color,#8888);border-radius:10px;
color:inherit;background:var(--card-background-color,#fff);padding:9px}
button{color:var(--primary-color,#046eaa);font-weight:600;cursor:pointer}
button[type=submit]{padding-inline:22px;background:#066a9e;color:white}
button:disabled,fieldset:disabled{opacity:.6;cursor:default}
:focus-visible{outline:2px solid var(--primary-color,#046eaa);outline-offset:2px}
label{display:flex;flex-direction:column;justify-content:flex-end;gap:5px}
label.check{flex-direction:row;align-items:center;justify-content:flex-start;gap:10px}
input[type=checkbox]{width:22px;height:22px;min-height:22px;flex:none;accent-color:var(--primary-color,#046eaa)}
fieldset{padding:0;border:0;margin:0}
[role=alert]{color:var(--error-color,#c73131)}
.rd-map{overflow:hidden}
`;

function add(parent,tag,text,cls){
  const n=document.createElement(tag);
  if(text!=null)n.textContent=text;
  if(cls)n.className=cls;
  parent.append(n);
  return n;
}
function button(parent,text,action){
  const b=add(parent,"button",text);
  b.type="button";b.onclick=action;return b;
}
function select(parent,title,name,options,value){
  const label=add(parent,"label",title),n=add(label,"select");
  n.name=name;
  for(const [key,text] of options)n.add(new Option(text,key));
  if(!options.some(o=>o[0]===value))n.add(new Option("⚠ "+value,value));
  n.value=value;return n;
}
function section(parent,title,open=false){
  const details=add(parent,"details");
  add(details,"summary",title);details.open=open;return details;
}

export class Insights{
  constructor(panel,host){
    this.panel=panel;
    this.root=host.shadowRoot||host.attachShadow({mode:"open"});
    this.key=panel.camera?.key||panel.cameras[0].key;
    this.dirty=false;
  }
  t=(de,en)=>this.panel.language==="de"?de:en;
  name=key=>this.panel.cameras.find(c=>c.key===key)?.name||"—";
  stamp=at=>at?new Date(typeof at==="string"?at:at*1000).toLocaleString(this.panel.language):"—";
  label=key=>this.names.get(key)||key;
  localize(){
    if(this.data && !this.busy)this.render(this.dirty?this.values():null);
  }
  values(){
    const out={},fd=new FormData(this.form);
    for(const [k,v] of Object.entries(this.data.config)){
      if(k==="revision")out[k]=v;
      else if(Array.isArray(v))out[k]=fd.getAll(k);
      else if(typeof v==="boolean")out[k]=fd.has(k);
      else if(typeof v==="number")out[k]=Number(fd.get(k));
      else out[k]=fd.get(k);
    }
    return out;
  }
  async load(command="status",preferences={},key=this.key){
    if(this.busy)return;
    const t=this.t;
    if(this.dirty && command!=="save" && !confirm(t("Ungespeicherte Änderungen verwerfen?","Discard unsaved changes?"))){
      this.picker.value=this.key;return;
    }
    if(!this.note){
      add(this.root,"style",css);
      this.note=add(this.root,"p");this.note.role="status";
      this.body=add(this.root,"fieldset");
    }
    this.busy=true;this.body.disabled=true;
    this.note.textContent=t("Lade …","Loading …");this.note.role="status";
    try{
      const data=await this.panel.api("operations",{key,command,preferences:{...preferences,revision:this.data?.config.revision||""}});
      this.key=key;this.data=data;this.dirty=false;
      this.render();
      this.note.textContent=command==="status"?"":t("Gespeichert","Saved");
    }catch(error){
      if(this.picker)this.picker.value=this.key;
      this.note.role="alert";
      this.note.textContent=["conflict","stale_sample"].includes(error?.code)?
        t("Daten wurden geändert. Bitte neu laden.","Data changed. Refresh first."):
        t("Aktion fehlgeschlagen. Auswahl prüfen und neu laden.","Action failed. Check your choices and refresh.");
      button(this.note,t("Neu laden","Reload"),()=>this.load());
    }finally{this.body.disabled=false;this.busy=false;}
  }
  render(draft){
    const t=this.t,body=this.body,d=this.data,cam=this.panel.cameras;
    const open=[...body.querySelectorAll("details")].map(e=>e.open);
    body.replaceChildren();
    this.names=new Map(this.panel.objectNames.map(pair=>[pair[1].toLowerCase().replaceAll(" ","_"),pair[this.panel.language==="de"?0:1]]));
    const top=add(body,"div",null,"bar");
    button(top,t("Aktualisieren","Refresh"),()=>this.load());
    add(top,"small",t("Stand ","As of ")+new Date().toLocaleTimeString(this.panel.language));
    this.health(section(body,t("Alle Kameras · letzte 24 Stunden","All cameras · last 24 hours"),true));
    this.picker=select(body,t("Einstellungen für","Settings for"),"camera",cam.map(c=>[c.key,c.name]),this.key);
    this.picker.onchange=()=>this.load("status",{},this.picker.value);
    this.settings(draft||d.config);
    this.feedback(section(body,t("Erkennung bewerten","Review detections")));
    this.routes(section(body,t("Geschätzte Wege · alle Kameras","Estimated routes · all cameras")));
    body.querySelectorAll("details").forEach((el,i)=>{if(i<open.length)el.open=open[i];});
  }
  health(parent){
    const t=this.t,{resources:r,health}=this.data;
    const states={pending:t("Noch keine Messung","Awaiting data"),ok:t("In Ordnung","OK"),warning:t("Hinweis","Warning"),
      problem:t("Störung","Problem"),off:t("Aus","Off"),waiting:t("Wartet","Waiting"),failed:t("Fehler","Failed"),
      current:t("Aktuell","Current"),empty:t("Keine Aufnahme","No recordings"),running:t("Läuft","Running"),
      power:t("Stromregel pausiert","Paused by power rule"),sent:t("Gesendet","Sent"),text:t("Nur Text","Text only")};
    const val=(v,unit="")=>v==null?"—":v+unit;
    add(parent,"p",t("Last pro CPU ","Load per CPU ")+val(r.load)+" · "+t("Freier RAM ","Available RAM ")+val(r.memory," %")+
      (r.busy?t(" · Auswertung gedrosselt"," · Processing throttled"):""));
    const grid=add(parent,"div",null,"grid");
    for(const row of health){
      const card=add(grid,"div",null,"health "+row.state);
      add(card,"strong",this.name(row.key));
      add(card,"div",states[row.state]+" · "+val(row.wifi," dBm"));
      add(card,"p",val(row.total)+t(" Abrufe · Fehler "," captures · errors ")+val(row.error_pct," %")+" · Ø "+val(row.capture_ms," ms"));
      add(card,"div",t("Ausfälle ","Outages ")+row.outages+t(" · Zeitüberschreitungen "," · Timeouts ")+row.timeouts);
      add(card,"div",t("Letztes Bild ","Last frame ")+this.stamp(row.last_frame));
      if(row.frozen)add(card,"strong",t("Bild unverändert. Standbild prüfen.","Identical frames. Check for a frozen image."));
      if(row.gap)add(card,"div",t("Letzte Ereignislücke ","Last event gap ")+this.stamp(row.gap));
      add(card,"p",t("Aufnahme ","Recording ")+this.stamp(row.last_recording)+" · "+val(row.storage_free," MB")+t(" frei"," free"));
      if(row.recording_overdue)add(card,"strong",t("Aufnahme überfällig","Recording overdue"));
      add(card,"div",(row.auto?t("Automatisch","Auto"):t("Manuell","Manual"))+" · "+val(row.interval," s"));
      add(card,"div",t("Archivindex ","Archive index ")+states[row.index]+" · "+val(row.count));
      if(row.cursor)add(card,"div",t("Bis ","Through ")+this.stamp(row.cursor));
      add(card,"div",t("Meldungen ","Notifications ")+states[row.notify]);
    }
  }
  settings(c){
    const t=this.t,{services,people,health}=this.data;
    const form=this.form=add(this.body,"form");
    const camera=health.find(r=>r.key===this.key);
    if(!camera?.interval)add(form,"p",t("Für Wege und Meldungen die lokale Bildprüfung im Tab Erkennung einschalten.","Enable local image checks in Detection for routes and alerts."));
    const check=(parent,name,title,value)=>{
      const label=add(parent,"label",null,"check"),input=add(label,"input");
      input.type="checkbox";input.name=name;
      if(value!==undefined)input.value=value;
      input.checked=value!==undefined?c[name].includes(value):c[name];label.append(title);
    };
    const field=(parent,name,title,min,max)=>{
      const input=add(add(parent,"label",title),"input");
      input.name=name;input.type=min?"number":"time";input.required=true;
      input.value=c[name];if(min){input.min=min;input.max=max;}
    };
    const options=list=>[["",t("Aus","Off")],...list.map(s=>[s,s])];
    const jobs=section(form,t("Leistung & Archiv","Performance & archive"));
    select(jobs,t("Profil für automatische Bildprüfung","Automatic image check profile"),"profile",[
      ["off",t("Standard","Default")],["eco",t("Sparsam","Eco")],["balanced",t("Ausgewogen","Balanced")],["performance",t("Leistung","Performance")]],c.profile);
    add(jobs,"p",t("Das Profil berücksichtigt Systemlast, Aktivität und Akku. Manuelle Intervalle bleiben unverändert.","Profiles consider load, activity and power. Manual intervals stay unchanged."));
    check(jobs,"repairs",t("Störungen in HA-Reparaturen melden","Show outages in HA Repairs"));
    check(jobs,"index",t("SD-Aufnahmen lokal auswerten","Analyze SD recordings locally"));
    add(jobs,"p",t("Stichproben alle 3 s. Speichert bis zu 1.000 Treffer und 32 geschützte Vorschaubilder für bis zu 7 Tage. Benötigt Rechenzeit und Kamera­zugriff. Akkukameras nur bei aktivem Dauerstream.","Samples every 3 s. Stores up to 1,000 hits and 32 protected previews for up to 7 days. Uses CPU and camera access. Battery cameras require an active continuous stream."));
    this.erase(jobs,"clear",t("Archivindex löschen","Clear archive index"));
    const routes=section(form,t("Kamerawechsel","Camera transitions"));
    check(routes,"tracking",t("Wege schätzen","Estimate routes"));
    add(routes,"p",t("Auf beiden Kameras aktivieren. Wähle mögliche Folgekameras. Keine Gesichtserkennung. Zuordnungen können falsch sein.","Enable on both cameras. Choose possible next cameras. No face recognition. Matches can be wrong."));
    field(routes,"window",t("Zeitfenster (s)","Window (s)"),10,600);
    const targets=add(routes,"div",null,"stats");
    for(const cam of this.panel.cameras)if(cam.key!==this.key)check(targets,"targets",cam.name,cam.key);
    const alerts=section(form,t("Benachrichtigungen","Notifications"));
    const group=add(alerts,"div",null,"stats");
    select(group,t("Companion-App","Companion app"),"notify",options(services),c.notify);
    select(group,t("Nur wenn abwesend","Only when away"),"presence",options(people),c.presence);
    select(group,t("Anhang","Attachment"),"media",[["text",t("Nur Text","Text only")],["image",t("Markiertes Bild","Marked image")],["clip",t("Originalclip mit Ton","Original clip with audio")]],c.media);
    add(alerts,"p",t("Anhänge werden an das gewählte Gerät gesendet. Clips können Ton enthalten. Bei Privatzonen oder fehlendem Clip wird ein geschütztes Bild oder nur Text gesendet.","Attachments go to the selected device. Clips may include audio. Privacy masks or a missing clip trigger a protected image or text fallback."));
    const kinds=add(alerts,"div",null,"stats");
    for(const [key,title] of [["people",t("Personen","People")],["animal",t("Tiere","Animals")],["vehicle",t("Fahrzeuge","Vehicles")],["object",t("Gegenstände","Objects")]])check(kinds,"kinds",title,key);
    const timing=add(alerts,"div",null,"stats");
    field(timing,"quiet_from",t("Ruhezeit ab","Quiet from"));field(timing,"quiet_to",t("Ruhezeit bis","Quiet until"));
    field(timing,"duration",t("Dringend nach (s)","Escalate after (s)"),10,3600);
    field(timing,"cooldown",t("Meldepause (s)","Cooldown (s)"),30,86400);
    add(alerts,"p",t("Gleiche Uhrzeiten deaktivieren die Ruhezeit. Es gilt die Zeitzone von Home Assistant.","Equal times disable quiet hours. Times use the Home Assistant time zone."));
    const save=add(form,"button",t("Änderungen speichern","Save changes"));
    save.type="submit";save.disabled=!this.dirty;
    form.oninput=()=>{this.dirty=true;save.disabled=false;};
    form.onsubmit=e=>{e.preventDefault();const values=this.values();
      if(!values.kinds.length){this.note.textContent=t("Mindestens eine Kategorie wählen.","Select at least one category.");return;}
      this.load("save",values);
    };
  }
  erase(el,cmd,label){
    button(el,label,()=>{if(confirm(label+"?"))this.load(cmd);});
  }
  feedback(el){
    const t=this.t,{sample,rated,history}=this.data;
    const light=phase=>phase==="day"?t("Tag","Day"):t("Nacht","Night");
    add(el,"p",t("Bewerte die letzte lokale Bildprüfung. Die Angaben beziehen sich auf das Kamerabild, von links oben gemessen.","Review the latest local check. Positions are measured from the top left of the camera image."));
    if(!sample)add(el,"p",t("Noch keine Bildprüfung vorhanden.","No image check yet."));
    else{
      add(el,"strong",this.stamp(sample.at)+" · "+light(sample.phase));
      sample.positions.forEach((p,index)=>{
        const card=add(el,"article");
        add(card,"strong",this.label(p.type)+" · "+Math.round(p.confidence*100)+" %");
        add(card,"p","X "+Math.round(p.image_x_pct)+" % · Y "+Math.round(p.image_y_pct)+" %");
        if(rated.some(([i])=>i===index)){add(card,"small",t("Bewertet","Reviewed"));return;}
        const bar=add(card,"div",null,"bar");
        for(const [verdict,text] of [["correct",t("Richtig","Correct")],["false",t("Fehlalarm","False alarm")],["wrong",t("Falsche Klasse","Wrong class")]]){
          button(bar,text,()=>this.load("feedback",{index,id:sample.id,verdict})).dataset.verdict=verdict;
        }
      });
      const remaining=[...this.names].filter(([key])=>!rated.some(([i,k])=>i===-1&&k===key));
      if(remaining.length){
        const row=add(el,"div",null,"bar");
        const label=select(row,t("Übersehenes Objekt","Missed object"),"missed",remaining,remaining[0][0]);
        button(row,t("Übersehen melden","Report miss"),()=>this.load("feedback",{index:-1,id:sample.id,label:label.value,verdict:"missed"}));
      }
    }
    const summary=r=>[t("Richtig ","Correct ")+r.correct,t("Fehlalarme ","False alarms ")+r.false,
      t("Falsche Klasse ","Wrong class ")+r.wrong,t("Übersehen ","Missed ")+r.missed,
      t("Zusatzschwelle ","Extra threshold ")+Math.round(r.minimum*100)+" %"].join(" · ");
    for(const [group,row] of Object.entries(history)){
      const [type,phase]=group.split("/"),box=add(el,"article");
      add(box,"strong",this.label(type)+" · "+light(phase));
      if(row.before)add(box,"p",t("Vorher · ","Before · ")+summary(row.before));
      add(box,"p",t("Aktuell · ","Current · ")+summary(row));
      const cells=Object.entries(row.cells).sort((a,b)=>b[1]-a[1]).slice(0,3);
      if(cells.length)add(box,"p",t("Häufigste Fehlerbereiche · ","Frequent errors · ")+cells.map(([k,n])=>{
        const [x,y]=k.split("-");
        return [t("oben","top"),t("mittig","middle"),t("unten","bottom")][y]+" "+
          [t("links","left"),t("zentral","center"),t("rechts","right")][x]+" ("+n+")";
      }).join(", "));
      const bar=add(box,"div",null,"bar");
      const suggestion=row.suggestion;
      if(suggestion!=null)button(bar,t("Vorschlag übernehmen · ","Apply suggestion · ")+Math.round(suggestion*100)+" %",()=>this.load("apply",{group,suggestion}));
      if(row.minimum)button(bar,t("Schwelle entfernen","Remove threshold"),()=>this.load("reset",{group}));
    }
    if(Object.keys(history).length)this.erase(el,"forget",t("Bewertungen und Schwellen löschen","Delete ratings and thresholds"));
  }
  routes(el){
    const t=this.t;
    add(el,"p",t("Schätzung anhand von Objektklasse, Position und Zeit. Die Nummern markieren die Reihenfolge auf derselben Etage.","Estimated from object class, position and time. Numbers show the order on the same floor."));
    if(!this.data.tracks.length)add(el,"small",t("Aktuell keine Wege.","No active routes."));
    for(const item of [...this.data.tracks].sort((a,b)=>b.last-a.last)){
      const row=section(el,this.label(item.type)+" · "+item.id.slice(0,6)+" · "+this.stamp(item.last));
      const maps=new Map();
      item.route.forEach((p,i)=>{
        add(row,"p",(i+1)+". "+this.name(p.key)+" · "+this.stamp(p.start)+" · "+p.dwell_s+" s");
        const cfg=this.panel.cameras.find(c=>c.key===p.key)?.plan?.config;
        if(!cfg||!Number.isFinite(p.u)||!Number.isFinite(p.v)||cfg.floor!==p.floor||cfg.plan!==p.plan)return;
        const id=JSON.stringify([p.plan,p.floor]);
        if(!maps.has(id))maps.set(id,{cfg,points:[]});
        maps.get(id).points.push([p.u,p.v,i+1]);
      });
      row.ontoggle=()=>{
        if(!row.open)return;
        row.ontoggle=null;
        for(const {cfg,points} of maps.values())this.path(row,cfg,points);
      };
    }
  }
  async path(row,cfg,points){
    const map=add(row,"div",null,"rd-map");
    let rooms=[];
    if(isProject(cfg.plan)){
      try{
        const floor=(await building(this.panel.ha,cfg.plan)).find(f=>f.id===cfg.floor);
        if(floor)rooms=geometry(floor).rooms;
      }catch{ /* The calibrated grid is also usable offline. */ }
    }
    if(!map.isConnected)return;
    drawMap(map,cfg,rooms);
    const svg=tag=>document.createElementNS("http://www.w3.org/2000/svg",tag);
    const overlay=svg("svg");
    overlay.setAttribute("viewBox","0 0 100 100");
    overlay.setAttribute("preserveAspectRatio","none");
    overlay.setAttribute("aria-hidden","true");
    for(let i=0;i<points.length;i++){
      const [x,y,n]=points[i],prev=points[i-1];
      if(prev&&prev[2]===n-1){
        const line=svg("polyline");
        line.setAttribute("points",prev[0]+","+prev[1]+" "+x+","+y);
        line.setAttribute("stroke","var(--primary-color,#046eaa)");
        line.setAttribute("stroke-width","3");
        line.setAttribute("stroke-dasharray","6 4");
        line.setAttribute("vector-effect","non-scaling-stroke");
        overlay.append(line);
      }
      dot(map,[x,y],String(n));
    }
    map.append(overlay);
  }
}
