// Home Assistant supplies the authenticated connection and the active theme.
class ReolinkRooms extends HTMLElement {
  set hass(value) {
    this.ha = value;
    if (!this.shadowRoot) this.start();
    else this.shadowRoot.querySelector("ha-menu-button").hass = value;
  }

  async start() {
    const root = this.attachShadow({mode:"open"});
    root.innerHTML = `
      <style>
        details{margin:12px 0}summary{cursor:pointer;color:var(--primary-color);font-weight:500}#advice{border-left:3px solid var(--primary-color);padding:4px 12px;color:var(--primary-text-color)}#profile{max-width:100%}#sheet{color:var(--primary-color)}
        :host{display:block;background:var(--primary-background-color);color:var(--primary-text-color);height:100%;overflow:auto;font:var(--ha-font-body-medium,15px system-ui)}
        header{display:flex;align-items:center;gap:14px;padding:12px 18px;font-size:20px;background:var(--card-background-color);border-bottom:1px solid var(--divider-color)}
        main{max-width:1180px;margin:auto;padding:20px;display:grid;grid-template-columns:1.55fr 1fr;gap:16px;align-items:start}
        section{background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:var(--ha-card-border-radius,14px);padding:18px;min-width:0}
        .row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
        .wide{grid-column:1/-1}
        h2{font-size:18px;margin:0 0 12px;font-weight:500}
        p,label,small{color:var(--secondary-text-color);line-height:1.5}
        label{display:block;flex:1;min-width:90px;font-size:14px}
        input,select,button{box-sizing:border-box;font:inherit;color:inherit;padding:10px;border:1px solid var(--divider-color);border-radius:9px;background:var(--card-background-color)}
        input:not([type=checkbox]),select{display:block;width:100%;margin:4px 0 10px;color:var(--primary-text-color)}
        input[type=checkbox]{accent-color:var(--primary-color);width:18px;height:18px;margin:0}
        button{cursor:pointer;color:var(--primary-color);font-weight:500}
        button:disabled{opacity:.55;cursor:default}
        .primary{background:var(--primary-color);color:var(--text-primary-color,#fff);border:none}
        #photo,#plan{display:block;width:100%;height:auto;border-radius:8px;cursor:crosshair;touch-action:manipulation}
        #photo[hidden]{display:none}
        #empty{padding:42px 12px;background:var(--secondary-background-color);text-align:center;border-radius:8px}
        #status{min-height:22px;color:var(--primary-text-color);margin:0;overflow-wrap:anywhere}
        #types{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:7px;margin:10px 0}
        #types label{display:flex;align-items:center;gap:8px}
        #zones div{display:flex;justify-content:space-between;align-items:center;gap:6px;margin:6px 0;overflow-wrap:anywhere}
        #remove{color:var(--error-color);margin-left:auto}
        @media(max-width:800px){main{grid-template-columns:1fr;padding:10px}section{padding:13px}.row button{font-size:14px}}
      </style>
      <header><ha-menu-button></ha-menu-button>Räume einmessen</header>
      <main>
        <section class="wide"><div class="row"><label>Kamera<select id="camera"></select></label>
        <button id="auto" class="primary">Automatisch einmessen</button><button id="load">Kamerabild laden</button><button id="scan">Jetzt prüfen</button></div>
        <p id="status" role="status">Kameras werden geladen …</p></section>
        <section class="wide">
          <h2>Objektiv und Montage</h2>
          <div class="row"><label>Reolink-Profil<select id="profile"></select></label>
            <label>Höhe der Linse (m)<input id="height" type="number" step="0.01" min="0.1" max="30" placeholder="Boden bis Objektivmitte"></label>
            <label>Neigung nach unten (°)<input id="tilt" type="number" min="0" max="90" step="0.1" placeholder="0 waagerecht · 90 senkrecht"></label>
          </div>
          <p id="cameraInfo"></p>
          <details><summary>Neigung über einen Bodenpunkt bestimmen</summary>
            <p>Lade das Bild und suche das Fadenkreuz in der Mitte. Ist dort freier Boden sichtbar? Miss am Boden vom Lot unter dem Objektiv bis zu diesem Punkt.</p>
            <div class="row"><label>Bodenabstand zur Bildmitte (m)<input id="distance" type="number" step="any" min="0" max="100"></label>
              <button id="derive">Neigung übernehmen</button></div>
          </details>
          <details><summary>Bildwinkel und Feineinstellung</summary>
            <div class="row"><label>Horizontal (°)<input id="hfov" type="number" min="5" max="165" step="any"></label>
            <label>Vertikal (°)<input id="vfov" type="number" min="5" max="165" step="any"></label>
            <label>Bilddrehung (°)<input id="roll" type="number" min="-45" max="45" step="0.1" value="0"></label>
            <label>Randkorrektur<input id="radial" type="number" min="-0.08" max="0.15" step="0.005" value="0"></label></div>
            <p>Bildwinkel des aktuellen Zooms verwenden. Fällt eine waagerechte Linie im Bild nach rechts ab, ist die Bilddrehung positiv. Randkorrektur ohne Vergleichsmessung bei 0 lassen.</p>
            <a id="sheet" target="_blank" rel="noopener noreferrer">Reolink-Datenblatt</a>
          </details>
          <div class="row"><button id="estimate">Maße aus vier Ecken schätzen</button><button id="checkLens">Maße vergleichen</button></div>
          <p id="advice" role="status"></p>
          <details><summary>Genauigkeit verbessern</summary>
            <ol>
              <li>Miss senkrecht vom Boden bis zur Objektivmitte. Die Neigung der Blickrichtung zur Waagerechten messen. Eine senkrecht nach unten gerichtete Kamera hat 90°.</li>
              <li>Vier Punkte auf einer ebenen, rechteckigen Bodenfläche weit auseinander setzen. Bildränder, verdeckte Füße und den Horizont meiden.</li>
              <li>Eine bekannte Breite und Tiefe eintragen und „Maße vergleichen“ wählen. Gemessene Längen haben beim Speichern Vorrang. Mit einem weiteren bekannten Bodenpunkt gegenprüfen.</li>
              <li>Bei Schwenk, Zoom, Bildzuschnitt oder geänderter Montage die Einmessung wiederholen. Die Kamera auf die gleiche Position zurückstellen und automatische Verfolgung prüfen.</li>
            </ol>
          </details>
        </section>
        <section><h2>Bodenfläche</h2>
          <div id="empty">Lade ein Bild der gewählten Kamera, um die Ecken zu setzen.</div>
          <canvas id="photo" hidden></canvas>
          <p id="hint"></p>
          <div class="row" id="corners" hidden></div>
          <div class="row"><button id="undo">Letzten Punkt entfernen</button><button id="reset">Neu markieren</button><button id="revert">Entwurf verwerfen</button></div>
          <p>Die Automatik schlägt eine sichtbare Teilfläche vor. Prüfe, ob die Punkte auf dem Boden liegen. Alternativ: vier Ecken eines Rechtecks manuell setzen. Die erste Ecke ist links oben im Grundriss. Weiter im Uhrzeigersinn: rechts oben, rechts unten, links unten.</p>
          <h2>Erkennung</h2><div id="types"></div>
        </section>
        <section><h2>Grundriss</h2>
          <label>Raum oder Messfläche<input id="name" maxlength="34"></label>
          <label><input id="relative" type="checkbox"> Relative Positionen (0–100 %)</label>
          <p id="unitHint"></p>
          <div class="row" id="metres"><label>Breite (m)<input id="width" type="number" step="0.01" min="0.25" max="100"></label>
          <label>Tiefe (m)<input id="depth" type="number" step="0.01" min="0.25" max="100"></label></div>
          <canvas id="plan" width="700" height="480" aria-label="Bereich auf dem Grundriss wählen"></canvas>
          <p>Gib einen Namen und Radius ein. Tippe dann auf den Mittelpunkt des Bereichs im Plan.</p>
          <div class="row"><label>Bereich<input id="zone" placeholder="z. B. Esstisch" maxlength="34"></label>
          <label>Radius (<span id="unit">m</span>)<input type="number" id="radius" value="0.75" min="0.1" max="100" step="0.05"></label></div>
          <div id="zones"></div>
          <div class="row"><button id="save" class="primary">Speichern</button><button id="remove">Einmessung löschen</button></div>
        </section>
      </main>`;
    this.el = id => root.getElementById(id);
    root.querySelector("ha-menu-button").hass = this.ha;
    const el = this.el;
    el("camera").onchange = () => this.choose();
    el("profile").onchange = () => {this.profileEdited=true;this.applyProfile(el("profile").value);this.opticsChanged();};
    for (const id of ["height","tilt","roll","radial","hfov","vfov"]) {
      el(id).oninput = () => {
        if(id==="hfov" || id==="vfov"){this.profileEdited=true;this.applyProfile("manual",true);}
        this.opticsChanged();
      };
    }
    el("derive").onclick=()=>{
      const h=el("height"),d=el("distance");
      if(!h.value || !h.checkValidity() || d.value==="" || !d.checkValidity())
        return this.status("Bitte Höhe und Abstand zum Bodenpunkt in der Bildmitte eingeben.");
      el("tilt").value=(Math.atan2(+h.value,+d.value)*180/Math.PI).toFixed(1);
      this.opticsChanged();
      this.status("Aus dem Bodenabstand berechnete Neigung: "+el("tilt").value+"°.");
    };
    el("estimate").onclick=()=>this.action(()=>this.measure(true));
    el("checkLens").onclick=()=>this.action(()=>this.measure(false));
    el("auto").onclick = () => this.action(async () => {
      if (this.points.length && !confirm("Bisherige Eckpunkte im Entwurf durch einen neuen Vorschlag ersetzen? Erst Speichern ändert die Einmessung.")) {
        this.status("Bisherige Punkte beibehalten.");
        return;
      }
      this.status("Kamerabild wird geladen und lokal ausgewertet …");
      const data = await this.api("auto");
      await this.usePhoto(data);
      this.selected = null;
      if (data.points.length !== 4) {
        this.status("Keine eindeutige Bodenfläche gefunden. Ecken manuell markieren oder bei besserem Licht erneut versuchen.");
        return;
      }
      this.points = data.points;
      this.pendingFit=true;
      this.dirty();
      if (!el("name").value.trim()) el("name").value = this.camera.name.slice(0,34);
      if (el("height").value || el("tilt").value) {
        await this.measure(true);
        return;
      }
      if (!el("width").value || !el("depth").value) {
        el("relative").checked = true;
        this.setUnits();
      }
      this.dirty();
      this.status("Vorschlag für eine freie Teilfläche. Prüfe alle vier Ecken und vorhandene Bereiche vor dem Speichern.");
    });
    el("relative").onchange = () => {
      this.pendingFit=true;
      if (this.zones.length && !confirm("Beim Wechsel der Einheit werden die Bereiche im Entwurf entfernt. Fortfahren?")) {
        el("relative").checked = !el("relative").checked;
        return;
      }
      this.zones=[];
      this.setUnits();
      this.dirty();
    };
    el("load").onclick = () => this.action(async () => {
      await this.usePhoto(await this.api("frame"));
      this.paint();
      this.status("Bild geladen. Prüfe das vorgeschlagene Objektiv und die Bodenecken.");
    });
    el("photo").onclick = e => {
      if (this.busy) return;
      this.pendingFit=true;
      if (this.selected != null) {
        this.points[this.selected] = this.relative(e);
        this.selected = null;
        this.dirty();
      } else if (this.points.length < 4) {
        this.points.push(this.relative(e));
        this.dirty();
      }
    };
    el("undo").onclick = () => {this.pendingFit=true;this.selected=null;this.points.pop(); this.dirty();};
    el("reset").onclick = () => {this.pendingFit=true;this.selected=null;this.points = []; this.dirty();};
    el("revert").onclick = () => {
      const currentPhoto = this.photo;
      this.choose();
      this.photo = currentPhoto;
      this.paint();
      this.status("Entwurf verworfen.");
    };
    for (const id of ["width","depth","name","types"]) el(id).oninput = () => this.dirty();
    el("plan").onclick = e => {
      if (this.busy || !+el("width").value || !+el("depth").value) return;
      const [x,y] = this.relative(e);
      const {scale,left,top} = this.geometry();
      const a = (x*700-left)/scale, b = (y*480-top)/scale;
      const name = el("zone").value.trim(), radius = +el("radius").value;
      if (!name || !Number.isFinite(radius) || radius<0.1 || radius>100) return this.status("Bitte Bereichsnamen und Radius eingeben.");
      if (!(a>=0 && a<=+el("width").value && b>=0 && b<=+el("depth").value)) return this.status("Bitte innerhalb der Fläche tippen.");
      this.zones.push({name, x:+a.toFixed(2), y:+b.toFixed(2), radius});
      el("zone").value = "";
      this.dirty();
    };
    el("save").onclick = () => this.action(async () => {
      const room = {relative:el("relative").checked, name:el("name").value.trim(), width:+el("width").value, depth:+el("depth").value,
        points:this.points, zones:this.zones, classes:[...el("types").querySelectorAll(":checked")].map(c=>+c.value)};
      if (!room.name || room.points.length!==4 || !room.classes.length || !room.width || !room.depth)
        return this.status("Name, beide Maße, vier Ecken und mindestens eine Erkennungsart angeben.");
      if(el("height").value || el("tilt").value){
        room.optics=this.optics();
        if (this.pendingFit && !room.relative)
          return this.status("Nach Änderungen zuerst Maße neu schätzen oder gemessene Maße vergleichen.");
      }
      await this.api("save",{room});
      this.camera.room = structuredClone(room);
      this.edited = false;
      this.paint();
      this.status("Gespeichert. „Jetzt prüfen“ aktualisiert den Grundriss.");
    });
    el("scan").onclick = () => this.action(async ()=>{
      this.hits = await this.api("scan");
      this.paint();
      this.status(this.hits.map(h=>h.type+" · "+h.x+" / "+h.y+" "+el("unit").textContent+" "+h.zones.join(", ")).join("  |  ") || "Keine Treffer auf der eingemessenen Fläche.");
    });
    el("remove").onclick = () => this.action(async ()=>{
      if (!confirm("Einmessung und Bereiche dieser Kamera löschen?")) return;
      await this.api("clear");
      this.camera.room = null;
      this.choose();
    });
    await this.action(async ()=>{
      const data = await this.api("list");
      this.cameras = data.cameras;
      this.classes = data.classes;
      this.catalog = data.profiles;
      for(const cam of data.cameras) el("camera").add(new Option(cam.name,cam.key));
      if(data.cameras.length) this.choose();
      else this.status("Keine Kamera geladen. Richte zuerst eine Kamera in Reolink Direct ein.");
    });
  }

