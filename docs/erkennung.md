# Erkennung, Zählung und Automationen

[Startseite](../README.md) · [Installation](installation.md) · [Bedienung](panel.md) · [Audio](audio.md) · [Räume](raum.md) · [Fehlerhilfe](betrieb.md)

## Welcher Sensor passt zur Aufgabe?

| Frage | Entität | Datenquelle |
| --- | --- | --- |
| Hat die Kamera eine Person gemeldet? | **Person** | Ereignis der Kamera |
| Ist auf dem zuletzt geprüften Bild eine Person zu sehen? | **Person im Bild** | Lokale Bildprüfung |
| Wie viele Menschen sind sichtbar? | **Personen im Bild** | Lokale Zählung auf einem Einzelbild |
| Wo befinden sich die Treffer? | **Grundriss** mit den Attributen `positions` und `zones` | [Eingemessene Bodenfläche](raum.md) |

## Personenzählung ausprobieren

1. Unter **Einstellungen → Geräte & Dienste → Reolink Direct** das Gerät öffnen. **Personen jetzt prüfen** drücken. Beim ersten Mal kann der Modellabruf etwas dauern.
2. Ein Bild ohne Personen und dann ein Bild mit einer oder zwei sichtbaren Personen prüfen. Vergleiche die Zahl mit der Szene. Zwei Rahmen in der Reolink-App liefern der Integration noch keine Personenzahl.
3. Für regelmäßige Prüfungen im Seitenmenü **Reolink Direct → Erkennung** das Intervall einstellen und übernehmen. Der Wert gilt pro Kamera bzw. Kanal.
4. Beobachte **Personen im Bild**. Bei einer Automatisierung zur Anwesenheit auch die Zustände `unknown` und `unavailable` berücksichtigen. Ein fehlgeschlagener Abruf liefert keine zuverlässige Null.

Die Schaltfläche **Personen jetzt prüfen** ruft ein einzelnes Hauptbild ab. **Personen im Bild** zeigt die geschätzte Anzahl und **Person im Bild** meldet mindestens eine erkannte Person. Bei Abruffehlern werden beide Werte unverfügbar. Erfolgreiche Ergebnisse gelten mindestens 120 Sekunden, bei längeren Intervallen bis 45 Sekunden nach der nächsten geplanten Prüfung. Der separate Sensor **Person** gibt weiterhin ausschließlich die Ereignismeldung der Kamera wieder.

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
