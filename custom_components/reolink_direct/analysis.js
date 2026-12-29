// Admin panel tools. Neither opening the timeline nor editing a polygon starts a scan.
const labels = {
  timeline:["Ereignisverlauf","Event history"],
  source:["Quelle","Source"], kind:["Klasse","Class"], all:["Alle","All"],
  refresh:["Aktualisieren","Refresh"], clear:["Verlauf löschen","Clear history"],
  confirm:["Ereignisverlauf dieser Kamera und dieses Kanals löschen?","Clear event history for this camera and channel?"],
  hint:["Die letzten 200 Einträge seit dem Laden der Integration. Der Verlauf aktualisiert sich alle 5 Sekunden, solange er geöffnet ist.",
        "The last 200 entries since the integration loaded. Updates every 5 seconds while open."],
  empty:["Noch keine Ereignisse für diesen Kanal.","No events for this channel yet."],
  noMatch:["Keine passenden Ereignisse.","No matching events."],
  reading:["Verlauf wird geladen …","Loading history…"],
  historyFailed:["Verlauf konnte nicht geladen werden.","Unable to load history."],
  clearFailed:["Löschen fehlgeschlagen. Bitte erneut versuchen.","Could not clear history. Try again."],
  local_image:["Lokales Bild","Local image"], baichuan:["Kamera · Baichuan","Camera · Baichuan"],
  poll:["Kamera · Abfrage","Camera · Poll"], webhook:["Kamera · Webhook","Camera · Webhook"],
  recording_index:["Kamera · Aufnahmen","Camera · Recordings"],
  automatic:["automatisch","automatic"], manual:["manuell","manual"],
  motion:["Bewegung","Motion"], other:["Sonstige","Other"],
  unknown:["Unbekannt","Unknown"], on:["Erkannt","Detected"], off:["Frei","Clear"],
  reported:["Kamerameldung","Camera event"], confirmed:["Bestätigt","Confirmed"],
  hold_expired:["Haltezeit abgelaufen","Hold expired"], image:["Bildauswertung","Image analysis"],
  disabled:["Automatik aus","Automatic checks disabled"],
  gap:["Datenlücke","Data gap"], timeout:["Zeitüberschreitung","Timeout"],
  error:["Abfrage fehlgeschlagen","Request failed"], none:["Keine Objekte","No objects"],
  regions:["Ausschlussbereiche","Exclusion areas"],
  area:["Bereich","Area"], newArea:["Bereich hinzufügen","Add area"], remove:["Entfernen","Remove"],
  name:["Name","Name"], active:["Aktiv","Enabled"], classes:["Objektklassen","Object classes"],
  allClasses:["Alle Klassen","All classes"],
  selectOne:["Mindestens eine Klasse auswählen.","Select at least one class."],
  intro:["Nur für lokale Treffer. Das Bild bleibt sichtbar. Kameraereignisse bleiben unverändert.",
         "Filters local detections only. The image stays visible and camera events are unchanged."],
  noArea:["Füge einen Bereich hinzu, um Treffer im Bild auszuschließen.","Add an area to exclude detections in the image."],
  points:["Eckpunkte","Vertices"], append:["Neuer Punkt","New point"], point:["Punkt","Point"],
  draw:["Tippe nacheinander auf mindestens drei Ecken. Die Fläche schließt sich automatisch. Wähle einen Punkt, um ihn zu verschieben.",
        "Tap at least three corners in order. The polygon closes automatically. Select a point to move it."],
  move:["Tippe auf die neue Position oder ändere die Prozentwerte.","Tap the new position or edit the percentages."],
  removePoint:["Punkt löschen","Delete point"], place:["Punkt setzen","Place point"],
  undo:["Letzten Punkt entfernen","Remove last point"], x:["X in %","X in %"], y:["Y in %","Y in %"],
  test:["Vorschautest","Preview test"], counted:["Gewertet","Counted"], ignored:["Ausgeschlossen","Excluded"],
  reference:["Die untere Mitte des Rahmens entscheidet. Punkte auf der Grenze zählen zum Bereich.",
             "The bottom centre of each box decides. Points on the boundary are inside the area."],
  review:["Nach Schwenken, Zoom oder Verschieben der Kamera die Bereiche prüfen.",
          "Check areas after panning, zooming or moving the camera."],
  changed:["Bildausschnitt geändert. Prüfe die Bereiche und speichere sie erneut.",
           "Framing changed. Check the areas and save again."],
  pending:["Entwurf – noch nicht aktiv","Draft – not applied yet"],
  save:["Bereiche speichern","Save areas"], reset:["Änderungen verwerfen","Discard changes"],
  saved:["Gespeichert. Gilt ab der nächsten lokalen Auswertung.","Saved. Applies from the next local analysis."],
  invalid_polygon:["Die Fläche braucht mindestens drei verschiedene Ecken. Die Seiten dürfen sich nicht kreuzen.",
                   "Use at least three distinct corners. Edges must not intersect."],
  invalid_regions:["Gib jedem Bereich einen Namen.","Give every area a name."],
  exclusion_conflict:["Inzwischen geändert. Verwirf den Entwurf und aktualisiere das Bild.",
                      "The areas changed elsewhere. Discard the draft and refresh the image."],
  failed:["Speichern fehlgeschlagen. Entwurf bleibt erhalten.","Could not save. Your draft is still here."],
  needImage:["Für die Bearbeitung ein Bild mit lokaler Erkennung laden.","Load an image with local detection to edit areas."],
  noModel:["Lokale Auswertung nicht verfügbar. Kein Test möglich.","Local analysis unavailable. Cannot test this frame."],
  saveBusy:["Wird gespeichert …","Saving…"],
  confirmRemove:["Diesen Bereich aus dem Entwurf entfernen?","Remove this area from the draft?"]
};

