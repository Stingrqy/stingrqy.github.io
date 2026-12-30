---
title: "STM LED Stand"
description: "My first custom PCB, an STM32 board designed to drive seven NeoPixel LEDs over PWM, laid out in Altium"
image: "/images/ledStand/LEDStandPCB.png"
role: "Personal learning project"
status: "Layout finished, not assembled yet"
tech: ["STM32", "Embedded C", "Altium", "PCB Design", "PWM"]
featured: true
importance: 2
---

## Overview

This was my first PCB, an STM32 board designed to light seven NeoPixel LEDs from USB-C power. I followed Phil's Lab's <a href="https://www.youtube.com/watch?v=gFmm91c_mr8&list=PL3aaAq2OJU5HcbClqrOhqBDozF7HmxV-s" target="_blank" rel="noopener noreferrer">Microcontroller-Based Hardware Design With Altium Designer Tutorial Playlist</a> for most of the board, then chose the LEDs and logic shifter myself and did my own routing.

<figure>
<a href="/images/ledStand/LEDStandPCB.png"><img src="/images/ledStand/LEDStandPCB.png" alt="PCB layout with seven LEDs along the top and a USB-C connector at the bottom"></a>
<figcaption>PCB layout, Rev 1.0</figcaption>
</figure>

<div class="gallery drawings">
<figure>
<a href="/images/ledStand/LEDStandPowerSch.png"><img src="/images/ledStand/LEDStandPowerSch.png" alt="Power schematic"></a>
<figcaption>Power</figcaption>
</figure>
<figure>
<a href="/images/ledStand/LEDStandMCU.png"><img src="/images/ledStand/LEDStandMCU.png" alt="Microcontroller schematic"></a>
<figcaption>STM32 microcontroller</figcaption>
</figure>
<figure>
<a href="/images/ledStand/LEDStandLEDSch.png"><img src="/images/ledStand/LEDStandLEDSch.png" alt="NeoPixel schematic"></a>
<figcaption>NeoPixel LEDs</figcaption>
</figure>
<figure>
<a href="/images/ledStand/LEDStandMain.png"><img src="/images/ledStand/LEDStandMain.png" alt="Top-level schematic"></a>
<figcaption>Top-level sheet</figcaption>
</figure>
</div>

## Specs

| Item | Choice |
|---|---|
| Microcontroller | STM32 |
| LEDs | 7 NeoPixel RGB LEDs, driven by PWM through a logic shifter |
| Power | USB-C input with a buck converter |
| Clock | Crystal oscillator |
| Programming | SWD header |
| Design tool | Altium, with hierarchical schematic sheets |

## What I learned

- Buck converters need careful layout, and the datasheet usually shows the best arrangement
- How differential pairs work and how to route them
- Keeping crystal oscillators away from high-speed signals to limit EMI
- Driving NeoPixels with PWM and Direct Memory Access (DMA) in STM32CubeIDE
- Hierarchical sheets keep a design easy to follow

## Next steps

- Solder and debug the board
- Document the calculations behind important component values
