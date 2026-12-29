// Room alignment controls and one directional crossing line per camera channel.
const COPY = {
  perspective: ["Kameraperspektive", "Camera perspective"],
  monitor: ["Perspektive lokal prüfen", "Check perspective locally"],
  matching: ["Passend", "Matching"],
  check_required: ["Prüfung nötig", "Check required"],
  unknown: ["Unbekannt", "Unknown"],
  inactive: ["Aus", "Off"],
  checkHelp: ["Die Prüfung verwendet vorhandene Bilder und speichert nur Bildmerkmale und Kamerawerte.",
              "The check uses existing images and stores only features and camera readings."],
  review: ["Bodenecken prüfen", "Review floor corners"],
  warn: ["Der Bildausschnitt hat sich geändert. Kontrolliere die Bodenecken, bevor du die Positionen verwendest.",
         "The camera view changed. Check the floor corners before using the positions."],
  reference: ["Dieses Bild als neue Referenz verwenden", "Use this image as the new reference"],
  ready: ["Das aktuelle Bild wird beim Speichern zur Referenz.", "Saving will use the current image as the reference."],
  waiting: ["Lade ein Kamerabild und kontrolliere die Bodenecken.", "Load a camera image and check the floor corners."],
  weak: ["Zu wenige feste Bildmerkmale. Lade bei besserem Licht ein neues Bild.",
         "Too few stable features. Load another image in better light."],
  keep: ["Die bisherige Referenz gilt weiter.", "The existing reference is still in use."],
  calibration_conflict: ["Die Einmessung wurde inzwischen geändert. Öffne das Panel erneut.",
                         "The calibration changed elsewhere. Reopen this panel."],
  reference_needed: ["Lade ein Bild, prüfe die Bodenecken und wähle es als neue Referenz.",
                     "Load an image, check the corners and select it as the new reference."],
  reference_expired: ["Referenz abgelaufen. Lade ein aktuelles Bild.", "Reference expired. Load a fresh image."],
  confirm_calibration: ["Gespeicherte Einmessung für diese Kamera ersetzen?", "Replace this camera’s saved calibration?"],
  line: ["Virtuelle Linie", "Virtual line"],
  enable: ["Überquerungen melden", "Report crossings"],
  load: ["Kamerabild laden", "Load camera image"],
  loading: ["Bild wird geladen …", "Loading image…"],
  draw: ["Tippe auf zwei Endpunkte im Bild. Die Pfeile zeigen die Richtungen zwischen A und B.",
         "Tap two endpoints in the image. Arrows show the directions between A and B."],
  move: ["Wähle einen Endpunkt und tippe auf seine neue Position. Die untere Rahmenmitte entscheidet über die Seite.",
         "Choose an endpoint and tap its new position. The bottom centre of the detection box determines its side."],
  title: ["Linienname", "Line name"],
  defaultName: ["Eingang", "Entrance"],
  side_a: ["Seite A", "Side A"],
  side_b: ["Seite B", "Side B"],
  start: ["Punkt 1", "Point 1"],
  end: ["Punkt 2", "Point 2"],
  reverse: ["Seiten tauschen", "Swap sides"],
  edit: ["Endpunkte in Prozent", "Endpoints in percent"],
  mark: ["Punkt setzen", "Set point"],
  classes: ["Objektklassen", "Object classes"],
  timing: ["Bildabstand", "Image interval"],
  gap: ["Höchstens zulässige Bildlücke (s)", "Maximum gap between frames (s)"],
  target: ["Ziel", "Target"],
  actual: ["Zuletzt gemessen", "Last measured"],
  off: ["Automatische Bildprüfung aus. Stelle das Prüfintervall unter Erkennung ein, um Überquerungen automatisch zu melden.",
        "Automatic scans are off. Set the interval under Detection to report crossings automatically."],
  gapWarning: ["Der Bildabstand überschreitet das Zeitlimit. Die Zuordnung beginnt dann neu.",
               "The image interval exceeds the time limit. Tracking restarts after such gaps."],
  slow: ["Kurze Durchgänge können zwischen zwei Bildern liegen. Prüfe das Intervall unter Erkennung und die Auswertungszeit.",
         "Brief crossings can fall between images. Review the interval under Detection and the processing time."],
  description: ["Verwendet die lokale Bildprüfung. Erfasst nur Überquerungen zwischen den beiden Endpunkten.",
                "Uses local scans. Only crossings between the endpoints count."],
  invalid_points: ["Setze zwei Punkte mit mindestens 5 % Abstand.", "Place two points at least 5% apart."],
  invalid_label: ["Gib der Linie einen Namen und benenne beide Seiten unterschiedlich.",
                  "Name the line and give each side a different name."],
  invalid_classes: ["Wähle mindestens eine Objektklasse.", "Choose at least one object class."],
  invalid_gap: ["Wähle eine ganze Zahl zwischen 1 und 60 Sekunden.", "Choose a whole number between 1 and 60 seconds."],
  line_conflict: ["Linie wurde inzwischen geändert. Öffne das Panel erneut.", "The line changed elsewhere. Reopen the panel."],
  save: ["Linie speichern", "Save line"],
  cancel: ["Verwerfen", "Discard"],
  delete: ["Linie löschen", "Delete line"],
  confirmDelete: ["Gespeicherte Linie und Entwurf für diesen Kanal löschen?", "Delete the saved line and draft for this channel?"],
  saved: ["Linie gespeichert.", "Line saved."],
  removed: ["Linie gelöscht.", "Line deleted."],
  pending: ["Ungespeicherte Änderungen", "Unsaved changes"],
  failed: ["Anfrage fehlgeschlagen. Bitte erneut versuchen.", "Request failed. Please try again."]
};

