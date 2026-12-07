import { describe, expect, it } from "vitest";
import { assertGiftBoxes } from "./assertGiftBoxes.js";
import type { ContentGiftBox } from "./ContentGiftBoxSchema.js";

const box: ContentGiftBox = {
  id: "noel-12",
  name: "Boîte de Noël",
  description: "Une boîte de fête.",
  image: "/images/products/biscuits-noel.jpg",
  capacity: 12,
  price: 4
};

describe("assertGiftBoxes", () => {
  it("accepte une liste vide", () => {
    const content = { boxes: [] };

    expect(assertGiftBoxes(content)).toBe(content);
  });

  it("rejette deux boîtes avec le même id", () => {
    expect(() => assertGiftBoxes({ boxes: [box, { ...box }] })).toThrow(/noel-12/);
  });
});
