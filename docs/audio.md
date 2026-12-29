# Geräusche, Rufe und Wörter erkennen

[Startseite](../README.md) · [Installation](installation.md) · [Bedienung](panel.md) · [Erkennung](erkennung.md) · [Räume](raum.md) · [Fehlerhilfe](betrieb.md)

## Akkukamera ohne RTSP

Öffne **Audio → Live-Ton starten** für die ausgewählte Kamera. Der lokale Baichuan-Stream liefert Bild und Ton gemeinsam. Die Integration verwirft die Videodaten und dekodiert die Audiospur in Home Assistant. Die Wiedergabe endet bei **Ton stoppen**, beim Tab- oder Kamerawechsel und beim Verlassen der Seite. Das Einschalten benötigt ein Administratorkonto und eine direkt erreichbare Kamera. Die Funktion ist abhängig von Firmware und Audioformat.

Für den Pegelverlauf und die Melder die eigene Quelle **Eigenes Mikrofon (Baichuan)** wählen, die Analyse einschalten und speichern. Live-Wiedergabe und Analyse nutzen einen gemeinsamen Eingang. Eine gespeicherte externe Tonquelle hat für die Analyse Vorrang. Beim Mithören wird das Mikrofon der ausgewählten Kamera verwendet.

**Akku:** Wähle unter **Kamera → Akku-Livebild** den Strommodus und die Akkugrenze. Aktiviere unter **Audio → Tonquelle und Analyse** das eigene Mikrofon und die Audioanalyse und speichere. Die Analyse läuft mit dem freigegebenen Dauerbild. Bei ausgeschaltetem Dauerbild, fehlender Versorgung, unterschrittener Akkugrenze oder fehlenden Messwerten pausiert sie und zeigt den Grund im Pegeldiagramm. Sobald das Bild zurückkehrt, beginnt die Analyse automatisch wieder. Eine andere Tonquelle arbeitet unabhängig. Zum kurzen Prüfen genügt **Live-Ton starten**.

## Pegelverlauf lesen

Unter **Audio** zeigt das Panel den aktuellen Pegel und die Spitze der letzten 60 Sekunden. Jeder Balken steht für den höchsten 100-ms-Effektivpegel einer Sekunde. Die Skala reicht von −96 bis 0 dBFS. Werte näher an 0 sind lauter. Die Messung bezieht sich auf den digitalen Stream und liefert keinen kalibrierten Schalldruckpegel.

Vergleiche einige Sekunden Raumruhe mit einem Ruf. Verschiebe die Rufschwelle über den üblichen Hintergrundpegel und unter die typischen Rufe. Die gestrichelte Linie folgt der Eingabe. Erst nach **Audio speichern** gilt der Wert für die Erkennung. Dauer und Sprachfilter wirken zusätzlich.

Home Assistant hält pro aktivem Kanal höchstens 60 Sekundenwerte im Arbeitsspeicher. Die Anzeige aktualisiert sich etwa alle zwei Sekunden, während der Audio-Tab sichtbar ist. Fehlende Daten bleiben als Lücke sichtbar. Der Verlauf öffnet keinen weiteren Stream. Bei externer Tonquelle zeigt er den Pegel dieses Mikrofons.

## Haus und Hof

Unter **Audio → Haus und Hof · Geräuscherkennung** kannst du zehn Melder einzeln auswählen. Schalte **Audioanalyse aktivieren** ein und speichere mit **Audio speichern**. Alle neuen Melder sind anfangs ausgeschaltet. Pro ausgewähltem Geräusch und Kanal entsteht ein Binärsensor. Er bleibt nach dem letzten Treffer fünf Sekunden aktiv. Für Benachrichtigungen verwende den Zustandswechsel von Aus auf Ein.

- **Eingang** · Türklingel, Klopfen, Schritte, Splittern und Glasbruch
- **Familie und Tiere** · Babyweinen, Hundebellen, Katzenmiauen
- **Hof** · Motorstart und Autohupe
- **Warnsignal** · Rauchmelderton. Die Erkennung kann Warnungen verpassen und ersetzt keinen Rauchmelder.

Beginne mit dem Modellwert 35. Erhöhe ihn bei Fehlalarmen, senke ihn bei verpassten Ereignissen. Der Wert ist keine kalibrierte Wahrscheinlichkeit. Miauen kann wie Babyweinen klingen. Nach erkanntem Miauen unterdrückt die Analyse Babyweinen für zwei Sekunden. Auch gleichzeitige Geräusche können dadurch entfallen. Glasbruch erfasst auch splitterndes Geschirr. Teste mit üblichen Umgebungsgeräuschen deiner Kamera.

Beim ersten Einsatz lädt Home Assistant das [YAMNet-Modell](https://huggingface.co/mydubber-org/yamnet-onnx) (16 MB, Apache 2.0) und prüft SHA-256. Danach läuft die Erkennung lokal mit ONNX Runtime. Sie nutzt den vorhandenen Tonstream und wertet alle 0,5 Sekunden rund eine Sekunde Ton im Arbeitsspeicher aus. Zum Modellanbieter gelangen keine Tonaufnahmen. Die separate Worterkennung hat ihre eigene Datenübertragung. Der Pegel zeigt den Modellstatus an. Bei fehlgeschlagenem Download wird nach einer Minute erneut versucht. Bei einer Argus bleibt der Akkuschutz aktiv.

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
