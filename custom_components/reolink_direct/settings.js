// Per-camera controls in their own shadow root; calibration drafts stay untouched.
const labels = {
  de: {
    findSetting:"In diesem Tab suchen", noMatch:"Keine passende Einstellung in diesem Tab.",
    motion:"Bewegungssensor",
    lights:"Beleuchtung und Status",
    autoCheck:"Automatische Bildprüfung",
    aiSensitivity:"KI-Empfindlichkeit",
    mainStream:"Hauptstream",
    subStream:"Nebenstream",
    camera:"Kamera", audio:"Audio", empty:"Die Kamera meldet keine einstellbaren Werte.",
    hardware:"Bewegung und Licht", detection:"Personen und KI",
    loading:"Einstellungen werden geladen …", loadFailed:"Einstellungen konnten nicht geladen werden.",
    retry:"Erneut laden", apply:"Übernehmen", applied:"Änderung übernommen.", failed:"Änderung fehlgeschlagen. Kamera und Eingabe prüfen.",
    available:"Nur unterstützte Einstellungen sind sichtbar. Änderungen werden einzeln übernommen.",
    offline:"Nicht verfügbar", seconds:"Sekunden", other:"Weitere Funktionen",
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
    findSetting:"Search this tab", noMatch:"No matching settings in this tab.",
    motion:"Motion sensor",
    lights:"Lighting and status",
    autoCheck:"Automatic image checks",
    aiSensitivity:"AI sensitivity",
    mainStream:"Main stream",
    subStream:"Substream",
    camera:"Camera", audio:"Audio", empty:"The camera reported no adjustable controls.",
    hardware:"Motion and lighting", detection:"People and AI",
    loading:"Loading settings …", loadFailed:"Could not load settings.",
    retry:"Reload", apply:"Apply", applied:"Change applied.", failed:"Change failed. Check the camera and your input.",
    available:"Only supported controls are shown. Apply each change separately.",
    offline:"Unavailable", seconds:"Seconds", other:"More controls",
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
// Keys identify capabilities reported for a channel. Neither names nor HA entity IDs are used for writes.
const topics = {
  energy:["device","batteryGroup","power_input charge_state battery_percent refresh_power battery_reserve live_mode live_status probe_battery probe_battery_result"],
  movement:["device","movement","pir sensitivity"],
  lights:["device","lights","ir_lights power_led spotlight brightness_light"],
  picture:["device","picture","mode night_threshold flicker image_brightness image_contrast image_saturation image_sharpness image_hue"],
  lens:["device","lens","autofocus zoom focus"],
  ptz:["device","ptz","tracking tracking_disappear_time tracking_stop_time guard guard_time guard_here calibrate"],
  record:["device","record","recording post_record"],
  alerts:["device","alerts","email ftp push siren_event"],
  maintain:["device","maintain","model firmware update_available sync_time reboot"],
  private:["device","private","privacy"],
  interval:["detection","autoCheck","scan_mode people_interval effective_interval motion"],
  detection:["detection","aiSensitivity","baby"],
  mic:["audio","mic","record_audio volume"]
};
function cameraGroup(key){
  if(key.startsWith("ai_"))return ["detection","aiSensitivity"];
  if(key.startsWith("delay_"))return ["detection","delay"];
  if(key.startsWith("main_"))return ["device","mainStream"];
  if(key.startsWith("sub_"))return ["device","subStream"];
  for(const [tab,section,keys] of Object.values(topics)){
    if(keys.split(" ").includes(key))return [tab,section];
  }
  return ["device","hardware"];
}

const nativeLabels={
  storage:["Speicher und Aufnahmeprüfung","Storage and recording checks"],
  masks:["Lokale Bildmasken","Local image masks"],
  probe_battery:["Akku-Livebild testen","Test battery video"],
  probe_battery_result:["Letzte Videoprüfung","Last video check"],
  live_untested:["Noch nicht geprüft","Not yet tested"],
  live_ok:["Videobild empfangen","Video frame received"],
  power_input:["Stromquelle", "Power source"],
  charge_state:["Ladestatus", "Charge state"],
  live_status:["Status des Dauerstreams", "Continuous video status"],
  battery_percent:["Akkustand", "Battery level"],
  battery_reserve:["Akku-Untergrenze", "Battery cutoff"],
  live_mode:["Dauerstream", "Continuous video"],
  refresh_power:["Stromquelle prüfen", "Check power source"],
  battery_feed:["Akku-Livebild", "Battery live view"],
  battery_charging:["Akku lädt", "Battery charging"],
  external_power:["Externe Versorgung", "External power"],
  solar_panel:["Solarpanel angeschlossen", "Solar panel connected"],
  stream_active:["Dauerstream aktiv", "Continuous video active"],
  disabled:["Aus", "Off"],
  external_only:["Nur mit externer Versorgung", "External power only"],
  solar_only:["Nur bei Solarladung", "Only while charging from solar"],
  until_limit:["Mit Strom starten, bis zur Akku-Grenze weiterlaufen", "Start with power and run to cutoff"],
  input_battery:["Akku", "Battery"],
  input_adapter:["Netzteil", "Power adapter"],
  input_solar:["Solarpanel", "Solar panel"],
  input_external:["Extern · Typ unbekannt", "External · type unknown"],
  input_unknown:["Unbekannt", "Unknown"],
  charge_charging:["Lädt", "Charging"],
  charge_full:["Voll", "Full"],
  charge_discharging:["Entlädt", "Discharging"],
  charge_unknown:["Unbekannt", "Unknown"],
  live_disabled:["Aus", "Off"],
  live_checking:["Prüfe Stromquelle", "Checking power"],
  live_waiting_power:["Wartet auf Strom", "Waiting for power"],
  live_waiting_sun:["Wartet auf Solarladung", "Waiting for solar charge"],
  live_low_battery:["Akku-Schutz aktiv", "Battery protection active"],
  live_starting:["Verbindung wird aufgebaut", "Connecting"],
  live_running:["Livebild aktiv", "Live video active"],
  live_missing_data:["Akkudaten fehlen", "Missing telemetry"],
  live_video_error:["Video unterbrochen", "Video interrupted"],
  live_audio_busy:["Mikrofon belegt", "Microphone in use"],
  live_unsupported:["Kein direkter Videokanal", "No direct video channel"],
  batteryGroup:["Stromversorgung und Dauerstream", "Power and continuous video"],
  powerWarning:["Auch ein angeschlossenes Solarpanel kann weniger Energie liefern, als die Kamera verbraucht. Der Stream läuft auch ohne Zuschauer. Die Schutzgrenze gilt für jeden Modus.", "Solar input may be lower than camera consumption. Video runs even without viewers. Every mode respects the cutoff."],

  movement:["Passiv-Infrarot (PIR)","Passive infrared (PIR)"],
  hardware:["Geräteeinstellungen","Device settings"],
  detection:["Erkennung","Detection"],
  aiSensitivity:["KI und Erkennungsarten","AI and detection types"],
  save_action:["Übernehmen","Apply"],
  empty:["Hier meldet diese Kamera keine weiteren Einstellungen.","This camera reports no settings for this tab."],
  pending:["Noch nicht übernommen","Pending changes"],
  applied:["Änderung bestätigt","Change confirmed"],
  invalid:["Eingabe prüfen","Check the value"],
  batteryHint:["Häufiges Prüfen verkürzt die Akkulaufzeit.","Frequent checks reduce battery life."],
  interval:["Automatisch: Mindestabstand. Manuell: fester Abstand. 0 s pausiert beide Modi.","Automatic: minimum interval. Manual: fixed interval. Zero pauses both modes."],
  picture:["Bild und Nachtsicht","Image and night vision"],
  lens:["Fokus und Zoom","Focus and zoom"],ptz:["Tracking und Startposition","Tracking and home position"],
  record:["Aufzeichnung","Recording"],alerts:["Ereignisaktionen","Event actions"],
  maintain:["Geräteinformationen und Wartung","Device information and maintenance"],
  private:["Privatsphäre","Privacy"],mic:["Kameramikrofon und Lautsprecher","Camera microphone and speaker"],
  delay:["KI-Verzögerungen","AI detection delays"],
  pir:["PIR-Bewegungssensor","PIR motion sensor"],sensitivity:["PIR-Empfindlichkeit","PIR sensitivity"],
  motion:["Bewegungsempfindlichkeit","Motion sensitivity"],baby:["Babyschrei-Empfindlichkeit","Baby crying sensitivity"],
  ir_lights:["Infrarotlicht bei Nacht","Infrared lights at night"],power_led:["Status-LED","Status LED"],
  spotlight:["Scheinwerfer","Spotlight"],brightness_light:["Helligkeit des Scheinwerfers","Spotlight brightness"],
  mode:["Tag-Nacht-Modus","Day/night mode"],flicker:["Anti-Flimmern","Anti-flicker"],
  night_threshold:["Schwelle für Tag-Nacht-Umschaltung","Day/night switching threshold"],
  image_brightness:["Bildhelligkeit","Brightness"],image_contrast:["Bildkontrast","Contrast"],
  image_saturation:["Farbsättigung","Saturation"],image_sharpness:["Bildschärfe","Sharpness"],image_hue:["Farbton","Hue"],
  autofocus:["Autofokus","Autofocus"],focus:["Manueller Fokus","Manual focus"],zoom:["Optischer Zoom","Optical zoom"],
  tracking:["Automatisches Tracking","Automatic tracking"],
  tracking_disappear_time:["Rückkehr nach Verschwinden","Return after target disappears"],
  tracking_stop_time:["Rückkehr bei Stillstand","Return when target stops"],
  guard:["Automatisch zur Startposition","Return to home position automatically"],
  guard_time:["Rückkehrzeit zur Startposition","Home position return time"],
  guard_here:["Aktuelle Position als Startposition setzen","Set current position as home"],
  calibrate:["PTZ kalibrieren","Calibrate PTZ"],privacy:["Privatsphäre-Modus","Privacy mode"],
  recording:["Aufzeichnung bei Ereignis","Event recording"],post_record:["Nachaufzeichnungszeit","Post-recording duration"],
  record_audio:["Audio aufnehmen","Record audio"],email:["E-Mail bei Ereignis","Email on event"],
  ftp:["FTP-Upload","FTP upload"],push:["Push-Benachrichtigungen","Push notifications"],
  siren_event:["Sirene bei Ereignis","Siren on event"],volume:["Lautstärke","Volume"],
  model:["Modell","Model"],firmware:["Installierte Firmware","Installed firmware"],update_available:["Verfügbare Firmware","Available firmware"],
  sync_time:["Uhrzeit mit NTP synchronisieren","Sync time with NTP"],reboot:["Neu starten","Restart camera"],
  scan_mode:["Prüfmodus","Scan mode"],
  automatic:["Automatisch","Automatic"],
  manual:["Manuell","Manual"],
  effective_interval:["Aktuelles Zielintervall (s)","Current target interval (s)"],
  people_interval:["Intervall der lokalen Personenprüfung","Local person scan interval"],
  main_bit_rate:["Bitrate Hauptstream","Main stream bit rate"],sub_bit_rate:["Bitrate Nebenstream","Substream bit rate"],
  main_frame_rate:["Bildrate Hauptstream","Main stream frame rate"],sub_frame_rate:["Bildrate Nebenstream","Substream frame rate"],
  people:["Person","Person"],vehicle:["Fahrzeug","Vehicle"],dog_cat:["Haustier","Pet"],animal:["Tier","Animal"],
  non_motor:["Zweirad","Non-motor vehicle"],face:["Gesicht","Face"],package:["Paket","Package"],
  aiTitle:["Empfindlichkeit","Sensitivity"],delayTitle:["Verzögerung","Delay"],
  perform:["Ausführen","Run"],done:["Befehl gesendet","Command sent"],
  direct:["Diese Werte stammen direkt von der gewählten Kamera. Nur gemeldete Funktionen werden angezeigt.",
          "Settings come directly from the selected camera. Only reported features are shown."],
  ask:["Für diese Kamera wirklich ausführen?","Apply to this camera?"],
  permission:["Die Kamera hat den Zugriff verweigert.","The camera denied access."],
  unsupported_control:["Die Kamera bietet diese Einstellung aktuell nicht an oder der Wert ist ungültig.","This setting is unavailable or the value is invalid."],
  control_conflict:["Der Wert hat sich geändert. Einstellungen erneut laden.","The value changed. Reload the settings."],
  control_failed:["Die Kamera konnte den Befehl nicht ausführen.","The camera could not process the request."],
  not_confirmed:["Änderung nicht bestätigt. Bitte vor einem neuen Versuch den Stand erneut laden.","Change unconfirmed. Reload the settings before trying again."],
  confirm_control:["Bitte den Befehl bestätigen.","Confirm the command."],
  guardWarning:["Die bisherige Startposition wird überschrieben.","This replaces the previous home position."],
  ptzWarning:["Die Kamera bewegt sich. Die Einmessung danach prüfen.","The camera will move. Check the room calibration afterwards."],
  rebootWarning:["Bild und Erkennung werden vorübergehend unterbrochen.","Video and detection will be interrupted temporarily."],
  privacyWarning:["Der Zugriff auf das Kamerabild kann unterbrochen werden.","The camera feed may become unavailable."],
  chartTitle:["Audiopegel · letzte 60 Sekunden", "Audio level · last 60 seconds"],
  chartMax:["Spitze", "Peak"],
  chartThreshold:["Rufschwelle", "Call threshold"],
  chartNow:["Jetzt", "Now"],
  chartLegend:["Balken: höchster Pegel je Sekunde. Gestrichelt: Rufschwelle. Lücken zeigen fehlende Messungen.", "Bars: highest level each second. Dashed line: call threshold. Gaps indicate missing samples."],
  chartDisabled:["Aktiviere die Audioanalyse und speichere die Einstellungen, um den Pegel zu sehen.", "Enable audio analysis and save your settings to see levels."],
  chartOffline:["Keine aktuellen Messwerte. Prüfe die Tonquelle und den Audiostream.", "No recent samples. Check the audio source and stream."],
  chartError:["Pegelabruf fehlgeschlagen. Die Anzeige versucht es erneut.", "Level request failed. Retrying automatically."],
  micPlay:["Live-Ton starten", "Listen live"],
  micStop:["Ton stoppen", "Stop listening"],
  micIdle:["Direkt von der Kamera · Live-Ton kostet Akku.", "Direct camera audio · Live listening drains the battery."],
  micWaiting:["Verbindung zum Mikrofon …", "Connecting to microphone …"],
  micPlaying:["Mikrofon live · Baichuan", "Live microphone · Baichuan"],
  micFailed:["Kein Ton empfangen. Kamera wecken und erneut versuchen.", "No sound received. Wake the camera and retry."],
  surroundings:["Haus und Hof · Geräuscherkennung","Home and yard · Sound detection"],
  modelInfo:["Lokale Analyse mit YAMNet. Beim ersten Einschalten werden 16 MB geladen. Fehlalarme sind möglich. Kein Ersatz für Rauchmelder.","Local analysis using YAMNet. First use downloads 16 MB. False alarms are possible. Keep your smoke detectors."],
  modelLoading:["Geräuschmodell wird geladen …","Loading sound model…"],
  modelReady:["Geräuscherkennung aktiv","Sound detection active"],
  modelError:["Geräuschmodell nicht verfügbar. Neuer Versuch in einer Minute.","Sound model unavailable. Retrying in one minute."],
  ownMic:["Eigenes Mikrofon (Baichuan)", "Built-in microphone (Baichuan)"],
  micNote:["Die Audioanalyse hält die Kamera wach. Zum kurzen Mithören genügt Live-Ton starten.", "Analysis keeps this camera awake. For brief listening use Listen live."],
  levelValue:["Aktueller Pegel","Current level"],
  Auto:["Automatisch","Automatic"],Color:["Farbe","Color"],"Black&White":["Schwarz-Weiß","Black and white"],
  Off:["Aus","Off"],Other:["Sonstige","Other"],"50HZ":["50 Hz","50 Hz"],"60HZ":["60 Hz","60 Hz"]
};


const groups = {
  sound:["listen","audio_source"],
  noise:["noise","noise_rise","noise_duration"],
  call:["call","voice_filter","threshold","duration"],
  siren:["siren","siren_level","siren_cycles"],
  surroundings:["sound_score","dog_bark","cat_meow","baby_cry","steps","doorbell","knocking","glass_break","car_horn","engine_start","smoke_alarm"],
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
  input.setAttribute("role","switch");
  input.checked=value;
  return input;
}

const style = `
  :host{display:block;color:var(--ink);container-type:inline-size}
  *{box-sizing:border-box}
  [hidden]{display:none!important}
  :focus-visible{outline:3px solid var(--accent);outline-offset:2px}
  .icon{width:21px;height:21px;flex:none;color:var(--accent)}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(445px,100%),1fr));gap:16px;align-items:start}
  .guard{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;padding:8px 0 12px;overflow-wrap:anywhere}
  .guard p{margin:0}.guard a{color:var(--accent)}
  .guard label,.guard .maskRow{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;min-width:0}
  .guard .maskRow{padding:8px 0;border-bottom:1px solid var(--line);font-size:.875rem}
  .guard .coords,.guard dl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:0}
  .guard .coords label{display:grid;grid-template-columns:minmax(0,1fr)}
  .guard .coords input[type=number]{width:100%;max-width:100%}
  .guard dt{color:var(--muted)}.guard dd{text-align:end;margin:0;font-variant-numeric:tabular-nums}
  .maskCanvas{width:100%;height:auto;touch-action:none;cursor:crosshair;border-radius:8px}
  details,.soundChart{min-width:0;background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:6px 20px}
  summary{display:flex;align-items:center;gap:12px;min-height:54px;list-style:none;cursor:pointer;font-size:1.04rem;
    font-weight:600;line-height:1.35;overflow-wrap:anywhere}
  summary::-webkit-details-marker{display:none}
  summary::after{content:"";margin-inline-start:auto;width:9px;height:9px;border-inline-end:2px solid currentColor;
    border-block-end:2px solid currentColor;transform:rotate(45deg);margin-right:5px;flex:none;color:var(--muted)}
  details[open]>summary::after{transform:rotate(225deg);color:var(--accent)}
  details[open]>summary{margin-bottom:4px}
  p,small{color:var(--muted);line-height:1.5;overflow-wrap:anywhere}
  small{font-size:.875rem}
  p{margin:6px 0 14px}
  .toolbar{display:flex;gap:4px;align-items:center;flex-wrap:wrap;margin-bottom:12px}
  .model{flex:1 1 200px;min-width:0;font-size:1.17rem;font-weight:600;margin:0;overflow-wrap:anywhere}
  .model small{display:inline-block;font-size:.875rem;margin-inline-start:12px;font-weight:400}
  .search{display:flex;align-items:center;gap:2px;max-width:100%;flex:0 1 396px;min-width:0}
  .search .filterSettings{margin:0;min-width:0;flex:1;padding-inline:12px;background:var(--surface)}
  .control{display:flex;align-items:center;gap:4px 8px;flex-wrap:wrap;padding-block:9px;border-top:1px solid var(--line);min-width:0}
  .control>small{flex:1 1 100%;padding-bottom:4px}
  label{display:flex;align-items:center;justify-content:space-between;gap:6px 12px;min-height:44px;
    flex:1 1 0;min-width:0;line-height:1.45;font-size:.96rem;overflow-wrap:anywhere}
  label>span{min-width:0}
  label>output{color:var(--ink);text-align:end;font-weight:550;min-width:0;max-width:60%;font-variant-numeric:tabular-nums}
  label:has(output)>span{color:var(--muted)}
  label:has(input[type=checkbox]){cursor:pointer}
  label:has(select,textarea,input[type=text]){flex-direction:column;align-items:stretch}
  .control:has(select,textarea,input[type=text])>.contextHelp{align-self:flex-end}
  .control:has(.apply:not([hidden])){background:var(--wash);padding-inline:10px;border-radius:10px}
  .control .apply{flex-basis:100%}
  button,input,select,textarea{font:inherit;color:inherit;min-height:44px;min-width:0;max-width:100%}
  input:not([type=checkbox]),select,textarea{display:block;font-size:1rem;width:100%;padding:8px 10px;
    background:var(--surface);border:1px solid var(--field);border-radius:9px}
  input[type=number]{flex:0 0 108px;max-width:48%;font-variant-numeric:tabular-nums;text-align:end}
  input[type=checkbox]{
    appearance:none;order:1;cursor:pointer;width:44px;height:26px;min-height:26px;flex:none;margin:0;
    background:var(--field);border-radius:20px;position:relative;transition:background .15s
  }
  input[type=checkbox]::before{
    content:"";width:20px;height:20px;border-radius:50%;background:var(--surface);
    position:absolute;top:3px;left:3px;transition:transform .15s
  }
  input[type=checkbox]:checked{background:var(--accent)}
  input[type=checkbox]:checked::before{transform:translateX(18px);background:var(--on-accent)}
  button,summary{touch-action:manipulation;transition:background-color .15s,color .15s}
  button{border:1px solid var(--line);background:var(--surface);color:var(--accent);padding:8px 14px;
    font-weight:550;font-size:.9375rem;line-height:1.35;cursor:pointer;border-radius:9px;overflow-wrap:anywhere}
  button.primary{background:var(--accent);color:var(--on-accent);border-color:transparent}
  button.danger{color:var(--danger)}
  button:disabled,input:disabled,select:disabled{opacity:.5;cursor:default}
  button:active:not(:disabled){filter:brightness(.91)}
  .contextHelp{display:inline-grid;place-items:center;min-width:44px;flex:none;background:transparent;
    color:var(--muted);border:0;padding:4px;vertical-align:middle}
  .contextHelp span{display:grid;place-items:center;width:18px;height:18px;font:600 13px/1 system-ui;border:1.5px solid currentColor;border-radius:50%}
  .control>.contextHelp{margin-inline-end:-8px}
  @media(hover:hover){
    button:not(:disabled,.primary):hover{background-color:var(--wash)}
    summary:hover{color:var(--accent)}
  }
  @media(prefers-reduced-motion:reduce){*,*::before{transition:none!important}}
  @media(forced-colors:active){input[type=checkbox]{appearance:auto}input[type=checkbox]::before{display:none}}
  .soundChart{padding-block:16px;margin-bottom:16px}
  .soundHeader,.soundValues,.soundAxis{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  .soundHeader small{flex:1 1 152px}
  .soundHeader h3{margin:0;font-size:1.0625rem;font-weight:600}
  .soundChart canvas{display:block;width:100%;height:156px}
  .soundValues,.soundAxis{justify-content:space-between;color:var(--muted);font-size:.875rem}
  .soundValues{margin:8px 0 12px}
  .soundValues strong{display:block;color:var(--ink);font-size:1.125rem;font-weight:600;font-variant-numeric:tabular-nums}
  .soundAxis{margin:2px 0 10px 34px}
  .soundChart small{display:block}
  footer{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:12px;justify-content:flex-end}
  footer [role=status]{flex:1;min-width:0;overflow-wrap:anywhere}
  [role=alert]{color:var(--danger);flex-basis:100%}
  .notice{margin:12px 0;overflow-wrap:anywhere;color:var(--accent);font-weight:550}
  .notice:empty{display:none}
  .control .notice{flex-basis:100%;margin:4px 0;font-size:.9rem}
  .notice[role=alert]{color:var(--danger)}
  @container (max-width:660px){
    .grid{gap:12px}
    details,.soundChart{padding-inline:14px}
    summary{font-size:1rem;gap:9px}
    .search{flex-basis:100%}
    .model{font-size:1.0625rem}
    .model small{margin-inline-start:8px}
    footer{gap:6px 4px}
    footer button:not(.contextHelp){flex:1 1 calc(100% - 52px)}
    label:has(output){flex-wrap:wrap}
    label>output{max-width:100%}
    label:has(button){flex-wrap:wrap}
    .control:has(output){align-items:flex-start}
  }
  @container (max-width:410px){
    label:has(input[type=number]){flex-direction:column;align-items:stretch}
    input[type=number]{flex:auto;max-width:none;text-align:start}
    .control:has(input[type=number])>.contextHelp{align-self:flex-end}
    label:has(button){flex-direction:column;align-items:stretch}
    label>output{overflow-wrap:anywhere}
  }
  @container (max-width:345px){
    .control{gap:4px}
    .control label{gap:4px 8px}
  }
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

  get language(){return this.panel.language;}
  get dirty(){return this.edits.size>0 || this.audioDirty || !!this.protectionDirty;}
  t(key){
    if(Object.hasOwn(nativeLabels,key))return nativeLabels[key][this.language==="de"?0:1];
    return labels[this.language][key] ?? this.ui[this.language]?.options.error[key] ?? labels.en[key] ?? key;
  }

  async load(){
    this.stopMicrophone();
    this.stopLevel();
    this.meter=null;
    this.samples=null;
    const token=++this.request;
    this.data=null;
    this.protectionDraft=null;
    this.protectionDirty=false;
    this.query="";
    this.panel.updateGuide?.();
    this.message=null;
    this.edits.clear();
    this.audioDirty=false;
    const loading=node("p",this.t("loading"));
    loading.setAttribute("role","status");
    this.root.replaceChildren(node("style",style),loading);
    try{
      const data=await this.panel.api("settings");
      if(token!==this.request)return;
      this.data=data;
      this.panel.updateGuide?.();
      this.audio={...data.audio};
      this.notice=null;
      await this.localize();
    }catch(error){
      if(token===this.request)this.failed();
    }
  }

  failed(){
    this.root.replaceChildren(node("style",style),node("p",this.t("loadFailed")),button(this.t("retry"),()=>this.load()));
    if(this.panel.helpButton)this.root.append(this.panel.helpButton("retry"));
  }

  async localize(){
    const lang=this.language;
    if(!this.data)return;
    try{
      if(!this.ui[lang]){
        const response=await fetch("/reolink_direct_static/locale/"+lang+".json?v=0170",{cache:"no-cache"});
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
      this.query="";
      this.view=view;
      this.notice=(view==="audio"?this.audioDirty:this.edits.size)?"pending":null;
    }
    if(this.data && this.ui[this.language])this.render();
  }

  render(){
    this.stopMicrophone();
    this.stopLevel();
    this.meter=null;
    // Capture open flags before replacing translated controls, even before a toggle event.
    if(!this.filterActive){
      for(const [key,card] of this.cards)this.expanded.set(key,card.open);
    }
    this.filterActive=false;
    this.searchRows=[];
    this.cards.clear();
    this.root.host.lang=this.language;
    this.strings=this.ui[this.language];
    this.controls=new Map();
    this.root.replaceChildren(node("style",style));
    this.grid=node("div",undefined,"grid");
    this.message=node("p",undefined,"notice");
    this.root.append(this.grid);
    if(this.view==="audio")this.renderAudio();
    else this.renderCamera();
    const footer=node("footer");
    this.footer=footer;
    this.root.append(this.message,footer);
    if(this.view==="audio"){
      this.save=button(this.t("save"),()=>this.saveAudio());
      this.save.className="primary";
      this.revert=button(this.t("revert"),()=>{
        this.audio={...this.data.audio};
        this.notice=null;
        this.audioDirty=false;
        this.render();
      });
      footer.append(this.save);
      if(this.panel.helpButton)footer.append(this.panel.helpButton("saveAudio"));
      footer.append(this.revert);
      if(this.panel.helpButton)footer.append(this.panel.helpButton("revertAudio"));
    }
    footer.append(button(this.t("retry"),()=>{
      if(this.saving)return;
      if(!this.dirty||confirm(this.t("unsaved")))this.load();
    }));
    if(this.panel.helpButton)footer.append(this.panel.helpButton("retry"));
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
    const summary=node("summary",this.t(title));
    if(this.panel.icon)summary.prepend(this.panel.icon(title));
    card.append(summary);
    this.cards.set(title,card);
    this.grid.append(card);
    return card;
  }

  row(card,title,input,key){
    const row=node("div",undefined,"control"), label=node("label");
    if(input.type==="checkbox")label.append(input,node("span",title));
    else label.append(node("span",title),input);
    row.append(label);
    const help=this.panel.helpButton?.("setting_"+key,title);
    if(help)row.append(help);
    card.append(row);
    if(this.view!=="audio"){
      const group=card.children[0].textContent;
      this.searchRows.push({card,row,label:(group+" "+title).toLocaleLowerCase(this.language)});
    }
    return row;
  }

  title(key){
    const match=/^(ai|delay)_(.+)$/.exec(key);
    if(match)return this.t(match[1]+"Title")+" · "+this.t(match[2]);
    return this.t(key);
  }

  protectionControls(){
    const data=this.data;
    const draft=this.protectionDraft??=structuredClone(data.protection);
    const de=this.language==="de", label=(a,b)=>de?a:b;
    const camera=this.panel.camera,key=camera.key;
    const current=()=>this.data===data && this.panel.camera?.key===key;
    const changed=()=>{this.protectionDirty=JSON.stringify(draft)!==JSON.stringify(data.protection);};
    const section=(id,hint,anchor)=>{
      const card=this.section(id,false);
      const body=node("div",undefined,"guard");
      const info=node("p",hint),help=node("a",label("Anleitung","Guide"));
      help.href="https://github.com/Nomis91/ha-reolink-direct/blob/main/docs/"+(de?"panel":"english")+".md#"+anchor;
      help.target="_blank";help.rel="noopener noreferrer";info.append(" ",help);
      card.append(body);body.append(info);
      this.searchRows.push({card,row:body,label:(this.t(id)+" "+hint).toLocaleLowerCase(this.language)});
      return body;
    };
    const storage=section("storage",label(
      "Die Warnung vergleicht die Zeit seit der letzten Aufnahme mit dem gewählten Grenzwert. Auf Akku weckt die Prüfung die Kamera.",
      "A warning compares time since the last recording with the selected limit. Checks wake battery cameras."),"storage");
    const masks=section("masks",label(
      "Rechtecke im Bild ziehen oder Werte in Prozent eintragen. Lokale Masken schützen Einzelbilder. Erkennung, Originalstreams und Archiv bleiben unverändert.",
      "Drag rectangles or enter percentages. Local masks cover snapshots. Detection, original streams and recordings remain unchanged."),"masks");
    const status=()=>{const el=node("small");el.setAttribute("role","status");return el;};
    const storageStatus=status(),maskStatus=status();
    const readings=node("dl");
    const display=()=>{
      const values=data.storage, unknown=label("Unbekannt","Unknown");
      const date=v=>v?new Date(v).toLocaleString(this.language):unknown;
      readings.replaceChildren();
      for(const [name,value] of [
        [label("Letzte Aufnahme","Last recording"),date(values.last_recording)],
        [label("Frei am Gerät","Free on device"),values.storage_free==null?unknown:values.storage_free.toLocaleString(this.language)+" MB"],
        [label("Aufnahme überfällig","Recording overdue"),values.mode==="off"?label("Warnung aus","Warning off"):
          values.recording_overdue==null?unknown:values.recording_overdue?label("Ja","Yes"):label("Nein","No")],
        [label("Geprüft","Checked"),date(values.checked_at)]
      ])readings.append(node("dt",name),node("dd",value));
    };
    display();
    const refresh=button(label("Jetzt prüfen","Check now"),async()=>{
      refresh.disabled=true;storageStatus.textContent=this.t("loading");
      try{
        const result=await this.panel.api("storage_refresh",{key});
        if(!current())return;
        data.storage=result.storage;display();storageStatus.textContent="";
      }catch{storageStatus.textContent=this.t("loadFailed");}
      finally{refresh.disabled=false;}
    });
    const mode=choices({off:label("Aus","Off"),continuous:label("Daueraufnahme","Continuous"),event:label("Ereignisaufnahme","Event recording")},draft.mode);
    mode.onchange=()=>{draft.mode=mode.value;changed();storageStatus.textContent=this.t("pending");};
    const modeLabel=node("label",label("Warnung für","Warn for"));modeLabel.append(mode);
    storage.append(readings,refresh,modeLabel);
    const limits=[];
    for(const [field,title] of [["continuous",label("Daueraufnahme (min)","Continuous (min)")],["event",label("Ereignisaufnahme (min)","Events (min)")]]){
      const input=node("input"),wrap=node("label",title);
      Object.assign(input,{type:"number",min:1,max:10080,step:1,required:true,value:draft[field]});
      input.oninput=()=>{draft[field]=input.valueAsNumber;changed();storageStatus.textContent=this.t("pending");};
      wrap.append(input);storage.append(wrap);limits.push(input);
    }

    const canvas=node("canvas",undefined,"maskCanvas"),ctx=canvas.getContext("2d");
    canvas.hidden=true;canvas.setAttribute("aria-label",this.t("masks"));
    let image=null,drag=null,loadId=0;
    const paint=rect=>{
      if(!image)return;
      ctx.drawImage(image,0,0);
      for(const box of [...draft.masks,...(rect?[rect]:[])]){
        const [x,y,r,b]=box.map((n,i)=>n*(i%2?canvas.height:canvas.width)/1000);
        ctx.fillStyle="#000";ctx.fillRect(x,y,r-x,b-y);
        ctx.lineWidth=3;ctx.strokeStyle="#65d2ff";ctx.strokeRect(x,y,r-x,b-y);
      }
    };
    const load=button(label("Vorschau laden","Load preview"),async()=>{
      const id=++loadId;load.disabled=true;canvas.hidden=true;image=null;
      maskStatus.textContent=this.t("loading");
      try{
        const jpeg=await this.panel.api("mask_preview",{key,masks:draft.masks.map(r=>[...r])});
        const img=new Image();img.src="data:image/jpeg;base64,"+jpeg;await img.decode();
        if(id!==loadId||!current())return;
        image=img;canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
        paint();canvas.hidden=false;maskStatus.textContent="";
      }catch{maskStatus.textContent=this.t("loadFailed");}
      finally{load.disabled=false;}
    });
    load.className="loadMask";
    const list=node("div"),fields=node("div",undefined,"coords");
    const coords=[label("Links","Left"),label("Oben","Top"),label("Rechts","Right"),label("Unten","Bottom")].map((title,i)=>{
      const wrap=node("label",title+" %"),input=node("input");
      Object.assign(input,{type:"number",step:0.1,min:0,max:100,required:true,value:[10,10,40,40][i]});
      wrap.append(input);fields.append(wrap);return input;
    });
    const renderList=()=>{
      list.replaceChildren(node("strong",this.t("masks")+" · "+draft.masks.length+" / 16"));
      draft.masks.forEach((rect,i)=>{
        const row=node("div",undefined,"maskRow");
        const remove=button(label("Entfernen","Remove"),()=>{
          draft.masks.splice(i,1);changed();renderList();paint();
          maskStatus.textContent=label("Entfernte Bereiche werden erst nach dem Speichern und Neuladen sichtbar.","Removed areas become visible after saving and reloading.");
        });
        remove.setAttribute("aria-label",remove.textContent+" "+(i+1));
        row.append(node("span",(i+1)+". "+rect.map(n=>(n/10).toLocaleString(this.language)+" %").join(" · ")),remove);
        list.append(row);
      });
    };
    const add=rect=>{
      if(rect[0]>=rect[2]||rect[1]>=rect[3]||draft.masks.length>=16){
        maskStatus.textContent=this.t("invalid");paint();return;
      }
      draft.masks.push(rect);changed();paint();renderList();maskStatus.textContent=this.t("pending");
    };
    const point=e=>{
      const r=canvas.getBoundingClientRect();
      return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height].map(n=>Math.max(0,Math.min(1000,Math.round(n*1000))));
    };
    const box=e=>{
      const [x,y]=point(e),[a,b]=drag.start;
      return [Math.min(x,a),Math.min(y,b),Math.max(x,a),Math.max(y,b)];
    };
    canvas.onpointerdown=e=>{
      if(drag||!image||e.button!==0)return;
      drag={id:e.pointerId,start:point(e)};
      if(canvas.hasPointerCapture(e.pointerId)||e.isTrusted)canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove=e=>{if(drag?.id===e.pointerId)paint(box(e));};
    canvas.onpointerup=e=>{if(drag?.id===e.pointerId){add(box(e));drag=null;}};
    canvas.onpointercancel=canvas.onlostpointercapture=()=>{drag=null;paint();};
    renderList();
    const addButton=button(label("Bereich hinzufügen","Add area"),()=>{
      if(coords.every(v=>v.reportValidity()))add(coords.map(v=>Math.round(v.valueAsNumber*10)));
    });
    masks.append(load,canvas,fields,addButton,list);
    const save=async isMask=>{
      if(this.saving||!current()||(!isMask&&!limits.every(v=>v.reportValidity())))return;
      this.saving=true;this.sync();
      const output=isMask?maskStatus:storageStatus;
      output.textContent=this.t("saving");
      const values={...data.protection};
      for(const name of isMask?["masks"]:["mode","continuous","event"])values[name]=structuredClone(draft[name]);
      try{
        const saved=await this.panel.api("save_protection",{key,protection:values});
        if(!current())return;
        data.protection=saved.protection;draft.revision=saved.protection.revision;
        camera.masked=!!saved.protection.masks.length;
        data.storage=saved.storage;display();changed();output.textContent=this.t("applied");
        if(isMask){
          ++loadId;image=null;canvas.hidden=true;canvas.width=1;
          this.panel.invalidatePreviews?.(key);
        }
      }catch(error){output.textContent=this.t(error?.code==="conflict"?"conflict":"failed");}
      finally{this.saving=false;this.sync();}
    };
    const saveStorage=button(label("Warnung speichern","Save warning"),()=>save(false));
    const saveMask=button(label("Masken speichern","Save masks"),()=>save(true));
    saveStorage.className="primary saveStorage";saveMask.className="primary saveMask";
    storage.append(saveStorage,storageStatus);masks.append(saveMask,maskStatus);
  }

  renderCamera(){
    const model=this.data.controls.find(item=>item.key==="model")?.value;
    if(this.view==="device" && this.data.protection)this.protectionControls();
    this.deviceControls();
    this.toolbar=node("div",undefined,"toolbar");
    const heading=node("h2",model || this.t("camera"),"model");
    const count=this.controls.size;
    const caption=this.language==="de"
      ? (count===1?"Einstellung":"Einstellungen")
      : (count===1?"setting":"settings");
    heading.append(node("small",count+" "+caption));
    this.toolbar.append(heading);
    this.grid.before(this.toolbar);
    if(this.searchRows.length>=4 || this.query)this.addSearch();
    if(!this.controls.size)this.grid.append(node("p",this.t("empty")));
  }

  addSearch(){
    const input=node("input",undefined,"filterSettings");
    input.type="search";
    input.placeholder=this.t("findSetting");
    input.setAttribute("aria-label",input.placeholder);
    input.value=this.query || "";
    const empty=node("p",this.t("noMatch"));
    empty.setAttribute("role","status");
    const search=node("div",undefined,"search");
    search.append(input);
    if(this.panel.helpButton)search.append(this.panel.helpButton("findSetting"));
    this.toolbar.append(search);
    this.grid.before(empty);
    input.oninput=()=>{
      this.query=input.value;
      const terms=this.query.trim().toLocaleLowerCase(this.language).split(/\s+/).filter(Boolean);
      if(!this.filterActive && terms.length){
        for(const [group,card] of this.cards)this.expanded.set(group,card.open);
      }
      const matches=new Set();
      for(const {card,row,label} of this.searchRows){
        row.hidden=!terms.every(term=>label.includes(term));
        if(!row.hidden)matches.add(card);
      }
      for(const [group,card] of this.cards){
        card.hidden=!matches.has(card);
        if(terms.length)card.open=!card.hidden;
        else if(this.filterActive)card.open=this.expanded.get(group) ?? true;
      }
      this.filterActive=terms.length>0;
      empty.hidden=matches.size>0;
    };
    input.onkeydown=event=>{
      if(event.key==="Escape" && input.value){
        event.preventDefault();
        event.stopPropagation();
        input.value="";
        input.oninput();
      }
    };
    input.oninput();
  }

  deviceControls(){
    for(const item of this.data.controls){
      const [tab,group]=cameraGroup(item.key);
      if(tab!==this.view)continue;
      const card=this.cards.get(group) ?? this.section(group);
      const title=this.title(item.key)+(item.unit?" ("+item.unit+")":"");
      if(item.type==="info"){
        const value=Object.hasOwn(nativeLabels,item.value)?this.t(item.value):String(item.value);
        const unit=item.unit && typeof item.value==="number"?" "+item.unit:"";
        this.row(card,this.title(item.key),node("output",value+unit),item.key);
        this.controls.set(item.key,{item});
        continue;
      }
      const draft=this.edits.get(item.key);
      const value=draft?.value ?? item.value;
      let input,apply;
      if(item.type==="button"){
        input=button(this.t("perform"),()=>this.apply(item.key));
        input.setAttribute("aria-label",title+" · "+this.t("perform"));
        if(item.key==="reboot")input.className="danger";
        this.row(card,title,input,item.key);
      }else{
        if(item.type==="switch")input=toggle(value);
        else if(item.type==="select"){
          input=choices(Object.fromEntries(item.options.map(k=>[k,nativeLabels[k]?this.t(k):k])),value);
        }else input=numeric(value,item.min,item.max,item.step);
        const row=this.row(card,title,input,item.key);
        apply=button(this.t("save_action"),()=>this.apply(item.key));
        apply.className="primary apply";
        row.append(apply);
        if(item.key.endsWith("_interval"))row.append(node("small",this.t("interval")+(this.data.battery===true?" "+this.t("batteryHint"):"")));
        input.oninput=()=>{
          row.append(this.message);
          const next=input.type==="checkbox"?input.checked:input.value;
          if(String(next)===String(item.value))this.edits.delete(item.key);
          else this.edits.set(item.key,{value:next,previous:draft?.previous ?? item.value});
          this.feedback(this.dirty?"pending":null);
          this.sync();
        };
      }
      if(apply)apply.setAttribute("aria-label",this.t("apply")+": "+title);
      this.controls.set(item.key,{input,apply,item});
    }
  }

  sync(){
    if(!this.data || !this.message)return;
    this.grid.inert=!!this.saving;
    if(this.view==="audio"){
      this.save.disabled=this.revert.disabled=!!this.saving || !this.audioDirty;
    }
    for(const [key,{apply}] of this.controls){
      if(apply){
        apply.hidden=!this.edits.has(key);
        apply.disabled=!!this.saving || apply.hidden;
      }
    }
  }

  async apply(key){
    const control=this.controls.get(key);
    if(this.saving||!control?.input)return;
    const {item,input}=control;
    const action=item.type==="button";
    const draft=this.edits.get(key);
    if(!action && !draft)return;
    if(!action && !input.checkValidity()){
      input.closest("details").open=true;
      input.reportValidity();
      return;
    }
    const value=action?true:item.type==="number"?Number(draft.value):draft.value;
    let confirmed=false;
    if(item.confirm && !(item.key==="live_mode" && value==="disabled")){
      const warning={live_mode:"powerWarning",guard_here:"guardWarning",calibrate:"ptzWarning",reboot:"rebootWarning",privacy:"privacyWarning"}[key];
      const name=this.panel.camera?.name || "";
      confirmed=confirm([name,this.title(key),warning?this.t(warning):"",this.t("ask")].filter(Boolean).join("\n"));
      if(!confirmed)return;
    }
    this.saving=true;
    const row=input.closest?.(".control");
    if(row)row.append(this.message);
    this.feedback("saving");
    this.sync();
    const token=this.request;
    try{
      const updated=await this.panel.api("control",{control:key,desired:value,
        expected:action?null:draft.previous,confirmed});
      if(token!==this.request)return;
      this.data.controls=updated;
      const supported=new Set(updated.map(entry=>entry.key));
      for(const field of this.edits.keys()){
        if(!supported.has(field))this.edits.delete(field);
      }
      this.edits.delete(key);
      this.notice=action?"done":"applied";
      this.render();
      const updatedInput=this.controls.get(key)?.input;
      updatedInput?.closest?.(".control")?.append(this.message);
    }catch(error){
      if(token!==this.request)return;
      const code=error?.code;
      this.feedback(Object.hasOwn(nativeLabels,code)?code:"control_failed",true);
    }finally{
      this.saving=false;
      this.sync();
      if(token===this.request)this.controls.get(key)?.input?.focus?.({preventScroll:true});
    }
  }

  stopMicrophone(reason="micIdle"){
    const state=this.liveMic;
    this.liveMic=null;
    if(!state)return;
    clearTimeout(state.timeout);
    if(state.unsubscribe)Promise.resolve(state.unsubscribe()).catch(()=>{});
    state.context.close().catch(()=>{});
    if(this.meter && !this.data?.audio.listen)this.drawLevel();
    state.toggle.textContent=this.t("micPlay");
    state.message.textContent=this.t(reason);
  }

  async startMicrophone(toggle,message){
    if(this.liveMic){
      this.stopMicrophone();
      return;
    }
    const key=this.panel.camera.key;
    const context=new AudioContext({latencyHint:"interactive"});
    const state={context,toggle,message,at:0,peaks:[]};
    this.liveMic=state;
    toggle.textContent=this.t("micStop");
    message.textContent=this.t("micWaiting");
    const watchdog=delay=>{
      clearTimeout(state.timeout);
      state.timeout=setTimeout(()=>{
        if(this.liveMic===state)this.stopMicrophone("micFailed");
      },delay);
    };
    watchdog(36000);
    try{
      await context.resume();
      if(this.liveMic!==state)return;
      const unsub=await this.panel.ha.connection.subscribeMessage(event=>{
        if(this.liveMic!==state || this.panel.camera?.key!==key)return;
        if(!event.pcm || event.ended){
          this.stopMicrophone("micFailed");
          return;
        }
        const raw=atob(event.pcm);
        const pcm=context.createBuffer(1,raw.length/2,16000);
        const samples=pcm.getChannelData(0);
        for(let i=0;i<samples.length;i++){
          const sample=raw.charCodeAt(2*i) | (raw.charCodeAt(2*i+1)<<8);
          samples[i]=((sample<<16)>>16)/32768;
        }
        if(!this.data.audio.listen && this.meter){
          let energy=0;
          for(const sample of samples)energy+=sample*sample;
          state.current=Math.max(-96,10*Math.log10(energy/samples.length));
          const second=Math.floor(context.currentTime);
          if(state.second!==second){
            state.second=second;
            state.peaks.push(state.current);
            if(state.peaks.length>60)state.peaks.shift();
          }else{
            state.peaks[state.peaks.length-1]=Math.max(state.peaks.at(-1),state.current);
          }
          this.drawLevel();
        }
        const player=context.createBufferSource();
        player.buffer=pcm;
        player.connect(context.destination);
        const now=context.currentTime;
        if(state.at<now || state.at>now+0.75)state.at=now+0.15;
        player.start(state.at);
        state.at+=pcm.duration;
        if(message.textContent!==this.t("micPlaying"))message.textContent=this.t("micPlaying");
        watchdog(16000);
      },{type:"reolink_direct/room",action:"audio_live",key});
      if(this.liveMic!==state)await unsub();
      else state.unsubscribe=unsub;
    }catch{
      if(this.liveMic===state)this.stopMicrophone("micFailed");
    }
  }

  renderMicrophone(){
    const row=node("div",undefined,"soundHeader");
    const message=node("small",this.t("micIdle"));
    message.setAttribute("role","status");
    const toggle=button(this.t("micPlay"),()=>this.startMicrophone(toggle,message));
    row.append(toggle);
    if(this.panel.helpButton)row.append(this.panel.helpButton("micPlay"));
    row.append(message);
    this.grid.before(row);
  }

  renderLevel(){
    const chart=node("section",undefined,"soundChart");
    const header=node("div",undefined,"soundHeader");
    const title=node("h3",this.t("chartTitle"));
    header.append(title);
    if(this.panel.helpButton)header.append(this.panel.helpButton("audioChart"));
    const output=node("div",undefined,"soundValues");
    const canvas=node("canvas");
    canvas.setAttribute("role","img");
    canvas.setAttribute("aria-label",this.t("chartTitle"));
    const note=node("small");
    const axis=node("div",undefined,"soundAxis");
    axis.append(node("span","−60 s"),node("span","−30 s"),node("span",this.t("chartNow")));
    chart.append(header,output,canvas,axis,note);
    this.grid.before(chart);
    if(this.data.direct_mic)this.renderMicrophone();
    this.meter={chart,output,canvas,note,axis};
    this.drawLevel();
    this.resumeLevel();
  }

  stopLevel(){
    clearTimeout(this.levelTimer);
    this.levelTimer=null;
    this.levelToken=null;
  }

  resumeLevel(){
    if(!this.meter || this.levelToken || this.levelTimer || this.view!=="audio" ||
        this.root.host.hidden || this.panel.isConnected===false || document.hidden ||
        !this.data?.audio.listen || !this.meter.canvas.getContext)return;
    const token={};
    this.levelToken=token;
    this.panel.api("levels").then(result=>{
      if(this.levelToken!==token)return;
      this.samples=result;
      this.drawLevel(!result?"chartOffline":null);
    }).catch(()=>{
      if(this.levelToken!==token)return;
      this.samples=null;
      this.drawLevel("chartError");
    }).finally(()=>{
      if(this.levelToken!==token)return;
      this.levelToken=null;
      this.levelTimer=setTimeout(()=>{
        this.levelTimer=null;
        this.resumeLevel();
      },2000);
    });
  }

  drawLevel(issue=null){
    if(!this.meter)return;
    const {canvas,note,output}=this.meter;
    const live=!this.data.audio.listen && Number.isFinite(this.liveMic?.current);
    const enabled=this.data.audio.listen || live;
    const samples=live?this.liveMic:this.samples;
    const peaks=samples?.peaks || [];
    const peak=Math.max(...peaks.filter(Number.isFinite));
    const threshold=this.audio.threshold===""?NaN:Number(this.audio.threshold);
    const current=samples?.current;
    const fmt=n=>Number.isFinite(n)?n.toLocaleString(this.language,{maximumFractionDigits:1})+" dBFS":"–";
    output.replaceChildren();
    for(const [key,value] of [["levelValue",current],["chartMax",peak],["chartThreshold",threshold]]){
      const metric=node("span");
      metric.append(this.t(key),node("strong",fmt(value)));
      output.append(metric);
    }
    const message=live?"micPlaying":!enabled?"chartDisabled":issue || samples?.pause || (!Number.isFinite(current)?"chartOffline":"chartLegend");
    const paused=samples?.pause && !live && enabled && !issue;
    note.textContent=paused?(this.language==="de"?"Audioanalyse pausiert · ":"Analysis paused · ")+this.t(message):this.t(message);
    const modelKey={loading:"modelLoading",ready:"modelReady",error:"modelError"}[samples?.sound_model];
    if(modelKey && !paused && !issue && enabled)note.textContent+=" · "+this.t(modelKey);
    canvas.setAttribute("aria-label",[this.t("chartTitle"),this.t("levelValue"),fmt(current),this.t("chartMax"),fmt(peak),note.textContent].join(" · "));
    canvas.hidden=!enabled || !Number.isFinite(peak);
    this.meter.axis.hidden=canvas.hidden;
    if(!canvas.getContext)return;
    const width=Math.max(254,canvas.clientWidth || 640);
    const height=156;
    const scale=Math.min(3,window.devicePixelRatio || 1);
    canvas.width=Math.round(width*scale);
    canvas.height=height*scale;
    const ctx=canvas.getContext("2d");
    ctx.scale(scale,scale);
    const left=34,step=(width-left)/60;
    const y=n=>9+Math.min(96,Math.max(0,-n))*1.42;
    const theme=getComputedStyle(canvas);
    const color=(key,fallback)=>theme.getPropertyValue(key).trim()||fallback;
    ctx.font="12px system-ui";
    ctx.textBaseline="middle";
    ctx.textAlign="right";
    ctx.strokeStyle=color("--divider-color","#8886");
    ctx.fillStyle=color("--secondary-text-color","#808080");
    for(const db of [0,-24,-48,-72,-96]){
      ctx.fillText(String(db),left-6,y(db));
      ctx.beginPath();
      ctx.moveTo(left,y(db));
      ctx.lineTo(width,y(db));
      ctx.stroke();
    }
    ctx.fillStyle=color("--primary-color","#039be5");
    peaks.forEach((value,i)=>{
      if(!Number.isFinite(value))return;
      const top=y(value);
      ctx.fillRect(left+i*step,top,Math.max(1,step-1),Math.max(2,y(-96)-top));
    });
    if(Number.isFinite(threshold)){
      ctx.strokeStyle=color("--warning-color","#e89a20");
      ctx.setLineDash([6,4]);
      ctx.lineWidth=2;
      ctx.beginPath();
      ctx.moveTo(left,y(threshold));
      ctx.lineTo(width,y(threshold));
      ctx.stroke();
    }
  }

  renderAudio(){
    this.renderLevel();
    const config=this.strings.options.step.init;
    this.deviceControls();
    const batteryHint=this.language==="de"
      ?"Die Audioanalyse folgt dem Dauerbild unter Kamera. Sie pausiert bei fehlender Stromfreigabe oder niedrigem Akku und startet mit dem Livebild wieder. Zum kurzen Mithören genügt Live-Ton starten."
      :"Audio analysis follows the continuous video setting under Camera. It pauses when power or battery limits block video and resumes with the feed. Use Listen live for brief playback.";
    this.root.prepend(node("p",this.data.direct_mic && this.data.battery && !this.data.audio.audio_source
      ?batteryHint:this.data.direct_mic?this.t("micNote"):config.description));
    this.fields=new Map();
    for(const [section,keys] of Object.entries(groups)){
      if(section==="surroundings" && !Object.hasOwn(this.audio,"sound_score"))continue;
      const selected=keys.some(key=>this.audio[key]===true);
      const card=this.section(section,section==="sound" || Boolean(this.audio.listen && selected));
      if(section==="surroundings")card.append(node("p",this.t("modelInfo")));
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
          else if(key==="audio_source")options={"":this.t(this.data.rtsp?"own":this.data.direct_mic?"ownMic":"ownStream"),...this.data.sources};
          else options={"":this.t("none"),...this.data.engines};
          input=choices(options,value);
        }
        input.name=key;
        input.oninput=()=>{
          this.audio[key]=input.type==="checkbox"?input.checked:input.value;
          if(key==="threshold")this.drawLevel();
          this.audioDirty=Object.keys(this.audio).some(k=>String(this.audio[k])!==String(this.data.audio[k]));
          this.footer.before(this.message);
          this.feedback(this.audioDirty?"pending":null);
          this.sync();
        };
        this.row(card,config.data[key],input,key);
        this.fields.set(key,input);
      }
      if(section==="sound"){
        if(!this.data.direct_mic && !this.data.rtsp && !this.data.shared)card.append(node("p",this.t("noSource")));
      }
      if(section==="speech"){
        if(!Object.keys(this.data.engines).length)card.append(node("p",this.t("noEngine")));
        card.append(node("small",this.t("speechHint")));
      }
    }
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
      this.samples=null;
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