const markup = `
<style>
  .spatial .row {gap:10px 14px;margin-block:10px}
  .spatial .row>label {flex:1 1 152px}
  .spatial .row>label:has([type=checkbox]) {flex:1 1 auto}
  .spatial .statusValue {margin-inline-start:auto;border-radius:8px;padding:5px 10px;background:var(--wash);font-weight:600}
  .spatial .statusValue[data-state=check_required],.spatial .warning {color:var(--danger);font-weight:600}
  .spatial [role=status]:empty,.spatial p:empty {display:none}
  .spatial .editor {display:grid;grid-template-columns:minmax(0,1.6fr) minmax(265px,1fr);gap:10px 24px;align-items:start}
  .spatial .editor>div {min-width:0}
  .spatial .pair {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  .spatial summary {display:flex;align-items:center;gap:8px;min-height:44px;font-weight:600}
  .spatial .inner {border-top:1px solid var(--line);margin-block:10px}
  .spatial .inner summary::before {content:"";width:8px;height:8px;flex:none;border-inline-end:2px solid currentColor;
    border-bottom:2px solid currentColor;transform:rotate(-45deg);margin:0 6px}
  .spatial .inner[open] summary::before {transform:rotate(45deg)}
  .spatial canvas {width:100%;height:auto;display:block;border-radius:9px;cursor:crosshair;touch-action:manipulation}
  .spatial .side {display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-weight:600}
  .spatial .side span {border-radius:8px;padding:6px 12px;color:#092332;overflow-wrap:anywhere}
  .spatial .side span:first-child {background:#74e4d8}
  .spatial .side span:last-child {background:#ffcf69}
  .spatial .pointSelect {display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:10px 0}
  .spatial button[aria-pressed=true] {border-color:var(--accent);background:var(--wash)}
  .spatial .classGrid {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));
    max-height:220px;overflow:auto;gap:4px 12px;padding:6px;background:var(--wash);border-radius:8px}
  .spatial .classGrid input {flex:none}
  .spatial .actions {border-top:1px solid var(--line);padding-top:12px}
  .spatial .remove {color:var(--danger);margin-inline-start:auto}
  .spatial .timing {background:var(--wash);padding:10px 12px;border-radius:8px;margin-block:10px}
  .spatial .timing p {margin:4px 0;font-size:.9rem}
  @container(max-width:800px){.spatial .editor{grid-template-columns:minmax(0,1fr)}}
  @container(max-width:500px){
    .spatial .pointSelect button,.spatial .actions button {flex:1 1 auto}
    .spatial .row {gap:8px}
    .spatial .statusValue{margin-inline-start:0}
  }
</style>
<details class="wide roomCard spatial" data-space="card" hidden>
  <summary><span data-copy-space="line"></span><span data-space-help="crossingLine"></span></summary>
  <div class="editor" data-space="editor">
    <div>
      <div class="row">
        <button data-space="load" data-copy-space="load"></button>
        <div class="side" data-space="sides"><span></span>↔<span></span></div>
      </div>
      <canvas data-space="canvas" role="img" hidden></canvas>
      <p data-space="instruction"></p>
      <div class="pointSelect">
        <button data-space="start" data-copy-space="start"></button>
        <button data-space="end" data-copy-space="end"></button>
        <button data-space="reverse" data-copy-space="reverse"></button>
        <span data-space-help="crossingPoints"></span>
      </div>
      <details class="inner">
        <summary data-copy-space="edit"></summary>
        <div class="pair">
          <label>X (%)<input type="number" step="any" min="0" max="100" required data-space="x"></label>
          <label>Y (%)<input type="number" step="any" min="0" max="100" required data-space="y"></label>
        </div>
        <button data-space="mark" data-copy-space="mark"></button>
      </details>
      <small data-copy-space="description"></small>
    </div>
    <div>
      <label><input data-space="enabled" type="checkbox"><span data-copy-space="enable"></span></label>
      <label><span data-copy-space="title"></span><input data-space="name" maxlength="48"></label>
      <div class="pair">
        <label><span data-copy-space="side_a"></span><input data-space="side_a" maxlength="48"></label>
        <label><span data-copy-space="side_b"></span><input data-space="side_b" maxlength="48"></label>
      </div>
      <details class="inner">
        <summary><span data-copy-space="classes"></span><span data-space="count"></span><span data-space-help="crossingClasses"></span></summary>
        <div class="classGrid" data-space="classes"></div>
      </details>
      <div class="timing">
        <strong data-copy-space="timing"></strong>
        <p data-space="interval"></p>
        <p data-space="warning"></p>
      </div>
      <div class="row">
        <label><span data-copy-space="gap"></span><input type="number" min="1" max="60" step="1" required data-space="max_gap"></label>
        <span data-space-help="crossingGap"></span>
      </div>
    </div>
  </div>
  <p data-space="feedback" role="status"></p>
  <div class="row actions">
    <button class="primary" data-space="save" data-copy-space="save"></button>
    <button data-space="cancel" data-copy-space="cancel"></button>
    <button class="remove" data-space="delete" data-copy-space="delete"></button>
  </div>
</details>`;

