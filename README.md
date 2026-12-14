![Pipistrello — a wearable prototype that turns ultrasonic echoes into directional sound. Mechatronics winner, Tiroler Ingenieurpreis 2025.](media/portfolio.jpg)

![Two ESP32 boards, five HC-SR04 sensors, FreeRTOS and ESP-NOW](media/figures/platform.svg)

[System](docs/overview.md) · [Mechanics](docs/mechanics.md) · [Electronics](docs/electronics.md) · [Firmware](docs/system.md) · [Simulation](simulation/README.md) · [Results](docs/verification.md)

# Pipistrello

How much can a single sound tell a blind or low-vision listener? Our helmet selects the closest valid echo from five ultrasonic sensors. The stereo recording signals **direction**. The playback level signals **distance**.

**[Watch the 15-second simulation](media/gallery/hall-test.mp4)** · **[Explore the design files](#engineering-guide)** · **[Run the lab](#try-it-offline)**

## Who built it

**Maximilian Wander** evaluated three sensor technologies, designed the carrier and enclosures in Inventor, integrated adjustable mounts and printed the parts. He designed the Altium boards and power supply, and implemented parallel FreeRTOS ranging experiments and temperature compensation.

**Sebastian Gmach** led software and feedback development, including binaural processing, ESP-NOW integration, spoken status messages and audio playback. We integrated the hardware and software and tested the prototype together.

Our two-year diploma project at **HTL Anichstraße, Innsbruck** received the grade *Sehr gut* and won the Mechatronics category of the **2025 Tiroler Ingenieurpreis**. [Development timeline](docs/overview.md#development-record)

## Inside the helmet

[![Exploded CAD rendering of the curved support, five mounting clips, sensor housings, retaining rings and fasteners](media/cad/sensor-array-exploded-light.webp)](docs/mechanics.md)

*Five adjustable modules on a printed carrier. The case, clip and ring design comes from [SavageRodent](docs/credits.md#images-and-models).*

[![Sensor ESP32 selects an echo, sends the ID and distance over ESP-NOW and the audio ESP32 plays a binaural WAV file through headphones](media/figures/signal-path.svg)](docs/overview.md)

The [parallel prototype](docs/sensing.md#parallel-prototype-and-integrated-sender) assigns a FreeRTOS task to each sensor. The **integrated sender scans in sequence** while another task reads temperature. A missing echo on every channel produces ID 0, so no new directional sound starts.

## Engineering guide

| Design question | Record | Implementation |
| --- | --- | --- |
| Why choose ultrasound over optical sensing? | [Sensor trials and temperature correction](docs/sensing.md) | [Ranging demo](firmware/examples/temperature_compensated_ranging_demo/) · [OLED demo](firmware/examples/oled_startup_demo/) |
| How do five modules fit on a headband? | [Mounts and enclosure revisions](docs/mechanics.md) | [Assembled carrier](media/cad/sensor-array-light.webp) · [Module breakdown](media/cad/sensor-module-exploded-light.webp) |
| Why does audio have its own cell? | [Tracing a voltage collapse](docs/electronics.md) | [Power schematic](hardware/schematic/power_board_schematic.pdf) · [Sensor schematic](hardware/schematic/sensor_board_schematic.pdf) |
| What does the three-byte packet mean? | [One frame from echo to sound](docs/overview.md#follow-one-reading) | [Sender](firmware/sensor_node/sensor_node.ino) · [Receiver](firmware/audio_node/audio_node.ino) · [MATLAB tone](audio/matlab/generate_warning_tone.m) |

| Breadboard trial | Prototype PCB | Single-module assembly |
| --- | --- | --- |
| [![Bench setup with two ultrasonic modules](media/gallery/ranging-bench.jpg)](docs/sensing.md) | [![ESP32 and converter on an early etched board](media/gallery/board-components.jpg)](docs/electronics.md#from-layout-to-copper) | [![Separated sensor case, ultrasonic board, mounting clip and rings](media/cad/sensor-module-exploded-light.webp)](docs/mechanics.md) |

## Where the beams leave gaps

[![Virtual test hall with five ultrasonic beams, S3 selected at 1.63 metres and a live plot of distances](media/gallery/test-hall.jpg)](media/gallery/hall-test.mp4)

In a separate study, the five-module layout intersected **3,957 of 12,000 synthetic targets**. Disabling the most consequential module reduced geometric coverage from **32.98% to 25.72%**. These figures apply to the model. The real helmet’s detection rate and warning latency remain unmeasured.

Maximilian developed the [Simulation Lab](simulation/README.md) after the diploma with assistance from Codex. The desktop suite passed **40 tests** and reproduced all **48 study rows**. A separate [C++ replay](simulation/README.md#reproduce-the-checks) checked **1,000 simulated frames** through a mock serial port. [Assumptions, results and open measurements](docs/verification.md)

## Try it offline

Open **[index.html](index.html)** from an extracted copy of this repository for the English project walkthrough. Open **[simulation/index.html](simulation/index.html)** for the original German lab in a desktop browser. Choose **Testfahrt** for the moving scene or **Sensorvergleich** for the six layouts. Both pages work without a server.

For reproducible software checks, run these commands from the repository root with Node.js 22 or newer.

```sh
node tools/check-portfolio.cjs
node simulation/verify.cjs
```

**Before a bench build**, check [sensor 2 wiring](docs/system.md#sensor-2-wiring). The schematic and sketch swap GPIO 25 and 26. The [build guide](docs/system.md#bench-setup) explains the local peer address, required WAV files, library versions and unverified target builds. The prototype has not been validated as a navigation aid.

## Credits

The existing [MIT licence](LICENSE) applies to the shared code. See [sources and credits](docs/credits.md) for the contributors, photographs, CAD attributions and excluded recordings. Future technical development stays private.
