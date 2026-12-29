# Erkennung, Zählung und Automationen

[Startseite](../README.md) · [Installation](installation.md) · [Bedienung](panel.md) · [Audio](audio.md) · [Räume](raum.md) · [Fehlerhilfe](betrieb.md)

## Erkannte Objekte pro Kamera

Unter **Einstellungen → Geräte & Dienste → Reolink Direct → Kamera auswählen** zeigt **Erkannte Objekte** die letzte lokale Auswertung, etwa **2 × Person, 1 × Hund**. Die Sprache folgt der Home-Assistant-Systemsprache. Eine erfolgreiche Prüfung ohne Treffer ergibt **Keine Objekte**. Bei fehlendem oder abgelaufenem Bild ist der Sensor unverfügbar. Stelle unter **Erkennung** das Prüfintervall der Kamera ein oder verwende **Personen jetzt prüfen**.

Für Dashboards und Automationen liefert `people` die Personenzahl, `total` die Gesamtzahl und `counts` alle Klassen mit sprachunabhängigen Schlüsseln. Bei vielen Klassen wird nur der Anzeigetext gekürzt. Beispiel für die Anzahl der Hunde mit angepasster Entitäts-ID

```jinja
{% set counts = state_attr('sensor.deine_kamera_erkannte_objekte', 'counts') %}
{{ counts.get('dog', 0) if counts is mapping else none }}
```

## Person oder Person im Bild?

Für eine Person, die längere Zeit ruhig sitzt, verwende **Person im Bild**. Der Sensor aktualisiert sich mit dem eingestellten Prüfintervall. Bei 300 Sekunden kann das Ergebnis bis zur nächsten Prüfung fünf Minuten alt sein. Für eine schnellere Reaktion wähle in Reolink Direct unter Erkennung ein kürzeres Intervall. Das erhöht den Stromverbrauch.

**Person** reagiert sofort auf Kameraereignisse. Bei direkt angebundenen Akkukameras wie der Argus bestätigt zusätzlich jedes automatisch geprüfte Bild mit Person die Anwesenheit. So bleibt der Sensor nach Ende des 30-Sekunden-Alarms aktiv. Ein leeres Bild, ein Auswertungsfehler oder das Abschalten der Automatik beendet die lokale Bestätigung. Ein aktiver Kameraalarm hat weiterhin Vorrang.

Das Intervall der jeweiligen Kamera zum Zeitpunkt der Prüfung bestimmt die Gültigkeit. Bei 60 Sekunden gilt die Bestätigung maximal 120 Sekunden, bei 300 Sekunden maximal 345 Sekunden. Jedes neue Ergebnis ersetzt das vorherige. Bei Intervall 0 zählen allein Kameraereignisse. Für Automationen liefert das Attribut `camera_event` den Kamerazustand bei direkter Ereignisverbindung und `local_presence` die lokale Bestätigung. Bei alleiniger Bildbestätigung zeigt `event_source` den Wert `local_image`.

Ein Rahmen im Reolink-Livebild allein reicht dafür nicht aus. Für die lokale Personenerkennung wertet die Integration dasselbe Bild zweimal aus, auch wenn sie bereits eine Person gefunden hat. Der zweite Durchlauf vertauscht Rot und Blau und passt die Größe kleiner Eingangsbilder an. Die Integration gleicht die Treffer anhand der Objektklasse und Position ab. Bei einem unsicheren Personentreffer prüft sie höchstens einen vergrößerten Ausschnitt. Das erhöht die Rechenzeit pro Bild. Beide Durchläufe und die Detailprüfung verwenden dieselbe Kameraaufnahme.