const perspective = `
<section class="wide spatial" data-space="viewCard">
  <div class="row">
    <h3 data-copy-space="perspective"></h3>
    <span data-space-help="viewCheck"></span>
    <span class="statusValue" data-space="state" role="status"></span>
  </div>
  <div data-space="alert" hidden>
    <p class="warning" data-copy-space="warn"></p>
    <button data-space="review" data-copy-space="review"></button>
  </div>
  <label><input type="checkbox" data-space="monitor"><span data-copy-space="monitor"></span></label>
  <div data-space="referenceControls" hidden>
    <small data-copy-space="checkHelp"></small>
    <label data-space="replaceChoice"><input type="checkbox" data-space="replace"><span data-copy-space="reference"></span></label>
    <p data-space="referenceNote" role="status"></p>
  </div>
</section>`;

function arrow(ctx, x, y, dx, dy, size, colour, letter) {
  const endX=x+dx*size*2.35, endY=y+dy*size*2.35;
  ctx.strokeStyle=colour;
  ctx.fillStyle=colour;
  ctx.lineWidth=size*.18;
  ctx.beginPath();
  ctx.moveTo(x,y);
  ctx.lineTo(endX,endY);
  ctx.lineTo(endX-size*(dx*.6+dy*.42),endY-size*(dy*.6-dx*.42));
  ctx.moveTo(endX,endY);
  ctx.lineTo(endX-size*(dx*.6-dy*.42),endY-size*(dy*.6+dx*.42));
  ctx.stroke();
  const tx=Math.max(size,Math.min(ctx.canvas.width-size,x+dx*size*3.4));
  const ty=Math.max(size,Math.min(ctx.canvas.height-size,y+dy*size*3.4));
  ctx.beginPath();
  ctx.arc(tx,ty,size*.8,0,Math.PI*2);
  ctx.fill();
  ctx.fillStyle="#092332";
  ctx.fillText(letter,tx,ty);
}

