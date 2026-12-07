// @vitest-environment jsdom
import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CheckoutDetails } from "../types/CheckoutDetails.js";
import type { OrderResponse } from "../types/OrderResponse.js";
import CheckoutPage from "./CheckoutPage.vue";
import { siteContent } from "../content/site.js";
import OrderForm from "../components/OrderForm.vue";
import GiftStep from "../components/GiftStep.vue";
import OrderReview from "../components/OrderReview.vue";
import { useCart } from "../composables/useCart.js";
import { useCheckoutDraft } from "../composables/useCheckoutDraft.js";
import { router } from "../router.js";

const cart = useCart();
const checkoutDraft = useCheckoutDraft();

const details: CheckoutDetails = {
  firstName: "Romain",
  lastName: "Lenzotti",
  email: "romain@example.com",
  phoneNumber: "0600000000",
  deliveryLocation: "IFSSO_kgDOBOB43g",
  targetDeliveryDate: "2026-10-01",
  deliveryComment: "Merci de sonner à l’arrivée"
};

const order: OrderResponse = {
  id: 42,
  total: 7,
  deliveryLocation: "IFSSO_kgDOBOB43g",
  items: [{ productName: "Cookie café & noix", quantity: 2, unitLabel: "pièce", total: 7 }]
};

async function openDetails(wrapper: ReturnType<typeof mount>): Promise<void> {
  const validateButton = wrapper.findAll("button").find((button) => button.text() === "Valider mon panier");
  expect(validateButton).toBeDefined();
  await validateButton!.trigger("click");
  await nextTick();
}

function mountCheckoutPage(): ReturnType<typeof mount> {
  return mount(CheckoutPage, { global: { plugins: [router] } });
}

