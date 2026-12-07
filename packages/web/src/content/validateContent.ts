import { validate } from "@tsed/ajv";
import {
  type ContentCatalog,
  ContentCatalogSchema
} from "@cookids/domain/schemas/ContentCatalogSchema.js";
import {
  type ContentGiftBoxes,
  ContentGiftBoxesSchema
} from "@cookids/domain/schemas/ContentGiftBoxesSchema.js";
import { assertGiftBoxes } from "@cookids/domain/schemas/assertGiftBoxes.js";
import { assertCatalogCategories } from "@cookids/domain/schemas/assertCatalogCategories.js";
import { type SiteContent, SiteContentSchema } from "@cookids/domain/schemas/SiteContentSchema.js";
import {
  type DeliveryLocations,
  DeliveryLocationsSchema
} from "@cookids/domain/schemas/DeliveryLocationsSchema.js";

export async function validateCatalog(content: unknown): Promise<ContentCatalog> {
  return assertCatalogCategories(await validate<ContentCatalog>(content, { type: ContentCatalogSchema }));
}

export async function validateGiftBoxes(content: unknown): Promise<ContentGiftBoxes> {
  return assertGiftBoxes(await validate<ContentGiftBoxes>(content, { type: ContentGiftBoxesSchema }));
}

export function validateSiteContent(content: unknown): Promise<SiteContent> {
  return validate<SiteContent>(content, { type: SiteContentSchema });
}

export function validateDeliveryLocations(content: unknown): Promise<DeliveryLocations> {
  return validate<DeliveryLocations>(content, { type: DeliveryLocationsSchema });
}
