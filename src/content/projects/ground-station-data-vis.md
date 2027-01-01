---
title: "Rocket telemetry visualization"
shortName: "Telemetry"
description: "A Python dashboard that plots and logs our rocket's data live"
image: "/images/datavis/dashboardFinal.png"
card: "/images/datavis/dashboardGraphs.webp"
photo:
  src: "/images/datavis/dashboardFinal.png"
  alt: "Dashboard with altitude, orientation, and velocity plots, five sensor indicators, and a panel of live values"
  caption: "The current 16-metric dashboard, shown with test data"
ownership: "The whole dashboard"
status: "Working, and we're building an overhauled version for this year's payload, the <a href='/projects/rover-electronics' target='_blank'>rover</a>"
skills: ["Python", "live data visualization (Matplotlib)", "serial communication"]
importance: 6
---

## Overview

This is the Python dashboard our team uses to watch the rocket's data live. It plots the flight, shows which sensors are connected, and logs everything to a CSV. The data comes from the [LoRa telemetry link](/projects/ground-station-radio), which I also made.

The flight animation on the [home page](/) uses made-up sample data.

<ol class="chain">
<li><strong>Sensors</strong><span>On the payload</span></li>
<li><strong>Teensy</strong><span>Reads the sensors</span></li>
<li><strong>Raspberry Pi&nbsp;5</strong><span>Sends over LoRa</span></li>
<li><strong>STM32</strong><span>Receives and forwards</span></li>
<li><strong>Dashboard</strong><span>Decodes, plots, logs</span></li>
</ol>

## Technical details

| Item | Value |
|---|---|
| Flight metrics | 16 per frame |
| Frame size | 59 bytes, little-endian |
| Input | UART from the STM32 ground station, 115200 baud |
| Live plots | Altitude, 3-axis orientation, 3-axis velocity |
| Plot window | Last 50 samples, rescaled automatically |
| Logging | Timestamped CSV |

<details>
<summary>Full frame layout</summary>

| Index | Parameter | Type |
|--------|------------|------------|
| 0 | Altitude | float |
| 1–3 | Orientation (Yaw, Pitch, Roll) | float |
| 4–5 | Longitude, Latitude | double |
| 6–8 | Velocity (X, Y, Z) | float |
| 9 | Battery Voltage | float |
| 10 | Time Since Startup | float |
| 11 | Flight State | uint16 |
| 12 | Frame Counter | uint16 |
| 13 | Sensor Status Byte | uint8 |
| 14 | RSSI (raw) | uint8 |
| 15 | SNR (raw) | uint8 |

</details>

## Design

The first version had three live plots for altitude, orientation, and velocity. Next to them was one column of numbers with orientation, longitude and latitude, the flight state, battery voltage, and a frame counter. The battery number turned red when it got low.

<div class="gallery drawings">
<figure>
<a href="/images/datavis/dashboardGreen.webp"><img src="/images/datavis/dashboardGreen.webp" alt="First dashboard with three plots and a single column of values, battery reading in green"></a>
<figcaption>First version on test data, with a normal battery reading</figcaption>
</figure>
<figure>
<a href="/images/datavis/dashboardRed.webp"><img src="/images/datavis/dashboardRed.webp" alt="First dashboard with a low battery reading in red"></a>
<figcaption>First version on test data, with a low battery warning</figcaption>
</figure>
</div>

We tested it with made-up data sent from the payload's Raspberry Pi to the ground station's STM32 over [LoRa](/projects/ground-station-radio), which tested both the link and the dashboard.

It worked well, but we wanted it to show more information. For our second rendition, we added sensor status, with five lights for the two altimeters, the current sensor, the VN200, and the camera. They're green when something is connected and red when it isn't.

<figure>
<a href="/images/datavis/dashboardFinal.png"><img src="/images/datavis/dashboardFinal.png" alt="Current dashboard, with the same three plots, five green sensor lights, and a wider panel of numbers"></a>
<figcaption>The current version, with all 16 metrics on test data</figcaption>
</figure>

Our payload was designed for roll control and we wanted to focus on that as well, which is why yaw, pitch, and roll have their own numbers at the top. We also added the change in longitude and latitude, signal strength, and time since startup, and kept velocity because it's useful to see during a flight.

The first version sent everything as 16-bit integers, which drops the decimals. We switched to floats and doubles to keep them, mainly for GPS.

## Results

Whenever we had a link, the graphs updated at around 2 Hz and we could see the whole packet.

The Matplotlib window needed a link to open at all, though, and when we lost the link, it froze and we had to force quit it. It should be able to open without an STM32 sending it data, which would help with debugging, and it should explicitly show when there's no link.

## Next steps

This version is finished, and we're building on it for [this year's payload](/projects/rover-electronics). Besides fixing the freezing, I want to add a small 3D model of the rocket that rotates with the real one, then switches to the payload when it deploys. I also want to add a map that shows its route from the GPS data, and improve the aesthetics a lot.

## Code

These are the main parts of the program.

<details>
<summary>Reading a frame</summary>

```python
numVars = 16
frameSize = 59

def parse_message(msg):
    if len(msg) != frameSize:
        print(msg)
        return None
    return struct.unpack('<ffffddfffffHHBBB', msg)  # same packing as in sample tx
```

</details>

<details>
<summary>Sensor status</summary>

```python
statuses = [
    (raw_sensor_byte >> 7) & 1,  # Altimeter 1
    (raw_sensor_byte >> 6) & 1,  # Current Sensor
    (raw_sensor_byte >> 5) & 1,  # VN200
    (raw_sensor_byte >> 4) & 1,  # Camera
    (raw_sensor_byte >> 3) & 1   # Altimeter 2
]

for i, status in enumerate(statuses):
    if status == 1:
        sensor_dots[i].set_markerfacecolor('lime')
        sensor_texts[i].set_text(f"{sensor_names[i]}: Detected")
        sensor_texts[i].set_color('green')
    else:
        sensor_dots[i].set_markerfacecolor('darkred')
        sensor_texts[i].set_text(f"{sensor_names[i]}: Disconnected")
        sensor_texts[i].set_color('darkred')
```

</details>

<details>
<summary>Live plot</summary>

```python
alt_data.append(ch_values[altitudePlot])
if len(alt_data) > 50:
    alt_data.pop(0)

alt_line.set_data(range(len(alt_data)), alt_data)
ax_alt.set_xlim(0, 50)

# Auto-scale Y-axis with 10% padding
if alt_data:
    y_min = min(alt_data)
    y_max = max(alt_data)
    padding = 0.1 * (y_max - y_min) if (y_max - y_min) != 0 else 1
    ax_alt.set_ylim(y_min - padding, y_max + padding)
```

</details>
