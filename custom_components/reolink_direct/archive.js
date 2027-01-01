// The wall owns its buffers. Files selected in the browser never enter a WS request.
const words={
  correction:["Zeitkorrektur (ms)","Time correction (ms)"],estimate:["Geschätzt","Estimated"],
  measured:["Quellzeit","Source time"],aligned:["Synchron","Aligned"],drift:["Abweichung","Drift"],
  countDay:["Ereignisse des Tages z\u00e4hlen","Count events for the day"],
  cancelDay:["Z\u00e4hlung abbrechen","Cancel count"],
  silent:["Keine Tonspur","No audio track"],
  audio:["Tonspur","Audio track"],off:["Aus","Off"],skip:["Lücken überspringen","Skip gaps"],
  quiet:["Gruppieren bis zur Pause","Group until quiet"],analysisIndex:["Ereignisarchiv","Event archive"],
  object:["Objekt","Object"],day:["Tag","Day"],hour:["Stunde","Hour"],zoom:["Ausschnitt","Zoom"],
  density:["Treffer je Zeitabschnitt","Events per interval"],dayHint:["Bis zu 25 Abfragen je Kamera. Jeder Abruf kann Akkukameras wecken.","Up to 25 requests per camera. Each request may wake battery cameras."],

  autoDelay:["Verzögerung automatisch anpassen","Adjust delay automatically"],
  maxDelay:["Maximale Verzögerung","Maximum delay"],spread:["Bildversatz","Frame spread"],
  lag:["Abruf","Fetch"],age:["Bildalter","Frame age"],
  marker:["Ereignisse","Events"],all:["Alle","All"],people:["Person","Person"],vehicle:["Fahrzeug","Vehicle"],
  animal:["Tier","Animal"],motion:["Bewegung","Motion"],index:["SD-Index","SD index"],camera:["Kamera","Camera"],
  analysis:["Lokale Analyse","Local analysis"],lead:["Vorlauf","Pre-roll"],
  file_flags:["Dateimarkierung · Dateibeginn","Recording flag · file start"],
  recorder:["HA-Verlauf","HA history"],mixed:["Dateimarkierungen und HA-Verlauf","File flags and HA history"],
  historyFailed:["Verlauf nicht erreichbar","History unavailable"],
  unsupported:["Kein SD-Detailindex","No detailed SD index"],
  timeout:["Index-Zeitlimit · Dateimarkierungen","Index timed out · file flags"],
  failed:["Indexfehler · Dateimarkierungen","Index failed · file flags"],
  partial:["Detailindex nicht verfügbar","Detailed index unavailable"],noEvents:["Keine passenden Ereignisse","No matching events"],
  gap:["Aufnahmelücke","Recording gap"],
  noData:["Keine Ereignisdaten","No event data"],
  tracksHint:["Fläche = Aufnahme · Schraffur = Aufnahmelücke · Strich = Ereignis. Tippe auf die Spur für den zeitlich nächsten Treffer. Die Liste zeigt auch zeitgleiche Treffer.",
    "Solid = recording · stripes = recording gap · tick = event. Tap a track for the nearest event. The list also shows simultaneous events."],
  firstEvent:["Erste Zeitmarke öffnen","Open first marker"],
  live:["Live-Bilder","Live snapshots"],archive:["Aufnahmen","Recordings"],
  source:["Quelle","Source"],start:["Starten","Start"],stop:["Stoppen","Stop"],
  cameras:["Kameras","Cameras"],
  time:["Ab Zeitpunkt · Ortszeit des Browsers","From · browser local time"],
  interval:["Bildintervall","Capture interval"],delay:["Live-Verzögerung","Live delay"],
  buffer:["Videopuffer","Video buffer"],quality:["Qualität","Quality"],
  sub:["Flüssig","Fluent"],main:["Klar","Clear"],speed:["Tempo","Speed"],
  search:["1 Stunde suchen","Search 1 hour"],play:["Abspielen","Play"],pause:["Pause","Pause"],
  next:["Nächster Abschnitt","Next section"],empty:["Keine Aufnahme im Zeitfenster","No recording in range"],
  waiting:["Warte auf Bild …","Waiting for frame …"],busy:["Lädt …","Loading …"],
  problem:["Kamera nicht erreichbar oder Funktion fehlt","Camera unreachable or feature unsupported"],
  large:["Clip zu groß · Puffer oder Qualität reduzieren","Clip too large · reduce buffer or quality"],
  codec:["Video nicht abspielbar · Codec oder Qualität prüfen","Cannot play video · check codec or quality"],
  battery:["Akku","Battery"],pick:["Mindestens eine Kamera auswählen","Select at least one camera"],
  liveHint:["Quellzeit, falls vorhanden, sonst Sch\u00e4tzung aus Empfang und halber Abrufdauer. Positive Korrektur verz\u00f6gert die Kamera. H\u00e4ufige Abrufe wecken Akkukameras.",
    "Source time when available, otherwise estimated from receipt and half the fetch duration. Positive correction delays a camera. Frequent requests wake battery cameras."],
  archiveHint:["Originalaufnahmen von SD-Karte und Cloud sind unmaskiert. Wähle eine Aufnahme für alle Kameras. Dateimarkierungen gelten für den gesamten Clip, die Uhrzeit zeigt seinen Beginn.",
    "Original SD and cloud recordings are unmasked. Select a recording for all cameras. File flags apply to the whole clip. Their time is the file start."],
  cloud:["Reolink Cloud öffnen ↗","Open Reolink Cloud ↗"],
  file:["Cloud-Clip auswählen","Select cloud clip"],remove:["Datei entfernen","Remove file"],
  origin:["Clipbeginn","Clip start"],local:["Kamera","Camera"],
  privacy:["Cloud-Video bei Reolink herunterladen, hier der Kamera zuordnen und Startzeit prüfen. Die Datei bleibt im Browser und ersetzt für diese Kachel die Kameraaufnahme.",
    "Download a recording from Reolink, assign it to a camera here and check its start time. The file stays in this browser and replaces this tile’s camera recording."],
  ready:["Bereit","Ready"],seek:["Gemeinsame Zeitachse","Shared timeline"],
  expired:["Bild fehlt","Missing frame"],late:["Zu spät","Late"],noTime:["Zeitpunkt prüfen","Check time"],
  retry:["Erneut laden","Reload"],window:["Zeitfenster","Time window"],
  clipped:["Erste 500 Treffer","First 500 results"],liveEdge:["Zum aktuellen Pufferende","Jump to buffer end"],
  stale:["Letztes Bild","Last frame"],speedHint:["bis zu 60 s Bildpuffer im Browser","up to 60 s of snapshots in the browser"],
};

