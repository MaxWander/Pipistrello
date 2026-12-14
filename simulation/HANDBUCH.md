# Using the simulation lab

[Lab overview](README.md) · [Six sensor layouts](SENSORVERGLEICH.md) · [Test rig](HIL.md)

Open `simulation/index.html` from the extracted repository in Chrome or Edge. If you have the single-file build, open `PipistrelloLab.html` instead. Both run offline without Node.js, a camera or a helmet. The control names below match the German interface.

## Checking the first reading

Leave **Testhalle** at its starting position. S3 should read **1.63 m**. The box is centred 2.10 m ahead, its near face is 0.33 m closer, and the sensor sits 0.14 m in front of the helmet centre. That leaves 2.10 − 0.33 − 0.14 = 1.63 m.

1. Click **S3** on the right. With that channel disabled, S5 wins at **2.76 m**. Click S3 again to restore it. Use **Messfehler & Ausfälle** to disable several channels at once.
2. Start **Testfahrt**. The helmet moves and turns on a 20-second loop. Try **3D**, **Draufsicht** (overhead) and **Helm** (first person). Match the coloured S1–S5 labels to the traces. A gap means there was no valid reading.
3. Click **Auswahllogik** beside **Distanzverlauf**. This runs the same 1,000 measurement cycles through both selection rules. Change the beam angle and repeat the comparison. The dropdown also called **Auswahllogik** under **Versuchsaufbau** controls the live view. Save that history with **CSV exportieren**.

![Five beams and the distance traces in the test hall](examples/Testhalle.jpg)

## Moving around the hall

| Task | Control |
| --- | --- |
| Walk and turn | W A S D to move, left and right arrows to turn. A movement key ends the automatic drive. |
| Move the camera | Drag the 3D background, scroll to zoom, or click the target to restore the starting view. The overhead view keeps a fixed orientation. |
| Build a scene | Select **Freies Feld**, click the cube with a plus sign and click an empty spot. The scene holds up to 32 objects. |
| Change an obstacle | Drag it in the 3D or overhead view, or select and remove it. Dragging a moving target makes it stationary. |
| Step through a run | Pause or resume playback. **Ein Messschritt** advances by 0.1 s. You can still change settings while paused. |
| Hear the cue | Use headphones at low volume and switch on the sound. No echo gives silence. |
| Reset | The top arrow restores the scene objects and starting pose. The arrow under **Versuchsaufbau** resets the sensor parameters. |
| Find help | The question mark opens the model description. **Steuerung** shows the on-screen controls. Esc leaves the enlarged view. |

Export the CSV before switching scenes, restarting or reloading. Each clears the history. The lab never connects to a device or external service automatically.

## Trying different sensor angles

1. Open **Optimierung**. Select five sensors and **Symmetrisch ±70°**. Leave the centre sensor free to move.
2. Click **Suche starten**. The two maps show which spherical targets intersect a beam at the selected range. Move the slider to compare gaps at short and long range. The target height depends on both elevation and range.
3. Try each search objective, **Gleichmäßig abdecken**, **Front priorisieren** and **Ausfall verkraften**. The score above each map changes meaning with the objective. For a direct comparison, use **Gesamt**, **Vorne ±25°** and **Bei Ausfall**.
4. Click **3–9 vergleichen**. With **Mitte auf 0° / 0° fixieren** selected, the search covers only 3, 5, 7 and 9 sensors. Choose a result and export it via **Winkel & Werte**. The [example CSV](examples/Anordnungen.csv) includes all seven counts for equal weighting.
5. Click **Kandidat einsetzen** to try the layout in 3D. This enables all channels and clears the live history. The right panel shows azimuth and tilt. Use the arrow under **Versuchsaufbau** to restore the original five sensors.

![Coverage maps for the starting layout and the search result](examples/Optimierung.jpg)

**Gesamt** is the percentage of 12,000 test spheres that intersect at least one cone. A higher percentage can still leave a gap directly ahead. The [angle study](OPTIMIERUNG.md) checks that gap at four distances and gives the angles, scoring rules and model limits.

## Testing the selection rule

