import "reflect-metadata";
import { afterEach, describe, expect, it } from "vitest";
import { DITest } from "@tsed/di";
import { deserialize } from "@tsed/json-mapper";
import { CatalogProvider } from "../catalog/CatalogProvider.js";
import { DeliveryLocationProvider } from "../content/DeliveryLocationProvider.js";
import { GiftBoxProvider } from "../content/GiftBoxProvider.js";
import { MailService } from "../mail/MailService.js";
import type { ContentCatalog } from "../schemas/ContentCatalogSchema.js";
import type { ContentGiftBox } from "../schemas/ContentGiftBoxSchema.js";
import { Order } from "../models/Order.js";
import { OrderRepository } from "../repositories/OrderRepository.js";
import { OrderService } from "./OrderService.js";

class TestOrderRepository extends OrderRepository {
  readonly orders: Order[] = [];
  shouldFail = false;

  async save(order: Order): Promise<{ id: number }> {
    if (this.shouldFail) throw new Error("repository failed");
    this.orders.push(order);
    return { id: 42 };
  }
}

class TestMailService extends MailService {
  readonly orders: Order[] = [];
  shouldFail = false;

  async sendOrderConfirmation(order: Order): Promise<void> {
    if (this.shouldFail) throw new Error("mail failed");
    this.orders.push(order);
  }
}

class TestCatalogProvider extends CatalogProvider {
  async getCatalog(): Promise<ContentCatalog> {
    return {
      categories: [
        { id: "cookies", label: "Cookies", quantityMultiple: 12 },
        {
          id: "boxed-favorites",
          label: "Les favoris en boîte",
          quantityMultiple: undefined,
        },
        {
          id: "custom-cookies",
          label: "Cookies sur mesure",
          quantityMultiple: undefined,
        },
        { id: "financiers", label: "Financiers", quantityMultiple: undefined },
      ],
      products: [
        {
          id: "custom-cookie-box",
          name: "Ma boîte personnalisée",
          description: "",
          ingredients: [],
          price: 1.5,
          image: "/images/cookie-chocolat.jpg",
          category: "custom-cookies",
          unitLabel: "1 cookie",
          quantityMultiple: 12,
          minimumToppings: 1,
          maximumToppings: 3,
          availableToppings: [
            { id: "chocolat-noir", label: "Chocolat noir", is_allergen: false },
            { id: "noisettes", label: "Noisettes", is_allergen: true },
            { id: "cafe", label: "Café", is_allergen: false },
            { id: "coco", label: "Coco", is_allergen: true },
          ],
          glutenFree: false,
          limitedStock: false,
        },
        {
          id: "cookie-cafe-noix",
          name: "Cookie café & noix",
          description: "",
          ingredients: [],
          price: 1,
          image: "/images/cookie-cafe-noix.jpg",
          category: "cookies",
          unitLabel: "1 unité",
          glutenFree: false,
          limitedStock: false,
        },
        {
          id: "cookie-chocolat-noir",
          name: "Cookie au chocolat noir",
          description: "",
          ingredients: [],
          price: 1,
          image: "/images/cookie-chocolat-noir.jpg",
          category: "cookies",
          unitLabel: "1 unité",
          glutenFree: false,
          limitedStock: false,
        },
        {
          id: "cookie-triple-noisette",
          name: "Cookie triple noisette",
          description: "",
          ingredients: [],
          price: 1,
          image: "/images/cookie-triple-noisette.jpg",
          category: "boxed-favorites",
          unitLabel: "1 cookie",
          quantityMultiple: 15,
          glutenFree: false,
          limitedStock: false,
        },
        {
          id: "financiers-amandes",
          name: "Financiers aux amandes",
          description: "",
          ingredients: [],
          price: 0.5,
          image: "/images/financiers-amandes.jpg",
          category: "autres",
          unitLabel: "1 financier",
          minimumQuantity: 10,
          glutenFree: false,
          limitedStock: false,
        },
      ],
    };
  }
}

let giftBoxes: ContentGiftBox[] = [];

class TestGiftBoxProvider extends GiftBoxProvider {
  async getGiftBoxes() {
    return giftBoxes;
  }
}

