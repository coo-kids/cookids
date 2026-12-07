<script setup lang="ts">
import { computed, nextTick, ref, watch, type Component } from "vue";
import { Gift } from "lucide-vue-next";
import { siteContent } from "../content/site.js";
import type { CheckoutDetails } from "../types/CheckoutDetails.js";
import type { OrderResponse } from "../types/OrderResponse.js";
import AppButton from "../components/AppButton.vue";
import CheckoutSummary from "../components/CheckoutSummary.vue";
import CheckoutStepper from "../components/CheckoutStepper.vue";
import GiftStep from "../components/GiftStep.vue";
import ClearCartButton from "../components/ClearCartButton.vue";
import OrderForm from "../components/OrderForm.vue";
import OrderReview from "../components/OrderReview.vue";
import OrderSuccess from "../components/OrderSuccess.vue";
import { useCart } from "../composables/useCart.js";
import { useGiftSelection } from "../composables/useGiftSelection.js";
import { useCheckoutDraft, type CheckoutStep } from "../composables/useCheckoutDraft.js";
import { RouterLink, useRouter } from "vue-router";

const cart = useCart();
const checkoutDraft = useCheckoutDraft();
const router = useRouter();
type PageStep = CheckoutStep | "confirmation";

const gift = checkoutDraft.gift;
const giftSelection = useGiftSelection();
const isGiftOptionVisible = computed(() => giftSelection.isAvailable.value && !cart.isGrouped.value);
const steps = computed<Array<{ id: PageStep; label: string; number?: string; icon?: Component }>>(() => [
  { id: "cart", label: "Panier", number: "1" },
  ...(gift.value.enabled ? [{ id: "gift" as const, label: "Cadeau", icon: Gift }] : []),
  { id: "details", label: "Coordonnées", number: "2" },
  { id: "review", label: "Récapitulatif", number: "3" },
  { id: "confirmation", label: "Confirmation", number: "4" }
]);
watch(cart.isGrouped, (isGrouped) => {
  if (isGrouped && gift.value.enabled) checkoutDraft.setGiftEnabled(false);
}, { immediate: true });

const reviewGift = computed(() =>
  gift.value.enabled && giftSelection.hasBoxes.value
    ? { boxes: giftSelection.selectedBoxes.value, comment: gift.value.comment }
    : undefined
);

function initialStep(): PageStep {
  const step = checkoutDraft.step.value;
  if (cart.count.value === 0) return "cart";
  if (step === "gift" && (!gift.value.enabled || cart.isGrouped.value)) return "cart";
  return step;
}
const currentStep = ref<PageStep>(initialStep());
const checkoutDetails = checkoutDraft.details;
const isLoaderPreviewVisible = ref(false);
const isConfirmationPreviewVisible = ref(false);
const order = ref<OrderResponse | null>(null);
const isPreviewMode = import.meta.env.DEV;

watch(currentStep, async () => {
  await nextTick();
  window.scrollTo({ top: 0, behavior: "smooth" });
}, { immediate: true });

function goToStep(step: CheckoutStep): void {
  currentStep.value = step;
  checkoutDraft.saveStep(step);
  isLoaderPreviewVisible.value = false;
}

function showOrderForm(): void {
  if (!cart.isCompositionValid.value || !cart.hasValidParticipantLabels.value) return;
  goToStep(gift.value.enabled ? "gift" : "details");
}

function toggleGift(event: Event): void {
  checkoutDraft.setGiftEnabled((event.target as HTMLInputElement).checked);
}

function saveCheckoutDetails(details: CheckoutDetails): void {
  checkoutDraft.saveDetails(details);
}

function reviewOrder(details: CheckoutDetails): void {
  checkoutDraft.saveDetails(details);
  goToStep("review");
}

function showConfirmationPreview(): void {
  order.value = {
    id: 0,
    total: cart.total.value,
    deliveryLocation: "preview",
    items: cart.enrichedItems.value.map((item) => ({
      productName: item.product.name,
      quantity: item.quantity,
      unitLabel: item.product.unitLabel,
      total: item.total
    }))
  };
  currentStep.value = "confirmation";
  isConfirmationPreviewVisible.value = true;
}

function hideConfirmationPreview(): void {
  order.value = null;
  currentStep.value = checkoutDetails.value ? "review" : "cart";
  isConfirmationPreviewVisible.value = false;
}

function changeQuantity(itemKey: string, quantity: number): void {
  cart.setItemQuantity(itemKey, quantity);
}

async function clearCart(): Promise<void> {
  cart.clear();
  checkoutDraft.clear();
  await router.push({ name: "home", hash: "#catalogue" });
}

function handleSuccess(orderResult: OrderResponse): void {
  order.value = orderResult;
  currentStep.value = "confirmation";
  isLoaderPreviewVisible.value = false;
  isConfirmationPreviewVisible.value = false;
  cart.clear();
  checkoutDraft.clear();
}
</script>

