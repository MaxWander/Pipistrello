# Prüfläufe für den ESP32-S3

Der Prüfstand überprüft, ob die Auswahllogik zu fünf simulierten Distanzen jeweils die erwartete Sensor-ID und Entfernung liefert. Jeder Versuchszeitpunkt enthält genau fünf Kanäle. Die Testvektoren werden vor dem ersten Telegramm festgehalten. Ein Durchlauf benutzt die fünf Standardszenen mit den aktuellen Sensorparametern. Verschobene und hinzugefügte Objekte der frei bearbeiteten Szene gehören nicht zur Serie.

## Ohne Board beginnen

1. Öffne den Prüfstand und wähle den virtuellen Testpartner sowie die Kurzserie.
2. Starte die Prüfung. Ohne eingestreuten Antwortfehler werden 100 passende Antworten erwartet.
3. Aktiviere den virtuellen Testfehler und wiederhole den Lauf. Beim fünften Schritt sollte sich das Ergebnis ändern. Erwartet werden 99 passende Antworten und eine Abweichung. Im CSV trägt genau diese Zeile den Wert 1 in der Spalte `injiziert`.
4. Vergleiche `soll_id` mit `ist_id` und `soll_cm` mit `ist_cm`. Die virtuelle Prüfung verarbeitet die Eingaben in JavaScript. Der Testfehler wird gezielt in der Antwort erzeugt, unabhängig von der eingestellten Messstreuung.

Der virtuelle Testpartner öffnet keinen Anschluss. Die Anzeige ist zeitlich gestaffelt, damit sich der Fortschritt verfolgen lässt. Auf diese Weise entstehen keine Messwerte zur Hardwaregeschwindigkeit. Die CSV-Spalte `usb_ms` bleibt leer.

## Mit einem echten Board prüfen

1. Sichere den bisherigen Sketch. Bereite den ESP32-S3 nach der [Anleitung zur Firmware](firmware/README.md) mit [PipistrelloHIL.ino](firmware/PipistrelloHIL/PipistrelloHIL.ino) vor. Der Upload ersetzt das laufende Programm. Ein USB-Datenkabel genügt.
2. Schließe den seriellen Monitor. Öffne die Anwendung in einem Desktopbrowser mit Web Serial und wähle den Port des vorbereiteten Geräts. Lass die Live-Simulation laufen, bis mindestens eine gültige Antwort vorliegt.
3. Wechsle zur USB-Prüfung. Beginne mit der Kurzserie. Führe für die vollständige Auswertung die Vollserie aus. Exportiere die Ergebnisse vor dem nächsten Versuch.
4. Prüfe getrennt, wie oft eine Antwort abwich und wie oft sie ausblieb. Auch ein abgeschlossener Lauf kann abweichende Werte oder einzelne Zeitüberschreitungen enthalten.

Der Browser schickt eine Zeile mit der Sequenznummer und fünf Distanzen bei 115200 Baud. Das Board antwortet mit derselben Sequenznummer, der gewählten ID und dem Abstand. Die [Protokollbeschreibung](firmware/README.md) enthält konkrete Beispiele. Während der Prüfung pausiert das Senden der Live-Werte. Die nächste Anfrage folgt erst nach Antwort oder Zeitüberschreitung. Bei USB-Abbruch stoppt die Serie ohne automatischen Wechsel zum virtuellen Testpartner.

## Ergebnis interpretieren

Im Livebetrieb zeigt die Szene die USB-Antwort zusätzlich zur orange markierten Referenz des Rechners an. Unter **USB-Verbindung** kannst du **Live-Ton durch ESP32-Antwort steuern** aktivieren. Schalte zusätzlich den Ton in der Kopfzeile ein. Nur wenn ID und Abstand zur Minimum-Regel passen, alle fünf Distanzen noch dem aktuellen Vektor entsprechen und die Antwort spätestens nach 250 ms eingetroffen ist, darf ein Impuls erklingen. Die 250 ms sind ein frei gesetztes Zeitlimit für die Demo. Die Wiedergabe bleibt auf dem Rechner. Die Prüfreihe protokolliert separat und bleibt stumm. Nach unerwartetem Abziehen bleiben angeforderte Board-Töne aus. Deaktiviere die Option für lokale Töne wieder im Verbindungsdialog.

![Beispiel mit absichtlich falscher fünfter Antwort](examples/Testfehler.jpg)

| Feld | Bedeutung |
| --- | --- |
| `modus` | `virtual` für den JavaScript-Partner oder `usb` für eine Portverbindung |
| `serie` | `kurz` nutzt jeden zehnten Vektor, also 20 je Szene. `voll` nutzt alle 200 je Szene. |
| `laufstatus` | `completed` für abgeschlossen, `stopped` für manuell abgebrochen, `error` für eine unterbrochene Prüfung |
| `schritt`, `szene`, `zeit_s` | Fortlaufende Nummer, Name der Szene und Zeitpunkt in der simulierten Bewegung. Die Vollserie reicht je Szene von 0 bis 19,9 s. |
| `seq` | Nummer des Telegramms. Nach 65535 folgt 0. |
| `s1_cm` bis `s5_cm` | Fünf Eingaben in Zentimetern, jeweils −1 bei fehlendem Echo oder deaktiviertem Kanal |
| `soll_id`, `soll_cm` | Kleinstes gültiges Echo. Bei Gleichstand gilt die kleinere Sensor-ID. Sind alle Kanäle ungültig, lauten die Werte 0 und −1. |
| `ist_id`, `ist_cm` | Tatsächliche Antwort. Beide Felder bleiben bei Zeitüberschreitung leer. |
| `ergebnis` | `pass` für Übereinstimmung beider Werte, `mismatch` für eine inhaltliche Abweichung, `timeout` bei fehlender gültiger Antwort innerhalb von 1,5 s |
| `injiziert` | 1 beim absichtlichen Antwortfehler im virtuellen Modus. Der USB-Modus verwendet immer 0. |
| `usb_ms` | Vom Senden bis zum Eintreffen einer gültigen Antwort einschließlich Browser, USB-Transport und Sketch. Der Mittelwert umfasst nur eingegangene Antworten. |

Nach drei aufeinanderfolgenden Zeitüberschreitungen beendet der Prüfstand die Serie. Ungültig formatierte, doppelte oder veraltete Antworten lösen keine positive Prüfung aus. Ein Abbruch erhält die bis dahin protokollierten Schritte. Die Prüfung kontrolliert die Minimum-Regel des Sketches, auch bei frontal gewichteter Live-Anzeige. Die Ergebnisse erlauben keine Aussage über die reale Ultraschallmessung, Audioverzögerung oder Eignung des Helms zur Navigation.

## Automatisierte Tests

Im Projektverzeichnis ausführen

```sh
node --test tests/serial.cjs tests/rig.cjs
```

Diese Tests verwenden simulierte serielle Datenströme. Sie decken unter anderem den virtuellen Volltest, den absichtlichen Fehler, Sequenzüberlauf, Timeouts, Trennung des Ports, manuellen Abbruch und CSV-Werte ab.
