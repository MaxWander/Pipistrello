# Bedienung und Referenzversuche

[Übersicht](README.md) · [Vergleich der sechs Entwürfe](SENSORVERGLEICH.md) · [Prüfstand](HIL.md)

## Sensoranordnung suchen

1. Öffne **index.html** im Browser und wähle oben **Optimierung**. Fünf Sensoren entsprechen der Diplomarbeit.
2. Klicke **Suche starten**. Die beiden Karten zeigen die geometrische Erfassung von Kugeln in einer gewählten Entfernung. Ziehe am Regler, um die Lücken im Nah- und Fernbereich zu vergleichen. Die Zielhöhe hängt vom Höhenwinkel und der Entfernung ab.
3. Vergleiche die Suchziele **Gleichmäßig abdecken**, **Front priorisieren** und **Ausfall verkraften**. Die Prozentzahl oben zeigt den jeweiligen Zielwert. Vergleiche verschiedene Profile anhand der Zeile „Gesamt“ und der beiden Teilmetriken.
4. Probiere **3–9 vergleichen** aus. Dabei startet jede Suche mit einer symmetrischen Referenz von −70° bis +70°. Wähle eine Anzahl in der Ergebnisleiste und exportiere die Werte über **Winkel & Werte**. Die [Beispieldaten](examples/Anordnungen.csv) enthalten alle sieben Konfigurationen für das gleichmäßige Profil.
5. Mit **Kandidat einsetzen** übernimmst du den Entwurf in die 3D-Szene. Die Zahlen rechts zeigen Azimut und Neigung. Mit dem Pfeil im Versuchsaufbau kehrst du zu den fünf ursprünglichen Sensoren zurück. Der Wechsel der Anordnung löscht den bisherigen Live-Verlauf.

![Automatischer Vergleich beider Sensoranordnungen](examples/Optimierung.jpg)

Der Vergleich nutzt einzelne Kugelziele und liefert eine modellabhängige Flächenabdeckung innerhalb eines definierten Zielraums. Im [Versuchsbericht zur Optimierung](OPTIMIERUNG.md) findest du Modell, Bewertungsregeln, Winkel und Grenzen.

## Prüfstand mit oder ohne Board

Öffne **Prüfstand** und teste zuerst das **virtuelle Board**. Im Kurztest mit angehakter falscher Antwort müssen 99 Ergebnisse übereinstimmen und eine Abweichung erscheinen. Unter [Pruefstand_virtuell.csv](examples/Pruefstand_virtuell.csv) findest du den Volltest ohne künstliche Fehler.

Für den ESP32-S3 brauchst du [den Sketch und die Anleitung](firmware/README.md). Sichere dein bisheriges Kameraprogramm vor dem Flashen. Erst danach **Prüfstand → USB-Verbindung → Port wählen**. Nach der ersten Antwort **Zur Testreihe** anklicken und ESP32-S3 als Testpartner prüfen. Der [Leitfaden zum Prüfstand](HIL.md) erklärt die Auswertung und die optionale Tonausgabe.

Beide Testpartner unterstützen genau fünf Sensoren. Die übrigen Konfigurationen lassen sich in der 3D-Simulation, mit dem Algorithmenvergleich und dem CSV-Export untersuchen.

![3D-Testfahrt](examples/Testhalle.jpg)

## In zwei Minuten zum ersten Versuch

1. Entpacke das ZIP. Öffne **index.html** mit einem Doppelklick in Chrome oder Edge. Für die Standalone-Datei reicht ebenfalls ein Doppelklick. Internet, Node.js, Kamera und Helm sind für die Simulation entbehrlich.
2. Lass die **Testhalle** in der Startposition. Der mittlere Sensor S3 meldet **1,63 m**. Der Abstand ergibt sich aus 2,10 m bis zur Kistenmitte abzüglich 0,33 m halber Tiefe und 0,14 m Modellradius.
3. Klicke rechts auf **S3**. S5 gewinnt jetzt mit **2,76 m**. Klicke erneut auf S3, um den Kanal wieder zuzuschalten. Über **Messfehler & Ausfälle** lassen sich mehrere Kanäle abschalten.
4. Wähle **Testfahrt**. Der Helm fährt auf einer 20-Sekunden-Schleife und dreht den Kopf. Probiere die Ansichten **3D**, **Draufsicht** und **Helm**. Die farbigen Kürzel S1 bis S5 sind die Legende für das Diagramm. Eine Lücke bedeutet, dass es keinen gültigen Messwert gab.
5. Mit **Auswahllogik** berechnest du 1.000 virtuelle Messzyklen für zwei Auswahlregeln. Ändere etwa den Öffnungswinkel und wiederhole den Vergleich. Für ein eigenes Protokoll deiner aktuellen Szene nutze **CSV exportieren**.