  api(action, extra={}) {
    return this.ha.callWS({type:"reolink_direct/room", action, ...(this.camera?{key:this.camera.key}:{}), ...extra});
  }

  async action(fn) {
    if(this.busy) return;
    this.busy=true;
    const fields = this.shadowRoot.querySelectorAll("button,input,select");
    fields.forEach(f=>f.disabled=true);
    this.status("Bitte warten …");
    try {await fn();} catch(err){this.status(err.message || "Kamera nicht erreichbar.");}
    finally {this.busy=false;fields.forEach(f=>f.disabled=false);this.paint();}
  }

  status(msg){this.el("status").textContent=msg;}
  dirty(){this.edited=true;this.hits=[];this.status("Änderungen noch nicht gespeichert.");this.paint();}
  relative(event){
    const box=event.target.getBoundingClientRect();
    return [(event.clientX-box.left)/box.width,(event.clientY-box.top)/box.height];
  }

  choose(){
    const el=this.el;
    if(this.edited && this.camera && this.camera.key!==el("camera").value && !confirm("Ungespeicherte Einmessung verwerfen?")){el("camera").value=this.camera.key;return;}
    this.camera=this.cameras.find(c=>c.key===el("camera").value);
    const room=structuredClone(this.camera.room);
    this.profiles=this.catalog;
    this.aspect=room?.optics?.aspect ?? 16/9;
    this.profileEdited=false;
    this.pendingFit=false;
    this.frameSize="";
    el("distance").value="";
    el("profile").replaceChildren();
    for(const [key,p] of Object.entries(this.profiles)) el("profile").add(new Option(p.title,key));
    this.applyProfile(room?.optics?.profile || this.camera.camera.preset);
    for(const field of ["height","tilt","hfov","vfov","roll","radial"]){
      if(room?.optics) el(field).value=room.optics[field] ?? "";
      else if(!["hfov","vfov"].includes(field)) el(field).value=["roll","radial"].includes(field)?0:"";
    }
    this.describeLens();
    this.points=room?.points || [];
    this.zones=room?.zones || [];
    this.hits=[];
    this.edited=false;
    this.photo=null;
    this.selected=null;
    el("name").value=room?.name || "";
    el("width").value=room?.width || "";
    el("depth").value=room?.depth || "";
    el("relative").checked=!!room?.relative;
    this.setUnits();
    el("zone").value="";
    el("types").replaceChildren();
    for(const [id,title] of Object.entries(this.classes)){
      const label=document.createElement("label"), box=document.createElement("input");
      box.type="checkbox";box.value=id;box.checked=(room?.classes || [0]).includes(+id);
      label.append(box,document.createTextNode(title));el("types").append(label);
    }
    this.status(room?"Einmessung geladen. Zum Prüfen ist kein neues Kalibrierbild nötig.":"Noch keine Einmessung gespeichert.");
    this.paint();
  }