<template>
  <main class="min-h-[calc(100vh-var(--app-header-height))] bg-[#fffaf4] px-4 py-10 sm:py-16">
    <section class="mx-auto max-w-3xl">
      <CheckoutStepper :steps="steps" :current-step="currentStep" @go-to-step="goToStep" />

      <div v-if="isPreviewMode" class="mb-6 flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-[#d9c6b8] bg-white/60 p-3 font-sans text-xs text-[#695149]">
        <span class="mr-1 font-bold uppercase tracking-[.08em]">Aperçu</span>
        <button
          v-if="currentStep === 'review'"
          class="rounded-full border border-[#d9c6b8] bg-white px-3 py-1 font-bold hover:border-cookids-coral hover:text-cookids-coral"
          type="button"
          @click="isLoaderPreviewVisible = !isLoaderPreviewVisible"
        >
          {{ isLoaderPreviewVisible ? "Masquer le loader" : "Voir le loader" }}
        </button>
        <button
          v-if="currentStep !== 'confirmation'"
          class="rounded-full border border-[#d9c6b8] bg-white px-3 py-1 font-bold hover:border-cookids-coral hover:text-cookids-coral"
          type="button"
          @click="showConfirmationPreview"
        >Voir la confirmation</button>
        <button
          v-if="isConfirmationPreviewVisible"
          class="rounded-full border border-[#d9c6b8] bg-white px-3 py-1 font-bold hover:border-cookids-coral hover:text-cookids-coral"
          type="button"
          @click="hideConfirmationPreview"
        >Retour au tunnel</button>
      </div>

      <Transition
        mode="out-in"
        enter-active-class="transition duration-300 ease-out"
        enter-from-class="translate-x-4 opacity-0"
        enter-to-class="translate-x-0 opacity-100"
        leave-active-class="transition duration-200 ease-in"
        leave-from-class="translate-x-0 opacity-100"
        leave-to-class="-translate-x-4 opacity-0"
      >
        <div v-if="currentStep === 'cart'" key="cart">
          <div class="mb-8 flex items-center justify-between gap-6">
            <div>
              <p class="font-sans text-sm font-bold uppercase tracking-[.12em] text-cookids-coral">Étape 1 sur 4</p>
              <h1 class="m-0 text-4xl leading-tight sm:text-5xl">{{ siteContent.orderTitle }}</h1>
            </div>
            <img class="relative -top-5 -mb-10 hidden h-[7.5rem] w-auto shrink-0 object-contain opacity-90 lg:block" src="/images/pages/cookids-staked.png" alt="" aria-hidden="true" />
          </div>
          <p v-if="cart.enrichedItems.value.length === 0" class="rounded-xl bg-white p-5 text-[#695149]">Votre panier est encore vide.</p>
          <template v-else>
            <CheckoutSummary
              :items="cart.enrichedItems.value"
              :total="cart.total.value"
              :category-compositions="cart.categoryCompositions.value"
              :minimum-compositions="cart.minimumCompositions.value"
              :grouped="cart.isGrouped.value"
              editable
              @change-quantity="changeQuantity"
            />
            <label v-if="isGiftOptionVisible" class="mt-6 flex cursor-pointer items-center gap-3 rounded-xl bg-white p-4 font-sans font-bold">
              <input class="size-5 accent-cookids-coral" type="checkbox" :checked="gift.enabled" @change="toggleGift" />
              Ceci est un cadeau
            </label>
            <div class="mt-8 flex w-full flex-col gap-3 sm:flex-row">
              <AppButton class="flex-1" :as="RouterLink" :to="{ name: 'home', hash: '#catalogue' }" variant="neutral">Continuer mes achats</AppButton>
              <AppButton class="flex-1" :disabled="!cart.isCompositionValid.value || !cart.hasValidParticipantLabels.value" @click="showOrderForm">Valider mon panier</AppButton>
            </div>
            <div class="mt-4 flex justify-center">
              <ClearCartButton @confirm="clearCart" />
            </div>
          </template>
        </div>

        <GiftStep
          v-else-if="currentStep === 'gift'"
          key="gift"
          :quantities="gift.quantities"
          :comment="gift.comment"
          @change-quantity="checkoutDraft.setGiftBoxQuantity"
          @change-comment="checkoutDraft.setGiftComment"
          @back="goToStep('cart')"
          @continue="goToStep('details')"
        />

        <div v-else-if="currentStep === 'details'" key="details">
          <div class="mb-8 flex items-center justify-between gap-6">
            <div>
              <p class="font-sans text-sm font-bold uppercase tracking-[.12em] text-cookids-coral">Étape 2 sur 4</p>
              <h1 class="m-0 text-4xl leading-tight sm:text-5xl">Vos coordonnées</h1>
            </div>
            <img class="relative -top-5 -mb-10 hidden h-[7.5rem] w-auto shrink-0 object-contain opacity-90 lg:block" src="/images/pages/cookids-staked.png" alt="" aria-hidden="true" />
          </div>
          <OrderForm :initial-values="checkoutDetails ?? undefined" :show-title="false" @back="goToStep(gift.enabled ? 'gift' : 'cart')" @change="saveCheckoutDetails" @submit="reviewOrder" />
        </div>

        <OrderReview
          v-else-if="currentStep === 'review' && checkoutDetails"
          key="review"
          :details="checkoutDetails"
          :items="cart.enrichedItems.value"
          :total="cart.total.value"
          :gift="reviewGift"
          :category-compositions="cart.categoryCompositions.value"
          :minimum-compositions="cart.minimumCompositions.value"
          :is-composition-valid="cart.isCompositionValid.value"
          :grouped="cart.isGrouped.value"
          :is-loading-preview="isLoaderPreviewVisible"
          @back="goToStep('details')"
          @success="handleSuccess"
        />

        <OrderSuccess
          v-else-if="currentStep === 'confirmation' && order"
          key="confirmation"
          :order="order"
          @close="router.push({ name: 'home', hash: '#catalogue' })"
        />
      </Transition>
    </section>
  </main>

</template>
