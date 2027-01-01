# Räume einmessen und Treffer auf dem Grundriss anzeigen

[Startseite](../README.md) · [Installation](installation.md) · [Bedienung](panel.md) · [Erkennung](erkennung.md) · [Audio](audio.md) · [Fehlerhilfe](betrieb.md)

## Welche Methode passt?

| Ausgangslage | Vorgehen |
| --- | --- |
| Sichtbarer Boden, keine Maße bekannt | Automatischen Vorschlag prüfen und relative Positionen wählen. |
| Rechteck mit bekannten Maßen | Vier Bodenecken markieren und die Seiten in Metern eingeben. |
| Montagehöhe, Neigung und Bildwinkel bekannt | Geometrie schätzen und mit einem gemessenen Rechteck vergleichen. |

Als Administrator in der Seitenleiste **Reolink Direct → Räume einmessen** öffnen. Bei Bedarf nach dem Update den Browser neu laden. Jede in Reolink Direct eingerichtete Kamera hat eine eigene Einmessung. Bei mehreren Kanälen den passenden Kanal auswählen.

## Objektiv und Montage pro Kamera

In **Räume einmessen** die Kamera auswählen. In der Kachel **Kamerabild und Bodenfläche** direkt über dem Bild auf **Kamerabild laden** tippen. Danach kannst du die Bodenecken im Bild markieren. Modell und Hardware kommen vom Gerät. Ein Hinweis auf die Megapixelzahl in der Hardwarekennung hat bei der Argus 3 Pro und der E1 Zoom Vorrang vor der Auflösung des abgerufenen Standbilds. Der Profilvorschlag verwendet lokal hinterlegte Herstellerangaben. Bitte vor der Übernahme die genaue Variante, die Blickrichtung und den Bildausschnitt prüfen. Alle Werte bleiben ein Entwurf, bis die Einmessung gespeichert wird.

1. **Höhe der Linse** senkrecht vom Boden bis zur Objektivmitte in Metern messen. Die **Neigung nach unten** bezieht sich auf die waagerechte Blickrichtung (0°), direkt nach unten sind es 90°. Alternativ den Abstand vom Lot unter der Kamera zum Bodenpunkt am mittleren Fadenkreuz messen. **Neigung übernehmen** berechnet den Winkel mit atan2(Höhe, horizontalem Abstand). Das funktioniert nur bei sichtbarem Boden in der Bildmitte.
2. **Automatisch einmessen** schlägt vier Punkte vor. Mit Höhe, Neigung und beiden Bildwinkeln schneidet die Software die Sehstrahlen mit der Bodenebene und passt ein Rechteck innerhalb der vorgeschlagenen Bodenfläche ein. Die vier neu projizierten Ecken und die geschätzten Seiten in Metern vor dem Speichern kontrollieren. Dasselbe funktioniert über **Maße aus vier Ecken schätzen** mit manuell gesetzten Punkten. Ohne Montageangaben bleiben relative Einmessungen und gemessene Seiten möglich.
3. **Maße vergleichen**: Die vier Ecken eines abgemessenen Rechtecks auf dem Boden markieren. Breite 1–2 und Tiefe 2–3 eintragen und vergleichen. Der Vergleich lässt die gemessenen Maße stehen. Diese haben für die Positionsberechnung auf dem Plan Vorrang. Zusätzlich eine unabhängige Bodenmarkierung im Grundriss kontrollieren. Ein geometrisch stimmiges Rechteck allein beweist keine richtige Skalierung.
4. **Speichern** hält Objektivprofil, Bildwinkel, Höhe, Neigung, Drehung und Randkorrektur je Kamera und Kanal fest. Frühere Grundrisse sind weiterhin ohne Montageangaben nutzbar. Es werden keine Zoom- oder Motoreinstellungen der Kamera verändert.

