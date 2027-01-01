---
title: "Maskless lithography stepper"
shortName: "Litho"
description: "Code that sends chip patterns from a computer to an FPGA, for a machine that prints them without a physical mask"
image: "/images/litho/testMask.webp"
card: "/images/litho/testMask.webp"
photo:
  src: "/images/litho/testMask.webp"
  alt: "Test mask with line patterns labeled from 1.2 down to .25, a Siemens star, dot arrays, and corner markers"
  caption: "The test mask I designed in KLayout. The lines go from 1.2 µm down to 0.25 µm wide, to find the smallest feature the system could print"
ownership: "The path from a computer to the FPGA, on a team of six"
status: "Won Best Overall out of 10+ teams in a two-quarter program run by Northwestern's IEEE student branch"
skills: ["FPGA design (SystemVerilog)", "embedded C++", "image processing (Python)"]
importance: 3
---

## Overview

This was for a technical program run by [Northwestern's IEEE student branch](https://www.ieeenu.org/). Teams worked on a project for two quarters, then presented it at a showcase. Ours had six people, and we set out to build a lithography machine that prints chip patterns with a projector chip (DLP) instead of a physical mask. I worked on getting the patterns from a computer to the FPGA that would drive the projector.

I wrote the Python scripts that slice a [KLayout](https://www.klayout.de/) mask into tiles, clean up the images, and send them to a Teensy. Then I wrote the Teensy code that passes them on to the FPGA, and the FPGA's SPI and I2C modules. SPI carries the images, and I2C is for communicating with the projector's controller.

My teammates worked on the boards for the projector chip, its power, and the FPGA, along with the stepper motors, the optics, and the FPGA's video output.

<ol class="chain">
<li><strong>KLayout mask</strong><span>Sliced into 1280 x 720 tiles</span></li>
<li><strong>Python</strong><span>Sends 512-&NoBreak;byte chunks</span></li>
<li><strong>Teensy</strong><span>Checks and forwards over SPI</span></li>
<li><strong>FPGA</strong><span>Receives and buffers</span></li>
<li><strong>Projector</strong><span>Not built</span></li>
</ol>

## Technical details

| Item | Value |
|---|---|
| FPGA | Artix-7, on a Basys 3 dev board |
| Image size | 1280 x 720, to match the projector chip |
| Computer to Teensy | USB serial, 512-byte chunks, each acknowledged |
| Teensy to FPGA | SPI at 20 MHz |
| Teensy to projector controller | I2C at 100 kHz |
| Error checking | CRC16 over the whole image |
| FPGA modules | SPI, I2C, FIFO, and video output, in SystemVerilog |

## Design

The computer sends each image in chunks and waits for the Teensy to acknowledge every one before sending the next. At the end, the Teensy compares its CRC16 with the computer's. If they match, it passes the CRC16 to the FPGA to check too.

The Teensy can also switch from sending images to sending commands, which let us set up the projector's controller from the same computer.

## Problems

A full image doesn't fit in the Teensy's buffer. Instead of loading the whole image and checking it at the end, I split it into chunks and updated the CRC16 as each one arrived.

The projector's commands are all different lengths, and I couldn't use an end byte since the same byte could show up in the data. So the computer sends the length first.

KLayout left black squares in the middle of the Siemens star, and nothing I changed in the conversion removed them. I wrote a separate script that removes them before sending.

## Results

We sent images from the computer to the Teensy to the FPGA on real hardware. The full machine was too large for two quarters and our budget. We never ordered the projector board, and it hasn't printed anything.

At the showcase, we presented how the whole system fits together, the stepper and optics, the patterns I made in KLayout, and the path the data takes. We won Best Overall out of 10+ teams.

## Next steps

We received funding to keep working on it, and some of the team stayed to continue. It's now its own club inside IEEE that works on both chip fabrication and design. I'm no longer involved, since I didn't think I'd have enough time for it while leading electrical at [NUSTARS](https://nustars.org/) and working on [my startup](https://kineticrobotic.com/).

## Code

The [source code](https://github.com/annegautham/IEEE_TechnicalProgram_2026/tree/main/Teensy_FPGA_DLPC_Pipline) and [full write-up of every file](https://github.com/annegautham/IEEE_TechnicalProgram_2026/blob/main/Teensy_FPGA_DLPC_Pipline/documentation.md) are on GitHub.
