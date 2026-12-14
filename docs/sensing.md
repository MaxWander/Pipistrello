# Sensor choice and acquisition

[Project home](../README.md) · [Mounts](mechanics.md) · [Firmware reference](system.md) · [Verification](verification.md)

## Why ultrasound

A threshold switch could tell us that something was close. To vary the pitch or volume of a buzzer as we approached an object, we needed a distance. I also had to fit five modules across the front of the headband.

| Candidate | Observation in the project | Decision |
| --- | --- | --- |
| FC-51 infrared reflection | The documented 2–30 cm interval left little advance warning. The output indicates a threshold crossing. | Excluded from the ranging array. |
| VL53L0X optical time of flight | Compact package. The team reported limitations with bright light, dark surfaces and transparent targets. | Kept as a comparison. |
| HC-SR04 ultrasound | Easy to mount, readily available and independent of ambient light. Echo quality varied with target size and orientation. | Selected for the five-channel prototype. |

The optical device I compared here was a VL53L0X. The later [layout study](../simulation/SENSORVERGLEICH.md) models a different part, a multizone VL53L5CX with assumed range limits.

### The funnel experiment

<img src="../media/gallery/funnel-test.png" width="297" alt="Pink funnel on one transducer of the portable HC-SR04 prototype">

I modelled the funnel in Inventor to concentrate the transmitted sound. With it fitted, a partly open door became harder to detect. A narrow beam could miss the part of the door just off the sensor axis. We didn't measure a beam profile or count missed detections, so that explanation remains a hypothesis. The five modules on the [finished carrier](mechanics.md) have exposed transducers.

![Two HC-SR04 modules wired to the breadboard test setup](../media/gallery/ranging-bench.jpg)

*Two modules on the bench.* I started the five-channel breadboard version with a simple loop. At 4 m an echo takes about 23.4 ms to travel out and back. The early loop allowed another 20 ms between measurements to reduce interference. Five such slots would take about 217 ms before any extra work. That estimate belongs to the early design. The integrated code has different timing.

## Parallel prototype and integrated sender

| Program | Acquisition | Other work |
| --- | --- | --- |
| [OLED startup demo](../firmware/examples/oled_startup_demo/oled_startup_demo.ino) | Five FreeRTOS tasks, one per module | Startup check, display and constant sound speed |
| [Temperature demo](../firmware/examples/temperature_compensated_ranging_demo/temperature_compensated_ranging_demo.ino) | Five sensor tasks across two cores | Another task reads the DS18B20. The OLED shows floating-point distances. |
| [Integrated sensor node](../firmware/sensor_node/sensor_node.ino) | One task triggers channels 1–5 in order | A second task refreshes temperature. The node sends the nearest valid integer distance. |

I tried one task per module to avoid waiting for all five echoes in turn. Those tasks can overlap, but FreeRTOS doesn't synchronise the trigger pulses. A neighbouring receiver could also hear the wrong pulse. We have no measurement of crosstalk or a controlled timing comparison. The archived sender scans sequentially, and the records don't establish why that version was chosen.

## Converting echo duration to distance

The sensor pulse measures a round trip. With temperature in °C, speed in m/s and pulse width in microseconds, the integrated sketch converts to centimetres as follows.

```cpp
float soundSpeed = 331.4f + 0.606f * temperature.load();
distances[index] = (duration / 2.0) * (soundSpeed / 10000.0);
```

At 20 °C the estimate is **343.52 m/s**. A 10,000 µs round trip gives **171.76 cm** before assignment to an integer, so the sender uses **171 cm**. A disconnected temperature sensor selects the 20 °C fallback. A timeout or an integer outside 1–400 cm marks the channel invalid. These thresholds describe the code, not a calibrated measurement range.

[Source record](overview.md#evidence-and-scope) · Diploma report, pp. 7–23 (especially figure 17 on p. 20) and 50–55. See [sampling and playback](system.md#sampling-and-playback) for the timeouts and delays that affect the complete chain.
