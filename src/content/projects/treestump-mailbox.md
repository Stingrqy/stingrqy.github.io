---
title: "Tree Stump Mailbox"
description: "Mailbox for the Morton Arboretum's Peter Rabbit Garden that rings a bell when a child drops in a letter"
image: "/images/mailbox/finishedStump.jpg"
tech: ["Arduino", "C++", "Break-Beam Sensors", "Servo", "Prototyping"]
---

## Overview

The Morton Arboretum in Lisle, IL is adding a Peter Rabbit area to its Children's Garden and wanted a station where kids can write letters to Peter Rabbit. For Northwestern's Design Thinking and Communication (DTC) class, I worked on a team of four to prototype that station in Fall 2025.

Our design had two parts: a storage console that slides into the writing table, and this mailbox, which we called the Hop n' Hear. I designed and built the mailbox, including the electronics, code, and tree stump. When a letter goes in, a bell rings. The Arboretum told us that instant feedback is a key part of engaging younger kids.

<img src="/images/mailbox/finishedStump.jpg" alt="Finished tree stump mailbox prototype with letter slots at different heights">

---

## How it works

1. A child drops a letter into one of several slots, placed at different heights so kids of different sizes can reach.
2. Two angled panels funnel the letter through a 9-inch gap.
3. The letter breaks a sensor beam as it falls.
4. An Arduino Uno detects the broken beam and sweeps a servo, which rings the bell.
5. The letter lands in a basket that staff can take out through a door in the stump.

---

## Electronics

<img src="/images/mailbox/circuit.jpg" alt="Arduino Uno wired to the sensors, next to a hand-drawn schematic">

- Arduino Uno
- Three break-beam sensors in the prototype, with wiring and code for up to four
- One servo and a bell
- Two rechargeable 3.7 V batteries

I chose sensors and a servo over a purely mechanical bell because the parts are inexpensive, the Arboretum's staff can repair simple circuits, and other feedback, such as a speaker or lights, can be added later.

### Sensor placement

<img src="/images/mailbox/sensorFrame.jpg" alt="PVC frame with break-beam sensors mounted on both sides">

The sensors sit on a PVC frame, facing each other across the gap. The smallest envelopes are 5.75 inches wide, so the sensors are at most 5 inches apart to keep a letter from falling between two beams.

---

## Mechanical design

<img src="/images/mailbox/funnel.jpg" alt="Laser-cut funnel panel mounted just above the sensors">

- **Funnel:** laser-cut panels set at a 25° angle, ending just above the sensors
- **Slots:** hinged flaps and a small overhang to help keep weather out
- **Bell:** zip-tied to the base, with the servo mounted above it on the frame
- **Stump:** a cardboard wall covered in expanding foam, then carved and painted to look like bark

<img src="/images/mailbox/bellServo.jpg" alt="Servo mounted above the bell">

The foam and cardboard are only for the prototype. We recommended painted concrete for the final version, since the Arboretum has used it for other structures in the garden.

---

## Future improvements

- Test the slot flaps to make sure fingers can't get caught
- Test for moisture and water leaks before outdoor use
- Measure battery life in different weather, and consider solar power
- Add more feedback, such as a flag, lights, or a thank-you message

---

## Code

The code checks each beam for a change from unbroken to broken, so a letter that gets stuck in a beam rings the bell once instead of continuously.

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
