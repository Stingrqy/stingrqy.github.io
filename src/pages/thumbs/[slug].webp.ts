/* Small project pictures for the Projects page */
import type { APIRoute } from "astro";
import sharp from "sharp";
import { imagePaths } from "../../projectImage";

export const getStaticPaths = imagePaths;

export const GET: APIRoute = async ({ props }) => {
  const image = await sharp(props.image)
    .resize({ width: 720, withoutEnlargement: true })
    .webp({ quality: 75 })
    .toBuffer();
  return new Response(new Uint8Array(image));
};
