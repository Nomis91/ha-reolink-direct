# Grundrissplaner · Floor planner

[Deutsch](#de) · [English](#en)

## DE

Öffne als Administrator **Reolink Direct → Allgemein → Grundrissplaner**. Ein gemeinsamer Plan kann mehrere Etagen, Räume und Kameras enthalten. Du kannst mit einer Kamera anfangen und weitere später zuordnen.

### Einen Raum zeichnen

1. Miss pro Kamera unter **Räume** die sichtbare [Bodenfläche](raum.md) ein. Aktiviere unter **Erkennung** die automatische lokale Bildprüfung für regelmäßige Positionsdaten. Ein Kameraalarm allein enthält keinen Bodenpunkt.
2. Wähle **Grundriss anlegen → + Raum**. Gib Raumname, Ebene, Breite und Tiefe in Metern ein. Räume mit identischem Ebenennamen erscheinen zusammen.
3. Ziehe den ausgewählten Raum an seine Position oder gib **Links** und **Oben** in Metern ein. Der Nullpunkt ist oben links auf der Ebene. X steigt nach rechts, Y nach unten.
4. Wähle **Kamera hinzufügen**. Drehe die eingemessene Fläche bei Bedarf im Uhrzeigersinn. **Maße übernehmen** setzt die Größe des Raums auf die gedrehten Kameramaße und dehnt diese Kamerafläche auf den ganzen Raum aus. Bei relativer Einmessung gib die tatsächlichen Raummaße selbst ein.
5. Wähle **Plan speichern**. Über **Bearbeiten** kannst du den Plan später ändern. Um eine Kamera zu verschieben, löse ihre bisherige Zuordnung. Ihre Einmessung bleibt erhalten.

### Beispiel mit zwei Kameras

Ein Raum ist 8 m breit und 4 m tief. Jede Kamera ist auf eine 4 × 4 m große Bodenfläche eingemessen. Die Raummaße gibst du in Metern an, die Kameraflächen in Prozent des Raums.

| Kamera | Links | Oben | Breite | Tiefe |
| --- | ---: | ---: | ---: | ---: |
| Linke Hälfte | 0 % | 0 % | 50 % | 100 % |
| Rechte Hälfte | 50 % | 0 % | 50 % | 100 % |

Eine Person in der Mitte der rechten Fläche liegt damit 6 m rechts und 2 m unterhalb der linken oberen Raumecke. Sehen beide Kameras denselben Boden vollständig, belasse beide Flächen bei 100 % und richte die Drehungen so aus, dass ein bekannter Punkt in beiden Ansichten übereinstimmt.

### Treffer und Wege

- Filtere nach Ebene und nach Personen, Tieren oder Gegenständen. Wähle einen Treffer für Kamera, Bildalter und geschätzte Position auf der Ebene. Die Nummern ordnen die Liste den Markierungen zu. Sie sind keine dauerhaften Kennungen.
- Jede Kamerasicht zählt zunächst einzeln. **Wege schätzen** verbindet passende Treffer derselben Klasse. Im selben Raum können zwei Ansichten bei höchstens 65 cm Abstand und 5 Sekunden Zeitunterschied zusammengeführt werden. Mehrdeutige Zuordnungen bleiben getrennt. Auch ähnliche Gegenstände oder Personen können verwechselt werden.
- Für Übergänge zwischen Räumen derselben Ebene öffne **Allgemein → Kameraübersicht → Kamerazustand & Automatik → Kamerawechsel**. Aktiviere **Wege schätzen** an beiden Kameras. Wähle mögliche Folgekameras und ein passendes Zeitfenster. Für den Rückweg richte auch die Gegenrichtung ein. Die Zuordnung nutzt automatische Bildprüfungen und keine Gesichtserkennung.
- Unter **Kamerastatus** siehst du, ob eine Kamera aktuelle Daten liefert. Wähle das maximale Bildalter etwas länger als das tatsächliche Prüfintervall. Standard sind 180 Sekunden. Der offene Plan liest alle vier Sekunden vorhandene Ergebnisse und weckt dafür keine Kamera. Die Genauigkeit hängt vom Aufnahmezeitpunkt und vom sichtbaren Bodenkontakt ab. Bei hoch stehenden oder verdeckten Objekten kann die Position abweichen.
- Nach einer neuen Einmessung prüfe im Editor den Ausschnitt und die Drehung und wähle **Einmessung übernehmen**. Bei einer geänderten Perspektive prüfe zuerst die Kamera unter **Räume**. Veraltete oder fehlgeschlagene Prüfungen liefern keine aktuellen Marker.

Home Assistant speichert den Plan samt Kamerazuordnung und maximalem Bildalter. Die gezeichneten Spuren mit bis zu 20 Punkten pro Weg liegen nur in der geöffneten Ansicht. **Wege ausblenden**, Bearbeiten oder Verlassen der Ansicht löscht diese Spuren. Die separaten Einstellungen für Kamerawechsel und Verlauf bleiben bestehen.

## EN

As an administrator, open **Reolink Direct → General → Floor planner**. Start with one camera and add more rooms, levels and cameras to the shared layout as needed.

### Draw a room

1. Calibrate the visible floor for each camera under **Rooms**. Enable automatic local image checks under **Detection** for regular updates. A camera alarm alone has no floor position.
2. Select **Create floor plan → + Room**. Enter the room name, level, width and depth in metres. Use the same level name for rooms on the same floor.
3. Drag the selected room or enter **Left** and **Top** in metres from the level’s top-left corner. X increases to the right and Y downwards.
4. Select **Add camera** and rotate the calibrated area clockwise if needed. **Use dimensions** resizes the room to the rotated camera dimensions and expands that camera area to fill the room. For relative calibration, enter the actual room dimensions yourself.
5. Select **Save plan**. Use **Edit** to make changes. Unlink a camera before assigning it to another room. Its calibration is retained.

### Two-camera example

A room measures 8 × 4 m. Each camera is calibrated for a 4 × 4 m floor area. Room dimensions use metres and camera areas use percentages of the room.

| Camera | Left | Top | Width | Depth |
| --- | ---: | ---: | ---: | ---: |
| Left half | 0% | 0% | 50% | 100% |
| Right half | 50% | 0% | 50% | 100% |

A person at the centre of the right area appears 6 m right and 2 m down from the top-left corner of the room. If both cameras cover the entire room, use 100% for both dimensions and adjust rotation until a known point lines up in both views.

### Detections and paths

- Filter by level and by people, animals or objects. Select a detection to see its source, image age and estimated position on the level. Numbers link markers to the list and may change between updates.
- Each camera view counts separately by default. **Estimate paths** links matching detections of the same class. Two views in one room can be merged within 65 cm and 5 seconds. Ambiguous matches remain separate. Similar objects or people can still be confused.
- For paths between rooms on one level, open **General → Camera overview → Camera health & automation → Camera transitions**. Enable **Estimate routes** on both cameras. Choose possible next cameras and a time window. Set up the reverse direction for return trips. Matching uses automatic image checks without facial recognition.
- Check **Camera status** for current scans. Set maximum image age slightly above the actual scan interval. The default is 180 seconds. The open planner reads existing results every four seconds without waking a camera. Timing and the visible point of contact with the floor affect accuracy. Raised or partly hidden objects may appear offset.
- After recalibration, check the area and rotation in the editor and select **Accept calibration**. If the camera moved, check the perspective under **Rooms** first. Expired and failed scans provide no current markers.

Home Assistant saves the layout, camera assignments and maximum image age. Drawn paths hold up to 20 points each in the open view only. Selecting **Hide paths**, editing or leaving the view clears these paths. Separate camera transition and history settings remain unchanged.
