// The editor and the dashboard use the same floor extents and transform.
export const de=h=>String(h?.language||h?.locale?.language||"en").toLowerCase().split("-")[0]==="de";
const words={
  title:["Grundriss","Floor plan"], choose:["Markersensor auswählen","Choose a marker sensor"],
  off:["Zuordnung fehlt","No mapping"], waiting:["Warte auf Bildprüfung","Awaiting a scan"],
  expired:["Abgelaufen","Expired"], stale:["Veraltet","Stale"], current:["Aktuell","Current"],
  unconfigured:["Zuordnung fehlt","No mapping"], room_changed:["Einmessung geändert","Calibration changed"],
  check_required:["Perspektive prüfen","Check camera perspective"], failed:["Plan nicht verfügbar","Plan unavailable"],
  mismatch:["Andere Etage oder Planabmessung","Different floor or plan size"],
  marker:["Treffer","Detection"], source:["Quelle","Source"], unknown:["Keine Daten","No data"],
  image:["Optionales Planbild unter /local/","Optional plan image under /local/"],
  help:["Mehrere Kameras derselben Etage sind möglich.","You can select several cameras on the same floor."],
  overlap:["Sichtungen können sich überschneiden.","Detections may overlap."], remove:["Entfernen","Remove"],
  channel:["Kanal","Channel"], refresh:["Plan neu laden","Reload plan"]
};
const tr=(h,k)=>words[k]?.[de(h)?0:1]||k;
export function isProject(plan){
  return plan==="nextfloor" || /^neonplan3d:[a-z0-9_]{1,32}$/.test(plan);
}
// One plugin room can be recreated on each HA state change. Share geometry briefly
// within the current authenticated connection, never across HA sessions.
const floorCache=new WeakMap();
export async function building(hass,plan,refresh=false){
  if(!isProject(plan))throw Error("plan");
  const [type,id]=plan.split(":");
  const owner=hass.connection||hass;
  if(!floorCache.has(owner))floorCache.set(owner,new Map());
  const cache=floorCache.get(owner),hit=cache.get(plan);
  if(!refresh&&hit&&Date.now()-hit.time<30000)return hit.data;
  const data=hass.callWS({type:type+"/building/get",...(id?{plan:id}:{})}).then(response=>{
    if(!Array.isArray(response?.building?.floors))throw Error("floor");
    return response.building.floors.map(f=>({id:f.id,name:f.name,rooms:f.rooms.map(
      r=>({id:r.id,name:r.name,points:r.points}))}));
  });
  cache.set(plan,{time:Date.now(),data});
  try{return await data;}catch(e){if(cache.get(plan)?.data===data)cache.delete(plan);throw e;}
}
const pair=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
export function geometry(floor){
  const rooms=(floor?.rooms||[]).filter(r=>r.points?.length>=3&&r.points.every(pair));
  const points=rooms.flatMap(r=>r.points);
  if(!points.length)throw Error("geometry");
  const x=points.map(p=>p[0]),y=points.map(p=>p[1]),a=Math.min(...x),b=Math.min(...y);
  const width=Math.max(...x)-a,height=Math.max(...y)-b;
  if(!(width>0&&height>0))throw Error("geometry");
  return {bounds:[a,b],width,height,rooms};
}
export function toPercent(p,map){
  return [(p[0]-map.bounds[0])*100/map.width,(p[1]-map.bounds[1])*100/map.height];
}
export function project(cfg,p){
  const [a,b]=cfg.source,[c,d]=cfg.target;
  const dx=b[0]-a[0],dy=b[1]-a[1],u=(d[0]-c[0])*cfg.width/100,v=(d[1]-c[1])*cfg.height/100;
  const len=dx*dx+dy*dy;
  if(len<1e-12||Math.hypot(u,v)<1e-8||!(cfg.width>0&&cfg.height>0))return null;
  const re=(dx*u+dy*v)/len,im=(dx*v-dy*u)/len;
  const x=p[0]-a[0],y=p[1]-a[1];
  const result=[c[0]+(re*x-im*y)*100/cfg.width,c[1]+(im*x+re*y)*100/cfg.height];
  return pair(result)?result:null;
}
export function node(tag,cls,text){
  const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el;
}
function svg(tag,attrs){
  const el=document.createElementNS("http://www.w3.org/2000/svg",tag);
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
  return el;
}
export const mapCss=`
  .rd-map{position:relative;isolation:isolate;background-color:var(--secondary-background-color,#f3f6f9);
    background-image:linear-gradient(90deg,#7895ae22 1px,transparent 1px),linear-gradient(#7895ae22 1px,transparent 1px);
    background-size:10% 10%;width:100%;margin-inline:auto;max-width:100%;border:1px solid var(--divider-color,#aaa5);border-radius:8px}
  .rd-map svg,.rd-map img{position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;pointer-events:none}
  .rd-map .dot{position:absolute;transform:translate(-50%,-50%);background:var(--dot,#046eaa);border:2px solid white;
    box-shadow:0 1px 4px #07132288;color:#fff;display:grid;place-items:center;min-width:22px;height:22px;
    border-radius:20px;font:bold 12px system-ui;pointer-events:none;z-index:2}
  .rd-map .old{background:#68594c;border-style:dashed}
  .rd-map .test{background:#9e3b84}
`;
export function drawMap(el,map,rooms=[],outline=null,image=null){
  el.replaceChildren();
  el.style.aspectRatio=map.width+"/"+map.height;
  el.style.maxWidth=Math.min(1200,530*map.width/map.height)+"px";
  if(typeof image==="string"&&/^\/local\/[\w./%-]+$/.test(image)&&!image.includes("..")){
    const img=node("img");img.alt="";img.src=image;el.append(img);
  }
  const h=1000*map.height/map.width;
  const drawing=svg("svg",{viewBox:"0 0 1000 "+h,preserveAspectRatio:"none","aria-hidden":"true"});
  const polygon=(points,fill,stroke,extra={})=>drawing.append(svg("polygon",{
    points:points.map(p=>(p[0]*10)+","+(p[1]*h/100)).join(" "),fill,stroke,"stroke-width":1.5,
    "vector-effect":"non-scaling-stroke",...extra
  }));
  for(const room of rooms){
    const points=room.points.map(p=>toPercent(p,map));
    const selected=room.id===map.room_id;
    polygon(points,selected?"#128fcc26":"#849ab616","var(--secondary-text-color,#758397)");
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const cx=(Math.max(...xs)+Math.min(...xs))*5,cy=(Math.max(...ys)*.34+Math.min(...ys)*.66)*h/100;
    const label=svg("text",{x:cx,y:cy,fill:"currentColor","text-anchor":"middle","font-size":36});
    const name=String(room.name||"");
    const limit=Math.floor((Math.max(...xs)-Math.min(...xs))*.45);
    label.textContent=limit>=3?(name.length>limit?name.slice(0,limit-1)+"…":name):"";
    drawing.append(label);
  }
  if(outline?.every(pair))polygon(outline,"#00acbd24","var(--primary-color,#05769a)",{"stroke-dasharray":"6 3"});
  el.append(drawing);
}
export function dot(el,p,label,cls=""){
  if(!pair(p)||p.some(x=>x<0||x>100))return false;
  const elDot=node("span","dot "+cls,label);
  elDot.style.left=p[0]+"%";elDot.style.top=p[1]+"%";el.append(elDot);
  return elDot;
}
const style=mapCss+`
  :host{display:block;color:var(--primary-text-color);min-width:0}
  *{box-sizing:border-box}
  [hidden]{display:none!important}
  ha-card{padding:16px;display:block}
  h3{margin:0 0 12px;font-size:1.08rem;font-weight:550;overflow-wrap:anywhere}
  .list{display:grid;gap:6px;padding-top:12px}
  .row{display:flex;align-items:center;flex-wrap:wrap;gap:8px;line-height:1.45;overflow-wrap:anywhere}
  .source{margin-top:5px;font-weight:500}
  small,.detail{font-size:.875rem;line-height:1.45;color:var(--secondary-text-color)}
  .swatch{min-width:22px;text-align:center;padding:2px 6px;border-radius:20px;color:white;font-size:13px;font-weight:bold}
  select,input:not([type=checkbox]),button{min-height:44px;background:var(--secondary-background-color,#eef3f8);
    color:inherit;border:1px solid var(--divider-color,#aaa5);border-radius:10px;font:inherit;width:100%;padding:8px}
  label{display:flex;align-items:center;gap:10px;min-height:44px;overflow-wrap:anywhere}
  label input{height:20px;width:20px;flex-shrink:0}
`;
const ids=c=>Array.isArray(c?.entities)?c.entities:c?.entity?[c.entity]:[];
const valid=a=>a?.plan && a.floor && a.width>0 && a.height>0 && Array.isArray(a.markers);
const sensorIds=h=>Object.keys(h.states).filter(k=>k.startsWith("sensor.")&&Array.isArray(h.states[k].attributes?.markers)&&"floor_position_reliable" in h.states[k].attributes);
const colors=["#046eaa","#8c408e","#187053","#ac4218","#5a5aa0"];
export class PlanCard extends HTMLElement {
  static getConfigElement(){return document.createElement("reolink-direct-plan-editor");}
  static getStubConfig(h){return {entities:h?.states?sensorIds(h).filter(id=>valid(h.states[id].attributes)).slice(0,1):[]};}
  constructor(){super();this.attachShadow({mode:"open"});}
  getCardSize(){return 5;}
  setConfig(config){this.config=config;this.previous=null;this.render();}
  set hass(h){
    const change=!this.h || de(this.h)!==de(h)||this.h.connected!==h.connected;
    if(this.h && this.h.connection!==h.connection){this.floor=null;this.previous=null;}
    this.h=h;
    const states=ids(this.config).map(id=>h.states[id]);
    if(change || !this.previous || states.some((s,i)=>s!==this.previous[i])){
      this.previous=states;this.render();
    }
  }
  connectedCallback(){this.render();}
  disconnectedCallback(){clearTimeout(this.timer);this.token=null;}
  async render(){
    const h=this.h,c=this.config;
    if(!this.isConnected||!h||!c)return;
    const token=this.token={};
    clearTimeout(this.timer);
    const entries=ids(c).map(id=>h.states[id]).filter(Boolean);
    const base=entries.find(s=>valid(s.attributes))?.attributes;
    const root=this.shadowRoot,card=node("ha-card");
    const msg=k=>tr(h,k);
    if(!base){
      card.textContent=msg(entries.length?"off":"choose");
      root.replaceChildren(node("style",null,style),card);return;
    }
    const map=node("div","rd-map"),list=node("div","list");
    const header=node("h3",null,c.title||msg("title")+" · "+base.floor);
    card.append(header,map,list);
    let rooms=[];
    if(isProject(base.plan)){
      try{
        const key=base.plan+"|"+base.floor;
        if(this.floor?.key!==key){
          const floors=await building(h,base.plan);
          if(this.token!==token)return;
          const floor=floors.find(f=>f.id===base.floor);
          this.floor={key,name:floor.name,rooms:geometry(floor).rooms};
        }
        rooms=this.floor.rooms;header.textContent=c.title||msg("title")+" · "+this.floor.name;
      }catch{
        if(this.token!==token)return;
        const b=node("button",null,msg("refresh"));b.onclick=()=>this.render();
        list.append(node("small",null,msg("failed")),b);
      }
    }
    drawMap(map,base,rooms,null,isProject(base.plan)?null:c.image);
    let n=0,limit=Infinity;
    for(const [i,state] of entries.entries()){
      const a=state.attributes;
      const title=[a.camera||state.entity_id,msg("channel")+" "+(a.channel+1)].join(" · ");
      if(!valid(a)||!pair(a.bounds)||base.plan!==a.plan||base.floor!==a.floor||(!isProject(a.plan)&&(base.width!==a.width||base.height!==a.height))){
        list.append(node("div","detail",title+" · "+msg("mismatch")));continue;
      }
      const time=Date.parse(a.timestamp);
      const left=time+(a.ttl||120)*1000-Date.now();
      const expired=Number.isFinite(left)&&left<=0;
      const status=expired?"expired":h.connected===false?"stale":a.status;
      const when=Number.isFinite(time)?new Date(time).toLocaleTimeString(h.language):"";
      list.append(node("div","row source",[title,msg(status),when].filter(Boolean).join(" · ")));
      if(!["current","stale"].includes(status)||!Number.isFinite(left)||!["current","stale"].includes(a.status))continue;
      limit=Math.min(limit,left);
      for(const m of a.markers){
        if(!pair([m.x_pct,m.y_pct]) || c.classes && !c.classes.includes(m.type))continue;
        const p=toPercent([a.bounds[0]+m.x_pct*a.width/100,a.bounds[1]+m.y_pct*a.height/100],base);
        const pin=dot(map,p,String(n+1),status==="stale"?"old":"");
        if(!pin)continue;
        const label=a.marker_labels?.[m.type]?.[de(h)?0:1]||m.type;
        const color=status==="stale"?"#68594c":colors[i%colors.length];
        pin.style.setProperty("--dot",color);
        const row=node("div","row"),number=node("span","swatch",String(++n));
        number.style.background=color;
        const score=Number.isFinite(m.confidence)?Math.round(m.confidence*100)+"%":"";
        row.append(number,node("span",null,label),node("span","detail",score));list.append(row);
      }
    }
    if(entries.length>1)list.append(node("small",null,msg("overlap")));
    if(Number.isFinite(limit))this.timer=setTimeout(()=>this.render(),Math.max(1,limit+50));
    map.setAttribute("role","img");map.setAttribute("aria-label",header.textContent+" · "+n);
    root.replaceChildren(node("style",null,style),card);
  }
}
export class PlanEditor extends HTMLElement {
  constructor(){super();this.attachShadow({mode:"open"});}
  setConfig(c){this.config=c;this.render();}
  set hass(h){const first=!this.h||de(this.h)!==de(h);this.h=h;if(first)this.render();}
  change(data){
    this.config={...this.config,...data};
    this.dispatchEvent(new CustomEvent("config-changed",{bubbles:true,composed:true,detail:{config:this.config}}));
  }
  render(){
    const h=this.h,c=this.config,r=this.shadowRoot;
    if(!h||!c)return;
    const focus=r.activeElement?.id;
    r.replaceChildren(node("style",null,style),node("h3",null,tr(h,"choose")));
    for(const id of new Set([...sensorIds(h),...ids(c)])){
      const a=h.states[id]?.attributes;
      const l=node("label"),box=node("input");box.type="checkbox";box.id=id;box.checked=ids(c).includes(id);
      box.onchange=()=>this.change({entities:box.checked?[...ids(this.config),id]:ids(this.config).filter(x=>x!==id)});
      l.append(box,(a?.friendly_name||id)+" · "+(a?.floor||tr(h,"off")));r.append(l);
    }
    r.append(node("p",null,tr(h,"help")));
    const input=node("input");input.id="image";input.value=c.image||"";input.placeholder="/local/plan.png";
    input.onchange=()=>this.change({image:input.value});const l=node("label",null,tr(h,"image"));l.htmlFor="image";
    r.append(l,input);if(focus)r.getElementById(focus)?.focus();
  }
}