function node(tag,text,style){
  const n=document.createElement(tag);
  if(text!==undefined)n.textContent=text;
  if(style)n.className=style;
  return n;
}

function setOptions(select,options,value){
  select.replaceChildren(...options.map(([id,text])=>new Option(text,id)));
  select.value=String(value);
  if(select.selectedIndex<0)select.selectedIndex=0;
}

function objectKey(row){
  if(!row.kind)return "";
  return row.kind==="people"?"person":row.kind;
}

export function inArea(points,x,y){
  if(points.length<3)return false;
  const eps=1e-9;
  let inside=false;
  let [ax,ay]=points[points.length-1];
  for(const [bx,by] of points){
    const cross=(bx-ax)*(y-ay)-(by-ay)*(x-ax);
    if(Math.abs(cross)<=eps && x>=Math.min(ax,bx)-eps && x<=Math.max(ax,bx)+eps &&
       y>=Math.min(ay,by)-eps && y<=Math.max(ay,by)+eps)return true;
    if((ay>y)!==(by>y) && x<ax+(bx-ax)*(y-ay)/(by-ay))inside=!inside;
    ax=bx;ay=by;
  }
  return inside;
}

const anchor=box=>[box[6]??(box[2]+box[4])/2,box[5]];

export function ignored(box,regions){
  return regions.some(r=>r.enabled && (r.classes.length===0 || r.classes.includes(box[0])) &&
    inArea(r.points,...anchor(box)));
}

export function changedView(before,now){
  if(!before?.aspect || !now?.aspect)return false;
  return Math.abs(before.aspect/now.aspect-1)>.01 ||
    ["zoom","pan","tilt"].some(k=>Number.isFinite(before[k]) && Number.isFinite(now[k]) && before[k]!==now[k]);
}

class Timeline {
  constructor(tools,native){
    this.tools=tools;
    this.native=native;
    this.panel=tools.panel;
    this.t=tools.t;
    this.ui=tools.ui;
    const u=this.ui;
    this.rows=[];
    u.history.ontoggle=()=>this.sync();
    u.source.onchange=u.kind.onchange=()=>this.render();
    u.refresh.onclick=()=>this.read();
    u.clear.onclick=()=>{if(confirm(this.t("confirm")))this.read(true);};
  }

