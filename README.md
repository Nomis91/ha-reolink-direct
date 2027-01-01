<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="custom_components/reolink_direct/brand/dark_logo@2x.png">
    <img src="custom_components/reolink_direct/brand/logo@2x.png" width="360" alt="Reolink Direct">
  </picture>
</p>

# Reolink Direct

[Anleitung](docs/installation.md) · [Bedienung](docs/panel.md) · [Fehlerhilfe](docs/betrieb.md) · [English guide](docs/english.md) · [Releases](https://github.com/Nomis91/ha-reolink-direct/releases)

Reolink Direct verbindet Reolink-Kameras über das lokale Netzwerk mit Home Assistant. Du kannst Kameras direkt steuern, Ereignisse für Automationen verwenden und einzelne Bilder lokal auswerten. Die Integration verwendet [reolink-aio](https://pypi.org/project/reolink-aio/) und das Baichuan-Protokoll. Sie läuft eigenständig, auch ohne Neolink oder Frigate.

**Vor dem Start** · Welche Funktionen verfügbar sind, hängt von Modell, Firmware, Kanal und Kamerakonto ab. Bei einer eigenständig betriebenen Akkukamera können Einzelbilder verfügbar sein, während der Tonstream fehlt. Regelmäßige Bildabrufe können den Akku belasten.

## Erste Kamera verbinden

1. **HACS** öffnen, dieses Repository als benutzerdefinierte **Integration** hinzufügen und Reolink Direct herunterladen. Home Assistant neu starten.
2. **Einstellungen → Geräte & Dienste → Integration hinzufügen → Reolink Direct** öffnen. Eine Kamera wählen oder lokale IPv4-Adresse und UID eintragen.
3. Mit dem lokalen Kamerakonto anmelden. In der Seitenleiste **Reolink Direct** öffnen, die Kamera auswählen und dem Assistenten folgen.
4. Zum Prüfen ein Einzelbild laden. Für weitere Kameras wiederhole die Schritte ab Punkt 2.

[Installation mit HACS oder manuell, Zugangsdaten und Verbindungsarten](docs/installation.md)

## Was möchtest du tun?

| Aufgabe | Anleitung |
| --- | --- |
| Kamera anheften, Einstellung finden, Ansicht wechseln | [Panel und Favoriten](docs/panel.md) |
| Aufnahmen vergleichen, Kamerazustand prüfen, Wege und Meldungen einrichten | [Archiv und Kameraautomatik](docs/archive-upgrade.md) · [English](docs/archive-upgrade.md#english) |
| Ausbleibende Aufnahmen und freien Speicher überwachen | [Aufnahmeprüfung](docs/panel.md#storage) |
| Bereiche in Vorschaubildern verdecken | [Lokale Bildmasken und ihre Grenzen](docs/panel.md#masks) |
| Livestream, PTZ und Markierungen ins Dashboard einfügen | [Videokarte](docs/dashboard.md#videokarte) |
| Räume zeichnen und Personen, Tiere oder Dinge über mehrere Kameras verfolgen | [Grundrissplaner](docs/planner.md#de) · [Floor planner](docs/planner.md#en) |
| Treffer in NeonPlan 3D, NextFloor oder einem eigenen Plan anzeigen | [Grundrisskarte und Beispiele](docs/dashboard.md#grundriss) |
| Bewegung als Auslöser nutzen oder Personen im Bild zählen | [Erkennung und Automationen](docs/erkennung.md) |
| Eintritt und Austritt getrennt melden | [Virtuelle Linie und zwei Automationen](docs/erkennung.md#virtuelle-linie) |
| Verstellte Kamera erkennen und Bodenecken kontrollieren | [Kameraperspektive](docs/raum.md#kameraperspektive) |
| Geräusche, laute Rufe, Sirenen oder Wörter erkennen | [Audio einrichten und testen](docs/audio.md) |
| Eine Bodenfläche einmessen und Zonen im Grundriss anzeigen | [Raum, Objektiv und Kalibrierung](docs/raum.md) |
| Verbindungsprobleme lösen, aktualisieren oder entfernen | [Betrieb und Fehlerhilfe](docs/betrieb.md) |

## Geräusche für Haus und Hof

Unter **Audio → Haus und Hof · Geräuscherkennung** kannst du zehn Geräusche einzeln auswählen. Für jedes gewählte Geräusch gibt es einen eigenen Binärsensor je Kanal. [Einrichtung, Modell und Grenzen](docs/audio.md#haus-und-hof)

## Audiopegel

Unter **Audio** kannst du den Pegel der letzten Minute mit der Rufschwelle vergleichen. [Diagramm lesen und Schwelle einstellen](docs/audio.md#pegelverlauf-lesen)

## Bildanalyse und Kameraereignisse

Unter **Kamera → Kameravorschau** zwischen Kamera-KI, lokaler Auswertung und beiden Quellen wählen. **Erkennung → Erkennungsstatus und Leistung** zeigt Kamerameldungen und Messzeiten je Kanal. [80 Objektklassen, Messwerte und Automationen](docs/erkennung.md)

Unter **Erkennung → Ereignisverlauf** kannst du [Sensorwechsel nach Quelle und Klasse nachvollziehen](docs/erkennung.md#ereignisverlauf). Mit [Ausschlussbereichen](docs/erkennung.md#ausschlussbereiche) in der Kameravorschau filterst du gezielt lokale Treffer im Bild.

## Kameravorschau

Unter **Kamera → Kameravorschau** ein aktuelles Einzelbild mit markierten Personen und Objekten öffnen. Über **Alle 5 s aktualisieren** kannst du neue Bilder anfordern. [Vorschau bedienen](docs/panel.md#kameravorschau)

## Hilfe direkt im Panel

Tippe auf **?** neben einer Funktion. Der Kurztext öffnet sich lokal. Über **Ausführliche Anleitung öffnen** gelangst du zum passenden Abschnitt auf GitHub. [Alle Funktionen](docs/hilfe.md) · [Control reference](docs/help.md)

## Favoriten und Suche

- Markiere Kameras in **Allgemein → Kameraübersicht** mit dem Stern. Sie stehen dann in Auswahlfeld und Kamera-Tabs vorn.
- Suche in der Übersicht nach Name, Modell oder Raum. Filter zeigen Favoriten, offene Einrichtungen und Kameras ohne Einmessung.
- Suche in längeren Listen unter **Kamera** und **Erkennung** direkt nach einer Einstellung. Unter **Kamera → Hauptstream** und **Kamera → Nebenstream** stellst du Bildrate und Bitrate ein.

## Prüfung vor dem Commit

Im Repository mit `git config --local core.hooksPath .githooks` den lokalen Git-Hook aktivieren. Er prüft eine temporäre Kopie des vorgemerkten Standes. Python 3.12 oder neuer mit NumPy und Pillow, Node.js 24 und Chromium werden benötigt. Bei Bedarf mit `git config --local reolink.python "Pfad/zur/python.exe"` den Interpreter und mit `git config --local reolink.chrome "Pfad/zur/chrome.exe"` den Browser festlegen. Alternativ wird für den Browser `CHROME_BIN` ausgewertet.

`git hook run pre-commit` prüft den Index manuell. Ein Fehler stoppt den Commit. Die Tests verwenden simulierte Kameras und Home-Assistant-Antworten. Die optionalen Modelltests benötigen `YOLOX_TEST_MODEL` und ONNX Runtime. Für eigene Testbilder dient `REOLINK_TEST_SCENES`. Übersprungene Fälle erscheinen im Testbericht.

## Projekt

Dies ist eine inoffizielle Community-Integration. Reolink ist eine Marke des jeweiligen Rechteinhabers. Die [aktuelle stabile Version](https://github.com/Nomis91/ha-reolink-direct/releases/latest) enthält die [Quellenkennzeichnung für Entitäten](docs/panel.md#woher-kommt-der-wert). Eine allgemeine Modellfreigabe und eine bestätigte Mindestversion von Home Assistant stehen aus.

[Fehler melden](https://github.com/Nomis91/ha-reolink-direct/issues) · [MIT-Lizenz](LICENSE) · [Deutsches Logo](logo-de.svg) · [English logo](logo-en.svg)