const christmasBox: ContentGiftBox = {
  id: "boite-noel",
  name: "Boîte de Noël",
  description: "Notre boîte de fête",
  image: "/images/products/biscuits-noel.jpg",
  capacity: 12,
  price: 4,
};

let fixedDeliveryDates: string[] = [];

class TestDeliveryLocationProvider extends DeliveryLocationProvider {
  async getDeliveryLocations() {
    return [{ id: "rosa-parks", label: "Rosa Parks", fixedDeliveryDates }];
  }
}

async function createFixture(): Promise<{
  service: OrderService;
  repository: TestOrderRepository;
  mailService: TestMailService;
}> {
  const repository = new TestOrderRepository();
  const mailService = new TestMailService();
  const service = await DITest.invoke(OrderService, [
    { token: OrderRepository, use: repository },
    { token: MailService, use: mailService },
    { token: CatalogProvider, use: new TestCatalogProvider() },
    {
      token: DeliveryLocationProvider,
      use: new TestDeliveryLocationProvider(),
    },
    { token: GiftBoxProvider, use: new TestGiftBoxProvider() },
  ]);
  return { service, repository, mailService };
}

function createOrderInput(
  overrides: {
    items?: Array<{
      productId: string;
      quantity: number;
      toppingIds?: string[];
      participantLabel?: string;
    }>;
    targetDeliveryDate?: Date;
    gift?: { boxes: Array<{ boxId: string; quantity: number }>; comment?: string };
  } = {},
): Order {
  return deserialize<Order>(
    {
      customer: {
        firstName: "Camille",
        lastName: "Dupont",
        email: "camille@example.com",
        phoneNumber: "0600000000",
      },
      deliveryLocation: "rosa-parks",
      items: overrides.items ?? [
        { productId: "cookie-cafe-noix", quantity: 12 },
        { productId: "financiers-amandes", quantity: 10 },
      ],
      targetDeliveryDate: overrides.targetDeliveryDate,
      gift: overrides.gift,
    },
    { type: Order, groups: ["create"], strictGroups: true, useAlias: false },
  );
}

const validOrder = createOrderInput();

