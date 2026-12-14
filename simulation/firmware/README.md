# ESP32-S3 selection test

At 4.0 s in the [test hall replay](../examples/Vergleich.csv), the browser has five ranges in centimetres. Send `S,4,329,85,86,348,244` and the [test sketch](PipistrelloHIL/PipistrelloHIL.ino) should reply `R,4,2,85`. S2 wins by 1 cm. The first 4 in each line is a sequence number, independent of the simulated time.

This sketch runs only the nearest-echo rule. The browser supplies the readings, so a successful replay says nothing about the transducers, ESP-NOW link or audio output.

## Setup

1. Save the firmware already on the board before uploading a different sketch. Use a USB data cable. This test needs no camera, sensors or SD card.
2. Install the Espressif ESP32 board package. Select your ESP32-S3 board and port in Arduino IDE. The sketch only needs the core. For a compile check from this directory, run `arduino-cli compile --fqbn esp32:esp32:esp32s3 PipistrelloHIL`.
3. For a USB-to-UART bridge, use UART0 with **USB CDC On Boot** disabled. For native USB, enable **USB CDC On Boot**. Select the port again after reset if necessary.
4. Upload the sketch to the selected board. At 115200 baud with newline termination, send the frames below one at a time. Close the serial monitor before opening the same port in the lab.
5. In desktop Chrome or Edge, open **Prüfstand → USB-Verbindung → Port wählen** in the [lab](../README.md). Select the board and wait for a valid reply. Click **Zur Testreihe**, choose **ESP32-S3 über USB** and start with **Kurztest · 100**. The [test guide](../HIL.md) describes the CSV fields.

## Serial protocol

Each message is one ASCII line terminated by LF. The sketch also accepts CRLF. Use decimal integers without spaces. The response echoes the sequence number, which can wrap from 65535 to 0.

| Input | Expected response | Case |
| --- | --- | --- |
| `S,42,270,-1,83,145,400` | `R,42,3,83` | Centre channel wins |
| `S,43,-1,-1,-1,-1,-1` | `R,43,0,-1` | No echo, previous result cleared |
| `S,44,60,60,-1,90,90` | `R,44,1,60` | Lowest ID wins a tie |
| `S,65535,-1,-1,-1,-1,400` | `R,65535,5,400` | Upper bounds |
| `S,0,1,-1,-1,-1,-1` | `R,0,1,1` | Lower bound |
| `S,1,0,10,20,30,40` | No response | Zero is invalid |

IDs 1–5 run from left to right. Each channel accepts 1–400 cm or −1 for a missing echo. The sketch starts each frame with no winner and changes it only for a strictly shorter valid distance. That clears stale readings and gives a tie to the lower ID.

The parser waits for LF and ignores malformed lines. A zero byte, a non-ASCII byte or a line longer than 63 bytes before LF discards the entire line. A CR before LF counts toward that limit.

An explicit no-echo reply has ID 0 and distance −1. A timeout means no valid reply arrived. For the same case, the helmet’s [ESP-NOW packet](../../docs/system.md#esp-now-packets) carries ID 0 and distance 400.

## Scope of verification

The [desktop harness](../tests/hil.cpp) ran the same sketch with a mock serial interface. All 1,000 stored frames, five malformed inputs and one boundary case passed. The [build notes](../../docs/system.md#build-environment) describe the Windows compiler issue. An ESP32-S3 build and a physical USB run remain unverified.

For a hardware run, keep a board photo and the exact revision with the raw frames and the distribution of USB round-trip times. Those times include transport and host processing. Measuring the helmet’s warning latency would also require timing the sensor and audio paths.