**Für kleine oder teilweise verdeckte Personen** empfiehlt sich das Hauptbild. Die Integration verwendet es für automatische Prüfungen. Bei mehreren Personen prüft sie, ob ein schwächerer Rahmen nur den Oberkörper einer bereits erkannten Person umfasst. Ein unsicherer kleiner Treffer kann die Detailprüfung auslösen, selbst wenn beide Ansichten denselben Gegenstand für eine Person halten. Bei sehr kleinen Vorschaubildern fehlen oft die Details für eine zuverlässige Zählung. Das betrifft insbesondere Personen im Hintergrund und am Bildrand.

## Ereignisse bei Akkukameras

Bei Firmware ohne detaillierte Ereignissuche liest die Integration die von der Kamera gespeicherten Auslöser pro Datei. Eine Datei mit mehreren Klassen kann zeitlich ungenauer sein. Nur die ersten 30 Sekunden nach Beginn kommen als neuer Impuls in Betracht. Ohne kompatible Metadaten bleibt der Direktkanal maßgeblich.


Prüfe unter **Kamera → PIR**, ob der Bewegungssensor aktiv ist. Ein Personenrahmen im Livebild der App kann auch bei ausgeschaltetem PIR erscheinen. Für schlafende Akkukameras ohne lokalen Webhook gibt es zusätzlich einen Abgleich mit den Ereignisklassen des kamerainternen Aufnahmeverzeichnisses. Dafür sind eine mit Ereignisdaten beschriebene Speicherkarte und eine kompatible Firmware nötig. Bei der Argus 3 Pro ohne Webhook startet der Abgleich automatisch alle 10 Sekunden, auch bei deaktivierter lokaler Bildanalyse. Das kann die Kamera aufwecken und die Akkulaufzeit deutlich reduzieren. Bei Fehlern steigt der Abstand auf bis zu zwei Minuten. Andere Modelle nutzen bestehende Wachphasen und Bildprüfungen. Ältere Aufnahmen lösen keinen neuen Alarm aus. Das Attribut `event_source` zeigt `recording_index` für die Auswertung der Kameraeinträge oder `baichuan` für Direktmeldungen. Ohne Einträge können kurze Ereignisse zwischen Prüfungen unbemerkt bleiben.


Bei einer direkten Baichuan-Verbindung zeigt **Unbekannt** vor der ersten Ereignismeldung an, dass noch kein verlässlicher Zustand vorliegt. Eine Bestätigung des Abonnements ist kein Bewegungswert. Die erste Meldung liefert den Kanalzustand. Eine Entwarnung beendet das Kameraereignis sofort. Bleibt die Entwarnung beim Einschlafen aus, endet das aktive Signal nach 30 Sekunden. **Aus** bezeichnet das Ende des Ereignisses und garantiert keinen leeren Raum. Bei einem Verbindungsfehler bleibt die Home-Assistant-Verfügbarkeitsprüfung wirksam.

Das Bild **Grundriss** zeigt bis zur ersten gespeicherten Einmessung eine Einrichtungsanleitung. Das Attribut `calibrated` wechselt nach dem Speichern auf `true`. [Raum einmessen](raum.md)

## Virtuelle Linie

Eine Linie pro Kamerakanal kann zum Beispiel die Einfahrt vom Hof trennen. Die Integration verfolgt die untere Mitte der lokalen Erkennungsrahmen über aufeinanderfolgende Bildprüfungen. Du benötigst dafür keine Raumeinmessung.

1. **Erkennung → Virtuelle Linie → Kamerabild laden** öffnen. Zwei Endpunkte im Bild antippen oder die Positionen als X und Y in Prozent von links oben eingeben. Die Linie muss mindestens 5 % einer Bildachse lang sein, wenn sie waagerecht oder senkrecht verläuft.
2. Der Linie einen Namen geben, etwa **Eingang**. Die Pfeile prüfen und die Seiten benennen, etwa A **Straße** und B **Hof**. Mit **Seiten tauschen** drehst du die Richtung um.
3. Objektklassen wählen, zum Beispiel Person oder Auto. **Überquerungen melden** aktivieren und speichern. Die Ausschlussbereiche für lokale Treffer gelten auch hier.
4. Für den automatischen Betrieb unter **Erkennung** ein Prüfintervall größer als null wählen. Vergleiche den tatsächlichen Bildabstand im Editor mit der Zeit, die jemand für den Weg durch das Bild braucht. Die Linie ändert weder das Intervall noch den Stream.

