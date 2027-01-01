// The planner only reads completed scans. Paths never leave the open panel.
const last = row => row.path.at(-1);
const sameFrame = (a,b) => a.key === b.key && a.captured === b.captured;

export class Trails {
  constructor(){
    this.frames = new Map();
    this.tracks = [];
    this.serial = 0;
  }
  update(cameras, now, ttl){
    const active = cameras.filter(c=>c.status==="current" && c.captured<=now && now-c.captured<ttl)
      .sort((a,b)=>a.captured-b.captured || a.key.localeCompare(b.key));
    const frames = new Map(active.map(c=>[c.key,c.captured]));
    this.tracks = this.tracks.filter(row=>{
      row.path = row.path.filter(p=>now-p.captured<ttl && frames.has(p.key));
      return row.path.length;
    });
    for(const cam of active){
      if(this.frames.get(cam.key)===cam.captured)continue;
      // Match the whole frame before appending. Two competing hits stay separate.
      const options = cam.items.map(hit=>{
        const exact=[], nearby=[];
        for(const row of this.tracks){
          const prev=last(row), dt=cam.captured-prev.captured;
          if(row.type!==hit.type || prev.level!==cam.level || dt<0 || sameFrame(prev,cam))continue;
          if(hit.track_id && hit.track_id===prev.track_id){
            exact.push(row);
          }else if(cam.room===prev.room){
            // A local history match must not merge unrelated current views.
            const distance=p=>Math.hypot(hit.x-p.x,hit.y-p.y);
            const overlaps=p=>p.room===cam.room && cam.captured-p.captured<=5 && distance(p)<=.65;
            if(row.path.some(p=>p.key!==cam.key && frames.get(p.key)===p.captured && !overlaps(p)))continue;
            const own=row.path.findLast(p=>p.key===cam.key && p.room===cam.room);
            if((own && cam.captured-own.captured<=180 && distance(own)<=2) ||
               (prev.key!==cam.key && overlaps(prev)))nearby.push(row);
          }
        }
        return exact.length ? exact : nearby;
      });
      const votes = new Map();
      for(const rows of options)for(const r of rows)votes.set(r,(votes.get(r)||0)+1);
      cam.items.forEach((hit,i)=>{
        const choices=options[i];
        let row=choices[0];
        if(choices.length!==1 || votes.get(row)!==1){
          row={id:++this.serial,type:hit.type,path:[]};
          this.tracks.push(row);
        }
        row.path.push({...hit,key:cam.key,captured:cam.captured,room:cam.room,level:cam.level});
        if(row.path.length>20)row.path.shift();
      });
    }
    this.frames=frames;
    // Keep active hits. Limit inactive candidates retained for a possible handover.
    const visible=[], previous=[];
    for(const r of this.tracks){
      const current=r.path.filter(v=>frames.get(v.key)===v.captured);
      if(!current.length){previous.push(r);continue;}
      const p=current.at(-1), sources=[...new Set(current.map(v=>v.key))];
      visible.push({...p,id:r.id,path:r.path.slice(0,r.path.indexOf(p)+1),sources});
    }
    if(previous.length>256){
      const stale=new Set(previous.slice(0,-256));
      this.tracks=this.tracks.filter(row=>!stale.has(row));
    }
    return visible;
  }
}

function add(parent,tag,text,cls){
  const node=document.createElement(tag);
  if(text!=null)node.textContent=text;
  if(cls)node.className=cls;
  parent.append(node);
  return node;
}
function svg(parent,tag,attributes,text){
  const node=document.createElementNS("http://www.w3.org/2000/svg",tag);
  for(const [name,value] of Object.entries(attributes))node.setAttribute(name,String(value));
  if(text!=null)node.textContent=text;
  parent.append(node);
  return node;
}
function button(parent,text,action,cls){
  const btn=add(parent,"button",text,cls);
  btn.type="button";
  btn.onclick=action;
  return btn;
}
function select(parent,label,choices,value,action){
  const wrap=add(parent,"label",label);
  const el=add(wrap,"select");
  for(const [id,title,disabled] of choices){
    const option=add(el,"option",title);
    option.value=id;
    option.disabled=!!disabled;
  }
  el.value=value;
  el.onchange=()=>action(el.value);
  return el;
}
const group = kind=>kind==="person"?"person":
  ["bird","cat","dog","horse","sheep","cow","elephant","bear","zebra","giraffe"].includes(kind)?"animal":"object";
