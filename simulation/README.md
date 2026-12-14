# Pipistrello Simulation Lab

In the [default corridor run](examples/Vergleich.csv), the nearest echo comes from the far left 102 times and the far right 98 times. Giving more weight to obstacles ahead changes the choice on 146 of those 200 steps. The centre channel, S3, still never wins. To tell which rule gives a more useful warning, we would first have to decide which obstacle matters at each step.

Maximilian Wander developed the lab with help from Codex after [building the helmet with Sebastian Gmach](../docs/credits.md). The photo in the help panel shows their prototype. The room, obstacles and readings are simulated.

[Helmet project](../README.md) · [Layout data](examples/Sensorvergleich.csv) · [ESP32-S3 test rig](firmware/README.md)

![Five simulated beams, an obstacle and the live distance traces](examples/Testhalle.jpg)

## Try a failure in two minutes

Open `simulation/index.html` from a local copy of the repository in desktop Chrome or Edge. The controls are in German. This experiment runs entirely in the browser, without a board, build step or web server.

1. Leave the helmet at the starting position in **Testhalle**. Under **Sensordaten**, S3 reads 1.63 m. Click **S3** to disable the centre channel. The nearest remaining echo is S5 at 2.76 m.
2. Click **S3** again, then **Testfahrt**. Watch the selected channel during the 20-second loop. The **Auswahllogik** button beside **Distanzverlauf** compares both rules on five fixed routes.
3. Open **Prüfstand**. Choose **Virtuelles Board** and **Kurztest · 100**, tick **Eine falsche Antwort simulieren**, then click **Prüflauf starten**. Expect 99 matches and one mismatch.

Disabling S3 removes a reading before the selection rule runs. The short test changes only the fifth **reply**. At [4.0 s in the hall](../docs/overview.md#follow-one-reading), the virtual board reports no echo even though S2 supplied 85 cm. You can inspect that row in **Prüfprotokoll**.

## One experiment

Open **Sensorvergleich** to compare six fixed layouts. Each sees the same 12,000 spheres, one at a time, with centres 0.4–4 m from the helmet. The table shows the three ultrasound-only layouts. A sphere counts once even if two beams overlap it.

| Fixed layout | Targets covered | Coverage | Worst single-module loss, remaining coverage |
| --- | ---: | ---: | ---: |
| Five ultrasonic modules | 3,957 | 32.98% | 25.72% |
| Seven ultrasonic modules | 5,970 | 49.75% | 42.70% |
| Nine ultrasonic modules | 7,205 | 60.04% | 53.64% |

The seven- and nine-module layouts also change the angles, so the table cannot isolate the effect of adding sensors. The other layouts include optical time-of-flight sensors. The camera only checks image position and projected size. None of these counts tells us how often a real module would return an echo.

**Optimierung** lets you search for different angles and try them in the hall. With five sensors, the default search tilts the centre channel down by 11°. The resulting layout covers more spheres overall but misses a 20 cm sphere straight ahead at 2 m. [Holding the centre channel level](OPTIMIERUNG.md#keeping-the-centre-sensor-level) recovers that target at a cost of 47 hits across the 12,000 test positions.

## Architecture

```mermaid
flowchart TD
    O["Search angles and tilt"] --> P["Sensor settings"]
    P --> V["Live hall, 3 to 9 channels"]
    P --> F["Five standard routes"]
    F --> B["Browser reference"]
    F -->|"5 channels only"| R["Virtual board or ESP32-S3 over USB"]
    B --> C["Compare ID and distance"]
    R --> C
```

[architectures.js](src/architectures.js) compares fixed layouts and [optimizer.js](src/optimizer.js) searches for angles. Both use spheres, with separate sets of test positions. In the hall, [model.js](src/model.js) casts 81 rays per cone against boxes. A small object can fit between rays. [rig.js](src/rig.js) replays the standard routes using the current sensor settings, even if you moved boxes in the hall. [serial.js](src/serial.js) handles USB communication.

## Reproduce the checks

From `simulation/`, use Node.js 22 or newer. No npm dependencies are required.

```sh
node verify.cjs
```

On Node.js 24.22.3, all 40 tests passed and the regenerated study matched the 48 data rows in [Sensorvergleich.csv](examples/Sensorvergleich.csv). To check just the table, run `node study.cjs --check`. Omitting `--check` overwrites that CSV. The optional `node build.cjs` bundles the app into `PipistrelloLab.html`.

For the desktop replay, run the following in a Visual Studio Developer Command Prompt.

```bat
cl /nologo /EHsc /std:c++17 /I tests\mock tests\hil.cpp /Fe:hil.exe
node tests/replay.cjs hil.exe
```

With a mock serial port, the C++ sketch passed 1,000 replay frames, five malformed input cases and one boundary case. The ESP32-S3 build and a physical USB run are still open.

## Next experiment

Move a target across the gap between two adjacent beams at a fixed range and height. Record both channels, including missing echoes, to see where the 15° cone assumption breaks down. Use one set of positions to fit the beam profiles and keep a second set for checking them.

[Watch the virtual test drive](../media/gallery/hall-test.mp4) · [See the injected fault](examples/Testfehler.jpg) · [Review the validation limits](../docs/verification.md)

The [user guide](HANDBUCH.md), [layout study](SENSORVERGLEICH.md), [angle search](OPTIMIERUNG.md) and [test rig notes](HIL.md) use the German labels from the interface. [MIT licence for the code](../LICENSE).