**Grenzen der Erkennung** · Eine Überquerung braucht einen eindeutigen Treffer auf jeder Seite des gezeichneten Abschnitts. Kleine Schwankungen direkt an der Linie werden ignoriert. Verdeckungen, mehrere mögliche Treffer derselben Klasse, große Positionssprünge und fehlende Bilder unterbrechen die Zuordnung. Die höchstens zulässige Bildlücke ist zwischen 1 und 60 Sekunden einstellbar, anfangs 30 Sekunden. Ein höheres Limit erzeugt keine zusätzlichen Bilder. Kurze Durchgänge können zwischen zwei Aufnahmen liegen. Prüfe die Linie nach Schwenk oder Zoom erneut.

Unter **Entwicklerwerkzeuge → Ereignisse** auf `reolink_direct_line_crossed` hören. Ein bestätigter Seitenwechsel erzeugt genau eine Meldung nach der Auswertung. Das Ereignis enthält `entry_id`, `camera` (Titel des Integrationseintrags), `channel` (Zahl), `line`, `direction`, `from_side`, `to_side`, `object_class` und `timestamp` (Bildempfang in UTC). Bei gleichnamigen Kameras kannst du im Filter `camera` durch `entry_id` ersetzen.

### Von A nach B

Das Beispiel meldet den Eintritt von der Straße in den Hof. In beiden Beispielen die Werte für Kamera, Kanal und Linie an das empfangene Ereignis anpassen. Jede Automation einzeln im YAML-Editor anlegen.

```yaml
alias: Person betritt den Hof
triggers:
  - trigger: event
    event_type: reolink_direct_line_crossed
    event_data:
      camera: Beispielkamera
      channel: 0
      line: Eingang
      direction: a_to_b
      object_class: person
actions:
  - action: persistent_notification.create
    data:
      message: >-
        Person von {{ trigger.event.data.from_side }} nach {{ trigger.event.data.to_side }}
        um {{ as_local(as_datetime(trigger.event.data.timestamp)).strftime('%H:%M:%S') }} Uhr.
```

### Von B nach A

Beim Rückweg löst die zweite Automation aus. Die Werte für Richtung und Objektklasse bleiben auch bei deutscher Oberfläche englisch.

```yaml
alias: Person verlässt den Hof
triggers:
  - trigger: event
    event_type: reolink_direct_line_crossed
    event_data:
      camera: Beispielkamera
      channel: 0
      line: Eingang
      direction: b_to_a
      object_class: person
actions:
  - action: persistent_notification.create
    data:
      message: >-
        Person von {{ trigger.event.data.from_side }} nach {{ trigger.event.data.to_side }}
        um {{ as_local(as_datetime(trigger.event.data.timestamp)).strftime('%H:%M:%S') }} Uhr.
```

## Ereignisverlauf

Unter **Erkennung → Ereignisverlauf** siehst du die letzten 200 Einträge pro Kamera und Kanal. Die neuesten stehen oben. Filtere nach **Quelle** oder **Klasse**. Der Filter **Person** fasst lokale Personenzahlen und den Zustand des Personensensors zusammen. Die Zeitleiste liest alle fünf Sekunden den Speicher von Home Assistant, solange sie sichtbar ist. Sie fragt keine Kamera ab.

