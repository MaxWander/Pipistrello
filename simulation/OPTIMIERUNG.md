# Generative Optimierung der Sensoranordnung

Die Suche verändert Azimut und Neigung der vorgegebenen Anzahl von Sensoren. Ein Kandidat ist eine konkrete Anordnung, die du im geometrischen Modell untersuchen kannst. Die simulierten Zieltreffer sind keine Messungen am Helm.

## Ein reproduzierbarer Versuch

Beginne mit fünf waagerechten Sensoren bei −70°, −35°, 0°, 35° und 70°. Der Öffnungswinkel beträgt 15°, die Reichweite 400 cm und der Startwert 79. Wähle für den ersten Durchlauf das ausgewogene Profil. Wiederhole die Suche mit identischer Startanordnung und dem Frontprofil. Vergleiche die Frontabdeckung und die Randbereiche. Für eine andere Sensoranzahl ist die symmetrische Verteilung von −70° bis 70° eine mögliche Referenz.

Die folgende Tabelle zeigt einen Lauf mit diesen fünf Sensoren. Alle Werte beziehen sich auf dieselben 12.000 separaten Testziele. In der ersten Zeile steht die jeweilige unveränderte Referenz. Die Spalten sind über alle Profile hinweg direkt vergleichbar.

| Anordnung | Alle Ziele | Frontsektor | Schlechtester Einzelausfall |
|---|---:|---:|---:|
| Ausgangslage | 33,02 % | 23,32 % | 25,67 % |
| Ausgewogen | 37,68 % | 27,16 % | 30,10 % |
| Schwerpunkt vorn | 34,88 % | 65,28 % | 27,28 % |
| Ausfallrobust | 37,68 % | 27,16 % | 30,10 % |

Die ausgewogene Suche trifft 4.522 der 12.000 Kugeln, die Referenz 3.962. Das entspricht einem Gewinn von 4,67 Prozentpunkten vor Rundung. Das Frontprofil konzentriert die Sensoren stark in der Mitte. Außerhalb des Frontsektors trifft es nur 1.569 der 7.991 Ziele. Die ursprüngliche Anordnung trifft dort 3.027. Ausgewogenes und robustes Profil führen bei diesem Startwert zur gleichen Anordnung.

| Sensor | Azimut, ausgewogen | Neigung, ausgewogen | Azimut, Frontprofil | Neigung, Frontprofil |
|---|---:|---:|---:|---:|
| S1 | −61° | −12° | −20° | 0° |
| S2 | −33° | −12° | −5° | −14° |
| S3 | −4° | −11° | 10° | 2° |
| S4 | 33° | −13° | 25° | −13° |
| S5 | 60° | −5° | 58° | −8° |

## Fester Mittelsensor auf Kopfhöhe

Eine hohe Gesamtabdeckung kann eine Lücke unmittelbar vor dem Kopf verdecken. Beim ausgewogenen Entwurf mit fünf frei ausgerichteten Sensoren aus der Tabelle oben trifft die Simulation eine Kugel auf der horizontalen Mittelachse in 1 m Entfernung. In 2, 3 und 4 m Entfernung verfehlt sie dasselbe Ziel. Mit der Option `lockCenter: true` bleibt die mittlere Achse in jedem Kandidaten exakt bei 0° Azimut und 0° Neigung. In allen vier Entfernungen liegt das Ziel dann im mittleren Kegel.

Für den folgenden Vergleich gelten die Standardwerte aus dem ersten Versuch und der Höhenbereich −22° bis +10°. Die Suche startet jeweils mit waagerechten Sensoren, gleichmäßig verteilt von −70° bis +70°. Die Gesamtwerte beziehen sich auf dieselben 12.000 Testziele, die Frontwerte auf die 4.009 Ziele innerhalb von ±25°. Die letzte Spalte zeigt den kleinsten Anteil aller Testziele, der nach Ausfall eines einzelnen Sensors noch erfasst wird.

| Sensoren | Suchziel | Treffer gesamt | Gesamt | Front | Bei Ausfall |
|---:|---|---:|---:|---:|---:|
| 3 | Ausgewogen | 2.691 | 22,43 % | 25,24 % | 14,80 % |
| 5 | Ausgewogen | 4.475 | 37,29 % | 27,71 % | 29,69 % |
| 7 | Ausfallrobust | 5.945 | 49,54 % | 53,70 % | 42,50 % |
| 9 | Ausgewogen | 7.220 | 60,17 % | 59,22 % | 53,86 % |

