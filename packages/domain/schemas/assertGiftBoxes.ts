import type { ContentGiftBoxes } from "./ContentGiftBoxesSchema.js";

export function assertGiftBoxes(content: ContentGiftBoxes): ContentGiftBoxes {
  const boxIds = new Set<string>();

  for (const box of content.boxes) {
    if (boxIds.has(box.id)) {
      throw new Error(`La boîte « ${box.id} » est définie plusieurs fois.`);
    }

    boxIds.add(box.id);
  }

  return content;
}
