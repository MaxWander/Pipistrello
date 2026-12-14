# Welche Sensoranordnung deckt den Raum vor dem Helm ab?

[Labor starten](README.md#try-a-failure-in-two-minutes) · [48 CSV-Zeilen](examples/Sensorvergleich.csv) · [Rechenmodell](src/architectures.js) · [Tests](tests/architectures.cjs)

**Der größte geometrische Gewinn im Standardversuch entsteht mit neun Ultraschallsensoren.** Sie treffen 7.205 von 12.000 virtuellen Zielen. Die fünf ursprünglichen Richtungen treffen 3.957. Für einen ersten Umbau ist ein einzelner mittiger ToF-Sensor interessant. Im Nahbereich steigt die simulierte Abdeckung damit von 47,83 % auf 63,14 %, während die fünf Schallrichtungen erhalten bleiben.

![Sechs Entwürfe mit denselben Kugelzielen und einem Schnitt in einem Meter Entfernung](examples/Sensorvergleich.jpg)

## Ein gemeinsamer Versuch

Jede Zeile verwendet dieselben 12.000 Zielpositionen. Die Standardwerte sind 4 m Ultraschallreichweite, 15° voller Öffnungswinkel, 1,10 m ToF-Reichweite mit 8 × 8 Zonenachsen und ein Höhenbereich von −22° bis +10°. Alle Prozentangaben beziehen sich auf den Anteil der geometrisch erfassten Kugeln innerhalb der jeweiligen Gruppe.

| Aufbau | Treffer | Gesamt | Vorn | Nah | Fern | Bei Ausfall |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 5 × Ultraschall, Originalwinkel | 3.957 | 32,98 % | 23,52 % | 47,83 % | 23,42 % | 25,72 % |
| 7 × Ultraschall | 5.970 | 49,75 % | 54,08 % | 70,47 % | 36,00 % | 42,70 % |
| **9 × Ultraschall** | **7.205** | **60,04 %** | **59,62 %** | **79,69 %** | **46,53 %** | **53,64 %** |
| 5 × Ultraschall + 1 × ToF | 4.515 | 37,63 % | 37,47 % | 63,14 % | 23,42 % | 30,62 % |
| 3 × ToF | 2.758 | 22,98 % | 25,30 % | 75,69 % | 0,00 % | 15,43 % |
| 5 × Ultraschall + ToF + Kamera | 4.515 | 37,63 % | 37,47 % | 63,14 % | 23,42 % | 30,62 % |

- **Vorn** umfasst 3.992 Ziele innerhalb von ±25°. **Nah** umfasst 3.644 Ziele bis 1,50 m, **fern** 3.314 Ziele ab 3 m. Diese Gruppen können sich überschneiden.
- **Bei Ausfall** ist die kleinste verbleibende Gesamtabdeckung, wenn jeweils genau ein Distanzmodul ausfällt. Bei ToF entfallen dabei alle 64 Zonen des Moduls. Die CSV zählt die Ultraschallmodule von links nach rechts, danach die ToF-Module.
- **Kamera** bedeutet eine hypothetische Lochkamera mit 640 × 480 Pixeln, 60° horizontalem Sichtfeld und einem Mindestdurchmesser von 16 Pixeln. Bei 34,98 % der Ziele liegt der Mittelpunkt im Bild und die geschätzte Größe reicht aus. 12,30 % aller Ziele erfüllen zugleich das Distanzkriterium. Eine Kamera liefert hier keine zusätzliche Distanz. Das Modell bildet weder die reale Weitwinkeloptik noch eine Bilderkennung ab.

## Warum sich die Rangfolge ändert

Beide ToF-Modelle haben ein quadratisches Sichtfeld von 45° × 45°. **Zonenachsen** prüft nur einen Strahl je Zone. Kleine Kugeln können zwischen die Strahlen fallen. **Volles Sichtfeld** zählt jede geometrische Überschneidung innerhalb der Reichweite. Das ist eine optimistische Annahme. Der Ultraschall wird durchgehend als ideal gefüllter Kegel modelliert. Diese Asymmetrie beeinflusst den Vergleich.

| ToF-Szenario | Modellgrenze | 3 × ToF, Zonenachsen | 3 × ToF, volles Sichtfeld | 5 × Ultraschall + ToF, Zonenachsen |
| --- | ---: | ---: | ---: | ---: |
| Weiß, 0 klx | 3,10 m | 55,66 % | **75,46 %** | 46,07 % |
| Grau, 0 klx | 1,10 m | 22,98 % | 24,23 % | 37,63 % |
| Weiß, 5 klx | 1,00 m | 20,47 % | 21,48 % | 36,92 % |
| Grau, 5 klx | 0,65 m | 12,13 % | 12,72 % | 35,01 % |

Bei Weiß und 0 klx liegen drei ToF-Module im Nahbereich bereits mit Zonenachsen bei 90,31 %. Unter diesen Annahmen führen sie im Nahbereich vor den neun Ultraschallsensoren. Bei Grau und 5 klx sinkt ihre Nahabdeckung auf 39,96 %. Die Lichtauswahl ändert nur die angenommene ToF-Reichweite.

Die Grenzen sind aus typischen Werten der Eckzonen des VL53L5CX bei 8 × 8 Zonen und 15 Hz abgeleitet. ST verwendete vollflächige Ziele mit 88 % bzw. 17 % nominalem Reflexionsgrad. Die Übertragung eines Eckwerts auf alle Zonen und auf kleine Kugeln ist eine Modellannahme. Quellen sind das [ST-Datenblatt DS13754, Revision 13, Tabelle 20](https://www.st.com/resource/en/datasheet/vl53l5cx.pdf#page=22) und [STs Beschreibung des Sichtfelds](https://www.st.com/content/dam/dc21/conference-sessions/tt_6_kvam.pdf#page=8).

## Geometrie und Reproduktion

Der Zufallsstartwert 2026 erzeugt pro Zelle eines Rasters aus 100 Azimut-, 20 Höhenwinkel- und 6 Distanzintervallen eine Kugel mit 20 cm Durchmesser. Die Mittelpunkte liegen zwischen −75° und +75° sowie 0,40 und 4,00 m vom Helmzentrum entfernt. Das Raster gewichtet Winkel und Distanz gleichmäßig. Eine Gleichverteilung im Raum oder eine Häufigkeitsverteilung realer Hindernisse wäre ein anderer Versuch.

Die Sensorpositionen liegen auf einem Bogen mit 14 cm Radius. In den kombinierten Entwürfen teilen sich zentrale Module idealisiert denselben Montagepunkt. Jedes Ziel steht einzeln. Eine Überschneidung ab 3 cm bei Ultraschall oder 2 cm bei ToF bis zur jeweiligen Reichweitengrenze zählt als Treffer. Mehrere Treffer derselben Kugel zählen für die Abdeckung nur einmal.

| Entwurf | Azimut in Grad von links nach rechts | Neigung in Grad |
| --- | --- | --- |
| 5 × Ultraschall | −70, −35, 0, 35, 70 | alle 0 |
| 7 × Ultraschall | −62, −42, −22, 0, 18, 41, 63 | −13, −4, −13, 0, −10, −6, −13 |
| 9 × Ultraschall | −66, −49, −33, −17, 0, 18, 35, 50, 65 | 1, −14, −1, −14, 0, −11, −1, −14, −4 |
| 1 oder 3 × ToF | 0 bzw. −45, 0, 45 | alle 0 |

Die fünf Originalwinkel stammen aus der Diplomarbeit, S. 83–84, Abb. 79. Für sieben Module wurde das Profil „Ausfall verkraften“ gewählt, für neun „Gleichmäßig abdecken“, jeweils mit festem Mittelsensor und Startwert 79. Die [Optimierung](OPTIMIERUNG.md) und die hier ausgewertete Zielmenge verwenden verschiedene Zufallsfolgen. Die Prozentwerte können daher leicht abweichen. Die sechs Entwürfe sind feste Beispiele. Die Studie isoliert den Effekt der Sensoranzahl nicht, da auch Winkel und Suchziel variieren.

Im Ordner `simulation/` prüft `node study.cjs --check` die acht Szenarien gegen die CSV. Im Browser exportiert **Alle 8 Szenarien als CSV** beide ToF-Modelle und alle vier Profile mit der aktuell gewählten Ultraschallreichweite, Kamerakonfiguration und Höhenverteilung. Die Einstellung „Entfernung“ verändert nur die Schnittbilder.

## Welcher Versuch folgt am echten Aufbau?

1. Zunächst auf einem Tisch die fünf ursprünglichen Richtungen mit und ohne zentralen ToF-Sensor vergleichen. Dieselben Zielpositionen markieren und die echten Montageversätze dokumentieren.
2. Helle und dunkle Flächen, dünne Stangen und schräg stehende Ziele testen. Auch leere Durchläufe aufnehmen, um Fehlalarme zu erfassen.
3. Je Ziel Position, Referenzabstand, Messwerte, fehlende Echos, Warnrichtung und Zeit bis zur Ausgabe speichern. Bei sieben oder neun Modulen außerdem Messzyklus, Übersprechen und Stromaufnahme prüfen.
4. Einen Teil der Messungen zur Kalibrierung nutzen. Die verbleibenden Positionen erst zur Prüfung des angepassten Modells heranziehen.

Die Zahlen oben sind geometrische Simulationsergebnisse. Sie belegen weder eine reale Erkennungsquote noch die Sicherheit eines Assistenzsystems.
