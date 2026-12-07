<script setup lang="ts">
import { computed } from "vue";
import { giftBoxes } from "../content/giftBoxes.js";
import { siteContent } from "../content/site.js";
import AppButton from "./AppButton.vue";
import GiftBoxCard from "./GiftBoxCard.vue";

const props = defineProps<{ quantities: Record<string, number>; comment?: string }>();
const emit = defineEmits<{
  changeQuantity: [boxId: string, quantity: number];
  changeComment: [comment: string];
  back: [];
  continue: [];
}>();

const hasBoxes = computed(() => giftBoxes.some((box) => (props.quantities[box.id] ?? 0) > 0));
</script>

<template>
  <div>
    <div class="mb-8 flex items-center justify-between gap-6">
      <div>
        <p class="font-sans text-sm font-bold uppercase tracking-[.12em] text-cookids-coral">Étape facultative</p>
        <h1 class="m-0 text-4xl leading-tight sm:text-5xl">Votre cadeau</h1>
      </div>
      <img class="relative -top-5 -mb-10 hidden h-[7.5rem] w-auto shrink-0 object-contain opacity-90 lg:block" src="/images/pages/cookids-staked.png" alt="" aria-hidden="true" />
    </div>
    <p class="mb-6 text-[#695149]">{{ siteContent.giftIntro }}</p>
    <div class="flex flex-col gap-4">
      <GiftBoxCard
        v-for="box in giftBoxes"
        :key="box.id"
        :box="box"
        :quantity="quantities[box.id] ?? 0"
        @change="emit('changeQuantity', box.id, $event)"
      />
    </div>
    <label class="my-6 block font-sans text-[.92rem] font-bold"
      >Commentaire
      <textarea
        class="mt-[.4rem] block min-h-24 w-full rounded-[.55rem] border border-[#d9c6b8] bg-white p-3 font-serif font-normal"
        :value="comment ?? ''"
        maxlength="500"
        placeholder="Précisez la répartition des cookies dans les boîtes"
        @input="emit('changeComment', ($event.target as HTMLTextAreaElement).value)"
      />
    </label>
    <div class="mt-8 flex w-full flex-col gap-3 sm:flex-row">
      <AppButton class="flex-1" variant="neutral" @click="emit('back')">Retour au panier</AppButton>
      <AppButton class="flex-1" :disabled="!hasBoxes" @click="emit('continue')">Continuer</AppButton>
    </div>
  </div>
</template>
