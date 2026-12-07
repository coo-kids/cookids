// @vitest-environment jsdom
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CheckoutDetails } from "../types/CheckoutDetails.js";
import type { EnrichedCartItem } from "../types/EnrichedCartItem.js";
import { formatEuro } from "@cookids/domain/utils/formatEuro.js";
import OrderReview from "./OrderReview.vue";

const giftBox = {
  id: "boite-noel",
  name: "Boîte de Noël",
  description: "Notre boîte de fête.",
  image: "/images/products/biscuits-noel.jpg",
  capacity: 12,
  price: 4
};
const normalize = (text: string) => text.replace(/\s+/g, " ");

const items: EnrichedCartItem[] = [{
  key: "cookie-cafe-noix",
  productId: "cookie-cafe-noix",
  quantity: 2,
  total: 7,
  product: {
    id: "cookie-cafe-noix",
    name: "Cookie café & noix",
    description: "Un cookie gourmand.",
    ingredients: [],
    price: 3.5,
    image: "/images/cookie-cafe-noix.jpg",
    category: "cookies",
    unitLabel: "pièce"
  }
}];

const details: CheckoutDetails = {
  firstName: "Romain",
  lastName: "Lenzotti",
  email: "romain@example.com",
  phoneNumber: "0600000000",
  deliveryLocation: "IFSSO_kgDOBOB43g",
  targetDeliveryDate: "2026-10-01",
  deliveryComment: "Merci de sonner à l’arrivée"
};

