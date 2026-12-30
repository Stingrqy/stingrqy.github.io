---
title: "Ground Station Radio"
description: "LoRa telemetry link between the payload and ground station of a 10,000 ft competition rocket, using a Raspberry Pi 5 and an SX1276"
image: "/images/radio/groundTestRssi.svg"
preview: "/images/payload/payload2026.webp"
role: "Telemetry software, NUSTARS Rocketry"
status: "Flown, with a mid-flight dropout. Range not fully tested"
tech: ["RF", "Embedded C", "Python", "LoRa", "SPI"]
importance: 5
---

## Overview

This is the wireless link that sends live data from our rocket payload to the ground. I wrote the Raspberry Pi 5 software on the rocket side and the STM32 firmware on the ground side, both using SX1276 LoRa radios. The [telemetry dashboard](/projects/ground-station-data-vis) decodes and plots what arrives.

<figure>
<a href="/images/payload/payload2026.webp"><img src="/images/payload/payload2026.webp" alt="Hands holding a cylindrical rocket payload with circuit boards and a radio on top"></a>
<figcaption>An early build of our 2026 payload, March 2026. I wrote the radio software and helped with integration</figcaption>
</figure>

<ol class="chain">
<li><strong>Raspberry Pi 5</strong><span>Packs 57-byte frames</span></li>
<li><strong>SX1276</strong><span>Sends over LoRa</span></li>
<li><strong>SX1276</strong><span>Receives on the ground</span></li>
<li><strong>STM32 Nucleo</strong><span>Adds RSSI and SNR</span></li>
<li><strong>Dashboard</strong><span>Plots and logs 59 bytes</span></li>
</ol>

<figure>
<a href="/images/radio/groundTestRssi.svg"><img src="/images/radio/groundTestRssi.svg" alt="Line chart of received signal strength over 200 seconds, between -61 and -76 dBm"></a>
<figcaption>Signal strength during a ground test on June 16, 2026. The receiver logged 199 of 200 frames, with an SNR between 8.75 and 12.5 dB</figcaption>
</figure>

## Specs

| Item | Final ground station |
|---|---|
| Radio | SX1276 over SPI |
| Frequency | 908.25 MHz |
| Bandwidth | 62.5 kHz |
| Coding rate | 4/5 |
| Sync word | 0x12 |
| Error checking | Explicit header with CRC |
| Packet | 57 bytes over LoRa, 59 bytes over UART |

## How it works

1. **Command:** the dashboard sends `START` or `TESTS` to the STM32 over UART.
2. **Handshake:** the STM32 forwards it over LoRa and waits up to 1.5 seconds for a reply. A test prints the RSSI and SNR, so the link can be checked without starting the payload.
3. **Normal operation:** the STM32 receives each packet, adds the RSSI and SNR, and forwards it to the dashboard.

## Flight results

On one of our test flights, we had a link at the start and end of the flight but lost it in between. We suspect interference: another rocket from the same competition flew at a similar time and was likely using LoRa as well. We haven't confirmed this, and we haven't fully tested the link's range.

## What went wrong

- **The library didn't work on the Raspberry Pi 5.** It used an older `gpiod` interface, so I rewrote its GPIO handling for the new one.
- **The Pi couldn't find the radio.** I wrote a scan that reads the version register on each SPI device and looks for the SX1276's `0x12`, which made wiring problems much easier to find.
- **The radio needed a known starting state.** I added a hardware reset before configuration.

## Next steps

- Test the range properly and tune the spreading factor
- Detect lost packets and retransmit them
- Validate packets at the application layer

## Code

