// Values sent by the camera service stay stable across language changes.
const VIEWS = ["device","detection","audio","room"];
// Older profiles and per-camera setup guides stored a separate stream step.
const savedView = view => view==="streams" ? "device" : view;
const HELP_URL="https://github.com/Nomis91/ha-reolink-direct/blob/main/docs/";
// GitHub creates native section targets from the localized Markdown heading.
function helpAnchor(heading){
  return heading.toLowerCase().replace(/[^\p{L}\p{M}\p{N}_ -]/gu,"").replaceAll(" ","-");
}

const HELP={
  openMoment:["Ereignis öffnen","Open event","Ruft die Aufnahmen der ausgewählten Kameras ab dem gemeldeten Zeitpunkt ab. Das kann Akkukameras wecken.","Search the selected cameras for recordings starting at the reported time. This can wake battery cameras."],
  linkRefresh:["Status aktualisieren","Refresh status","Zeigt letzten erfolgreichen Kontakt, Fehlerphase und nächsten Versuch. Der Abruf liest nur den gespeicherten Zustand.","Show the last successful contact, failure stage and next retry. Reads cached status only."],
  planLink: ["In anderen Grundrissen anzeigen","Display on other floor plans","Wähle einen Zielplan und eine Etage für die eingemessene Kamera. Der Plan nutzt ausschließlich bestehende Bildprüfungen.","Choose a target plan and floor for the calibrated camera. The plan uses existing scans only."],
  planAnchors: ["Bezugspunkte im Zielplan","Target plan anchors","Markiere A und B an denselben Stellen wie im Kameragrundriss. Zwei weit auseinanderliegende Punkte erhöhen die Genauigkeit.","Place A and B at corresponding floor positions. Widely spaced points improve accuracy."],
  planMarkers: ["Anzeigedauer der Marker","Marker lifetime","Nach einem Bildausfall bleiben letzte Treffer bis zum Zeitlimit als veraltet sichtbar. Ein leeres Bild löscht sie sofort.","A failed scan marks previous detections as stale until expiry. An empty successful scan clears them immediately."],
  viewCheck: ["Kameraperspektive","Camera perspective","Prüft die Einmessung anhand fester Bildmerkmale und verfügbarer Kamerawerte. Drei übereinstimmende Abweichungen lösen eine Warnung aus.","Checks calibration against stable features and available camera readings. Three consistent changes trigger a warning."],
  crossingLine: ["Virtuelle Linie","Virtual line","Lege eine Linie im Bild fest und aktiviere die Meldungen. Bei einer Überquerung löst Home Assistant das Ereignis reolink_direct_line_crossed aus.","Draw a line and enable reporting. Each confirmed crossing fires reolink_direct_line_crossed in Home Assistant."],
  crossingPoints: ["Endpunkte der Linie","Line endpoints","Wähle Punkt 1 oder 2. Tippe auf das Bild oder gib X und Y in Prozent ab links oben ein. Die Pfeile markieren A und B.","Select point 1 or 2. Tap the image or enter X and Y as percentages from the top left. The arrows mark sides A and B."],
  crossingClasses: ["Objektklassen für die Linie","Line object classes","Wähle mindestens eine Klasse. Die Linie berücksichtigt die lokalen Treffer nach Anwendung der Ausschlussbereiche.","Choose at least one class. The line uses local detections after exclusion areas have been applied."],
  crossingGap: ["Zeitlimit für Überquerungen","Crossing time limit","Die Zeit zwischen zwei Aufnahmen darf diesen Wert nicht überschreiten. Bei einer größeren Lücke beginnt die Zuordnung neu.","If the time between captures exceeds this limit, tracking starts over. Short crossings may fall between frames."],
  timeline: ["Ereignisverlauf","Event history","Zeigt die letzten 200 Einträge dieses Kanals. Ein abgelaufenes Signal beweist keinen leeren Raum. Das Löschen betrifft nur diesen Verlauf.","Shows the last 200 entries for this channel. An expired signal does not prove a room is empty. Clearing only affects this history."],
  exclusions: ["Ausschlussbereiche","Exclusion areas","Zeichne Flächen für die lokale Auswertung. Der Test zeigt die Wirkung vor dem Speichern. Das Bild und die kamerainternen Meldungen bleiben unverändert.","Draw areas for local analysis. Test the effect before saving. Images and native camera events stay unchanged."],
  areaClasses: ["Klassen je Ausschlussbereich","Classes per exclusion area","Deaktiviere „Alle Klassen“ und wähle mindestens eine Klasse. Andere Klassen bleiben in diesem Bereich sichtbar und werden gezählt.","Uncheck All classes and select at least one class. Other classes stay visible and still count in this area."],
  areaPoints: ["Eckpunkte im Kamerabild","Vertices in the camera image","Wähle einen vorhandenen Punkt und tippe auf seine neue Position. Alternativ gib X und Y als Prozent der Bildbreite und -höhe ab links oben ein.","Select an existing point, then tap its new position. Or enter X and Y as percentages of image width and height from the top left."],
  loadAll: ["Alle Kameras testen", "Test all cameras", "Wählt auch pausierte Kameras aus. Akkukameras können dabei aufwachen.", "Includes paused cameras. Battery cameras may wake up."],
  loadActive: ["Aktive Bildprüfungen auswählen", "Select active image checks", "Wählt Kameras mit einem Prüfintervall über null Sekunden aus.", "Selects cameras whose check interval is above zero."],
  loadStart: ["Kamera-Lasttest starten", "Start the camera load test", "Misst drei Runden mit bis zu acht parallelen Bildabrufen. Die Auswertung teilt sich das Modell mit dem laufenden Betrieb.", "Measures three rounds with up to eight concurrent captures. Analysis shares the model with normal checks."],
  loadStop: ["Kamera-Lasttest abbrechen", "Cancel the camera load test", "Stoppt weitere Messungen. Laufende Bildabrufe und Analysen können noch fertig werden.", "Stops further measurements. Pending captures and analyses may finish."],
  loadRead: ["Lasttestergebnis abrufen", "Retrieve load test results", "Zeigt den aktuellen Stand oder das letzte Ergebnis seit dem Start von Home Assistant.", "Displays progress or the last result since Home Assistant started."],
  loadJump: ["Zeitvorschläge für die Bildprüfung", "Suggested image check intervals", "Öffnet den Lasttest unter Allgemein. Die vorgeschlagenen Intervalle kannst du pro Kamera übernehmen.", "Opens the load test under General. Set the suggested intervals individually for each camera."],

  setting_probe_battery: ["Akku-Livebild testen","Test battery video","Prüft die Stromquelle, dekodiert ein einziges Schlüsselbild und schließt die Verbindung. Nur bei externer Versorgung oberhalb der Schutzgrenze.","Check the power source, decode one keyframe and close the feed. Requires external power above the cutoff."],
  setting_probe_battery_result: ["Letzte Videoprüfung","Last video check","Zeigt das Ergebnis der letzten manuellen Prüfung seit dem Laden dieser Kamera an.","Shows the last manual test result since this camera was loaded."],
  setting_power_input: ["Stromquelle", "Power source", "Die Kamera meldet Akku, Netzteil oder Solarpanel. Beim Laden ohne Angabe zum Anschluss bleibt der Typ unbekannt.", "The camera can report battery, adapter or solar panel. Charging alone cannot identify the connector."],
  setting_charge_state: ["Ladestatus", "Charge state", "Zeigt Laden, Voll oder Entladen. Ein volles Gerät kann weiterhin am Netzteil hängen.", "Shows charging, full or discharging. A full battery can still be connected to an adapter."],
  setting_live_status: ["Status des Dauerstreams", "Continuous video status", "Der Status zeigt den Start, den letzten Stoppgrund und mögliche Verbindungsfehler. Aktualisiere die Einstellungen für den aktuellen Wert.", "Shows startup, pause reason and connection errors. Refresh the settings for the latest value."],
  setting_battery_percent: ["Akkustand", "Battery level", "Letzter gemeldeter Akkustand. Bei schlafenden Kameras kann der Wert älter sein.", "Latest reported charge. Sleeping cameras may show an older value."],
  setting_battery_reserve: ["Akku-Untergrenze", "Battery cutoff", "Bei diesem Prozentwert stoppt das Akku-Livebild. Der nächste Start erfordert externe Versorgung und fünf Prozentpunkte über der Grenze.", "Stop at or below this percentage. Restart requires external power and five percentage points above the limit."],
  setting_live_mode: ["Dauerstream", "Continuous video", "Standardmäßig aus. Nur bei Solarladung stoppt das Bild im Schatten, sobald die Ladung endet. Bis zur Akku-Grenze läuft nach dem Abziehen weiter. Zeige die Kamera Akku-Livebild im Dashboard an.", "Off by default. Solar mode stops when charging ends. Run to cutoff continues after unplugging. Use the Battery live view camera on your dashboard."],
  setting_refresh_power: ["Stromquelle prüfen", "Check power source", "Fragt nur den Akkustatus neu ab. Dadurch kann die Kamera aufwachen.", "Ask for a fresh battery report. This can wake the camera."],

  micPlay: ["Live-Ton starten","Listen live","Öffnet das eigene Mikrofon der Kamera über das lokale Netzwerk. Stoppe den Ton zum Energiesparen. Die Analyse bleibt unabhängig davon eingestellt.","Open the camera microphone over the local network. Stop listening to save battery. Analysis is configured separately."],
  probeStream: ["Hauptstream prüfen", "Test main stream", "Ruft über Home Assistant zwei neue Schlüsselbilder ab. Der Test kann bis zu 25 Sekunden dauern.", "Ask Home Assistant to decode two new keyframes. This may take up to 25 seconds."],
  visionReload: ["Erkennungsstatus abrufen", "Refresh detection status", "Liest die letzten Messwerte und Kamerameldungen des Kanals, ohne ein Bild anzufordern.", "Read the last measurements and camera events for this channel without requesting a frame."],
  previewSource: ["Erkennungsquelle", "Detection source", "Beide Quellen zeigt Kameraereignisse im Bild und markiert lokal gefundene Kandidaten derselben Klasse pink. Die Kamera liefert keine Koordinaten.", "Both sources displays camera reports in the frame and marks matching local candidates in pink. The camera supplies no coordinates."],
  audioChart: ["Audiopegel","Audio level","Der aktuelle Pegel und die Spitzen der letzten Minute helfen beim Einstellen der Rufschwelle. 0 dBFS ist die digitale Obergrenze.","Use the current level and last minute of peaks to adjust call sensitivity. 0 dBFS is digital full scale."],
  previewMarks: ["Markierungen anzeigen", "Show markers", "Zeigt Kamerameldungen am Bildrand. Pink gestrichelte Rahmen sind lokale Treffer derselben Klasse. Das Bild bleibt beim Umschalten erhalten.", "Shows camera reports at the frame edge. Dashed pink outlines are local hits of the reported class. Toggling keeps the same frame."],
  previewAuto: ["Alle 5 s aktualisieren", "Refresh every 5 s", "Fordert fünf Sekunden nach jeder abgeschlossenen Auswertung das nächste Bild an. Zuklappen beendet die Folge.", "Fetch another frame five seconds after each completed check. Collapse the preview to stop."],
  previewRefresh: ["Bild aktualisieren", "Refresh image", "Ruft ein einzelnes Bild ab. Die lokale Analyse verwendet genau diesen Bildausschnitt.", "Get one snapshot and analyze this exact frame locally."],
  zoneDelete: ["Zone entfernen","Remove zone","Entfernt diesen Kreis aus dem Entwurf. Speichern übernimmt die neue Liste.","Remove this circle from the draft. Save to persist the new list."],
  corners: ["Bodenecken","Floor corners","Wähle die Nummer der Ecke und tippe dann auf den Boden im Foto. Markiere alle vier Punkte im Uhrzeigersinn.","Select the corner number, then tap the floor in the photo. Mark all four clockwise."],
  applyValue: ["Übernehmen","Apply","Schreibt nur den zugehörigen Wert auf die Kamera. Kontrolliere danach die Rückmeldung.","Write the adjacent value only. Check the response afterwards."],
  camera: ["Kamera auswählen", "Select camera", "Wähle den gewünschten Kanal. Speichere offene Änderungen vor dem Wechsel.", "Choose a channel. Save drafts before switching."],
  topic: ["Thema auswählen", "Select topic", "Das gewählte Thema bleibt beim Kamerawechsel geöffnet.", "The selected topic stays open when you change cameras."],
  generalTab: ["Allgemein", "General", "Hier legst du die Ansicht für dein Profil in diesem Browser fest.", "Choose how the panel looks for your profile in this browser."],
  byTopic: ["Themen", "Topics", "Die Tabs wechseln den Bereich für die gewählte Kamera.", "Tabs switch topics for the selected camera."],
  byCamera: ["Kameras", "Cameras", "Vergleiche dasselbe Thema über mehrere Kameras. Änderungen gelten nur für das gewählte Gerät.", "Compare a topic across cameras. Changes apply to the selected device."],
  startCamera: ["Startkamera", "Startup camera", "Beim nächsten Öffnen wird dieser Kanal gewählt. Fehlt er, öffnet sich die erste geladene Kamera.", "This channel opens on the next visit. The first loaded camera is the fallback."],
  startTopic: ["Startthema", "Startup topic", "Ein festes Startthema hat Vorrang vor dem gespeicherten Assistentenschritt.", "A fixed startup topic takes priority over the saved wizard step."],
  cameraOrder: ["Reihenfolge", "Camera order", "Die Sortierung gilt für Liste und Tabs. Favoriten stehen in jeder Gruppe vorn.", "Sort the picker and tabs. Favorites come first."],
  cameraSearch: ["Kameras suchen", "Find cameras", "Gib einen Teil des Namens, Modells oder gespeicherten Raums ein.", "Type part of a name, model or saved room."],
  cameraFilter: ["Kamerafilter", "Camera filters", "Der Filter wirkt zusammen mit dem Suchtext nur in der Übersicht.", "Combine a filter with the search text to narrow the overview only."],
  clearFilter: ["Filter löschen", "Clear filters", "Zeigt wieder alle geladenen Kameras. Sterne bleiben erhalten.", "Show all loaded channels and keep favorites."],
  resetPrefs: ["Ansicht zurücksetzen", "Reset view", "Entfernt Favoriten und Startvorgaben in diesem Browser. Die Kamera behält ihre Werte.", "Clear local favorites and startup preferences. Camera values are retained."],
  returnPanel: ["Zurück zum Panel", "Back to panel", "Öffnet das zuvor gewählte Thema mit deinen offenen Eingaben.", "Return to the previous topic and its drafts."],
  guideToggle: ["Einrichtungsassistent", "Setup wizard", "Blende die Anleitung ein oder aus. Du kannst sie pro Kanal erneut starten.", "Show or hide the guide. You can restart it per channel."],
  guideBack: ["Vorheriger Schritt", "Previous step", "Speichert den Assistentenschritt. Geänderte Regler separat übernehmen.", "Records your setup step. Apply changed controls separately."],
  guideNext: ["Nächster Schritt", "Next step", "Speichert den Assistentenschritt. Geänderte Regler separat übernehmen.", "Records your setup step. Apply changed controls separately."],
  reportBug: ["Fehler melden","Report bug","Prüfe die ausgewählten Diagnosedaten und den optionalen Screenshot, bevor du den Bericht auf GitHub veröffentlichst.","Review the selected diagnostics and optional screenshot before publishing on GitHub."],
  overviewTitle: ["Kameraübersicht", "Camera overview", "Mit dem Stern setzt du Favoriten nach vorn. Öffnen wechselt zur Kamera.", "Star favorites to keep them first. Open switches to that camera."],
  systemInfo: ["Systeminformationen", "System information", "Vergleiche vor einem Fehlerbericht die installierte Version mit der Veröffentlichung.", "Compare the installed version with the release before filing a report."],
  deviceTab: ["Kamera", "Camera", "Hier findest du die Gerätefunktionen und die Einstellungen für Haupt- und Nebenstream, sofern die Kamera sie unterstützt.", "This tab includes device controls and main stream and substream settings supported by the camera."],
  detectionTab: ["Erkennung", "Detection", "Unterscheide Kameraereignisse von der lokalen Einzelbildprüfung.", "Camera events and local snapshot checks have different timing."],
  audioTab: ["Audio", "Audio", "Die Analyse benötigt eine Tonquelle. Speichern lädt den Geräteeintrag neu.", "Analysis needs an audio source. Saving reloads the device entry."],
  roomTab: ["Räume einmessen", "Room calibration", "Ordne sichtbare Bodenpunkte einem Grundriss zu. Nach jeder Kamerabewegung prüfen.", "Map visible floor points to a plan. Recheck after moving the camera."],
  auto: ["Automatisch einmessen", "Auto calibration", "Prüfe alle vier vorgeschlagenen Bodenecken vor dem Speichern.", "Verify all four proposed floor corners before saving."],
  load: ["Kamerabild laden", "Load frame", "Lädt ein aktuelles Einzelbild. Halte die Kamera danach in derselben Position.", "Loads a still image. Keep the camera in the same position afterwards."],
  scan: ["Jetzt prüfen", "Scan now", "Wertet ein neues Bild mit dem gespeicherten Grundriss aus. Entwürfe zuerst speichern.", "Analyze a new frame using the saved floor plan. Save drafts first."],
  profile: ["Objektivprofil", "Lens profile", "Vergleiche Modellvariante und Zoom mit dem Vorschlag. Bei Abweichungen die Bildwinkel manuell setzen.", "Match hardware and zoom to the proposed profile. Enter angles manually if needed."],
  height: ["Montagehöhe", "Lens height", "Miss senkrecht vom Boden bis zur Mitte des Objektivs in Metern.", "Measure vertically from the floor to the lens centre in metres."],
  tilt: ["Neigung", "Tilt", "Waagerecht entspricht 0 Grad, senkrecht nach unten 90 Grad.", "Horizontal is 0 degrees. Straight down is 90 degrees."],
  distance: ["Bodenabstand", "Floor distance", "Miss am Boden vom Lot unter der Kamera bis zum Punkt im Bildzentrum.", "Measure along the floor from directly below the lens to the centre target."],
  derive: ["Neigung berechnen", "Calculate tilt", "Berechnet aus Höhe und Bodenabstand den Blickwinkel. Das Fadenkreuz muss auf dem Boden liegen.", "Use height and distance to calculate tilt. The crosshair must point at the floor."],
  hfov: ["Horizontaler Bildwinkel", "Horizontal field of view", "Trage den horizontalen Winkel des aktuellen Bildausschnitts ein. Ein Diagonalwert verfälscht die Breite.", "Use the current horizontal angle. A diagonal angle distorts width."],
  vfov: ["Vertikaler Bildwinkel", "Vertical field of view", "Verwende den vertikalen Bildwinkel bei der gewählten Zoomstufe.", "Use the vertical angle for the current zoom level."],
  roll: ["Drehung", "Roll", "Korrigiert eine seitlich verdrehte Montage. Prüfe waagerechte Kanten.", "Compensate for a tilted horizon. Check horizontal edges."],
  radial: ["Randkorrektur", "Lens correction", "Beginne mit 0. Vergleiche bekannte Strecken in der Mitte und am Bildrand.", "Start at zero. Compare measured lengths in the centre and near the edge."],
  estimate: ["Maße schätzen", "Estimate dimensions", "Markiere ein Rechteck am Boden. Vergleiche den Vorschlag mit einer gemessenen Strecke.", "Mark a rectangle on the floor. Compare the estimate with a measured distance."],
  checkLens: ["Maße vergleichen", "Check dimensions", "Prüft die eingegebenen Seiten gegen die Projektion. Bei Abweichungen Winkel und Ecken prüfen.", "Compare measured sides with the projection. Check tilt and corners if they disagree."],
  undo: ["Letzten Punkt entfernen", "Undo point", "Entfernt die zuletzt gesetzte Ecke des Entwurfs.", "Remove the last draft corner."],
  reset: ["Neu markieren", "Start over", "Leert die Markierungen im Entwurf. Die gespeicherte Messung bleibt bis zum Speichern erhalten.", "Clear draft points. The saved calibration remains until you save."],
  revert: ["Entwurf verwerfen", "Discard draft", "Stellt die zuletzt gespeicherte Raumgeometrie wieder her.", "Restore the last saved room geometry."],
  name: ["Raumname", "Room name", "Nutze einen eindeutigen Namen. Danach findest du die Kamera auch über die Raumsuche.", "Use a distinctive room name so you can search by room."],
  relative: ["Relative Positionen", "Relative positions", "Beide Achsen reichen von 0 bis 100 Prozent. Beim Wechsel der Einheit die Zonen prüfen.", "Both axes range from 0 to 100 percent. Recheck zones when changing units."],
  width: ["Breite", "Width", "Miss die Strecke zwischen Bodenpunkt 1 und 2 in Metern.", "Measure the floor distance from corner 1 to 2 in metres."],
  depth: ["Tiefe", "Depth", "Miss die Strecke zwischen Bodenpunkt 2 und 3 in Metern.", "Measure the floor distance from corner 2 to 3 in metres."],
  zone: ["Bereich", "Zone", "Gib einen eindeutigen Namen ein und tippe im Plan auf den Mittelpunkt.", "Enter a unique name and tap the centre on the plan."],
  radius: ["Radius", "Radius", "Legt den Abstand vom Mittelpunkt zum Rand fest. Beachte Meter oder Prozent.", "Sets the distance from centre to edge. Check the unit first."],
  save: ["Einmessung speichern", "Save calibration", "Ersetzt die gespeicherte Geometrie dieses Kanals. Prüfe Eckpunkte und Zonen.", "Replace the saved geometry for this channel. Review corners and zones first."],
  remove: ["Einmessung löschen", "Delete calibration", "Entfernt den gespeicherten Raum und seine Zonen für diesen Kanal.", "Remove the saved room and its zones for this channel."],
  recognition: ["Objektklassen", "Object classes", "Wähle die Klassen, deren Positionen im Plan erscheinen sollen.", "Choose which types of objects appear on the map."],
  zonesTitle: ["Zonen bearbeiten", "Edit zones", "Prüfe die Kreisgrenzen mit einem Test am Rand. Erst Speichern übernimmt Änderungen.", "Check the edges of each circle with a test. Save to persist changes."],
  plan: ["Grundriss", "Floor plan", "Die untere Mitte des Erkennungsrahmens liefert die geschätzte Position.", "The bottom centre of the detection box estimates floor position."],
  findSetting: ["Einstellung suchen", "Find a setting", "Suche nach Gruppe oder Regler. Escape löscht die Suche und stellt die Rubriken wieder her.", "Search groups or controls. Escape clears the filter and restores expanded sections."],
  saveAudio: ["Audio speichern", "Save audio", "Lädt den Eintrag mit allen Kanälen neu. Prüfe anschließend die Pegelanzeige.", "Reloads the entry with all channels. Check the level afterwards."],
  revertAudio: ["Audio verwerfen", "Discard audio edits", "Lädt die zuletzt gespeicherten Audiowerte in den Entwurf.", "Restore saved audio settings in the editor."],
  retry: ["Erneut laden", "Reload", "Liest den aktuellen Stand. Sichere offene Änderungen vor dem Neuladen.", "Read the current state. Save pending changes before reloading."],
  setting_listen: ["Audioanalyse aktivieren", "Enable audio analysis", "Startet die laufende Analyse des gewählten Audiostreams. Prüfe danach den Pegel.", "Starts continuous analysis of the selected audio stream. Check the level afterwards."],
  setting_audio_source: ["Andere Tonquelle (optional, Kamera mit RTSP-Ton)", "Alternative audio source (optional camera with RTSP audio)", "Wähle ein Mikrofon im überwachten Raum. Alle Audiomelder nutzen diese Quelle.", "Choose a microphone in the monitored room. All sound detectors use it."],
  setting_noise: ["Geräusche erkennen", "Detect sounds", "Erkennt plötzliche Pegelanstiege gegenüber dem Hintergrund.", "Detects sudden rises above the background level."],
  setting_noise_rise: ["Anstieg über Hintergrund (dB, 3–35)", "Rise above background (dB, 3–35)", "Mehr Dezibel erfordern einen größeren Unterschied zum Hintergrund.", "More decibels require a larger change above background."],
  setting_noise_duration: ["Geräuschdauer (100-ms-Schritte, 1–30)", "Sound duration (100 ms steps, 1–30)", "Bestimmt, wie lange ein Geräusch über der Schwelle bleiben muss.", "Sets how long noise must remain above the threshold."],
  setting_call: ["Laute Rufe nach Pegel erkennen", "Detect loud calls by level", "Erkennt anhaltend laute Signale, auch ohne Worterkennung.", "Detect sustained loud sounds even without transcription."],
  setting_voice_filter: ["Rufe auf stimmähnliche Klänge beschränken", "Restrict calls to voice-like sounds", "Sucht nach Obertönen einer Stimme. Auch Musik kann auslösen.", "Look for voice harmonics. Music can also trigger detection."],
  setting_threshold: ["Rufschwelle (dBFS)", "Call threshold (dBFS)", "Ein Wert näher an 0 dBFS erfordert ein lauteres Signal.", "A value closer to 0 dBFS requires a louder signal."],
  setting_duration: ["Mindestdauer (100-ms-Schritte)", "Minimum duration (100 ms steps)", "Eine längere Mindestdauer blendet kurze Spitzen aus.", "A longer minimum duration ignores brief peaks."],
  setting_siren: ["Sirenen mit wechselnder Tonhöhe erkennen", "Detect sirens with changing pitch", "Sucht nach wiederholten Tonhöhenwechseln. Gleichmäßige Töne können ausbleiben.", "Looks for repeated pitch changes. Steady tones may be missed."],
  setting_siren_level: ["Mindestpegel der Sirene (dBFS, −70 bis −5)", "Minimum siren level (dBFS, −70 to −5)", "Leise Sirenen benötigen eine niedrigere Pegelschwelle.", "Lower the level threshold for quiet sirens."],
  setting_siren_cycles: ["Tonwechselzyklen in 8 Sekunden (1–5)", "Pitch cycles in 8 seconds (1–5)", "Mehr Tonwechsel reduzieren kurze Fehlalarme und verlängern die Reaktionszeit.", "More pitch cycles reject short sounds and increase response time."],
  setting_sound_score: ["Mindestwert des Modells (%, 5–95)","Minimum model score (%, 5–95)","Höhere Werte reduzieren Fehlmeldungen, können aber kurze Treffer ausblenden.","Higher values reduce false positives but may miss brief sounds."],
  setting_dog_bark: ["Hundebellen","Dog barking","Reagiert auf Bellen, auch aus der Nachbarschaft.","Includes barking from neighbouring properties."],
  setting_cat_meow: ["Katzenmiauen","Cat meowing","Miauen kann mit hohen Rufen verwechselt werden.","High-pitched calls can resemble meows."],
  setting_baby_cry: ["Babyweinen","Baby crying","Erkennt das Weinen von Säuglingen. Prüfe den Melder mit deinem Babyphone.","Detects infant cries. Check with your baby monitor."],
  setting_steps: ["Schritte","Footsteps","Wind und weicher Boden können Schritte verdecken.","Wind and soft surfaces can mask footsteps."],
  setting_doorbell: ["Türklingel","Doorbell","Prüfe den Klang deiner eigenen Klingel.","Test your own doorbell chime."],
  setting_knocking: ["Klopfen","Knocking","Auch Schläge auf Holz können auslösen.","Impacts on wood can also trigger this sensor."],
  setting_glass_break: ["Splittern und Glasbruch","Shattering and glass breakage","Auch splitterndes Geschirr kann auslösen.","Breaking dishes can also trigger this sensor."],
  setting_car_horn: ["Autohupe","Car horn","Erfasst auch Hupen auf der Straße.","Can include horns from the street."],
  setting_engine_start: ["Motorstart","Engine starting","Achtet auf das Anlassen eines Motors.","Listens for an engine starting."],
  setting_smoke_alarm: ["Rauchmelderton","Smoke alarm sound","Erkennt typische Warntöne. Kein Ersatz für einen Rauchmelder.","Recognises common alarms. Never a replacement for a smoke detector."],
  setting_speech: ["Wörter und Sätze erkennen (Wyoming erforderlich)", "Detect words and phrases (requires Wyoming)", "Sendet kurze Tonabschnitte zur Transkription an den gewählten Dienst. Prüfe den Datenschutz.", "Sends short audio clips to the selected transcription service. Review its privacy settings."],
  setting_words: ["Wörter oder Sätze, durch Kommas getrennt", "Words or phrases separated by commas", "Begriffe durch Kommas trennen. Teste auch ähnlich klingende Wörter.", "Separate phrases with commas. Test similar sounding words too."],
  setting_language: ["Sprache der Spracherkennung", "Speech recognition language", "Wähle die tatsächlich gesprochene Sprache unabhängig von der Panelsprache.", "Match the language being spoken, independently of the panel language."],
  setting_engine: ["Wyoming-Spracherkennung", "Wyoming speech recognition", "Wähle den Wyoming-Dienst, der Zugriff auf die Tonabschnitte erhalten soll.", "Select the Wyoming service that should receive the audio clips."],
  setting_pir: ["PIR-Bewegungssensor", "PIR motion sensor", "Aktiviert den Infrarotsensor für bewegte Wärmequellen.", "Enable passive infrared detection of moving heat sources."],
  setting_sensitivity: ["PIR-Empfindlichkeit", "PIR sensitivity", "Passt die Reaktion des PIR-Sensors an. Prüfe nahe und entfernte Bewegungen.", "Adjust PIR response. Test motion at short and long distances."],
  setting_motion: ["Bewegungsempfindlichkeit", "Motion sensitivity", "Reagiert auf Bildveränderungen. Bei Fehlalarmen durch Schatten die Empfindlichkeit senken.", "Responds to image changes. Reduce sensitivity if shadows trigger alerts."],
  setting_baby: ["Babyschrei-Empfindlichkeit", "Baby crying sensitivity", "Stellt die kamerainterne Erkennung von Babygeschrei ein. Prüfe sie getrennt von der lokalen Tonanalyse.", "Adjust the built-in baby crying detector. Test separately from local audio analysis."],
  setting_ir_lights: ["Infrarotlicht bei Nacht", "Infrared lights at night", "Beleuchtet die Szene bei Dunkelheit. Glas kann Infrarotlicht zurückwerfen.", "Illuminate a dark scene. Glass may reflect infrared light."],
  setting_power_led: ["Status-LED", "Status LED", "Schaltet die sichtbare Betriebsanzeige der Kamera.", "Toggle the visible device status light."],
  setting_spotlight: ["Scheinwerfer", "Spotlight", "Schaltet weißes Licht zur Ausleuchtung der Szene.", "Switch on white light to illuminate the scene."],
  setting_brightness_light: ["Helligkeit des Scheinwerfers", "Spotlight brightness", "Regelt die Leistung des Scheinwerfers. Prüfe helle Flächen auf Überbelichtung.", "Adjust spotlight output. Check bright surfaces for clipping."],
  setting_mode: ["Tag-Nacht-Modus", "Day/night mode", "Legt fest, ob die Kamera automatisch zwischen Tag und Nacht wechselt.", "Choose whether to switch between day and night automatically."],
  setting_flicker: ["Anti-Flimmern", "Anti-flicker", "Passt die Belichtung an künstliches Licht an. In Deutschland zuerst 50 Hz testen.", "Match exposure to artificial lighting. Try 50 Hz first in Germany."],
  setting_night_threshold: ["Schwelle für Tag-Nacht-Umschaltung", "Day/night switching threshold", "Verschiebt den Helligkeitspunkt der Tag-Nacht-Umschaltung. In der Dämmerung prüfen.", "Adjust the light level for day and night switching. Test at dusk."],
  setting_image_brightness: ["Bildhelligkeit", "Brightness", "Verschiebt die Bildhelligkeit. Prüfe Schatten und helle Fenster gleichzeitig.", "Adjust image brightness. Check shadows and bright windows together."],
  setting_image_contrast: ["Bildkontrast", "Contrast", "Verändert den Abstand zwischen hellen und dunklen Bildteilen.", "Adjust the separation between light and dark areas."],
  setting_image_saturation: ["Farbsättigung", "Saturation", "Regelt die Farbintensität. Nutze einen bekannten Gegenstand als Referenz.", "Adjust color intensity using a familiar object as reference."],
  setting_image_sharpness: ["Bildschärfe", "Sharpness", "Betont Kanten. Zu hohe Werte verstärken Rauschen und helle Säume.", "Enhance edges. High values can amplify noise and halos."],
  setting_image_hue: ["Farbton", "Hue", "Korrigiert den Farbton. Vergleiche bei gleichbleibendem Licht.", "Adjust hue under consistent lighting."],
  setting_autofocus: ["Autofokus", "Autofocus", "Lässt die Kamera nach einer Änderung des Bildausschnitts selbst scharfstellen.", "Let the camera refocus automatically after reframing."],
  setting_focus: ["Manueller Fokus", "Manual focus", "Stelle bei festem Motiv nach. Autofokus kann den Wert überschreiben.", "Fine-tune a stationary subject. Autofocus may override the value."],
  setting_zoom: ["Optischer Zoom", "Optical zoom", "Ändert den Bildausschnitt. Danach Raum und Zonen neu prüfen.", "Change the framing. Recheck room calibration and zones afterwards."],
  setting_tracking: ["Automatisches Tracking", "Automatic tracking", "Die Kamera folgt erkannten Zielen. Bewegungen verändern die Zuordnung zum Grundriss.", "Follow detected targets. Movement changes the floor projection."],
  setting_tracking_disappear_time: ["Rückkehr nach Verschwinden", "Return after target disappears", "Legt fest, wie lange die Kamera auf ein verschwundenes Ziel wartet.", "Set how long to wait for a lost target."],
  setting_tracking_stop_time: ["Rückkehr bei Stillstand", "Return when target stops", "Bestimmt die Wartezeit bei einem stehenden Ziel.", "Set how long to wait when a target stops."],
  setting_guard: ["Automatisch zur Startposition", "Return to home position automatically", "Aktiviert die automatische Rückkehr zur gespeicherten Blickrichtung.", "Enable automatic return to the saved direction."],
  setting_guard_time: ["Rückkehrzeit zur Startposition", "Home position return time", "So lange wartet die Kamera vor der Rückkehr zur Startposition.", "Set the wait before returning to the guard position."],
  setting_guard_here: ["Aktuelle Position als Startposition setzen", "Set current position as home", "Überschreibt die bisherige Startposition mit der aktuellen Ausrichtung.", "Replace the saved guard position with the current direction."],
  setting_calibrate: ["PTZ kalibrieren", "Calibrate PTZ", "Bewegt die Kamera zur Kalibrierung der Motoren. Schwenkbereich vorher freihalten.", "Moves the motors for calibration. Clear the motion path first."],
  setting_privacy: ["Privatsphäre-Modus", "Privacy mode", "Kann Bild und Ereignisse unterbrechen. Prüfe anschließend die Verfügbarkeit.", "May interrupt video and events. Check availability afterwards."],
  setting_recording: ["Aufzeichnung bei Ereignis", "Event recording", "Steuert die Aufzeichnung nach dem Zeitplan der Kamera. Prüfe Speicher und Zeitplan.", "Control recording under the camera schedule. Check storage and schedule."],
  setting_post_record: ["Nachaufzeichnungszeit", "Post-recording duration", "Verlängert den gespeicherten Clip nach dem Ereignis. Mehr Zeit benötigt mehr Speicher.", "Extend clips after events. Longer clips use more storage."],
  setting_record_audio: ["Audio aufnehmen", "Record audio", "Nimmt Mikrofonton in Kameraclips auf. Prüfe, wer diese Clips abrufen darf.", "Include microphone audio in recordings. Review who can access them."],
  setting_email: ["E-Mail bei Ereignis", "Email on event", "Nutzt Empfänger und E-Mail-Zeitplan der Kamera für Ereignisse.", "Use the camera’s configured email recipients and schedule for alerts."],
  setting_ftp: ["FTP-Upload", "FTP upload", "Überträgt Dateien an das konfigurierte FTP-Ziel. Prüfe Ziel und freien Speicher.", "Send files to the configured FTP destination. Check access and free space."],
  setting_push: ["Push-Benachrichtigungen", "Push notifications", "Schaltet Ereignisbenachrichtigungen der Kamera-App gemäß Zeitplan.", "Toggle scheduled event notifications in the camera app."],
  setting_siren_event: ["Sirene bei Ereignis", "Siren on event", "Kann bei Erkennung einen lauten Alarm auslösen. Vor dem Aktivieren Zeitplan prüfen.", "May sound a loud alarm on detection. Review the schedule first."],
  setting_volume: ["Lautstärke", "Volume", "Regelt die Wiedergabelautstärke am Gerät. Beginne mit einem niedrigen Wert.", "Adjust device playback volume. Start low."],
  setting_model: ["Modell", "Model", "Identifiziert die Gerätevariante für die Wahl des passenden Objektivprofils.", "Identify the camera variant for lens profile selection."],
  setting_firmware: ["Installierte Firmware", "Installed firmware", "Vergleiche den installierten Stand mit der genauen Hardwarevariante.", "Compare the installed build with the exact hardware revision."],
  setting_update_available: ["Verfügbare Firmware", "Available firmware", "Zeigt einen bekannten Hinweis. Öffnen startet keine Aktualisierung.", "Shows known update information. Viewing it does not install firmware."],
  setting_sync_time: ["Uhrzeit mit NTP synchronisieren", "Sync time with NTP", "Gleicht die Kamerazeit ab. Vergleiche anschließend den Zeitstempel im Bild.", "Synchronize the clock and check the timestamp on the image."],
  setting_reboot: ["Neu starten", "Restart camera", "Unterbricht Bild und Ereignisse während des Neustarts. Plane eine freie Zeit ein.", "Video and events pause during restart. Choose a quiet time."],
  setting_scan_mode: ["Prüfmodus", "Scan mode", "Automatisch passt das Intervall an die gesamte Bearbeitungszeit an. Manuell verwendet den Sekundenwert dieser Kamera. Bei 0 Sekunden bleiben beide Modi pausiert.", "Automatic adjusts to the whole processing cycle. Manual uses the seconds set for this camera. Zero pauses both modes."],
  setting_effective_interval: ["Aktuelles Zielintervall", "Current target interval", "Abstand zwischen zwei geplanten Starts. Die Automatik berücksichtigt Bildabruf, Modellwartezeit und Auswertung. Unter Erkennung im Leistungsbereich den Status aktualisieren, um den neuesten Wert zu sehen.", "Time between scheduled starts, including capture, model queue and analysis. Refresh detection status to see the latest value."],
  setting_people_interval: ["Intervall der lokalen Personenprüfung", "Local person scan interval", "Prüft lokal Einzelbilder in Sekunden. 0 pausiert die Automatik. Kurze Besuche zwischen Prüfungen können fehlen.", "Check snapshots locally at this interval in seconds. Zero pauses automatic checks. Brief visits can be missed."],
  setting_main_bit_rate: ["Bitrate Hauptstream", "Main stream bit rate", "Mehr Daten für Details im Hauptstream erhöhen die Netzlast.", "More detail in the main stream increases bandwidth use."],
  setting_sub_bit_rate: ["Bitrate Nebenstream", "Substream bit rate", "Senke die Bitrate für eine flüssigere Vorschau bei schwachem WLAN.", "Lower the bit rate for a smoother preview on weak Wi-Fi."],
  setting_main_frame_rate: ["Bildrate Hauptstream", "Main stream frame rate", "Mehr Bilder pro Sekunde zeigen schnelle Bewegungen flüssiger.", "Higher frame rates make fast movement smoother."],
  setting_sub_frame_rate: ["Bildrate Nebenstream", "Substream frame rate", "Regelt die Bildrate der Vorschau. Prüfe sie mit einer Bewegung vor der Kamera.", "Adjust preview frame rate. Test motion in front of the camera."],
  setting_ai_people: ["KI-Empfindlichkeit · Person", "AI sensitivity · Person", "Regelt die kamerainterne Erkennung für Person. Bei Fehlalarmen die Empfindlichkeit schrittweise senken.", "Adjust camera detection for Person. Reduce sensitivity gradually for false alarms."],
  setting_delay_people: ["Verzögerung · Person", "Delay · Person", "So lange muss die Kamera die Klasse Person erkennen, bevor sie meldet. Kurze Ereignisse können entfallen.", "How long the camera must detect Person before reporting. Brief events may be missed."],
  setting_ai_vehicle: ["KI-Empfindlichkeit · Fahrzeug", "AI sensitivity · Vehicle", "Regelt die kamerainterne Erkennung für Fahrzeug. Bei Fehlalarmen die Empfindlichkeit schrittweise senken.", "Adjust camera detection for Vehicle. Reduce sensitivity gradually for false alarms."],
  setting_delay_vehicle: ["Verzögerung · Fahrzeug", "Delay · Vehicle", "So lange muss die Kamera die Klasse Fahrzeug erkennen, bevor sie meldet. Kurze Ereignisse können entfallen.", "How long the camera must detect Vehicle before reporting. Brief events may be missed."],
  setting_ai_dog_cat: ["KI-Empfindlichkeit · Haustier", "AI sensitivity · Pet", "Regelt die kamerainterne Erkennung für Haustier. Bei Fehlalarmen die Empfindlichkeit schrittweise senken.", "Adjust camera detection for Pet. Reduce sensitivity gradually for false alarms."],
  setting_delay_dog_cat: ["Verzögerung · Haustier", "Delay · Pet", "So lange muss die Kamera die Klasse Haustier erkennen, bevor sie meldet. Kurze Ereignisse können entfallen.", "How long the camera must detect Pet before reporting. Brief events may be missed."],
  setting_ai_animal: ["KI-Empfindlichkeit · Tier", "AI sensitivity · Animal", "Regelt die kamerainterne Erkennung für Tier. Bei Fehlalarmen die Empfindlichkeit schrittweise senken.", "Adjust camera detection for Animal. Reduce sensitivity gradually for false alarms."],
  setting_delay_animal: ["Verzögerung · Tier", "Delay · Animal", "So lange muss die Kamera die Klasse Tier erkennen, bevor sie meldet. Kurze Ereignisse können entfallen.", "How long the camera must detect Animal before reporting. Brief events may be missed."],
  setting_ai_non_motor: ["KI-Empfindlichkeit · Zweirad", "AI sensitivity · Non-motor vehicle", "Regelt die kamerainterne Erkennung für Zweirad. Bei Fehlalarmen die Empfindlichkeit schrittweise senken.", "Adjust camera detection for Non-motor vehicle. Reduce sensitivity gradually for false alarms."],
  setting_delay_non_motor: ["Verzögerung · Zweirad", "Delay · Non-motor vehicle", "So lange muss die Kamera die Klasse Zweirad erkennen, bevor sie meldet. Kurze Ereignisse können entfallen.", "How long the camera must detect Non-motor vehicle before reporting. Brief events may be missed."],
  setting_ai_face: ["KI-Empfindlichkeit · Gesicht", "AI sensitivity · Face", "Regelt die kamerainterne Erkennung für Gesicht. Bei Fehlalarmen die Empfindlichkeit schrittweise senken.", "Adjust camera detection for Face. Reduce sensitivity gradually for false alarms."],
  setting_delay_face: ["Verzögerung · Gesicht", "Delay · Face", "So lange muss die Kamera die Klasse Gesicht erkennen, bevor sie meldet. Kurze Ereignisse können entfallen.", "How long the camera must detect Face before reporting. Brief events may be missed."],
  setting_ai_package: ["KI-Empfindlichkeit · Paket", "AI sensitivity · Package", "Regelt die kamerainterne Erkennung für Paket. Bei Fehlalarmen die Empfindlichkeit schrittweise senken.", "Adjust camera detection for Package. Reduce sensitivity gradually for false alarms."],
  setting_delay_package: ["Verzögerung · Paket", "Delay · Package", "So lange muss die Kamera die Klasse Paket erkennen, bevor sie meldet. Kurze Ereignisse können entfallen.", "How long the camera must detect Package before reporting. Brief events may be missed."],
};
// A camera event identifies a class, never an individual local box.
const EVENT_CLASSES={
  people:[0],person:[0],vehicle:[2,3,5,7],car:[2],
  dog_cat:[15,16],pet:[15,16],animal:[14,15,16,17,18,19,20,21,22,23],
  non_motor:[1],bicycle:[1],dog:[16],cat:[15]
};

