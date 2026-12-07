import "reflect-metadata";
import { compile } from "@tsed/schema";
import { describe, expect, it } from "vitest";
import { Order } from "./Order.js";
import { OrderGift } from "./OrderGift.js";
import { OrderGiftBox } from "./OrderGiftBox.js";
import { OrderItem } from "./OrderItem.js";

describe("Order", () => {
  it("compile son modèle Ts.ED", () => {
    expect(compile(Order, { groups: ["response"] })).toMatchInlineSnapshot(`
      {
        "definitions": {
          "OrderCustomer": {
            "properties": {
              "email": {
                "format": "email",
                "maxLength": 254,
                "minLength": 1,
                "type": "string",
              },
              "firstName": {
                "maxLength": 100,
                "minLength": 1,
                "type": "string",
              },
              "lastName": {
                "maxLength": 100,
                "type": "string",
              },
              "phoneNumber": {
                "maxLength": 30,
                "type": "string",
              },
            },
            "required": [
              "firstName",
              "email",
            ],
            "type": "object",
          },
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
          "OrderGiftResponse": {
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
          },
          "OrderItemResponse": {
            "properties": {
              "participantLabel": {
                "maxLength": 80,
                "minLength": 1,
                "type": "string",
              },
              "productId": {
                "minLength": 1,
                "type": "string",
              },
              "productName": {
                "minLength": 1,
                "type": "string",
              },
              "quantity": {
                "maximum": 480,
                "minimum": 1,
                "multipleOf": 1,
                "type": "integer",
              },
              "toppingIds": {
                "items": {
                  "type": "string",
                },
                "type": "array",
              },
              "toppingLabels": {
                "items": {
                  "type": "string",
                },
                "type": "array",
              },
              "total": {
                "minimum": 0,
                "type": "number",
              },
              "unitLabel": {
                "minLength": 1,
                "type": "string",
              },
              "unitPrice": {
                "minimum": 0,
                "type": "number",
              },
            },
            "required": [
              "productId",
              "productName",
              "unitPrice",
              "unitLabel",
              "quantity",
              "total",
            ],
            "type": "object",
          },
        },
        "properties": {
          "createdAt": {
            "minLength": 1,
            "type": "string",
          },
          "customer": {
            "$ref": "#/definitions/OrderCustomer",
          },
          "deliveryComment": {
            "maxLength": 500,
            "type": "string",
          },
          "deliveryLocation": {
            "maxLength": 120,
            "minLength": 1,
            "type": "string",
          },
          "gift": {
            "$ref": "#/definitions/OrderGiftResponse",
          },
          "id": {
            "type": "number",
          },
          "items": {
            "items": {
              "$ref": "#/definitions/OrderItemResponse",
            },
            "minItems": 1,
            "type": "array",
          },
          "status": {
            "enum": [
              "new",
            ],
            "minLength": 1,
            "type": "string",
          },
          "targetDeliveryDate": {
            "type": "string",
          },
          "total": {
            "minimum": 0,
            "type": "number",
          },
        },
        "required": [
          "createdAt",
          "customer",
          "items",
          "total",
          "deliveryLocation",
          "status",
        ],
        "type": "object",
      }
    `);
  });

  it("ajoute le prix des boîtes au total", () => {
    const item = new OrderItem();
    item.quantity = 2;
    item.unitPrice = 6;
    const box = new OrderGiftBox();
    box.quantity = 2;
    box.unitPrice = 4;
    const order = new Order();
    order.items = [item];
    order.gift = new OrderGift();
    order.gift.boxes = [box];

    expect(order.total).toBe(20);
  });
});
