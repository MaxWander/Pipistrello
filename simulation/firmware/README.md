# ESP32-S3 als Teil des Prüfstands

Im Hardware-in-the-Loop-Modus (HIL) stammen die fünf Entfernungen aus der Simulation. Der ESP32-S3 entscheidet, welcher Sensor das nächste gültige Echo meldet. Der Rechner übernimmt Darstellung und Ton. Für den lokalen Simulationsmodus brauchst du den Sketch nicht.

## Das Board vorbereiten

1. Sichere den bisherigen Sketch und die zugehörigen Dateien. Beim Hochladen ersetzt du die auf dem Board laufende Firmware.
2. Schließe das ESP32-S3-Board mit einem USB-Datenkabel an. Kamera, Sensoren und SD-Karte sind für diesen Versuch entbehrlich. Bei zwei Buchsen ist die USB-UART-Brücke für den Einstieg am einfachsten.
3. Öffne [PipistrelloHIL.ino](PipistrelloHIL/PipistrelloHIL.ino) in der Arduino IDE. Wähle das Paket **esp32 von Espressif Systems**, das passende Boardprofil (z. B. **ESP32S3 Dev Module**) und den zugehörigen Port. Es sind keine zusätzlichen Bibliotheken nötig.
4. Bei einer USB-UART-Brücke sollte `Serial` auf UART0 liegen (**USB CDC On Boot** aus). Bei nativem USB am S3 nutze **USB CDC On Boot**. Lade den Sketch hoch und wähle den Port nach einem Neustart bei Bedarf erneut aus.
5. Teste den Sketch im seriellen Monitor mit **115200 Baud** und Zeilenende **Neue Zeile**. Schicke die unten gezeigten Eingaben einzeln ab. Schließe den Monitor danach, damit der Browser den Port öffnen kann.
6. Starte die Simulation in einer Desktopversion von Chrome oder Edge mit Web Serial und verbinde das Board über die Portauswahl im Labor. Falls das Board beim Öffnen neu startet, warte kurz auf die ersten Antworten.

## Protokoll und Testfälle

ASCII, eine Zeile pro Nachricht, mit LF abgeschlossen. Der Sketch akzeptiert zusätzlich CRLF. Alle Zahlen sind dezimal, ohne Leerzeichen. Eine Antwort gibt die Sequenznummer des Antrags zurück. Nach 65535 darf die Sequenz wieder bei 0 beginnen.

| Rechner → ESP32 | ESP32 → Rechner | Prüffall |
|---|---|---|
| `S,42,270,-1,83,145,400` | `R,42,3,83` | Mittlerer Sensor gewinnt |
| `S,43,-1,-1,-1,-1,-1` | `R,43,0,-1` | Kein altes Echo bleibt aktiv |
| `S,44,60,60,-1,90,90` | `R,44,1,60` | Kleinere ID gewinnt bei Gleichstand |
| `S,65535,-1,-1,-1,-1,400` | `R,65535,5,400` | Obergrenzen inklusive |
| `S,0,1,-1,-1,-1,-1` | `R,0,1,1` | Untergrenze inklusive |
| `S,1,0,10,20,30,40` | keine Antwort | 0 ist keine gültige Eingabe in cm |

Die Sensoren sind von links nach rechts als 1 bis 5 nummeriert. Gültig sind 1 bis 400 cm und `-1` für ein fehlendes Echo. Die Antwort enthält nach der Sequenz die Sensor-ID und die Entfernung in cm. Unvollständige, ungültige oder überlange Zeilen (mehr als 63 Bytes vor LF) werden vollständig verworfen. Ein ausbleibendes Antwortpaket ist ein Kommunikationsproblem und von der regulären Antwort `R,seq,0,-1` zu unterscheiden.

## Was dieser Versuch misst

Der Sketch übernimmt die Auswahl des kleinsten gültigen Wertes aus dem archivierten Pipistrello-Sender V8. Er setzt ID und Distanz vor jeder Entscheidung zurück. Dadurch wird bei fünf fehlenden Echos kein Ergebnis aus dem vorherigen Durchlauf weiterverwendet.

Statt der ursprünglichen ESP-NOW-Verbindung verwendet der Prüfstand USB und ein eigenes Textprotokoll. Weder Ultraschallechos noch Temperatur, Akkustand oder Audiowiedergabe werden auf dem Board gemessen. Die Zeit vom Senden bis zum Eintreffen der Antwort umfasst den Datentransport und die Verarbeitung auf beiden Seiten. Sie erlaubt keine Aussage zur tatsächlichen Warnverzögerung am Helm.