describe("CheckoutPage", () => {
  beforeEach(() => {
    vi.stubGlobal("scrollTo", vi.fn());
    cart.clear();
    checkoutDraft.clear();
    cart.setQuantity("cookie-chocolat-noir", 12);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("revient en haut à l’ouverture et à chaque changement d’étape", async () => {
    const wrapper = mountCheckoutPage();
    await nextTick();
    await nextTick();

    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: "smooth" });

    await openDetails(wrapper);
    await nextTick();

    expect(window.scrollTo).toHaveBeenCalledTimes(2);
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: "smooth" });
  });

  it("affiche quatre étapes dans le tunnel", () => {
    const wrapper = mountCheckoutPage();

    expect(wrapper.text()).toContain("Panier");
    expect(wrapper.text()).toContain("Coordonnées");
    expect(wrapper.text()).toContain("Récapitulatif");
    expect(wrapper.text()).toContain("Confirmation");
    expect(wrapper.text()).not.toContain("Cadeau");
    expect(wrapper.findAll("ol li")).toHaveLength(4);
  });

  it("ajoute l’étape cadeau quand la case est cochée et la retire quand elle est décochée", async () => {
    const wrapper = mountCheckoutPage();
    const checkbox = wrapper.get('input[type="checkbox"]');

    await checkbox.setValue(true);
    expect(wrapper.findAll("ol li")).toHaveLength(5);
    expect(wrapper.get("ol").text()).toContain("Cadeau");
    expect(wrapper.findAll("ol li")[1].find("svg.lucide-gift-icon").exists()).toBe(true);
    expect(wrapper.get("ol").text()).not.toContain("1/2");

    await checkbox.setValue(false);
    expect(wrapper.findAll("ol li")).toHaveLength(4);
    expect(wrapper.get("ol").text()).not.toContain("Cadeau");
  });

  it("valide le panier vers l’étape cadeau quand c’est un cadeau", async () => {
    const wrapper = mountCheckoutPage();
    await wrapper.get('input[type="checkbox"]').setValue(true);
    await openDetails(wrapper);

    expect(wrapper.get("h1").text()).toBe("Votre cadeau");
    expect(checkoutDraft.step.value).toBe("gift");
  });

  it("revient à l’étape cadeau depuis les coordonnées", async () => {
    const wrapper = mountCheckoutPage();
    await wrapper.get('input[type="checkbox"]').setValue(true);
    await openDetails(wrapper);
    await wrapper.getComponent(GiftStep).vm.$emit("changeQuantity", "boite-noel", 1);
    await nextTick();
    await wrapper.getComponent(GiftStep).vm.$emit("continue");
    await nextTick();
    expect(wrapper.get("h1").text()).toBe("Vos coordonnées");

    await wrapper.findAll("button").find((button) => button.text() === "Revenir au panier")!.trigger("click");
    await nextTick();

    expect(wrapper.get("h1").text()).toBe("Votre cadeau");
  });

  it("masque la case cadeau pour une commande groupée et efface le cadeau", async () => {
    const wrapper = mountCheckoutPage();
    await wrapper.get('input[type="checkbox"]').setValue(true);
    expect(checkoutDraft.gift.value.enabled).toBe(true);

    cart.enableGroupedOrder();
    await nextTick();

    expect(cart.isGrouped.value).toBe(true);
    expect(checkoutDraft.gift.value.enabled).toBe(false);
    expect(wrapper.find('input[type="checkbox"]').exists()).toBe(false);
    expect(wrapper.findAll("ol li")).toHaveLength(4);
  });

  it("étend les boutons du panier en colonne sur mobile et sur une ligne dès sm", () => {
    const wrapper = mountCheckoutPage();
    const continueLink = wrapper.findAll("a").find((link) => link.text() === "Continuer mes achats")!;
    const validateButton = wrapper.findAll("button").find((button) => button.text() === "Valider mon panier")!;
    expect(continueLink.attributes("href")).toBe("/#catalogue");
    expect(continueLink.classes()).toContain("flex-1");
    expect(validateButton.classes()).toContain("flex-1");
    expect(continueLink.element.parentElement).toBe(validateButton.element.parentElement);
    const classes = validateButton.element.parentElement!.classList;
    expect(classes.contains("w-full")).toBe(true);
    expect(classes.contains("flex-col")).toBe(true);
    expect(classes.contains("sm:flex-row")).toBe(true);
    wrapper.unmount();
  });

  it("demande confirmation puis vide le panier, le brouillon et revient au catalogue", async () => {
    checkoutDraft.saveDetails(details);
    const wrapper = mountCheckoutPage();

    const clearButton = wrapper.findAll("button").find((button) => button.text() === "Vider le panier")!;
    await clearButton.trigger("click");

    const dialog = document.body.querySelector('[role="dialog"]')!;
    expect(dialog.textContent).toContain("Cette action supprimera tous les produits ainsi que les informations déjà saisies.");
    const confirmButton = Array.from(dialog.querySelectorAll("button")).find((button) => button.textContent?.includes("Oui, vider le panier"))!;
    confirmButton.click();
    await flushPromises();

    expect(cart.count.value).toBe(0);
    expect(localStorage.getItem("cookids:cart")).toBeNull();
    expect(localStorage.getItem("cookids:checkout-draft")).toBeNull();
    expect(router.currentRoute.value).toMatchObject({ name: "home", hash: "#catalogue" });
    expect(document.body.querySelector('[role="dialog"]')).toBeNull();
  });

  it("affiche uniquement le formulaire à l’étape coordonnées", async () => {
    const wrapper = mountCheckoutPage();
    await openDetails(wrapper);

    expect(wrapper.get("h1").text()).toBe("Vos coordonnées");
    expect(wrapper.find("table").exists()).toBe(false);
    expect(wrapper.get('button[type="submit"]').text()).toBe("Valider les coordonnées");
  });

  it("revient au panier depuis l’étape coordonnées", async () => {
    const wrapper = mountCheckoutPage();
    await openDetails(wrapper);

    const backButton = wrapper.findAll("button").find((button) => button.text() === "Revenir au panier");
    expect(backButton).toBeDefined();
    await backButton!.trigger("click");
    await nextTick();

    expect(wrapper.get("h1").text()).toBe(siteContent.orderTitle);
    expect(wrapper.get("table").text()).toContain("Cookie au chocolat noir");
  });

  it("revient aux coordonnées depuis le récapitulatif", async () => {
    const wrapper = mountCheckoutPage();
    await openDetails(wrapper);
    wrapper.getComponent(OrderForm).vm.$emit("submit", details);
    await nextTick();

    const backButton = wrapper.findAll("button").find((button) => button.text() === "Revenir aux coordonnées");
    expect(backButton).toBeDefined();
    await backButton!.trigger("click");
    await nextTick();

    expect(wrapper.get("h1").text()).toBe("Vos coordonnées");
    expect((wrapper.get('input[autocomplete="given-name"]').element as HTMLInputElement).value).toBe("Romain");
    expect((wrapper.get('input[autocomplete="email"]').element as HTMLInputElement).value).toBe("romain@example.com");
  });

  it("déplace les récapitulatifs à l’étape 3 puis confirme sans les répéter", async () => {
    const wrapper = mountCheckoutPage();
    await openDetails(wrapper);

    wrapper.getComponent(OrderForm).vm.$emit("submit", details);
    await nextTick();

    expect(wrapper.get("h1").text()).toBe("Récapitulatif");
    expect(wrapper.get("table").text()).toContain("Cookie au chocolat noir");
    expect(wrapper.text()).toContain("romain@example.com");
    expect(wrapper.text()).toContain("Livraison");
    expect(wrapper.text()).toContain("Merci de sonner à l’arrivée");
    expect(wrapper.findAll("button").some((button) => button.text() === "Valider la commande")).toBe(true);

    wrapper.getComponent(OrderReview).vm.$emit("success", order);
    await nextTick();

    expect(wrapper.text()).toContain("Votre commande est bien reçue.");
    expect(wrapper.text()).toContain("CKIDS-00042");
    expect(wrapper.find("table").exists()).toBe(false);
    expect(localStorage.getItem("cookids:cart")).toBeNull();
    expect(localStorage.getItem("cookids:checkout-draft")).toBeNull();
  });

  it("ignore un cadeau restauré sur un panier déjà groupé", async () => {
    checkoutDraft.setGiftEnabled(true);
    checkoutDraft.saveStep("gift");
    cart.enableGroupedOrder();

    const wrapper = mountCheckoutPage();
    await nextTick();

    expect(checkoutDraft.gift.value.enabled).toBe(false);
    expect(wrapper.get("ol").text()).not.toContain("Cadeau");
    expect(wrapper.get("h1").text()).toBe(siteContent.orderTitle);
  });

  it("conserve les coordonnées saisies dans le brouillon", async () => {
    const wrapper = mountCheckoutPage();
    await openDetails(wrapper);

    wrapper.getComponent(OrderForm).vm.$emit("change", details);

    expect(JSON.parse(localStorage.getItem("cookids:checkout-draft") ?? "null")).toMatchObject({
      details,
      step: "details",
    });
  });
});