## Bedienung

| Aktion | Bedienung |
| --- | --- |
| Gehen und Kopf drehen | W A S D, Pfeile links und rechts. Eine Eingabe übernimmt die Steuerung und beendet die automatische Fahrt. |
| Kamera | Hintergrund in 3D ziehen, Mausrad zum Zoomen, Zielscheibe für die Startansicht. Die Draufsicht bleibt ortsfest ausgerichtet. |
| Neue Anordnung | Freies Feld wählen, Würfel mit Plus anklicken und auf freie Fläche klicken. Maximal 32 Prüfkörper. |
| Hindernis ändern | In 3D oder Draufsicht ziehen oder anklicken und entfernen. Ein verschobenes bewegliches Ziel wird statisch. |
| Fortlaufend oder einzeln | Pause und Start, daneben ein Messschritt von 0,1 s. Im Stand kann man die Konfiguration weiter untersuchen. |
| Ton | Kopfhörer bei geringer Lautstärke aufsetzen und Ton einschalten. Ohne Echo bleibt es still. |
| Rücksetzen | Pfeil oben stellt Objekte und Startpose der Szene wieder her. Pfeil im Versuchsaufbau setzt die Sensorparameter zurück. |
| Hilfe | Fragezeichen für die Modellbeschreibung, Steuerung für die Bildschirmtasten. Esc beendet die vergrößerte Ansicht. |

Beim Szenenwechsel, Neustart oder Neuladen geht der bisherige Verlauf verloren. Vorher als CSV sichern. Es gibt keine automatische Verbindung zu einem Gerät oder zu einem externen Dienst.

## Was wird simuliert?

| Größe | Grundlage |
| --- | --- |
| S1 bis S5 | Diplomarbeit, Druckseiten 83–84, Abb. 79. Von links nach rechts −70°, −35°, 0°, +35°, +70°. Rechts ist positiv. |
| Messung | Jeder HC-SR04 wird mit 81 räumlichen Strahlen modelliert. Der kürzeste Schnitt mit einem Quader zählt. Alle fünf Kanäle werden alle 100 ms Simulationszeit ausgewertet. |
| Modellannahmen | 1,60 m Höhe, 14 cm Radius, horizontale Montage, 15° voller Öffnungswinkel. Der gezeichnete Helm ist vergrößert. Die Fächer sind horizontale Schnitte, die Punkte die berechneten Kontakte. |
| Distanz | Modellbereich 3 bis 400 cm wegen der Nahbereichseinschränkungen auf S. 16–17. Ein fehlender oder deaktivierter Messkanal liefert −1. Das USB-Protokoll akzeptiert entsprechend dem V8-Format auch 1 und 2 cm. |
| Störung | Additive, gleichverteilte Streuung vor der Rundung in cm, begrenzt auf den Messbereich. Der Vergleich startet mit Zufallsstartwert 79 je Szene. |
| Auswahllogik | Die bereinigte V8-Variante wählt das kleinste gültige Echo. Der kleinere Index gewinnt bei Gleichstand. Kein Echo ergibt ID 0 und Entfernung −1. Alte Werte werden verworfen. |
| Alternative | Experimentelle Frontalgewichtung. Multipliziere die Distanzen von S1 bis S5 mit 2, 1,5, 1, 1,5 und 2. Die kleinste gewichtete Distanz bestimmt die Auswahl. Die Anzeige zeigt weiter den ungewichteten Abstand. |
| Audio | Synthetischer 443-Hz-Ton mit Browser-HRTF. In der Standardkonfiguration entsprechen −60°, −30°, 0°, 30°, 60° den WAV-Dateinamen der Empfängerfassung V5. Nach Übernahme einer individuellen Anordnung folgen die Töne den neuen Achsen. Die Originalklänge sind nicht enthalten. |

Die Rastergrenzen beschränken die Bewegung, erzeugen aber keine Echos. Die Testhalle und die Objekte sind konstruiert. Die Simulation modelliert weder Materialeigenschaften noch Mehrfachreflexion, Abschattung durch den Träger, Übersprechen, ESP-NOW oder reale Latenzen. Kleine Ziele zwischen Strahlen können fehlen. Der feste Simulationstakt ist unabhängig von den Wartezeiten der Helmfirmware. **Das Modell ist unkalibriert und ausschließlich für virtuelle Versuche gedacht.** Der Helm wurde für diese Version nicht vermessen.