const NATIVE_AI={"people": ["Person", "Person"], "vehicle": ["Fahrzeug", "Vehicle"], "dog_cat": ["Hund oder Katze", "Dog or cat"], "animal": ["Tier", "Animal"], "face": ["Gesicht", "Face"], "package": ["Paket", "Package"], "non_motor": ["Zweirad", "Two-wheeler"], "cry": ["Babygeschrei", "Baby crying"], "pet": ["Haustier", "Pet"], "person": ["Person", "Person"], "car": ["Fahrzeug", "Vehicle"], "other": ["Sonstige", "Other"]};
const PANEL_TEXT = {
  openLive: {de:"Originalstream ohne Bildmasken öffnen",en:"Open unmasked original stream"},
  liveUnavailable: {de:"Livebild derzeit nicht verfügbar",en:"Live view currently unavailable"},
  overviewHint: {de:"Bild antippen für das Livebild. Die Vorschau weckt auch Akkukameras.",en:"Tap an image for live video. Previews can wake battery cameras."},
  reportedAI: {"de":"Kamera meldet","en":"Camera reports"},
  pairedAI: {"de":"KI-Klasse aktiv","en":"AI class active"},
  eventExplanation: {"de":"Pink: aktive Kamerameldung. Gestrichelte Rahmen zeigen lokal gefundene Kandidaten derselben Klasse. Die Kamera meldet keine Bildposition. Ereignisse können zeitversetzt sein.","en":"Pink: active camera report. Dashed boxes show local candidates of the same class. The camera reports no coordinates. Events may differ in time."},
  reportOnly: {"de":"Pink: zuletzt gemeldete Kamera-KI. Ohne Positionsdaten bleibt der Hinweis am Bildrand.","en":"Pink: latest camera AI report. Without position data it stays at the image edge."},
  visionSource: {"de": "Erkennungsquelle", "en": "Detection source"},
  bothVision: {"de": "Beide Quellen", "en": "Both sources"},
  localVision: {"de": "Lokale Bildanalyse", "en": "Local image analysis"},
  nativeVision: {"de": "Kamerainterne Erkennung", "en": "Camera detection"},
  visionNativeTip: {"de": "Letzter gemeldeter KI-Status. Kameraereignisse können zeitlich vom Bild abweichen und liefern keine Rahmen.", "en": "Last reported AI status. Camera events can differ in time from the snapshot and have no boxes."},
  visionNoNative: {"de": "Keine KI-Klassen gemeldet", "en": "No AI classes reported"},
  visionUnknown: {"de": "Status unbekannt", "en": "Status unknown"},
  visionIdle: {"de": "Keine aktive Meldung", "en": "No active alert"},
  visionSupported: {"de": "Verfügbare Klassen", "en": "Available classes"},
  benchTitle: {"de": "Kamera-Lasttest", "en": "Camera load test"},
  benchNote: {"de": "Drei Runden mit gleichzeitigen Bildabrufen und lokaler Erkennung. Die Prüfung kann Home Assistant verlangsamen und Akkukameras wecken. Laufzeit bis zu 15 Minuten.", "en": "Three rounds of concurrent snapshots and local detection. This may slow Home Assistant and wake battery cameras. Up to 15 minutes."},
  benchAll: {"de": "Alle auswählen", "en": "Select all"},
  benchActive: {"de": "Nur aktive Prüfungen", "en": "Active checks only"},
  benchStart: {"de": "Lasttest starten", "en": "Start load test"},
  benchStop: {"de": "Abbrechen", "en": "Cancel test"},
  benchRefresh: {"de": "Ergebnis aktualisieren", "en": "Refresh results"},
  benchAsk: {"de": "Drei Bilder pro ausgewählter Kamera abrufen und auswerten? Auch pausierte Kameras werden bei Auswahl abgefragt. Die Intervalle bleiben erhalten.", "en": "Capture and analyse three frames per selected camera? Selected paused cameras will also be queried. Settings stay unchanged."},
  benchNone: {"de": "Wähle mindestens eine Kamera aus.", "en": "Select at least one camera."},
  benchRunning: {"de": "Test läuft", "en": "Running"},
  benchStopping: {"de": "Abbruch angefordert. Eine laufende Analyse kann noch fertig werden.", "en": "Stopping. An analysis already in progress may finish."},
  benchComplete: {"de": "Test abgeschlossen", "en": "Test completed"},
  benchPartial: {"de": "Messungen fehlen. Prüfe die Kameras mit Fehlern und wiederhole den Test für eine verlässliche Empfehlung.", "en": "Some measurements failed. Check affected cameras and repeat for a reliable recommendation."},
  benchFailed: {"de": "Test fehlgeschlagen", "en": "Test failed"},
  benchTimeout: {"de": "Zeitlimit erreicht. Wähle weniger Kameras und wiederhole den Test.", "en": "Time limit reached. Retry with fewer cameras."},
  benchCancelled: {"de": "Test abgebrochen", "en": "Test cancelled"},
  benchIdle: {"de": "Bereit", "en": "Ready"},
  benchRound: {"de": "Runde", "en": "Round"},
  benchCount: {"de": "Prüfungen", "en": "Checks"},
  benchCamera: {"de": "Kamera", "en": "Camera"},
  benchBattery: {"de": "Akku", "en": "Battery"},
  benchOff: {"de": "pausiert", "en": "paused"},
  benchTarget: {"de": "Empfohlenes Startintervall", "en": "Recommended start interval"},
  benchTip: {"de": "Unter Erkennung → Automatische Bildprüfung kannst du die Empfehlung je Kamera eintragen. Im Automatikmodus dient sie als Mindestabstand. 0 pausiert die Prüfung.", "en": "Enter the suggestion under Detection → Automatic image checks per camera. Automatic mode uses it as a minimum. Zero pauses checks."},
  benchGuide: {"de": "Je Kamera siehst du die längste Dauer jeder Phase. Die Empfehlung enthält 20 % Reserve und 10 Sekunden Pause. Die Messung gilt für die getestete Kameragruppe. Für Akkukameras gelten mindestens 60 Sekunden.", "en": "Each camera shows its slowest time per phase. Recommendations include 20% headroom and 10 seconds of rest for the tested group. Battery cameras have a minimum of 60 seconds."},
  benchError: {"de": "Status nicht erreichbar. Erneut abrufen, bevor du einen weiteren Test startest.", "en": "Status unavailable. Refresh before starting another test."},
  benchJump: {"de": "Zum Lasttest", "en": "Open load test"},
  benchMax: {"de": "Langsamste Runde", "en": "Slowest round"},
  benchCurrent: {"de": "Eingestellt", "en": "Configured"},
  benchTime: {"de": "Testbeginn", "en": "Started"},
  benchChoose: {"de": "Kameras für die Messung auswählen", "en": "Select cameras for the test"},
  benchSafety: {"de": "Die Bildprüfung nutzt das gemeinsame Modell. Sensorwerte, Alarme und Kameraeinstellungen werden durch die Testtreffer nicht geändert.", "en": "The test uses the shared model. Test detections leave sensors, alarms and camera settings unchanged."},
  visionTime: {"de": "Lokale Auswertung", "en": "Local analysis"},
  visionImage: {"de": "Bildabruf", "en": "Snapshot"},
  visionWait: {"de": "Modell und Wartezeit", "en": "Model and wait"},
  visionTotal: {"de": "Gesamtzeit", "en": "Total time"},
  visionMean: {"de": "Ø Auswertung", "en": "Mean analysis"},
  visionAge: {"de": "Vor {n} s", "en": "{n} s ago"},
  visionFailures: {"de": "Fehler", "en": "Errors"},
  visionChecks: {"de": "Erfolgreiche Prüfungen", "en": "Successful scans"},
  timingReconnect: {"de":"Neuverbindungen seit dem Laden", "en":"Reconnects since loading"},
  timingQueue: {"de":"Warten auf Kamera", "en":"Channel wait"},
  timingTitle: {"de":"Zeitstatistik pro Kamera", "en":"Timing by camera"},
  timingNote: {"de":"Jeweils die letzten 30 Abrufe und 30 lokalen Prüfungen seit dem Laden. P95 zeigt die Zeit, in der 95 % der erfolgreichen Vorgänge abgeschlossen waren. Die Wartezeit umfasst das Laden des Modells und die Warteschlange anderer Kameras.", "en":"Last 30 captures and 30 local checks since loading. P95 is the time within which 95% of successful operations finished. Wait includes model loading and the queue for other cameras."},
  timingPhase: {"de":"Schritt", "en":"Stage"},
  timingCount: {"de":"Anzahl", "en":"Count"},
  timingAverage: {"de":"Mittel", "en":"Mean"},
  timingFetch: {"de":"Alle Bildabrufe", "en":"All snapshots"},
  timingReview: {"de":"Letzte Bildabrufe", "en":"Recent snapshots"},
  timingRetries: {"de":"Wiederholungen", "en":"Retries"},
  timingErrors: {"de":"Abruffehler", "en":"Fetch errors"},
  timingProbe: {"de":"Hauptstream prüfen", "en":"Test main stream"},
  timingRunning: {"de":"Warte auf zwei neue Schlüsselbilder …", "en":"Waiting for two new keyframes …"},
  timingGood: {"de":"Zwei Schlüsselbilder empfangen", "en":"Two keyframes received"},
  timingBad: {"de":"Streamprüfung fehlgeschlagen", "en":"Stream test failed"},
  timingPending: {"de":"Keine Messungen vorhanden", "en":"No measurements yet"},
  scanTarget: {"de":"Zielintervall", "en":"Target interval"},
  visionMeasure: {"de": "Bildabruf, Modellwartezeit und lokale Analyse der letzten Prüfung. Der Mittelwert umfasst bis zu 30 erfolgreiche Auswertungen im letzten Fenster.", "en": "Snapshot, model wait and analysis for the last check. The average includes successful analyses within the last 30 checks."},
  visionEmpty: {"de": "Noch keine lokale Prüfung. Öffne Kamera → Kameravorschau und lade ein Bild.", "en": "No local check yet. Open Camera → Camera preview to load a frame."},
  visionInfo: {"de": "Erkennungsstatus und Leistung", "en": "Detection status and performance"},
  visionReload: {"de": "Status aktualisieren", "en": "Refresh status"},
  visionCount: {"de": "Lokale Treffer je Klasse", "en": "Local detections by class"},
  visionNotReady: {"de": "Erkennung nicht verfügbar", "en": "Detection unavailable"},
  visionLocalHelp: {"de": "80 Objektklassen · Türkis: Personen · Gelb: Tiere und Gegenstände. Prozentwerte zeigen die Sicherheit des Modells.", "en": "80 object classes · Cyan: people · Yellow: animals and objects. Percentages show confidence."},
  previewTitle: {"de": "Kameravorschau", "en": "Camera preview"},
  previewRefresh: {"de": "Bild aktualisieren", "en": "Refresh image"},
  previewAuto: {"de": "Alle 5 s aktualisieren", "en": "Refresh every 5 s"},
  previewMarks: {"de": "Markierungen anzeigen", "en": "Show markers"},
  previewLoading: {"de": "Bild wird geladen und lokal ausgewertet …", "en": "Loading and analyzing the image locally …"},
  previewFailed: {"de": "Bildabruf fehlgeschlagen. Prüfe die Verbindung und versuche es erneut.", "en": "Could not load a frame. Check the connection and try again."},
  previewNoAI: {"de": "Bild geladen. Lokale Erkennung ist derzeit nicht verfügbar.", "en": "Image loaded. Local detection is currently unavailable."},
  previewNone: {"de": "Keine Treffer im Bild", "en": "No detections in this frame"},
  previewHits: {"de": "Lokale Erkennung", "en": "Local detection"},
  previewNote: {"de": "Einzelbilder mit lokaler Erkennung. Die Prozentzahl zeigt die Sicherheit des Modells.", "en": "Snapshots analyzed locally. Percentages indicate model confidence."},
  previewBattery: {"de": "Regelmäßige Bilder können diese Akkukamera aufwecken.", "en": "Repeated snapshots can wake this battery camera."},
  pinCam: {"de": "Als Favorit markieren", "en": "Add to favorites"},
  unpinCam: {"de": "Aus Favoriten entfernen", "en": "Remove from favorites"},
  searchCams: {"de": "Name, Modell oder Raum", "en": "Name, model or room"},
  filterCams: {"de": "Kameras filtern", "en": "Filter cameras"},
  allCams: {"de": "Alle Kameras", "en": "All cameras"},
  markedCams: {"de": "Favoriten", "en": "Favorites"},
  guideMissing: {"de": "Einrichtung offen", "en": "Setup incomplete"},
  mapMissing: {"de": "Ohne Einmessung", "en": "Not calibrated"},
  noneFound: {"de": "Keine passende Kamera gefunden.", "en": "No matching cameras."},
  clearFilter: {"de": "Filter löschen", "en": "Clear filters"},
  favoriteHint: {"de": "Mit dem Stern setzt du Kameras an den Anfang der Liste und der Tabs.", "en": "Use the star to move cameras to the front of the list and tabs."},
  generalTab: {"de": "Allgemein", "en": "General"},
  startSection: {"de": "Start und Reihenfolge", "en": "Startup and order"},
  firstCamera: {"de": "Startkamera", "en": "Startup camera"},
  firstView: {"de": "Startthema", "en": "Startup topic"},
  sortCameras: {"de": "Kamerareihenfolge", "en": "Camera order"},
  firstAvailable: {"de": "Erste Kamera in der Liste", "en": "First camera in the list"},
  resumeStep: {"de": "Assistent fortsetzen, sonst Kamera", "en": "Resume setup, otherwise Camera"},
  asLoaded: {"de": "Wie in Home Assistant", "en": "Home Assistant order"},
  byName: {"de": "Nach Name", "en": "By name"},
  byModel: {"de": "Nach Modell", "en": "By model"},
  startHelp: {"de": "Startkamera und Startthema gelten beim nächsten Öffnen. Die Sortierung ändert sich sofort.", "en": "Startup choices apply the next time you open the panel. Sorting changes immediately."},
  resetPrefs: {"de": "Ansicht zurücksetzen", "en": "Reset view"},
  overviewTitle: {"de": "Kameraübersicht", "en": "Camera overview"},
  overviewName: {"de": "Kamera und Modell", "en": "Camera and model"},
  setupState: {"de": "Einrichtung", "en": "Setup"},
  roomState: {"de": "Raum", "en": "Room"},
  finishState: {"de": "Abgeschlossen", "en": "Complete"},
  notMapped: {"de": "Nicht eingemessen", "en": "Not calibrated"},
  savedZones: {"de": "Zonen", "en": "Zones"},
  openChannel: {"de": "Öffnen", "en": "Open"},
  noModel: {"de": "Modell unbekannt", "en": "Unknown model"},
  loadedCount: {"de": "Geladen", "en": "Loaded"},
  setupProgress: {"de": "Eingerichtet", "en": "Set up"},
  resetHint: {"de": "Nur die Ansicht zurücksetzen. Kameraeinstellungen, Entwürfe und Assistentenfortschritt bleiben erhalten.", "en": "Reset the view only. Keep camera settings, drafts and setup progress."},
  systemInfo: {"de": "Systeminformationen", "en": "System information"},
  currentCamera: {"de": "Ausgewählt", "en": "Selected"},
  savedCalibration: {"de": "Eingemessen", "en": "Calibrated"},
  tabLayout: {"de": "Was sollen die Tabs anzeigen?", "en": "What should the tabs show?"},
  byTopic: {"de": "Themen", "en": "Topics"},
  byCamera: {"de": "Kameras", "en": "Cameras"},
  topic: {"de": "Thema", "en": "Topic"},
  camNav: {"de": "Kameraauswahl", "en": "Camera selection"},
  topicHelp: {"de": "Wähle oben eine Kamera und wechsle zwischen ihren Einstellungen.", "en": "Choose a camera above and switch between its settings."},
  camHelp: {"de": "Wähle oben ein Thema und vergleiche die Einstellungen der Kameras.", "en": "Choose a topic above and compare settings across cameras."},
  profileHint: {"de": "Die Ansicht wird für dein Profil in diesem Browser gespeichert.", "en": "View preferences are saved for your profile in this browser."},
  sessionHint: {"de": "Diese Auswahl gilt für die aktuelle Sitzung.", "en": "This preference applies to this session."},
  returnPanel: {"de": "Zurück zu den Einstellungen", "en": "Back to settings"},
  startGuide: {"de": "Einrichtung fortsetzen", "en": "Resume setup"},
  pauseGuide: {"de": "Später", "en": "Later"},
  restartGuide: {"de": "Assistent starten", "en": "Start wizard"},
  finishGuide: {"de": "Abschließen", "en": "Finish"},
  nextGuide: {"de": "Weiter", "en": "Next"},
  backGuide: {"de": "Zurück", "en": "Back"},
  guideDone: {"de": "Einrichtung abgeschlossen. Wähle oben eine weitere Kamera oder starte den Assistenten erneut.", "en": "Setup complete. Choose another camera above or restart the wizard."},
  guidePending: {"de": "Speichere oder verwirf zuerst die offenen Änderungen im jeweiligen Tab.", "en": "Save or discard pending changes in the relevant tab first."},
  guideError: {"de": "Fortschritt konnte nicht gespeichert werden. Versuche es erneut.", "en": "Could not save your progress. Try again."},
  guideBattery: {"de": "Häufige Bildabfragen belasten den Akku. Behalte die Vorgaben bei, wenn du unsicher bist.", "en": "Frequent image checks use more battery. Keep the current values if unsure."},
  guideDevice: {"de": "Prüfe Modell und Bildmodus. Änderungen an der Kamera gelten auch in der Reolink-App. Du kannst jeden Schritt unverändert übernehmen.", "en": "Check the model and image mode. Camera changes also apply in the Reolink app. You can leave each step unchanged."},
  guideAI: {"de": "Prüfe die Empfindlichkeit für Personen. Erhöhe die Verzögerung, wenn kurze Bewegungen häufig Fehlalarme auslösen.", "en": "Check person sensitivity. Increase the delay if brief movements cause false alarms."},
  guideLocal: {"de": "Prüfe das Intervall für die lokale Personenerkennung. Kürzere Abstände liefern schneller Ergebnisse und erhöhen die Last.", "en": "Check the local person detection interval. Shorter intervals give faster results and increase load."},
  guideVideo: {"de": "Bildrate und Bitrate findest du hier unter Hauptstream oder Nebenstream.", "en": "To adjust frame rate or bit rate, expand Main stream or Substream."},
  guideSound: {"de": "Optional: Wähle die Tonquelle und aktiviere nur die gewünschten Erkennungen. Speichere Änderungen unten im Audio-Tab.", "en": "Optional: Choose a sound source and enable the detections you want. Save changes at the bottom of the Audio tab."},
  guideSource: {"de": "Für die optionale Audioanalyse brauchst du eine Tonquelle mit RTSP. Wähle bei Bedarf eine Kamera im gleichen Raum und speichere die Auswahl.", "en": "Optional audio analysis needs an RTSP audio source. If needed, choose a camera in the same room and save your selection."},
  guideMapped: {"de": "Der Raum ist eingemessen. Prüfe die Zonen, falls sich die Kameraposition geändert hat.", "en": "Room calibrated. Check the zones if the camera has moved."},
  guideRoom: {"de": "Optional: Lade ein Bild, prüfe das Objektiv und trage Höhe und Neigung ein. Kontrolliere die vier Bodenpunkte vor dem Speichern. Ohne Grundriss kannst du direkt abschließen.", "en": "Optional: Load a frame, check the lens and enter height and tilt. Check the four floor points before saving. Finish now if you do not need a floor plan."},
  detectionTab: {"de":"Erkennung","en":"Detection"},
  topicNav: {"de":"Kameraeinstellungen","en":"Camera settings"},
  zonesTitle: {"de":"Zonen","en":"Zones"},
  title: {"de":"Reolink Direct","en":"Reolink Direct"},
  deviceTab: {"de":"Kamera","en":"Camera"},
  audioTab: {"de":"Audio","en":"Audio"},
  roomTab: {"de":"Räume einmessen","en":"Room calibration"},
  roomNav: {"de":"Räume","en":"Rooms"},
  viewError: {"de":"Einstellungen konnten nicht geladen werden. Seite neu laden.","en":"Could not load settings. Reload this page."},
  camera: {"de":"Kamera","en":"Camera"},
  auto: {"de":"Automatisch einmessen","en":"Calibrate automatically"},
  load: {"de":"Kamerabild laden","en":"Load camera image"},
  scan: {"de":"Jetzt prüfen","en":"Check now"},
  loading: {"de":"Kameras werden geladen …","en":"Loading cameras …"},
  optics: {"de":"Objektiv und Montage","en":"Lens and mounting"},
  preset: {"de":"Reolink-Profil","en":"Reolink profile"},
  height: {"de":"Höhe der Linse (m)","en":"Lens height (m)"},
  heightHelp: {"de":"Boden bis Objektivmitte","en":"Floor to lens centre"},
  tilt: {"de":"Neigung nach unten (°)","en":"Downward tilt (°)"},
  tiltHelp: {"de":"0 waagerecht · 90 senkrecht","en":"0 horizontal · 90 straight down"},
  deriveTitle: {"de":"Neigung über einen Bodenpunkt bestimmen","en":"Calculate tilt from a point on the floor"},
  deriveHelp: {"de":"Lade das Bild und suche das Fadenkreuz in der Mitte. Ist dort freier Boden sichtbar? Miss am Boden vom Lot unter dem Objektiv bis zu diesem Punkt.","en":"Load an image and find the centre crosshair. If it points at a clear spot on the floor, measure along the floor from directly below the lens to that spot."},
  distance: {"de":"Entfernte Ecken reagieren stark auf den Winkel. Nähere Bodenpunkte wählen oder steiler nach unten ausrichten.","en":"Distant corners are sensitive to tilt. Choose nearer points or aim the camera further down."},
  derive: {"de":"Neigung übernehmen","en":"Use calculated tilt"},
  advanced: {"de":"Bildwinkel und Feineinstellung","en":"Field of view and fine-tuning"},
  horizontal: {"de":"Horizontal (°)","en":"Horizontal (°)"},
  vertical: {"de":"Vertikal (°)","en":"Vertical (°)"},
  roll: {"de":"Bilddrehung (°)","en":"Image rotation (°)"},
  distortion: {"de":"Randkorrektur","en":"Edge correction"},
  lensHint: {"de":"Bildwinkel des aktuellen Zooms verwenden. Fällt eine waagerechte Linie im Bild nach rechts ab, ist die Bilddrehung positiv. Randkorrektur ohne Vergleichsmessung bei 0 lassen.","en":"Use the field of view at the current zoom. If a level line slopes down to the right in the image, rotation is positive. Leave edge correction at 0 unless you have a reference measurement."},
  sheet: {"de":"Reolink-Datenblatt","en":"Reolink specifications"},
  estimate: {"de":"Maße aus vier Ecken schätzen","en":"Estimate dimensions from four corners"},
  compare: {"de":"Maße vergleichen","en":"Compare dimensions"},
  improve: {"de":"Genauigkeit verbessern","en":"Improve accuracy"},
  heightTip: {"de":"Miss senkrecht vom Boden bis zur Objektivmitte. Die Neigung der Blickrichtung zur Waagerechten messen. Eine senkrecht nach unten gerichtete Kamera hat 90°.","en":"Measure vertically from the floor to the centre of the lens. Measure the viewing angle down from horizontal. A camera pointing straight down has a tilt of 90°."},
  floorTip: {"de":"Vier Punkte auf einer ebenen, rechteckigen Bodenfläche weit auseinander setzen. Bildränder, verdeckte Füße und den Horizont meiden.","en":"Choose four widely spaced points on a flat, rectangular floor surface. Avoid the edges of the image, hidden feet and the horizon."},
  checkTip: {"de":"Eine bekannte Breite und Tiefe eintragen und „Maße vergleichen“ wählen. Gemessene Längen haben beim Speichern Vorrang. Mit einem weiteren bekannten Bodenpunkt gegenprüfen.","en":"Enter a known width and depth and select “Compare dimensions”. Measured lengths take priority when saving. Check a separate point on the floor as well."},
  ptzTip: {"de":"Bei Schwenk, Zoom, Bildzuschnitt oder geänderter Montage die Einmessung wiederholen. Die Kamera auf die gleiche Position zurückstellen und automatische Verfolgung prüfen.","en":"Repeat calibration after panning, zooming, cropping the image or moving the camera. Return to the same position and check automatic tracking."},
  floor: {"de":"Kamerabild und Bodenfläche","en":"Camera image and floor area"},
  empty: {"de":"Lade ein Bild der gewählten Kamera, um die Ecken zu setzen.","en":"Load an image from the selected camera to mark the corners."},
  undo: {"de":"Letzten Punkt entfernen","en":"Undo last point"},
  reset: {"de":"Neu markieren","en":"Start over"},
  revert: {"de":"Entwurf verwerfen","en":"Discard draft"},
  cornersHelp: {"de":"Die Automatik schlägt eine sichtbare Teilfläche vor. Prüfe, ob die Punkte auf dem Boden liegen. Alternativ: vier Ecken eines Rechtecks manuell setzen. Die erste Ecke ist links oben im Grundriss. Weiter im Uhrzeigersinn: rechts oben, rechts unten, links unten.","en":"The automatic suggestion covers part of the visible floor. Check that the corners are on the floor. You can also mark a rectangle manually. Start at the top left of the floor plan and continue clockwise: top right, bottom right, bottom left."},
  recognition: {"de":"Erkennung","en":"Detection"},
  plan: {"de":"Grundriss","en":"Floor plan"},
  name: {"de":"Raum oder Messfläche","en":"Room or measured area"},
  relative: {"de":"Relative Positionen (0–100 %)","en":"Relative positions (0–100%)"},
  width: {"de":"Breite (m)","en":"Width (m)"},
  depth: {"de":"Tiefe (m)","en":"Depth (m)"},
  planLabel: {"de":"Bereich auf dem Grundriss wählen","en":"Select a zone on the floor plan"},
  zoneHelp: {"de":"Gib einen Namen und Radius ein. Tippe dann auf den Mittelpunkt des Bereichs im Plan.","en":"Enter a name and a radius, then tap the centre of the zone on the plan."},
  zone: {"de":"Bereich","en":"Zone"},
  zoneExample: {"de":"z. B. Esstisch","en":"e.g. Dining table"},
  radius: {"de":"Radius (","en":"Radius ("},
  save: {"de":"Speichern","en":"Save"},
  clear: {"de":"Einmessung löschen","en":"Delete calibration"},
  enterHeight: {"de":"Bitte Höhe und Abstand zum Bodenpunkt in der Bildmitte eingeben.","en":"Enter the lens height and the distance to the floor point at the centre of the image."},
  derivedTilt: {"de":"Aus dem Bodenabstand berechnete Neigung: ","en":"Tilt calculated from floor distance: "},
  replaceCorners: {"de":"Bisherige Eckpunkte im Entwurf durch einen neuen Vorschlag ersetzen? Erst Speichern ändert die Einmessung.","en":"Replace the current draft corners with a new suggestion? The calibration changes only when you save."},
  keepCorners: {"de":"Bisherige Punkte beibehalten.","en":"Kept the previous points."},
  analyzing: {"de":"Kamerabild wird geladen und lokal ausgewertet …","en":"Loading and analysing the camera image locally …"},
  noFloor: {"de":"Keine eindeutige Bodenfläche gefunden. Ecken manuell markieren oder bei besserem Licht erneut versuchen.","en":"No clear floor area found. Mark the corners manually or try again with better lighting."},
  suggestion: {"de":"Vorschlag für eine freie Teilfläche. Prüfe alle vier Ecken und vorhandene Bereiche vor dem Speichern.","en":"Suggested open area. Check all four corners and existing zones before saving."},
  removeZones: {"de":"Beim Wechsel der Einheit werden die Bereiche im Entwurf entfernt. Fortfahren?","en":"Changing units removes the zones from the draft. Continue?"},
  imageLoaded: {"de":"Bild geladen. Prüfe das vorgeschlagene Objektiv und die Bodenecken.","en":"Image loaded. Check the suggested lens and the floor corners."},
  reverted: {"de":"Entwurf verworfen.","en":"Draft discarded."},
  enterZone: {"de":"Bitte Bereichsnamen und Radius eingeben.","en":"Enter a zone name and radius."},
  outsidePlan: {"de":"Bitte innerhalb der Fläche tippen.","en":"Tap inside the floor area."},
  incomplete: {"de":"Name, beide Maße, vier Ecken und mindestens eine Erkennungsart angeben.","en":"Enter a name, both dimensions, four corners and at least one detection class."},
  recalculate: {"de":"Nach Änderungen zuerst Maße neu schätzen oder gemessene Maße vergleichen.","en":"After making changes, estimate the dimensions again or compare the measured lengths."},
  saved: {"de":"Gespeichert. „Jetzt prüfen“ aktualisiert den Grundriss.","en":"Saved. Select “Check now” to update the floor plan."},
  noHits: {"de":"Keine Treffer auf der eingemessenen Fläche.","en":"No detections inside the calibrated area."},
  clearConfirm: {"de":"Einmessung und Bereiche dieser Kamera löschen?","en":"Delete this camera’s calibration and zones?"},
  noCamera: {"de":"Keine Kamera geladen. Richte zuerst eine Kamera in Reolink Direct ein.","en":"No camera loaded. Set up a camera in Reolink Direct first."},
  offlineCameras: {"de":"Keine Kamera geladen. Sobald eine Kamera wieder verbunden ist, lade die Seite neu.","en":"No cameras loaded. Reload the page once a camera reconnects."},
  wait: {"de":"Bitte warten …","en":"Please wait …"},
  unreachable: {"de":"Kamera nicht erreichbar.","en":"Camera unreachable."},
  dirty: {"de":"Änderungen noch nicht gespeichert.","en":"Unsaved changes."},
  discardConfirm: {"de":"Ungespeicherte Einstellungen oder Messpunkte dieser Kamera verwerfen?","en":"Discard unsaved settings or calibration points for this camera?"},
  replaceRoom: {"de":"Gespeicherte Einmessung für diese Kamera ersetzen?","en":"Replace this camera’s saved calibration?"},
  restored: {"de":"Einmessung geladen. Zum Prüfen ist kein neues Kalibrierbild nötig.","en":"Calibration loaded. You can check it without a new calibration image."},
  fresh: {"de":"Noch keine Einmessung gespeichert.","en":"No calibration saved yet."},
  supplyFov: {"de":"Bildwinkel der Gerätevariante ergänzen oder Automatik starten","en":"Enter the field of view for your camera variant or run automatic calibration"},
  optional: {"de":"Höhe und Neigung sind optional. Mit beiden Angaben schätzt die Automatik die markierte Fläche in Metern.","en":"Height and tilt are optional. Provide both to estimate the selected area in metres."},
  noProfile: {"de":"Kein eindeutiges Profil. Bildwinkel passend zur Auflösung und zum Zoom aus dem Datenblatt übernehmen.","en":"No matching profile. Use the horizontal and vertical angles for this resolution and zoom from the data sheet."},
  approx: {"de":"Näherung aus 122° diagonal. Die Auflösung allein belegt die Gerätevariante nicht. Mit einer bekannten Strecke vergleichen.","en":"Approximation based on a 122° diagonal. Resolution alone cannot identify the hardware variant. Check against a known distance."},
  zoom: {"de":"Zoomstellung prüfen. Bei Zwischenstufen aktuelle Bildwinkel eintragen.","en":"Check the zoom position. For intermediate settings, enter the current field of view."},
  ptz: {"de":"Schwenkposition fixieren und automatische Verfolgung prüfen.","en":"Lock the pan position and check automatic tracking."},
  aspect: {"de":"Das Seitenverhältnis hat sich geändert. Bildausschnitt und Eckpunkte neu prüfen.","en":"The aspect ratio has changed. Check the crop and corners again."},
  zoomChanged: {"de":"Gespeicherte Optik und Zoom-Vorschlag unterscheiden sich. Aktuelle Zoomposition prüfen.","en":"The saved lens and suggested zoom differ. Check the current zoom setting."},
  modelChanged: {"de":"Das aktuelle Kameraprofil weicht vom gespeicherten ab. Variante vor dem Speichern kontrollieren.","en":"The current camera profile differs from the saved one. Check the variant before saving."},
  changed: {"de":"Einstellungen geändert. Schätzung oder Kontrollmessung wiederholen.","en":"Settings changed. Repeat the estimate or reference check."},
  invalidOptics: {"de":"Bitte Höhe, Neigung und beide Bildwinkel im gültigen Bereich angeben.","en":"Enter valid values for height, tilt and both viewing angles."},
  needCorners: {"de":"Zuerst vier Bodenecken markieren oder die Automatik verwenden.","en":"Mark four floor corners first or use automatic calibration."},
  tooSmall: {"de":"Fläche zu klein. Größeres Bodenrechteck markieren.","en":"Area too small. Mark a larger rectangle on the floor."},
  replaceZones: {"de":"Die neue Messfläche ändert den Bezug der Bereiche. Bereiche im Entwurf entfernen und fortfahren?","en":"The new floor area changes the reference for the zones. Remove the zones from the draft and continue?"},
  keepZones: {"de":"Bisherige Bereiche beibehalten. Bitte die Messfläche prüfen.","en":"Existing zones kept. Check the floor area."},
  measured: {"de":"Rechteck auf der Bodenebene geschätzt. Prüfe die angepassten Ecken vor dem Speichern.","en":"Estimated a rectangle on the floor. Check the adjusted corners before saving."},
  needMetres: {"de":"Prozent abwählen und beide gemessenen Seiten eingeben.","en":"Turn off percentages and enter both measured lengths."},
  difference: {"de":"Differenz zur Eingabe (Schätzung minus Messung): Breite ","en":"Difference from input (estimate minus measurement): width "},
  depthPart: {"de":" m, Tiefe ","en":" m, depth "},
  deviation: {"de":"Über 10 % Abweichung. Höhe, Neigung und Bildwinkel prüfen. Die eingegebenen Maße bleiben erhalten.","en":"Deviation exceeds 10%. Check height, tilt and field of view. Your measurements have been kept."},
  comparison: {"de":"Kontrollmessung abgeschlossen. Eingetragene Maße beibehalten.","en":"Reference check complete. Your measurements have been kept."},
  lengths: {"de":"Seiten 1–2 / 2–3 / 3–4 / 4–1 vor der Anpassung: ","en":"Sides 1–2 / 2–3 / 3–4 / 4–1 before adjustment: "},
  mismatch: {"de":"Gegenüberliegende Kanten weichen um bis zu ","en":"Opposite sides differ by up to "},
  mismatchEnd: {"de":" % ab.","en":"%."},
  horizon: {"de":"Punkt am oder über dem Horizont. Obere Ecken tiefer setzen und Neigung prüfen.","en":"A point is at or above the horizon. Move the top corners down and check the tilt."},
  tiltEffect: {"de":"1° weniger Neigung verschiebt die Bodenentfernung an den Ecken um bis zu ","en":"With 1° less tilt, the floor distance at a corner changes by up to "},
  relativeHint: {"de":"Links oben 0 / 0 %, rechts unten 100 / 100 %. Für Meterwerte den Haken entfernen und die markierten Strecken 1–2 und 2–3 messen.","en":"Top left: 0 / 0%, bottom right: 100 / 100%. For metres, uncheck this option and measure sides 1–2 and 2–3."},
  metricHint: {"de":"Breite: Ecke 1 bis 2. Tiefe: Ecke 2 bis 3.","en":"Width: corners 1 to 2. Depth: corners 2 to 3."},
  complete: {"de":"Alle vier Punkte gesetzt.","en":"All four corners marked."},
  next: {"de":"Nächste Ecke: ","en":"Next corner: "},
  topLeft: {"de":"links oben","en":"top left"},
  topRight: {"de":"rechts oben","en":"top right"},
  bottomRight: {"de":"rechts unten","en":"bottom right"},
  bottomLeft: {"de":"links unten","en":"bottom left"},
  moveHint: {"de":"Zum Korrigieren eine Ecke wählen und im Bild neu setzen.","en":"Choose a corner to correct, then tap its new position in the image."},
  moveCorner: {"de":"Neue Position für Ecke ","en":"Tap the new position of corner "},
  moveEnd: {"de":" im Bild antippen.","en":" in the image."},
  deleteZone: {"de":"Entfernen","en":"Remove"},
  needSize: {"de":"Breite und Tiefe eingeben","en":"Enter width and depth"},
  invalidSize: {"de":"Ungültige Kameramaße.","en":"Invalid camera dimensions."},
  length: {"de":"Unplausible Seitenlänge. Ecken und Kamerawinkel prüfen.","en":"Unrealistic side length. Check the corners and camera angles."},
  shape: {"de":"Die Fläche wirkt am Boden nicht rechteckig. Parallele Kanten markieren, Neigung und seitliche Drehung prüfen.","en":"The floor area does not look rectangular. Mark parallel edges and check tilt and roll."},
  lensEdge: {"de":"Die Randverzeichnung kann hier stärker sein. Punkte näher zur Bildmitte setzen.","en":"Distortion may be stronger here. Move the points closer to the centre of the image."},
  wideLens: {"de":"Bei weitem Bildwinkel eine bekannte Strecke in der Bildmitte und am Rand vergleichen.","en":"With a wide field of view, compare a known length at the centre and the edge of the image."},
  diagonal: {"de":"Bildwinkel aus 122° Diagonale abgeleitet. Zur Kontrolle eine bekannte Bodenstrecke messen.","en":"Field of view derived from a 122° diagonal. Measure a known distance on the floor to check it."},
  ptzLock: {"de":"PTZ auf der eingemessenen Position fixieren und nach Schwenk oder Zoom erneut einmessen.","en":"Lock the calibrated PTZ position and recalibrate after panning or zooming."},
  noAxis: {"de":"Keine eindeutige Breitenachse. Eckpunkte prüfen.","en":"Cannot determine the width axis. Check the corners."},
  noArea: {"de":"Bodenfläche nicht eindeutig. Bitte die vier Ecken prüfen.","en":"Cannot determine the floor area. Check all four corners."},
  outsideCamera: {"de":"Bodenfläche außerhalb der Kamera.","en":"The floor area is outside the camera view."},
  calibrationError: {"de":"Randkorrektur oder Ecken prüfen.","en":"Check edge correction and corners."},
  floorSmall: {"de":"Nutzbare Fläche zu klein. Größeres Bodenrechteck markieren.","en":"Usable area too small. Mark a larger rectangle on the floor."},
  relativeArea: {"de":"Relative Grundrisse verwenden 100 x 100 Prozent.","en":"Relative floor plans use 100 × 100 percent."},
  zoneOutside: {"de":"Bereich liegt außerhalb der Fläche.","en":"Zone lies outside the floor area."},
  duplicateZone: {"de":"Bereichsnamen müssen eindeutig sein.","en":"Zone names must be unique."},
  cameraMissing: {"de":"Kamera nicht geladen.","en":"Camera not loaded."},
  emptyImage: {"de":"Kein Kamerabild empfangen.","en":"No camera image received."},
  missingData: {"de":"Kameraparameter und Eckpunkte fehlen.","en":"Camera settings and corners are missing."},
  missingDims: {"de":"Maße und Eckpunkte fehlen.","en":"Dimensions and corners are missing."},
  fourPoints: {"de":"Vier Bildpunkte erforderlich.","en":"Four image points are required."},
  invalidSides: {"de":"Seitenlängen müssen zwischen 0,25 und 100 m liegen.","en":"Side lengths must be between 0.25 and 100 m."},
  clockwise: {"de":"Vier Ecken im Uhrzeigersinn mit ausreichend Abstand wählen.","en":"Select four well-spaced corners clockwise."},
  ambiguous: {"de":"Bodenfläche nicht eindeutig.","en":"Cannot determine the floor area."},
  running: {"de":"Bildprüfung läuft bereits oder Kamera ist abgemeldet","en":"An image check is running or the camera is offline."},
  noPicture: {"de":"Kein Kamerabild empfangen","en":"No camera image received"},
  corner: {"de":"Ecke ","en":"Corner "},
  logo: {"de":"Direct für Reolink","en":"Direct for Reolink"},
  serverError: {"de":"Prüfung fehlgeschlagen","en":"Check failed"},
  formInvalid: {"de":"Eingaben prüfen. Pflichtfelder und Wertebereiche beachten.","en":"Check required fields and allowed values."},
  manualProfile: {"de":"Eigene Bildwinkel","en":"Custom field of view"},
  zoomCheck: {"de":"Zoomstellung prüfen","en":"Check zoom position"},
  zoomPosition: {"de":"Zoomposition ","en":"Zoom position "},
  inactive: {"de":"Noch keine aktuelle Prüfung","en":"No recent scan"},
  footPersons: {"de":"Personen","en":"People"},
  footOther: {"de":"Weitere Treffer","en":"Other detections"},
  by: {"de":"Relative Position (%)","en":"Relative position (%)"},
  unknownCamera: {"de":"Unbekannt","en":"Unknown"},
  unavailable: {"de":"Kamera nicht erreichbar.","en":"Camera unavailable."},
  applied: {"de":"Entwurf verworfen.","en":"Draft discarded."},
  profileManual: {"de":"Eigene Bildwinkel","en":"Custom field of view"},
  telem: {"de":"Tele","en":"Telephoto"},
  wideAngle: {"de":"Weitwinkel","en":"Wide angle"},
  initial: {"de":"Noch keine aktuelle Prüfung","en":"No recent scan"},
  failed: {"de":"Prüfung fehlgeschlagen: ","en":"Check failed: "},
  zoomLabel: {"de":"Zoomposition ","en":"Zoom position "},
  quiet: {"de":"Zoomstellung prüfen","en":"Check zoom position"},
  extra: {"de":"Weiter","en":"Next"},
  object_person: {"de":"Person","en":"Person"},
  object_bicycle: {"de":"Fahrrad","en":"Bicycle"},
  object_car: {"de":"Auto","en":"Car"},
  object_bike: {"de":"Motorrad","en":"Motorcycle"},
  object_bus: {"de":"Bus","en":"Bus"},
  object_truck: {"de":"Lkw","en":"Truck"},
  object_bird: {"de":"Vogel","en":"Bird"},
  object_cat: {"de":"Katze","en":"Cat"},
  object_dog: {"de":"Hund","en":"Dog"},
  object_backpack: {"de":"Rucksack","en":"Backpack"},
  object_bag: {"de":"Tasche","en":"Bag"},
  object_suitcase: {"de":"Koffer","en":"Suitcase"},
  object_bottle: {"de":"Flasche","en":"Bottle"},
  object_cup: {"de":"Tasse","en":"Cup"},
  object_chair: {"de":"Stuhl","en":"Chair"},
  object_sofa: {"de":"Sofa","en":"Sofa"},
  object_plant: {"de":"Pflanze","en":"Plant"},
  object_bed: {"de":"Bett","en":"Bed"},
  object_table: {"de":"Tisch","en":"Table"},
  object_tv: {"de":"Fernseher","en":"TV"},
  object_laptop: {"de":"Laptop","en":"Laptop"},
  object_phone: {"de":"Handy","en":"Mobile phone"},
  object_microwave: {"de":"Mikrowelle","en":"Microwave"},
  object_oven: {"de":"Backofen","en":"Oven"},
  object_fridge: {"de":"Kühlschrank","en":"Refrigerator"},
  object_book: {"de":"Buch","en":"Book"},
};
const PANEL_KEYS = new Map(Object.entries(PANEL_TEXT).map(([key, pair]) => [pair.de, key]));

