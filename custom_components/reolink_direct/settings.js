// Configuration stays within its own shadow root so calibration can keep its draft.
const labels = {
  de: {
    motion:"Bewegungssensor",
    lights:"Beleuchtung und Status",
    autoCheck:"Automatische Bildprüfung",
    aiSensitivity:"KI-Empfindlichkeit",
    mainStream:"Hauptstream",
    subStream:"Nebenstream",
    camera:"Kamera", audio:"Audio", empty:"Die Kamera meldet keine einstellbaren Werte.",
    hardware:"Bewegung und Licht", detection:"Personen und KI", streams:"Videostreams",
    loading:"Einstellungen werden geladen …", loadFailed:"Einstellungen konnten nicht geladen werden.",
    retry:"Erneut laden", apply:"Übernehmen", applied:"Änderung übernommen.", failed:"Änderung fehlgeschlagen. Kamera und Eingabe prüfen.",
    available:"Nur unterstützte Einstellungen sind sichtbar. Änderungen werden einzeln übernommen.",
    offline:"Nicht verfügbar", seconds:"Sekunden", other:"Weitere Funktionen",
    interval:"0 deaktiviert die automatische Prüfung. Schritte von 10 Sekunden. Häufige Prüfungen erhöhen den Akkuverbrauch.",
    own:"Kameraeigener Nebenstream", none:"Keine Auswahl", missing:"Nicht verfügbar",
    sound:"Tonquelle und Analyse", noise:"Geräusche", call:"Laute Rufe", siren:"Sirenen", speech:"Wörter und Sätze",
    shared:"Diese Audioeinstellungen gelten für alle Kanäle dieses Geräts.",
    save:"Audio speichern", saved:"Audioeinstellungen gespeichert.", saving:"Speichern …", revert:"Änderungen verwerfen",
    unsaved:"Ungespeicherte Eingaben verwerfen?", pending:"Noch nicht gespeichert",
    noEngine:"Für Suchwörter ist ein Wyoming-Sprachdienst wie Whisper erforderlich.",
    noSource:"Diese Kamera hat kein aktives RTSP. Wähle eine Kamera mit RTSP-Ton im selben Raum aus.",
    conflict:"Die Einstellungen wurden in einer anderen Sitzung geändert. Lade sie erneut.",
    level:"Audiopegel als Sensor aktivieren", levelHint:"Nach einer Änderung des Pegelsensors lädt Home Assistant die Kamera neu.",
    invalid:"Bitte die Eingaben und Wertebereiche prüfen.", ownStream:"Kameraeigener Ton (RTSP fehlt)",
    speechHint:"Die gesprochene Sprache ist unabhängig von der Sprache der Oberfläche."
  },
  en: {
    motion:"Motion sensor",
    lights:"Lighting and status",
    autoCheck:"Automatic image checks",
    aiSensitivity:"AI sensitivity",
    mainStream:"Main stream",
    subStream:"Substream",
    camera:"Camera", audio:"Audio", empty:"The camera reported no adjustable controls.",
    hardware:"Motion and lighting", detection:"People and AI", streams:"Video streams",
    loading:"Loading settings …", loadFailed:"Could not load settings.",
    retry:"Reload", apply:"Apply", applied:"Change applied.", failed:"Change failed. Check the camera and your input.",
    available:"Only supported controls are shown. Apply each change separately.",
    offline:"Unavailable", seconds:"Seconds", other:"More controls",
    interval:"Use 0 to turn off automatic checks. Use 10-second steps. Frequent checks increase battery use.",
    own:"Camera substream", none:"None selected", missing:"Unavailable",
    sound:"Audio source and analysis", noise:"Sounds", call:"Loud calls", siren:"Sirens", speech:"Words and phrases",
    shared:"Audio settings apply to all channels of this device.",
    save:"Save audio settings", saved:"Audio settings saved.", saving:"Saving …", revert:"Discard changes",
    unsaved:"Discard unsaved changes?", pending:"Unsaved changes",
    noEngine:"Keywords require a Wyoming speech service such as Whisper.",
    noSource:"This camera has no active RTSP stream. Select a camera with RTSP audio in the same room.",
    conflict:"Another session changed these settings. Reload them before saving.",
    level:"Enable audio level sensor", levelHint:"Home Assistant reloads the camera after changing the level sensor.",
    invalid:"Check the values and allowed ranges.", ownStream:"Camera audio (RTSP unavailable)",
    speechHint:"The spoken language is independent of the interface language."
  }
};

