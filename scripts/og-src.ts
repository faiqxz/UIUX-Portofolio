/* Draws Poseidon for the share image with the site's own engine. Bundled to og-image.js, see og-image.html. */
import { GlyphField, FONT, loadImage } from "../src/ascii/glyph.ts";

(async () => {
  await Promise.all([document.fonts.load(`500 16px ${FONT}`, "ABC"), document.fonts.load(`500 16px ${FONT}`, "ΑΒΓ")]);
  await document.fonts.ready;
  const img = await loadImage("../public/images/statues/poseidon.webp");
  const canvas = document.querySelector("canvas")!;
  const w = 460;
  const h = (w * img.naturalHeight) / img.naturalWidth;
  const f = new GlyphField(canvas, { size: 5, inks: ["#8fa8d8", "#5f80c6", "#2f55ac", "#17409b", "#0c2560"], wash: 0.55, gamma: 0.9, black: 0.06, white: 0.8 });
  f.build(w, h, 2, g => g.drawImage(img, 0, 0, w, h));
  f.frame({ age: Infinity, clock: -1, pointer: null });
  document.body.dataset.ready = "1";
})();
