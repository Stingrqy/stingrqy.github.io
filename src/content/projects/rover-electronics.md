---
title: "Rover electronics"
shortName: "Rover"
description: "Five boards that run the rover in this year's rocket payload"
image: "/images/rover/boardStack.webp"
card: "/images/board/rover.webp"
photo:
  src: "/images/rover/boardStack.webp"
  alt: "CAD model of green circuit boards stacked between honeycomb rover wheels"
  caption: "The five boards in the rover CAD model"
ownership: "Splitting up the boards, their requirements, design reviews, and final layouts"
status: "In progress. The layouts are done"
skills: ["System design", "PCB layout (Altium)", "design review", "leading a team"]
importance: 5
---

## Overview

This is our [rocketry team's](https://nustars.org/) payload for this year, and it's still in progress. It's a rover that deploys after the rocket lands, and its electronics are five 4-layer boards that communicate over CAN FD.

I split it into the five boards, set the requirements for each one, reviewed the parts and schematics, and finalized the layouts. Team members chose the parts and drew most of the schematics for every board except avionics.

<figure>
<a href="/images/rover/motorBoard.webp"><img src="/images/rover/motorBoard.webp" alt="3D render of a green motor driver board with a cutout on the left side"></a>
<figcaption>The motor board. Sophia Bian chose the parts and drew the schematic. I reviewed it and did the layout</figcaption>
</figure>

## Technical details

| Board | What's on it |
|---|---|
| Avionics | The second [flight computer](/projects/flight-computer) |
| Power | 3 buck converters, load switches, current monitoring for the other four boards |
| Motor | 2 brushless motor drivers with current sensing and overcurrent protection |
| Telemetry | SX1262 LoRa radio, building on last year's [LoRa link](/projects/ground-station-radio) |
| Camera | Arducam, SD card, ultrasonic sensor |

## Design

We chose five boards because we had many new members. It was the easiest way to split up the work without having 10 people in the same PCB document, and everyone has more ownership of their board.

Separate boards help with debugging, since one part failing doesn't take down the rest. We can also stack them vertically to fit in a 4U CubeSat form factor.

## Next steps

The layouts are done, but the rover hasn't flown yet. I'll add pictures and test results here as we get them.