| Eintrag | Bedeutung |
| --- | --- |
| Kamera · Baichuan, Webhook, Abfrage oder Aufnahmen | Eine bereits empfangene Meldung, ein ausgelesener Kamerazustand oder ein Eintrag im Aufnahmeverzeichnis. |
| Lokales Bild | Ergebnis der manuellen oder automatischen Bildprüfung nach Anwendung der Ausschlussbereiche. Die Zeitleiste zeigt geänderte Zählwerte und lokale Bestätigungen. |
| Bestätigt | Ein weiteres Signal hält den Sensor aktiv. Auch nach Ablauf des Kameraalarms kann ein frisches lokales Bild die Erkennung aufrechterhalten. |
| Haltezeit abgelaufen | Ein zeitlich begrenztes Signal ist ausgelaufen. Die Zeile zeigt, ob der Sensor auf **Frei** wechselt, aktiv bleibt oder der Zustand unbekannt ist. |
| Datenlücke oder Unbekannt | Eine Abfrage ist fehlgeschlagen oder ein Signal lässt sich nicht zuverlässig zuordnen. Das ist keine bestätigte Entwarnung. |

Beispiel – die Kamera meldet eine Person, anschließend erkennt die automatische Prüfung die Person ebenfalls. Wenn der 30-Sekunden-Alarm ausläuft, kann der Sensor weiter **Erkannt** melden. Erst wenn auch die lokale Bestätigung endet, wechselt er bei inaktivem Kamerasignal auf **Frei**.

Identische laufende Messwerte und wiederholte Fehler können zusammengefasst werden. Die Vorschau und der Lasttest erzeugen keine Erkennungsereignisse. **Verlauf löschen** löscht nach Bestätigung nur die Einträge des gewählten Kanals. Der aktuelle Sensorzustand und der Home-Assistant-Verlauf bleiben bestehen. Die Zeitleiste speichert weder Bilder noch Ton und wird beim Neuladen der Integration oder einem Neustart zurückgesetzt.

## Ausschlussbereiche

1. **Kamera → Kameravorschau** öffnen. **Beide Quellen** oder **Lokale Bildanalyse** wählen und das Bild laden. Ein Grundriss ist dafür nicht erforderlich.
2. **Ausschlussbereiche → Bereich hinzufügen** wählen. Namen eingeben und bei Bedarf **Objektklassen** öffnen. Für einen Fernseher zum Beispiel **Alle Klassen** abwählen und nur **Person** markieren.
3. Nacheinander mindestens drei Ecken antippen. Die Seiten dürfen sich nicht kreuzen. Du kannst bis zu 16 Bereiche mit je 32 Ecken anlegen. Über **Eckpunkte** eine vorhandene Ecke auswählen und versetzen oder löschen. Alternativ X und Y als Prozent ab links oben eingeben und **Punkt setzen** wählen.
4. Im **Vorschautest** die untere Mitte jedes Rahmens prüfen. Ein Häkchen bedeutet gewertet, ein Kreuz ausgeschlossen. Auch Punkte auf dem Rand liegen im Bereich. Bei Überlappungen genügt eine passende aktive Regel. **Aktiv** aus- und wieder einschalten, um dasselbe Bild zu vergleichen. Während der Bearbeitung pausiert die automatische Vorschau.
5. Mit **Bereiche speichern** gelten die Regeln ab der nächsten lokalen Auswertung dieses Kanals. Die zuvor veröffentlichten Werte bleiben bis dahin erhalten. **Änderungen verwerfen** stellt den gespeicherten Stand wieder her.

Ausgeschlossene Treffer fehlen in lokalen Zählungen, Positionen, Grundriss und lokaler Alarmbestätigung. Die Kamera kann weiter einen eigenen Alarm melden. Die Bereiche verdecken keine Bildinhalte und sind kein Sichtschutz. Gespeichert werden die Regeln mit relativen Koordinaten und Informationen zum Bildausschnitt. Eine reine Auflösungsänderung bei gleicher Perspektive ist unkritisch.

