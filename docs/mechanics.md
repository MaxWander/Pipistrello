# Mechanical design

[Project home](../README.md) · [System overview](overview.md) · [Sensor selection](sensing.md) · [Electronics](electronics.md)

## A carrier with five replaceable modules

The earlier student helmet held its sensors with cable ties. The centre sensor was turned through 90°. The Pipistrello team reused the five-direction concept and redesigned the supporting hardware around a headband from a surgical lamp.

| Inherited reference system | Completed Pipistrello prototype |
| --- | --- |
| <img src="../media/gallery/predecessor.jpg" width="360" alt="Earlier student helmet with pink mounts, exposed wiring and a vertical centre module"> | <img src="../media/pipistrello_helmet.jpg" width="250" alt="Pipistrello with enclosed boards, braided cable sleeves and a printed carrier"> |

Maximilian modelled a curved support with five mounting faces in Inventor. Two M3 screws per position fasten the holders to captured nuts. A cylindrical case pivots in each clip, allowing pitch adjustment without reprinting the carrier. Two retaining rings secure the case. The parts were printed in PLA on a Prusa printer.

![Exploded view of the curved support, five mounting clips, their fasteners, sensor housings and retaining rings](../media/cad/sensor-array-exploded-light.webp)

The assembly view separates connected parts along their mounting directions for clarity. The blue rings highlight the retaining features. Spacing in the exploded views is illustrative. The single-module view separates the shell halves using the matching source parts.

![One module with its clip, two case halves, paired transducers and retaining rings separated for inspection](../media/cad/sensor-module-exploded-light.webp)

The case, clip and rings use [HC-SR04 Casing + Angle Adjustable Cradle](https://www.thingiverse.com/thing:1799012) by SavageRodent, Creative Commons Attribution. The renders show the parts recoloured, integrated into the carrier and separated for inspection. [Model credits](credits.md#images-and-models)

## Three angle references

| Reference | Left to right, relative to centre | Meaning |
| --- | --- | --- |
| Diploma drawing and default lab layout | −70°, −35°, 0°, +35°, +70° | Nominal pointing directions. The outer axes span 140°. |
| Archived carrier assembly | ≈ −75°, −37.5°, 0°, +37.5°, +75° | Orientations estimated from the retaining-ring pairs in one mesh revision. |
| Audio file selection | −60°, −30°, 0°, +30°, +60° | Azimuth labels in the [public receiver](../firmware/audio_node/audio_node.ino), with 300° and 330° written as negative angles here. |

For the mesh estimate, connect the centres of each pair of rings, orient the five vectors consistently and compare them by dot product with the centre vector. The discrepancy may reflect a different revision. Establish the installed axes and acoustic response on the assembled device before drawing conclusions about alignment or gaps. The angle between mounting positions does not establish a continuous field of detection.

## Making room for the electronics

![At the same scale, the initial electronics enclosure followed by revision 9 and revision 10](../media/cad/enclosure-evolution-light.webp)

*Left to right, initial enclosure, revision 9 and revision 10 at the same scale.* The sensor PCB, the audio board and the cable exits compete for space. The design uses a 40 × 40 mm M3 mounting pattern, a slide-in rail and four M2 fasteners for the audio kit. The cover evolved from one cable opening to five.

The [power redesign](electronics.md) also changed the rear packaging. Moving the mounting interface along a rail freed space for a third cell. The display, switch and charging connector had to remain accessible.

<img src="../media/cad/battery-case-light.webp" width="550" alt="Revision 10 battery enclosure with its rail and openings">

## Drawing record

The rendered views use the original project meshes `Halterung_am_Helm_mit_rund.stl`, `Platinenbox.stl`, `Platinenboxv9.stl`, `Platinenboxv10.stl` and `Batterieboxv10.stl`. Colours identify parts. The source models remain in the project archive. See the [diploma report reference](overview.md#evidence-and-scope), pp. 3–5, 24–35, 47–49 and 83–85, especially figures 23, 27 and 79.
