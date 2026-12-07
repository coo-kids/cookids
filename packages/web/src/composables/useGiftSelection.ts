import { computed } from "vue";
import type { ContentGiftBox } from "@cookids/domain/schemas/ContentGiftBoxSchema.js";
import { giftBoxes } from "../content/giftBoxes.js";
import { useCheckoutDraft } from "./useCheckoutDraft.js";

export function useGiftSelection() {
  const { gift } = useCheckoutDraft();

  const isAvailable = computed(() => giftBoxes.length > 0);

  const selectedBoxes = computed<Array<{ box: ContentGiftBox; quantity: number; total: number }>>(() =>
    giftBoxes.flatMap((box) => {
      const quantity = gift.value.quantities[box.id] ?? 0;
      return quantity > 0 ? [{ box, quantity, total: box.price * quantity }] : [];
    }),
  );

  const total = computed(() => selectedBoxes.value.reduce((sum, line) => sum + line.total, 0));
  const hasBoxes = computed(() => selectedBoxes.value.length > 0);

  return { isAvailable, selectedBoxes, total, hasBoxes };
}
