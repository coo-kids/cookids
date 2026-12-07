import "reflect-metadata";
import { deserialize } from "@tsed/json-mapper";
import { compile } from "@tsed/schema";
import { describe, expect, it } from "vitest";
import { OrderGift } from "./OrderGift.js";

describe("OrderGift", () => {
  it("compile son modèle Ts.ED", () => {
    expect(compile(OrderGift, { groups: ["response"] })).toMatchInlineSnapshot(`
      {
        "definitions": {
          "OrderGiftBoxResponse": {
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
          },
        },
        "properties": {
          "boxes": {
            "items": {
              "$ref": "#/definitions/OrderGiftBoxResponse",
            },
            "minItems": 1,
            "type": "array",
          },
          "comment": {
            "maxLength": 500,
            "type": "string",
          },
          "total": {
            "minimum": 0,
            "type": "number",
          },
        },
        "required": [
          "boxes",
          "total",
        ],
        "type": "object",
      }
    `);
  });

  it("calcule le total des boîtes", () => {
    const gift = deserialize({ boxes: [{ boxId: "a", quantity: 2 }] }, { type: OrderGift, useAlias: false });

    gift.boxes[0].setBox({ id: "a", name: "Boîte A", description: "d", image: "/i.png", capacity: 6, price: 4 });

    expect(gift.total).toBe(8);
  });

  it("nettoie le commentaire", () => {
    const gift = deserialize({ boxes: [{ boxId: "a", quantity: 1 }], comment: "  Joyeux Noël  " }, { type: OrderGift, useAlias: false });

    expect(gift.comment).toBe("Joyeux Noël");
  });
});
