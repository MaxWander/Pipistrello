# How Pipistrello works

[Project home](../README.md) · [Mechanics](mechanics.md) · [Electronics](electronics.md) · [Firmware](system.md) · [Experiments](verification.md)

Pipistrello explores a specific question. Can a single sound tell a blind or low-vision listener which of five directions has the closest echo, and how far away it is? The helmet uses a different stereo recording for each direction. The receiver reduces the playback level as the distance increases.

![Signal path from five ultrasonic modules through the sensor ESP32 and ESP-NOW to stereo playback on a second ESP32. Temperature, battery voltage and the OLEDs are local to the sensor node.](../media/figures/signal-path.svg)

## Follow one reading

At **4.0 s** in the [saved virtual hall run](../simulation/examples/Vergleich.csv), the five channels read **329, 85, 86, 348 and 244 cm**. The second sensor wins by just one centimetre.

1. The [sender](../firmware/sensor_node/sensor_node.ino) selects the smallest valid integer. The packet would be `02 55 00` in hexadecimal. The distance occupies the last two bytes, least significant byte first.
2. The [receiver](../firmware/audio_node/audio_node.ino) maps ID 2 to `binaural_ele0_azi330.wav`. Its volume argument is `1 − 85/400 = 0.7875`. This value is an API setting, not a sound pressure measurement.
3. The simulation also evaluates a front-weighted rule. That rule chooses **S3 at 86 cm** in the same frame. The integrated sender uses the plain minimum.

This is a numerical walkthrough using a simulated input. No radio transfer or audio recording was measured in this example. The [packet reference](system.md#esp-now-packets) also covers startup checks, missing echoes and ties.

## Who built what

| Contributor | Work on the diploma project |
| --- | --- |
| **Maximilian Wander** | Evaluated sensors, designed the carrier and enclosures in Inventor, integrated adjustable holders, printed the parts, and designed the Altium schematics, PCBs and power system. Implemented the parallel ranging experiments, temperature correction and sensor diagnostics. |
| **Sebastian Gmach** | Led software and feedback development, including binaural processing, the audio board, ESP-NOW integration, spoken status messages and battery display software. |
| **Joint work** | Integrated the hardware and software, worked on the warning sound and tested the assembled prototype. |

The two-year diploma project in Biomedical and Health Engineering at HTL Anichstraße, Innsbruck, received the grade *Sehr gut* and won the Mechatronics category of the 2025 Tiroler Ingenieurpreis.

## Development record

| Period | What changed |
| --- | --- |
| July–September 2024 | A buzzer experiment tested the concept. The team examined an earlier student helmet and compared three sensor technologies. |
| October–November 2024 | Breadboard scans led to a new headband carrier, etched board prototypes and a separate FreeRTOS task per channel. The audio work moved to spatial recordings. |
| December 2024 | A temperature probe supplied the speed-of-sound correction. The team tested an I²C link between boards. |
| January–February 2025 | The switch to ESP-NOW exposed supply instability. Separating the power paths required a third cell and a revised battery enclosure. The work log records assembly on 5 February. |
| March 2025 | The final report, dated 28 March, documents the build and feedback from a visit to a local association for blind people. |
| After the diploma | Maximilian developed the [Simulation Lab](../simulation/README.md) with assistance from Codex. The lab tests assumptions in software and remains distinct from the original build. |

## Evidence and scope

The historical account uses Wander and Gmach, *Pipistrello*, HTL Anichstraße, 2025. Page references throughout this guide use the printed numbers. See pp. 1–3 for roles and the predecessor, pp. 3–72 for hardware and acquisition, pp. 73–109 for feedback and integration, p. 113 for user feedback and appendix XII–XIV for the work logs.

The repository preserves multiple stages of the design. Use the linked source for the behaviour of each specific program. The [mechanical axes](mechanics.md#three-angle-references), audio filenames and simulation angles differ. Audio assets, private development files and the full school archive are outside this portfolio. Future engineering work stays private.