export function localInput(ms){
  const date=new Date(ms);
  return new Date(ms-date.getTimezoneOffset()*60000).toISOString().slice(0,19);
}
export function delayFor(rows,period,limit){
  const slowest=Math.max(0,...rows.map(row=>Math.max(0,...row.samples.slice(-5))));
  return Math.min(limit,Math.ceil((slowest+period+.15)*10)/10);
}
export function findFrame(frames,time,age){
  const frame=frames.findLast(f=>f.time<=time);
  return frame && time-frame.time<=age ? frame : null;
}
export function segment(files,at,end){
  const file=files.find(([left,right])=>left<end && right>at);
  return file && [Math.max(file[0],at),Math.min(file[1],end)];
}
export function fileTime(name){
  const match=name.match(/(20\d\d)[_-]?(\d\d)[_-]?(\d\d)[_ T-]?(\d\d)[.-]?(\d\d)[.-]?(\d\d)/);
  if(!match)return "";
  const [,y,m,d,h,i,s]=match;
  const stamp=y+"-"+m+"-"+d+"T"+h+":"+i+":"+s;
  return Number.isFinite(Date.parse(stamp))&&localInput(Date.parse(stamp))===stamp?stamp:"";
}

export class ArchiveWall{
  constructor(panel,root){
    this.panel=panel;
    this.root=root;
    this.rows=[];
    this.generation=0;
    this.mount();
    this.localize();
  }
  t(key){return words[key][this.panel.language==="de"?0:1]}
  clock(ms){return new Date(ms).toLocaleTimeString(this.panel.language,{hour12:false})}
  seconds(value){
    const text=value.toFixed(1);
    return (this.panel.language==="de"?text.replace(".",","):text)+" s";
  }
  mount(){
    this.root.innerHTML=`
      <style>
        #archiveBody{container-type:inline-size;margin-block:0 12px;min-width:0}
        #archiveBody *{box-sizing:border-box;min-width:0}
        #archiveBody label{display:flex;align-items:center;gap:8px;max-width:100%;overflow-wrap:break-word}
        #archiveBody .arcFields{display:flex;flex-wrap:wrap;align-items:end;gap:12px;margin-block:12px}
        #archiveBody>.arcFields:first-of-type{margin-top:0}
        #archiveBody .arcFields label{flex:1 1 9rem;display:grid;grid-template-columns:minmax(0,1fr);
          gap:5px;font-size:.875rem;line-height:1.4;color:var(--muted)}
        #archiveBody .arcFields .arcWide{flex-basis:17rem}
        #archiveBody .arcFields :is(input,select){width:100%;font-size:1rem;margin:0}
        #archiveBody .arcActions{display:flex;flex-wrap:wrap;gap:8px;flex:1 1 16rem}
        #archiveBody #start{flex:1 1 auto}
        #archiveBody button{overflow-wrap:break-word;white-space:normal}
        #archiveBody :is(select,input,button,a){min-height:44px;min-width:0;max-width:100%}
        #archiveBody input[type=checkbox]{width:19px;min-height:19px;flex-shrink:0;accent-color:var(--accent)}
        #archiveBody #archiveHint{display:block;margin-block:8px}
        #archiveBody label[data-live]:has(#adaptive){min-height:44px;cursor:pointer}
        #archiveBody summary{min-height:44px;line-height:1.5;padding-block:10px}
        #archiveBody #cameraCount{margin-inline-start:8px;color:var(--muted);font-variant-numeric:tabular-nums}
        #archiveBody .sources{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr));
          gap:8px;margin-block:4px 16px}
        #archiveBody .sources label{display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px;
          min-height:46px;padding:8px 12px;background:var(--surface);border:1px solid var(--line);
          border-radius:10px;line-height:1.35;cursor:pointer}
        #archiveBody .sources label:has(:checked){background:var(--wash)}
        #archiveBody .sources span{overflow-wrap:anywhere}
        #archiveBody #imports .arcFields{padding-bottom:12px;border-bottom:1px solid var(--line)}
        #archiveBody #marks{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,20rem),1fr));
          gap:8px;max-height:220px;overflow:auto;padding:4px}
        #archiveBody #marks img{width:64px;height:36px;margin-inline-end:8px;float:inline-start}
        #archiveBody #marks button{text-align:start;overflow-wrap:anywhere}
        #archiveBody #timeline{margin-block:8px 16px}
        #archiveBody .arcScale{display:flex;justify-content:space-between;font-variant-numeric:tabular-nums;margin-block:8px}
        #archiveBody #tracks{max-height:22rem;overflow:auto;padding:4px}
        #archiveBody .arcTrack{overflow-wrap:anywhere;margin-top:8px}
        #archiveBody .arcTrack small{color:var(--muted)}
        #archiveBody .arcStrip{display:block;position:relative;width:100%;height:44px;padding:0;
          background:transparent;border:0;border-radius:4px;overflow:hidden}
        #archiveBody .arcStrip:disabled{opacity:1;cursor:default}
        #archiveBody .arcStrip span{position:absolute;pointer-events:none}
        #archiveBody .arcRanges{inset:10px 0;background:repeating-linear-gradient(135deg,transparent 0 4px,var(--line) 4px 7px)}
        #archiveBody .arcRanges.arcUnknown{background:var(--line)}
        #archiveBody .arcRanges span{inset-block:0;background:var(--accent)}
        #archiveBody .arcTick{top:5px;bottom:5px;width:3px;z-index:1;transform:translateX(-1px);
          background:#ffcb54;box-shadow:0 0 0 1px #352a0a;border-radius:2px}
        #archiveBody .arcStrip::after{content:"";position:absolute;top:0;bottom:0;left:var(--arc-position);
          width:2px;background:var(--primary-text-color,#202631);box-shadow:0 0 0 1px var(--surface)}
        #archiveBody #density{display:flex;gap:2px;height:44px;align-items:end}
        #archiveBody #density span{flex:1;background:var(--accent);border-radius:2px}
        #archiveBody #hours{display:grid;grid-template-columns:repeat(auto-fit,minmax(5rem,1fr));gap:8px}
        #archiveBody #hours [aria-current=true]{outline:2px solid var(--accent)}
        #archiveBody #offsets label{overflow-wrap:anywhere}
        #archiveBody .arcPlayback label{flex:0 1 7rem}
        #archiveBody :is(#note,#clock):empty{display:none}
        #archiveBody a{display:inline-flex;align-items:center;color:var(--accent)}
        @container (max-width:37rem){
          #archiveBody .arcFields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
          #archiveBody :is(.arcWide,.arcActions,.arcMode,#advance,#note,#clock),
          #archiveBody #imports button,#archiveBody .arcPlayback:has([data-record][hidden]) #play{grid-column:1/-1}
          #archiveBody .arcFilters{grid-template-columns:minmax(0,1fr)}
          #archiveBody .arcActions button{padding-inline:10px}
          #archiveBody .arcActions #stop{flex:1 1 auto}
          #archiveBody .arcActions #start{flex-grow:2}
          #archiveBody .sources label{font-size:1rem}
          #archiveBody input[type=datetime-local]{padding-inline:8px}
        }
        @container (max-width:16rem){
          #archiveBody .arcFields{grid-template-columns:minmax(0,1fr)}
          #archiveBody .arcActions{display:grid}
        }
        #archiveBody .gridWall{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,295px),1fr));gap:14px}
        #archiveBody article{background:var(--wash);border:1px solid var(--divider-color,#8885);border-radius:13px;overflow:hidden;min-width:0}
        #archiveBody :is(header,footer){display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;padding:10px;overflow-wrap:anywhere}
        #archiveBody :is(img,video){display:block;width:100%;aspect-ratio:16/9;object-fit:contain;background:#0c1824}
        #archiveBody article select{width:100%}
        #archiveBody output{font-variant-numeric:tabular-nums;font-weight:600}
        #archiveBody input[type=range]{width:100%;padding:0;margin:0;accent-color:var(--accent)}
        #archiveBody [hidden]{display:none!important}
        #archiveBody :focus-visible{outline:2px solid var(--accent);outline-offset:2px}
        #archiveBody .arcPrimary{background:var(--primary-color,#0376ad);color:var(--text-primary-color,#fff)}
      </style>
      <div class="arcFields">
        <label class="arcMode"><span data-arc="source"></span><select id="mode"><option value="live" data-arc="live"></option><option value="archive" data-arc="archive"></option></select></label>
        <label data-live><span data-arc="interval"></span><select id="interval"><option>2</option><option selected>5</option><option>10</option><option>30</option></select></label>
        <label data-live><span id="delayLabel"></span><select id="delay"><option>0</option><option selected>5</option><option>10</option><option>20</option><option>30</option></select></label>
        <label data-record class="arcWide"><span data-arc="time"></span><input type="datetime-local" step="1" id="startTime"></label>
        <label data-record><span data-arc="quality"></span><select id="quality"><option value="sub" data-arc="sub"></option><option value="main" data-arc="main"></option></select></label>
        <label data-record><span data-arc="buffer"></span><select id="buffer"><option>5</option><option selected>10</option><option>15</option></select></label>
        <div class="arcActions">
          <button type="button" class="arcPrimary" id="start"></button>
          <button type="button" id="stop" data-arc="stop"></button>
        </div>
      </div>
      <label data-live><input type="checkbox" id="adaptive"><span data-arc="autoDelay"></span></label>
      <details><summary data-arc="correction"></summary><div id="offsets" class="arcFields"></div></details>
      <details data-record><summary data-arc="day"></summary>
        <small data-arc="dayHint"></small>
        <div class="arcFields"><label><span data-arc="day"></span><input id="calendar" type="date"></label></div>
        <button type="button" id="countDay" data-arc="countDay"></button>
        <output id="dayStatus" role="status"></output>
        <div id="hours"></div>
      </details>
      <small id="archiveHint"></small>
      <details data-record><summary>Reolink Cloud</summary>
        <p data-arc="privacy"></p>
        <a href="https://cloud.reolink.com/user/cloud-library/" target="_blank" rel="noopener noreferrer" data-arc="cloud"></a>
        <div id="imports"></div>
      </details>
      <details open>
        <summary><span data-arc="cameras"></span><span id="cameraCount"></span></summary>
        <div class="sources"></div>
      </details>
      <div class="arcFields arcPlayback">
        <button type="button" id="play"></button>
        <label data-record><span data-arc="speed"></span><select id="rate"><option value=".25">0.25×</option><option value=".5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option><option value="8">8×</option></select></label>
        <label data-record><span data-arc="audio"></span><select id="audio"></select></label>
        <label data-record><input type="checkbox" id="skip"><span data-arc="skip"></span></label>
        <button type="button" id="advance"></button>
        <output id="clock"></output>
        <small id="note" role="status"></small>
      </div>
      <input id="seek" type="range" min="0" max="60" value="0" step="0.1" disabled>
      <details data-record id="eventTrack">
        <summary data-arc="marker"></summary>
        <div class="arcFields arcFilters">
          <label class="arcWide"><span data-arc="camera"></span><select id="eventCam"></select></label>
          <label><span data-arc="marker"></span><select id="eventKind"></select></label>
          <label class="arcWide"><span data-arc="source"></span><select id="eventSource"></select></label>
          <label><span data-arc="lead"></span><select id="lead"><option value="0">0 s</option><option value="2" selected>2 s</option><option value="4">4 s</option></select></label>
        </div>
        <div id="timeline" hidden>
          <div class="arcFields arcFilters">
            <label><span data-arc="zoom"></span><select id="zoom"><option value="3600">60 min</option><option value="900">15 min</option><option value="300">5 min</option><option value="60">1 min</option></select></label>
            <label><span data-arc="quiet"></span><select id="quiet"><option value="0" data-arc="off"></option><option value="5">5 s</option><option value="15">15 s</option><option value="60">60 s</option></select></label>
          </div>
          <small data-arc="density"></small><div id="density"></div>
          <label><span data-arc="seek"></span><input type="range" id="scrub" min="0" step="1"></label>
          <output id="preview"></output>
          <small data-arc="tracksHint"></small>
          <div class="arcScale"><span id="trackStart"></span><span id="trackEnd"></span></div>
          <div id="tracks"></div>
        </div>
        <small id="eventNote"></small>
        <div id="marks"></div>
      </details>
      <div class="gridWall" id="wallTiles" hidden></div>
      <p data-arc="speedHint"></p>`;
    const el=this.el=id=>this.root.querySelector("#"+id);
    el("startTime").value=localInput(Date.now()-3600000);
    for(const id of ["mode","quality","interval","delay","adaptive","buffer","startTime"]){
      el(id).onchange=()=>{this.stop();this.localize()};
    }
    for(const id of ["eventCam","eventKind","eventSource","lead"])el(id).onchange=()=>this.renderEvents();
    el("start").onclick=()=>this.start();
    el("stop").onclick=()=>this.stop();
    el("play").onclick=()=>this.toggle();
    el("advance").onclick=()=>this.live?this.follow():this.load(this.nextStart());
    el("seek").oninput=()=>{
      this.pause();
      this.position=this.left+Number(el("seek").value);
      this.paint();
    };
    for(const camera of this.panel.cameras)this.add(camera);
    el("quiet").onchange=()=>this.renderEvents();
    el("zoom").onchange=()=>{this.center=this.position;this.renderEvents()};
    el("calendar").onchange=()=>{this.cancelDay();this.calendar()};
    el("countDay").onclick=()=>this.counting?this.cancelDay():this.countDay();
    el("audio").onchange=()=>this.archiveReady && this.load(this.position);
    el("skip").onchange=()=>this.nextClip=null;
    el("scrub").oninput=()=>{
      this.pause();
      const at=this.viewStart+Number(el("scrub").value);
      const names=this.active.filter(row=>this.range(row,at,at+1)).map(row=>row.camera.name);
      el("preview").textContent=this.clock(at*1000)+" · "+(names.join(", ")||this.t("gap"));
    };
    el("scrub").onchange=()=>this.load(this.viewStart+Number(el("scrub").value));
  }
  add(camera){
    const row={camera,frames:[],files:[]};
    this.rows.push(row);
    const correction=document.createElement("label");
    correction.textContent=camera.name;
    row.offset=document.createElement("input");
    Object.assign(row.offset,{type:"number",min:"-30000",max:"30000",step:"10",value:"0"});
    row.offset.onchange=()=>{
      row.offset.value=String(Math.max(-30000,Math.min(30000,Number(row.offset.value))));
      if(this.archiveReady)this.load(this.position);
      else if(this.running && Number.isFinite(this.position))this.paint();
    };
    correction.append(row.offset);
    this.el("offsets").append(correction);
    const label=document.createElement("label");
    row.box=document.createElement("input");
    row.box.type="checkbox";
    row.box.checked=true;
    row.box.onchange=()=>{this.counts?.clear();this.stop();this.calendar()};
    row.name=document.createElement("span");
    label.append(row.box,row.name);
    this.root.querySelector(".sources").append(label);
    const group=document.createElement("div");
    group.className="arcFields";
    group.innerHTML=`<label class="arcWide"><strong></strong><input type="file" accept="video/mp4,video/webm"></label>
      <label class="arcWide"><span data-arc="origin"></span><input type="datetime-local" step="1"></label>
      <button type="button" data-arc="remove"></button>`;
    group.querySelector("strong").textContent=camera.name;
    [row.file,row.origin]=group.querySelectorAll("input");
    row.file.onchange=()=>{
      this.stop();
      const stamp=fileTime(row.file.files[0]?.name||"");
      row.origin.value=stamp || this.el("startTime").value;
      if(stamp && this.rows.every(r=>r===row || !r.file.files.length))this.el("startTime").value=stamp;
      row.box.checked=true;
      this.selectionCount();
      row.tile.hidden=false;
    };
    row.origin.onchange=()=>this.stop();
    group.querySelector("button").onclick=()=>{this.stop();row.file.value="";row.origin.value=""};
    this.el("imports").append(group);
    row.tile=document.createElement("article");
    row.tile.innerHTML=`<header><strong></strong><small></small></header><img hidden alt=""><video muted playsinline hidden></video>
      <footer><span></span><select hidden></select></footer>`;
    row.tile.querySelector("strong").textContent=camera.name;
    row.img=row.tile.querySelector("img");
    row.video=row.tile.querySelector("video");
    row.video.muted=true;
    row.info=row.tile.querySelector("small");
    row.status=row.tile.querySelector("footer span");
    row.list=row.tile.querySelector("select");
    row.list.setAttribute("aria-label",camera.name);
    row.list.onchange=()=>{if(row.list.value)this.load(+row.list.value)};
    this.root.querySelector(".gridWall").append(row.tile);
  }
  get live(){return this.el("mode").value==="live"}
  selectionCount(){
    const selected=this.rows.filter(row=>row.box.checked);
    this.el("cameraCount").textContent=selected.length+" / "+this.rows.length;
    const audio=this.el("audio"),key=audio.value;
    audio.replaceChildren(new Option(this.t("off"),""));
    for(const {camera} of selected)audio.add(new Option(camera.name,camera.key));
    if(selected.some(row=>row.camera.key===key))audio.value=key;
    const filter=this.el("eventCam"),old=filter.value;
    filter.replaceChildren(new Option(this.t("all"),""));
    for(const {camera} of selected)filter.add(new Option(camera.name,camera.key));
    if(selected.some(row=>row.camera.key===old))filter.value=old;
  }
  localize(){
    for(const row of this.rows)row.name.textContent=row.camera.name+(row.camera.battery_scan?" · "+this.t("battery"):"");
    this.selectionCount();
    this.calendar();
    for(const node of this.root.querySelectorAll("[data-arc]"))node.textContent=this.t(node.dataset.arc);
    for(const node of this.root.querySelectorAll("[data-record]"))node.hidden=this.live;
    for(const node of this.root.querySelectorAll("[data-live]"))node.hidden=!this.live;
    for(const id of ["interval","delay","buffer"]){
      for(const opt of this.el(id).options){
        if(!opt.hasAttribute("value"))opt.value=opt.textContent;
        opt.textContent=opt.value+" s";
      }
    }
    for(const [id,keys] of Object.entries({eventKind:["people","vehicle","animal","motion","object"],
      eventSource:["index","file_flags","recorder","camera","local","analysis"]})){
      const select=this.el(id), old=select.value;
      select.replaceChildren(new Option(this.t("all"),""));
      for(const key of keys)select.add(new Option(this.sourceName(key),key));
      select.value=old;
    }
    if(this.running && !this.live)this.renderEvents();
    if(this.counting)this.el("countDay").textContent=this.t("cancelDay");
    this.el("seek").setAttribute("aria-label",this.t("seek"));
    this.el("archiveHint").textContent=this.t(this.live?"liveHint":"archiveHint");
    this.el("delayLabel").textContent=this.t(this.el("adaptive").checked?"maxDelay":"delay");
    this.el("note").setAttribute("aria-live",this.live?"off":"polite");
    this.el("start").textContent=this.t(this.live?"start":"search");
    this.el("advance").textContent=this.t(this.live?"liveEdge":"next");
    this.buttons();
  }
  sourceName(key){
    return this.t(key==="local"?"analysis":key==="analysis"?"analysisIndex":key);
  }
  async openAt(epoch){
    if(!Number.isFinite(epoch) || epoch<1 || epoch>Date.now()/1000)return;
    this.el("mode").value="archive";
    this.el("startTime").value=localInput(Math.floor(epoch)*1000);
    this.el("zoom").value="3600";
    this.localize();
    await this.start();
  }
  cancelDay(){
    this.counting=null;
    this.el("countDay").textContent=this.t("countDay");
    this.el("dayStatus").textContent="";
  }
  async countDay(){
    const rows=this.rows.filter(row=>row.box.checked && !row.file.files.length);
    if(!rows.length){this.el("dayStatus").textContent=this.t("pick");return}
    const hours=[...this.el("hours").children].filter(button=>!button.disabled).map(button=>Number(button.value));
    const token=this.counting={};
    const stream=this.el("quality").value;
    this.counts??=new Map();
    this.el("countDay").textContent=this.t("cancelDay");
    for(const [index,ms] of hours.entries()){
      this.el("dayStatus").textContent=(index+1)+" / "+hours.length;
      let total=0;
      for(const row of rows){
        try{
          const data=await this.panel.api("archive",{key:row.camera.key,archive_start:ms/1000,archive_stream:stream,thumbnails:false});
          if(this.counting!==token)return;
          total+=new Set((data.events||[]).map(event=>JSON.stringify(event.slice(0,3)))).size;
        }catch{
          if(this.counting!==token)return;
          total=null;
          break;
        }
      }
      if(total===null)this.counts.delete(ms);
      else this.counts.set(ms,total);
      this.calendar();
    }
    this.cancelDay();
  }
  calendar(){
    const el=this.el,day=el("calendar");
    if(!day.value)day.value=el("startTime").value.slice(0,10);
    const midnight=new Date(day.value+"T00:00:00");
    if(!Number.isFinite(+midnight))return;
    const tomorrow=new Date(midnight);
    tomorrow.setDate(midnight.getDate()+1);
    el("hours").replaceChildren();
    for(let ms=+midnight;ms<+tomorrow;ms+=3600000){
      const button=document.createElement("button");
      button.type="button";
      button.value=String(ms);
      button.disabled=ms>=Date.now();
      button.textContent=new Date(ms).toLocaleTimeString(this.panel.language,{hour:"2-digit",minute:"2-digit",hourCycle:"h23"})+" · "+(this.counts?.get(ms)??"–");
      button.setAttribute("aria-current",String(this.archiveReady && this.from===ms/1000));
      button.onclick=()=>this.openAt(ms/1000);
      el("hours").append(button);
    }
  }
  renderEvents(){
    const el=this.el, marks=el("marks"),tracks=el("tracks");
    marks.replaceChildren();
    tracks.replaceChildren();
    el("timeline").hidden=!this.archiveReady;
    if(!this.archiveReady)return;
    const span=Number(el("zoom").value);
    this.viewStart=Math.max(this.from,Math.min(this.until-span,Math.floor((this.center??this.from)-span/2)));
    this.viewEnd=Math.min(this.until,this.viewStart+span);
    el("scrub").max=String(this.viewEnd-this.viewStart-1);
    el("scrub").value=String((this.position??this.from)-this.viewStart);
    el("preview").textContent="";
    el("trackStart").textContent=this.clock(this.viewStart*1000);
    el("trackEnd").textContent=this.clock(this.viewEnd*1000);
    const points=[];
    for(const row of this.active){
      if(el("eventCam").value && el("eventCam").value!==row.camera.key)continue;
      const matches=row.events.filter(([at,kind,source])=>at>=this.viewStart && at<this.viewEnd &&
        (!el("eventKind").value || el("eventKind").value===kind) &&
        (!el("eventSource").value || el("eventSource").value===source));
      this.renderTrack(row,matches);
      for(const [at,kind,source] of matches){
        points.push({at,kind,source,row});
      }
    }
    points.sort((a,b)=>a.at-b.at);
    const bins=Array(60).fill(0),groups=[],quiet=Number(el("quiet").value);
    for(const point of points){
      bins[Math.floor(Math.min(59,this.trackPercent(point.at)*.6))]++;
      const last=groups.at(-1);
      if(quiet && last && point.at-last.end<=quiet){
        last.end=point.at;
        last.items.push(point);
      }else groups.push({at:point.at,end:point.at,items:[point]});
    }
    const peak=Math.max(1,...bins);
    el("density").replaceChildren(...bins.map(count=>{
      const bar=document.createElement("span");
      bar.style.height=count?Math.max(8,100*count/peak)+"%":"0";
      bar.title=String(count);
      return bar;
    }));
    for(const {at,end,items} of groups){
      const button=document.createElement("button");
      button.type="button";
      const names=new Set(),kinds=new Set(),sources=new Set();
      let available=false;
      for(const point of items){
        names.add(point.row.camera.name);
        kinds.add(this.t(point.kind));
        sources.add(this.sourceName(point.source));
        available ||= !!segment(point.row.files,point.at,point.at+1);
      }
      button.textContent=[this.clock(at*1000)+(end>at?" – "+this.clock(end*1000):""),
        [...names].join(", "),[...kinds].join(", "),[...sources].join(", "),
        available?"":this.t(items[0].row.truncated?"clipped":"gap")].filter(Boolean).join(" · ");
      const preview=items.find(point=>point.source==="analysis" &&
        point.row.analysis?.some(event=>event.start===point.at && event.thumb));
      if(preview){
        const event=preview.row.analysis.find(item=>item.start===preview.at && item.thumb);
        const image=document.createElement("img");
        image.loading="lazy";
        image.alt=event.label||preview.row.camera.name;
        image.width=64;
        image.height=36;
        image.src="data:image/jpeg;base64,"+event.thumb;
        button.prepend(image);
      }
      button.onclick=()=>this.jumpTo(at);
      marks.append(button);
    }
    el("eventNote").textContent=points.length?String(groups.length):this.t("noEvents");
  }
  trackPercent(time){
    return Math.max(0,Math.min(100,(time-this.viewStart)*100/(this.viewEnd-this.viewStart)));
  }
  renderTrack(row,matches){
    const track=document.createElement("div");
    track.className="arcTrack";
    const label=document.createElement("strong"),status=document.createElement("small");
    label.textContent=row.camera.name;
    const details=[];
    if(row.archiveError)details.push(this.t(row.archiveError));
    else{
      if(!row.hasEventData)details.push(this.t("noData"));
      if(row.truncated)details.push(this.t("clipped"));
      else if(!row.files.length)details.push(this.t("gap"));
    }
    status.textContent=details.length?" · "+details.join(" · "):"";
    const strip=document.createElement("button"),ranges=document.createElement("span");
    strip.type="button";
    strip.className="arcStrip";
    strip.disabled=!matches.length;
    strip.setAttribute("aria-label",[row.camera.name,this.t("marker")+" "+matches.length,
      matches.length?this.t("firstEvent"):""].filter(Boolean).join(" · "));
    ranges.className="arcRanges"+(row.archiveError || row.truncated?" arcUnknown":"");
    strip.append(ranges);
    for(const [start,end] of row.files){
      const block=document.createElement("span"),left=this.trackPercent(start);
      block.style.left=left+"%";
      block.style.width=(this.trackPercent(end)-left)+"%";
      ranges.append(block);
    }
    for(const [at] of matches){
      const tick=document.createElement("span");
      tick.className="arcTick";
      tick.style.left=this.trackPercent(at)+"%";
      strip.append(tick);
    }
    strip.onclick=event=>{
      // Keyboard activation selects the first marker. The list exposes every event individually.
      const rect=strip.getBoundingClientRect();
      const fraction=event.detail && rect.width?(event.clientX-rect.left)/rect.width:0;
      const time=this.viewStart+fraction*(this.viewEnd-this.viewStart);
      this.jumpTo(matches.reduce((best,[at])=>Math.abs(at-time)<Math.abs(best-time)?at:best,matches[0][0]));
    };
    track.append(label,status,strip);
    this.el("tracks").append(track);
  }
  jumpTo(at){
    let start=Math.max(this.from,at-Number(this.el("lead").value));
    // Each tile can buffer one file. A boundary during pre-roll must not end playback before the marker.
    for(const row of this.active){
      let previousEnd=start;
      for(const [left,right] of row.files){
        if(left>at)break;
        if(right<=previousEnd)continue;
        start=previousEnd;
        if(right>at)break;
        previousEnd=right;
      }
    }
    return this.load(start,at);
  }
  buttons(){
    this.el("wallTiles").hidden=!this.running;
    this.el("play").textContent=this.t(this.playing?"pause":"play");
    this.el("play").disabled=this.el("seek").disabled;
    this.el("advance").disabled=this.el("seek").disabled;
    this.el("stop").disabled=!this.running;
  }
  release(row){
    const v=row.video;
    v.pause();
    v.onloadedmetadata=v.onloadeddata=v.oncanplay=v.onerror=null;
    v.removeAttribute("src");
    v.load();
    if(row.url)URL.revokeObjectURL(row.url);
    row.url=null;
    v.hidden=true;
    row.status.textContent="";
  }
  pause(){
    this.playing=false;
    clearInterval(this.timer);
    this.following=false;
    if(this.running && this.live)this.timer=setInterval(()=>this.paint(),1000);
    for(const row of this.rows)row.video.pause();
    this.buttons();
  }
  close(){
    this.stop();
    for(const row of this.rows){
      row.file.value="";
      row.origin.value="";
    }
  }
  stop(){
    this.cancelDay();
    ++this.generation;
    this.nextClip=null;
    this.selectionCount();
    this.running=false;
    this.archiveReady=false;
    clearTimeout(this.capture);
    this.pause();
    for(const row of this.rows){
      this.release(row);
      row.frames=[];
      row.fetchFailed=false;
      row.pending=null;
      row.samples=[];
      row.events=[];
      row.analysis=[];
      row.indexInfo="";
      row.archiveError=null;
      row.hasEventData=row.truncated=false;
      row.shown=null;
      row.info.textContent="";
      row.files=[];
      row.list.hidden=true;
      row.list.replaceChildren();
      row.img.removeAttribute("src");
      row.img.hidden=true;
      row.tile.hidden=!row.box.checked;
    }
    this.el("marks").replaceChildren();
    this.el("tracks").replaceChildren();
    this.el("timeline").hidden=true;
    this.el("eventNote").textContent="";
    this.el("clock").textContent=this.el("note").textContent="";
    this.el("seek").disabled=true;
    this.buttons();
    this.panel.scheduleOverview();
  }
  async start(){
    this.stop();
    this.active=this.rows.filter(r=>r.box.checked);
    if(!this.active.length)return this.el("note").textContent=this.t("pick");
    if(document.hidden || !this.panel.generalOpen)return;
    const generation=this.generation;
    this.running=true;
    this.buttons();
    if(this.live){
      this.period=Number(this.el("interval").value);
      this.delay=this.targetDelay();
      this.following=true;
      this.left=this.end=this.position=Date.now()/1000-this.delay;
      this.toggle();
      this.sample(generation);
      return;
    }
    const at=Math.floor(Date.parse(this.el("startTime").value)/1000);
    if(!Number.isFinite(at)||at<1||at>=Math.floor(Date.now()/1000)){
      this.stop();
      this.el("note").textContent=this.t("noTime");
      return;
    }
    this.stream=this.el("quality").value;
    this.from=this.center=at;
    this.el("calendar").value=this.el("startTime").value.slice(0,10);
    this.until=Math.min(at+3600,Math.floor(Date.now()/1000));
    this.el("note").textContent=this.t("busy");
    await Promise.all(this.active.map(async row=>{
      row.status.textContent=this.t("busy");
      const file=row.file.files[0];
      if(file){
        row.fileStart=Date.parse(row.origin.value)/1000;
        if(!Number.isFinite(row.fileStart)){row.archiveError="noTime";row.status.textContent=this.t("noTime");return}
        if(row.fileStart>=this.until){row.status.textContent=this.t("empty");return}
        row.files=[[row.fileStart,this.until]];
        row.info.textContent=file.name;
      }else{
        try{
          const data=await this.panel.api("archive",{key:row.camera.key,archive_start:at,archive_stream:this.stream});
          if(generation!==this.generation)return;
          row.files=data.files;
          row.analysis=data.analysis||[];
          if(data.local_only)row.archiveError="problem";
          row.events=[...new Map((data.events||[]).map(event=>[JSON.stringify(event.slice(0,3)),event])).values()];
          row.truncated=!!data.truncated;
          row.hasEventData=data.has_index || data.history_status==="ok" || row.events.length>0;
          row.indexInfo=row.info.textContent=data.truncated?this.t("clipped"):String(row.files.length);
          if(data.has_index===false){
            const info=data.index_status==="unsupported" && data.index_source?data.index_source:data.index_status;
            row.info.textContent+=" · "+this.t(info||"partial");
            if(data.history_status==="failed")row.info.textContent+=" · "+this.t("historyFailed");
          }
          row.indexInfo=row.info.textContent;
        }catch{
          if(generation===this.generation){
            row.archiveError="problem";
            row.status.textContent=this.t("problem");
          }
          return;
        }
      }
      row.status.textContent=this.t(row.archiveError||(row.files.length?"ready":"empty"));
      if(row.files.length){
        row.list.hidden=false;
        row.list.add(new Option(this.t("time"),""));
        for(const [a,b] of row.files)row.list.add(new Option(this.clock(a*1000)+" – "+this.clock(b*1000),String(Math.max(at,a))));
      }
    }));
    if(generation!==this.generation)return;
    this.archiveReady=true;
    this.counts??=new Map();
    if(new Date(at*1000).getMinutes()===0 && !(at%60) && !this.active.some(row=>row.archiveError || row.file.files.length)){
      this.counts.set(at*1000,this.active.reduce((sum,row)=>sum+row.events.length,0));
    }
    this.calendar();
    this.el("eventTrack").open=true;
    this.position=this.from;
    this.el("tracks").style.setProperty("--arc-position","0%");
    this.renderEvents();
    const first=this.active.flatMap(r=>r.files.filter(f=>f[0]<this.until && f[1]>at).map(f=>Math.max(at,f[0])));
    if(!first.length){
      const failed=this.active.find(row=>row.archiveError);
      this.el("note").textContent=this.t(failed?.archiveError || "empty");
      return;
    }
    await this.load(Math.min(...first));
  }
  targetDelay(){
    const limit=Number(this.el("delay").value);
    return this.el("adaptive").checked?delayFor(this.active,this.period,limit):limit;
  }
  sample(generation){
    if(generation!==this.generation)return;
    const then=Date.now();
    for(const row of this.active){
      if(row.pending===generation)continue;
      row.pending=generation;
      const sent=performance.now();
      if(!row.frames.length)row.status.textContent=this.t("waiting");
      this.panel.api("wall_frame",{key:row.camera.key}).then(data=>{
        if(generation!==this.generation)return;
        const fetchMs=Math.round(performance.now()-sent);
        row.fetchFailed=false;
        row.samples=[...row.samples,fetchMs/1000].slice(-5);
        const measured=Number.isFinite(data.source_time) && data.source_time>0 && data.source_time<=data.time;
        const time=measured?data.source_time:data.time-Math.min(fetchMs/1000,Math.max(0,data.elapsed??fetchMs/1000),this.period)/2;
        row.frames.push({...data,time,received:data.time,fetchMs,measured});
        row.frames.sort((a,b)=>a.time-b.time);
        row.frames=row.frames.filter(f=>f.time>=data.time-60).slice(-32);
      }).catch(()=>{if(generation===this.generation)row.fetchFailed=true})
        .finally(()=>{if(row.pending===generation)row.pending=null});
    }
    this.capture=setTimeout(()=>this.sample(generation),Math.max(100,this.period*1000-(Date.now()-then)));
  }
  range(row,at,end){
    const shift=Number(row.offset.value)/1000;
    return segment(row.files,Math.floor(at-shift),Math.ceil(end-shift));
  }
  clipEnd(at,marker){
    let end=Math.min(this.until,at+Number(this.el("buffer").value),Math.floor(Date.now()/1000));
    // Keep distinct adjacent events selectable even within a long buffer.
    for(const row of this.active){
      const shift=Number(row.offset.value)/1000;
      const first=this.range(row,at,end);
      if(!first)continue;
      const next=row.files.find(([start])=>start>=first[1] && start+shift<end);
      // When another camera is in a gap at the marker, keep its gap visible until the next file.
      if(next)end=Math.ceil((first[1]+shift<=marker?next[0]:first[1])+shift);
    }
    return end;
  }
  async clip(row,start,end){
    const data=await this.panel.api("archive",{key:row.camera.key,archive_start:start,
      clip_seconds:end-start,archive_stream:this.stream,clip_audio:this.el("audio").value===row.camera.key});
    const blob=new Blob([Uint8Array.from(atob(data.mp4),s=>s.charCodeAt(0))],{type:"video/mp4"});
    return {blob,hasAudio:data.has_audio};
  }
  nextStart(){
    if(!this.el("skip").checked)return this.end;
    const starts=this.active.flatMap(row=>{
      const shift=Number(row.offset.value)/1000;
      return row.files.filter(([,end])=>end+shift>this.end)
        .map(([start])=>Math.max(Math.floor(start+shift),this.end));
    });
    return Math.min(this.until,...starts);
  }
  prefetch(){
    if(this.nextClip)return this.nextClip.ready;
    const at=this.nextStart();
    if(at>=this.until)return;
    const end=this.clipEnd(at,at);
    const next=this.nextClip={at,end,blobs:new Map()};
    next.ready=Promise.all(this.active.map(async row=>{
      const range=this.range(row,at,end);
      if(!range || row.file.files.length)return;
      try{
        const blob=await this.clip(row,...range);
        if(this.nextClip===next)next.blobs.set(row,blob);
      }catch{ /* Retry through the regular load path, which displays camera errors. */ }
    }));
    return next.ready;
  }
  async rollover(){
    const at=this.nextStart();
    if(at>=this.until){this.pause();return}
    const next=this.nextClip;
    const generation=this.generation;
    clearInterval(this.timer);
    const advancing=this.playing;
    await next?.ready;
    if(generation!==this.generation || (advancing && !this.playing))return;
    const resume=this.playing;
    const cached=next===this.nextClip && next?.at===at && next.end===this.clipEnd(at,at)?next.blobs:null;
    await this.load(at,at,cached);
    if(resume && generation+1===this.generation && !this.playing && !this.el("seek").disabled)this.toggle();
  }
  async load(at,marker=at,cached=null){
    at=Math.floor(at);
    if(!this.running || this.live || !Number.isFinite(at))return;
    if(at>=this.until || at>=Math.floor(Date.now()/1000)){this.pause();this.el("note").textContent=this.t("window");return}
    this.pause();
    const generation=++this.generation;
    this.left=this.position=at;
    if(at<this.viewStart || at>=this.viewEnd){
      this.center=at;
      this.renderEvents();
    }
    this.el("tracks").style.setProperty("--arc-position",this.trackPercent(at)+"%");
    this.nextClip=null;
    this.end=this.clipEnd(at,marker);
    this.el("seek").disabled=true;
    this.buttons();
    this.el("note").textContent=this.t("busy");
    await Promise.all(this.active.map(async row=>{
      this.release(row);
      const range=this.range(row,at,this.end);
      if(!range){row.status.textContent=this.t(row.archiveError || (row.truncated?"clipped":"gap"));return}
      const [start,end]=range;
      row.status.textContent=this.t("busy");
      const file=row.file.files[0];
      try{
        const clip=file?{blob:file}:cached?.get(row) || await this.clip(row,start,end);
        if(generation!==this.generation)return;
        row.begin=file?row.fileStart:start;
        row.finish=end;
        row.url=URL.createObjectURL(clip.blob);
        const video=row.video;
        video.muted=this.el("audio").value!==row.camera.key;
        row.audioInfo=!video.muted && clip.hasAudio===false?this.t("silent"):"";
        row.info.textContent=[file?.name||row.indexInfo,row.audioInfo].filter(Boolean).join(" \u00b7 ");
        video.onloadeddata=video.oncanplay=()=>{if(generation===this.generation)this.paint()};
        video.onloadedmetadata=()=>{
          if(generation!==this.generation)return;
          if(file && Number.isFinite(video.duration)){
            row.finish=Math.min(end,row.begin+video.duration);
            const finish=row.begin+video.duration;
            if(row.files[0]?.[1]!==finish){
              row.files=finish>this.from?[[row.begin,finish]]:[];
              this.renderEvents();
            }
            row.list.options[1].text=this.clock(row.begin*1000)+" – "+this.clock((row.begin+video.duration)*1000);
          }
          this.paint();
        };
        video.onerror=()=>{if(generation===this.generation)row.status.textContent=this.t("codec")};
        video.src=row.url;
        video.preload="auto";
        video.load();
      }catch(error){
        if(generation!==this.generation)return;
        row.status.textContent=this.t(error?.code==="clip_too_large"?"large":"problem");
      }
    }));
    if(generation!==this.generation)return;
    this.el("note").textContent=this.clock(at*1000)+" – "+this.clock(this.end*1000);
    this.el("seek").disabled=false;
    this.paint();
    this.buttons();
  }
  follow(){
    this.following=true;
    this.end=Date.now()/1000-this.delay;
    this.left=this.end-60;
    this.position=this.end;
    this.paint();
    if(!this.playing)this.toggle();
  }
  toggle(){
    if(this.playing)return this.pause();
    clearInterval(this.timer);
    if(this.position>=this.end && !this.live)this.position=this.left;
    this.playing=true;
    this.buttons();
    let last=performance.now();
    this.timer=setInterval(()=>{
      const now=performance.now();
      if(this.live){
        // Keep the shared clock moving, even after a very slow response.
        const dt=(now-last)/1000;
        this.delay+=Math.max(-dt*.5,Math.min(dt*.25,this.targetDelay()-this.delay));
        this.end=Date.now()/1000-this.delay;
        this.left=this.end-60;
        this.position=this.following?this.end:Math.max(this.left,Math.min(this.end,this.position+dt));
      }else{
        this.position=Math.min(this.end,this.position+(now-last)/1000*Number(this.el("rate").value));
        if(this.position>=this.end){this.rollover();return}
        if(this.end-this.position<=Math.max(3,Number(this.el("rate").value)*2))this.prefetch();
      }
      last=now;
      this.paint();
    },200);
    this.paint();
  }
  paint(){
    const at=this.position;
    const shownTimes=[];
    const now=Date.now()/1000;
    if(!this.live)this.el("scrub").value=String(Math.floor(at-this.viewStart));
    if(!this.live)this.el("tracks").style.setProperty("--arc-position",this.trackPercent(at)+"%");
    this.el("clock").textContent=this.clock(at*1000);
    const seek=this.el("seek");
    seek.max=String(this.end-this.left);
    seek.value=String(at-this.left);
    for(const row of this.active){
      const correction=Number(row.offset.value)/1000;
      if(this.live){
        const frame=findFrame(row.frames,at-correction,this.period*1.6);
        const latest=row.frames.at(-1);
        const info=[];
        if(latest){
          seek.disabled=false;
          info.push(this.t("lag")+" "+(frame||latest).fetchMs+" ms");
        }
        if(frame){
          shownTimes.push(frame.time+correction);
          info.push(this.t(frame.measured?"measured":"estimate"));
          info.push(this.t("age")+" "+this.seconds(Math.max(0,now-(frame.measured?frame.time:frame.received))));
        }
        if(row.fetchFailed)info.push(this.t("problem"));
        row.info.textContent=info.join(" · ");
        row.img.hidden=!frame;
        if(frame && frame!==row.shown)row.img.src="data:image/jpeg;base64,"+frame.jpeg;
        row.shown=frame;
        row.status.textContent=frame?this.clock(frame.time*1000)+" · −"+this.seconds(at-frame.time-correction):
          this.t(!row.fetchFailed && (!latest || at<row.frames[0].time)?"waiting":"expired");
        continue;
      }
      if(!row.url)continue;
      const video=row.video;
      const offset=at-row.begin-correction;
      video.hidden=offset<0 || at-correction>=row.finish || offset>=video.duration || !!video.error;
      if(video.error)continue;
      if(video.hidden){
        video.pause();
        const boundary=at===this.end && row.files.some(([a,b])=>a<=at && at<b);
        row.status.textContent=boundary?this.clock(at*1000):this.t("gap");
        continue;
      }
      if(!video.readyState)continue;
      const drift=video.currentTime-offset;
      row.info.textContent=[row.file.files[0]?.name||row.indexInfo,row.audioInfo,this.t(Math.abs(drift)<.3?"aligned":"drift")+" "+Math.round(drift*1000)+" ms"].filter(Boolean).join(" \u00b7 ");
      if(!video.seeking && Math.abs(video.currentTime-offset)>(this.playing ? 0.3 : 0.04))video.currentTime=offset;
      video.playbackRate=Number(this.el("rate").value);
      if(this.playing && video.paused && !row.starting){
        row.starting=true;
        video.play().catch(()=>{if(video.error)row.status.textContent=this.t("codec")}).finally(()=>row.starting=false);
      }
      row.status.textContent=video.readyState<2?this.t("busy"):this.clock(at*1000);
    }
    if(this.live){
      const spread=shownTimes.length>1?Math.max(...shownTimes)-Math.min(...shownTimes):null;
      this.el("note").textContent=this.t("delay")+" "+this.seconds(this.delay)+
        (spread===null?"":" · "+this.t("spread")+" "+this.seconds(spread));
      this.buttons();
    }
  }
}
