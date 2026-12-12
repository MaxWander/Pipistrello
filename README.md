# Pipistrello

## Summary

Pipistrello is an assistive helmet prototype for blind people that uses ultrasound to detect obstacles and binaural audio to indicate their direction. Sebastian Gmach and Maximilian Wander built it over two years at HTL Anichstraße in Innsbruck.

**Kategoriesieger Mechatronik beim Tiroler Ingenieurpreis (TINIP) 2025** · Diplomarbeit **Sehr gut** · Biomedizin- und Gesundheitstechnik

<img src="media/pipistrello_helmet.jpg" width="370" alt="Fertiger Pipistrello-Helm mit vorne angeordneten Ultraschallsensoren und oben montiertem Elektronikgehäuse">

[Systemübersicht](#systemübersicht) · [Mein Beitrag](#mein-beitrag) · [Hardware](#hardware) · [Build und Flash](#build-und-flash)

## Weiterentwicklung · Simulation Lab

**Welche Hindernisse liegen zwischen den Schallkegeln?** Im [Simulation Lab](simulation/README.md) lassen sich der ursprüngliche Aufbau und fünf weitere Sensoranordnungen vergleichen. Eine 3D-Testhalle, die automatische Suche nach Sensorwinkeln und ein optionaler ESP32-S3-Prüfstand ergänzen den Versuch.

[![Die virtuelle Testhalle zeigt die fünf Messrichtungen und den zeitlichen Verlauf der Abstände](simulation/examples/Testhalle.jpg)](simulation/README.md)

[Sechs Entwürfe im Vergleich](simulation/SENSORVERGLEICH.md) · [Sensorwinkel optimieren](simulation/OPTIMIERUNG.md) · [Hardware-in-the-Loop](simulation/HIL.md)

Zum Ausprobieren das Repository herunterladen, entpacken und **`simulation/index.html`** lokal öffnen. Das Labor entstand nach der Diplomarbeit mit Unterstützung von Codex. Alle Abdeckungswerte stammen aus der Simulation. Der Originalaufbau ist im Folgenden dokumentiert.

## Systemübersicht

Der Unterstützungshelm für blinde Menschen misst in fünf Richtungen, wählt das nächstgelegene gültig erfasste Hindernis und gibt einen Warnton aus der zugehörigen Richtung über Stereo-Kopfhörer aus.

```mermaid
flowchart TD
    S["5 × Ultraschall und Temperaturfühler"] --> M1["Mikrocontroller 1 · ESP32 DevKit"]
    M1 --> E["ESP-NOW · Sensor-ID, Distanz und Status"]
    E --> M2["Mikrocontroller 2 · ESP32 Audio Kit"]
    M2 --> A["Binaurale WAV-Ausgabe · Stereo-Kopfhörer"]
    D["microSD · Audiodateien"] --> M2
    B["LiPo-Akkus und Ladeplatine"] --> M1
    B --> M2
```

## Mein Beitrag

Wir haben Pipistrello zu zweit entwickelt. Meine Schwerpunkte als **Maximilian Wander** waren:

- Gesamte Sensorik, von der Auswahl und Erprobung bis zur temperaturkorrigierten Abstandsmessung.
- Batteriemanagement einschließlich Spannungsmessung und Ladezustandsanzeige.
- Hardwaredesign und Umsetzung von Platine, Gehäuse, Halterungen und 3D-Druckteilen.
- Verbindung zum Audio-Mikrocontroller und Entscheidungslogik zur Auswahl der Audiodateien.

## Beitrag von Sebastian Gmach

- Sebastian hat Pipistrello über zwei Jahre gemeinsam mit mir entwickelt.
- Zur gemeinsamen Arbeit gehörten die Aufbereitung der Warntöne, das binaurale Feedback und die Wiedergabe auf dem zweiten Mikrocontroller. Das MATLAB-Beispiel stammt aus diesem Projektteil.
- Sebastian hat der Aufnahme seiner Beiträge und der Veröffentlichung des gemeinsamen Quellcodes unter MIT zugestimmt.

## Hardware

| Bauteil | Aufgabe |
|---|---|
| 5 × HC-SR04 | Ultraschallmessung in fünf Richtungen |
| 1 × DS18B20 | Temperatur für die Korrektur der Schallgeschwindigkeit |
| ESP32 DevKit | Messung, OLED-Anzeige, Akkuüberwachung und Funkübertragung |
| ESP32 Audio Kit, ES8388 | Funkempfang, WAV-Dekodierung und Stereo-Ausgabe |
| microSD und Stereo-Kopfhörer | Speicher und Ausgabe der Tonsignale |
| 2 × SSD1306-OLED | Anzeige von Sensorwerten und Batteriestatus |
| LiPo-Akkus und TP4056-Lademodule | Stromversorgung und Laden |
| Platinen, Gehäuse und Halterungen | Elektrischer und mechanischer Aufbau |

| Dokument | Export |
|---|---|
| Schaltplan Sensorplatine | [PDF](hardware/schematic/sensor_board_schematic.pdf) · [PNG](hardware/schematic/sensor_board_schematic.png) |
| Schaltplan Ladeplatine | [PDF](hardware/schematic/power_board_schematic.pdf) · [PNG](hardware/schematic/power_board_schematic.png) |
| Layout Sensorplatine | [Bottom-Layer](hardware/pcb/sensor_board_bottom.png) · [Top-Layer](hardware/pcb/sensor_board_top.png) |

Foto und Platinenabbildungen stammen aus der finalen Diplomarbeit, Abbildungen 45, 63 und 69–71. Der Schaltplan dokumentiert auch Anschlüsse aus der Entwicklung. Die Firmware in diesem Repo verwendet ESP-NOW zwischen den Controllern. Details zur [Abweichung bei Sensor 2](docs/system.md#anschluss-abgleichen) stehen in der technischen Dokumentation.

## Software

| Ordner | Inhalt |
|---|---|
| [Sensor-Firmware](firmware/sensor_node/) | Fünf Distanzmessungen, Temperaturkorrektur, OLED-Anzeigen und ESP-NOW-Sender |
| [Audio-Firmware](firmware/audio_node/) | ESP-NOW-Empfang, Sensor- und Akkuansagen und richtungsabhängige WAV-Ausgabe |
| [Arduino-Beispiele](firmware/examples/) | Eigenständige Demonstratoren für OLED-Startmenü und temperaturkorrigierte Messung |
| [MATLAB](audio/matlab/) | Ausgangston mit Ein- und Ausblendung, Visualisierung und WAV-Export |
| [Technische Dokumentation](docs/system.md) | Paketformat, Auswahl der Audiodateien und Herkunft der Firmware |

Die Sensor-Firmware überträgt die **Sensornummer und Distanz** des nächstgelegenen gültigen Echos. Die Audio-Firmware ordnet der Sensornummer die passende WAV-Datei zu und stellt die Lautstärke anhand der Distanz ein. Der [Ablauf und die Bytes auf der Schnittstelle](docs/system.md) sind separat dokumentiert.

## Build und Flash

1. Arduino IDE installieren und das [ESP32-Boardpaket von Espressif](https://developer.espressif.com/blog/2025/10/arduino-get-started/) einrichten.
2. Für den Sensor-Sketch über die Bibliotheksverwaltung **U8g2**, **OneWire**, **DallasTemperature**, **Adafruit GFX Library** und **Adafruit SSD1306** installieren. Für den Audio-Sketch [Arduino Audio Tools](https://github.com/pschatzmann/arduino-audio-tools) und [Arduino Audio Driver](https://github.com/pschatzmann/arduino-audio-driver) als Arduino-Bibliotheken installieren. Die Build-Umgebung steht in der [technischen Dokumentation](docs/system.md#build-umgebung).
3. [`audio_node.ino`](firmware/audio_node/audio_node.ino) öffnen, das passende ESP32-Boardprofil und den USB-Port wählen. Für die serielle Ausgabe den Monitor auf **115200 Baud** stellen. Die Firmware gibt beim Start die ESP-NOW-Adresse des Audio-Boards aus.
4. [`peer_config.example.h`](firmware/sensor_node/peer_config.example.h) neben dem Sensor-Sketch als `peer_config.h` speichern und dort die sechs Bytes der Audio-Board-Adresse eintragen. Diese lokale Datei wird von Git ignoriert.
5. [`sensor_node.ino`](firmware/sensor_node/sensor_node.ino) öffnen, das passende Sensor-Boardprofil und den USB-Port wählen. Beide Sketches erst kompilieren und dann jeweils auf das zugehörige Board laden.
6. Für Audio am Prüfaufbau eigene WAV-Dateien mit den [erwarteten Dateinamen](docs/system.md#dateien-auf-der-microsd-karte) in das Wurzelverzeichnis der microSD-Karte legen. Danach zuerst das Audio-Board und dann das Sensor-Board starten.

> [!NOTE]
> Pipistrello ist ein Diplomarbeitsprototyp für Versuche am Prüfaufbau. Der Warnbetrieb mit der aufbereiteten Firmware muss am Helm überprüft werden.

## Ergebnisse

- **Kategoriesieger Mechatronik**, Tiroler Ingenieurpreis (TINIP) 2025.
- Die Diplomarbeit wurde mit **Sehr gut** bewertet.
- Messwerte für diese Repository-Fassung sind noch zu ergänzen.

## Lizenz und Kontakt

Der eigene Quellcode steht unter der [MIT-Lizenz](LICENSE). Externe Bibliotheken haben ihre jeweiligen Lizenzen. Die Abbildungen sind mit Zustimmung der Projektautoren als Projektdokumentation enthalten.

**Maximilian Wander** · [GitHub profile](https://github.com/MaxWander)
