<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Nomis91/ha-reolink-direct/main/custom_components/reolink_direct/brand/dark_logo@2x.png">
    <img src="https://raw.githubusercontent.com/Nomis91/ha-reolink-direct/main/custom_components/reolink_direct/brand/logo@2x.png" width="360" alt="Reolink Direct">
  </picture>
</p>

# Reolink Direct

Inoffizielle Home-Assistant-Integration aus der Community. Reolink ist eine Marke des jeweiligen Rechteinhabers.

Lokale Integration für **Home Assistant** auf Basis von [reolink-aio](https://pypi.org/project/reolink-aio/). Sie verbindet einzelne Kameras über Baichuan direkt mit Home Assistant. Sie läuft unabhängig von Neolink, Frigate und der offiziellen Integration.

**0.11.0 · Vorabversion.** [Deutsches Logo](logo-de.svg) · [English logo](logo-en.svg)

**Deutsch** – Unter **Reolink Direct** öffnet sich die Kameraauswahl mit den Tabs **Kamera**, **Erkennung**, **Streams**, **Audio** und **Räume einmessen**. Das Panel übernimmt Sprache und Farbschema des Home-Assistant-Profils sofort. Eingaben bleiben beim Wechsel erhalten. Deutsch gilt auch für de-AT und de-CH. Bei fehlender oder nicht unterstützter Profilsprache verwendet das Panel automatisch Englisch. Die Spracherkennung hat eine eigene Einstellung.

**English** – Open **Reolink Direct** in the sidebar for the **Camera**, **Detection**, **Streams**, **Audio** and **Room calibration** tabs. The panel follows your Home Assistant profile language and theme without clearing edits. German includes de-AT and de-CH. The panel automatically falls back to English if the language is missing or unsupported. Speech recognition has its own language setting.

Home Assistant verwendet für alle Profile denselben Seitenleisteneintrag und dasselbe allgemeine Markenbild. Für den gemeinsam gespeicherten Grundriss und automatisch erzeugte Entitätsnamen gilt die Systemsprache. Eigene Namen und bestehende Automationen bleiben erhalten.

Home Assistant shares the sidebar title and integration logo across profiles. The cached floor plan and automatically generated entity names use the system language. Custom names and automation identifiers are preserved.

 Die Geräteseite verwendet die Bezeichnungen Standardauflösung und Hochauflösung für die beiden Kameraansichten. Der Sensor **Person** zeigt Kameraereignisse, **Person im Bild** und **Personen im Bild** zeigen die lokale Bildauswertung.

## Räume einmessen und Treffer auf dem Grundriss anzeigen

Als Administrator in der Seitenleiste **Reolink Direct → Räume einmessen** öffnen. Bei Bedarf nach dem Update den Browser neu laden. Jede in Reolink Direct eingerichtete Kamera hat eine eigene Einmessung. Bei mehreren Kanälen den passenden Kanal auswählen.

### Objektiv und Montage pro Kamera

In **Räume einmessen** die Kamera auswählen und **Kamerabild laden**. Modell und Hardware kommen vom Gerät. Ein Hinweis auf die Megapixelzahl in der Hardwarekennung hat bei der Argus 3 Pro und der E1 Zoom Vorrang vor der Auflösung des abgerufenen Standbilds. Der Profilvorschlag verwendet lokal hinterlegte Herstellerangaben. Bitte vor der Übernahme die genaue Variante, die Blickrichtung und den Bildausschnitt prüfen. Alle Werte bleiben ein Entwurf, bis die Einmessung gespeichert wird.

1. **Höhe der Linse** senkrecht vom Boden bis zur Objektivmitte in Metern messen. Die **Neigung nach unten** bezieht sich auf die waagerechte Blickrichtung (0°), direkt nach unten sind es 90°. Alternativ den Abstand vom Lot unter der Kamera zum Bodenpunkt am mittleren Fadenkreuz messen. **Neigung übernehmen** berechnet den Winkel mit atan2(Höhe, horizontalem Abstand). Das funktioniert nur bei sichtbarem Boden in der Bildmitte.
2. **Automatisch einmessen** schlägt wie bisher vier Punkte vor. Mit Höhe, Neigung und beiden Bildwinkeln schneidet die Software die Sehstrahlen mit der Bodenebene und passt ein Rechteck innerhalb der vorgeschlagenen Bodenfläche ein. Die vier neu projizierten Ecken und die geschätzten Seiten in Metern vor dem Speichern kontrollieren. Dasselbe funktioniert über **Maße aus vier Ecken schätzen** mit manuell gesetzten Punkten. Ohne Montageangaben bleiben relative Einmessungen und gemessene Seiten möglich.
3. **Maße vergleichen**: Die vier Ecken eines abgemessenen Rechtecks auf dem Boden markieren. Breite 1–2 und Tiefe 2–3 eintragen und vergleichen. Der Vergleich lässt die gemessenen Maße stehen. Diese haben für die Positionsberechnung auf dem Plan Vorrang. Zusätzlich eine unabhängige Bodenmarkierung im Grundriss kontrollieren. Ein geometrisch stimmiges Rechteck allein beweist keine richtige Skalierung.
4. **Speichern** hält Objektivprofil, Bildwinkel, Höhe, Neigung, Drehung und Randkorrektur je Kamera und Kanal fest. Frühere Grundrisse sind weiterhin ohne Montageangaben nutzbar. Es werden keine Zoom- oder Motoreinstellungen der Kamera verändert.

**Herstellerprofile** (horizontal × vertikal): [RLC-830A](https://reolink.com/product/rlc-830a/) 88° × 46°, [CX410](https://reolink.com/product/cx410/) und [CX410W](https://reolink.com/product/cx410w/) 89° × 46°, [RLC-811A](https://reolink.com/product/rlc-811a/) 105° × 55° bis 31° × 17°, [E1 Zoom 5 MP](https://cdn.reolink.com/files/docs/specs/E1-Zoom-IP-Camera-Specifications.pdf) 98° × 75° bis 48° × 37°. Für die E1 Zoom mit abweichenden Datenblättern das eigene Profil nutzen. Bei Zoom prüft die Integration verfügbare Motorpositionen an den Endpunkten. Zwischenpositionen erfordern eigene Bildwinkel, da Motorstellung und Brennweite nicht zwingend linear zusammenhängen.

Die [Argus 3 Pro mit 4 MP](https://reolink.com/blog/argus-3-ultra-vs-argus-3-pro/) ist mit 122° diagonal angegeben. Das Profil leitet die beiden Winkel mit einer Lochkamera-Näherung für quadratische Pixel aus dem Seitenverhältnis ab. Die [5-MP-Variante](https://reolink.com/product/argus-3-pro/) hat 105° × 55°. Die aktuelle Auflösung ist ein Hinweis auf die Variante. Unbekannte Objektive, Zwischenzooms und abweichende Zuschnitte können über **Eigene Bildwinkel** eingetragen werden. Die Brennweite allein reicht ohne aktive Sensorgröße und Beschnitt für die Projektion nicht aus.

**Genauigkeit verbessern:** Große Rechtecke auf ebenem Boden nahe der Bildmitte bevorzugen. Kamera möglichst gerade montieren und nicht über den Horizont hinaus markieren. Die Anzeige nennt die Abweichung gegenüberliegender Kanten, die Wirkung von 1° weniger Neigung und Hinweise zu Bildrand, Zoom und PTZ. Eine hohe Empfindlichkeit gegenüber dem Winkel spricht für nähere Punkte. Die Randkorrektur ist ein optionaler, dimensionsloser radialer Näherungswert; erst anhand mehrerer bekannter Strecken anpassen. Sie wird auf Ecken und Treffer gleichermaßen angewendet. Verdeckungen, Verzeichnung und Perspektive begrenzen die Genauigkeit. Nach Schwenken, Zoom oder Änderung der Montage neu einmessen.

### Automatisch einmessen

**Automatisch einmessen** lädt einmalig ein Kamerabild und sucht lokal anhand von Farbe, Helligkeit und Oberflächenstruktur eine zusammenhängende Fläche im unteren Bildbereich. Der Vorschlag umfasst ein sichtbares Teilstück des Bodens. Bei verdecktem Boden, ähnlich aussehenden Möbeln oder schräger Kameramontage können die Ecken abweichen.

- Die blau markierte Fläche prüfen. Bei Bedarf **Ecke 1–4** auswählen und auf die richtige Position im Foto tippen. Bei unklaren Bildern manuell markieren. **Entwurf verwerfen** holt die gespeicherte Einmessung zurück.
- Ohne bekannte Maße ist **Relative Positionen** voreingestellt. Der Grundriss reicht pro Achse von 0 bis 100 Prozent. Auch der Radius bezieht sich auf diese normierte Fläche. So lassen sich Bereiche sofort einrichten.
- Für Meterangaben **Relative Positionen** abwählen. Die Breite 1–2 und Tiefe 2–3 des markierten Bodenrechtecks eintragen. Der Wechsel der Einheit verwirft nach Bestätigung die Bereiche im Entwurf. Bei vorhandenen Metermaßen diese nach einem neuen Vorschlag prüfen.
- Erst **Speichern** übernimmt die Einmessung pro Kamera. Mit **Jetzt prüfen** die ersten Positionen abrufen. Das Sensorattribut **coordinate_unit** liefert **%** oder **m**. Im relativen Modus bleiben **width_m** und **depth_m** leer. Vorhandene metrische Einmessungen bleiben beim Update erhalten.

### Manuell einmessen

1. **Kamerabild laden** öffnet ein Einzelbild. Auf dem Boden ein gut sichtbares Rechteck mit bekannten Maßen auswählen. Dafür eignet sich auch ein Teil des Raumes, zum Beispiel die Fläche zwischen vier Bodenmarkierungen.
2. Vier Ecken im Uhrzeigersinn anklicken. Punkt 1 ist im Grundriss links oben, Punkt 2 rechts oben, Punkt 3 rechts unten und Punkt 4 links unten. Breite ist die Strecke 1–2, Tiefe die Strecke 2–3. Beide in Metern eintragen. Das Bild darf perspektivisch verzerrt sein.
3. Raumname eintragen und Erkennungsarten auswählen, beispielsweise Person, Stuhl, Tisch, Hund oder Rucksack. Für einen Bereich einen eindeutigen Namen und einen Radius angeben und auf die Mitte im Plan tippen. Bis zu 20 Kreisbereiche dürfen sich überlappen.
4. **Speichern → Jetzt prüfen**. **Personen jetzt prüfen** und das vorhandene **Intervall der Personenprüfung** aktualisieren den Grundriss ebenfalls. Die bisherige Personenzahl bezieht sich weiterhin auf das ganze Bild.
5. Im Dashboard eine **Bildentitäten-Karte** (picture-entity) hinzufügen, als Entität das Bild **Grundriss** der Kamera auswählen. Die Entitäts-ID steht unter Einstellungen → Geräte & Dienste → Reolink Direct → Kamera. Das Planbild enthält ausschließlich den gezeichneten Raum und die erkannten Positionen.

Die Attribute **positions** und **zones** der Bild-Entität enthalten Treffer mit Typ, geschätzter Sicherheit, Position in Metern und zugehörigen Bereichen. X wächst von links nach rechts, Y von oben nach unten. Beispiel für eine Template-Bedingung mit angepasster Entitäts-ID und dem Bereich Esstisch:

```jinja
{% set areas = state_attr('image.deine_kamera_grundriss', 'zones') %}
{{ areas is mapping and 'Person' in areas.get('Esstisch', []) }}
```

Ein leeres Ergebnis bedeutet keine erkannten Treffer. Ohne aktuelle Prüfung oder nach Ablauf der Gültigkeit ist das Bild unverfügbar. Beim Speichern werden die vorige Messung und ihre Treffer ersetzt. **Einmessung löschen** entfernt nur die Geometrie und die Zuordnungen dieses Kanals.

Die Projektion schätzt die Bodenposition über die untere Mitte des Erkennungsrahmens. Verdeckungen, sitzende Personen, Gegenstände auf Möbeln und Weitwinkelverzerrung können die Position verschieben. Bereiche außerhalb der Messfläche bleiben leer. Nach einem Kameraschwenk, Zoom oder Standortwechsel erneut einmessen. Kalibrierbilder werden nur auf Anforderung an die angemeldete Admin-Oberfläche übertragen. Home Assistant speichert die Einmessung lokal. Berechtigte Nutzer der Bild-Entität können den Plan und seine Positionsdaten sehen.

## Installation über HACS

1. In HACS das Menü oben rechts öffnen und **Benutzerdefinierte Repositories** wählen.
2. https://github.com/Nomis91/ha-reolink-direct mit Typ **Integration** hinzufügen.
3. **Reolink Direct** suchen, herunterladen und Home Assistant neu starten.
4. Unter **Einstellungen → Geräte & Dienste → Integration hinzufügen** nach **Reolink Direct** suchen.

Die Installation über ein benutzerdefiniertes Repository ist noch ungeprüft. [HACS-Anleitung](https://www.hacs.xyz/docs/faq/custom_repositories/)

## Manuelle Installation

Über **Code → Download ZIP** den Quellcode herunterladen und entpacken. Den Unterordner custom_components/reolink_direct vollständig nach /config/custom_components/reolink_direct kopieren. Die Datei /config/custom_components/reolink_direct/manifest.json muss direkt dort liegen. Home Assistant neu starten und Schritt 4 ausführen. Für die Python-Abhängigkeiten muss die Paketquelle erreichbar sein.

## Konfiguration in der Seitenleiste

**Allgemein → Was sollen die Tabs anzeigen?** Wähle **Themen** (Standard) für eine Kamera mit Themen-Tabs oder **Kameras** für ein Thema mit einem Tab pro Kamera bzw. Kanal. Über **Zurück zu den Einstellungen** kehrst du zur bisherigen Auswahl zurück. Beim Wechsel der Kamera fragt das Panel vor dem Verwerfen offener Änderungen nach. Das Profil speichert die Ansicht lokal in diesem Browser, bei gesperrtem Browserspeicher gilt sie für die Sitzung.

**General → What should the tabs show?** Choose **Topics** (default) to select a camera and browse its topics, or **Cameras** to select a topic and switch between channels. **Back to settings** returns to the current camera and topic. The preference is stored per Home Assistant profile in this browser, or for this session if storage is blocked.

**Allgemein → Start und Reihenfolge** · Lege fest, mit welcher Kamera und welchem Thema sich das Panel öffnet. Standardmäßig setzt es den Einrichtungsassistenten fort und zeigt bei abgeschlossener Einrichtung den Tab Kamera. Eine nicht mehr geladene Startkamera wird durch den ersten Listeneintrag ersetzt. Die Sortierung nach Name oder Modell gilt sofort für Auswahlfeld, Tabs und Übersicht.

In der **Kameraübersicht** siehst du die geladenen Kameras und Kanäle, Modell, gespeicherten Assistentenschritt und eingemessene Räume mit Zonenanzahl. **Abgeschlossen** bezieht sich auf den Assistenten. Über **Öffnen** wechselst du zur Kamera. Die Übersicht verwendet die beim Öffnen geladenen Daten und die in diesem Panel gespeicherten Änderungen. Für Änderungen aus einer anderen Sitzung das Panel neu laden.

**Systeminformationen** zeigt die Versionen von Reolink Direct und Home Assistant sowie die Sprache des Panels. **Ansicht zurücksetzen** stellt die Themen-Tabs und die Standardauswahl für dein Profil in diesem Browser wieder her. Kameraeinstellungen, offene Eingaben, Raumdaten und Einrichtungsfortschritt bleiben erhalten.

**General → Startup and order** · Choose the camera and topic for the next panel visit. The default resumes setup or shows Camera when setup is complete. If the selected camera is missing, the first available camera opens. Sort by name or model to immediately reorder tabs, the camera picker and the overview. **Camera overview** shows loaded channels, model, saved setup progress and calibrated rooms with zone counts. Reload for updates from other sessions. **System information** shows both versions and the panel language. **Reset view** resets this profile’s local display preferences and keeps camera settings, drafts, saved rooms and setup progress.


Nach der Anmeldung als Administrator **Reolink Direct** öffnen und oben die Kamera und gegebenenfalls den Kanal auswählen. Die Auswahl gilt für alle Bereiche.

Klicke auf eine Rubrik, um sie einzeln zu öffnen oder zu schließen. Der Klappzustand bleibt während der Sitzung im Panel erhalten. Mit den Pfeiltasten wechselst du zwischen den Tabs, mit Pos1 und Ende zum ersten oder letzten Tab. Zum Öffnen oder Schließen einer fokussierten Rubrik drückst du Enter oder die Leertaste. Das Zuklappen ändert weder aktive Funktionen noch gespeicherte Werte.

- **Kamera** enthält je nach Modell Bewegungsmelder, Bild, Licht, Objektiv, Aufzeichnung, Benachrichtigungen, PTZ und Wartung.
- **Erkennung** enthält das automatische Prüfintervall und unterstützte KI-Empfindlichkeiten. 0 Sekunden deaktiviert die automatische Bildprüfung.
- **Streams** zeigt die vom Gerät angebotenen Einstellungen für Haupt- und Nebenstream. Änderungen in diesen drei Tabs jeweils mit **Übernehmen** bestätigen.
- **Audio** enthält Tonquelle, Pegelanzeige, Geräusch-, Ruf-, Sirenen- und Worterkennung. **Audio speichern** gilt für das ausgewählte Gerät und bei mehreren Kanälen für alle seine Kanäle. Der Eintrag wird bei geänderten Audiooptionen kurz neu geladen. Gespeicherte Audiooptionen älterer Versionen werden übernommen.
- **Räume einmessen** enthält Kamerabild, Optik, Maße, Ecken, Objektklassen, Zonen und Grundriss.

Unter **Einstellungen → Geräte & Dienste** eine Kamera hinzufügen oder über **Neu konfigurieren** die IP-Adresse, Verbindungsart und Anmeldedaten derselben Kamera ändern. Die bisherige UID wird beim Anmelden geprüft. Bestehende Entitäts-IDs und Automationen bleiben erhalten. Die Konfigurationsentitäten können weiterhin in Automationen genutzt werden.

**English** – Open **Reolink Direct** in the sidebar and select a camera. Switch between **Camera**, **Detection**, **Streams**, **Audio** and **Room calibration**. Click each heading to expand or collapse that section. Drafts and expanded sections are retained while switching tabs and languages. Use the arrow keys to navigate tabs and Enter or Space to toggle a section. Apply individual controls separately. Saving audio reloads that device and affects all its channels. Manage sign-in and connection details under **Devices & services**.

### Modellabhängige Kamerasteuerung ab 0.8.0

**Seitenleiste → Reolink Direct → Kamera wählen**. Das Panel liest pro Gerät und Kanal die gemeldeten Fähigkeiten, aktuellen Werte und angebotenen Auswahllisten über den Reolink-Client. Das Modell dient der Anzeige. Welche Felder erscheinen, hängt von Hardware, Firmware, Kanal und den Berechtigungen des Kamerakontos ab. Aufklappen oder Wechseln der Tabs sendet keinen Stellbefehl.

Das Panel benötigt für Kameraeinstellungen keine Home-Assistant-Entitäten. Es funktioniert unabhängig davon, ob vorhandene Regler in Home Assistant aktiviert sind oder umbenannt wurden. Bestehende Entitäten für Automationen bleiben erhalten. Nur die lokale Personenprüfung und die lokale Audioanalyse gehören zur Integration selbst. Die Auswahllisten für externe Tonquellen und Wyoming-Dienste beziehen sich weiterhin auf die dafür eingerichteten Quellen in Home Assistant.

| Tab | Beispiele, falls vom jeweiligen Kanal gemeldet |
| --- | --- |
| Kamera | PIR, Status-LED, IR, Licht, Tag/Nacht, Umschaltschwelle, Anti-Flimmern, Bildwerte, Autofokus, optischer Zoom und Fokus |
| Kamera mit PTZ | Automatische Rückkehr, Startposition und Wartezeit, Kalibrierung, automatische Verfolgung und Rückkehr nach Stillstand oder Verschwinden |
| Erkennung | Bewegungs- und PIR-Empfindlichkeit, native Babyschrei-Empfindlichkeit, KI-Empfindlichkeit und Auslöseverzögerung je unterstützter Klasse |
| Streams | Die tatsächlich gemeldeten Bitraten und Bildraten für Hauptstream und Nebenstream |
| Audio | Mikrofon für Aufzeichnungen, Lautstärke und separat die lokale Tonanalyse von Reolink Direct |
| Aufzeichnung und Ereignisse im Tab Kamera | Ereignisaufzeichnung, Nachlaufzeit, E-Mail, FTP, Push und Sirene bei Ereignissen |
| Wartung im Tab Kamera | Modell und installierte Firmware, ggf. bekannter Updatehinweis, Neustart und Zeitsynchronisation bei Einzelgeräten |

**Übernehmen** sendet einen einzelnen zulässigen Wert über den lokalen Kamerazugang. Die Integration prüft Kameraschlüssel, Kanal, Funktion, bisherigen Wert, Grenzen und Auswahlmöglichkeiten. Fehlerhafte Eingaben, veraltete Werte und nicht unterstützte Befehle werden zurückgewiesen. Für Aktionen wie Kalibrieren, Neustart und das Überschreiben der Startposition ist eine Bestätigung erforderlich. Die Firmwareanzeige stößt weder eine Internetabfrage noch eine Installation an.

**Erneut laden** liest den aktuellen Stand des Reolink-Clients. Das Öffnen des Panels löst keine zusätzliche Abfrageschleife für Akkukameras aus. Für eine Erkennung mit Wert 0 gilt der von der Kamera gemeldete Wert. Ein fehlender Wert wird nicht als 0 angezeigt. Die lokale Personenprüfung arbeitet auch bei deaktiviertem Zahlenregler direkt mit dem Scanner. Die Pegelanzeige im Audiobereich liest den aktuellen Messwert direkt aus der laufenden Analyse.

Ein Beispiel für zwei mögliche Profile: Eine Argus mit PIR meldet Bewegungs- und Akkuoptionen. Eine E1 Zoom mit Schwenk- und Neigefunktion kann zusätzlich ihre PTZ- und Tracking-Funktionen anbieten. Das Bild in den Kamera-Apps und der lokale Funktionsumfang können sich unterscheiden. Für eine bisher nur über die offizielle Reolink-Integration verbundene Kamera ist eine eigene Anmeldung bei Reolink Direct erforderlich. Prüfe bei PTZ-Kameras nach dem Schwenken die Ausrichtung der Raumeinmessung.

**English** – Select a camera in **Reolink Direct**. Each channel supplies its own controls and valid values via the local Reolink API. Supported settings can include recording, optics, PIR, per-class AI sensitivity and delays, native crying detection, tracking, guard position, image settings, stream rates and device maintenance. The panel works without enabling hidden Home Assistant controls. Existing entities remain usable for automations. Changing views does not issue camera commands. Confirm individual changes and review the response before trying again. Firmware information is read locally. Cameras connected only to another integration need their own Reolink Direct entry.

## Einrichtung

1. Unter **Einstellungen → Geräte & Dienste → Integration hinzufügen → Reolink Direct** eine gefundene Kamera wählen oder lokale IPv4-Adresse und UID eintragen. Mit **✓ Bereits eingebunden** gekennzeichnete Kameras stehen am Ende der Liste und sind für die Auswahl gesperrt. Die Anzahl zählt nur neue Kameras.
2. Mit dem lokalen Kamerakonto anmelden oder die Zugangsdaten einer eingerichteten Kamera übernehmen. Die Integration prüft Verbindung und UID.
3. **Reolink Direct** in der Seitenleiste öffnen und die Kamera auswählen. Der Assistent führt durch Kamera, Erkennung, Streams, Audio und Raum. Die Hinweise berücksichtigen verfügbare Funktionen. Mit **Weiter** kannst du Vorgaben beibehalten. Speichere Änderungen im jeweiligen Tab.
4. **Später** blendet die Hilfe aus. Beim erneuten Öffnen startet sie beim zuletzt mit Weiter oder Zurück erreichten Schritt. Der Fortschritt wird pro Kanal in Home Assistant gespeichert. Ungespeicherte Eingaben gehen beim Neuladen verloren. **Abschließen** beendet die Führung für diese Kamera. **Assistent starten** öffnet sie erneut, ohne Einstellungen zurückzusetzen.

**Setup wizard (English)** · Cameras marked ✓ are already added and disabled in the list. Only new cameras count toward the total. Add Reolink Direct in Devices & services, select a discovered camera or enter its local IPv4 address and UID, then verify the local login. Open Reolink Direct in the sidebar. Follow the five tabs for each camera. Save changes in the relevant tab. Next and Back remember your position per channel. Later hides the guide until you reopen it. Finish closes it for this camera. Start wizard reopens it without resetting any settings.


Pro Einzelkamera den Dialog einmal öffnen. Bei Akkukameras während der Anmeldung die Liveansicht in der Reolink-App kurz öffnen, um die Kamera zu wecken.

| Feld | Verwendung |
| --- | --- |
| Gefundene Kamera | Eintrag mit IP und UID auswählen. Die Auswahl hat Vorrang vor den manuellen Feldern. |
| Lokale IPv4-Adresse | Bei manueller Einrichtung die Adresse aus der App verwenden. Unterstützt werden 10/8, 172.16/12 und 192.168/16. |
| Kamera-UID | Gerätekennung aus der App. Ohne IP nur verwendbar, wenn die lokale Suche die UID auflösen konnte. |
| Verbindung | Zuerst auto versuchen. Bei Bedarf tcp für dauerhaft versorgte Kameras, udp für Akkukameras ausprobieren. |
| Benutzername und Passwort | Lokales Kamerakonto mit den für die gewünschten Funktionen erforderlichen Rechten. |
| Anmeldung übernehmen | Ab der zweiten Kamera können Benutzername und Passwort aus einem bestehenden Eintrag kopiert werden. Diese Auswahl hat Vorrang vor eingegebenen Anmeldedaten. |

Die Suche sendet eine lokale IPv4-Broadcast-Anfrage an UDP 2015 und wartet drei Sekunden. Zusätzlich ordnet sie vorhandene Reolink-Gerätekennungen über MAC-Adressen den IP-Adressen von device_tracker-Entitäten zu. Ein Suchtreffer kann veraltet sein. Vor dem Anlegen überprüft die Integration die zurückgemeldete UID. Sie speichert die IP im Eintrag. Für stabile Adressen empfiehlt sich eine DHCP-Reservierung. Eine UID-Auflösung über die Cloud fehlt.

## Geräte und Funktionen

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

## Netzwerk, Datenschutz und Betrieb

Baichuan verwendet standardmäßig TCP 9000 beziehungsweise UDP 2015 für den Verbindungsaufbau. RTSP nutzt den konfigurierten Kameraport. Für lokale Webhooks muss die Kamera die interne Home-Assistant-URL erreichen können. Bei getrennten VLANs die IP manuell angeben und die Erreichbarkeit in beiden Richtungen prüfen. Die Integration registriert den Webhook nur lokal. Der Aktualisierungszyklus von fünf Minuten mit deaktiviertem Aufwecken kann kurze Ereignisse zwischen zwei Abfragen verpassen. Bildabrufe können Akkukameras wecken.

Home Assistant speichert die Anmeldedaten pro Eintrag. Eine Übernahme kopiert sie einmalig. Bei Kennwort- oder IP-Wechsel den betroffenen Eintrag entfernen und neu einrichten. Vorher Entitäts-IDs und Automationen dokumentieren. Zugangsdaten, vollständige UIDs, Webhook-URLs und Kamerabilder aus öffentlichen Fehlerberichten entfernen.

## Fehlerbehebung

- **Keine Suchtreffer** – Kamera wecken, Router-Adresse und UID prüfen und beide manuell eintragen. Broadcasts passieren gewöhnlich keine VLAN-Grenzen.
- **Anmeldung fehlgeschlagen** – Lokales Gerätekonto in der Reolink-App prüfen. Bei Übernahme die ausgewählte Quelle kontrollieren.
- **Verbindung fehlgeschlagen** – IP, UID, Transport und Firmware prüfen. Auch eine abweichende UID oder ein fehlender Kamerakanal führt zu diesem Fehler.
- **Bild vorhanden, Video fehlt** – RTSP-Unterstützung und Port prüfen. Für die allein betriebene Argus 3 Pro ist kein nativer RTSP-Stream dokumentiert. [Reolink FAQ](https://support.reolink.com/articles/9686537602201-FAQs-Argus-3-Pro-Argus-3-2K/)
- **Ereignisse fehlen** – Erkennung in der App, lokale HA-URL, Erreichbarkeit des Webhooks und Firmware prüfen.
- **Fehler beim Laden** – Unter Einstellungen → System → Protokolle nach reolink_direct suchen. Bei [Fehlermeldungen](https://github.com/Nomis91/ha-reolink-direct/issues) Modell, Firmware, HA-Version, Transport, reproduzierbare Schritte und bereinigten Logauszug angeben.

## Aktualisieren und Entfernen

Vor dem Update ein Backup anlegen. Über HACS aktualisieren oder nur den Komponentenordner durch die neue Version ersetzen und neu starten. Für die Deinstallation zuerst die Einträge unter Geräte & Dienste entfernen, danach die Integration über HACS oder den manuell kopierten Ordner entfernen und neu starten. Änderungen an Kameraeinstellungen bleiben auf der Kamera gespeichert.

## Prüfstand und Grenzen

Beim lokalen Netztest antworteten sechs Geräte auf TCP 9000. Die Argus 3 Pro antwortete dort nicht. Die UDP-Suche blieb leer. Der Abgleich von Geräte- und Tracker-Daten in Home Assistant ergab sechs Zuordnungen. Python-Syntax, JSON und simulierte UDP-Antworten wurden geprüft. Ein durchgängiger Test von Installation, Anmeldung, Streaming, Erkennung und Einstellungsänderungen fehlt. Es gibt keine bestätigte Mindestversion von Home Assistant und keine allgemeine Modellfreigabe. NVR-Kanäle als separate Geräte, Cloud-Funktionen und vollständige Abdeckung der Hersteller-App sind offen.

Für den Praxistest zunächst eine Kamera hinzufügen, Modell und Firmware abgleichen und beide Bilder prüfen. Dann einen Bewegungs- und einen Personenalarm mit der App vergleichen, Rücksetzung kontrollieren und nach einem Neustart wiederholen. Einstellungsänderungen einzeln prüfen und auf den dokumentierten Ausgangswert zurückstellen. Abschließend eine zweite Kamera mit übernommenen Zugangsdaten hinzufügen und die Zuordnung der Ereignisse kontrollieren.

## Geräusche, Rufe und Wörter

Unter **Seitenleiste → Reolink Direct → Audio** die Audioanalyse pro Gerät einschalten und die gewünschten Melder aktivieren. Der Hauptschalter ist bei der Installation aus. Beim Abschalten bleiben die Einstellungen erhalten. Ein Treffer schaltet den jeweiligen Binärsensor für fünf Sekunden ein, weitere Treffer verlängern die Zeit. Für Automationen den Wechsel von **Aus** auf **Ein** verwenden.

**Tonquelle:** Standardmäßig liest FFmpeg den RTSP-Nebenstream der Kamera per TCP mit Ton. Die Argus 3 Pro liefert im Einzelbetrieb nur Bilder. Bei Einzelkameras kannst du unter **Andere Tonquelle** eine zweite Kamera im selben Raum auswählen. Diese muss Home Assistant einen RTSP-Stream mit Ton bereitstellen. Alle Audiomelder des Geräts beziehen sich dann auf diese Quelle. Der Stream bleibt bei aktiver Analyse geöffnet. Nach einem Verbindungsfehler werden die Sensoren unverfügbar und die Integration versucht es nach 60 Sekunden erneut.

| Melder | Startwerte und Bedeutung |
| --- | --- |
| Geräusch | 10 dB Anstieg über den typischen Hintergrund der letzten fünf Sekunden, mindestens −52 dBFS, für 200 ms. Für kurze Geräusche die Dauer auf 1 Schritt reduzieren. |
| Lauter Ruf | Mindestens −18 dBFS für 400 ms. Bei Fehlalarmen z. B. −12 dBFS oder 6 Schritte einstellen. Mit Stimmfilter müssen in mindestens der Hälfte der Messschritte ein Grundton und zwei passende Obertöne auftreten. Auch Musik kann auslösen. |
| Sirene | Ab −40 dBFS, zwei Zyklen in acht Sekunden. Die lokale Frequenzanalyse sucht wiederholt wechselnde Töne zwischen 360 und 2000 Hz mit mindestens 180 Hz Abstand. Ein gleichbleibender Warnton löst diesen Melder nicht aus. |
| Wörter und Sätze | [Whisper](https://www.home-assistant.io/integrations/whisper/) und [Wyoming](https://www.home-assistant.io/integrations/wyoming/) einrichten. Worterkennung aktivieren, Dienst und gesprochene Sprache wählen. Bis zu 20 Begriffe à 60 Zeichen, z. B. **Hilfe, Mama, komm bitte**. Jeder Begriff erhält einen Sensor. **Nachhilfe** löst **Hilfe** nicht aus. |

Der **Audiopegel** ist bei laufender Analyse direkt im Tab **Audio** sichtbar. dBFS bezeichnet den digitalen Pegel, 0 ist Vollaussteuerung. Ein Dauerschritt entspricht 100 ms. Die Sprachwahl für die Erkennung ist unabhängig von der Oberfläche.

Die Analyse verarbeitet Ton im RAM. Nur die aktive Worterkennung sendet Tonabschnitte mit kurzem Vorlauf von höchstens sieben Sekunden Gesamtlänge an den gewählten Wyoming-Dienst. Während einer laufenden Anfrage können weitere Abschnitte entfallen. Die Integration speichert keine Audiodateien oder vollständigen Transkripte. Suchbegriffe sind in den Einstellungen und Entitätsnamen sichtbar. Wortmelder werden nach der ersten erfolgreichen Transkription verfügbar. Die Erkennung kann Treffer verpassen oder Fehlalarme auslösen.

**Funktionsprüfung:** Den Pegel bei Raumruhe prüfen. Kurz klatschen, einmal länger laut rufen und ein Suchwort sowie ein ähnlich klingendes anderes Wort sprechen. Für die Sirene einen leisen Testton mit wechselnder Tonhöhe verwenden. Die Sensoren anschließend im Verlauf vergleichen.

### Audio setup

Select **Sidebar → Reolink Direct → Audio**. Enable audio analysis and select each detector separately. The camera substream needs RTSP audio over TCP. For a standalone Argus, choose another Home Assistant camera with RTSP audio in the same room as the alternative source. Detection then uses that microphone. The optional voice filter looks for harmonics in at least half the loud frames. Music can also trigger it. Siren detection looks for repeated pitch changes. Only keyword detection sends clips (up to seven seconds) to the selected Wyoming STT service. Select the spoken language and enter up to 20 comma-separated keywords or phrases. Each sensor stays on for five seconds after its most recent match. Disabling analysis stops the stream and retains the settings.

## Automatische Personenzählung pro Kamera (0.2.4)

Die Schaltfläche **Personen jetzt prüfen** ruft ein einzelnes Hauptbild ab. **Personen im Bild** zeigt die geschätzte Anzahl und **Person im Bild** meldet mindestens eine erkannte Person. Bei Abruffehlern werden beide Werte unverfügbar. Erfolgreiche Ergebnisse gelten mindestens 120 Sekunden, bei längeren Intervallen bis 45 Sekunden nach der nächsten geplanten Prüfung. Der separate Sensor **Person** gibt weiterhin ausschließlich die Ereignismeldung der Kamera wieder.

Unter **Einstellungen → Geräte & Dienste → Reolink Direct → Kamera → Konfiguration → Intervall der Personenprüfung** die Sekunden eingeben. Jede Kamera mit einem abrufbaren Hauptbild bekommt einen eigenen Wert, auch bei Netzbetrieb und pro Kanal eines Rekorders. Der Regler gehört zu Reolink Direct. Kameras, die nur in der offiziellen Integration eingerichtet sind, müssen dafür auch in Reolink Direct eingerichtet werden.

| Sekunden | Verhalten |
| ---: | --- |
| 0 | Automatik aus (Voreinstellung). Der Knopf funktioniert weiter. |
| 60 | Jede Minute, beispielsweise für eine Kamera mit Netzteil. |
| 300 | Alle fünf Minuten, beispielsweise für die Argus im Akkubetrieb. |

Gültig sind 0 bis 86400 Sekunden in 10er-Schritten. Home Assistant stellt den Wert nach einem Neustart wieder her. Nach dem Ändern startet der Timer mit dem neuen Intervall. Ein manueller Abruf startet ihn ebenfalls neu. Eine laufende Prüfung darf fertig werden. Pro Kamera läuft höchstens eine Prüfung gleichzeitig. Bei Überziehung wartet die Kamera mindestens zehn Sekunden nach dem Abschluss. Die lokale Modellberechnung erfolgt für alle Kameras nacheinander. Bei mehreren Kameras können sich dadurch Auswertungen verzögern.

Eine zusätzliche Zeitautomation ist überflüssig. Jeder Bildabruf kann die Kamera aufwecken. Bei Akkubetrieb den Verbrauch beobachten. Kurze Besuche zwischen zwei Bildern können unentdeckt bleiben.

Beim ersten Aufruf lädt Home Assistant einmalig das [YOLOX-Modell aus dem OpenCV Zoo](https://github.com/opencv/opencv_zoo/tree/main/models/object_detection_yolox) (Apache 2.0, ca. 36 MB) von media.githubusercontent.com, prüft SHA-256 und speichert die Gewichte lokal. Die Bildauswertung läuft mit NumPy auf der CPU. Die Integration speichert hierbei keine Kamerabilder und sendet keine Bilder an den Modellanbieter. Für die Installation wird eine kompatible NumPy-Version benötigt. Bei eingeschränkter Internetverbindung muss die Modelldatei vorab unter /config/.storage/reolink_direct_models/yolox-2022nov.onnx vorhanden sein.
