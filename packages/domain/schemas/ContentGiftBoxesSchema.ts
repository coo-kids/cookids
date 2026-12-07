import { s } from "@tsed/schema";
import { ContentGiftBoxSchema, type ContentGiftBox } from "./ContentGiftBoxSchema.js";

export const ContentGiftBoxesSchema = s.object({
  boxes: s.array(ContentGiftBoxSchema).required()
});

export type ContentGiftBoxes = { boxes: ContentGiftBox[] };
