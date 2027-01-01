/*
  Facts about me and each project for tools that open a page, in the
  schema.org format. Layout.astro puts them in the page's head. Keep this
  in step with the resume.
*/
import type { CollectionEntry } from "astro:content";

const SITE = "https://stingrqy.github.io/";
const ME = `${SITE}#nathan-wu`;

export const profile = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  url: SITE,
  mainEntity: {
    "@type": "Person",
    "@id": ME,
    name: "Nathan Wu",
    url: SITE,
    description:
      "Electrical Engineering student at Northwestern University, class of 2028. Electrical Lead at NUSTARS Rocketry, co-founder of Kinetic Robotics, and incoming Starship avionics intern at SpaceX for Summer 2027.",
    affiliation: [
      { "@type": "CollegeOrUniversity", name: "Northwestern University" },
      { "@type": "Organization", name: "NUSTARS Rocketry" },
      { "@type": "Organization", name: "Kinetic Robotics", url: "https://kineticrobotic.com/" },
    ],
    knowsAbout: [
      "PCB design",
      "Altium Designer",
      "KiCad",
      "Embedded systems",
      "STM32",
      "Embedded C",
      "C++",
      "Python",
      "SystemVerilog",
      "FPGAs",
      "CAN FD",
      "SPI",
      "I2C",
      "UART",
      "LoRa",
    ],
    sameAs: ["https://github.com/stingrqy", "https://www.linkedin.com/in/nathanw7"],
  },
};

export function projectData({ slug, data }: CollectionEntry<"projects">) {
  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: data.title,
    description: data.description,
    url: `${SITE}projects/${slug}/`,
    image: new URL(data.photo.src, SITE).href,
    keywords: data.skills.join(", "),
    creativeWorkStatus: data.status.replace(/<[^>]+>/g, ""),
    // Says I worked on it, not that I did all of it; the page says who did what
    contributor: { "@type": "Person", "@id": ME, name: "Nathan Wu", url: SITE },
  };
}
