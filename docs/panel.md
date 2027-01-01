# Panel bedienen

<a name="storage"></a>
## Speicher und Aufnahmeprüfung

Wähle die Kamera und öffne **Kamera → Speicher und Aufnahmeprüfung**. **Jetzt prüfen** liest den Aufnahmekatalog des Hauptstreams und den Speicherstatus aus. Der Zeitpunkt ist das Ende der letzten gefundenen Aufnahme. Freier Speicher in MB gilt für das ganze Gerät, auch wenn ein Rekorder mehrere Kanäle hat. Beide Sensoren haben die Quelle **Kamera**. Ein voller Ringspeicher kann weiterhin aufzeichnen.

1. Wähle **Daueraufnahme** oder **Ereignisaufnahme**. Die beiden Grenzwerte bleiben unabhängig erhalten. Voreingestellt sind 15 Minuten und 1.440 Minuten. Möglich sind jeweils 1 bis 10.080 Minuten.
2. Klicke **Warnung speichern**. Der lokale Problemsensor **Aufnahme überfällig** meldet eine Überschreitung oder ein erfolgreich durchsuchtes leeres Zeitfenster bei bestätigtem Speicher. Für eine Push-Nachricht kannst du den Wechsel auf `on` als Auslöser nutzen. Achte bei Ereignisaufnahme auf längere Ruhezeiten ohne Auslöser.
3. **Aus** deaktiviert die Warnung und ist die Voreinstellung. Am Netz betriebene Modelle ohne Akku prüfen alle ein bis fünf Minuten. Akkumodelle prüfen alle 15 Minuten bei aktiver Warnung, sonst nur auf Anforderung. Die Meldung kann sich um ein Prüfintervall verzögern.

Gesucht wird mindestens eine Stunde zurück, bei längerer aktiver Schwelle über deren Dauer. Ohne bekannten Zeitpunkt wird eine leere Suche auf 24 Stunden erweitert. Gibt es keinen bestätigten Zeitpunkt, bleibt die letzte Aufnahme unbekannt. Fehlende Rechte, nicht unterstützte Abfragen oder ein Verbindungsfehler ergeben für den betroffenen Messwert **Unbekannt**. Auch eine deaktivierte Warnung ergibt keinen Entwarnungswert.

<a name="masks"></a>
## Lokale Bildmasken

Unter **Kamera → Lokale Bildmasken** auf **Vorschau laden** tippen und ein Rechteck ziehen. Alternativ die vier Kanten als Prozentwerte ab der linken oberen Ecke eintragen und **Bereich hinzufügen** wählen. Bis zu 16 Rechtecke sind pro Kamera möglich. **Masken speichern** anwählen und die Vorschau zum Prüfen neu laden. Zum Löschen **Entfernen** wählen und erneut speichern. Bereits gespeicherte Flächen bleiben bis dahin auch in der Vorschau schwarz.

Home Assistant schwärzt die Bereiche vor der Ausgabe der Einzelbilder an Panel, Synchronansicht, Videokarte und die Bildabfrage der Kameraentität. Bei einem Maskierungsfehler wird das Bild gesperrt. Die Videokarte wechselt bei aktiven Masken auf Einzelbilder. Originalstreams über RTSP oder den HA-Player, Aufzeichnungen, Cloud-Dateien und die Reolink-App bleiben ungeschützt. Die Maske ersetzt keine Zugriffsbeschränkung. Bereits geladene Bilder in anderen Browsern werden nicht zurückgerufen.

Die Rechtecke bleiben an ihrer Bildposition. Nach Zoomen, Schwenken oder einem anderen Bildausschnitt die Position prüfen. Erkennung und Positionsdaten bleiben aktiv. Um lokale Treffer zu unterdrücken, zusätzlich die Ausschlussbereiche im Tab **Erkennung** einrichten.

## Aufnahmen und Synchronansicht

[Kalender, Zeitversatz, Ereignisgruppen und Kameraautomatik](archive-upgrade.md)

**SD-Index** zeigt Ereigniszeiten der Kamera. Bei Kameras ohne diese Funktion nutzt das Panel die Auslöser in den Dateiinformationen. **Dateimarkierung** kennzeichnet den gesamten Clip und springt zum Dateibeginn. Eine reine Zeitplanaufnahme erzeugt keinen Bewegungstreffer. Ein Zeitlimit oder Abfragefehler wird getrennt ausgewiesen. Lokale Meldungen ergänzen die Liste.

