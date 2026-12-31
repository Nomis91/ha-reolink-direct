# Betrieb und Fehlerhilfe

[Startseite](../README.md) · [Installation](installation.md) · [Bedienung](panel.md) · [Erkennung](erkennung.md) · [Audio](audio.md) · [Räume](raum.md)

## Fehler melden

Unter **Allgemein → Kameraübersicht → Fehler melden** öffnest du den Entwurf. Die technischen Angaben stammen aus dem geladenen Panel und dem zuletzt ausgewählten Kanal. Du kannst jede Zeile abwählen. Die Vorschau zeigt den vollständigen Text für GitHub. [Screenshot anhängen und Bericht veröffentlichen](hilfe.md#fehler-melden)

## Netzwerk, Datenschutz und Betrieb

Baichuan verwendet standardmäßig TCP 9000 beziehungsweise UDP 2015 für den Verbindungsaufbau. RTSP nutzt den konfigurierten Kameraport. Für lokale Webhooks muss die Kamera die interne Home-Assistant-URL erreichen können. Bei getrennten VLANs die IP manuell angeben und die Erreichbarkeit in beiden Richtungen prüfen. Die Integration registriert den Webhook nur lokal. Der Aktualisierungszyklus von fünf Minuten mit deaktiviertem Aufwecken kann kurze Ereignisse zwischen zwei Abfragen verpassen. Bildabrufe können Akkukameras wecken.

## Zugang und Datenschutz

Wenn sich IP, Verbindungsart oder Passwort ändern, öffne **Einstellungen → Geräte & Dienste → Reolink Direct → Neu konfigurieren**. Bei leerem Passwortfeld gilt das bisherige Passwort. Eine übernommene Anmeldung ist eine einmalige Kopie. Aktualisiere die betroffenen Einträge einzeln.

Vor einem Fehlerbericht Zugangsdaten, IP-Adressen, vollständige UIDs, Webhook-URLs, private Suchbegriffe, Audio und Kamerabilder entfernen. Der Kamerazugriff erfolgt lokal. Für Pakete und das erste Zählmodell ist ein Download erforderlich. Bei der Worterkennung bestimmt der konfigurierte Wyoming-Dienst, wo die Sprache verarbeitet wird.

## Fehlerbehebung

- **Keine Suchtreffer** – Kamera wecken, Router-Adresse und UID prüfen und beide manuell eintragen. Broadcasts passieren gewöhnlich keine VLAN-Grenzen.
- **Anmeldung fehlgeschlagen** – Lokales Gerätekonto in der Reolink-App prüfen. Bei Übernahme die ausgewählte Quelle kontrollieren.
- **Verbindung fehlgeschlagen** – IP, UID, Transport und Firmware prüfen. Auch eine abweichende UID oder ein fehlender Kamerakanal führt zu diesem Fehler.
- **Bild vorhanden, Video fehlt** – RTSP-Unterstützung und Port prüfen. Für die allein betriebene Argus 3 Pro ist kein nativer RTSP-Stream dokumentiert. [Reolink FAQ](https://support.reolink.com/articles/9686537602201-FAQs-Argus-3-Pro-Argus-3-2K/)
- **Ereignisse fehlen** – Erkennung in der App, lokale HA-URL, Erreichbarkeit des Webhooks und Firmware prüfen.
- **Argus 3 Pro ohne Hub und Webhook** – Die Integration prüft den Aufnahmekatalog automatisch im Abstand von etwa zehn Sekunden. Aktiviere die Ereignisaufnahme auf der Speicherkarte und prüfe die Wiedergaberechte. Erst wenn die Kamera die Datei mit dem passenden Auslöser meldet, kann Home Assistant diesen übernehmen. Ein Rahmen im Livebild der App allein genügt dafür nicht. Bei Verbindungsproblemen verlängern sich die Abstände bis auf zwei Minuten.
- **Fehler beim Laden** – Unter Einstellungen → System → Protokolle nach reolink_direct suchen. Bei [Fehlermeldungen](https://github.com/Nomis91/ha-reolink-direct/issues) Modell, Firmware, HA-Version, Transport, reproduzierbare Schritte und bereinigten Logauszug angeben.

## Aktualisieren und Entfernen

Vor dem Update ein Backup anlegen. Über HACS aktualisieren oder nur den Komponentenordner durch die neue Version ersetzen und neu starten. Für die Deinstallation zuerst die Einträge unter Geräte & Dienste entfernen, danach die Integration über HACS oder den manuell kopierten Ordner entfernen und neu starten. Änderungen an Kameraeinstellungen bleiben auf der Kamera gespeichert.

## Häufige Fragen zum Panel

| Beobachtung | Nächster Schritt |
| --- | --- |
| Regler fehlt | Suche leeren, Rubrik öffnen und den ausgewählten Kanal prüfen. Firmware und Kontorechte entscheiden, welche Werte verfügbar sind. |
| Keine Treffer in der Übersicht | **Filter löschen** wählen. Die Übersicht enthält die geladenen Kanäle. Bei fehlenden Geräten den Zustand unter Geräte & Dienste prüfen. |
| Neue Tabs fehlen | Nach einem Update Home Assistant neu starten und das Panel vollständig neu laden. Unter **Allgemein → Systeminformationen** die Version prüfen. |
| Kamerawechsel fragt nach | Zur aktuellen Kamera zurückkehren. Änderungen je Tab speichern oder bewusst verwerfen. |
| Akku entlädt sich schneller | Prüfintervall erhöhen oder auf 0 stellen. Auch manuelle Bilder und Livezugriffe berücksichtigen. |
| Personensensoren widersprechen sich | [Kameraereignisse und lokale Bildprüfung](erkennung.md) haben unterschiedliche Zeitpunkte und Datenquellen. |
| Keine Pegelanzeige | Tonquelle mit RTSP-Audio prüfen, dann Analyse aktivieren und [Audio speichern](audio.md). |

## Grenzen und eigener Funktionstest

Es gibt keine allgemeine Freigabe aller Kameramodelle oder garantierte Mindestversion. Die Funktionen gelten pro Kanal. Mehrere Kanäle eines Hosts teilen ein Gerät. Eine automatische UID-Auflösung über die Cloud gehört nicht zum Verbindungsweg.

Für den Praxistest zunächst eine Kamera hinzufügen, Modell und Firmware abgleichen und beide Bilder prüfen. Dann einen Bewegungs- und einen Personenalarm mit der App vergleichen, Rücksetzung kontrollieren und nach einem Neustart wiederholen. Einstellungsänderungen einzeln prüfen und auf den dokumentierten Ausgangswert zurückstellen. Abschließend eine zweite Kamera mit übernommenen Zugangsdaten hinzufügen und die Zuordnung der Ereignisse kontrollieren.

## Zeitstatistik pro Kamera

Im Panel unter **Erkennung** die Kamera auswählen, **Erkennungsstatus und Leistung** öffnen und **Status aktualisieren** drücken. Die Anzeige liest nur Messwerte. Die Prüfung des Hauptstreams fordert zwei aktuelle Schlüsselbilder über Home Assistant an.

- **Alle Bildabrufe** umfasst auch manuelle Vorschauen. Bei parallelen Abrufen gleicher Qualität zählt die gemeinsame Anfrage einmal. **Warten auf Kamera** erfasst die Zeit bis zur Freigabe des Kanals. **Bildabruf** enthält die Übertragung inklusive möglicher Wiederholung.
- **Lokale Auswertung** misst die Analyse auf dem Home-Assistant-System. Die Modellwartezeit umfasst das Laden des Modells und die Wartezeit auf andere Analysen. Die Gesamtzeit beginnt vor dem Bildabruf und endet nach der Auswertung.
- Das Fenster enthält bis zu 30 Abrufe und 30 Prüfungen je Kanal. Fehler zählen separat. Für P95 wird der 95. Prozentwert auf den nächsten Rang aufgerundet. Bei weniger als 20 Messwerten entspricht er dem Maximum. Ein Neuladen leert die Statistik. Die Liste zeigt nur Zeiten und Fehlerarten.
- Automatische Bildprüfungen haben insgesamt 70 Sekunden für den Bildabruf und bis zu 33 Sekunden pro Versuch. Für interaktive Bildabrufe gelten 35 Sekunden insgesamt und 17 Sekunden pro Versuch. Die Ereignissuche einer direkt angebundenen Akkukamera teilt ihre Sperre mit der Bildabfrage.
