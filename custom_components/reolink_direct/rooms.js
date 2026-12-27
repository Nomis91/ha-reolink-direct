// Values sent by the camera service stay stable across language changes.
const VIEWS = ["device","detection","streams","audio","room"];
const PANEL_TEXT = {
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
  loadedCount: {"de": "Geladene Kameras und Kanäle", "en": "Loaded cameras and channels"},
  setupProgress: {"de": "Einrichtung abgeschlossen", "en": "Setup complete"},
  resetHint: {"de": "Nur die Ansicht zurücksetzen. Kameraeinstellungen, Entwürfe und Assistentenfortschritt bleiben erhalten.", "en": "Reset the view only. Keep camera settings, drafts and setup progress."},
  systemInfo: {"de": "Systeminformationen", "en": "System information"},
  currentCamera: {"de": "Ausgewählt", "en": "Selected"},
  savedCalibration: {"de": "Raum eingemessen", "en": "Room calibrated"},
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
  guideBattery: {"de": "Prüfe den PIR-Sensor. Häufige Bildabfragen belasten den Akku. Behalte die Vorgaben bei, wenn du unsicher bist.", "en": "Check the PIR sensor. Frequent image checks use more battery. Keep the current values if unsure."},
  guideDevice: {"de": "Prüfe Modell und Bildmodus. Änderungen an der Kamera gelten auch in der Reolink-App. Du kannst jeden Schritt unverändert übernehmen.", "en": "Check the model and image mode. Camera changes also apply in the Reolink app. You can leave each step unchanged."},
  guideAI: {"de": "Prüfe die Empfindlichkeit für Personen. Erhöhe die Verzögerung, wenn kurze Bewegungen häufig Fehlalarme auslösen.", "en": "Check person sensitivity. Increase the delay if brief movements cause false alarms."},
  guideLocal: {"de": "Prüfe das Intervall für die lokale Personenerkennung. Kürzere Abstände liefern schneller Ergebnisse und erhöhen die Last.", "en": "Check the local person detection interval. Shorter intervals give faster results and increase load."},
  guideVideo: {"de": "Prüfe Bildrate und Bitrate. Für eine flüssige Vorschau bei schwachem WLAN kannst du die Bitrate des Nebenstreams senken.", "en": "Check frame rate and bit rate. Lower the substream bit rate for a smoother preview on weak Wi-Fi."},
  guideSound: {"de": "Optional: Wähle die Tonquelle und aktiviere nur die gewünschten Erkennungen. Speichere Änderungen unten im Audio-Tab.", "en": "Optional: Choose a sound source and enable the detections you want. Save changes at the bottom of the Audio tab."},
  guideSource: {"de": "Für die optionale Audioanalyse brauchst du eine Tonquelle mit RTSP. Wähle bei Bedarf eine Kamera im gleichen Raum und speichere die Auswahl.", "en": "Optional audio analysis needs an RTSP audio source. If needed, choose a camera in the same room and save your selection."},
  guideMapped: {"de": "Der Raum ist eingemessen. Prüfe die Zonen, falls sich die Kameraposition geändert hat.", "en": "Room calibrated. Check the zones if the camera has moved."},
  guideRoom: {"de": "Optional: Lade ein Bild, prüfe das Objektiv und trage Höhe und Neigung ein. Kontrolliere die vier Bodenpunkte vor dem Speichern. Ohne Grundriss kannst du direkt abschließen.", "en": "Optional: Load a frame, check the lens and enter height and tilt. Check the four floor points before saving. Finish now if you do not need a floor plan."},
  detectionTab: {"de":"Erkennung","en":"Detection"},
  streamsTab: {"de":"Streams","en":"Streams"},
  topicNav: {"de":"Kameraeinstellungen","en":"Camera settings"},
  zonesTitle: {"de":"Zonen","en":"Zones"},
  title: {"de":"Reolink Direct","en":"Reolink Direct"},
  deviceTab: {"de":"Kamera","en":"Camera"},
  audioTab: {"de":"Audio","en":"Audio"},
  roomTab: {"de":"Räume einmessen","en":"Room calibration"},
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
  floor: {"de":"Bodenfläche","en":"Floor area"},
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
  wait: {"de":"Bitte warten …","en":"Please wait …"},
  unreachable: {"de":"Kamera nicht erreichbar.","en":"Camera unreachable."},
  dirty: {"de":"Änderungen noch nicht gespeichert.","en":"Unsaved changes."},
  discardConfirm: {"de":"Ungespeicherte Einstellungen oder Messpunkte dieser Kamera verwerfen?","en":"Discard unsaved settings or calibration points for this camera?"},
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

class ReolinkRooms extends HTMLElement {
  set hass(value) {
    this.ha = value;
    const previous=this.language;
    this.language=panelLanguage(value);
    this.dark=!!value.themes?.darkMode;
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

  async start() {
    const root = this.attachShadow({mode:"open"});
    root.innerHTML = `
      <style>
        #wordmark{margin-inline-start:auto;object-fit:contain;max-width:38vw;height:auto}
        @media(max-width:500px){header{font-size:16px!important;gap:8px!important}#wordmark{max-width:31vw}}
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
        [hidden]{display:none!important}
        #cameraBar{padding-block:12px}
        #navigation button{max-width:100%;overflow-wrap:anywhere}
        #navigation[data-mode=cameras] button{white-space:normal;max-width:min(100%,260px)}
        #general #startup{margin-top:22px;border-top:1px solid var(--divider-color);padding-top:12px}
        #general #startup legend{margin:0;padding:0 12px 0 0}
        #general #startup label{display:block;min-width:0;padding:0;border:0;cursor:auto}
        #general .roomCard{margin-top:20px}
        #general .row small{flex:1 1 220px}
        .overviewStats{display:flex;gap:12px 28px;flex-wrap:wrap;margin:8px 0 16px}
        .overviewStats span{display:flex;gap:7px;align-items:baseline;color:var(--secondary-text-color);font-size:14px}
        #general .overviewStats strong{font-size:20px;margin:0;font-variant-numeric:tabular-nums}
        .filterBar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:8px}
        #general .filterBar :is(input,select){min-height:44px;margin:0;min-width:0;flex:1 1 152px}
        #general #cameraSearch{flex:2 1 230px}
        #cameraOverview{margin-top:8px}
        .camLine .camTitle{display:flex;align-items:center;gap:6px;min-width:0}
        .camLine .favorite{border:0;background:transparent;padding:0;min-width:44px;font-size:23px;color:var(--secondary-text-color)}
        .camLine .favorite[aria-pressed=true]{color:var(--primary-color)}
        .camLine{display:grid;align-items:center;gap:8px 16px;grid-template-columns:1.2fr 1fr 1fr auto;border-top:1px solid var(--divider-color);padding:12px 0;overflow-wrap:anywhere}
        .camLine small{display:block;font-size:13px}
        .camLine button{min-height:44px}
        .camLine[aria-current=true] strong{color:var(--primary-color)}
        #systemInfo{line-height:1.65;overflow-wrap:anywhere}
        @media(max-width:700px){
          .camLine{grid-template-columns:minmax(0,1fr) auto;gap:4px 10px}
          .camLine>button{grid-area:1/2/4/3}
          .camLine small{display:inline;margin-inline-end:6px}
          .camLine div:first-child small{display:block}
        }
        #general fieldset{border:0;padding:0;margin:0;min-width:0}
        #general legend{font-size:18px;font-weight:500;margin-bottom:16px;padding:0}
        #general .choices{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,255px),1fr));gap:12px}
        #general .choices label{display:flex;align-items:flex-start;gap:12px;border:1px solid var(--divider-color);border-radius:12px;padding:16px;cursor:pointer}
        #general .choices label:has(:checked){border-color:var(--primary-color);background:var(--secondary-background-color)}
        #general input[type=radio]{flex:none;width:18px;height:18px;margin:2px 0;accent-color:var(--primary-color)}
        #general strong{display:block;color:var(--primary-text-color);font-size:16px;font-weight:500;margin-bottom:4px}
        #general .row{margin-top:16px;justify-content:space-between}
        #contextRow{margin-top:12px}
        #cameraBar .row{gap:14px}
        #cameraBar label{max-width:460px}
        #navigation{display:flex;max-width:100%;gap:4px;padding-block:4px;overflow-x:auto;scrollbar-width:thin}
        #navigation button{flex:none;white-space:nowrap;min-height:44px}
        #navigation button{border:0;border-bottom:3px solid transparent;border-radius:0;color:var(--secondary-text-color);padding:10px 12px}
        #navigation button[aria-selected=true]{font-weight:600;color:var(--primary-color);border-bottom-color:currentColor;background:var(--secondary-background-color)}
        #navigation button:focus-visible{outline:2px solid var(--primary-color)}
        #calibration{display:contents}
        .roomStack{display:grid;min-width:0;gap:16px}
        .roomCard{margin:0;min-width:0;padding:16px;border:1px solid var(--divider-color);border-radius:var(--ha-card-border-radius,14px);background:var(--card-background-color)}
        .roomCard>summary{display:flex;align-items:center;gap:12px;min-height:44px;list-style:none;color:var(--primary-text-color);font-size:17px;font-weight:500;cursor:pointer}
        .roomCard>summary::-webkit-details-marker{display:none}
        .roomCard>summary::after{content:"";margin-inline-start:auto;width:9px;height:9px;border-inline-end:2px solid currentColor;border-block-end:2px solid currentColor;transform:rotate(45deg);margin-right:5px;color:var(--secondary-text-color);flex:none}
        .roomCard[open]>summary::after{transform:rotate(225deg);color:var(--primary-color)}
        .roomCard[open]>summary{margin-bottom:8px}
        .roomCard>summary:focus-visible{outline:2px solid var(--primary-color);outline-offset:3px;border-radius:4px}
        @media(max-width:540px){.roomCard{padding:13px}}
        #configHost{min-width:0}
        @media(max-width:650px){
          #cameraBar label{flex-basis:100%}
          #navigation{width:100%;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:2px}
          #navigation button{grid-column:span 2;padding:8px 3px;white-space:normal;overflow-wrap:anywhere;line-height:1.35}
          #navigation[data-mode=cameras]{grid-template-columns:repeat(2,minmax(0,1fr))}
          #navigation[data-mode=cameras] button{grid-column:span 1}
          #navigation[data-mode=cameras] button:first-child{grid-column:1/-1}
        }
        #guide{border-inline-start:3px solid var(--primary-color);padding:4px 14px;margin:12px 0}
        #guide h2{margin:0;font-size:16px}
        #guide progress{width:100%;height:6px;accent-color:var(--primary-color)}
        #guide p{margin:6px 0 12px;max-width:76ch}
        #guideFeedback{color:var(--error-color)}
        #guideNext{margin-inline-start:auto;background:var(--primary-color);color:var(--text-primary-color,#fff)}
      </style>
      <header><ha-menu-button></ha-menu-button><span data-label="title"></span><img id="wordmark" width="154" height="54"></header>
      <main>
        <section id="cameraBar" class="wide">
        <nav id="navigation" role="tablist">
          <button type="button" role="tab" aria-controls="general" id="generalTab"><span data-label="generalTab"></span></button>
          <button type="button" role="tab" aria-controls="configHost" id="deviceTab"><span data-label="deviceTab"></span></button>
          <button type="button" role="tab" aria-controls="configHost" id="detectionTab"><span data-label="detectionTab"></span></button>
          <button type="button" role="tab" aria-controls="configHost" id="streamsTab"><span data-label="streamsTab"></span></button>
          <button type="button" role="tab" aria-controls="configHost" id="audioTab"><span data-label="audioTab"></span></button>
          <button type="button" role="tab" aria-controls="calibration" id="roomTab"><span data-label="roomTab"></span></button>
        </nav>
        <div id="contextRow" class="row"><label id="cameraChoice"><span data-label="camera"></span><select id="camera"></select></label>
          <label id="topicChoice" hidden><span data-label="topic"></span><select id="topic"></select></label>
          <button type="button" id="guideToggle" aria-controls="guide" hidden></button></div>
          <div id="guide" hidden>
            <h2 id="guideTitle" aria-live="polite"></h2>
            <progress id="guideProgress" max="5" aria-labelledby="guideTitle"></progress>
            <p id="guideHint"></p>
            <div class="row">
              <button type="button" id="guideBack" data-label="backGuide"></button>
              <span role="alert" id="guideFeedback"></span>
              <button type="button" id="guideNext"></button>
            </div>
          </div><div class="row">
        </section>
        <section id="general" class="wide" role="tabpanel" aria-labelledby="generalTab" hidden>
          <fieldset>
            <legend data-label="tabLayout"></legend>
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
          <details class="roomCard" open>
            <summary><span data-label="overviewTitle"></span></summary>
            <div class="overviewStats" id="overviewStats"></div>
            <div class="filterBar" id="filterBar">
              <input type="search" id="cameraSearch" data-placeholder="searchCams" data-aria-label="searchCams">
              <select id="cameraFilter" data-aria-label="filterCams"></select>
              <button type="button" id="clearFilter" hidden data-label="clearFilter"></button>
            </div>
            <small id="favoriteHint" data-label="favoriteHint"></small>
            <p id="emptyOverview" role="status" hidden data-label="noneFound"></p>
            <div id="cameraOverview"></div>
          </details>
          <details class="roomCard">
            <summary><span data-label="systemInfo"></span></summary>
            <div id="systemInfo"></div>
            <div class="row"><small data-label="resetHint"></small><button type="button" id="resetPrefs" data-label="resetPrefs"></button></div>
          </details>
        </section>
        <div id="configHost" class="wide" role="tabpanel" hidden></div>
        <div id="calibration" role="tabpanel" aria-labelledby="roomTab">
        <section class="wide"><div class="row">
        <button id="auto" class="primary"><span data-label="auto"></span></button><button id="load"><span data-label="load"></span></button><button id="scan"><span data-label="scan"></span></button></div>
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
            <div id="empty"><span data-label="empty"></span></div>
            <canvas id="photo" hidden></canvas>
            <p id="hint"></p>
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
      </main>`;
    this.el = id => root.getElementById(id);
    root.querySelector("ha-menu-button").hass = this.ha;
    this.language ??= panelLanguage(this.ha);
    this.localize();
    this.updateBrand();
    const el = this.el;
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
      await this.api("save",{room});
      this.camera.room = structuredClone(room);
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
      await this.api("clear");
      this.camera.room = null;
      this.choose();
    });
    await this.action(async ()=>{
      const data = await this.api("list");
      this.version=data.version;
      this.defaultOrder=data.cameras;
      this.classes = data.classes;
      this.catalog = data.profiles;
      this.applyOrder();
      if(data.cameras.length){
        // Keep the room editor accessible even if the settings module fails.
        if(el("configHost").attachShadow){
          try{
            const {CameraSettings}=await import("/reolink_direct_static/settings.js?v=0120");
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
        this.buildCameraTabs();
        for(const view of VIEWS){
          if(this.settings || view==="room")el("topic").add(new Option(this.t(view+"Tab"),view));
        }
        this.choose(true);
        if(!this.settings || !this.currentView)this.showView(this.settings?"device":"room");
      }
      else this.status(()=>this.t("noCamera"));
    });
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
    this.lang=this.language;
    if(this.camera){
      for(const option of this.el("topic").options)option.text=this.t(option.value+"Tab");
      this.updateTabs();
    }
    const root=this.shadowRoot;
    root.querySelectorAll("[data-label]").forEach(node=>node.textContent=this.t(node.dataset.label));
    for(const attr of ["aria-label","placeholder"]){
      root.querySelectorAll("[data-"+attr+"]").forEach(node=>node.setAttribute(attr,this.t(node.getAttribute("data-"+attr))));
    }
    if(!this.camera)return;
    for(const opt of this.el("profile").options) opt.text=this.lensTitle(this.profiles[opt.value].title);
    for(const box of this.el("types").querySelectorAll("input"))box.nextSibling.textContent=this.translate(this.classes[box.value]);
    this.el("unitHint").textContent=this.t(this.el("relative").checked?"relativeHint":"metricHint");
    const measurement=this.lastMeasurement;
    this.describeLens();
    this.paint();
    if(measurement) this.showMeasurement(...measurement);
    if(this.renderStatus) this.status(this.renderStatus);
  }

  api(action, extra={}) {
    return this.ha.callWS({type:"reolink_direct/room", action, ...(this.camera?{key:this.camera.key}:{}), ...extra});
  }

  async action(fn) {
    if(this.busy) return;
    this.busy=true;
    const fields = this.shadowRoot.querySelectorAll("button,input,select");
    fields.forEach(f=>f.disabled=true);
    this.status(()=>this.t("wait"));
    try {await fn();} catch(err){this.status(()=>err.message || this.t("unreachable"));}
    finally {this.busy=false;fields.forEach(f=>f.disabled=false);this.paint();}
  }

  status(render){
    this.renderStatus=render;
    this.el("status").textContent=this.translate(render());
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
      if(VIEWS.includes(saved?.startTopic))this.startTopic=saved.startTopic;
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
      line.append(button);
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
    el("configHost").hidden=general || rooms;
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
    const open=this.guiding && !this.generalOpen;
    el("guide").hidden=!open;
    el("guideToggle").textContent=this.t(open?"pauseGuide":cam.guide==="done"?"restartGuide":"startGuide");
    el("guideToggle").setAttribute("aria-expanded",String(open));
    if(!open)return;
    const i=VIEWS.indexOf(this.currentView);
    const data=this.settings.data;
    const has=key=>data?.controls?.some(item=>item.key===key);
    const tips={
      device:has("pir")?"guideBattery":"guideDevice",
      detection:has("ai_people") || has("ai_person")?"guideAI":"guideLocal",
      streams:"guideVideo",
      audio:data?.rtsp?"guideSound":"guideSource",
      room:cam.room?"guideMapped":"guideRoom"
    };
    el("guideTitle").textContent=[cam.camera.model,(i+1)+" / "+VIEWS.length,this.t(this.currentView+"Tab")].filter(Boolean).join(" · ");
    el("guideProgress").value=i+1;
    el("guideHint").textContent=this.t(tips[this.currentView]);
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
    if(step==="done" && (this.settings.dirty || this.edited)){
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
      if(this.guideBusy || this.settings?.saving || ((this.edited || this.settings?.dirty) && !confirm(this.t("discardConfirm")))){
        el("camera").value=this.camera.key;
        return;
      }
    }
    const previousKey=this.camera?.key;
    this.camera=this.cameras.find(c=>c.key===el("camera").value);
    if(this.settings && this.settings.key!==this.camera.key){
      this.settings.key=this.camera.key;
      this.settings.load();
    }
    if(this.settings && previousKey!==this.camera.key){
      el("guideToggle").hidden=false;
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
      label.append(box,document.createTextNode(this.translate(title)));el("types").append(label);
    }
    this.status(()=>room?this.t("restored"):this.t("fresh"));
    this.paint();
    if(starting && this.settings && this.startTopic){
      this.guiding=false;
      this.showView(this.startTopic);
    }else if(this.guiding && previousKey!==this.camera.key && (!this.cameraTabs || !this.currentView)){
      this.showView(this.camera.guide);
    }else if(this.currentView)this.updateTabs();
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
    if(!this.camera){this.shadowRoot.querySelectorAll("button,input,select").forEach(f=>f.disabled=true);return;}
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
if(!customElements.get("reolink-direct-rooms"))customElements.define("reolink-direct-rooms",ReolinkRooms);
