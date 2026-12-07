import { compile } from "@tsed/schema";
import { describe, expect, it } from "vitest";
import { ContentGiftBoxesSchema } from "./ContentGiftBoxesSchema.js";

describe("ContentGiftBoxesSchema", () => {
  it("compile son schéma Ts.ED", () => {
    expect(compile(ContentGiftBoxesSchema)).toMatchInlineSnapshot(`
      {
        "properties": {
          "boxes": {
            "items": {
              "properties": {
                "capacity": {
                  "minimum": 1,
                  "multipleOf": 1,
                  "type": "integer",
                },
                "description": {
                  "maxLength": 240,
                  "minLength": 1,
                  "type": "string",
                },
                "id": {
                  "maxLength": 80,
                  "minLength": 1,
                  "type": "string",
                },
                "image": {
                  "maxLength": 200,
                  "minLength": 1,
                  "type": "string",
                },
                "name": {
                  "maxLength": 120,
                  "minLength": 1,
                  "type": "string",
                },
                "price": {
                  "minimum": 0,
                  "multipleOf": 0.01,
                  "type": "number",
                },
              },
              "required": [
                "id",
                "name",
                "description",
                "image",
                "capacity",
                "price",
              ],
              "type": "object",
            },
            "type": "array",
          },
        },
        "required": [
          "boxes",
        ],
        "type": "object",
      }
    `);
  });
});