  async usePhoto(data){
      const frame = new Image();
      frame.src = "data:image/jpeg;base64," + data.picture;
      await frame.decode();
      this.photo = frame;
      const [w,h] = data.resolution;
      const changed = Math.abs(this.aspect-w/h)>.02 && !!this.camera.room?.optics;
      this.aspect = w/h;
      if(changed || (this.camera.room?.optics && data.zoom && data.preset!==this.camera.room.optics.profile)){
        this.pendingFit=true;
        this.dirty();
      }
      this.camera.camera.zoom=data.zoom;
      this.camera.camera.preset=data.preset;
      this.profiles = data.profiles;
      const preset = data.preset;
      if (!this.profileEdited && !this.camera.room?.optics) this.applyProfile(preset);
      else if(this.profileEdited && this.el("profile").value==="argus4") this.applyProfile("argus4");
      this.describeLens(w+" × "+h);
  }

  applyProfile(id, keep=false){
    const el=this.el, data=this.profiles[id] || this.profiles.manual;
    el("profile").value=this.profiles[id] ? id : "manual";
    if(!keep){
      el("hfov").value=data.hfov ?? "";
      el("vfov").value=data.vfov ?? "";
    }
    el("sheet").hidden=!data.url;
    el("sheet").href=data.url || "#";
    this.describeLens();
  }