**Herstellerprofile** (horizontal × vertikal): [RLC-830A](https://reolink.com/product/rlc-830a/) 88° × 46°, [CX410](https://reolink.com/product/cx410/) und [CX410W](https://reolink.com/product/cx410w/) 89° × 46°, [RLC-811A](https://reolink.com/product/rlc-811a/) 105° × 55° bis 31° × 17°, [E1 Zoom 5 MP](https://cdn.reolink.com/files/docs/specs/E1-Zoom-IP-Camera-Specifications.pdf) 98° × 75° bis 48° × 37°. Für die E1 Zoom mit abweichenden Datenblättern das eigene Profil nutzen. Bei Zoom prüft die Integration verfügbare Motorpositionen an den Endpunkten. Zwischenpositionen erfordern eigene Bildwinkel, da Motorstellung und Brennweite nicht zwingend linear zusammenhängen.

Die [Argus 3 Pro mit 4 MP](https://reolink.com/blog/argus-3-ultra-vs-argus-3-pro/) ist mit 122° diagonal angegeben. Das Profil leitet die beiden Winkel mit einer Lochkamera-Näherung für quadratische Pixel aus dem Seitenverhältnis ab. Die [5-MP-Variante](https://reolink.com/product/argus-3-pro/) hat 105° × 55°. Die aktuelle Auflösung ist ein Hinweis auf die Variante. Unbekannte Objektive, Zwischenzooms und abweichende Zuschnitte können über **Eigene Bildwinkel** eingetragen werden. Die Brennweite allein reicht ohne aktive Sensorgröße und Beschnitt für die Projektion nicht aus.

**Genauigkeit verbessern:** Große Rechtecke auf ebenem Boden nahe der Bildmitte bevorzugen. Kamera möglichst gerade montieren und nicht über den Horizont hinaus markieren. Die Anzeige nennt die Abweichung gegenüberliegender Kanten, die Wirkung von 1° weniger Neigung und Hinweise zu Bildrand, Zoom und PTZ. Eine hohe Empfindlichkeit gegenüber dem Winkel spricht für nähere Punkte. Die Randkorrektur ist ein optionaler, dimensionsloser radialer Näherungswert; erst anhand mehrerer bekannter Strecken anpassen. Sie wird auf Ecken und Treffer gleichermaßen angewendet. Verdeckungen, Verzeichnung und Perspektive begrenzen die Genauigkeit. Nach Schwenken, Zoom oder Änderung der Montage neu einmessen.

## Automatisch einmessen

**Automatisch einmessen** lädt einmalig ein Kamerabild und sucht lokal anhand von Farbe, Helligkeit und Oberflächenstruktur eine zusammenhängende Fläche im unteren Bildbereich. Der Vorschlag umfasst ein sichtbares Teilstück des Bodens. Bei verdecktem Boden, ähnlich aussehenden Möbeln oder schräger Kameramontage können die Ecken abweichen.

- Die blau markierte Fläche prüfen. Bei Bedarf **Ecke 1–4** auswählen und auf die richtige Position im Foto tippen. Bei unklaren Bildern manuell markieren. **Entwurf verwerfen** holt die gespeicherte Einmessung zurück.
- Ohne bekannte Maße ist **Relative Positionen** voreingestellt. Der Grundriss reicht pro Achse von 0 bis 100 Prozent. Auch der Radius bezieht sich auf diese normierte Fläche. So lassen sich Bereiche sofort einrichten.
- Für Meterangaben **Relative Positionen** abwählen. Die Breite 1–2 und Tiefe 2–3 des markierten Bodenrechtecks eintragen. Der Wechsel der Einheit verwirft nach Bestätigung die Bereiche im Entwurf. Bei vorhandenen Metermaßen diese nach einem neuen Vorschlag prüfen.
- Erst **Speichern** übernimmt die Einmessung pro Kamera. Mit **Jetzt prüfen** die ersten Positionen abrufen. Das Sensorattribut **coordinate_unit** liefert **%** oder **m**. Im relativen Modus bleiben **width_m** und **depth_m** leer. Vorhandene metrische Einmessungen bleiben beim Update erhalten.

## Manuell einmessen

1. In der Kachel **Kamerabild und Bodenfläche** öffnet **Kamerabild laden** ein Einzelbild. Auf dem Boden ein gut sichtbares Rechteck mit bekannten Maßen auswählen. Dafür eignet sich auch ein Teil des Raumes, zum Beispiel die Fläche zwischen vier Bodenmarkierungen.
2. Vier Ecken im Uhrzeigersinn anklicken. Punkt 1 ist im Grundriss links oben, Punkt 2 rechts oben, Punkt 3 rechts unten und Punkt 4 links unten. Breite ist die Strecke 1–2, Tiefe die Strecke 2–3. Beide in Metern eintragen. Das Bild darf perspektivisch verzerrt sein.
3. Raumname eintragen und Erkennungsarten auswählen, beispielsweise Person, Stuhl, Tisch, Hund oder Rucksack. Für einen Bereich einen eindeutigen Namen und einen Radius angeben und auf die Mitte im Plan tippen. Bis zu 20 Kreisbereiche dürfen sich überlappen.
4. **Speichern → Jetzt prüfen**. **Personen jetzt prüfen** und das vorhandene **Intervall der Personenprüfung** aktualisieren den Grundriss ebenfalls. Die bisherige Personenzahl bezieht sich weiterhin auf das ganze Bild.
5. Im Dashboard eine **Bildentitäten-Karte** (picture-entity) hinzufügen, als Entität das Bild **Grundriss** der Kamera auswählen. Die Entitäts-ID steht unter Einstellungen → Geräte & Dienste → Reolink Direct → Kamera. Das Planbild enthält ausschließlich den gezeichneten Raum und die erkannten Positionen.

Die Attribute **positions** und **zones** der Bild-Entität enthalten Treffer mit Typ, geschätzter Sicherheit, Position in Metern oder Prozent und zugehörigen Bereichen. X wächst von links nach rechts, Y von oben nach unten. Beispiel für eine Template-Bedingung mit angepasster Entitäts-ID und dem Bereich Esstisch:

```jinja
{% set areas = state_attr('image.deine_kamera_grundriss', 'zones') %}
{{ areas is mapping and 'Person' in areas.get('Esstisch', []) }}
```

Ein leeres Ergebnis bedeutet keine erkannten Treffer. Ohne aktuelle Prüfung oder nach Ablauf der Gültigkeit ist das Bild unverfügbar. Beim Speichern werden die vorige Messung und ihre Treffer ersetzt. **Einmessung löschen** entfernt nur die Geometrie und die Zuordnungen dieses Kanals.

Die Projektion schätzt die Bodenposition über die untere Mitte des Erkennungsrahmens. Verdeckungen, sitzende Personen, Gegenstände auf Möbeln und Weitwinkelverzerrung können die Position verschieben. Bereiche außerhalb der Messfläche bleiben leer. Nach einem Kameraschwenk, Zoom oder Standortwechsel erneut einmessen. Kalibrierbilder werden nur auf Anforderung an die angemeldete Admin-Oberfläche übertragen. Home Assistant speichert die Einmessung lokal. Berechtigte Nutzer der Bild-Entität können den Plan und seine Positionsdaten sehen.

## Kameraperspektive

Wenn sich die Kamera dreht oder der Zoom wechselt, können Treffer im Grundriss an der falschen Stelle erscheinen. Die optionale Prüfung vergleicht vorhandene Hauptstream-Bilder mit der Einmessung. Sie löst keine zusätzlichen Kameraabrufe aus.

1. Unter **Räume** ein gut beleuchtetes Bild mit festen Kanten in mehreren Bildbereichen laden. Die vier Bodenecken prüfen.
2. Unter **Kameraperspektive** die Option **Perspektive lokal prüfen** aktivieren. Speichern und das Ersetzen einer vorhandenen Einmessung bestätigen. Home Assistant speichert dafür nur Bildmerkmale und verfügbare Werte für Zoom, Schwenkung, Neigung und Seitenverhältnis. Die Auswahl eines neuen Bildes ist 30 Minuten gültig.
3. **Jetzt prüfen** oder die nächste reguläre Bildprüfung abwarten. Der Diagnosesensor **Kameraperspektive** gehört zum jeweiligen Kanal.

| Anzeige | Bedeutung |
| --- | --- |
| Passend (`matching`) | Die Ansicht stimmt mit der Referenz überein. Nach einer Warnung sind zwei passende Bilder nötig. |
| Prüfung nötig (`check_required`) | Drei aufeinanderfolgende Vergleiche bestätigen eine Abweichung. Über **Bodenecken prüfen** die Zuordnung kontrollieren. |
| Unbekannt (`unknown`) | Die Prüfung ist aus, es fehlt noch ein Vergleich oder das Ergebnis ist unsicher. Das Attribut `monitoring` zeigt, ob die Prüfung aktiv ist. |

Bei Dunkelheit, verdeckten Kanten oder einem völlig neuen Bildausschnitt fehlen mitunter Vergleichspunkte. Prüfe dann bei besserem Licht. Ist die neue Ansicht beabsichtigt, lade ein frisches Bild, passe die Bodenecken und das Objektiv an und wähle **Dieses Bild als neue Referenz verwenden**. Erst nach Bestätigung wird die bisherige Einmessung ersetzt.

Der Sensor **Objektpositionen** meldet `perspective_enabled`, `perspective_status` und `floor_position_reliable`. Nutze für ortsabhängige Automationen nur Ergebnisse mit `floor_position_reliable` gleich `true`. Dazu müssen sowohl das ausgewertete Bild als auch die aktuelle Ansicht zur selben Einmessung passen. Bei deaktivierter Prüfung bleibt der Wert `false`. Die Bildkoordinaten sind unabhängig von der Einmessung nutzbar.

## Kontrolle im Raum

Stelle dich nacheinander in die Mitte und nahe an die Kanten eines Bereichs. Drücke jeweils **Jetzt prüfen** und vergleiche die Position mit der erwarteten Zone. Weichen Punkte an allen vier Rändern ab, kontrolliere zuerst das gewählte Objektivprofil und den Bildausschnitt. Speichere erst nach dieser Prüfung eine neue Einmessung.

## Objektpositionen in anderen Dashboards

Für einen gemeinsamen Plan direkt in Reolink Direct öffne **Allgemein → Grundrissplaner**. Die [Anleitung mit zwei Kameras](planner.md#de) zeigt, wie du die eingemessenen Flächen zuordnest und Wege schätzen lässt.

Für einen vorhandenen Etagenplan öffne **Räume → In anderen Grundrissen anzeigen**. Die [Anleitung zur Grundrisskarte](dashboard.md#grundriss) erklärt die Ausrichtung, die beiden unterstützten Projektformate und den Sensor mit den umgerechneten Koordinaten.

Jeder Kamerakanal hat den Sensor **Objektpositionen**. Sein Zustand zählt alle Treffer der letzten lokalen Bildprüfung. Das Attribut `positions` liefert eine Liste, auch wenn mehrere Objekte denselben Typ haben. Eine leere Liste bedeutet null Treffer. Bei Fehlern oder abgelaufenen Ergebnissen wird der Sensor nicht verfügbar. Die Positionen sind aktuelle Daten und werden vom Recorder ausgenommen.

- `type` ist der sprachunabhängige Schlüssel wie `person`, `chair` oder `cat`. Die Reihenfolge gilt nur für das aktuelle Bild.
- `image_x_pct` und `image_y_pct` markieren die Mitte der Unterkante des erkannten Objekts im Kamerabild, von links oben in Prozent. `confidence` liegt zwischen 0 und 1.
- `floor.x` und `floor.y` beziehen sich auf die linke obere Ecke des Grundrisses. Das Sensorattribut `coordinate_unit` liefert `m` oder `%`. `floor.zones` enthält die Bereichsnamen. Ohne Einmessung oder außerhalb der Bodenfläche ist `floor` leer (`null`). Die Auswahl im Grundriss schränkt die Liste nicht ein.

Für eine Markdown-Karte im Dashboard die Entitäts-ID der eigenen Kamera einsetzen:

```yaml
type: markdown
title: Objektpositionen
content: |
  {% set camera = 'sensor.eg_kuche_reolink_argus_3_pro_objektpositionen' %}
  {% if not has_value(camera) %}
  Keine aktuelle Bildprüfung.
  {% else %}
  {% for hit in state_attr(camera, 'positions') or [] %}
  - **{{ hit.type }}** · Bild {{ hit.image_x_pct }} % / {{ hit.image_y_pct }} %
    {% if hit.floor %} · Raum {{ hit.floor.x }} / {{ hit.floor.y }} {{ state_attr(camera, 'coordinate_unit') }} {{ hit.floor.zones | join(', ') }}{% endif %}
  {% else %}
  Keine Objekte erkannt.
  {% endfor %}
  {% endif %}
```
