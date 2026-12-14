# Pipistrello firmware reference

[Project home](../README.md) · [Data flow](overview.md) · [Ranging experiments](sensing.md) · [Bench checks](verification.md)

## Sensor 2 wiring

The two project records disagree. Check continuity on the actual board before choosing a mapping.

| Source | Trigger 2 | Echo 2 |
| --- | --- | --- |
| [Sensor schematic](../hardware/schematic/sensor_board_schematic.pdf) | GPIO 25 | GPIO 26 |
| [Sensor sketch](../firmware/sensor_node/sensor_node.ino) | GPIO 26 | GPIO 25 |

The [temperature demo](../firmware/examples/temperature_compensated_ranging_demo/temperature_compensated_ranging_demo.ino) uses the sensor sketch mapping. The [OLED demo](../firmware/examples/oled_startup_demo/oled_startup_demo.ino) uses the schematic mapping for sensor 2 and GPIO 23 for trigger 3 instead of GPIO 12 in the integrated sketch. Check [other differences between board revisions](electronics.md#check-the-board-revision) as well.

The firmware retains the archived V8 assignment. The project archive does not establish which wiring was used on the final helmet.

## Sampling and playback

The sensor task calls `pulseIn` once per channel, with a 30 ms timeout. A second task reads the DS18B20. The firmware uses 20 °C if the probe reports a disconnected device. The speed estimate in m/s is `331.4 + 0.606 × temperature_in_C`.

```mermaid
flowchart TD
    A["Measure five echoes in sequence"] --> B["Convert round-trip times to integer cm"]
    B --> C{"Any valid reading from 1 to 400 cm?"}
    C -->|"Yes"| D["Send closest sensor and distance"]
    C -->|"No"| E["Send ID 0 and distance 400"]
    D --> F["Select WAV and set volume"]
    E --> G["Skip directional playback"]
```

The lowest sensor ID wins a tie. The sensor task waits 500 ms after a scan and display update. The receiver queues status messages separately and keeps only the latest obstacle packet. Playback is synchronous, followed by a 1 s delay. An ID of zero suppresses a new cue and does not interrupt a file already playing. These code timings cannot establish end-to-end latency.

## ESP-NOW packets

Packet length selects the message type. Multi-byte values use little-endian order.

| Bytes | Payload | Interpretation |
| --- | --- | --- |
| 2 | Unsigned 16-bit charge estimate | At startup, choose a battery prompt using 80, 60, 40 and 20 percent thresholds. |
| 3 | One-byte sensor ID and unsigned 16-bit distance in cm | IDs 1–5 select a direction. ID 0 means no valid echo. |
| 10 | Five signed 16-bit distances in sensor order | Startup check. −1 indicates a missing or rejected echo. |

The audio node sets volume to `1 − min(distance_cm, 400) / 400`. A return at 400 cm has zero gain. The battery indicator linearly maps ADC-derived voltage to a percentage. It is an estimate.

The startup test reports whether an echo passed the filter. An empty field can produce the same result as a disconnected module. During normal operation the one-slot obstacle queue keeps the newest packet. The four-slot status queue takes priority when the main loop polls it.

## Audio assets

Place the following files in the microSD root. Match the names used in the [receiver](../firmware/audio_node/audio_node.ino).

| Event | WAV files |
| --- | --- |
| Sensor IDs 1 through 5 | `binaural_ele0_azi300.wav`, `binaural_ele0_azi330.wav`, `binaural_ele0_azi0.wav`, `binaural_ele0_azi30.wav`, `binaural_ele0_azi60.wav` |
| Power on | `greeting_pipistrello.wav`, `sensorcheck_starting.wav` |
| Sensor status | `Attention.wav`, `One.wav`, `Two.wav`, `Three.wav`, `Four.wav`, `Five.wav`, `Please_check.wav`, `All_connected.wav` |
| Battery | `battery_full.wav`, `battery_high.wav`, `battery_medium.wav`, `battery_low.wav`, `battery_critical.wav` |

The [MATLAB example](../audio/matlab/generate_warning_tone.m) creates a 443 Hz source tone with fades. Creating the five stereo cues requires a separate binaural processing step.

The archived V5 copies use different azimuth conventions. Follow the filenames in this repository for this receiver. See the [angle comparison](mechanics.md#three-angle-references).

## Bench setup

1. Install the Arduino IDE, ESP32 board package and libraries listed below. Confirm the pin assignments on the actual revision first.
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