// Group by stable capability keys, independent of HA language or entity renames.
function category(domain, key){
  if(domain==="select"){
    if(/^(main_|high_)/.test(key))return ["streams","mainStream"];
    if(/^(sub_|low_)/.test(key))return ["streams","subStream"];
    return ["streams","streams"];
  }
  if(key.endsWith("_interval"))return ["detection","autoCheck"];
  if(/^(ai_|ki_)/.test(key))return ["detection","aiSensitivity"];
  if(domain==="switch" && !/^(pir|motion)/.test(key))return ["device","lights"];
  return ["device","motion"];
}

const groups = {
  sound:["listen","audio_source"],
  noise:["noise","noise_rise","noise_duration"],
  call:["call","voice_filter","threshold","duration"],
  siren:["siren","siren_level","siren_cycles"],
  speech:["speech","words","language","engine"]
};

function node(tag, value, className) {
  const item=document.createElement(tag);
  if(value!==undefined) item.textContent=value;
  if(className) item.className=className;
  return item;
}

function button(label, fn) {
  const element=node("button",label);
  element.type="button";
  element.onclick=fn;
  return element;
}

function choices(options,value) {
  const select=node("select");
  for(const [id,title] of Object.entries(options)) select.add(new Option(title,id));
  if(value && !Object.hasOwn(options,value)) select.add(new Option(value,value));
  select.value=value;
  return select;
}

function numeric(value,min,max,step=1) {
  const input=node("input");
  Object.assign(input,{type:"number",min,max,step,required:true,value});
  return input;
}

function toggle(value) {
  const input=node("input");
  input.type="checkbox";
  input.checked=value;
  return input;
}

const style = `
  :host{display:block;color:var(--primary-text-color)}
  *{box-sizing:border-box}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(345px,100%),1fr));gap:16px;align-items:start}
  details,footer{background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:var(--ha-card-border-radius,14px);padding:16px;min-width:0}
  summary{display:flex;align-items:center;gap:12px;min-height:44px;list-style:none;cursor:pointer;font-size:17px;font-weight:500;line-height:1.35;overflow-wrap:anywhere}
  summary::-webkit-details-marker{display:none}
  summary::after{content:"";margin-inline-start:auto;width:9px;height:9px;border-inline-end:2px solid currentColor;border-block-end:2px solid currentColor;transform:rotate(45deg);margin-right:5px;flex-shrink:0;color:var(--secondary-text-color)}
  details[open]>summary::after{transform:rotate(225deg);color:var(--primary-color)}
  details[open]>summary{margin-bottom:8px}
  summary:focus-visible{outline:2px solid var(--primary-color);outline-offset:3px;border-radius:4px}
  p,small{color:var(--secondary-text-color);line-height:1.55;overflow-wrap:anywhere}
  p{margin:6px 0 14px}
  .control,footer{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
  .control{padding-block:11px;border-top:1px solid var(--divider-color)}
  label{display:block;flex:1;min-width:min(185px,100%);line-height:1.45;overflow-wrap:anywhere}
  label:has(input[type=checkbox]){display:flex;align-items:center;gap:12px;cursor:pointer}
  textarea,input,select,button{font:inherit;color:inherit;min-height:42px}
  textarea,input:not([type=checkbox]),select{display:block;margin-top:5px;width:100%;padding:8px 10px;background:var(--secondary-background-color);border:1px solid var(--divider-color);border-radius:8px}
  input[type=checkbox]{width:21px;height:21px;min-height:21px;accent-color:var(--primary-color);flex:none;margin:0}
  button{border:1px solid var(--primary-color);background:transparent;color:var(--primary-color);padding:8px 16px;cursor:pointer;border-radius:22px}
  button.primary{background:var(--primary-color);color:var(--text-primary-color,#fff)}
  button:disabled,input:disabled,select:disabled{opacity:.55;cursor:default}
  :focus-visible{outline:2px solid var(--primary-color);outline-offset:3px}
  footer{margin-top:14px;position:sticky;bottom:6px;padding:12px;z-index:1}
  [role=status]{flex:1;min-width:140px;overflow-wrap:anywhere}
  [role=alert]{color:var(--error-color);flex-basis:100%}
  @media(max-width:540px){details{padding:13px}footer{bottom:0;gap:8px}footer button{flex:auto}}
`;

export class CameraSettings {
  constructor(panel,host) {
    this.panel=panel;
    this.root=host.attachShadow({mode:"open"});
    this.edits=new Map();
    this.request=0;
    this.view="device";
    this.expanded=new Map();
    this.cards=new Map();
    this.ui={};
  }

  get ha(){return this.panel.ha;}
  get language(){return this.panel.language;}
  get dirty(){return this.edits.size>0 || this.audioDirty;}
  t(key){
    return labels[this.language][key] ?? this.ui[this.language]?.options.error[key] ?? labels.en[key] ?? key;
  }

