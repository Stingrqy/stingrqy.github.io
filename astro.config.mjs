import { defineConfig } from "astro/config";
import sharp from "sharp";

/* Gives images in project pages their size, so text doesn't jump as they load,
   and holds off loading them until they're nearly in view */
function lazyImages() {
  return async (tree) => {
    for (const node of tree.children) {
      if (node.type !== "raw") continue;
      for (const [tag, src] of node.value.matchAll(/<img src="(\/[^"]+)"/g)) {
        const { width, height } = await sharp(`public${src}`).metadata();
        node.value = node.value.replace(tag, `${tag} width="${width}" height="${height}" loading="lazy" decoding="async"`);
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
