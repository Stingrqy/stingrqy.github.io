---
title: "STM LED Stand"
description: "My first custom PCB, an STM32 board designed to drive seven NeoPixel LEDs over PWM, laid out in Altium"
image: "/images/ledStand/LEDStandPCB.png"
tech: ["STM32", "Embedded C", "Altium", "PCB Design", "PWM"]
featured: true
importance: 2
---

## Overview

This project involved designing a custom LED stand using an STM32 microcontroller. The goals were to learn about:

- Direct Memory Access (DMA)
- Pulse Width Modulation (PWM) for NeoPixel RGB LEDs
- LED driver integration
- STM32CubeIDE workflow
- PCB design using Altium

This was a learning project based on Phil's Lab's <a href="https://www.youtube.com/watch?v=gFmm91c_mr8&list=PL3aaAq2OJU5HcbClqrOhqBDozF7HmxV-s" target="_blank" rel="noopener noreferrer">Microcontroller-Based Hardware Design With Altium Designer Tutorial Playlist</a>, customized so I could practice part selection and routing on my own.

---

## Design and hardware

### Project outline

I used hierarchical schematic sheets for easy organization of each component, such as for power, LEDs, and the microcontroller itself. I chose the logic shifter and LEDs myself, and the other components follow the tutorial.

### Schematic

<img src="/images/ledStand/LEDStandMain.png" alt="Main Schematic">
<img src="/images/ledStand/LEDStandPowerSch.png" alt="Power Schematic">
<img src="/images/ledStand/LEDStandMCU.png" alt="MCU Schematic">
<img src="/images/ledStand/LEDStandLEDSch.png" alt="NeoPixel schematic">

#### What I learned
- Most datasheets include worked calculations and example schematics
- Next time I would document the calculations for important component values. The only values I added beyond the tutorial were the decoupling capacitors for the LEDs
- Hierarchical sheets keep a design easy to follow

### PCB layout

<img src="/images/ledStand/LEDStandPCB.png" alt="PCB">

#### What I learned
- Buck converters need careful layout and routing, and the datasheet usually shows the best arrangement
- How differential pairs work and how to route them
- Keeping crystal oscillators away from high-speed signals to limit EMI
- JTAG and SWD programming

### Components
- STM32 microcontroller 
- LEDs
- Logic shifter
- Buck converter
- Crystal oscillator
- USB-C connector

---

## Firmware

I followed a tutorial to learn how to drive the NeoPixel LEDs with PWM.

---

## Status

The schematic and layout are finished. I have not soldered or debugged the board yet.