  async load(){
    const token=++this.request;
    this.data=null;
    this.message=null;
    this.edits.clear();
    this.audioDirty=false;
    this.root.replaceChildren(node("p",this.t("loading")));
    try{
      const data=await this.panel.api("settings");
      if(token!==this.request)return;
      this.data=data;
      this.audio={...data.audio};
      this.notice=null;
      await this.localize();
    }catch(error){
      if(token===this.request)this.failed();
    }
  }

  failed(){
    this.root.replaceChildren(node("style",style),node("p",this.t("loadFailed")),button(this.t("retry"),()=>this.load()));
  }

  async localize(){
    const lang=this.language;
    if(!this.data)return;
    try{
      if(!this.ui[lang]){
        const response=await fetch("/reolink_direct_static/locale/"+lang+".json?v=071",{cache:"no-cache"});
        if(!response.ok)throw Error();
        this.ui[lang]=await response.json();
      }
      if(lang===this.language && this.data)this.render();
    }catch(error){
      if(lang===this.language && this.data)this.failed();
    }
  }

  show(view){
    if(this.view!==view){
      this.view=view;
      this.notice=(view==="audio"?this.audioDirty:this.edits.size)?"pending":null;
    }
    if(this.data && this.ui[this.language])this.render();
  }

  render(){
    // Capture open flags before replacing translated controls, even before a toggle event.
    for(const [key,card] of this.cards)this.expanded.set(key,card.open);
    this.cards.clear();
    this.root.host.lang=this.language;
    this.strings=this.ui[this.language];
    this.controls=new Map();
    this.root.replaceChildren(node("style",style));
    this.grid=node("div",undefined,"grid");
    this.message=node("span");
    this.root.append(this.grid);
    if(this.view==="audio")this.renderAudio();
    else this.renderCamera();
    const footer=node("footer");
    this.root.append(footer);
    if(this.view==="audio"){
      this.save=button(this.t("save"),()=>this.saveAudio());
      this.save.className="primary";
      this.revert=button(this.t("revert"),()=>{
        this.audio={...this.data.audio};
        this.notice=null;
        this.audioDirty=false;
        this.render();
      });
      footer.append(this.save,this.revert);
    }
    footer.append(this.message,button(this.t("retry"),()=>{
      if(this.saving)return;
      if(!this.dirty||confirm(this.t("unsaved")))this.load();
    }));
    this.sync();
    this.feedback(this.notice);
  }

  feedback(key,error=false){
    this.notice=key;
    this.message.setAttribute("role",error?"alert":"status");
    this.message.textContent=key?this.t(key):"";
  }

  section(title,expanded=true){
    const card=node("details");
    card.open=this.expanded.get(title) ?? expanded;
    card.append(node("summary",this.t(title)));
    this.cards.set(title,card);
    this.grid.append(card);
    return card;
  }

  row(card,title,input){
    const row=node("div",undefined,"control"), label=node("label");
    if(input.type==="checkbox")label.append(input,node("span",title));
    else label.append(node("span",title),input);
    row.append(label);
    card.append(row);
    return row;
  }

  renderCamera(){
    this.root.prepend(node("p",this.t("available")));
    for(const item of this.data.controls){
      const domain=item.id.split(".")[0];
      if(domain==="sensor")continue;
      const [tab,group]=category(domain,item.key);
      if(tab!==this.view)continue;
      const card=this.cards.get(group) ?? this.section(group);
      const state=this.ha.states[item.id];
      const translation=this.strings.entity[domain]?.[item.key]?.name;
      const title=translation ?? state?.attributes.friendly_name ?? item.key;
      const attrs=state?.attributes||{};
      const current=this.edits.get(item.id) ?? state?.state;
      let input;
      if(domain==="switch")input=toggle(current==="on");
      else if(domain==="select")input=choices(Object.fromEntries((attrs.options||[]).map(k=>[k,k])),current);
      else input=numeric(Number.isFinite(Number(current))?current:"",attrs.min,attrs.max,attrs.step||1);
      const row=this.row(card,title+(attrs.unit_of_measurement?" ("+attrs.unit_of_measurement+")":""),input);
      const apply=button(this.t("apply"),()=>this.apply(item.id));
      row.append(apply);
      this.controls.set(item.id,{input,apply,domain});
      input.oninput=()=>{
        this.edits.set(item.id,input.type==="checkbox"?(input.checked?"on":"off"):input.value);
        this.feedback("pending");
        this.sync();
      };
      if(item.key.endsWith("_interval"))card.append(node("small",this.t("interval")));
    }
    if(!this.cards.size)this.grid.append(node("p",this.t("empty")));
  }