  describeLens(size){
    if(size) this.frameSize=size;
    const el=this.el, cam=this.camera.camera;
    el("cameraInfo").textContent=[cam.model,cam.hardware,cam.zoom,this.frameSize,
      el("hfov").value && el("vfov").value ? el("hfov").value+"° × "+el("vfov").value+"°" : "Bildwinkel der Gerätevariante ergänzen oder Automatik starten"
    ].filter(Boolean).join(" · ");
    const id=el("profile").value;
    const tips=["Höhe und Neigung sind optional. Mit beiden Angaben schätzt die Automatik die markierte Fläche in Metern."];
    if(id==="manual")tips.push("Kein eindeutiges Profil. Bildwinkel passend zur Auflösung und zum Zoom aus dem Datenblatt übernehmen.");
    if(id==="argus4")tips.push("Näherung aus 122° diagonal. Die Auflösung allein belegt die Gerätevariante nicht. Mit einer bekannten Strecke vergleichen.");
    if(["811w","811t","e1w","e1t"].includes(id))tips.push("Zoomstellung prüfen. Bei Zwischenstufen aktuelle Bildwinkel eintragen.");
    if(["830","e1w","e1t"].includes(id))tips.push("Schwenkposition fixieren und automatische Verfolgung prüfen.");
    if(this.camera.room?.optics && this.photo && Math.abs(this.photo.width/this.photo.height-this.camera.room.optics.aspect)>.02)
      tips.push("Das Seitenverhältnis hat sich geändert. Bildausschnitt und Eckpunkte neu prüfen.");
    if(this.camera.room?.optics && cam.zoom && this.camera.room.optics.profile!==cam.preset)
      tips.push("Gespeicherte Optik und Zoom-Vorschlag unterscheiden sich. Aktuelle Zoomposition prüfen.");
    if(this.camera.room?.optics && this.photo && this.camera.room.optics.profile!=="manual" && cam.preset!=="manual" && this.camera.room.optics.profile!==cam.preset)
      tips.push("Das aktuelle Kameraprofil weicht vom gespeicherten ab. Variante vor dem Speichern kontrollieren.");
    el("advice").textContent=tips.join(" ");
  }

