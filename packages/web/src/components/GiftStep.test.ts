// @vitest-environment jsdom
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import GiftStep from "./GiftStep.vue";

describe("GiftStep", () => {
  it("affiche les boîtes avec capacité et prix", () => {
    const wrapper = mount(GiftStep, { props: { quantities: {} } });

    expect(wrapper.text()).toContain("Étape facultative");
    expect(wrapper.get("h1").text()).toBe("Votre cadeau");
    expect(wrapper.text()).toContain("Jusqu'à 18 cookies");
    expect(wrapper.text().replace(/\s/g, " ")).toContain("2,00 €");
  });

  it("désactive Continuer sans boîte choisie", () => {
    const empty = mount(GiftStep, { props: { quantities: {} } });
    const filled = mount(GiftStep, {
      props: { quantities: { "boite-couronne-noel": 1 } },
    });
    const find = (wrapper: typeof empty) =>
      wrapper
        .findAll("button")
        .find((button) => button.text() === "Continuer")!;

    expect(find(empty).attributes("disabled")).toBeDefined();
    expect(find(filled).attributes("disabled")).toBeUndefined();
  });

  it("émet le commentaire saisi", async () => {
    const wrapper = mount(GiftStep, { props: { quantities: {} } });

    await wrapper.get("textarea").setValue("Moitié chocolat, moitié noix");

    expect(wrapper.get("textarea").attributes("maxlength")).toBe("500");
    expect(wrapper.emitted("changeComment")).toEqual([
      ["Moitié chocolat, moitié noix"],
    ]);
  });
});