  sync(){
    const u=this.ui;
    const key=this.panel.camera?.key;
    u.history.hidden=this.panel.currentView!=="detection" || !!this.panel.generalOpen;
    const visible=!!key && !u.history.hidden && u.history.open && !document.hidden && this.panel.isConnected;
    if(this.key===key && this.visible===visible)return;
    this.visible=visible;
    clearTimeout(this.timer);
    this.request=null;
    if(key!==this.key || !visible){
      this.rows=[];
      this.message=null;
      u.entries.replaceChildren();
      u.source.replaceChildren();
      u.kind.replaceChildren();
    }
    this.key=key;
    if(visible)this.read();
  }

  async read(clear=false){
    if(!this.visible || this.request)return;
    clearTimeout(this.timer);
    const token=this.request={};
    const u=this.ui;
    u.refresh.disabled=u.clear.disabled=true;
    if(!this.rows.length)u.notice.textContent=this.t("reading");
    try{
      const data=await this.panel.api(clear?"clear_timeline":"timeline",clear?{confirmed:true}:{});
      if(this.request!==token)return;
      if(!Array.isArray(data))throw Error();
      const changed=this.message || !this.rows.length || this.rows[0]?.at!==data[0]?.at || this.rows.length!==data.length;
      this.rows=data;
      this.message=null;
      if(changed)this.render(true);
    }catch{
      if(this.request===token){
        this.message=clear?"clearFailed":"historyFailed";
        u.notice.textContent=this.t(this.message);
      }
    }finally{
      if(this.request===token){
        this.request=null;
        u.refresh.disabled=false;
        u.clear.disabled=!this.rows.length;
        this.timer=setTimeout(()=>this.read(),5000);
      }
    }
  }

  kindName(key){
    const names=this.panel.objectNames?.find?.(pair=>pair[1].toLowerCase().replaceAll(" ","_")===key);
    return (names || this.native[key])?.[this.panel.language==="de"?0:1] || this.t(key);
  }

  render(filters=false){
    if(!this.visible)return;
    const u=this.ui,t=this.t;
    if(filters){
      for(const field of ["source","kind"]){
        const select=u[field];
        const keys=new Set(this.rows.map(row=>field==="source"?row.source:objectKey(row)).filter(Boolean));
        if(select.value)keys.add(select.value);
        const options=Array.from(keys,key=>[key,field==="source"?t(key):this.kindName(key)]);
        setOptions(select,[["",t("all")],...options],select.value);
      }
    }
    const rows=this.rows.filter(r=>(!u.source.value || u.source.value===r.source) &&
      (!u.kind.value || u.kind.value===objectKey(r)));
    const locale=this.panel.language;
    const dates=new Intl.DateTimeFormat(locale,{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",
      ...(this.panel.ha.locale?.time_zone==="server" && {timeZone:this.panel.ha.config?.time_zone})});
    const state=v=>t(v==null?"unknown":v?"on":"off");
    const list=document.createDocumentFragment();
    for(const row of rows){
      const li=node("li",undefined,"historyEntry");
      li.dataset.state=row.state;
      const time=node("time",dates.format(new Date(row.at)));
      time.dateTime=row.at;
      const group=node("div");
      const source=t(row.source)+(row.automatic==null?"":" · "+t(row.automatic?"automatic":"manual"));
      let title=t("gap");
      if(row.state==="detected")title=row.kind?row.count+" × "+this.kindName(objectKey(row)):t("none");
      else if(row.state!=="gap"){
        const change=row.previous===row.active?state(row.active):state(row.previous)+" → "+state(row.active);
        title=this.kindName(objectKey(row))+" · "+change;
        if(row.state==="confirmed")title+=" · "+t("confirmed");
      }
      group.append(node("strong",title),node("small",source+" · "+t(row.reason || "unknown")));
      li.append(time,group);
      list.append(li);
    }
    u.entries.replaceChildren(list);
    u.notice.textContent=this.message?t(this.message):rows.length?"":t(this.rows.length?"noMatch":"empty");
  }
}

