import { ref } from "vue";
import type { CheckoutDetails } from "../types/CheckoutDetails.js";
import type { GiftSelection } from "../types/GiftSelection.js";
import { locations } from "../content/locations.js";
import { giftBoxes } from "../content/giftBoxes.js";

const CHECKOUT_STORAGE_KEY = "cookids:checkout-draft";
export type CheckoutStep = "cart" | "gift" | "details" | "review";

const MAXIMUM_BOX_QUANTITY = 48;
const MAXIMUM_GIFT_COMMENT_LENGTH = 500;

interface StoredCheckoutDraft {
  details: CheckoutDetails | null;
  step: CheckoutStep;
  gift: GiftSelection;
}

function emptyGift(): GiftSelection {
  return { enabled: false, quantities: {} };
}

function parseGift(value: unknown): GiftSelection {
  if (typeof value !== "object" || value === null || giftBoxes.length === 0) return emptyGift();
  const candidate = value as Record<string, unknown>;
  const rawQuantities = typeof candidate.quantities === "object" && candidate.quantities !== null
    ? candidate.quantities as Record<string, unknown>
    : {};
  const quantities: Record<string, number> = {};
  for (const box of giftBoxes) {
    const quantity = rawQuantities[box.id];
    if (Number.isInteger(quantity) && (quantity as number) >= 1 && (quantity as number) <= MAXIMUM_BOX_QUANTITY) {
      quantities[box.id] = quantity as number;
    }
  }

  return {
    enabled: candidate.enabled === true,
    quantities,
    comment: optionalString(candidate.comment, MAXIMUM_GIFT_COMMENT_LENGTH),
  };
}

function parseStep(value: unknown, details: CheckoutDetails | null, gift: GiftSelection): CheckoutStep {
  let step: CheckoutStep = "cart";
  if (value === 2 || value === "details") step = "details";
  else if ((value === 3 || value === "review") && details) step = "review";
  else if (value === "gift" && gift.enabled) step = "gift";

  if ((step === "details" || step === "review") && gift.enabled && Object.keys(gift.quantities).length === 0) return "gift";
  return step;
}

function optionalString(value: unknown, maximumLength: number): string | undefined {
  return typeof value === "string" && value.length <= maximumLength && value.length > 0 ? value : undefined;
}

function parseDetails(value: unknown): CheckoutDetails | null {
  if (typeof value !== "object" || value === null) return null;
  const candidate = value as Record<string, unknown>;
  const firstName = typeof candidate.firstName === "string" && candidate.firstName.length <= 100 ? candidate.firstName : "";
  const email = typeof candidate.email === "string" && candidate.email.length <= 254 ? candidate.email : "";
  const deliveryLocation = typeof candidate.deliveryLocation === "string" && locations.some((location) => location.id === candidate.deliveryLocation)
    ? candidate.deliveryLocation
    : "";

  return {
    firstName,
    email,
    deliveryLocation,
    lastName: optionalString(candidate.lastName, 100),
    phoneNumber: optionalString(candidate.phoneNumber, 30),
    targetDeliveryDate: optionalString(candidate.targetDeliveryDate, 10),
    deliveryComment: optionalString(candidate.deliveryComment, 500),
  };
}

function loadDraft(): StoredCheckoutDraft {
  if (typeof localStorage === "undefined") return { details: null, step: "cart", gift: emptyGift() };

  try {
    const stored = JSON.parse(localStorage.getItem(CHECKOUT_STORAGE_KEY) ?? "null") as Record<string, unknown> | null;
    const details = parseDetails(stored?.details);
    const gift = parseGift(stored?.gift);
    return { details, step: parseStep(stored?.step, details, gift), gift };
  } catch {
    return { details: null, step: "cart", gift: emptyGift() };
  }
}

const initialDraft = loadDraft();
const details = ref<CheckoutDetails | null>(initialDraft.details);
const step = ref<CheckoutStep>(initialDraft.step);
const gift = ref<GiftSelection>(initialDraft.gift);

function persist(): void {
  if (typeof localStorage !== "undefined") {
    localStorage.setItem(CHECKOUT_STORAGE_KEY, JSON.stringify({ details: details.value, step: step.value, gift: gift.value }));
  }
}

export function useCheckoutDraft() {
  function saveDetails(value: CheckoutDetails): void {
    details.value = value;
    persist();
  }

  function saveStep(value: CheckoutStep): void {
    step.value = value;
    persist();
  }

  function clear(): void {
    details.value = null;
    step.value = "cart";
    gift.value = emptyGift();
    if (typeof localStorage !== "undefined") localStorage.removeItem(CHECKOUT_STORAGE_KEY);
  }

  function setGiftEnabled(enabled: boolean): void {
    gift.value = enabled ? { ...gift.value, enabled } : { enabled, quantities: {}, comment: undefined };
    persist();
  }

  function setGiftBoxQuantity(boxId: string, quantity: number): void {
    const { [boxId]: _removed, ...others } = gift.value.quantities;
    gift.value = { ...gift.value, quantities: quantity > 0 ? { ...others, [boxId]: quantity } : others };
    persist();
  }

  function setGiftComment(comment: string): void {
    gift.value = { ...gift.value, comment };
    persist();
  }

  return { details, step, gift, saveDetails, saveStep, setGiftEnabled, setGiftBoxQuantity, setGiftComment, clear };
}
