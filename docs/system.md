# Firmware und Schnittstelle

## Ablauf der Audioauswahl

```mermaid
flowchart TD
    M["Fünf Echozeiten erfassen"] --> T["Abstände mit gemessener Temperatur berechnen"]
    T --> V{"Mindestens ein gültiges Echo?"}
    V -- "Ja" --> N["Kleinste gültige Distanz und Sensor-ID senden"]
    V -- "Nein" --> Z["Sensor-ID 0 senden"]
    N --> D["Datei nach Sensor-ID auswählen"]
    D --> L["Lautstärke nach Distanz setzen und WAV abspielen"]
    Z --> S["Keine Richtungsdatei starten"]
```

Der Sender prüft die Sensoren beim Start und überträgt einmal den Sensortest und den Akkustand. Im anschließenden Messbetrieb erfolgen die fünf Trigger-/Echo-Messungen nacheinander. Temperaturmessung und Distanzmessung laufen in getrennten FreeRTOS-Tasks. Ein fehlendes Echo oder ein Ergebnis außerhalb des im Code vorgesehenen Bereichs wird verworfen. Der Empfänger verwendet die jüngste vorliegende Hindernismeldung und bearbeitet die Ansagen separat.

## ESP-NOW-Paketformat

Die Paketlänge bestimmt den Nachrichtentyp. Alle Mehrbyte-Werte verwenden Little Endian.

| Paketgröße | Aufbau | Verarbeitung |
|---|---|---|
| 2 Byte | Akkustand als `uint16_t` in Prozent | Wählt eine Akkuansage. Die Schwellen liegen bei 80, 60, 40 und 20 Prozent. |
| 3 Byte | Byte 0 Sensor-ID, Bytes 1–2 Abstand in cm als `uint16_t` | IDs 1–5 wählen eine Audiodatei. ID 0 bedeutet kein gültiges Echo. |
| 10 Byte | Fünf vorzeichenbehaftete 16-Bit-Abstände in Sensorreihenfolge | `0xFFFF` entspricht −1. Bei fehlendem Echo nennt die Ansage die betreffenden Sensoren. |

Die Warnlautstärke im Hindernismodus folgt `1 − min(Abstand, 400) / 400`. Die Obergrenze von 400 cm ist ein Wert aus dem Code.

## Dateien auf der microSD-Karte

| Funktion | Dateinamen |
|---|---|
| Sensor-IDs 1–5 | `binaural_ele0_azi300.wav`, `binaural_ele0_azi330.wav`, `binaural_ele0_azi0.wav`, `binaural_ele0_azi30.wav`, `binaural_ele0_azi60.wav` |
| Systemstart | `greeting_pipistrello.wav`, `sensorcheck_starting.wav` |
| Sensortest | `Attention.wav`, `One.wav`, `Two.wav`, `Three.wav`, `Four.wav`, `Five.wav`, `Please_check.wav`, `All_connected.wav` |
| Akkustatus | `battery_full.wav`, `battery_high.wav`, `battery_medium.wav`, `battery_low.wav`, `battery_critical.wav` |

Das MATLAB-Beispiel in [`generate_warning_tone.m`](../audio/matlab/generate_warning_tone.m) erzeugt eine WAV-Datei mit dem Ausgangston in der aktuell im Skript eingestellten Frequenz von 443 Hz. Die fünf richtungsabhängigen Dateien benötigen binaurale Aufbereitung. Die Archiv-Audiodateien und die HRTF-Datensätze sind nicht Bestandteil dieses Repos.

## Build-Umgebung

In den Projektunterlagen sind Arduino IDE 2.3.4, MATLAB R2024b, Audacity 3.7.1, Inventor 2025 und Altium 2022 dokumentiert. Die ursprüngliche ESP32-Core-Version ist dort offen. Der Code des Empfängers verwendet die ESP-NOW-Callback-Signatur mit Empfangsmetadaten.

## Anschluss abgleichen

Im PDF-Schaltplan der Sensorplatine ist `Trig2` mit GPIO 25 und `Echo2` mit GPIO 26 verbunden. Im archivierten Sender V8 stehen diese beiden Zuordnungen umgekehrt. Der Sketch behält die Zuordnung des archivierten Senders bei. Vor dem Flashen für einen konkreten Aufbau die Verkabelung von Sensor 2 prüfen und die beiden Pin-Definitionen bei Bedarf anpassen.

## Herkunft der Firmware

Für Sender und Empfänger dient das vollständige ESP-NOW-Paar **V8/V5** im Archivpfad `Gmach/ESP_NOW` als Grundlage. Im Diplomarbeitsarchiv liegen gleich benannte, abweichende Dateien für die Dokumentationsabgabe. Die I²C-Entwicklungsvariante gehört zur Vorgeschichte der Funklösung.

Für das Repository wurden die Geräteadresse ausgelagert, Debug-Ausgaben und unbenutzte Codeblöcke entfernt und SD-Zugriffe aus dem WLAN-Callback in die Hauptschleife verschoben. Bei einer Messung ohne gültiges Echo sendet der Sensor-Knoten jetzt ID 0. Die Ordner unter `firmware/examples` enthalten separat benannte Entwicklungsbeispiele.