const percent=(room,b)=>({x:room.x+room.w*b.x/100,y:room.y+room.h*b.y/100,w:room.w*b.w/100,h:room.h*b.h/100});
const rounded=v=>Math.round(v*10)/10;
const fits=(r,limit,min)=>[r.x,r.y,r.w,r.h].every(v=>Number.isFinite(v) && v>=0) &&
  r.w>=min && r.h>=min && r.x+r.w<=limit+1e-8 && r.y+r.h<=limit+1e-8;
const css=`
:host{display:block;min-width:0;container-type:inline-size;color:var(--primary-text-color,#213648);
  --line:var(--divider-color,#8596a84d);--accent:var(--primary-color,#097abe);
  --muted:var(--secondary-text-color,#526876);--bg:var(--card-background-color,#fff);
  --pale:color-mix(in srgb,var(--accent) 9%,var(--bg));font-size:15px;line-height:1.45}
*{box-sizing:border-box;min-width:0}
h3,p,fieldset{margin:0;padding:0;border:0}h3{font-size:1.05rem}
:where(p,small,strong,span,h3,button,label){overflow-wrap:anywhere}
small,p,label{color:var(--muted);font-size:.9rem}
.stack,fieldset,label{display:grid;align-content:start;gap:12px}
label{gap:4px} .row,.actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.actions{justify-content:space-between}.row>label{flex:1 1 148px}
input,select,button,a{font:inherit;font-size:1rem;color:var(--primary-text-color,#213648);
 background:var(--bg);border:1px solid var(--line);border-radius:10px;min-height:44px;padding:8px 10px}
input,select{width:100%;text-overflow:ellipsis}
button,a{cursor:pointer;font-weight:550;transition:background .15s}
button:hover,a:hover,button[aria-pressed=true],button.strong{border-color:var(--accent);background:var(--pale)}
button:disabled{opacity:.55;cursor:default}
:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
a{display:grid;place-items:center;min-width:44px;text-decoration:none}
.box{padding:12px;border:1px solid var(--line);border-radius:14px}
.empty{padding:24px 12px;text-align:center;justify-items:center;background:var(--pale);border-radius:14px}
.fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.cols{display:grid;gap:16px;align-items:start}
.map{position:relative;overflow:hidden;border:1px solid var(--line);border-radius:14px;
 background:var(--pale);isolation:isolate}
svg{display:block;width:100%;height:auto;max-height:62vh}
svg text{user-select:none;pointer-events:none;fill:currentColor;text-anchor:middle}
svg .wall{stroke:currentColor;stroke-width:1.7;fill:var(--bg)}
svg .selected{stroke:var(--accent);stroke-width:3}
svg .drag{cursor:grab;touch-action:none}
svg .drag:active{cursor:grabbing}
svg .grid{stroke:currentColor;opacity:.1}
svg .area{fill:var(--accent);fill-opacity:.09;stroke:var(--accent);stroke-dasharray:6 4;stroke-width:2}
.person{--dot:#1477da}.animal{--dot:#c46209}.object{--dot:#008377}
.dot{display:inline-grid;place-items:center;min-width:27px;height:27px;border-radius:50%;background:var(--dot);color:white;font-weight:650}
.hit{display:grid;grid-template-columns:auto 1fr;gap:10px;align-items:center;text-align:start;width:100%}
.hit small{display:block;font-weight:400}.hits{max-height:42vh;overflow:auto;padding:4px}
.status{border-top:1px solid var(--line);padding-top:10px}
summary{cursor:pointer;min-height:44px;padding-block:10px}
.status strong{display:block}.note{border-inline-start:3px solid var(--accent);padding-inline-start:10px}
[role=alert]:empty,[hidden]{display:none}
[role=alert]{padding:10px;border:1px solid var(--error-color,#ce5346);border-radius:10px}
@container (min-width:760px){.cols{grid-template-columns:minmax(0,1.65fr) minmax(290px,1fr)}.canvas{position:sticky;top:10px}}
@media(prefers-reduced-motion:reduce){*{transition:none}}
`;

