# Reolink Direct im Dashboard

[English](dashboard-en.md) · [Installation](installation.md) · [Raum einmessen](raum.md)

Ab v0.20.0 registriert die Integration beide Karten selbst. Nach dem Update Home Assistant neu starten und das Dashboard neu laden. Unter **Dashboard bearbeiten → Karte hinzufügen** nach „Reolink Direct“ suchen. Fehlen die Karten, die Seite im Browser vollständig neu laden.

## Videokarte

1. **Reolink Direct · Kamera** wählen. Im Editor den Eintrag mit gewünschtem Kanal und Stream auswählen. Die Vorschau im Dashboard-Editor folgt den Einstellungen. Für Mobilgeräte zuerst den Nebenstream probieren.
2. **Einzelbild** oder **Livebild** als Startansicht festlegen. Titel, Bedienelemente, Erkennungsrahmen und Modellwert sind getrennt schaltbar. Speichern.
3. Das Bild antippen oder mit Tab und Enter öffnen. In der vergrößerten Ansicht stehen die Bedienelemente auch bei kompakter Darstellung zur Verfügung. Erneutes Antippen oder Escape schließt das Fenster.
4. Über **Steuerung** die verfügbaren Richtungen, Zoom, Positionen und Startposition öffnen. Für manuelle Bewegungen die Taste gedrückt halten. Loslassen, Abbruch, Fokusverlust oder Ausblenden sendet einen Stopp. Der Server beendet jeden Richtungs- oder Zoombefehl nach spätestens 1,8 Sekunden und wiederholt bei Bedarf den Stopp. Bei Netzwerkausfall zur Kamera kann das Eintreffen eines Befehls nicht garantiert werden. Voreinstellungen sind eigenständige Zielbefehle.

Alternativ die Kamera-Entität der gewünschten Qualität einsetzen. Die YAML-Beispiele enthalten ausschließlich Platzhalter.

```yaml
type: custom:reolink-direct-video
entity: camera.beispiel_standardauflosung
start: still
title: true
controls: true
marks: true
scores: true
```

