import type { ContentGiftBox } from "../schemas/ContentGiftBoxSchema.js";

export abstract class GiftBoxProvider {
  abstract getGiftBoxes(): Promise<ContentGiftBox[]>;
}
