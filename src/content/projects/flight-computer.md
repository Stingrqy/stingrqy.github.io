---
title: "Flight computer"
shortName: "Flight"
description: "The STM32H7 flight computer I designed for our rocketry team's competition rocket"
image: "/images/flightComputer/firstBoard.webp"
card: "/images/board/flightComputer.webp"
photo:
  src: "/images/flightComputer/firstBoard.webp"
  alt: "Green square circuit board with a large STM32 chip, GNSS module, patch antenna, and microSD socket"
  caption: "The first board. The empty BMI and 581 spots are the sensors that were out of stock"
ownership: "The whole board: part selection, schematic, layout, bring-up, and sensor firmware"
status: "Flew in November 2026, and the second board is ordered"
skills: ["PCB design (Altium)", "board bring-up", "sensor drivers in C", "debugging hardware"]
importance: 1
---

## Overview

This is the flight computer for our [rocketry team's](https://nustars.org/) competition rocket. We call the first version Ned, for north east down. It reads the sensors, runs our navigation code, and logs to an SD card. I own the board, from schematic and layout to bring-up and sensor firmware, and our guidance, navigation, and control (GNC) team owns the navigation and control code.

The end goal is a flight computer as capable as a [TeleMega](https://altusmetrum.org/TeleMega/), but modular enough to support hats and other add-ons for future projects.

Ned had six requirements:

1. Run autocoded Simulink navigation with an extended Kalman filter, and control active aero at 100 Hz
2. Have an IMU, magnetometer, barometer, GNSS, and some way to log data
3. Act as the main controller for our [rover](/projects/rover-electronics) and its other four boards
4. Survive up to 16 g, based on our OpenRocket simulation of the rocket
5. Survive up to 80 °C, since [competition](https://www.esrarocket.org/) is in Midland, Texas in the summer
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

## Technical details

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

The BMI088 and BMP581 were out of stock when we built the first board. It flew with only the LSM6DSO32X and BMP585.

## Design

We chose two IMUs and two barometers for redundancy. If one fails, we can fall back on a more robust but less accurate sensor, and having two helps us catch one that starts giving false readings. We considered using three so they could vote, but every sensor is another part to debug, and I wanted a board ready before school started.

All the GNSS modules we found were only rated for 4 g. We chose the one used on the TeleMega because it's proven to work on rockets.

I kept the high current and power sections away from the sensors. I broke out SPI, I2C, and servo PWM, in case part of the board didn't work and we had to quickly solder on a substitute.

## Problems

The STM32H7's power configuration reset every time I regenerated the project, and I had tied BOOT0 directly to ground. If I forgot to manually correct the three places it changed, the board would brick, and I had to desolder the pin and tie it high to reflash it with the correct configuration. Eventually the pin broke, and I replaced the microcontroller the day before launch.

I also wasn't clear with our GNC lead about which sensors we needed. They assumed an IMU meant 9-axis, while I had 6-axis in mind, and the first board ended up without a magnetometer.

## Results

Ned flew in November 2026 and logged data from the IMU, barometer, GNSS, and thermocouples at 100 Hz, plus the navigation outputs. Navigation ran a complementary filter. The Kalman filter, active aero, and redundant sensors haven't flown yet.

Top acceleration was around 15 to 16 g. That's very close to the ±16 g range the IMU was set to, and we're going to switch to ±32 g.

GNSS dropped out and didn't regain lock until much later. We emailed the person who made the TeleMega, and they said the only special thing they did was set theirs to high dynamic mode. We're doing the same and flying another test.

## Next steps

We ordered the second version in December 2026. It adds a magnetometer, a BOOT button, DIP switches so we can change settings without reflashing, an onboard LED and buzzer for debugging, and screw terminals for the servos. The pull pin switch is now on the buck's enable pin, so much less current runs through it.

Christian Bunge added the magnetometer, DIP switches, LED, and buzzer, and did a great job. I reviewed the work.

In the future, I want to put the IMUs and barometers on separate SPI buses, since they all share one right now.

## Code

The firmware is on [GitHub](https://github.com/NUSTARS/2027AvionicsBoard).
