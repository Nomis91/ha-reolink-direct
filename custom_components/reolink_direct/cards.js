// Dashboard cards. Config contains an HA entity id and display preferences only.
import {PlanCard, PlanEditor} from "./plan_view.js?v=02000";

const copy={
  camera:["Kamera und Kanal","Camera and channel"], start:["Startansicht","Start view"],
  title:["Titel anzeigen","Show title"], controls:["Bedienelemente anzeigen","Show controls"],
  marks:["Erkennungsrahmen im Einzelbild","Detection boxes on snapshots"],
  scores:["Modellwert anzeigen","Show confidence"], channel:["Kanal","Channel"],
  main:["Hauptstream","Main stream"], sub:["Nebenstream","Substream"],
  still:["Einzelbild","Snapshot"], live:["Live · unmaskiert","Live · unmasked"], ptz:["Steuerung","Controls"],
  masked:["Bildmasken aktiv · nur Einzelbilder","Masks enabled · snapshots only"],
  open:["Vergrößern","Enlarge"], close:["Schließen","Close"], refresh:["Neues Bild","Refresh"],
  wait:["Bild wird geladen …","Loading image…"], analyse:["Bild wird ausgewertet …","Analysing image…"],
  waiting:["Verbindung wird aufgebaut …","Connecting…"], denied:["Kein Zugriff auf diese Kamera.","Camera access denied."],
  offline:["Keine Verbindung. Erneut versuchen.","Connection lost. Retry."], retry:["Erneut versuchen","Retry"],
  reserve:["Akkugrenze erreicht oder Ladestand unbekannt.","Battery reserve reached or level unknown."],
  busy:["Kamera beschäftigt.","Camera busy."], moved:["Bildausschnitt geändert. Neues Bild laden.","View changed. Refresh the image."],
  blocked:["Die Dauerstream-Regel gibt das Livebild zurzeit nicht frei.","Continuous stream policy currently blocks live view."],
  unsupported:["Funktion nicht verfügbar.","Feature unavailable."], timeout:["Zeitüberschreitung.","Request timed out."],
  none:["Kein lokaler Treffer","No local detections"], noAI:["Lokale Auswertung nicht verfügbar","Local analysis unavailable"],
  separate:["Markierungen im Einzelbild","Annotations on snapshots"], local:["Lokal","Local"],
  expire:["Markierungen abgelaufen. Neues Bild laden.","Annotations expired. Refresh the image."],
  pick:["Kamera wählen","Select a camera"], position:["Position","Preset"], home:["Startposition","Home position"],
  Up:["Auf","Up"], Down:["Ab","Down"], Left:["Links","Left"], Right:["Rechts","Right"],
  ZoomInc:["Vergrößern","Zoom in"], ZoomDec:["Verkleinern","Zoom out"],
  hold:["Gedrückt halten, höchstens 1,8 s pro Bewegung.","Hold to move, up to 1.8 s per press."],
  stop:["Stopp","Stop"], battery:["Einzelbild auf Anforderung zum Schutz des Akkus.","Request a snapshot to conserve battery."],
  people:["Person","Person"], person:["Person","Person"], dog_cat:["Hund oder Katze","Dog or cat"],
  vehicle:["Fahrzeug","Vehicle"], animal:["Tier","Animal"], pet:["Haustier","Pet"], package:["Paket","Package"],
  select:["Keine Reolink-Direct-Kamera verfügbar.","No Reolink Direct camera available."],
  hint:["Das Livebild nutzt die Kamera-Entität. Markierungen gibt es im passenden Einzelbild.",
        "Live video uses the camera entity. Annotations are shown on matching snapshots."]
};
const lang=h=>String(h?.language||h?.locale?.language||"en").toLowerCase().split("-")[0]==="de"?0:1;
const t=(h,k)=>Object.hasOwn(copy,k)?copy[k][lang(h)]:k;
const api=(h,action,args={})=>h.callWS({type:"reolink_direct/card",action,...args});
const defaults={start:"still",title:true,controls:true,marks:false,scores:false};
const icon=name=>{const el=document.createElement("ha-icon");el.icon="mdi:"+name;el.setAttribute("aria-hidden","true");return el;};
const style=`
  :host{display:block;color:var(--primary-text-color);font:inherit;min-width:0}
  *{box-sizing:border-box}
  [hidden]{display:none!important}
  button,select,input{font:inherit;color:inherit;cursor:pointer;min-height:44px}
  button,select{background:var(--secondary-background-color,#eef3f8);border:1px solid var(--divider-color,#aaa5);border-radius:12px;padding:8px 12px}
  button{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:44px}
  button[aria-pressed=true],button[aria-expanded=true]{background:var(--primary-color,#007dae);color:var(--text-primary-color,white)}
  button:disabled{opacity:.55;cursor:default}
  :focus-visible{outline:3px solid var(--primary-color,#0288d1);outline-offset:2px}
  ha-card{display:block;overflow:hidden}
  dialog{position:relative;inset:auto;display:block;margin:0;padding:0;width:100%;max-width:none;max-height:none;background:var(--card-background-color,#fff);color:inherit;border:0;container-type:inline-size}
  dialog:modal{position:fixed;inset:0;width:100vw;height:100dvh;display:flex;flex-direction:column;justify-content:safe center;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);overflow:auto;overscroll-behavior:contain}
  dialog::backdrop{background:#090f18e6}
  header,.bar,.row,.foot{display:flex;align-items:center;gap:8px;padding:8px 12px;flex-wrap:wrap}
  header strong{flex:1;overflow-wrap:anywhere;line-height:1.35}
  .view{position:relative;aspect-ratio:16/9;min-height:96px;background:#0b141f;color:white;overflow:hidden;width:100%}
  dialog:modal .view{flex:1 1 auto;min-height:120px;aspect-ratio:auto!important}
  .media,.media>*{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;display:block}
  .expand{position:absolute;inset:0;width:100%;height:100%;z-index:1;border:0;border-radius:0;background:transparent;color:white;align-items:flex-start;justify-content:flex-end}
  .expand:focus-visible{outline-offset:-4px}
  .expand ha-icon{padding:7px;border-radius:10px;background:#091322bd;box-sizing:content-box}
  .bar button{flex:1 0 auto}
  .bar button:nth-last-child(-n+2){flex-grow:0}
  .foot{font-size:.875rem;line-height:1.4;overflow-wrap:anywhere;color:var(--secondary-text-color);padding-block:6px}
  .row{justify-content:center}
  .ptz{border-top:1px solid var(--divider-color,#aaa5);padding:10px;display:grid;gap:8px;justify-items:center}
  .ptz button{touch-action:none;user-select:none;-webkit-touch-callout:none}
  .pad{display:grid;grid-template-columns:repeat(3,46px);gap:8px}
  .ptz .row{padding:0}
  .ptz small{font-size:.85rem;line-height:1.4}
  .error{color:var(--error-color,#bb2929)}
  @container(max-width:390px){.bar .actionLabel{display:none}.bar button{padding:8px}.bar{justify-content:space-around;padding-inline:8px}}
  @media(orientation:landscape) and (max-height:520px){
    dialog:modal{display:grid;grid-template-columns:minmax(0,1fr) minmax(150px,28vw);grid-template-rows:auto 1fr auto;align-content:start}
    dialog:modal .view{grid-column:1;grid-row:1/4;position:sticky;top:0;height:calc(100dvh - 2px)}
    dialog:modal header,dialog:modal .bar,dialog:modal .foot,dialog:modal .ptz{grid-column:2}
    dialog:modal .bar .actionLabel{display:none}
    dialog:modal .ptz{padding:4px}
  }
`;
function button(label,symbol,onclick,text=false){
  const el=document.createElement("button");
  el.type="button";el.title=label;el.setAttribute("aria-label",label);el.onclick=onclick;
  if(symbol)el.append(icon(symbol));
  if(text){const span=document.createElement("span");span.className="actionLabel";span.textContent=label;el.append(span);}
  return el;
}
class VideoEditor extends HTMLElement {
  constructor(){super();this.attachShadow({mode:"open"});}
  setConfig(config){this.config={...defaults,...config};this.render();}
  set hass(value){
    const refresh=!this.h || lang(this.h)!==lang(value) || this.h.connection!==value.connection;
    this.h=value;
    if(refresh)this.load();
  }
  async load(){
    const token=this.req={};
    try{const rows=await api(this.h,"list");if(token===this.req)this.rows=rows;}
    catch{if(token===this.req)this.rows=[];}
    this.render();
  }
  change(k,v){
    this.config={...this.config,[k]:v};
    this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:this.config},bubbles:true,composed:true}));
  }
  render(){
    if(!this.h||!this.config)return;
    const h=this.h,c=this.config,r=this.shadowRoot;
    const focus=r.activeElement?.id;
    r.innerHTML='<style>'+style+' label{display:flex;align-items:center;gap:10px;min-height:48px}select{width:100%;min-width:0}input{width:20px}p{line-height:1.5}</style>';
    for(const key of ["entity","start","title","controls","marks","scores"]){
      const label=document.createElement("label");
      const caption=t(h,key==="entity"?"camera":key);
      if(key==="entity"||key==="start"){
        const s=document.createElement("select");s.id=key;
        label.style.display="block";label.append(caption,s);
        if(key==="entity"){
          s.add(new Option(t(h,this.rows?.length===0?"select":"pick"),""));
          for(const row of this.rows||[]){
            s.add(new Option(row.name+" · "+t(h,"channel")+" "+(row.channel+1)+" · "+t(h,row.stream)+" ("+row.entity+")",row.entity));
          }
        }else for(const mode of ["still","live"])s.add(new Option(t(h,mode),mode));
        s.value=c[key]||"";
        s.onchange=()=>this.change(key,s.value);
      }else{
        const check=document.createElement("input");check.type="checkbox";check.id=key;
        check.checked=!!c[key];check.onchange=()=>this.change(key,check.checked);
        label.append(check,caption);
      }
      r.append(label);
    }
    const p=document.createElement("p");p.textContent=t(h,"hint");r.append(p);
    if(focus)r.getElementById(focus)?.focus();
  }
}

