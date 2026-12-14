# Testing the ESP32-S3 selection rule

The rig checks whether the browser and a second implementation choose the same sensor ID and distance from five simulated ranges. Try **Virtuelles Board** first, or see the [ESP32-S3 setup and sample messages](firmware/README.md) to use a physical board.

Before sending the first request, the rig records all five ranges at each time step. Both implementations receive the same inputs. Each run uses the five standard scenes with your current sensor settings. Objects you moved or added in the live view do not affect the run.

## Run a test without hardware

1. Open **Prüfstand**. Select **Virtuelles Board** and **Kurztest · 100**.
2. Click **Prüflauf starten**. With fault injection off, all 100 replies should match.
3. Enable **Eine falsche Antwort simulieren** and run the test again. Expect 99 matches and one mismatch. Click **Prüfprotokoll** to export the CSV. Only step 5 should have `injiziert` set to `1`.
4. Compare `soll_id` with `ist_id` and `soll_cm` with `ist_cm`. The virtual board changes only its reply. Noise can change the input ranges, but both implementations still receive the same five values.

With the default settings, step 5 corresponds to **Testhalle** at 4.0 s. The short test takes every tenth sample, so the same frame appears at step 41 in the [full run](examples/Pruefstand_virtuell.csv).

| Channel | S1 | S2 | S3 | S4 | S5 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Range (cm) | 329 | **85** | 86 | 348 | 244 |

S2 wins by 1 cm. The injected reply reports ID 0 and −1 cm instead of ID 2 and 85 cm. Fault injection still changes the fifth reply when some sensors are disabled. If no channel has an echo, the virtual board returns ID 1 and 100 cm for that step.

![The short test flags the fifth reply as the only mismatch](examples/Testfehler.jpg)

The virtual board runs in JavaScript without opening a serial port. Brief pauses make progress visible. They give no indication of ESP32 performance, and the `usb_ms` column stays blank.

## Run a test over USB

1. Back up the current sketch. Follow the [firmware guide](firmware/README.md) to upload [PipistrelloHIL.ino](firmware/PipistrelloHIL/PipistrelloHIL.ino) to the ESP32-S3. Uploading replaces the running program. A USB data cable is the only connection required.
2. Close the serial monitor. Open the lab in a desktop browser that supports Web Serial. Choose **Prüfstand → USB-Verbindung → Port wählen** and select the board’s port. Keep the live simulation running until you receive a valid reply.
3. Click **Zur Testreihe** and select **ESP32-S3 über USB**. Start with **Kurztest · 100**. Choose **Volltest · 1.000** for all samples. Export each **Prüfprotokoll** before starting another run.
4. Check mismatches and timeouts separately. A completed run can include both.

At 115200 baud, the browser sends one line containing a sequence number and five ranges. The board replies with the same sequence number, the selected ID and its distance. See the [serial protocol](firmware/README.md) for examples.

The rig suspends live transmissions during a run. It waits for a reply or timeout before sending the next request. A USB disconnect stops the run. The rig never switches to the virtual board automatically.

## Interpret the live display

The orange highlight follows the selected live rule. The USB reply appears separately. The rig always checks the reply against the nearest valid echo, even when **Frontal gewichtet · Versuch** is selected.

To let board replies trigger live audio, open **USB-Verbindung**, enable **Live-Ton durch ESP32-Antwort steuern** and turn on sound in the header. The computer plays a pulse only when all three conditions hold.

- The ID and distance agree with the nearest-echo rule.
- All five input ranges still match the current readings.
- The reply arrives within 250 ms.

The 250 ms limit is a demo setting. Test runs log results separately and stay silent. If the board disconnects unexpectedly, board-triggered tones stop. Clear the option in the connection dialog to restore local tones.

## Read the CSV

| Field | Meaning |
| --- | --- |
| `modus` | `virtual` for the JavaScript implementation or `usb` for the serial connection. |
| `serie` | `kurz` takes every tenth sample, or 20 per scene. `voll` uses all 200 per scene. |
| `laufstatus` | `completed` means the run finished, `stopped` means the operator cancelled it, and `error` indicates an interruption. |
| `schritt`, `szene`, `zeit_s` | Step number, scene name and simulated time. Each scene in a full run spans 0 to 19.9 s. |
| `seq` | Message sequence number. It wraps from 65535 to 0. |
| `s1_cm` to `s5_cm` | Five inputs in centimetres. A missing echo or a disabled channel gives −1. |
| `soll_id`, `soll_cm` | Expected ID and shortest valid distance. The lower ID wins a tie. If no channel is valid, the values are 0 and −1. |
| `ist_id`, `ist_cm` | Actual ID and distance. Both fields stay blank on timeout. |
| `ergebnis` | `pass` means both values match, `mismatch` means at least one differs, and `timeout` means no valid reply arrived within 1.5 s. |
| `injiziert` | `1` marks the deliberate fault in virtual mode. USB runs always record `0`. |
| `usb_ms` | Round-trip time from sending a request to receiving a valid reply, including the browser, USB transport and sketch. The mean includes only received replies. |

The last six fields record the configuration. `azimut_grad` and `neigung_grad` list azimuth and tilt in degrees from S1 to S5. Next come range (`reichweite_cm`), full beam angle (`kegel_grad`), measurement noise (`streuung_cm`) and the disabled-channel mask (`ausfallmaske`). A mask of `S00100` means S3 was disabled. A missing echo alone leaves that bit clear.

Three consecutive timeouts stop the run. Malformed, duplicate or stale replies cannot produce a pass. If the run stops early, you can still export the steps logged so far.

A passing replay checks the selection logic. It gives no evidence about physical ultrasonic echoes, audio latency or the helmet’s suitability for navigation. The ESP32-S3 build and a physical USB run remain unverified.

## Automated tests

From `simulation/`, run the serial and test-rig suites with Node.js 22 or later.

```sh
node --test tests/serial.cjs tests/rig.cjs
```

These tests use simulated serial streams. They cover the full virtual run, fault injection, sequence rollover, timeouts, disconnections, manual cancellation and CSV values.
