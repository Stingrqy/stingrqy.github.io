/* What to show when hovering over a link in the text (scripts/linkPreview.ts) */
import type { APIRoute } from "astro";
import { getCollection } from "astro:content";

type Preview = { title: string; text: string; image?: string };

const site = (title: string, text: string, image?: string): Preview => ({
  title,
  text,
  image: image && `/images/links/${image}.webp`,
});

const pages: Record<string, Preview> = {
  "/": { title: "Home", text: "My projects, as parts on a circuit board", image: "/images/preview.jpg" },
  "/resume": { title: "Resume", text: "My experience, skills, and education" },
  "https://nustars.org/": site("NUSTARS", "Northwestern's rocketry team", "nustars"),
  "https://www.esrarocket.org/": site("ESRA", "Runs IREC, the competition our rocket flies in", "esra"),
  "https://altusmetrum.org/TeleMega/": site("TeleMega", "A flight computer by Altus Metrum", "telemega"),
  "https://github.com/NUSTARS/2027AvionicsBoard": site("2027AvionicsBoard", "The flight computer's PCB and code", "avionics-repo"),
  "https://kineticrobotic.com/": site("Kinetic Robotics", "The Myo-20 actuator", "kinetic"),
  "https://kineticrobotic.com/docs": site("Myo-20 documentation", "Setup, interfaces, and electrical limits", "kinetic-docs"),
  "https://www.st.com/en/embedded-software/x-cube-mcsdk.html": site("X-CUBE-MCSDK", "ST's motor control SDK for the STM32", "motor-sdk"),
  "https://www.st.com/en/motor-drivers/stspin32g4.html": site("STSPIN32G4", "ST's motor controller with a built-in STM32G4", "stspin"),
  "https://www.ieeenu.org/": site("IEEE at Northwestern", "Northwestern's IEEE student branch", "ieee"),
  "https://www.klayout.de/": site("KLayout", "A viewer and editor for chip layouts", "klayout"),
  "https://github.com/annegautham/IEEE_TechnicalProgram_2026/tree/main/Teensy_FPGA_DLPC_Pipline": site("Lithography source code", "The Python, Teensy, and FPGA code", "litho-code"),
  "https://github.com/annegautham/IEEE_TechnicalProgram_2026/blob/main/Teensy_FPGA_DLPC_Pipline/documentation.md": site("Lithography write-up", "What every file does", "litho-docs"),
  "https://abracon.com/datasheets/ARRTN5-915.000MHz.pdf": site("ARRTN5 datasheet", "Abracon's 915 MHz patch antenna (PDF)"),
  "https://github.com/NUSTARS/atlas-payload-2026/blob/main/Ground-Station/pi5-transmit/loralibPi5.py": site("loralibPi5.py", "Our LoRa library for the Raspberry Pi 5", "lora-library"),
  "https://github.com/tapparelj/RaspberryPi-LoRaLib": site("RaspberryPi-LoRaLib", "The library ours is based on", "lora-original"),
  "https://github.com/belyalov/stm32-hal-libraries": site("stm32-hal-libraries", "Includes the SX1276 driver we used", "stm32-libraries"),
  "https://mortonarb.org/": site("The Morton Arboretum", "A tree museum in Lisle, Illinois", "arboretum"),
  "https://design.northwestern.edu/programs/take-design-course/design-thinking-communication/index.html": site("Design Thinking and Communication", "Northwestern's first-year design class", "dtc"),
  "https://www.firstinspires.org/programs/frc/": site("FIRST Robotics Competition", "A high school robotics competition", "frc"),
  "https://www.youtube.com/watch?v=Y5osyYTR_vs": site("DIY Fake Tree Stump With Spray Foam", "Video by VanOaksProps", "tree-stump"),
  "https://www.youtube.com/watch?v=gFmm91c_mr8&list=PL3aaAq2OJU5HcbClqrOhqBDozF7HmxV-s": site("Microcontroller-Based Hardware Design With Altium Designer", "Video playlist on the Altium Academy channel", "altium-tutorial"),
  "https://forum.digikey.com/t/controlling-neopixels-with-stm32/20527": site("Controlling NeoPixels with STM32", "Tutorial on DigiKey's TechForum", "neopixels"),
  "https://www.youtube.com/@AltiumAcademy": site("Altium Academy", "YouTube channel about PCB design", "altium-academy"),
  "https://www.thegarage.northwestern.edu/programs/jumpstart": site("Jumpstart", "The Garage's summer program for student startups", "jumpstart"),
  "https://seagrant.mit.edu/": site("MIT Sea Grant", "Ocean research and education at MIT", "sea-grant"),
};

export const GET: APIRoute = async () => {
  const projects = await getCollection("projects");
  for (const { slug, data } of projects) {
    pages[`/projects/${slug}`] = { title: data.title, text: data.description, image: `/previews/${slug}.jpg` };
  }
  return new Response(JSON.stringify(pages));
};
