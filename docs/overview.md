# From a buzzer to headphones

[Project home](../README.md) · [Mechanics](mechanics.md) · [Electronics](electronics.md) · [Firmware](system.md) · [Experiments](verification.md)

Our first portable setup ran off a power bank. With a single ultrasonic module we could make a buzzer change pitch or volume as an object moved closer. That still left the wearer with no way to tell which side the object was on.

Another student team had already built a [helmet with five modules](mechanics.md). It was difficult to tell the five buzzers apart by direction while wearing it. We kept the idea of measuring in five directions. Sebastian tried headphones, which also gave us a way to announce the battery level and the results of the sensor check.

Sebastian filtered the tone on a laptop using one impulse response per ear for each direction. That gave us five stereo WAV files. The Audio Kit only has to choose a file and set the volume. The five tones would have fitted in flash, but we also wanted room for longer spoken prompts, so he used a microSD card.

![Signal path from five ultrasonic modules through the sensor ESP32 and ESP-NOW to stereo playback on a second ESP32. Temperature, battery voltage and the OLEDs are local to the sensor node.](../media/figures/signal-path.svg)

## Follow one reading

At **4.0 s** in the [saved virtual hall run](../simulation/examples/Vergleich.csv), the readings from left to right are **329, 85, 86, 348 and 244 cm**. The centre channel is one centimetre farther away than its neighbour. That centimetre changes which file plays.

1. The [sender](../firmware/sensor_node/sensor_node.ino) picks the smallest valid integer. For S2 at 85 cm it would send `02 55 00` in hexadecimal. The distance occupies the last two bytes, low byte first.
2. The [receiver](../firmware/audio_node/audio_node.ino) maps ID 2 to `binaural_ele0_azi330.wav`. Its volume argument is `1 − 85/400 = 0.7875`. We have no sound pressure measurement for that setting.
3. The simulation also tries giving the centre channel more weight. That rule picks **S3 at 86 cm** in the same frame. The integrated sender uses the plain minimum.

This calculation applies the firmware to a simulated input. The CSV contains no radio capture or headphone measurement. See the [packet reference](system.md#esp-now-packets) for startup checks, missing echoes and ties.

## Who built what

I'm **Maximilian Wander**. I evaluated the sensors, wrote the ranging experiments and sensor diagnostics and added the temperature correction. My hardware work covered the carrier and enclosures in Inventor, integrating the adjustable holders, printing the parts, and designing the Altium boards and power supply.

**Sebastian Gmach** led the software and audio work. He developed the binaural cues, playback on the Audio Kit, ESP-NOW integration, spoken status messages and battery display software. We worked on the warning sound, integrated the two boards and tested the assembled helmet together.

We spent two years on the Biomedical and Health Engineering diploma at HTL Anichstraße in Innsbruck. It received *Sehr gut* and won the Mechatronics category of the 2025 Tiroler Ingenieurpreis.

## Development record

These dates come from our work logs and final report. They cover the build period within the diploma project.

| Period | Work recorded |
| --- | --- |
| July–September 2024 | Tested the buzzer, examined the earlier student helmet and compared [three sensor types](sensing.md). |
| October–November 2024 | Wired five modules on the breadboard, designed the carrier and etched prototype boards. I tried a FreeRTOS task per channel while Sebastian worked on directional sound. |
| December 2024 | Added a temperature probe for the speed-of-sound correction and tried polling the sensor board over I²C. |
| January–February 2025 | Moved the link to ESP-NOW. A supply problem led to a third cell and another battery enclosure. The log records assembly on 5 February. |
| March 2025 | Our report, dated 28 March, includes feedback from a visit to an association for blind people in Innsbruck. One suggestion was a smaller headband to complement a cane. |

After the diploma I built the [simulation](../simulation/README.md) with help from Codex. Its room, targets and fault tests came later. The [test record](verification.md) separates those results from the observations we made with the helmet.

## Evidence and scope

Page numbers refer to the printed pages of Maximilian Wander and Sebastian Gmach, *Pipistrello*, HTL Anichstraße, 2025. See pp. 1–5 for the division of work and the earlier helmet, pp. 3–72 for the hardware and sensing, pp. 73–86 for audio, pp. 87–109 for playback and integration, p. 113 for feedback and appendices XII–XIV for the logs.

Several revisions survive. For instance, the [CAD axes, audio filenames and simulation angles](mechanics.md#three-angle-references) differ. Each code description refers to the linked file. The full school archive, audio assets and ongoing private development are outside this repository. [Sources and permissions](credits.md)
