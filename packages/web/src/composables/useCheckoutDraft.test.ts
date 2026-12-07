// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useCheckoutDraft } from "./useCheckoutDraft.js";

describe("useCheckoutDraft", () => {
  const draft = useCheckoutDraft();

  beforeEach(() => draft.clear());

  it("persiste les coordonnées et l’étape courante", () => {
    draft.saveDetails({
      firstName: "Alice",
      email: "alice@example.com",
      deliveryLocation: "IFSSO_kgDOBOB43g",
    });
    draft.saveStep("details");

    expect(
      JSON.parse(localStorage.getItem("cookids:checkout-draft") ?? "null"),
    ).toEqual({
      details: {
        firstName: "Alice",
        email: "alice@example.com",
        deliveryLocation: "IFSSO_kgDOBOB43g",
      },
      step: "details",
      gift: { enabled: false, quantities: {} },
    });
  });

  it("supprime le brouillon après confirmation", () => {
    draft.saveDetails({
      firstName: "Alice",
      email: "alice@example.com",
      deliveryLocation: "",
    });
    draft.clear();

    expect(draft.details.value).toBeNull();
    expect(draft.step.value).toBe("cart");
    expect(localStorage.getItem("cookids:checkout-draft")).toBeNull();
  });

  it("efface boîtes et commentaire quand le cadeau est décoché", () => {
    draft.setGiftEnabled(true);
    draft.setGiftBoxQuantity("boite-noel", 2);
    draft.setGiftComment("Joyeux Noël");
    draft.setGiftEnabled(false);

    expect(draft.gift.value).toEqual({
      enabled: false,
      quantities: {},
      comment: undefined,
    });
  });

  it("supprime la clé quand la quantité d’une boîte passe à 0", () => {
    draft.setGiftEnabled(true);
    draft.setGiftBoxQuantity("boite-noel", 2);
    draft.setGiftBoxQuantity("boite-noel", 0);

    expect(draft.gift.value.quantities).toEqual({});
  });

  describe("chargement", () => {
    async function reload(stored: unknown) {
      localStorage.setItem("cookids:checkout-draft", JSON.stringify(stored));
      vi.resetModules();
      const module = await import("./useCheckoutDraft.js");
      return module.useCheckoutDraft();
    }

    const details = {
      firstName: "Alice",
      email: "alice@example.com",
      deliveryLocation: "",
    };

    it("migre une étape numérique d’un ancien brouillon", async () => {
      const reloaded = await reload({ details, step: 3 });

      expect(reloaded.step.value).toBe("review");
      expect(reloaded.details.value?.firstName).toBe("Alice");
    });

    it("migre l’étape numérique 2 vers les coordonnées", async () => {
      const reloaded = await reload({ details, step: 2 });

      expect(reloaded.step.value).toBe("details");
    });

    it("ignore une boîte inconnue au chargement", async () => {
      const reloaded = await reload({
        details,
        step: "cart",
        gift: {
          enabled: true,
          quantities: {
            "boite-couronne-noel": 2,
            inconnue: 3,
            "petit-ecrin": 0,
            "grande-boite": 99,
          },
          comment: "Hello",
        },
      });

      expect(reloaded.gift.value).toEqual({
        enabled: true,
        quantities: { "boite-couronne-noel": 2 },
        comment: "Hello",
      });
    });

    it("revient à l’étape cadeau si aucune boîte n’est choisie", async () => {
      const reloaded = await reload({
        details,
        step: "review",
        gift: { enabled: true, quantities: { inconnue: 3 } },
      });

      expect(reloaded.step.value).toBe("gift");
    });
  });
});
