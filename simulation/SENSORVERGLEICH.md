# Which sensor layout covers the space ahead of the helmet?

[First experiment](README.md#try-a-failure-in-two-minutes) · [48 data rows](examples/Sensorvergleich.csv) · [Model](src/architectures.js) · [Tests](tests/architectures.cjs)

Adding one central time-of-flight (ToF) module without moving the five ultrasonic sensors covers **558 more of the 12,000 targets** in the default model. Coverage within 1.50 m rises from 47.83% to 63.14%. With a 1.10 m range limit, the extra module cannot reach targets at 3 m or beyond. Adding a camera leaves the count unchanged because it supplies no range. Nine ultrasonic modules at different angles cover the most targets overall, but would require a new carrier.

![Six layouts tested against the same spherical targets, with cross-sections at 1 m](examples/Sensorvergleich.jpg)

## Six layouts, one set of targets

Each layout sees the same 12,000 targets, one at a time. The default model uses a 4 m ultrasonic range, a 15° full cone angle and a 1.10 m ToF range with one ray per zone in an 8 × 8 grid. Target elevation spans −22° to +10°. Each percentage gives the share of spheres in the corresponding group that intersect at least one modelled beam.

| Layout | Hits | Overall | Front | Near | Far | After failure |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 5 × ultrasound, diploma angles | 3,957 | 32.98% | 23.52% | 47.83% | 23.42% | 25.72% |
| 7 × ultrasound | 5,970 | 49.75% | 54.08% | 70.47% | 36.00% | 42.70% |
| 9 × ultrasound | 7,205 | 60.04% | 59.62% | 79.69% | 46.53% | 53.64% |
| 5 × ultrasound + 1 × ToF | 4,515 | 37.63% | 37.47% | 63.14% | 23.42% | 30.62% |
| 3 × ToF | 2,758 | 22.98% | 25.30% | 75.69% | 0.00% | 15.43% |
| 5 × ultrasound + ToF + camera | 4,515 | 37.63% | 37.47% | 63.14% | 23.42% | 30.62% |

- **Front** (*Vorn*) includes 3,992 targets within ±25° of straight ahead. **Near** (*Nah*) includes 3,644 targets up to 1.50 m away. **Far** (*Fern*) includes 3,314 targets at 3 m or more. The groups can overlap.
- **After failure** (*Ausfall*) gives the lowest overall coverage remaining when one ranging module fails. Losing a ToF module removes all 64 zones. The CSV numbers the ultrasonic modules from left to right, followed by the ToF modules.
- **Camera** models a 640 × 480 pinhole camera with a 60° horizontal field of view. For 34.98% of targets, the centre falls inside the image and the projected diameter is at least 16 pixels. Of all targets, 12.30% meet both the image and ranging criteria. The model omits wide-angle lens effects and image recognition.

## Why the ranking changes

The diploma project evaluated the [VL53L0X](../docs/sensing.md). This later comparison models the multizone VL53L5CX.

Both ToF models use a 45° × 45° square field of view. **8 × 8 Zonenachsen** tests the centre ray of each zone. Small spheres can fall between rays. **Volles Sichtfeld** counts any intersection within the field of view and range limit, an optimistic assumption. The ultrasonic model always uses a solid cone. This difference in sampling affects the ranking.

| ToF profile | Range limit | 3 × ToF, centre rays | 3 × ToF, full field | 5 × ultrasound + ToF, centre rays |
| --- | ---: | ---: | ---: | ---: |
| Weiß · 0 klx | 3.10 m | 55.66% | **75.46%** | 46.07% |
| Grau · 0 klx | 1.10 m | 22.98% | 24.23% | 37.63% |
| Weiß · 5 klx | 1.00 m | 20.47% | 21.48% | 36.92% |
| Grau · 5 klx | 0.65 m | 12.13% | 12.72% | 35.01% |

With a white target at 0 klx, three ToF modules cover 90.31% of near targets even with centre rays alone, ahead of the nine ultrasonic modules. With a grey target at 5 klx, near coverage falls to 39.96%. Changing **ToF-Szenario** affects only the assumed ToF range.

The range limits come from typical VL53L5CX corner-zone values at 8 × 8 zones and 15 Hz. ST used targets that filled the field of view, with nominal reflectance of 88% for white and 17% for grey. Applying a corner value to every zone and to small spheres is a modelling assumption. See [ST datasheet DS13754, revision 13, table 20](https://www.st.com/resource/en/datasheet/vl53l5cx.pdf#page=22) and [ST’s field-of-view description](https://www.st.com/content/dam/dc21/conference-sessions/tt_6_kvam.pdf#page=8).

## Geometry and reproduction

With seed 2026, the model places one 20 cm diameter sphere in each cell of a grid with 100 azimuth, 20 elevation and 6 distance intervals. Sphere centres span −75° to +75° in azimuth and lie 0.40–4.00 m from the helmet centre. The grid weights angle and distance intervals equally. Sampling uniformly by volume or by the frequency of real obstacles would change the experiment.

Sensors sit on an arc of radius 14 cm. In the combined layouts the model places the central modules at the same point. An intersection counts from 3 cm for ultrasound or 2 cm for ToF up to the respective range limit. Each sphere counts once, even if several beams intersect it.

| Layout | Azimuth in degrees, left to right | Pitch in degrees |
| --- | --- | --- |
| 5 × ultrasound | −70, −35, 0, 35, 70 | All 0 |
| 7 × ultrasound | −62, −42, −22, 0, 18, 41, 63 | −13, −4, −13, 0, −10, −6, −13 |
| 9 × ultrasound | −66, −49, −33, −17, 0, 18, 35, 50, 65 | 1, −14, −1, −14, 0, −11, −1, −14, −4 |
| 1 or 3 × ToF | 0 or −45, 0, 45 | All 0 |

The five nominal angles come from the diploma thesis, pp. 83–84, figure 79. The [archived carrier](../docs/mechanics.md) suggests slightly different spacing. The actual sensor axes on the assembled helmet remain unverified.

The seven-module layout used **Ausfall verkraften** and the nine-module layout used **Gleichmäßig abdecken**. Both searches fixed the central sensor and used seed 79. The [angle search](OPTIMIERUNG.md) and this study use different random sequences. At the five nominal angles, the search reports 3,962 hits and this study reports 3,957. The six layouts are fixed examples. Because the angles and search objectives also vary, the study cannot isolate the effect of module count.

From `simulation/`, run `node study.cjs --check` to compare all eight scenarios with the saved CSV. In the browser, **Alle 8 Szenarien als CSV** exports both ToF models and all four profiles with the current ultrasonic range, camera settings and elevation distribution. **Entfernung** changes only the cross-sections.

## Proposed bench test

The physical comparison is still pending. To check the range limits and gaps between beams, the team could run the following test.

1. Compare the five original directions on a bench with and without a central ToF sensor. Mark identical target positions and record the actual mounting offsets.
2. Test light and dark surfaces, thin poles and angled targets. Include empty runs to count false alarms.
3. For each target, record position, reference distance, readings, missing echoes, warning direction and time to output. For seven or nine modules, also check the scan cycle, crosstalk and current draw.
4. Use part of the data for calibration. Reserve the remaining positions for testing the calibrated model.

Geometric coverage alone cannot establish that the helmet is safe to use.
