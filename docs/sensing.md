# Sensor choice and acquisition

[Project home](../README.md) · [Mounts](mechanics.md) · [Firmware reference](system.md) · [Verification](verification.md)

## Why ultrasound

The early tests evaluated three ways of sensing an obstacle. The prototype needed a useful warning distance under changing light, with modules small enough to repeat across a headband.

| Candidate | Observation in the project | Decision |
| --- | --- | --- |
| FC-51 infrared reflection | The documented 2–30 cm interval left little advance warning. The output indicates a threshold crossing. | Excluded from the ranging array. |
| VL53L0X optical time of flight | Compact package. The team reported limitations with bright light, dark surfaces and transparent targets. | Kept as a comparison. |
| HC-SR04 ultrasound | Easy to mount, readily available and independent of ambient light. Echo quality varied with target size and orientation. | Selected for the five-channel prototype. |

The historical comparison used a VL53L0X. The later [layout study](../simulation/SENSORVERGLEICH.md) instead models a multizone VL53L5CX using assumed range limits. Its results cannot be substituted for the original sensor tests.

![Two HC-SR04 modules wired to the breadboard test setup](../media/gallery/ranging-bench.jpg)

A printed funnel concentrated the sound. In the mobile trial it made a partly open door harder to detect. That observation exposed a trade-off between concentrating an echo and finding an object just off axis. No controlled detection rate was recorded.

## Parallel prototype and integrated sender

| Program | Acquisition | Other work |
| --- | --- | --- |
| [OLED startup demo](../firmware/examples/oled_startup_demo/oled_startup_demo.ino) | Five FreeRTOS tasks, one per module | Startup check, display and constant sound speed |
| [Temperature demo](../firmware/examples/temperature_compensated_ranging_demo/temperature_compensated_ranging_demo.ino) | Five sensor tasks across two cores | Another task reads the DS18B20. The OLED shows floating-point distances. |
| [Integrated sensor node](../firmware/sensor_node/sensor_node.ino) | One task triggers channels 1–5 in order | A second task refreshes temperature. The node sends the nearest valid integer distance. |

Five independently scheduled tasks can overlap. They do not guarantee simultaneous triggers. Echoes from neighbouring modules could affect the readings. The archived records do not quantify crosstalk or establish a speed advantage.

## Converting echo duration to distance

The sensor pulse measures a round trip. With temperature in °C, speed in m/s and pulse width in microseconds, the integrated sketch converts to centimetres as follows.

```cpp
float soundSpeed = 331.4f + 0.606f * temperature.load();
distances[index] = (duration / 2.0) * (soundSpeed / 10000.0);
```

At 20 °C the estimate is **343.52 m/s**. A 10,000 µs round trip gives **171.76 cm** before assignment to an integer, so the sender uses **171 cm**. A disconnected temperature sensor selects the 20 °C fallback. A timeout or an integer outside 1–400 cm marks the channel invalid. These thresholds describe the code, not a calibrated measurement range.

[Source record](overview.md#evidence-and-scope) · Diploma report, pp. 7–23 and 50–55. See [sampling and playback](system.md#sampling-and-playback) for the timeouts and delays that affect the complete chain.
