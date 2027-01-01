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
status: "The layout is done, and I plan to assemble it when I have time"
skills: ["Schematic design", "PCB layout (Altium)"]
importance: 8
---

## Overview

This was my first PCB. It's an STM32 board designed to light seven NeoPixel LEDs from USB-C power. I followed Phil's Lab's <a href="https://www.youtube.com/watch?v=gFmm91c_mr8&list=PL3aaAq2OJU5HcbClqrOhqBDozF7HmxV-s" target="_blank" rel="noopener noreferrer">Microcontroller-Based Hardware Design With Altium Designer Tutorial Playlist</a> for most of the board, then chose the LEDs and logic shifter myself and did my own routing.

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

## Technical details

| Item | Choice |
|---|---|
| Microcontroller | STM32 |
| LEDs | 7 NeoPixel RGB LEDs, driven by PWM through a logic shifter |
| Power | USB-C input with a buck converter |
| Clock | Crystal oscillator |
| Programming | SWD header |
| Design tool | Altium, with hierarchical schematic sheets |

## What I learned

This project taught me how to use Altium, along with via stitching, PCB stackup, and designing a board for manufacturing. I learned the basics of impedance matching, including how it works and why it's needed.

Laying out the buck converter taught me which current paths need to stay short and what to prioritize in the layout. I followed [a DigiKey tutorial](https://forum.digikey.com/t/controlling-neopixels-with-stm32/20527) on driving NeoPixels with PWM and direct memory access (DMA), though I haven't tested it on hardware.

After this project, I kept learning from [Altium Academy's](https://www.youtube.com/@AltiumAcademy) videos and one-minute design reviews, which taught me many practical layout habits.

## Next steps

I still plan to assemble it, but it's a lower priority than my other projects.

If I did it again, I'd use an Arduino-compatible chip, since NeoPixels already have libraries made for the Arduino IDE. This project doesn't need an STM32. I just wanted to get familiar with using one, and it was a good introduction to STM32CubeIDE, CubeMX, and HAL.