  opticsChanged(){
    this.pendingFit=true;
    this.describeLens();
    this.dirty();
    this.status("Einstellungen geändert. Schätzung oder Kontrollmessung wiederholen.");
  }

  optics(){
    const settings={profile:this.el("profile").value,aspect:this.aspect};
    for(const key of ["height","tilt","hfov","vfov","roll","radial"]){
      const f=this.el(key);
      if(f.value==="" || !Number.isFinite(+f.value) || +f.value<+f.min || +f.value>+f.max)throw Error("Bitte Höhe, Neigung und beide Bildwinkel im gültigen Bereich angeben.");
      settings[key]=+f.value;
    }
    return settings;
  }

  async measure(apply){
    const el=this.el;
    if(this.points.length!==4)throw Error("Zuerst vier Bodenecken markieren oder die Automatik verwenden.");
    const optics=this.optics();
    const result=await this.api("optical",{points:this.points,optics});
    const fmt=n=>n.toLocaleString("de-DE",{maximumFractionDigits:2});
    const tips=[...result.hints];
    if(result.width<.25 || result.depth<.25)
      throw Error("Fläche zu klein. Größeres Bodenrechteck markieren.");
    if(apply){
      if(this.zones.length && !confirm("Die neue Messfläche ändert den Bezug der Bereiche. Bereiche im Entwurf entfernen und fortfahren?")){
        this.status("Bisherige Bereiche beibehalten. Bitte die Messfläche prüfen.");
        return;
      }
      this.zones=[];
      this.points=result.points;
      el("relative").checked=false;
      this.setUnits();
      el("width").value=result.width;
      el("depth").value=result.depth;
      this.dirty();
      this.status("Rechteck auf der Bodenebene geschätzt. Prüfe die angepassten Ecken vor dem Speichern.");
    } else {
      if(el("relative").checked || !(+el("width").value>0 && +el("depth").value>0))
        throw Error("Prozent abwählen und beide gemessenen Seiten eingeben.");
      const dw=result.edges[0]-Number(el("width").value), dd=result.edges[1]-Number(el("depth").value);
      tips.unshift("Differenz zur Eingabe (Schätzung minus Messung): Breite "+fmt(dw)+" m, Tiefe "+fmt(dd)+" m.");
      if(Math.max(Math.abs(dw/+el("width").value), Math.abs(dd/+el("depth").value))>.10)
        tips.push("Über 10 % Abweichung. Höhe, Neigung und Bildwinkel prüfen. Die eingegebenen Maße bleiben erhalten.");
      this.status("Kontrollmessung abgeschlossen. Eingetragene Maße beibehalten.");
    }
    this.pendingFit=false;
    el("advice").textContent=[
      "Seiten 1–2 / 2–3 / 3–4 / 4–1 vor der Anpassung: "+result.edges.map(fmt).join(" / ")+" m.",
      "Gegenüberliegende Kanten weichen um bis zu "+fmt(result.mismatch)+" % ab.",
      result.tilt_effect==null?"Bei 1° weniger Neigung liegt eine Ecke am Horizont.":"1° weniger Neigung verschiebt die Bodenentfernung an den Ecken um bis zu "+fmt(result.tilt_effect)+" m.",
      ...tips
    ].join(" ");
  }

