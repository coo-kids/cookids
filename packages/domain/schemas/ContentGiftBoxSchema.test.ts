import { compile } from "@tsed/schema";
import { describe, expect, it } from "vitest";
import { ContentGiftBoxSchema } from "./ContentGiftBoxSchema.js";

describe("ContentGiftBoxSchema", () => {
  it("compile son schéma Ts.ED", () => {
    expect(compile(ContentGiftBoxSchema)).toMatchInlineSnapshot(`
      {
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
      }
    `);
  });
});