const template=`
<style>
  .analysisTools{min-width:0;overflow-wrap:anywhere}
  .analysisTools .row{margin-block:10px}
  .analysisTools .row>label{flex:1 1 152px}
  .analysisTools .row>label.compact{flex:0 1 auto}
  .analysisTools [role=status]:empty{display:none}
  .analysisTools small,.historyEntry time{color:var(--muted);font-size:.875rem;line-height:1.55}
  .analysisTools .warning,.analysisTools .remove{color:var(--danger)}
  .analysisTools button{min-height:44px}
  .analysisTools summary{display:flex;align-items:center;gap:8px;min-height:44px;font-weight:600}
  .analysisTools summary::marker{content:""}
  .analysisTools summary::after{content:"";margin-inline-start:auto;width:9px;height:9px;border-inline-end:2px solid currentColor;
    border-bottom:2px solid currentColor;transform:rotate(45deg);margin-inline-end:6px;flex-shrink:0}
  .analysisTools[open]>summary::after,.analysisTools details[open]>summary::after{transform:rotate(225deg)}
  .historyList{list-style:none;padding:0;max-height:clamp(280px,55vh,620px);overflow:auto;overscroll-behavior:contain;margin:0}
  .historyEntry{display:grid;grid-template-columns:10.5em minmax(0,1fr);gap:4px 16px;
    padding:12px 6px;border-bottom:1px solid var(--line);font-size:.94rem}
  .historyEntry time{font-variant-numeric:tabular-nums}
  .historyEntry time::before{content:"";display:inline-block;width:8px;height:8px;background:var(--accent);border-radius:100%;margin-inline-end:9px}
  .historyEntry[data-state=gap] time::before{background:var(--danger);border-radius:2px}
  .historyEntry:is([data-state=off],[data-state=unknown]) time::before{background:var(--muted)}
  .historyEntry strong,.historyEntry small{display:block}
  #areaEditor{margin:8px 0;border-block:1px solid var(--line)}
  #areaEditor>summary{color:var(--accent)}
  #areaEditor>summary output{font-weight:400;font-size:.875rem}
  .analysisTools .categoryList{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(180px,100%),1fr));
    max-height:218px;overflow:auto;gap:4px 12px;padding:4px 8px;background:var(--wash);border-radius:8px}
  .analysisTools .categoryList label{min-width:0;overflow-wrap:anywhere}
  .analysisTools .categoryList input{flex-shrink:0}
  .analysisTools .editButtons{border-top:1px solid var(--line);padding-top:12px}
  .analysisTools .testResult{padding:10px 12px;background:var(--wash);border-radius:8px}
  .analysisTools .testResult strong{display:block}
  .analysisTools .testResult span{display:block;font-size:.94rem}
  #previewCanvas.editing{max-height:none;cursor:crosshair;touch-action:manipulation;outline:2px solid var(--accent)}
  @container(max-width:620px){
    .analysisTools .historyFilters{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:end}
    .analysisTools .historyFilters button{padding-inline:6px}
    .historyEntry{grid-template-columns:1fr;padding-block:10px}
    .analysisTools .row>button{flex:1 1 auto}
    .analysisTools .row>label.coord{flex:1 1 35%}
    .analysisTools .row>label.compact{flex-basis:auto}
    .analysisTools .row{gap:8px}
  }
  @container(max-width:19em){
    .analysisTools .historyFilters{grid-template-columns:1fr}
  }
</style>
<details class="wide roomCard analysisTools" data-tool="history" hidden>
  <summary><span data-copy="timeline"></span><span data-help="timeline"></span></summary>
  <small data-copy="hint"></small>
  <div class="row historyFilters">
    <label><span data-copy="source"></span><select data-tool="source"></select></label>
    <label><span data-copy="kind"></span><select data-tool="kind"></select></label>
    <button type="button" data-tool="refresh" data-copy="refresh"></button>
    <button type="button" class="remove" data-tool="clear" data-copy="clear" disabled></button>
  </div>
  <p data-tool="notice" role="status"></p>
  <ol data-tool="entries" class="historyList" tabindex="0"></ol>
</details>`;