// Home Assistant supplies the authenticated connection and the active theme.
function panelLanguage(hass) {
  const language = hass.locale?.language || hass.language || "en";
  return /^de(?:[-_]|$)/i.test(language) ? "de" : "en";
}

// Reusable line icons in the panel and its settings shadow root.
const ICONS = {
  generalTab:"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  deviceTab:"M4 5h10q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2Z M16 10l6-4v12l-6-4",
  detectionTab:"M3 8V4h5 M16 4h5v4 M21 16v4h-5 M8 20H3v-4 M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M7 17q5-6 10 0",
  waveform:"M2 12h3l3-8 4 16 4-14 3 6h3",
  audioTab:"M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0z M5 11v1a7 7 0 0 0 14 0v-1 M12 19v3 M9 22h6",
  roomNav:"M3 3h18v18H3z M3 12h6m4 0h8M12 3v5m1 4v4",
  previewTitle:"M2 12Q12 -3 22 12Q12 27 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  benchTitle:"M4 18a10 10 0 1 1 16 0z M12 14l5-6 M8 9l-1-1",
  bug:"M8 7a4 4 0 0 1 8 0M6 9h12v6a6 6 0 0 1-12 0zM12 13v8M3 6l3 4m-4 4h4m-3 6 4-3M21 6l-3 4m4 4h-4m3 6-4-3",
  systemInfo:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 11v6m0-10v.2",
  batteryGroup:"M4 6h14q2 0 2 2v8q0 2-2 2H4q-2 0-2-2V8q0-2 2-2Z M23 10v4 M12 9l-3 3h4l-3 3",
  lights:"M8 16c0-3-3-3-3-7a7 7 0 0 1 14 0c0 4-3 4-3 7z M9 19h6m-5 3h4",
  picture:"M3 4h18v16H3z M3 17l6-6 5 5 3-3 4 4 M15 8h.1",
  record:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  alerts:"M5 10a7 7 0 0 1 14 0v4l2 3H3l2-3z M10 20q2 3 4 0",
  private:"M12 2l8 3v7q0 6-8 10-8-4-8-10V5z M9 12l2 2 4-5",
  autoCheck:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 6v6l4 2",
  lens:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0",
  settings:"M3 6h4m4 0h10 M3 12h10m4 0h4 M3 18h4m4 0h10 M7 4h4v4H7z M13 10h4v4h-4z M7 16h4v4H7z"
};
const GROUP_ICON = {
  maintain:"systemInfo", movement:"detectionTab", visionInfo:"waveform", delay:"autoCheck",
  mainStream:"deviceTab", subStream:"deviceTab", sound:"audioTab", mic:"audioTab", speech:"audioTab",
  call:"waveform", noise:"waveform", siren:"alerts", recognition:"detectionTab", optics:"lens",
  overviewTitle:"deviceTab", floor:"roomTab", plan:"roomTab", zonesTitle:"roomTab"
};