Open **Prüfstand**, choose **Virtuelles Board** and select **Kurztest · 100**. With **Eine falsche Antwort simulieren** enabled, expect 99 matches and one mismatch on the fifth reply. The [short replay example](README.md#try-a-failure-in-two-minutes) explains what changes. [Pruefstand_virtuell.csv](examples/Pruefstand_virtuell.csv) contains a full run without an injected fault.

For an ESP32-S3, back up the existing sketch before following the [upload instructions](firmware/README.md). Select **Prüfstand → USB-Verbindung → Port wählen**. After the first valid reply, click **Zur Testreihe** and check that **ESP32-S3 über USB** is selected. The [test guide](HIL.md) explains the results and optional audio output.

Both test partners require exactly five channels. Other layouts still work in the 3D scene, the selection-rule comparison and CSV export.

## What the model assumes

| Quantity | How the lab handles it |
| --- | --- |
| S1 to S5 | From left to right, −70°, −35°, 0°, +35°, +70°. Right is positive. These directions come from the diploma report, printed pp. 83–84, Fig. 79. |
| Sampling | Each HC-SR04 casts 81 rays in 3D. The shortest intersection with a box wins. The model samples all channels every 100 ms of simulated time. |
| Geometry | The default sensors sit level at 1.60 m on a 14 cm radius, with a full beam angle of 15°. The view enlarges the helmet for clarity. The fans show horizontal slices and the dots mark computed contacts. |
| Distance | The model uses 3–400 cm because of the short-range limitations on pp. 16–17. Missing echoes and disabled channels give −1. The USB protocol also accepts 1 and 2 cm. |
| Noise | The model adds uniform noise before rounding to centimetres and limits the result to the valid range. The comparison resets the random seed to 79 for each scene. |
| Nearest echo | As in V8, the smallest valid distance wins. The lower ID breaks a tie. Selection starts afresh each step. With no echo the lab and USB sketch return ID 0 and −1 cm. The helmet’s [ESP-NOW packet](../docs/system.md#esp-now-packets) carries ID 0 and 400 cm. |
| Front weighting | For five channels, multiply the readings by 2, 1.5, 1, 1.5 and 2 from left to right. The smallest weighted distance wins. The display keeps the original distance. This rule is experimental. |
| Audio | The browser applies a head-related transfer function (HRTF) to a synthetic 443 Hz tone. The default angles −60°, −30°, 0°, 30° and 60° follow the V5 receiver’s WAV filenames. Custom layouts use the new sensor axes. The original recordings are absent. |

The 35° spacing in the report differs from the roughly 37.5° spacing inferred from the retaining-ring pairs in one [archived CAD model](../docs/mechanics.md). The 30° steps in the audio filenames describe sound directions. The actual sensor axes on the assembled helmet were never measured for this model.

The grid limits movement but produces no echoes. The hall and objects are synthetic, and small objects can fall between rays. The model omits material effects, multiple reflections, shadowing by the carrier, crosstalk and ESP-NOW. Its fixed clock ignores firmware waits and real system latency. The geometry is uncalibrated.

## Reading the reference run

[Vergleich.csv](examples/Vergleich.csv) uses the default parameters. Each scene runs from 0.0 to 19.9 s in 0.1 s steps. Both rules receive identical readings. Editing the live scene leaves these standard routes unchanged.

| Scene | Steps with different winning IDs | Steps without an echo |
| --- | ---: | ---: |
| Testhalle | 79 | 0 |
| Korridor | 146 | 0 |
| Querbewegung | 42 | 2 |
| Höhenversuch | 3 | 0 |
| Freies Feld | 0 | 200 |
| **Total** | **270** | **202** |

At 1.0 s in **Testhalle**, S2 reads 157 cm and S3 reads 158 cm. S2 wins by 1 cm under the nearest-echo rule. Front weighting raises S2’s comparison value to 235.5 cm and leaves S3 at 158 cm, so S3 wins.

In **Korridor**, only S1 and S5 win under the nearest-echo rule. Even with front weighting, S3 never wins. Two channels can see the same object. Judging which choice was better would require an intended target for each scene and independent measurements.

## CSV files and USB

The CSV files use UTF-8, semicolon separators and decimal commas. Distances are in centimetres, positions in metres and angles in degrees. The failure mask `S00100` means S3 was off. The live export holds up to 12,000 samples. Edits while paused update the last entry. The file omits changes to object coordinates.

To compare replies over USB, follow the [ESP32-S3 instructions](firmware/README.md) and use the [test sketch](firmware/PipistrelloHIL/PipistrelloHIL.ino). If Web Serial is unavailable when opening the file directly, start a local Python server from `simulation/`.

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

Open the [local lab](http://127.0.0.1:8765/index.html) in Chrome or Edge. Ctrl+C stops the server. The ESP32 dialog always checks the nearest-echo rule, even if the live display uses front weighting. The live USB export logs valid replies and round-trip times. The dialog reports missing replies separately and excludes them from valid comparisons.

## Building and testing

Edit `index.html` and the files under `src/`, then reload the browser. The optional build bundles them into `PipistrelloLab.html`. Run these commands from `simulation/` with Node.js 22 or newer. No npm packages are required.

```sh
node build.cjs
node verify.cjs
```

To replay the same sketch on a PC, the test harness provides a small replacement for Arduino Serial. On Windows, use a Visual Studio Developer Command Prompt.

```bat
cl /nologo /EHsc /std:c++17 /I tests\mock tests\hil.cpp /Fe:hil.exe
node tests/replay.cjs hil.exe
```

On Linux or macOS, use a C++17 compiler.

```sh
c++ -std=c++17 -I tests/mock tests/hil.cpp -o hil
node tests/replay.cjs ./hil
```

These desktop checks leave the ESP32-S3 build and a physical USB run open.

The help panel uses a helmet photo from Maximilian Wander and Sebastian Gmach’s diploma project. Maximilian developed the simulation later with assistance from Codex. The data in this guide come from the simulation.