Die drei unten aufgeführten Entwürfe lassen sich mit `optimizeLayout({count: 5, profile: 'balanced', lockCenter: true})` und den entsprechenden Werten für Anzahl und Profil reproduzieren. Alle Winkel sind in Grad angegeben, von links nach rechts.

| Anzahl und Profil | Azimute | Neigungen |
|---|---|---|
| 5 · `balanced` | −61, −31, 0, 33, 60 | −12, −13, 0, −13, −5 |
| 7 · `robust` | −62, −42, −22, 0, 18, 41, 63 | −13, −4, −13, 0, −10, −6, −13 |
| 9 · `balanced` | −66, −49, −33, −17, 0, 18, 35, 50, 65 | 1, −14, −1, −14, 0, −11, −1, −14, −4 |

Die Fixierung ist für 3, 5, 7 oder 9 Sensoren verfügbar. Bei einer geraden Anzahl meldet die Funktion mit aktivierter Fixierung einen `RangeError`. Ohne Angabe ist `lockCenter` deaktiviert. Das gleichnamige Feld im Ergebnis hält die Einstellung fest. Weicht die übergebene Ausgangsanordnung von der Mittelstellung ab, bleibt sie unter `baseline` unverändert erhalten. Die Fixierung greift ausschließlich bei den geprüften Kandidaten.

Die vier axialen Proben prüfen nur eine Blickrichtung mit funktionsfähigem Mittelsensor. Sie belegen weder eine lückenlose Frontabdeckung noch die Erkennung am realen Helm. Beispielsweise verliert der ausgewogene Entwurf mit fünf Sensoren durch die Einschränkung 47 Treffer über alle Richtungen. Mehr Sensoren benötigen zudem Platz und zusätzliche Messzeit. Für die Auswahl eines Prototyps sind diese Größen unabhängig zu prüfen.

## Zielraum und Geometrie

Der Standardbereich von −22° bis +10° ist nur eine Annahme. Wechsle im Menü **Höhenbereich** zu −16° bis +16° oder −10° bis +22°, um den Einfluss der Zielverteilung zu prüfen. Die angegebenen Referenzwerte gelten für den Standardbereich. Ein zweiter Lauf mit symmetrischer Verteilung, fünf Sensoren und ansonsten gleichen Einstellungen liefert Neigungen von +1°, −5°, +1°, +4° und 0°. Das ist ein wesentlicher Unterschied zur nach unten gerichteten ersten Lösung. Für die spätere Auswahl ist entscheidend, welche Zielhöhen im realen Einsatz relevant sind.

Die Modellannahmen legen fest, welches Problem die Suche löst. Für jeden Zielversuch befindet sich genau eine Kugel mit 10 cm Radius vor dem Helm. Die Kugelmitte liegt zwischen 40 cm und der gewählten Reichweite vom Mittelpunkt des Helmbogens entfernt. Die räumliche Entfernung wird vom Mittelpunkt auf 1,60 m Höhe aus gemessen. Der Zielazimut variiert von −75° bis +75°, die Elevation von −22° bis +10°. Der größere Bereich unterhalb der Horizontalen begünstigt abwärts geneigte Sensoren. Die Untergrenze beschreibt eine Modellwahl und keine vermessene Hindernisverteilung.

Die Sensormitte liegt 14 cm vom Mittelpunkt entfernt in Richtung des jeweiligen Azimuts. Die Neigung ändert nur die Achse, positive Werte zeigen aufwärts. Die Auswertung sucht den kleinsten räumlichen Abstand zwischen Kugelmitte und einem Punkt im idealisierten Schallkegel. Zulässig sind Strahlstrecken von 3 cm bis zur gewählten Reichweite, gemessen ab der Sensormitte. Ein Treffer liegt vor, wenn der kleinste Abstand höchstens 10 cm beträgt. So zählen auch Kugeln am Rand des Kegels. Überlappende Sensorfelder zählen eine getroffene Kugel nur einmal.

Das Labor verwendet für die begehbaren Szenen diskrete Strahlen und Quader. Die Suche prüft Kugeln analytisch und ignoriert alle übrigen Gegenstände. Die beiden Ansichten prüfen damit unterschiedliche Fragestellungen. Ein zweidimensionaler Winkelschnitt zeigt nur eine Entfernung. Der Gesamtwert umfasst sechs Entfernungsbereiche.

## Welche Kennzahl soll wachsen?