Ein Hinweis erscheint bei geändertem Seitenverhältnis oder geänderten verfügbaren Zoom- und PTZ-Werten. Nach manuellem Verschieben, Schwenken oder Beschneiden immer selbst kontrollieren. Kameras ohne Positionsdaten können Änderungen bei gleichem Seitenverhältnis unbemerkt lassen. Prüfe den Entwurf und speichere die Bereiche erneut.

## Zwei Quellen vergleichen

Öffne **Kamera → Kameravorschau** und wähle eine Quelle. Die Auswahl gilt für die Vorschau. Die Binärsensoren der Kamera und das Prüfintervall behalten ihre Einstellungen.

| Quelle | Anzeige | Bedeutung |
| --- | --- | --- |
| Kamerainterne Erkennung | Aktive Meldungen und unterstützte KI-Klassen des Kanals | Letzter von der Kamera gemeldeter Stand. Eine Meldung kann länger aktiv sein als das Motiv im Bild. |
| Lokale Bildanalyse | Rahmen, Modellwert und Anzahl pro erkannter Klasse | Home Assistant wertet genau das angezeigte Bild lokal aus. |
| Beide Quellen | Beide Ergebnisse separat | Zeigt zum Beispiel eine Kamerameldung „Tier“ und zwei lokal erkannte Hunde. Addiere die Ergebnisse nicht. |

Bei **Kamerainterne Erkennung** ruft die Vorschau ein Einzelbild ab und überspringt das lokale Modell. Der Reolink-Status stammt aus den gemeldeten Ereignissen. Die Kamera liefert hier weder Koordinaten noch eine Anzahl. Fehlende Unterstützung, ein unbekannter Status und keine aktive Meldung werden getrennt angezeigt. Ein fehlender Kamerastatus blockiert die lokale Erkennung nicht.

## Kamerameldungen im Bild

Bei einer aktiven KI-Meldung erscheint am Bildrand eine pinke Beschriftung mit der gemeldeten Klasse. In der gemeinsamen Ansicht erhalten passende lokale Treffer einen gestrichelten pinken Rahmen. Die Kamera kann beispielsweise „Hund oder Katze“ melden und das lokale Modell eine Katze lokalisieren. Die Position und der Prozentwert stammen aus der lokalen Auswertung. Bei mehreren passenden Objekten werden alle Kandidaten markiert. Ohne passende Klasse bleibt nur der Hinweis. Der Kanalstatus wird beim Bildabruf vor der lokalen Auswertung gelesen und kann zeitlich vom Bild abweichen.

## Leistung in Millisekunden

Unter **Erkennung → Erkennungsstatus und Leistung** liest **Status aktualisieren** den letzten Stand ohne Bildabruf. Bei lokaler Auswertung zeigt die Vorschau die Messwerte für das neue Bild. Pro Kanal werden die Zeiten der letzten 30 lokalen Prüfungen seit dem Laden im Arbeitsspeicher gehalten.

- **Bildabruf** misst die Wartezeit auf das Einzelbild. Aufwachen und Netzwerk können den Wert erhöhen.
- **Modell und Wartezeit** umfasst den ersten Modellabruf, das Laden und das Warten auf andere Kanäle.
- **Lokale Auswertung** umfasst Bildaufbereitung, Modellberechnung und das Zusammenführen überlappender Treffer im Hintergrundprozess. Sie misst die Zeit bis zur Rückgabe des Auswertungsauftrags.
- **Gesamtzeit** reicht vom Start des Abrufs bis zum Ende der Auswertung. Bildübertragung zum Browser und Zeichnen sind darin nicht enthalten.
- **Ø Auswertung** mittelt die erfolgreichen Auswertungen im Fenster. Fehlgeschlagene Modellprüfungen zählen separat. Fehler vor Erhalt eines Bildes gehen nicht ein.

Vergleiche bei gleichbleibendem Motiv mehrere Prüfungen und beachte den ersten Modellstart. Ein hoher Prozentwert an einem Rahmen ist eine Modellschätzung für diesen einzelnen Treffer. Er misst weder die Verarbeitungsgeschwindigkeit noch die allgemeine Trefferquote.