class ReolinkRooms extends HTMLElement {
  icon(name){
    const ns="http://www.w3.org/2000/svg";
    const icon=document.createElementNS(ns,"svg");
    icon.setAttribute("class","icon");
    icon.setAttribute("aria-hidden","true");
    icon.setAttribute("viewBox","0 0 24 24");
    icon.setAttribute("fill","none");
    icon.setAttribute("stroke","currentColor");
    icon.setAttribute("stroke-width","1.8");
    icon.setAttribute("stroke-linecap","round");
    icon.setAttribute("stroke-linejoin","round");
    const path=document.createElementNS(ns,"path");
    path.setAttribute("d",ICONS[GROUP_ICON[name] || name] || ICONS.settings);
    icon.append(path);
    return icon;
  }

  set hass(value) {
    this.ha = value;
    const previous=this.language;
    this.language=panelLanguage(value);
    const dark=!!value.themes?.darkMode;
    if(dark!==this.dark){
      this.dark=dark;
      this.setAttribute?.("data-theme",dark?"dark":"light");
    }
    if (!this.shadowRoot) this.start();
    else {
      this.shadowRoot.querySelector("ha-menu-button").hass = value;
      if(previous!==this.language){
        this.localize();
        this.settings?.localize();
      }else this.settings?.sync();
      this.updateBrand();
    }
  }

  helpButton(key,title){
    if(!Object.hasOwn(HELP,key))return null;
    const button=document.createElement("button");
    button.type="button";
    button.className="contextHelp";
    const mark=document.createElement("span");
    mark.textContent="?";
    button.append(mark);
    button.setAttribute("aria-haspopup","dialog");
    button.dataset.helpKey=key;
    button.title=(this.language==="de"?"Hilfe zu ":"Help for ")+(title || HELP[key][this.language==="de"?0:1]);
    button.setAttribute("aria-label",button.title);
    button.onclick=event=>{
      event.preventDefault();
      event.stopPropagation();
      const de=this.language==="de";
      const entry=HELP[key];
      const dialog=this.el("helpDialog");
      this.el("helpTitle").textContent=title || entry[de?0:1];
      this.el("helpDescription").textContent=entry[de?2:3];
      const link=this.el("helpDocs");
      link.textContent=de?"Ausführliche Anleitung öffnen ↗":"Open detailed instructions ↗";
      link.href=HELP_URL+(de?"hilfe":"help")+".md#"+encodeURIComponent(helpAnchor(entry[de?0:1]));
      this.el("helpClose").textContent=de?"Schließen":"Close";
      dialog.showModal();
    };
    return button;
  }

  refreshHelp(){
    const de=this.language==="de";
    for(const button of this.shadowRoot.querySelectorAll("button[data-help-key]")){
      button.title=(de?"Hilfe zu ":"Help for ")+HELP[button.dataset.helpKey][de?0:1];
      button.setAttribute("aria-label",button.title);
    }
  }

  installHelp(){
    const root=this.shadowRoot;
    const dialog=this.el("helpDialog");
    this.el("helpClose").onclick=()=>dialog.close();
    dialog.onclose=()=>this.el("helpDocs").removeAttribute("href");
    const tip=this.helpButton("deviceTab");
    tip.id="topicHelpButton";
    tip.dataset.caption=this.language==="de"?"Hilfe":"Help";
    this.el("tabStrip").append(tip);
    for(const heading of root.querySelectorAll("#navigation [data-label],.roomCard>summary [data-label]")){
      heading.before(this.icon(heading.dataset.label));
    }
    this.el("general").querySelector("legend").append(this.helpButton("generalTab"));
    this.el("hint").after(this.helpButton("corners"));
    for(const input of root.querySelectorAll("input[id],select[id],textarea[id],button[id]")){
      if(!Object.hasOwn(HELP,input.id) || input.getAttribute("role")==="tab")continue;
      const label=input.closest("label");
      const anchor=label || input;
      const help=this.helpButton(input.id);
      const pair=document.createElement("div");
      pair.className="helpPair";
      anchor.before(pair);
      pair.append(anchor,help);
      if(anchor.id==="guideToggle")pair.hidden=anchor.hidden;
    }
    for(const heading of root.querySelectorAll("summary [data-label],legend[data-label]")){
      const help=this.helpButton(heading.dataset.label);
      if(help)heading.after(help);
    }
  }

  nativeEvents(node,states){
    const label=key=>NATIVE_AI[key]?.[this.language==="de"?0:1] || key;
    const keys=Object.keys(states || {});
    const active=keys.filter(key=>states[key]===true).map(label);
    const unknown=keys.filter(key=>states[key]===null).map(label);
    node.dataset.active=String(active.length>0);
    const status=states==null?this.t("visionUnknown"):!keys.length?this.t("visionNoNative"):
      active.length?active.join(", "):unknown.length?this.t("visionUnknown"):this.t("visionIdle");
    node.textContent=this.t("nativeVision")+" · "+status;
    if(keys.length){
      const detail=document.createElement("small");
      detail.textContent=this.t("visionSupported")+": "+keys.map(label).join(", ");
      node.append(detail);
    }
  }

  showPerformance(node,stats,full=false){
    node.replaceChildren();
    if(!stats){
      node.textContent=this.t("visionEmpty");
      return;
    }
    const metrics=[["visionTime","analysis"],["visionImage","image"],["visionTotal","total"],["visionMean","mean"]];
    if(full)metrics.push(["visionWait","wait"],["visionChecks","samples"],["visionFailures","errors"]);
    for(const [label,key] of metrics){
      const tile=document.createElement("div");
      const value=document.createElement("strong");
      value.textContent=Number.isFinite(stats[key])?this.format(stats[key])+(["errors","samples"].includes(key)?"":" ms"):"–";
      tile.append(this.t(label),value);
      node.append(tile);
    }
    if(full){
      const age=document.createElement("div");
      age.textContent=this.t("visionAge").replace("{n}",stats.age);
      node.append(age);
    }
  }

  measurementRow(table,columns,values){
    const row=document.createElement("tr");
    (values || columns).forEach((value,i)=>{
      const cell=document.createElement(values && i?"td":"th");
      if(!values)cell.scope="col";
      else if(i===0)cell.scope="row";
      else cell.dataset.label=columns[i];
      cell.textContent=value;
      row.append(cell);
    });
    table.append(row);
  }

  showTimings(stats){
    const node=this.el("timingReport");
    if(!node)return;
    node.replaceChildren();
    if(!stats?.requests){node.textContent=this.t("timingPending");return;}
    const table=document.createElement("table");
    const columns=[this.t("timingPhase"),this.t("timingCount"),"Min",this.t("timingAverage"),"P95","Max"];
    this.measurementRow(table,columns);
    const seconds=n=>Number.isFinite(n)?this.format(n/1000)+" s":"–";
    for(const [key,label] of [["capture","timingFetch"],["queue","timingQueue"],["transfer","visionImage"],["wait","visionWait"],["analysis","visionTime"],["total","visionTotal"]]){
      const group=stats[key];
      if(group?.count)this.measurementRow(table,columns,[this.t(label),group.count,...["min","mean","p95","max"].map(k=>seconds(group[k]))]);
    }
    const info=document.createElement("p");
    info.textContent=[this.t("timingFetch")+" "+stats.requests,this.t("timingRetries")+" "+stats.retries,this.t("timingErrors")+" "+stats.failures].join(" · ");
    const history=document.createElement("details");
    const title=document.createElement("summary");
    title.textContent=this.t("timingReview");
    history.append(title);
    for(const item of stats.latest){
      const line=document.createElement("div");
      line.textContent=[this.t("visionAge").replace("{n}",item.age),item.stream,seconds(item.ms),item.attempts+" ×",item.error].filter(Boolean).join(" · ");
      history.append(line);
    }
    node.append(table,info,history);
  }

  loadChoices(onlyActive=false){
    const node=this.el("loadChoices");
    node.replaceChildren();
    for(const camera of this.cameras){
      const label=document.createElement("label"),box=document.createElement("input");
      box.type="checkbox";
      box.value=camera.key;
      box.checked=onlyActive?!!camera.enabled_scan:!camera.battery_scan || !!camera.enabled_scan;
      label.append(box,document.createTextNode(camera.name+(camera.battery_scan?" · "+this.t("benchBattery"):"")));
      node.append(label);
    }
  }

  async loadCommand(action){
    if(this.loadRequest && action!=="load_stop")return;
    const el=this.el,params={};
    if(action==="load_start"){
      params.channels=Array.from(el("loadChoices").querySelectorAll("input:checked"),input=>input.value);
      if(!params.channels.length){el("loadMessage").textContent=this.t("benchNone");return;}
      if(!confirm(this.t("benchAsk")+" ("+params.channels.length+")"))return;
      params.confirmed=true;
    }
    const token={};
    this.loadRequest=token;
    clearTimeout(this.loadTimer);
    el("loadStart").disabled=true;
    try{
      const data=await this.api(action,params);
      if(this.loadRequest!==token)return;
      this.loadReport=data;
      this.renderLoad(data);
    }catch{
      if(this.loadRequest!==token)return;
      el("loadMessage").textContent=this.t("benchError");
    }finally{
      if(this.loadRequest===token){
        this.loadRequest=null;
        if(!el("general").hidden && el("loadPanel").open &&
           ["running","stopping"].includes(this.loadReport?.state)){
          this.loadTimer=setTimeout(()=>this.loadCommand("load_status"),3000);
        }
      }
    }
  }

  renderLoad(data){
    const el=this.el,running=["running","stopping"].includes(data.state);
    el("loadStart").disabled=running;
    el("loadStop").hidden=!running;
    el("loadStop").disabled=data.state==="stopping";
    el("loadChoices").querySelectorAll("input").forEach(box=>{
      box.disabled=running;
      if(running)box.checked=data.rows.some(row=>row.key===box.value);
    });
    el("loadActive").disabled=el("loadAll").disabled=running;
    const progress=el("loadProgress");
    progress.hidden=!running;
    progress.max=data.total||1;
    progress.value=data.completed;
    const caption=this.t("bench"+data.state[0].toUpperCase()+data.state.slice(1));
    el("loadMessage").textContent=data.total?
      [caption,this.t("benchRound")+" "+data.round+"/"+data.rounds,data.completed+"/"+data.total+" "+this.t("benchCount"),data.elapsed+" s"].join(" · "):caption;
    const result=el("loadResult");
    result.replaceChildren();
    if(!data.total)return;
    const add=(parent,tag,value)=>{
      const node=document.createElement(tag);
      node.textContent=value;
      parent.append(node);
      return node;
    };
    const seconds=v=>Number.isFinite(v)?this.format(v)+" s":"–";
    if(data.cycles.length)add(result,"p",this.t("benchMax")+" "+seconds(Math.max(...data.cycles)));
    if(data.target)add(result,"strong",this.t("benchTarget")+" · "+seconds(data.target));
    const grid=document.createElement("table");
    const columns=["benchCamera","benchCount","visionImage","visionWait","visionTime","visionTotal",
      "visionFailures","benchCurrent","benchTarget"].map(key=>this.t(key));
    this.measurementRow(grid,columns);
    for(const row of data.rows){
      const cam=this.cameras.find(c=>c.key===row.key);
      const peaks=["capture","wait","analysis","total"].map(field=>
        seconds(Math.max(...row.samples.map(sample=>sample[field]))));
      this.measurementRow(grid,columns,[
        cam?.name || "–",row.samples.length+"/"+data.rounds,...peaks,
        row.errors?row.errors+" · "+row.last_error:"0",
        row.interval?seconds(row.interval):this.t("benchOff"),seconds(row.recommended)
      ]);
    }
    result.append(grid);
    add(result,"p",this.t("benchGuide"));
    if(data.target)add(result,"p",this.t("benchTip"));
  }

