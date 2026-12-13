# Pipistrello

Pipistrello is a helmet prototype that uses five ultrasonic sensors and directional audio to help a blind wearer locate the nearest obstacle.

**Mechatronics category winner, Tiroler Ingenieurpreis 2025** · Two-year HTL diploma project · Final grade **Sehr gut** (highest grade)

<img src="media/pipistrello_helmet.jpg" width="370" alt="Prototype helmet with five forward-facing ultrasonic modules and a top-mounted electronics enclosure">

## What I built

**Maximilian Wander** — I selected and tested the sensors, implemented temperature compensation and battery monitoring, designed the boards and enclosure, and made the 3D-printed mounts. I also worked on the radio link and the decision logic that selects the warning sound.

**Sebastian Gmach** and I developed the helmet at HTL Anichstraße in Innsbruck. We worked together on the warning tones, binaural cues and playback on the second ESP32. The [MATLAB tone generator](audio/matlab/generate_warning_tone.m) comes from that part of the project.

## How the helmet works

A single warning tone can convey two pieces of information. The choice of stereo recording indicates direction. Its playback level decreases as the obstacle gets farther away.

```mermaid
flowchart TD
    U["5 × HC-SR04"] --> S["ESP32 DevKit · ranging and nearest echo"]
    T["DS18B20 · temperature"] --> S
    B["Battery voltage"] --> S
    S --> D["Two OLED displays"]
    S -->|"ESP-NOW · sensor ID, distance and status"| A["ESP32 Audio Kit · ES8388"]
    M["microSD · directional WAV files"] --> A
    A --> H["Stereo headphones"]
```

The sensor node measures the five channels in sequence. A separate FreeRTOS task updates temperature. When no echo is valid, the transmitter sends ID 0 so the receiver skips the next directional cue. See the [packet format and timing notes](docs/system.md).

| Subsystem | Design files and software |
| --- | --- |
| Ranging and battery display | [Sensor firmware](firmware/sensor_node/sensor_node.ino) · [Sensor schematic](hardware/schematic/sensor_board_schematic.pdf) |
| Audio and radio | [Receiver firmware](firmware/audio_node/audio_node.ino) · [Required sound files](docs/system.md#audio-assets) |
| Power and layout | [Charging board](hardware/schematic/power_board_schematic.pdf) · [PCB top](hardware/pcb/sensor_board_top.png) · [PCB bottom](hardware/pcb/sensor_board_bottom.png) |
| Standalone sketches | [OLED startup](firmware/examples/oled_startup_demo/) · [Temperature compensation](firmware/examples/temperature_compensated_ranging_demo/) |

## Test the selection logic on a PC

The [Simulation Lab](simulation/README.md) extends the diploma project with a virtual test hall, a sensor layout comparison and an optional ESP32-S3 test rig. I developed this extension after the diploma project with assistance from Codex.

[![Test hall showing five sensor beams and distance traces](simulation/examples/Testhalle.jpg)](simulation/README.md)

The desktop suite passed **40 tests** and reproduced all **48 rows** of the layout comparison. A separate C++ replay checked the test rig sketch against **1,000 recorded simulation frames**. These checks cover software behavior. Measuring warning latency and ranging error on the assembled helmet is still open.

```sh
git clone --branch simulation-lab https://github.com/MaxWander/Pipistrello.git
cd Pipistrello/simulation
node verify.cjs
```

Use Node.js 22 or newer for the tests. To explore the lab without installing Node.js, open `simulation/index.html` from the downloaded `simulation-lab` branch in a desktop browser.

## Build the helmet firmware

1. Install the Arduino IDE and the ESP32 board package. The [build notes](docs/system.md#build-environment) list the library versions and board targets.
2. **Check sensor 2 before flashing.** The schematic and the sensor sketch swap GPIO 25 and 26. [Compare the two mappings](docs/system.md#sensor-2-wiring) with the actual board.
3. Put your own WAV files on the microSD card. Build and upload `firmware/audio_node/audio_node.ino` for the audio board. Read the station address in the serial monitor at 115200 baud.
4. Copy [peer_config.example.h](firmware/sensor_node/peer_config.example.h) to `peer_config.h` in the same folder. Set the six address bytes locally. Git ignores this file.
5. Build and upload `firmware/sensor_node/sensor_node.ino` for the sensor board. Start the audio board first. Test each sensor individually on the bench, then remove all targets and check that no new directional cue starts.

This research prototype is intended for bench testing. The current firmware still needs a verified build and an end-to-end bench test. It has not been validated as a navigation aid.

## Lessons and next measurements

A working distance measurement says little about the delay a wearer experiences. Echo timeouts, the scan interval and audio playback all contribute. The next experiment should timestamp each stage separately.

- [TODO: Report median and 95th-percentile delay from stimulus to audio onset, with sample count.]
- [TODO: Measure range error by angle and temperature, then log current draw and runtime.]
- [TODO: Add a short bench video showing one target crossing all five channels.]

## Credits and license

Sebastian Gmach agreed to publication of our shared code under the [MIT license](LICENSE). The helmet photograph and board illustrations are reproduced from our diploma project with the authors' permission. Third-party libraries retain their own licenses. The original audio recordings and HRTF data are excluded.