describe("OrderReview", () => {
  const wrappers: VueWrapper[] = [];
  const mountReview = (isLoadingPreview = false) => {
    const wrapper = mount(OrderReview, { props: { details, items, total: 7, isLoadingPreview } });
    wrappers.push(wrapper);
    return wrapper;
  };

  beforeEach(() => vi.stubGlobal("scrollTo", vi.fn()));
  afterEach(() => {
    wrappers.splice(0).forEach((wrapper) => wrapper.unmount());
    vi.unstubAllGlobals();
  });

  it("affiche la commande et toutes les coordonnées en lecture seule", () => {
    const wrapper = mountReview();

    expect(wrapper.get("h1").text()).toBe("Récapitulatif");
    expect(wrapper.get("table").text()).toContain("Cookie café & noix");
    expect(wrapper.text()).toContain("Romain");
    expect(wrapper.text()).toContain("Lenzotti");
    expect(wrapper.text()).toContain("romain@example.com");
    expect(wrapper.text()).toContain("0600000000");
    expect(wrapper.text()).toContain("Le Perreux-sur-Marne");
    expect(wrapper.text()).toContain("1 octobre 2026");
    expect(wrapper.text()).toContain("Merci de sonner à l’arrivée");
    expect(wrapper.findAll("h2").map((heading) => heading.text())).toEqual(["Votre commande", "Vos coordonnées", "Livraison"]);
    expect(wrapper.find('[aria-label="Quantité"]').exists()).toBe(false);
  });

  it("propose de revenir aux coordonnées sans envoyer la commande", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const wrapper = mountReview();
    const backButton = wrapper.findAll("button").find((button) => button.text() === "Revenir aux coordonnées");

    expect(backButton).toBeDefined();
    await backButton!.trigger("click");

    expect(wrapper.emitted("back")).toHaveLength(1);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("envoie la commande et affiche le spinner à la validation finale", async () => {
    const fetchMock = vi.fn((_url: string, _init?: RequestInit) => new Promise<Response>(() => {}));
    vi.stubGlobal("fetch", fetchMock);
    const wrapper = mountReview();
    const submitButton = wrapper.findAll("button").find((button) => button.text() === "Valider la commande");

    expect(submitButton).toBeDefined();
    await submitButton!.trigger("click");

    const request = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(JSON.parse(request.body as string).deliveryComment).toBe("Merci de sonner à l’arrivée");
    expect(wrapper.attributes("aria-busy")).toBe("true");
    const overlay = document.querySelector('[role="status"]')!;
    expect(overlay.textContent).toContain("Nous enregistrons votre commande");
    expect(overlay.querySelector("img")?.getAttribute("src")).toBe("/images/pages/cookids-cook.png");
    expect(document.body.contains(overlay)).toBe(true);
    expect(wrapper.element.contains(overlay)).toBe(false);
    expect(overlay.classList.contains("fixed")).toBe(true);
    expect(overlay.classList.contains("inset-0")).toBe(true);
    expect(overlay.classList.contains("z-50")).toBe(true);
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: "instant" });
    expect(vi.mocked(window.scrollTo).mock.invocationCallOrder[0]).toBeLessThan(fetchMock.mock.invocationCallOrder[0]);
    expect(wrapper.findAll("button").every((button) => button.attributes("disabled") !== undefined)).toBe(true);
  });

  it("transmet le participant pour une commande groupée", async () => {
    const fetchMock = vi.fn((_url: string, _init?: RequestInit) => new Promise<Response>(() => {}));
    vi.stubGlobal("fetch", fetchMock);
    const wrapper = mount(OrderReview, {
      props: {
        details,
        items: [{ ...items[0], participantLabel: "Camille" }],
        total: 7,
        grouped: true,
      },
    });
    wrappers.push(wrapper);

    await wrapper.findAll("button").find((button) => button.text() === "Valider la commande")!.trigger("click");

    const request = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(JSON.parse(request.body as string).items[0]).toMatchObject({ participantLabel: "Camille" });
  });

  it("affiche aussi l'aperçu du loader plein écran et revient en haut", () => {
    const wrapper = mountReview(true);
    const overlay = document.querySelector('[role="status"]')!;
    expect(document.body.contains(overlay)).toBe(true);
    expect(wrapper.element.contains(overlay)).toBe(false);
    expect(window.scrollTo).toHaveBeenCalledOnce();
  });

  it.each([true, false])("retire le loader après une réponse serveur (succès=%s)", async (ok) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok, json: async () => ok
      ? { order: { id: 42 } }
      : { error: { message: "Erreur d'envoi" } } }));
    const wrapper = mountReview();
    await wrapper.findAll("button")[1].trigger("click");
    await flushPromises();
    expect(document.querySelector('[role="status"]')).toBeNull();
    expect(wrapper.attributes("aria-busy")).toBe("false");
    if (ok) expect(wrapper.emitted("success")).toHaveLength(1);
    else expect(wrapper.get('[role="alert"]').text()).toBe("Erreur d'envoi");
  });

  it("affiche les boîtes et le commentaire cadeau", () => {
    const wrapper = mount(OrderReview, {
      props: { details, items, total: 15, gift: { boxes: [{ box: giftBox, quantity: 2, total: 8 }], comment: "Une pour Léa" } }
    });
    wrappers.push(wrapper);
    const text = normalize(wrapper.text());

    expect(wrapper.findAll("h2").map((heading) => heading.text())).toEqual(["Votre commande", "Emballage cadeau", "Vos coordonnées", "Livraison"]);
    expect(text).toContain("Boîte de Noël");
    expect(text).toContain("Boîte de Noël × 2");
    expect(text).toContain(normalize(formatEuro(8)));
    expect(text).toContain("Une pour Léa");
  });

  it("exclut les boîtes du total du tableau et les inclut dans le total avec emballage", () => {
    const wrapper = mount(OrderReview, {
      props: { details, items, total: 12, gift: { boxes: [{ box: giftBox, quantity: 2, total: 8 }] } }
    });
    wrappers.push(wrapper);

    expect(normalize(wrapper.get("tfoot").text())).toContain(`Total${normalize(formatEuro(12))}`);
    expect(normalize(wrapper.get("tfoot").text())).not.toContain(normalize(formatEuro(20)));
    expect(normalize(wrapper.get('[aria-labelledby="gift-summary-title"]').text())).toContain(`Total avec emballage${normalize(formatEuro(20))}`);
  });

  it("n'affiche pas Total avec emballage sans cadeau", () => {
    const wrapper = mountReview();
    expect(wrapper.text()).not.toContain("Total avec emballage");
  });

  it("affiche Aucun commentaire sans commentaire cadeau", () => {
    const wrapper = mount(OrderReview, {
      props: { details, items, total: 15, gift: { boxes: [{ box: giftBox, quantity: 2, total: 8 }] } }
    });
    wrappers.push(wrapper);
    expect(wrapper.get('[aria-labelledby="gift-summary-title"]').text()).toContain("Aucun commentaire");
  });

  it("envoie seulement boxId, quantity et comment", async () => {
    const fetchMock = vi.fn((_url: string, _init?: RequestInit) => new Promise<Response>(() => {}));
    vi.stubGlobal("fetch", fetchMock);
    const wrapper = mount(OrderReview, {
      props: { details, items, total: 15, gift: { boxes: [{ box: giftBox, quantity: 2, total: 8 }], comment: "  Une pour Léa  " } }
    });
    wrappers.push(wrapper);

    await wrapper.findAll("button").find((button) => button.text() === "Valider la commande")!.trigger("click");

    const body = JSON.parse((fetchMock.mock.calls[0]?.[1] as RequestInit).body as string);
    expect(body.gift).toEqual({ boxes: [{ boxId: "boite-noel", quantity: 2 }], comment: "Une pour Léa" });
  });

  it("omet le commentaire cadeau vide après trim", async () => {
    const fetchMock = vi.fn((_url: string, _init?: RequestInit) => new Promise<Response>(() => {}));
    vi.stubGlobal("fetch", fetchMock);
    const wrapper = mount(OrderReview, {
      props: { details, items, total: 15, gift: { boxes: [{ box: giftBox, quantity: 1, total: 4 }], comment: "   " } }
    });
    wrappers.push(wrapper);

    await wrapper.findAll("button").find((button) => button.text() === "Valider la commande")!.trigger("click");

    const body = JSON.parse((fetchMock.mock.calls[0]?.[1] as RequestInit).body as string);
    expect(body.gift).toEqual({ boxes: [{ boxId: "boite-noel", quantity: 1 }] });
  });

  it.each([undefined, { boxes: [] }])("n'envoie pas de gift sans boîte (%j)", async (gift) => {
    const fetchMock = vi.fn((_url: string, _init?: RequestInit) => new Promise<Response>(() => {}));
    vi.stubGlobal("fetch", fetchMock);
    const wrapper = mount(OrderReview, { props: { details, items, total: 7, gift } });
    wrappers.push(wrapper);

    await wrapper.findAll("button").find((button) => button.text() === "Valider la commande")!.trigger("click");

    const body = JSON.parse((fetchMock.mock.calls[0]?.[1] as RequestInit).body as string);
    expect(body).not.toHaveProperty("gift");
    expect(wrapper.findAll("h2").map((heading) => heading.text())).not.toContain("Emballage cadeau");
  });
});
