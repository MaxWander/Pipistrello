# Electronics and power

[Project home](../README.md) · [Mechanics](mechanics.md) · [Firmware](system.md) · [Verification](verification.md)

## Tracing a voltage collapse

On a laptop supply the early setup drew about 300 mA in total. When I switched to the headlamp battery, the Audio Kit played the wrong sounds and the power LEDs behaved erratically. I measured **3.7 V** at the original headlamp supply with no load. With the electronics connected it fell to **0.9 V**.

I tried a second cell in the same holder. The voltage still collapsed. When we bypassed the holder board during diagnosis, the system ran. That narrowed the fault down to the supply path through the holder. The report doesn't identify a faulty component on that board.

The supply gave us trouble a second time in late January 2025, after the move to ESP-NOW. This time we had both boards on a shared supply. In our trial the system ran stably once the Audio Kit had its own cell. Two cells in parallel continued to power the sensor side. The earlier 300 mA reading tells us little about this later revision. We have no current trace for the fault or measured runtime for either branch.

![A common USB-C input feeds two TP4056 modules. A parallel pair of cells serves the sensor branch and a single cell serves the audio branch. The branches switch together.](../media/figures/power.svg)

One USB-C input feeds both TP4056 modules and one switch operates the two branches together. The extra cell meant another change to the [rear enclosure](mechanics.md#making-room-for-the-electronics). The diagram shows the arrangement described in the report. The [power schematic](../hardware/schematic/power_board_schematic.pdf) and [sensor schematic](../hardware/schematic/sensor_board_schematic.pdf) show the nets for the archived boards.

## From layout to copper

Before laying out the first board I checked the GPIO assignments on a breadboard and in Wokwi. I used a SnapEDA footprint for the ESP32 DevKit. I couldn't find a matching one for the step-up module, so I measured the board and mounting-hole spacing with callipers and drew it in Altium. I also made the TP4056 footprint.

The autorouter put tracks on both sides of the first sensor PCB and added vias. For the next board I routed the tracks by hand on the bottom layer. That made it easier to etch and solder at school. I separated the signal pairs from the common supply headers, numbered the sensor connections and added test points around the converter.

| Early sensor PCB | Archived layout, a different revision |
| --- | --- |
| [![Early sensor board with ESP32, step-up module and prototype connections](../media/gallery/board-components.jpg)](../media/gallery/board-components.jpg) | [![Component placement export in its original mirrored orientation](../hardware/pcb/sensor_board_top.png)](../hardware/pcb/sensor_board_top.png) |
| [<img src="../media/gallery/board-copper.jpg" width="270" alt="Etched prototype board showing copper tracks and through-hole joints">](../media/gallery/board-copper.jpg) | [![Sensor board bottom copper export with routed traces](../hardware/pcb/sensor_board_bottom.png)](../hardware/pcb/sensor_board_bottom.png) |

Look for **Audiokitdata** on the component side. We originally wired the Audio Kit to the sensor board over I²C. I kept the header as an option on the revised layout even though the [integrated sketches use ESP-NOW](system.md#sampling-and-playback). The header alone won't tell you which firmware ran on a board. The component export is mirrored, so compare connector labels before comparing positions.

## Voltage and temperature inputs

The drawing shows a 10 kΩ / 10 kΩ divider. The [sender](../firmware/sensor_node/sensor_node.ino) uses an empirical ratio of 1.995 and a correction factor of 4.158 / 3.63. It maps the corrected voltage linearly from 3.0 to 4.2 V and clamps the displayed percentage. A half-scale reading tells us where the voltage sits in that interval. It doesn't tell us whether half the runtime remains.

Both OLEDs use the same I²C lines. To give them different addresses we moved an address-select resistor on the back of one module. One display shows sensor data and the other battery status. On the DS18B20 line the 4.7 kΩ resistor goes to VDD, making it a pull-up despite the conflicting label in one passage of the report.

## Check the board revision

- The [sensor 2 pin assignments](system.md#sensor-2-wiring) disagree. The older OLED sketch also assigns a different trigger pin to sensor 3.
- The two display headers show opposite supply pin orders. Confirm the installed modules against the [schematic image](../hardware/schematic/sensor_board_schematic.png).
- The ADC path has inconsistent battery net labels. Continuity, echo signal levels and the installed power connections still need checking on the hardware. The [charger drawing](../hardware/schematic/power_board_schematic.png) documents the project revision. We haven't verified it for fabrication.

[Diploma report](overview.md#evidence-and-scope), pp. 36–49 for the two supply problems, pp. 56–71 for the board revisions and wiring, pp. 94–101 for the link and p. 102 for the OLED addresses.