export function paintLine(canvas,image,points,selected) {
  const w=canvas.width=image.naturalWidth;
  const h=canvas.height=image.naturalHeight;
  const ctx=canvas.getContext("2d");
  ctx.drawImage(image,0,0);
  const size=Math.max(14,w/34);
  ctx.font="bold "+size+"px system-ui";
  ctx.textAlign="center";
  ctx.textBaseline="middle";
  const [a,b]=points;
  if(a && b){
    const x=a[0]*w,y=a[1]*h;
    const dx=b[0]*w-x,dy=b[1]*h-y;
    const length=Math.hypot(dx,dy);
    if(length>0){
      const cx=x+dx/2,cy=y+dy/2;
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(x+dx,y+dy);
      ctx.strokeStyle="#102536";
      ctx.lineWidth=size*.35;
      ctx.stroke();
      ctx.strokeStyle="#ffffff";
      ctx.lineWidth=size*.16;
      ctx.stroke();
      ctx.shadowColor="#102536";
      ctx.shadowBlur=size*.22;
      arrow(ctx,cx,cy,dy/length,-dx/length,size,"#74e4d8","A");
      arrow(ctx,cx,cy,-dy/length,dx/length,size,"#ffcf69","B");
      ctx.shadowBlur=0;
    }
  }
  points.forEach((point,i)=>{
    if(!point)return;
    const x=point[0]*w,y=point[1]*h;
    ctx.beginPath();
    ctx.arc(x,y,size*.84,0,Math.PI*2);
    ctx.strokeStyle="#102536";
    ctx.lineWidth=size*.15;
    ctx.fillStyle=i===selected?"#a2dbff":"#fff";
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle="#102536";
    ctx.fillText(String(i+1),x,y);
  });
}