  async readRecognition(){
    const el=this.el;
    if(!el("visionPanel").open || el("visionPanel").hidden || !this.camera)return;
    const request={};
    this.visionRequest=request;
    const key=this.camera.key;
    el("visionReload").disabled=true;
    try{
      const data=await this.api("recognition");
      if(this.visionRequest!==request || this.camera.key!==key)return;
      this.nativeEvents(el("visionEvents"),data.camera);
      this.showPerformance(el("visionMetrics"),data.performance,true);
      this.showTimings(data.statistics);
      if(Number.isFinite(data.effective_interval)){
        const line=document.createElement("div");
        line.textContent=this.t("scanTarget")+" "+data.effective_interval+" s";
        el("visionMetrics").append(line);
      }
      el("probeStream").hidden=!data.rtsp;
    }catch{
      if(request!==this.visionRequest)return;
      el("visionEvents").textContent=this.t("visionNotReady");
      el("visionMetrics").replaceChildren();
    }finally{
      if(this.visionRequest===request)el("visionReload").disabled=false;
    }
  }

  previewMode(){
    const el=this.el;
    const source=el("previewSource").value || "both";
    el("previewLocalNote").hidden=source==="camera";
    el("previewNativeNote").hidden=source==="local";
    el("previewNativeNote").textContent=this.t(source==="camera"?"reportOnly":"eventExplanation");

    return source;
  }

  clearRecognition(){
    this.visionRequest=null;
    this.el("visionEvents").textContent="";
    this.el("visionMetrics").replaceChildren();
    this.el("timingReport").replaceChildren();
    this.el("probeResult").textContent="";
    this.el("probeStream").disabled=false;
    this.el("probeStream").hidden=true;
    this.el("visionReload").disabled=false;
  }

  initPreview(){
    const el=this.el;
    el("visionPanel").ontoggle=()=>el("visionPanel").open?this.readRecognition():this.clearRecognition();
    el("visionReload").onclick=()=>this.readRecognition();
    el("probeStream").onclick=async()=>{
      const key=this.camera.key;
      const button=el("probeStream"),status=el("probeResult");
      button.disabled=true;
      status.textContent=this.t("timingRunning");
      try{
        const data=await this.api("stream_probe");
        if(this.camera?.key!==key)return;
        status.textContent=data.status==="ok"?this.t("timingGood")+" · "+data.elapsed+" ms · "+this.t("timingReconnect")+" "+data.reconnects:this.t("timingBad")+" · "+data.status;
      }catch{
        if(this.camera?.key===key)status.textContent=this.t("timingBad");
      }finally{
        if(this.camera?.key===key)button.disabled=false;
      }
    };
    el("previewSource").onchange=()=>{
      this.previewMode();
      this.fetchPreview();
    };
    this.previewMode();
    el("previewCard").ontoggle=()=>{
      if(!el("previewCard").open)this.clearPreview();
      else if(!this.frameImage)this.fetchPreview();
    };
    el("previewRefresh").onclick=()=>this.fetchPreview();
    el("previewAuto").onchange=()=>{
      clearTimeout(this.previewTimer);
      if(el("previewAuto").checked)this.fetchPreview();
    };
    el("previewMarks").onchange=()=>this.drawPreview();
    el("cameraOverview").closest?.("details")?.addEventListener("toggle",event=>{
      if(!event.target.open && el("archivePanel").open)el("archivePanel").open=false;
      this.scheduleOverview();
    });
    this.onPreviewVisibility=()=>{
      this.planner?.sync();
      if(document.hidden)this.wall?.stop();
      this.spatial?.sync();
      this.analysis?.timeline.sync();
      this.scheduleOverview();
      if(document.hidden){
        this.clearPreview();
        this.settings?.stopMicrophone?.();
        this.settings?.stopLevel?.();
      }else this.settings?.resumeLevel?.();
    };
    document.addEventListener?.("visibilitychange",this.onPreviewVisibility);
  }

  connectedCallback(){
    this.planner?.sync();
    this.spatial?.sync();
    this.analysis?.timeline.sync();
    if(this.generalOpen && this.overviewRows)this.scheduleOverview();
    if(this.el && this.el('loadPanel')?.open && this.generalOpen)this.loadCommand('load_status');
    this.settings?.resumeLevel?.();
    if(this.onPreviewVisibility)document.addEventListener?.("visibilitychange",this.onPreviewVisibility);
  }

  disconnectedCallback(){
    this.planner?.close();
    this.wall?.close();
    this.spatial?.close();
    this.analysis?.timeline.sync();
    clearTimeout(this.tileTimer);
    this.loadRequest=null;
    clearTimeout(this.loadTimer);
    this.settings?.stopMicrophone?.();
    this.settings?.stopLevel?.();
    if(!this.el)return;
    document.removeEventListener?.("visibilitychange",this.onPreviewVisibility);
    this.clearPreview();
  }

  invalidatePreviews(key){
    if(this.camera?.key!==key)return;
    this.clearPreview();
    this.photo=null;
    this.paint();
    const tile=this.overviewRows?.find(row=>row.cameraKey===key)?.tile;
    if(tile){
      tile.lang="";
      const canvas=tile.querySelector("canvas");
      if(canvas){canvas.width=1;canvas.hidden=true;}
    }
  }

  clearPreview(){
    const el=this.el;
    clearTimeout(this.previewTimer);
    this.frameRequest=null;
    this.frameImage=null;
    this.frameBoxes=null;
    this.frameAnalysis=null;
    this.analysis?.close();
    el("previewSource").disabled=false;
    el("previewNative").hidden=el("previewSpeed").hidden=true;
    el("previewNative").textContent="";
    el("previewSpeed").replaceChildren();
    el("previewAuto").checked=false;
    el("previewRefresh").disabled=false;
    el("previewCanvas").hidden=true;
    el("previewCanvas").width=1;
    el("previewCaption").textContent="";
    el("previewLegend").replaceChildren();
    el("previewCard").open=false;
  }

  async fetchPreview(){
    const el=this.el;
    if(this.frameRequest || document.hidden || !this.camera || !el("previewCard").open || el("previewCard").hidden)return;
    clearTimeout(this.previewTimer);
    const token={};
    this.frameRequest=token;
    const key=this.camera.key;
    const current=()=>token===this.frameRequest && this.camera?.key===key;
    const source=this.previewMode();
    el("previewSource").disabled=true;
    el("previewNative").hidden=el("previewSpeed").hidden=true;
    el("previewRefresh").disabled=true;
    el("previewCaption").textContent=this.t("previewLoading");
    try{
      const data=await this.api("annotated",{source});
      if(!current())return;
      const image=new Image();
      image.src="data:image/jpeg;base64,"+data.picture;
      await image.decode();
      if(!current())return;
      this.frameImage=image;
      this.frameTime=new Date();
      this.frameBoxes=data.boxes;
      this.frameAnalysis={source,native:data.native,performance:data.performance};
      this.analysis?.frame(data);
      this.drawPreview();
      if(source!=="camera" && !Array.isArray(data.boxes))el("previewAuto").checked=false;
    }catch{
      if(!current())return;
      this.frameImage=null;
      this.analysis?.close();
      el("previewCanvas").hidden=true;
      el("previewCanvas").width=1;
      el("previewLegend").replaceChildren();
      el("previewAuto").checked=false;
      el("previewCaption").textContent=this.t("previewFailed");
    }finally{
      if(current()){
        this.frameRequest=null;
        el("previewSource").disabled=!!this.analysis?.editing;
        el("previewRefresh").disabled=!!this.analysis?.editing;
        if(el("previewAuto").checked)this.previewTimer=setTimeout(()=>this.fetchPreview(),5000);
      }
    }
  }

  drawPreview(){
    if(!this.frameImage)return;
    const el=this.el;
    const canvas=el("previewCanvas");
    canvas.width=this.frameImage.naturalWidth;
    canvas.height=this.frameImage.naturalHeight;
    canvas.hidden=false;
    const ctx=canvas.getContext("2d");
    ctx.drawImage(this.frameImage,0,0);
    const marks=el("previewMarks").checked;
    const {source,native,performance}=this.frameAnalysis || {};
    const hits=source==="camera"?null:(this.analysis?.preview() ?? this.frameBoxes);
    el("previewNative").hidden=source==="local";
    el("previewSpeed").hidden=source==="camera" || !performance;
    if(source!=="local")this.nativeEvents(el("previewNative"),native);
    if(source!=="camera" && performance)this.showPerformance(el("previewSpeed"),performance);
    const legend=el("previewLegend");
    const summary=this.paintDetections(canvas,hits,native,source,marks,legend);
    this.analysis?.overlay();
    legend.textContent=summary;
    const status=source==="camera"?"nativeVision":!Array.isArray(hits)?"previewNoAI":hits.length?"previewHits":"previewNone";
    el("previewCaption").textContent=this.frameTime.toLocaleTimeString(this.language)+" · "+this.t(status);
    canvas.setAttribute("aria-label",this.camera.name+" · "+(summary||this.t(status)));
  }

  paintDetections(canvas,hits,native,source,marks,legend){
    const ctx=canvas.getContext("2d");
    const {width:w,height:h}=canvas;
    const active=source==="local"?[]:Object.keys(native||{}).filter(key=>native[key]===true);
    const matches=new Set(active.flatMap(key=>EVENT_CLASSES[key]||[]));
    const accent="#ff94dd";
    const size=Math.max(14,Math.round(w/(legend?48:32)));
    ctx.font="600 "+size+"px system-ui";
    ctx.textBaseline="top";
    legend?.replaceChildren();
    const counts=new Map();
    for(const [kind,score,left,top,right,bottom] of hits || []){
      const label=this.objectNames?.[kind]?.[this.language==="de"?0:1] || this.translate(this.classes[kind]) || String(kind);
      counts.set(label,(counts.get(label)||0)+1);
      if(!marks)continue;
      const x=left*w,y=top*h;
      const box=[x,y,(right-left)*w,(bottom-top)*h];
      const related=matches.has(kind);
      const color=related?accent:kind===0?"#48e6ff":"#ffcf51";
      if(related)ctx.setLineDash([size*0.65,size*0.32]);
      ctx.strokeStyle="#091828";
      ctx.lineWidth=Math.max(4,size/4);
      ctx.strokeRect(...box);
      ctx.strokeStyle=color;
      ctx.lineWidth=Math.max(2,size/8);
      ctx.strokeRect(...box);
      if(related)ctx.setLineDash([]);
      const text=label+" "+score+"%"+(related?" · "+this.t("pairedAI"):"");
      const length=Math.min(w,Math.ceil(ctx.measureText(text).width)+12);
      const tx=Math.max(0,Math.min(x,w-length));
      const ty=Math.max(0,Math.min(h-size-10,y>=size+10?y-size-10:y));
      ctx.fillStyle=color;
      ctx.fillRect(tx,ty,length,size+9);
      ctx.fillStyle="#091828";
      ctx.fillText(text,tx+6,ty+3,length-10);
    }
    if(marks && active.length){
      const names=active.map(key=>NATIVE_AI[key]?.[this.language==="de"?0:1] || key);
      const banner=this.t("reportedAI")+": "+names.join(" · ");
      const width=Math.min(w-12,Math.ceil(ctx.measureText(banner).width)+18);
      const y=Math.max(0,h-size-16);
      ctx.fillStyle="#22142f";
      ctx.fillRect(6,y,width,size+10);
      ctx.fillStyle=accent;
      ctx.fillRect(6,y,4,size+10);
      ctx.fillText(banner,16,y+4,Math.max(1,width-16));
    }
    const summary=[...counts].map(([label,n])=>n+" × "+label).join(" · ");
    return summary;
  }

