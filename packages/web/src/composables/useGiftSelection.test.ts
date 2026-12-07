// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { useCheckoutDraft } from "./useCheckoutDraft.js";
import { useGiftSelection } from "./useGiftSelection.js";

describe("useGiftSelection", () => {
  const draft = useCheckoutDraft();

  beforeEach(() => draft.clear());

  it("calcule le total des boîtes choisies", () => {
    draft.setGiftEnabled(true);
    draft.setGiftBoxQuantity("boite-couronne-noel", 2);
    const selection = useGiftSelection();

    expect(selection.isAvailable.value).toBe(true);
    expect(selection.hasBoxes.value).toBe(true);
    expect(selection.total.value).toBe(4);
    expect(
      selection.selectedBoxes.value.map(({ box, quantity, total }) => [
        box.id,
        quantity,
        total,
      ]),
    ).toEqual([["boite-couronne-noel", 2, 4]]);
  });

  it("ignore les ids inconnus", () => {
    draft.setGiftEnabled(true);
    draft.setGiftBoxQuantity("inconnue", 3);
    const selection = useGiftSelection();

    expect(selection.hasBoxes.value).toBe(false);
    expect(selection.total.value).toBe(0);
  });
});
