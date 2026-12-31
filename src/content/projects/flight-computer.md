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

This is the flight computer for our rocketry team's competition rocket. We call the first version Ned, for north east down. It reads the sensors, runs our navigation code, and logs everything to an SD card. I own the board, from schematic and layout to bring-up and sensor firmware, and our guidance, navigation, and control (GNC) team owns the navigation and control code.

The end goal is something as capable as a TeleMega, but modular enough to take hats and other add-ons for future projects.

Ned had six requirements:

1. Run autocoded Simulink navigation with an extended Kalman filter, and control active aero at 100 Hz
2. Have an IMU, magnetometer, barometer, GNSS, and some way to log data
3. Be the main "brains" of our [rover](/projects/rover-electronics) and its other four boards
4. Survive up to 16 g, based on OpenRocket
5. Survive up to 80 °C, since competition is in Midland, Texas in the summer
6. Have no single point of failure that takes down the whole system, which we learned from last year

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

| Item | Part |
|---|---|
| Microcontroller | STM32H7, dual core |
| IMUs | BMI088, LSM6DSO32X |
| Barometers | BMP581, BMP585 |
| GNSS | u-blox MAX-M10S |
| Magnetometer | MMC5983MA, second board only |
| Storage | microSD |
| Power | TPS62132 buck to 3.3 V, from USB or the servo battery |
| Communication | CAN FD |

The BMI088 and BMP581 were out of stock, so the first board flew with just the LSM6DSO32X and BMP585.

## Design

We wanted some redundancy, so we went with two IMUs and two barometers. This way we could fall back on a more robust but less accurate sensor if one failed, or catch one that starts giving false readings. We thought about three so they could vote, but every sensor is another part to debug, and I wanted a board ready before school started.

All the GNSS modules we found were only rated for 4 g, so we went with the one on the TeleMega, since it's proven to work on rockets.

I kept the high current and power sections away from the sensors. I also broke out SPI, I2C, and servo PWM, in case part of the board was buggy and we had to quickly solder on a substitute.

## Problems

The STM32H7's power config would reset every time I regenerated the project, and I had tied BOOT0 straight to ground. If I forgot to manually change the 3 places it regenerated, I would brick the board, and had to desolder the pin and tie it high to reflash with a correct config. Eventually the pin broke, and I replaced the microcontroller the day before launch.

I also wasn't clear with our GNC lead on what sensors we needed. They thought an IMU always meant 9-axis and I was thinking 6-axis, so the first board didn't have a magnetometer.

## Results

Ned flew in November 2026 and logged data from the IMU, barometer, GNSS, and thermocouples at 100 Hz, plus the navigation outputs. Navigation ran a complementary filter. The Kalman filter, active aero, and redundant sensors haven't flown yet.

Top acceleration was around 15 to 16 g. We had the IMU set to ±16 g, so that was really close to the cap, and we might go to ±32 g in the future.

GNSS dropped out and didn't regain lock until much later. We emailed the person who made the TeleMega, and they said they just set theirs to high dynamic mode, so we're doing the same and flying another test.

## Next steps

We ordered the second version in December 2026. It adds a magnetometer, a BOOT button, DIP switches so we can change settings without reflashing, an onboard LED and buzzer for debugging, and screw terminals for the servos. The pull pin switch is now on the buck's enable pin instead of between the battery and the board, so a lot less current runs through the switch.

Christian Bunge did the magnetometer, DIP switches, LED, and buzzer, and did a great job. I reviewed the work.

In the future, I want to put the IMUs and barometers on separate SPI buses, since they all share one right now.

## Code

The firmware is on [GitHub](https://github.com/NUSTARS/2027AvionicsBoard).
