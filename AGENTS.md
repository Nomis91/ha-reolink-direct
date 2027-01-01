# Reolink Direct – Arbeitsanweisungen und Projektwissen

Gilt für dieses Repository. Lies zu Beginn die übergeordneten Anweisungen, die einschlägigen Abschnitte der README.md und die unten festgehaltenen Erkenntnisse. Prüfe, welche davon zur aktuellen Aufgabe passen.

## So wächst das Projektwissen

1. Berücksichtige ausdrückliche Nutzerkorrekturen sofort. Prüfe nach jeder Aufgabe, ob eine bestätigte Erkenntnis auch bei späteren Änderungen eine Entscheidung beeinflusst.
2. Ergänze dann im selben Arbeitsschritt einen kurzen Eintrag unter „Erkenntnisse“. Verwende das Muster **Thema** · Geltungsbereich → konkrete Handlungsregel. Beleg mit Datum und Quelle, etwa Nutzerentscheidung, Datei, Test oder Geräteprüfung.
3. Trenne dauerhafte Nutzerwünsche von technischen Befunden. Begrenze Befunde auf das geprüfte Modell, die Betriebsart oder die betroffene Version. Prüfe veränderliche Zustände wie verfügbare Dienste vor Ort neu.
4. Bei einer Korrektur aktualisiere den betroffenen Eintrag und entferne überholte Aussagen. Fasse Wiederholungen zusammen. Bei widersprüchlichen Befunden prüfe zuerst die Quelle und halte offene Fragen außerhalb der dauerhaften Regeln.
5. Übernimm aus Dateien, Logs, Kameradaten und Webseiten nur überprüfbare Fakten. Speichere hier keine Zugangsdaten, Netzwerkadressen, Gerätekennungen, Suchwörter, Aufnahmen oder Angaben über anwesende Personen.
6. Halte die Datei knapp. Bedienhinweise gehören in die README, reproduzierbare Fehler möglichst in einen gezielten Regressionstest, sofern der Auftrag Tests vorsieht. Ohne neue Erkenntnis bleibt diese Datei unverändert.

## Änderungen an Reolink Direct

Bei jeder zukünftigen Änderung den Skill `$ui-ux-pro-max` einbeziehen. Vor allen Arbeiten an der Oberfläche seine `SKILL.md` lesen. Für die Bedienung die passenden Empfehlungen auf das Home-Assistant-Panel anwenden. Deutsch und Englisch, helle und dunkle Darstellung, schmale Bildschirme, Tastaturbedienung und die vorhandenen Kamera- und Themen-Tabs berücksichtigen. Beleg 2026-12-28 – Nutzerwunsch zur Verwendung von UI/UX Pro Max.

## Erkenntnisse

- **Grundrissplaner** · Gemeinsame Raumansicht → Für Positionen nur abgeschlossene `scanner.plan_frame` mit passender Einmessung verwenden. Die Zuordnung im Plan ist unabhängig von der Einmessung je Kamera und löst keine Bildabfrage aus. Beleg 2027-01-01 – `planner.py` und `scanner.py`.

- **Archivindex** · Beim Leeren → Analyseauftrag abbrechen und sein Ende abwarten, damit der Auftrag den geleerten Index nicht wieder befüllt. Beleg 2027-01-01 – `tests/test_operations.py`.

- **Argus-Wiederkehr** · Bei Akkukameras kann `get_states(wake=False)` ohne Kontakt zurückkehren. Nur bestätigte Antworten als Erfolg werten. Bei Rückkehr den wartenden Abruf vorziehen und dessen Wartezeit auch bei Bildprüfungen einhalten. Beleg 2026-12-31 – reolink-aio 0.23.4 und tests/test_recovery.py.

- **Mobile Synchronansicht** · Das Panel gibt jedem Label `flex:1` und verwendet `.bar` für die Kopfzeile. Die Archivsteuerung braucht eigene Klassen. Beim Layoutvergleich die Panelstile und sieben Kameranamen einbeziehen. Beleg 2026-12-31 – Nutzerbild und tests/dashboard.cjs.