- **Ausgewogen** zählt jeden Zieltreffer gleich. Der Wert entspricht dem prozentualen Anteil der abgedeckten Ziele.
- **Schwerpunkt vorn** gibt allen Zielen innerhalb von ±25° Gewicht 4 und allen anderen Gewicht 1. Der Wert ist die erreichte Gewichtssumme geteilt durch die insgesamt mögliche Gewichtssumme. Die gesonderte Frontabdeckung gibt den Anteil getroffener Ziele allein im Frontsektor an.
- **Ausfallrobust** simuliert separat den Ausfall jedes einzelnen Sensors. Die kleinste verbleibende Abdeckung fließt mit 80 % und die Abdeckung mit allen Sensoren mit 20 % in die Bewertung ein. Alle übrigen Sensoren bleiben aktiv. Bei gleichem Verlust meldet die Funktion die niedrigste betroffene Sensor-ID.

Die Suche berücksichtigt alle vorhandenen Kanäle. Ausgeschaltete Sensoren, Messstreuung und verschobene Objekte der Live-Szene fließen nicht in die Optimierung ein. Anzahl, Reichweite und Öffnungswinkel bleiben während eines Suchlaufs konstant.

## Suchverfahren

1. Das Programm unterteilt den Zielraum in 60 Azimutbereiche, 12 Höhenwinkelbereiche und sechs Entfernungsbereiche. Es zieht in jeder Zelle eine synthetische Kugelmitte. Diese 4.320 Trainingsziele gelten für alle Kandidaten des Durchlaufs. Gleichverteilung in den drei Koordinaten gewichtet nahe und ferne Entfernungsintervalle gleich.
2. Es erzeugt eine Startpopulation mit 56 Anordnungen. Sie enthält eine an die Suchgrenzen angepasste Ausgangsanordnung und bei zulässiger Geometrie auch die exakte Referenz. Die Bewertung der Referenz erfolgt immer mit den unveränderten Eingabewinkeln.
3. Die acht besten Anordnungen bleiben je Generation erhalten. Die übrigen Plätze füllen 45 durch Kombination und Mutation erzeugte Anordnungen und drei neue Zufallskandidaten. Die typischen Winkeländerungen nehmen im Verlauf ab. Einzelne größere Sprünge bleiben möglich.
4. Die erzeugten Kandidaten haben 3 bis 9 Sensoren, ganzzahlige Azimute zwischen −90° und +90°, mindestens 15° Abstand und Neigungen zwischen −25° und +25°. Bei ungerader Anzahl bleibt der mittlere Azimut innerhalb von ±10°. Die unveränderte Referenz kann Winkel mit Nachkommastellen enthalten. Die Grenzen sind Suchparameter. Sie garantieren keine kollisionsfreie Montage.
5. Nach 48 Generationen steht der Kandidat mit dem höchsten Trainingswert fest. Erst jetzt entstehen aus einem getrennten Zufallsstrom 100 × 20 × 6 unabhängige Testziele. Die Testwerte beeinflussen die Rangfolge nicht. Ein Kandidat kann auf diesen Zielen schlechter abschneiden als seine Referenz. Ein globales Optimum ist nicht garantiert.

Das Verfahren verwendet drei deterministische Zufallsströme für Training, Evolution und Test. Gleichbleibende Einstellungen und derselbe Startwert ermöglichen einen direkten Vergleich. Wer anhand der Testwerte zwischen vielen Profilen auswählt, sollte das Ergebnis danach an weiteren unabhängigen Zielverteilungen überprüfen.

## Grenzen und Wiederholung

Das Modell berücksichtigt weder Material, Echoqualität, Umgebungsgeräusche, Mehrfachreflexionen und gegenseitige Störungen noch Bauraum und Energieverbrauch. Bei geänderten Winkeln muss die Zuordnung zwischen Sensor und Ton am echten System neu geprüft werden. Der ESP32-Prüfstand mit fünf Kanälen kontrolliert die Auswahllogik und kann die simulierte räumliche Abdeckung nicht bestätigen.

Die automatischen Tests lassen sich im Projektverzeichnis ausführen.

```sh
node --test tests/optimizer.cjs
```

Die Tests kontrollieren u. a. Kegelränder, Reichweite, Einzelausfälle, Reproduzierbarkeit und die Winkelgrenzen für drei bis neun Sensoren. Eine getrennte Winkelberechnung prüft die Treffer eines vollständigen Testdatensatzes gegen die beschleunigte Auswertung.