Fehlt der Detailindex, nutzt die Ansicht zusätzlich den **HA-Verlauf** der Bewegungs-, Personen-, Tier- und Fahrzeugsensoren dieses Kamerakanals. Der Zeitpunkt ist der Wechsel auf „Erkannt“ in Home Assistant. Die Markierungen bleiben über Neustarts hinweg verfügbar, solange der Recorder die Sensoren speichert. Ausgeschlossene Sensoren, gelöschte Zeiträume und Zeiten ohne HA-Verbindung bleiben Lücken. Bei kombinierter Personenerkennung zählt hier nur ein bestätigtes Kamerasignal. Die Abfrage legt keine zweite Datenbank an.

Öffne **Allgemein → Kameraübersicht → Aufnahmen & Synchronansicht**. Wähle die Kameras über die Häkchen aus. Erst **Starten** oder **1 Stunde suchen** fordert die Bilder in dieser Ansicht an. Auch Akkukameras sind vorausgewählt. Entferne das Häkchen vor dem Start, wenn sie schlafen sollen.

Auf dem Smartphone stehen Quelle und Startzeit jeweils in einer eigenen Zeile. Tippe auf **Kameras**, um die Liste ein- oder auszuklappen. Die Zahl neben der Überschrift zeigt, wie viele Kameras ausgewählt sind. Beim Zuklappen bleiben die Auswahl und die laufende Wiedergabe erhalten.