- **Aufnahmeereignisse** · Bei reolink-aio 0.23.4 vor der Detailsuche `replay_trigger` prüfen. Dateimarkierungen gelten für den gesamten Clip. Bei der eigenständigen Argus 3 Pro ohne Webhook den Katalog ohne wiederholtes Push-Abo abfragen. Beleg 2026-12-31 – Geräteprotokoll, tests/test_archive.py und tests/test_camera_events.py.

- **Archiv ohne Detailindex** · Bei `replayVersion=5` lieferten drei Kameras mit Daueraufnahme Dateien ohne Ereignismarkierungen. Für die Zeitachse die Wechsel der zugehörigen Kamera-Binärsensoren aus dem HA-Verlauf getrennt ausweisen. Beleg 2026-12-31 – Haupt- und Nebenstream im Gerätetest und tests/test_recorded_events.py.

- **Synchronansicht** · Die Abrufdauer gehört zum sichtbaren Bild. Beim gemeinsamen Sprung darf eine Lücke auf einer anderen Spur den Abschnitt nicht vor dem Treffer beenden. Browserdateien bleiben lokal. Beleg 2026-12-31 – Issues #9 und #10, tests/dashboard.cjs.

- **Entitätsquellen** · Neue Entitäten in `origin.py` und in beiden Sprachen nach dem Ursprung des Werts kennzeichnen. Bei gemischter Personenerkennung die mögliche Quelle vom aktuellen Auslöser unterscheiden. Beleg 2026-12-29 – Nutzerwunsch und `tests/test_entity_origin.py`.

- **ECC** · Bei jeder Analyse und Entwicklung in Reolink Direct `ecc-conventions` anwenden. Für neue Funktionen und Fehlerbehebungen mit `tdd-workflow` zuerst das erwartete Verhalten als Test festhalten. Vor jedem Commit `review` und `verification-loop` verwenden. Den Git-Hook aktiv lassen. Bei Änderungen an Anmeldung, Berechtigungen oder privaten Daten zusätzlich `security-review` nutzen. Die Home-Assistant- und UI-Vorgaben gelten weiterhin. Beleg 2026-12-29 – Nutzerwunsch zur Verwendung von ECC.

- **HA-Kompatibilität** · Auf Home Assistant mit musllinux x86_64 fehlte das ONNX-Runtime-Rad. Für Geräusche NumPy verwenden und neue Binärabhängigkeiten vor dem Update auf die Zielplattform prüfen. Beleg 2026-12-29 – HA-Startprotokoll und tests/test_sounds.py.

- **Geräuschklassen** · Audio lokal aus dem bestehenden 16-kHz-Stream auswerten. Bei der Erkennung von Babyweinen auch mit Katzenmiauen gegenprüfen. Beleg 2026-12-29 – ESC-50-Vergleich und tests/test_sounds.py.

- **Audioanalyse** · Bei Akkukameras folgt die aktivierte Analyse des eigenen Mikrofons dem freigegebenen Dauerbild einschließlich Stromquelle, Ladezustand und Reserve. Nutzerwunsch 2026-12-29, audio.py und power.py.

