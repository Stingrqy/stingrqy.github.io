import { defineConfig } from "astro/config";
import sharp from "sharp";

/* Gives images in project pages their size, so text doesn't jump as they load,
   and holds off loading every image after the first until it's nearly in view */
function lazyImages() {
  return async (tree) => {
    let first = true;
    for (const node of tree.children) {
      if (node.type !== "raw") continue;
      for (const [tag, src] of node.value.matchAll(/<img src="(\/[^"]+)"/g)) {
        const { width, height } = await sharp(`public${src}`).metadata();
        const lazy = first ? "" : ' loading="lazy"';
        node.value = node.value.replace(tag, `${tag} width="${width}" height="${height}"${lazy} decoding="async"`);
        first = false;
      }
    }
  };
}

export default defineConfig({
  site: "https://stingrqy.github.io",
  // Keep styles and scripts inside each page. As separate files their names change
  // with every update, and a page the browser saved earlier would ask for a missing one
  build: { inlineStylesheets: "always" },
  vite: { build: { assetsInlineLimit: 32768 } },
  markdown: {
    rehypePlugins: [lazyImages],
  },
});