  setUnits(){
    const el = this.el, relative = el("relative").checked;
    el("metres").hidden = relative;
    el("metres").style.display = relative ? "none" : "flex";
    el("unit").textContent = relative ? "%" : "m";
    el("unitHint").textContent = relative ? "Links oben 0 / 0 %, rechts unten 100 / 100 %. Für Meterwerte den Haken entfernen und die markierten Strecken 1–2 und 2–3 messen." : "Breite: Ecke 1 bis 2. Tiefe: Ecke 2 bis 3.";
    el("radius").value = relative ? 12 : 0.75;
    for (const id of ["width","depth"]) {
      el(id).value = relative ? 100 : this.camera.room?.relative ? "" : this.camera.room?.[id] ?? "";
    }
  }

  geometry(){
    const w=+this.el("width").value,d=+this.el("depth").value;
    const scale=Math.min(620/w,410/d);
    return {scale,left:(700-w*scale)/2,top:(480-d*scale)/2};
  }

  paint(){
    const el=this.el;
    if(!this.camera){this.shadowRoot.querySelectorAll("button,input,select").forEach(f=>f.disabled=true);return;}
    el("revert").disabled=this.busy || !this.edited;
    el("estimate").disabled=el("checkLens").disabled=this.busy || this.points.length!==4;
    el("scan").disabled=this.busy || !this.camera.room || this.edited;
    el("remove").disabled=this.busy || !this.camera.room;
    el("undo").disabled=el("reset").disabled=this.busy || !this.points.length;
    const canvas=el("photo");
    canvas.hidden=!this.photo;el("empty").hidden=!!this.photo;
    el("hint").textContent=this.points.length===4?"Alle vier Punkte gesetzt.":("Nächste Ecke: "+["links oben","rechts oben","rechts unten","links unten"][this.points.length]);
    el("corners").replaceChildren();
    if (this.photo && this.points.length===4) {
      el("hint").textContent=this.selected==null?"Zum Korrigieren eine Ecke wählen und im Bild neu setzen.":"Neue Position für Ecke "+(this.selected+1)+" im Bild antippen.";
      for (let i=0;i<4;i++){
        const key=document.createElement("button");
        key.textContent="Ecke "+(i+1);
        key.classList.toggle("primary",this.selected===i);
        key.disabled=this.busy;
        key.onclick=()=>{this.selected=this.selected===i?null:i;this.paint();};
        el("corners").append(key);
      }
    }
    el("corners").hidden=!el("corners").childElementCount;
    el("corners").style.display=el("corners").hidden?"none":"flex";
    if(this.photo){
      canvas.width=this.photo.width;canvas.height=this.photo.height;
      const ctx=canvas.getContext("2d");
      ctx.drawImage(this.photo,0,0);
      const cx=canvas.width/2, cy=canvas.height/2;
      ctx.beginPath();ctx.moveTo(cx-15,cy);ctx.lineTo(cx+15,cy);ctx.moveTo(cx,cy-15);ctx.lineTo(cx,cy+15);
      ctx.strokeStyle="#000";ctx.lineWidth=5;ctx.stroke();
      ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.stroke();
      ctx.strokeStyle="#00d9ff";ctx.lineWidth=4;ctx.beginPath();
      this.points.forEach(([x,y])=>ctx.lineTo(x*canvas.width,y*canvas.height));
      if(this.points.length===4){ctx.closePath();ctx.fillStyle="#00b8ff33";ctx.fill();}
      ctx.stroke();
      this.points.forEach(([x,y],i)=>{
        ctx.fillStyle=this.selected===i?"#b64f08":"#006bb5";ctx.beginPath();ctx.arc(x*canvas.width,y*canvas.height,17,0,Math.PI*2);ctx.fill();
        ctx.fillStyle="white";ctx.font="bold 21px sans-serif";ctx.textAlign="center";ctx.fillText(String(i+1),x*canvas.width,y*canvas.height+7);
      });
    }
    el("zones").replaceChildren();
    this.zones.forEach((zone,i)=>{
      const row=document.createElement("div"),del=document.createElement("button");
      del.textContent="Entfernen";del.onclick=()=>{this.zones.splice(i,1);this.dirty();};
      row.append(document.createTextNode(zone.name+" · "+zone.radius+" "+el("unit").textContent),del);el("zones").append(row);
    });
    const ctx=el("plan").getContext("2d");
    ctx.fillStyle="#eff5f8";ctx.fillRect(0,0,700,480);
    ctx.font="23px sans-serif";ctx.textAlign="center";ctx.fillStyle="#31516a";
    const {scale,left,top}=this.geometry();
    if(!(left>=0 && top>=0 && scale>0 && isFinite(scale))){ctx.fillText("Breite und Tiefe eingeben",350,240);return;}
    ctx.strokeStyle="#45657d";ctx.lineWidth=4;ctx.strokeRect(left,top,700-2*left,480-2*top);
    for(const z of this.zones){
      const x=left+scale*z.x,y=top+scale*z.y;
      ctx.beginPath();ctx.arc(x,y,scale*z.radius,0,Math.PI*2);ctx.fillStyle="#008da622";ctx.fill();ctx.strokeStyle="#26869b";ctx.stroke();
      ctx.fillStyle="#193853";ctx.fillText(z.name,x,y-9);
    }
    for(const h of this.hits){
      const x=left+scale*h.x,y=top+scale*h.y;
      ctx.fillStyle=h.type==="Person"?"#0068c4":"#008473";ctx.beginPath();ctx.arc(x,y,12,0,Math.PI*2);ctx.fill();ctx.fillText(h.type,x,y+34);
    }
  }
}
if(!customElements.get("reolink-direct-rooms"))customElements.define("reolink-direct-rooms",ReolinkRooms);