export class FloorPlanner {
  constructor(panel,host){
    this.panel=panel;
    this.root=host.attachShadow({mode:"open"});
    add(this.root,"style",css);
    this.body=add(this.root,"div",null,"stack");
    this.filter="all";
    this.sequence=0;
    this.trails=new Trails();
    this.localize();
  }
  localize(){
    const de=this.panel.language==="de";
    this.t=(a,b)=>de?a:b;
    this.labels=new Map((this.panel.objectNames||[]).map(([a,b])=>[b.toLowerCase().replaceAll(" ","_"),de?a:b]));
    if(this.data)this.render();
  }
  get active(){
    return this.panel.isConnected && this.panel.generalOpen && !document.hidden && this.panel.el("plannerPanel").open;
  }
  get plan(){return this.draft || this.data.plan;}
  get room(){return this.plan.rooms.find(r=>r.id===this.selected);}
  get rooms(){return this.plan.rooms.filter(r=>r.level===this.level);}
  get cameras(){
    return this.data.cameras.map(c=>{
      const room=this.plan.rooms.find(r=>r.cameras.some(b=>b.key===c.key));
      return {...c,room:room?.id,level:room?.level,name:c.name||this.t("Kamera offline","Camera offline")};
    });
  }
  stopReading(){
    this.sequence++;
    this.loading=false;
    clearTimeout(this.timer);
    this.timer=null;
    clearTimeout(this.expiry);
    this.trails=new Trails();
    this.focus=null;
  }
  close(){
    this.stopReading();
    this.tracking=false;
    if(!this.draft && !this.saving){
      this.data=null;
      this.body.replaceChildren();
    }
  }
  sync(){
    if(!this.active){this.close();return;}
    if(!this.draft && !this.loading && !this.saving && !this.timer)this.refresh();
  }
  async refresh(){
    clearTimeout(this.timer);
    this.timer=null;
    if(!this.active || this.loading || this.draft || this.saving)return;
    const request=++this.sequence;
    const t=this.t;
    this.loading=true;
    if(!this.data)this.body.textContent=t("Grundriss wird geladen …","Loading floor plan …");
    try{
      const started=performance.now();
      const data=await this.panel.api("planner");
      if(request!==this.sequence || !this.active || this.draft)return;
      this.accept(data,started);
    }catch{
      if(request!==this.sequence || !this.active || this.draft)return;
      this.body.replaceChildren();
      this.data=null;
      this.trails=new Trails();
      add(this.body,"p",t("Grundriss nicht erreichbar. Neuer Versuch folgt.","Floor plan unavailable. Retrying shortly.")).role="alert";
    }finally{
      if(request===this.sequence){
        this.loading=false;
        this.schedule();
      }
    }
  }
  schedule(){
    clearTimeout(this.timer);
    this.timer=null;
    if(this.active && !this.draft)this.timer=setTimeout(()=>this.refresh(),4000);
  }
  accept(data,started){
    const changed=this.data?.revision!==data.revision;
    this.data=data;
    this.requestStarted=started;
    if(changed){
      this.trails=new Trails();
      this.focus=null;
      if(!this.rooms.length)this.level=this.plan.rooms[0]?.level;
      this.render();
    }else this.live();
  }
  edit(){
    this.stopReading();
    this.draft=structuredClone(this.data.plan);
    this.data.cameras=this.data.cameras.map(c=>({...c,items:[]}));
    this.selected=this.rooms[0]?.id;
    this.render();
  }
  cancel(){
    this.draft=null;
    this.data=null;
    this.sync();
  }
  async save(){
    if(this.saving || !this.form.reportValidity())return;
    const t=this.t;
    for(const r of this.plan.rooms){
      r.name=r.name.trim();
      r.level=r.level.trim();
      if(!r.name || !r.level || !fits(r,1000,.1) || r.cameras.some(b=>!fits(b,100,1))){
        this.selected=r.id;
        this.level=r.level;
        this.render();
        this.error.textContent=t("Namen und Maße prüfen. Kameraflächen müssen im Raum liegen.","Check names and dimensions. Camera areas must fit inside the room.");
        this.error.scrollIntoView({block:"nearest"});
        return;
      }
    }
    this.saving=true;
    this.controls.disabled=true;
    this.error.textContent="";
    try{
      const started=performance.now();
      const data=await this.panel.api("save_planner",{plan:this.draft,revision:this.data.revision});
      this.level=this.room?.level || this.level;
      this.draft=null;
      this.data=null;
      if(this.active)this.accept(data,started);
      else this.body.replaceChildren();
    }catch(err){
      this.error.textContent=err?.code==="planner_conflict"
        ? t("Der Plan wurde anderswo geändert. Verwerfe den Entwurf und lade den aktuellen Stand.","Another editor saved changes. Discard this draft to load the new plan.")
        : err?.code==="camera_changed"
          ? t("Die Einmessung hat sich geändert. Bitte neu laden.","Calibration changed. Please reload.")
          : t("Speichern fehlgeschlagen. Prüfe Maße und Zuordnungen.","Save failed. Check dimensions and assignments.");
      this.controls.disabled=false;
      this.error.scrollIntoView({block:"nearest"});
    }finally{
      this.saving=false;
      this.schedule();
    }
  }
  render(){
    const t=this.t, body=this.body;
    body.replaceChildren();
    const header=add(body,"div",null,"actions");
    add(header,"h3",this.draft?t("Grundriss bearbeiten","Edit floor plan"):t("Lokale Erkennung","Local detections"));
    const actions=add(header,"div",null,"row");
    if(!this.draft && this.plan.rooms.length)button(actions,t("Bearbeiten","Edit"),()=>this.edit());
    const help=add(actions,"a","?");
    help.href="https://github.com/Nomis91/ha-reolink-direct/blob/main/docs/planner.md#"+t("de","en");
    help.target="_blank";
    help.rel="noopener noreferrer";
    help.title=help.ariaLabel=t("Hilfe zum Grundrissplaner","Floor planner guide");
    if(!this.draft && !this.plan.rooms.length){
      const empty=add(body,"div",null,"empty stack");
      add(empty,"strong",t("Ein Grundriss für alle Kameras","One map for all cameras"));
      add(empty,"p",t("Lege Räume an und ordne ihnen die eingemessenen Bodenflächen deiner Kameras zu.",
        "Add rooms and assign calibrated camera floor areas to them."));
      button(empty,t("Grundriss anlegen","Create floor plan"),()=>this.edit(),"strong");
      return;
    }
    if(this.draft){this.editor(body);return;}
    const filters=add(body,"div",null,"row");
    const levels=[...new Set(this.plan.rooms.map(r=>r.level))];
    select(filters,t("Ebene","Level"),levels.map(l=>[l,l]),this.level,value=>{
      this.level=value;this.focus=null;this.live();
    });
    select(filters,t("Anzeigen","Show"),[
      ["all",t("Alle Treffer","All detections")],["person",t("Personen","People")],
      ["animal",t("Tiere","Animals")],["object",t("Gegenstände","Objects")]
    ],this.filter,value=>{this.filter=value;this.focus=null;this.live();});
    const toggle=button(filters,"",()=>{
      this.tracking=!this.tracking;
      this.trails=new Trails();
      this.focus=null;
      updateToggle();
      this.live();
    });
    const updateToggle=()=>{
      toggle.textContent=this.tracking?t("Wege ausblenden","Hide paths"):t("Wege schätzen","Estimate paths");
      toggle.setAttribute("aria-pressed",String(!!this.tracking));
    };
    updateToggle();
    this.notice=add(body,"p",null,"note");
    const cols=add(body,"div",null,"cols");
    const left=add(cols,"div",null,"stack canvas");
    this.map=add(left,"div",null,"map");
    this.caption=add(left,"small");
    const right=add(cols,"div",null,"stack");
    this.total=add(right,"strong");
    this.list=add(right,"div",null,"stack hits");
    const status=add(right,"details",null,"box");
    this.summary=add(status,"summary");
    this.status=add(status,"div",null,"stack");
    this.live();
  }
  live(){
    if(!this.data || this.draft || !this.plan.rooms.length)return;
    const t=this.t, now=this.data.now+(performance.now()-this.requestStarted)/1000, ttl=this.plan.ttl;
    const cameras=this.cameras.filter(c=>c.room);
    let next=Infinity;
    for(const c of cameras){
      if(c.status!=="current")continue;
      const left=c.captured+ttl-now;
      if(left<=0)c.status="expired";
      else next=Math.min(next,left);
    }
    clearTimeout(this.expiry);
    if(isFinite(next))this.expiry=setTimeout(()=>this.live(),Math.ceil(next*1000)+5);
    const onLevel=cameras.filter(c=>c.level===this.level);
    const active=onLevel.filter(c=>c.status==="current");
    const rows=this.tracking?this.trails.update(cameras,now,ttl):
      active.flatMap(c=>c.items.map((p,i)=>({...p,key:c.key,id:c.key+"-"+c.captured+"-"+i,
        level:c.level,room:c.room,captured:c.captured,path:[],sources:[c.key]})));
    const hits=rows.filter(p=>p.level===this.level && (this.filter==="all" || group(p.type)===this.filter));
    if(!hits.some(p=>p.id===this.focus))this.focus=null;
    this.notice.textContent=this.tracking?
      t("Ähnliche Treffer können verwechselt werden. Für Wege zwischen Räumen unter „Kamerazustand & Automatik“ Kamerawechsel einrichten.",
        "Similar detections may be confused. For paths between rooms, set up camera transitions under “Camera health & automation”."):
      t("Jede Kamerasicht zählt einzeln. Aktiviere „Wege schätzen“, um passende Treffer zu verbinden.",
        "Each view counts separately. Enable “Estimate paths” to link matching detections.");
    this.draw(hits);
    this.caption.textContent=t("Bildalter bis ","Image age up to ")+ttl+t(" s · aktualisiert aus lokalen Bildprüfungen"," s · updated from local image checks");
    this.total.textContent=hits.length+t(" Treffer"," detections")+" · "+active.length+"/"+onLevel.length+t(" Kameras aktuell"," cameras current");
    const focused=this.root.activeElement?.dataset.hit;
    const scroll=this.list.scrollTop;
    this.list.replaceChildren();
    if(!hits.length)add(this.list,"p",!onLevel.length?t("Noch keine Kamera auf dieser Ebene.","No camera on this level yet."):
      !active.length?t("Keine aktuellen Bildprüfungen. Kamerastatus öffnen.","No current scans. Open camera status."):
      t("Keine passenden Treffer auf der Bodenfläche.","No matching detections on the floor."));
    hits.forEach((p,i)=>{
      const item=button(this.list,"",()=>{this.focus=this.focus===p.id?null:p.id;this.live();},"hit");
      item.dataset.hit=p.id;
      item.setAttribute("aria-pressed",String(this.focus===p.id));
      add(item,"span",i+1,"dot "+group(p.type));
      const info=add(item,"span");
      add(info,"strong",(this.labels.get(p.type)||p.type)+" · "+this.rooms.find(r=>r.id===p.room)?.name);
      const names=p.sources.map(key=>onLevel.find(c=>c.key===key)?.name);
      add(info,"small",names.join(" + ")+" · "+Math.floor(now-p.captured)+" s");
      if(p.id===this.focus){
        const fmt=new Intl.NumberFormat(this.panel.language,{maximumFractionDigits:2});
        add(info,"small","X "+fmt.format(p.x)+" m · Y "+fmt.format(p.y)+" m");
      }
      if(String(p.id)===focused)item.focus({preventScroll:true});
    });
    this.list.scrollTop=scroll;
    this.summary.textContent=t("Kamerastatus","Camera status")+" ("+onLevel.length+")";
    this.status.replaceChildren();
    const labels={
      offline:t("Nicht verbunden","Offline"),uncalibrated:t("Unter Räume einmessen","Calibrate under Rooms"),
      changed:t("Neue Einmessung im Plan bestätigen","Confirm the new calibration in the editor"),
      check:t("Perspektive prüfen","Check camera perspective"),waiting:t("Wartet auf eine Bildprüfung","Awaiting a scan"),
      stale:t("Bildprüfung fehlgeschlagen","Scan failed"),expired:t("Bild zu alt","Image expired"),
      current:t("Aktuell","Current")
    };
    for(const c of onLevel){
      const row=add(this.status,"div",null,"status");
      add(row,"strong",c.name);
      const notes=[labels[c.status]];
      if(c.captured)notes.push(Math.max(0,Math.floor(now-c.captured))+" s");
      if(c.status==="current" && !c.verified)notes.push(t("Perspektive ungeprüft","Perspective unverified"));
      if(c.interval===0)notes.push(t("Automatik unter Erkennung aktivieren","Enable automatic checks under Detection"));
      else if(c.interval>=ttl)notes.push(t("Bildalter erhöhen oder Intervall kürzen","Increase maximum age or shorten the interval"));
      add(row,"small",notes.join(" · "));
    }
  }

