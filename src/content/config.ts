import { defineCollection, z } from "astro:content";

const projects = defineCollection({
  schema: z.object({
    title: z.string(),
    description: z.string(),
    tech: z.array(z.string()),
    image: z.string().optional(),
    // Shown when the link is shared, if not `image`
    preview: z.string().optional(),
    role: z.string(),
    status: z.string(),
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
