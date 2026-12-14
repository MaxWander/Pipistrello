# Choosing sensor angles

A search for better coverage tilted all five sensors down. The resulting layout covered 560 more targets than the starting layout, yet it missed a 20 cm sphere straight ahead at 2 m. The target distribution explains much of that result. The default experiment puts more targets below eye level than above it.

## Repeating the five-sensor search

1. In **Versuchsaufbau**, set a 15° beam angle and a 400 cm range. Open **Optimierung**, choose five sensors and select **Symmetrisch ±70°**. All five axes start level at −70°, −35°, 0°, 35° and 70°.
2. Set **Höhenbereich** to −22° through +10°. Leave **Mitte auf 0° / 0° fixieren** unchecked. Select **Gleichmäßig abdecken** and click **Suche starten**. The [lab](src/lab.js) uses seed 79.
3. Repeat with **Front priorisieren** and **Ausfall verkraften**. Compare the rows **Gesamt**, **Vorne ±25°** and **Bei Ausfall**. The score above each map depends on the objective.

Each search starts from the same five angles. The program evaluates the results on 12,000 separate test positions that played no part in choosing the angles.

| Layout | All targets | Front sector | Worst single failure |
| --- | ---: | ---: | ---: |
| Starting layout | 33.02% | 23.32% | 25.67% |
| Equal weighting | 37.68% | 27.16% | 30.10% |
| Front priority | 34.88% | 65.28% | 27.28% |
| Fault tolerance | 37.68% | 27.16% | 30.10% |

Equal weighting gives 4,522 hits against 3,962 for the starting layout, a gain of 4.67 percentage points calculated from the counts. With this seed, optimising for a single failure gives the same layout. Prioritising the front brings several sensors closer to the centre. Outside the front sector, hits drop from 3,027 to 1,569 out of 7,991 targets.

The [fixed-layout study](SENSORVERGLEICH.md) reports 3,957 hits for the same starting angles. Both experiments use 12,000 targets, but they generate their positions from different random sequences.

| Sensor | Azimuth, equal weighting | Tilt, equal weighting | Azimuth, front priority | Tilt, front priority |
| --- | ---: | ---: | ---: | ---: |
| S1 | −61° | −12° | −20° | 0° |
| S2 | −33° | −12° | −5° | −14° |
| S3 | −4° | −11° | 10° | 2° |
| S4 | 33° | −13° | 25° | −13° |
| S5 | 60° | −5° | 58° | −8° |

## Keeping the centre sensor level

With equal weighting, S3 points 4° left and 11° down. Place a 20 cm diameter sphere straight ahead at head height. At 1 m, a cone still intersects the sphere. At 2, 3 and 4 m, all five miss it.

Select **Mitte auf 0° / 0° fixieren** (`lockCenter: true`) and repeat the search. S3 now points straight ahead and covers all four positions. Across the 12,000 test targets the count falls from 4,522 to 4,475. Those 47 lost hits quantify the trade-off for this particular distribution.

The following runs use the same defaults and the −22° to +10° elevation range. Each starts with level sensors spaced evenly from −70° to +70°. Front coverage uses the 4,009 targets within ±25°. The final column gives the lowest overall coverage after disabling one sensor at a time.

| Sensors | Objective | Hits | Overall | Front | Worst single failure |
| ---: | --- | ---: | ---: | ---: | ---: |
| 3 | Equal weighting | 2,691 | 22.43% | 25.24% | 14.80% |
| 5 | Equal weighting | 4,475 | 37.29% | 27.71% | 29.69% |
| 7 | Fault tolerance | 5,945 | 49.54% | 53.70% | 42.50% |
| 9 | Equal weighting | 7,220 | 60.17% | 59.22% | 53.86% |

To reproduce the five-sensor row, call `optimizeLayout({count: 5, profile: 'balanced', lockCenter: true})`. Change the count and profile for the other rows. Angles are in degrees from left to right.

| Count and profile | Azimuths | Tilts |
| --- | --- | --- |
| 5 · `balanced` | −61, −31, 0, 33, 60 | −12, −13, 0, −13, −5 |
| 7 · `robust` | −62, −42, −22, 0, 18, 41, 63 | −13, −4, −13, 0, −10, −6, −13 |
| 9 · `balanced` | −66, −49, −33, −17, 0, 18, 35, 50, 65 | 1, −14, −1, −14, 0, −11, −1, −14, −4 |