  editor(body){
    const t=this.t;
    const form=this.form=add(body,"form");
    form.onsubmit=event=>{event.preventDefault();this.save();};
    const controls=this.controls=add(form,"fieldset",null,"stack");
    controls.disabled=!!this.saving;
    const top=add(controls,"div",null,"row");
    if(this.plan.rooms.length){
      this.roomSelect=select(top,t("Raum auswählen","Select room"),this.plan.rooms.map(r=>[r.id,r.level+" · "+r.name]),
        this.selected,id=>{this.selected=id;this.level=this.room.level;this.render();});
    }
    button(top,t("+ Raum","+ Room"),()=>this.addRoom(),"strong").disabled=this.plan.rooms.length>=64;
    const room=this.room;
    if(room){
      const cols=add(controls,"div",null,"cols");
      const left=add(cols,"div",null,"stack canvas");
      this.map=add(left,"div",null,"map");
      add(left,"p",t("Den markierten Raum ziehen oder seine Position rechts und unterhalb des Ursprungs eingeben. Raster 1 m.",
        "Drag the highlighted room or enter its position right and down from the origin. Grid spacing 1 m."));
      this.overlap=add(left,"p",null,"note");
      const right=add(cols,"div",null,"stack");
      const dims=add(right,"div",null,"fields");
      this.input(dims,t("Raumname","Room name"),room,"name");
      this.input(dims,t("Ebene","Level"),room,"level");
      this.xy=this.rectangle(dims,room);
      add(right,"p",t("Gleiche Ebenennamen bilden einen Grundriss. Ein neuer Name legt eine weitere Ebene an.",
        "Rooms with the same level name share a map. Type a new name to add another level."));
      const confirm=button(right,t("Raum entfernen","Remove room"),()=>{
        confirm.hidden=true;
        const line=add(right,"div",null,"row");
        button(line,t("Entfernen bestätigen","Confirm removal"),()=>{
          this.plan.rooms=this.plan.rooms.filter(r=>r!==room);
          this.selected=this.plan.rooms[0]?.id;
          this.level=this.room?.level;
          this.render();
        });
        button(line,t("Abbrechen","Cancel"),()=>{line.remove();confirm.hidden=false;});
        confirm.after(line);
        line.querySelector("button").focus();
      });
      add(right,"h3",t("Kameraflächen","Camera areas"));
      const cameras=this.cameras, available=cameras.filter(c=>!c.room && c.geometry);
      if(available.length){
        select(right,t("Kamera hinzufügen","Add camera"),[["",t("Kamera wählen …","Choose camera …")],
          ...available.map(c=>[c.key,c.name])],"",key=>{
          const c=available.find(v=>v.key===key);
          if(!c)return;
          room.cameras.push({key,geometry:c.geometry,x:0,y:0,w:100,h:100,rotation:0});
          this.render();
        }).disabled=this.plan.rooms.reduce((n,r)=>n+r.cameras.length,0)>=64;
      }
      if(!cameras.length || cameras.some(c=>!c.geometry && c.status!=="offline")){
        add(right,"p",t("Fehlende Kameras zuerst unter „Räume“ einmessen. Für neue Positionen unter „Erkennung“ die Bildprüfung aktivieren.",
          "Calibrate missing cameras under Rooms. Enable image checks under Detection for new positions."),"note");
      }else if(!available.length && !room.cameras.length){
        add(right,"p",t("Alle Kameras sind bereits zugeordnet. Zum Verschieben zuerst im bisherigen Raum lösen.",
          "All cameras are assigned. Unlink a camera from its old room before moving it."));
      }
      if(room.cameras.length)add(right,"p",t("Die eingemessene Fläche füllt zunächst den ganzen Raum. Für Teilflächen Start und Größe in Prozent anpassen.",
        "A calibrated area fills the room by default. Adjust its origin and size in percent for partial coverage."));
      room.cameras.forEach((b,index)=>{
        const c=cameras.find(v=>v.key===b.key);
        const area=add(right,"div",null,"stack box");
        add(area,"strong",(index+1)+" · "+c.name);
        if(!c.geometry)add(area,"p",c.status==="offline"?t("Offline","Offline"):t("Einmessung fehlt","Calibration missing"),"note");
        else if(b.geometry!==c.geometry){
          add(area,"p",t("Einmessung geändert. Position und Drehung prüfen.","Calibration changed. Check position and rotation."),"note");
          button(area,t("Einmessung übernehmen","Accept calibration"),()=>{b.geometry=c.geometry;this.render();});
        }
        select(area,t("Drehung im Uhrzeigersinn","Clockwise rotation"),[0,90,180,270].map(n=>[n,n+"°"]),b.rotation,
          value=>{b.rotation=Number(value);this.draw();});
        const fields=add(area,"div",null,"fields");
        this.rectangle(fields,b,true);
        if(c.geometry && !c.relative){
          button(area,t("Maße übernehmen","Use dimensions")+" · "+c.width+" × "+c.depth+" m",()=>{
            [room.w,room.h]=b.rotation%180?[c.depth,c.width]:[c.width,c.depth];
            Object.assign(b,{x:0,y:0,w:100,h:100});
            this.render();
          });
        }else if(c.relative)add(area,"p",t("Relative Einmessung. Raummaße vor Ort prüfen.","Relative calibration. Verify actual room dimensions."));
        button(area,t("Kamera lösen","Unlink camera"),()=>{room.cameras.splice(index,1);this.render();});
      });
      this.draw();
    }else{
      add(controls,"p",t("Lege den ersten Raum an. Bereits eingemessene Kameras kannst du direkt zuordnen.",
        "Add your first room. Calibrated cameras can be assigned straight away."));
    }
    this.input(controls,t("Maximales Bildalter in Sekunden (10–3600)","Maximum image age in seconds (10–3600)"),
      this.plan,"ttl",10,3600);
    this.error=add(controls,"div");
    this.error.role="alert";
    const bottom=add(controls,"div",null,"actions");
    button(bottom,t("Verwerfen","Discard"),()=>this.cancel());
    const submit=add(bottom,"button",t("Plan speichern","Save plan"),"strong");
    submit.type="submit";
  }
  addRoom(){
    const t=this.t;
    const id=Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,"0")).join("");
    this.level=this.room?.level || this.level || t("EG","Ground");
    const x=rounded(Math.max(0,...this.rooms.map(r=>r.x+r.w)));
    const room={id,name:t("Raum ","Room ")+(this.plan.rooms.length+1),level:this.level,x,y:0,w:5,h:4,cameras:[]};
    this.plan.rooms.push(room);
    this.selected=id;
    this.render();
    this.form.querySelector("input").select();
  }
  input(parent,label,obj,key,min,max){
    const input=add(add(parent,"label",label),"input");
    input.required=true;
    if(min!=null){
      input.type="number";input.min=min;input.max=max;input.step=key==="ttl"?"1":"any";
    }else{
      input.type="text";input.maxLength=64;
    }
    input.value=obj[key]??"";
    input.oninput=()=>{
      obj[key]=min==null?input.value:input.value===""?null:input.valueAsNumber;
      if(key==="level")this.level=obj.level;
      if(key==="level" || key==="name")this.roomSelect.selectedOptions[0].textContent=obj.level+" · "+obj.name;
      if(key!=="ttl")this.draw();
    };
    return input;
  }
  rectangle(parent,row,partial=false){
    const t=this.t, unit=partial?" (%)":" (m)", max=partial?100:1000, min=partial?1:.1;
    const x=this.input(parent,t("Links","Left")+unit,row,"x",0,max);
    const y=this.input(parent,t("Oben","Top")+unit,row,"y",0,max);
    this.input(parent,t("Breite","Width")+unit,row,"w",min,max);
    this.input(parent,t("Tiefe","Depth")+unit,row,"h",min,max);
    return {x,y};
  }

  draw(hits=[]){
    const t=this.t, rooms=this.rooms, selected=this.draft && this.room;
    this.map.replaceChildren();
    if(!rooms.length)return;
    if(!rooms.every(r=>fits(r,1000,.1)))return;
    if(selected){
      const overlap=rooms.find(r=>r!==selected && r.x<selected.x+selected.w && r.y<selected.y+selected.h &&
        r.x+r.w>selected.x && r.y+r.h>selected.y);
      this.overlap.hidden=!overlap;
      if(overlap)this.overlap.textContent=t("Überlappung mit ","Overlaps with ")+overlap.name;
    }
    const width=Math.max(260,this.map.clientWidth||480);
    const height=Math.min(470,Math.max(260,width*.72));
    const bounds={
      x:Math.min(...rooms.map(r=>r.x)),y:Math.min(...rooms.map(r=>r.y)),
      right:Math.max(...rooms.map(r=>r.x+r.w)),bottom:Math.max(...rooms.map(r=>r.y+r.h))
    };
    const pad=selected?38:20;
    const scale=Math.min((width-2*pad)/(bounds.right-bounds.x),(height-2*pad)/(bounds.bottom-bounds.y));
    const X=x=>width/2+(x-(bounds.x+bounds.right)/2)*scale;
    const Y=y=>height/2+(y-(bounds.y+bounds.bottom)/2)*scale;
    const rect=r=>({x:X(r.x),y:Y(r.y),width:r.w*scale,height:r.h*scale});
    const map=svg(this.map,"svg",{viewBox:"0 0 "+width+" "+height,role:"img",
      "aria-label":t("Grundriss ","Floor plan ")+this.level+" · "+rooms.map(r=>r.name).join(", ")});
    const ordered=rooms.filter(r=>r!==selected);
    if(selected)ordered.push(selected);
    for(const room of ordered){
      const edit=room===selected, box=rect(room);
      const g=svg(map,"g",{class:edit?"drag":""});
      svg(g,"rect",{...box,rx:3,class:edit?"wall selected":"wall"});
      svg(g,"title",{},room.name+" · "+room.w+" × "+room.h+" m");
      if(scale>=9){
        let path="";
        for(let x=Math.floor(room.x)+1;x<room.x+room.w;x++)path+="M"+X(x)+" "+box.y+"v"+box.height;
        for(let y=Math.floor(room.y)+1;y<room.y+room.h;y++)path+="M"+box.x+" "+Y(y)+"h"+box.width;
        svg(g,"path",{d:path,class:"grid"});
      }
      if(edit){
        room.cameras.forEach((b,i)=>{
          if(!fits(b,100,1))return;
          const area=rect(percent(room,b));
          svg(g,"rect",{...area,class:"area"});
          const dx=Math.min(15,area.width/2), dy=Math.min(15+i*22,area.height/2);
          const x=area.x+dx,y=area.y+dy;
          svg(g,"circle",{cx:x,cy:y,r:10,fill:"var(--bg)",stroke:"var(--accent)"});
          svg(g,"text",{x,y:y+4,"font-size":12,"font-weight":600},i+1);
          svg(g,"path",{d:"M-4 -12L0 -17L4 -12Z",transform:"translate("+x+" "+y+") rotate("+b.rotation+")",fill:"var(--accent)"});
        });
        this.drag(g,map,room,scale);
      }
      if(box.width>30 && box.height>20){
        const limit=Math.max(2,Math.floor((box.width-10)/8));
        const name=room.name.length>limit?room.name.slice(0,limit-1)+"…":room.name;
        const x=box.x+box.width/2, y=box.y+Math.min(24,box.height/2+4);
        svg(g,"text",{x,y,"font-size":14,"font-weight":600,stroke:"var(--bg)","stroke-width":3,"paint-order":"stroke"},name);
        if(edit && box.height>68 && box.width>100){
          svg(g,"text",{x,y:y+18,"font-size":12},room.w+" × "+room.h+" m");
        }
      }
    }
    const display=hits.map((p,i)=>({...p,n:i+1})).sort((a,b)=>Number(a.id===this.focus)-Number(b.id===this.focus));
    for(const p of display){
      if(p.path.length<2 || this.focus!=null && p.id!==this.focus)continue;
      svg(map,"polyline",{points:p.path.map(q=>X(q.x)+","+Y(q.y)).join(" "),
        fill:"none",class:group(p.type),stroke:"var(--dot)","stroke-width":3,"stroke-dasharray":"5 4","stroke-linecap":"round"});
    }
    for(const p of display){
      const x=X(p.x), y=Y(p.y), active=p.id===this.focus;
      const g=svg(map,"g",{class:group(p.type)});
      if(active)svg(g,"circle",{cx:x,cy:y,r:17,fill:"none",stroke:"var(--dot)","stroke-width":2});
      svg(g,"circle",{cx:x,cy:y,r:12,fill:"var(--dot)",stroke:"var(--bg)","stroke-width":2});
      svg(g,"text",{x,y:y+4,"font-size":p.n<100?12:9,"font-weight":650,style:"fill:white"},p.n);
      svg(g,"title",{},this.labels.get(p.type)||p.type);
      g.style.cursor="pointer";
      g.onclick=()=>{this.focus=active?null:p.id;this.live();};
    }
  }
  drag(g,map,room,scale){
    g.onpointerdown=e=>{
      if(!e.isPrimary || e.button!==0 || this.saving)return;
      const start={x:room.x,y:room.y}, inverse=map.getScreenCTM().inverse();
      const position=ev=>new DOMPoint(ev.clientX,ev.clientY).matrixTransform(inverse);
      const origin=position(e);
      g.setPointerCapture(e.pointerId);
      g.onpointermove=ev=>{
        if(ev.pointerId!==e.pointerId)return;
        const pt=position(ev);
        for(const [k,size] of [["x","w"],["y","h"]]){
          const offset=(pt[k]-origin[k])/scale;
          room[k]=Math.max(0,Math.min(1000-room[size],rounded(start[k]+offset)));
          this.xy[k].value=room[k];
        }
        g.setAttribute("transform","translate("+((room.x-start.x)*scale)+" "+((room.y-start.y)*scale)+")");
      };
      g.onlostpointercapture=ev=>{
        if(ev.pointerId===e.pointerId)this.draw();
      };
    };
  }
}
