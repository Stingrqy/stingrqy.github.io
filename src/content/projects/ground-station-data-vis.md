---
title: "Rocket telemetry visualization"
description: "A Python dashboard that plots and logs our rocket's data live"
image: "/images/datavis/dashboardFinal.png"
card: "/images/datavis/dashboardGraphs.webp"
photo:
  src: "/images/datavis/dashboardFinal.png"
  alt: "Dashboard with altitude, orientation, and velocity plots, five sensor indicators, and a panel of live values"
  caption: "The current 16-metric dashboard, shown with test data"
role: "Dashboard software, NUSTARS Rocketry"
status: "It works, and I'm still adding to it"
tech: ["Python", "Matplotlib", "Embedded C", "UART"]
importance: 6
---

## Overview

This is the Python dashboard our team uses to watch the rocket's data live. It decodes 16 flight metrics from each frame, plots them, shows which sensors are connected, and logs everything to CSV. The data comes from the [LoRa telemetry link](/projects/ground-station-radio). The flight playing on the home page is made-up sample data.

<ol class="chain">
<li><strong>Sensors</strong><span>On the payload</span></li>
<li><strong>Teensy</strong><span>Reads the sensors</span></li>
<li><strong>Raspberry Pi&nbsp;5</strong><span>Sends over LoRa</span></li>
<li><strong>STM32</strong><span>Receives and forwards</span></li>
<li><strong>Dashboard</strong><span>Decodes, plots, logs</span></li>
</ol>

## Specs

| Item | Value |
|---|---|
| Flight metrics | 16 per frame |
| Frame size | 59 bytes, little-endian |
| Input | UART from the STM32 ground station |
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

## How it works

1. Pick the serial port from a menu, then send a start or test command to the payload.
2. Read each 59-byte frame and check its size before decoding it.
3. Update the plots and the number panel: altitude, velocity, orientation, GPS, battery, and signal strength.
4. Show the flight state as text: Launchpad, Boost, Apogee, Running Controls, or Landed.
5. Turn five sensor indicators green or red from one status byte: two altimeters, the current sensor, the VN200, and the camera.

## Testing

Before the radio link was ready, I programmed the ground station STM32 to send made-up frames over UART at 115200 baud. That let me check the byte order, frame length, plots, battery warning, and logging without waiting on the radio.

## What I learned

The dashboard changed a lot between the first version and the current one.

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

- **Data format:** the first version packed 12 values as 16-bit integers, which lost the decimals. Moving to floats and doubles kept the precision, which matters most for GPS coordinates.
- **Layout:** the first version listed its numbers in one column. The current one has more to show, so related values sit together in rows, and orientation is labeled yaw, pitch, and roll instead of X, Y, and Z.
- **System health:** the first version only showed flight data, battery, and a frame counter. The current one adds signal strength, time since startup, and an indicator for each sensor, so a missing sensor is visible right away.

## Next steps

- Add packet headers so the reader can resynchronize
- Read the serial port asynchronously
- Speed up drawing with blitting
- Add a live GPS map and a replay mode

## Code

These are the main parts. The full program is still being updated.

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

<details>
<summary>STM32 test data (first version)</summary>

```c
int main(void)
{

  /* USER CODE BEGIN 1 */

  /* USER CODE END 1 */

  /* MCU Configuration--------------------------------------------------------*/

  /* Reset of all peripherals, Initializes the Flash interface and the Systick. */
  HAL_Init();

  /* USER CODE BEGIN Init */
  uint8_t i = 0;
  // Altitude, orientation XYZ, longlatitude, velocity XYZ, state, battery, frame counter
  int16_t dummy_frames[5][numBytes] = {
      {1000,  360, 130, -100,  7500, 14000,   0,  0,   0,  0, 100, 0},
      {2000,  125, 135,  140,  7501, 14001,   5, -10, 10,  1, 90, 1},
      {4000,  130, 10,  160,  7600, 14200,  10, 200, 30,  1, 40, 2},
      {8000,  140, 100,  180,  7700, 14300,  15, 400, 50,  2, 20, 3},
      {12000, 135, 140,  170,  7800, 14400,   8, -100, 25,  2, 10, 4}
  };
  /* USER CODE END Init */

  /* Configure the system clock */
  SystemClock_Config();

  /* USER CODE BEGIN SysInit */

  /* USER CODE END SysInit */

  /* Initialize all configured peripherals */
  MX_GPIO_Init();
  MX_USART2_UART_Init();
  /* USER CODE BEGIN 2 */

  /* USER CODE END 2 */

  /* Infinite loop */
  /* USER CODE BEGIN WHILE */
  while (1)
  {
	  // Transmit 13 bytes with a 100ms timeout

	  HAL_UART_Transmit(&huart2,
	                    (uint8_t*)dummy_frames[i],
	                    numBytes * sizeof(int16_t),
	                    100);
	  HAL_Delay(100);

	  i++;
	  if (i == 5){
		  i = 0;
	  }


    /* USER CODE END WHILE */

    /* USER CODE BEGIN 3 */
  }
  /* USER CODE END 3 */
}
```

</details>
