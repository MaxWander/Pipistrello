# Pipistrello · Simulation Lab

**Wie viel Raum vor dem Helm erfassen fünf Ultraschallsensoren, und welche Änderung schließt die größten Lücken?** Das Labor verbindet eine begehbare 3D-Testhalle, die Suche nach Sensorwinkeln und einen Prüfstand für die Auswahl des nächsten Hindernisses.

[Sechs Entwürfe im Vergleich](SENSORVERGLEICH.md) · [Winkel optimieren](OPTIMIERUNG.md) · [ESP32-Prüfstand](HIL.md) · [Handbuch](HANDBUCH.md) · [Diplomarbeit](../README.md)

![Testhalle mit fünf simulierten Schallkegeln, Distanzverlauf und aktiver Auswahl von S3](examples/Testhalle.jpg)

## In zwei Minuten ausprobieren

1. Den Zweig mit dem Labor als ZIP herunterladen und entpacken oder das Repository klonen. **`simulation/index.html` lokal in Chrome oder Edge öffnen.** Die GitHub-Dateiansicht zeigt nur den Quelltext. Für die Simulation braucht es keine Installation und kein Board.
2. **Testfahrt** starten. In der Testhalle folgen die Messwerte den Hindernissen. Auf **S3** klicken und beobachten, welche Richtung die Logik nach seinem Ausfall auswählt.
3. **Sensorvergleich** öffnen. Zuerst den Nahbereich für fünf Ultraschallsensoren mit und ohne mittigen optischen Laufzeitsensor (ToF) vergleichen. Danach **Weiß · 0 klx** und **Volles Sichtfeld** auswählen. Jetzt verschiebt sich die Reihenfolge der Entwürfe.
4. Unter **Optimierung** sieben Sensoren wählen, **Mitte auf 0° / 0° fixieren** aktivieren und mit **Ausfall verkraften** suchen. Mit **Kandidat einsetzen** kommt der Entwurf in die Testhalle.

## Wie die Versuche zusammenhängen

| Versuch | Eingabe | Auswertung |
| --- | --- | --- |
| [Sensorvergleich](SENSORVERGLEICH.md) | Sechs feste Entwürfe, 12.000 einzelne Kugelziele | Gesamt-, Front-, Nah- und Fernabdeckung sowie Ausfall eines Moduls |
| [Optimierung](OPTIMIERUNG.md) | Drei bis neun Ultraschallmodule, Suchziel und Höhenbereich | Kandidat mit Azimut und Neigung je Modul, separater Testdatensatz |
| [Testhalle](HANDBUCH.md) | Fünf Szenen mit Quadern, Bewegung und Messfehlern | Echoverlauf, synthetischer Richtungston und zwei Auswahlregeln |
| [Prüfstand](HIL.md) | Fünf virtuelle Distanzkanäle, 100 oder 1.000 Zyklen | Soll-Ist-Vergleich im Browser oder per USB mit [separatem Sketch](firmware/README.md) |

Die Testhalle modelliert Ultraschall. ToF und Kamera gehören zur separaten Geometriestudie. Das Kameramodell prüft Bildlage und Größe. Objekte und Ampelfarben erkennt es nicht.

## An der Simulation weiterarbeiten

Im Verzeichnis `simulation/` mit Node.js 22 oder neuer ausführen. Die Oberfläche funktioniert direkt aus den Quelldateien. Der Build ist optional.

```sh
node verify.cjs
node study.cjs
node build.cjs
```

- **Prüfen** · `verify.cjs` führt die Tests aus und vergleicht alle 48 Ergebniszeilen mit der gespeicherten [Referenz](examples/Sensorvergleich.csv). Der zusätzliche [C++-Test](HANDBUCH.md#entwicklung-und-tests) spielt den Sketch auf dem PC durch.
- **Ändern** · In [architectures.js](src/architectures.js) liegen Winkel, Reichweitenprofile und Auswertung. [optimizer.js](src/optimizer.js) sucht neue Layouts. [model.js](src/model.js) enthält die Testhallengeometrie. [rig.js](src/rig.js) und [serial.js](src/serial.js) steuern die Prüfläufe.
- **Vergleichen** · Nach einer bewussten Modelländerung mit `node study.cjs` die CSV neu berechnen. Änderungen prüfen, Annahmen im Versuchsbericht aktualisieren und die Tests erneut ausführen. Beim Hinzufügen eines Entwurfs auch die Tests zu Varianten und Zeilenzahl ergänzen.
- **Weitergeben** · `node build.cjs` erzeugt `PipistrelloLab.html` als einzelne Offline-Datei inklusive Foto. Die Git-Historie enthält die editierbaren Quellen.

## Stand und Grenzen

Maximilian Wander und Sebastian Gmach entwickelten den ursprünglichen Helm gemeinsam an der HTL Anichstraße Innsbruck. Das Labor entstand später mit Unterstützung von Codex. Es ist ein unkalibriertes Simulationsmodell. Für einen validierten digitalen Zwilling fehlen Vergleichsmessungen am realen Helm.

Die 40 automatisierten Tests und 1.000 Referenzzyklen des Sketches am PC wurden geprüft. Der ESP32-S3-Build und ein Versuch über eine echte USB-Verbindung sind offen. Keine Freigabe zur Navigation. Der USB-Sketch ersetzt beim Flashen das bisherige Programm auf dem Board. Vorher sichern.

[MIT-Lizenz](../LICENSE) · Das Helmfoto stammt aus der gemeinsamen Diplomarbeit.