## Tiere und Gegenstände

Die lokale Prüfung berücksichtigt alle 80 COCO-Klassen des vorhandenen YOLOX-Modells. Beispiele sind Katze, Hund, Vogel, Pferd, Auto, Fahrrad, Rucksack, Flasche, Stuhl, Sofa, Laptop und Handy. Sie erkennt Objektarten. Individuelle Namen oder Identitäten werden nicht bestimmt. Für die Raumprojektion bleibt die bisherige Auswahl an Klassen gültig.

Bei einer manuellen oder zeitgesteuerten Personenprüfung bleibt der Sensorwert die Anzahl der Menschen. Das Attribut `local_objects` enthält die erkannten Klassen als englische Schlüssel und die Zahl der Treffer, z. B. `{"person": 2, "dog": 1, "chair": 3}`. `local_performance` enthält die Messwerte der Prüfung. Die Vorschau selbst aktualisiert keine Sensoren. Beispiel für eine Template-Bedingung mit angepasster Entitäts-ID:

```jinja
{% set objects = state_attr('sensor.deine_kamera_personen_im_bild', 'local_objects') %}
{{ objects is mapping and objects.get('dog', 0) > 0 }}
```

## Welcher Sensor passt zur Aufgabe?

| Frage | Entität | Datenquelle |
| --- | --- | --- |
| Hat die Kamera eine Person gemeldet? | **Person** (`camera_event` bei Direktverbindung) | Ereignis der Kamera |
| Ist auf dem zuletzt geprüften Bild eine Person zu sehen? | **Person im Bild** | Lokale Bildprüfung |
| Wie viele Menschen sind sichtbar? | **Personen im Bild** | Lokale Zählung auf einem Einzelbild |
| Wo liegen alle erkannten Objekte? | **Objektpositionen** · Attribut `positions` | [Koordinaten für andere Dashboards](raum.md#objektpositionen-in-anderen-dashboards) |
| Wo befinden sich die Treffer? | **Grundriss** mit den Attributen `positions` und `zones` | [Eingemessene Bodenfläche](raum.md) |

## Personenzählung ausprobieren

1. Unter **Einstellungen → Geräte & Dienste → Reolink Direct** das Gerät öffnen. **Personen jetzt prüfen** drücken. Beim ersten Mal kann der Modellabruf etwas dauern.
2. Ein Bild ohne Personen und dann ein Bild mit einer oder zwei sichtbaren Personen prüfen. Vergleiche die Zahl mit der Szene. Zwei Rahmen in der Reolink-App liefern der Integration noch keine Personenzahl.
3. Für regelmäßige Prüfungen im Seitenmenü **Reolink Direct → Erkennung** das Intervall einstellen und übernehmen. Der Wert gilt pro Kamera bzw. Kanal.
4. Beobachte **Personen im Bild**. Bei einer Automatisierung zur Anwesenheit auch die Zustände `unknown` und `unavailable` berücksichtigen. Ein fehlgeschlagener Abruf liefert keine zuverlässige Null.

Die Schaltfläche **Personen jetzt prüfen** ruft ein einzelnes Hauptbild ab. **Personen im Bild** zeigt die geschätzte Anzahl und **Person im Bild** meldet mindestens eine erkannte Person. Bei einem vorübergehenden Abruffehler wiederholt die Integration den Abruf einmal innerhalb von 35 Sekunden. Scheitert die automatische Abfrage erneut, bleibt das letzte Ergebnis bis zu seinem ursprünglichen Ablauf gültig. Ein manueller Fehler setzt die Werte sofort auf unverfügbar. Erfolgreiche Ergebnisse gelten mindestens 120 Sekunden, bei längeren Intervallen bis 45 Sekunden nach der nächsten geplanten Prüfung.

## Prüfintervall wählen

| Sekunden | Verhalten |
| ---: | --- |
| 0 | Automatik aus (Voreinstellung). Der Knopf funktioniert weiter. |
| 60 | Jede Minute, beispielsweise für eine Kamera mit Netzteil. |
| 300 | Alle fünf Minuten, beispielsweise für die Argus im Akkubetrieb. |

Gültig sind 0 bis 86400 Sekunden in 10er-Schritten. Home Assistant stellt den Wert nach einem Neustart wieder her. Nach dem Ändern startet der Timer mit dem neuen Intervall. Ein manueller Abruf startet ihn ebenfalls neu. Eine laufende Prüfung darf fertig werden. Pro Kamera läuft höchstens eine Prüfung gleichzeitig. Bei Überziehung wartet die Kamera mindestens zehn Sekunden nach dem Abschluss. Die lokale Modellberechnung erfolgt für alle Kameras nacheinander. Bei mehreren Kameras können sich dadurch Auswertungen verzögern.

Eine zusätzliche Zeitautomation ist überflüssig. Jeder Bildabruf kann die Kamera aufwecken. Bei Akkubetrieb den Verbrauch beobachten. Kurze Besuche zwischen zwei Bildern können unentdeckt bleiben.

Beim ersten Aufruf lädt Home Assistant einmalig das [YOLOX-Modell aus dem OpenCV Zoo](https://github.com/opencv/opencv_zoo/tree/main/models/object_detection_yolox) (Apache 2.0, ca. 36 MB) von media.githubusercontent.com, prüft SHA-256 und speichert die Gewichte lokal. Die Bildauswertung läuft mit NumPy auf der CPU. Die Integration speichert hierbei keine Kamerabilder und sendet keine Bilder an den Modellanbieter. Für die Installation wird eine kompatible NumPy-Version benötigt. Bei eingeschränkter Internetverbindung muss die Modelldatei vorab unter /config/.storage/reolink_direct_models/yolox-2022nov.onnx vorhanden sein.

## Entitäten und Ereignisse

Jeder Eintrag erzeugt ein Gerät mit Modell und Firmware. Die Kanäle eines Hosts teilen sich dieses Gerät. Die verfügbaren Entitäten ergeben sich aus den gemeldeten Fähigkeiten der Firmware. Einstellungen wirken direkt auf die Kamera und damit auch auf andere Clients.

| Plattform | Funktion | Voraussetzungen und Grenzen |
| --- | --- | --- |
| Kamera | Hauptbild und Vorschau, jeweils als Einzelbild und gegebenenfalls Livevideo | Für Livevideo muss die Kamera RTSP bereits anbieten und aktiviert haben. |
| Binärsensor | Bewegung, Person, Fahrzeug, Tier, Gesicht und weitere gemeldete Klassen | Die Kamera analysiert das Bild. Ereignisse benötigen eine funktionierende Übertragung. |
| Sensor | Akkustand in Prozent | Unterstützte Akkumodelle |
| Schalter | PIR-Sensor, Infrarotlicht, Status-LED | Nur bei gemeldeter Unterstützung |
| Zahl | PIR- und KI-Empfindlichkeit je verfügbarer Klasse | Bereich 1 bis 100. Vor Änderungen den bisherigen Wert festhalten. |
| Auswahl | Bildrate und Bitrate für Haupt- und Nebenstream | Die Kamera liefert die zulässigen Werte. Änderungen können laufende Streams unterbrechen. |

Das Gerät zeigt die tatsächlichen Entitäts-IDs unter **Einstellungen → Geräte & Dienste → Reolink Direct**. Für eine Automation als Auslöser die gewünschte Personen- oder Tierentität auswählen und den Wechsel von aus auf ein verwenden. Mit einem realen Ereignis kontrollieren, dass die Entität wieder auf aus wechselt.

**Beispiel für einen Bewegungsmelder** · Erstelle in Home Assistant eine Automation mit einem Zustandsauslöser für die tatsächliche Bewegungsentität. Wähle den Wechsel von **Aus** nach **Ein** und zunächst eine Benachrichtigung als Aktion. Prüfe den Verlauf nach einem Durchgang. Für eine schnelle Reaktion ist ein zuverlässig eintreffendes Kameraereignis sinnvoll, für eine dauerhafte Zählung das Abfrageintervall.

## Bildtests wiederholen

Unter `tests/fixtures` liegen 18 synthetische Szenen mit Personen in unterschiedlichen Größen, Verdeckungen, Nachtbildern und menschenleeren Räumen. Jede PNG-Datei enthält sechs Ansichten. Die gleichnamige JSON-Datei legt die Zielobjekte je Ansicht von links oben nach rechts unten fest. Pro Ziel folgen auf den englischen Klassenschlüssel die Pixelkoordinaten der linken oberen und rechten unteren Ecke innerhalb der Ansicht.

Aus dem Repository mit Python, NumPy und Pillow ausführen. `YOLOX_TEST_MODEL` auf die lokale Kopie der [YOLOX-Gewichte](https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models/object_detection_yolox/object_detection_yolox_2022nov.onnx) setzen. Der Test prüft die Prüfsumme und verwendet den Code der Integration.

```powershell
$env:YOLOX_TEST_MODEL = 'C:/Modelle/yolox.onnx'
python -B -m unittest discover -s tests -p test_camera_frames.py -v
```

Der Test wertet die Ausgangsgröße und zwei komprimierte Varianten mit 320 und 160 Pixeln Breite aus. Ein Treffer braucht dieselbe Klasse und mindestens 30 Prozent Schnittfläche im Verhältnis zur Vereinigungsfläche der beiden Rahmen. Jeder Rahmen zählt einmal. Zusätzliche Personen lassen den Test fehlschlagen. Bei Gegenständen wird geprüft, ob die ausgewählten Zielobjekte erkannt wurden. Weitere sichtbare Einrichtungsgegenstände sind nicht vollständig annotiert.

In der Ausgangsgröße müssen alle markierten Ziele gefunden werden. Bei den kleinen Varianten gelten Mindestwerte, weil Verdeckung und Kompression Bilddetails zerstören. Das Protokoll nennt jeden verfehlten Treffer. Mit `REOLINK_TEST_SCENES` kann zusätzlich eine lokale JSON-Datei mit passender PNG-Datei für sechs private Szenen angegeben werden. Die Tests erzeugen keine Ereignisse in Home Assistant.

### Personen nach Bildgröße auswerten

Für einen Vergleich mehrerer Serien die JSON-Dateien direkt übergeben. Die Testbilder und Markierungen können außerhalb des Repositorys liegen. Alle Personen vor der Auswertung markieren. Bei einer leeren Szene ist `targets` eine leere Liste.

```powershell
python -B tests/test_camera_frames.py ../Bildtests/innen.json ../Bildtests/aussen.json
```

Der Bericht wertet die sichtbare Höhe des Personenrahmens relativ zum Bild aus. **Klein** bedeutet unter 20 Prozent, **mittel** 20 bis unter 50 Prozent und **groß** mindestens 50 Prozent. Eine verdeckte Person in der Nähe kann dadurch als klein zählen. Der Bericht misst keine Entfernung in Metern.

Die vier Durchläufe verwenden Ausgangsgröße, 640, 320 und 160 Pixel Breite bei JPEG-Qualität 90, 75, 45 und 35. `people` zählt räumlich zugeordnete Personen, `extra` zusätzliche Rahmen und `blank alarms` Szenen mit Fehlalarm unter allen Szenen ohne Personen. Dieser Vergleich meldet auch Fehler in sehr kleinen Bildern, ohne feste Mindestwerte zu verlangen. Für den automatischen Regressionstest gilt weiterhin der obige Aufruf mit `unittest`.