const controls=`
<div class="analysisTools">
  <small data-tool="needImage" data-copy="needImage" hidden></small>
  <small class="warning" data-tool="changed" data-copy="changed" hidden></small>
  <details id="areaEditor" data-tool="editor">
    <summary><span data-copy="regions"></span><output data-tool="total"></output><span data-help="exclusions"></span></summary>
    <small data-copy="intro"></small>
    <div class="row">
      <label data-tool="picker"><span data-copy="area"></span><select data-tool="choose"></select></label>
      <button type="button" data-tool="add" data-copy="newArea"></button>
    </div>
    <div data-tool="fields">
      <div class="row">
        <label><span data-copy="name"></span><input type="text" data-tool="name" maxlength="48"></label>
        <label class="compact"><input type="checkbox" data-tool="enabled"><span data-copy="active"></span></label>
        <button type="button" class="remove" data-tool="remove" data-copy="remove"></button>
      </div>
      <details>
        <summary><span data-copy="classes"></span><span data-tool="classSummary"></span><span data-help="areaClasses"></span></summary>
        <label><input type="checkbox" data-tool="all"><span data-copy="allClasses"></span></label>
        <div class="categoryList" data-tool="categories" hidden></div>
      </details>
      <small data-tool="instruction"></small>
    </div>
    <small data-tool="empty" data-copy="noArea"></small>
  </details>
</div>`;

const tester=`
<div class="analysisTools" data-tool="test" hidden>
  <div class="testResult" role="status">
    <strong data-copy="test"></strong>
    <span data-tool="result"></span>
  </div>
  <small data-copy="reference"></small>
  <div data-tool="vertices">
    <div class="row">
      <label><span data-copy="points"></span><select data-tool="vertex"></select></label>
      <button type="button" data-tool="undo"></button>
      <span data-help="areaPoints"></span>
    </div>
    <div class="row">
      <label class="coord"><span data-copy="x"></span><input data-tool="x" type="number" min="0" max="100" step="any" required></label>
      <label class="coord"><span data-copy="y"></span><input data-tool="y" type="number" min="0" max="100" step="any" required></label>
      <button type="button" data-tool="place" data-copy="place"></button>
    </div>
  </div>
  <small data-copy="review"></small>
  <p role="status" data-tool="feedback"></p>
  <div class="row editButtons">
    <button type="button" class="primary" data-tool="save" data-copy="save"></button>
    <button type="button" data-tool="reset" data-copy="reset"></button>
  </div>
</div>`;

