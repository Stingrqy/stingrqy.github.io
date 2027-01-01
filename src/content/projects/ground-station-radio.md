---
title: "LoRa telemetry link"
shortName: "LoRa"
description: "The radio link that sends live data from our 10,000 ft competition rocket to the ground. I wrote the code on both ends"
image: "/images/payload/payload2026.webp"
photo:
  src: "/images/payload/payload2026.webp"
  alt: "Hands holding a cylindrical rocket payload with circuit boards and a radio on top"
  caption: "An early build of our 2026 payload, March 2026. I wrote the radio software and helped with integration of the whole payload"
ownership: "The code on both ends, for the payload and the ground station"
status: "Flew in 2026 and sent live data for part of the flight. This year's <a href='/projects/rover-electronics' target='_blank'>rover</a> radio builds on it"
skills: ["Wireless communication", "embedded C", "Python", "debugging in the field"]
importance: 4
---

## Overview

This is the wireless link between our 2026 rocket payload and the ground. It sends live data down during the flight, and we used it to start the payload from the ground.

I wrote the code on both ends: Python on the payload's Raspberry Pi 5, and C on the ground station's STM32. The data then goes to my [telemetry dashboard](/projects/ground-station-data-vis).

<ol class="chain">
<li><strong>Raspberry Pi&nbsp;5</strong><span>Packs 57-&NoBreak;byte frames</span></li>
<li><strong>SX1276</strong><span>Sends over LoRa</span></li>
<li><strong>SX1276</strong><span>Receives on the ground</span></li>
<li><strong>STM32 Nucleo</strong><span>Adds RSSI and SNR</span></li>
<li><strong>Dashboard</strong><span>Plots and logs 59 bytes</span></li>
</ol>

## Technical details

| Item | Value |
|---|---|
| Radio | SX1276 over SPI |
| Frequency | 908.25 MHz at competition, 915 MHz in testing |
| Bandwidth | 62.5 kHz at competition, 125 kHz in earlier testing |
| Payload antenna | Abracon ARRTN5 patch |
| Ground antenna | Directional, aimed at the rocket |
| Coding rate | 4/5 |
| Sync word | 0x12 |
| Error checking | Explicit header with CRC |
| Packet | 57 bytes over LoRa, 59 bytes over UART |

## Design

We used dev boards for the LoRa radios and an STM32 Nucleo for the ground station instead of making our own.

The original plan was to write the radio driver from scratch, and we spent almost a whole quarter reading through registers. When the hardware arrived, we had nothing to test with. I got an existing library working and showed the team a live link. We decided to use it, and knowing the registers still helped when I had to modify the library.

To start the payload, the [dashboard](/projects/ground-station-data-vis) sends a command to the STM32, which forwards it over LoRa and waits for a reply. A separate test command only sends back the signal strength, for checking the link without starting anything.

## Problems

The library was written for an older version of gpiod than the one on our Raspberry Pi 5, and I rewrote how it handles the GPIO pins. At first, the Pi couldn't find the radio either. I wrote a scan that checks each SPI device for the SX1276's version number. That made isolating the problem much easier, since we could determine if it was a library error or an SPI bus error.

On our third test launch, the Pi got stuck in a while (true) loop trying to disconnect from the school wifi. We were launching from a cornfield with no wifi to disconnect from, and the rest of the code never ran. We caught it in a final test on the field and tried several ways to change the code without wifi, but couldn't. Now we never fly with a while (true), we carefully review anything that could block, and we have a plan for debugging outdoors without wifi.

The patch antenna we used on the payload is directional. As the rocket rolls, the antenna can end up pointing away from us, and the signal can get up to about 12 dB weaker. We should have looked at that more closely before choosing it.

<figure>
<a href="/images/radio/antennaPattern.svg"><img src="/images/radio/antennaPattern.svg" alt="Polar chart of the patch antenna's gain, about 4 dB in front, -4 dB to the sides, and between -2 and -8 dB behind"></a>
<figcaption>The payload antenna's radiation pattern, redrawn from <a target="_blank" rel="noopener noreferrer" href="https://abracon.com/datasheets/ARRTN5-915.000MHz.pdf">Abracon's datasheet</a></figcaption>
</figure>

## Results

We attended three test launches and one [competition](https://www.esrarocket.org/):

1. We forgot the payload's parachute, so it couldn't fly.
2. It flew and we had a link at the start, but lost it partway up. It came back a bit after the main parachute opened, and we still had it after landing. We think another team's radio was interfering with ours, and the patch antenna may have contributed too.
3. The rocket flew and the payload deployed, but it didn't do anything because the Pi was stuck in the wifi loop.
4. At competition, the antenna's coaxial cable broke on the way to the desert, and we soldered it back on site. We had a link in a quick test, but radio transmissions were restricted there and we couldn't test as much as we wanted. After sitting for a while, the payload never started. Several things could have caused it, and dust got into the ground station and broke it.

## Next steps

This year's [rover](/projects/rover-electronics) has its own telemetry board with a newer LoRa radio, the SX1262, and we're applying what we learned here. The main thing I learned is that starting the payload shouldn't depend on one link. I'd want a backup timer that starts it if no command comes. We're also fully enclosing all of our electronics and taking the environment more seriously than we did before.

Additionally, we're making sure to test the range thoroughly, at different spreading factors, bandwidths, and frequencies. We also want to be able to switch all of these on the fly, without having to reflash like we did last year.

## Code

The [Raspberry Pi library](https://github.com/NUSTARS/atlas-payload-2026/blob/main/Ground-Station/pi5-transmit/loralibPi5.py) is on GitHub. It is based on [RaspberryPi-LoRaLib](https://github.com/tapparelj/RaspberryPi-LoRaLib) by Joachim Tapparel. The STM32 side uses an [SX1276 driver](https://github.com/belyalov/stm32-hal-libraries) by Konstantin Belyalov (MIT license), modified for our radio settings.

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
