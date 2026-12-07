import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { validate } from "@tsed/ajv";
import { parse } from "yaml";
import { GiftBoxProvider } from "@cookids/domain/content/GiftBoxProvider.js";
import {
  type ContentGiftBoxes,
  ContentGiftBoxesSchema
} from "@cookids/domain/schemas/ContentGiftBoxesSchema.js";
import { assertGiftBoxes } from "@cookids/domain/schemas/assertGiftBoxes.js";

const boxesPath = resolve(process.cwd(), "contents/boxes.yml");

export class NodeGiftBoxProvider extends GiftBoxProvider {
  private giftBoxesPromise: Promise<ContentGiftBoxes["boxes"]> | undefined;

  getGiftBoxes(): Promise<ContentGiftBoxes["boxes"]> {
    this.giftBoxesPromise ??= this.loadGiftBoxes();
    return this.giftBoxesPromise;
  }

  private async loadGiftBoxes(): Promise<ContentGiftBoxes["boxes"]> {
    const content = await validate<ContentGiftBoxes>(parse(await readFile(boxesPath, "utf8")), {
      type: ContentGiftBoxesSchema
    });

    return assertGiftBoxes(content).boxes;
  }
}
