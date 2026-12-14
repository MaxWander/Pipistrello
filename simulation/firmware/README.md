# ESP32-S3 selection test

The browser generates five distances. The [test sketch](PipistrelloHIL/PipistrelloHIL.ino) returns the ID and distance of the closest valid echo. This isolates the selection rule from the ultrasonic hardware, radio link and audio system.

## Setup

1. Save the firmware already on the board before uploading a different sketch. Use a USB data cable. This test needs no camera, sensors or SD card.
2. Install the Espressif ESP32 board package. Select your ESP32-S3 board and port in Arduino IDE. The sketch only needs the core. For a compile check from this directory, run `arduino-cli compile --fqbn esp32:esp32:esp32s3 PipistrelloHIL`.
3. For a USB-to-UART bridge, use UART0 with **USB CDC On Boot** disabled. For native USB, enable **USB CDC On Boot**. Select the port again after reset if necessary.
4. Upload the sketch to the selected board. At 115200 baud with newline termination, send the frames below one at a time. Close the serial monitor before opening the same port in the lab.
5. In desktop Chrome or Edge, open **Prüfstand** in the [lab](../README.md) and select the board through the USB port chooser.

## Serial protocol

Each message is one ASCII line terminated by LF. The sketch also accepts CRLF. Use decimal integers without spaces. The response echoes the sequence number, which can wrap from 65535 to 0.

| Input | Expected response | Case |
| --- | --- | --- |
| `S,42,270,-1,83,145,400` | `R,42,3,83` | Center channel wins |
| `S,43,-1,-1,-1,-1,-1` | `R,43,0,-1` | No echo, previous result cleared |
| `S,44,60,60,-1,90,90` | `R,44,1,60` | Lowest ID wins a tie |
| `S,65535,-1,-1,-1,-1,400` | `R,65535,5,400` | Upper bounds |
| `S,0,1,-1,-1,-1,-1` | `R,0,1,1` | Lower bound |
| `S,1,0,10,20,30,40` | No response | Zero is invalid |

IDs 1–5 run from left to right. Valid inputs are 1–400 cm or −1 for a missing echo. The parser drops malformed and incomplete frames and lines exceeding 63 bytes before LF. A timeout is different from an explicit no-echo reply.

## Scope of verification

The desktop harness compiled the same sketch against a mock serial interface. All 1,000 stored frames, five malformed inputs and one boundary case passed. ESP32-S3 compilation and real USB timing have not been verified. A USB round trip includes transport and host processing, so it cannot measure the helmet's warning latency.

For a future hardware run, record a board photo, the exact revision and the USB latency distribution alongside the raw frames.
