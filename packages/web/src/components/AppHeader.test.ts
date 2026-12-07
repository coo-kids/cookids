// @vitest-environment jsdom
import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AppHeader from "./AppHeader.vue";
import { useCart } from "../composables/useCart.js";
import { router } from "../router.js";
import { useCheckoutDraft } from "../composables/useCheckoutDraft.js";

const cart = useCart();
const checkoutDraft = useCheckoutDraft();

beforeEach(() => {
  cart.clear();
  checkoutDraft.clear();
  vi.stubGlobal("scrollTo", vi.fn());
});

afterEach(() => vi.unstubAllGlobals());

describe("AppHeader", () => {
  it("affiche la tirelire sans fond rond et conserve celui du panier", () => {
    const wrapper = mount(AppHeader, { global: { plugins: [router] } });
    const classes = wrapper.get('a[aria-label="Voir la cagnotte"]').classes();
    expect(classes).not.toContain("rounded-full");
    expect(classes.some((name) => name.startsWith("bg-") || name.startsWith("hover:bg-"))).toBe(false);
    expect(classes).toContain("size-11");
    expect(wrapper.get('a[aria-label="Voir le panier"]').classes()).toContain("bg-[#f4e8dc]");
  });
  it("affiche le lien cagnotte avec une tirelire immédiatement avant le panier", () => {
    const wrapper = mount(AppHeader, { global: { plugins: [router] } });
    const cagnotteLink = wrapper.get('a[aria-label="Voir la cagnotte"]');
    expect(cagnotteLink.attributes("href")).toBe("/cagnotte");
    expect(cagnotteLink.get("svg").classes()).toContain("lucide-piggy-bank");
    expect(cagnotteLink.get("svg").attributes("aria-hidden")).toBe("true");
    expect(cagnotteLink.element.nextElementSibling).toBe(wrapper.get('a[aria-label="Voir le panier"]').element.parentElement);
  });

  it("ouvre directement le tunnel depuis le bouton panier", () => {
    cart.setQuantity("cookie-chocolat-noir", 2);
    const wrapper = mount(AppHeader, { global: { plugins: [router] } });
    const cartLink = wrapper.get('a[aria-label="Voir le panier"]');

    expect(cartLink.attributes("href")).toBe("/commande");
    expect(wrapper.find("#cart-drawer").exists()).toBe(false);
    expect(wrapper.text()).toContain("2");
  });

  it("rouvre le récapitulatif du panier sans effacer les coordonnées", async () => {
    const details = { firstName: "Camille", email: "camille@example.com", deliveryLocation: "IFSSO_kgDOBOB43g" };
    checkoutDraft.saveDetails(details);
    checkoutDraft.saveStep("details");
    const wrapper = mount(AppHeader, { global: { plugins: [router] } });

    await wrapper.get('a[aria-label="Voir le panier"]').trigger("click");

    expect(checkoutDraft.step.value).toBe("cart");
    expect(checkoutDraft.details.value).toEqual(details);
  });

  it("dimensionne les icônes sociales comme celle du panier", () => {
    const wrapper = mount(AppHeader, { global: { plugins: [router] } });
    const socialIcons = wrapper.findAll('a[aria-label^="Contacter Cookids"], a[aria-label^="Suivre Cookids"]');

    expect(socialIcons).toHaveLength(2);
    for (const socialIcon of socialIcons) {
      expect(socialIcon.get("svg").classes()).toContain("size-[21px]");
    }
  });
});
