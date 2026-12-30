---
title: "Tree Stump Mailbox"
description: "Mailbox for the Morton Arboretum's Peter Rabbit Garden that rings a bell when a child drops in a letter"
image: "/images/mailbox/finishedStump.jpg"
role: "Designed and built the mailbox, on a team of four"
status: "Prototype finished, Fall 2025"
tech: ["Arduino", "C++", "Break-Beam Sensors", "Servo", "Prototyping"]
---

## Overview

The Morton Arboretum in Lisle, IL is adding a Peter Rabbit area to its Children's Garden and wanted a station where kids can write letters to Peter Rabbit. For Northwestern's Design Thinking and Communication class, our team prototyped a storage console and this mailbox. I designed and built the mailbox, including the electronics, code, and tree stump. When a letter goes in, a bell rings.

<figure>
<a href="/images/mailbox/finishedStump.jpg"><img src="/images/mailbox/finishedStump.jpg" alt="Finished tree stump mailbox with letter slots at different heights"></a>
<figcaption>Finished prototype</figcaption>
</figure>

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

## Specs

| Item | Value |
|---|---|
| Controller | Arduino Uno |
| Sensors | 3 break-beam pairs, with wiring and code for up to 4 |
| Sensor spacing | 5 inches at most |
| Letter gap | 9 inches |
| Funnel angle | 25° |
| Bell | Rung by one servo |
| Power | Two rechargeable 3.7 V batteries |

## How it works

1. A child drops a letter into one of several slots, placed at different heights so kids of different sizes can reach.
2. Two angled panels funnel the letter through the gap.
3. The letter breaks a sensor beam, and the Arduino sweeps the servo to ring the bell.
4. The letter lands in a basket that staff can take out through a door in the stump.

## Design choices

- **Sensors instead of a mechanical bell:** the parts are inexpensive, the Arboretum's staff can repair simple circuits, and a speaker or lights can be added later.
- **Sensor spacing:** the smallest envelopes are 5.75 inches wide, so a letter can't fall between two beams.
- **Stuck letters:** the code looks for a beam changing from unbroken to broken, so a stuck letter rings the bell once instead of continuously.
- **Weather:** hinged flaps and a small overhang help keep water out of the slots.
- **Materials:** the prototype is cardboard and carved expanding foam. We recommended painted concrete for the final version, since the Arboretum already uses it in the garden.

## Next steps

- Test the slot flaps to make sure fingers can't get caught
- Test for moisture and water leaks before outdoor use
- Measure battery life in different weather, and consider solar power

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
