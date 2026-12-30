import { getCollection } from "astro:content";

/* One page per project that has an image, for the thumbnail and link preview routes */
export async function imagePaths() {
  const projects = await getCollection("projects", ({ data }) => Boolean(data.image));
  return projects.map(({ slug, data }) => ({
    params: { slug },
    props: { image: `public${data.image}`, preview: `public${data.preview ?? data.image}` },
  }));
}