**Zeitbezug** · Für eine aktuelle Auswertung das Einzelbild aktualisieren. Die lokale Analyse verwendet genau dieses Bild und berücksichtigt [Ausschlussbereiche](erkennung.md#ausschlussbereiche). Die cyanfarbenen Rahmen stammen vom lokalen Modell. Sein Prozentwert beschreibt die Zuversicht des Modells. Die Kamerameldungen erscheinen separat als Klassenhinweise. Die gegenwärtige Kamera-Schnittstelle liefert keine diesem Einzelbild zuordenbaren nativen Rechtecke. Der Liveplayer liefert keinen gemeinsamen Zeitbezug mit der lokalen Auswertung. Deshalb zeigt die Karte das Video ohne aufgesetzte Einzelbildrahmen. Ein Wechsel des Kanals, eine erkannte Schwenkbewegung oder ein Alter von 60 Sekunden verwirft die Markierungen.

**Zugriff und Akku** · Die Karte prüft das Leserecht der jeweiligen Kamera-Entität. PTZ erfordert zusätzlich das Steuerrecht. Für das Livebild einer Akkukamera gelten das Leserecht des Dauerstreams, dessen gewählte Stromregel und die Reserve. Eine Akkukamera liefert ihr Einzelbild erst nach Anforderung und oberhalb der Reserve. Das Dashboard aktiviert keinen Dauerstream und ändert kein Intervall. Bei einem Verbindungsfehler **Erneut versuchen** wählen. Die Karte beendet beim Ausblenden ihre Wiedergabe. Andere Ansichten und der konfigurierte Dauerstream bleiben unabhängig.

## Grundriss

1. Unter **Räume** die Kamera und den Kanal auswählen. Die [Bodenfläche einmessen](raum.md), speichern und mindestens einmal prüfen.
2. **In anderen Grundrissen anzeigen** öffnen. Einen vorhandenen NeonPlan-Plan, NextFloor oder **Eigener Grundriss** auswählen. Etage und gegebenenfalls Zielraum wählen. Für einen eigenen Plan den Namen, die Etage und die Bildmaße angeben.
3. Im Zielplan **A** und **B** nacheinander antippen. Standardmäßig ist A die linke obere Ecke der eingemessenen Fläche, B die rechte obere. Andere gemeinsame Punkte unter **Punkte und Koordinaten** eingeben. Weit auseinanderliegende, eindeutig erkennbare Ecken eignen sich am besten.
4. Die gestrichelte Fläche, Drehung und den Maßstab kontrollieren. Unter **Testpunkt** eine dritte bekannte Stelle im Kameragrundriss eingeben. Der violette Punkt T muss auf der entsprechenden Stelle im Zielplan liegen. Bei Abweichungen A und B, die Bildmaße und die Einmessung kontrollieren. Ein gespiegelter Plan erfordert eine korrigierte Vorlage.
5. Objektklassen und maximale Anzeigedauer wählen. Sie sollte länger als Bildabstand plus Auswertungszeit sein. **Zuordnung speichern**. Unter **Dashboard-Beispiel** die passende Konfiguration mit der tatsächlichen Sensor-ID kopieren.
6. Im Dashboard **Reolink Direct · Grundriss** hinzufügen und einen oder mehrere Markersensoren derselben Etage wählen. Die Ziffern entsprechen den Treffern in der Liste. Für eine andere Etage eine zweite Karte anlegen.

Für ein eigenes Planbild dieselben Seitenverhältnisse verwenden wie im Editor. Das Bild unter `/local/` ist optional. Wähle dafür nur Dateien, die du über diesen Pfad bereitstellen möchtest. Alternativ die Karte ohne Hintergrundbild verwenden. Die optionale Liste `classes` filtert die Anzeige zusätzlich.

```yaml
type: custom:reolink-direct-plan
entities:
  - sensor.beispiel_grundrissmarker
image: /local/etage.png
classes: [person, dog, cat]
```

### NeonPlan 3D

[Mastershort/neonplan3d v4.3.2](https://github.com/Mastershort/neonplan3d/tree/v4.3.2) wurde über die [Lesezugriffe für Planliste und Gebäude](https://github.com/Mastershort/neonplan3d/blob/v4.3.2/custom_components/neonplan3d/websocket.py) geprüft. Die Karte zeichnet die tatsächlichen Raumumrisse der gewählten Etage in einer eigenen Draufsicht. Der Editor erzeugt einen vertikalen Stapel aus der NeonPlan-3D-Karte und der Markeransicht. Die 3D-Szene und die gespeicherten Gebäudedaten bleiben unverändert.

```yaml
type: vertical-stack
cards:
  - type: custom:neonplan3d-card
    plan: main
    floor: floor_eg
  - type: custom:reolink-direct-plan
    entities:
      - sensor.beispiel_grundrissmarker
```

### NextFloor

[therealMRBK/NextFloor v0.39.10](https://github.com/therealMRBK/NextFloor/tree/v0.39.10) wurde anhand des [Gebäudeformats](https://github.com/therealMRBK/NextFloor/blob/v0.39.10/custom_components/nextfloor/schema.py) und der [Plugin-API v1](https://github.com/therealMRBK/NextFloor/blob/v0.39.10/docs/plugins.md) mit simulierten Antworten im Browser geprüft. Eine Liveinstallation stand für diesen Test nicht zur Verfügung.

Die Grundrisskarte liest die Etage über `nextfloor/building/get`. Optional die Datei [nextfloor.js](../custom_components/reolink_direct/nextfloor.js) nach `/config/www/reolink-direct/nextfloor.js` kopieren. In NextFloor unter **Erweiterungen → Plugins** den Pfad `/local/reolink-direct/nextfloor.js` hinzufügen. Wenn ein Zielraum zugeordnet ist, erscheint darin beim Öffnen des Raumpanels eine zusätzliche Markeransicht. Die Erweiterung verschiebt keine 3D-Figuren.

## Daten für andere Dashboards

| Datenquelle | Position und Einheit |
| --- | --- |
| Objektpositionen → `positions[].image_x_pct`, `image_y_pct` | Untere Mitte des Erkennungsrahmens im Kamerabild, 0–100 % |
| Objektpositionen → `positions[].floor` | X und Y im eingemessenen Rechteck, Meter oder relative Prozent. Ohne gültige Projektion leer |
| Grundrissmarker → `markers[]` | `x_pct`, `y_pct` im Zielplan, `type`, `confidence` von 0 bis 1 und `timestamp` in UTC |

Alle Koordinaten beginnen links oben. X wächst nach rechts, Y nach unten. Der Sensor nennt `camera`, `channel` (ab 0), `room`, `plan`, `floor`, `room_id`, `width`, `height`, `bounds` und `ttl`. Bei importierten Etagen ist `bounds` die linke obere Ecke des umschließenden Rechtecks. Die Plankoordinate ist `bounds[0] + width * x_pct / 100`, für Y entsprechend. Die Zuordnung verwendet Verschiebung, Drehung und einheitlichen Maßstab.

Der Zustand zählt sichtbare Marker dieses Kanals. Bei überschneidenden Kameras kann dieselbe Person mehrfach vorkommen. Ein fehlerfreier leerer Scan entfernt alle Marker sofort. Bei Ausfall kennzeichnen `stale` und gestrichelte Marker alte Treffer bis zum Ablauf der Dauer ab Bildempfang. Bei unklarer Perspektive mit aktiver Prüfung, einer geänderten Bodenfläche oder ungültigen Koordinaten werden keine Positionen geschätzt. Prüfe nach einem Umbau die Zuordnung erneut. Die Karte selbst fordert keine Kamerabilder an.

## Reproduzierbarer Test

Im Repository `python -B -m unittest discover -s tests -p test_plan.py` ausführen. Für den Browsertest `node tests/dashboard.cjs /pfad/zu/chromium` verwenden. Die simulierte Etage erfordert weder Anmeldedaten noch eine Kamera.

Der Projektionstest dreht die Fläche um 90° und verschiebt sie. Für einen Plan von 200 × 100 mit A bei (50 %, 20 %) und B bei (50 %, 60 %) werden (0, 0), (2, 0) und (1, 1) zu (50 %, 20 %), (50 %, 60 %) und (40 %, 40 %). Die Rundung auf drei Nachkommastellen ergibt pro Achse maximal 0,0005 Prozentpunkte Abweichung vom Rechenergebnis. Die reale Genauigkeit hängt zusätzlich von der Kamera, der Einmessung und der Sichtbarkeit der Objektunterkante ab.
