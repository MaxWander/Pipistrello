# What we tested and what the model can tell us

[Project home](../README.md) · [System walkthrough](overview.md) · [Simulation Lab](../simulation/README.md) · [Data](../simulation/examples/Sensorvergleich.csv)

On the mobile prototype we found that a partly open door was [harder to detect with a funnel](sensing.md#the-funnel-experiment). We never measured the beam edges. After the diploma I wanted to know how much space a target could slip through if the sensors behaved like simple cones.

In the five-sensor model the axes point 35° apart. With a 15° full cone angle, the adjacent edges point 20° apart in the horizontal plane. A target has width, so it can still intersect a cone even if its centre falls in that gap. This is why the study tests a sphere 20 cm in diameter.

I compared six fixed layouts using the same 12,000 positions, with one sphere in the scene at a time and a 4 m range limit for ultrasound.

![Modelled coverage for five, seven and nine ultrasonic modules with the intact and worst single-failure conditions](../media/figures/coverage.svg)

| Ultrasound layout | Hits out of 12,000 | All modules | Remaining after worst single failure |
| --- | ---: | ---: | ---: |
| Five | 3,957 | 32.98% | 25.72% |
| Seven | 5,970 | 49.75% | 42.70% |
| Nine | 7,205 | 60.04% | 53.64% |

The grid spans ±75° azimuth, −22° to +10° elevation and 0.4–4.0 m from the helmet centre. The experiment samples one position per angular and radial cell using seed 2026. A sphere counts once if any beam intersects it. For the last column the study disables one module at a time and reports the lowest remaining coverage.

In the five-channel layout, losing S2 cost the most coverage in this sample. The seven- and nine-channel versions also change yaw, pitch and the optimisation objective. The difference can't be assigned to sensor count alone. The [model notes](../simulation/SENSORVERGLEICH.md) give the optical assumptions. The [source](../simulation/src/architectures.js) defines all six layouts.

One result from the separate [angle search](../simulation/OPTIMIERUNG.md) illustrates the problem with choosing by total hits. The search tilted S3 down 11° and turned it 4° to the left. That layout missed a sphere straight ahead at head height at 2, 3 and 4 m. Holding S3 level and straight recovered all three positions at the cost of 47 hits across the 12,000 test targets. This search uses a different set of positions from the table.

## Try a channel failure

[![Virtual test hall with five beams, S3 selected and the distance traces below](../media/gallery/test-hall.jpg)](../media/gallery/hall-test.mp4)

[Watch 15 seconds of the virtual hall](../media/gallery/hall-test.mp4) · [Read the 1,000-frame trace](../simulation/examples/Vergleich.csv)

Open `simulation/index.html` from the extracted project in a desktop browser. The interface is in German. In **Testhalle**, leave the helmet in its starting position and disable **S3** before starting the drive. The centre reading of 163 cm drops out. The nearest remaining channel is **S5 at 276 cm**. Turn S3 back on and choose **Testfahrt** for the motion shown in the clip.

The hall tests rays against boxes. The fixed-layout study uses isolated spheres. The clip covers simulated time 5.0–19.9 s. The selected ID moves from S3 to S4, back to S3, then to S2, S3, S4 and S3. The recording is silent.

## Reproduce the checks

From the repository root with Node.js 22 or newer, run the following. Neither command needs a package install.

```sh
node tools/check-portfolio.cjs
node simulation/verify.cjs
```

| Check | Observed outcome | What it establishes |
| --- | --- | --- |
| Node.js 24.22.3 | 40 tests passed and 48 CSV rows reproduced | Deterministic models, selection and simulated interfaces |
| [C++ replay](../simulation/README.md#reproduce-the-checks) | 1,000 frames, five malformed messages and one boundary case passed | The ESP32-S3 test sketch parsed and selected correctly through a mock serial port |
| Browser rig | 1,000 matching responses. Injecting one fault produced 99 matches and one flagged response in 100 frames. | The virtual comparison detects the injected fault |
| Helmet and example sketches | A desktop harness exercised all four sketches with mocked APIs. The target compiler could not start on the test host. | Limited logic checks only. Target builds, USB replay, radio and audio timing remain unverified. |

The [USB rig](../simulation/firmware/README.md) represents no echo as ID 0, distance −1. The helmet's [radio packet](system.md#esp-now-packets) uses ID 0, distance 400. Comparing those distances directly would flag a spurious mismatch.

## What I would measure on the helmet

1. Measure the installed sensor axes and beam edges. Record reference distances, target orientation, temperature, missing echoes and false alerts on empty runs. Reserve separate targets for validation.
2. Timestamp the physical stimulus, scan, packet arrival and audio onset. Report the sample count, median and 95th percentile. A USB round trip cannot answer this question.
3. Log current draw and runtime for each power branch. Film one controlled target crossing all five sensors with the readings visible.
4. Check comfort and whether listeners can tell adjacent cues apart. During our visit in Innsbruck, one suggestion was a smaller headband to complement a cane. We have no formal usability results from that visit.

The diploma prototype has not been validated as a navigation aid. [Report reference](overview.md#evidence-and-scope), p. 113.