`lockCenter` defaults to false. The result records its value under the same name. Locking works with 3, 5, 7 or 9 sensors. An even count with the lock enabled raises a `RangeError`. The lock applies to candidate layouts only. The supplied angles remain unchanged in `baseline`, even when the middle sensor starts off axis.

The four head-height checks say little about obstacles off the centreline or a failure of S3. Seven or nine modules would also need room on the carrier and extra measurement time. None of these layouts has been verified on the helmet.

## Why the search tilts the sensors down

Change **Höhenbereich** to −16° through +16° or −10° through +22°. With a symmetric range of −16° to +16°, five unlocked sensors and equal weighting, the resulting tilts are +1°, −5°, +1°, +4° and 0°. The downward bias almost disappears. The default lower limit of −22° is a modelling choice. We have no measured distribution of obstacle heights to justify it.

The search tests one sphere of radius 10 cm at a time. Its centre lies between 40 cm and the selected maximum range from the centre of the helmet arc, measured in 3D from a height of 1.60 m. Target azimuth spans −75° to +75°. The default elevation spans −22° to +10°.

Each sensor sits 14 cm from the arc centre in its azimuth direction. Tilt changes only the beam axis, with positive values pointing up. The calculation finds the shortest distance from the sphere centre to any point inside the ideal cone, allowing ray lengths from 3 cm to the selected maximum range measured from the sensor. A distance of 10 cm or less counts as a hit. This includes contact at the edge of a cone. A sphere intersecting several cones counts once.

The live hall casts discrete rays against boxes. The search solves the sphere–cone intersection directly and ignores other objects. Each map shows one distance. The total score spans six distance intervals.

## Scoring a layout

- **Gleichmäßig abdecken** (`balanced`) gives each target equal weight. The score is the percentage covered.
- **Front priorisieren** (`front`) assigns weight 4 to targets within ±25° and weight 1 elsewhere. The score divides the sum of covered weights by the total weight. The separate front column reports the fraction of targets covered within that sector alone.
- **Ausfall verkraften** (`robust`) disables one sensor at a time, keeping all others active. The worst remaining coverage contributes 80% of the score and coverage with all sensors active contributes 20%. If two failures cost the same number of hits, the function reports the lower sensor ID.

Each run starts with all channels available and holds their count, range and beam angle fixed. Switching off channels, adding noise or moving objects in the live scene has no effect on the search.

## How the search works

1. Divide the target space into 60 azimuth bins, 12 elevation bins and six distance bins. Draw one sphere centre per cell. All candidates share these 4,320 training targets. Sampling uniformly in these coordinates gives near and far distance intervals equal weight.
2. Start with 56 layouts. Include a version of the starting layout adjusted to meet the constraints, plus the exact reference if it fits. The reference score always uses the supplied angles.
3. Keep the eight best layouts in each generation. Fill 45 places by combining and mutating candidates and three with fresh random layouts. Typical angle changes get smaller as the search progresses, though larger jumps remain possible.
4. Generated layouts have 3–9 sensors, integer azimuths from −90° to +90° at least 15° apart, and tilts from −25° to +25°. With an odd count, the middle azimuth remains within ±10°. The reference may retain fractional angles. These limits cannot guarantee that the mounts will clear one another.
5. After 48 generations, pick the candidate with the highest training score. Only then generate the 100 × 20 × 6 test targets from a separate random stream. The test score cannot affect the ranking and can fall below the reference score. The search gives no guarantee of a global optimum.

Training, evolution and testing use three deterministic random streams. Keep the settings and seed fixed when repeating a run. If you choose among many profiles using their test scores, check the selected layout on another independent set of target positions.

## Limits and checks

The model ignores materials, echo quality, ambient noise, multiple reflections, crosstalk, available space and power consumption. Changing the physical angles would require checking the mapping from sensors to sound directions again. The five-channel ESP32 rig tests the selection rule and cannot establish spatial coverage.

Run the tests for [optimizer.js](src/optimizer.js) from `simulation/`.

```sh
node --test tests/optimizer.cjs
```

They cover cone edges, range limits, individual failures, repeatability and angle constraints for three to nine sensors. An independent angular calculation checks a full test set against the faster scoring implementation.