export class ChannelAnalysis {
  constructor(panel,native){
    this.panel=panel;
    this.t=key=>labels[key]?.[panel.language==="de"?0:1] ?? key;
    this.canvas=panel.el("previewCanvas");
    panel.el("visionPanel").insertAdjacentHTML("beforebegin",template);
    this.canvas.insertAdjacentHTML("beforebegin",controls);
    this.canvas.insertAdjacentHTML("afterend",tester);
    const root=panel.shadowRoot;
    const u=this.ui=Object.fromEntries([...root.querySelectorAll("[data-tool]")].map(el=>[el.dataset.tool,el]));
    for(const slot of root.querySelectorAll("[data-help]"))slot.replaceWith(panel.helpButton(slot.dataset.help));
    u.history.querySelector("summary").prepend(panel.icon("visionInfo"));
    this.timeline=new Timeline(this,native);
    this.canvas.onclick=e=>{
      if(!this.editing || this.saving || !this.area)return;
      const rect=this.canvas.getBoundingClientRect();
      if(!rect.width || !rect.height)return;
      this.place([(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height]);
    };
    u.editor.ontoggle=()=>{
      if(u.editor.open){
        clearTimeout(panel.previewTimer);
        panel.el("previewAuto").checked=false;
        panel.el("previewMarks").checked=true;
      }
      this.updateVisibility();
      panel.drawPreview();
    };
    u.add.onclick=()=>{
      if(this.regions.length>=16)return;
      this.index=this.regions.push({name:this.t("area")+" "+(this.regions.length+1),enabled:true,classes:[],points:[]})-1;
      this.vertex=-1;
      this.changed();
      u.name.focus();
      u.name.select();
    };
    u.choose.onchange=()=>{this.index=+u.choose.value;this.vertex=-1;this.render();panel.drawPreview();};
    u.name.oninput=()=>{
      this.area.name=u.name.value;
      u.choose.options[this.index].text=u.name.value || "–";
      this.modified();
    };
    u.enabled.onchange=()=>{this.area.enabled=u.enabled.checked;this.changed();};
    u.remove.onclick=()=>{
      if(!confirm(this.t("confirmRemove")))return;
      this.regions.splice(this.index,1);
      this.index=Math.max(0,this.index-1);
      this.vertex=-1;
      this.changed();
    };
    u.all.onchange=()=>{
      this.area.classes=u.all.checked?[]:[-1];
      this.changed();
    };
    u.categories.onchange=()=>{
      const ids=[...u.categories.querySelectorAll("input:checked")].map(input=>+input.value);
      this.area.classes=ids.length?ids:[-1];
      this.modified();
      this.classLabels();
      panel.drawPreview();
    };
    u.vertex.onchange=()=>{this.vertex=+u.vertex.value;this.coordinates();panel.drawPreview();};
    u.place.onclick=()=>{
      if(u.x.reportValidity() && u.y.reportValidity())this.place([+u.x.value/100,+u.y.value/100]);
    };
    u.undo.onclick=()=>{
      this.area.points.splice(this.vertex,1);
      this.vertex=-1;
      this.changed();
    };
    u.save.onclick=()=>this.save();
    u.reset.onclick=()=>{
      if(this.dirty && !confirm(panel.t("discardConfirm")))return;
      this.restore(this.saved);
      panel.drawPreview();
    };
    this.localize();
  }

  get editing(){return this.ui.editor.open && !this.ui.editor.hidden && !!this.panel.frameImage;}
  get area(){return this.regions?.[this.index];}
  get dirty(){return this.saved && JSON.stringify(this.regions)!==JSON.stringify(this.saved.regions);}

  localize(){
    for(const el of this.panel.shadowRoot.querySelectorAll("[data-copy]"))el.textContent=this.t(el.dataset.copy);
    this.ui.entries.setAttribute("aria-label",this.t("timeline"));
    this.timeline.render(true);
    this.render();
  }

  sync(){
    if(this.key!==this.panel.camera?.key){
      this.key=this.panel.camera?.key;
      this.saved=null;
      this.regions=[];
      this.ui.editor.open=false;
      this.ui.total.textContent="";
      this.view=null;
      this.raw=null;
      this.saving=false;
      this.message=null;
    }
    this.timeline.sync();
  }

  close(){
    this.ui.editor.open=false;
    this.raw=null;
    this.view=null;
    this.updateVisibility();
  }

  frame(data){
    this.raw=data.raw_boxes ?? data.boxes;
    this.view=data.view;
    if(data.rules && !this.dirty && !this.saving)this.restore(data.rules);
    else this.render();
    this.updateVisibility();
  }

  restore(rules){
    this.saved=rules;
    this.regions=structuredClone(rules.regions);
    this.index=0;
    this.vertex=-1;
    this.message=null;
    this.render();
  }

  updateVisibility(){
    const u=this.ui;
    u.editor.hidden=!this.view || !this.panel.frameImage;
    u.needImage.hidden=!!this.view || !this.panel.frameImage;
    u.test.hidden=!this.editing;
    u.changed.hidden=!this.saved?.regions.length || !changedView(this.saved.view,this.view);
    this.canvas.classList.toggle("editing",this.editing && !!this.area);
    for(const id of ["previewAuto","previewMarks"])this.panel.el(id).disabled=this.editing;
    if(!this.panel.frameRequest){
      this.panel.el("previewSource").disabled=this.editing;
      this.panel.el("previewRefresh").disabled=this.editing;
    }
  }

  place(point){
    if(point.some(v=>!Number.isFinite(v) || v<0 || v>1))return;
    if(this.vertex<0 && this.area.points.length>=32)return;
    const coords=point.map(v=>Math.round(v*1e6)/1e6);
    if(this.vertex<0)this.area.points.push(coords);
    else this.area.points[this.vertex]=coords;
    this.vertex=-1;
    this.changed();
  }

  modified(){
    this.message=null;
    this.feedback();
  }

  changed(){
    this.message=null;
    this.render();
    this.panel.drawPreview();
  }

  coordinates(){
    const u=this.ui;
    const points=this.area.points;
    const p=points[this.vertex] || [.5,.5];
    u.x.value=+(p[0]*100).toFixed(4);
    u.y.value=+(p[1]*100).toFixed(4);
    u.undo.textContent=this.t(this.vertex<0?"undo":"removePoint");
    u.undo.disabled=!points.length;
    u.place.disabled=points.length>=32 && this.vertex<0;
    u.instruction.textContent=this.t(this.vertex<0?"draw":"move");
  }

  classLabels(){
    const ids=this.area.classes;
    this.ui.classSummary.textContent=ids.includes(-1)?this.t("selectOne"):ids.length?"("+ids.length+")":this.t("allClasses");
  }

  feedback(){
    const u=this.ui;
    u.total.textContent=this.regions.length+(this.dirty?" *":"");
    u.feedback.textContent=this.message?this.t(this.message):this.dirty?this.t("pending"):"";
    u.save.disabled=this.saving || (!this.dirty && !changedView(this.saved?.view,this.view)) || !this.view;
    u.reset.disabled=this.saving || !this.dirty;
    u.fields.inert=u.vertices.inert=u.picker.inert=this.saving;
    u.add.disabled=this.saving || this.regions.length>=16;
  }

  render(){
    this.updateVisibility();
    if(!this.saved)return;
    const u=this.ui,r=this.area;
    this.feedback();
    u.picker.hidden=u.fields.hidden=u.vertices.hidden=!r;
    u.empty.hidden=!!r;
    if(!r)return;
    setOptions(u.choose,this.regions.map((a,i)=>[i,a.name || "–"]),this.index);
    u.name.value=r.name;
    u.enabled.checked=r.enabled;
    u.all.checked=u.categories.hidden=!r.classes.length;
    this.classLabels();
    if(!u.categories.hidden){
      const choices=this.panel.objectNames.map((pair,id)=>{
        const label=node("label");
        const box=node("input");
        box.type="checkbox";
        box.value=id;
        box.checked=r.classes.includes(id);
        label.append(box,pair[this.panel.language==="de"?0:1]);
        return label;
      });
      u.categories.replaceChildren(...choices);
    }
    setOptions(u.vertex,[[-1,this.t("append")],...r.points.map((_,i)=>[i,this.t("point")+" "+(i+1)])],this.vertex);
    this.coordinates();
  }

  async save(){
    if(!this.saved || !this.view || this.saving)return;
    for(const [i,r] of this.regions.entries()){
      const error=!r.name.trim()?"invalid_regions":r.classes.includes(-1)?"selectOne":
        r.points.length<3?"invalid_polygon":null;
      if(error){
        this.index=i;
        this.vertex=-1;
        this.message=error;
        this.render();
        this.panel.drawPreview();
        return;
      }
    }
    const key=this.key;
    this.saving=true;
    this.message="saveBusy";
    this.feedback();
    try{
      const data=await this.panel.api("save_exclusions",{
        regions:this.regions,revision:this.saved.revision,view:this.view
      });
      if(key!==this.key)return;
      this.restore(data);
      this.message="saved";
      this.panel.frameBoxes=this.raw?.filter(box=>!ignored(box,data.regions)) ?? null;
      this.panel.drawPreview();
    }catch(error){
      if(key!==this.key)return;
      this.message=["invalid_regions","invalid_polygon","exclusion_conflict"].includes(error.code)?error.code:"failed";
    }finally{
      if(key===this.key){
        this.saving=false;
        this.feedback();
      }
    }
  }

  preview(){
    if(!this.editing || !this.raw)return this.panel.frameBoxes;
    return this.raw.filter(box=>!ignored(box,this.regions));
  }

  overlay(){
    if(!this.editing)return;
    const c=this.canvas,ctx=c.getContext("2d");
    const w=c.width,h=c.height,size=Math.max(14,Math.round(w/48));
    ctx.save();
    ctx.lineJoin="round";
    ctx.font="bold "+size+"px system-ui";
    ctx.textBaseline="middle";
    ctx.textAlign="center";
    for(const [i,region] of this.regions.entries()){
      const points=region.points;
      if(!points.length)continue;
      const selected=i===this.index;
      const color=!region.enabled?"#c5ceda":selected?"#ffbd50":"#9fe4ff";
      ctx.beginPath();
      points.forEach(([x,y],j)=>j?ctx.lineTo(x*w,y*h):ctx.moveTo(x*w,y*h));
      if(points.length>=3){
        ctx.closePath();
        ctx.fillStyle=color+(region.enabled?"38":"12");
        ctx.fill();
      }
      ctx.setLineDash(region.enabled?[]:[size/2,size/3]);
      ctx.strokeStyle="#102536";
      ctx.lineWidth=Math.max(4,size/4);
      ctx.stroke();
      ctx.strokeStyle=color;
      ctx.lineWidth=Math.max(2,size/8);
      ctx.stroke();
      ctx.setLineDash([]);
      if(selected)points.forEach(([x,y],j)=>{
        const px=x*w,py=y*h;
        ctx.fillStyle=j===this.vertex?"#fff":color;
        ctx.strokeStyle="#102536";
        ctx.beginPath();
        ctx.arc(px,py,size*.75,0,Math.PI*2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle="#102536";
        ctx.fillText(String(j+1),px,py);
      });
    }
    const skipped=[];
    for(const box of this.raw || []){
      const [x,y]=anchor(box);
      const skip=ignored(box,this.regions);
      if(skip){
        const [kind,,l,t,r,b]=box;
        const label=this.panel.objectNames[kind]?.[this.panel.language==="de"?0:1];
        skipped.push(label);
        ctx.setLineDash([size/2,size/3]);
        ctx.strokeStyle="#ff9b87";
        ctx.strokeRect(l*w,t*h,(r-l)*w,(b-t)*h);
        ctx.setLineDash([]);
      }
      ctx.beginPath();
      ctx.fillStyle=skip?"#ff9b87":"#67ffd0";
      ctx.strokeStyle="#06131f";
      ctx.lineWidth=Math.max(2,size/8);
      ctx.arc(x*w,y*h,size*.55,0,Math.PI*2);
      ctx.fill();ctx.stroke();
      ctx.fillStyle="#06131f";
      ctx.fillText(skip?"×":"✓",x*w,y*h);
    }
    ctx.restore();
    this.ui.result.textContent=!this.raw?this.t("noModel"):
      this.t("counted")+" "+(this.raw.length-skipped.length)+" · "+this.t("ignored")+" "+skipped.length+
      (skipped.length?" ("+skipped.join(", ")+")":"");
  }
}
