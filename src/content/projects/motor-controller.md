---
title: "BLDC Motor Controller"
description: "24 V, 20 A peak motor controller for a robot actuator, now on its third revision"
image: "/images/motorController/rev3.webp"
role: "Co-founder, Kinetic Robotics"
status: "Third revision. Test units shipping to a first customer"
tech: ["Altium Designer", "STM32G4", "Embedded C", "CAN", "LTspice"]
importance: 2
---

## Overview

This board drives the brushless motor in Kinetic Robotics' quasi-direct-drive actuator, which peaks at 20 N·m. I designed the schematic and layout through three revisions. I also wrote the CAN driver, the UART command interface, and the position, velocity, and torque modes. ST's motor control SDK runs the inner field-oriented control (FOC) loop.

<figure class="compact">
<a href="/images/motorController/rev3.webp"><img src="/images/motorController/rev3.webp" alt="Compact green circuit board with a USB-C port and one white connector"></a>
<figcaption>Revision 3, with USB-C and a single connector for the harness</figcaption>
</figure>

<div class="gallery compact">
<figure>
<a href="/images/motorController/rev1.webp"><img src="/images/motorController/rev1.webp" alt="Large rectangular circuit board with three tall capacitors and a separate small encoder board"></a>
<figcaption>Revision 1, a development board with a separate encoder board</figcaption>
</figure>
<figure>
<a href="/images/motorController/rev2.webp"><img src="/images/motorController/rev2.webp" alt="Round black circuit board with white connectors"></a>
<figcaption>Revision 2, with a soft start added</figcaption>
</figure>
</div>

<div class="gallery compact">
<figure>
<a href="/images/motorController/inActuator.webp"><img src="/images/motorController/inActuator.webp" alt="CAD view of the board inside the actuator, with four capacitors, a power connector, and a switch"></a>
<figcaption>The board inside the actuator. The switch turns CAN termination on or off</figcaption>
</figure>
<figure>
<a href="/images/motorController/connectorPinout.webp"><img src="/images/motorController/connectorPinout.webp" alt="Pinout of a 20-pin connector with CAN, SWD, UART, encoder, SPI, and power pins"></a>
<figcaption>The 20-pin connector carries CAN, SWD, UART, encoder, and SPI signals</figcaption>
</figure>
</div>

## Specs

| Item | Value |
|---|---|
| Bus voltage | 24 V nominal |
| Phase current | 20 A peak |
| Controller | STSPIN32G4, an STM32G4 with a built-in gate driver |
| Power MOSFETs | 6 x TPH3R70APL, rated 100 V |
| Current sensing | 10 mΩ low-side shunts, about ±22.5 A full scale |
| PWM frequency | 24 kHz |
| Encoder | AS5047P magnetic encoder, 14-bit |
| Communication | CAN with switchable termination, and USB |
| Board | 4 layers, designed for factory assembly |

## Design choices

- **One chip for control and gate drive:** the STSPIN32G4 kept the part count low, and ST's SDK supports it directly. That mattered because we wanted a working board in two weeks.
- **Slow turn-on, fast turn-off:** each gate has a resistor with a diode across it. This limits ringing and noise while still switching the MOSFET off quickly.
- **Routing:** I set the trace width and spacing for the CAN and USB differential pairs, and kept high-current paths over a continuous ground plane.

## What went wrong

**Revision 1 sparked when a battery was plugged in.** I added a P-channel MOSFET on the input for a soft start, which also protects against reversed power. I simulated the circuit in LTspice first.

**That MOSFET burned up on revision 2.** It worked in every other test but failed at peak torque, because its 160 mΩ resistance was too high for the current. We soldered copper wick across it to finish testing. Revision 3 uses a 30 mΩ part. I learned to size input parts for the worst case instead of normal operation.

**The board kept starting in the wrong mode.** It loaded ST's bootloader instead of our firmware. The CAN receive pin is also the chip's BOOT0 pin, and CAN idles high. The schematic symbol I had imported didn't show that. Changing one option byte fixed it, and I now check imported symbols against the datasheet.

## Next steps

- Hold peak torque for longer. So far it has only run in short bursts
- Environmental testing
- Measure the real switching edges and shorten the dead time
- Raise the voltage margin between the input protection and the bus capacitors