class VideoCard extends HTMLElement {
  static getConfigElement(){return document.createElement("reolink-direct-video-editor");}
  static async getStubConfig(h){
    try{const rows=await api(h,"list");return {entity:rows[0]?.entity||"",...defaults};}
    catch{return {entity:"",...defaults};}
  }
  constructor(){
    super();this.attachShadow({mode:"open"});
    this.shadowRoot.innerHTML='<style>'+style+'</style><ha-card><dialog open><header><strong></strong></header>'+
      '<div class="view"><div class="media"></div></div><div class="bar"></div><div class="ptz" hidden></div>'+
      '<div class="foot" role="status" aria-live="polite"></div></dialog></ha-card>';
    const el=s=>this.shadowRoot.querySelector(s);
    this.dlg=el("dialog");this.stage=el(".view");this.media=el(".media");this.bar=el(".bar");
    this.ptz=el(".ptz");this.foot=el(".foot");this.header=el("header");this.heading=el("strong");
    this.expand=button("","fullscreen",()=>this.toggle());this.expand.className="expand";this.stage.append(this.expand);
    this.dlg.oncancel=e=>{e.preventDefault();this.toggle();};
    this.moved=e=>{
      if(this.active && this.mode!=="live" && e.detail===(this.info?.group||this.config.entity)){
        this.clear();this.note("moved",true);
      }
    };
    this.visibility=()=>this.sync();this.lost=()=>this.stop();
    this.observer=new IntersectionObserver(([item])=>{this.visible=item.isIntersecting;this.sync();});
    this.generation=0;
  }
  getCardSize(){return this.config?.controls?5:4;}
  setConfig(config){
    this.pause();this.config={...defaults,...config};this.mode=this.config.start;
    this.info=null;this.ptz.hidden=true;this.sync();
  }
  set hass(h){
    const old=this.h;this.h=h;
    if(old && (h.connection!==old.connection || h.connected!==old.connected || lang(h)!==lang(old)))this.pause();
    this.sync();
    if(this.player)this.player.hass=h;
  }
  connectedCallback(){
    this.observer.observe(this);window.addEventListener("rd-camera-moved",this.moved);
    document.addEventListener("visibilitychange",this.visibility);
    window.addEventListener("blur",this.lost);
  }
  disconnectedCallback(){
    this.observer.disconnect();window.removeEventListener("rd-camera-moved",this.moved);this.visible=false;this.pause();
    document.removeEventListener("visibilitychange",this.visibility);
    window.removeEventListener("blur",this.lost);
    if(this.full){this.dlg.close();this.dlg.open=true;this.full=false;}
  }
  sync(){
    if(!this.config||!this.h)return;
    if(!this.isConnected || document.hidden || (!this.visible && !this.full)){
      if(this.active)this.pause();
      return;
    }
    if(this.h.connected===false){
      if(this.active)this.pause();
      this.note("offline",true);return;
    }
    if(this.active)return;
    this.active=true;this.layout();
    if(!this.config.entity){this.note("pick");return;}
    this.open(this.mode);
  }
  call(action,extra={}){return api(this.h,action,{entity:this.config.entity,...extra});}
  clear(){
    ++this.generation;
    clearTimeout(this.expiry);clearTimeout(this.watchdog);clearTimeout(this.poll);
    this.media.replaceChildren();this.player=null;this.payload=null;
  }
  pause(){
    this.active=false;this.stop();this.clear();this.foot.replaceChildren();
  }
  note(key,error=false,detail=""){
    this.foot.classList.toggle("error",error);
    this.foot.textContent=[t(this.h,key),detail].filter(Boolean).join(" · ");
    if(error)this.foot.append(button(t(this.h,"retry"),"refresh",()=>this.open(this.mode)));
    this.foot.hidden=!this.foot.textContent&&!error;
  }
  toggle(){
    this.stop();
    const before=this.full;
    this.dlg.close();
    if(before){this.dlg.open=true;this.full=false;}
    else{this.full=true;this.dlg.showModal();}
    this.layout();this.expand.focus({preventScroll:true});
    if(before && this.mode==="live" && this.config.start!=="live")this.open("still");
    this.sync();
  }
  layout(){
    const h=this.h,c=this.config,i=this.info;
    const name=i?i.name+" · "+t(h,"channel")+" "+(i.channel+1):h.states[c.entity]?.attributes.friendly_name||"Reolink Direct";
    this.header.hidden=!c.title&&!this.full;
    this.heading.textContent=name;this.dlg.setAttribute("aria-label",name);
    const action=t(h,this.full?"close":"open");
    this.expand.setAttribute("aria-label",action);this.expand.title=action;
    this.expand.replaceChildren(icon(this.full?"close":"fullscreen"));
    this.bar.hidden=!c.controls&&!this.full;
    this.bar.replaceChildren();
    for(const [mode,symbol] of [["still","image-outline"],["live","play-circle-outline"]]){
      const b=button(t(h,mode),symbol,()=>this.open(mode,true),true);
      if(mode==="live" && i?.masked){
        b.disabled=true;b.title=t(h,"masked");b.setAttribute("aria-label",b.title);
      }
      b.setAttribute("aria-pressed",String(mode===this.mode));
      this.bar.append(b);
    }
    this.bar.append(button(t(h,"refresh"),"refresh",()=>this.open(this.mode,true)));
    if(i?.controls?.moves?.length){
      const b=button(t(h,"ptz"),"pan",()=>{this.ptz.hidden=!this.ptz.hidden;b.setAttribute("aria-expanded",String(!this.ptz.hidden));if(this.ptz.hidden)this.stop();});
      b.setAttribute("aria-expanded",String(!this.ptz.hidden));this.bar.append(b);
      this.buildControls(i.controls);
    }else this.ptz.hidden=true;
    if(this.bar.hidden)this.ptz.hidden=true;
  }
  async open(mode,explicit=false){
    this.stop();this.clear();
    const id=this.generation;
    this.mode=mode;this.note("waiting");this.stage.style.aspectRatio="";
    try{
      const info=await this.call("status");
      if(id!==this.generation)return;
      this.info=info;this.layout();
      if(mode==="live" && info.masked){
        this.mode="still";this.layout();mode="still";
      }
      if(mode==="live"){
        if(!info.live){this.note(info.battery?"blocked":"unsupported");this.watch(id);return;}
        const state=this.h.states[info.live];
        if(!state || state.state==="unavailable")throw Error();
        if(!customElements.get("ha-camera-stream")){
          const helpers=await window.loadCardHelpers();
          helpers.createCardElement({type:"picture-entity",entity:info.live,camera_view:"live"});
          await Promise.race([customElements.whenDefined("ha-camera-stream"),
            new Promise((_,reject)=>setTimeout(reject,8000))]);
        }
        if(id!==this.generation)return;
        const el=this.player=document.createElement("ha-camera-stream");
        el.hass=this.h;el.stateObj=state;el.muted=true;el.controls=false;el.fitMode="contain";
        this.watchdog=setTimeout(()=>{if(id===this.generation)this.note("offline",true);},25000);
        el.addEventListener("load",()=>{
          if(id!==this.generation)return;
          clearTimeout(this.watchdog);this.note(this.config.marks?"separate":"live");
        });
        el.addEventListener("error",()=>{if(id===this.generation)this.note("offline",true);});
        this.media.append(el);
      }else{
        if(info.moving){this.note("moved",true);return;}
        if(info.battery&&!explicit){this.note("battery");return;}
        this.note(this.config.marks?"analyse":"wait");
        const data=await this.call("frame",{annotated:this.config.marks});
        if(id!==this.generation)return;
        const img=new Image();
        img.src="data:image/jpeg;base64,"+data.picture;
        await img.decode();
        if(id!==this.generation)return;
        this.payload=data;
        const canvas=document.createElement("canvas");
        canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
        this.stage.style.aspectRatio=canvas.width+"/"+canvas.height;
        canvas.setAttribute("role","img");canvas.setAttribute("aria-label",this.heading.textContent);
        const ctx=canvas.getContext("2d");
        ctx.drawImage(img,0,0);
        this.media.append(canvas);
        const remaining=(60-data.age)*1000;
        const expire=()=>{
          if(id===this.generation){
            ctx.drawImage(img,0,0);
            this.note("expire",true);
            this.payload=null;
          }
        };
        if(remaining<=0){expire();return;}
        this.paint(canvas,data);
        if(info.masked)this.note("masked");
        this.expiry=setTimeout(expire,remaining);
      }
      this.watch(id);
    }catch(error){
      if(id!==this.generation)return;
      this.note(Object.hasOwn(copy,error?.code)?error.code:"offline",true);
    }
  }
  watch(id){
    clearTimeout(this.poll);
    this.poll=setTimeout(async()=>{
      if(id!==this.generation)return;
      try{
        const current=await this.call("status");
        if(id!==this.generation)return;
        if(current.masked!==this.info.masked){this.open("still");return;}
        if(JSON.stringify(current.controls)!==JSON.stringify(this.info.controls)){
          this.stop();this.info=current;this.layout();
        }
        if(this.mode==="live"){
          if(!current.live && this.player){this.clear();this.note(current.battery?"blocked":"offline",true);return;}
          if(current.live && !this.player){this.open("live");return;}
          if(this.player){
            const state=this.h.states[current.live];
            if(!state||state.state==="unavailable")throw Error();
            this.player.stateObj=state;
          }
        }else if(this.payload && (current.moving || JSON.stringify(current.revision)!==JSON.stringify(this.payload.revision))){
          this.clear();this.note("moved",true);return;
        }
        if(this.mode==="live"||this.payload)this.watch(id);
      }catch{
        if(id===this.generation){this.stop();this.clear();this.note("offline",true);}
      }
    },this.mode==="live"?5500:2500);
  }
  paint(canvas,data){
    const ctx=canvas.getContext("2d"),w=canvas.width,h=canvas.height,size=Math.max(14,w/34);
    ctx.font="bold "+size+"px system-ui";ctx.textBaseline="top";
    const labels=[];
    if(this.config.marks){
      for(const [native,boxes] of [[false,data.boxes],[true,data.native_boxes]]){
        for(const [kind,score,l,y,r,b] of boxes||[]){
          const name=data.labels[kind]?.[lang(this.h)]||t(this.h,kind);
          labels.push(name);
          const label=(native?"Cam · ":"")+name+(this.config.scores && Number.isFinite(score)?" "+score+"%":"");
          const color=native?"#ffcd57":"#67edff";
          ctx.setLineDash(native?[size/2,size/3]:[]);
          for(const [line,stroke] of [[size/6,"#071522"],[size/10,color]]){
            ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.strokeRect(w*l,h*y,w*(r-l),h*(b-y));
          }
          const length=Math.min(w,ctx.measureText(label).width+14);
          const tx=Math.max(0,Math.min(w-length,w*l)),ty=Math.max(0,h*y-size*1.35);
          ctx.fillStyle="#071522ed";ctx.fillRect(tx,ty,length,size*1.35);
          ctx.fillStyle=color;ctx.fillText(label,tx+7,ty+size*.1,w-14);
        }
      }
    }
    const native=Object.keys(data.native||{}).filter(k=>data.native[k]===true).map(k=>t(this.h,k));
    const local=labels.length?t(this.h,"local")+" · "+labels.join(", "):t(this.h,data.boxes?"none":"noAI");
    const detail=[this.config.marks?local:"",native.length?t(this.h,"camera").split(" ")[0]+" · "+native.join(", "):""].filter(Boolean).join(" | ");
    canvas.setAttribute("aria-label",this.heading.textContent+" "+detail);
    this.note("",false,detail);
  }
  move(command,preset){
    if(this.held||!this.active)return;
    const handle=Date.now().toString(36)+Math.random().toString(36).slice(2);
    const held=this.held={handle,h:this.h,entity:this.config.entity};
    window.dispatchEvent(new CustomEvent("rd-camera-moved",{detail:this.info?.group||this.config.entity}));
    this.call("start",{command,handle,...(preset?{preset}:{})}).catch(error=>{
      if(this.active && held.entity===this.config.entity)this.note(Object.hasOwn(copy,error?.code)?error.code:"offline",true);
    }).finally(()=>{
      if(command==="home"||command==="preset"){if(this.held===held)this.held=null;}
    });
    this.motorTimer=setTimeout(()=>this.stop(),1800);
  }
  stop(){
    clearTimeout(this.motorTimer);
    const held=this.held;
    if(!held)return;
    this.held=null;
    api(held.h,"stop",{entity:held.entity,handle:held.handle}).catch(()=>{});
  }
  buildControls(opts){
    const h=this.h,root=this.ptz;
    root.replaceChildren();
    const pad=document.createElement("div");pad.className="pad";
    const extra=document.createElement("div");extra.className="row";
    const keys={Up:["arrow-up","1/2"],Left:["arrow-left","2/1"],Right:["arrow-right","2/3"],Down:["arrow-down","3/2"],ZoomInc:["magnify-plus-outline"],ZoomDec:["magnify-minus-outline"]};
    for(const cmd of opts.moves){
      if(!keys[cmd])continue;
      const [symbol,area]=keys[cmd];
      const b=button(t(h,cmd),symbol,()=>{});
      b.oncontextmenu=e=>e.preventDefault();
      b.onpointerdown=e=>{
        if(e.button!==0||!e.isPrimary)return;
        b.setPointerCapture(e.pointerId);this.move(cmd);
      };
      b.onpointermove=e=>{
        if(!b.hasPointerCapture(e.pointerId))return;
        const r=b.getBoundingClientRect();
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)this.stop();
      };
      b.onlostpointercapture=b.onpointercancel=b.onpointerup=b.onblur=()=>this.stop();
      b.onkeydown=e=>{if([" ","Enter"].includes(e.key)){e.preventDefault();if(!e.repeat)this.move(cmd);}};
      b.onkeyup=e=>{if([" ","Enter"].includes(e.key))this.stop();};
      if(area){b.style.gridArea=area;pad.append(b);}else extra.append(b);
    }
    if(pad.childElementCount){
      const stop=button(t(h,"stop"),"stop",()=>this.stop());stop.style.gridArea="2/2";pad.append(stop);root.append(pad);
    }
    if(opts.home)extra.append(button(t(h,"home"),"home-outline",()=>this.move("home")));
    if(opts.presets.length){
      const s=document.createElement("select");s.setAttribute("aria-label",t(h,"position"));s.style.maxWidth="100%";
      s.add(new Option(t(h,"position"),""));for(const name of opts.presets)s.add(new Option(name,name));
      s.onchange=()=>{if(s.value)this.move("preset",s.value);s.value="";};extra.append(s);
    }
    const hint=document.createElement("small");hint.textContent=t(h,"hold");root.append(extra,hint);
  }
}
for(const [name,ctor] of [["reolink-direct-video",VideoCard],["reolink-direct-video-editor",VideoEditor],
  ["reolink-direct-plan",PlanCard],["reolink-direct-plan-editor",PlanEditor]]){
  if(!customElements.get(name))customElements.define(name,ctor);
}
const catalogue=window.customCards ||= [];
const de=lang({language:document.documentElement.lang||navigator.language})===0;
for(const [type,name,description] of [
  ["reolink-direct-video",de?"Kamera":"Camera",de?"Einzelbild, Livebild und PTZ":"Snapshots, live video and PTZ"],
  ["reolink-direct-plan",de?"Grundriss":"Floor plan",de?"Erkannte Objekte auf einer Etage":"Detected objects on one floor"]
]){
  if(!catalogue.some(item=>item.type===type))catalogue.push({type,name:"Reolink Direct · "+name,description,preview:false});
}
