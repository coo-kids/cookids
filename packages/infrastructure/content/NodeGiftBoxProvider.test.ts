import { readFile } from "node:fs/promises";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NodeGiftBoxProvider } from "./NodeGiftBoxProvider.js";

vi.mock("node:fs/promises", () => ({ readFile: vi.fn() }));

const boxesSource = JSON.stringify({
  boxes: [{
    id: "boite-noel",
    name: "Boîte de Noël",
    description: "Notre boîte de fête",
    image: "/images/products/biscuits-noel.jpg",
    capacity: 12,
    price: 4,
  }],
});

describe("NodeGiftBoxProvider", () => {
  beforeEach(() => {
    vi.mocked(readFile).mockReset();
  });

  it("valide les boîtes et les met en cache", async () => {
    vi.mocked(readFile).mockResolvedValue(boxesSource);
    const provider = new NodeGiftBoxProvider();

    const [first, second] = await Promise.all([provider.getGiftBoxes(), provider.getGiftBoxes()]);

    expect(first).toEqual(JSON.parse(boxesSource).boxes);
    expect(second).toBe(first);
    expect(readFile).toHaveBeenCalledTimes(1);
  });

  it("rejette des ids en double", async () => {
    const box = JSON.parse(boxesSource).boxes[0];
    vi.mocked(readFile).mockResolvedValue(JSON.stringify({ boxes: [box, box] }));

    await expect(new NodeGiftBoxProvider().getGiftBoxes()).rejects.toThrow("plusieurs fois");
  });
});
