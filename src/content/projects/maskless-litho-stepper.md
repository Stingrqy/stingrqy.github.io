---
title: "Maskless DLP Lithography Stepper"
description: "FPGA modules and microcontroller firmware that stream mask images from a computer to an FPGA, built for a maskless lithography system. Won Best Overall at the annual IEEE design showcase."
image: "/images/litho/testMask.webp"
role: "FPGA and embedded engineer, six-person IEEE team"
status: "Computer to FPGA link tested on hardware. Projector stage not built"
tech: ["SystemVerilog", "FPGA", "C++", "SPI", "I2C"]
github: https://github.com/annegautham/IEEE_TechnicalProgram_2026/tree/main/Teensy_FPGA_DLPC_Pipline
featured: true
importance: 4
---

## Overview

Our team set out to build a lithography machine that prints chip patterns with a digital projector instead of a physical mask. I wrote the software and firmware that move a mask image from a computer to the FPGA that would drive the projector. The project won Best Overall among 10+ teams at the annual IEEE design showcase.

<figure>
<a href="/images/litho/testMask.webp"><img src="/images/litho/testMask.webp" alt="Test mask with line patterns labeled from 1.2 down to .25, a Siemens star, dot arrays, and corner markers"></a>
<figcaption>The test mask I designed in KLayout. The lines go from 1.2 µm down to 0.25 µm wide, to find the smallest feature the system could print.</figcaption>
</figure>

<ol class="chain">
<li><strong>KLayout mask</strong><span>Sliced into 1280 x 720 tiles</span></li>
<li><strong>Python</strong><span>Sends 512-byte chunks</span></li>
<li><strong>Teensy</strong><span>Checks and forwards over SPI</span></li>
<li><strong>Artix-7 FPGA</strong><span>Receives and buffers</span></li>
<li><strong>Projector</strong><span>Planned</span></li>
</ol>

## Specs

| Item | Value |
|---|---|
| Image size | 1280 x 720, to match the projector chip |
| Computer to Teensy | USB serial, 512-byte chunks, each acknowledged |
| Teensy to FPGA | SPI at 20 MHz |
| Teensy to projector controller | I2C at 100 kHz |
| Error checking | CRC16 over the whole image |
| FPGA modules | SPI, I2C, FIFO, and video output, in SystemVerilog |

I wrote the SPI and I2C modules. A teammate wrote the video conversion.

## How it works

1. A Python script slices the mask into tiles, and another stitches them back together so the result can be checked.
2. The computer sends each image in chunks and waits for the Teensy to acknowledge every one.
3. The Teensy runs a state machine that either forwards image data to the FPGA or sends commands to the projector controller.
4. At the end, the Teensy compares its CRC16 with the computer's, then passes it to the FPGA for a second check.

## What went wrong

- **A full image doesn't fit in the Teensy's buffer.** I split it into chunks and updated the CRC16 as each chunk arrived.
- **Command lengths vary.** An end byte could also appear inside the data, so the computer sends the length first.
- **KLayout exports left black squares in the Siemens star.** I wrote a cleanup step that removes them before sending.

## Next steps

- Cancel a transfer that fails and tell the FPGA to discard the data
- Connect the projector and print the test mask

## Code

The [source code](https://github.com/annegautham/IEEE_TechnicalProgram_2026/tree/main/Teensy_FPGA_DLPC_Pipline) and [full write-up of every file](https://github.com/annegautham/IEEE_TechnicalProgram_2026/blob/main/Teensy_FPGA_DLPC_Pipline/documentation.md) are on GitHub.