describe("OrderService", () => {
  afterEach(() => {
    DITest.reset();
    fixedDeliveryDates = [];
    giftBoxes = [];
  });

  describe("emballage cadeau", () => {
    it("applique le prix des boîtes depuis le contenu", async () => {
      giftBoxes = [christmasBox];
      const { service } = await createFixture();

      const order = await service.create(
        createOrderInput({
          items: [{ productId: "cookie-cafe-noix", quantity: 12 }],
          gift: { boxes: [{ boxId: "boite-noel", quantity: 2 }] },
        }),
      );

      expect(order.gift?.boxes[0]?.unitPrice).toBe(4);
      expect(order.gift?.boxes[0]?.boxName).toBe("Boîte de Noël");
      expect(order.total).toBe(20);
    });

    it("rejette un cadeau sur une commande groupée", async () => {
      giftBoxes = [christmasBox];
      const { service } = await createFixture();

      await expect(
        service.create(
          createOrderInput({
            items: [{ productId: "cookie-cafe-noix", quantity: 12, participantLabel: "Camille" }],
            gift: { boxes: [{ boxId: "boite-noel", quantity: 1 }] },
          }),
        ),
      ).rejects.toThrow("L'emballage cadeau n'est pas disponible pour une commande groupée.");
    });

    it("rejette un cadeau quand aucune boîte n'est configurée", async () => {
      const { service } = await createFixture();

      await expect(
        service.create(createOrderInput({ gift: { boxes: [{ boxId: "boite-noel", quantity: 1 }] } })),
      ).rejects.toThrow("L'emballage cadeau n'est pas disponible.");
    });

    it("rejette une boîte en double", async () => {
      giftBoxes = [christmasBox];
      const { service } = await createFixture();

      await expect(
        service.create(
          createOrderInput({
            gift: { boxes: [{ boxId: "boite-noel", quantity: 1 }, { boxId: "boite-noel", quantity: 2 }] },
          }),
        ),
      ).rejects.toThrow("Chaque boîte cadeau ne peut apparaître qu'une fois.");
    });

    it("rejette une boîte inconnue", async () => {
      giftBoxes = [christmasBox];
      const { service } = await createFixture();

      await expect(
        service.create(createOrderInput({ gift: { boxes: [{ boxId: "inconnue", quantity: 1 }] } })),
      ).rejects.toThrow("Une boîte cadeau demandée n'existe pas.");
    });

    it("accepte une commande sans cadeau quand aucune boîte n'est configurée", async () => {
      const { service } = await createFixture();

      const order = await service.create(createOrderInput());

      expect(order.gift).toBeUndefined();
      expect(order.total).toBe(17);
    });
  });

  it("crée une commande normalisée et recalcule son total", async () => {
    const { service, repository, mailService } = await createFixture();
    const order = await service.create(validOrder);

    expect(order.total).toBe(17);
    expect(order.id).toBe(42);
    expect(order.items).toHaveLength(2);
    expect(repository.orders).toHaveLength(1);
    expect(mailService.orders).toHaveLength(1);
  });

  it("accepte une commande groupée complète et conserve les participants", async () => {
    const { service } = await createFixture();
    const order = await service.create(
      createOrderInput({
        items: [
          {
            productId: "cookie-cafe-noix",
            quantity: 5,
            participantLabel: "Camille",
          },
          {
            productId: "cookie-chocolat-noir",
            quantity: 7,
            participantLabel: "Bureau",
          },
        ],
      }),
    );

    expect(order.items.map(({ participantLabel }) => participantLabel)).toEqual(
      ["Camille", "Bureau"],
    );
    expect(order.total).toBe(12);
  });

  it("rejette une commande partiellement associée à des participants", async () => {
    const { service } = await createFixture();

    await expect(
      service.create(
        createOrderInput({
          items: [
            {
              productId: "cookie-cafe-noix",
              quantity: 5,
              participantLabel: "Camille",
            },
            { productId: "cookie-chocolat-noir", quantity: 7 },
          ],
        }),
      ),
    ).rejects.toThrow("associé à un participant");
  });

  it("rejette un produit inexistant", async () => {
    const { service } = await createFixture();
    await expect(
      service.create(
        createOrderInput({ items: [{ productId: "inconnu", quantity: 1 }] }),
      ),
    ).rejects.toThrow("n'existe pas");
  });

  it("rejette une quantité qui ne respecte pas le multiple de sa catégorie", async () => {
    const { service } = await createFixture();

    await expect(
      service.create(
        createOrderInput({
          items: [{ productId: "cookie-cafe-noix", quantity: 11 }],
        }),
      ),
    ).rejects.toThrow("multiple de 12");
  });

  it("additionne les variétés d'une même catégorie pour appliquer son multiple", async () => {
    const { service } = await createFixture();

    const order = await service.create(
      createOrderInput({
        items: [
          { productId: "cookie-cafe-noix", quantity: 5 },
          { productId: "cookie-chocolat-noir", quantity: 7 },
        ],
      }),
    );

    expect(order.total).toBe(12);
  });

  it("impose un minimum de 10 financiers puis accepte les unités supplémentaires", async () => {
    const { service } = await createFixture();

    await expect(
      service.create(
        createOrderInput({
          items: [{ productId: "financiers-amandes", quantity: 1 }],
        }),
      ),
    ).rejects.toThrow("quantité minimale de 10");

    const order = await service.create(
      createOrderInput({
        items: [{ productId: "financiers-amandes", quantity: 10 }],
      }),
    );

    expect(order.total).toBe(5);

    const orderWithExtraUnit = await service.create(
      createOrderInput({
        items: [{ productId: "financiers-amandes", quantity: 11 }],
      }),
    );

    expect(orderWithExtraUnit.total).toBe(5.5);
  });

  it("calcule le minimum d'un produit sur tous les participants", async () => {
    const { service } = await createFixture();

    const order = await service.create(
      createOrderInput({
        items: [
          {
            productId: "financiers-amandes",
            quantity: 4,
            participantLabel: "Camille",
          },
          {
            productId: "financiers-amandes",
            quantity: 6,
            participantLabel: "Bureau",
          },
        ],
      }),
    );
    expect(order.total).toBe(5);

    await expect(
      service.create(
        createOrderInput({
          items: [
            {
              productId: "financiers-amandes",
              quantity: 4,
              participantLabel: "Camille",
            },
            {
              productId: "financiers-amandes",
              quantity: 5,
              participantLabel: "Bureau",
            },
          ],
        }),
      ),
    ).rejects.toThrow("quantité minimale de 10");
  });

  it("impose le conditionnement défini sur un favori", async () => {
    const { service } = await createFixture();

    await expect(
      service.create(
        createOrderInput({
          items: [{ productId: "cookie-triple-noisette", quantity: 14 }],
        }),
      ),
    ).rejects.toThrow("multiple de 15");

    const order = await service.create(
      createOrderInput({
        items: [{ productId: "cookie-triple-noisette", quantity: 15 }],
      }),
    );
    expect(order.total).toBe(15);
  });

  it("valide une boîte personnalisée et résout les noms de toppings", async () => {
    const { service } = await createFixture();
    const order = await service.create(
      createOrderInput({
        items: [
          {
            productId: "custom-cookie-box",
            quantity: 12,
            toppingIds: ["chocolat-noir", "cafe"],
          },
        ],
      }),
    );

    expect(order.total).toBe(18);
    expect(order.items[0]?.toppingLabels).toEqual(["Chocolat noir", "Café"]);
  });

  it.each([
    { toppingIds: [], label: "aucun topping" },
    {
      toppingIds: ["chocolat-noir", "noisettes", "cafe", "coco"],
      label: "plus de trois toppings",
    },
    { toppingIds: ["inconnu"], label: "un topping inconnu" },
    { toppingIds: ["cafe", "cafe"], label: "un topping en double" },
  ])("rejette $label", async ({ toppingIds }) => {
    const { service } = await createFixture();
    await expect(
      service.create(
        createOrderInput({
          items: [
            {
              productId: "custom-cookie-box",
              quantity: 12,
              toppingIds,
            },
          ],
        }),
      ),
    ).rejects.toThrow("entre 1 et 3 toppings autorisés");
  });

  it("rejette une date absente lorsqu'un lieu impose des dates fixes", async () => {
    fixedDeliveryDates = ["2026-09-19"];
    const { service } = await createFixture();
    await expect(service.create(validOrder)).rejects.toThrow(
      "La date de livraison n'est pas disponible pour ce lieu.",
    );
  });

  it("accepte une date fixe autorisée", async () => {
    fixedDeliveryDates = ["2026-09-19"];
    const { service } = await createFixture();
    const order = await service.create(
      createOrderInput({
        targetDeliveryDate: new Date("2026-09-19T00:00:00.000Z"),
      }),
    );
    expect(order.targetDeliveryDate?.toISOString()).toBe(
      "2026-09-19T00:00:00.000Z",
    );
  });

  it("rejette une date fixe non autorisée", async () => {
    fixedDeliveryDates = ["2026-09-19"];
    const { service } = await createFixture();
    await expect(
      service.create(
        createOrderInput({
          targetDeliveryDate: new Date("2026-09-20T00:00:00.000Z"),
        }),
      ),
    ).rejects.toThrow(
      "La date de livraison n'est pas disponible pour ce lieu.",
    );
  });

  it("propage les défaillances du repository", async () => {
    const repositoryFailure = await createFixture();
    repositoryFailure.repository.shouldFail = true;
    await expect(repositoryFailure.service.create(validOrder)).rejects.toThrow(
      "repository failed",
    );
  });

  it("conserve la commande lorsque l'email de confirmation échoue", async () => {
    const mailFailure = await createFixture();
    mailFailure.mailService.shouldFail = true;

    const order = await mailFailure.service.create(createOrderInput());

    expect(order.id).toBe(42);
    expect(mailFailure.repository.orders).toHaveLength(1);
    expect(mailFailure.mailService.orders).toHaveLength(0);
  });
});
