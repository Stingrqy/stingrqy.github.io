/* The picture shown when a project's link is shared */
import type { APIRoute } from "astro";
import sharp from "sharp";
import { imagePaths } from "../../projectImage";

export const getStaticPaths = imagePaths;

export const GET: APIRoute = async ({ props }) => {
  const picture = await sharp(props.preview)
    .resize(1120, 550, { fit: "inside" })
    .toBuffer();
  const image = await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#ebe8e1" } })
    .composite([{ input: picture }])
    .jpeg({ quality: 82 })
    .toBuffer();
  return new Response(new Uint8Array(image));
};
