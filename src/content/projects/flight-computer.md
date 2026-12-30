---
title: "STM32H7 Flight Computer"
description: "Avionics board for a student rocket, flown in November 2026 while logging sensor data at 100 Hz"
image: "/images/flightComputer/firstBoard.webp"
photo:
  src: "/images/flightComputer/firstBoard.webp"
  alt: "Green square circuit board with a large STM32 chip, GNSS module, patch antenna, and microSD socket"
  caption: "The first board. The empty BMI and 581 spots are the sensors that were out of stock"
role: "Electrical Lead and board owner, NUSTARS Rocketry"
status: "First board flown November 2026. Second board ordered"
tech: ["Altium Designer", "STM32H7", "Embedded C", "SPI", "UART", "CAN FD"]
importance: 1
---

## Overview

This board reads the rocket's sensors, logs them, and runs the navigation software that will eventually control the fins. I owned the board from schematic and layout through bring-up and sensor firmware. Our guidance, navigation, and control (GNC) team owns the navigation and control code that runs on it.

I finished the design in 2 weeks and bring-up in 1 week, and it flew in November 2026.

<div class="gallery drawings">
<figure>
<a href="/images/flightComputer/devBoardTest.webp"><img src="/images/flightComputer/devBoardTest.webp" alt="Development board wired to sensor breakouts and a GNSS antenna"></a>
<figcaption>Testing the parts and firmware on a development board before ordering the PCB</figcaption>
</figure>
<figure>
<a href="/images/flightComputer/secondBoard.webp"><img src="/images/flightComputer/secondBoard.webp" alt="3D render of a longer green circuit board with blue terminal blocks"></a>
<figcaption>The second board, ordered December 2026</figcaption>
</figure>
</div>

<figure>
<a href="/images/flightComputer/sensorSchematic.webp"><img src="/images/flightComputer/sensorSchematic.webp" alt="Schematic with a magnetometer, two motion sensors, and two barometers"></a>
<figcaption>Sensor schematic from the second board</figcaption>
</figure>

<figure>
<a href="/images/flightComputer/powerSchematic.webp"><img src="/images/flightComputer/powerSchematic.webp" alt="Schematic with a USB-C input, buck converter, battery connector, and microcontroller power pins"></a>
<figcaption>Power schematic from the second board, with the USB-C input, 3.3 V buck converter, and microcontroller supply</figcaption>
</figure>

## Specs

The board is designed around two motion sensors and two barometers. The BMI088 and BMP581 were out of stock, so the first board flew with one of each: the LSM6DSO32X and the BMP585. The second board is meant to carry all four.

| Item | Choice |
|---|---|
| Microcontroller | **STM32H7, dual core**<br>Leaves room for a heavier navigation filter |
| Motion sensors | **BMI088 and LSM6DSO32X**<br>Two vendors, so one flaw can't take out both |
| Barometers | **BMP581 and BMP585**<br>Placed apart on the board |
| GNSS | **u-blox MAX-M10S over UART**<br>Mainly for recovery after burnout |
| Magnetometer | **MMC5983MA, second board only**<br>Low noise, placed away from servo currents |
| Storage | **microSD in a latching socket**<br>Easy to read and debug on a first flight |
| Power | **TPS62132 buck converter to 3.3 V**<br>Runs from USB or the servo battery |
| Communication | **CAN FD, with parts reused from my [motor controller](/projects/motor-controller)**<br>Already tested and working |

## Flight results

- The board logged sensor data at 100 Hz on its November 2026 flight.
- It flew with one motion sensor and one barometer, so the redundant pair has not flown yet.
- All the code ran on one core with a simple complementary filter. Splitting work across both cores, a Kalman filter, and active fin control are planned.

## What went wrong

**The microcontroller stopped connecting after I flashed it.** The firmware's power supply setting didn't match how the board was wired. Regenerating the project code also kept resetting it. I had tied BOOT0 straight to ground, so there was no easy way to recover the chip. I had to lift the pin and pull it high to reconnect.

Doing that repeatedly broke the pin, so I replaced the microcontroller before launch. The second board has BOOT and reset buttons.

## Second board

We decided on the additions as a team, and I put Christian Bunge in charge of them while I reviewed the work. Christian did a great job adding:

- A magnetometer
- MOSFETs to drive the status LED and buzzer
- A DIP switch for changing settings without reflashing

The second board is also the avionics board in our [rover's five-board stack](/projects/rover-electronics).

## Next steps

- Bring up the second board with both motion sensors and both barometers
- Put each sensor pair on separate SPI buses, so one bus failure can't take out all four
- Run navigation on one core, and logging and communication on the other
