# Sources and credits

[Project home](../README.md) · [Contributors and timeline](overview.md#who-built-what)

In these notes, “I” is Maximilian Wander. “We” refers to Sebastian Gmach and me during our diploma project at HTL Anichstraße in Innsbruck. The helmet with pink mounts in the [comparison](mechanics.md) was another student team's work. Our first experiments used a buzzer and an ultrasonic module. We learned about the earlier helmet afterwards.

Sebastian agreed to publication of the shared code. The repository’s [MIT licence](../LICENSE) covers that code. Third-party components retain their own terms.

I developed the [simulation](../simulation/README.md) with help from Codex after the diploma. Codex also helped organise the archived material, prepare the website and documentation, and run software checks. The [firmware history](system.md#firmware-provenance) identifies changes to the archived sketches.

## Images and models

- The assembled helmet photograph, schematics and PCB exports come from the original project and were already included with the authors' permission.
- The earlier helmet, two-module bench and both sides of the etched PCB are resized copies of project photos with camera metadata removed.
- The [mobile prototype with a funnel](../media/gallery/funnel-test.png) is the original photograph from figure 17 on p. 20 of the diploma report. The [sensor plug drawing](../media/cad/keyed-connector.png) is figure 72 on p. 71.
- The sensor renders include the case, clip and rings from [HC-SR04 Casing + Angle Adjustable Cradle](https://www.thingiverse.com/thing:1799012) by **SavageRodent**, listed as *Creative Commons – Attribution* in the archived model package. The package does not specify a licence version. These parts are shown integrated into the Pipistrello carrier, recoloured and repositioned for exploded views. The overall carrier, enclosures, mechanical integration and fabrication are Maximilian's project work. The HC-SR04 representation is part of the archived assembly. The archive does not establish a separate licence for its component geometry.
- The [mechanical record](mechanics.md#drawing-record) identifies the assembly and enclosure files. The editable CAD and Altium files remain in the project archive.
- The simulation screenshots, silent capture and coverage chart derive from the [published Simulation Lab](https://github.com/MaxWander/Pipistrello/tree/ebafd138bd9054d7bb2ed1bc12d5b2fd295aa3c2/simulation).
- The project audio recordings, binaural datasets and third-party libraries are excluded. The [tone generator](../audio/matlab/generate_warning_tone.m) produces a mono source signal.

See the [report and page references](overview.md#evidence-and-scope) for the original work. No additional licence is granted here for third-party materials.
