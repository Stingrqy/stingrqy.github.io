---
title: "Motor controller"
shortName: "Motor"
description: "The 24 V, 20 A peak motor controller inside our actuator at Kinetic Robotics"
image: "/images/motorController/rev3.webp"
card: "/images/board/motorController.webp"
photo:
  src: "/images/motorController/rev3.webp"
  alt: "Compact green circuit board with a USB-C port and one white connector"
  caption: "Revision 3, with USB-C and a single connector for the harness"
ownership: "The whole board, plus the firmware on top of ST's SDK"
status: "On the third revision, and shipping test units to our first customer"
skills: ["Power electronics", "PCB design (Altium)", "circuit simulation (LTspice)", "board bring-up", "embedded C"]
importance: 2
---

## Overview

This is the motor controller for the actuator we make at [Kinetic Robotics](https://kineticrobotic.com/), a quasi-direct-drive (QDD) that peaks at 20 N·m. I was responsible for the whole board, including the schematic, layout, bring-up, and firmware. ST's [motor control software development kit (SDK)](https://www.st.com/en/embedded-software/x-cube-mcsdk.html) runs the inner field-oriented control (FOC) loop. I wrote the CAN driver, the UART interface to a computer, and the position, velocity, and torque modes on top of it.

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

## Technical details

| Item | Value |
|---|---|
| Bus voltage | 24 V nominal |
| Phase current | 20 A peak |
| Controller | STSPIN32G4, an STM32G4 with a built-in gate driver |
| Current sensing | 10 mΩ low-side shunts, about ±22.5 A full scale |
| PWM frequency | 24 kHz |
| Encoder | AS5047P magnetic encoder, 14-bit |
| Communication | CAN and USB |
| Input protection | Soft start and reverse polarity |
| Board | 4 layers, designed for factory assembly |

## Design

We wanted a working board in two weeks, and I didn't know much about inverters or FOC at the time. We chose the [STSPIN32G4](https://www.st.com/en/motor-drivers/stspin32g4.html), which combines the microcontroller and gate driver in one chip and has an SDK that handles the inner FOC loop.

The first revision was essentially a dev board. We broke out as many pins as we could to make sure we could get it working, then made the board smaller to fit in the actuator.

We first chose parts for 48 V to match the speed of other actuators. However, the research labs we talked to all use 24 V and care more about torque than speed, so we run it at 24 V.

Each gate has a resistor with a diode across it, which turns the MOSFETs on slowly to limit ringing but still turns them off fast. I routed the shunt traces as a pair straight from the pads, since we're measuring very small voltages next to high currents. I paid attention to the return paths of the MOSFET gates, and placed components to keep the hot loops small.

CAN termination is on a switch, since only the actuators at the ends of the bus need it.

## Problems

The first revision sparked whenever we plugged in a battery, and we added a soft start on the second to fix that. It didn't work because I had connected the gate capacitor to ground, which turned the PMOS on immediately. On the third revision the capacitor goes from the gate to the input, which keeps the PMOS off at first and turns it on slowly.

On the second revision, we tried removing a shunt resistor too. The SDK didn't work with less current sensing, and we added it back.

Testing peak torque on the third revision burned out the soft start's PMOS, since its 160 mΩ resistance was too high for that current. We soldered copper wick across it to finish testing, and switched to a 30 mΩ part for the assembled boards.

The assembled boards kept booting into the bootloader instead of our code. The CAN receive pin is also BOOT0, and CAN idles high. I had to change an option byte to fix it. My schematic symbol didn't show that, and now I check every symbol against the datasheet.

## Results

We've run it under load at 24 V, up to the 20 A peak in short bursts. The new PMOS has held up through the same bursts that burned the old one. The actuator is designed for 7 N·m continuous, and we've measured around 6 so far.

The motor gets much hotter than the board, and the firmware stops the motor if either one overheats.

## Next steps

We have written test procedures for vibration, static load, shock, and thermal testing, along with failure tests like overvoltage, overcurrent, and fault recovery. Next, we'll run them and send a few actuators to student groups building humanoid robots to get feedback and data.

On the firmware side, I want to shorten the dead time and add watchdogs and brownout detection. On the board, I want to resize the surge protection for 24 V. We also plan to write our own FOC for the next product, since we're seeing the limits of ST's SDK.

## Code

The code isn't publicly available, but you can find the libraries and pinouts for this controller at [kineticrobotic.com](https://kineticrobotic.com/docs).
