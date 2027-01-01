---
title: "Tree stump mailbox"
shortName: "Mailbox"
description: "A mailbox for kids at the Morton Arboretum that rings a bell when they drop in a letter"
image: "/images/mailbox/finishedStump.webp"
photo:
  src: "/images/mailbox/finishedStump.webp"
  alt: "Finished tree stump mailbox with letter slots at different heights"
  caption: "Finished prototype"
ownership: "The whole mailbox, on a team of four"
status: "Finished in Fall 2025, and the Arboretum has the prototype now"
skills: ["Arduino programming", "circuit prototyping", "mechanical design"]
importance: 7
---

## Overview

The [Morton Arboretum](https://mortonarb.org/) in Lisle, IL is adding a Peter Rabbit area to its Children's Garden and wanted a station where kids can write letters to Peter Rabbit. For Northwestern's [Design Thinking and Communication](https://design.northwestern.edu/programs/take-design-course/design-thinking-communication/index.html) class, our team prototyped a storage console and this mailbox. I designed and built the mailbox, including the electronics, code, and tree stump. When a letter goes in, a bell rings.

<div class="gallery three">
<figure>
<a href="/images/mailbox/bellServo.jpg"><img src="/images/mailbox/bellServo.jpg" alt="Servo mounted above the bell"></a>
<figcaption>Servo and bell</figcaption>
</figure>
<figure>
<a href="/images/mailbox/sensorFrame.jpg"><img src="/images/mailbox/sensorFrame.jpg" alt="PVC frame with break-beam sensors on both sides"></a>
<figcaption>Sensor frame</figcaption>
</figure>
<figure>
<a href="/images/mailbox/funnel.jpg"><img src="/images/mailbox/funnel.jpg" alt="Laser-cut funnel panel above the sensors"></a>
<figcaption>Funnel above the sensors</figcaption>
</figure>
</div>

<figure>
<a href="/images/mailbox/circuit.jpg"><img src="/images/mailbox/circuit.jpg" alt="Arduino Uno wired to the sensors, next to a hand-drawn schematic"></a>
<figcaption>Wiring and schematic</figcaption>
</figure>

## Technical details

| Item | Value |
|---|---|
| Controller | Arduino Uno |
| Sensors | 3 break-beam pairs, with wiring and code for up to 4 |
| Sensor spacing | 5 inches at most |
| Letter gap | 9 inches |
| Funnel angle | 25° |
| Bell | Rung by one servo |
| Power | Two rechargeable 3.7 V batteries |

## Design

The biggest decision was how to reliably detect a falling letter. I first considered an ultrasonic sensor, or something purely mechanical, like a string that rings a bell when a letter hits it. I chose infrared break-beam sensors, which I had used in [FIRST Robotics (FRC)](https://www.firstinspires.org/programs/frc/), because they're small and accurate.

We wanted more than one opening. It's more fun for kids to choose from several slots at different heights, but then letters come in from many directions. Covering the whole inside of the trunk would have taken too many sensors. I designed a funnel with two angled panels that flattens the letters before they go through the gap. The gap is 9 inches wide, which is the longest an envelope can be plus some margin.

The sensors are at most 5 inches apart, and the short side of the smallest envelope is 5.75 inches, so a letter can't fall between two beams. We expected that kids might put dirt or other objects inside to ring the bell. Using only a few beams makes it less likely that something small sets it off.

When a beam breaks, the Arduino sweeps a servo that hits the bell. The code only looks for a beam going from unbroken to broken, so a stuck letter rings it once instead of repeatedly. The servo is held in place with zip ties and hot glue so it doesn't move when it hits. The bell is zip tied with nothing touching the metal part that rings, which keeps it loud.

The letters land in a basket that staff can take out through a door in the stump. The stump itself is cardboard and carved expanding foam.

## Problems

The slots have hinged flaps to help keep water out, and the hinges often fell off because the hot glue wasn't strong enough to hold them.

The expanding foam didn't look that similar to a real tree stump. We were following <a href="https://www.youtube.com/watch?v=Y5osyYTR_vs" target="_blank" rel="noopener noreferrer">this tutorial</a>, but my artistic talents weren't up to par, and the stump ended up looking a lot worse than the one in the video.

## Results

The Arboretum's staff really liked it and enjoyed putting letters through the stump. The Arboretum is far from campus, and we weren't able to have kids test it. After the class, they took it back to the Arboretum.

## Next steps

Before it goes outside, the flaps need to be tested so fingers can't get caught, and the whole thing needs to be tested for battery life and Chicago's harsh weather. We recommended painted concrete for the final version, since the Arboretum already uses it in the garden.

## Code

<details>
<summary>Arduino sketch</summary>

```cpp
#include <Servo.h>

// pin declarations
const uint8_t bbPins[4] = {4, 5, 6, 7};
const uint8_t servoPin = 3;

// variables
Servo myServo;
bool lastState[4] = {1, 1, 1, 1};
bool broken = false;
int pos = 0;

void setup() {
  Serial.begin(115200);
  for (int i = 0; i < 4; i++) pinMode(bbPins[i], INPUT_PULLUP);
  myServo.attach(servoPin);
}

void loop() {
  // check all beams
  for (int i = 0; i < 4; i++) {
    bool current = digitalRead(bbPins[i]);
    if (!current && lastState[i]) {
      broken = true;
    }
    lastState[i] = current;
  }

  // handle servo if a beam broke
  if (broken) {
    broken = false;
    Serial.println("Beam broken!");

    // sweep 0 → 90
    for (pos = 0; pos <= 90; pos++) {
      myServo.write(pos);
      delay(1); // let servo reach position
    }
    // sweep 90 → 0
    for (pos = 90; pos >= 0; pos--) {
      myServo.write(pos);
      delay(1);
    }
  }
}
```

</details>
