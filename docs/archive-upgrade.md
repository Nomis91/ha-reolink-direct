# Archiv und Kameraautomatik

[English](#english) · [Panel](panel.md) · [Übersicht](../README.md)

## Eine Szene auf mehreren Kameras prüfen

Öffne **Allgemein → Kameraübersicht → Aufnahmen & Synchronansicht**. Wähle die Kameras und starte mit einer einzelnen Stunde. Bei SD-Aufnahmen zeigt der Kalender einen Strich, solange die Zahl der Ereignisse unbekannt ist. Die Tagesabfrage liest jede Stunde in der Ortszeit des Browsers einzeln. Am Tag der Zeitumstellung sind bis zu 25 Anfragen je Kamera möglich. Jede Anfrage kann eine Akkukamera wecken. Ein Abbruch stoppt die Suche nach der laufenden Anfrage.

- Tippe eine Stunde an. Die Dichte auf der Zeitachse folgt dem gewählten Filter. Verschiebe den Regler mit dem Finger oder den Pfeiltasten. Die Vorschau zeigt Uhrzeit und verfügbare Kameras. Beim Loslassen lädt der Ausschnitt.
- Stelle die maximale Pause zwischen Meldungen ein, um Treffer mehrerer Kameras zu einer Gruppe zusammenzufassen. Tippe auf die Gruppe, um zur Szene zu springen. Die Stundenwerte zählen weiterhin einzelne Meldungen je Kamera.
- Wähle eine Geschwindigkeit von 0,25× bis 8× und bei Bedarf das Überspringen gemeinsamer Lücken. Die Ansicht lädt pro SD-Kamera höchstens einen Folgeabschnitt vor. Langsame Verbindungen können weiterhin zu Pausen führen. Nur die gewählte Kamera liefert Ton, sofern Aufnahme und Browser die Tonspur unterstützen.
- Im Livevergleich verwendet die Ansicht einen aktuellen Bildzeitstempel mit Zeitzone, sofern vorhanden. Andernfalls schätzt sie den Aufnahmezeitpunkt anhand der Abrufdauer. Prüfe bei Zeitversatz die Kamerauhren. Eine Korrektur von −30 000 bis +30 000 ms gilt für die aktuelle Ansicht. Ein positiver Wert zeigt ein älteres Bild. Schwankende Laufzeiten begrenzen die Genauigkeit.

## Zustand und Stromverbrauch prüfen

Öffne **Allgemein → Kamerazustand & Automatik**. Die Übersicht zeigt alle Kameras. Wähle für Änderungen eine Kamera und speichere die Einstellungen. Die zusätzlichen Hintergrundfunktionen sind anfangs ausgeschaltet.

**Kamerazustand.** Die Diagnose fasst Abrufdauer, Fehler, Zeitüberschreitungen und Verbindungsabbrüche seit dem Laden der Integration für bis zu 24 Stunden zusammen. Fünf gleiche Bildproben über mindestens zwei Minuten können auch bei einer ruhigen Szene eine Warnung auslösen. Drei aufeinanderfolgende Fehler oder eine unterbrochene Verbindung führen zum Problemstatus. Der Diagnosesensor eignet sich für Dashboards. Optional meldet Home Assistant Probleme unter Reparaturen. Automatische Wiederholungen berücksichtigen die Stromregel.

**Leistungsprofil.** Aktiviere unter **Erkennung** die automatische Bildprüfung. Sparsam, Ausgewogen und Leistung verteilen die Starts auf die Kameras und berücksichtigen Aktivität, Akku und Systemlast. Bei einer mittleren Last über 0,85 je CPU in einer Minute oder weniger als 15 % verfügbarem Arbeitsspeicher wird der Takt bei vorhandenen Messwerten reduziert. Manuelle Intervalle bleiben erhalten.

## Lokalen Ereignisindex verwenden

Aktiviere den Index je Kamera mit SD-Aufnahmen. Er beginnt mit den letzten fünf Minuten und lässt die neuesten 45 Sekunden für das Abschließen der Aufnahme aus. Nach einer Unterbrechung holt er höchstens eine Stunde nach. Bei einer Akkukamera muss der über die Stromregel freigegebene Dauerstream aktiv sein.

Die Analyse nutzt Stichproben im Abstand von etwa drei Sekunden aus bis zu 15 Sekunden langen Abschnitten des Nebenstreams. Kurze Ereignisse können fehlen. Bei einem Ausfall bleiben lokale Treffer sichtbar. Für die Wiedergabe muss die Kamera wieder erreichbar sein.

Home Assistant speichert Einstellungen, Bewertungen und Index lokal. Der Index enthält höchstens 1 000 Einträge aus sieben Tagen und 32 Vorschaubilder mit den eingestellten Privatzonen. Er speichert keine Originalvideos. Beim Leeren beendet die Integration die laufende Analyse. Bleibt der Index aktiviert, sammelt er ab diesem Zeitpunkt neue Treffer.

## Wege und Erkennungen prüfen

**Wege.** Aktiviere die automatische Bildprüfung und die Wegverfolgung an den beteiligten Kameras. Wähle mögliche Übergänge und ein Zeitfenster von 10 bis 600 Sekunden. Die Zuordnung anhand von Objektklasse, Position und Zeit ist eine Schätzung ohne Gesichtserkennung. Bei mehreren Personen kann sie uneindeutig sein. Für den Grundriss müssen die Punkte verlässlich auf dieselbe Karte und Etage projizierbar sein. Wege liegen im Arbeitsspeicher. Home Assistant kann Positionsattribute wie `track_id` und `dwell_s` im Recorder aufbewahren.

**Erkennung bewerten.** Bewerte Treffer als richtig, falsch zugeordnet oder Fehlalarm und melde übersehene Objekte. Die Ansicht zeigt häufige Fehlerbereiche im 3×3-Raster. Nach mehreren Bewertungen kann sie eine zusätzliche Schwelle für die Objektklasse bei Tag oder Nacht vorschlagen. Erst die Bestätigung ändert den lokalen Filter. Vergleiche die folgenden Bewertungen mit dem vorherigen Stand oder setze den Filter zurück. Das Modell und die kamerainterne Erkennung bleiben unverändert.

## Benachrichtigungen einrichten

Wähle bei aktiver automatischer Bildprüfung ein Ziel der Companion App, Objektklassen, Ruhezeiten und eine Wiederholsperre. Gleiche Anfangs- und Endzeit schalten die Ruhezeit aus. Bei der Option für Abwesenheit muss die gewählte Person den Zustand `not_home` haben. Eine anhaltende Erkennung kann einmalig eine dringende Folgemeldung auslösen. Der Link öffnet das Panel und fragt vor dem Archivabruf nach.

Beginne mit Text. Ein optionaler Originalclip kann Ton enthalten. Bei Privatzonen oder fehlendem Clip verwendet die Integration möglichst ein geschütztes Standbild, sonst Text. Für Akkukameras gilt dieselbe Stromregel wie beim Index. Anhänge im lokalen Medienverzeichnis werden im laufenden Betrieb nach etwa zehn Minuten bereinigt. Empfangsgeräte können Kopien behalten. Siehe [Anhänge der Companion App](https://companion.home-assistant.io/docs/notifications/notification-attachments/).

## English

### Review a scene

Open **General → Camera overview → Recordings & synchronized view**. Select the cameras and start with one hour. A dash in the SD calendar means that the count is unknown. A day search reads each hour in browser local time, up to 25 requests per camera on a daylight-saving transition. Each request can wake a battery camera. Cancelling stops the queue after the current request.

- Tap an hour to zoom in. Event density follows the filter. Move the slider by touch or arrow keys to preview the time and available cameras. Release it to load the section.
- Set a maximum gap to group events across sources and cameras. Select a group to review the scene. Hourly counts still represent individual reports per camera.
- Choose 0.25× to 8× playback and optionally skip gaps shared by all cameras. The player preloads at most one following section per SD camera. Slow connections can still cause pauses. Only the selected camera plays audio when the recording and browser support it.
- Live comparison uses a recent image timestamp with a time zone when available. Otherwise it estimates capture time from request duration. Check camera clocks before adjusting the offset between −30,000 and +30,000 ms. Positive values show older frames. Adjustments apply to the current view. Network jitter limits accuracy.

### Configure each camera

Open **General → Camera health & automation**. Check the overview, select a camera, then save its settings. Additional background features start disabled.

**Health.** The diagnostic sensor and overview report capture duration, errors, timeouts and outages for up to 24 hours since loading. Five identical samples spanning two minutes can flag a static scene. Three consecutive failures or a lost connection indicate a problem. Optionally enable Home Assistant Repairs. Retries respect the power policy.

**Performance.** Enable automatic image checks under **Detection**. Eco, Balanced and Performance stagger starts and consider activity, battery and system load. When available, a one-minute load above 0.85 per CPU or less than 15% available memory slows checks. Manual intervals stay unchanged.

**Local index.** Enable indexing for a camera with SD recordings. The first run covers five minutes, leaving 45 seconds for recordings to finish. Catch-up covers at most one hour. Battery cameras require an active continuous stream allowed by the power policy. Sampling the substream about every three seconds in sections up to 15 seconds long can miss short events. Local results remain available during outages. Playback requires the camera to reconnect.

Home Assistant stores settings, ratings and index data locally. The index keeps up to 1,000 entries for seven days and 32 thumbnails with configured privacy masks. It keeps no original video. Clearing the index stops the current analysis. If still enabled, indexing resumes from that point.

**Routes.** Enable automatic image checks and tracking on participating cameras. Set possible transitions and a window from 10 to 600 seconds. Class, location and time provide an estimate without face recognition. Several people can make a match ambiguous. The map requires reliable projections onto the same plan and floor. Routes stay in memory. Recorder may retain position attributes such as `track_id` and `dwell_s`.

**Review detections.** Rate correct matches, wrong classes, false positives and missed objects. A 3×3 grid identifies frequent error areas. After several ratings, review and confirm any proposed extra threshold for that class and light period. Compare subsequent ratings with the previous counts or reset the filter. The model and camera settings stay unchanged.

**Notifications.** Enable automatic image checks and choose a Companion App target, classes, quiet hours and cooldown. Equal start and end times disable quiet hours. Away-only requires the selected person to be `not_home`. An ongoing detection can trigger one urgent follow-up. The panel link asks for confirmation before accessing recordings.

Start with text. Optional original clips may include sound. With privacy masks or an unavailable clip the integration falls back to a protected image when possible, then text. Battery cameras follow the same clip policy as the index. Local media files are cleaned up after about ten minutes while running. Recipient devices may keep copies. See [Companion App attachments](https://companion.home-assistant.io/docs/notifications/notification-attachments/).