## Referenzlauf

Die Datei [Vergleich.csv](examples/Vergleich.csv) enthält den Export mit Standardparametern. Jede Szene umfasst die Zeitpunkte 0,0 bis 19,9 s in 0,1-s-Schritten. Beide Regeln verwenden identische Messwerte. Eigene Umbauten in der Live-Ansicht ändern den standardisierten Vergleich nicht.

| Standardszene | Verschiedene Sensor-IDs | Zyklen ohne Echo |
| --- | ---: | ---: |
| Testhalle | 79 | 0 |
| Korridor | 146 | 0 |
| Querbewegung | 42 | 2 |
| Höhenversuch | 3 | 0 |
| Freies Feld | 0 | 200 |
| **Summe** | **270** | **202** |

**Beispiel aus der Testhalle nach 1,0 s.** S2 misst 157 cm, S3 misst 158 cm. Die Minimum-Regel wählt S2. Für die gewichtete Regel zählt S2 mit 235,5 cm und S3 mit 158 cm. So wechselt die Auswahl bereits bei einem Zentimeter Unterschied.

Im Korridor meldet die Minimum-Regel ausschließlich S1 oder S5. Auch die gewichtete Variante wählt dort kein einziges Mal S3. Der Wechsel zwischen zwei Sensoren kann dasselbe Objekt betreffen. Für eine Bewertung der Treffsicherheit müsste man vorher ein gewünschtes Ziel pro Szene definieren und gegen unabhängige Messungen prüfen.

## Datenformat und ESP32

Die CSV-Dateien verwenden UTF-8, Semikolon und Dezimalkomma. Abstände sind in Zentimetern, Positionen in Metern, Winkel in Grad angegeben. Die Ausfallmaske S00100 steht für S3 aus. Die Live-Datei umfasst bis zu 12.000 Zeitpunkte. Änderungen im Stand aktualisieren den letzten Eintrag. Geänderte Objektkoordinaten sind in dieser Messreihe nicht enthalten.

Für den USB-Vergleich die [Anleitung zum ESP32-S3](firmware/README.md) und den [Sketch](firmware/PipistrelloHIL/PipistrelloHIL.ino) verwenden. Falls Web Serial beim Öffnen als Datei fehlt, im entpackten Projektordner mit installiertem Python lokal starten.

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

Danach in Chrome oder Edge [das lokale Labor](http://127.0.0.1:8765/index.html) öffnen. Mit Strg+C den Server beenden. Im ESP32-Dialog wird die Hardwareantwort mit der Minimum-Regel verglichen, unabhängig von der ausgewählten Anzeigelogik. Der USB-Export protokolliert gültige Antworten und die Rundlaufzeit. Ausbleibende Antworten werden im Dialog angezeigt und zählen nicht als gültige Vergleiche.

## Entwicklung und Tests

Für die Entwicklung genügt es, `index.html` und die Dateien in `src/` zu bearbeiten und den Browser neu zu laden. Der optionale Build bündelt alle Quellen zu einer einzigen Datei `PipistrelloLab.html`. Die folgenden Befehle im Ordner `simulation/` mit Node.js 22 oder neuer ausführen. Es sind keine npm-Pakete erforderlich.

```sh
node build.cjs
node verify.cjs
```

Der folgende optionale Test kompiliert denselben Sketch mit einem minimalen Ersatz für Arduino Serial auf dem PC. Im Developer Command Prompt von Visual Studio unter Windows ausführen.

```bat
cl /nologo /EHsc /std:c++17 /I tests\mock tests\hil.cpp /Fe:hil.exe
node tests/replay.cjs hil.exe
```

Alternativ mit einem C++17-Compiler unter Linux oder macOS ausführen.

```sh
c++ -std=c++17 -I tests/mock tests/hil.cpp -o hil
node tests/replay.cjs ./hil
```

Die Prüfungen am PC decken keine reale Hardware ab. Der Build für den ESP32-S3 und ein echter USB-Durchlauf bleiben offen.

Das Helmfoto in der Hilfe stammt aus der gemeinsamen Diplomarbeit von Maximilian Wander und Sebastian Gmach. Die Daten in diesem Paket sind Simulationsergebnisse.