The [Raspberry Pi library](https://github.com/NUSTARS/atlas-payload-2026/blob/main/Ground-Station/pi5-transmit/loralibPi5.py) is on GitHub. It is based on [RaspberryPi-LoRaLib](https://github.com/tapparelj/RaspberryPi-LoRaLib) by Joachim Tapparel. The STM32 side uses an SX1276 driver by Konstantin Belyalov (MIT license), modified for our radio settings.

<details>
<summary>STM32 receive and forward</summary>

```c
#define numBytes 57

uint8_t res;
uint8_t rx_payload[numBytes];

lora_mode_standby(&lora);
HAL_Delay(10);
lora_clear_interrupt_rx_all(&lora);
lora_mode_receive_continuous(&lora);

uint8_t len = lora_receive_packet_blocking(&lora, rx_payload, numBytes, 10000, &res);
if (res == LORA_OK && len > 0) {
    // Create the clean transmission buffer (Data + RSSI + SNR)
    uint8_t tx_buffer[numBytes + 2];

    // Safely copy ONLY the actual bytes received to the front of our tx_buffer
    memcpy(tx_buffer, rx_payload, len);

    // Append RSSI and SNR precisely where the actual data ends
    tx_buffer[len]     = lora_packet_rssi(&lora);
    tx_buffer[len + 1] = lora_packet_snr(&lora);

    // Transmit the complete packet over UART
    // Total size is the data length + 2 bytes of metadata
    HAL_UART_Transmit(&huart2,
            tx_buffer,
            len + 2,
            100);
}
```

</details>

<details>
<summary>GPIO rewrite for the Raspberry Pi 5</summary>

```python
def input_gpio(gpio):
    """
    Read value from GPIO line.
    Returns 1=True/HIGH, 0=False/LOW
    """
    with gpiod.request_lines(
        "/dev/gpiochip4",
        consumer="loralibPi5",
        config={
            DIO0: gpiod.LineSettings(
                direction=Direction.INPUT, output_value=Value.INACTIVE
            ),
            RST: gpiod.LineSettings(
                direction=Direction.OUTPUT, output_value=Value.INACTIVE
            ),
            TX: gpiod.LineSettings(
                direction=Direction.OUTPUT, output_value=Value.INACTIVE
            )
        },
    ) as request:
        return request.get_value(gpio)


def output_gpio(gpio, value):
    """
    Set value of GPIO line.
    value: 0/1 or False/True
    """
    with gpiod.request_lines(
        "/dev/gpiochip4",
        consumer="loralibPi5",
        config={
            DIO0: gpiod.LineSettings(
                direction=Direction.INPUT, output_value=Value.INACTIVE
            ),
            RST: gpiod.LineSettings(
                direction=Direction.OUTPUT, output_value=Value.INACTIVE
            ),
            TX: gpiod.LineSettings(
                direction=Direction.OUTPUT, output_value=Value.INACTIVE
            )
        },
    ) as request:
        request.set_value(gpio, Value.ACTIVE if value else Value.INACTIVE)
```

</details>

<details>
<summary>SPI scan and hardware reset</summary>

```python
def scan_spi_for_sx1276(buses=(0,), devices=(0,1)):
    for bus in buses:
        for device in devices:
            spi.open(bus, device)
            resp = spi.xfer2([REG_VERSION & 0x7F, 0x00])
            version = resp[1]

            if version == 0x12:
                print(f"SX1276 detected on spidev{bus}.{device}")
```

```python
def sx1276_reset():
    output_gpio(RST, 0)
    time.sleep(0.15)
    output_gpio(RST, 1)
    time.sleep(0.15)
```

</details>

<details>
<summary>First test transmitter (dummy data, older settings)</summary>

```python
import loralibPi5 as loralib
import time
import struct

fq = 915000000 # 915 MHz
bw = 125 # 125 kHz
cr = 1 # 4/5 coding rate
implicitHeader = True # implicit header
sf = 7 # 7 spreading factor (default)
checkSum = False # FOR TESTING NOW NO CHECKSUM, EVENTUALLY MAYBE IT WILL HAVE ONE
syncWord = 0x12
power = 17 # max power

dummy_frames = [
      [1000,  360, 130, -100,  7500, 14000,   0,  0,   0,  0, 100, 0],
      [2000,  125, 135,  140,  7501, 14001,   5, -10, 10,  1, 90, 1],
      [4000,  130, 10,  160,  7600, 14200,  10, 200, 30,  1, 40, 2],
      [8000,  140, 100,  180,  7700, 14300,  15, 400, 50,  2, 20, 3],
      [12000, 135, 140,  170,  7800, 14400,   8, -100, 25,  2, 10, 4]
];

count = 0

def pack_frame(frame):
    return struct.pack('<' + 'h'*len(frame), *frame)

#############################################
# STM32 CODE TO UNPACK, WE ALREADY ARE UNPACKING IN DATA VIS THO
# int16_t values[12];

# for (int i = 0; i < 12; i++) {
#     values[i] = (int16_t)(data[2*i] | (data[2*i+1] << 8));
# }
#############################################

#############################################
if __name__ == "__main__":

    loralib.initialize()
    # configure with: 915 MHz frequency band, 125 kHz bandwidth, 
    # 4/5 coding rate (4/4+cr), no explicit header, spreading factor of 7, disabling CRC (adding a checksum),
    # sync word as 0x12, and outputting at max power
    loralib.configure(fq, bw, cr, implicitHeader, sf, checkSum, syncWord, power)
    while 1:
        for i, frame in enumerate(dummy_frames):
            print(f"Sending dummy frame {i}")
            print(f"This is msg number {count}")
            packed = pack_frame(frame)
            loralib.transmit(packed)
            count += 1
            time.sleep(2.5)
```

</details>
