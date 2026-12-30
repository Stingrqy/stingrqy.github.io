---
title: "Rocket Telemetry Visualization"
description: "Python-based ground station for live visualization and logging of rocket flight telemetry"
image: "/images/datavis/BatteryGreenDataVis.png"
tech: ["Python", "STM32", "UART", "Matplotlib", "Embedded C"]
featured: true
importance: 3
---

## Overview

This project implements the ground-side visualization and telemetry parsing system for a distributed rocket payload architecture.

It receives structured binary telemetry frames from an STM32-based ground radio interface and renders:

- Live scrolling flight plots  
- Large-format numeric dashboards  
- Flight state interpretation  
- Battery health monitoring  
- Optional CSV logging for post-flight analysis  

The wireless transmission system itself is documented separately in the <a href="/projects/ground-station-radio" target="_blank" rel="noopener noreferrer">ground station radio</a> project page.

---

## System architecture

This project represents the final stage of a multi-layer telemetry pipeline:

Sensors → Teensy → Raspberry Pi 5 → LoRa → STM32 → Python Dashboard

The Python application:

- Lets you pick the serial port from a drop-down menu  
- Sends a start or test command to the payload and waits for the handshake  
- Reads fixed-length binary frames via UART  
- Validates frame size before parsing  
- Decodes telemetry using `struct.unpack('<ffffddfffffHHBBB', msg)`  
- Updates plots in real time  
- Displays flight state as readable text  
- Logs data to timestamped CSV files  

---

## Telemetry frame structure

Each frame is 59 bytes, little-endian, and holds 16 values. The payload sends the first 57 bytes over LoRa, and the ground station STM32 adds the last two (RSSI and SNR) before forwarding the frame over UART.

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

The first version used 12 signed 16-bit integers (24 bytes). Moving to floats and doubles kept the decimal precision, especially for GPS coordinates.

---

## Visualization features

### Real-time plots

- Altitude
- Orientation (3-axis)
- Velocity (3-axis)

Each plot:
- Maintains a rolling 50-sample buffer  
- Automatically rescales with padding  
- Updates in interactive Matplotlib mode  

---

### Numeric dashboard

A side panel displays:

- Altitude and Y-axis velocity  
- Yaw, pitch, and roll  
- GPS coordinates, and the change from the first point received  
- Flight state (mapped to readable text)  
- Battery voltage, frame counter, and time since startup  
- RSSI and SNR of the radio link  

---

### Hardware status

One byte in each frame reports which sensors the payload detects, with one bit per device. The dashboard unpacks it into five indicators that turn green when a device is detected:

- Altimeter 1
- Current sensor
- VN200
- Camera
- Altimeter 2

---

### Flight state mapping

Numeric state values are converted to readable labels:

- Launchpad
- Boost
- Apogee
- Running Controls
- Landed

Invalid states are displayed as `Unknown (value)`.

---

## Hardware-in-the-loop testing with STM32

Before integrating with the full LoRa telemetry chain, I tested the first 12-value version of the dashboard. I implemented a controlled hardware test environment using the ground station STM32.

Instead of waiting on live radio packets, the STM32 firmware generated and transmitted structured dummy telemetry frames directly over UART to the Python visualization system.

This allowed me to validate:

- Binary frame formatting
- Endianness consistency (int16_t)
- Frame length correctness (24 bytes)
- Real-time plot behavior
- Dashboard text mapping
- Battery warning logic
- CSV logging integrity
- System stability under continuous streaming

### STM32 telemetry test firmware

The STM32 was configured using HAL and USART2 at 115200 baud.

In the main loop, it continuously transmitted predefined telemetry frames:

```c
int16_t dummy_frames[5][numBytes] = {
    {1000,  360, 130, -100,  7500, 14000,   0,  0,   0,  0, 100, 0},
    {2000,  125, 135,  140,  7501, 14001,   5, -10, 10,  1, 90, 1},
    {4000,  130,  10,  160,  7600, 14200,  10, 200, 30,  1, 40, 2},
    {8000,  140, 100,  180,  7700, 14300,  15, 400, 50,  2, 20, 3},
    {12000, 135, 140,  170,  7800, 14400,   8, -100, 25,  2, 10, 4}
};

```

Each frame represented:

- Increasing altitude
- Changing orientation vectors
- Simulated GPS drift
- Velocity ramps
- Flight state transitions
- Decreasing battery levels
- Incrementing frame counter

Transmission was performed using:

```c
HAL_UART_Transmit(&huart2,
                  (uint8_t*)dummy_frames[i],
                  numBytes * sizeof(int16_t),
                  100);
```

This ensured the PC received raw binary data exactly matching the expected `struct.unpack('<12h')` format on the Python side.

---

## End result

This is the first version of the dashboard, running on dummy data. For how the link did in flight, see the [ground station radio](/projects/ground-station-radio) page.

<img src="/images/datavis/BatteryGreenDataVis.png" alt="Dashboard with a normal battery reading in green"> <img src="/images/datavis/BatteryRedDataVis.png" alt="Dashboard with a low battery reading in red">

---

## Future improvements
  
- Add packet headers for resynchronization  
- Implement asynchronous serial reading  
- Add live GPS map visualization  
- Add telemetry replay mode  
- Improve rendering performance with blitting 

---

## Code

These are the main parts of the dashboard. The full program is still being updated.

### Reading a frame

```python
numVars = 16
frameSize = 59

def parse_message(msg):
    if len(msg) != frameSize:
        print(msg)
        return None
    return struct.unpack('<ffffddfffffHHBBB', msg)  # same packing as in sample tx
```

### Sensor status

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

### Live plot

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

### STM32 dummy data (first version)

STM32CubeIDE generates most of the setup code, so this is only my main section.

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



