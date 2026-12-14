# Pipistrello Simulation Lab

Where do obstacles fall between the ultrasonic beams? This browser lab compares sensor layouts, lets you move through a virtual room and tests which echo the helmet would select.

[Helmet project](../README.md) · [Layout data](examples/Sensorvergleich.csv) · [ESP32-S3 test rig](firmware/README.md)

![Five simulated beams, an obstacle and the live distance traces](examples/Testhalle.jpg)

## Try a failure in two minutes

Open `simulation/index.html` from the extracted repository in desktop Chrome or Edge. The interface is in German. The standalone simulation needs no board, build or web server.

1. Click **Testfahrt** to move through the hall. Watch the sensor ID above the distance plot.
2. Disable **S3**. Observe how the selected direction changes when the center sensor drops out.
3. Open **Prüfstand**, choose **Virtuelles Board**, enable **Eine falsche Antwort simulieren** and run the short test. Check which frame the comparison flags.
4. Open **Sensorvergleich** to compare six layouts. Use **Optimierung** to search alternative angles and apply a candidate to the hall.

## One experiment

The default comparison uses 12,000 synthetic targets with the same positions for every design. Their ranges span 0.4–4 m. The table shows how many fall within at least one modeled beam.

| Fixed layout | Targets covered | Coverage | Worst single-module loss, remaining coverage |
| --- | ---: | ---: | ---: |
| Five ultrasonic modules | 3,957 | 32.98% | 25.72% |
| Seven ultrasonic modules | 5,970 | 49.75% | 42.70% |
| Nine ultrasonic modules | 7,205 | 60.04% | 53.64% |

The angles change along with the module count. The comparison measures geometric coverage under those assumptions. It cannot predict how often a physical sensor would detect an obstacle. The camera model only checks projected size and field of view.

## Architecture

```mermaid
flowchart TD
    T["Seeded target set"] --> S["Compare six fixed layouts"]
    O["Search angles and tilt"] --> V["3D test hall"]
    V --> F["Five simulated ranges"]
    F --> B["Browser reference"]
    F --> R["Virtual peer or ESP32-S3 over USB"]
    B --> C["Compare ID and distance"]
    R --> C
```

The layout study and moving hall use different scenarios. [architectures.js](src/architectures.js) computes coverage. [optimizer.js](src/optimizer.js) searches for angles. [model.js](src/model.js) models the moving scene. [rig.js](src/rig.js) and [serial.js](src/serial.js) handle replay and serial I/O.

## Reproduce the checks

From `simulation/`, use Node.js 22 or newer. No npm dependencies are required.

```sh
node verify.cjs
```

On Node.js 24.22.3, **40 tests passed** and the regenerated layout study matched all **48 data rows** in [Sensorvergleich.csv](examples/Sensorvergleich.csv). Running `node study.cjs` without `--check` overwrites that CSV. The optional `node build.cjs` bundles the app into `PipistrelloLab.html`.

For the desktop replay, run the following in a Visual Studio Developer Command Prompt.

```bat
cl /nologo /EHsc /std:c++17 /I tests\mock tests\hil.cpp /Fe:hil.exe
node tests/replay.cjs hil.exe
```

The C++ sketch passed **1,000 replay frames**, five malformed input cases and one boundary case with a mock serial port. A physical USB run and an ESP32-S3 build remain open.

## Next experiment

Measure a real target at the edges of two adjacent beams and compare the results against the model before optimizing another layout.

Use measured beam profiles and reserve a separate set of physical targets for evaluation. A useful follow-up recording would show the S3 dropout alongside the injected failure.

[Watch the virtual test drive](../media/gallery/hall-test.mp4) · [See the injected fault](examples/Testfehler.jpg) · [Review the validation limits](../docs/verification.md)

The original helmet was a joint project by Maximilian Wander and Sebastian Gmach. I developed the simulation afterwards with help from Codex. The helmet photo comes from our diploma project. [MIT license for the code](../LICENSE).

Detailed notes in German cover the [model assumptions](SENSORVERGLEICH.md), [angle search](OPTIMIERUNG.md), [test rig](HIL.md) and [user guide](HANDBUCH.md).