  sync(){
    if(!this.data || !this.message || this.root.host.hidden)return;
    this.grid.inert=!!this.saving;
    if(this.view==="audio"){
      this.save.disabled=this.revert.disabled=!!this.saving || !this.audioDirty;
      return;
    }
    for(const [id,{input,apply,domain}] of this.controls){
      const state=this.ha.states[id];
      const offline=!state || state.state==="unavailable" || state.state==="unknown";
      if(!this.edits.has(id) && state){
        if(domain==="switch")input.checked=state.state==="on";
        else if(input.value!==state.state)input.value=offline?"":state.state;
      }
      input.disabled=offline||!!this.saving;
      apply.disabled=input.disabled||!this.edits.has(id);
      apply.textContent=this.t(offline?"offline":"apply");
    }
  }

  async apply(id){
    const {domain,input}=this.controls.get(id);
    if(this.saving||input.disabled||!this.edits.has(id))return;
    if(!input.checkValidity()){
      input.closest("details").open=true;
      input.reportValidity();
      return;
    }
    const value=this.edits.get(id);
    const service=domain==="switch"?"turn_"+value:domain==="select"?"select_option":"set_value";
    const data=domain==="switch"?{}:domain==="select"?{option:value}:{value:Number(value)};
    this.saving=true;
    this.sync();
    try{
      await this.ha.callService(domain,service,{...data,entity_id:id});
      this.edits.delete(id);
      this.feedback("applied");
    }catch(error){this.feedback("failed",true);}
    finally{this.saving=false;this.sync();}
  }

  renderAudio(){
    const config=this.strings.options.step.init;
    const active=this.data.controls.find(item=>item.key==="audio_level");
    this.root.prepend(node("p",config.description));
    this.fields=new Map();
    for(const [section,keys] of Object.entries(groups)){
      const card=this.section(section,section==="sound" || Boolean(this.audio.listen && this.audio[keys[0]]));
      if(section==="sound" && this.data.shared)card.append(node("p",this.t("shared")));
      for(const key of keys){
        const value=this.audio[key];
        let input;
        if(typeof value==="boolean")input=toggle(value);
        else if(this.data.limits[key]){
          const [,min,max]=this.data.limits[key];
          input=numeric(value,min,max);
        }else if(key==="words"){
          input=node("textarea");
          input.rows=3;
          input.maxLength=1300;
          input.value=value;
        }else{
          let options;
          if(key==="language")options=this.strings.selector.speech_language.options;
          else if(key==="audio_source")options={"":this.t(this.data.rtsp?"own":"ownStream"),...this.data.sources};
          else options={"":this.t("none"),...this.data.engines};
          input=choices(options,value);
        }
        input.name=key;
        input.oninput=()=>{
          this.audio[key]=input.type==="checkbox"?input.checked:input.value;
          this.audioDirty=Object.keys(this.audio).some(k=>String(this.audio[k])!==String(this.data.audio[k]));
          this.feedback(this.audioDirty?"pending":null);
          this.sync();
        };
        this.row(card,config.data[key],input);
        this.fields.set(key,input);
      }
      if(section==="sound"){
        if(!this.data.rtsp && !this.data.shared)card.append(node("p",this.t("noSource")));
        if(active){
          const level=toggle(active.enabled);
          this.row(card,this.t("level"),level);
          level.onchange=()=>this.setLevel(active,level);
          card.append(node("small",this.t("levelHint")));
        }
      }
      if(section==="speech"){
        if(!Object.keys(this.data.engines).length)card.append(node("p",this.t("noEngine")));
        card.append(node("small",this.t("speechHint")));
      }
    }
  }

  async setLevel(item,input){
    if(this.saving){
      input.checked=item.enabled;
      return;
    }
    const requested=input.checked;
    this.saving=true;
    this.sync();
    try{
      await this.ha.callWS({type:"config/entity_registry/update",entity_id:item.id,
        disabled_by:requested?null:"user"});
      item.enabled=requested;
      this.feedback("applied");
    }catch(error){
      input.checked=item.enabled;
      this.feedback("failed",true);
    }finally{this.saving=false;this.sync();}
  }

  async saveAudio(){
    if(this.saving || !this.audioDirty)return;
    const audio={...this.audio};
    for(const [key,input] of this.fields){
      if(!input.checkValidity()){
        const card=input.closest("details");
        if(card)card.open=true;
        this.feedback("invalid",true);
        input.focus();
        input.reportValidity();
        return;
      }
      if(this.data.limits[key])audio[key]=Number(input.value);
    }
    this.saving=true;
    this.feedback("saving");
    this.sync();
    try{
      const saved=await this.panel.api("save_audio",{audio,previous:this.data.audio});
      this.data.audio=saved;
      this.audio={...saved};
      this.audioDirty=false;
      this.notice="saved";
      this.render();
    }catch(error){
      const code=error?.code;
      this.feedback(code==="conflict" || Object.hasOwn(this.strings.options.error,code)?code:"failed",true);
    }finally{this.saving=false;this.sync();}
  }
}
