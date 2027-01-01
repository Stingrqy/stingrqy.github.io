---
title: "LED stand"
shortName: "LEDs"
description: "My first custom PCB, an STM32 board for seven NeoPixel LEDs"
image: "/images/ledStand/LEDStandPCB.png"
card: "/images/ledStand/LEDStandHero.webp"
photo:
  src: "/images/ledStand/LEDStandPCB.png"
  alt: "PCB layout with seven LEDs along the top and a USB-C connector at the bottom"
  caption: "PCB layout, Rev 1.0"
ownership: "My own project, following a tutorial for most of the board"
status: "Layout is done, but I haven't assembled it yet"
skills: ["Schematic design", "PCB layout (Altium)"]
importance: 7
---

## Overview

This was my first PCB, an STM32 board designed to light seven NeoPixel LEDs from USB-C power. I followed Phil's Lab's <a href="https://www.youtube.com/watch?v=gFmm91c_mr8&list=PL3aaAq2OJU5HcbClqrOhqBDozF7HmxV-s" target="_blank" rel="noopener noreferrer">Microcontroller-Based Hardware Design With Altium Designer Tutorial Playlist</a> for most of the board, then chose the LEDs and logic shifter myself and did my own routing.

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
- How PWM and Direct Memory Access (DMA) can drive NeoPixels, from following a tutorial. I haven't tested it on hardware yet
- Hierarchical sheets keep a design easy to follow

## Next steps

- Solder and debug the board
- Document the calculations behind important component values