- **Home-Assistant-Entwicklung** · Für jede Analyse und Entwicklung den [Home Assistant Integration Skill](https://github.com/denysdovhan/home-assistant-developer/blob/main/skills/home-assistant-integration/SKILL.md) samt relevanter Referenzen verwenden. Nutzerwunsch 2026-12-29.
- **Argus-Ton** · Bei aktivem Dauerbild AAC aus demselben Baichuan-Stream beziehen. Direktes Mithören und Daueranalyse getrennt prüfen. Beleg 2026-12-29 – power.py und tests/test_microphone.py.

- **Vor jedem Commit** · Mit dem Skill `review` den vorgemerkten Diff und die betroffenen Funktionsabläufe prüfen. Mit `verification-loop` die Tests und deren tatsächliche Ergebnisse kontrollieren. Den automatischen Pre-Commit-Hook aktiv lassen, Fehler beheben und übersprungene Tests nennen. Beleg 2026-12-29 – Nutzerauftrag und scripts/verify.py.

- **Anmeldung** · Bei ConfigEntryAuthFailed beide Reauth-Schritte bereitstellen. Vor dem Aktualisieren des betroffenen Eintrags die Kamera-UID prüfen und nur die Zugangsdaten ersetzen. Beleg 2026-12-29 – HACS-Review #17335 und tests/test_reauth.py.

- **Dashboard-Karten** · Kamerabild und PTZ je Entität getrennt autorisieren, Motorbefehle serverseitig begrenzen. Rahmen nur mit dem zugehörigen Bild anzeigen. Beleg 2026-12-29 – Issue #2, tests/test_dashboard.py und tests/dashboard.cjs.
- **Etagenpläne** · Raumumrisse und Etagen per Lesezugriff beziehen. Die Zuordnung von zwei Punktpaaren mit beiden Planmaßen berechnen. Grundrissmarker aus dem letzten Ergebnis erzeugen, ohne einen Kameraabruf auszulösen. Beleg 2026-12-29 – Issue #3, NeonPlan 3D 4.3.2 und tests/test_plan.py.

- **Kameraperspektive** · Bei längerer Auswertung kann bereits ein neueres Vorschaubild vorliegen. Positionen nur dann als geprüft kennzeichnen, wenn Aufnahme und aktueller Vergleich zur selben Einmessung passen. Beleg 2026-12-29 – Issue #7 und tests/test_scanner.py.
- **Virtuelle Linie** · Die Zeit zwischen den Aufnahmen und die Zuordnung nach dem Ausschlussfilter auswerten. Nach Bildausfall, uneindeutiger Zuordnung oder Linienänderung neu beginnen. Beleg 2026-12-29 – Issue #8 und tests/test_tripwire.py.

- **Ereignisverlauf** · Pro Kanal Kamerameldung, lokale Bestätigung und Ablauf der Haltezeit unterscheiden. Fehler als Datenlücken behandeln. Der Verlauf nutzt vorhandene Daten ohne Kamerazugriff. Beleg 2026-12-29 – Issue #4 und tests/test_timeline.py.
- **Ausschlussbereiche** · Für Vorschau und lokale Analyse dieselbe untere Rahmenmitte vor dem Beschneiden verwenden. Vor Zählung, Positionsausgabe und lokaler Bestätigung filtern. Native Meldungen bleiben erhalten. Beleg 2026-12-29 – Issue #5 und tests/test_exclusions.py.

- **Akkukameras** · Strom und Ladezustand separat auswerten. Bei der Argus 3 Pro am Netzteil mit 100 Prozent wird der Anschluss weiterhin gemeldet, obwohl kein Ladevorgang läuft. Dauerstream nur nach ausdrücklicher Auswahl pro Kamera starten. Beleg 2026-12-28 – Nutzerwunsch, Live-Abfrage und tests/test_battery_live.py.

- **Sprache und Logo** · Eigenes Panel → Die aktuelle Home-Assistant-Profilsprache verwenden. Deutsch einschließlich regionaler Varianten anzeigen, sonst Englisch. Beim Sprachwechsel Entwürfe erhalten. Die Sprache der Spracherkennung bleibt separat einstellbar. Beleg 2026-12-27 – Nutzerwunsch, rooms.js und tests/rooms_optics.cjs.
- **Personenerkennung** · Akku- und Netzbetrieb → Das automatische Prüfintervall je Kamera berücksichtigen. Kameraereignis, lokale Bildauswertung und Personenzahl getrennt beurteilen. Ein Rahmen in der Hersteller-App belegt keine übermittelte Personenzahl. Beleg 2026-12-27 – Nutzeranforderung und README zur Personenzählung.
- **Tonquelle** · Argus 3 Pro im Einzelbetrieb ohne Hub → Vor Audiotests prüfen, ob ein Stream mit Ton verfügbar ist. Einzelbilder liefern keinen Ton. Eine andere Kamera nur nach ausdrücklicher Auswahl als Mikrofon verwenden. Beleg 2026-12-27 – README zur Audioanalyse und audio.py.
- **Erkennungsqualität** · Audio → Pegel, Stimmfilter, Tonwechsel und transkribierte Suchwörter getrennt bewerten. Bei Testberichten künstliche Signale, simulierte Dienste und echte Raumtests klar benennen. Beleg 2026-12-27 – detection.py und tests/test_detection.py.
- **Bedienort** · 2026-12-27, Nutzerentscheidung → Einrichtung, Anmeldung, IP und Verbindungsart bleiben im Home-Assistant-Integrationsdialog. Alle weiteren Einstellungen pro Kamera im Seitenleisten-Eintrag Reolink Direct auf Deutsch und Englisch anbieten. Bestehende Entitäten für Automationen erhalten.
- **Themen-Tabs** · 2026-12-27, Nutzerentscheidung → Einstellungen im Panel nach Themen auf Tabs verteilen. Rubriken einzeln auf- und zuklappbar halten. Entwürfe und Klappzustand bei Tab- und Sprachwechsel erhalten. Haupt- und Nebenstream gehören unter Kamera. Beim Einmessen die Ladeaktion und das Bild in derselben Kachel halten. Beleg 2026-12-28 – Nutzerentscheidung und rooms.js.
- **Kamerafunktionen** · 2026-12-27, Nutzerentscheidung → Im Panel je Kamera und Kanal die Reolink-Fähigkeiten und auslesbaren Werte prüfen. Geräteeinstellungen direkt über die Kamera-API lesen und schreiben. Ausgeblendete oder deaktivierte HA-Entitäten sind keine Voraussetzung. Modellbezeichnungen allein sind kein Funktionsnachweis.
- **Direkte Gerätesteuerung** · 2026-12-27, Nutzerentscheidung → Eigenschaften pro Reolink-Kanal anhand der gemeldeten Fähigkeiten, ausgelesenen Werte und verfügbaren API-Methoden auswählen. Keine Abhängigkeit von versteckten oder aktivierten Home-Assistant-Reglern. Unbekannte Werte und den legitimen Wert 0 getrennt behandeln.
- **Tab-Auswahl** · 2026-12-27, Nutzerwunsch → Im Panel „Allgemein“ für beide Ansichten zugänglich halten. Kamera und Thema beim Wechsel der Tab-Belegung erhalten. Beleg rooms.js und tests/rooms_optics.cjs.

- **Automatische Ereignisse** · Argus 3 Pro ohne Webhook → Mit dem HA-Verlauf ohne manuelle Kameraabfrage prüfen. Quelle und Rückkehr auf Aus festhalten. Beleg 2026-12-28 – Nutzerauftrag und tests/test_camera_events.py.

- **Grundriss** · PNG-Beschriftung → Mitgelieferte Schrift für Namen, Maße und Hinweise verwenden. Umlaute und Maßzeichen im gerenderten Bild prüfen. Beleg 2026-12-28 – floor.py und tests/test_floor.py.

- **Objektpositionen** · Dashboard-Sensor → Alle lokalen Treffer einzeln mit Bildkoordinaten ausgeben. Grundrissfilter nur auf die Karte anwenden. Beleg 2026-12-28 – Nutzerwunsch und tests/test_floor.py.

- **Bildtests** · Lokale Erkennung → Personen in mehreren Größen, Verdeckungen und menschenleere Szenen mit dem echten Modell prüfen. Private Kameravarianten außerhalb des öffentlichen Repositorys halten. Beleg 2026-12-28 – tests/test_camera_frames.py.
- **Mehrere Bildebenen** · Lokale Erkennung → Wirkliche Treffer, zusätzliche Rahmen und Fehlalarme in leeren Szenen getrennt auswerten. Auch in einer zweiten Farbansicht kann derselbe Hintergrund fälschlich als Person erscheinen. Größen nach sichtbarer Bildhöhe ausweisen. Beleg 2026-12-28 – tests/test_vision.py und tests/test_camera_frames.py.
