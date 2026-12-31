// The wall owns its buffers. Files selected in the browser never enter a WS request.
const words={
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
  liveHint:["Bildalter und Versatz beziehen sich auf den Empfang der angezeigten Bilder in Home Assistant. Die Automatik nutzt die letzten fünf Abrufe je Kamera. Häufige Abrufe wecken Akkukameras.",
    "Age and spread use the time Home Assistant received the displayed snapshots. Automatic delay uses the last five requests per camera. Frequent requests wake battery cameras."],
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
  stale:["Letztes Bild","Last frame"],speedHint:["Wiedergabe ohne Ton · bis zu 60 s Bildpuffer im Browser","Muted playback · up to 60 s of snapshots in the browser"],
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
        <label data-record><span data-arc="speed"></span><select id="rate"><option value=".5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label>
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
    el("advance").onclick=()=>this.live?this.follow():this.load(this.end);
    el("seek").oninput=()=>{
      this.pause();
      this.position=this.left+Number(el("seek").value);
      this.paint();
    };
    for(const camera of this.panel.cameras)this.add(camera);
  }
  add(camera){
    const row={camera,frames:[],files:[]};
    this.rows.push(row);
    const label=document.createElement("label");
    row.box=document.createElement("input");
    row.box.type="checkbox";
    row.box.checked=true;
    row.box.onchange=()=>this.stop();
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
    const filter=this.el("eventCam"),old=filter.value;
    filter.replaceChildren(new Option(this.t("all"),""));
    for(const {camera} of selected)filter.add(new Option(camera.name,camera.key));
    if(selected.some(row=>row.camera.key===old))filter.value=old;
  }
  localize(){
    for(const row of this.rows)row.name.textContent=row.camera.name+(row.camera.battery_scan?" · "+this.t("battery"):"");
    this.selectionCount();
    for(const node of this.root.querySelectorAll("[data-arc]"))node.textContent=this.t(node.dataset.arc);
    for(const node of this.root.querySelectorAll("[data-record]"))node.hidden=this.live;
    for(const node of this.root.querySelectorAll("[data-live]"))node.hidden=!this.live;
    for(const id of ["interval","delay","buffer"]){
      for(const opt of this.el(id).options){
        if(!opt.hasAttribute("value"))opt.value=opt.textContent;
        opt.textContent=opt.value+" s";
      }
    }
    for(const [id,keys] of Object.entries({eventKind:["people","vehicle","animal","motion"],
      eventSource:["index","file_flags","recorder","camera","local"]})){
      const select=this.el(id), old=select.value;
      select.replaceChildren(new Option(this.t("all"),""));
      for(const key of keys)select.add(new Option(this.t(key==="local"?"analysis":key),key));
      select.value=old;
    }
    if(this.running && !this.live)this.renderEvents();
    this.el("seek").setAttribute("aria-label",this.t("seek"));
    this.el("archiveHint").textContent=this.t(this.live?"liveHint":"archiveHint");
    this.el("delayLabel").textContent=this.t(this.el("adaptive").checked?"maxDelay":"delay");
    this.el("note").setAttribute("aria-live",this.live?"off":"polite");
    this.el("start").textContent=this.t(this.live?"start":"search");
    this.el("advance").textContent=this.t(this.live?"liveEdge":"next");
    this.buttons();
  }
  renderEvents(){
    const el=this.el, marks=el("marks"),tracks=el("tracks");
    marks.replaceChildren();
    tracks.replaceChildren();
    el("timeline").hidden=!this.archiveReady;
    if(!this.archiveReady)return;
    el("trackStart").textContent=this.clock(this.from*1000);
    el("trackEnd").textContent=this.clock(this.until*1000);
    const points=[];
    for(const row of this.active){
      if(el("eventCam").value && el("eventCam").value!==row.camera.key)continue;
      const matches=row.events.filter(([at,kind,source])=>at>=this.from && at<this.until &&
        (!el("eventKind").value || el("eventKind").value===kind) &&
        (!el("eventSource").value || el("eventSource").value===source));
      this.renderTrack(row,matches);
      for(const [at,kind,source] of matches){
        points.push({at,kind,source,row});
      }
    }
    points.sort((a,b)=>a.at-b.at);
    for(const {at,kind,source,row} of points){
      const button=document.createElement("button");
      button.type="button";
      const file=row.files.find(([a,b])=>a<=at && at<b);
      button.textContent=[this.clock(at*1000),row.camera.name,this.t(kind),
        this.t(source==="local"?"analysis":source),file?"":this.t(row.truncated?"clipped":"gap")].filter(Boolean).join(" · ");
      button.onclick=()=>this.jumpTo(at);
      marks.append(button);
    }
    el("eventNote").textContent=points.length?String(points.length):this.t("noEvents");
  }
  trackPercent(time){
    return Math.max(0,Math.min(100,(time-this.from)*100/(this.until-this.from)));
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
      const time=this.from+fraction*(this.until-this.from);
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
    v.onloadedmetadata=v.onerror=null;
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
    ++this.generation;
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
    this.from=at;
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
          row.events=data.events||[];
          row.truncated=!!data.truncated;
          row.hasEventData=data.has_index || data.history_status==="ok" || row.events.length>0;
          row.info.textContent=data.truncated?this.t("clipped"):String(row.files.length);
          if(data.has_index===false){
            const info=data.index_status==="unsupported" && data.index_source?data.index_source:data.index_status;
            row.info.textContent+=" · "+this.t(info||"partial");
            if(data.history_status==="failed")row.info.textContent+=" · "+this.t("historyFailed");
          }
        }catch{
          if(generation===this.generation){
            row.archiveError="problem";
            row.status.textContent=this.t("problem");
          }
          return;
        }
      }
      row.status.textContent=this.t(row.files.length?"ready":"empty");
      if(row.files.length){
        row.list.hidden=false;
        row.list.add(new Option(this.t("time"),""));
        for(const [a,b] of row.files)row.list.add(new Option(this.clock(a*1000)+" – "+this.clock(b*1000),String(Math.max(at,a))));
      }
    }));
    if(generation!==this.generation)return;
    this.archiveReady=true;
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
        row.frames.push({...data,fetchMs});
        row.frames=row.frames.filter(f=>f.time>=data.time-60).slice(-32);
      }).catch(()=>{if(generation===this.generation)row.fetchFailed=true})
        .finally(()=>{if(row.pending===generation)row.pending=null});
    }
    this.capture=setTimeout(()=>this.sample(generation),Math.max(100,this.period*1000-(Date.now()-then)));
  }
  async load(at,marker=at){
    if(!this.running || this.live || !Number.isFinite(at))return;
    if(at>=this.until || at>=Math.floor(Date.now()/1000)){this.pause();this.el("note").textContent=this.t("window");return}
    this.pause();
    const generation=++this.generation;
    this.left=this.position=at;
    this.el("tracks").style.setProperty("--arc-position",this.trackPercent(at)+"%");
    this.end=Math.min(this.until,at+Number(this.el("buffer").value),Math.floor(Date.now()/1000));
    // Keep distinct adjacent events selectable even within a long buffer.
    for(const row of this.active){
      const first=segment(row.files,at,this.end);
      if(!first)continue;
      const next=row.files.find(([start])=>start>=first[1] && start<this.end);
      // When another camera is in a gap at the marker, keep its gap visible until the next file.
      if(next)this.end=first[1]<=marker?next[0]:first[1];
    }
    this.el("seek").disabled=true;
    this.buttons();
    this.el("note").textContent=this.t("busy");
    await Promise.all(this.active.map(async row=>{
      this.release(row);
      const range=segment(row.files,at,this.end);
      if(!range){row.status.textContent=this.t(row.archiveError || (row.truncated?"clipped":"gap"));return}
      const [start,end]=range;
      row.status.textContent=this.t("busy");
      const file=row.file.files[0];
      try{
        let blob=file;
        if(!file){
          const data=await this.panel.api("archive",{key:row.camera.key,archive_start:start,
            clip_seconds:end-start,archive_stream:this.stream});
          if(generation!==this.generation)return;
          blob=new Blob([Uint8Array.from(atob(data.mp4),s=>s.charCodeAt(0))],{type:"video/mp4"});
        }
        row.begin=file?row.fileStart:start;
        row.finish=end;
        row.url=URL.createObjectURL(blob);
        const video=row.video;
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
        if(this.position>=this.end)this.pause();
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
    if(!this.live)this.el("tracks").style.setProperty("--arc-position",this.trackPercent(at)+"%");
    this.el("clock").textContent=this.clock(at*1000);
    const seek=this.el("seek");
    seek.max=String(this.end-this.left);
    seek.value=String(at-this.left);
    for(const row of this.active){
      if(this.live){
        const frame=findFrame(row.frames,at,this.period*1.6);
        const latest=row.frames.at(-1);
        const info=[];
        if(latest){
          seek.disabled=false;
          info.push(this.t("lag")+" "+(frame||latest).fetchMs+" ms");
        }
        if(frame){
          shownTimes.push(frame.time);
          info.push(this.t("age")+" "+this.seconds(Math.max(0,now-frame.time)));
        }
        if(row.fetchFailed)info.push(this.t("problem"));
        row.info.textContent=info.join(" · ");
        row.img.hidden=!frame;
        if(frame && frame!==row.shown)row.img.src="data:image/jpeg;base64,"+frame.jpeg;
        row.shown=frame;
        row.status.textContent=frame?this.clock(frame.time*1000)+" · −"+this.seconds(at-frame.time):
          this.t(!row.fetchFailed && (!latest || at<row.frames[0].time)?"waiting":"expired");
        continue;
      }
      if(!row.url)continue;
      const video=row.video;
      const offset=at-row.begin;
      video.hidden=offset<0 || at>=row.finish || offset>=video.duration || !!video.error;
      if(video.error)continue;
      if(video.hidden){
        video.pause();
        const boundary=at===this.end && row.files.some(([a,b])=>a<=at && at<b);
        row.status.textContent=boundary?this.clock(at*1000):this.t("gap");
        continue;
      }
      if(!video.readyState)continue;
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
