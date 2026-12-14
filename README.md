# Pipistrello

Sebastian Gmach and I built this helmet to help blind and low-vision wearers locate obstacles by sound. Five HC-SR04 modules measure distance. The nearest valid reading determines which of five stereo recordings plays through the headphones. The closer the obstacle, the louder the tone.

<p align="center">
  <a href="docs/sensing.md"><img src="media/gallery/funnel-test.png" width="32%" alt="Mobile breadboard with a pink funnel fitted over one ultrasonic transducer"></a>
  &nbsp;&nbsp;&nbsp;&nbsp;
  <a href="docs/mechanics.md"><img src="media/pipistrello_helmet.jpg" width="38%" alt="Our assembled helmet with five black sensor housings in adjustable clips and sleeved cables"></a>
</p>

I tried the pink funnel on the left to narrow the ultrasonic beam. It made a partly open door **harder** to pick up. I left the transducers exposed on the helmet. Each housing pivots in its own clip, so I could tilt one sensor without printing another carrier.

I'm **Maximilian Wander**. I worked on sensor selection and acquisition, designed the carrier, enclosures and PCBs, printed the parts and built the power supply. **Sebastian Gmach** led the software and audio work, including the binaural recordings, ESP-NOW link and spoken status messages. We integrated and tested the helmet together at HTL Anichstraße in Innsbruck.

[Website (open locally)](index.html) · [Development log](docs/overview.md#development-record) · [Firmware setup](docs/system.md#bench-setup) · [Simulation](simulation/README.md)

## What changed on the bench

**We kept plugging the sensor leads in backwards.** I used the shape of the assembled holder to model a plug that only fits one way. The number on each plug identifies the channel. [Connector drawing](docs/mechanics.md#a-plug-that-only-fits-one-way) · [Enclosure revisions](docs/mechanics.md#making-room-for-the-electronics)

[![Exploded CAD view of the carrier, five clips, fasteners, sensor housings and retaining rings](media/cad/sensor-array-exploded-light.webp)](docs/mechanics.md)

*I designed the carrier around [SavageRodent’s adjustable cradle](docs/credits.md#images-and-models). Each clip bolts to the carrier with two M3 screws.*

**The supply voltage dropped from 3.7 V to 0.9 V under load.** A second cell gave the same result in the old holder. The system ran when we bypassed the holder board. Later, after we switched to ESP-NOW, a separate supply problem led us to give the audio board its own cell. I moved the mounting points on the [rear enclosure](docs/mechanics.md#making-room-for-the-electronics) to make room for the third cell. [Power schematic](hardware/schematic/power_board_schematic.pdf)

**The sensor PCB still has an audio data header.** We originally sent distances over I²C. On our Audio Kit, polling for readings interrupted playback. Sebastian got it working by alternating between reading and playing. We eventually switched the link to ESP-NOW to avoid restarting both interfaces every cycle. [Board photos and layout](docs/electronics.md#from-layout-to-copper)

## From a reading to a sound

The [sensor ESP32](firmware/sensor_node/sensor_node.ino) scans the five channels in sequence. A separate task reads temperature. My earlier [OLED](firmware/examples/oled_startup_demo/) and [temperature](firmware/examples/temperature_compensated_ranging_demo/) experiments ran one FreeRTOS task per channel. [Sensor trials and timing](docs/sensing.md)

[![Signal path through the sensor ESP32, the three-byte ESP-NOW packet and the audio ESP32 to headphones](media/figures/signal-path.svg)](docs/overview.md#follow-one-reading)

With sensor 2 at 85 cm and sensor 3 at 86 cm, the sender picks sensor 2. The [receiver](firmware/audio_node/audio_node.ino) reads `02 55 00`, selects the 330° WAV and sets the level to 0.7875. [This example](docs/overview.md#follow-one-reading) uses a simulated scan. The [MATLAB script](audio/matlab/generate_warning_tone.m) generates the source tone. The finished stereo files and speech recordings are excluded.

**Before wiring a board**, check [sensor 2](docs/system.md#sensor-2-wiring). The [schematic](hardware/schematic/sensor_board_schematic.pdf) and sketch swap GPIO 25 and 26. The installed pinout, [sensor angles](docs/mechanics.md#three-angle-references) and ESP32 target builds are still unverified. The prototype has not been validated as a navigation aid.

## After the diploma

I built the [simulation](simulation/README.md) with help from Codex to investigate the gaps between beams. With the five nominal directions, the model intersected 3,957 of 12,000 synthetic targets (32.98%). Disabling S2 left 25.72%. Those numbers describe the model geometry. We have no corresponding detection rate or end-to-end delay for the helmet.

[![Five simulated beams in the test hall with the centre channel selected](media/gallery/test-hall.jpg)](media/gallery/hall-test.mp4)

[15-second simulation clip](media/gallery/hall-test.mp4) · [Study data](simulation/examples/Sensorvergleich.csv) · [Test results and open measurements](docs/verification.md)

To run it locally, extract the repository and open [index.html](index.html) for the English project page or [simulation/index.html](simulation/index.html) for the German lab. In the lab, **Testfahrt** starts the moving scene and **Sensorvergleich** compares six layouts. Both pages work offline. To check the links and rerun the software tests, use Node.js 22 or newer from the repository root.

```sh
node tools/check-portfolio.cjs
node simulation/verify.cjs
```

Our two-year Biomedical and Health Engineering diploma received *Sehr gut* and won the Mechatronics category of the 2025 Tiroler Ingenieurpreis. [Sources, contributors and permissions](docs/credits.md) · [MIT licence for the code](LICENSE)