  async start() {
    const root = this.attachShadow({mode:"open"});
    root.innerHTML = `
      <style>
        :host{
          --surface:var(--card-background-color,#fff);
          --ink:var(--primary-text-color,#182637);
          --muted:color-mix(in srgb,var(--ink) 70%,var(--surface));
          --line:color-mix(in srgb,var(--ink) 14%,var(--surface));
          --field:color-mix(in srgb,var(--ink) 48%,var(--surface));
          --accent:#0068ae;
          --on-accent:#fff;
          --wash:color-mix(in srgb,var(--accent) 8%,var(--surface));
          --danger:#b3261e;
          --radius:var(--ha-card-border-radius,14px);
          --pad:clamp(12px,2.4vw,28px);
          --content:1200px;
          display:block;height:100%;overflow:auto;container-type:inline-size;
          color:var(--ink);background:var(--primary-background-color,#f3f6fa);
          font-family:var(--ha-font-family-body,Roboto,system-ui,sans-serif);
          font-size:1rem;line-height:1.5;scroll-padding-block:16px;
        }
        :host([data-theme=dark]){
          --accent:#7acbff;--on-accent:#092943;--danger:#ffb4aa;color-scheme:dark;
        }
        *{box-sizing:border-box}
        [hidden],.helpPair:has(>[hidden]){display:none!important}
        .icon{width:21px;height:21px;flex:none;vertical-align:middle}
        h1,h2,h3,p{margin:0}
        h2,h3{font-size:1.06rem;font-weight:600;line-height:1.4}
        p,small,li{color:var(--muted);overflow-wrap:anywhere}
        p{margin-block:8px 12px}
        small{font-size:.875rem;line-height:1.5}
        label{display:block;flex:1;min-width:0;font-size:.925rem;overflow-wrap:anywhere}
        a{color:var(--accent);text-underline-offset:3px}
        input,select,button{font:inherit;color:var(--ink);background:var(--surface);min-width:0;max-width:100%}
        input:not([type=checkbox],[type=radio]),select{
          display:block;width:100%;min-height:44px;font-size:1rem;padding:8px 12px;
          margin:4px 0;border:1px solid var(--field);border-radius:9px;
        }
        input:is([type=checkbox],[type=radio]){width:20px;height:20px;accent-color:var(--accent);margin:0;flex:none}
        label:has(input[type=checkbox]){display:flex;align-items:center;gap:10px;cursor:pointer;min-height:44px}
        :is(button,summary){touch-action:manipulation;cursor:pointer;transition:background-color .15s,color .15s}
        button{min-height:44px;font-size:.9375rem;font-weight:550;line-height:1.35;
          border:1px solid var(--line);border-radius:9px;color:var(--accent);padding:9px 15px;overflow-wrap:anywhere}
        button:disabled{opacity:.5;cursor:default}
        .primary,#guideNext{background:var(--accent);color:var(--on-accent);border-color:transparent}
        @media(hover:hover){
          button:not(:disabled,.primary,#guideNext):hover{background-color:var(--wash)}
          summary:hover{color:var(--accent)}
        }
        button:active:not(:disabled){filter:brightness(.91)}
        :focus-visible{outline:3px solid var(--accent);outline-offset:2px}
        @media(prefers-reduced-motion:reduce){*{transition:none!important}}
        #cameraBar{background:var(--surface);border-bottom:1px solid var(--line)}
        .bar,main{max-width:var(--content);margin-inline:auto;padding-inline:var(--pad)}
        .bar{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:0 24px;padding-top:12px}
        .brand{display:flex;align-items:center;gap:10px;min-width:0}
        .brand h1{line-height:1;min-width:0}
        #wordmark{display:block;width:124px;max-width:100%;height:auto;object-fit:contain}
        #contextRow{display:contents}
        #contextRow .helpPair:has(label){max-width:440px;width:100%;justify-self:center}
        #contextRow label{display:flex;align-items:center;min-height:46px;gap:12px;border:1px solid var(--line);
          padding-inline:12px 4px;border-radius:10px;background:var(--surface);box-shadow:0 2px 6px #00000006}
        #contextRow label span{color:var(--muted);font-size:.875rem}
        #contextRow select{margin:0;font-weight:600;border:0;border-radius:0;padding:4px;flex:1;background:transparent}
        #contextRow select option{background:var(--surface)}
        #guideToggle{background:var(--wash);border-color:transparent}
        #guideToggle[aria-expanded=true]{border-color:var(--accent)}
        #tabStrip{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:12px}
        #navigation{display:flex;align-items:stretch;flex:1;flex-wrap:wrap;gap:4px}
        #navigation button{
          display:flex;align-items:center;justify-content:center;gap:8px;min-height:50px;
          color:var(--muted);border:0;border-bottom:3px solid transparent;
          padding:10px clamp(8px,1.3vw,20px);border-radius:8px 8px 0 0;font-weight:500;
        }
        #navigation button[aria-selected=true]{color:var(--accent);border-bottom-color:currentColor;font-weight:650;background:var(--wash)}
        #navigation[data-mode=cameras] button{max-width:240px}
        #tabStrip .contextHelp{display:flex;align-items:center;gap:8px;color:var(--muted);font-weight:500}
        #tabStrip .contextHelp::after{content:attr(data-caption)}
        #guide{border:1px solid var(--line);background:var(--surface);padding:16px 20px;border-radius:var(--radius)}
        #guide h2{color:var(--accent)}
        #guide p{max-width:76ch}
        #guideFeedback{color:var(--danger);min-width:0}
        #guideFeedback:empty{display:none}
        #guideNext{margin-inline-start:auto}
        progress{width:100%;height:8px;accent-color:var(--accent)}
        main{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);align-items:start;
          gap:16px;padding-block:20px max(32px,env(safe-area-inset-bottom))}
        .wide{grid-column:1/-1;min-width:0}
        #linkRows p{overflow-wrap:anywhere;line-height:1.55}
        .row,.filterBar{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px}
        .helpPair{display:inline-flex;align-items:center;min-width:0;max-width:100%;gap:2px}
        .helpPair:has(>label){display:flex;flex:1 1 190px}
        .helpPair>input[type=search],.helpPair>select{flex:1;width:auto}
        .contextHelp{display:inline-grid;place-items:center;vertical-align:middle;min-width:44px;
          min-height:44px;flex:none;padding:0 8px;color:var(--muted);border:0;background:transparent}
        .contextHelp span{display:grid;place-items:center;border:1.5px solid currentColor;width:18px;height:18px;border-radius:50%;font:600 13px/1 system-ui}
        #helpDialog{width:min(440px,92vw);border:1px solid var(--line);border-radius:18px;background:var(--surface);color:var(--ink);padding:22px}
        #helpDialog::backdrop,#bugDialog::backdrop{background:rgb(8 20 34/.6)}
        #bugDialog{width:min(610px,94vw);max-height:90dvh;overflow:auto;overscroll-behavior:contain;
          background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:16px;padding:clamp(12px,4vw,24px)}
        #bugDialog form,#bugDialog label{display:grid;gap:8px;min-width:0}
        #bugDialog form{gap:16px;grid-template-columns:minmax(0,1fr)}
        #bugDialog :is(h2,h3,p,pre){margin:0;line-height:1.45;overflow-wrap:anywhere}
        #bugDialog p{color:var(--muted);font-size:.92rem}
        #bugDialog summary{cursor:pointer;line-height:44px}
        #bugDialog label:has(input[type=checkbox]){display:flex;overflow-wrap:anywhere}
        #bugDialog input,#bugDialog textarea{box-sizing:border-box;width:100%;min-width:0;font:inherit;
          background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:10px;resize:vertical}
        #bugDialog input[type=checkbox]{width:20px;height:20px;flex:none}
        #bugDialog section{background:var(--wash);padding:14px;border-radius:10px;overflow-wrap:anywhere}
        #bugDialog pre{white-space:pre-wrap;font:inherit;margin-block:8px;user-select:text}
        #bugDialog img{width:100%;height:auto;display:block}
        #bugDialog a{color:var(--accent);text-decoration:underline}
        #bugDialog [data-bug=close]{margin-inline-start:auto;font-size:1.35rem}
        #bugDialog [data-bug=notice]:empty{display:none}
        #reportBug{display:inline-flex;align-items:center;gap:8px}
        #helpDialog p{margin:12px 0 20px}
        #helpDialog a{font-weight:550;overflow-wrap:anywhere}
        #helpDialog .helpActions{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
        #calibration{display:contents}
        .roomStack,#general{display:grid;min-width:0;gap:16px}
        .roomCard,#calibration section,.preferences{
          padding:16px 20px;min-width:0;border:1px solid var(--line);border-radius:var(--radius);background:var(--surface)
        }
        summary{cursor:pointer;min-height:44px;color:var(--accent);font-weight:550;overflow-wrap:anywhere}
        .roomCard{padding-block:8px}
        .roomCard>summary{display:flex;align-items:center;gap:10px;min-height:48px;list-style:none;
          color:var(--ink);font-size:1.05rem;font-weight:600;line-height:1.35}
        .roomCard>summary>.icon{color:var(--accent)}
        .roomCard>summary::-webkit-details-marker{display:none}
        .roomCard>summary::after{content:"";margin-inline-start:auto;width:9px;height:9px;border-inline-end:2px solid currentColor;
          border-block-end:2px solid currentColor;transform:rotate(45deg);margin-right:5px;color:var(--muted);flex:none}
        .roomCard[open]{padding-bottom:18px}
        .roomCard[open]>summary{margin-bottom:14px;padding-bottom:8px;border-bottom:1px solid var(--line)}
        .roomCard[open]>summary::after{transform:rotate(225deg);color:var(--accent)}
        #general .row{margin-top:12px}
        #general .row small{flex:1 1 240px}
        #general fieldset{margin:0;padding:0;min-width:0;border:0}
        #general #startup{border-top:1px solid var(--line);padding-top:12px;margin-top:20px}
        #general legend{padding:0 12px 0 0;font-size:1.0625rem;font-weight:600}
        #general .choices{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:12px}
        #general .choices label:has(input[type=radio]){align-self:stretch;display:flex;align-items:center;gap:12px;
          border:1px solid var(--line);border-radius:10px;padding:12px;cursor:pointer}
        #general .choices label:has(:checked){border-color:var(--accent);background:var(--wash)}
        #general .choices strong,.camLine strong{display:block;font-weight:600}
        #general .choices span span{color:var(--muted)}
        .overviewStats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:16px}
        .overviewStats span{display:flex;align-items:center;gap:10px;color:var(--muted);background:var(--wash);
          font-size:.9rem;line-height:1.35;overflow-wrap:anywhere;border-radius:10px;padding:12px 16px}
        .overviewStats strong{font-size:1.5rem;color:var(--accent);font-variant-numeric:tabular-nums}
        #filterBar .helpPair{flex:1 1 200px}
        #filterBar .helpPair:has(#cameraSearch){flex:2 1 250px}
        #cameraOverview{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,312px),1fr));gap:16px;margin-top:12px}
        .camLine{display:grid;grid-template-columns:minmax(0,1fr) auto;align-content:start;align-items:center;
          gap:6px 10px;border:1px solid var(--line);border-radius:12px;padding:12px;min-width:0;overflow-wrap:anywhere}
        .camTitle{display:flex;align-items:center;gap:6px;min-width:0}
        .favorite{border:0;background:transparent;padding:0;min-width:44px;font-size:23px;color:var(--muted)}
        .favorite[aria-pressed=true],.camLine[aria-current=true] strong{color:var(--accent)}
        .camLine[aria-current=true]{border-color:var(--accent)}
        .camLine>button{grid-area:1/2;padding-inline:10px}
        .camLine>div:not(.camTitle){grid-column:1/-1}
        .camLine small{display:inline;margin-inline-end:6px;font-size:.875rem}
        .camLine .camTitle small{display:block}
        .camLine .cameraFrame{grid-area:2/1/3/-1;min-width:0;margin-block:4px}
        .cameraFrame button.snapshot{padding:0;max-width:100%;border:0}
        button.snapshot{position:relative;display:grid;grid-template-columns:1fr;width:100%;padding:0;overflow:hidden;
          background:#101923;color:#fff;text-align:start;border:0;border-radius:9px}
        button.snapshot::before,.snapshot canvas{content:"";grid-area:1/1;width:100%;aspect-ratio:16/9;object-fit:contain}
        .snapshot .play{position:absolute;top:8px;right:8px;background:#071321df;border-radius:50%;padding:10px}
        .play::before{content:"";display:block;border-block:7px solid transparent;border-left:11px solid white;margin-left:3px}
        .captureTime{align-self:start;grid-area:2/1;justify-self:end;padding:10px 8px;font-size:.875rem;
          color:var(--muted);font-variant-numeric:tabular-nums;z-index:1}
        .objects{grid-area:2/1;overflow-wrap:anywhere}
        .captureTime:not(:empty)+.objects{padding-inline-end:86px}
        .captureTime:empty,.cameraFrame small:empty{display:none}
        .objects{background:var(--wash);color:var(--ink);font-size:.875rem;padding:9px 12px;min-height:44px;line-height:1.55}
        .snapshot:hover .objects{color:var(--accent)}
        .cameraFrame small{color:var(--danger)}
        #systemInfo{line-height:1.65;overflow-wrap:anywhere}
        #advice{border-inline-start:3px solid var(--accent);padding:4px 12px;color:var(--ink)}
        .photoActions{margin-bottom:12px}
        .cornerHint{flex-wrap:nowrap;gap:4px;margin-block:6px}
        #hint{margin:0}
        #photoStatus{flex:1 1 180px}
        #photoStatus:empty{display:none}
        #photo,#plan{display:block;width:100%;height:auto;border-radius:8px;cursor:crosshair;touch-action:manipulation}
        #empty{padding:42px 12px;background:var(--wash);text-align:center;border-radius:8px}
        #status:empty{display:none}
        #status{min-height:22px;color:var(--ink);margin:8px 0 0}
        #types{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,184px),1fr));gap:4px 12px}
        #zones div{display:flex;justify-content:space-between;align-items:center;gap:6px;margin:6px 0;overflow-wrap:anywhere}
        #remove,#resetPrefs{color:var(--danger)}
        #previewCanvas{display:block;width:100%;height:auto;max-height:58vh;object-fit:contain;background:#101316;border-radius:10px}
        #previewCaption,#previewCard small,#visionPanel small{display:block;margin-block:8px;color:var(--muted);font-size:.875rem}
        #previewLegend,.nativeStatus{margin-block:10px 6px;overflow-wrap:anywhere}
        .nativeStatus[data-active=true]{color:var(--accent);font-weight:600}
        #loadChoices{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:4px 16px;margin-block:12px}
        #loadMessage{color:var(--ink)}
        #loadResult,#timingReport{font-variant-numeric:tabular-nums;font-size:.9rem;overflow-wrap:anywhere}
        table{color:var(--ink);font:inherit;border-collapse:collapse;width:100%;margin-block:12px}
        td,th{border-bottom:1px solid var(--line);text-align:end;padding:10px 8px}
        tr>:first-child{text-align:start}
        #loadResult td:last-child{font-weight:650;color:var(--accent)}
        #loadResult strong{display:block;color:var(--accent);font-size:1.125rem;margin-block:12px;text-wrap:balance}
        .visionStats{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(132px,100%),1fr));gap:10px;margin-block:12px}
        .visionStats div{background:var(--wash);padding:12px;border-radius:10px;color:var(--muted);font-size:.875rem;overflow-wrap:anywhere}
        .visionStats strong{display:block;color:var(--ink);font-weight:600;font-size:1.125rem;font-variant-numeric:tabular-nums}
        @container (max-width:1100px){
          table{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,302px),1fr));gap:16px;align-items:start}
          tr:first-child{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
          tr{display:grid;min-width:0;border:1px solid var(--line);border-radius:10px;padding:8px 12px}
          tr th{color:var(--ink);font-size:1rem}
          td,th{padding:7px 0}
          td{display:flex;justify-content:space-between;align-items:baseline;gap:12px}
          td::before{content:attr(data-label);font-weight:400;text-align:start;color:var(--muted)}
          td:last-child{border-bottom:0}
        }
        @container (max-width:975px){
          #navigation[data-mode=topics]{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}
          #navigation[data-mode=topics] button{padding-inline:4px;gap:5px;flex-direction:column;font-size:.875rem}
          #tabStrip .contextHelp::after{display:none}
        }
        @container (max-width:780px){
          main{grid-template-columns:minmax(0,1fr);gap:12px;padding-top:12px}
          .bar{grid-template-columns:minmax(0,1fr) auto;gap:8px;padding-top:8px}
          #wordmark{width:108px}
          #contextRow .helpPair:has(label){grid-column:1/-1;grid-row:2;max-width:none}
          #contextRow .helpPair:has(#guideToggle){grid-column:2;grid-row:1}
          #tabStrip{margin-top:0}
          #navigation[data-mode=cameras]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
          #navigation[data-mode=cameras] button{max-width:none;min-height:44px;font-size:.875rem;padding:6px}
          #navigation[data-mode=cameras] button:first-child{grid-column:1/-1}
        }
        @container (max-width:580px){
          .bar{grid-template-columns:minmax(0,1fr) minmax(0,auto) auto;gap:6px 4px;padding-bottom:6px}
          #guideToggle{padding:6px 9px;font-size:0}
          #guideToggle::before{content:attr(data-compact);font-size:.875rem}
          #tabStrip{display:contents}
          #navigation{grid-column:1/-1}
          #navigation[data-mode=topics]{display:flex}
          #navigation[data-mode=topics] button{flex:1 1 28%;min-height:44px;flex-direction:row;border-radius:8px}
          #tabStrip .contextHelp{grid-row:1;grid-column:3;padding:0 4px}
          #tabStrip .contextHelp span{display:none}
          #tabStrip .contextHelp::after{display:block;color:var(--accent);font-size:.875rem}
          .brand{gap:4px}
          #contextRow .helpPair:has(#guideToggle){min-width:0}
          #guideToggle{max-width:130px}
          .row:has(>.helpPair>button)>.helpPair:has(>button){flex:1 1 100%}
          .row>.helpPair>button:not(.contextHelp){flex:1}
          #navigation .icon{height:17px;width:17px}
          .roomCard,#calibration section,.preferences,#guide{padding-inline:14px}
          .roomCard>summary{font-size:1rem;gap:8px}
          .overviewStats{gap:6px}
          .overviewStats span{align-items:flex-start;flex-direction:column;gap:4px;padding:8px;font-size:.8125rem}
          #filterBar{gap:4px}
          #types{grid-template-columns:minmax(0,1fr)}
        }
        @container (max-width:19em){
          #navigation[data-mode=topics] button{flex-basis:40%}
          #navigation .icon{display:none}
          .overviewStats{grid-template-columns:1fr}
          .overviewStats span{align-items:center;flex-direction:row;gap:12px}
        }
        @container (max-width:14em){
          .brand{grid-column:1/3}
          #contextRow .helpPair:has(#guideToggle){grid-row:3;grid-column:1/-1}
          #guideToggle{max-width:none;flex:1}
          #contextRow label{flex-wrap:wrap;gap:0}
          #contextRow select{flex-basis:100%}
          #navigation[data-mode=topics] button{flex-basis:100%}
          #navigation[data-mode=cameras]{grid-template-columns:1fr}
        }
        @container (max-width:365px){
          #navigation .icon{display:none}
          #guideToggle{padding-inline:4px}
          .overviewStats span{font-size:.8rem;padding-inline:5px}
          #navigation[data-mode=topics] button{font-size:.85rem}
        }
      </style>
      <dialog id="bugDialog" aria-labelledby="bugHeading"></dialog>
      <dialog id="helpDialog" aria-labelledby="helpTitle" aria-describedby="helpDescription">
        <h2 id="helpTitle"></h2>
        <p id="helpDescription"></p>
        <div class="helpActions"><a id="helpDocs" target="_blank" rel="noopener noreferrer"></a>
          <button type="button" id="helpClose" autofocus></button>
        </div>
      </dialog>
      <header id="cameraBar">
        <div class="bar">
          <div class="brand">
            <ha-menu-button></ha-menu-button>
            <h1 data-aria-label="title"><img id="wordmark" width="124" height="42"></h1>
          </div>
          <div id="contextRow">
            <label id="cameraChoice"><span data-label="camera"></span><select id="camera"></select></label>
            <label id="topicChoice" hidden><span data-label="topic"></span><select id="topic"></select></label>
            <button type="button" id="guideToggle" aria-controls="guide" hidden></button>
          </div>
          <div id="tabStrip">
            <nav id="navigation" role="tablist">
              <button type="button" role="tab" aria-controls="general" id="generalTab"><span data-label="generalTab"></span></button>
              <button type="button" role="tab" aria-controls="configHost" id="deviceTab"><span data-label="deviceTab"></span></button>
              <button type="button" role="tab" aria-controls="configHost" id="detectionTab"><span data-label="detectionTab"></span></button>
              <button type="button" role="tab" aria-controls="configHost" id="audioTab"><span data-label="audioTab"></span></button>
              <button type="button" role="tab" aria-controls="calibration" id="roomTab" data-aria-label="roomTab"><span data-label="roomNav"></span></button>
            </nav>
          </div>
        </div>
      </header>
      <main>
        <p id="panelState" class="wide" role="status" data-label="loading"></p>
        <div id="guide" class="wide" hidden>
          <h2 id="guideTitle" aria-live="polite"></h2>
          <progress id="guideProgress" max="${VIEWS.length}" aria-labelledby="guideTitle"></progress>
          <p id="guideHint"></p>
          <div class="row">
            <button type="button" id="guideBack" data-label="backGuide"></button>
            <span role="alert" id="guideFeedback"></span>
            <button type="button" id="guideNext"></button>
          </div>
        </div>
        <section id="general" class="wide" role="tabpanel" aria-labelledby="generalTab" hidden>
          <details class="roomCard" id="plannerPanel">
            <summary id="plannerTitle"></summary>
            <div id="plannerBody"></div>
          </details>
          <details class="roomCard" open>
            <summary><span data-label="overviewTitle"></span></summary>
            <div class="overviewStats" id="overviewStats"></div>
            <details id="linkPanel" class="wide">
              <summary id="linkTitle"></summary>
              <button type="button" id="linkRefresh"></button>
              <div id="linkRows" role="status"></div>
            </details>
            <details id="insightsPanel">
              <summary id="insightsTitle"></summary>
              <div id="insightsBody"></div>
            </details>
            <button type="button" id="openMoment" hidden></button>
            <details id="archivePanel">
              <summary id="archiveTitle"></summary>
              <div id="archiveBody"></div>
            </details>
            <div class="row"><button id="reportBug" type="button" aria-haspopup="dialog"><span id="bugCaption"></span></button></div>
            <div class="filterBar" id="filterBar">
              <input type="search" id="cameraSearch" data-placeholder="searchCams" data-aria-label="searchCams">
              <select id="cameraFilter" data-aria-label="filterCams"></select>
              <button type="button" id="clearFilter" hidden data-label="clearFilter"></button>
            </div>
            <small id="favoriteHint" data-label="favoriteHint"></small>
            <p id="emptyOverview" role="status" hidden data-label="noneFound"></p>
            <p data-label="overviewHint"></p>
            <div id="cameraOverview"></div>
          </details>
          <details id="loadPanel" class="roomCard">
            <summary><span data-label="benchTitle"></span></summary>
            <p data-label="benchNote"></p>
            <div class="row"><button id="loadAll" type="button" data-label="benchAll"></button><button id="loadActive" type="button" data-label="benchActive"></button></div>
            <div id="loadChoices" role="group" data-aria-label="benchChoose"></div>
            <div class="row">
              <button type="button" class="primary" id="loadStart" disabled data-label="benchStart"></button>
              <button type="button" id="loadStop" hidden data-label="benchStop"></button>
              <button type="button" id="loadRead" data-label="benchRefresh"></button>
            </div>
            <p id="loadMessage" role="status"></p>
            <progress id="loadProgress" aria-labelledby="loadMessage" hidden></progress>
            <div id="loadResult"></div>
            <small data-label="benchSafety"></small>
          </details>
          <div class="preferences">
            <fieldset>
              <legend><span data-label="tabLayout"></span></legend>
              <div class="choices">
                <label><input id="byTopic" name="layout" value="topics" type="radio"><span><strong data-label="byTopic"></strong><span data-label="topicHelp"></span></span></label>
                <label><input id="byCamera" name="layout" value="cameras" type="radio"><span><strong data-label="byCamera"></strong><span data-label="camHelp"></span></span></label>
              </div>
            </fieldset>
            <fieldset id="startup">
              <legend data-label="startSection"></legend>
              <div class="choices">
                <label><span data-label="firstCamera"></span><select id="startCamera"></select></label>
                <label><span data-label="firstView"></span><select id="startTopic"></select></label>
                <label><span data-label="sortCameras"></span><select id="cameraOrder"></select></label>
              </div>
              <small data-label="startHelp"></small>
            </fieldset>
            <div class="row"><small id="layoutNote" role="status"></small><button type="button" id="returnPanel" class="primary" data-label="returnPanel"></button></div>
          </div>
          <details class="roomCard">
            <summary><span data-label="systemInfo"></span></summary>
            <div id="systemInfo"></div>
            <div class="row"><small data-label="resetHint"></small><button type="button" id="resetPrefs" data-label="resetPrefs"></button></div>
          </details>
        </section>
        <details id="previewCard" class="wide roomCard" hidden>
          <summary><span data-label="previewTitle"></span></summary>
          <div class="previewBody">
            <div class="row">
              <label><span data-label="visionSource"></span>
                <select id="previewSource">
                  <option value="both" data-label="bothVision"></option>
                  <option value="local" data-label="localVision"></option>
                  <option value="camera" data-label="nativeVision"></option>
                </select>
              </label>
            </div>
            <canvas id="previewCanvas" role="img" hidden></canvas>
            <div id="previewCaption" role="status"></div>
            <div id="previewLegend"></div>
            <div id="previewNative" class="nativeStatus" hidden></div>
            <div id="previewSpeed" class="visionStats" hidden></div>
            <div class="row">
              <button id="previewRefresh" type="button" data-label="previewRefresh"></button>
              <label><input id="previewMarks" type="checkbox" checked> <span data-label="previewMarks"></span></label>
              <label><input id="previewAuto" type="checkbox"> <span data-label="previewAuto"></span></label>
            </div>
            <small id="previewLocalNote" data-label="visionLocalHelp"></small>
            <small id="previewNativeNote"></small>
            <small id="previewBattery" hidden data-label="previewBattery"></small>
          </div>
        </details>
        <details id="visionPanel" class="wide roomCard" hidden>
          <summary><span data-label="visionInfo"></span></summary>
          <div class="row"><button id="visionReload" type="button" data-label="visionReload"></button></div>
          <div id="visionEvents" class="nativeStatus" role="status"></div>
          <small data-label="visionNativeTip"></small>
          <div id="visionMetrics" class="visionStats"></div>
          <small data-label="visionMeasure"></small>
          <h3 data-label="timingTitle"></h3>
          <div id="timingReport" aria-live="polite"></div>
          <button type="button" id="loadJump" data-label="benchJump"></button>
          <small data-label="timingNote"></small>
          <div class="row"><button id="probeStream" hidden type="button" data-label="timingProbe"></button><span id="probeResult" role="status"></span></div>
        </details>
        <div id="configHost" class="wide" role="tabpanel" hidden></div>
        <div id="calibration" hidden role="tabpanel" aria-labelledby="roomTab">
        <section class="wide"><div class="row">
        <button id="auto" class="primary"><span data-label="auto"></span></button><button id="scan"><span data-label="scan"></span></button></div>
        <p id="status" role="status"><span data-label="loading"></span></p></section>
        <details class="roomCard wide" open><summary><span data-label="optics"></span></summary>
          <div class="row"><label><span data-label="preset"></span><select id="profile"></select></label>
            <label><span data-label="height"></span><input id="height" type="number" step="0.01" min="0.1" max="30" data-placeholder="heightHelp"></label>
            <label><span data-label="tilt"></span><input id="tilt" type="number" min="0" max="90" step="0.1" data-placeholder="tiltHelp"></label>
          </div>
          <p id="cameraInfo"></p>
          <details><summary><span data-label="deriveTitle"></span></summary>
            <p><span data-label="deriveHelp"></span></p>
            <div class="row"><label><span data-label="distance"></span><input id="distance" type="number" step="any" min="0" max="100"></label>
              <button id="derive"><span data-label="derive"></span></button></div>
          </details>
          <details><summary><span data-label="advanced"></span></summary>
            <div class="row"><label><span data-label="horizontal"></span><input id="hfov" type="number" min="5" max="165" step="any"></label>
            <label><span data-label="vertical"></span><input id="vfov" type="number" min="5" max="165" step="any"></label>
            <label><span data-label="roll"></span><input id="roll" type="number" min="-45" max="45" step="0.1" value="0"></label>
            <label><span data-label="distortion"></span><input id="radial" type="number" min="-0.08" max="0.15" step="0.005" value="0"></label></div>
            <p><span data-label="lensHint"></span></p>
            <a id="sheet" target="_blank" rel="noopener noreferrer"><span data-label="sheet"></span></a>
          </details>
          <div class="row"><button id="estimate"><span data-label="estimate"></span></button><button id="checkLens"><span data-label="compare"></span></button></div>
          <p id="advice" role="status"></p>
          <details><summary><span data-label="improve"></span></summary>
            <ol>
              <li><span data-label="heightTip"></span></li>
              <li><span data-label="floorTip"></span></li>
              <li><span data-label="checkTip"></span></li>
              <li><span data-label="ptzTip"></span></li>
            </ol>
          </details>
        </details>
        <div class="roomStack">
          <details class="roomCard" open><summary><span data-label="floor"></span></summary>
            <div class="row photoActions">
              <button id="load" type="button" class="primary" aria-controls="photo"><span data-label="load"></span></button>
              <small id="photoStatus" role="status"></small>
            </div>
            <div id="empty"><span data-label="empty"></span></div>
            <canvas id="photo" hidden></canvas>
            <div class="row cornerHint"><p id="hint"></p></div>
            <div class="row" id="corners" hidden></div>
            <div class="row"><button id="undo"><span data-label="undo"></span></button><button id="reset"><span data-label="reset"></span></button><button id="revert"><span data-label="revert"></span></button></div>
            <p><span data-label="cornersHelp"></span></p>
          </details>
          <details class="roomCard" open><summary><span data-label="recognition"></span></summary>
            <div id="types"></div>
          </details>
        </div>
        <div class="roomStack">
          <details class="roomCard" open><summary><span data-label="plan"></span></summary>
            <label><span data-label="name"></span><input id="name" maxlength="34"></label>
            <label><input id="relative" type="checkbox"> <span data-label="relative"></span></label>
            <p id="unitHint"></p>
            <div class="row" id="metres"><label><span data-label="width"></span><input id="width" type="number" step="0.01" min="0.25" max="100"></label>
            <label><span data-label="depth"></span><input id="depth" type="number" step="0.01" min="0.25" max="100"></label></div>
            <canvas id="plan" width="700" height="480" data-aria-label="planLabel"></canvas>
          </details>
          <details class="roomCard" open><summary><span data-label="zonesTitle"></span></summary>
            <p><span data-label="zoneHelp"></span></p>
            <div class="row"><label><span data-label="zone"></span><input id="zone" data-placeholder="zoneExample" maxlength="34"></label>
            <label><span data-label="radius"></span><span id="unit">m</span>)<input type="number" id="radius" value="0.75" min="0.1" max="100" step="0.05"></label></div>
            <div id="zones"></div>
          </details>
            <section>
            <div class="row"><button id="save" class="primary"><span data-label="save"></span></button><button id="remove"><span data-label="clear"></span></button></div>
            </section>
        </div>
        </div>
      </main>`;
    this.el = id => root.getElementById(id);
    this.initPreview();
    root.querySelector("ha-menu-button").hass = this.ha;
    this.language ??= panelLanguage(this.ha);
    if(typeof this.el("helpDialog").showModal==="function")this.installHelp();
    this.localize();
    this.updateBrand();
    const el = this.el;
    el("linkRefresh").onclick=async()=>{
      try{this.showLinks((await this.api("list")).connections)}
      catch{el("linkRows").textContent=this.t("viewError")}
    };
    el("linkPanel").ontoggle=()=>{
      if(el("linkPanel").open)el("linkRefresh").click();
    };
    el("plannerPanel").ontoggle=async()=>{
      if(!el("plannerPanel").open){this.planner?.sync();return;}
      try{
        const {FloorPlanner}=await import("/reolink_direct_static/planner.js?v=02800");
        if(!this.isConnected || !el("plannerPanel").open)return;
        this.planner??=new FloorPlanner(this,el("plannerBody"));
        this.planner.sync();
      }catch{
        el("plannerBody").textContent=this.language==="de"?"Modul konnte nicht geladen werden.":"Module failed to load.";
      }
    };
    el("insightsPanel").ontoggle=async()=>{
      if(!el("insightsPanel").open)return;
      try{
        const {Insights}=await import("/reolink_direct_static/insights.js?v=02700");
        if(!this.isConnected || !el("insightsPanel").open)return;
        this.insights??=new Insights(this,el("insightsBody"));
        if(!this.insights.dirty)await this.insights.load();
      }catch{
        el("insightsBody").textContent=this.language==="de"?"Modul konnte nicht geladen werden.":"Module failed to load.";
      }
    };
    el("openMoment").onclick=async()=>{
      el("archivePanel").open=true;
      el("archivePanel").scrollIntoView?.({block:"start"});
      this.requestedEpoch=this.moment;
      if(this.wall)await this.openRequestedMoment();
    };
    el("archivePanel").ontoggle=async()=>{
      if(!el("archivePanel").open){
        this.wall?.close();
        this.scheduleOverview();
        return;
      }
      clearTimeout(this.tileTimer);
      try{
        const {ArchiveWall}=await import("/reolink_direct_static/archive.js?v=02700");
        if(el("archivePanel").open && this.generalOpen && this.isConnected && !this.wall){
          this.wall=new ArchiveWall(this,el("archiveBody"));
        }
        if(el("archivePanel").open && this.wall)await this.openRequestedMoment();
      }catch{
        el("archiveBody").textContent=this.language==="de"?"Modul konnte nicht geladen werden.":"Module failed to load.";
      }
    };
    el("reportBug").onclick=()=>openReport(this);
    if(el("reportBug").prepend)el("reportBug").prepend(this.icon("bug"));
    el("guideToggle").onclick=()=>{
      if(this.guideBusy || this.busy || this.settings?.saving)return;
      this.guiding=!this.guiding;
      const step=this.camera.guide;
      if(this.guiding)this.showView(VIEWS.includes(step)?step:"device");
      this.updateGuide();
    };
    el("guideBack").onclick=()=>this.advanceGuide(-1);
    el("guideNext").onclick=()=>this.advanceGuide(1);
    this.readLayout();
    el("cameraSearch").oninput=()=>this.filterOverview();
    el("cameraFilter").onchange=()=>this.filterOverview();
    el("clearFilter").onclick=()=>{
      el("cameraSearch").value="";
      el("cameraFilter").value="allCams";
      this.filterOverview();
      el("cameraSearch").focus();
    };
    el("startCamera").onchange=()=>{
      this.startCamera=el("startCamera").value;
      this.saveLayout();
    };
    el("startTopic").onchange=()=>{
      this.startTopic=el("startTopic").value;
      this.saveLayout();
    };
    el("cameraOrder").onchange=()=>{
      this.cameraOrder=el("cameraOrder").value;
      this.applyOrder();
      this.saveLayout();
    };
    el("resetPrefs").onclick=()=>{
      this.resetLayout();
      el("cameraSearch").value="";
      el("cameraFilter").value="allCams";
      this.applyOrder();
      this.saveLayout();
    };
    el("loadJump").onclick=()=>{
      el("generalTab").click();
      if(!this.generalOpen)return;
      el("loadPanel").open=true;
      el("loadPanel").scrollIntoView({block:"start"});
    };
    el("loadPanel").ontoggle=()=>{
      if(el("loadPanel").open){
        this.loadChoices();
        this.loadCommand("load_status");
      }else clearTimeout(this.loadTimer);
    };
    el("loadAll").onclick=()=>el("loadChoices").querySelectorAll("input").forEach(box=>box.checked=true);
    el("loadActive").onclick=()=>this.loadChoices(true);
    el("loadRead").onclick=()=>this.loadCommand("load_status");
    el("loadStart").onclick=()=>this.loadCommand("load_start");
    el("loadStop").onclick=()=>this.loadCommand("load_stop");
    el("generalTab").onclick=()=>{
      if(this.busy || this.guideBusy || this.settings?.saving)return;
      this.generalOpen=true;
      this.updateTabs();
    };
    el("generalTab").onkeydown=event=>this.navigate(event,el("generalTab"));
    el("returnPanel").onclick=()=>{
      this.showView(this.currentView);
      this.tabs.find(tab=>tab.tabIndex===0)?.focus();
    };
    el("byCamera").onchange=()=>this.setLayout(true);
    el("byTopic").onchange=()=>this.setLayout(false);
    el("topic").onchange=()=>{
      this.showView(el("topic").value);
      el("topic").value=this.currentView;
    };
    el("camera").onchange = () => this.choose();
    for(const view of VIEWS){
      const tab=el(view+"Tab");
      tab.onclick=()=>{
        if(!this.busy)this.showView(view);
      };
      tab.onkeydown=event=>this.navigate(event,tab);
    }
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
        return this.status(()=>this.t("enterHeight"));
      el("tilt").value=(Math.atan2(+h.value,+d.value)*180/Math.PI).toFixed(1);
      this.opticsChanged();
      this.status(()=>this.t("derivedTilt")+this.format(el("tilt").value)+"°.");
    };
    el("estimate").onclick=()=>this.action(()=>this.measure(true));
    el("checkLens").onclick=()=>this.action(()=>this.measure(false));
    el("auto").onclick = () => this.action(async () => {
      if (this.points.length && !confirm(this.t("replaceCorners"))) {
        this.status(()=>this.t("keepCorners"));
        return;
      }
      this.status(()=>this.t("analyzing"));
      const data = await this.api("auto");
      await this.usePhoto(data);
      this.selected = null;
      if (data.points.length !== 4) {
        this.status(()=>this.t("noFloor"));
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
      this.status(()=>this.t("suggestion"));
    });
    el("relative").onchange = () => {
      this.pendingFit=true;
      if (this.zones.length && !confirm(this.t("removeZones"))) {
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
      this.status(()=>this.t("imageLoaded"));
    },"photoStatus");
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
      this.spatial?.resetView();
      this.paint();
      this.status(()=>this.t("reverted"));
    };
    for (const id of ["width","depth","name","types"]) el(id).oninput = () => this.dirty();
    el("plan").onclick = e => {
      if (this.busy || !+el("width").value || !+el("depth").value) return;
      const [x,y] = this.relative(e);
      const {scale,left,top} = this.geometry();
      const a = (x*700-left)/scale, b = (y*480-top)/scale;
      const name = el("zone").value.trim(), radius = +el("radius").value;
      if (!name || !Number.isFinite(radius) || radius<0.1 || radius>100) return this.status(()=>this.t("enterZone"));
      if (!(a>=0 && a<=+el("width").value && b>=0 && b<=+el("depth").value)) return this.status(()=>this.t("outsidePlan"));
      this.zones.push({name, x:+a.toFixed(2), y:+b.toFixed(2), radius});
      el("zone").value = "";
      this.dirty();
    };
    el("save").onclick = () => this.action(async () => {
      const room = {relative:el("relative").checked, name:el("name").value.trim(), width:+el("width").value, depth:+el("depth").value,
        points:this.points, zones:this.zones, classes:[...el("types").querySelectorAll(":checked")].map(c=>+c.value)};
      if (!room.name || room.points.length!==4 || !room.classes.length || !room.width || !room.depth)
        return this.status(()=>this.t("incomplete"));
      if(el("height").value || el("tilt").value){
        room.optics=this.optics();
        if (this.pendingFit && !room.relative)
          return this.status(()=>this.t("recalculate"));
      }
      const options=this.spatial?.roomOptions() || {room_revision:this.camera.perspective?.revision};
      if(this.camera.room){
        if(!confirm(this.t("replaceRoom"))){
          this.status(()=>this.t("dirty"));
          return;
        }
        options.confirmed=true;
      }
      this.camera.perspective=await this.api("save",{room,...options});
      this.spatial?.resetView();
      this.camera.room = structuredClone(room);
      this.planLink?.sync();
      this.edited = false;
      this.paint();
      this.status(()=>this.t("saved"));
    });
    el("scan").onclick = () => this.action(async ()=>{
      this.hits = await this.api("scan");
      this.paint();
      this.status(()=>this.hits.map(h=>this.translate(h.type)+" · "+this.format(h.x)+" / "+this.format(h.y)+" "+el("unit").textContent+" "+h.zones.join(", ")).join("  |  ") || this.t("noHits"));
    });
    el("remove").onclick = () => this.action(async ()=>{
      if (!confirm(this.t("clearConfirm"))) return;
      this.camera.perspective=await this.api("clear",{confirmed:true,room_revision:this.camera.perspective?.revision});
      this.spatial?.resetView();
      this.camera.room = null;
      this.planLink?.sync();
      this.choose();
    });
    await this.action(async ()=>{
      const data = await this.api("list");
      this.version=data.version;
      this.showLinks(data.connections);
      this.defaultOrder=data.cameras.map(cam=>({...cam,guide:savedView(cam.guide)}));
      this.classes = data.classes;
      this.objectNames=data.objects;
      this.catalog = data.profiles;
      this.applyOrder();
      if(data.cameras.length){
        // Keep the room editor accessible even if the settings module fails.
        if(el("configHost").attachShadow){
          try{
            const {CameraSettings}=await import("/reolink_direct_static/settings.js?v=02500");
            this.settings=new CameraSettings(this,el("configHost"));
          }catch(error){
            console.error("Reolink Direct settings module failed",error);
            for(const view of VIEWS)el(view+"Tab").hidden=view!=="room";
            el("roomTab").title=this.t("viewError");
            const issue=document.createElement("p");
            issue.setAttribute("role","alert");
            issue.dataset.label="viewError";
            issue.textContent=this.t("viewError");
            el("roomTab").parentNode.after(issue);
          }
        }
        if(this.settings){
          try{
            const {ChannelAnalysis}=await import("/reolink_direct_static/analysis.js?v=02000");
            this.analysis=new ChannelAnalysis(this,NATIVE_AI);
            const {SpatialTools}=await import("/reolink_direct_static/spatial.js?v=02000");
            this.spatial=new SpatialTools(this);
            const {PlanLink}=await import("/reolink_direct_static/plan_editor.js?v=02000");
            this.planLink=new PlanLink(this);
          }catch(error){
            console.error("Reolink Direct analysis tools failed",error);
            const warning=document.createElement("p");
            warning.className="wide";
            warning.setAttribute("role","alert");
            warning.dataset.label="viewError";
            warning.textContent=this.t("viewError");
            el("visionPanel").before(warning);
          }
        }
        this.buildCameraTabs();
        for(const view of VIEWS){
          if(this.settings || view==="room")el("topic").add(new Option(this.t(view+"Tab"),view));
        }
        this.choose(true);
        if(!this.settings || !this.currentView)this.showView(this.settings?"device":"room");
        el("panelState").hidden=true;
        const search=globalThis.location?.search;
        if(search){
          const at=Number(new URLSearchParams(search).get("at"));
          if(Number.isSafeInteger(at) && at>0 && at<=Date.now()/1000){
            this.moment=at;
            this.generalOpen=true;
            this.updateTabs();
            el("openMoment").hidden=false;
            this.momentLabel();
            el("openMoment").scrollIntoView?.({block:"center"});
          }
        }
      }
      else{
        el("contextRow").hidden=el("tabStrip").hidden=true;
        if(this.links.length){
          el("panelState").after(el("linkPanel"));
          el("linkPanel").open=true;
        }
        this.status(()=>this.t(this.links.length?"offlineCameras":"noCamera"));
      }
    });
  }

  momentLabel(){
    if(this.moment)this.el("openMoment").textContent=(this.language==="de"?"Ereignis öffnen · ":"Open event · ")+new Date(this.moment*1000).toLocaleString(this.language);
  }

  async openRequestedMoment(){
    const stamp=this.requestedEpoch;
    if(!stamp)return;
    this.requestedEpoch=null;
    await this.wall.openAt(stamp);
  }

  format(n){return Number(n).toLocaleString(this.language,{maximumFractionDigits:2});}

  t(key){
    return PANEL_TEXT[key]?.[this.language] ?? PANEL_TEXT[key]?.en ?? key;
  }

  translate(value){
    const key=PANEL_KEYS.get(value);
    if(key) return this.t(key);
    if(this.language==="en" && typeof value==="string"){
      if(value.startsWith(PANEL_TEXT.failed.de)) return this.t("failed")+value.slice(PANEL_TEXT.failed.de.length);
      if(value.startsWith(PANEL_TEXT.zoomLabel.de)) return this.t("zoomLabel")+value.slice(PANEL_TEXT.zoomLabel.de.length);
    }
    return value;
  }

  lensTitle(title){
    if(this.language==="de")return title;
    return title.replace("Weitwinkel","Wide angle").replace("Tele","Telephoto")
      .replace("Eigene Bildwinkel","Custom field of view").replace(/(\d),(\d)/g,"$1.$2");
  }

  updateBrand(){
    const logo=this.el("wordmark");
    const file=(this.dark?"dark_":"")+"logo-"+this.language;
    if(logo.dataset.variant===file)return;
    logo.dataset.variant=file;
    logo.alt=this.t("logo");
    logo.src="/reolink_direct_static/brand/"+file+"@2x.png";
  }

  localize(){
    this.el("linkTitle").textContent=this.language==="de"?"Verbindungsstatus":"Connection status";
    this.el("linkRefresh").textContent=this.language==="de"?"Status aktualisieren":"Refresh status";
    if(this.links)this.showLinks(this.links);
    this.el("archiveTitle").textContent=this.language==="de"?"Aufnahmen & Synchronansicht":"Recordings & synchronized view";
    this.el("insightsTitle").textContent=this.language==="de"?"Kamerazustand & Automatik":"Camera health & automation";
    this.insights?.localize();
    this.el("plannerTitle").textContent=this.language==="de"?"Grundrissplaner":"Floor planner";
    this.planner?.localize();
    this.momentLabel();
    this.wall?.localize();
    this.el("bugCaption").textContent=this.language==="de"?"Fehler melden":"Report bug";
    this.refreshHelp();
    this.analysis?.localize();
    this.spatial?.localize();
    this.planLink?.localize();
    this.lang=this.language;
    if(this.loadReport)this.renderLoad(this.loadReport);
    if(this.frameImage){this.previewMode();this.drawPreview();}
    if(this.camera && this.el("visionPanel").open)this.readRecognition();
    if(this.camera){
      for(const option of this.el("topic").options)option.text=this.t(option.value+"Tab");
      this.updateTabs();
    }
    const root=this.shadowRoot;
    root.querySelectorAll("[data-label]").forEach(node=>node.textContent=this.t(node.dataset.label));
    for(const attr of ["aria-label","placeholder"]){
      root.querySelectorAll("[data-"+attr+"]").forEach(node=>node.setAttribute(attr,this.t(node.getAttribute("data-"+attr))));
    }
    if(!this.camera){
      this.renderStatus?.();
      return;
    }
    for(const opt of this.el("profile").options) opt.text=this.lensTitle(this.profiles[opt.value].title);
    for(const box of this.el("types").querySelectorAll("input"))box.nextSibling.textContent=this.translate(this.classes[box.value]);
    this.el("unitHint").textContent=this.t(this.el("relative").checked?"relativeHint":"metricHint");
    const measurement=this.lastMeasurement;
    this.describeLens();
    this.paint();
    if(measurement) this.showMeasurement(...measurement);
    this.renderStatus?.();
  }

  showLinks(entries=[]){
    this.links=entries;
    const de=this.language==="de";
    const phases=de?{setup:"Verbindungsaufbau",auth:"Anmeldung",poll:"Statusabruf",events:"Ereignisabruf"}:
      {setup:"Connection",auth:"Login",poll:"Polling",events:"Event query"};
    const states=de?{loaded:"Verbunden",setup_in_progress:"Verbindungsaufbau läuft",setup_retry:"Wartet auf Neuversuch",
      setup_error:"Einrichtung fehlgeschlagen",not_loaded:"Nicht geladen"}:
      {loaded:"Connected",setup_in_progress:"Connecting",setup_retry:"Waiting to retry",
      setup_error:"Setup failed",not_loaded:"Not loaded"};
    const date=val=>val?new Date(val).toLocaleString(this.language):"–";
    const root=this.el("linkRows");
    root.replaceChildren();
    for(const entry of entries){
      const block=document.createElement("p"), title=document.createElement("strong");
      title.textContent=entry.name;
      const [phase,reason]=(entry.failure||"").split("_");
      const status=phase?phases[phase]+" · "+(reason==="timeout"?(de?"Zeitüberschreitung":"Timeout"):(de?"Fehler":"Error")):
        entry.sleeping?(de?"Schlafmodus":"Sleeping"):states[entry.state] || (de?"Nicht verfügbar":"Unavailable");
      block.append(title," · "+status,document.createElement("br"),
        (de?"Letzter Kontakt: ":"Last contact: ")+date(entry.last_ok));
      if(phase==="auth")block.append(document.createElement("br"),
        de?"Lokale Anmeldedaten in Home Assistant prüfen.":"Check the local camera credentials in Home Assistant.");
      else if(phase){
        const next=entry.retry?date(entry.retry):entry.state==="setup_retry"?
          (de?"Home Assistant plant den Neuversuch":"Home Assistant schedules the retry"):
          (de?"Noch kein Zeitpunkt bekannt":"Time not yet known");
        block.append(document.createElement("br"),(de?"Nächster Versuch: ":"Next attempt: ")+next);
      }
      root.append(block);
    }
  }

  api(action, extra={}) {
    return this.ha.callWS({type:"reolink_direct/room", action, ...(this.camera?{key:this.camera.key}:{}), ...extra});
  }

  async action(fn, feedback="status") {
    if(this.busy) return;
    this.actionFeedback=feedback;
    this.busy=true;
    const fields = this.shadowRoot.querySelectorAll("button:enabled,input:enabled,select:enabled");
    fields.forEach(f=>f.disabled=true);
    this.status(()=>this.t("wait"));
    try {await fn();} catch(err){
      const code=err?.message;
      this.status(()=>this.spatial?.t(code) || code || this.t("unreachable"));
    }
    finally {this.actionFeedback=null;this.busy=false;fields.forEach(f=>f.disabled=false);this.paint();}
  }

  status(render, feedback=this.actionFeedback || "status"){
    this.renderStatus=()=>this.status(render,feedback);
    const target=this.el(this.camera?feedback:"panelState");
    if(this.statusNode && this.statusNode!==target)this.statusNode.textContent="";
    this.statusNode=target;
    target.textContent=this.translate(render());
  }
  dirty(){
    if(this.lastMeasurement) this.describeLens();
    this.edited=true;this.hits=[];this.status(()=>this.t("dirty"));
    this.paint();
  }
  relative(event){
    const box=event.target.getBoundingClientRect();
    return [(event.clientX-box.left)/box.width,(event.clientY-box.top)/box.height];
  }

  resetLayout(){
    this.cameraTabs=false;
    this.startCamera="";
    this.startTopic="";
    this.cameraOrder="asLoaded";
    this.favorites=new Set();
  }

  readLayout(){
    this.resetLayout();
    const id=this.ha.user?.id;
    this.layoutKey=id?"reolink_direct.tabs."+id:null;
    if(!this.layoutKey)return;
    try{
      const raw=localStorage.getItem(this.layoutKey);
      // Version 0.10 saved a plain string instead of a preferences object.
      if(raw==="cameras" || raw==="topics"){
        this.cameraTabs=raw==="cameras";
        return;
      }
      const saved=JSON.parse(raw);
      this.cameraTabs=saved?.cameraTabs===true;
      if(Array.isArray(saved?.favorites)){
        this.favorites=new Set(saved.favorites.filter(key=>typeof key==="string"));
      }
      if(typeof saved?.startCamera==="string")this.startCamera=saved.startCamera;
      const startTopic=savedView(saved?.startTopic);
      if(VIEWS.includes(startTopic))this.startTopic=startTopic;
      if(["byName","byModel"].includes(saved?.cameraOrder))this.cameraOrder=saved.cameraOrder;
    }catch(error){
      if(!(error instanceof SyntaxError))this.layoutKey=null;
    }
  }

  saveLayout(){
    if(this.layoutKey){
      try{
        const {cameraTabs,startCamera,startTopic,cameraOrder}=this;
        localStorage.setItem(this.layoutKey,JSON.stringify({cameraTabs,startCamera,startTopic,cameraOrder,favorites:[...this.favorites]}));
      }catch{
        this.layoutKey=null;
      }
    }
    this.updateTabs();
  }

  setLayout(cameras){
    this.cameraTabs=cameras;
    this.saveLayout();
  }

  channelName(cam){
    return (this.favorites.has(cam.key)?"★ ":"")+cam.name;
  }

  applyOrder(){
    const list=this.el("camera");
    const previous=this.camera?.key;
    this.cameras=[...this.defaultOrder];
    if(this.cameraOrder!=="asLoaded"){
      const collator=new Intl.Collator(this.language,{numeric:true,sensitivity:"base"});
      this.cameras.sort((a,b)=>{
        const model=this.cameraOrder==="byModel"?collator.compare(a.camera.model||"",b.camera.model||""):0;
        return model || collator.compare(a.name,b.name);
      });
    }
    // Stable sort preserves the selected order inside each group.
    this.cameras.sort((a,b)=>Number(this.favorites.has(b.key))-Number(this.favorites.has(a.key)));
    list.replaceChildren();
    for(const cam of this.cameras)list.add(new Option(this.channelName(cam),cam.key));
    if(!this.cameras.some(c=>c.key===this.startCamera))this.startCamera="";
    list.value=previous || this.startCamera || this.cameras[0]?.key || "";
    if(this.cameraButtons){
      for(const tab of this.cameraButtons)tab.remove();
      this.buildCameraTabs();
    }
  }

  filterOverview(){
    const query=this.el("cameraSearch").value.trim().toLocaleLowerCase(this.language);
    const filter=this.el("cameraFilter").value;
    let visible=0;
    for(const [index,cam] of this.cameras.entries()){
      const match=(!query || [cam.name,cam.camera.model,cam.room?.name].some(
        text=>text?.toLocaleLowerCase(this.language).includes(query)
      )) && (filter!=="markedCams" || this.favorites.has(cam.key))
        && (filter!=="guideMissing" || cam.guide!=="done")
        && (filter!=="mapMissing" || !cam.room);
      this.overviewRows[index].hidden=!match;
      if(match)visible++;
    }
    this.el("emptyOverview").hidden=visible>0;
    this.scheduleOverview();
    this.el("clearFilter").hidden=!this.el("cameraSearch").value && (!filter || filter==="allCams");
  }

  toggleFavorite(key){
    if(this.favorites.has(key))this.favorites.delete(key);
    else this.favorites.add(key);
    this.applyOrder();
    this.saveLayout();
    const index=this.cameras.findIndex(cam=>cam.key===key);
    const row=this.overviewRows[index];
    if(row.hidden)this.el("cameraFilter").focus();
    else row.querySelector(".favorite").focus();
  }

  renderGeneral(){
    const el=this.el;
    const select=(id,options,value)=>{
      const input=el(id);
      input.replaceChildren();
      for(const [key,text] of options)input.add(new Option(text,key));
      input.value=value;
    };
    select("startCamera",[["",this.t("firstAvailable")],...this.cameras.map(cam=>[cam.key,this.channelName(cam)])],this.startCamera);
    const topics=this.settings?VIEWS:["room"];
    select("startTopic",[["",this.t("resumeStep")],...topics.map(view=>[view,this.t(view+"Tab")])],this.startTopic);
    select("cameraOrder",["asLoaded","byName","byModel"].map(key=>[key,this.t(key)]),this.cameraOrder);
    const count=this.cameras.length;
    const done=this.cameras.filter(cam=>cam.guide==="done").length;
    const mapped=this.cameras.filter(cam=>cam.room).length;
    const stats=el("overviewStats");
    stats.replaceChildren();
    for(const [title,value] of [["loadedCount",count],["setupProgress",done],["savedCalibration",mapped]]){
      const metric=document.createElement("span");
      const number=document.createElement("strong");
      number.textContent=this.format(value);
      metric.append(number,this.t(title));
      stats.append(metric);
    }
    this.renderOverview();
    el("systemInfo").textContent=[
      "Reolink Direct "+(this.version || "–"),
      "Home Assistant "+(this.ha.config?.version || "–"),
      this.language==="de"?"Deutsch":"English"
    ].join(" · ");
  }

  openLive(cam,notice){
    const entity=cam.live_entity;
    if(!entity || this.ha.states?.[entity]?.state==="unavailable"){
      notice.textContent=this.t("liveUnavailable");
      return;
    }
    if(cam.masked && !window.confirm(this.language==="de"?"Originalstream ohne lokale Bildmasken öffnen?":"Open the original stream without local masks?"))return;
    notice.textContent="";
    this.dispatchEvent(new CustomEvent("hass-more-info",{
      bubbles:true,composed:true,detail:{entityId:entity}
    }));
  }

  overviewTile(cam){
    const button=document.createElement("button");
    button.type="button";
    button.className="snapshot";
    const canvas=document.createElement("canvas");
    canvas.hidden=true;
    canvas.setAttribute("aria-hidden","true");
    const play=document.createElement("span");
    play.className="play";
    play.setAttribute("aria-hidden","true");
    const caption=document.createElement("span");
    caption.className="captureTime";
    const legend=document.createElement("span");
    legend.className="objects";
    legend.textContent=this.t("previewLoading");
    const notice=document.createElement("small");
    notice.setAttribute("role","status");
    button.setAttribute("aria-label",this.t("openLive")+" · "+cam.name);
    button.title=this.t("openLive");
    button.onclick=()=>this.openLive(cam,notice);
    button.append(canvas,play,caption,legend);
    const tile=document.createElement("div");
    tile.className="cameraFrame";
    tile.battery=cam.battery_scan;
    tile.append(button,notice);
    tile.refresh=async()=>{
      try{
        const data=await this.api("annotated",{key:cam.key,source:"both",thumbnail:true});
        const received=new Date();
        const image=new Image();
        image.src="data:image/jpeg;base64,"+data.picture;
        await image.decode();
        if(!tile.isConnected || !this.generalOpen || document.hidden || !tile.closest("details")?.open)return;
        canvas.width=image.naturalWidth;
        canvas.height=image.naturalHeight;
        const ctx=canvas.getContext("2d");
        ctx.drawImage(image,0,0);
        const summary=this.paintDetections(canvas,data.boxes,data.native,"both",true);
        const status=Array.isArray(data.boxes)?"previewNone":"previewNoAI";
        legend.textContent=summary || this.t(status);
        caption.textContent=received.toLocaleTimeString(this.language)+(this.language==="de"?" · Live unmaskiert":" · Live unmasked");
        button.setAttribute("aria-label",[this.t("openLive"),cam.name,caption.textContent,legend.textContent].join(" · "));
        canvas.hidden=false;
      }catch{
        canvas.hidden=true;
        caption.textContent="";
        legend.textContent=this.t("previewFailed");
        button.setAttribute("aria-label",this.t("openLive")+" · "+cam.name+" · "+legend.textContent);
      }
    };
    return tile;
  }

  scheduleOverview(){
    clearTimeout(this.tileTimer);
    if(this.el("archivePanel")?.open)return;
    const overview=this.el("cameraOverview");
    if(!this.isConnected || document.hidden || !this.generalOpen || !overview.closest("details")?.open)return;
    if(["running","stopping"].includes(this.loadReport?.state)){
      this.tileTimer=setTimeout(()=>this.scheduleOverview(),5000);
      return;
    }
    const now=Date.now();
    const visible=this.overviewRows.filter(row=>!row.hidden)
      .map(row=>row.tile);
    if(!visible.length || this.tilePending)return;
    const tile=visible.find(item=>!item.nextFrame || item.nextFrame<=now);
    if(!tile){
      const next=Math.min(...visible.map(item=>item.nextFrame));
      this.tileTimer=setTimeout(()=>this.scheduleOverview(),Math.max(100,next-now));
      return;
    }
    this.tilePending=true;
    tile.refresh().finally(()=>{
      tile.nextFrame=Date.now()+(tile.battery?120000:30000);
      this.tilePending=false;
      this.scheduleOverview();
    });
  }

  renderOverview(){
    const el=this.el;
    const count=this.cameras.length;
    const filter=el("cameraFilter");
    const previous=filter.value || "allCams";
    filter.replaceChildren();
    for(const key of ["allCams","markedCams","guideMissing","mapMissing"]){
      filter.add(new Option(this.t(key),key));
    }
    filter.value=previous;
    el("filterBar").hidden=el("favoriteHint").hidden=count<2;
    const overview=el("cameraOverview");
    const previousTiles=new Map((this.overviewRows || []).map(row=>[row.cameraKey,row.tile]));
    this.overviewRows=[];
    overview.replaceChildren();
    for(const [i,cam] of this.cameras.entries()){
      const line=document.createElement("div");
      line.className="camLine";
      const selected=cam.key===this.camera.key;
      line.setAttribute("aria-current",String(selected));
      const cell=(label,value)=>{
        const item=document.createElement("div");
        const caption=document.createElement("small");
        caption.textContent=label;
        item.append(caption,value);
        line.append(item);
        return item;
      };
      const title=document.createElement("strong");
      title.textContent=cam.name;
      const identity=cell(cam.camera.model || this.t("noModel"),title);
      if(count>1){
        const favorite=document.createElement("button");
        const marked=this.favorites.has(cam.key);
        favorite.type="button";
        favorite.className="favorite";
        favorite.textContent=marked?"★":"☆";
        favorite.title=this.t(marked?"unpinCam":"pinCam");
        favorite.setAttribute("aria-label",favorite.title+" · "+cam.name);
        favorite.setAttribute("aria-pressed",String(marked));
        favorite.onclick=()=>this.toggleFavorite(cam.key);
        const heading=document.createElement("div");
        heading.className="camTitle";
        heading.append(favorite,identity);
        line.replaceChildren(heading);
      }
      const step=VIEWS.indexOf(cam.guide);
      const progress=step>=0?(step+1)+"/"+VIEWS.length+" · "+this.t(cam.guide+"Tab"):this.t(cam.guide==="done"?"finishState":"startGuide");
      cell(this.t("setupState"),progress);
      const zones=cam.room?.zones?.length || 0;
      cell(this.t("roomState"),cam.room?[cam.room.name,this.t("savedZones")+": "+zones].filter(Boolean).join(" · "):this.t("notMapped"));
      const button=document.createElement("button");
      button.type="button";
      button.textContent=this.t(selected?"currentCamera":"openChannel");
      button.setAttribute("aria-label",button.textContent+" · "+cam.name);
      button.onclick=()=>{
        this.cameraButtons[i].onclick();
        if(this.el("general").hidden)this.tabs.find(tab=>tab.tabIndex===0)?.focus();
      };
      line.cameraKey=cam.key;
      const previous=previousTiles.get(cam.key);
      const tile=previous?.lang===this.language?previous:this.overviewTile(cam);
      line.tile=tile;
      tile.lang=this.language;
      line.append(tile,button);
      overview.append(line);
      this.overviewRows.push(line);
    }
    this.filterOverview();
  }

  buildCameraTabs(){
    this.cameraButtons=this.cameras.map((camera,index)=>{
      const tab=document.createElement("button");
      tab.type="button";
      tab.id="channelTab"+index;
      tab.textContent=this.channelName(camera);
      tab.setAttribute("role","tab");
      tab.onclick=()=>{
        if(this.guideBusy || this.busy || this.settings?.saving)return;
        if(camera.key!==this.camera.key){
          this.el("camera").value=camera.key;
          this.choose();
          if(this.camera.key!==camera.key)return;
        }
        this.showView(this.currentView);
      };
      tab.onkeydown=event=>this.navigate(event,tab);
      this.el("navigation").append(tab);
      return tab;
    });
  }

  updateTabs(){
    const el=this.el;
    const cameras=!!this.cameraTabs;
    const general=!!this.generalOpen;
    el("general").hidden=!general;
    this.planner?.sync();
    if(!general && el("archivePanel")?.open){
      el("archivePanel").open=false;
      this.wall?.stop();
    }
    if(!general){clearTimeout(this.loadTimer);clearTimeout(this.tileTimer);}
    else if(el("loadPanel").open && !this.loadRequest)this.loadCommand("load_status");
    const showVision=!general && this.currentView==="detection" && !!this.camera;
    this.analysis?.sync();
    this.spatial?.sync();
    el("visionPanel").hidden=!showVision;
    if(!showVision && el("visionPanel").open){
      el("visionPanel").open=false;
      this.clearRecognition();
    }
    const showPreview=!general && this.currentView==="device" && !!this.camera;
    el("previewCard").hidden=!showPreview;
    if(!showPreview && (this.frameRequest || this.frameImage || el("previewCard").open))this.clearPreview();
    if(el("topicHelpButton")?.replaceWith){
      const tip=this.helpButton(general?"generalTab":(this.currentView || "device")+"Tab");
      tip.dataset.caption=this.language==="de"?"Hilfe":"Help";
      tip.id="topicHelpButton";
      el("topicHelpButton").replaceWith(tip);
    }
    if(general)this.renderGeneral();
    el("contextRow").hidden=general;
    el("cameraChoice").hidden=cameras;
    el("topicChoice").hidden=!cameras;
    el("byCamera").checked=cameras;
    el("byTopic").checked=!cameras;
    el("layoutNote").textContent=this.t(this.layoutKey?"profileHint":"sessionHint");
    const nav=el("navigation");
    nav.setAttribute("aria-label",this.t(cameras?"camNav":"topicNav"));
    nav.dataset.mode=cameras?"cameras":"topics";
    const view=this.currentView;
    el("topic").value=view;
    const rooms=view==="room";
    el("calibration").hidden=general || !rooms;
    this.planLink?.sync();
    el("configHost").hidden=general || rooms;
    if(general || rooms || view!=="audio"){
      this.settings?.stopMicrophone?.();
      this.settings?.stopLevel?.();
    }
    else this.settings?.resumeLevel?.();
    const host=el(rooms?"calibration":"configHost");
    this.tabs=[el("generalTab")];
    const select=(tab,active)=>{
      tab.setAttribute("aria-selected",String(active));
      tab.tabIndex=active?0:-1;
      if(active){
        if(!general)host.setAttribute("aria-labelledby",tab.id);
        if(nav.scrollWidth>nav.clientWidth)tab.scrollIntoView({block:"nearest",inline:"nearest"});
      }
    };
    select(el("generalTab"),general);
    for(const name of VIEWS){
      const tab=el(name+"Tab");
      tab.hidden=cameras || (!this.settings && name!=="room");
      if(!tab.hidden)this.tabs.push(tab);
      select(tab,!general && !cameras && name===view);
    }
    this.cameraButtons?.forEach((tab,i)=>{
      tab.hidden=!cameras;
      tab.setAttribute("aria-controls",host.id);
      if(cameras)this.tabs.push(tab);
      select(tab,!general && cameras && this.cameras[i].key===this.camera.key);
    });
    this.updateGuide();
  }

  navigate(event,current){
    if(this.settings?.saving || this.busy || this.guideBusy)return;
    const tabs=this.tabs;
    const index=tabs.indexOf(current);
    const targets={Home:0,End:tabs.length-1,ArrowRight:(index+1)%tabs.length,
      ArrowLeft:(index+tabs.length-1)%tabs.length};
    if(!Object.hasOwn(targets,event.key))return;
    event.preventDefault();
    const tab=tabs[targets[event.key]];
    tab.onclick();
    if(tab.tabIndex===0)tab.focus();
  }

  updateGuide(){
    const el=this.el;
    const cam=this.camera;
    if(!cam || !this.settings || !this.currentView)return;
    el("previewBattery").hidden=this.settings.data?.battery!==true;
    const open=this.guiding && !this.generalOpen;
    el("guide").hidden=!open;
    const guideLabel=this.t(open?"pauseGuide":cam.guide==="done"?"restartGuide":"startGuide");
    el("guideToggle").textContent=guideLabel;
    el("guideToggle").title=guideLabel;
    el("guideToggle").setAttribute("aria-label",guideLabel);
    el("guideToggle").dataset.compact=open?guideLabel:(this.language==="de"?"Assistent":"Wizard");
    el("guideToggle").setAttribute("aria-expanded",String(open));
    if(!open)return;
    const i=VIEWS.indexOf(this.currentView);
    const data=this.settings.data;
    const has=key=>data?.controls?.some(item=>item.key===key);
    const tips={
      device:data?.battery===true?"guideBattery":"guideDevice",
      detection:has("ai_people") || has("ai_person")?"guideAI":"guideLocal",
      audio:data?.rtsp?"guideSound":"guideSource",
      room:cam.room?"guideMapped":"guideRoom"
    };
    el("guideTitle").textContent=[cam.camera.model,(i+1)+" / "+VIEWS.length,this.t(this.currentView+"Tab")].filter(Boolean).join(" · ");
    el("guideProgress").value=i+1;
    const showVideo=this.currentView==="device" && data?.controls?.some(item=>/^(main|sub)_/.test(item.key));
    el("guideHint").textContent=this.t(tips[this.currentView])+(showVideo?" "+this.t("guideVideo"):"");
    el("guideBack").disabled=i===0 || this.guideBusy;
    el("guideNext").textContent=this.t(i===VIEWS.length-1?"finishGuide":"nextGuide");
    el("guideNext").disabled=!!this.guideBusy;
    el("guideToggle").disabled=!!this.guideBusy;
  }

  async advanceGuide(delta){
    if(this.guideBusy || this.busy || this.settings.saving || !this.guiding)return;
    const i=VIEWS.indexOf(this.currentView);
    const step=VIEWS[i+delta] || "done";
    if(delta<0 && i===0)return;
    if(step==="done" && (this.settings.dirty || this.edited || this.analysis?.dirty || this.spatial?.dirty || this.planLink?.dirty)){
      this.el("guideFeedback").textContent=this.t("guidePending");
      return;
    }
    const cam=this.camera;
    this.guideBusy=true;
    this.updateGuide();
    try{
      await this.api("guide",{step});
      cam.guide=step;
      this.guiding=step!=="done";
      if(this.guiding)this.showView(step);
      else {
        this.status(()=>this.t("guideDone"));
        this.el("guideToggle").focus();
      }
    }catch{
      this.el("guideFeedback").textContent=this.t("guideError");
    }finally{
      this.guideBusy=false;
      this.updateGuide();
    }
  }

  showView(view){
    if(this.settings?.saving || !VIEWS.includes(view))return;
    if(this.guideBusy && view!==this.camera.guide)return;
    const changed=this.currentView!==view;
    this.generalOpen=false;
    this.currentView=view;
    this.el("guideFeedback").textContent="";
    this.updateTabs();
    if(view==="room"){
      if(this.points)this.paint();
    }else if(changed)this.settings?.show(view);
  }

  choose(starting=false){
    const el=this.el;
    if(this.camera && this.camera.key!==el("camera").value){
      if(this.guideBusy || this.busy || this.settings?.saving || this.analysis?.saving || this.spatial?.saving || this.planLink?.saving ||
         ((this.edited || this.settings?.dirty || this.analysis?.dirty || this.spatial?.dirty || this.planLink?.dirty) && !confirm(this.t("discardConfirm")))){
        el("camera").value=this.camera.key;
        return;
      }
    }
    const previousKey=this.camera?.key;
    if(previousKey!==el("camera").value){
      this.clearPreview();
      this.clearRecognition();
      el("previewSource").value="both";
      this.previewMode();
    }
    this.camera=this.cameras.find(c=>c.key===el("camera").value);
    this.planLink?.sync();
    if(this.camera && previousKey!==this.camera.key && el("visionPanel").open)this.readRecognition();
    if(this.settings && this.settings.key!==this.camera.key){
      this.settings.key=this.camera.key;
      this.settings.load();
    }
    if(this.settings && previousKey!==this.camera.key){
      el("guideToggle").hidden=false;
      if(el("guideToggle").parentElement?.classList.contains("helpPair"))el("guideToggle").parentElement.hidden=false;
      this.guiding=VIEWS.includes(this.camera.guide);
    }
    const room=structuredClone(this.camera.room);
    this.profiles=this.catalog;
    this.aspect=room?.optics?.aspect ?? 16/9;
    this.profileEdited=false;
    this.pendingFit=false;
    this.frameSize="";
    el("distance").value="";
    el("profile").replaceChildren();
    for(const [key,p] of Object.entries(this.profiles)) el("profile").add(new Option(this.lensTitle(p.title),key));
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
      label.append(box,document.createTextNode(this.translate(title)));
      if(this.el("helpDialog").showModal){
        const pair=document.createElement("div");
        pair.className="helpPair";
        pair.append(label,this.helpButton("recognition",this.translate(title)));
        el("types").append(pair);
      }else el("types").append(label);
    }
    this.status(()=>room?this.t("restored"):this.t("fresh"));
    this.paint();
    if(starting && this.settings && this.startTopic){
      this.guiding=false;
      this.showView(this.startTopic);
    }else if(this.guiding && previousKey!==this.camera.key && !this.currentView){
      this.showView(this.camera.guide);
    }else if(this.currentView)this.updateTabs();
  }

  async usePhoto(data){
      const frame = new Image();
      frame.src = "data:image/jpeg;base64," + data.picture;
      await frame.decode();
      this.photo = frame;
      this.spatial?.photo(data);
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
    this.lastMeasurement=null;
    if(size) this.frameSize=size;
    const el=this.el, cam=this.camera.camera;
    el("cameraInfo").textContent=[cam.model,cam.hardware,this.translate(cam.zoom),this.frameSize,
      el("hfov").value && el("vfov").value ? el("hfov").value+"° × "+el("vfov").value+"°" : this.t("supplyFov")
    ].filter(Boolean).join(" · ");
    const id=el("profile").value;
    const tips=[this.t("optional")];
    if(id==="manual")tips.push(this.t("noProfile"));
    if(id==="argus4")tips.push(this.t("approx"));
    if(["811w","811t","e1w","e1t"].includes(id))tips.push(this.t("zoom"));
    if(["830","e1w","e1t"].includes(id))tips.push(this.t("ptz"));
    if(this.camera.room?.optics && this.photo && Math.abs(this.photo.width/this.photo.height-this.camera.room.optics.aspect)>.02)
      tips.push(this.t("aspect"));
    if(this.camera.room?.optics && cam.zoom && this.camera.room.optics.profile!==cam.preset)
      tips.push(this.t("zoomChanged"));
    if(this.camera.room?.optics && this.photo && this.camera.room.optics.profile!=="manual" && cam.preset!=="manual" && this.camera.room.optics.profile!==cam.preset)
      tips.push(this.t("modelChanged"));
    el("advice").textContent=tips.join(" ");
  }

  opticsChanged(){
    this.pendingFit=true;
    this.describeLens();
    this.dirty();
    this.status(()=>this.t("changed"));
  }

  optics(){
    const settings={profile:this.el("profile").value,aspect:this.aspect};
    for(const key of ["height","tilt","hfov","vfov","roll","radial"]){
      const f=this.el(key);
      if(f.value==="" || !Number.isFinite(+f.value) || +f.value<+f.min || +f.value>+f.max)throw Error(this.t("invalidOptics"));
      settings[key]=+f.value;
    }
    return settings;
  }

  async measure(apply){
    const el=this.el;
    if(this.points.length!==4)throw Error(this.t("needCorners"));
    const optics=this.optics();
    const result=await this.api("optical",{points:this.points,optics});
    if(result.width<.25 || result.depth<.25)
      throw Error(this.t("tooSmall"));
    if(apply){
      if(this.zones.length && !confirm(this.t("replaceZones"))){
        this.status(()=>this.t("keepZones"));
        return;
      }
      this.zones=[];
      this.points=result.points;
      el("relative").checked=false;
      this.setUnits();
      el("width").value=result.width;
      el("depth").value=result.depth;
      this.dirty();
    } else if(el("relative").checked || !(+el("width").value>0 && +el("depth").value>0)){
      throw Error(this.t("needMetres"));
    }
    this.pendingFit=false;
    this.showMeasurement(result,apply);
    this.status(()=>this.t(apply?"measured":"comparison"));
  }

  showMeasurement(result,apply){
    const el=this.el, fmt=n=>this.format(n);
    const tips=result.hints.map(h=>this.translate(h));
    this.lastMeasurement=[result,apply];
    if(!apply){
      const dw=result.edges[0]-Number(el("width").value), dd=result.edges[1]-Number(el("depth").value);
      tips.unshift(this.t("difference")+fmt(dw)+this.t("depthPart")+fmt(dd)+" m.");
      if(Math.max(Math.abs(dw/+el("width").value), Math.abs(dd/+el("depth").value))>.10)
        tips.push(this.t("deviation"));
    }
    el("advice").textContent=[
      this.t("lengths")+result.edges.map(fmt).join(" / ")+" m.",
      this.t("mismatch")+fmt(result.mismatch)+this.t("mismatchEnd"),
      result.tilt_effect==null?this.t("horizon"):this.t("tiltEffect")+fmt(result.tilt_effect)+" m.",
      ...tips
    ].join(" ");
  }

  setUnits(){
    const el = this.el, relative = el("relative").checked;
    el("metres").hidden = relative;
    el("metres").style.display = relative ? "none" : "flex";
    el("unit").textContent = relative ? "%" : "m";
    el("unitHint").textContent = relative ? this.t("relativeHint") : this.t("metricHint");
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
    if(!this.camera){
      this.shadowRoot.querySelectorAll("button,input,select").forEach(f=>{
        f.disabled=this.busy || !el("linkPanel").contains(f);
      });
      return;
    }
    el("revert").disabled=this.busy || !this.edited;
    el("estimate").disabled=el("checkLens").disabled=this.busy || this.points.length!==4;
    el("scan").disabled=this.busy || !this.camera.room || this.edited;
    el("remove").disabled=this.busy || !this.camera.room;
    el("undo").disabled=el("reset").disabled=this.busy || !this.points.length;
    const canvas=el("photo");
    canvas.hidden=!this.photo;el("empty").hidden=!!this.photo;
    el("hint").textContent=this.points.length===4?this.t("complete"):(this.t("next")+[this.t("topLeft"),this.t("topRight"),this.t("bottomRight"),this.t("bottomLeft")][this.points.length]);
    el("corners").replaceChildren();
    if (this.photo && this.points.length===4) {
      el("hint").textContent=this.selected==null?this.t("moveHint"):this.t("moveCorner")+(this.selected+1)+this.t("moveEnd");
      for (let i=0;i<4;i++){
        const key=document.createElement("button");
        key.textContent=this.t("corner")+(i+1);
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
      del.textContent=this.t("deleteZone");del.onclick=()=>{this.zones.splice(i,1);this.dirty();};
      row.append(document.createTextNode(zone.name+" · "+this.format(zone.radius)+" "+el("unit").textContent),del);el("zones").append(row);
      if(this.el("helpDialog").showModal)row.append(this.helpButton("zoneDelete"));
    });
    const ctx=el("plan").getContext("2d");
    ctx.fillStyle="#eff5f8";ctx.fillRect(0,0,700,480);
    ctx.font="23px sans-serif";ctx.textAlign="center";ctx.fillStyle="#31516a";
    const {scale,left,top}=this.geometry();
    if(!(left>=0 && top>=0 && scale>0 && isFinite(scale))){ctx.fillText(this.t("needSize"),350,240);return;}
    ctx.strokeStyle="#45657d";ctx.lineWidth=4;ctx.strokeRect(left,top,700-2*left,480-2*top);
    for(const z of this.zones){
      const x=left+scale*z.x,y=top+scale*z.y;
      ctx.beginPath();ctx.arc(x,y,scale*z.radius,0,Math.PI*2);ctx.fillStyle="#008da622";ctx.fill();ctx.strokeStyle="#26869b";ctx.stroke();
      ctx.fillStyle="#193853";ctx.fillText(z.name,x,y-9);
    }
    for(const h of this.hits){
      const x=left+scale*h.x,y=top+scale*h.y;
      ctx.fillStyle=h.type==="Person"?"#0068c4":"#008473";ctx.beginPath();ctx.arc(x,y,12,0,Math.PI*2);ctx.fill();ctx.fillText(this.translate(h.type),x,y+34);
    }
  }
}
// Only explicitly selected fields enter the public draft.
function reportDetails(panel){
  const cam=panel.camera;
  const details=[
    ["Reolink Direct",panel.version],
    ["Home Assistant",panel.ha?.config?.version],
    ["Panel",panel.currentView],
    ["Language",panel.language],
    ["Browser",navigator.userAgent.match(/(?:Firefox|Edg|Chrome|Version)\/\d+/)?.[0]],
    ["Viewport",window.innerWidth+" × "+window.innerHeight]
  ];
  if(cam){
    const controls=panel.settings?.key===cam.key?panel.settings?.data?.controls:[];
    const firmware=controls?.find(item=>item.key==="firmware")?.value;
    details.push(["Model",cam.camera?.model],["Hardware",cam.camera?.hardware],["Firmware",firmware],
      ["Power",cam.battery_scan?"Battery camera":"Wired camera"],
      ["Live entity configured",Boolean(cam.live_entity)],
      ["Scan interval (s)",cam.effective_interval],["Room calibrated",Boolean(cam.room)],
      ["Perspective",cam.perspective?.state],["Virtual line enabled",!!cam.crossing?.line?.enabled]);
    const stats=cam.diagnostics;
    if(stats){
      for(const field of ["requests","retries","failures"])details.push(["Snapshots · "+field,stats[field]]);
      for(const field of ["image","analysis","total"])details.push([field+" (ms, mean)",stats[field]?.mean]);
    }
  }
  return details.filter(([,v])=>["string","boolean","number"].includes(typeof v)&&v!=="");
}

