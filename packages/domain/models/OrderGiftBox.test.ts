import "reflect-metadata";
import { compile } from "@tsed/schema";
import { describe, expect, it } from "vitest";
import { OrderGiftBox } from "./OrderGiftBox.js";

describe("OrderGiftBox", () => {
  it("compile son modèle Ts.ED", () => {
    expect(compile(OrderGiftBox, { groups: ["response"] })).toMatchInlineSnapshot(`
      {
        "properties": {
          "boxId": {
            "minLength": 1,
            "type": "string",
          },
          "boxName": {
            "minLength": 1,
            "type": "string",
          },
          "quantity": {
            "maximum": 48,
            "minimum": 1,
            "multipleOf": 1,
            "type": "integer",
          },
          "total": {
            "minimum": 0,
            "type": "number",
          },
          "unitPrice": {
            "minimum": 0,
            "type": "number",
          },
        },
        "required": [
          "boxId",
          "quantity",
          "boxName",
          "unitPrice",
          "total",
        ],
        "type": "object",
      }
    `);
  });

  it("valorise la boîte avec son catalogue", () => {
    const box = new OrderGiftBox();
    box.boxId = "a";
    box.quantity = 2;

    box.setBox({ id: "a", name: "Boîte A", description: "d", image: "/i.png", capacity: 6, price: 4 });

    expect(box).toMatchObject({ boxName: "Boîte A", unitPrice: 4, total: 8 });
  });
});
