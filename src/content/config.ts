import { defineCollection, z } from "astro:content";

const projects = defineCollection({
  schema: z.object({
    title: z.string(),
    shortName: z.string(), // for the arrows on small screens
    description: z.string(),
    skills: z.array(z.string()),
    image: z.string().optional(),
    card: z.string().optional(), // whole picture for the Projects page, when the photo would be cropped
    // The main picture, shown at the top of the page
    photo: z.object({ src: z.string(), alt: z.string(), caption: z.string() }),
    ownership: z.string(),
    status: z.string(), // can include a link
    // The src link from an Altium 365 viewer embed code
    altium: z
      .string()
      .url()
      .refine((link) => {
        const { protocol, hostname } = new URL(link);
        return protocol === "https:" && hostname.endsWith(".altium.com");
      }, "Use the https src link from the Altium embed code")
      .optional(),
    // Lower numbers come first
    importance: z.number().default(999),
  }),
});

export const collections = {
  projects,
};
