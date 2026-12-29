# Installation und erste Kamera

[Startseite](../README.md) · [Bedienung](panel.md) · [Erkennung](erkennung.md) · [Audio](audio.md) · [Räume](raum.md) · [Fehlerhilfe](betrieb.md)

Du brauchst ein Home-Assistant-Administratorkonto, eine Kamera im lokalen Netzwerk und ihr lokales Kennwort. Halte die UID aus der Reolink-App bereit. Bei einer Akkukamera hilft es, die Liveansicht während der Anmeldung kurz zu öffnen.

## 1. Integration installieren

### Mit HACS

Öffne in HACS das Menü oben rechts und wähle **Benutzerdefinierte Repositories**. Füge diese Adresse als **Integration** hinzu.

```text
https://github.com/Nomis91/ha-reolink-direct
```

Suche **Reolink Direct**, lade die gewünschte Version herunter und starte Home Assistant neu. Falls eine Vorabversion fehlt, prüfe die Versionsauswahl. [Hilfe zu benutzerdefinierten HACS-Repositories](https://www.hacs.xyz/docs/faq/custom_repositories/)

### Manuell

Lade eine [Veröffentlichung](https://github.com/Nomis91/ha-reolink-direct/releases) herunter und entpacke sie. Kopiere den vollständigen Ordner `custom_components/reolink_direct` in das Verzeichnis `/config/custom_components/`. Prüfe, dass die Datei `/config/custom_components/reolink_direct/manifest.json` direkt dort liegt. Starte Home Assistant neu. Für die Python-Pakete braucht Home Assistant Zugriff auf die Paketquelle.

## 2. Kamera auswählen und anmelden

1. Unter **Einstellungen → Geräte & Dienste → Integration hinzufügen → Reolink Direct** eine gefundene Kamera wählen oder lokale IPv4-Adresse und UID eintragen. Mit **✓ Bereits eingebunden** gekennzeichnete Kameras stehen am Ende der Liste und sind für die Auswahl gesperrt. Die Anzahl zählt nur neue Kameras.
2. Mit dem lokalen Kamerakonto anmelden oder die Zugangsdaten einer eingerichteten Kamera übernehmen. Die Integration prüft Verbindung und UID.

Bei mehreren Kameras den Dialog für jedes Gerät erneut öffnen. Die verfügbaren Kanäle eines Hosts teilen sich einen Eintrag. Der Assistent speichert den Fortschritt pro Kanal.

| Feld | Verwendung |
| --- | --- |
| Gefundene Kamera | Eintrag mit IP und UID auswählen. Die Auswahl hat Vorrang vor den manuellen Feldern. |
| Lokale IPv4-Adresse | Bei manueller Einrichtung die Adresse aus der App verwenden. Unterstützt werden 10/8, 172.16/12 und 192.168/16. |
| Kamera-UID | Gerätekennung aus der App. Ohne IP nur verwendbar, wenn die lokale Suche die UID auflösen konnte. |
| Verbindung | Zuerst auto versuchen. Bei Bedarf tcp für dauerhaft versorgte Kameras, udp für Akkukameras ausprobieren. |
| Benutzername und Passwort | Lokales Kamerakonto mit den für die gewünschten Funktionen erforderlichen Rechten. |
| Anmeldung übernehmen | Ab der zweiten Kamera können Benutzername und Passwort aus einem bestehenden Eintrag kopiert werden. Diese Auswahl hat Vorrang vor eingegebenen Anmeldedaten. |

Die Suche sendet eine lokale IPv4-Broadcast-Anfrage an UDP 2015 und wartet drei Sekunden. Zusätzlich ordnet sie vorhandene Reolink-Gerätekennungen über MAC-Adressen den IP-Adressen von device_tracker-Entitäten zu. Ein Suchtreffer kann veraltet sein. Vor dem Anlegen überprüft die Integration die zurückgemeldete UID. Sie speichert die IP im Eintrag. Für stabile Adressen empfiehlt sich eine DHCP-Reservierung. Eine UID-Auflösung über die Cloud fehlt.

## 3. Assistent öffnen

1. **Reolink Direct** in der Seitenleiste öffnen und die Kamera auswählen. Der Assistent führt durch Kamera, Erkennung, Audio und Räume. Die Einstellungen für Hauptstream und Nebenstream findest du im Schritt **Kamera**. Die Hinweise berücksichtigen verfügbare Funktionen. Mit **Weiter** kannst du Vorgaben beibehalten. Speichere Änderungen im jeweiligen Tab.
2. **Später** blendet die Hilfe aus. Beim erneuten Öffnen startet sie beim zuletzt mit Weiter oder Zurück erreichten Schritt. Der Fortschritt wird pro Kanal in Home Assistant gespeichert. Ungespeicherte Eingaben gehen beim Neuladen verloren. **Abschließen** beendet die Führung für diese Kamera. **Assistent starten** öffnet sie erneut, ohne Einstellungen zurückzusetzen.

## 4. Verbindung prüfen

- **Bild:** Unter **Räume einmessen** in der Kachel **Kamerabild und Bodenfläche** einmal **Kamerabild laden** wählen. Prüfe, ob das Bild zur ausgewählten Kamera gehört. Du musst dafür keine Einmessung speichern.
- **Ereignis:** Öffne die Geräteseite und bewege dich vor der Kamera. Beobachte, ob der passende Sensor reagiert und wieder auf Aus wechselt.
- **Zweite Kamera:** Wiederhole die Anmeldung. Prüfe die Zuordnung vor dem ersten Speichern, besonders bei gleichartigen Modellen.

Wenn du eine Akkukamera verwendest, beginne mit manuellen Bildprüfungen. Danach kannst du ein passendes [Prüfintervall](erkennung.md) wählen.

**Passwort geändert?** Öffne die Home-Assistant-Meldung zur erneuten Anmeldung. Gib unter **Erneut anmelden** den Benutzernamen und das aktuelle Passwort der Kamera ein. Reolink Direct prüft die Anmeldung und die UID, aktualisiert den bestehenden Eintrag und lädt ihn neu. Entitäten, Einmessung und Einstellungen bleiben erhalten.

**IP-Adresse oder Passwort ändern:** Öffne den Eintrag unter **Einstellungen → Geräte & Dienste → Reolink Direct → Neu konfigurieren**. Für dieselbe Kamera die lokale Adresse, Verbindung und Anmeldung anpassen. Ein leeres Passwortfeld behält das bisherige Kennwort.
