import giftBoxesSource from "../../../../contents/boxes.yml";
import { validateGiftBoxes } from "./validateContent.js";
import type { ContentGiftBox } from "@cookids/domain/schemas/ContentGiftBoxSchema.js";
import type { ContentGiftBoxes } from "@cookids/domain/schemas/ContentGiftBoxesSchema.js";

const contentGiftBoxes: ContentGiftBoxes = await validateGiftBoxes(giftBoxesSource);

export const giftBoxes: ContentGiftBox[] = contentGiftBoxes.boxes;
