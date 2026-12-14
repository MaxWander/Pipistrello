# Pipistrello firmware reference

[Project home](../README.md) · [Data flow](overview.md) · [Ranging experiments](sensing.md) · [Bench checks](verification.md)

## Sensor 2 wiring

Start with the sensor 2 connector. Its two signal pins trade places between the board drawing and the integrated code. Check continuity on the actual board before choosing a mapping.

| Source | Trigger 2 | Echo 2 |
| --- | --- | --- |
| [Sensor schematic](../hardware/schematic/sensor_board_schematic.pdf) | GPIO 25 | GPIO 26 |
| [Sensor sketch](../firmware/sensor_node/sensor_node.ino) | GPIO 26 | GPIO 25 |

The [temperature demo](../firmware/examples/temperature_compensated_ranging_demo/temperature_compensated_ranging_demo.ino) uses the sensor sketch mapping. The [OLED demo](../firmware/examples/oled_startup_demo/oled_startup_demo.ino) uses the schematic mapping for sensor 2 and GPIO 23 for trigger 3 instead of GPIO 12 in the integrated sketch. Check [other differences between board revisions](electronics.md#check-the-board-revision) as well.

The firmware retains the archived V8 assignment. The project archive does not establish which wiring was used on the final helmet.

## Sampling and playback

The sensor task calls `pulseIn` once per channel, with a 30 ms timeout. Five timeouts alone can account for roughly 150 ms in a scan. A second task reads the DS18B20. A disconnected probe selects the 20 °C fallback for the [speed calculation](sensing.md#converting-echo-duration-to-distance), `331.4 + 0.606 × temperature_in_C` in m/s.

```mermaid
flowchart TD
    A["Measure five echoes in sequence"] --> B["Convert round-trip times to integer cm"]
    B --> C{"Any valid reading from 1 to 400 cm?"}
    C -->|"Yes"| D["Send closest sensor and distance"]
    C -->|"No"| E["Send ID 0 and distance 400"]
    D --> F["Select WAV and set volume"]
    E --> G["Skip directional playback"]
```

The lowest sensor ID wins a tie. The 500 ms wait starts **after** the scan and display update, so the complete scan cycle takes longer. On the other board, playback blocks the main loop and a 1 s delay follows. A new reading can arrive while a file is playing. ID 0 prevents the next directional cue but can't stop one already in progress. To measure warning delay we'd need timestamps from the physical target movement through to audio onset.

### Why the Audio Kit stopped polling

In the first wired version the Audio Kit requested three bytes from the sensor ESP32 over I²C. On our setup, audio over I²S stopped during the transfer. Sebastian got it working by starting I²C, reading the packet, shutting I²C down, then starting and stopping I²S for playback. Repeating that sequence added a delay on every pass.

With ESP-NOW the sensor board can send the same three bytes without the Audio Kit polling it. We still use I²C for the displays. This was a problem with our particular configuration. The [report](overview.md#evidence-and-scope), pp. 94–101, gives the sequence but no measured latency comparison.

## ESP-NOW packets

Packet length selects the message type. Multi-byte values use little-endian order.

| Bytes | Payload | Interpretation |
| --- | --- | --- |
| 2 | Unsigned 16-bit charge estimate | At startup, choose a battery prompt using 80, 60, 40 and 20 percent thresholds. |
| 3 | One-byte sensor ID and unsigned 16-bit distance in cm | IDs 1–5 select a direction. ID 0 means no valid echo. |
| 10 | Five signed 16-bit distances in sensor order | Startup check. −1 indicates a missing or rejected echo. |

The audio node sets volume to `1 − min(distance_cm, 400) / 400`. Two packets can therefore sound equally quiet for different reasons. With `02 90 01` the receiver selects S2 at 400 cm and sets the level to zero. With `00 90 01` all channels were invalid and it skips directional playback. The battery prompt uses the [voltage estimate](electronics.md#voltage-and-temperature-inputs).

The startup test reports whether an echo passed the filter. An empty field can produce the same result as a disconnected module. During normal operation the one-slot obstacle queue keeps the newest packet. The four-slot status queue takes priority when the main loop polls it.

## Audio assets

Place the following files in the microSD root. Match the names used in the [receiver](../firmware/audio_node/audio_node.ino).

| Event | WAV files |
| --- | --- |
| Sensor IDs 1 through 5 | `binaural_ele0_azi300.wav`, `binaural_ele0_azi330.wav`, `binaural_ele0_azi0.wav`, `binaural_ele0_azi30.wav`, `binaural_ele0_azi60.wav` |
| Power on | `greeting_pipistrello.wav`, `sensorcheck_starting.wav` |
| Sensor status | `Attention.wav`, `One.wav`, `Two.wav`, `Three.wav`, `Four.wav`, `Five.wav`, `Please_check.wav`, `All_connected.wav` |
| Battery | `battery_full.wav`, `battery_high.wav`, `battery_medium.wav`, `battery_low.wav`, `battery_critical.wav` |

The [MATLAB example](../audio/matlab/generate_warning_tone.m) creates a 0.5 s, 443 Hz mono tone at 44.1 kHz. Abrupt starts and stops produced a click in the audio tests. Sebastian settled on 20 ms fades at each end. The five stereo files required a separate step on a laptop, filtering the tone with left and right head-related impulse responses for each direction ([report](overview.md#evidence-and-scope), pp. 80–86).

There is a small difference between the source tone here and the archived mono WAV. Both have 22,050 samples. The original script (`Audio_432Hz_erstellen_V5gmach.m`, despite its name, sets 443 Hz) used `linspace(0, duration, fs * duration)`, including the 0.5 s endpoint. The script here spaces the samples exactly 1/44,100 s apart. Recalculating the original formula in Python matched the archived WAV to within one 16-bit quantisation step at every sample. The current formula gives a slightly different phase by the end. This check covers the mono waveform only.

The archived V5 receiver copies use different azimuth conventions. Follow the filenames in this repository for this receiver. See the [angle comparison](mechanics.md#three-angle-references).

## Bench setup

1. Install the Arduino IDE, ESP32 board package and libraries listed below. Confirm the pin assignments on the actual revision first. On the Audio Kit in the report, jumpers 2 and 3 affected the SD lines on GPIO 13 and 15 (p. 90). Check the revision before assuming the same routing.
2. Supply your own WAV files on microSD. After a successful target build, load the audio sketch and read its station address at 115200 baud.
3. Copy [peer_config.example.h](../firmware/sensor_node/peer_config.example.h) to `peer_config.h` beside the sender and set the six address bytes locally. This file is ignored. The default all-zero address stops setup before the ranging tasks start.
4. Build the sender for the installed board. Start the audio node first. Check each sensor individually on the bench, then remove the targets and verify that no new directional cue starts. A cue already playing can finish.

## Build environment

The original project records Arduino IDE 2.3.4, MATLAB R2024b, Audacity 3.7.1, Inventor 2025 and Altium 2022. The archive omits the original ESP32 core version.

The following versions describe the attempted build environment. Windows reported “Illegal System DLL Relocation” when launching the Xtensa compiler. Desktop checks with simulated APIs cannot verify an ESP32 build. See the [test record](verification.md#reproduce-the-checks).

| Component | Version or target |
| --- | --- |
| Arduino CLI and ESP32 core | CLI 1.5.1, `esp32:esp32@3.2.1` |
| Sensor node | U8g2 2.36.19, OneWire 2.3.8, DallasTemperature 4.0.6, Adafruit GFX Library 2.0.0, Adafruit SSD1306 2.5.18, Adafruit BusIO 1.17.4 |
| Audio node | audio-tools 1.3.0, audio-driver 0.3.2, ES8388 Audio Kit V1 |
| Compilation targets | `esp32:esp32:esp32` for the two helmet sketches and `esp32:esp32:esp32s3` for the optional test rig |

From the repository root, with the core and libraries installed, run the following compile checks. Set the target to match your specific board before upload.

```sh
arduino-cli compile --fqbn esp32:esp32:esp32 firmware/sensor_node
arduino-cli compile --fqbn esp32:esp32:esp32 firmware/audio_node
arduino-cli compile --fqbn esp32:esp32:esp32 firmware/examples/oled_startup_demo
arduino-cli compile --fqbn esp32:esp32:esp32 firmware/examples/temperature_compensated_ranging_demo
```

## Firmware provenance

The sender and receiver derive from the V8/V5 ESP-NOW pair in the joint project archive. An earlier I²C design also appears in the original records. The repository version moves the peer address to local configuration, transfers SD access from the radio callback to the main loop, and sends ID 0 when a scan yields no valid echo. The temperature example restores two missing `snprintf` buffer lengths from the submitted school archive. Its display loop retains the original acquisition behaviour.
