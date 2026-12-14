# Electronics and power

[Project home](../README.md) · [Mechanics](mechanics.md) · [Firmware](system.md) · [Verification](verification.md)

## Tracing a voltage collapse

The original headband supplied 3.7 V at rest. Under load the reading fell to **0.9 V**. A replacement cell produced the same symptom. Bypassing the original battery holder board during diagnosis restored operation. The comparison implicated the supply path, but it did not isolate a failed component.

Later, after the move from I²C to ESP-NOW, the shared supply became unstable again. The team reported stable operation in its trial with a separate cell for the audio kit. Two parallel cells continued to supply the sensor branch. Adding that third cell changed the [rear enclosure](mechanics.md#making-room-for-the-electronics).

![A common USB-C input feeds two TP4056 modules. A parallel pair of cells serves the sensor branch and a single cell serves the audio branch. The branches switch together.](../media/figures/power.svg)

The diagram shows the functional grouping in the diploma report. See the [power schematic](../hardware/schematic/power_board_schematic.pdf) and [sensor schematic](../hardware/schematic/sensor_board_schematic.pdf) for the recorded nets. The archive has no full load profile or measured runtime.

## From layout to copper

Maximilian designed the schematics and PCBs in Altium. Routing the tracks on the bottom layer simplified in-house etching. The later sensor board separates signal pairs from common supply headers, provides measurement points around the converter and numbers the sensor connectors.

| Physical build | Archived layout |
| --- | --- |
| [![Early sensor board with ESP32, step-up module and prototype connections](../media/gallery/board-components.jpg)](../media/gallery/board-components.jpg) | [![Component placement export in its original mirrored orientation](../hardware/pcb/sensor_board_top.png)](../hardware/pcb/sensor_board_top.png) |
| [<img src="../media/gallery/board-copper.jpg" width="270" alt="Etched prototype board showing copper tracks and through-hole joints">](../media/gallery/board-copper.jpg) | [![Sensor board bottom copper export with routed traces](../hardware/pcb/sensor_board_bottom.png)](../hardware/pcb/sensor_board_bottom.png) |

These are different revisions. The photographed prototype still has an audio data connection. The sensor schematic also records an earlier I²C link to the audio kit. The integrated sketches use ESP-NOW between the boards. The archived component view is mirrored. Use the export orientation and the connector labels when comparing them.

## Voltage and temperature inputs

The board drawing shows a 10 kΩ / 10 kΩ sensing divider. The [sketch](../firmware/sensor_node/sensor_node.ino) uses an empirical ratio of 1.995 and a correction factor of 4.158 / 3.63. It maps the resulting voltage linearly between 3.0 and 4.2 V and clamps the displayed percentage. The display is a voltage estimate. It does not measure remaining energy.

The DS18B20 data line uses a 4.7 kΩ resistor to VDD in the schematic. The circuit is a pull-up despite the conflicting label in one passage of the report. The two OLEDs show ranging data and battery information separately.

## Check the board revision

- The [sensor 2 pin assignments](system.md#sensor-2-wiring) disagree. The older OLED sketch also assigns a different trigger pin to sensor 3.
- The two display headers show opposite supply pin orders. Confirm the installed modules against the [schematic image](../hardware/schematic/sensor_board_schematic.png).
- The ADC path has inconsistent battery net labels. Continuity, echo signal levels and the installed power connections require physical verification. The [charger drawing](../hardware/schematic/power_board_schematic.png) is a project record, not a validated manufacturing package.

[Source record](overview.md#evidence-and-scope) · Diploma report, pp. 36–49 and 65–71. The voltage collapse and the later radio-related instability were separate observations.
