# Geräusche, Rufe und Wörter erkennen

[Startseite](../README.md) · [Installation](installation.md) · [Bedienung](panel.md) · [Erkennung](erkennung.md) · [Räume](raum.md) · [Fehlerhilfe](betrieb.md)

## Zuerst die Tonquelle prüfen

1. Öffne **Reolink Direct → Audio** und wähle den Kanal. Deaktiviere für einen ersten Test die Worterkennung.
2. Wähle eine Quelle mit Ton und aktiviere die Audioanalyse. **Audio speichern** lädt den Geräteeintrag für alle seine Kanäle neu.
3. Beobachte den Pegel bei normaler Raumlautstärke. Teste zunächst nur einen Melder. Wähle für den ersten Test niedrige Wiedergabelautstärken und vermeide eine echte Alarmsirene.
4. Kontrolliere den zugehörigen Binärsensor auf der Geräteseite. Passe die Schwelle erst nach einem positiven und einem negativen Beispiel an.

Unter **Seitenleiste → Reolink Direct → Audio** die Audioanalyse pro Gerät einschalten und die gewünschten Melder aktivieren. Der Hauptschalter ist bei der Installation aus. Beim Abschalten bleiben die Einstellungen erhalten. Ein Treffer schaltet den jeweiligen Binärsensor für fünf Sekunden ein, weitere Treffer verlängern die Zeit. Für Automationen den Wechsel von **Aus** auf **Ein** verwenden.

**Tonquelle:** Standardmäßig liest FFmpeg den RTSP-Nebenstream der Kamera per TCP mit Ton. Die Argus 3 Pro liefert im Einzelbetrieb nur Bilder. Bei Einzelkameras kannst du unter **Andere Tonquelle** eine zweite Kamera im selben Raum auswählen. Diese muss Home Assistant einen RTSP-Stream mit Ton bereitstellen. Alle Audiomelder des Geräts beziehen sich dann auf diese Quelle. Der Stream bleibt bei aktiver Analyse geöffnet. Nach einem Verbindungsfehler werden die Sensoren unverfügbar und die Integration versucht es nach 60 Sekunden erneut.

## Melder und Startwerte

| Melder | Startwerte und Bedeutung |
| --- | --- |
| Geräusch | 10 dB Anstieg über den typischen Hintergrund der letzten fünf Sekunden, mindestens −52 dBFS, für 200 ms. Für kurze Geräusche die Dauer auf 1 Schritt reduzieren. |
| Lauter Ruf | Mindestens −18 dBFS für 400 ms. Bei Fehlalarmen z. B. −12 dBFS oder 6 Schritte einstellen. Mit Stimmfilter müssen in mindestens der Hälfte der Messschritte ein Grundton und zwei passende Obertöne auftreten. Auch Musik kann auslösen. |
| Sirene | Ab −40 dBFS, zwei Zyklen in acht Sekunden. Die lokale Frequenzanalyse sucht wiederholt wechselnde Töne zwischen 360 und 2000 Hz mit mindestens 180 Hz Abstand. Ein gleichbleibender Warnton löst diesen Melder nicht aus. |
| Wörter und Sätze | [Whisper](https://www.home-assistant.io/integrations/whisper/) und [Wyoming](https://www.home-assistant.io/integrations/wyoming/) einrichten. Worterkennung aktivieren, Dienst und gesprochene Sprache wählen. Bis zu 20 Begriffe à 60 Zeichen, z. B. **Hilfe, Mama, komm bitte**. Jeder Begriff erhält einen Sensor. **Nachhilfe** löst **Hilfe** nicht aus. |

Der **Audiopegel** ist bei laufender Analyse direkt im Tab **Audio** sichtbar. dBFS bezeichnet den digitalen Pegel, 0 ist Vollaussteuerung. Ein Dauerschritt entspricht 100 ms. Die Sprachwahl für die Erkennung ist unabhängig von der Oberfläche.

## Datenschutz und Grenzen

Die Analyse verarbeitet Ton im RAM. Nur die aktive Worterkennung sendet Tonabschnitte mit kurzem Vorlauf von höchstens sieben Sekunden Gesamtlänge an den gewählten Wyoming-Dienst. Während einer laufenden Anfrage können weitere Abschnitte entfallen. Die Integration speichert keine Audiodateien oder vollständigen Transkripte. Suchbegriffe sind in den Einstellungen und Entitätsnamen sichtbar. Wortmelder werden nach der ersten erfolgreichen Transkription verfügbar. Die Erkennung kann Treffer verpassen oder Fehlalarme auslösen.

**Funktionsprüfung:** Den Pegel bei Raumruhe prüfen. Kurz klatschen, einmal länger laut rufen und ein Suchwort sowie ein ähnlich klingendes anderes Wort sprechen. Für die Sirene einen leisen Testton mit wechselnder Tonhöhe verwenden. Die Sensoren anschließend im Verlauf vergleichen.

Eine Kamera mit fehlendem Audiostream lässt sich weiterhin für Bildprüfungen verwenden. Für die Tonanalyse ist entscheidend, welches Mikrofon der ausgewählte Stream tatsächlich liefert. Die Erkennung eignet sich als Zusatzinformation. Verwende sie bei sicherheitskritischen Alarmen nur ergänzend.