export class SpatialTools {
  constructor(panel) {
    this.panel=panel;
    this.t=key=>COPY[key]?.[panel.language==="de"?0:1] ?? key;
    panel.el("visionPanel").insertAdjacentHTML("beforebegin",markup);
    panel.el("calibration").querySelector("section").insertAdjacentHTML("afterend",perspective);
    const root=panel.shadowRoot;
    const u=this.ui=Object.fromEntries([...root.querySelectorAll("[data-space]")].map(el=>[el.dataset.space,el]));
    u.card.querySelector("summary").prepend(panel.icon("detectionTab"));
    for(const slot of root.querySelectorAll("[data-space-help]")){
      slot.replaceWith(panel.helpButton(slot.dataset.spaceHelp));
    }
    u.card.ontoggle=()=>this.sync();
    u.monitor.onchange=u.replace.onchange=()=>{
      this.renderView();
      panel.dirty();
    };
    u.review.onclick=()=>{
      const card=panel.el("load").closest("details");
      card.open=true;
      card.scrollIntoView({block:"start"});
      panel.el("load").focus({preventScroll:true});
    };
    u.load.onclick=()=>this.loadImage();
    u.canvas.onclick=e=>{
      const rect=u.canvas.getBoundingClientRect();
      if(rect.width && rect.height)this.place((e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height);
    };
    u.start.onclick=()=>this.select(0);
    u.end.onclick=()=>this.select(1);
    u.mark.onclick=()=>{
      if(u.x.reportValidity() && u.y.reportValidity())this.place(+u.x.value/100,+u.y.value/100);
    };
    u.reverse.onclick=()=>{
      this.draft.points.reverse();
      this.select(0);
      this.changed();
    };
    for(const key of ["name","side_a","side_b","max_gap","enabled"]){
      u[key].oninput=()=>{
        if(key==="enabled")this.draft.enabled=u.enabled.checked;
        else if(key==="max_gap")this.draft.max_gap=Number(u.max_gap.value);
        else this.draft[key]=u[key].value;
        this.changed();
      };
    }
    u.classes.onchange=()=>{
      this.draft.classes=[...u.classes.querySelectorAll(":checked")].map(box=>Number(box.value));
      this.changed();
    };
    u.save.onclick=()=>this.save(false);
    u.delete.onclick=()=>{if(confirm(this.t("confirmDelete")))this.save(true);};
    u.cancel.onclick=()=>{
      if(!this.dirty || confirm(panel.t("discardConfirm")))this.restore();
    };
    this.localize();
  }

  get dirty(){
    return !!this.draft && JSON.stringify(this.draft)!==this.initial;
  }

  localize(){
    for(const el of this.panel.shadowRoot.querySelectorAll("[data-copy-space]")){
      el.textContent=this.t(el.dataset.copySpace);
    }
    if(this.draft){
      this.categories();
      this.render();
      this.renderView();
    }
  }

  restore(){
    const saved=this.panel.camera.crossing?.line;
    this.draft=structuredClone(saved || {
      enabled:false, name:this.t("defaultName"), side_a:"A", side_b:"B", classes:[0],
      points:[null,null], max_gap:30
    });
    this.initial=JSON.stringify(this.draft);
    this.message=null;
    this.ui.enabled.checked=this.draft.enabled;
    for(const key of ["name","side_a","side_b","max_gap"])this.ui[key].value=this.draft[key];
    this.categories();
    this.select(0);
    this.render();
  }

  categories(){
    const lang=this.panel.language==="de"?0:1;
    this.ui.classes.replaceChildren(...this.panel.objectNames.map((names,id)=>{
      const label=document.createElement("label");
      const box=document.createElement("input");
      box.type="checkbox";
      box.value=id;
      box.checked=this.draft.classes.includes(id);
      label.append(box,names[lang]);
      return label;
    }));
  }

  select(index){
    this.selected=index;
    const u=this.ui;
    const [x,y]=this.draft.points[index] || [index ? .75 : .25,.5];
    u.x.value=Number((100*x).toFixed(4));
    u.y.value=Number((100*y).toFixed(4));
    u.start.setAttribute("aria-pressed",String(index===0));
    u.end.setAttribute("aria-pressed",String(index===1));
    this.draw();
  }

  place(x,y){
    if(![x,y].every(n=>Number.isFinite(n) && n>=0 && n<=1))return;
    this.draft.points[this.selected]=[x,y].map(n=>Number(n.toFixed(6)));
    this.select(1-this.selected);
    this.changed();
  }

  changed(){
    this.message=null;
    this.render();
  }

  draw(){
    const u=this.ui;
    u.canvas.hidden=!this.image;
    if(this.image)paintLine(u.canvas,this.image,this.draft.points,this.selected);
    u.canvas.setAttribute("aria-label",this.draft.name+" · A "+this.draft.side_a+" · B "+this.draft.side_b);
  }

  render(){
    const u=this.ui, line=this.draft;
    const complete=line.points.every(Boolean);
    u.instruction.textContent=this.t(complete?"move":"draw");
    u.sides.firstElementChild.textContent="A · "+line.side_a;
    u.sides.lastElementChild.textContent="B · "+line.side_b;
    u.count.textContent="("+line.classes.length+")";
    u.reverse.disabled=!complete;
    u.feedback.textContent=this.message?this.t(this.message):this.dirty?this.t("pending"):"";
    u.editor.inert=!!this.saving;
    u.save.disabled=u.cancel.disabled=!!this.saving || !this.dirty;
    u.delete.hidden=!this.panel.camera.crossing?.line;
    u.delete.disabled=!!this.saving;
    this.draw();
    this.renderInterval();
  }

  renderInterval(){
    const u=this.ui;
    const {effective_interval:target,last_interval:last}=this.panel.camera;
    u.interval.textContent=this.t("target")+" "+(target ?? 0)+" s";
    if(Number.isFinite(last))u.interval.textContent+=" · "+this.t("actual")+" "+this.panel.format(last)+" s";
    const gap=Math.max(target||0,last||0);
    let status=null;
    if(!target)status="off";
    else if(gap>this.draft.max_gap)status="gapWarning";
    else if(gap>3)status="slow";
    u.warning.textContent=status?this.t(status):"";
    u.warning.classList.toggle("warning",status==="gapWarning");
  }

  async loadImage(){
    const request=this.loading={};
    const u=this.ui;
    u.load.disabled=true;
    u.feedback.textContent=this.t("loading");
    try{
      const data=await this.panel.api("picture");
      const img=new Image();
      img.src="data:image/jpeg;base64,"+data;
      await img.decode();
      if(request!==this.loading)return;
      this.image=img;
      this.message=null;
    }catch{
      if(request===this.loading)this.message="failed";
    }finally{
      if(request===this.loading){
        this.loading=null;
        u.load.disabled=false;
        this.render();
      }
    }
  }

  async save(remove){
    if(this.saving)return;
    const camera=this.panel.camera;
    const line=remove?null:this.draft;
    if(line && !line.points.every(Boolean)){
      this.message="invalid_points";
      this.render();
      return;
    }
    this.saving=true;
    this.render();
    try{
      camera.crossing=await this.panel.api("save_line",{revision:camera.crossing?.revision || "",line});
      this.restore();
      this.message=remove?"removed":"saved";
    }catch(error){
      this.message=COPY[error.code]?error.code:"failed";
    }finally{
      this.saving=false;
      this.render();
    }
  }

  sync(){
    const camera=this.panel.camera;
    if(!camera)return;
    const u=this.ui;
    if(this.camera!==camera){
      this.camera=camera;
      this.close();
      this.restore();
      this.resetView();
    }
    const active=this.panel.isConnected && !document.hidden && !this.panel.generalOpen;
    u.card.hidden=this.panel.generalOpen || this.panel.currentView!=="detection";
    const lineOpen=!u.card.hidden && u.card.open;
    if(!lineOpen || !active)this.releaseImage();
    const watch=active && (lineOpen || this.panel.currentView==="room");
    if(watch===this.watching)return;
    this.watching=watch;
    if(watch)this.poll();
    else this.stopPolling();
  }

  releaseImage(){
    this.loading=null;
    this.ui.load.disabled=false;
    if(this.image){
      this.image=null;
      this.ui.canvas.width=1;
      this.ui.canvas.hidden=true;
    }
  }

  stopPolling(){
    clearTimeout(this.timer);
    this.watching=false;
    this.request=null;
  }

  close(){
    this.stopPolling();
    this.releaseImage();
  }

  async poll(){
    const request=this.request={};
    const camera=this.panel.camera;
    try{
      const data=await this.panel.api("room_status");
      if(this.request!==request || this.panel.camera!==camera)return;
      camera.effective_interval=data.effective_interval;
      camera.last_interval=data.last_interval;
      if(data.perspective.revision===camera.perspective?.revision){
        camera.perspective=data.perspective;
        this.renderView();
      }
      this.renderInterval();
    }catch{
      if(this.request===request){
        this.ui.interval.textContent=this.t("unknown");
        this.ui.state.textContent=this.t("unknown");
      }
    }finally{
      if(this.request===request && this.watching)this.timer=setTimeout(()=>this.poll(),12000);
    }
  }

  resetView(){
    this.token=null;
    this.hasPhoto=false;
    this.ui.replace.checked=false;
    this.ui.monitor.checked=!!this.panel.camera.perspective?.enabled;
    this.renderView();
  }

  photo(data){
    this.token=data.reference_token;
    this.hasPhoto=true;
    this.ui.replace.checked=false;
    if(data.perspective?.revision===this.panel.camera.perspective?.revision && data.perspective){
      this.panel.camera.perspective=data.perspective;
    }
    this.renderView();
  }

  renderView(){
    const u=this.ui;
    const check=this.panel.camera.perspective;
    const state=check?.enabled?check.state:"inactive";
    u.state.dataset.state=state;
    u.state.textContent=this.t(state);
    u.alert.hidden=state!=="check_required";
    u.referenceControls.hidden=!u.monitor.checked;
    u.replaceChoice.hidden=!check?.enabled || !this.token;
    let hint=check?.enabled && !u.replace.checked?"keep":"ready";
    if(!this.token && !check?.enabled)hint=this.hasPhoto?"weak":"waiting";
    if(this.hasPhoto && !this.token)hint="weak";
    u.referenceNote.textContent=this.t(hint);
  }

  roomOptions(){
    const check=this.panel.camera.perspective;
    const options={check_view:this.ui.monitor.checked, room_revision:check?.revision};
    if(options.check_view && (!check?.enabled || this.ui.replace.checked) && this.token){
      options.reference_token=this.token;
    }
    return options;
  }
}
