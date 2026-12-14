# Mechanical design

[Project home](../README.md) · [System overview](overview.md) · [Sensor selection](sensing.md) · [Electronics](electronics.md)

## Fitting five sensors to a headband

The helmet on the left belonged to an earlier student project. The cable ties sat against the wearer's head, the centre module was rotated 90° and there was no adjustment for aiming a sensor lower. We kept the five directions. I used the headband from a surgical lamp as the base for our version.

| Inherited reference system | Completed Pipistrello prototype |
| --- | --- |
| <img src="../media/gallery/predecessor.jpg" width="360" alt="Earlier student helmet with pink mounts, exposed wiring and a vertical centre module"> | <img src="../media/pipistrello_helmet.jpg" width="250" alt="Pipistrello with enclosed boards, braided cable sleeves and a printed carrier"> |

The band over the top of the head was broken. Before printing a replacement I made a small test piece with just the features that fit into the four existing holes. Once that fit, I added the rest of the band.

At the front I reused the original lamp screws. A slot in the curved carrier takes those screws. I modelled five flat mounting faces in Inventor and printed the parts in PLA on a Prusa. Each clip fastens with two M3 screws and captive nuts. The housing pivots in the clip so I could change the pitch of one sensor independently. Two rings retain the housing.

![Exploded view of the curved support, five mounting clips, their fasteners, sensor housings and retaining rings](../media/cad/sensor-array-exploded-light.webp)

The blue parts are the retaining rings. In the exploded views the gaps show how the parts fit together. They aren't assembly clearances. The next view uses the matching shell halves from the archive.

![One module with its clip, two case halves, paired transducers and retaining rings separated for inspection](../media/cad/sensor-module-exploded-light.webp)

The case, clip and rings use [HC-SR04 Casing + Angle Adjustable Cradle](https://www.thingiverse.com/thing:1799012) by SavageRodent, Creative Commons Attribution. The renders show the parts recoloured, integrated into the carrier and separated for inspection. [Model credits](credits.md#images-and-models)

## A plug that only fits one way

Each sensor cable ends in four female contacts held together with adhesive-lined heat shrink. At first we repeatedly connected the plug backwards. I used a negative of the assembled holder to shape the plug shroud. It seats against the holder in only one orientation. I also numbered the plugs to keep the five channels in order.

[![Original drawing of the shaped recess on the underside of the plug and the number 1 on its outer face](../media/cad/keyed-connector.png)](../media/cad/keyed-connector.png)

*Connector for sensor 1, figure 72 in our report.* The cables run inside black sleeves and are soldered to the PCB at the other end.

## Three angle references

| Reference | Left to right, relative to centre | Meaning |
| --- | --- | --- |
| Diploma drawing and default lab layout | −70°, −35°, 0°, +35°, +70° | Nominal pointing directions. The outer axes span 140°. |
| Archived carrier assembly | ≈ −75°, −37.5°, 0°, +37.5°, +75° | Orientations estimated from the retaining-ring pairs in one mesh revision. |
| Audio file selection | −60°, −30°, 0°, +30°, +60° | Azimuth labels in the [public receiver](../firmware/audio_node/audio_node.ino), with 300° and 330° written as negative angles here. |

For the mesh estimate, connect the centres of each pair of rings, orient the five vectors consistently and compare them by dot product with the centre vector. This estimate only applies to that mesh. I can't tell from the archive which angles we had on the assembled helmet. To check alignment I'd first measure the installed axes and then move a target across each beam at a fixed distance. The mounting angle alone can't tell us where the echoes stop.

## Making room for the electronics

![At the same scale, the initial electronics enclosure followed by revision 9 and revision 10](../media/cad/enclosure-evolution-light.webp)

*Initial enclosure, revision 9 and revision 10, all at the same scale.*

My first box was too small for both boards once the wiring went in. The revised box mounts on a 40 × 40 mm M3 pattern. The sensor PCB slides into rails. Four M2 screws hold the Audio Kit, with four holes above them so a screwdriver can reach the heads. I added the OLED mount later.

At first all five leads came out of the back. I moved them to a common hole in the lid and finally gave each cable its own opening. The 16 mm hole at the rear carries power and the OLED wiring.

The [extra audio cell](electronics.md) wouldn't fit in the rear battery box because the recessed nut holders were in the way. I moved the fastening points to an intermediate piece that slides onto a matching rail on the box. That left room for the cell and kept the display, switch and charging connector accessible.

<img src="../media/cad/battery-case-light.webp" width="550" alt="Revision 10 battery enclosure with its rail and openings">

## Drawing record

The rendered views use the original project meshes `Halterung_am_Helm_mit_rund.stl`, `Platinenbox.stl`, `Platinenboxv9.stl`, `Platinenboxv10.stl` and `Batterieboxv10.stl`. Colours identify parts. The source models remain in the project archive. See the [diploma report reference](overview.md#evidence-and-scope), pp. 3–5, 24–35, 47–49, 70–71 and 83–85, especially figures 23, 27, 72 and 79.