- **Live-Bilder** – Alle ausgewählten Kameras liefern parallel Einzelbilder. Stelle das Intervall auf 2, 5, 10 oder 30 Sekunden. Wähle bei langsamen Kameras eine Verzögerung von mindestens einem Intervall. Home Assistant vermerkt die Empfangszeit, die Kacheln zeigen die Abweichung zur gemeinsamen Uhr. Bei Aussetzern blendet die Ansicht veraltete Bilder aus. Mit Pause und Zeitregler kannst du bis zu 60 Sekunden zurückgehen, solange Bilder im Browser vorliegen. Pause puffert weiter. Stopp, Tabwechsel oder Ausblenden der Seite beendet neue Abrufe und leert den Bildpuffer.
- **Kamera / SD-Karte** – Wähle Datum und Uhrzeit in der Ortszeit des Browsers. Die Suche zeigt pro Kanal bis zu 500 Aufnahmen der folgenden Stunde. Mit der Liste unter einer Kachel springst du für alle Kameras zum gleichen Zeitpunkt. Die Wiedergabe startet nach dem Laden über **Abspielen**. Wähle eine Geschwindigkeit von 0,25× bis 8× und gehe mit **Nächster Abschnitt** weiter. Bei Lücken bleibt die jeweilige Kachel leer. Prüfe bei Zeitversatz die Kamerauhren und Zeitzonen.
- **Puffer und Qualität** – 5, 10 oder 15 Sekunden pro Kamera, maximal 6 MiB je Abschnitt. Beginne mit dem flüssigen Nebenstream. Versuche den Hauptstream, wenn nur dort Aufnahmen vorliegen. Modell, Firmware und Kamerakonto müssen die lokale Baichuan-Suche und Wiedergabe erlauben. Der Browser muss den Videocodec unterstützen. Wähle für den Ton eine Kamera mit unterstützter Audiospur.
- **Reolink Cloud** – Öffne die [Cloud-Bibliothek](https://cloud.reolink.com/user/cloud-library/) und lade das Video bei Reolink herunter. Wähle die Datei im aufgeklappten Cloud-Bereich bei der passenden Kamera aus. Prüfe den Clipbeginn, besonders bei Dateinamen ohne Zeitstempel. Wähle ein Suchfenster, das den Clip enthält. Die lokale Datei ersetzt für diese Kachel die SD-Aufnahme, bis du sie entfernst. Anmeldung und Download erfolgen bei Reolink. Die Integration liest das Cloud-Konto nicht automatisch aus. Die Datei bleibt im Browser.

Die Ansicht steht Administratoren zur Verfügung. Zeitliche Übereinstimmung hängt bei Livebildern von Übertragungsdauer und Bildintervall ab, bei Aufnahmen von Kamerauhren, Suchgenauigkeit und Videodecoder.

## Woher kommt der Wert?

Auf der Geräteseite zeigt der Zusatz am Namen die Quelle. **Kamera** steht für Meldungen, Streams und Einstellungen der Kamera. **Lokal** steht für die Verarbeitung in Home Assistant, etwa bei „Person im Bild“ oder der Geräuscherkennung. **Kamera + lokal** bedeutet, dass jede der beiden Quellen den Personensensor auslösen kann. **Wyoming** kennzeichnet die Worterkennung. Ob der Sprachdienst lokal oder in der Cloud arbeitet, hängt von seiner Einrichtung ab. Die Integration berechnet derzeit keine Werte direkt in der Cloud.

Für Automationen enthält das Attribut `calculation_source` die Werte `camera`, `local`, `combined` oder `wyoming`. Bei „Person · Kamera + lokal“ zeigt `active_source` den aktuellen Auslöser an. `combined` bedeutet hier, dass beide Quellen eine Person melden. Bei freiem Bild ohne Kamerameldung ist das Attribut leer. Eigene Entitätsnamen haben Vorrang.

[Startseite](../README.md) · [Installation](installation.md) · [Erkennung](erkennung.md) · [Audio](audio.md) · [Räume](raum.md) · [Fehlerhilfe](betrieb.md)

## Hilfe am Regler

Tippe oder klicke auf **?** für eine kurze Erklärung. **Schließen** oder **Esc** führt zum Regler zurück. Der Link öffnet die [ausführliche Hilfe](hilfe.md) für die jeweilige Funktion in einem neuen Tab.

## Schnell zur richtigen Kamera

Öffne **Allgemein → Kameraübersicht**. Tippe auf das Bild, um die Liveansicht der Kamera in Home Assistant zu öffnen. **Öffnen** führt zu den Einstellungen. Die Uhrzeit zeigt, wann das Panel das ausgewertete Bild empfangen hat. Die Rahmen und Anzahlen stammen aus der lokalen Erkennung. Die Kamera kann zusätzlich Ereignisse ohne genaue Position melden.

Die geöffnete Übersicht fragt die gefilterten Kameras nacheinander ab. Nach jeder Messung wartet sie mindestens 30 Sekunden, bei Akkukameras 120 Sekunden. Bildabrufe können Akkukameras wecken. Zuklappen oder Verlassen der Übersicht pausiert weitere Abrufe. Ein Akku-Livebild erfordert einen aktiven Dauerstream gemäß den gewählten Strom- und Akkugrenzen.

1. **Reolink Direct → Allgemein → Kameraübersicht** öffnen. Bei mehreren Kanälen kannst du einen Teil des Kameranamens, Modells oder gespeicherten Raumnamens eingeben. Groß- und Kleinschreibung spielen keine Rolle.
2. Wähle bei Bedarf **Favoriten**, **Einrichtung offen** oder **Ohne Einmessung**. Suchtext und Filter wirken zusammen. **Filter löschen** zeigt wieder alle geladenen Kanäle. Die Zahlen oben beziehen sich auf alle geladenen Kanäle.
3. Über den Stern neben dem Namen heftest du eine Kamera an. Favoriten erscheinen in der Kameraauswahl, in der Übersicht und in den Kamera-Tabs zuerst. Innerhalb der Gruppen gilt die gewählte Sortierung.
4. Über **Öffnen** zur Kamera wechseln. Wenn das Panel nach offenen Eingaben fragt, kannst du abbrechen und diese zuerst speichern.

Suche und Filter grenzen die Übersicht ein. Andere Kameras bleiben über die normale Auswahl erreichbar. Die Sternmarkierung wird pro Profil in diesem Browser gespeichert. Bei gesperrtem Speicher gilt sie für die Sitzung. **Ansicht zurücksetzen** löscht auch Favoriten und hebt die Übersichtssuche auf.

Die Übersicht arbeitet mit den bereits geladenen Einträgen. Der Filter **Einrichtung offen** zeigt Kanäle, deren Assistent noch nicht abgeschlossen ist. **Ohne Einmessung** zeigt Kanäle ohne gespeicherten Raum. Bei einem einzelnen Kanal entfallen Filter und Stern.

## Ansicht und Programmstart

**Allgemein → Was sollen die Tabs anzeigen?** Wähle **Themen** (Standard) für eine Kamera mit Themen-Tabs oder **Kameras** für ein Thema mit einem Tab pro Kamera bzw. Kanal. Über **Zurück zu den Einstellungen** kehrst du zur bisherigen Auswahl zurück. Beim Wechsel der Kamera fragt das Panel vor dem Verwerfen offener Änderungen nach. Das Profil speichert die Ansicht lokal in diesem Browser, bei gesperrtem Browserspeicher gilt sie für die Sitzung.


**Allgemein → Start und Reihenfolge** · Lege fest, mit welcher Kamera und welchem Thema sich das Panel öffnet. Standardmäßig setzt es den Einrichtungsassistenten fort und zeigt bei abgeschlossener Einrichtung den Tab Kamera. Eine nicht mehr geladene Startkamera wird durch den ersten Listeneintrag ersetzt. Die Sortierung nach Name oder Modell gilt sofort für Auswahlfeld, Tabs und Übersicht.

In der **Kameraübersicht** siehst du die geladenen Kameras und Kanäle, Modell, gespeicherten Assistentenschritt und eingemessene Räume mit Zonenanzahl. **Abgeschlossen** bezieht sich auf den Assistenten. Über **Öffnen** wechselst du zur Kamera. Die Übersicht verwendet die beim Öffnen geladenen Daten und die in diesem Panel gespeicherten Änderungen. Für Änderungen aus einer anderen Sitzung das Panel neu laden.

**Systeminformationen** zeigt die Versionen von Reolink Direct und Home Assistant sowie die Sprache des Panels. **Ansicht zurücksetzen** stellt die Themen-Tabs und die Standardauswahl für dein Profil in diesem Browser wieder her. Kameraeinstellungen, offene Eingaben, Raumdaten und Einrichtungsfortschritt bleiben erhalten.

## Kameravorschau

**Pink im Bild** zeigt die zuletzt gemeldeten aktiven Klassen der Kamera. In **Beide Quellen** markieren gestrichelte pinke Rahmen lokal gefundene Kandidaten einer gemeldeten Klasse. Bei mehreren Personen kann die Kamera eine Person melden, während mehrere lokale Rahmen passen. Die Prozentzahl kommt immer vom lokalen Modell. Im Modus **Kamerainterne Erkennung** bleibt die Meldung am unteren Bildrand, weil der Ereignisstatus keine Bildkoordinaten liefert. Über **Markierungen anzeigen** blendest du auch diesen Hinweis aus.

Öffne **Kamera → Kameravorschau**. Das Aufklappen lädt ein Einzelbild und startet die lokale Bildauswertung. Türkise Kästen markieren Personen, gelbe Kästen weitere unterstützte Objektklassen. Unter dem Bild stehen die Anzahlen pro Klasse. Prozentwerte beschreiben die Einschätzung des Modells. Die Vorschau berücksichtigt alle vom Grundriss unterstützten Klassen, auch ohne gespeicherten Raum.

- **Markierungen anzeigen** blendet die Rahmen auf derselben Aufnahme ein oder aus.
- **Bild aktualisieren** holt ein neues Foto. Beim ersten Mal kann der [Modelldownload](erkennung.md) dauern.
- **Alle 5 s aktualisieren** wartet nach jeder Auswertung fünf Sekunden. Dieser Modus ist standardmäßig aus. Zuklappen oder Wechseln der Kamera oder des Themas beendet ihn. Häufige Aufnahmen belasten Akkus. Bei Hintergrundbetrieb stoppt die Ansicht.

Die Uhrzeit bezeichnet den Empfang im Panel. Ein leeres Erkennungsergebnis und eine fehlgeschlagene Analyse werden getrennt angezeigt. Die Vorschau schreibt weder Kameraeinstellungen noch Sensorstände. Sie benötigt keine RTSP-Verbindung. Die Integration speichert die Aufnahme nicht als Datei.

## Einstellungen finden und übernehmen

Die Kameraauswahl steht über den Tabs. Das gewählte Thema bleibt beim Kamerawechsel geöffnet. Auf kleinen Bildschirmen heißt die Schaltfläche für den Einrichtungsassistenten **Assistent**.

Ändere einen Kamerawert. Im hervorgehobenen Feld erscheint **Übernehmen**. Prüfe dort die Rückmeldung der Kamera. Die Einstellungen der lokalen Audioanalyse speicherst du gemeinsam über **Audio speichern**.

Öffne **Kamera** oder **Erkennung**. Ab vier Einstellungen erscheint das Suchfeld **In diesem Tab suchen**. Gib zum Beispiel `Status` oder `Bildrate` ein. Die Suche prüft die Bezeichnungen der Gruppen und Regler. Bei mehreren Wörtern müssen alle vorkommen. Treffer werden aufgeklappt. Mit **Esc** oder durch Leeren der Suche kehrst du zu den vorher geöffneten Gruppen zurück. Andere Tabs und Kameras beginnen mit einer leeren Suche. Ein Filter ändert keine Werte.

Nach der Anmeldung als Administrator **Reolink Direct** öffnen und oben die Kamera und gegebenenfalls den Kanal auswählen. Die Auswahl gilt für alle Bereiche.

Klicke auf eine Rubrik, um sie einzeln zu öffnen oder zu schließen. Der Klappzustand bleibt während der Sitzung im Panel erhalten. Mit den Pfeiltasten wechselst du zwischen den Tabs, mit Pos1 und Ende zum ersten oder letzten Tab. Zum Öffnen oder Schließen einer fokussierten Rubrik drückst du Enter oder die Leertaste. Das Zuklappen ändert weder aktive Funktionen noch gespeicherte Werte.

- **Kamera** enthält je nach Modell Bewegungsmelder, Bild, Licht, Objektiv, Aufzeichnung, Benachrichtigungen, PTZ und Wartung. In den aufklappbaren Rubriken **Hauptstream** und **Nebenstream** stellst du Bildrate und Bitrate ein. **Übernehmen** kann das laufende Video kurz unterbrechen.
- **Erkennung** enthält das automatische Prüfintervall und unterstützte KI-Empfindlichkeiten. 0 Sekunden deaktiviert die automatische Bildprüfung.
- **Audio** enthält Tonquelle, Pegelanzeige, Geräusch-, Ruf-, Sirenen- und Worterkennung. **Audio speichern** gilt für das ausgewählte Gerät und bei mehreren Kanälen für alle seine Kanäle. Der Eintrag wird bei geänderten Audiooptionen kurz neu geladen. Gespeicherte Audiooptionen älterer Versionen werden übernommen.
- **Räume** (Thema **Räume einmessen**) enthält Kamerabild, Optik, Maße, Ecken, Objektklassen, Zonen und Grundriss. In der Kachel **Kamerabild und Bodenfläche** steht **Kamerabild laden** direkt über dem Bild.

Unter **Einstellungen → Geräte & Dienste** eine Kamera hinzufügen oder über **Neu konfigurieren** die IP-Adresse, Verbindungsart und Anmeldedaten derselben Kamera ändern. Die bisherige UID wird beim Anmelden geprüft. Bestehende Entitäts-IDs und Automationen bleiben erhalten. Die Konfigurationsentitäten können weiterhin in Automationen genutzt werden.

## Welche Funktionen bietet eine Kamera?

**Seitenleiste → Reolink Direct → Kamera wählen**. Das Panel liest pro Gerät und Kanal die gemeldeten Fähigkeiten, aktuellen Werte und angebotenen Auswahllisten über den Reolink-Client. Das Modell dient der Anzeige. Welche Felder erscheinen, hängt von Hardware, Firmware, Kanal und den Berechtigungen des Kamerakontos ab. Aufklappen oder Wechseln der Tabs sendet keinen Stellbefehl.

Das Panel benötigt für Kameraeinstellungen keine Home-Assistant-Entitäten. Es funktioniert unabhängig davon, ob vorhandene Regler in Home Assistant aktiviert sind oder umbenannt wurden. Bestehende Entitäten für Automationen bleiben erhalten. Nur die lokale Personenprüfung und die lokale Audioanalyse gehören zur Integration selbst. Die Auswahllisten für externe Tonquellen und Wyoming-Dienste beziehen sich weiterhin auf die dafür eingerichteten Quellen in Home Assistant.

| Tab | Beispiele, falls vom jeweiligen Kanal gemeldet |
| --- | --- |
| Kamera | PIR, Status-LED, IR, Licht, Tag/Nacht, Umschaltschwelle, Anti-Flimmern, Bildwerte, Autofokus, optischer Zoom und Fokus |
| Kamera mit PTZ | Automatische Rückkehr, Startposition und Wartezeit, Kalibrierung, automatische Verfolgung und Rückkehr nach Stillstand oder Verschwinden |
| Erkennung | Bewegungs- und PIR-Empfindlichkeit, native Babyschrei-Empfindlichkeit, KI-Empfindlichkeit und Auslöseverzögerung je unterstützter Klasse |
| Kamera → Hauptstream und Nebenstream | Die vom Gerät angebotenen Bitraten und Bildraten je Stream |
| Audio | Mikrofon für Aufzeichnungen, Lautstärke und separat die lokale Tonanalyse von Reolink Direct |
| Aufzeichnung und Ereignisse im Tab Kamera | Ereignisaufzeichnung, Nachlaufzeit, E-Mail, FTP, Push und Sirene bei Ereignissen |
| Wartung im Tab Kamera | Modell und installierte Firmware, ggf. bekannter Updatehinweis, Neustart und Zeitsynchronisation bei Einzelgeräten |

**Übernehmen** sendet einen einzelnen zulässigen Wert über den lokalen Kamerazugang. Die Integration prüft Kameraschlüssel, Kanal, Funktion, bisherigen Wert, Grenzen und Auswahlmöglichkeiten. Fehlerhafte Eingaben, veraltete Werte und nicht unterstützte Befehle werden zurückgewiesen. Für Aktionen wie Kalibrieren, Neustart und das Überschreiben der Startposition ist eine Bestätigung erforderlich. Die Firmwareanzeige stößt weder eine Internetabfrage noch eine Installation an.

**Erneut laden** liest den aktuellen Stand des Reolink-Clients. Das Öffnen des Panels löst keine zusätzliche Abfrageschleife für Akkukameras aus. Für eine Erkennung mit Wert 0 gilt der von der Kamera gemeldete Wert. Ein fehlender Wert wird nicht als 0 angezeigt. Die lokale Personenprüfung arbeitet auch bei deaktiviertem Zahlenregler direkt mit dem Scanner. Die Pegelanzeige im Audiobereich liest den aktuellen Messwert direkt aus der laufenden Analyse.

Ein Beispiel für zwei mögliche Profile: Eine Argus mit PIR meldet Bewegungs- und Akkuoptionen. Eine E1 Zoom mit Schwenk- und Neigefunktion kann zusätzlich ihre PTZ- und Tracking-Funktionen anbieten. Das Bild in den Kamera-Apps und der lokale Funktionsumfang können sich unterscheiden. Für eine bisher nur über die offizielle Reolink-Integration verbundene Kamera ist eine eigene Anmeldung bei Reolink Direct erforderlich. Prüfe bei PTZ-Kameras nach dem Schwenken die Ausrichtung der Raumeinmessung.

## Sprache und Bedienung

Das Panel verwendet die Profilsprache und das gewählte Farbschema. Deutsch gilt auch für de-AT und de-CH. Für weitere Sprachen gilt Englisch. Die Spracherkennung hat eine eigene Einstellung. Der Name in der Seitenleiste und das Logo sind für alle Benutzer gleich. Der gemeinsam gespeicherte Grundriss und automatisch erzeugte Entitätsnamen folgen der Systemsprache.

## Kamera-Lasttest

Öffne **Allgemein → Kamera-Lasttest**. Wähle **Nur aktive Prüfungen** für den aktuellen Betrieb oder **Alle auswählen** für die volle Kameragruppe. Bestätige **Lasttest starten**. Auch pausierte Kameras können aufwachen. Drei Runden rufen jeweils bis zu acht Bilder gleichzeitig ab und nutzen die lokale Erkennung. Nach 15 Minuten endet die Messung. Beim Abbrechen dürfen laufende Abrufe und Analysen fertig werden.

Der Vorschlag verwendet den größeren Wert aus der langsamsten Runde und der Summe der längsten Analysen pro Kamera. Hinzu kommen 20 % Reserve und 10 Sekunden Pause, aufgerundet auf zehn Sekunden. Für Akkukameras gilt ein Vorschlag von mindestens 60 Sekunden. Nur vollständige Messungen liefern einen Vorschlag. Stelle den Wert bei Bedarf je Kamera unter **Erkennung** ein. Das Ergebnis bleibt bis zum nächsten Test oder Neustart im Speicher.

### Automatischer Puffer und Ereignisse

Unter **Aufnahmen & Synchronansicht → Live-Bilder** wählst du die Kameras und das Bildintervall. Mit **Verzögerung automatisch anpassen** gilt der gewählte Wert als Obergrenze (0, 5, 10, 20 oder 30 Sekunden). Sonst ist die Verzögerung fest. Starte die Ansicht nach einer Änderung erneut. Die Automatik berücksichtigt den längsten der letzten fünf erfolgreichen Abrufe je Kamera und das Bildintervall. Sie verschiebt die gemeinsame Uhr schrittweise. Während eine Kamera noch antwortet, laufen die anderen weiter.

- **Abruf** misst die Zeit von der Anfrage im Browser bis zur Antwort für das angezeigte Bild. Fehlt das Bild, siehst du die Dauer des letzten erfolgreichen Abrufs.
- **Bildalter** zählt ab dem Empfang in Home Assistant und läuft auch bei Pause weiter. Die Zeit neben der Uhrzeit in der Kachel zeigt den Abstand zur gemeinsamen Wiedergabezeit.
- **Bildversatz** ist der Abstand zwischen dem ältesten und dem neuesten sichtbaren Bild. Er erscheint ab zwei Bildern. Die Zeiten geben den Empfang wieder. Kamerainterne Verzögerungen und abweichende Systemuhren können die Messung beeinflussen.

Wähle unter **Aufnahmen** die Startzeit und **1 Stunde suchen**. Unter **Ereignisse** hat jede ausgewählte Kamera eine Spur mit derselben Zeitskala. Filtere nach Kamera, Bewegung, Person, Tier oder Fahrzeug und nach Quelle (SD-Index, Dateimarkierung, HA-Verlauf, Kamera oder lokale Analyse). Filter ändern nur die Trefferansicht. Die ausgewählten Kameras bleiben synchron.

Wähle **0, 2 oder 4 Sekunden Vorlauf** und tippe auf die Spur. Die zeitlich nächste Markierung öffnet sich auf allen Kameras. Mit der Tastatur öffnest du den ersten Treffer der Spur. Über die Liste kannst du jeden Treffer einzeln auswählen, auch bei gleicher Uhrzeit. Am Beginn des Suchfensters oder an einer Dateigrenze kann der Vorlauf kürzer ausfallen. Starte die Wiedergabe mit **Abspielen**.

Farbflächen zeigen Aufnahmen, Schraffur zeigt Aufnahmelücken und gelbe Striche markieren Ereignisse. **Keine Ereignisdaten** bedeutet, dass keine Ereignisinformationen vorliegen. Eine Aufnahme kann trotzdem vorhanden sein. Bei einem Abruffehler oder einer gekürzten Liste bleibt die Abdeckung im übrigen Bereich ungewiss. Dateimarkierungen beziehen sich auf den Clipbeginn. Der SD-Index ist modellabhängig. Das lokale Protokoll enthält höchstens 200 Einträge pro Kanal seit dem Start. Die Ansicht zeigt bis zu 500 Ereignisse je Kanal.

**Allgemein → Kameraübersicht → Verbindungsstatus** zeigt den letzten erfolgreichen Kontakt, die Fehlerphase und den nächsten bekannten Versuch in der Ortszeit des Browsers. Wenn keine Kamera geladen ist, öffnet sich der Status direkt. **Status aktualisieren** liest gespeicherte Daten, ohne die Kamera zu wecken. Lade die Seite nach der Rückkehr neu, falls die Kameraauswahl noch fehlt.

Bei einem vorübergehenden Fehler beim Start versucht die Argus nach 18 Sekunden einmal erneut, eine Verbindung aufzubauen. Danach plant Home Assistant die weiteren Versuche. Solange Home Assistant keinen genauen Zeitpunkt liefert, zeigt das Panel die Zuständigkeit an. Im Betrieb wartet der automatische Ereignisabruf der eigenständigen Argus 3 Pro nach Fehlern 20, 40, 80 und höchstens 120 Sekunden. Nach Erfolg gilt wieder der normale Abstand von 10 Sekunden.

Ein lokaler Router-Tracker (`device_tracker`, Zustand `home`, Attribut `ip` gleich der eingetragenen Kamera-IP) kann einen wartenden Versuch einmal pro Ausfall vorziehen. Ohne passenden Tracker bleiben die Zeitpläne aktiv. Der Schlafmodus allein löst keinen zusätzlichen Versuch aus. Bei einem Anmeldefehler aktualisiere die lokalen Kamerazugangsdaten über die Benachrichtigung von Home Assistant.
