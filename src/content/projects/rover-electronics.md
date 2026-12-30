---
title: "Rover Electronics Stack"
description: "Five modular boards on CAN FD for a rover that deploys from a rocket after landing"
image: "/images/rover/boardStack.webp"
role: "Electrical Lead, NUSTARS Rocketry"
status: "Layouts finalized. Not flown yet"
tech: ["Altium Designer", "STM32", "CAN FD", "LoRa", "PCB Layout"]
importance: 3
---

## Overview

Our rocket's payload is a rover that deploys after landing. I split its electronics into five 4-layer boards that communicate over CAN FD.

I set the requirements for each board, reviewed the part choices and schematics, and finalized the layouts. Team members chose the parts and drew most of the schematics for every board except avionics.

<figure>
<a href="/images/rover/boardStack.webp"><img src="/images/rover/boardStack.webp" alt="CAD model of green circuit boards stacked between honeycomb rover wheels"></a>
<figcaption>The five boards in the rover CAD model</figcaption>
</figure>

<figure>
<a href="/images/rover/motorBoard.webp"><img src="/images/rover/motorBoard.webp" alt="3D render of a green motor driver board with a cutout on the left side"></a>
<figcaption>The motor board. Sophia Bian chose the parts and drew the schematic. I reviewed it and did the layout</figcaption>
</figure>

## Why five boards

- **Room for everyone:** we had a lot of new members, and splitting the design was easier than having 10 people work in the same PCB document. It also gave them more ownership of their boards.
- **Easier debugging:** a problem on one board is easier to find, and a failed part is less likely to take everything else down with it.
- **Fitting the space:** the payload has to fit a 4U CubeSat form factor, so the boards stack vertically.

## Boards

| Board | What it does |
|---|---|
| Power | 3 buck converters, load switches, and current monitoring for the other four boards |
| Avionics | Navigation sensors and logging, using the second [flight computer](/projects/flight-computer) |
| Motor | Drives two brushless motors, with current sensing and overcurrent protection |
| Telemetry | SX1262 LoRa radio with a matching network designed by our members |
| Camera | Camera, SD card logging, and ultrasonic object detection |