function openReport(panel){
  const de=panel.language==="de",t=(a,b)=>de?a:b;
  const dialog=panel.el("bugDialog");
  const field=k=>dialog.querySelector("[data-bug="+k+"]");
  const heading=t("Fehler melden","Report bug");
  dialog.innerHTML=`
    <form>
      <div class="row"><h2 id="bugHeading"></h2><button type="button" data-bug="close">×</button></div>
      <p>${t("Deine Meldung wird auf GitHub öffentlich mit deinem Profilnamen angezeigt. Du kannst den Entwurf dort vor der Veröffentlichung bearbeiten.","Your issue will be public on GitHub under your profile name. You can edit the draft there before publishing.")}</p>
      <label>${t("Überschrift","Title")}<input data-bug="title" maxlength="160" required autofocus></label>
      <label>${t("Beschreibung","Description")}<textarea data-bug="description" rows="5" required placeholder="${t("Was hast du gemacht? Was hast du erwartet und was ist passiert?","What did you do? What did you expect and what happened?")}"></textarea></label>
      <details><summary>${t("Technische Angaben auswählen","Choose diagnostic details")}</summary>
        <div data-bug="options"></div>
      </details>
      <label>${t("Screenshot hinzufügen (optional, PNG, JPEG oder WebP bis 10 MB)","Add screenshot (optional, PNG, JPEG or WebP up to 10 MB)")}
        <input type="file" data-bug="file" accept="image/png,image/jpeg,image/webp"></label>
      <p>${t("Prüfe Text und Bild auf Gesichter, Adressen und Zugangsdaten. Das Bild wird lokal als PNG ohne Originaldateinamen und Metadaten vorbereitet.","Check text and image for faces, addresses and credentials. The image is converted locally to PNG without the original name or metadata.")}</p>
      <h3>${t("Vorschau für GitHub","GitHub preview")}</h3>
      <section>
        <strong data-bug="subject"></strong>
        <pre data-bug="body"></pre>
        <div data-bug="attachment" hidden>
          <img data-bug="image" alt="${t("Gewählter Screenshot","Selected screenshot")}">
          <div class="row"><a data-bug="download" download="screenshot.png">${t("PNG speichern","Save PNG")}</a>
            <button type="button" data-bug="remove">${t("Bild entfernen","Remove image")}</button></div>
          <p>${t("Hänge screenshot.png im GitHub-Editor über die Büroklammer an. GitHub speichert das Bild bereits beim Anhängen.","Attach screenshot.png with the paperclip in GitHub. GitHub uploads the image as soon as you attach it.")}</p>
        </div>
      </section>
      <p data-bug="notice" role="status"></p>
      <p>${t("„GitHub öffnen“ übergibt den sichtbaren Titel und Bericht per URL. Die Adresse kann im Browserverlauf stehen. Für lange Texte den Bericht kopieren und auf GitHub einfügen.","Open GitHub passes the visible title and report via URL. This URL may appear in browser history. For long reports, copy and paste the text on GitHub.")}</p>
      <div class="row"><button type="button" data-bug="copy">${t("Bericht kopieren","Copy report")}</button>
      <button class="primary" data-bug="open" type="submit">${t("GitHub öffnen","Open GitHub")}</button></div>
    </form>`;
  field("close").setAttribute("aria-label",t("Schließen","Close"));
  field("close").onclick=()=>dialog.close();
  dialog.onclose=()=>{
    if(dialog.open)return;
    URL.revokeObjectURL(field("image").src);
    dialog.replaceChildren();
  };
  const form=dialog.querySelector("form");
  const options=field("options");
  for(const [key,value] of reportDetails(panel)){
    const label=document.createElement("label"),box=document.createElement("input");
    box.type="checkbox";
    box.checked=true;
    box.value=key+": "+value;
    label.append(box,box.value);
    options.append(label);
  }
  const link=()=>{
    const url=new URL("https://github.com/Nomis91/ha-reolink-direct/issues/new");
    url.searchParams.set("title",field("subject").textContent);
    url.searchParams.set("body",field("body").textContent);
    return url;
  };
  function render(){
    const lines=Array.from(options.querySelectorAll(":checked"),box=>"- "+box.value);
    field("subject").textContent=field("title").value.trim();
    field("title").setCustomValidity(field("title").value&&!field("subject").textContent?t("Gib eine Überschrift ein.","Enter a title."):"");
    field("description").setCustomValidity(field("description").value&&!field("description").value.trim()?t("Beschreibe den Fehler.","Describe the issue."):"");
    field("body").textContent=[field("description").value.trim(),lines.length?"### "+t("Diagnose","Diagnostics")+"\n"+lines.join("\n"):""].filter(Boolean).join("\n\n");
    field("notice").textContent=link().href.length>7500?t("Langer Bericht. Kopiere den Text und füge ihn auf GitHub ein. Dort wird nur der Titel vorausgefüllt.","Long report. Copy and paste the text on GitHub. Only the title will be prefilled."):"";
  }
  form.oninput=render;
  const file=field("file");
  let generation=0;
  function clear(){
    generation++;
    const image=field("image");
    URL.revokeObjectURL(image.src);
    image.removeAttribute("src");
    field("attachment").hidden=true;
    field("download").removeAttribute("href");
    field("open").disabled=false;
    render();
  }
  field("remove").onclick=()=>{file.value="";clear();file.focus();};
  file.onchange=async()=>{
    clear();
    const item=file.files?.[0],ticket=generation;
    if(!item)return;
    const valid=()=>dialog.open&&dialog.contains(file)&&ticket===generation;
    field("open").disabled=true;
    let bitmap;
    try{
      if(!["image/png","image/jpeg","image/webp"].includes(item.type)||item.size>10*1024*1024)throw Error();
      bitmap=await createImageBitmap(item);
      if(!valid())return;
      const canvas=document.createElement("canvas");
      const factor=Math.min(1,2560/Math.max(bitmap.width,bitmap.height));
      canvas.width=Math.max(1,Math.round(bitmap.width*factor));
      canvas.height=Math.max(1,Math.round(bitmap.height*factor));
      canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
      if(!valid())return;
      if(!blob||blob.size>10*1024*1024)throw Error();
      field("image").src=field("download").href=URL.createObjectURL(blob);
      field("attachment").hidden=false;
    }catch{
      if(valid()){
        file.value="";
        field("notice").textContent=t("Bild konnte nicht geladen werden. Wähle einen kleineren Screenshot.","Could not load image. Choose a smaller screenshot.");
      }
    }finally{
      bitmap?.close();
      if(valid())field("open").disabled=false;
    }
  };
  field("copy").onclick=async()=>{
    const body=field("body");
    try{
      await navigator.clipboard.writeText(body.textContent);
      field("notice").textContent=t("Bericht kopiert.","Report copied.");
    }catch{
      window.getSelection().selectAllChildren(body);
      field("notice").textContent=t("Kopiere den markierten Text manuell.","Copy the selected text manually.");
    }
  };
  form.onsubmit=event=>{
    event.preventDefault();
    render();
    if(!form.reportValidity()||field("open").disabled)return;
    const url=link();
    if(url.href.length>7500)url.searchParams.delete("body");
    window.open(url.href,"_blank","noopener,noreferrer");
  };
  dialog.querySelector("h2").textContent=heading;
  render();
  dialog.showModal();
}
if(!customElements.get("reolink-direct-rooms"))customElements.define("reolink-direct-rooms",ReolinkRooms);
