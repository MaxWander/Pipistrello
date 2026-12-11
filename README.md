# Pipistrello

**Tragbarer Prototyp zur Hinderniserkennung für Menschen mit Sehbeeinträchtigung**

Diplomarbeit · Biomedizin- und Gesundheitstechnik · HTL Anichstraße, Innsbruck · 2024/25

Pipistrello misst Abstände mit fünf Ultraschallsensoren am Helm. Das System wertet die Messungen aus und kann Hinweise über Stereo-Kopfhörer ausgeben. Binaural bearbeitete Signale vermitteln dabei die Richtung eines Hindernisses. Ein OLED-Display zeigt Informationen am Gerät an.

## Was du hier findest

| Komponente | Inhalt |
| --- | --- |
| [Firmware mit Startmenü](firmware/Mit_Bootup_Menu/Mit_Bootup_Menu.ino) | ESP32-Sketch für fünf Ultraschallsensoren und ein SSD1306-OLED mit Startmenü |
| [Firmware mit Temperaturmessung](firmware/mit_temperatur_ohne_Kreuze/mit_temperatur_ohne_Kreuze.ino) | ESP32-Sketch mit Temperaturmessung zur Korrektur der Schallgeschwindigkeit bei der Abstandsberechnung |
| [Tonerzeugung in MATLAB](audio/matlab/Audio_432Hz_erstellen_V6gmach_grafik.m) | Erzeugt einen Warnton mit sanftem Ein- und Ausblenden, visualisiert das Signal und exportiert es als WAV |

Die beiden Sketches sind eigenständige Entwicklungsstände. Der MATLAB-Code zeigt die Erzeugung des Ausgangstons. Die binaurale Verarbeitung und die Wiedergabe am Helm gehören zum Gesamtprojekt.

## Einstieg

**Firmware.** Öffne den gewünschten Sketch in der Arduino IDE. Wähle das passende ESP32-Board und installiere **U8g2**. Die Variante mit Temperaturmessung benötigt zusätzlich **OneWire** und **DallasTemperature**. Die GPIO-Belegung steht im jeweiligen Sketch und unterscheidet sich zwischen den Varianten.

**Audio.** Starte das MATLAB-Skript in einem beschreibbaren Arbeitsordner. Es erzeugt `sinus_gefaded_Pipistrello.wav` und zeigt den Ton vor und nach dem Ein- und Ausblenden. Der historische Dateiname enthält „432Hz“. Im Skript sind **443 Hz** eingestellt.

> [!NOTE]
> Pipistrello ist ein Diplomarbeitsprototyp. Die enthaltenen Sketches eignen sich zur Demonstration am Prüfaufbau.

## Team und Zustimmung

| Autor | Beitrag zur Diplomarbeit |
| --- | --- |
| **Maximilian Wander** | Hardware und Sensorik. Auswahl und Erprobung der Abstandssensoren, parallele Ultraschallmessung, Platinen und Stromversorgung, Konstruktion der Halterungen und des Gehäuses sowie OLED-Startmenü. |
| **Sebastian Gmach** | Software und Aktorik. Aufbereitung der Warntöne, Entwicklung der binauralen Audioausgabe über Stereo-Kopfhörer und Ausgabe von Systeminformationen. Das MATLAB-Beispiel in diesem Repo stammt aus diesem Projektteil. |

Sebastian Gmach hat der Aufnahme seiner hier enthaltenen Beiträge in dieses GitHub-Repository zugestimmt.
